"""Outfit composites: put one model's joggers + sneakers on another model (no AI image generation).

    python scripts/outfits.py          (pip install opencv-python "rembg[cpu]" onnxruntime)

All five walkup/model-N-end.jpg share the studio, camera and pose style. For target T and a source S that wears the
wanted bottom:
  1. Segment both: person matte (rembg isnet) + clothes classes (SegFormer-B2 "clothes", ONNX: top / pants / shoes / arms).
  2. Clean plate for T: T's own studio, with the area behind his legs taken from the other four frames (low-frequency
     colour-corrected to T), leftovers inpainted.
  3. S's lower layer: trousers + shoes + floor reflection. Holes left by S's hands are filled with trousers-only colour
     + real fabric grain; the waistband is mirrored up under the hem so the target's top always overlaps it.
  4. Warp: S's hem curve -> T's hem curve (per column), soles -> soles; horizontally hip span -> hip span, blending into
     a per-foot shift so each shoe lands on T's foot.
  5. Composite over the plate: contact shadow, the trousers, a soft hem shadow, then T's own top / arms / hands on top.
Writes public/assets/outfits/m<T>-<bottom>.jpg (same size as the end frames) + .webp stage cut-out (prep.figure).
Every result was checked by eye; JOBS lists only the ones that passed.
"""
import os
import sys
import urllib.request

import cv2
import numpy as np
import onnxruntime as ort
from rembg import new_session, remove

sys.path.insert(0, os.path.dirname(__file__))
from prep import figure, save_webp  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets")
CACHE = os.environ.get("DZ_CACHE", "D:/dz-tmp/outfits")  # segmentation cache + model (C: is full)
MODEL_URL = "https://huggingface.co/mattmdjaga/segformer_b2_clothes/resolve/main/onnx/model.onnx"
SOLE = {1: 903, 2: 878, 3: 889, 4: 854, 5: 868}  # y of the contact line under the sneakers (measured)
H, W = 941, 1671  # end frames are 1671 or 1672 wide; the extra column is copied back
TOP, PANTS, SHOES, ARMS = (4,), (6,), (9, 10), (14, 15)
# name, target model, source model (who wears that bottom)
JOBS = [("m1-revolutionary", 1, 2), ("m1-heavy", 1, 5), ("m2-authentic", 2, 3), ("m2-heavy", 2, 5),
        ("m3-revolutionary", 3, 2), ("m3-heavy", 3, 5), ("m4-authentic", 4, 3), ("m4-heavy", 4, 5),
        ("m5-authentic", 5, 3), ("m5-revolutionary", 5, 2)]
p = lambda *a: os.path.join(ROOT, *a)
yy = np.arange(H)[:, None]


