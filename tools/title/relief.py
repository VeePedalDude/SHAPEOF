#!/usr/bin/env python3
"""Smooth the pixel steps out of the textures and work out surface relief.
Writes NAME.jpg (colour) and NAME_n.jpg (red/green = slope, blue = height).
usage: relief.py TEXTURE_DIR OUT_DIR"""
import sys
from pathlib import Path
import cv2, numpy as np
src, out = map(Path, sys.argv[1:]); out.mkdir(parents=True, exist_ok=True)
DEPTH = {"wallA": 5, "wallB": 5, "doorR": 6, "doorB": 6, "floor": 5, "concrete": 5, "metal": 4, "sheet": 6}
rng = np.random.default_rng(5)
for n, k in DEPTH.items():
    a = cv2.imread(str(src / f"{n}.jpg")); h, w = a.shape[:2]
    s = 1024 / max(h, w) if n in ("concrete", "metal", "sheet") else 2
    a = cv2.GaussianBlur(a, (0, 0), 1.1)
    a = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
    a = cv2.bilateralFilter(a, 9, 28, 7)
    H, W = a.shape[:2]
    fine = sum(cv2.resize(rng.standard_normal((H//d, W//d)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)*g for d, g in ((1, .5), (2, .5), (5, .5), (14, .5)))
    g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32)
    local = g - cv2.GaussianBlur(g, (0, 0), 38)            # dark lines and gaps sit lower than what surrounds them
    ht = np.clip(cv2.GaussianBlur(local, (0, 0), 1.6)/60, -1, .5) + fine*.022
    gx, gy = cv2.Sobel(ht, cv2.CV_32F, 1, 0, ksize=3)*k/4, cv2.Sobel(ht, cv2.CV_32F, 0, 1, ksize=3)*k/4
    l = np.sqrt(gx*gx + gy*gy + 1)
    nm = np.dstack([(ht+1)/1.5, gy/l*.5+.5, -gx/l*.5+.5])
    cv2.imwrite(str(out / f"{n}_n.jpg"), np.clip(nm*255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
    a = np.clip(a*(1+fine[..., None]*.045), 0, 255).astype(np.uint8)
    cv2.imwrite(str(out / f"{n}.jpg"), a, [cv2.IMWRITE_JPEG_QUALITY, 86])
L = cv2.imread(str(src / "logo.png"), -1).astype(np.float32)
al = L[..., 3:]/255; pm = np.dstack([L[..., :3]*al, al])        # smooth colour and edge together, so no dark fringe
pm = cv2.resize(cv2.GaussianBlur(pm, (0, 0), 1.5), None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC)
al = np.clip(pm[..., 3:], 1e-3, 1); col = np.clip(pm[..., :3]/al, 0, 255)
cv2.imwrite(str(out / "logo.png"), np.dstack([col, np.clip((al-.18)/.55, 0, 1)*255]).astype(np.uint8))
