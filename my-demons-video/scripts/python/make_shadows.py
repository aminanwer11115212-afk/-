"""Demon-shadow layers v2: dark-red silhouette, hot inner edge, wide ember glow."""
import sys, glob
import numpy as np, cv2
from PIL import Image
pub = sys.argv[1]
for p in sorted(glob.glob(f'{pub}/photos/*_cut.webp')):
    cut = np.asarray(Image.open(p).convert('RGBA'))
    h, w = cut.shape[:2]
    a = cv2.resize(cut[..., 3].astype(np.float32) / 255, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    wide = np.clip(cv2.GaussianBlur(a, (0, 0), 30) * 2.0, 0, 1)
    near = np.clip(cv2.GaussianBlur(a, (0, 0), 7) * 1.6, 0, 1)
    outer = np.clip(np.maximum(wide * 0.9, near) - a, 0, 1)            # glow outside the body
    inner = np.clip(a - cv2.GaussianBlur(a, (0, 0), 9), 0, 1) * 2.2     # hot rim just inside the edge
    red = np.array([240, 24, 36], np.float32)
    hot = np.array([255, 140, 70], np.float32)
    body = np.array([22, 0, 6], np.float32)
    rgb_out = red * (1 - near[..., None] * 0.5) + hot * (near[..., None] * 0.5)
    rgb_in = body * (1 - np.clip(inner, 0, 1)[..., None]) + red * np.clip(inner, 0, 1)[..., None]
    alpha = np.clip(a + outer * 0.95, 0, 1)
    rgb = (rgb_in * a[..., None] + rgb_out * (outer * 0.95)[..., None]) / np.maximum(alpha, 1e-3)[..., None]
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(p.replace('_cut.webp', '_shadow.webp'), quality=86, method=4)
    print(p.split('/')[-1])
