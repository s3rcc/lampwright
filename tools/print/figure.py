"""Cuts a figure: takes the tracing of one of the game's models (its solids, their bare paint and which way they face; `npm run bake:figures`)
and cuts it with the same knife as cut.py. One pigment a solid, a contour where one solid ends or a corner turns, gouge strokes in from the
shade, and hatching where the surface faces away from the lamp."""
import numpy as np
from PIL import Image
from core import blur, noise2d, smoothstep
from cut import edges, gouge, ink_up, reach
from pigments import NAMES, PLAB, RGB, lab

LAMP = np.array([-0.52, 0.66, 0.54], np.float32)  # upper left, from the side of the looker
STRAW, PAPER = NAMES.index('straw'), NAMES.index('paper')


def cut(base, size, unit=None, gap=3.4, line=1.0, comb=1.0, seed=1):
    load = lambda n: np.asarray(Image.open(f'{base}.{n}.png').convert('RGBA'))
    col, ids, nor = load('col').astype(np.float32), load('ids').astype(np.int32), load('nor').astype(np.float32)
    H, W = ids.shape[:2]
    u = unit or W * 0.0066
    rng = np.random.default_rng(seed)
    N = lambda s, o=2: noise2d(H, W, max(2.0, s * u), o, int(rng.integers(1 << 30))) - 0.5
    yy, xx = np.mgrid[0:H, 0:W]
    dx, dy = (N(9) * 1.5 * u + N(2.4) * 0.7 * u for _ in range(2))
    sy, sx = np.clip(np.rint(yy + dy), 0, H - 1).astype(int), np.clip(np.rint(xx + dx), 0, W - 1).astype(int)
    col, ids, nor = col[sy, sx], ids[sy, sx], nor[sy, sx]
    shape = ids[..., 3] > 127
    prim = np.where(shape, ids[..., 0] + (ids[..., 1] << 8) + 1, 0)
    n2 = nor[..., :2] / 127.5 - 1
    nz = np.sqrt(np.clip(1 - (n2 ** 2).sum(-1), 0, 1))
    nl = n2[..., 0] * LAMP[0] + n2[..., 1] * LAMP[1] + nz * LAMP[2]
    glow = (ids[..., 2] > 24) & shape

    # ---- one pigment a solid; what glows is bare paper or straw
    cnt = np.maximum(np.bincount(prim.ravel()), 1)
    mean = np.stack([np.bincount(prim.ravel(), col[..., i].ravel()) for i in range(3)], -1) / cnt[:, None]
    q = lab(mean.astype(np.float32))
    lift = 0.13 + 0.12 * (1 - q[:, :1]) ** 2  # the lines darken it again
    hue = np.hypot(q[:, 1], q[:, 2])[:, None]
    q = np.concatenate([np.clip(q[:, :1] + lift, 0, 1), q[:, 1:] * np.where(hue < np.where(q[:, 2:] < 0, 0.066, 0.022), 0.4, 1.45)], 1)  # greys stay grey
    pig = np.stack([((q - p) * np.array([0.75, 1.5, 1.5])) ** 2 @ np.ones(3) for p in PLAB]).argmin(0)
    g1 = np.bincount(prim.ravel(), glow.ravel().astype(np.float32)) / cnt > 0.5
    warm = (mean[:, 0] > mean[:, 2] * 1.25) & g1
    pig = np.where(warm, STRAW, np.where(g1 & (q[:, 0] > 0.86), PAPER, pig))
    pig[0] = PAPER
    skin = (q[:, 1] > 0.02) & (q[:, 2] > 0.015) & (q[:, 0] > 0.78) & (hue[:, 0] < 0.11) & ~g1
    soft = skin[prim]  # faces and hands: few lines
    # solids too small for the knife take the colour of what they sit on by having no edge of their own
    small = cnt < (1.6 * u) ** 2
    paint = RGB[pig[prim]]

    # ---- contours: heavy round the figure, finer inside, none where two solids of one colour run into each other
    R = max(8, int(gap * 5 * u))
    d, gx, gy, face, fs = edges(prim, u, R)
    z = nor[..., 2]
    e = np.zeros((H, W), bool)
    for ax in (0, 1):
        a = [slice(None)] * 2
        b = [slice(None)] * 2
        a[ax], b[ax] = slice(1, None), slice(None, -1)
        a, b = tuple(a), tuple(b)
        turn = (n2[a] * n2[b]).sum(-1) + nz[a] * nz[b]
        far = np.abs((z[a] - z[b] + 128) % 256 - 128) > 5
        cutme = (prim[a] != prim[b]) & ((pig[prim[a]] != pig[prim[b]]) | (turn < 0.82) | far) & ~(small[prim[a]] | small[prim[b]])
        cutme |= (prim[a] == prim[b]) & shape[a] & (turn < 0.55)
        cutme &= shape[a] & shape[b]
        e[a] |= cutme
        e[b] |= cutme
    rough = N(1.2)
    inner = reach(e, int(3 * u) + 3)
    w = (0.26 + 0.42 * np.clip(0.5 + 0.6 * fs, 0, 1)) * line * u * (1 + 0.6 * N(5)) + rough * 0.25 * u
    key = smoothstep(0.7, -0.7, inner - w) * shape
    # eyes and lamps are what a figure is known by: a heavy line round each
    eye = glow & (np.minimum(cnt[prim], 1e6) < (24 * u) ** 2)
    key = np.maximum(key, smoothstep(0.7, -0.7, reach(eye, int(2 * u) + 3) - (0.95 * u + rough * 0.3 * u)) * shape * ~glow)
    key = np.where(glow & (cnt[prim] < (24 * u) ** 2), 0, key)
    rim = smoothstep(0.7, -0.7, reach(shape, int(3 * u) + 3) - (0.85 * line * u + rough * 0.4 * u))
    key = np.maximum(key, np.where(shape, smoothstep(0.7, -0.7, reach(~shape, int(3 * u) + 3) - 0.35 * u), rim))

    # ---- shade: strokes in from the dark edges, then hatching on what turns away
    lum = lab(paint)[..., 0]
    work = shape & ~glow
    black, _ = gouge(prim, work & (nl < 0.86), d, gx, gy, np.where(soft, face * 0.45, face), gap * u, u, R, rng, comb)
    key = np.maximum(key, black * work)
    nb = blur(nl * shape, 1.2 * u) / np.maximum(blur(shape.astype(np.float32), 1.2 * u), 1e-3)
    t = np.clip((0.34 - nb) * 1.15, 0, 0.94) * (1 + 0.5 * N(6)) * (0.72 + 0.4 * lum) * np.where(soft, 0.6, 1)
    t = np.where(t < 0.16, -1, t)
    v = (np.hypot(xx + 0.7 * W, yy - 1.5 * H) + N(30) * gap * u * 1.6 + (prim % 3) * gap * u * 0.33) / (gap * u * 0.92)
    tri = np.abs(v - np.floor(v) - 0.5) * 2
    key = np.maximum(key, smoothstep(-0.16, 0.16, t - tri + rough * 0.12) * work)

    # ---- light: bare paper along the lit edges of what is big enough
    lit = np.clip(-fs - 0.3, 0, 1) * 1.5 * (nl > 0.45)
    lane = smoothstep(0.4 * u, 0, np.abs(d - 1.5 * u) - 0.55 * u * np.clip(lit + N(4) * 0.9, 0, 1)) * (lit > 0.1) * work * (blur(d, 3 * u) > 1.5 * u) * (N(3.4) > -0.15)
    paint = paint + (RGB[0] - paint) * lane[..., None]

    res = ink_up(paint, key, shape, N, u)
    a = np.maximum(shape, rim)
    im = Image.fromarray(np.dstack([np.clip(res, 0, 255), a * 255]).astype(np.uint8), 'RGBA')
    return im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')


if __name__ == '__main__':  # a look at a few:  figure.py out.png heroes/f_bram_base foes/husk ...
    import os
    import sys
    from pack import PLATES
    ims = []
    for n in sys.argv[2:]:
        w, h = Image.open(f'{PLATES}/portraits/{n}.ids.png').size
        ims.append(cut(f'{PLATES}/portraits/{n}', (380, 380 * h // w)))
    c, h = min(5, len(ims)), max(i.size[1] for i in ims) + 8
    sheet = Image.new('RGB', (c * 388, (len(ims) + c - 1) // c * h), '#c9a86c')
    for i, im in enumerate(ims):
        sheet.paste(im, (i % c * 388 + 4, i // c * h + 4), im)
    sheet.save(sys.argv[1])
