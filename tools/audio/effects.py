"""The Lampwright sound effects, designed as layers of real recordings. python effects.py OUT.json writes the project.

Needs the `sound-effects` skill (github.com/owoevan-dev/sfx-skill, MIT) in ~/.claude/skills with its FSD50K library (CC0 recordings),
and the instruments of `music-production`: see README.md in this folder.
Materials: steel, oak, stone, water, flame. Anything that rewards the player is a folk harp and a wine glass, as in the score."""
import os, sys, wave
import numpy as np
from pathlib import Path
sys.path.insert(0, str(Path(os.environ.get('SFX_SKILL', Path.home() / '.claude/skills/sound-effects')) / 'scripts'))
from sfxkit import *  # noqa: E402,F403

D, E = 'fsd50k-dev', 'fsd50k-eval'
LIB = Path(os.environ.get('SFX_SKILL_LIBRARY', Path.home() / '.music-skill/sfx-library'))

def onset(pack, f, under=-14):
    """where the recording's main strike begins: recordings often open with half a second of room"""
    with wave.open(str(LIB / pack / (f + '.wav'))) as w:
        n, width, ch, sr = w.getnframes(), w.getsampwidth(), w.getnchannels(), w.getframerate(); raw = np.frombuffer(w.readframes(n), np.uint8)
    x = raw.reshape(-1, width)[::ch].astype(np.int64); v = sum(x[:, i] << (8 * i) for i in range(width)); v = np.where(v >= 1 << (8 * width - 1), v - (1 << (8 * width)), v)
    h = sr // 500; env = np.abs(v[:len(v) // h * h]).reshape(-1, h).max(1)
    return round(max(0, int(np.argmax(env >= env.max() * 10 ** (under / 20))) * h / sr - .002), 3)

def d(f, o=None, g=0): return take(f, onset(D, f) if o is None else o, gain=g, library=D)
def e(f, o=None, g=0): return take(f, onset(E, f) if o is None else o, gain=g, library=E)
def r(start, length, *takes, **k): return rec(D, list(takes), start, length, **k)

def inst(bank, program, notes, length, gain=0, start=0, which=0, cents=0, filt=None, env=None, drums=False):
    l = {'source': {'type': 'instrument', 'soundfont': bank, 'program': program, 'bank': which, 'drums': drums, 'notes': [[t, p, s, v] for t, p, s, v in notes], 'cents': cents}, 'start': start, 'length': length, 'gain_db': gain, 'env': env or clip(length, 0.001, min(0.5, length / 3))}
    if filt: l['filter'] = filt
    return l
harp = lambda notes, length, gain=0, **k: inst('vcsl_world', 46, notes, length, gain, **k)
glass = lambda notes, length, gain=0, **k: inst('vcsl_world', 92, notes, length, gain, **k)
chime = lambda notes, length, gain=0, **k: inst('vcsl_world', 14, notes, length, gain, **k)
folk = lambda notes, length, gain=0, **k: inst('vcsl_world', 25, notes, length, gain, which=128, drums=True, **k)
kit = lambda notes, length, gain=0, **k: inst('vcsl', 48, notes, length, gain, which=128, drums=True, **k)
run = lambda ps, gap, long, v0=70, v1=92: [(round(i * gap, 3), p, long, round(v0 + (v1 - v0) * i / max(1, len(ps) - 1))) for i, p in enumerate(ps)]

STEEL = [d('386114'), d('319529'), d('386125', .187), d('386125', .375)]
FLESH = [d('348244'), d('187136'), d('346694'), d('346692'), d('346695')]
CHOP = [d('269484', .446), d('269484', 1.361, 2), d('269484', 2.136, 4), d('269484', 3.284), d('386224')]
BONE = [e('403645'), e('403642'), e('403644'), d('164472')]
BOOM = [d('94185'), d('251759'), d('264031')]
hall = {'room': {'size': 1.1, 'decay': 0.8, 'mix': 0.12}}
big = {'room': {'size': 1.8, 'decay': 1.6, 'mix': 0.18}}