# ---------- 1. segmentation (cached) ----------
def segment(n):
    lab_f, mat_f = os.path.join(CACHE, f"lab{n}.png"), os.path.join(CACHE, f"person{n}.png")
    if os.path.exists(lab_f) and os.path.exists(mat_f):
        return cv2.imread(lab_f, 0), cv2.imread(mat_f, 0)
    os.makedirs(CACHE, exist_ok=True)
    model = os.path.join(CACHE, "segformer.onnx")
    if not os.path.exists(model):
        print("  downloading segformer clothes model")
        urllib.request.urlretrieve(MODEL_URL, model)
    bgr = cv2.imread(p("walkup", f"model-{n}-end.jpg"))
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    matte = np.array(remove(rgb, session=new_session("isnet-general-use"), post_process_mask=True))[..., 3]
    sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    mean, std = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])

    def logits(im):
        h, w = im.shape[:2]
        x = (cv2.resize(im, (512, 512), interpolation=cv2.INTER_CUBIC) / 255 - mean) / std
        out = sess.run(None, {"pixel_values": x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
        return np.stack([cv2.resize(c, (w, h)) for c in out])

    ys, xs = np.where(matte > 128)
    x0, x1 = max(0, xs.min() - 60), min(bgr.shape[1], xs.max() + 60)
    crop = rgb[:, x0:x1]
    # two overlapping tiles (more pixels per class) averaged with one whole-body pass
    lg, wt = np.zeros((18, H, x1 - x0), np.float32), np.zeros((H, 1), np.float32)
    for t0, t1 in ((0, 560), (330, H)):
        lg[:, t0:t1] += logits(crop[t0:t1])
        wt[t0:t1] += 1
    lg = (lg / wt[None] + logits(crop)) / 2
    lab = np.zeros(bgr.shape[:2], np.uint8)
    lab[:, x0:x1] = lg.argmax(0)
    lab[matte < 100] = 0
    cv2.imwrite(lab_f, lab)
    cv2.imwrite(mat_f, matte)
    return lab, matte


def load(n):
    lab, matte = segment(n)
    img = cv2.imread(p("walkup", f"model-{n}-end.jpg"))
    full = img.shape[1]
    lab, a, img = lab[:, :W], matte[:, :W].astype(np.float32) / 255, img[:, :W].astype(np.float32)
    sole = SOLE[n]
    P, Sh, T = np.isin(lab, PANTS), np.isin(lab, SHOES), np.isin(lab, TOP)
    cx = int(np.median(np.where(P)[1]))
    hem = int(np.where(T[:, cx - 25 : cx + 25].any(1))[0].max())
    # hem curve: lowest top pixel per column (sleeve edges ignored, flat past the sides, smoothed)
    hc = np.full(W, np.nan)
    for x in np.where(T.any(0))[0]:
        v = np.where(T[:, x])[0].max()
        if v > hem - 45:
            hc[x] = v
    xs = np.arange(W)
    g = ~np.isnan(hc)
    hc = np.clip(np.interp(xs, xs[g], hc[g]), hem - 45, hem + 25)
    hc = cv2.GaussianBlur(hc.reshape(1, -1).astype(np.float32), (0, 0), 9).ravel()
    sy, sx = np.where(Sh & (yy <= sole) & (yy > sole - 45))
    rows = range(int(hem + 0.45 * (sole - hem)), int(hem + 0.6 * (sole - hem)))
    return dict(img=img, lab=lab, a=a, sole=sole, hem=hem, hc=hc, full=full,
                fl=float(sx[sx < cx].mean()), fr=float(sx[sx >= cx].mean()),
                hl=np.median([np.where(P[y])[0].min() for y in rows]), hr=np.median([np.where(P[y])[0].max() for y in rows]))


# ---------- helpers ----------
def lowfill(v, m, s):
    """Normalized convolution: v's colour spread from the pixels in m only."""
    m = m.astype(np.float32)
    return cv2.GaussianBlur(v * m[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(m, (0, 0), s), 1e-3)[..., None]


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


# ---------- 2. clean plate ----------
def plate(t, others):
    k = np.ones((27, 27), np.uint8)  # stay clear of the soft matte halo
    bt = cv2.erode((t["a"] < 0.03).astype(np.uint8), k) > 0
    acc, wsum = np.zeros_like(t["img"]), np.zeros((H, W), np.float32)
    for o in others:
        bo = cv2.erode((o["a"] < 0.03).astype(np.uint8), k) > 0
        acc += (o["img"] + lowfill(t["img"] - o["img"], bt & bo, 18)) * bo[..., None]
        wsum += bo
    est = np.where(bt[..., None], t["img"], acc / np.maximum(wsum, 1)[..., None])
    hole = ((wsum == 0) & ~bt).astype(np.uint8)
    return cv2.inpaint(np.clip(est, 0, 255).astype(np.uint8), hole, 9, cv2.INPAINT_TELEA).astype(np.float32)


# ---------- 3. the source's trousers + shoes + reflection ----------
def lower_layer(s):
    img, lab = s["img"].copy(), s["lab"]
    P, Sh, Hn = np.isin(lab, PANTS), np.isin(lab, SHOES), np.isin(lab, ARMS)
    # trouser outline per row; the edges hidden under a hand are interpolated from the rows around it
    ys = np.arange(H)
    rng = (ys >= s["hem"] - 30) & (ys < s["sole"])
    l, r = np.full(H, np.nan), np.full(H, np.nan)
    for y in ys[rng]:
        xs = np.where(P[y])[0]
        if len(xs) < 20:
            continue
        l[y], r[y] = xs.min(), xs.max()
        hx = np.where(Hn[y])[0]
        if len(hx):
            if (np.abs(hx - l[y]) < 4).any() or hx.min() < l[y]:
                l[y] = np.nan
            if (np.abs(hx - r[y]) < 4).any() or hx.max() > r[y]:
                r[y] = np.nan
    for v in (l, r):
        g = ~np.isnan(v) & rng
        v[rng] = np.interp(ys[rng], ys[g], v[g])
    hull = np.zeros_like(P)
    for y in ys[rng]:
        hull[y, int(l[y]) : int(r[y]) + 1] = True
    hull &= ~(cv2.dilate((hull & ~P & ~Hn).astype(np.uint8), np.ones((3, 3))) > 0)  # keep the gap between the legs
    # holes left by his hands (and their shadows): trousers-only colour + grain from lower down the leg
    F = (Hn | (~np.isin(lab, (0,) + PANTS + SHOES) & (yy > s["hem"]))) & hull & (yy < s["sole"] - 60)
    F = (cv2.dilate(F.astype(np.uint8), np.ones((13, 13))) > 0) & hull
    Pk = P & ~F
    hp = img - cv2.GaussianBlur(img, (0, 0), 2.5)
    inner = cv2.erode(Pk.astype(np.uint8), np.ones((15, 15)))
    grain = np.clip(np.roll(hp, -80, axis=0), -18, 18) * np.roll(inner, -80, axis=0)[..., None]
    img = np.where(F[..., None], lowfill(img, Pk, 7) + grain, img)
    alpha = np.where(P | F | Sh, np.maximum(s["a"], F * 1.0), 0).astype(np.float32)
    alpha = np.where((yy >= s["sole"]) & (s["a"] > 0), s["a"], alpha)  # floor reflection
    # waistband: mirror the fabric upward under the hem (the first rows under his hem carry his top's colour)
    ext = np.zeros((H, W), np.float32)
    Pb = P | F
    for x in np.where(Pb.any(0))[0]:
        y0 = np.where(Pb[:, x])[0].min()
        if y0 < s["hem"] + 40:
            y0 += 7
            e = max(0, y0 - 57)
            img[e:y0, x] = img[y0 + 2 : y0 + 2 + (y0 - e), x][::-1]
            alpha[e:y0, x] = ext[e:y0, x] = 1
    return img, cv2.GaussianBlur(alpha, (0, 0), 0.7), ext


# ---------- 4. warp source -> target ----------
def warp(s, t, img, alpha):
    k = (t["hr"] - t["hl"]) / (s["hr"] - s["hl"])
    cs, ct = (s["hl"] + s["hr"]) / 2, (t["hl"] + t["hr"]) / 2
    dL = t["fl"] - (ct + k * (s["fl"] - cs))
    dR = t["fr"] - (ct + k * (s["fr"] - cs))
    xs = np.arange(W, dtype=np.float32)
    sm = smooth((xs - (s["fl"] + 0.3 * (s["fr"] - s["fl"]))) / (0.4 * (s["fr"] - s["fl"])))
    hips = ct + k * (xs - cs)
    feet = hips + dL * (1 - sm) + dR * sm
    mapx = np.zeros((H, W), np.float32)
    for y in range(H):
        w = smooth(((y - t["hem"]) / (t["sole"] - t["hem"]) - 0.45) / 0.55)
        mapx[y] = np.interp(xs, hips * (1 - w) + feet * w, xs)  # invert the forward map
    th, sh = t["hc"][None, :], np.interp(mapx, xs, s["hc"])
    mapy = (sh + (yy - th) / (t["sole"] - th) * (s["sole"] - sh)).astype(np.float32)
    return (cv2.remap(img, mapx, mapy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT),
            cv2.remap(alpha, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT))


# ---------- 5. composite ----------
def composite(t, s, others):
    lab = t["lab"]
    clear = np.isin(lab, PANTS + SHOES) | ((yy >= t["hem"] - 10) & (t["a"] > 0.02))
    clear = cv2.GaussianBlur(cv2.dilate(clear.astype(np.uint8), np.ones((23, 23))).astype(np.float32), (0, 0), 6)[..., None]
    base = t["img"] * (1 - clear) + plate(t, others) * clear
    img, alpha, ext = lower_layer(s)
    # light: match the studio brightness around the legs (luminance only, gentle)
    ring = np.zeros((H, W), bool)
    ring[560:900, 620:1080] = True
    lum = lambda v: (v * [0.114, 0.587, 0.299]).sum(-1).mean()
    gain = float(np.clip(lum(t["img"][ring & (t["a"] < 0.02)]) / lum(s["img"][ring & (s["a"] < 0.02)]), 0.9, 1.1))
    wi, wa = warp(s, t, np.dstack([img * (1 + 0.6 * (gain - 1)), ext * 255]), alpha)
    we, wi = np.clip(wi[..., 3] / 255, 0, 1), wi[..., :3]
    # the mirrored waistband may only show under his top (or where his old trousers were)
    cover = cv2.GaussianBlur(cv2.dilate(np.isin(lab, TOP + PANTS).astype(np.uint8), np.ones((9, 9))).astype(np.float32), (0, 0), 2)
    wa = wa * (1 - we * (1 - cover))
    shadow = np.zeros((H, W), np.float32)
    for fx in (t["fl"], t["fr"]):
        cv2.ellipse(shadow, (int(fx), t["sole"] - 2), (48, 9), 0, 0, 360, 1, -1)
    base = base * (1 - cv2.GaussianBlur(shadow, (0, 0), 6)[..., None] * 0.45)
    out = base * (1 - wa[..., None]) + wi * wa[..., None]
    # his own top, arms, hands, head on top
    up = (~np.isin(lab, (0,) + PANTS + SHOES) & (yy < t["sole"] - 15)).astype(np.uint8)
    pm = t["img"][np.isin(lab, PANTS)].mean(0)
    dist = np.linalg.norm(t["img"] - pm, axis=2)
    for cls in (ARMS, TOP):  # fingertips / hem pixels labelled "pants": take them back by colour
        cm = np.isin(lab, cls) & (yy > t["hem"] - 60) & (yy < t["sole"] - 60)
        if cm.sum() < 200:
            continue
        du = np.linalg.norm(t["img"] - t["img"][cm].mean(0), axis=2)
        near = cv2.dilate(np.isin(lab, cls).astype(np.uint8), np.ones((9, 9))) > 0
        up[near & (t["a"] > 0.5) & np.isin(lab, PANTS) & (du < 0.6 * dist) & (dist > 40) & (yy < t["sole"] - 60)] = 1
    if pm.mean() < 70:  # dark old trousers: drop their pixels caught in the arm labels
        up[(yy > t["hem"] - 25) & (dist < 38) & np.isin(lab, ARMS)] = 0
    up = cv2.erode((cv2.GaussianBlur(up.astype(np.float32), (0, 0), 4) > 0.55).astype(np.uint8), np.ones((5, 5)))
    ua = cv2.GaussianBlur(up.astype(np.float32), (0, 0), 1.4) * np.clip(t["a"] * 1.2, 0, 1)
    hem_shadow = np.roll(cv2.GaussianBlur(up.astype(np.float32), (0, 0), 5), 6, axis=0) * (yy > t["hem"] - 40)
    out = out * (1 - 0.38 * hem_shadow[..., None] * wa[..., None])
    out = out * (1 - ua[..., None]) + t["img"] * ua[..., None]
    return np.clip(out, 0, 255).astype(np.uint8)


if __name__ == "__main__":
    only = sys.argv[1:]
    print("outfits: segmenting")
    M = {n: load(n) for n in range(1, 6)}
    os.makedirs(p("outfits"), exist_ok=True)
    for name, tn, sn in JOBS:
        if only and name not in only:
            continue
        res = composite(M[tn], M[sn], [M[n] for n in M if n != tn])
        if M[tn]["full"] > W:
            res = np.hstack([res, cv2.imread(p("walkup", f"model-{tn}-end.jpg"))[:, W:]])
        jpg = p("outfits", f"{name}.jpg")
        cv2.imwrite(jpg, res, [cv2.IMWRITE_JPEG_QUALITY, 92])
        print("  wrote", f"outfits/{name}.jpg")
        cut = figure(jpg)
        # the studio-red key can punch specks into dark trousers: fill small enclosed holes (not the arm gaps)
        n, cc, stats, _ = cv2.connectedComponentsWithStats((cut[..., 3] < 128).astype(np.uint8), connectivity=4)
        for i in range(1, n):
            x, y, w, h, area = stats[i]
            if area < 400 and x > 0 and y > 0 and x + w < cut.shape[1] and y + h < cut.shape[0]:
                cut[..., 3][cc == i] = 255
        save_webp(p("outfits", f"{name}.webp"), cut, 88)
