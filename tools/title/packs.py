#!/usr/bin/env python3
"""Blend the ambientCG packs into the title screen's materials, tinted to KC's palette.
Colour goes in NAME.webp; NAME_n.webp holds slope (red/green), height (blue), smoothness (alpha).
usage: packs.py RELIEF_DIR PACK_DIR OUT_DIR"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
rel, packs, out = map(Path, sys.argv[1:]); out.mkdir(parents=True, exist_ok=True)
def rd(n, k):
    p = packs / f"{n}_1K-JPG" / f"{n}_1K-JPG_{k}.jpg"
    return np.asarray(Image.open(p).convert("RGB" if k in ("Color", "NormalGL") else "L")).astype(np.float32)/255
def save(n, a, q=82): Image.fromarray((np.clip(a, 0, 1)*255).astype(np.uint8)).save(out / f"{n}.webp", quality=q, method=6, exact=True)
def slope(h, k): return -cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3)*k, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3)*k
def tint(c, mean, con=1., sat=1.):                      # move a pack's colour to a chosen average
    g = c.mean(2, keepdims=True); c = g + (c-g)*sat
    return np.array(mean, np.float32)*(1 + (c/c.mean((0, 1)) - 1)*con)
def pack(n, src, mean, con, sat, gain, depth, base=None, smooth=1.):
    d, nm = rd(src, "Displacement"), rd(src, "NormalGL")*2-1
    sx, sy = slope(cv2.GaussianBlur(d, (0, 0), .8), gain)
    level = np.percentile(d, 75) if base is None else base
    ht = np.clip(.667 + (d-level)*depth, .05, 1)
    s = np.clip((1-rd(src, "Roughness"))*smooth*1.6, .12, 1)
    save(n, tint(rd(src, "Color"), mean, con, sat))
    save(n+"_n", np.dstack([(nm[..., 0]+sx)*.5+.5, (nm[..., 1]+sy)*.5+.5, ht, s]), 86)
pack("concrete", "Concrete036", [.50, .485, .44], 1.5, .7, 2.2, .9)
pack("wreck", "Concrete042C", [.545, .50, .435], 1.15, 1.1, .25, .6, .95)
pack("metal", "Metal053C", [.27, .185, .14], .85, .95, 3., 1.2, smooth=1.1)
pack("pipe", "Metal062C", [.40, .385, .34], 1.1, .8, 2., 1.4, smooth=1.1)
# mattress leather (Poly Haven); its slope map is an .exr
L = packs / "leather" / "textures"
c = np.asarray(Image.open(L / "fabric_leather_01_diff_1k.jpg").convert("RGB")).astype(np.float32)/255
ro = np.asarray(Image.open(L / "fabric_leather_01_rough_1k.jpg").convert("L")).astype(np.float32)/255
d = cv2.imread(str(L / "fabric_leather_01_disp_1k.png"), cv2.IMREAD_UNCHANGED)[..., 0].astype(np.float32)/65535
import OpenEXR
nm = np.asarray(OpenEXR.File(str(L / "fabric_leather_01_nor_gl_1k.exr"), separate_channels=False).parts[0].channels["RGB"].pixels).astype(np.float32)[..., :3]*2-1
nm[..., :2] -= nm[..., :2].mean((0, 1))              # level it, or the whole bed looks tilted to the light
c, ro, nm = (cv2.resize(x, (640, 640), interpolation=cv2.INTER_AREA) for x in (c, ro, nm))
g = c.mean(2); crack = np.clip((g - cv2.GaussianBlur(g, (0, 0), 6))*2.2, -.3, .15)
save("leather", tint(c, [.335, .19, .145], 1.35, .85))
save("leather_n", np.dstack([nm[..., 0]*.9+.5, nm[..., 1]*.9+.5, .667+crack, np.clip((1-ro)*2.4, .15, 1)]), 86)
# wire mesh, enlarged so single links can be read
c, o, d = rd("Chainmail003", "Color"), rd("Chainmail003", "Opacity"), rd("Chainmail003", "Displacement")
print("mesh solid", round(float(o.mean()), 2)); z = 256
c, o, d = (cv2.resize(a[:z, :z], (512, 512), interpolation=cv2.INTER_CUBIC) for a in (c, o, d))
o = np.minimum(o, np.clip((d-.22)/.12, 0, 1))
save("mesh", np.dstack([tint(c, [.3, .27, .23], 1, .6), o]), 88)
sx, sy = slope(d, .5); save("mesh_n", np.dstack([sx*.5+.5, sy*.5+.5, .5+d*.3, np.full_like(d, .9)]))
# KC's own surfaces; peeling plaster goes on bare wall only, never over his fittings
pc, pd, pn = rd("Plaster007", "Color"), rd("Plaster007", "Displacement"), rd("Plaster007", "NormalGL")*2-1
for n in ("wallA", "wallB", "doorR", "doorB", "floor", "sheet"):
    a, m = (np.asarray(Image.open(rel / f"{n}{k}.jpg").convert("RGB")).astype(np.float32)/255 for k in ("", "_n"))
    H, W = a.shape[:2]
    if n.startswith("wall"):
        f = lambda x: np.tile(cv2.resize(x, (1024, 1024)), (1, 2) + (1,)*(x.ndim-2))[:H, :W]
        g = a.mean(2); bare = cv2.GaussianBlur(((g > .43) & (np.abs(g-cv2.GaussianBlur(g, (0, 0), 25)) < .13)).astype(np.float32), (0, 0), 5)
        bare *= np.clip((H*.625-np.arange(H))/14, 0, 1)[:, None]; bare = np.clip(bare*1.5-.45, 0, 1)
        C, D, N = f(pc), f(pd), f(pn); lum = C.mean(2)/pc.mean(); hole = np.clip((np.median(pd)-D)*7, 0, 1)
        k = bare[..., None]; mul = (1+(lum-1)*1.5)*(1-hole*.45)
        a = a*(1-k) + a*mul[..., None]*k
        m[..., 0] += N[..., 0]*.42*bare; m[..., 1] += N[..., 1]*.42*bare; m[..., 2] += np.clip((D-np.median(pd))*1.1, -.35, .2)*bare
    save(n, a); save(n+"_n", np.dstack([m, np.ones((H, W), np.float32)]), 84)
Image.open(rel / "logo.png").save(out / "logo.webp", quality=90, exact=True)
