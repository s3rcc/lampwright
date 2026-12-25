"""What plays when a Restless boss gets up again: one piece for each realm. See score.py.

Each takes the tune of its realm's boss theme and does something else with it. The wood's hill has lost its seventh beat
and runs, the hymn of the brass becomes a duel of two strings before it falls in, and the drowned court is sung."""
from kit import *


def everyone(p, base, fight, tuning, scale):
    """the players of a second phase: named ones, and the band, which every boss has in front of the orchestra"""
    for a in base:
        p.player(a)
    p.player('drums', 'kit', gain=1)
    for a in fight:
        p.player(a, layer='fight')
    p.player('war', 'kit', 'fight', 2)
    p.player('rock')
    p.player('stabs')
    p.player('violins_short', gain=1)
    p.band('base', tuning, scale, lead='fight')
    p.player('rock2', layer='fight')
    p.player('choir', layer='fight', gain=2)


WAR = {
    'a': [(SNARE, [(2, -8), (4, -4)])],
    'x': [(CRASH, [(1, 2)]), (SNARE, [(2, -8), (4, -4)])],
    'g': [(GONG, [(1, 0)])],
    's': [(SUS, [(3, -6)])],
    'r': [(SNARE, [(1, -12), (1.5, -10), (2, -6), (2.5, -4), (3, 0), (3.25, -8), (3.5, 2), (3.75, -4), (4, 6), (4.5, 6)])],
}


@piece