S = [
    # the blade and the body
    sound('swing1', 'foley', 'A light blade through air.', [r(0, .24, d('60004'), d('60007'), d('60013'), e('427823'), filt=hp(160)), r(.03, .12, d('336983'), d('336982'), gain=-22, filt=hp(2500))], variants=4, trim_db=-5),
    sound('swing2', 'foley', 'The return cut, higher and shorter.', [r(0, .2, d('60007'), d('60019', .842), d('60004'), d('60019', .32), cents=260, filt=hp(260)), r(.03, .1, d('336982'), d('336983'), gain=-22, filt=hp(3000))], variants=4, trim_db=-6),
    sound('heavy', 'foley', 'A great hammer brought round.', [r(0, .44, e('427823'), d('60013'), d('60019', .3), cents=-700, filt=lp(3200)), r(0, .4, e('389170'), gain=-9, cents=-300), thump(.12, 90, 55, .25, gain=-16)], variants=3, trim_db=-2),
    sound('dash', 'foley', 'A cloak snapping as the lampwright rolls.', [r(0, .34, e('389170'), d('330967', .1), e('389170'), gain=0, cents=-200), r(0, .3, d('60013'), e('427823'), d('60007'), cents=-250, gain=-7, filt=lp(4200)), r(.05, .2, d('401346', .487), d('401346', .865), d('401346', .084), gain=-13)], variants=3, trim_db=-4),
    sound('throw', 'foley', 'Something small and heavy leaves the hand.', [r(0, .26, d('60004'), d('60013'), d('60007'), cents=-150), r(0, .07, d('395368'), gain=-8, filt=lp(2500))], variants=3, trim_db=-5),
    sound('hit1', 'impact', 'Blade on body: a cut and the weight behind it.', [r(0, .22, *FLESH, filt=lp(5200)), r(0, .09, d('259559', .209), d('259559', 1.064), d('259559', 1.851), d('259559', 2.547), d('259559', .209), gain=-7, filt=hp(900)), thump(0, 150, 62, .11, gain=-6)], variants=5, vary={'pitch_cents': 60, 'gain_db': 1}, trim_db=0),
    sound('hit2', 'impact', 'The second cut, drier.', [r(0, .18, *CHOP, filt=lp(6500), cents=-200), r(0, .16, *FLESH[::-1], gain=-3, filt=lp(3000)), thump(0, 170, 72, .09, gain=-8)], variants=5, vary={'pitch_cents': 60, 'gain_db': 1}, trim_db=0),
    sound('hit_h', 'impact', 'A heavy landing: bone, oak and ground.', [r(0, .3, *BONE, gain=-3), r(0, .5, *FLESH[1:], cents=-400), thump(0, 130, 42, .3, gain=1), rumble(.01, 160, .4, gain=-10)], variants=4, chain=hall, vary={'pitch_cents': 50}, trim_db=3),
    sound('punch', 'impact', 'A bare fist.', [r(0, .2, d('348244'), d('346694'), d('187136', .681, 4), d('346692'), filt=lp(2600)), thump(0, 160, 70, .1, gain=-4)], variants=4, vary={'pitch_cents': 70}, trim_db=0),
    sound('crit', 'impact', 'A perfect cut: steel rings over the blow.', [r(0, .3, *BONE, gain=-4), r(0, .7, d('326802'), d('319529'), d('386114'), gain=-5, filt=hp(700)), r(0, .3, *FLESH, gain=-1), thump(0, 180, 50, .24, gain=0)], variants=3, chain=hall, trim_db=1),
    sound('block', 'impact', 'A blow caught on an iron-bound shield.', [r(0, .4, d('369119'), d('164220'), d('369119'), d('386114'), gain=0), r(0, .2, *CHOP, gain=-5, cents=-500), thump(0, 140, 70, .14, gain=-6)], variants=4, chain=hall, vary={'pitch_cents': 80}, trim_db=0),
    # the big ones
    sound('boom', 'impact', 'A powder charge in a stone room.', [r(0, 1.5, *BOOM, gain=0, env=clip(1.5, .001, .9)), crack(0, -8, 1500, .015), thump(.004, 110, 34, .5, gain=1), r(.06, .9, *BONE, gain=-16)], variants=3, chain=hall, crackle=True, trim_db=4),
    sound('slam', 'impact', 'Something very heavy meets the floor.', [r(0, .8, d('406197'), d('104003'), d('367221'), d('406197'), cents=-500, gain=-2, filt=lp(3000)), r(0, .4, *FLESH[1:], cents=-900, gain=0), thump(0, 95, 36, .5, gain=2), rumble(.02, 110, .7, gain=-6)], variants=4, chain=hall, crackle=True, trim_db=3),
    sound('nova', 'impact', 'The lamp opens: fire, a great drum, glass far above.', [r(0, 2.2, e('399656', .3), gain=-6, env=clip(2.2, .01, 1.4)), r(0, 1.9, d('251759'), gain=0, env=clip(1.9, .001, 1.2)), r(0, 1.3, e('381856', .1), gain=-6, cents=-300, env=clip(1.3, .02, 1)), kit([(0, 36, 1.5, 120)], 2, gain=-3), glass([(.02, 86, 2.2, 90), (.05, 93, 2.2, 80)], 2.4, gain=-16)], variants=1, chain=big, crackle=True, trim_db=5),
    sound('death', 'impact', 'The light goes out: one low drum, a gong and a long breath.', [kit([(0, 36, 2, 118)], 2.6, gain=0), kit([(.02, 52, 3, 60)], 3.2, gain=-12, cents=-700), r(.35, 1.8, e('414693'), gain=-13, cents=-500, filt=lp(2500)), rumble(0, 70, 1.6, gain=-8)], variants=1, chain=big, trim_db=3),
    # weapons with a trade behind them
    sound('fire', 'magic', 'A gout of flame.', [r(0, .7, d('386379'), d('244926', .28), d('244926', 1.41), gain=0, env=clip(.7, .004, .45), filt=hp(130)), r(.02, .6, e('381855', .3), e('381862', .8), e('381855', 1.2), gain=-5, cents=-300, env=clip(.6, .05, .4), filt=bp(700, .5))], variants=3, crackle=True, trim_db=-2),
    sound('zap', 'magic', 'A spark jumping a gap: dry snaps, no synthesizer whine.', [r(0, .09, *CHOP, gain=0, cents=500, filt=hp(500)), r(.01, .2, d('349789'), d('140717'), d('349794'), d('349787'), gain=-3, filt=bp(2200, .6)), r(0, .28, d('341612', .2), d('341612', 1), d('341612', 1.8), d('341612', 2.6), gain=-7, cents=-300, env=decay(.28, .002), filt=lp(5500)), thump(0, 240, 110, .07, gain=-8)], variants=4, crackle=True, trim_db=-3),
    sound('ice', 'magic', 'Ice catching hold.', [r(0, .5, e('119452', .585), d('262634', 1.435), d('380273', .245), gain=0, cents=150, filt=lp(8000)), r(0, .6, d('404477'), d('346699'), d('104815'), gain=-9, cents=500, filt=hp(1200))], variants=3, crackle=True, chain=hall, trim_db=-3),
    sound('shatter', 'impact', 'Glass and ice bursting.', [r(0, .9, d('389804'), e('378568'), e('422633'), env=clip(.9, .001, .5)), r(0, .3, *BONE, gain=-7, cents=300), thump(0, 200, 80, .12, gain=-8)], variants=3, crackle=True, trim_db=-1),
    sound('hex', 'magic', 'A curse said backwards: a breath, a bowed metal plate.', [r(0, .9, e('414693'), e('414693'), cents=-900, gain=0, reverse=True), r(0, .9, d('396536', .3), d('396536', .9), gain=-8, cents=-1200, env=swell(.9, .7)), thump(.62, 90, 50, .25, gain=-8)], variants=2, chain=big, trim_db=-2),
    sound('water', 'foley', 'A hard splash.', [r(0, .7, e('381243'), d('404829'), d('381156'), d('164594'), env=clip(.7, .001, .4)), thump(0, 140, 60, .1, gain=-12)], variants=4, trim_db=-2),
    sound('arrow', 'foley', 'A longbow let go.', [r(0, .3, e('394178'), e('394185'), e('394178'), e('394185')), r(.02, .2, d('60007'), d('60004'), gain=-14, cents=500)], variants=4, vary={'pitch_cents': 90}, trim_db=-3),
    sound('bolt', 'magic', 'A thrown ember: a match head and a rush of air.', [r(0, .35, d('386379'), d('237407'), d('386380'), gain=-1, cents=300, env=clip(.35, .002, .25)), r(0, .25, d('60004'), d('60013'), d('60007'), gain=-5, cents=-100)], variants=3, trim_db=-3),
    sound('beam', 'magic', 'The lamp focused: roaring flame over a bowed glass.', [r(0, .95, e('381856', .2), e('381856', 1), cents=-200, gain=0, env=clip(.95, .02, .4)), glass([(0, 74, 1, 110), (0, 81, 1, 100)], 1, gain=-8), thump(0, 90, 50, .3, gain=-6)], variants=2, trim_db=-1),
    sound('charge', 'foley', 'A warning: a breath drawn in and a skin drum roll, rising.', [r(0, .8, e('401333'), e('341908'), gain=-6, cents=-900, env=swell(.8, .85), filt=lp(3000)), folk([(round(t, 3), 36, .1, v) for t, v in [(0, 30), (.14, 36), (.27, 42), (.39, 50), (.5, 58), (.6, 68), (.69, 78)]], .85, gain=0)], variants=2, trim_db=-6),
    sound('spawn', 'foley', 'Something climbs out of the ground.', [r(0, .7, d('401346', .487), d('401346', .823), d('401346', .1), gain=-3, cents=-900, env=clip(.7, .05, .3), filt=hp(90)), r(.05, .6, d('10380', .3), d('10380', 1.4), d('10380', 2.4), gain=-5, cents=-600, env=swell(.6, .6), filt=hp(90)), thump(.05, 85, 55, .3, gain=-10)], variants=3, trim_db=-6),
    # voices
    sound('hurt', 'impact', 'The lampwright is struck: a thud and a caught breath.', [r(0, .3, *FLESH[:4], gain=0, filt=lp(3000)), r(.03, .35, d('344407'), e('401333'), d('340985'), d('344407'), gain=-5, cents=-150), thump(0, 170, 55, .2, gain=0)], variants=4, trim_db=1),
    sound('die', 'foley', 'A creature falls.', [r(0, .6, d('372537'), e('89213'), d('372531'), d('233170'), d('233172'), gain=0, cents=-700, env=clip(.6, .005, .4)), r(.02, .5, d('346694'), d('346692'), d('346695'), d('346693'), d('187136'), gain=2, filt=lp(3000)), r(0, .2, *BONE, gain=-7), thump(0, 130, 55, .16, gain=-5)], variants=5, vary={'pitch_cents': 200}, trim_db=-1),
    sound('roar', 'foley', 'A thing much too big: animals slowed down under one another.', [r(0, 2, d('53759', .5), d('53760', 1.5), d('253945', .5), gain=0, cents=-800, env=clip(2, .08, .9)), r(0, 1.8, d('372533', .3), d('253945', 2), d('372535', .4), gain=-5, cents=-1500, env=clip(1.8, .05, .9)), rumble(0, 90, 1.6, gain=-9, attack=.15)], variants=3, chain=big, trim_db=4),
    # the building
    sound('bell', 'foley', 'The Lamphouse bell.', [inst('vcsl', 14, [(0, 62, 4, 110)], 5.5, gain=0, cents=-1200, env=clip(5.5, .001, 3)), inst('vcsl', 14, [(0, 62, 4, 80)], 3, gain=-10), r(0, .3, d('386114'), gain=-16, cents=-900)], variants=1, chain=big, trim_db=1),
    sound('gear', 'foley', 'A pawl over iron teeth.', [r(0, .6, d('386205', .125), d('386202'), d('386203'), cents=-400), r(0, .1, *CHOP, gain=-9, cents=-300)], variants=3, trim_db=-5),
    sound('temper', 'foley', 'Two hammer blows on the anvil, then the quench.', [r(0, .5, d('386111'), gain=-5), r(.27, 1.2, d('386116'), gain=0), r(.62, 1.3, d('234782'), gain=-13, env=clip(1.3, .04, .9))], variants=1, chain=hall, trim_db=1),
    sound('door', 'foley', 'An old oak door and its bar.', [r(0, .4, d('273466', 3.82), gain=-7, cents=-300, env=clip(.4, .01, .15)), r(.26, 1.1, d('367221'), gain=0, cents=-200), thump(.265, 100, 42, .3, gain=-4), r(.7, .3, d('340534'), gain=-9)], variants=1, chain=big, trim_db=0),
    sound('step', 'foley', 'A boot on grit and stone.', [r(0, .13, d('401346', .084, 6), d('401346', .487, 4), d('401346', .823, 7), d('401346', .865, 5), d('166510'), d('422756'), filt=lp(5000)), thump(.002, 120, 70, .06, gain=-10)], variants=6, vary={'pitch_cents': 80, 'gain_db': 1}, trim_db=-13),
    # rewards: harp and wine glass, all in D
    sound('coin', 'foley', 'Coin on coins.', [r(0, .4, d('349274'), d('349278'), d('349283'), d('349279'), gain=0, cents=-450, filt=lp(7000)), modal(0, .25, 2350, 180, gain=-16)], variants=4, vary={'pitch_cents': 60}, trim_db=-7),
    sound('pickup', 'magic', 'Three harp strings.', [harp(run([74, 78, 81], .075, 1.1), 1.4), chime([(.15, 86, 1, 60)], 1.4, gain=-12)], variants=1, trim_db=-4),
    sound('ready', 'magic', 'A glass touched twice.', [harp([(0, 69, .8, 70), (.09, 74, .9, 84)], 1.1, gain=0), glass([(.05, 86, .9, 70)], 1.1, gain=-13)], variants=1, trim_db=-5),
    sound('boon', 'magic', 'A gift taken: the harp swept once, a chime, wood.', [harp(run([50, 57, 62, 66, 69, 74, 78, 81, 86], .06, 2.2, 62, 96), 3.2), glass([(.5, 81, 2, 80), (.55, 86, 2, 70)], 3, gain=-13), chime([(.52, 74, 2, 74)], 3, gain=-9)], variants=1, chain=big, trim_db=-1),
    sound('heal', 'magic', 'Warm broth: a slow harp chord and a breath let go.', [harp([(0, 57, 2, 66), (.1, 62, 2, 62), (.22, 66, 2, 66), (.36, 69, 1.8, 70), (.52, 74, 1.7, 74)], 2.4), r(.1, .9, d('277043', .4), gain=-20, filt=lp(3000), env=clip(.9, .1, .5))], variants=1, chain=hall, trim_db=-3),
    sound('clear', 'magic', 'The room is quiet: a low drum, a rolled chord, one chime.', [folk([(0, 35, 1, 100)], 1.4, gain=-2), harp([(.02, 50, 2.5, 90), (.07, 57, 2.5, 84), (.12, 62, 2.5, 86), (.17, 66, 2.5, 86), (.22, 69, 2.5, 90), (.42, 74, 2.3, 96)], 3.2), chime([(.42, 86, 2, 74)], 3, gain=-9)], variants=1, chain=big, trim_db=0),
    # the table: wood, paper, string
    sound('ui', 'ui', 'A fingertip on oak.', [r(0, .09, d('349291'), d('137084'), d('193865'), gain=0, filt=lp(3500), cents=400)], variants=3, trim_db=-11),
    sound('ui_ok', 'ui', 'A knuckle on the table and one string.', [r(0, .1, d('193841'), gain=-5, cents=200), harp([(0, 69, .6, 78), (.05, 74, .7, 84)], .8, gain=-1)], variants=1, trim_db=-6),
    sound('ui_no', 'ui', 'Two dull taps, the string stopped with the palm.', [r(0, .09, d('193865'), gain=0, cents=-500, filt=lp(1500)), r(.12, .1, d('193865'), gain=-1, cents=-700, filt=lp(1300)), harp([(0, 53, .1, 70), (.12, 50, .12, 70)], .3, gain=-6, filt=lp(1400))], variants=1, trim_db=-6),
    sound('blip', 'ui', 'A single clave, far away.', [r(0, .09, d('368522'), d('137084'), d('368522'), cents=-300, filt=lp(3000))], variants=3, trim_db=-9),
]


