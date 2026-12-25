"""The Lampwright soundtrack, written out. python score.py [piece ...] writes a song.json for each piece.

One figure runs through everything, the lamp motif: a fall of a fourth, a leap of a sixth, a step back down (D A F E).
The solo cello has it in the Lamphouse. The fiddle bends it into a jig in the wood, the hill stamps it in seven,
the deep slows it to an oar stroke, defeat leaves it unfinished, and victory turns it to the major.
Layer `base` always sounds; `fight` enters with the fight, or for a boss when half its life is gone."""
import sys
from kit import *


@piece


def hub():
    p = Piece(
        'hub',
        'The Lamp Stays Lit',
        52,
        [
            [0, 74], [9, 70], [12, 75], [57, 73], [59, 66], [60, 74], [82, 70], [84, 77], [104, 72], [108, 74],
            [129, 71], [132, 75], [150, 68], [156, 74],
        ],
        (3, 4),
        [
            ('open', 4, 'harp alone, finding the figure'),
            ('cello', 16, 'the tune, solo cello'),
            ('flute', 8, 'alto flute, in the major'),
            ('braid', 16, 'cello and flute wind round each other'),
            ('embers', 8, 'it breaks off'),
        ],
        tail=7,
        lufs=-21,
        c80=8,
    )
    for a in ('cello', 'alto_flute', 'harp', 'viola', 'bass_pizz', 'chimes'):
        p.player(a)
    tune = 'Dm | Bb | C | Am | Dm | F | C | Am | Dm | Bb | Gm | Am | Bb | C | Dm | Dm'
    p.chords(1, 'Dm | Dm | Bb | Am')
    p.chords(5, tune)
    p.chords(21, 'F | F | Gm | C | F | Dm | Am | A')
    p.chords(29, tune)
    p.chords(45, 'Bb | F | Gm | Dm | Bb | C | Dm | Dm')
    p.tune('harp', 1, 'D4:2 A3:1 | F4:3 | -:1 D4:1 F4:1 | E4:3', 58)
    p.tune(
        'cello',
        5,
        'D3:2 A2:1 | F3:2! E3:1 | D3:1.5 E3:.5 C3:1 | A2:2.5 -:.5 | '
        'D3:2 A2:1 | F3:2 G3:1 | E3:1.5 D3:.5 C3:1 | E3:2.5 -:.5',
        70,
        0,
    )
    p.tune(
        'cello',
        13,
        'D3:2 A2:1 | F3:2 E3:1 | G3:2 F3:1 | A3:2! E3:1 | F3:1.5 E3:.5 D3:1 | C3:2 E3:1, | D3:3 | -:3',
        78,
    )
    p.tune(
        'alto_flute',
        21,
        'F4:1 G4:1 A4:1 | C5:2! A4:1 | G4:1.5 F4:.5 D4:1 | C4:2.5 -:.5 | '
        'F4:1 G4:1 A4:1 | D5:2! C5:1 | A4:1.5 G4:.5 E4:1 | A4:2.5 -:.5',
        72,
    )
    p.tune('cello', 21, '-:3 | F3:3 | -:1 D3:2 | E3:3 | -:3 | F3:2 A3:1 | C4:3 | C#4:2 -:1', 58)
    p.tune(
        'alto_flute',
        29,
        'A4:3 | -:1 D5:1 C5:1 | G4:3 | -:2 E4:1 | '
        'A4:2 D4:1 | C5:3 | -:1.5 G4:.5 E4:1 | C5:2 B4:1, | '
        'A4:2 D5:1 | D5:1 F5:2! | D5:1.5 C5:.5 Bb4:1 | E5:2 C5:1 | '
        'D5:3 | E5:1 C5:1 G4:1 | A4:3 | -:3',
        64,
    )
    p.tune(
        'cello',
        29,
        'D3:2 A2:1 | F3:2! E3:1 | D3:1.5 E3:.5 C3:1 | A2:2.5 -:.5 | '
        'D3:2 A2:1 | F3:2 G3:1 | E3:1.5 D3:.5 C3:1 | E3:3 | '
        'D3:2 A2:1 | F3:2 D3:1 | G3:2 F3:1 | A3:2! E3:1 | '
        'F3:1.5 E3:.5 D3:1 | C3:2 E3:1 | D3:3 | -:3',
        74,
    )
    p.tune('cello', 45, '-:3 | -:3 | -:3 | D3:2, A2:1 | F3:2, -:1 | -:3 | D3:2, A2:1, | -:3', 56)
    fig = {
        'a': [(1, 0, 4), (2.5, 4, -6), (3, 5, -4)],
        'b': [(1, 0, 4), (2, 4, -5), (2.5, 5, -7), (3, 6, -3)],
        'c': [(1, 0, 2)],
        'd': [(1, (0, 2, 4, 5), 2)],
        'e': [(1, 0, 3), (2, 5, -6)],
        'f': [(1.5, 3, -6), (2, 4, -5), (2.5, 5, -6), (3, 6, 0)],
    }
    p.pluck('harp', 5, fig, 'c.ce ca.d c.ae bacc', 'D2', 50)
    p.pluck('harp', 21, fig, 'bfae bfd.', 'D2', 56)
    p.pluck('harp', 29, fig, 'abeb afbd bfbd fbdc', 'D2', 55)
    p.pluck('harp', 45, fig, 'dce. cf..', 'D2', 50)
    p.tune('harp', 51, '-:3 | D5:3,', 46)
    p.hold(['viola'], 13, 8, 'A3', 'F4', 44)
    p.hold(['viola'], 33, 12, 'A3', 'G4', 46)
    p.pluck('bass_pizz', 13, {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (3, 1, -10)]}, 'a.a. aaa.', 'E1', 60, 2.4)
    p.pluck(
        'bass_pizz',
        21,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (3, 2, -10)]},
        'aaba aab. aab. aaaa ababa aa.',
        'E1',
        62,
        2.4,
    )
    p.tune('chimes', 4, '-:2 A5:1', 40)
    p.tune('chimes', 20, '-:1 D6:2', 38)
    p.tune('chimes', 44, '-:1 A5:1 D6:1', 40)
    p.tune('chimes', 50, 'E6:3', 34)
    p.save(
        style='game/town',
        whole=(
            'Someone has patched an old lamp with a braid of cloth and it burns in a cracked, homely room far from '
            'any airport; two threads cross and hold.'
        ),
        gives=[
            ('form', 'two voices cross like a braid, then the tune flakes away', 'braid, embers'),
            ('sounds', 'one cello, one flute, one harp: a room, not a hall', 'all'),
            ('rhythm', 'the accompaniment leaves whole bars empty', 'harp'),
        ],
    )