def relit_wood():
    p = Piece(
        'relit_wood',
        'What the Fire Left',
        52,
        188,
        (4, 4),
        [
            ('catch', 4, 'it is alight already'),
            ('hill', 8, 'the hill tune, a beat short, running'),
            ('hill2', 8, 'the fiddle over it'),
            ('ember', 8, 'second strain, half as fast'),
            ('ash', 4, 'only the low strings and the drums'),
            ('hill3', 8, 'the tune twice, one bar apart'),
            ('ember2', 8, 'second strain at full speed'),
            ('draught', 4, 'the pull back to the start'),
        ],
        lufs=-16,
        c80=12,
    )
    everyone(
        p,
        ('cellos_short', 'bass_short', 'horn', 'cellos', 'violas_short', 'fiddle', 'timpani'),
        ('trombones', 'tuba', 'violins', 'violas', 'trumpet'),
        E_STD,
        'E F# G A B C D',
    )
    p.player('frame', 'hand', gain=2)
    A, B = 'Em | C | D | Bm | Em | C | Am B | Em', 'C | G | Am | B | Em | D | C | B'
    p.chords(1, 'Em | Em | C | B')
    p.chords(5, A)
    p.chords(13, A)
    p.chords(21, B)
    p.chords(29, 'Em | F | Am | B')
    p.chords(33, A)
    p.chords(41, B)
    p.chords(49, 'Em | C | Am | B')
    # the lamp motif in one bar: a fourth down, a sixth up, and the step on the next downbeat
    hill = (
        'E3:1.5! B2:1.5 G3:1 | F#3:.5 E3:2.5 G3:1 | A3:1.5! F#3:1.5 D3:1 | F#3:1.5 D3:1 B2:1.5 | '
        'E3:1.5! B2:1.5 G3:1 | F#3:.5 G3:1.5 C4:2! | B3:.5 A3:1.5 F#3:1 D#3:1 | E3:3.5 -:.5'
    )
    ember = (
        'G4:1.5! E4:1.5 C5:1 | B4:3 A4:.5 G4:.5 | A4:1.5! C5:1.5 E5:1 | D#5:3 -:1 | '
        'E5:1.5! G5:1.5 F#5:1 | F#5:.5 E5:.5 D5:2 A4:1 | C5:1.5! E5:1.5 G4:1 | F#4:1 A4:1 D#5:2!'
    )
    p.tune('horn', 5, hill, 96)
    p.tune('cellos', 5, hill, 88)
    p.tune('trombones', 5, 'E3:4! | C3:3 -:1 | D3:4! | B2:3 -:1 | E3:4! | C3:3 -:1 | A2:2 B2:2 | E3:3 -:1', 94)
    p.tune('horn', 13, 'B3:4 | C4:3 E4:1 | D4:4! | B3:3 -:1 | B3:4 | E4:4! | C4:2 D#4:2 | E4:3 -:1', 90)
    p.tune('cellos', 13, hill, 92)
    p.tune('trombones', 13, hill, 98)
    p.tune(
        'fiddle',
        13,
        'G5:1! F#5:.5 E5:2.5 | E5:1 G5:1 E5:2 | A5:1! G5:.5 F#5:2.5 | D5:3 -:1 | '
        'G5:1! F#5:.5 E5:2.5 | G5:1.5 E5:1.5 C5:1 | C5:1 E5:1 D#5:1 F#5:1 | E5:3 -:1',
        96,
    )
    p.tune('fiddle', 21, ember, 96)
    p.tune('violins', 21, ember, 96)
    p.tune('horn', 21, 'E4:4 | D4:4 | C4:2! E4:2 | F#4:3 -:1 | G4:4! | F#4:4 | E4:4 | D#4:3 -:1', 90)
    p.tune('cellos', 21, 'C3:4 | G3:3 D3:1 | A2:2 C3:2 | B2:3 -:1 | E3:4 | D3:3 F#3:1 | C3:4 | B2:3 -:1', 88)
    p.tune('trombones', 21, 'G3:4! | B3:3 G3:1 | A3:4! | F#3:3 -:1 | G3:4 | A3:4! | G3:2 E3:2 | F#3:3 -:1', 94)
    p.tune('cellos', 29, 'E2:1.5! B2:1.5 G2:1 | F2:3 -:1 | A2:1.5! E3:1.5 C3:1 | B2:2 D#3:2!', 96)
    p.tune('trombones', 29, 'E2:4! | F2:4! | A2:4! | B2:2 D#3:2', 98)
    # one bar apart: what comes back runs after itself
    p.tune('horn', 33, hill, 102, 12)
    p.tune('trombones', 33, hill, 102)
    p.tune('cellos', 33, hill, 96)
    p.tune('violins', 33, hill, 102, 24)
    p.tune(
        'trumpet',
        33,
        '-:4 | E5:1.5! B4:1.5 G4:1 | A4:3 -:1 | F#4:1.5 B4:1.5 D5:1 | E5:4! | E5:1.5! C5:1.5 G4:1 | A4:2 B4:2 | E5:3 -:1',
        94,
    )
    p.tune(
        'fiddle',
        33,
        'B5:3! G5:1 | G5:2 E5:2 | F#5:3! A5:1 | F#5:3 -:1 | B5:3! G5:1 | C6:3! G5:1 | A5:2 F#5:2 | E5:3 -:1',
        98,
    )
    for a, up in (('horn', -12), ('violins', 0), ('fiddle', 12)):
        p.tune(a, 41, ember, 102, up)
    p.tune('trumpet', 41, ember, 98)
    p.tune('trombones', 41, 'C3:4! | G3:4 | A3:4! | F#3:3 -:1 | G3:4! | A3:4 | G3:4! | F#3:3 -:1', 100)
    p.tune('cellos', 41, 'C3:2 E3:2 | G3:4 | A3:2 E3:2 | D#3:3 -:1 | E3:2 B3:2 | A3:4 | G3:2 E3:2 | B2:3 -:1', 92)
    p.tune('horn', 49, 'E4:1.5! B3:1.5 G4:1 | F#4:.5 E4:3.5 | E4:1.5! C4:1.5 A3:1 | B3:2 D#4:2!', 100)
    p.tune('trombones', 49, 'E3:1.5! B2:1.5 G3:1 | F#3:.5 E3:3.5 | A3:4! | F#3:2 B3:2!', 102)
    p.tune('violins', 1, 'B4:4! | E5:4 | G5:4! | F#5:2 D#5:2', 92)
    p.tune('violins', 13, 'E5:4 | G5:3 E5:1 | F#5:4! | D5:3 -:1 | E5:4 | G5:4! | E5:2 F#5:2 | E5:3 -:1', 90)
    p.tune('violins', 49, 'E5:1.5! B4:1.5 G5:1 | F#5:.5 E5:3.5 | C6:4! | B5:2 D#5:2', 102)
    p.hold(['violas'], 5, 24, 'E3', 'G4', 84)
    p.hold(['violas'], 33, 20, 'E3', 'G4', 90)
    # three, three, two: every bar is drawn to its first beat
    o = {
        'a': [(1 + i / 2, t, 12 if i in (0, 3, 6) else -10) for i, t in enumerate((0, 0, 0, 2, 0, 0, 1, 0))],
        'b': [(1 + i / 2, t, 12 if i in (0, 3, 6) else -8) for i, t in enumerate((0, 0, 2, 3, 2, 0, 1, 2))],
        'c': [(1, 0, 12), (2.5, 0, 4), (4, 0, 6)],
    }
    p.pluck('cellos_short', 1, o, 'aaab abab abab abab baab cbcb ccbb aaaa abab abab abab abab bbbb', 'C2', 90, 0.35)
    p.pluck(
        'bass_short',
        1,
        {'c': [(1, 0, 8), (2.5, 0, 0), (4, 0, 4)], 'd': [(1, 0, 8), (3, 0, 2)]},
        'cccc cccc cccc cccc cccc dddd dcdc cccc cccc cccc cccc cccc cccc',
        'E1',
        92,
        0.5,
    )
    v = {
        'a': [(1.5, (0, 1), -8), (2, (0, 1), -4), (3, (0, 1), -6), (3.5, (0, 1), -2), (4.5, (1, 2), 0)],
        'b': [(2, (0, 1), 0), (3.5, (1, 2), -2), (4.5, (1, 2), 2)],
    }
    p.pluck('violas_short', 1, v, 'aaaa abab abab abab abab bbbb bbbb .... abab abab abab abab aaaa', 'B2', 82, 0.35)
    p.pluck(
        'timpani',
        1,
        {
            'a': [(1, 0, 6), (2.5, 0, -6), (4, 0, 0)],
            'b': [(1, 0, 6), (2.5, 0, -6), (3.5, 0, -8), (4, 0, 0), (4.5, 0, 2)],
            'c': [(1, 0, 8)],
        },
        'aaab aaab aaab aaab aaab cccb cccb aaab aaab aaab aaab aaab aabb',
        'D2',
        92,
        1.1,
    )
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 6), (2.5, 0, 0), (4, 0, 2)], 'b': [(1, 0, 8)]},
        'bbba aaaa aaaa aaaa aaaa bbbb bbbb bbba aaaa aaaa aaaa aaaa aaaa',
        'F1',
        90,
        1.2,
    )
    d = {
        'a': [(BIG, [(1, 10), (2.5, 0), (4, 4)])],
        'x': [(BIG, [(1, 14), (2.5, 0), (4, 4)]), (CRASH, [(1, -8)])],
        'c': [(BIG, [(1, 12)])],
    }
    p.beat('drums', 1, d, 'xaaa xaaa xaaa xaaa xaaa xcac xcac cccc xaaa xaaa xaxa xaxa xaxa', 92)
    f = {
        'a': [
            (FRAME, [(1, 6), (2.5, 0), (4, 4)]),
            (SMALL, [(1.5, -16), (2, -12), (3, -14), (3.5, -10), (4.5, -8)]),
        ],
        'b': [(FRAME, [(1, 6), (2.5, 2), (4, 6)]), (SMALL, [(1.5, -10), (2, -6), (3, -8), (3.5, -2), (4.5, 0)])],
        'd': [(DUM, [(1, 8), (2.5, 2), (4, 4)]), (TEK, [(1.5, -6), (2, 0), (3, -4), (3.5, 0), (4.5, 2)])],
    }
    p.beat('frame', 1, f, 'abab aaab aaab abab abab aaab aaab dddd abab abab abab abab bbbb', 88)
    p.beat('war', 1, WAR, 'g..r xaaa xaar xaaa xaar x..s x..r g..r xaaa xaar xaxa xaxr xaxr', 88)
    p.riff(
        1,
        {
            'a': 'A-0000A-0000A-00', 'b': 'A-0000A-0000B-C-', 'g': '0000000000000000', 'k': 'A-00A-00A-00A-B-',
            'r': 'A-----A-----A-B-', 'l': 'A-------A-0.0.0.', 'e': 'A-A-A-B-B-B-C-E-', 'h': 'A-....A-....A-..',
        },
        'hhge abab abae aaab abke rlrl rlre hhhe aaab akke rkrk rkre akke',
    )
    p.drum(
        'rock',
        1,
        {
            'a': 'K x.xxx.xxx.xxx.xx | S ....X.......X... | R X...x...X...x...',
            'd': 'K xxxxxxxxxxxxxxxx | S ....X.......X... | R X.x.x.x.X.x.x.x.',
            's': 'K X...x...X...x... | S ..X...X...X...X. | O X...x...X...x...',
            'h': 'K X.....x.....x... | S ........X....... | N X...x...X...x...',
            'l': 'K X.xx..x...xx..x. | S ........X....... | N X...x...X...x...',
            't': 'K X.....X.....X... | F x.xxx.x.xxx.X.x. | T ....X.......X...',
            'f': 'K x...x...x...x... | S X.xxX.xx........ | T ........X.xx.... | F ............XxXx',
        },
        'hhsf adad adaf adad adaf hlhl hlhf tttf dada dadf sdsd sdsf ddsf',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...............', 'z': 'Z X...............', 'y': 'C X.....x.....X...'},
        'xzxy x.z. x.zy x.z. x.zy xzxz xzxy x..y x.z. x.zy xzxz xzxy xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 0), (4, (1, 2, 3), 6)],
            'c': [(4, (0, 2, 3), 6)],
        },
        'bbbb a..c a.bc a..c a.bb a.a. a.bb a..b a.bc a.bb b.b. b.bb bbbb',
        'E3',
        100,
        0.36,
    )
    run = {
        'a': [
            (1 + i // 3 + (0, 0.5, 0.75)[i % 3], t, 0 if i % 3 else 8)
            for i, t in enumerate((0, 1, 2, 3, 2, 1, 0, 1, 2, 4, 3, 2))
        ],
        'b': [(1 + i / 2, t, 8 if i in (0, 3, 6) else -4) for i, t in enumerate((3, 2, 1, 4, 3, 2, 3, 4))],
    }
    p.pluck('violins_short', 1, run, 'bbbb aaaa aaaa bbbb bbba .... .... bbbb aaaa aaaa .... .... aaaa', 'E4', 94, 0.2)
    p.tune('lead', 1, 'E4:1.5! B3:1.5 G4:1 | F#4:.5 E4:3.5 | C5:4! | B4:2 D#5:2!', 110)
    p.tune('lead', 5, hill, 108, 12)
    p.tune('lead', 21, ember, 110)
    p.tune('lead', 29, 'E4:4! | A4:2 F4:2 | C5:4! | B4:2 D#5:2', 110)
    p.tune('lead', 33, hill, 112, 24)
    p.tune('lead', 41, ember, 112)
    p.tune('lead', 49, 'E5:1.5! B4:1.5 G5:1 | F#5:.5 E5:3.5 | C5:1.5! E5:1.5 A5:1 | F#5:2 D#5:2!', 112)
    p.sing('choir', 1, 'aabb abab abba abab abba aaaa aaab aabb abab abba abab abab abbb')
    p.drum(
        'rock2',
        1,
        {
            'a': 'K .x.x.x.x.x.x.x.x | N X.....X.....X...',
            'b': 'K .x.x.x.x.x.x.x.x | N X.....X.....X... | F ............X.X.',
            'c': 'F X.x.X.X.x.X.X.xx | T ......x.....x...',
        },
        'cccc aaab aaab aaab aaab aaab aaab cccc aaab aaab abab abab abab',
        100,
    )
    p.save(
        style='game/battle',
        whole=(
            'The ferry has burnt, oak and all. One matte afternoon the ferryman comes back for his clipboard, jaws like a '
            'crocodile under a smoking parka, and every gumball, speckle and boulder rolls out of the ditch to him as to '
            'a magnet.'
        ),
        gives=[
            ('rhythm', 'three, three, two: every bar is drawn to its first beat', 'all'),
            ('melody', 'the hill tune has lost a beat to the bar and runs after itself', 'hill3'),
            ('mix', 'matte: dry and close, less of the hall than any other piece', 'c80'),
        ],
    )


@piece


def relit_brass():
    p = Piece(
        'relit_brass',
        'The Name on the Stone',
        64,
        168,
        (6, 8),
        [
            ('salute', 4, 'two bows, one stripe on the floor'),
            ('duel', 8, 'cello and viola in turn'),
            ('duel2', 8, 'closer together'),
            ('snap', 8, 'the hymn falls in'),
            ('hymn', 8, 'and its second verse'),
            ('bell', 8, 'second strain'),
            ('lock', 4, 'blade on blade'),
            ('hymn3', 8, 'everyone'),
            ('stand', 8, 'neither gives way'),
        ],
        tail=8,
        lufs=-16.5,
        c80=10,
    )
    everyone(
        p,
        ('cello', 'viola', 'cellos_short', 'bass_short', 'violas_short', 'horn', 'timpani', 'violins'),
        ('trombones', 'organ', 'tuba', 'trumpet', 'violins_trem', 'cellos', 'violas'),
        DROP_D,
        'D Eb F# G A Bb C',
    )
    p.player('forge', 'metal', gain=2)
    DUEL, A, B = 'D | D | Eb | D | Gm | Cm | Eb | D', 'D | D | Gm | D | Gm | Cm | Cm | D', 'Gm | Eb | D | D | Gm | Cm | Eb | D'
    p.chords(1, 'D | Eb | D | Eb')
    p.chords(5, DUEL)
    p.chords(13, DUEL)
    p.chords(21, A)
    p.chords(29, A)
    p.chords(37, B)
    p.chords(45, 'D | Eb | Cm | D')
    p.chords(49, A)
    p.chords(57, 'D | Eb | D | Cm | Gm | Eb | Cm | D')
    # the lamp motif is his salute: a fourth down, a sixth up, and the step
    p.tune('cello', 1, 'D3:1.5! A2:1.5 | -:3 | F#3:2! Eb3:1 | -:3', 104)
    p.tune('viola', 1, '-:3 | G3:1.5! Eb4:1.5 | -:3 | Bb3:1 G3:1 Eb4:1!', 104)
    p.tune(
        'cello',
        5,
        'D3:1.5! A2:1.5 | F#3:2! Eb3:1 | -:3 | -:3 | G3:1.5! D3:1.5 | Eb3:2 C3:1 | -:3 | -:3',
        106,
    )
    p.tune(
        'viola',
        5,
        '-:3 | -:3 | Bb3:1.5! Eb4:1.5 | D4:2 A3:1 | -:3 | -:3 | G4:1.5! Eb4:1.5 | F#4:2 A3:1',
        106,
    )
    # now one answers before the other has finished
    p.tune(
        'cello',
        13,
        'D3:1! A2:1 F#3:1 | Eb3:1.5 D3:1.5 | G3:1! Eb3:1 Bb2:1 | D3:1.5 -:1.5 | '
        'G3:1! D3:1 Bb3:1 | G3:1.5 Eb3:1.5 | Eb3:1! G3:1 Bb3:1 | A3:1.5 F#3:1.5',
        110,
    )
    p.tune(
        'viola',
        13,
        '-:1.5 D4:.5 A3:1 | F#4:1.5! D4:1.5 | -:1.5 Bb3:.5 G3:1 | A3:1! D4:1 F#4:1 | '
        '-:1.5 G4:.5 D4:1 | Eb4:1.5! C4:1.5 | G4:1! Eb4:1 G4:1 | A4:1.5! D4:1.5',
        110,
    )
    hymn = (
        'D3:1.5! F#3:1 Eb3:.5 | D3:2 A3:1 | Bb3:2! A3:.5 G3:.5 | F#3:2.5 -:.5 | '
        'G3:1.5! Bb3:1 A3:.5 | G3:1.5 Eb3:1.5 | C3:1.5 Eb3:1.5! | D3:2.5 -:.5'
    )
    over = (
        'D5:1.5! A4:1.5 | F#5:2! Eb5:1 | D5:1.5 Bb4:1.5 | A4:2.5 -:.5 | '
        'Bb4:1.5! D5:1 C5:.5 | Eb5:1.5 G5:1.5! | Eb5:1.5 C5:1.5 | D5:2.5 -:.5'
    )
    bell = (
        'Bb4:2! A4:.5 G4:.5 | G4:2 Bb4:1 | A4:1.5! F#4:1 Eb4:.5 | D4:2.5 -:.5 | '
        'D5:1.5! C5:1 Bb4:.5 | C5:1.5 Eb5:1.5 | G5:1.5! Eb5:1.5 | D5:2.5 -:.5'
    )
    for b, v in ((21, 100), (29, 102), (49, 108)):
        p.tune('trombones', b, hymn, v)
        p.tune('cellos', b, hymn, v - 6)
    p.tune('horn', 21, 'A3:3! | F#3:2 A3:1 | D4:3 | D4:2.5 -:.5 | D4:3! | C4:3 | G3:1.5 C4:1.5 | A3:2.5 -:.5', 94)
    p.tune('horn', 29, hymn, 100)
    p.tune('horn', 37, 'D4:3! | Eb4:3 | F#4:3! | D4:2.5 -:.5 | G4:3 | Eb4:3 | Bb3:3! | A3:2.5 -:.5', 94)
    p.tune('horn', 49, hymn, 106, 12)
    p.tune('trombones', 37, 'G3:3! | Eb3:3 | D3:3 | A3:2.5 -:.5 | Bb3:3! | G3:3 | Eb3:3! | F#3:2.5 -:.5', 98)
    p.tune('cellos', 37, bell, 94, -12)
    for a, b, v in (('violins', 29, 98), ('trumpet', 49, 100), ('violins', 49, 106)):
        p.tune(a, b, over, v)
    p.tune('violins', 21, 'F#4:3! | A4:3 | Bb4:3 | A4:2.5 -:.5 | D5:3! | C5:3 | G4:1.5 C5:1.5 | F#4:2.5 -:.5', 94)
    p.tune('violins', 37, bell, 100)
    p.tune('trumpet', 37, bell, 94)
    p.tune('viola', 29, over, 98, -12)
    p.tune('cello', 45, 'D3:.5! A2:.5 D3:.5 F#3:.5 D3:.5 A2:.5 | Eb3:.5! Bb2:.5 Eb3:.5 G3:.5 Eb3:.5 Bb2:.5 | '
           'C3:.5! G2:.5 C3:.5 Eb3:.5 C3:.5 G2:.5 | D3:.5! A2:.5 D3:.5 F#3:.5 A3:.5 C4:.5!', 112)
    p.tune('viola', 45, 'F#4:3! | G4:3! | Eb4:3! | D4:1.5 A4:1.5!', 112)
    p.tune('trombones', 45, 'D3:3! | Eb3:3! | C3:3! | A2:3!', 104)
    p.tune('trombones', 57, 'D3:1.5! A2:1.5 | G3:2! Eb3:1 | D3:1.5! A3:1.5 | G3:2 Eb3:1 | '
           'Bb3:1.5! G3:1.5 | Bb3:2! G3:1 | G3:1.5 Eb3:1.5 | D3:1.5 F#3:1.5!', 106)
    p.tune('horn', 57, 'D4:1.5! A3:1.5 | G4:2! Eb4:1 | F#4:1.5! D4:1.5 | Eb4:2 C4:1 | '
           'D4:1.5! Bb3:1.5 | Eb4:2! Bb3:1 | C4:1.5 G3:1.5 | A3:1.5 F#3:1.5', 102)
    p.tune('violins', 57, 'F#5:3! | G5:3 | A5:3! | G5:2 Eb5:1 | D5:3! | Eb5:3 | G5:1.5 Eb5:1.5 | F#5:1.5! A4:1.5', 104)
    p.tune('trumpet', 57, 'D5:3! | Eb5:3 | D5:3! | C5:3 | D5:3! | Bb4:3 | C5:1.5 Eb5:1.5 | D5:3!', 98)
    p.tune('cellos', 57, 'D3:3 | Eb3:3 | F#3:3 | Eb3:3 | G3:3 | Eb3:3 | C3:3 | D3:3', 94)
    # rage: the pipes, from the moment it snaps
    for b, c, _, l in p.song.changes():
        if b < 21:
            continue
        t, r = p.tones(b, 1, 'G3', 4), p.tones(b, 1, 'C2', 4)
        for x in sorted({r[0], r[3], *t[:3]}):
            p.parts['organ'].note(b, 1, x, l - 0.12, velocity=90)
    p.pads.append('organ')
    p.hold(['violins_trem'], 1, 20, 'D5', 'D6', 84)
    p.hold(['violins_trem'], 45, 20, 'D5', 'D6', 90)
    p.hold(['violas'], 21, 44, 'F3', 'A4', 88)
    o = {
        'a': [(1 + i / 2, t, 12 if i in (0, 3) else -8) for i, t in enumerate((0, 0, 1, 0, 2, 1))],
        'b': [(1 + i / 2, t, 12 if i in (0, 3) else -8) for i, t in enumerate((0, 2, 0, 3, 0, 2))],
        'c': [(1, 0, 10), (2.5, 0, 4)],
        't': [(1 + i / 2, 0, 4 if i in (0, 3) else -12) for i in range(6)],
    }
    p.pluck(
        'cellos_short',
        1,
        o,
        'cccc tttt tttt atat atab abab abab abab abab abab abab cccc abab abab abab abbb',
        'C2',
        88,
        0.35,
    )
    p.pluck(
        'bass_short',
        1,
        {'c': [(1, 0, 8), (2.5, 0, 2)], 'd': [(1, 0, 8)]},
        'dddd dcdc dcdc cccc cccc cccc cccc cccc cccc cccc cccc dddd cccc cccc cccc cccc',
        'E1',
        90,
        0.5,
    )
    # a cog that squeaks: the second and third of every three
    v = {
        'a': [(1.5, (0, 1), -6), (2, (0, 1), -10), (3, (0, 1), -4), (3.5, (0, 1), -10)],
        'b': [(1.5, (0, 1), -4), (3, (1, 2), 2), (3.5, (1, 2), 0)],
    }
    p.pluck('violas_short', 1, v, 'aaaa aaab aaab abab abbb abab abab abab abbb abab abab bbbb abab abab abab bbbb', 'C3', 80, 0.3)
    f = {
        'a': [(ANVIL, [(2.5, 0)])],
        'b': [(ANVIL, [(2.5, 0)]), (BRAKE, [(1.5, -14), (3.5, -8)])],
        'c': [(ANVIL, [(1, 4), (2.5, 4)]), (BRAKE, [(2, -10), (3.5, -4)])],
        'v': [(ANVIL, [(1, 8)])],
    }
    p.beat('forge', 1, f, 'v.v. aaab aaab abab abcc abab abac bbab abac abab abcc vvvv abab abac cbcb cbcc', 86)
    d = {
        'c': [(BIG, [(1, 10)])],
        'd': [(BIG, [(1, 10), (3.5, -6)])],
        'a': [(BIG, [(1, 12), (2.5, 4)])],
        'x': [(BIG, [(1, 14), (2.5, 4)]), (CRASH, [(1, -6)])],
        'f': [(BIG, [(1, 12), (2.5, 6)]), (SNARE, [(2.5, -4), (2.75, -8), (3, 0), (3.25, -6), (3.5, 4), (3.75, 0)])],
    }
    p.beat('drums', 1, d, 'c.c. cdcd cdcd cdcd adaf xaaa xaaf xaaa xaaf xaxa xaaf cccf xaxa xaxf xaxa xaxf', 92)
    p.pluck(
        'timpani',
        1,
        {'a': [(1, 0, 6), (2.5, 0, -2)], 'b': [(1, 0, 6), (2.5, 0, -2), (3, 0, -6), (3.5, 0, 0)], 'v': [(1, 0, 10)]},
        'v.v. vvvb vvvb vava aabb aaab aaab aaab aaab aaab aaab vvvb aaab aaab abab abbb',
        'D2',
        90,
        1.1,
    )
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 8), (2.5, 0, 2)], 'v': [(1, 0, 10)]},
        'vvvv vvvv vvvv vvvv vvva aaaa aaaa aaaa aaaa aaaa aaaa vvvv aaaa aaaa aaaa aaaa',
        'F1',
        90,
        1.3,
    )
    w = {
        'x': [(CRASH, [(1, 2)]), (SNARE, [(2.5, -4)])],
        'a': [(SNARE, [(2.5, -4)])],
        'g': [(GONG, [(1, 0)])],
        's': [(SUS, [(1, -4)])],
        'r': [(SNARE, [(1, -10), (1.5, -8), (2, -4), (2.5, 0), (2.75, -6), (3, 2), (3.25, -4), (3.5, 6), (3.75, 0)])],
    }
    p.beat('war', 1, w, 'g..s g..a a.ar g.aa a.sr xaaa xaar xaaa xaar xaxa xaxr g.sr xaxa xaxr xaxa xaxr', 88)
    p.riff(
        1,
        {
            'h': 'A-....A-....', 'k': 'A---..A---0.', 'a': 'A-0000A-0000', 'b': 'A-0000A-0B-0', 'g': '000000A-0000',
            'r': 'A-----A---B-', 'e': 'A-A-A-B-C-E-', 't': 'A-00A-00B-00',
        },
        'hhhe hhhk hkhk hkhk hkge abab abae abab abte rarb rate hhhe abab abte tatb tate',
    )
    p.drum(
        'rock',
        1,
        {
            'h': 'K X.....x..... | N X.....x.....',
            'k': 'K X..x..X..x.. | S ......X..... | N X.....x.....',
            'a': 'K x.xx.xx.xx.x | S ......X..... | R X...x.X...x.',
            'd': 'K xxxxxxxxxxxx | S ......X..... | R X.x.x.X.x.x.',
            's': 'K X..x..X..x.. | S ...X.....X.. | O X.....X.....',
            'f': 'K x.....x..... | S X.xxX....... | T .....xX.x... | F .........XxX',
        },
        'hhhf hhkh khkk kkkk kkff adad adaf dadd dadf sdsd sdsf hhhf dada dadf sdsd sdff',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...........', 'z': 'Z X...........', 'y': 'C X.....X.....'},
        'xzxz x... z... x... x..y x.z. x.zy x.z. x.zy xzxz xzxy xzxy x.z. xzxy xzxz xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 4)],
            'c': [(2.5, (0, 2, 3), 0), (3.5, (1, 2, 3), 8)],
        },
        'abab a..c a..c a.ac a.bb a..c a.bc a..c a.bb a.a. b.bc bbbb a..c a.bb b.b. bbbb',
        'D3',
        100,
        0.36,
    )
    run = {
        'a': [(1 + i / 4, t, 8 if i in (0, 6) else -6 if i % 2 else 0) for i, t in enumerate((0, 1, 2, 3, 2, 1, 3, 2, 1, 2, 1, 0))],
        'b': [(1 + i / 2, t, 8 if i in (0, 3) else -4) for i, t in enumerate((3, 2, 1, 4, 3, 2))],
    }
    p.pluck('violins_short', 1, run, '.... .... .... .... bbbb aaaa aaaa bbbb bbba .... .... aaaa .... .... aaaa aaaa', 'D4', 94, 0.2)
    p.tune('lead', 1, 'D4:3! | Eb4:3 | F#4:3! | G4:1.5 Eb4:1.5', 104)
    p.tune('lead', 21, hymn, 108, 12)
    p.tune('lead', 29, over, 110)
    p.tune('lead', 37, bell, 110)
    p.tune('lead', 45, 'A4:3! | Bb4:3! | C5:3! | D5:1.5 F#5:1.5!', 112)
    p.tune('lead', 49, over, 114)
    p.tune('lead', 57, 'D5:1.5! A4:1.5 | G5:2! Eb5:1 | F#5:3! | G5:1.5 Eb5:1.5 | D5:1.5! Bb4:1.5 | G4:2 Bb4:1 | C5:1.5 Eb5:1.5 | F#5:3!', 112)
    p.sing('choir', 1, 'aaaa aaaa aaaa aaaa aabb aaaa aaab aaab aabb abab abab bbbb abab abab bbbb bbbb')
    p.drum(
        'rock2',
        1,
        {
            'h': 'F X.....X..... | N X...........',
            'a': 'K .x.x.x.x.x.x | N X.....X.....',
            'b': 'K .x.x.x.x.x.x | N X.....X..... | F .........X.X',
            'c': 'F X.xX.xX.xX.x | T ...X.....X..',
        },
        'hhhh hhhh hhhh hhhh hhcc aaab aaab aaab aaab aaab aaab cccc aaab aaab abab abcc',
        100,
    )
    p.save(
        style='game/battle',
        whole=(
            'Two in lace and gauze step over the windowsill of an igloo to fight on one stripe a printer drew. A cog '
            'squeaks, snow sifts from a shoulder, a pinecone drops, and the toffee between them pulls out long and '
            'slow until it snaps.'
        ),
        gives=[
            ('form', 'a third of it is a duel, drawn out, before the hymn falls in all at once', 'salute to snap'),
            ('sounds', 'two solo strings, one low and one high, and nobody else has a tune', 'duel'),
            ('rhythm', 'a dry cog of short violas on the second and third of every three', 'violas_short'),
        ],
    )


