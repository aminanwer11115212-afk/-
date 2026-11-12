"""Derived assets: blurred plates, demon-shadow silhouettes, rim glows, space backdrops, per-frame beat map."""
import sys, os, json
import numpy as np, cv2, librosa
from PIL import Image

work, out = sys.argv[1], sys.argv[2]
os.makedirs(f'{out}/photos', exist_ok=True); os.makedirs(f'{out}/space', exist_ok=True)
meta = json.load(open(f'{work}/photos/photos.json'))

# ---------- per-photo derived layers ----------
for k in meta:
    for suf in ('.jpg', '_cut.webp', '_bg.jpg'):
        Image.open(f'{work}/photos/{k}{suf}').save(f'{out}/photos/{k}{suf}', **({'quality': 88} if suf.endswith('jpg') else {'quality': 88, 'method': 4}))
    plate = cv2.imread(f'{work}/photos/{k}_bg.jpg')
    h, w = plate.shape[:2]
    sm = cv2.resize(plate, (w // 3, h // 3), interpolation=cv2.INTER_AREA)
    sm = cv2.GaussianBlur(sm, (0, 0), 7)
    cv2.imwrite(f'{out}/photos/{k}_bgblur.jpg', cv2.resize(sm, (w // 2, h // 2), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 82])
    cut = np.asarray(Image.open(f'{work}/photos/{k}_cut.webp').convert('RGBA'))
    a = cut[..., 3].astype(np.float32) / 255
    # half-res is plenty for soft layers
    a2 = cv2.resize(a, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    # demon shadow: near-black silhouette wrapped in a red ember glow
    glow = np.clip(cv2.GaussianBlur(a2, (0, 0), 22) * 1.6, 0, 1)
    glow2 = np.clip(cv2.GaussianBlur(a2, (0, 0), 6) * 1.3, 0, 1)
    rgb = np.zeros((*a2.shape, 3), np.float32)
    red = np.array([235, 22, 35], np.float32) / 255
    hot = np.array([255, 120, 60], np.float32) / 255
    col = red * glow[..., None] * 0.85 + hot * (glow2 - a2).clip(0)[..., None] * 0.9
    alpha = np.clip(np.maximum(glow * 0.85, a2), 0, 1)
    sil = np.array([10, 0, 4], np.float32) / 255
    rgb = col / np.maximum(alpha, 1e-3)[..., None]
    rgb = rgb * (1 - a2[..., None]) + sil * a2[..., None]
    shadow = np.dstack([np.clip(rgb, 0, 1) * 255, alpha * 255]).astype(np.uint8)
    Image.fromarray(shadow, 'RGBA').save(f'{out}/photos/{k}_shadow.webp', quality=85, method=4)
    # rim glow (white) for haloes / light
    halo = np.clip(cv2.GaussianBlur(a2, (0, 0), 16) * 1.5, 0, 1)
    halo_img = np.dstack([np.full_like(halo, 255), np.full_like(halo, 250), np.full_like(halo, 240), halo * 255]).astype(np.uint8)
    Image.fromarray(halo_img, 'RGBA').save(f'{out}/photos/{k}_glow.webp', quality=85, method=4)
# hand-fix the face that the landmarker missed (small face in the wide room shot)
meta['3e09f820']['face'] = dict(cx=0.527, cy=0.352, w=0.13, h=0.11, eyes=[[0.505, 0.345], [0.553, 0.345]])
json.dump(meta, open(f'{out}/photos/photos.json', 'w'), indent=1)
print('photo layers done')

# ---------- space backdrop ----------
rng = np.random.default_rng(7)
W, H = 1400, 2500
def fractal(octaves=7, base=4, persistence=0.55, seed=0):
    r = np.random.default_rng(seed)
    acc = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        n = base * 2 ** o
        g = r.random((max(2, int(n * H / W)), n)).astype(np.float32)
        acc += amp * cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC); tot += amp; amp *= persistence
    acc /= tot
    return (acc - acc.min()) / (acc.max() - acc.min())
n1, n2, n3 = fractal(seed=1), fractal(seed=2, base=3), fractal(seed=3, base=6, persistence=0.6)
cloud = np.clip((n1 - 0.42) * 2.4, 0, 1) ** 1.6
wisps = np.clip((n2 - 0.5) * 3.0, 0, 1) ** 2
dust = np.clip((n3 - 0.55) * 3.5, 0, 1)
deep = np.array([4, 4, 14], np.float32)
c1 = np.array([60, 22, 110], np.float32)   # violet
c2 = np.array([20, 70, 140], np.float32)   # blue
c3 = np.array([170, 40, 90], np.float32)   # magenta
c4 = np.array([40, 160, 180], np.float32)  # teal glow
img = deep + cloud[..., None] * (c1 * (1 - n2[..., None]) + c2 * n2[..., None]) * 1.2 + wisps[..., None] * c3 * 0.9 \
      + (cloud * wisps)[..., None] * c4 * 0.8
img *= (1 - dust[..., None] * 0.65)
yy, xx = np.mgrid[0:H, 0:W]
v = 1 - 0.55 * (((xx - W / 2) / (W / 1.3)) ** 2 + ((yy - H / 2) / (H / 1.4)) ** 2)
img = np.clip(img * v[..., None], 0, 255).astype(np.uint8)
cv2.imwrite(f'{out}/space/nebula.jpg', cv2.cvtColor(img, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 88])
for li, (count, maxr) in enumerate([(1500, 1.6), (260, 3.2)]):
    layer = np.zeros((H, W, 4), np.float32)
    xs, ys = rng.random(count) * W, rng.random(count) * H
    for x, y in zip(xs, ys):
        r = maxr * rng.random() ** 2.2 + 0.6
        b = 0.35 + 0.65 * rng.random()
        tint = rng.choice([[255, 255, 255], [200, 220, 255], [255, 225, 200], [210, 200, 255]])
        R = int(r * 4 + 3)
        x0, y0 = int(x) - R, int(y) - R
        if x0 < 0 or y0 < 0 or x0 + 2 * R + 1 >= W or y0 + 2 * R + 1 >= H: continue
        gy, gx = np.mgrid[-R:R + 1, -R:R + 1]
        d = np.sqrt((gx - (x - int(x))) ** 2 + (gy - (y - int(y))) ** 2)
        a = np.clip(np.exp(-(d / r) ** 2) * b + np.exp(-(d / (r * 3.5)) ** 2) * b * 0.18, 0, 1)
        if li == 1 and r > 2.4:  # cross flare on big stars
            a = np.maximum(a, np.clip(np.exp(-np.abs(gx) / 0.8) * np.exp(-np.abs(gy) / (r * 2.2)) * b * 0.6 + np.exp(-np.abs(gy) / 0.8) * np.exp(-np.abs(gx) / (r * 2.2)) * b * 0.6, 0, 1))
        sl = layer[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1]
        sl[..., :3] = np.where(a[..., None] > sl[..., 3:4], np.array(tint, np.float32), sl[..., :3])
        sl[..., 3] = np.maximum(sl[..., 3], a)
    layer[..., 3] *= 255
    Image.fromarray(layer.astype(np.uint8), 'RGBA').save(f'{out}/space/stars_{li}.png', optimize=True)
print('space done')

# ---------- beat map (30 fps) ----------
a = json.load(open(f'{work}/analysis/audio.json'))
y, sr = librosa.load(f'{work}/song.mp3', sr=22050, mono=True)
hop = 735  # 22050 / 30 -> one value per video frame
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
f = librosa.fft_frequencies(sr=sr, n_fft=2048)
def env(lo, hi, attack=0.6, release=0.82):
    e = S[(f >= lo) & (f < hi)].sum(0)
    e = e / (np.percentile(e, 99.5) + 1e-9)
    out_, cur = np.zeros_like(e), 0.0
    for i, v in enumerate(e):
        cur = cur + (v - cur) * attack if v > cur else cur * release + v * (1 - release)
        out_[i] = cur
    return np.clip(out_, 0, 1.2)
bass = env(25, 140)
flux = np.maximum(0, np.diff(S[(f > 1800) & (f < 9000)].sum(0), prepend=0))
flux = np.clip(flux / (np.percentile(flux, 99.5) + 1e-9), 0, 1.5)
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
rms = np.convolve(rms, np.ones(9) / 9, mode='same'); rms = rms / rms.max()
nfr = int(np.ceil(a['duration'] * 30))
pad = lambda v: np.pad(v, (0, max(0, nfr - len(v))))[:nfr]
beats = np.array(a['beats'])
bars = [float(beats[i]) for i in range(1, len(beats), 8)]
hits = [h for h in a['hits'] if h[1] > 0]
json.dump(dict(fps=30, frames=nfr, duration=a['duration'], tempo=a['tempo'],
               beats=[round(float(b), 3) for b in beats], bars=[round(b, 3) for b in bars],
               hits=hits, bass=[round(float(v), 3) for v in pad(bass)], hi=[round(float(v), 3) for v in pad(flux)],
               rms=[round(float(v), 3) for v in pad(rms)]), open(f'{work}/analysis/beatmap.json', 'w'))
print('beatmap frames', nfr, 'bars', len(bars), 'last bar', bars[-1])
