"""Packs a baked effect sheet as small as it goes without changing one pixel:  python tools/squeeze.py art|pixelfx
The bakers leave the plain sheet in node_modules/.cache/sheets; the game loads src/assets/<name>.webp."""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))

for name in sys.argv[1:]:
    src = os.path.join(ROOT, 'node_modules', '.cache', 'sheets', name + '.png')
    dst = os.path.join(ROOT, 'src', 'assets', name + '.webp')
    im = Image.open(src).convert('RGB')
    im.save(dst, lossless=True, quality=100, method=6, exact=True)
    if not np.array_equal(np.asarray(im), np.asarray(Image.open(dst).convert('RGB'))):
        sys.exit(name + ' is not the same picture any more')
    print(f'{name}: {os.path.getsize(src) // 1024} kB -> {os.path.getsize(dst) // 1024} kB')
