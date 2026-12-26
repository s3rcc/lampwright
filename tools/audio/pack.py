"""Turns the rendered masters into what the game ships: public/audio/*.mp3 and src/audio/library.json.

python pack.py FX_RENDER[,LATER_FX_RENDER...]     (needs numpy and ffmpeg). Music comes from each piece's newest render, r1, r2, ...; a piece with none keeps what ships.
With --sheet cards only that sheet of effects is packed; everything else stays as it ships, to the byte.
The same with --songs relit_wood,relit_brass for pieces of music; it takes no FX_RENDER.
An MP3 decoder may shift a file by a few hundredths of a second. A loop therefore carries a little of its own end in front and of its own
start behind, so any window of exactly the loop's length is seamless; the effects sheet opens with a click the game finds and measures from."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/audio'
LIB = ROOT / 'src/audio/library.json'
OLD = json.loads(LIB.read_text(encoding='utf-8')) if LIB.is_file() else {'songs': {}}
MUSIC = Path(os.environ.get('LAMP_AUDIO', Path.home() / '.music-skill/lampwright2'))
SR = 44100
PRE, POST = 0.25, 0.35
# semitones from D, the key the musical effects are written in; and how much louder the game plays the piece, in dB
SONGS = {
    'hub': (0, 2), 'wood': (-5, 0), 'brass': (0, 0), 'abyss': (-2, 0), 'boss_wood': (2, 0), 'boss_brass': (0, 0),
    'boss_abyss': (-2, 0), 'dawn': (0, 3), 'fall': (0, 1), 'relit_wood': (2, 0), 'relit_brass': (0, 0),
    'relit_abyss': (-2, 0),
}
# how loud each layer of a piece with a fight in it ships (LUFS). Places stay quiet; a fight is a wall and has no holes in it
LOUD = {
    'wood': (-24.5, -13),
    'brass': (-24.5, -13),
    'abyss': (-24.5, -13),
    'boss_wood': (-13.5, -14),
    'boss_brass': (-13.5, -14),
    'boss_abyss': (-13.5, -14),
    'relit_wood': (-13.5, -14),
    'relit_brass': (-13.5, -14),
    'relit_abyss': (-13.5, -14),
}
# loudest 200 ms of each effect (dB RMS): the balance the fights were tuned with
LEVEL = dict(
    ui=-28, uiOk=-24, uiNo=-23.5, swing1=-22, swing2=-23, hit1=-15.5, hit2=-16, dash=-22, step=-29, heavy=-15.5,
    hitH=-12.5, punch=-15, hurt=-14.5, die=-16.5, crit=-13.5, block=-16.5, ready=-22.5, coin=-25, throw=-23,
    boom=-11.5, slam=-12, nova=-10.5, death=-11, fire=-17, zap=-19.5, ice=-19.5, shatter=-17.5, hex=-16.5, water=-18.5,
    arrow=-19.5, bolt=-18.5, beam=-15, charge=-21, spawn=-20.5, roar=-11, bell=-17, gear=-24, temper=-19, door=-16,
    # the choosing screen: under the voice of the menu, up to three in a row
    card=-30, cardUp=-37, deal=-29, take=-27, rare=-30, oath=-25,
    # the end of a run, line by line
    tally=-26, toll=-25,
    # an instrument that is a weapon: heard three times a second, so never above the blow it deals
    pluck=-23, chord=-20, gliss=-20.5, horn=-19, fiddle=-22, pizz=-20,
    # what the people of a scene do: close, and never as loud as a fight
    tread=-25, cloth=-28, coat=-25, settle=-22.5, pouch=-31, kindle=-27, snuff=-27, hinge=-24, lap=-26, clapping=-28,
    pickup=-20.5, boon=-18, heal=-20, clear=-16.5, blip=-28, battle=-12.5, wave=-15, kill=-11.5, rage=-10.5,
    bed_hub=-31, bed_wood=-34, bed_brass=-32, bed_abyss=-32,
)
# effects that ship in a file of their own, so that they can change without touching the rest
SHEETS = {
    'cards': ['card', 'cardUp', 'deal', 'take', 'rare', 'oath'],
    'foley': ['tread', 'cloth', 'coat', 'settle', 'pouch', 'kindle', 'snuff', 'hinge', 'lap', 'clapping'],
    'end': ['tally', 'toll'],
    'song': ['pluck', 'chord', 'gliss', 'horn', 'fiddle', 'pizz'],
}
NAMES = {'hit_h': 'hitH', 'ui_ok': 'uiOk', 'ui_no': 'uiNo', 'card_up': 'cardUp', 'card_take': 'take', 'card_rare': 'rare'}


def read(path):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def mp3(x, name, rate):
    x = np.asarray(x, np.float32)
    ch = 1 if x.ndim == 1 else 2
    subprocess.run(
        [
            'ffmpeg',
            '-y',
            '-v',
            'error',
            '-f',
            'f32le',
            '-ar',
            str(SR),
            '-ac',
            str(ch),
            '-i',
            '-',
            '-c:a',
            'libmp3lame',
            '-b:a',
            rate,
            '-map_metadata',
            '-1',
            str(OUT / (name + '.mp3')),
        ],
        input=x.tobytes(),
        check=True,
    )


def ring(x):
    """a loop with its own end before it and its own start after it"""
    a, b = round(PRE * SR), round(POST * SR)
    return np.concatenate([x[-a:], x, x[:b]])


def loud(x):
    """loudest 200 ms, dB RMS over both channels"""
    x = x if x.ndim > 1 else x[:, None]
    e = np.concatenate([[0], np.cumsum((x.astype(np.float64) ** 2).mean(1))])
    n = min(len(x), SR // 5)
    return 10 * np.log10((e[n:] - e[:-n]).max() / n + 1e-12)


def lufs(x):
    e = subprocess.run(
        [
            'ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
            'ebur128', '-f', 'null', '-',
        ],
        input=np.asarray(x, np.float32).tobytes(),
        capture_output=True,
        check=True,
    ).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


def through(x, chain):
    """ffmpeg filters over a loop: it runs in with its own end and out with its own start, so the seam stays shut"""
    p = 2 * SR
    y = np.concatenate([x[-p:], x, x[:p]]).astype(np.float32)
    raw = subprocess.run(
        [
            'ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', chain, '-f', 'f32le',
            '-',
        ],
        input=y.tobytes(),
        capture_output=True,
        check=True,
    ).stdout
    y = np.frombuffer(raw, np.float32).reshape(-1, 2)
    assert abs(len(y) - len(x) - 2 * p) < 8, 'a filter changed the length'
    return y[p:p + len(x)].copy()


def finish(x, want):
    """one layer brought to its loudness. A quiet one is only turned; a loud one is squeezed, slowly enough to leave the drums their front, and capped"""
    if want < -20:
        return x * 10 ** ((want - lufs(x)) / 20)
    x = through(x * 10 ** ((-15 - lufs(x)) / 20), 'acompressor=threshold=-20dB:ratio=2.2:attack=22:release=160:knee=6')
    gain = want - lufs(x)
    for _ in range(3):
        y = through(x * 10 ** (gain / 20), 'alimiter=limit=-1.2dB:attack=3:release=55:level=0:latency=1')
        gain += want - lufs(y)
    return y


def cap(x, top=.84, w=66):
    """holds the peaks of an effect under a ceiling: it turns down 1.5 ms before a peak and back up over 40 ms, so a blow stays round. MP3 adds a little on top"""
    a = np.abs(x)
    need = np.minimum(
        1,
        top / np.maximum(np.lib.stride_tricks.sliding_window_view(np.pad(a, w), 2 * w + 1).max(1), 1e-9),
    )
    up = 1 - np.exp(-1 / (.04 * SR))
    g = np.empty_like(need)
    v = 1.
    for i, n in enumerate(need):
        v = n if n < v else v + (n - v) * up
        g[i] = v
    return x * np.convolve(np.pad(g, w // 2, mode='edge'), np.ones(w + 1) / (w + 1), 'valid')[:len(x)]


def song(name):
    key, louder = SONGS[name]
    res = {'key': key, 'gain': round(10 ** (louder / 20), 3)}
    # the newest finished render
    done = lambda p: (p / 'loop.wav').is_file() or name == 'fall' and (p / 'master.wav').is_file()
    d = max(filter(done, (MUSIC / name).glob('r[0-9]*')), key=lambda p: int(p.name[1:]), default=None)
    if not d:
        print(name, 'has no render here: the shipped one stays')
        return OLD['songs'][name]
    if name == 'fall':
        mp3(read(d / 'master.wav'), name, '128k')
        return {**res, 'once': True, 'files': [name]}
    files = {p.stem: p for p in (d / 'layers').glob('*.wav')} or {'base': d / 'loop.wav'}
    parts = {k: read(files[k]) for k in ('base', 'fight') if k in files}
    n = len(parts['base'])
    assert all(len(x) == n for x in parts.values()), f'{name}: layers of different lengths'
    parts = {k: finish(x, LOUD[name][k == 'fight']) if name in LOUD else x for k, x in parts.items()}
    print(name, d.name, round(n / SR, 2), 's', *(f'{k} {lufs(x)}' for k, x in parts.items()))
    out = {k: name if k == 'base' else f'{name}_{k}' for k in parts}
    for k, x in parts.items():
        mp3(ring(x), out[k], '128k')
    return {**res, 'len': round(n / SR, 6), 'files': list(out.values())}


def songs(names=SONGS):
    # ffmpeg does the work, so threads are enough
    with ThreadPoolExecutor(4) as pool:
        return dict(zip(names, pool.map(song, names)))


def effects(render, only=None):
    man = {}
    sheets = {}
    fx, beds = {}, {}
    home = {n: k for k, l in SHEETS.items() for n in l}
    # a later render of a few sounds replaces those in an earlier one
    for folder in render.split(','):
        new = {}
        for p in sorted(p for p in Path(folder).rglob('*.wav') if p.parent.name != 'instruments'):
            name, _, k = p.stem.rpartition('_')
            if k.isdigit():
                new.setdefault(NAMES.get(name, name), []).append(read(p))
        man.update(new)
    # said before anything is written over
    missing = set(SHEETS[only] if only else LEVEL) - set(man)
    assert not missing, missing
    for name, takes in man.items():
        if only and home.get(name) != only:
            continue
        if name.startswith('bed_'):
            x = takes[0]
            x = x * 10 ** ((LEVEL[name] - loud(x)) / 20)
            mp3(ring(x), name, '96k')
            beds[name[4:]] = round(len(x) / SR, 6)
            continue
        fx[name] = []
        if home.get(name, 'fx') not in sheets:
            head = np.zeros(SR * 3 // 10)
            head[round(.1 * SR):round(.1 * SR) + 24] = .9
            sheets[home.get(name, 'fx')] = [head]
        sheet = sheets[home.get(name, 'fx')]
        at = sum(map(len, sheet)) / SR
        mono = [t.mean(1) for t in takes]
        for x in mono:
            hot = np.flatnonzero(np.abs(x) > np.abs(x).max() * .003)
            x = x[max(0, hot[0] - 40):hot[-1] + 1].copy()
            # up to its level again after the peaks came down
            for _ in range(3):
                x = cap(x * 10 ** ((LEVEL[name] - loud(x)) / 20))
            f = min(len(x) // 3, 700)
            x[-f:] *= np.linspace(1, 0, f)
            fx[name].append([round(at, 4), round(len(x) / SR, 4)])
            gap = SR // 12
            sheet += [x, np.zeros(gap)]
            at += (len(x) + gap) / SR
    for k, sheet in sheets.items():
        x = np.concatenate(sheet)
        mp3(x, k, '144k')
        print('sheet', k, round(len(x) / SR, 1), 's')
    return fx, beds


def option(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


def packed():
    """what of the library changes: all of it, one sheet, or a few pieces"""
    if pieces := option('--songs'):
        return {'songs': {**OLD['songs'], **songs(pieces.split(','))}}
    only = option('--sheet')
    fx, beds = effects(sys.argv[1], only)
    if only:
        return {'sheets': SHEETS, 'fx': dict(sorted({**OLD['fx'], **fx}.items()))}
    return {'pre': PRE, 'click': .1, 'songs': songs(), 'beds': beds, 'sheets': SHEETS, 'fx': dict(sorted(fx.items()))}


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    lib = {**OLD, **packed()}
    LIB.write_text(
        json.dumps(lib, separators=(',', ':')).replace('},"', '},\n"').replace(']],"', ']],\n"') + '\n',
        encoding='utf-8',
        newline='\n',
    )
    print(round(sum(p.stat().st_size for p in OUT.glob('*.mp3')) / 1e6, 1), 'MB')
