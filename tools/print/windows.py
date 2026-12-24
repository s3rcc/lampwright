"""The places where a hero grows during a run: a chart of the sky, a chapel and an open book. (The smithy is drawn in tools/smithy.js.)
Cut with the tools of spire.py and shared by both packs. Where words will stand the block is left plain.
    python tools/print/windows.py [names]   writes src/assets/ui/scene-chart, scene-chapel and scene-book
src/ui/growth.css lays title and cards over them, so the places of niche and pages here and there must agree."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
from core import blur
from linocut import Linocut

OUT = os.path.join(HERE, '..', '..', 'src', 'assets', 'ui')
W, H = 1400, 820


def save(name, rgb, alpha=None, q=80):
    im = Image.fromarray(np.clip(np.asarray(rgb, np.float32) + 0.5, 0, 255).astype(np.uint8)).convert('RGB')
    if alpha is not None:
        im = im.convert('RGBA')
        im.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)))
    f = os.path.join(OUT, name + '.webp')
    im.save(f, quality=q, method=6)
    return round(os.path.getsize(f) / 1024)


def even(L):
    """a well inked block: no pin-holes in the black, where words or figures will stand"""
    h, w = L.H, L.W
    for b in L.blocks:
        b.film, b.press = np.ones((h, w), np.float32), np.full((h, w), 1.4, np.float32)
    return L


def over(ground, paper):
    """ink is multiplied by what it is printed on: the ink that comes out as `ground` on `paper`"""
    g, p = ([int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in (ground, paper))
    return '#' + ''.join(f'{min(255, round(a / b * 255)):02x}' for a, b in zip(g, p))


def masonry(L, x0, y0, x1, y1, rh, bw, width, rng, keep=0.8, skip=None):
    """courses of stone: only the joints are cut, and not all of them"""
    for r, y in enumerate(np.arange(y0, y1, rh)):
        x = x0 - (bw / 2 if r % 2 else 0)
        while x < x1:
            b = bw * rng.uniform(0.8, 1.2)
            if rng.random() < keep and not (skip and skip(x + b / 2, y)):
                L.gouge([(x + 4, y + rng.uniform(-1, 1)), (x + b - 4, y + rng.uniform(-1, 1))], width, 'v', smooth=False, taper=(0.1, 0.5))
            if rng.random() < keep and not (skip and skip(x, y + rh / 2)):
                L.gouge([(x, y + 4), (x + rng.uniform(-1, 1), y + rh - 4)], width, 'v', smooth=False, taper=(0.1, 0.5))
            x += b


def lancet(cx, half, foot, spring, top, n=12):
    """a pointed arch of two arcs"""
    left = [(cx - half * (1 - q ** 1.7), spring - (spring - top) * q ** 0.86) for q in np.linspace(0, 1, n)]
    return [(cx - half, foot)] + left + [(2 * cx - x, y) for x, y in left[::-1]] + [(cx + half, foot)]


def chart():
    """gold lines pressed into a blue plate; the middle stays empty for the medals. Its outline is |x|^3 + |y|^3 = 1: an ellipse would
    be too narrow where the words stand"""
    L = Linocut(W, H, block=(0, 0, W, H), seed=17, paper='#e2b45c', ink=over('#1b2a58', '#e2b45c'), rim=0)
    rng = np.random.default_rng(3)
    U = rng.uniform
    cx, cy, a, b = 700, 410, 692, 402
    u = np.linspace(0, 2 * np.pi, 4001)
    bow = lambda v: np.sign(v) * np.abs(v) ** (2 / 3)
    X, Y = bow(np.cos(u)), bow(np.sin(u))
    way = np.concatenate([[0], np.cumsum(np.hypot(np.diff(X) * a, np.diff(Y) * b))])
    way *= 2 * np.pi / way[-1]  # marks stand equally far apart along the rim

    def at(t, k):
        q = np.interp(t % (2 * np.pi), way, u)
        return cx + bow(np.cos(q)) * (a - k), cy + bow(np.sin(q)) * (b - k)

    loop = lambda k, t0=0, t1=2 * np.pi, n=160: [at(t, k) for t in np.linspace(t0, t1, n)]
    for k, w in ((12, 9), (26, 2.6), (62, 2.6), (72, 4.5)):
        L.gouge(loop(k), w, 'knife', smooth=False, jitter=0.08)
    for i in range(180):
        t = 2 * np.pi * i / 180
        L.gouge([at(t, 30), at(t, 56 if i % 15 == 0 else 44 if i % 5 == 0 else 37)], 5 if i % 15 == 0 else 2.6, 'knife', smooth=False)
    # signs between the marks: moons that wax and wane
    for i in range(12):
        t = 2 * np.pi * (i + 0.5) / 12
        x, y = at(t, 46)
        L.leave(L.disc(x, y, 14))
        L.clear(L.disc(x, y, 9), chatter=0)
        d = (i - 6) * 3.0
        if i:
            L.leave(L.disc(x + d, y, 9 if abs(d) > 2 else 5))

    def star(x, y, s):
        for q, l in ((0, 1.0), (np.pi / 2, 1.25), (np.pi / 4, 0.42), (-np.pi / 4, 0.42)):
            c, z = np.cos(q) * s * l, np.sin(q) * s * l
            L.gouge([(x - c, y - z), (x + c, y + z)], s * 0.42, 'v', smooth=False, taper=(0.5, 0.5))

    # old figures of the sky, in the shoulders and at the very bottom only: words stand everywhere else
    for fig in ([(196, 230), (250, 172), (318, 204), (392, 138), (462, 152)], [(1204, 230), (1150, 172), (1082, 204), (1008, 138), (938, 152)],
                [(560, 716), (626, 696), (694, 722), (764, 694), (836, 712)]):
        for p, q in zip(fig, fig[1:]):
            d = np.array(q, float) - p
            n = np.linalg.norm(d)
            d /= n
            L.gouge([np.array(p) + d * 15, np.array(q) - d * 15], 2.6, 'knife', smooth=False)
        for p in fig:
            star(*p, U(9, 14))
    for _ in range(150):
        t, k = U(0, 2 * np.pi), U(84, 150)
        x, y = at(t, k)
        if abs(x - cx) < 250 and y < 230 or abs(x - cx) < 540 and y > 230 and y < 700:
            continue
        star(x, y, U(2.4, 5))
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.cbrt(np.abs((xx - cx) / (a + 2)) ** 3 + np.abs((yy - cy) / (b + 2)) ** 3)
    return save('scene-chart', even(L).pull(), (1 - d) * 380, 84)


def chapel():
    L = Linocut(W, H, block=(0, 0, W, H), seed=8, paper='#f0dcae', ink='#120b12', rim=0)
    rng = np.random.default_rng(9)
    U = rng.uniform
    stone = L.colour_block('#3d3040', offset=(0, 0), mottle=0.2)
    lamp = L.colour_block('#dc9a2e', offset=(-2, 2), mottle=0.12)
    L.leave(L.rect(0, 0, W, H), on=stone)
    niche = lancet(700, 150, 690, 330, 150)
    big = L.poly(lancet(700, 182, 690, 330, 108))
    masonry(L, 0, 20, W, 690, 58, 150, 3.6, rng, 0.7, skip=lambda x, y: big[int(np.clip(y, 0, H - 1)), int(np.clip(x, 0, W - 1))] > 0.2 or (y < 150 and abs(x - 700) < 480))
    # the niche of the hero: a rim of stones, the lost Sun, rays
    L.leave(big)
    P = lancet(700, 166, 690, 330, 129, 9)
    for p, q in zip(P, P[1:]):
        n = max(1, int(np.hypot(q[0] - p[0], q[1] - p[1]) // 46))
        for i in range(n):
            f0, f1 = (i + 0.06) / n, (i + 0.94) / n
            L.gouge([(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f) for f in (f0, f1)], 24, 'knife', smooth=False, jitter=0.06)
    m = L.poly(niche)
    L.leave(m)
    sx, sy = 700, 372
    for i in range(44):
        t = 2 * np.pi * i / 44
        L.gouge([(sx + np.cos(t) * 122, sy + np.sin(t) * 122), (sx + np.cos(t) * 420, sy + np.sin(t) * 420)], 15 if i % 2 else 8, 'v', smooth=False, taper=(0.05, 0.9), region=m)
    L.clear(np.minimum(m, L.poly(niche)), on=stone, chatter=0)
    L.leave(m, on=lamp)
    L.leave(L.disc(sx, sy, 112))
    L.clear(L.disc(sx, sy, 105), chatter=0)
    # the floor, worn tiles running to the niche
    L.leave(L.rect(0, 690, W, H))
    L.gouge([(0, 697), (W, 697)], 7, 'knife', smooth=False, jitter=0.1)
    for x in np.linspace(-900, 2300, 27):
        L.gouge([(700 + (x - 700) * 0.42, 706), (x, 830)], 3.4, 'v', smooth=False, taper=(0.3, 0.1))
    for y in (722, 752, 792):
        L.gouge([(0, y), (W, y)], 3, 'knife', smooth=False, jitter=0.2)
    # a step before the niche
    s = L.rect(520, 690, 880, 726)
    L.leave(s)
    L.gouge([(526, 700), (874, 700)], 14, 'knife', smooth=False, jitter=0.05)
    L.gouge([(526, 717), (874, 717)], 5, 'v', smooth=False)
    # candles between niche and windows
    for x, h in ((486, 92), (516, 60), (884, 60), (914, 92)):
        y = 744
        c = L.rect(x - 11, y - h, x + 11, y)
        L.outline(c, 4, cut=False)
        L.clear(c, chatter=0)
        L.clear(c, on=stone, chatter=0)
        L.gouge([(x + 6, y - h + 8), (x + 6, y - 6)], 5, 'v', cut=False, smooth=False)
        f = L.poly([(x - 8, y - h - 12), (x, y - h - 40), (x + 8, y - h - 12), (x, y - h - 3)], smooth=True)
        L.leave(L.disc(x, y - h - 18, 24))
        L.clear(f, chatter=0)
        L.clear(f, on=stone, chatter=0)
        L.leave(f, on=lamp)
    return save('scene-chapel', even(L).pull())


def book():
    L = Linocut(W, H, block=(0, 0, W, H), seed=23, paper='#ead8aa', ink='#1d1110', rim=0)
    rng = np.random.default_rng(2)
    U = rng.uniform
    hide = L.colour_block('#6a1c18', offset=(0, 0), mottle=0.25)
    gold = L.colour_block('#d39a3a', offset=(-2, 1), mottle=0.15)
    ribbon = L.colour_block('#a3281c', offset=(2, 1), mottle=0.2)
    cover = [(8, 26), (690, 14), (710, 14), (1392, 26), (1392, 806), (710, 814), (690, 814), (8, 806)]
    c = L.poly(cover)
    L.leave(c)
    L.leave(c, on=hide)
    L.gouge([(18, 40), (18, 794)], 5, 'knife', smooth=False)
    L.gouge([(1382, 40), (1382, 794)], 5, 'knife', smooth=False)
    # the edges of many leaves, then the two that are open
    for i in range(5):
        k = i * 5
        for s in (-1, 1):
            L.gouge([(700 + s * (664 - k), 44), (700 + s * (664 - k), 784 - k * 0.4)], 2.8, 'knife', smooth=False)
        L.gouge([(44, 788 - k), (690, 794 - k)], 2.6, 'knife', smooth=False)
        L.gouge([(710, 794 - k), (1356, 788 - k)], 2.6, 'knife', smooth=False)
    for s in (-1, 1):
        f = lambda x, y: (700 + s * x, y)
        page = [f(3, 46), f(60, 32), f(200, 30), f(420, 36), f(636, 40), f(637, 762), f(420, 764), f(200, 760), f(60, 762), f(3, 774)]
        m = L.poly(page)
        L.clear(m, chatter=0)
        L.clear(m, on=hide, chatter=0)
        # the leaf turns down into the fold
        for y in np.arange(60, 762, 9):
            L.gouge([f(4, y), f(U(26, 58) * (1.15 if s < 0 else 0.8), y + U(-3, 1))], 4.6, 'v', cut=False, smooth=False, taper=(0.02, 0.9))
        # a ruled margin
        r = [f(74, 62), f(608, 66), f(608, 734), f(74, 732), f(74, 62)]
        for p, q in zip(r, r[1:]):
            L.gouge([p, q], 2.4, 'knife', cut=False, smooth=False)
        for p in r[:4]:
            d = L.poly([(p[0], p[1] - 9), (p[0] + 9, p[1]), (p[0], p[1] + 9), (p[0] - 9, p[1])])
            L.leave(d)
        for x, y in ((652, 40), (652, 792)):  # forged corners
            u = -1 if y > 400 else 1
            tri = L.poly([f(690, y - 24 * u), f(690, y + 78 * u), f(664, y + 70 * u), f(630, y + 8 * u), f(610, y - 24 * u)])
            L.outline(tri, 4, cut=False)
            L.clear(tri, chatter=0)
            L.clear(tri, on=hide, chatter=0)
            L.leave(tri, on=gold)
            L.leave(L.disc(*f(672, y + 14 * u), 6))
    L.gouge([(700, 20), (700, 806)], 5, 'knife', cut=False, smooth=False)
    tail = [(716, 8), (742, 8), (744, 806), (730, 790), (715, 808)]
    t = L.poly(tail)
    L.outline(t, 4, cut=False)
    L.clear(t, chatter=0)
    L.clear(t, on=hide, chatter=0)
    L.leave(t, on=ribbon)
    L.gouge([(738, 30), (739, 780)], 3, 'v', cut=False, smooth=False)
    return save('scene-book', even(L).pull(), np.clip(blur(c, 0.8), 0, 1), 82)


ALL = {
    'chart': chart, 'chapel': chapel, 'book': book,
}
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    names = sys.argv[1:] or list(ALL)
    print({n: ALL[n]() for n in names}, 'KB')