@piece


def wood():
    p = Piece(
        'wood',
        'Under the Drowned Trees',
        56,
        152,
        (6, 8),
        [
            ('path', 8, 'the vamp'),
            ('jig', 8, 'fiddle tune'),
            ('jig2', 8, 'again, recorder above'),
            ('ford', 8, 'second strain'),
            ('hollow', 8, 'fiddle rests, cello calls'),
            ('jig3', 8, 'the tune, violas under it'),
            ('ford2', 8, 'second strain, everyone'),
        ],
        lufs=-17,
        c80=11,
    )
    for a in ('harp', 'low_recorder', 'viola', 'bass_pizz'):
        p.player(a)
    p.player('drum', 'hand', gain=-5)
    p.player('drips', 'mbira', gain=-3)
    for a, g in (
        ('fiddle', 1.5),
        ('strum', 0),
        ('cellos_short', 3),
        ('violas_short', 2),
        ('recorder', 2),
        ('cello', 3),
    ):
        p.player(a, layer='fight', gain=g)
    p.player('frame', 'hand', 'fight', 1, 0.08)
    p.player('dar', 'hand', 'fight', -4, -0.3)
    p.player('low', 'bass', 'fight', -1)
    p.player('horn', layer='fight', gain=2)
    p.player('rock', layer='fight')
    p.player('war', 'kit', 'fight', 2)
    p.player('stabs', layer='fight')
    p.player('violins_short', layer='fight', gain=1)
    p.band('fight', E_STD, 'A B C D E F G', lead='fight')
    A, B = 'Am | G | F | Em | Am | Am | G | Am', 'C | G | C | Em | F | G | E | Am'
    p.chords(1, 'Am | Am | G | Am | F | Am | Em | Em')
    p.chords(9, A)
    p.chords(17, A)
    p.chords(25, B)
    p.chords(33, 'F | F | Am | Am | G | G | Em | E')
    p.chords(41, A)
    p.chords(49, B)
    # base: a path through water, the drum hiccups once every few bars
    f = {
        'a': [(1, 0, 6), (1.5, 2, -6), (2, 3, -4), (2.5, 2, 0), (3.5, 3, -5)],
        'b': [(1, 0, 5), (2, 3, -3), (2.5, 4, 0), (3, 3, -7)],
        'c': [(1, 0, 4), (2.5, 3, -3)],
        'd': [(1, 0, 5), (1.5, 2, -7), (2, 3, -5), (2.5, 4, 1), (3, 5, -4), (3.5, 4, -8)],
        'e': [(1, (0, 2, 3), 4)],
    }
    p.pluck('harp', 1, f, 'acac bcde acbd acbe adbc bdae cbad cbde ece. cbd. acbd badc dbad cbde', 'E2', 58)
    p.tune('low_recorder', 9, '-:3 | -:3 | A4:3 | G4:3 | -:3 | E4:3 | D4:1.5 B3:1.5 | A3:2.5 -:.5', 66)
    p.tune('low_recorder', 17, '-:3 | -:3 | C4:3 | B3:1.5 E4:1.5 | A4:3 | -:3 | B3:3 | A3:2.5 -:.5', 66)
    p.tune('low_recorder', 25, 'E4:3 | D4:3 | G4:3 | -:3 | A4:3 | G4:1.5 B3:1.5 | E4:2 D4:1 | C4:2.5 -:.5', 68)
    p.tune('low_recorder', 41, '-:3 | -:3 | A4:3 | G4:3 | E4:3 | -:3 | D4:3 | A3:2.5 -:.5', 66)
    p.tune('low_recorder', 49, 'G4:3 | D4:3 | E4:3 | -:3 | A4:3 | B3:3 | D4:1.5 G#3:1.5 | A3:2.5 -:.5', 68)
    p.hold(['viola'], 1, 56, 'E3', 'C4', 46)
    p.pluck(
        'bass_pizz',
        1,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (2.5, 2, -8)], 'c': [(1, 0, 0), (3.5, 0, -14)]},
        'a.a. a.b. abab aba. abca bab. aabc abab a.a. a.a. abca bab. abcb abab',
        'E1',
        66,
        1.3,
    )
    d = {
        'a': [(FRAME, [(1, 0)]), (SMALL_M, [(2.5, -18)])],
        'b': [(FRAME, [(1, -4)]), (SMALL_M, [(2, -24), (2.5, -14), (3.5, -26)])],
        'h': [(FRAME, [(1, -4), (3.5, -8)])],
        's': [(SLIT_L, [(2.5, -22)]), (FRAME, [(1, -8)])],
    }
    p.beat('drum', 1, d, '..a. a.as abah babh abas babh absa bhab a.s. a.h. abah basb abab hbab', 62)
    p.tune('drips', 2, '-:1.5 E5:1.5 | -:3 | A5:.5 E5:2.5 | -:3 | -:2 C5:1 | -:3', 44)
    p.tune('drips', 33, 'A4:.5 C5:.5 F5:2 | -:3 | -:1.5 E5:.5 A5:1 | -:3 | G5:1 D5:2 | -:3 | -:.5 B4:.5 E5:2 | -:3', 48)
    # fight
    jig = (
        'A4:1! E4:.5 C5:1 B4:.5 | A4:1 B4:.5 G4:1.5! | A4:.5 B4:.5 C5:.5 D5:1! C5:.5 | B4:1 G4:.5 E4:1.5 | '
        'A4:1! E4:.5 C5:1 B4:.5 | A4:1 C5:.5 E5:1.5! | D5:.5 C5:.5 B4:.5 G4:1! B4:.5 | A4:2.5 -:.5'
    )
    ford = (
        'E5:1.5! D5:.5 C5:1 | D5:1 B4:.5 G4:1.5 | C5:1 D5:.5 E5:1! G5:.5 | E5:2.5 -:.5 | '
        'F5:1! E5:.5 D5:1 C5:.5 | B4:1 C5:.5 D5:1.5! | C5:.5 B4:.5 A4:.5 G#4:1! B4:.5 | A4:2.5 -:.5'
    )
    p.tune('fiddle', 9, jig, 84)
    p.tune(
        'fiddle',
        17,
        jig.replace('A4:1 B4:.5 G4:1.5!', 'A4:1 G4:.5 D5:1.5!').replace(
            'B4:1 G4:.5 E4:1.5',
            'B4:.5 C5:.5 B4:.5 G4:.5 E4:1',
        ),
        88,
    )
    p.tune('fiddle', 25, ford, 90)
    p.tune('fiddle', 41, jig, 88)
    p.tune(
        'fiddle',
        49,
        ford.replace('C5:1 D5:.5 E5:1! G5:.5 | E5:2.5 -:.5', 'C5:1 E5:.5 G5:1! A5:.5 | B5:2.5! -:.5'),
        95,
    )
    p.tune('fiddle', 6, '-:2.5 E4:.5 | A4:1! E4:.5 C5:1.5 | -:1.5 B4:.5 G4:.5 E4:.5', 74)
    p.tune('recorder', 17, 'C5:3 | -:3 | A5:1.5 -:1.5 | G5:3 | C5:3 | -:3 | B4:1.5 D5:1.5 | C5:2.5 -:.5', 70)
    p.tune('recorder', 49, 'G5:3 | D5:3 | E5:1.5 G5:1.5 | G5:3 | A5:3 | D5:3 | E5:3 | C5:2.5 -:.5', 72)
    p.tune(
        'cello',
        33,
        'F3:1.5 C3:1.5 | A3:2! G3:1 | E3:3 | -:1.5 C3:.5 D3:.5 E3:.5 | '
        'G3:1.5 D3:1.5 | B3:2! A3:1 | G3:1.5 F#3:.5 E3:1 | G#3:2.5 -:.5',
        84,
    )
    p.tune(
        'cello',
        49,
        'C3:1.5 G3:1.5 | B3:1.5 G3:1.5 | C4:3 | B3:3 | A3:1.5 C4:1.5 | D4:1.5 B3:1.5 | B3:1.5 E3:1.5 | A3:2.5 -:.5',
        78,
    )
    s = {
        'a': [(1, (0, 2, 3), 6), (2, (2, 3), -12), (2.5, (2, 3, 4), 2), (3.5, (2, 3), -10)],
        'b': [(1, (0, 2, 3), 4), (1.5, (2, 3), -14), (2.5, (2, 3, 4), 4)],
        'c': [(1, (0, 2, 3, 4), 8)],
        'd': [(1, (0, 2, 3), 4), (2, (2, 3), -10), (2.5, (3, 4), 0), (3, (2, 3), -12), (3.5, (3, 4), -4)],
    }
    p.pluck('strum', 1, s, 'cbab abdb abad abdc abdb adbc dbad babc c.b. c.b. adbd abdb dada dbac', 'C3', 66, 0.8)
    o = {
        'a': [(1, 0, 8), (1.5, 0, -14), (2, 2, -8), (2.5, 0, 4), (3, 0, -14), (3.5, 2, -8)],
        'b': [(1, 0, 8), (2, 2, -10), (2.5, 3, 4), (3.5, 2, -10)],
        'c': [(1, 0, 8), (2.5, 0, 2)],
    }
    p.pluck(
        'cellos_short',
        1,
        o,
        'cccc cbcb abab abac abab abab babc aabb cccc cccc abab aabc abab aabb',
        'C2',
        74,
        0.45,
    )
    v = {
        'a': [(1.5, (0, 1), -6), (2, (0, 1), -2), (3, (0, 1), -6), (3.5, (0, 1), 0)],
        'b': [(1.5, (1, 2), -4), (3, (1, 2), -4)],
    }
    p.pluck('violas_short', 25, v, 'bbab bbab .... .... baba baab abab aaab', 'E3', 68, 0.4)
    p.tune('horn', 41, 'A3:3 | G3:3 | F3:1.5 A3:1.5 | G3:3 | A3:3 | E3:3 | G3:3 | E3:2.5 -:.5', 62)
    p.tune('horn', 49, 'E3:1.5 G3:1.5 | D4:3! | C4:1.5 E4:1.5 | B3:3 | C4:3 | D4:3 | E4:1.5 D4:1.5 | C4:2.5 -:.5', 78)
    p.pluck(
        'low',
        1,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 2), (2.5, 2, -4)]},
        'a.a. abab bbab bbab bbab bbab bbab bbbb a.a. a.ab bbab bbab bbbb bbbb',
        'E1',
        74,
        1.4,
    )
    k = {
        'a': [(FRAME, [(1, 6), (2.5, 0)]), (SMALL, [(2, -20), (3.5, -16)])],
        'b': [(FRAME, [(1, 8), (2.5, 2), (3.5, -8)]), (SMALL, [(1.5, -24), (2, -18)])],
        'c': [(FRAME, [(1, 6)]), (SMALL, [(2.5, -12)])],
        'h': [(FRAME, [(1, 8), (2, 0), (3.5, 6)]), (CLAP, [(2, -14)])],
        'f': [(FRAME, [(1, 8), (1.5, -6), (2, 0), (2.5, 4), (3, 2), (3.5, 10)])],
    }
    p.beat('frame', 1, k, 'ccca cacb abab abah abab abaf babh babf c.c. c.cf abab abah bbab babf', 86)
    q = {
        'a': [(TEK, [(2, -6), (3.5, -10)]), (DUM, [(1, 0)])],
        'b': [(TEK, [(1.5, -16), (2, -4), (3, -16), (3.5, -6)]), (DUM, [(1, 0), (2.5, -4)])],
        'c': [(SHAKE, [(1, -10), (2, -18), (2.5, -8), (3.5, -18)])],
    }
    p.beat('dar', 5, q, 'cccc cacb cbab abab babb abcc .... .... cbab abab bbab bbbb', 74)
    # the band: a gallop under the jig, never more than a bar without a blow
    p.riff(
        1,
        {
            'a': 'A-0.0.0.000.', 'b': 'A-0.0.A-0.0.', 'c': 'A---0.A-B-0.', 'g': '0.000.0.000.', 'r': 'A-----A-----',
            'e': 'A---A---B-C-', 'h': 'A-00....A-0.', 'i': 'A---..0.A-B-',
        },
        'abab abae gaga gabe acac acae rere rcbe hihi hibe rbrb rbre rere rbee',
    )
    p.drum(
        'rock',
        1,
        {
            'a': 'K x..xx...x.xx | S ......X..... | R X.x.x.X.x.x.',
            'b': 'K x.x.x...x.x. | S ......X....o | H X.x.x.X.x.x.',
            'd': 'K xxxxxx.xxxxx | S ......X..... | R X.x.x.X.x.x.',
            's': 'K X...x...x... | S ..X...X...X. | O x...x...x...',
            'h': 'K X.xx....x.x. | S ......X..... | N X.....x.....',
            'i': 'K X...x.x..... | S ......X...x. | N X.....x.....',
            'f': 'K x.....x..... | S X.xxX....... | T ......X.x... | F ..........X.',
            'g': 'K x.x.x.x.x.x. | S X..x..X.x.X. | F ..........X.',
        },
        'abab abdf bbab baaf daba dadf ddsd ddsf hihi hidg dadd dadf dsds dsdf',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...........', 'z': 'Z X...........', 'y': 'C X..... | Z .....X'},
        'x... z... x... z..z x... z..y x.z. x.zy x.z. x..y x.z. x.zy xzxz xzxy',
        108,
    )
    p.beat(
        'war',
        1,
        {'a': [(BIG, [(1, 10), (2.5, 2)])], 'b': [(BIG, [(1, 10), (2.5, 2), (3, -2), (3.5, 4)])]},
        'aaab aaab aaab aaab aaab aaab aaab aaab abab abab aaab aaab abab abbb',
        104,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 0)],
            'c': [(1, (0, 2, 3), 6), (3, (1, 2, 3), 0), (3.5, (0, 2, 3), 8)],
        },
        'a..c a.bc ...c ...c a..c a.bc a.a. a.bc b.b. b.bc a..c a.bc b.b. b.cc',
        'A2',
        100,
        0.45,
    )
    run = {
        'a': [
            (1 + i / 4, t, 8 if i % 6 == 0 else -6 if i % 2 else 0)
            for i, t in enumerate((0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3))
        ],
        'b': [(1 + i / 2, t, 6 if i % 3 == 0 else -4) for i, t in enumerate((3, 2, 1, 4, 2, 1))],
    }
    p.pluck(
        'violins_short',
        1,
        run,
        'bbbb bbba .... .... bbba bbba aaaa aaaa .... aaaa bbbb bbba aaaa aaaa',
        'A4',
        92,
        0.22,
    )
    p.tune(
        'lead',
        1,
        'A3:3 | -:1.5 C4:.5 B3:.5 G3:.5 | B3:1.5! G3:1.5 | A3:3 | '
        'C4:1.5! A3:1.5 | C4:.5 B3:.5 A3:.5 E3:1.5 | G3:3 | B3:1.5 G#3:1.5',
        104,
    )
    p.tune(
        'lead',
        33,
        'F4:1.5! C4:1.5 | A4:3 | C5:1.5! A4:1.5 | E4:3 | D5:1.5! B4:1.5 | G4:1 A4:.5 B4:1.5 | E5:3! | G#4:1.5 B4:1.5',
        108,
    )
    p.tune('lead', 49, ford, 110, -12)
    p.save(
        style='folk/celtic',
        whole=(
            'A locomotive lies in the silt with a tree through its boiler; it hiccups when the water moves, and '
            'somebody is still dancing on the touchdown of the old line.'
        ),
        gives=[
            ('rhythm', 'the drum misses and catches itself, a hiccup', 'drum h bars'),
            ('form', 'a two-strain dance tune that keeps being interrupted by the hollow', 'hollow'),
            ('sounds', 'plucked metal drips', 'drips'),
        ],
    )


