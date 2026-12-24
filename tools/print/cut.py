"""The cutter: takes the tracing of a drawing (bare flat shapes, `npm run bake:plates`) and cuts it as a woodcut, stroke by stroke.
  contour   a knife line round every shape, heavy on the side away from the light, thin or gone where the light falls
  gouge     tapered strokes driven in from the shadow edge of each shape, square to it, as long as the shape is deep there
  light     a sliver left bare along the lit edge; dark materials are the other way round: black, with the light cut out of them
  colours   one flat pigment a shape, a little out of register
No gradient of the forged art is used, only its shapes: the idea of every picture stays, the hand is another one."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from core import blur, noise2d, shift, smoothstep
from pigments import INK, NAMES, PLAB, RGB, lab

# what a block-cutter would ink each material of the forge with
MAT = dict(gold='ochre', iron='slate', steel='stone', amber='orange', ruby='red', crimson='madder', azure='azure', wax='stone', bone='paper', wood='brown', sun='straw',
           emerald='green', violet='violet', rose='rose', ice='sky', mint='verdigris', leather='brown', cream='paper', ash='lilac', night='violet', stone='stone')
DARK = {'iron', 'night'}  # cut in reverse: black, with the light taken out
LIGHT = np.array([-0.57, -0.82], np.float32)  # towards the lamp


def reach(seed, R):
    """distance to the nearest marked pixel, up to R"""
    H, W = seed.shape
    big = float(R * R * 4)
    f = np.where(seed, 0.0, big).astype(np.float32)
    for ax in (0, 1):
        g = f.copy()
        for k in range(1, R + 1):
            a, b = (f[k:], f[:-k]) if ax == 0 else (f[:, k:], f[:, :-k])
            u, v = (g[:-k], g[k:]) if ax == 0 else (g[:, :-k], g[:, k:])
            np.minimum(u, a + k * k, out=u)
            np.minimum(v, b + k * k, out=v)
        f = g
    return np.minimum(np.sqrt(f), R)


def edges(reg, u, R):
    """distance to the nearest edge between two shapes, the way in from it, and how it lies to the light (1: in the shade, -1: in the light)"""
    H, W = reg.shape
    e = np.zeros((H, W), bool)
    a, b = reg[:, 1:] != reg[:, :-1], reg[1:] != reg[:-1]
    e[:, 1:] |= a
    e[:, :-1] |= a
    e[1:] |= b
    e[:-1] |= b
    d = reach(e, R)
    gy, gx = np.gradient(blur(d, 1.4 * u))
    m = np.maximum(np.hypot(gx, gy), 1e-4)
    gx, gy = gx / m, gy / m
    face = gx * LIGHT[0] + gy * LIGHT[1]
    by = (d < 3 * u).astype(np.float32)
    return d, gx, gy, face, blur(face * by, 1.2 * u) / np.maximum(blur(by, 1.2 * u), 1e-3)


def gouge(reg, work, d, gx, gy, face, g, u, R, rng, comb=1.0, dark=None):
    """the strokes, one by one: black ones in from the shade, and for dark shapes white ones in from the light"""
    H, W = reg.shape
    Z = 2
    black = Image.new('L', (W * Z, H * Z))
    white = Image.new('L', (W * Z, H * Z))
    kb, kw = ImageDraw.Draw(black), ImageDraw.Draw(white)
    ring = work & (d < 1.6) & (np.abs(face) > 0.12)
    ys, xs = np.nonzero(ring)
    o = rng.permutation(len(ys))
    taken = {}
    order = o[np.argsort(-np.abs(face[ys[o], xs[o]]), kind='stable')] if len(o) < 60000 else o

    def ridge(x, y, vx, vy, r):
        far, best = 0.0, 0.0
        st = max(1.0, 0.5 * u)
        while far < R * 1.6:
            X, Y = int(x + vx * far), int(y + vy * far)
            if not (0 <= X < W and 0 <= Y < H) or reg[Y, X] != r:
                break
            if d[Y, X] < best - 1.2 * u:
                break
            best = max(best, d[Y, X])
            far += st
        return far

    for i in order:
        y, x = int(ys[i]), int(xs[i])
        r = reg[y, x]
        f = float(face[y, x])
        sp = g * (0.8 if f > 0 else 1.0)
        cx, cy = int(x / sp), int(y / sp)
        if any((x - px) ** 2 + (y - py) ** 2 < sp * sp for ax in (-1, 0, 1) for ay in (-1, 0, 1) for px, py in taken.get((r, f > 0, cx + ax, cy + ay), ())):
            continue
        taken.setdefault((r, f > 0, cx, cy), []).append((x, y))
        rev = dark is not None and dark[r]
        nx, ny = float(gx[y, x]), float(gy[y, x])
        lit = f < 0
        if lit != bool(rev):  # the bare sliver does the lit side; what is dark is black already
            continue
        q = LIGHT if not lit else -LIGHT
        vx, vy = nx * 0.72 + q[0] * 0.28, ny * 0.72 + q[1] * 0.28
        m2 = max(1e-4, (vx * vx + vy * vy) ** 0.5)
        vx, vy = vx / m2, vy / m2
        deep = ridge(x + nx * 2, y + ny * 2, vx, vy, r)
        if deep < 1.5 * g * 0.5:
            continue
        af = abs(f)
        L = min(deep * (0.92 if lit else 1.0), g * 4.2) * comb * af ** 0.6 * rng.uniform(0.62, 1.08)
        wd = g * (0.30 + 0.16 * af) * rng.uniform(0.8, 1.15) * min(1, 0.5 + deep / (g * 3))
        px, py = -vy, vx
        bow = rng.uniform(-0.10, 0.10) * L
        # a wedge: full at the edge, bowed a little, running out to a point
        st = 0.9 * u if lit else -0.6 * u
        pts = []
        prof = ((0, 1.0), (0.3, 0.86), (0.62, 0.5), (1, 0.0))
        for t, ww in prof:
            z = st + (L - st) * t
            c = bow * t * t
            pts.append((x + vx * z + px * (c + wd / 2 * ww), y + vy * z + py * (c + wd / 2 * ww)))
        for t, ww in prof[-2::-1]:
            z = st + (L - st) * t
            c = bow * t * t
            pts.append((x + vx * z + px * (c - wd / 2 * ww), y + vy * z + py * (c - wd / 2 * ww)))
        (kw if lit else kb).polygon([(a * Z, b * Z) for a, b in pts], fill=255)
    black = np.asarray(black.resize((W, H), Image.BOX), np.float32) / 255
    white = np.asarray(white.resize((W, H), Image.BOX), np.float32) / 255
    return black, white


def ink_up(paint, key, shape, N, u, loose=True):
    """paper, then colour a little out of register, then black"""
    grain, wear = N(0.8) + 0.5, N(14, 3) + 0.5
    al = shape.astype(np.float32)
    sx, sy = (0, 0) if not loose else (int(round(0.42 * u)), int(round(-0.32 * u)))
    c2 = np.stack([shift(paint[..., i] * al + al, sx, sy) for i in range(3)], -1)
    c2 = np.where(c2[..., :1] < 1, RGB[0], c2 - 1)
    lay = 0.96 - 0.2 * smoothstep(0.55, 0.95, grain * 0.5 + wear * 0.6)
    res = RGB[0] + (c2 - RGB[0]) * lay[..., None]
    salt = smoothstep(0.7, 0.86, grain * 0.62 + wear * 0.42) * 0.7
    key = np.clip(key, 0, 1) * (1 - salt * (blur(key, 1.2 * u) > 0.9))
    return res * (1 - key[..., None]) + INK * key[..., None]


def read(base):
    m = json.load(open(base + '.json'))
    im = np.asarray(Image.open(base + '.ids.png').convert('RGBA')).astype(np.int32)
    n = im[..., 0] + (im[..., 1] << 8)
    ok = (im[..., 3] > 250) & (((n * 37 + 11) & 255) == im[..., 2]) & (n < len(m['list']))
    solid = im[..., 3] > 127
    ids = np.where(ok, n, -1)
    for _ in range(12):  # the soft pixels between two shapes go to a neighbour
        bad = solid & (ids < 0)
        if not bad.any():
            break
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            s = np.roll(ids, (dy, dx), (0, 1))
            ids = np.where(bad & (ids < 0) & (s >= 0), s, ids)
    ids = np.where(solid & (ids < 0), 0, ids)
    pics = np.asarray(Image.open(base + '.pics.png').convert('RGBA'), np.float32) if m['pics'] else None
    return m['k'], m['list'], ids, pics


def cut(base, size, unit=1.0, gap=4.6, line=1.0, comb=1.0, wob=0.45, seed=1, bare=1.0, rays=None, solid=False, reverse=True, calm=None):
    """size: of the finished picture; unit: how thick a line of 1 is, in units of the drawing; gap: between gouge strokes; comb: how far they reach;
    rays: (x, y, n) lines run out from there over the ground, and a fourth number is how far off they are thick (0.62 heights); solid: no edge of its own, colours stay in register;
    calm: (x, y, r, pigment) a disc left without strokes, for somebody to stand in front of;
    reverse: iron and night are cut as black with the light taken out"""
    k, lst, ids, pics = read(base)
    H, W = ids.shape
    u = k * unit
    rng = np.random.default_rng(seed)
    N = lambda s, o=2: noise2d(H, W, max(2.0, s * u), o, int(rng.integers(1 << 30))) - 0.5
    # the hand: no line stays quite true
    yy, xx = np.mgrid[0:H, 0:W]
    if wob:
        dx = N(9) * 2.2 * u * wob + N(2.2) * 1.1 * u * wob
        dy = N(9) * 2.2 * u * wob + N(2.2) * 1.1 * u * wob
        if solid:
            e = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / (4 * u)
            dx, dy = dx * np.clip(e, 0, 1), dy * np.clip(e, 0, 1)
        sy, sx = np.clip(np.rint(yy + dy), 0, H - 1).astype(int), np.clip(np.rint(xx + dx), 0, W - 1).astype(int)
        ids = ids[sy, sx]
    kind = np.array([e['kind'] for e in lst] + ['none'])
    parent = np.arange(len(lst) + 1)
    for i, e in enumerate(lst):
        if e['kind'] == 'cut':
            parent[i] = e['on']
    reg = parent[ids]  # carved lines belong to what they are carved in
    carved = kind[ids] == 'cut'
    ink = ids == 0
    out = ids < 0

    # ---- one pigment a shape
    col = np.zeros((len(lst) + 1, 3), np.float32)
    dark = np.zeros(len(lst) + 1, bool)
    under = None
    for i, e in enumerate(lst):
        if 'col' not in e:
            continue
        if e['kind'] == 'sheet':  # parchment is the paper itself, and words stand on it
            col[i] = RGB[0]
            continue
        c = np.array(e['col'], np.float32)
        if e['kind'] == 'ground':
            under = c
        elif e.get('a', 1) < 0.6 and under is not None:
            c = under + (c - under) * e['a']
        if e['kind'] == 'part':
            col[i] = RGB[NAMES.index(MAT[e['mat']])]
            dark[i] = reverse and e['mat'] in DARK
        else:
            q = lab(c[None])[0]
            q[0] = min(1, q[0] + 0.06)
            q[1:] *= 1.2
            col[i] = RGB[(((PLAB - q) * np.array([0.7, 1.5, 1.5])) ** 2).sum(1).argmin()]
    paint = col[reg]
    dk = dark[reg]

    # ---- where the edges are, and which way each faces
    R = max(6, int(gap * 5 * u))
    d, gx, gy, face, fs = edges(reg, u, R)

    # ---- contours, only where the drawing has an edge of its own
    part = (kind == 'part')[reg]
    near = blur(part.astype(np.float32), 0.8 * u) > 0.02
    rough = N(1.2, 2)
    w = (0.42 + 0.62 * np.clip(0.5 + 0.62 * fs, 0, 1)) * line * u * (1 + 0.5 * N(5)) + rough * 0.3 * u
    key = smoothstep(0.6, -0.6, d - w) * near * ~out
    sil = reach(~out, int(3 * u) + 2)
    rim = smoothstep(0.6, -0.6, sil - (0.95 * line * u + rough * 0.4 * u)) * near
    key = np.maximum(key, np.where(out, rim, 0))
    key = np.maximum(key, blur((ink | (carved & ~dk)).astype(np.float32), 0.12 * u))

    if calm:
        disc = np.hypot(xx - calm[0] * W, (yy - calm[1] * H)) < calm[2] * W
        paint = np.where((disc & (paint.min(-1) > 150))[..., None], RGB[NAMES.index(calm[3])], paint)

    # ---- gouge strokes
    work = ~(out | ink) & ~np.isin(kind[reg], ['line', 'pic', 'sheet'])
    if rays:
        work &= kind[reg] != 'ground'
    if calm:
        work &= ~disc
    black, white = gouge(reg, work, d, gx, gy, face, gap * u, u, R, rng, comb, dark)
    key = np.maximum(key, black * work)

    # dark materials: black, the light cut out of them, carved lines light as well
    body = dk & ~out & ~ink
    # and a light line just inside the edge, or black would be lost on dark leather
    edge = smoothstep(0.4 * u, 0, np.abs(d - 1.5 * u) - (0.55 * np.clip(0.42 - fs, 0, 1) + 0.25 * N(4)) * u) * (fs < 0.35)
    key = np.where(body, 1 - np.maximum(np.maximum(white, edge), carved.astype(np.float32)), key)

    if rays:  # the sky: lines run out from the light, thickening towards the corners
        r = np.hypot(yy - rays[1] * H, xx - rays[0] * W)
        an = np.arctan2(yy - rays[1] * H, xx - rays[0] * W) / (2 * np.pi) * rays[2] + N(26) * 0.7 * 0.62 / (*rays, 0.62)[3]
        tri = np.abs(an - np.floor(an) - 0.5) * 2
        t = np.clip((r / ((*rays, 0.62)[3] * H) - 0.42) * 1.35, 0, 0.9) * (1 + 0.7 * N(7))
        key = np.maximum(key, smoothstep(-0.12, 0.12, t - tri) * (kind[reg] == 'ground') * (t > 0.1))

    # ---- the light: bare paper along lit edges
    lit = np.clip(-fs - 0.30, 0, 1) * 1.6
    lane = smoothstep(0.35 * u, 0, np.abs(d - (w + 1.25 * u)) - 0.62 * u * np.clip(lit + N(4) * 0.9, 0, 1))
    thick = blur(d, 3 * u) > 1.5 * u
    lane = lane * (lit > 0.1) * work * ~dk * thick * (N(3.4) > -0.17) * bare
    paint = paint + (RGB[0] - paint) * lane[..., None]

    # ---- the pull
    res = ink_up(paint, key, ~out, N, u, not solid)
    if pics is not None:
        p = (kind[reg] == 'pic')[..., None] * pics[..., 3:] / 255
        res = res * (1 - p) + pics[..., :3] * p
    a = np.maximum(~out, rim)
    im = Image.fromarray(np.dstack([np.clip(res, 0, 255), a * 255]).astype(np.uint8), 'RGBA')
    im = im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
    return im.convert('RGB') if solid else im


if __name__ == '__main__':  # a look at a few:  cut.py out.png icons/heart icons/skull ...
    from pack import HOW, PLATES
    ims = [cut(os.path.join(PLATES, n), (330, 440) if n[0] == 'a' else (320, 320), **HOW(*n.split('/'))) for n in sys.argv[2:]]
    c, h = min(6, len(ims)), ims[0].size[1] + 10
    sheet = Image.new('RGB', (c * 340, (len(ims) + c - 1) // c * h), '#2a1712')
    for i, im in enumerate(ims):
        sheet.paste(im, (i % c * 340 + 5, i // c * h + 5), im if im.mode == 'RGBA' else None)
    sheet.save(sys.argv[1])
