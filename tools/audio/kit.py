"""Shared bookkeeping for the soundtrack scripts. The notes themselves are in score.py.

Needs the `music-production` skill (github.com/owoevan-dev/music-skill, MIT) in ~/.claude/skills and its CC0 instruments:
see README.md in this folder."""
import json, os, random, sys
from pathlib import Path

SKILL = Path(os.environ.get('MUSIC_SKILL', Path.home() / '.claude/skills/music-production'))
CONFIG = os.environ.get('MUSIC_SKILL_CONFIG', str(Path.home() / '.music-skill/local-config.json'))
OUT = Path(os.environ.get('LAMP_AUDIO', Path.home() / '.music-skill/lampwright2'))
sys.path.insert(0, str(SKILL / 'scripts'))
from musiclib import expression                      # noqa: E402
from musiclib.builder import Song, pitch_of          # noqa: E402
from musiclib.harmony import parse                   # noqa: E402
from musiclib.played import Clock, legato_notes, performed  # noqa: E402
from musiclib.midi import TPQ                        # noqa: E402
from musiclib.voicing import voice_lead              # noqa: E402

SONGS = {}


def piece(f):
    SONGS[f.__name__] = f
    return f


HALL = {'space': 'hall'}
XF = lambda ms=100, port=0: {
    'mode': 'crossfade',
    'crossfade_ms': ms,
    'max_interval': 12,
    **({'portamento_ms': port} if port else {}),
}

