"""Prints the woodcut pack into src/assets/print. The forged originals are never touched.
    python tools/print/pack.py [icons arcana portraits ui]      ONLY=heart,board limits it, NEW=1 prints only what is missing
Icons, cards and frames are cut anew from their bare shapes by cut.py: trace them first (npm run bake:plates). Trace and cut the icons
before the cards, which carry icons. Portraits are cut from the models' own solids by figure.py: trace
them with npm run bake:figures."""
import glob
import os
import sys
import time
import zlib
from multiprocessing import Pool

os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')  # one thread a worker, or they fight over the cores

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', 'src', 'assets'))

PLATES = os.path.normpath(os.path.join(HERE, '..', '..', 'node_modules', '.cache', 'plates'))


def HOW(kind, name):
    """how each kind is cut (cut.py)"""
    if kind == 'arcana':
        return dict(unit=6.2, gap=2.5, line=0.62, wob=0.3, rays=(0.5, 0.42, 120), solid=True)
    if name == 'scene-smithy':  # the rays come from the fire
        return dict(unit=1.15, gap=4.4, line=0.95, rays=(0.5, 0.6, 130, 0.95), solid=True)
    if name.startswith('scene-'):
        return dict(unit=2.0, gap=4.2, line=0.8, rays=(0.5, 0.44, 90), solid=True, calm=(0.5, 0.515, 0.262, 'straw'))
    if kind == 'ui':
        o = dict(unit=1.0, gap=4.6, line=0.9, wob=0.25)
        return {**o, 'comb': 0.34} if name.startswith('plate') else o  # words stand on the plates
    return dict(reverse=name in ('eclipse', 'orrery', 'gloom'))  # small black things would be lost on dark leather


# parchment is the paper itself and leather is a texture, the pointers must stay crisp, and the rest are cut by spire.py, slots.py and windows.py
KEEP = {'leather', 'leaf', 'gilt', 'scroll', 'cursor', 'cursor2', 'aim', 'aim2', 'spire', 'spireLit', 'slot', 'slotRed', 'slotGilt', 'bezel',
        'scene-chart', 'scene-chapel', 'scene-book'}
SHARED = ('act-', 'emo-')  # the emote wheel is flat in both packs (tools/signs)


def pull(job):
    from PIL import Image
    kind, src = job
    name = os.path.basename(src)[:-5]
    seed = zlib.crc32(name.encode()) % 9999
    im = Image.open(src).convert('RGBA')
    plate = os.path.join(PLATES, kind, name)
    if kind == 'portraits':
        from figure import cut
        base = os.path.join(PLATES, os.path.relpath(src, ROOT))[:-5]
        standing = name.startswith('f_')  # a whole figure on a card is small: a finer knife
        out = cut(base, im.size, seed=seed, **(dict(unit=4.4, gap=3.0) if standing else {}))
    else:
        from cut import cut
        out = cut(plate, im.size, seed=seed, **HOW(kind, name))
    if im.getchannel('A').getextrema()[0] > 250:
        out = out.convert('RGB')
    dst = os.path.join(ROOT, 'print', os.path.relpath(src, ROOT))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    out.save(dst, quality=78, method=5)
    return kind, os.path.getsize(dst)


if __name__ == '__main__':
    t = time.time()
    only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
    jobs = []
    for kind in sys.argv[1:] or ('icons', 'arcana', 'portraits', 'ui'):
        for f in sorted(glob.glob(os.path.join(ROOT, kind, '**', '*.webp'), recursive=True)):
            n = os.path.basename(f)[:-5]
            done = os.environ.get('NEW') and os.path.exists(os.path.join(ROOT, 'print', os.path.relpath(f, ROOT)))
            if not (kind == 'ui' and n in KEEP) and not (kind == 'icons' and n.startswith(SHARED)) and not done and (not only or n in only):
                jobs.append((kind, f))
    jobs.sort(key=lambda j: -os.path.getsize(j[1]))
    tot = {}
    with Pool(8) as p:
        for kind, b in p.imap_unordered(pull, jobs):
            n, s = tot.get(kind, (0, 0))
            tot[kind] = (n + 1, s + b)
    print({k: f'{n} pictures, {s // 1024} KB' for k, (n, s) in tot.items()}, f'{time.time() - t:.0f}s')
