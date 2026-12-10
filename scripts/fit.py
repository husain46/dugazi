"""Hanger fit for every top cut-out (public/assets/outfit/*.webp) -> public/assets/outfit/fit.json.

From the alpha: the neckline (collar top centre) and the left / right shoulder seams. The seam's x is the body edge
(the hem width: the body hangs straight below the shoulders), its y is the top contour there. The shoulder slope is
a line fit to the top contour between the collar edge and the seam, both sides averaged.
All values are fractions of the image (x / w, y / h) except `slope` (dy/dx in pixels, so independent of scale).
The rail (src/lib/rail.ts) reads this to size and angle each hanger so it sits inside the shirt.

usage: python scripts/fit.py [--debug DIR]   (DIR gets an overlay png per garment)
"""

import json
import os
import sys

import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "outfit")
BOTTOMS = ("jogger", "pants", "shorts")


def fit(a):
    m = a[:, :, 3] > 128
    h, w = m.shape
    ys, xs = np.nonzero(m)
    y0, y1 = ys.min(), ys.max()
    gh = y1 - y0
    top = np.where(m.any(0), m.argmax(0), 10**6)  # first opaque row per column

    # collar: the columns within 3% of the garment height of the highest point
    collar = np.nonzero(top <= top.min() + 0.03 * gh)[0]
    cl, cr = collar.min(), collar.max()
    nx = (cl + cr) / 2
    ny = float(np.median(top[collar]))

    # body edges at the hem (88-94% down: below the sleeves, above any curved hem corner)
    rows = m[int(y0 + 0.88 * gh) : int(y0 + 0.94 * gh)]
    cols = np.nonzero(rows.any(0))[0]
    bl, br = cols.min(), cols.max()

    # hanger: the neck junction sits inside the collar band, the arm tips at 90% of the shoulder width, just under
    # the shoulder contour. The arm slope is the mean of both sides, then the junction drops until both arms clear
    # the contour everywhere (so no steel shows above the shoulders).
    hs = 0.9 * (br - bl) / 2
    jy = ny + 0.045 * gh
    inset = 0.03 * gh
    tips = [(nx - hs, top[int(round(nx - hs))] + inset), (nx + hs, top[int(round(nx + hs))] + inset)]
    slope = float(np.mean([(ty - jy) / hs for _, ty in tips]))
    for d in (-1, 1):
        xr = np.arange(int(nx + d * 0.25 * hs), int(nx + d * hs), d)  # from the collar edge out
        need = top[xr] + 0.012 * gh - slope * np.abs(xr - nx)  # junction y that keeps this column covered
        jy = max(jy, float(need.max()))
    return {
        "nx": round(float(nx) / w, 4),
        "ny": round(ny / h, 4),
        "jy": round(float(jy) / h, 4),
        "hs": round(float(hs) / w, 4),
        "slope": round(slope, 4),
        "sl": [round(float(bl) / w, 4), round(float(top[bl]) / h, 4)],
        "sr": [round(float(br) / w, 4), round(float(top[br]) / h, 4)],
    }


def main():
    debug = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
    out = {}
    for f in sorted(os.listdir(ROOT)):
        name = f[:-5]
        if not f.endswith(".webp") or name.startswith("look-") or any(b in name for b in BOTTOMS):
            continue
        a = cv2.imread(os.path.join(ROOT, f), cv2.IMREAD_UNCHANGED)
        out[name] = r = fit(a)
        print(name, r)
        if debug:
            os.makedirs(debug, exist_ok=True)
            h, w = a.shape[:2]
            v = a[:, :, :3].copy()
            v[a[:, :, 3] < 128] = (40, 20, 30)
            n = (int(r["nx"] * w), int(r["jy"] * h))
            for s, d in (("sl", -1), ("sr", 1)):
                cv2.circle(v, (int(r[s][0] * w), int(r[s][1] * h)), 5, (0, 0, 255), -1)
                hs = r["hs"] * w
                cv2.line(v, n, (int(n[0] + d * hs), int(n[1] + hs * r["slope"])), (0, 255, 255), 2)
            cv2.circle(v, n, 5, (255, 0, 0), -1)
            cv2.imwrite(os.path.join(debug, f"{name}.png"), v)
    with open(os.path.join(ROOT, "fit.json"), "w") as fh:
        json.dump(out, fh, indent=1)


if __name__ == "__main__":
    main()