# name: (role, preset, performance, level, pan, highpass, depth in metres)
PLAYERS = {
    'cello': ('melody', 'cello_bigcat 0:42', {'legato': XF(110, 70), 'offset_ms': -30}, -20, -0.08, 55, 1.5),
    'fiddle': (
        'melody',
        'vsco 0:40',
        {'legato': {'max_interval': 5, 'glide_ms': 18, 'gap_ms': 25, 'max_notes': 5}, 'bend_range': 7, 'offset_ms': -16},
        -20,
        -0.18,
        150,
        1.5,
    ),
    'fiddle_short': ('rhythm', 'vsco 1:40', {'offset_ms': -30}, -27, -0.2, 150, 1.5),
    'violins': ('melody', 'vsco_strings 0:40', {'legato': XF(90), 'offset_ms': -85}, -22, -0.42, 150, 2),
    'violins_trem': ('texture', 'vsco_strings 0:44', {'offset_ms': -60}, -31, -0.35, 150, 2.5),
    'violas': ('harmony', 'vsco_strings 0:41', {'offset_ms': -85}, -28, 0.24, 100, 2.5),
    'violas_short': ('rhythm', 'vsco_strings 1:41', {'offset_ms': -38}, -30, 0.24, 100, 2.5),
    'cellos': ('countermelody', 'vsco_strings 0:42', {'legato': XF(110), 'offset_ms': -85}, -24, 0.42, 50, 2.5),
    'cellos_short': ('rhythm', 'vsco_strings 1:42', {'offset_ms': -38}, -28.5, 0.36, 50, 2.5),
    'viola': ('countermelody', 'iowa_strings 0:41', {'legato': XF(120), 'offset_ms': -60}, -30, 0.3, 100, 2),
    'bass': ('bass', 'vsco_extra 0:43', {'offset_ms': -50}, -26, 0.1, 30, 3.5),
    'bass_pizz': ('bass', 'vsco_extra 3:43', {'offset_ms': -26}, -25, 0.08, 30, 3),
    'bass_short': ('bass', 'vsco_extra 2:43', {'offset_ms': -30}, -28, 0.1, 30, 3.5),
    'harp': ('harmony', 'vcsl_world 0:46', {}, -25, -0.28, 60, 2.5),
    'strum': ('rhythm', 'vcsl_world 0:25', {}, -29, 0.4, 110, 2),
    'zither': ('harmony', 'vcsl_world 0:107', {}, -29, -0.45, 90, 2.5),
    'mbira': ('rhythm', 'vcsl_world 2:108', {}, -29, 0.38, 90, 2.5),
    'chimes': ('texture', 'vcsl_world 0:14', {}, -31, 0.5, 200, 5),
    'glass': ('texture', 'vcsl_world 0:92', {'offset_ms': -80}, -35, -0.5, 300, 5),
    'recorder': ('melody', 'vcsl_winds 6:74', {'offset_ms': -20}, -26, 0.16, 180, 3),
    'low_recorder': ('melody', 'vcsl_winds 9:74', {'offset_ms': -25}, -25, 0.12, 130, 3),
    'alto_flute': ('melody', 'iowa_winds 0:73', {'legato': XF(80), 'offset_ms': -30}, -24, 0.14, 160, 3.5),
    'bass_flute': ('melody', 'iowa_winds 0:74', {'legato': XF(90), 'offset_ms': -35}, -23, -0.12, 110, 3.5),
    'bass_clar': ('melody', 'iowa_winds 0:70', {'legato': XF(70), 'offset_ms': -25}, -23, 0.16, 55, 4),
    'clarinet': ('melody', 'vsco 0:71', {'legato': XF(70), 'offset_ms': -55}, -25, 0.12, 130, 5),
    'bassoon': ('rhythm', 'vsco 1:70', {'offset_ms': -15}, -28, 0.2, 55, 6),
    'horn': ('countermelody', 'vsco 0:60', {'legato': XF(70), 'offset_ms': -15}, -21.5, -0.25, 60, 7),
    'trumpet': ('melody', 'vsco 0:56', {'legato': XF(60), 'offset_ms': -12}, -24, 0.2, 150, 8),
    'trombones': ('melody', 'vsco_extra 0:57', {'legato': XF(70), 'offset_ms': -14}, -21, 0.32, 60, 8),
    'trombone_short': ('rhythm', 'vsco_extra 1:57', {'offset_ms': -12}, -25, 0.32, 60, 8),
    'tuba': ('bass', 'vsco_extra 0:58', {'offset_ms': -15}, -25, 0.3, 30, 8.5),
    'organ': ('harmony', 'organ_vcsl 0:19', {}, -30, 0, 50, 10),
    'psaltery': ('rhythm', 'vcsl_world 0:15', {}, -31, -0.3, 90, 4),
    'timpani': ('accent', 'vcsl 0:47', {}, -27.5, -0.12, 36, 9),
    'kit': ('drums', 'vcsl 128:48', {}, -25, 0, 28, 9),
    'hand': ('drums', 'vcsl_world 128:25', {}, -25, 0.05, 40, 3),
    'metal': ('drums', 'vcsl_world 128:25', {}, -27, 0.3, 90, 5),
    'violins_short': ('rhythm', 'vsco_strings 1:40', {'offset_ms': -38}, -26, -0.35, 150, 2.5),
    'stabs': ('rhythm', 'vsco 0:62', {'offset_ms': -12}, -22, 0.15, 60, 7),
    'choir': ('harmony', 'vocal_ah 0:52', {'offset_ms': -60}, -24, 0, 90, 7),
    'rock': ('drums', 'rusty 0:0', {}, -16, 0, 28, 2),
    'rock2': ('drums', 'rusty 0:0', {}, -20, 0, 28, 2.5),
}
# the band: a guitar played twice, left and right, through its own amplifier each; a bass; a lead
AMPS = {'gtr_l': (-0.85, 0.62), 'gtr_r': (0.85, 0.52)}
E_STD, DROP_D, DROP_C = [40, 45, 50, 55, 59, 64], [38, 45, 50, 55, 59, 64], [36, 43, 48, 53, 57, 62]
# opened up a little at the top
LIT = {
    'cello', 'fiddle', 'violins', 'violas', 'cellos', 'horn', 'trombones', 'harp', 'recorder', 'low_recorder',
    'alto_flute', 'bass_flute', 'bass_clar', 'clarinet', 'cellos_short', 'strum', 'zither',
}
# cents its samples stand off pitch (measured by the skill's authors)
FIDDLE_TUNING = {
    66: 7, 67: 5, 68: 12, 69: 17, 70: 12, 75: 23, 76: 22, 77: 23, 79: 9, 80: 11, 81: 9, 83: 19, 84: -13, 85: -12,
}
# drum keys, by what the player hits
BIG, SNARE, ROLL, CRASH, SUS, SWELL, GONG, TAMB, TRI = 36, 38, 40, 49, 55, 28, 52, 54, 81
FRAME, FRAME_M, SMALL, SMALL_M, CLAP, DUM, TEK, SHAKE, BRAKE, ANVIL, FINGER, BELLS, OCEAN, SLIT_H, SLIT_L = 35, 36, 37, 38, 39, 44, 46, 71, 78, 79, 80, 81, 84, 76, 77