@piece


def brass():
    p = Piece(
        'brass',
        'Names in the Slag',
        36,
        118,
        (4, 4),
        [
            ('gate', 4, 'the works turning over'),
            ('march', 8, 'the tune, low'),
            ('march2', 8, 'answered'),
            ('cool', 4, 'the hammers stop'),
            ('hymn', 8, 'second strain, high'),
            ('gate2', 4, 'back to the works'),
        ],
        lufs=-17,
        c80=10,
    )
    p.player('bass_clar')
    p.player('mbira', gain=1)
    p.player('chimes', gain=1)
    p.player('low', 'bass', gain=-3)
    p.player('zither')
    p.player('far', 'metal', gain=-9, pan=-0.5, reverb_db=-8)
    for a, g in (
        ('cellos_short', 3),
        ('bass_short', 0),
        ('bassoon', 0),
        ('violins', 4),
        ('trombones', 4),
        ('violas', 1),
    ):
        p.player(a, layer='fight', gain=g)
    p.player('forge', 'metal', 'fight', 2)
    p.player('drums', 'kit', 'fight', 2)
    p.player('timpani', layer='fight', gain=0)
    p.player('horn', layer='fight', gain=3)
    p.player('rock', layer='fight')
    p.player('stabs', layer='fight')
    p.player('violins_short', layer='fight', gain=1)
    p.player('choir', layer='fight')
    p.band('fight', DROP_D, 'D Eb F G A Bb C', lead='fight')
    A, B = 'Dm | Bb | Gm | Cm | Dm | Gm | Cm | Dm', 'Dm | F | Gm | Cm7 | Bb | Gm | F7 | Dm'
    p.chords(1, 'Dm | Dm | Cm | Dm')
    p.chords(5, A)
    p.chords(13, A)
    p.chords(21, 'Eb | Eb | Dm | Dm')
    p.chords(25, B)
    p.chords(33, 'Dm | Cm | Eb | Dm')
    # base: clockwork that has lost teeth
    m = {
        'a': [(1, 0, 6), (1.75, 2, -8), (2.5, 3, 0), (4, 2, -6)],
        'b': [(1, 0, 4), (2.25, 3, -4), (3, 4, 2), (3.75, 3, -10), (4.5, 2, -8)],
        'c': [(1.5, 2, -4), (2.5, 3, 0)],
        'd': [(1, 0, 4), (1.75, 2, -8), (2.5, 3, 0), (3.25, 4, -4), (4, 5, 2)],
        'e': [(1, 0, 2)],
    }
    p.pluck('mbira', 1, m, 'abce abca dbec abdc bcea e.c. abdb cbde abce', 'A2', 60)
    p.tune(
        'bass_clar',
        5,
        'D3:3 Eb3:1 | F3:2.5 -:1.5 | -:4 | G3:1.5 Eb3:.5 C3:2 | D3:3 -:1 | -:2 Bb2:2 | C3:1.5 Eb3:.5 G3:2 | D3:3.5 -:.5',
        70,
    )
    p.tune(
        'bass_clar',
        13,
        '-:4 | F3:3 D3:1 | G3:3.5 -:.5 | -:2 Eb3:1 C3:1 | A2:3 -:1 | Bb2:1 D3:1 G3:2 | Eb3:2 C3:2 | D3:3.5 -:.5',
        70,
    )
    p.tune('bass_clar', 21, '-:1 Eb3:1 G3:1 Bb3:1 | A3:1.5 G3:.5 Eb3:2 | D3:4 | -:4', 74)
    p.tune(
        'bass_clar',
        25,
        'A3:4 | F3:3 -:1 | -:1 G3:1 Bb3:2 | Eb3:3 -:1 | D3:4 | -:1 Bb3:1 G3:2 | A3:2 Eb3:2 | D3:3 -:1',
        70,
    )
    z = {
        'a': [(1, (0, 2, 3, 4), 2)],
        'b': [(2, 3, 0), (2.5, 4, -6), (3, 3, -4)],
        'c': [(4, 4, -4), (4.5, 5, 0)],
        'd': [(3, (3, 4, 5), 0)],
    }
    p.pluck('zither', 1, z, '..b. a..c .b.d a.c. ..bd a.b. a.d. a.cb a..d', 'D3', 56)
    p.pluck('low', 1, {'a': [(1, 0, 0)]}, 'a.a. aaaa aaaa a.a. aaaa a.a.', 'E1', 56, 3.8)
    p.tune('chimes', 3, '-:2 G5:2 | -:4 | -:4 | -:3 F5:1', 42)
    p.tune('chimes', 21, 'Eb5:4 | Bb5:2 A5:2 | -:4 | D6:4', 46)
    p.tune('chimes', 35, 'G5:4 | -:2 D5:2', 42)
    p.beat(
        'far',
        1,
        {'a': [(ANVIL, [(3, 0)])], 'b': [(ANVIL, [(2.5, -4), (3, -14)])], 'c': [(BRAKE, [(4, -8)])]},
        'a.b. ..a. b..c .a.. b.a. .... ..c. a..b a.b.',
        56,
    )
    # fight
    o = {
        'a': [(1, 0, 10), (1.5, 0, -14), (2, 0, -10), (2.5, 0, 6), (3, 0, -14), (3.5, 0, -10), (4, 1, 4), (4.5, 0, -12)],
        'b': [(1, 0, 10), (1.5, 0, -14), (2.5, 0, 6), (3, 0, -14), (4, 2, 4), (4.5, 1, -6)],
        'c': [(1, 0, 10), (2.5, 0, 6), (4, 0, 2)],
        'd': [(1, 0, 10), (1.5, 0, -12), (1.75, 0, -16), (2.5, 0, 8), (3, 1, -6), (3.5, 2, -4), (4, 3, 4), (4.5, 2, -8)],
    }
    p.pluck('cellos_short', 1, o, 'ccab abab abad abab abdd c.c. aabd aabd cbab', 'C2', 80, 0.45)
    p.pluck(
        'bass_short',
        1,
        {'c': [(1, 0, 6), (2.5, 0, 2), (4, 0, 0)], 'd': [(1, 0, 6), (2.5, 0, 0), (4, 0, 0), (4.5, 2, -6)]},
        'cccc cdcd ccdd cdcd cddd .... cdcd cddd cccd',
        'E1',
        80,
        0.5,
    )
    p.pluck(
        'bassoon',
        5,
        {'a': [(1.5, 3, 0), (3, 3, -6)], 'b': [(1.5, 3, 0), (2, 3, -8), (3.5, 4, 0)]},
        'abab aabb babb abab',
        'D2',
        70,
        0.4,
    )
    march = 'D3:3! Eb3:1 | F3:1.5 Eb3:.5 D3:2 | G3:3! F3:1 | Eb3:1.5 D3:.5 C3:2 | D3:2 A3:2! | Bb3:1.5! A3:.5 G3:2 | F3:1 Eb3:1 C3:1 Eb3:1 | D3:3 -:1'.replace(
        'F3:1 Eb3:1 C3:1 Eb3:1',
        'G3:1 Eb3:1 C3:1 Eb3:1',
    )
    p.tune('trombones', 5, march, 82)
    p.tune('trombones', 13, march.replace('D3:3! Eb3:1', 'D3:2 A2:1 Eb3:1'), 88)
    p.tune(
        'violins',
        13,
        'A4:4 | -:2 Bb4:1 A4:1 | G4:4 | -:2 G4:1 Eb4:1 | A4:4 | -:1 D5:1 Bb4:2 | C5:2 G4:2 | A4:3 -:1',
        76,
    )
    hymn = (
        'A4:3! Bb4:1 | A4:1 G4:1 F4:2 | G4:3! A4:1 | Bb4:2 C5:2 | '
        'D5:3! C5:1 | Bb4:1.5 A4:.5 G4:2 | A4:2! Eb4:2 | D4:3 -:1'
    )
    p.tune('violins', 25, hymn, 92)
    p.tune('horn', 25, hymn, 84, -12)
    p.tune('trombones', 25, 'D3:4 | C3:4 | Bb2:4 | Bb2:2 G2:2 | F3:4 | D3:4 | C3:2 Eb3:2 | D3:3 -:1', 78)
    p.tune('horn', 33, 'D4:1.5! A3:2.5 | -:4 | G3:1.5 Bb3:2.5! | A3:3 -:1', 82)
    p.hold(['violas'], 5, 16, 'D3', 'D4', 62)
    p.hold(['violas'], 25, 12, 'D3', 'F4', 68)
    f = {
        'a': [(BRAKE, [(2, 0), (4, 4)]), (ANVIL, [(4, -10)])],
        'b': [(BRAKE, [(2, 0), (3.5, -12), (4, 4)])],
        'c': [(ANVIL, [(4, 0)])],
        'd': [(BRAKE, [(1.5, -14), (2, 2), (3, -12), (3.5, -6), (4, 6), (4.5, -8)])],
        'g': [(TEK, [(1.75, -20), (2.75, -20), (3.25, -14)]), (BRAKE, [(4, 0)])],
    }
    p.beat('forge', 1, f, 'ccgb gagb abab abad gbad c... abab babd acgb', 78)
    d = {
        'a': [(BIG, [(1, 8), (2.5, 0)])],
        'b': [(BIG, [(1, 8), (2.5, 0), (4.5, -8)])],
        'c': [(BIG, [(1, 10)])],
        's': [(BIG, [(1, 8), (2.5, 2)]), (SNARE, [(3, -14), (4, -4), (4.25, -26), (4.5, -18)])],
        'f': [
            (BIG, [(1, 8), (2, 0), (3, 4)]),
            (SNARE, [(3, -12), (3.5, -8), (3.75, -16), (4, 0), (4.25, -10), (4.5, -4), (4.75, 0)]),
        ],
        'x': [(BIG, [(1, 14)]), (CRASH, [(1, -6)])],
    }
    p.beat('drums', 1, d, 'ccab xbab xsas asaf xsss ....'.replace(' ....', '') + ' c..f xsas ssaf xbaf', 88)
    p.pluck(
        'timpani',
        5,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (4, 0, -8), (4.5, 0, -4)], 'c': [(1, 0, 0), (2.5, 0, -10)]},
        'acab acab acab accb .... acab accb acab',
        'D2',
        80,
        1.5,
    )
    # the band: a thrash beat twice as fast as the clockwork above it
    p.riff(
        1,
        {
            'a': '0.00A-0.00C-B-0.', 'b': 'A-0.0.A-0.0.A-B-', 'c': '0.0.0.00B---A---', 'r': 'A-------A---B---',
            't': 'A-00A-00A-00B-C-', 'h': 'A---..0.0.A-..B-', 'g': '0.000.000.000.00', 'e': 'A-A-A-A-B-B-C-C-',
        },
        'gaga abac abtc abab abte hchc rtrt rtte gaae',
    )
    p.drum(
        'rock',
        1,
        {
            'g': 'K x.xx..x.x.xx..x. | S ....X.......X... | H X.x.x.x.X.x.x.x.',
            's': 'K X...x...x...x.x. | S ..X...X...X...X. | R X.x.x.x.X.x.x.x.',
            'd': 'K xxxxxxxxxxxxxxxx | S ....X.......X... | R X...x...X...x...',
            'k': 'K x..x..x..x..x.x. | S ....X.......X..o | O X...x...X...x...',
            'h': 'K X.....x.x...x.x. | S ........X....... | N X...x...X...x...',
            'f': 'K x...x...x...x... | S X.xxX.xx........ | T ........X.xx.... | F ............X.xx',
            'n': 'K x.x.x.x.x.x.x.x. | S X..x..X..x..X.X. | F ..............X.',
        },
        'kgkf gsgs gsgf ssgs ssdf hhhn dsds dsdf ssdn',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...............', 'z': 'Z X...............', 'y': 'C X....... | Z ......X.'},
        'x..y x.z. x..y x.z. x.zy x.x. xzxz xzxy x.zy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 0)],
            'b': [(1, (0, 2, 3), 6), (1.75, (0, 2, 3), -4), (2.5, (0, 2, 3), 2), (4, (1, 2, 3), 8)],
            'c': [(4, (0, 2, 3), 2), (4.5, (0, 2, 3), 8)],
        },
        'abab a..c a..b c.a. c.ab a.ab a.a. a.bb abab',
        'D3',
        100,
        0.4,
    )
    run = {
        'a': [
            (1 + i / 4, t, 8 if i % 4 == 0 else -6 if i % 2 else 0)
            for i, t in enumerate((0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 4, 3, 2))
        ],
        'b': [(1 + i / 2, t, 6 if i % 4 == 0 else -4) for i, t in enumerate((3, 0, 2, 0, 4, 0, 2, 1))],
    }
    p.pluck('violins_short', 1, run, 'bbbb bbba bbba .... .... aaaa .... .... aaaa', 'D4', 92, 0.22)
    p.pluck('violins_short', 13, run, 'abab aaaa', 'D4', 90, 0.22)
    p.sing('choir', 1, 'aaaa .... .... aaaa aaaa aaaa aaaa aaaa aaaa')
    p.tune('lead', 1, 'D4:3! Eb4:1 | F4:1.5 Eb4:.5 D4:2 | G4:2! Eb4:1 C4:1 | A4:3! -:1', 106)
    p.tune('lead', 13, march, 106, 12)
    p.tune('lead', 21, 'Eb4:1.5! G4:.5 Bb4:2 | A4:1 G4:1 Eb4:2 | D4:1 F4:1 A4:2! | D5:3 -:1', 108)
    p.tune('lead', 25, hymn, 108)
    p.tune('lead', 33, 'D4:1.5! A3:.5 F4:2 | Eb4:1 C4:1 G4:2! | Bb4:1.5 G4:.5 Eb4:2 | D4:3 -:1', 108)
    p.save(
        style='game/dungeon',
        whole=(
            'A boiler in a quarry still whirrs; someone on the porch writes postcards to the dead and folds them '
            'into a basket, and the machine reads each name out by hammer.'
        ),
        gives=[
            ('rhythm', 'a clock with missing teeth over three hammer blows', 'mbira, forge'),
            ('melody', 'the tune is spoken low, one name at a time', 'bass clarinet, trombone'),
            ('mix', 'one anvil a long way off', 'far'),
        ],
    )


