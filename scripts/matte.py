"""Clean, sharp model cut-outs (no rembg download: uses the person mattes cached by scripts/outfits.py).

    python scripts/matte.py            looks + composites
    python scripts/matte.py looks      walkup/model-N-end.jpg → outfit/look-N.webp (+ cotton/model.webp = look 1)
    python scripts/matte.py composites outfits/m*-*.webp, edges cleaned + 2× (skips files already done)
    python scripts/matte.py hero       film/hero-cutout.webp: cut the photo background left in the arm/torso gap

Edges: the matte is smoothed before it is thresholded (rounds the stair-steps), upsampled 2×, then feathered ~1.5 px,
so the contour is anti-aliased at any size. Edge pixels get the colour of the body just inside them (normalised
convolution), so no studio-red / dark halo shows on a new background. RGB: Lanczos 2× + a light unsharp.
The source stills are 941 px tall; 2× gives ~1770 px, enough for a 3× phone without the browser upscaling.
"""
import glob
import os
import sys

import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
CACHE = os.environ.get("DZ_CACHE", "D:/dz-tmp/outfits")  # person mattes from outfits.py (C: is full)
p = lambda *a: os.path.join(ROOT, *a)


def reflection_cut(bgr, a):
    """White shoes, then the dark contact row under the soles: everything below is the floor reflection."""
    v = bgr.max(2)
    ys = np.where(a.max(1) > 128)[0]
    mean = lambda y: v[y][a[y] > 128].mean() if (a[y] > 128).any() else 0
    shoes, peak = False, 0
    for y in range(int(ys.max() - 0.2 * (ys.max() - ys.min())), ys.max() + 1):
        shoes |= mean(y) > 150
        if shoes:
            peak = max(peak, mean(y))
            if mean(y) < max(80, 0.65 * peak):
                while y + 1 <= ys.max() and mean(y + 1) < mean(y):
                    y += 1
                a[y:] = 0
                break
    return a


def keep_body(m):
    """Largest blobs only (drops specks), holes inside the body filled."""
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        big = stats[1:, cv2.CC_STAT_AREA].max()
        m = np.isin(lab, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > big * 0.02]).astype(np.uint8)
    inv = (1 - m).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):  # small enclosed holes (not the gaps between arm and torso)
        if stats[i, cv2.CC_STAT_AREA] < 60:
            m[lab == i] = 1
    return m


def clean(bgr, a, scale=2):
    """BGR + soft alpha (uint8) → BGRA at `scale`, smooth anti-aliased edge, decontaminated colour."""
    m = keep_body((a > 128).astype(np.uint8))
    # smooth the contour: blur the mask, upsample, re-threshold (sub-pixel rounding), then feather
    f = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9)
    h, w = m.shape
    H, W = h * scale, w * scale
    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_CUBIC)
    hard = (f > 0.5).astype(np.float32)
    alpha = cv2.GaussianBlur(hard, (0, 0), 0.75 * scale)
    alpha = np.clip((alpha - 0.5) * 1.6 + 0.5, 0, 1)  # ~1.5 px ramp at 1×, fully solid inside
    rgb = cv2.resize(bgr, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    blur = cv2.GaussianBlur(rgb, (0, 0), 1.0)
    rgb = np.clip(rgb + 0.45 * (rgb - blur), 0, 255)
    # decontaminate: colour of pixels near/outside the edge = mean colour of the body just inside
    inner = cv2.erode(hard, np.ones((2 * scale + 1, 2 * scale + 1), np.uint8))
    s = 3.0 * scale
    num = cv2.GaussianBlur(rgb * inner[..., None], (0, 0), s)
    den = cv2.GaussianBlur(inner, (0, 0), s)[..., None]
    fill = num / np.maximum(den, 1e-4)
    rgb = np.where(inner[..., None] > 0.5, rgb, np.where(den > 1e-3, fill, rgb))
    out = np.dstack([rgb, alpha * 255]).round().astype(np.uint8)
    out[..., :3][out[..., 3] == 0] = 0
    return out


def trim(img, pad=12):
    ys, xs = np.where(img[..., 3] > 8)
    return img[max(0, ys.min() - pad) : ys.max() + pad, max(0, xs.min() - pad) : xs.max() + pad]


def save(path, img, q=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    cv2.imwrite(path, img, [cv2.IMWRITE_WEBP_QUALITY, q])
    print("  wrote", os.path.relpath(path, ROOT), img.shape[1], "x", img.shape[0], f"{os.path.getsize(path) // 1024} KB")


def looks():
    print("looks")
    for n in range(1, 6):
        bgr = cv2.imread(p("walkup", f"model-{n}-end.jpg"))
        a = cv2.imread(os.path.join(CACHE, f"person{n}.png"), cv2.IMREAD_GRAYSCALE)
        a = reflection_cut(bgr, a.copy())
        # studio red showing through gaps (arm/torso, between the legs)
        b, g, r = (bgr[..., k].astype(int) for k in range(3))
        a[(r > 60) & (g < 45) & (b < 55) & (r > 2.2 * g)] = 0
        img = trim(clean(bgr, a))
        save(p("outfit", f"look-{n}.webp"), img)
        if n == 1:
            save(p("cotton", "model.webp"), img)


def composites():
    print("composites")
    for f in sorted(glob.glob(p("outfits", "m*-*.webp"))):
        img = cv2.imread(f, cv2.IMREAD_UNCHANGED)
        if img.shape[0] > 1400:
            continue  # already cleaned
        save(f, trim(clean(img[..., :3], img[..., 3])))


# the hero cut-out (1280×1600) kept a sliver of the original backdrop between his right arm and torso
HERO_GAP = [(866, 1030), (880, 1052), (895, 1082), (913, 1146), (904, 1182), (897, 1190), (886, 1140), (866, 1046)]


def hero():
    print("hero")
    f = p("film", "hero-cutout.webp")
    img = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    hole = np.zeros(img.shape[:2], np.uint8)
    cv2.fillPoly(hole, [np.array(HERO_GAP, np.int32)], 255)
    hole = cv2.GaussianBlur(cv2.dilate(hole, np.ones((3, 3), np.uint8)), (0, 0), 1.2)  # ~1.5 px feather
    img[..., 3] = (img[..., 3] * (1 - hole / 255.0)).astype(np.uint8)
    save(f, img)


if __name__ == "__main__":
    steps = {"looks": looks, "composites": composites, "hero": hero}
    for name in sys.argv[1:] or ("looks", "composites"):
        steps[name]()