# the rock kit, one letter a drum: kick, snare, hi-hat shut and open, ride and its bell, two crashes, china, three toms
ROCK = dict(K=36, S=38, H=42, O=46, R=51, B=53, C=49, Z=57, N=52, T=45, M=43, F=41)
HIT = {'X': 12, 'x': 0, 'o': -26}


class Piece:
    """A song with players, chords and tunes written as text."""

    def __init__(self, ident, title, bars, tempo, meter, sections, tail=6, lufs=-19, c80=9):
        self.id, self.rng, self.meter, self.bars = ident, random.Random(ident), meter, bars
        self.song = Song(title, bars=bars, tempo=tempo, meter=meter, tail_seconds=tail, config=CONFIG)
        self.len, self.at, self.parts, self.layer, self.tunes, self.pads = meter[0] * 4 / meter[1], {}, {}, {}, [], []
        b = 1
        for name, n, why in sections:
            self.song.section(name, n, why)
            self.at[name] = b
            b += n
        assert b - 1 == bars, f'{ident}: sections hold {b - 1} bars, not {bars}'
        self.song.project['mix'].update(
            {'chain': 'bus', 'rules': 2, 'dynamics': 'wide', 'target_lufs': lufs, 'c80_db': c80}
        )

    def player(self, ident, kind=None, layer='base', gain=0, pan=None, **mix):
        role, preset, perf, level, p, hp, depth = PLAYERS[kind or ident]
        m = {
            'level_dbfs': level + gain,
            'pan': p if pan is None else pan,
            'highpass': hp,
            'reverb_db': -14,
            'depth_m': depth,
            **HALL,
            **mix,
        }
        if (kind or ident) in LIT:
            m['eq'] = [{'type': 'high_shelf', 'hz': 3500, 'db': 3}]
        self.parts[ident] = part = self.song.part(
            ident,
            role,
            preset,
            mix=m,
            performance={k: (dict(v) if isinstance(v, dict) else v) for k, v in perf.items()},
        )
        self.layer.setdefault(layer, []).append(ident)
        return part

    def put(self, part, bar, beat, pitch, length, **k):
        """a note of an accompaniment: an octave up or down where the instrument has no such key, and never past the double bar"""
        length = max(0.1, min(length, (self.bars - bar + 1) * self.len - (beat - 1)))
        t = (bar - 1) * self.len + beat - 1                      # damped where the harmony leaves it behind
        for b, q, c, _ in ([] if part.track.get('drums') else self.song.changes()):
            at = (b - 1) * self.len + q - 1
            if t < at < t + length and pitch % 12 not in parse(c)['pcs']:
                length = max(0.1, at - t)
                break
        for shift in (0, 12, -12):
            try:
                return part.note(bar, beat, pitch + shift, length, **k)
            except ValueError as e:
                if 'has no sample' not in str(e):
                    raise
        raise ValueError(f'{part.track["id"]} cannot play {pitch}')

    def chords(self, bar, text):
        """'Dm | Bb C | ...': the chords of a bar share it evenly"""
        for i, b in enumerate(text.split('|')):
            cs = b.split()
            for j, c in enumerate(cs):
                self.song.harmony(bar + i, 1 + j * self.len / len(cs), c)

    def tones(self, bar, beat, lo, n=6):
        """n tones of the sounding chord upward from the first root at or above lo"""
        h = parse(self.song.chord_at(bar, beat))
        lo = pitch_of(lo)
        r = lo + (h['root'] - lo) % 12
        return [p for p in range(r, r + 60) if p % 12 in h['pcs']][:n]

    def tune(self, part, bar, text, vel=74, up=0, gate=None):
        """'D4:2 A3:1 | -:3': note and length in beats. ! after a length leans on the note, , plays it lightly"""
        self.tunes.append(part)
        part = self.parts[part]
        for i, b in enumerate(text.split('|')):
            at = 1.0
            for w in b.split():
                n, l = w.split(':')
                lean = l.count('!') * 10 - l.count(',') * 12
                l = float(l.rstrip('!,'))
                if n != '-':
                    part.note(
                        bar + i,
                        at,
                        pitch_of(n) + up,
                        l,
                        velocity=max(12, min(124, vel + lean + self.rng.randint(-3, 3))),
                        gate=gate,
                    )
                at += l
            assert abs(
                at - 1 - self.len
            ) < 1e-6, f'{self.id} {part.track["id"]} bar {bar + i}: {at - 1} beats of {self.len}: {b}'

    def pluck(self, part, bar, figures, kinds, lo, vel=62, ring=None):
        """accompany bar by bar. figures: {letter: [(beat, tone or tuple of tones, lean)]}; kinds: one letter a bar, . rests"""
        part = self.parts[part]
        for i, k in enumerate(kinds.replace(' ', '')):
            for beat, tone, lean in figures.get(k, []):
                t = self.tones(bar + i, beat, lo, 9)
                for j, x in enumerate(tone if isinstance(tone, tuple) else (tone,)):
                    l = ring or self.len + 1 - beat
                    self.put(
                        part,
                        bar + i,
                        beat,
                        t[x],
                        l,
                        velocity=max(12, min(122, vel + lean - j * 2 + self.rng.randint(-5, 5))),
                        timing_ms=j * 14,
                    )

    def beat(self, part, bar, patterns, kinds, vel=78, long=0.25):
        """drums. patterns: {letter: 'key:beat,beat! ...' as [(key, [(beat, lean)])]}; kinds: one letter a bar"""
        part = self.parts[part]
        for i, k in enumerate(kinds.replace(' ', '')):
            for key, hits in patterns.get(k, []):
                for beat, lean in hits:
                    self.put(
                        part,
                        bar + i,
                        beat,
                        key,
                        long,
                        velocity=max(8, min(127, vel + lean + self.rng.randint(-6, 6))),
                    )

    def band(self, layer, tuning, scale, gain=0, lead=None):
        """two rhythm guitars, bass and drums in one layer, and a lead guitar in the layer named"""
        self.tuning, self.scale = tuning, [pitch_of(n + '4') % 12 for n in scale.split()]
        def add(ident, role, preset, level, where, amp, **k):
            fields = {'strings': tuning} if ident.startswith('gtr') else {}
            self.parts[ident] = self.song.part(
                ident,
                role,
                preset,
                mix={'level_dbfs': level + gain, 'amp': amp, 'reverb_db': -30, 'depth_m': 1.5, **HALL, **k.pop('mix')},
                performance=k,
                **fields,
            )
            self.layer.setdefault(where, []).append(ident)
        for g, (pan, drive) in AMPS.items():
            add(
                g,
                'rhythm',
                'fsbs_direct 0:0',
                -19.5,
                layer,
                {'voice': 'high_gain', 'drive': drive},
                mix={'pan': pan, 'highpass': 85, 'lowpass': 9500},
            )
        add(
            'bass_gtr',
            'bass',
            'bass_darkblack 0:33',
            -20.5,
            layer,
            {'voice': 'bass', 'drive': 0.6},
            mix={'pan': 0, 'highpass': 32},
        )
        if lead:
            add(
                'lead',
                'melody',
                'fsbs_direct 0:0',
                -20,
                lead,
                {'voice': 'lead', 'drive': 0.6},
                legato={'max_interval': 5},
                bend_range=7,
                mix={
                    'pan': 0.12,
                    'highpass': 180,
                    'reverb_db': -16,
                    'delay': {'beats': 0.75, 'feedback': 0.25, 'send_db': -18},
                },
            )

    def fists(self, r):
        """a power chord on r as (string, fret) pairs, with the fifth below it where the hand reaches"""
        t = self.tuning
        six, five, drop = r - t[0], r - t[1], t[1] - t[0] == 7
        if five >= 0:
            return [(6, five + 2), (5, five), (4, five + 2)] if drop else [(6, five), (5, five), (4, five + 2)]
        return [(6, six), (5, six), (4, six)] if drop else [(6, six), (5, six + 2), (4, six + 2)]

    def riff(self, bar, figures, kinds, vel=104):
        """guitars and bass together. A figure divides its bar evenly: 0-7 a muted stroke that many steps of the scale above the
        chord's root, A-H an open chord as far up, - let it ring, . silence"""
        low = self.tuning[0]
        for i, k in enumerate(kinds.replace(' ', '')):
            text = figures[k].replace(' ', '') if k != '.' else ''
            for j, c in enumerate(text):
                if c in '-.':
                    continue
                step = self.len / len(text)
                beat = 1 + j * step
                root = parse(self.song.chord_at(bar + i, beat))['root'] % 12
                r = low + (root - low) % 12
                ring = c.isalpha()
                up = 'ABCDEFGH'.index(c) if ring else int(c)
                n = r
                for _ in range(up):
                    n = next(p for p in range(n + 1, n + 5) if p % 12 in self.scale)
                long = 1
                while ring and j + long < len(text) and text[j + long] == '-':
                    long += 1
                v = vel + (12 if ring else -4 if j % 2 else 0) + (6 if j == 0 else 0)
                for g in AMPS:
                    chord = self.fists(n) if ring else self.fists(n)[-3:-1]
                    self.parts[g].shape(
                        bar + i,
                        beat,
                        chord,
                        step * (long if ring else .92),
                        max(70, min(126, v + self.rng.randint(-5, 5))),
                        mute=None if ring else 'palm',
                    )
                self.parts['bass_gtr'].note(
                    bar + i,
                    beat,
                    n - 12,
                    step * long * .95,
                    velocity=max(96, min(126, v + 4 + self.rng.randint(-4, 4))),
                )

    def sing(self, part, bar, kinds, vel=106):
        """the choir on the chord of the moment, close together where its voices are strong. a: once a bar, b: twice"""
        for i, k in enumerate(kinds.replace(' ', '')):
            for j in range({'a': 1, 'b': 2}.get(k, 0)):
                n = 1 if k == 'a' else 2
                beat = 1 + j * self.len / n
                h = parse(self.song.chord_at(bar + i, beat))
                for x in [p for p in range(47, 60) if p % 12 in h['pcs']][:4]:
                    self.parts[part].note(bar + i, beat, x, self.len / n * .97, velocity=vel + self.rng.randint(-5, 5))

    def drum(self, part, bar, tabs, kinds, vel=104):
        """a kit from tablature: {'a': 'K x..x | S ..X.'}. X leans, o is a ghost; a row divides its bar evenly"""
        pat = {}
        for k, t in tabs.items():
            rows = [w.split(None, 1) for w in t.split('|')]
            pat[k] = [
                (ROCK[d.strip()], [(1 + i * self.len / len(x), HIT[c]) for i, c in enumerate(x) if c != '.'])
                for d, x in ((a, b.replace(' ', '')) for a, b in rows)
            ]
        self.beat(part, bar, pat, kinds, vel, 0.2)

    def hold(self, parts, bar, bars, lo, hi, vel=56, cut=0.0, against=None):
        """sustained chords, voice-led, one voice for each part named; a common tone is tied over"""
        self.pads += parts
        cs = [c for c in self.song.changes() if bar <= c[0] < bar + bars]
        vo = voice_lead([c[2] for c in cs], len(parts), pitch_of(lo), pitch_of(hi), against=against, thin=True)
        for v, ident in enumerate(parts):
            run = None
            for (b, beat, _, l), ch in zip(cs, vo):
                l = min(l, (bar + bars - b) * self.len - (beat - 1))
                if run and run[2] == ch[v] and run[3] + l <= self.len * 4:
                    run[3] += l
                    continue
                if run:
                    self.parts[ident].note(run[0], run[1], run[2], run[3] - cut, velocity=vel + self.rng.randint(-3, 3))
                run = [b, beat, ch[v], l]
            if run:
                self.parts[ident].note(run[0], run[1], run[2], run[3] - cut, velocity=vel)

    def swell(self, part, points):
        """fader: [(bar, dB), ...]"""
        self.parts[part].track['mix']['automation'] = [[(b - 1) * self.len, d] for b, d in points]

    def yield_to_tunes(self):
        """a held chord note that would rub a semitone against a tune moves to another note of its chord"""
        sung = [n for t in set(self.tunes) - set(self.pads) for n in self.parts[t].track['notes']]
        chords = [((b - 1) * self.len + q - 1, set(parse(c)['pcs'])) for b, q, c, _ in self.song.changes()]
        for ident in dict.fromkeys(self.pads):
            notes = self.parts[ident].track['notes']
            for n in notes:
                on, off = n['on'], n['on'] + n['duration']
                over = lambda m: min(off, m['on'] + m['duration']) - max(on, m['on'])
                rub = lambda p: sum(over(m) for m in sung if over(m) >= 0.5 and abs(p - m['pitch']) in (1, 11, 13))
                was = rub(n['pitch'])
                if not was:
                    continue
                pcs = set.intersection(
                    *[
                        c
                        for i, (at, c) in enumerate(chords)
                        if at < off and (i + 1 == len(chords) or chords[i + 1][0] > on)
                    ] or [set()]
                )
                lo, hi = self.parts[ident].track['range']
                near = sorted(
                    (rub(p), abs(p - n['pitch']), p)
                    for p in range(n['pitch'] - 7, n['pitch'] + 8)
                    if p % 12 in pcs and lo <= p <= hi and not any(
                        m is not n and m['pitch'] == p and over(m) > 0
                        for m in notes
                    )
                )
                if near and near[0][0] < was:
                    n['pitch'] = near[0][2]

    def save(self, loop=True, whole=None, gives=(), plan=None, style='game/overworld', **over):
        self.yield_to_tunes()
        p = self.song.project
        if loop:
            p['loop'] = {'start_bar': 0, **({'layers': self.layer} if len(self.layer) > 1 else {})}
        p['style'] = style
        w = OUT / self.id / 'association.json'
        if whole and w.is_file():
            d = json.loads(w.read_text(encoding='utf-8'))
            p['association'] = {
                **{k: d[k] for k in ('source', 'seed', 'words') if k in d},
                'whole': whole,
                'gives': [{'level': a, 'what': b, 'where': c} for a, b, c in gives],
            }
        if plan:
            p['plan'] = plan
        expression.apply(
            p,
            {k: v for k, v in over.items() if k in self.parts},
            seed=sum(map(ord, self.id)) * 7919,
            drift='time',
        )
        if 'fiddle' in self.parts:                # each slur tuned by the sample it is struck on
            t, clock, curve, now = self.parts['fiddle'].track, Clock(p), [[0.0, 0.0]], 0.0
            for n in legato_notes(t, performed(t, clock), clock)[0]:
                b, v = n['tick'] / TPQ, FIDDLE_TUNING.get(n['pitch'], 0) / 100
                if v != now and b > curve[-1][0] + 0.05:
                    curve += [[round(b - .03, 4), now], [round(b - .02, 4), v]]
                    now = v
            t['performance']['bend'] = curve
        folder = OUT / self.id
        folder.mkdir(parents=True, exist_ok=True)
        s = self.song.save(folder / 'song.json')
        print(
            f"{self.id:12} {s.get('seconds', 0):6.1f}s {s.get('notes')} notes {s.get('tracks')} parts",
            *(s.get('warnings') or []),
            sep='  ',
        )
