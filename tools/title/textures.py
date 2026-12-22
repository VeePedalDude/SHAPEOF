#!/usr/bin/env python3
"""Flatten KC's isometric room painting into wall/floor/door textures, and lift
the title lettering off the title painting.
usage: textures.py ARTWORK_DIR OUT_DIR"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageFont, ImageDraw
art, out = map(Path, sys.argv[1:3]); out.mkdir(parents=True, exist_ok=True)
room = cv2.imread(str(art / "Locked hospital room with floor blanket.png"))[:, :, :3]
K = 1333 / 512
def flat(quad, w, h):
    m = cv2.getPerspectiveTransform(np.float32(quad) * K, np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv2.warpPerspective(room, m, (w, h), flags=cv2.INTER_AREA)
def save(n, a): cv2.imwrite(str(out / n), a, [cv2.IMWRITE_JPEG_QUALITY, 90])
left = flat([[16,112],[254,7],[254,183],[16,288]], 1200, 512)
right = flat([[257,7],[496,115],[496,300],[257,184]], 1200, 512)
u = lambda x: int((x-16)/238*1200)
save("wallA.jpg", cv2.resize(left[:, u(17):u(168)], (768, 512)))
p1, p2 = left[:, u(130):u(167)], left[:, u(18):u(49)]
save("wallB.jpg", cv2.resize(np.hstack([p1, p1[:, ::-1], p2, p2[:, ::-1]]), (512, 512)))
for n in ("wallA.jpg", "wallB.jpg"):      # the blanket overlaps the skirting: repaint it from a clean strip
    a = cv2.imread(str(out / n)); h = 46
    strip = cv2.resize(left[512-h:, u(152):u(166)], (128, h)); strip = np.hstack([strip, strip[:, ::-1]])
    a[512-h:] = np.tile(strip, (1, 3, 1))[:, :a.shape[1]]; save(n, a)
r = lambda x: int((x-257)/239*1200)
d = flat([[376,88],[447,120],[447,274],[376,238]], 256, 512)
save("doorB.jpg", d)
f = d.astype(float); g = f.mean(2, keepdims=True)
red = np.clip(np.concatenate([g*.16, g*.17, g*.86], 2), 0, 255)
m = np.zeros((512, 256, 1)); m[34:, 24:232] = 1
m = cv2.GaussianBlur(m, (5, 5), 0)[..., None]
m[(d.max(2) < 45)] = 0
save("doorR.jpg", (f*(1-m) + red*m).astype(np.uint8))
fl = flat([[256,190],[497,300],[256,427],[16,290]], 1024, 1024)
save("floor.jpg", cv2.resize(fl[110:1010, 400:1000], (512, 768)))
pl = np.hstack([left[20:250, u(130):u(167)], left[20:250, u(130):u(167)][:, ::-1]])
pl = cv2.resize(np.vstack([pl, pl[::-1]]), (512, 512)).astype(float)
rng = np.random.default_rng(3); n = sum(cv2.resize(rng.random((s, s)), (512, 512), interpolation=cv2.INTER_CUBIC)/i for i, s in enumerate((8, 32, 128, 256), 1))
n = (n-n.mean())/n.std(); g = pl.mean(2, keepdims=True)
save("concrete.jpg", np.clip((g*.7+pl*.3)*np.array([.86,.92,.96])*(1+.12*n[..., None]), 0, 255).astype(np.uint8))
rust = np.clip((n[..., None]+.2)*.5, 0, 1)
save("metal.jpg", np.clip((1-rust)*np.array([64,68,70])*(1+.1*n[..., None]) + rust*np.array([22,48,96]), 0, 255).astype(np.uint8))
b = flat([[56,268],[102,244],[142,268],[92,290]], 256, 256); save("sheet.jpg", b)
# title lettering
t = cv2.imread(str(art / "The Impossible Hospital Maze(1).png"))[:, :, :3]
c = t[36:340, 280:1190].astype(float)
v = c.max(2); a = np.clip((v-52)/60, 0, 1)
hard = (v > 105).astype(np.uint8); num, lab, st, _ = cv2.connectedComponentsWithStats(hard, connectivity=8)
keep = np.isin(lab, [i for i in range(1, num) if st[i, 4] > 350 and st[i, 0] < 860 and st[i, 1] < 260]).astype(np.uint8)
a *= cv2.dilate(keep, np.ones((11, 11)))
L = Image.fromarray(np.dstack([c[:, :, ::-1], a*255]).astype(np.uint8))
L.crop(L.getbbox()).save(out / "logo.png")
