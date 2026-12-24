"""The Ninefold Spire as a two-colour block print: a hand-cut key block, one crimson and one ochre block, pulled on parchment.
Tone is only ever the width and spacing of cuts; nothing here is a gradient, a bevel or a glow.
    python tools/print/spire.py            writes src/assets/ui/spire.webp (every window dark) and spireLit.webp (the windows alone, burning)
src/ui/screens/home.js lays the second over the first one floor at a time, so floor_y() here and floorAt() there must agree.
linocut.py and core.py are from https://github.com/cloveric/claude-drawing-skill (MIT, see LICENSE)."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
from core import blur, spline
from linocut import Linocut

W, H = 640, 1320
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'assets', 'ui')
L = Linocut(W, H, block=(6, 6, W - 6, H - 6), seed=29, paper='#ead6a8', ink='#1d1110', rim=9)
rng = np.random.default_rng(12)
red = L.colour_block('#931f14', offset=(3, -2), mottle=0.3)
lamp = L.colour_block('#e39a2e', offset=(-2, 2), mottle=0.2)
U = rng.uniform

FOOT, TOP, R9 = 1076, 356, 0.93
H0 = (FOOT - TOP) * (1 - R9) / (1 - R9 ** 9)
floor_y = lambda i: FOOT - H0 * (1 - R9 ** i) / (1 - R9)
axis = lambda y: 326 + 9 * np.sin((FOOT - y) / 300)  # nobody up there owned a plumb line
SX, SY, SR = 352, 236, 104


# ------------------------------------------------------------ the sky: wind winding round the hole where the Sun was
def wind(x, y):
    d = np.hypot(x - SX, y - SY)
    ring = np.degrees(np.arctan2(y - SY, x - SX)) + 90
    k = np.clip(1.25 - d / 520, 0, 1)
    flat = 176 + 9 * np.sin(x / 90 + y / 70)
    dv = (ring - flat + 180) % 360 - 180
    return flat + dv * k


def gusts(x, y):
    d = np.hypot(x - SX, y - SY)
    band = 0.5 + 0.5 * np.sin(d / 27 + 0.7 * np.sin(np.arctan2(y - SY, x - SX) * 3))
    return np.clip((d - SR - 44) / 30, 0, 1) * (0.08 + 0.92 * band ** 3) * (0.9 if y < 700 else 0.5)


L.flow([(0, 0), (W, 0), (W, 960), (0, 960)], wind, n=430, length=(34, 170), width=(1.8, 5.2), density=gusts)
for k in range(40):  # rays: a long, a short, a long, none of them quite true
    a = 2 * np.pi * k / 40 + U(-0.025, 0.025)
    r0, r1 = SR + U(9, 13), SR + (U(46, 60) if k % 2 else U(22, 30))
    L.gouge([(SX + np.cos(a) * r0, SY + np.sin(a) * r0), (SX + np.cos(a) * r1, SY + np.sin(a) * r1)],
            U(6, 8.5) if k % 2 else U(4, 5.5), 'v', smooth=False, taper=(0.06, 0.8))
sun = L.disc(SX, SY, SR)
L.clear(sun, chatter=0)
L.leave(L.disc(SX, SY, SR - 5), on=red)
L.rings(SX, SY, [SR - 14, SR - 27, SR - 43], width=3.6, arc=(0.4, 1.5), gap=(0.1, 0.5), on=red)
for _ in range(26):
    x, y = U(20, W - 20), U(24, 820)
    if np.hypot(x - SX, y - SY) > SR + 70:
        s = U(3.5, 7)
        for a in (0, np.pi / 2):
            c, q = np.cos(a) * s, np.sin(a) * s
            L.gouge([(x - c, y - q), (x + c, y + q)], s * 0.45, 'v', smooth=False, taper=(0.5, 0.5))

# ------------------------------------------------------------ far mountains, white with their shadow sides scored
for line, dens in (([(0, 900), (44, 842), (78, 868), (128, 782), (176, 872), (214, 930), (440, 930), (488, 846), (520, 874), (566, 800), (606, 866), (640, 838)], 0.55),
                   ([(0, 1000), (58, 948), (104, 978), (156, 918), (206, 1010), (450, 1010), (498, 938), (548, 984), (596, 926), (640, 968)], 0.95)):
    P = np.array(line, np.float32)
    jag = [(x + U(-3, 3), y + U(-7, 7)) for x, y in zip(np.arange(0, W + 1, 13), np.interp(np.arange(0, W + 1, 13), P[:, 0], P[:, 1]))]
    m = L.poly(jag + [(W, 1180), (0, 1180)])
    L.outline(m, 5, cut=False)
    L.clear(m, chatter=0.25, angle=70)
    J = np.array(jag)
    sl = np.gradient(np.interp(np.arange(W), P[:, 0], P[:, 1]))
    top = lambda x: np.interp(x, J[:, 0], J[:, 1])
    L.hatch(m, angle=62, spacing=8.5, width=3.6, dash=(16, 58), gap=(5, 16), cut=False,
            density=lambda x, y, d=dens: np.clip((1.0 if sl[int(np.clip(x, 0, W - 1))] > 0.2 else 0.1) * d * (1.25 - (y - top(x)) / 170), 0, 1))
    for a, b in zip(jag, jag[1:]):
        L.gouge([a, b], 3.4, 'knife', cut=False, smooth=False)


# ------------------------------------------------------------ horns: pale, ringed, and no two the same
def horn(pts, w, rings=7, snapped=False):
    P = spline(pts, 14)
    if snapped:
        P = P[: int(len(P) * 0.7)]
    s = L.stroke(P, w, 'brush', end=w * 0.42 if snapped else 1.2, jitter=0.05)
    m = L.mask_of([s])
    L.outline(m, 9, cut=False)
    L.clear(m, chatter=0)
    n = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-6
    N = np.stack([-T[:, 1], T[:, 0]], 1)
    if N[n // 3][1] < 0:
        N = -N  # the belly is the side that hangs down
    for q in np.linspace(0.05, 0.62, rings):
        k = int(q * (n - 1))
        ww = w * (1 - q * 0.8) * 0.5
        c = P[k]
        L.gouge([c + N[k] * ww, c + N[k] * ww * U(-0.35, 0.05) + T[k] * w * 0.12], U(2.4, 3.6), 'v', cut=False, smooth=False, taper=(0.02, 0.8))
    k0, k1 = int(n * 0.04), int(n * 0.8)
    under = [P[k] + N[k] * w * (1 - k / n * 0.85) * 0.36 for k in range(k0, k1, 4)]
    L.gouge(under, w * 0.17, 'v', cut=False, smooth=False, taper=(0.1, 0.7))


for i in range(8, -1, -1):
    k = R9 ** i
    y = floor_y(i + 1) + 12 * k
    c = axis(y)
    for s in (-1, 1):
        a = 116 * k
        l = (58 + (i % 2) * 24 + U(-9, 9)) * (0.5 + 0.5 * k)
        up = U(72, 98) * k
        horn([(c + s * (a - 14), y), (c + s * (a + l * 0.5), y + U(6, 12) * k), (c + s * (a + l), y - 20 * k), (c + s * (a + l * U(0.8, 1.0)), y - up)],
             U(28, 34) * (0.35 + 0.65 * k), rings=6, snapped=(i, s) in ((5, 1), (2, -1)))


# ------------------------------------------------------------ the tower
def course(y0, y1, hw, cx, sag, rows, keep=1.0):
    """bricks cut out of the black: broad faces where the light falls, slivers as the wall turns away"""
    rh = (y1 - y0) / rows
    for r in range(rows):
        yy = y0 + rh * (r + 0.5)
        th = -1.5 + (0.17 if r % 2 else 0) + U(-0.03, 0.03)
        while th < 1.45:
            step = 0.34 * U(0.8, 1.25)
            t2 = min(th + step, 1.5)
            mid = (th + t2) / 2
            lam = np.clip(np.cos(mid + 0.72), 0, 1) ** 1.25
            if lam > 0.13 and U(0, 1) < keep * (0.94 if lam > 0.5 else 0.6):
                w = hw(yy)
                a, b = cx(yy) + w * np.sin(th) + 1.7, cx(yy) + w * np.sin(t2) - 1.7
                if lam < 0.45:
                    b = a + (b - a) * U(0.35, 0.8)
                if b - a > 2:
                    ys = yy + sag * (1 - np.cos(mid)) + U(-0.6, 0.6)
                    L.gouge([(a, ys), (b, ys + U(-0.8, 0.8))], rh * 0.8 * (0.34 + 0.66 * lam), 'knife' if lam > 0.5 else 'u', smooth=False, jitter=0.16)
            th = t2


def lancet(cx, cy, r, h, g=0.0):
    r, h = r + g, h + g
    return [(cx - r, cy + h), (cx - r, cy - h * 0.3), (cx - r * 0.72, cy - h * 0.66), (cx, cy - h), (cx + r * 0.72, cy - h * 0.66), (cx + r, cy - h * 0.3), (cx + r, cy + h)]


WIN = []
for i in range(9):
    k = R9 ** i
    y1, y0 = floor_y(i), floor_y(i + 1)
    hw = lambda y, a=118 * k, b=109 * k: a + (b - a) * (y1 - y) / (y1 - y0)
    ed = [(axis(y) - hw(y), y) for y in np.linspace(y1 + 3, y0, 6)] + [(axis(y) + hw(y), y) for y in np.linspace(y0, y1 + 3, 6)]
    L.outline(L.poly(ed), 4)
    L.leave(ed)
    course(y0 + 11 * k, y1 - 4 * k, hw, axis, (i - 2) * 1.5, 6)
    # the slab above it, iron-dark, lit along its top edge
    c, b = axis(y0), 109 * k
    sg = (i - 1.5) * 1.6
    arc = lambda e, dy: [(c + (b + e) * np.sin(t), y0 + dy + sg * (1 - np.cos(t))) for t in np.linspace(-1.571, 1.571, 15)]
    slab = arc(15 * k, -7 * k) + arc(7 * k, 12 * k)[::-1]
    L.outline(L.poly(slab), 3.4)
    L.leave(slab)
    L.gouge(arc(11 * k, -3.4 * k)[:11], 3.4 * k, 'v', smooth=False, taper=(0.02, 0.6))
    for t in np.linspace(-1.25, 0.95, 9):
        L.jab(c + (b + 9 * k) * np.sin(t), y0 + 5 * k + sg * (1 - np.cos(t)), U(3.4, 4.6) * k * (1.0 if t < 0.3 else 0.7), angle=95)
    # windows
    yy = y1 - (y1 - y0) * 0.44
    for o in ((-1, 0, 1) if i > 1 else (-1, 1)):
        x = axis(yy) + o * (64 if i > 1 else 72) * k + U(-2, 2)
        r, h = (11 if o else 13.5) * k, (24 if o else 30) * k
        WIN.append((i, x, yy + abs(o) * 3 * k + U(-1.5, 1.5), r, h))
for i, x, y, r, h in WIN:
    L.clear(lancet(x, y, r, h, 5.2), chatter=0)
    L.leave(lancet(x, y, r, h, 2.4))
    L.gouge([(x - r - 8, y + h + 6), (x + r + 8, y + h + 6)], 4.4, 'u', smooth=False, taper=(0, 0.2))

# ------------------------------------------------------------ the roof between its two great horns
t = TOP - 4
c = axis(t)
for s, dx, dy in ((-1, 142, 206), (1, 150, 184)):
    horn([(c + s * 34, t - 22), (c + s * 104, t - 14), (c + s * dx, t - 92), (c + s * (dx - 48), t - dy)], 37, rings=9)
roof = [(c - 78, t + 6), (c - 60, t - 52), (c - 32, t - 112), (c - 8, t - 196), (c + 3, t - 236), (c + 12, t - 194), (c + 36, t - 108), (c + 62, t - 50), (c + 80, t + 6)]
L.outline(L.poly(roof), 5)
L.leave(roof)
for r in range(15):
    y = t - 8 - r * 13.5
    lx = np.interp(y, [p[1] for p in roof[:5]][::-1], [p[0] for p in roof[:5]][::-1])
    rx = np.interp(y, [p[1] for p in roof[4:]], [p[0] for p in roof[4:]])
    x = lx + (5 if r % 2 else 11)
    while x < lx + (rx - lx) * 0.62:
        f = 1 - (x - lx) / (rx - lx)
        L.gouge([(x, y - 6), (x + 3.4, y + 2.4), (x + 8, y + 1.5), (x + 10, y - 6)], 3.6 * f, 'v', smooth=True, taper=(0.3, 0.3))
        x += 13 * U(0.9, 1.1)
L.gouge([(c + 3, t - 232), (c + 4, t - 292)], 5, 'knife', cut=False, smooth=False)
flag = [(c + 5, t - 290), (c + 30, t - 298), (c + 54, t - 286), (c + 86, t - 294), (c + 68, t - 280), (c + 82, t - 266), (c + 52, t - 264), (c + 28, t - 274), (c + 5, t - 264)]
L.outline(L.poly(flag), 5, cut=False)
L.clear(L.poly(flag), chatter=0)
L.leave(flag, on=red)
L.gouge([(c + 14, t - 284), (c + 34, t - 288), (c + 56, t - 277)], 2.6, 'v', cut=False)
L.gouge([(c + 12, t - 274), (c + 32, t - 280), (c + 50, t - 271)], 2.2, 'v', cut=False)
L.clear(lancet(c, t - 36, 13, 25, 5), chatter=0)
L.leave(lancet(c, t - 36, 13, 25, 2.4))
L.clear(lancet(c, t - 36, 13, 25, -0.6), chatter=0)
L.clear(L.poly(roof), on=red, chatter=0)
L.leave(lancet(c, t - 36, 13, 25), on=lamp)
L.gouge([(c, t - 62), (c, t - 10)], 3, 'knife', cut=False, smooth=False)

# ------------------------------------------------------------ the rock
crag = [(0, 1196), (34, 1168), (62, 1176), (98, 1128), (140, 1122), (176, 1074), (222, 1070), (440, 1072), (478, 1100), (520, 1096), (556, 1146), (604, 1138), (640, 1174), (640, 1320), (0, 1320)]
L.outline(L.poly(crag), 6)
L.leave(crag)
ribs = np.array([-40, 48, 128, 214, 312, 404, 474, 548, 610, 700])


def facet(x, y):
    x = x - (y - 1100) * 0.12
    j = int(np.clip(np.searchsorted(ribs, x) - 1, 0, 8))
    u = (x - ribs[j]) / (ribs[j + 1] - ribs[j])
    return np.clip(1.3 - u * 1.9, 0, 1) * np.clip(1.4 - (y - 1070) / 260, 0.3, 1)


L.hatch(crag, angle=83, spacing=7.5, width=5.4, dash=(14, 60), gap=(4, 15), density=facet, bend=lambda x, y: 6 * np.sin(y / 23 + x / 40))
# the way up: worn steps, wider as they come toward us
road = spline([(322, 1086), (300, 1112), (352, 1140), (330, 1176), (232, 1206), (190, 1246), (270, 1290), (300, 1330)], 12)
for j in range(0, len(road) - 1, 4):
    x, y = road[j]
    w = 15 + (y - 1080) * 0.2
    L.leave([(x - w - 5, y - 6), (x + w + 5, y - 5), (x + w + 5, y + 7), (x - w - 5, y + 7)])
for j in range(0, len(road) - 1, 4):
    x, y = road[j]
    w = 15 + (y - 1080) * 0.2
    L.gouge([(x - w, y + U(-1, 1)), (x + w, y + U(-1, 1))], 4.6 + (y - 1080) * 0.018, 'knife', smooth=False, jitter=0.2)

# ------------------------------------------------------------ the gate, and its fire
gx, gy = axis(FOOT), FOOT - 34
L.leave(lancet(gx, gy, 33, 46, 14))
for a in np.linspace(np.pi, 2 * np.pi, 10)[:-1]:  # voussoirs
    a += 0.17
    f = 0.55 + 0.45 * (np.cos(a) < 0.2)
    L.gouge([(gx + np.cos(a) * 36, gy - 12 + np.sin(a) * 36), (gx + np.cos(a) * 50, gy - 12 + np.sin(a) * 53)], 11 * f, 'knife', smooth=False)
for s in (-1, 1):
    for q in range(4):
        L.gouge([(gx + s * 36, gy + 2 + q * 11.5), (gx + s * 48, gy + 2 + q * 11.5)], 8.6 if s < 0 else 5, 'knife', smooth=False)
hole = lancet(gx, gy, 26, 40)
L.clear(L.poly(hole), chatter=0)
L.leave(lancet(gx, gy, 27, 41), on=lamp)
for q in (-17, -6, 6, 17):
    L.gouge([(gx + q, gy - 44), (gx + q, gy + 42)], 3.8, 'knife', cut=False, smooth=False, region=L.poly(hole))
for q in (-14, 4, 22):
    L.gouge([(gx - 28, gy + q), (gx + 28, gy + q)], 3.4, 'knife', cut=False, smooth=False, region=L.poly(hole))
L.leave([(gx - 24, FOOT + 8), (gx + 24, FOOT + 8), (gx + 44, 1146), (gx + 6, 1160), (gx - 48, 1120)], on=lamp)
L.hatch([(gx - 60, FOOT + 10), (gx + 60, FOOT + 10), (gx + 60, 1164), (gx - 60, 1164)], angle=-3, spacing=9, width=3.6, dash=(10, 34), gap=(10, 30), tool='u', on=lamp,
        density=lambda x, y: np.clip((y - 1090) / 60, 0.1, 1))

# ------------------------------------------------------------ somebody going up, with a lantern
fx, fy = 212, 1226
ledge = [(fx - 62, fy + 8), (fx - 46, fy - 30), (fx - 26, fy - 74), (fx + 4, fy - 92), (fx + 36, fy - 76), (fx + 70, fy - 34), (fx + 74, fy + 8)]
L.leave(L.poly(ledge, smooth=True))
glow = L.disc(fx + 27, fy - 30, 30)
L.clear(glow, chatter=0)
L.leave(L.disc(fx + 27, fy - 30, 29), on=lamp)
for q in range(14):
    a = 2 * np.pi * q / 14 + U(-0.06, 0.06)
    L.gouge([(fx + 27 + np.cos(a) * 11, fy - 30 + np.sin(a) * 11), (fx + 27 + np.cos(a) * 33, fy - 30 + np.sin(a) * 33)], 3.2, 'v', on=lamp, smooth=False)
cloak = [(fx - 3, fy - 66), (fx + 6, fy - 62), (fx + 9, fy - 52), (fx + 6, fy - 46), (fx + 13, fy - 34), (fx + 15, fy - 4), (fx + 8, fy + 2), (fx - 14, fy + 2), (fx - 20, fy - 2), (fx - 14, fy - 30), (fx - 11, fy - 46), (fx - 12, fy - 56)]
m = L.poly(cloak, smooth=True)
L.outline(m, 5, cut=False)
L.clear(m, chatter=0)
L.clear(m, on=lamp, chatter=0)
L.leave(m, on=red)
L.gouge([(fx + 1, fy - 63), (fx + 5, fy - 57), (fx + 4, fy - 50)], 7, 'v', cut=False, taper=(0.3, 0.3))
L.gouge([(fx + 4, fy - 38), (fx + 18, fy - 42), (fx + 26, fy - 41)], 5, 'knife', cut=False, smooth=False)
L.gouge([(fx + 26, fy - 41), (fx + 27, fy - 36)], 2, 'knife', cut=False, smooth=False)
L.leave([(fx + 21, fy - 36), (fx + 33, fy - 36), (fx + 32, fy - 20), (fx + 22, fy - 20)])
L.clear(L.rect(fx + 24, fy - 33, fx + 30, fy - 23), chatter=0)
for a, b in (((fx - 6, fy - 42), (fx - 13, fy - 4)), ((fx, fy - 40), (fx - 2, fy - 3)), ((fx - 7, fy - 57), (fx - 8, fy - 49))):
    L.gouge([a, b], 2.6, 'v', cut=False, smooth=False)
L.gouge([(fx - 22, fy - 58), (fx - 27, fy + 6)], 3, 'knife', smooth=False)  # a staff

# ravens, black where they cross the disc
for x, y, s, a in ((292, 214, 15, 0.2), (424, 190, 12, -0.3), (408, 262, 17, 0.1), (118, 300, 14, -0.2), (546, 420, 13, 0.25)):
    dark = np.hypot(x - SX, y - SY) < SR
    for d in (-1, 1):
        L.gouge([(x, y), (x + d * s * 0.5, y - s * 0.55 + d * a * s), (x + d * s * 1.25, y - s * 0.1 + d * a * s)], s * 0.42, 'v', cut=not dark, taper=(0.15, 0.7))

os.makedirs(OUT, exist_ok=True)
dark = L.pull()
# the second pull: the same block with its windows opened and inked in ochre
near = np.zeros((H, W), np.float32)
for i, x, y, r, h in WIN:
    L.clear(lancet(x, y, r, h, -0.2), chatter=0)
    L.leave(lancet(x, y, r, h, 1.4), on=lamp)
    L.gouge([(x, y - h), (x, y + h)], max(2.4, r * 0.24), 'knife', cut=False, smooth=False)
    L.gouge([(x - r, y - h * 0.12), (x + r, y - h * 0.12)], max(2.2, r * 0.2), 'knife', cut=False, smooth=False)
    near = np.maximum(near, L.poly(lancet(x, y, r, h, 7)))
lit = L.pull().convert('RGBA')
lit.putalpha(Image.fromarray((np.clip(blur(near, 1.0) * 1.3, 0, 1) * 255).astype(np.uint8)))
dark.save(os.path.join(OUT, 'spire.webp'), quality=80, method=6)
lit.save(os.path.join(OUT, 'spireLit.webp'), quality=80, method=6)
print({f: round(os.path.getsize(os.path.join(OUT, f)) / 1024) for f in ('spire.webp', 'spireLit.webp')}, 'KB; floors', [round(floor_y(i) / H, 4) for i in range(10)])
