#!/usr/bin/env python3
"""Cut Mara, Daniel and Morgan out of KC's 3x3 motion sheet and make game sprites.

usage: make_sprites.py SHEET.png OUT_DIR
Values worth tweaking are at the top.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SCALE = 3.0        # source pixels per sprite pixel. Bigger = chunkier.
COLOURS = 32       # palette size per character
CELL = (144, 128)  # size of one frame
FOOT_Y = 118       # row the lowest foot/wheel stands on
OUTLINE = (13, 10, 12)
FRAMES = ["idle", "step1", "step2"]
EYES = {"mara": (61, 40, 74, 48), "daniel": (60, 20, 70, 29)}  # x0, y0, x1, y1 in idle
WALK = [1, 0, 2, 0]  # frame order of the walk cycle

COLS = {"mara": (10, 432), "daniel": (447, 864), "morgan": (880, 1303)}
ROWS = [(12, 366), (412, 750), (798, 1142)]


def cut(rgb):
    """Mask of the figure: everything that is not the flat grey backdrop or its shadow."""
    a = rgb.astype(int)
    lum, chroma = a.sum(2) / 3, a.max(2) - a.min(2)
    flat = (lum > 17) & (lum < 37) & (chroma < 7)
    flat = ndi.binary_opening(flat, np.ones((3, 3)))
    lab, n = ndi.label(flat)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    size = ndi.sum(flat, lab, range(n + 1))
    bg = np.isin(lab, list(edge))
    for i in range(1, n + 1):          # see-through gaps (chain, under arms)
        if i not in edge and size[i] > 60:
            bg |= lab == i
    bg = ndi.binary_dilation(bg, iterations=2) & (lum < 40) & (chroma < 9) | bg
    m = ~bg
    lab, n = ndi.label(m, np.ones((3, 3)))
    big = np.argmax(ndi.sum(m, lab, range(1, n + 1))) + 1
    return lab == big


def shrink(rgb, mask):
    """Each sprite pixel takes the main colour of its block (no blurring)."""
    h, w = mask.shape
    H, W = int(h / SCALE), int(w / SCALE)
    out, om = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            s = np.s_[round(y*SCALE):round((y+1)*SCALE), round(x*SCALE):round((x+1)*SCALE)]
            m = mask[s]
            if m.mean() < .5:
                continue
            p = rgb[s][m].astype(float)
            l = p.sum(1)
            hi = l > (l.max() + l.min()) / 2
            grp = p[hi] if hi.sum() * 2 >= len(p) else p[~hi]
            out[y, x], om[y, x] = grp.mean(0), True
    return out, om


def place(rgb, m, dx=0):
    """Put a frame in the cell, feet on FOOT_Y, shifted sideways by dx."""
    W, H = CELL
    c, cm = np.zeros((H, W, 3), np.uint8), np.zeros((H, W), bool)
    ys, xs = np.nonzero(m)
    oy = FOOT_Y - ys.max()
    X, Y = xs + dx, ys + oy
    assert X.min() > 0 and X.max() < W-1 and Y.min() > 0 and Y.max() < H-1, "frame does not fit"
    c[Y, X], cm[Y, X] = rgb[ys, xs], True
    return c, cm


def align(ref, cur):
    """Sideways shift that lines up the upper body of cur with ref."""
    best = None
    for dx in range(-40, 41):
        try:
            c, m = place(*cur, dx)
        except AssertionError:
            continue
        for dy in range(-8, 9):
            a, am = ref[0][24:64], ref[1][24:64]
            b, bm = c[24+dy:64+dy], m[24+dy:64+dy]
            d = np.abs(a.astype(int) - b).sum(2) * (am & bm) + 300 * (am ^ bm)
            if best is None or d.sum() < best[0]:
                best = (d.sum(), dx, dy)
    return best


def finish(frames):
    """Shared palette per character plus a 1px dark outline; returns RGBA frames."""
    px = np.concatenate([c[m] for c, m in frames])
    pal = Image.fromarray(px[None]).quantize(COLOURS - 1, Image.Quantize.MAXCOVERAGE, kmeans=4)
    out = []
    for c, m in frames:
        q = np.array(Image.fromarray(c).quantize(palette=pal, dither=0).convert("RGB"))
        ring = ndi.binary_dilation(m) & ~m
        f = np.zeros((*m.shape, 4), np.uint8)
        f[m] = np.c_[q[m], np.full(m.sum(), 255)]
        f[ring] = (*OUTLINE, 255)
        out.append(f)
    return out


def main(sheet, out):
    src, out = np.array(Image.open(sheet).convert("RGB")), Path(out)
    everyone = []
    for name, (x0, x1) in COLS.items():
        raw = []
        for y0, y1 in ROWS:
            r = src[y0:y1, x0:x1]
            raw.append(shrink(r, cut(r)))
        ref = place(*raw[0], CELL[0]//2 - int(np.nonzero(raw[0][1])[1].mean()))
        frames = [ref]
        for r in raw[1:]:
            _, dx, dy = align(ref, r)
            print(name, "dx", dx, "bob", dy)
            frames.append(place(*r, dx))
        if name == "mara":
            frames[2] = fix_mara(frames)
        if name in EYES:
            copy_eye(frames[0], frames[1], EYES[name])
        done = finish(frames)
        everyone.append(done)
        d = out / name
        d.mkdir(parents=True, exist_ok=True)
        for f, tag in zip(done, FRAMES):
            Image.fromarray(f).save(d / f"{name}_{tag}.png")
        Image.fromarray(np.concatenate(done, 1)).save(d / f"{name}_sheet.png")
        used = len(np.unique(np.concatenate([f[f[..., 3] > 0] for f in done]), axis=0))
        hs = [int(np.ptp(np.nonzero(f[..., 3])[0])) + 1 for f in done]
        print(name, "colours", used, "heights", hs)
        assert used <= COLOURS and all(set(np.unique(f[..., 3])) <= {0, 255} for f in done)
    preview(everyone, out / "walk_preview.gif")


def preview(sprites, path, zoom=3, back=(58, 56, 58)):
    """Looping GIF of everyone walking in place."""
    W, H = CELL
    gif = []
    for k in WALK:
        im = Image.new("RGB", (W * len(sprites), H), back)
        for i, f in enumerate(sprites):
            s = Image.fromarray(f[k])
            im.paste(s, (i * W, 0), s)
        gif.append(im.resize((im.width * zoom, im.height * zoom), 0))
    strip = Image.new("RGB", (gif[0].width, gif[0].height * 3))
    for i in range(3):
        strip.paste(gif[i], (0, i * gif[0].height))
    pal = strip.quantize(255)
    gif = [g.quantize(palette=pal, dither=0) for g in gif]
    gif[0].save(path, save_all=True, append_images=gif[1:], duration=170, loop=0)


def fix_mara(frames):
    """The sheet's step 2 has the tentacle on the wrong arm, so keep the idle
    upper body and take only the legs from step 2."""
    CUT, LEG_DX = 78, -7
    (up, um), (lo, lm) = frames[0], frames[2]
    H, W = um.shape
    yy, xx = np.mgrid[:H, :W]
    legs = lm & (yy >= CUT) & ~((xx >= 99) & (yy < 85)) & (xx < 109)
    lo, legs = np.roll(lo, LEG_DX, 1), np.roll(legs, LEG_DX, 1)
    a = up.astype(int)
    red = um & (a[..., 0] > 60) & (a[..., 0] > 1.7 * a[..., 1]) & (xx < 58)
    tent = ndi.binary_dilation(red, iterations=2) & um & (xx < 52) & (yy < 97)
    out, om = np.zeros_like(up), np.zeros_like(um)
    top = um & (yy < CUT) & ~((yy >= 73) & (xx >= 90)) | tent
    out[legs], om[legs] = lo[legs], True
    out[top], om[top] = up[top], True
    lab, _ = ndi.label(om, np.ones((3, 3)))
    om = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1
    return out * om[..., None], om


def copy_eye(ref, cur, box):
    """Copy the eye from the idle frame so it does not flicker during the walk."""
    x0, y0, x1, y1 = box
    pad, src = 7, ref[0][y0-7:y1+7, x0-7:x1+7].astype(int)
    err = {}
    for dy in range(-5, 6):
        for dx in range(-5, 6):
            b = cur[0][y0-pad+dy:y1+pad+dy, x0-pad+dx:x1+pad+dx].astype(int)
            err[np.abs(src - b).sum()] = (dx, dy)
    dx, dy = err[min(err)]
    cur[0][y0+dy:y1+dy, x0+dx:x1+dx] = ref[0][y0:y1, x0:x1]


if __name__ == "__main__":
    main(*sys.argv[1:3])
