"""One-off asset prep that needs Python (OpenCV, rembg). Outputs are committed; re-run only when a source changes.

    python scripts/prep.py            (pip install opencv-python "rembg[cpu]")

1. walkup/lineup.jpg              → walkup/lineup-matte.webp (people only, alpha) for the hover spotlight.
2. turntable/<slug>.mp4           → turntable/<slug>/frame_001..072.webp (+ m/) spread evenly by ANGLE, not time:
                                    the shirt's width per frame (w = 2·√(a²cos²θ + b²sin²θ)) is inverted to an angle
                                    per quarter turn, so the long pauses on the front/back don't eat frames.
3. turntable/turn-osseous(-back).jpg → turntable/osseous-tee/front.webp + back.webp: cut out, registered (same height,
                                    feet, centre), the back colour-matched to the front (it is warmer/redder). The print is
                                    only resampled + colour-corrected, never redrawn. Turntable.tsx turns them in 3D.
4. walkup/model-1-end.jpg      → cotton/model.webp: full-body cut-out of the Rugby Polo model (the hero cut-out is waist-up),
                                    floor reflection cut, cropped to the person. Sampled into particles by the cotton scene.
5. walkup/model-N-end.jpg + products/*.jpg → outfit/look-N.webp + outfit/<photo>.webp (make your outfit).
Writes turntable/turntable.json.   Run one step only: python scripts/prep.py cotton | outfit
"""
import json
import os
import subprocess

import cv2
import numpy as np
from rembg import new_session, remove

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
FFMPEG = os.path.join(os.path.dirname(__file__), "..", "node_modules", "ffmpeg-static", "ffmpeg.exe" if os.name == "nt" else "ffmpeg")
CROP = "crop=trunc(iw*0.95/2)*2:trunc(ih*0.95/2)*2:trunc(iw*0.025):0"  # same as frames.mjs (drops the Veo watermark)
WINDOW = "crop=trunc(iw*0.44/2)*2:ih"
FRAMES = 72
session = new_session("isnet-general-use")
p = lambda *a: os.path.join(ROOT, *a)