@piece


def relit_abyss():
    p = Piece(
        'relit_abyss',
        'The Names of the Drowned',
        80,
        208,
        (3, 4),
        [
            ('names', 8, 'the choir reads'),
            ('waltz', 16, 'the tune, sung low'),
            ('waltz2', 16, 'strings above the voices'),
            ('turn', 16, 'the floor tilts again'),
            ('tar', 8, 'one low note, and chords climb on it'),
            ('waltz3', 16, 'the whole court and the whole band'),
        ],
        tail=8,
        lufs=-16.5,
        c80=7,
    )
    everyone(
        p,
        ('violins', 'cellos', 'timpani', 'violas_short', 'cellos_short', 'bass_short', 'glass'),
        ('horn', 'trombones', 'tuba', 'violas', 'violins_trem', 'trumpet', 'organ'),
        DROP_C,
        'C D Eb F G Ab Bb',
    )
    p.player('voices', 'choir', gain=5, highpass=55)
    A = 'Cm | Cm | Fm | Cm | Fm | Ab | Eb | G | Cm | Cm | G | Ab | Cm | G7 | Cm | Cm'
    A2 = 'Cm | Ab | Fm | Cm | Db | Ab | Eb | G | Cm | Eb | G | Ab | Cm | G7 | Cm | Cm'
    B = 'Ab | Db | Eb | Eb | Ab | Db | Ab | Ab | Bb | Bb | Cm | Cm | Fm | G | G | G'
    p.chords(1, 'Cm | Cm | Ab | Ab | Fm | Fm | G | G')
    p.chords(9, A)
    p.chords(25, A2)
    p.chords(41, B)
    p.chords(57, 'Cm | Fm | Cm | Ab | Fm | Ab | G | G')
    p.chords(65, A2)
    w1 = (
        'Eb5:2! D5:1 | C5:2 G4:1 | Ab4:3 | G4:2 -:1 | F4:1 G4:1 Ab4:1 | C5:2! Bb4:1 | G4:3 | G4:2 -:1 | '
        'Eb5:2! F5:1 | G5:2 Eb5:1 | D5:3 | C5:2 Ab4:1 | G4:1 Ab4:1 G4:1 | F4:2 D4:1 | C4:3 | -:3'
    )
    high = w1.replace('G4:1 Ab4:1 G4:1 | F4:2 D4:1 | C4:3', 'G5:1 Ab5:1 G5:1 | F5:2 D5:1 | C5:3')
    t1 = (
        'C5:3! | Db5:2 C5:1 | Bb4:3 | -:1 G4:1 Bb4:1 | Ab4:1 Bb4:1 C5:1 | F5:2! Db5:1 | C5:3 | -:3 | '
        'D5:2! Eb5:1 | F5:2 D5:1 | Eb5:3 | C5:2 -:1 | Ab4:2 C5:1 | B4:2 D5:1 | G5:3! | -:3'
    )
    # the lamp motif, one note a bar, as names are read out: C G Eb D
    p.tune('voices', 1, 'C3:3! | C3:2 G2:1 | Eb3:3! | Eb3:2 D3:1 | C3:3! | F3:2 C3:1 | D3:3! | B2:3', 112)
    p.tune('voices', 9, w1, 112, -24)
    p.tune('voices', 25, w1, 114, -24)
    p.tune('voices', 41, t1, 114, -24)
    p.tune('voices', 57, 'C3:3! | C3:3 | Eb3:3! | Eb3:3 | F3:3! | Ab3:3 | G3:3! | G3:2 B2:1', 118)
    p.tune('voices', 65, high, 118, -24)
    p.tune(
        'violins',
        9,
        'C5:3 | Eb5:3 | C5:3! | -:3 | C5:3 | Eb5:3 | Bb4:3 | B4:3 | C5:3 | Eb5:3! | B4:3 | Eb5:3 | C5:3 | B4:3 | C5:3 | -:3',
        88,
    )
    p.tune('violins', 25, high, 98)
    p.tune('violins', 41, t1, 100)
    p.tune('violins', 57, 'G4:3! | Ab4:3 | C5:3! | Eb5:3 | F5:3! | Ab5:3 | B5:3! | G5:2 D5:1', 104)
    p.tune('violins', 65, high, 106)
    p.tune('horn', 9, 'G3:3 | G3:3 | Ab3:3 | Eb4:2 -:1 | C4:3 | Eb4:3! | Bb3:3 | D4:2 -:1 | '
           'G3:3 | Eb4:3 | D4:3! | C4:3 | Eb4:3 | D4:3 | C4:3 | -:3', 90)
    p.tune('horn', 25, w1, 98, -12)
    p.tune('horn', 41, t1, 100, -12)
    p.tune('horn', 57, 'G3:3! | Ab3:3 | C4:3! | C4:3 | Ab3:3! | Eb4:3 | D4:3! | G4:3!', 102)
    p.tune('horn', 65, w1, 106, -12)
    low = (
        'C3:3! | Eb3:3 | F3:3 | C3:2 -:1 | F3:3! | Eb3:3 | Eb3:2 Bb2:1 | G2:2 -:1 | '
        'C3:3! | Eb3:3 | D3:3 | C3:3 | Eb3:3! | D3:2 B2:1 | C3:3 | -:3'
    )
    for b, v in ((9, 94), (25, 96), (65, 106)):
        p.tune('trombones', b, low, v)
    p.tune(
        'trombones',
        41,
        'Eb3:3! | F3:3 | G3:3 | Eb3:2 -:1 | C3:3 | Ab3:3! | Eb3:3 | -:3 | '
        'D3:3 | F3:3 | G3:3! | Eb3:2 -:1 | Ab3:3 | G3:3 | F3:3 | D3:2 -:1',
        98,
    )
    p.tune('trombones', 57, 'G3:3! | F3:3 | Eb3:3! | Ab3:3 | Ab3:3! | Ab3:3 | B3:3! | G3:3', 104)
    for b in (9, 25, 65):
        p.tune('cellos', b, low, 90)
    p.tune(
        'cellos',
        41,
        'Ab2:3 | F3:3 | G3:3 | Eb3:2 -:1 | Ab3:3! | F3:2 Ab3:1 | Eb3:3 | -:3 | '
        'Bb2:3 | D3:3 | C3:2 G3:1 | Eb3:3 | F3:3 | D3:3 | B2:2 D3:1 | G2:2 -:1',
        90,
    )
    p.tune('cellos', 57, ' | '.join(['C2:3!'] * 6 + ['G2:3!'] * 2), 98)
    p.tune('trumpet', 39, '-:1 G4:.5 G4:.5 C5:1 | Eb5:3!', 96)
    p.tune('trumpet', 53, '-:3 | -:1 G4:1 B4:1 | D5:3! | -:1 G4:.5 G4:.5 B4:1', 98)
    p.tune('trumpet', 65, high, 102)
    for b, c, _, l in p.song.changes():
        if b < 41:
            continue
        t, r = p.tones(b, 1, 'G3', 4), p.tones(b, 1, 'C2', 1)
        bass = pitch_of('C2') if 57 <= b < 63 else r[0]      # the tar: it does not move
        for x in sorted({bass, *t[:3]}):
            p.parts['organ'].note(b, 1, x, l - 0.12, velocity=90)
    p.pads.append('organ')
    p.hold(['violas'], 9, 72, 'F3', 'G4', 88)
    p.hold(['violins_trem'], 1, 24, 'G4', 'G5', 82)
    p.hold(['violins_trem'], 41, 40, 'Ab4', 'Ab5', 90)
    c = {
        'a': [(1, 0, 12), (1.5, 0, -8), (2, 2, 0), (2.5, 0, -8), (3, 3, 2), (3.5, 2, -6)],
        'b': [(1, 0, 12), (1.5, 0, -8), (2, 0, 0), (2.5, 2, -4), (3, 1, 4), (3.5, 0, -6)],
        'c': [(1, 0, 10)],
    }
    p.pluck('cellos_short', 1, c, 'c.c.c.ab ' + 'abab abab abab abab ' * 3 + 'aaaa aaaa ' + 'abab abab abab abbb', 'C2', 90, 0.35)
    p.pluck(
        'bass_short',
        1,
        {'a': [(1, 0, 8)], 'b': [(1, 0, 8), (3, 0, 0)]},
        'aaaa aabb ' + 'aaab ' * 8 + 'abab ' * 4 + 'bbbb bbbb ' + 'abab ' * 3 + 'abbb',
        'E1',
        92,
        0.5,
    )
    q = {'a': [(2, (2, 3), 0), (3, (2, 3), -6)], 'b': [(2, (2, 3), 0), (2.5, (2, 3), -6), (3, (3, 4), 2)]}
    p.pluck('violas_short', 9, q, 'aaab ' * 8 + 'abab ' * 4 + 'bbbb bbbb ' + 'abab ' * 3 + 'abb.', 'E3', 80, 0.35)
    p.tune('glass', 1, 'G5:3 | -:3 | C6:3 | -:3 | Ab5:3 | C6:3 | B5:3 | D6:3', 72)
    p.tune('glass', 57, 'G5:3 | Ab5:3 | C6:3 | Eb6:3 | -:3 | C6:3 | D6:3 | B5:3', 74)
    p.pluck(
        'timpani',
        1,
        {'a': [(1, 0, 4)], 'b': [(1, 0, 6), (3, 0, -6)], 'r': [(1, 0, 4), (2, 0, -4), (2.5, 0, -6), (3, 0, 4), (3.5, 0, 0)]},
        'a.a. a.ar ' + 'aaab aaar ' * 4 + 'abab abar ' * 2 + 'aaaa abrr ' + 'abab abar abab abrr',
        'D2',
        88,
        0.9,
    )
    d = {
        'a': [(BIG, [(1, 8)])],
        'b': [(BIG, [(1, 8), (3, -4)])],
        'x': [(BIG, [(1, 14)]), (CRASH, [(1, -8)])],
    }
    p.beat('drums', 1, d, 'x...x..b ' + 'xaaa aaab ' * 4 + 'xaab xaab ' * 2 + 'xaxa xaxb ' + 'xaab xaab xaab xabb', 88)
    g = {
        'a': [(SNARE, [(2, -10), (3, -6)])],
        'x': [(CRASH, [(1, 2)]), (SNARE, [(2, -10), (3, -6)])],
        'r': [(SNARE, [(1, -8), (1.5, -8), (2, -4), (2.5, -4), (3, 2), (3.25, -6), (3.5, 6)])],
        's': [(SUS, [(1, -2)])],
        'g': [(GONG, [(1, 0)])],
    }
    p.beat('war', 1, g, 'g.....sr ' + 'xaaa aaar ' * 4 + 'xaxa aaar xaaa xasr g.x. x.sr ' + 'xaxa xaar xaxa xarr', 90)
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 6)], 'b': [(1, 0, 6), (3, 0, -4)]},
        'aaaa aaaa ' + 'aaab ' * 8 + 'abab ' * 4 + 'aaaa aaaa ' + 'abab ' * 4,
        'F1',
        90,
        1.8,
    )
    # the band: the third beat is always struck, so no half of a bar is empty
    p.riff(
        1,
        {
            'h': 'A-......A-..', 'a': 'A-0.0.0.A-0.', 'b': 'A-0.A-0.B-0.', 'g': 'A-000000A-00', 'd': 'A-00A-00A-00',
            'r': 'A-------A---', 'q': 'A-----A-B-0.', 'e': 'A---B---C-E-',
        },
        'hhhh hhge ' + 'abab abge ' * 2 + 'agab agge ' * 2 + 'rqrq rqge rqrq rqee ' + 'dddd ddde ' + 'dada dage dada ddge',
    )
    p.drum(
        'rock',
        1,
        {
            'h': 'K X.......x... | N X.......x...',
            'a': 'K X.x.x.x.x.x. | S ........X... | R X...x...x...',
            'b': 'K X.xx..x.x.xx | S ....X...X... | R X...x...x...',
            'd': 'K x.xxx.xxx.xx | S ....X...X... | O X...x...x...',
            's': 'K X...x...x... | S ..X...X...X. | O x...x...x...',
            'f': 'K x.....x..... | S X.x.X....... | T ......X.x... | F ..........X.',
            'n': 'K x.x.x.x.x.x. | S X...X...X.X. | F ..........X.',
        },
        'hhhh hhhf ' + 'abab abaf ' * 2 + 'dbdb dbdf ' * 2 + 'sdsd sdsf sdsd ssdn ' + 'dddd dddn ' + 'dsds dsdf dsds dsdn',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...........', 'z': 'Z X...........', 'y': 'C X.......X...'},
        'x.z. x.zy ' + 'x... z..y ' * 2 + 'x.z. x.zy ' * 2 + 'xzxz x.zy xzxz xzxy ' + 'xzxz xzxy ' + 'x.z. x.zy xzxz xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (3, (0, 2, 3), 2)],
            'c': [(1, (0, 2, 3), 6), (2, (0, 2, 3), 0), (3, (1, 2, 3), 6)],
        },
        'a.a. a.bc ' + 'a... a..c ' * 2 + 'a.a. a.bc ' * 2 + 'b.b. b.cc b.b. b.cc ' + 'bbbb bbcc ' + 'a.b. a.bc b.b. b.cc',
        'C3',
        100,
        0.4,
    )
    run = {
        'a': [(1 + i / 2, t, 8 if i % 2 == 0 else -4) for i, t in enumerate((0, 2, 3, 4, 3, 2))],
        'b': [(1 + i / 2, t, 8 if i % 2 == 0 else -4) for i, t in enumerate((4, 3, 2, 3, 1, 2))],
    }
    p.pluck('violins_short', 1, run, 'bbbb bbba ' + 'bbbb bbbb ' * 2 + '.... ' * 8 + 'aaaa aaaa ' + '.... ' * 4, 'C4', 94, 0.2)
    p.tune('lead', 1, 'C5:3! | C5:2 G4:1 | Eb5:3! | Eb5:2 D5:1 | C5:3! | F5:2 C5:1 | D5:3! | B4:3!', 110)
    p.tune('lead', 25, w1, 110)
    p.tune('lead', 41, t1, 112)
    p.tune('lead', 57, 'C5:3! | C5:3 | Eb5:3! | C5:3 | F5:3! | Ab5:3 | G5:3! | D5:2 B4:1', 112)
    p.tune('lead', 65, high, 114)
    p.sing('choir', 1, 'a.a. a.ab ' + 'aaaa aaab ' * 2 + 'aaab ' * 4 + 'abab ' * 4 + 'bbbb bbbb ' + 'abab abab abab abbb')
    p.drum(
        'rock2',
        1,
        {
            'a': 'K .x.x.x.x.x.x | N X.......X...',
            'b': 'K .x.x.x.x.x.x | N X.......X... | F ........X.X.',
            'c': 'F X...X...X.x. | T ....x...x...',
        },
        'cccc cccc ' + 'aaab aaac ' * 6 + 'cccc cccc ' + 'aaab ' * 4,
        98,
    )
    p.save(
        style='game/battle',
        whole=(
            'A whale wears the sun like a saffron vest. The king, tall as a giraffe on his footstool, reads the names of '
            'the court from parchment while tar comes up through the floor as through a colander and nobody scoops it '
            'out; a sack flaps, a koala holds on to the last mast.'
        ),
        gives=[
            ('sounds', 'the tune belongs to the voices, low, one name after another', 'voices'),
            ('harmony', 'a low C that will not move while the chords climb on it', 'tar'),
            ('melody', 'the last turn of the tune lies an octave higher, out of reach of the water', 'waltz3'),
        ],
    )