def bed(ident, notes, layers, seconds=24, trim=-10): return sound(ident, 'ambience', notes, layers, use='loop', loop={'seconds': seconds}, channels=2, variants=1, trim_db=trim, crackle=True)

S += [
    bed('bed_hub', 'A hearth.', looped(D, '378639', 14, 1.5, (.3, 7.7), pan=-.5, filt=lp(6000)) + looped(E, '234856', 14, .6, (.2, 7.0), pan=.5, gain=-3, filt=lp(5000)), 14, -12),
    bed('bed_wood', 'Wind in wet trees, water falling somewhere behind.', looped(D, '368453', 12, 1, (.2, 1.6), pan=-.5, gain=-2, cents=-300) + [r(3.1, 1.6, d('249806', .3), gain=-5, pan=.6), r(8.4, 1.4, d('249806', 1.6), gain=-6, pan=.3), wind(0, 12, 260, .3, .15, gain=-10, spread=1)], 12, -13),
    bed('bed_brass', 'The furnace under the floor and a hammer a long way off.', looped(D, '332438', 14, 1.5, (.2, 3.6), pan=-.3, cents=-700, filt=bp(320, .5)) + [noise(0, 14, 'pink', gain=-10, filt=bp(240, .5), spread=1, env=1), r(4.2, 1.4, d('386111'), gain=-14, pan=-.7, filt=bp(1300, .7)), r(10.1, 1.4, d('386116'), gain=-15, pan=.7, filt=bp(1100, .7))], 14, -13),
    bed('bed_abyss', 'Deep water and what moves in it.', looped(D, '411761', 16, 1.5, (.4, 10), pan=-.4, cents=-900, filt=bp(500, .5)) + [noise(0, 16, 'pink', gain=-12, filt=bp(210, .5), spread=1, env=1), r(5, 3, d('53760', 2), gain=-12, pan=.6, cents=-1900, filt=lp(700), env=clip(3, .8, 1.5))], 16, -12),
]

if __name__ == '__main__':
    save(sys.argv[1], 'Lampwright', S, variants=3, notes='CC0 field recordings and CC0 instruments', flows=[{'name': 'three cuts', 'sounds': ['swing1', 'hit1', 'swing2', 'hit2', 'heavy', 'hit_h'], 'gap': -.08}, {'name': 'a room', 'sounds': ['door', 'charge', 'slam', 'die', 'coin', 'clear'], 'gap': .1}, {'name': 'menu', 'sounds': ['ui', 'ui', 'ui_ok', 'ui_no', 'boon'], 'gap': .2}])
