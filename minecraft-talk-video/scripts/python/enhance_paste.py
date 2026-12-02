"""Sharpen SadTalker's 256px face crops with GFPGAN and paste them back into the photo.

SadTalker's own --enhancer runs GFPGAN on every full 1080x1920 frame; running it on
the 256px crop (upscaled x2) is cheaper on CPU and gives the paste a 512px face.
The paste is SadTalker's seamlessClone, on a padded frame so crops at the edge fit.

    python enhance_paste.py <gfpgan.pth> <source.png> <out.mp4> <video.mp4> <crop.json>

<video.mp4> is SadTalker's 256px crop video, or its full pasted output: a video the
size of the source is cut back down to the crop box first.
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
    model, src, out, video, info = sys.argv[1:6]
    full = cv2.imread(src)
    h, w = full.shape[:2]
    x1, y1, x2, y2 = json.load(open(info))["box"]
    padded = cv2.copyMakeBorder(full, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT)
    restorer = GFPGANer(model_path=model, upscale=2, arch="clean", channel_multiplier=2, bg_upsampler=None)
    tmp = out + ".part.mp4"
    enc = subprocess.Popen(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", "25",
         "-i", "-", "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-pix_fmt", "yuv420p", tmp],
        stdin=subprocess.PIPE,
    )
    n = int(cv2.VideoCapture(video).get(cv2.CAP_PROP_FRAME_COUNT))
    for fr in tqdm(frames(video), total=n, desc=video.split("/")[-1]):
        if fr.shape[:2] == (h, w):
            # a full pasted frame: cut the crop box back out (padded, as it was pasted)
            pf = cv2.copyMakeBorder(fr, PAD, PAD, PAD, PAD, cv2.BORDER_REFLECT)
            fr = cv2.resize(pf[y1 + PAD:y2 + PAD, x1 + PAD:x2 + PAD], (256, 256), interpolation=cv2.INTER_AREA)
        _, _, restored = restorer.enhance(fr, has_aligned=False, only_center_face=True, paste_back=True, weight=WEIGHT)
        if restored is None:
            restored = cv2.resize(fr, (fr.shape[1] * 2, fr.shape[0] * 2), interpolation=cv2.INTER_CUBIC)
        p = cv2.resize(restored, (x2 - x1, y2 - y1), interpolation=cv2.INTER_AREA)
        mask = 255 * np.ones(p.shape, p.dtype)
        loc = ((x1 + x2) // 2 + PAD, (y1 + y2) // 2 + PAD)
        img = cv2.seamlessClone(p, padded, mask, loc, cv2.NORMAL_CLONE)[PAD:PAD + h, PAD:PAD + w]
        enc.stdin.write(np.ascontiguousarray(img).tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        sys.exit("ffmpeg failed")
    import os
    os.replace(tmp, out)
    print("wrote", out)


if __name__ == "__main__":
    main()