@piece


def abyss():
    p = Piece(
        'abyss',
        'What the Water Kept',
        28,
        110,
        (5, 4),
        [
            ('drift', 4, 'harp and glass'),
            ('call', 8, 'the tune, slowly'),
            ('swell', 8, 'second strain rises'),
            ('hull', 8, 'over the wreck'),
        ],
        tail=8,
        lufs=-17,
        c80=6,
    )
    p.player('glass')
    p.player('bass_flute')
    p.player('chimes', gain=1)
    p.player('low', 'bass', gain=-1)
    p.player('harp', gain=-1)
    p.player('viola', gain=1)
    for a, g in (
        ('cellos_short', 3), ('cellos', 4), ('horn', 5), ('violas', 1), ('violins_trem', 0), ('timpani', 0),
        ('tuba', 0), ('bass_short', 0), ('violins', 5),
    ):
        p.player(a, layer='fight', gain=g)
    p.player('drums', 'kit', 'fight', 3)
    p.player('oar', 'hand', 'fight', 2)
    p.player('rock', layer='fight')
    p.player('stabs', layer='fight')
    p.player('violins_short', layer='fight', gain=1)
    p.player('choir', layer='fight', gain=1)
    p.band('fight', DROP_C, 'C D Eb F G Ab Bb', lead='fight')
    A, B = 'Cm | Bb | Fm | Cm | Fm | Ab | G | Cm', 'Eb | Cm | Ab | Bb | Cm | Eb | Dm7b5 | G'
    p.chords(1, 'Cm | Cm | Ab | G')
    p.chords(5, A)
    p.chords(13, B)
    p.chords(21, 'Cm | Ab | Fm | Cm | Db | Cm | G | G')
    p.tune(
        'bass_flute',
        5,
        'C4:2 G3:1 Eb4:2! | D4:3 -:2 | F4:2 C4:1 Ab4:2! | G4:4 -:1 | '
        'Ab4:2 G4:1 F4:2 | Eb4:3 -:2 | D4:2 Eb4:1 B3:2 | C4:4 -:1',
        72,
    )
    p.tune(
        'bass_flute',
        13,
        '-:5 | G4:3 Eb4:2 | C5:4 -:1 | -:2 F4:1 D4:2 | Eb4:4 -:1 | -:3 G4:2 | F4:2 D4:1 Ab4:2 | G4:4 -:1',
        70,
    )
    p.tune(
        'bass_flute',
        21,
        'C4:2 G3:1 Eb4:2 | C4:4 -:1 | -:5 | G4:4 -:1 | F4:2 Db4:1 Ab4:2! | G4:4 -:1 | B3:2 D4:3 | -:5',
        70,
    )
    h = {
        'a': [(1, 0, 4), (2, 2, -6), (4, 3, -2)],
        'b': [(1, 0, 4), (3, 3, -4), (4, 4, 0), (5, 3, -8)],
        'c': [(1, (0, 2, 3), 2)],
        'd': [(4, 4, 0), (4.5, 5, -4), (5, 6, -2)],
    }
    p.pluck('harp', 1, h, 'cdc. acbd acb. cbab dbac c.bd abc.', 'C2', 54)
    p.pluck('low', 1, {'a': [(1, 0, 0)]}, 'aaaa aaaa aaaa aaaa aaaa aaaa aaaa', 'E1', 54, 4.7)
    p.tune('glass', 1, 'G5:5 | -:2 Eb5:3 | C6:5 | B5:5', 60)
    p.tune('glass', 8, '-:2 C6:3 | -:5 | Eb5:5 | -:5 | G5:5', 58)
    p.tune('glass', 16, 'D6:5 | C6:5 | -:5 | -:5 | B5:5 | G5:5 | Eb5:5 | C6:5 | -:5 | Db6:5 | C6:5 | B5:5 | D6:5', 60)
    p.tune('chimes', 2, '-:3 G4:2 | -:5 | -:1 D5:4', 44)
    p.tune('chimes', 12, '-:2 C5:1 G5:2', 46)
    p.tune('chimes', 20, 'B4:3 D5:2 | -:5 | -:3 Eb5:2 | -:5 | -:3 G5:2', 46)
    p.tune('chimes', 28, '-:3 G4:2', 42)
    p.hold(['viola'], 5, 24, 'F3', 'F4', 48)
    # fight: an oar stroke, three and two
    o = {
        'a': [
            (1, 0, 10), (1.5, 0, -12), (2, 0, -8), (2.5, 2, -6), (3, 0, -8), (3.5, 0, -14), (4, 0, 8), (4.5, 0, -12),
            (5, 2, 0), (5.5, 1, -8),
        ],
        'b': [(1, 0, 10), (2, 0, -8), (2.5, 0, -14), (3, 2, -4), (4, 0, 8), (5, 1, -2), (5.5, 0, -12)],
        'c': [(1, 0, 8), (4, 0, 4)],
        'd': [
            (1, 0, 10), (1.5, 0, -12), (2, 1, -6), (2.5, 2, -4), (3, 3, 0), (3.5, 2, -8), (4, 3, 8), (4.5, 2, -8),
            (5, 1, 0), (5.5, 0, -8),
        ],
    }
    p.pluck('cellos_short', 1, o, 'ccbb abab abad aabd adad bbab dadd', 'C2', 80, 0.45)
    p.pluck(
        'bass_short',
        1,
        {'a': [(1, 0, 6), (4, 0, 2)], 'b': [(1, 0, 6), (3, 0, -10), (4, 0, 2), (5.5, 0, -10)]},
        'aaaa abab abab abab bbab abab abbb',
        'E1',
        82,
        0.5,
    )
    tune = (
        'C4:2 G3:1 Eb4:2! | D4:3 C4:2 | F4:2 C4:1 Ab4:2! | G4:4.5 -:.5 | '
        'Ab4:2! G4:1 F4:2 | Eb4:3 F4:2 | D4:2 Eb4:1 B3:2! | C4:4.5 -:.5'
    )
    p.tune('horn', 5, tune, 84)
    p.tune('cellos', 5, 'C3:5 | F3:3 D3:2 | Ab2:3 C3:2 | Eb3:5 | F3:3 Ab3:2 | C3:5 | B2:3 G2:2 | C3:4.5 -:.5', 72)
    high = (
        'G4:2! Ab4:1 Bb4:2 | C5:3! G4:2 | Ab4:2 Bb4:1 C5:2 | D5:4.5! -:.5 | '
        'Eb5:2! D5:1 C5:2 | Bb4:3 G4:2 | Ab4:2! F4:1 D4:2 | G4:4.5 -:.5'
    )
    p.tune('violins', 13, high, 92)
    p.tune(
        'horn',
        13,
        'Eb4:3 Bb3:2 | G3:5 | C4:3 Eb4:2 | F4:4.5 -:.5 | G4:3! Eb4:2 | Bb3:5 | C4:3 Ab3:2 | B3:4.5 -:.5',
        82,
    )
    p.tune('cellos', 13, 'Eb3:5 | C3:3 Eb3:2 | Ab2:5 | Bb2:3 D3:2 | C3:5 | G3:3 Eb3:2 | D3:3 F3:2 | G2:4.5 -:.5', 78)
    p.tune(
        'cellos',
        21,
        tune.replace('D4:3 C4:2', 'C4:4.5 -:.5').replace('G4:4.5 -:.5 | Ab4:2! G4:1 F4:2', 'G4:3 Eb4:2 | F4:2! Db4:1 Ab4:2').replace(
            'Eb4:3 F4:2 | D4:2 Eb4:1 B3:2! | C4:4.5 -:.5',
            'G4:4.5 -:.5 | D4:2 Eb4:1 B3:2! | G3:4.5 -:.5',
        ),
        88,
        -12,
    )
    p.tune('horn', 25, 'Ab3:3 F3:2 | Eb3:3 G3:2 | G3:3 B3:2 | D4:4! -:1', 84)
    p.hold(['violas'], 1, 28, 'G3', 'F4', 62)
    p.hold(['violins_trem'], 1, 12, 'G4', 'Eb5', 52)
    p.hold(['violins_trem'], 21, 8, 'G4', 'F5', 66)
    p.pluck('tuba', 13, {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (4, 0, -6)]}, 'aaab aaab abab aabb', 'F1', 78, 2.8)
    p.pluck(
        'timpani',
        5,
        {'a': [(1, 0, 4), (4, 0, -6)], 'b': [(1, 0, 4), (4, 0, -6), (5, 0, -14), (5.5, 0, -8)], 'c': [(1, 0, 0)]},
        'cacb cacb abab abab cacb aabb',
        'D2',
        82,
        1.6,
    )
    d = {
        'a': [(BIG, [(1, 10), (4, 2)])],
        'b': [(BIG, [(1, 10), (3.5, -8), (4, 4)])],
        'x': [(BIG, [(1, 14), (4, 2)]), (SUS, [(1, -4)])],
        'c': [(BIG, [(1, 8)])],
        'g': [(BIG, [(1, 14)]), (GONG, [(1, -14)])],
    }
    p.beat('drums', 1, d, 'c.ca gaba abab xbab xbab gaba xabb', 86)
    p.beat(
        'oar',
        3,
        {
            'a': [(FRAME, [(1, 0), (4, -4)]), (FRAME_M, [(3, -18), (5, -14)])],
            'b': [(FRAME, [(1, 0), (4, -2), (5.5, -8)]), (SMALL, [(2, -20), (3, -14), (5, -14)])],
        },
        'aa abab abab babb abbb aaab bbbb',
        78,
    )
    # the band: ten strokes to the bar, three three two two
    p.riff(
        1,
        {
            'a': 'A-0.0.A-0.0.A-0.B-0.',
            'b': '0.000.0.000.A-0.C-B-',
            'r': 'A-----A-----A---B---',
            'h': 'A-00..A-00..0...A-B-',
            't': 'A-0000A-0000A-00B-00',
            'e': 'A-A-A-B-B-B-C-C-E-E-',
        },
        'hhha abab abae rtrt rtte rtrt atae',
    )
    p.drum(
        'rock',
        1,
        {
            'a': 'K X.x...X.x...X...X.x. | S ....X.....X...X...X. | R X.x.x.X.x.x.X.x.X.x.',
            'd': 'K xxxxxxxxxxxxxxxxxxxx | S ........X.......X... | R X.x.x.X.x.x.X.x.X.x.',
            'g': 'K x.xx..x.xx..x.x.x.x. | S ........X.......X..o | H X.x.x.X.x.x.X.x.X.x.',
            'h': 'K X.xx..X.xx......x.x. | S ............X....... | N X.....X.....X...X...',
            'f': 'K x.....x.....x...x... | S X.xx..X.xx.......... | T ............X.xx.... | F ................X.xx',
            'n': 'K x.x.x.x.x.x.x.x.x.x. | S X..X..X..X..X..X.X.. | F ..................X.',
        },
        'hhhf gaga gaaf dada dadf adad adan',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...................', 'z': 'Z X...................', 'y': 'C X......... | Z ........X.'},
        'xzxy x.z. x.zy xzxz xzxy x.xz xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 0)],
            'b': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 2), (4, (0, 2, 3), 6), (5, (1, 2, 3), 8)],
        },
        'aaab a..b a.ab a.a. a.bb b.b. abbb',
        'C3',
        100,
        0.42,
    )
    run = {
        'a': [
            (1 + i / 4, t, 8 if i in (0, 6, 12, 16) else -6 if i % 2 else 0)
            for i, t in enumerate((0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 3, 4, 3, 2, 1, 2))
        ],
        'b': [(1 + i / 2, t, 6 if i in (0, 3, 6, 8) else -4) for i, t in enumerate((3, 1, 2, 3, 1, 2, 4, 2, 3, 1))],
    }
    p.pluck('violins_short', 1, run, 'bbba abab abaa .... .... aaaa abaa', 'C4', 92, 0.22)
    p.sing('choir', 1, 'aaaa .... aaaa aaaa aaaa aaaa aaaa')
    p.tune('lead', 1, 'C4:3! Eb4:2 | G4:3 F4:1 Eb4:1 | Ab4:3! G4:2 | B3:2 D4:3', 104)
    p.tune('lead', 5, tune, 100)
    p.tune('lead', 13, high, 108)
    p.tune(
        'lead',
        21,
        'G4:3! Eb4:2 | Ab4:3 G4:1 Eb4:1 | C5:3! Ab4:2 | G4:4 -:1 | '
        'F4:2 Ab4:1 Db5:2! | C5:3 G4:2 | D5:2! B4:3 | G4:3 B4:2',
        108,
    )
    p.save(
        style='game/dungeon',
        whole=(
            'A rowboat leaks at the foot of a drowned knoll; things clink in the wreck below, an owl calls once, and '
            'the rower keeps the same stroke.'
        ),
        gives=[
            ('rhythm', 'five beats, three to pull and two to drift', 'all'),
            ('sounds', 'wine glasses and chimes for what clinks below', 'glass, chimes'),
            ('form', 'the second strain rises slowly from the tune and sinks back', 'swell, hull'),
        ],
    )


if __name__ == '__main__':
    import score_bosses, score_relit  # noqa: F401  adds the rest
    for n in sys.argv[1:] or SONGS:
        SONGS[n]()