def cutout(path):
    """BGRA cut-out; alpha cleaned (solid inside, soft edge)."""
    bgr = cv2.imread(path)
    rgba = remove(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB), session=session, post_process_mask=True)
    a = rgba[..., 3]
    solid = cv2.morphologyEx((a > 128).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    a = np.where(solid > 0, np.maximum(a, 250), a).astype(np.uint8)
    return np.dstack([bgr, a])


def drop_reflection(img):
    """Matting keeps the shoes' floor reflection. Cut at the dark contact row under the soles (bottom 12%)."""
    a = img[..., 3]
    ys = np.where(a.max(1) > 128)[0]
    v = img[..., :3].max(2)
    for y in range(int(ys.max() - 0.12 * (ys.max() - ys.min())), ys.max() + 1):
        m = a[y] > 128
        if m.any() and v[y][m].mean() < 80:
            img[y:, :, 3] = 0
            break
    return img


def save_webp(path, img, q=86):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    cv2.imwrite(path, img, [cv2.IMWRITE_WEBP_QUALITY, q])
    print("  wrote", os.path.relpath(path, ROOT), f"{os.path.getsize(path) // 1024} KB")


# ---------- 1. lineup matte ----------
def lineup():
    print("lineup matte")
    img = cutout(p("walkup", "lineup.jpg"))
    h, w = img.shape[:2]
    a = cv2.resize(img[..., 3], (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    white = np.dstack([np.full_like(a, 255)] * 3 + [a])
    save_webp(p("walkup", "lineup-matte.webp"), white, 90)
    # gaps between the five (column with the least body between two centres)
    cols = (a > 128).sum(0)
    centres = [0.2, 0.355, 0.505, 0.655, 0.81]
    gaps = []
    for c0, c1 in zip(centres, centres[1:]):
        i0, i1 = int(c0 * a.shape[1]), int(c1 * a.shape[1])
        gaps.append(round((i0 + int(np.argmin(cols[i0:i1]))) / a.shape[1], 4))
    print("  gaps between models:", gaps)


# ---------- 2. rugby turntable, even by angle ----------
def angles(clip):
    cap = cv2.VideoCapture(clip)
    widths = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        f = f[0:684, 32:1248]
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        h, s, v = hsv[..., 0].astype(int), hsv[..., 1], hsv[..., 2]
        band = ((h > 35) & (h < 130) & (s > 60) & (v > 40))[150:330]  # green/blue stripes, chest band
        xs = np.where(band.sum(0) > 8)[0]
        widths.append(xs.max() - xs.min() if len(xs) else 0)
    w = np.convolve(np.pad(np.array(widths, float), 2, mode="edge"), np.ones(5) / 5, mode="valid")
    n = len(w)
    # two profiles (narrowest) split the turn into front→side→back→side→front
    p1 = int(np.argmin(w[: n // 2]))
    p2 = n // 2 + int(np.argmin(w[n // 2 :]))
    back = p1 + int(np.argmax(w[p1:p2]))  # widest between the profiles = facing away (middle of the pause)
    back = (p1 + p2) // 2 if abs(back - (p1 + p2) // 2) > (p2 - p1) // 3 else back
    out = np.zeros(n)
    for lo, hi, base, sign in ((0, p1, 0, 1), (p1, back, 180, -1), (back, p2, 180, 1), (p2, n, 360, -1)):
        seg = w[lo : hi + 1]
        a, b = seg.max() / 2, w[p1 if lo < back else p2] / 2
        c2 = np.clip(((seg / 2) ** 2 - b**2) / max(a**2 - b**2, 1), 0, 1)
        out[lo : hi + 1] = base + sign * np.degrees(np.arccos(np.sqrt(c2)))
    return np.maximum.accumulate(out)  # never turn backwards


def turntable(slug):
    clip = p("turntable", f"{slug}.mp4")
    print("turntable", slug)
    theta = angles(clip)
    picks = []
    for k in range(FRAMES):
        target = k * 360 / FRAMES
        picks.append(int(np.argmin(np.abs(theta - target))))
    print("  frames:", picks)
    sel = "+".join(f"eq(n\\,{i})" for i in picks)
    out = p("turntable", slug)
    for sub, filters, q in (("", CROP, 74), ("m", f"{CROP},{WINDOW}", 72)):
        d = os.path.join(out, sub)
        os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            if f.startswith("frame_"):
                os.remove(os.path.join(d, f))
        subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", clip, "-vf", f"select='{sel}',{filters}", "-fps_mode", "passthrough", "-c:v", "libwebp", "-quality", str(q), os.path.join(d, "frame_%03d.webp")], check=True)
    return {"type": "frames", "base": f"/assets/turntable/{slug}", "frames": FRAMES, "mobileWindow": 0.44}


# ---------- 3. osseous: two sides → registered, colour-matched cut-outs ----------
def bbox(a):
    ys, xs = np.where(a > 128)
    return xs.min(), ys.min(), xs.max(), ys.max()


def garment(img):
    """Light, low-chroma pixels inside the person: the beige cotton (skips skin, hair, the dark print)."""
    lab = cv2.cvtColor(img[..., :3], cv2.COLOR_BGR2LAB).astype(float)
    m = (img[..., 3] > 240) & (lab[..., 0] > 140) & (np.abs(lab[..., 1] - 128) < 22) & (np.abs(lab[..., 2] - 128) < 40)
    return lab, m


def osseous():
    print("osseous turn")
    front = drop_reflection(cutout(p("turntable", "turn-osseous.jpg")))
    back = drop_reflection(cutout(p("turntable", "turn-osseous-back.jpg")))
    # register the back to the front: same height, feet on the same line, same centre
    fx0, fy0, fx1, fy1 = bbox(front[..., 3])
    bx0, by0, bx1, by1 = bbox(back[..., 3])
    s = (fy1 - fy0) / (by1 - by0)
    fc = (fx0 + fx1) / 2
    bc = (bx0 + bx1) / 2
    M = np.float32([[s, 0, fc - bc * s], [0, s, fy1 - by1 * s]])
    back = cv2.warpAffine(back, M, (front.shape[1], front.shape[0]), flags=cv2.INTER_LANCZOS4, borderValue=(0, 0, 0, 0))
    # colour-match the back to the front on the cotton itself (mean/std per Lab channel)
    lf, mf = garment(front)
    lb, mb = garment(back)
    lab = lb.copy()
    for c in range(3):
        mu_f, sd_f = lf[..., c][mf].mean(), lf[..., c][mf].std()
        mu_b, sd_b = lb[..., c][mb].mean(), lb[..., c][mb].std()
        lab[..., c] = (lb[..., c] - mu_b) * (sd_f / sd_b if c == 0 else 1) + mu_f
        print(f"  Lab[{c}] back {mu_b:.1f}+-{sd_b:.1f} -> front {mu_f:.1f}+-{sd_f:.1f}")
    back[..., :3] = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    # crop both to the same box around the person (axis = box centre)
    x0, y0, x1, y1 = bbox(np.maximum(front[..., 3], back[..., 3]))
    pad = 24
    half = int(max(fc - x0, x1 - fc)) + pad
    X0, X1 = int(fc) - half, int(fc) + half
    Y0, Y1 = max(0, y0 - pad), min(front.shape[0], y1 + pad)
    out = p("turntable", "osseous-tee")
    for name, img in (("front", front), ("back", back)):
        c = np.zeros((Y1 - Y0, X1 - X0, 4), np.uint8)
        sx0, sx1 = max(0, X0), min(img.shape[1], X1)
        c[:, sx0 - X0 : sx1 - X0] = img[Y0:Y1, sx0:sx1]
        c[..., :3][c[..., 3] == 0] = 0
        save_webp(os.path.join(out, f"{name}.webp"), c, 88)
    return {"type": "sides", "front": "/assets/turntable/osseous-tee/front.webp", "back": "/assets/turntable/osseous-tee/back.webp"}


# ---------- 4. cotton scene: full-body cut-out ----------
def trim(img, pad=8):
    x0, y0, x1, y1 = bbox(img[..., 3])
    img = img[max(0, y0 - pad) : y1 + pad, max(0, x0 - pad) : x1 + pad].copy()
    img[..., :3][img[..., 3] == 0] = 0
    return img


def figure(src):
    """Full-body cut-out of a walk-up end still: floor reflection and studio gaps removed, cropped to the person."""
    img = cutout(src)
    a, v = img[..., 3], img[..., :3].max(2)
    # white shoes, then the dark contact row under the soles: cut there (below it is the floor reflection)
    ys = np.where(a.max(1) > 128)[0]
    shoes, peak, cut = False, 0, None
    rows = range(int(ys.max() - 0.2 * (ys.max() - ys.min())), ys.max() + 1)
    mean = lambda y: v[y][a[y] > 128].mean() if (a[y] > 128).any() else 0
    for y in rows:
        shoes |= mean(y) > 150  # white shoes
        if shoes:
            peak = max(peak, mean(y))
            if mean(y) < max(80, 0.65 * peak):  # the dark contact row; walk down to its darkest line
                while y + 1 <= ys.max() and mean(y + 1) < mean(y):
                    y += 1
                cut = y
                break
    if cut:
        a[cut:] = 0
    # studio red showing through gaps (arm/torso, between the legs): strong red, almost no green/blue
    b, g, r = (img[..., k].astype(int) for k in range(3))
    a[(r > 60) & (g < 45) & (b < 55) & (r > 2.2 * g)] = 0
    img[..., 3] = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return trim(img, 6)


def cotton():
    print("cotton cut-out")
    save_webp(p("cotton", "model.webp"), figure(p("walkup", "model-1-end.jpg")), 90)


# ---------- 5. make your outfit: look models + garment cut-outs ----------
GARMENTS = ["heritage-rugby-polo", "linen-club-polo", "linen-club-polo-2", "crest-polo",
            "authentic-jogger", "revolutionary-jogger", "heavy-jogger"]


def outfit():
    """walkup/model-N-end.jpg → outfit/look-N.webp (the real look on the stage);
    products/<file>.jpg → outfit/<file>.webp garment cut-outs for the flat-lay. The Osseous photo is a lifestyle
    shot (a man at the court), so its tee is segmented out of the photo with the cloth model (upper-body class only)."""
    print("outfit")
    for n in range(1, 6):
        save_webp(p("outfit", f"look-{n}.webp"), figure(p("walkup", f"model-{n}-end.jpg")), 88)
    for name in GARMENTS:
        img = cutout(p("products", f"{name}.jpg"))
        # dark garments: the warm rust backdrop showing through gaps (between the legs) is keyed out
        lab = cv2.cvtColor(img[..., :3], cv2.COLOR_BGR2LAB).astype(int)
        if np.median(lab[..., 0][img[..., 3] > 240]) < 80:
            img[..., 3][(lab[..., 1] > 136) & (lab[..., 2] > 136)] = 0
            img[..., 3] = cv2.morphologyEx(img[..., 3], cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        save_webp(p("outfit", f"{name}.webp"), trim(img), 88)
    bgr = cv2.imread(p("products", "osseous-tee.jpg"))
    cloth = new_session("u2net_cloth_seg")
    rgba = np.array(remove(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB), session=cloth, post_process_mask=True))
    h = bgr.shape[0]
    a = rgba[:h, :, 3]  # cloth_seg stacks upper / lower / full masks vertically: the first is the top
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 128).astype(np.uint8))
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    a[lab != keep] = 0
    # the dark back print is not "cloth" to the model: fill the holes inside the tee
    solid = (a > 128).astype(np.uint8)
    flood = solid.copy()
    cv2.floodFill(flood, np.zeros((h + 2, bgr.shape[1] + 2), np.uint8), (0, 0), 1)
    a[(flood == 0)] = 255
    save_webp(p("outfit", "osseous-tee.webp"), trim(np.dstack([bgr, a])), 88)


# ---------- 7. floating tee (home scene 10) ----------
def tee():
    """products/extra-gandaberunda-tee.jpg → tee/gandaberunda.webp: cut out, rust backdrop keyed out of the edges,
    upscaled 2× (Lanczos + light unsharp) so the plane stays crisp at ~70svh on 2× screens. The print is untouched."""
    print("tee")
    img = trim(cutout(p("products", "extra-gandaberunda-tee.jpg")), 4)
    big = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
    rgb = big[..., :3].astype(np.float32)
    big[..., :3] = np.clip(rgb * 1.35 - cv2.GaussianBlur(rgb, (0, 0), 2.2) * 0.35, 0, 255).astype(np.uint8)
    save_webp(p("tee", "gandaberunda.webp"), big, 90)


# ---------- 6. turntable figure boxes (product page: figure placement, zoom boxes, tag arrow) ----------
def turnbox():
    """Person box per desktop turntable frame (x0, y0, x1, y1 as fractions) -> turntable.json "boxes". Mobile frames
    are the centre `mobileWindow` of the same frame, so the page maps x itself. The clip cuts the soles at the frame's
    bottom edge, so y1 is ~1 (the page mirrors the bottom strip as the floor reflection)."""
    path = p("turntable", "turntable.json")
    manifest = json.load(open(path))
    for slug, d in manifest.items():
        if d["type"] != "frames":
            continue
        boxes = []
        for k in range(d["frames"]):
            img = cv2.imread(p("turntable", slug, f"frame_{k + 1:03d}.webp"))
            a = remove(cv2.cvtColor(img, cv2.COLOR_BGR2RGB), session=session, only_mask=True)
            x0, y0, x1, y1 = bbox(a)
            h, w = a.shape
            boxes.append([round(x0 / w, 4), round(y0 / h, 4), round((x1 + 1) / w, 4), round((y1 + 1) / h, 4)])
        print(slug, boxes[0], boxes[18], boxes[36])
        d["boxes"] = boxes
    with open(path, "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    import sys

    steps = {"cotton": cotton, "outfit": outfit, "turnbox": turnbox, "tee": tee}
    if sys.argv[1:2] and sys.argv[1] in steps:
        steps[sys.argv[1]]()
        sys.exit()
    cotton()
    lineup()
    manifest = {"heritage-rugby-polo": turntable("heritage-rugby-polo"), "osseous-tee": osseous()}
    with open(p("turntable", "turntable.json"), "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
