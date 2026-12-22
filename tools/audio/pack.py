"""Turns the rendered masters into what the game ships: public/audio/*.mp3 and src/audio/library.json.

python pack.py FX_RENDER[,LATER_FX_RENDER...]     (needs numpy and ffmpeg). Music comes from each piece's newest render, r1, r2, ...
An MP3 decoder may shift a file by a few hundredths of a second. A loop therefore carries a little of its own end in front and of its own
start behind, so any window of exactly the loop's length is seamless; the effects sheet opens with a click the game finds and measures from."""
import json, os, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'public/audio'
MUSIC = Path(os.environ.get('LAMP_AUDIO', Path.home() / '.music-skill/lampwright2')); SR = 44100
PRE, POST = 0.25, 0.35
# semitones from D, the key the musical effects are written in; and how much louder the game plays the piece, in dB
SONGS = {'hub': (0, 2), 'wood': (-5, 1), 'brass': (0, 1), 'abyss': (-2, 1), 'boss_wood': (2, 2.5), 'boss_brass': (0, 0.5), 'boss_abyss': (-2, 2), 'dawn': (0, 3), 'fall': (0, 1)}
# loudest 200 ms of each effect (dB RMS): the balance the fights were tuned with
LEVEL = dict(ui=-29, uiOk=-25.5, uiNo=-25, swing1=-27, swing2=-28, hit1=-20, hit2=-20, dash=-26, step=-30, heavy=-19, hitH=-16.5, punch=-19.5, hurt=-19, die=-21, crit=-18.5, block=-21, ready=-24, coin=-27,
             throw=-28, boom=-16, slam=-16, nova=-13.5, death=-14, fire=-21, zap=-24.5, ice=-24, shatter=-21.5, hex=-20, water=-22.5, arrow=-24, bolt=-23.5, beam=-19.5, charge=-26, spawn=-25, roar=-14.5, bell=-18,
             gear=-26, temper=-21, door=-19, pickup=-22, boon=-19.5, heal=-21.5, clear=-18.5, blip=-29, bed_hub=-31, bed_wood=-34, bed_brass=-32, bed_abyss=-32)
NAMES = {'hit_h': 'hitH', 'ui_ok': 'uiOk', 'ui_no': 'uiNo'}


def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def mp3(x, name, rate):
    x = np.asarray(x, np.float32); ch = 1 if x.ndim == 1 else 2
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', str(OUT / (name + '.mp3'))], input=x.tobytes(), check=True)

def ring(x):
    """a loop with its own end before it and its own start after it"""
    a, b = round(PRE * SR), round(POST * SR); return np.concatenate([x[-a:], x, x[:b]])

def loud(x):
    """loudest 200 ms, dB RMS over both channels"""
    x = x if x.ndim > 1 else x[:, None]; e = np.concatenate([[0], np.cumsum((x.astype(np.float64) ** 2).mean(1))]); n = min(len(x), SR // 5); return 10 * np.log10((e[n:] - e[:-n]).max() / n + 1e-12)

soft = lambda x: np.where(np.abs(x) < .7, x, np.sign(x) * (.7 + .28 * np.tanh((np.abs(x) - .7) / .28)))

def song(name):
    key, louder = SONGS[name]; res = {'key': key, 'gain': round(10 ** (louder / 20), 3)}
    done = lambda p: (p / 'loop.wav').is_file() or name == 'fall' and (p / 'master.wav').is_file(); d = max(filter(done, (MUSIC / name).glob('r[0-9]*')), key=lambda p: int(p.name[1:]))   # the newest finished render
    if name == 'fall': mp3(read(d / 'master.wav'), name, '128k'); return {**res, 'once': True, 'files': [name]}
    files = {p.stem: p for p in (d / 'layers').glob('*.wav')} or {'base': d / 'loop.wav'}; parts = {k: read(files[k]) for k in ('base', 'fight') if k in files}; n = len(parts['base'])
    assert all(len(x) == n for x in parts.values()), f'{name}: layers of different lengths'; print(name, d.name, round(n / SR, 2), 's', *parts); out = {k: name if k == 'base' else f'{name}_{k}' for k in parts}
    for k, x in parts.items(): mp3(ring(x), out[k], '128k')
    return {**res, 'len': round(n / SR, 6), 'files': list(out.values())}

def songs():
    with ThreadPoolExecutor(4) as pool: return dict(zip(SONGS, pool.map(song, SONGS)))   # ffmpeg does the work, so threads are enough

def effects(render):
    man = {}; sheet = [np.zeros(SR * 3 // 10)]; sheet[0][round(.1 * SR):round(.1 * SR) + 24] = .9; at = .3; fx, beds = {}, {}
    for folder in render.split(','):                     # a later render of a few sounds replaces those in an earlier one
        new = {}
        for p in sorted(p for p in Path(folder).rglob('*.wav') if p.parent.name != 'instruments'):
            name, _, k = p.stem.rpartition('_')
            if k.isdigit(): new.setdefault(NAMES.get(name, name), []).append(read(p))
        man.update(new)
    for name, takes in man.items():
        if name.startswith('bed_'):
            x = takes[0]; x = x * 10 ** ((LEVEL[name] - loud(x)) / 20); mp3(ring(x), name, '96k'); beds[name[4:]] = round(len(x) / SR, 6); continue
        fx[name] = []; mono = [t.mean(1) for t in takes]
        for x in mono:
            hot = np.flatnonzero(np.abs(x) > np.abs(x).max() * .003); x = x[max(0, hot[0] - 40):hot[-1] + 1].copy(); x *= 10 ** ((LEVEL[name] - loud(x)) / 20)
            f = min(len(x) // 3, 700); x[-f:] *= np.linspace(1, 0, f); x = soft(x); fx[name].append([round(at, 4), round(len(x) / SR, 4)]); gap = SR // 12; sheet += [x, np.zeros(gap)]; at += (len(x) + gap) / SR
    mp3(np.concatenate(sheet), 'fx', '112k'); missing = set(LEVEL) - set(man); assert not missing, missing; print('sheet', round(at, 1), 's,', sum(map(len, fx.values())), 'takes'); return fx, beds

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); fx, beds = effects(sys.argv[1]); lib = {'pre': PRE, 'click': .1, 'songs': songs(), 'beds': beds, 'fx': dict(sorted(fx.items()))}
    (ROOT / 'src/audio/library.json').write_text(json.dumps(lib, separators=(',', ':')).replace('},"', '},\n"').replace(']],"', ']],\n"') + '\n', encoding='utf-8', newline='\n')
    print(round(sum(p.stat().st_size for p in OUT.glob('*.mp3')) / 1e6, 1), 'MB')
