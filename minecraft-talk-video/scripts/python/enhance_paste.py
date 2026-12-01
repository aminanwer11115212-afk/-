"""Sharpen SadTalker's 256px face crops with GFPGAN and paste them back into the photo.

SadTalker's own --enhancer runs GFPGAN on every full 1080x1920 frame; running it on
the 256px crop (upscaled x2) is cheaper on CPU and gives the paste a 512px face.
The paste is SadTalker's seamlessClone, on a padded frame so crops at the edge fit.

    python enhance_paste.py <gfpgan.pth> <source.png> out.mp4 <crop1.mp4> <crop1.crop.json> [<crop2.mp4> <crop2.crop.json> ...]
"""
import json
import subprocess
import sys

import cv2
import numpy as np
from gfpgan import GFPGANer
from tqdm import tqdm

PAD = 400
WEIGHT = 0.5  # blend of restored and original face: keeps the likeness


def frames(path):
    cap = cv2.VideoCapture(path)
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        yield fr
    cap.release()


def main():
    model, src, out = sys.argv[1:4]
    pairs = list(zip(sys.argv[4::2], sys.argv[5::2]))
    full = cv2.imread(src)
    h, w = full.shape[:2]
    padded = cv2.copyMakeBorder(full, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT)
    restorer = GFPGANer(model_path=model, upscale=2, arch="clean", channel_multiplier=2, bg_upsampler=None)
    enc = subprocess.Popen(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "25",
         "-i", "-", "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-pix_fmt", "yuv420p", out],
        stdin=subprocess.PIPE,
    )
    for crop_path, info_path in pairs:
        x1, y1, x2, y2 = json.load(open(info_path))["box"]
        n = int(cv2.VideoCapture(crop_path).get(cv2.CAP_PROP_FRAME_COUNT))
        for fr in tqdm(frames(crop_path), total=n, desc=crop_path.split("/")[-1]):
            _, _, restored = restorer.enhance(fr, has_aligned=False, only_center_face=True, paste_back=True, weight=WEIGHT)
            if restored is None:
                restored = cv2.resize(fr, (fr.shape[1] * 2, fr.shape[0] * 2), interpolation=cv2.INTER_CUBIC)
            p = cv2.resize(restored, (x2 - x1, y2 - y1), interpolation=cv2.INTER_AREA)
            mask = 255 * np.ones(p.shape, p.dtype)
            loc = ((x1 + x2) // 2 + PAD, (y1 + y2) // 2 + PAD)
            img = cv2.seamlessClone(p, padded, mask, loc, cv2.NORMAL_CLONE)[PAD:PAD + h, PAD:PAD + w]
            enc.stdin.write(np.ascontiguousarray(img).tobytes())
    enc.stdin.close()
    enc.wait()
    print("wrote", out)


if __name__ == "__main__":
    main()
