"""Dedupe, orient, resize photos; AI face landmarks + person segmentation (MediaPipe) -> cutouts + metadata."""
import sys, json, os, hashlib
import numpy as np, cv2
from PIL import Image, ImageOps
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision

src_dir, models, out_dir = sys.argv[1:4]
os.makedirs(out_dir, exist_ok=True)
files = sorted(f for f in os.listdir(src_dir) if f.lower().endswith('.jpg'))

def ahash(img):
    g = np.asarray(img.convert('L').resize((16, 16), Image.BILINEAR), dtype=np.float32)
    return (g > g.mean()).flatten()

seen = []  # (hash, name)
uniq = []
for f in files:
    im = ImageOps.exif_transpose(Image.open(os.path.join(src_dir, f))).convert('RGB')
    h = ahash(im)
    dup = next((n for hh, n in seen if (hh != h).sum() <= 6), None)
    if dup:
        print(f"{f}: duplicate of {dup}")
        continue
    seen.append((h, f)); uniq.append((f, im))
print(len(uniq), 'unique photos')

seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mp_python.BaseOptions(model_asset_path=os.path.join(models, 'selfie_multiclass_256x256.tflite')),
    output_confidence_masks=True, output_category_mask=False))
face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mp_python.BaseOptions(model_asset_path=os.path.join(models, 'face_landmarker.task')), num_faces=1))

meta = {}
for f, im in uniq:
    key = f.split('-')[0]
    w, h = im.size
    scale = 2400 / max(w, h)
    im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    W, H = im.size
    rgb = np.asarray(im)
    im.save(os.path.join(out_dir, f'{key}.jpg'), quality=90)
    mimg = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb.copy())
    # --- person mask: 1 - background confidence ---
    r = seg.segment(mimg)
    bg = r.confidence_masks[0].numpy_view().astype(np.float32)
    bg = cv2.resize(bg, (W, H), interpolation=cv2.INTER_LINEAR) if bg.shape != (H, W) else bg
    person = np.clip(1.0 - bg, 0, 1)
    # refine edges with a guided filter on the full-res photo
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    try:
        person = cv2.ximgproc.guidedFilter(gray, person, 8, 1e-3)
    except Exception:
        person = cv2.GaussianBlur(person, (0, 0), 2)
    person = np.clip((person - 0.35) / 0.3, 0, 1)
    # keep the largest connected blob (drop stray bits)
    binm = (person > 0.5).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(binm)
    if n > 1:
        big = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        keep = cv2.dilate((lab == big).astype(np.uint8), np.ones((25, 25), np.uint8))
        person *= keep
    alpha = (person * 255).astype(np.uint8)
    cut = np.dstack([rgb, alpha])
    Image.fromarray(cut, 'RGBA').save(os.path.join(out_dir, f'{key}_cut.webp'), quality=88, method=4)
    # background plate: inpaint the person away (fills behind the parallax layer)
    small = 4
    rs = cv2.resize(rgb, (W // small, H // small), interpolation=cv2.INTER_AREA)
    ms = cv2.resize((person > 0.15).astype(np.uint8) * 255, (W // small, H // small))
    ms = cv2.dilate(ms, np.ones((9, 9), np.uint8))
    filled = cv2.inpaint(cv2.cvtColor(rs, cv2.COLOR_RGB2BGR), ms, 12, cv2.INPAINT_TELEA)
    filled = cv2.cvtColor(cv2.resize(filled, (W, H), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
    mfull = cv2.GaussianBlur(cv2.resize(ms, (W, H)).astype(np.float32) / 255, (0, 0), 6)[..., None]
    plate = (rgb * (1 - mfull) + filled * mfull).astype(np.uint8)
    Image.fromarray(plate).save(os.path.join(out_dir, f'{key}_bg.jpg'), quality=85)
    # --- face ---
    fr = face.detect(mimg)
    fbox = None
    if fr.face_landmarks:
        pts = np.array([[p.x, p.y] for p in fr.face_landmarks[0]])
        x0, y0 = pts.min(0); x1, y1 = pts.max(0)
        # eyes: landmarks 468 (left iris) & 473 (right iris) when present, else 33/263
        le = pts[468] if len(pts) > 473 else pts[33]
        re_ = pts[473] if len(pts) > 473 else pts[263]
        fbox = dict(cx=round(float((x0 + x1) / 2), 4), cy=round(float((y0 + y1) / 2), 4),
                    w=round(float(x1 - x0), 4), h=round(float(y1 - y0), 4),
                    eyes=[[round(float(le[0]), 4), round(float(le[1]), 4)], [round(float(re_[0]), 4), round(float(re_[1]), 4)]])
    # mean luminance -> day/night
    lum = float(gray.mean())
    ys, xs = np.nonzero(person > 0.5)
    pbox = dict(x0=round(xs.min() / W, 3), x1=round(xs.max() / W, 3), y0=round(ys.min() / H, 3), y1=round(ys.max() / H, 3)) if len(xs) else None
    meta[key] = dict(src=f, w=W, h=H, face=fbox, person=pbox, person_area=round(float((person > 0.5).mean()), 3), lum=round(lum, 3))
    print(key, W, H, 'face', fbox and (fbox['cx'], fbox['cy'], fbox['w']), 'person', pbox, 'lum', round(lum, 2))
json.dump(meta, open(os.path.join(out_dir, 'photos.json'), 'w'), indent=1)
