"""The small boxes of the interface, as a bookbinder makes them: a flat field of dyed leather with a gold fillet run round it by
hand and one stamp in each corner. Same tools as spire.py, so the lines swell, waver and wear like the lines of the prints.
    python tools/print/slots.py            writes src/assets/ui/slot, slotRed, slotGilt and bezel (9-slices, corner 28 px)"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
from core import blur
from linocut import Linocut

N, C = 144, 28
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'src', 'assets', 'ui')


def over(ground, paper):
    """ink is multiplied by what it is printed on: the ink that comes out as `ground` on `paper`"""
    g, p = ([int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in (ground, paper))
    return '#' + ''.join(f'{min(255, round(a / b * 255)):02x}' for a, b in zip(g, p))


def box(name, ground, line, seed, field=True, gilt=False):
    """the block is the leather, and what is cut away lets the gold through; gilt: a leaf of gold with the lines pressed dark into it"""
    paper, ink = (ground, line) if gilt else (line, ground)
    L = Linocut(N, N, block=(1, 1, N - 1, N - 1), seed=seed, paper=paper, ink=over(ink, paper), ss=4, rim=2)
    L.key.film = np.ones((N, N), np.float32)
    L.key.press = np.full((N, N), 1.4, np.float32)
    clear, leave = L.clear, L.leave
    if gilt:
        L.clear(L.rect(2.5, 2.5, N - 2.5, N - 2.5), chatter=0)
        clear, leave = (lambda m, **o: L.leave(m)), (lambda m: L.clear(m, chatter=0))
    k = 17
    for a, w in ((6.5, 3.2), (12.5, 1.5)):
        e = N - a
        for p in ([(k, a), (N - k, a)], [(k, e), (N - k, e)], [(a, k), (a, N - k)], [(e, k), (e, N - k)]):
            L.gouge(p, w, 'knife', smooth=False, jitter=0.2, cut=not gilt)
    for sx in (0, 1):
        for sy in (0, 1):
            at = lambda x, y: (N - x if sx else x, N - y if sy else y)
            m = L.poly([at(4.5, 11.5), at(11.5, 4.5), at(18.5, 11.5), at(11.5, 18.5)])
            clear(m, chatter=0)
            leave(L.disc(*at(11.5, 11.5), 2.1))
            L.gouge([at(17, 17), at(24.5, 24.5)], 4.6, 'v', smooth=False, taper=(0.35, 0.6), cut=not gilt)
    im = np.asarray(L.pull(), np.float32)
    # the field is stretched over the box, so it has to be plain: leather keeps only its colour there
    y, x = np.mgrid[0:N, 0:N] + 0.5
    d = np.minimum(np.minimum(x, N - x), np.minimum(y, N - y))
    plain = np.median(im[C:-C, C:-C].reshape(-1, 3), 0)
    k = np.clip((d - (C - 9)) / 9, 0, 1)[..., None]
    if field:
        im = im * (1 - k) + plain * k
    out = np.dstack([im, np.asarray(Image.fromarray(L._outer).resize((N, N), Image.BOX), np.float32)])
    if not field:
        gold = blur((np.abs(im - plain).sum(2) > 60).astype(np.float32), 1.6)
        out[..., 3] *= np.clip(np.maximum(gold * 3, d < 8), 0, 1)
    f = os.path.join(OUT, name + '.webp')
    Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(f, quality=88, method=6)
    return os.path.getsize(f)


print({
    'slot': box('slot', '#251411', '#b5853f', 3),
    'slotRed': box('slotRed', '#66151c', '#e6b65c', 5),
    'slotGilt': box('slotGilt', '#dfae52', '#5a2712', 7, gilt=True),
    'bezel': box('bezel', '#1c0e0c', '#c8964a', 9, field=False),
})
