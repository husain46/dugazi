"""Seamless dark concrete for the rail gallery wall: python scripts/concrete.py -> public/assets/rail/concrete.jpg
FFT-filtered noise is periodic by construction, so the tile repeats with no seams."""
import os

import cv2
import numpy as np

N = 512
rng = np.random.default_rng(7)
f = np.fft.fftfreq(N)
r = np.sqrt(f[:, None] ** 2 + f[None, :] ** 2) + 1e-6


def noise(beta, lo=0.0):
    spec = np.fft.fft2(rng.standard_normal((N, N))) / r**beta
    spec[r < lo] = 0
    n = np.real(np.fft.ifft2(spec))
    return (n - n.mean()) / n.std()


mottle = noise(1.6, 0.004)  # soft patches
grain = noise(1.1)  # sand / trowel marks (fine grain comes from the film-grain overlay)
pores = (noise(0.2) > 3.1).astype(np.float32)  # tiny air holes
pores = cv2.GaussianBlur(pores, (0, 0), 0.6)
v = 0.55 * mottle + 0.35 * grain - 2.2 * pores
base = np.array([16, 13, 28], np.float32)  # BGR ~ #1c0d10 (nero / deep wine)
img = base + v[..., None] * np.array([1.6, 1.5, 2.2], np.float32)
out = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "rail", "concrete.jpg")
cv2.imwrite(out, np.clip(img, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
print("wrote", out, os.path.getsize(out) // 1024, "KB")
