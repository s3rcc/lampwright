"""The three boss themes, victory and defeat. See score.py."""
from kit import *


@piece


def boss_wood():
    p = Piece(
        'boss_wood',
        'The Hill Stands Up',
        56,
        170,
        (7, 8),
        [
            ('wake', 8, 'it is already standing'),
            ('hill', 8, 'horns and cellos'),
            ('hill2', 8, 'the fiddle joins'),
            ('ridge', 8, 'second strain'),
            ('breath', 8, 'drums and a low call'),
            ('hill3', 8, 'the tune at full height'),
            ('ridge2', 8, 'second strain, everyone'),
        ],
        lufs=-16,
        c80=10,
    )
    for a in ('cellos_short', 'bass_short', 'horn', 'cellos', 'violas_short', 'fiddle', 'strum', 'timpani'):
        p.player(a)
    p.player('drums', 'kit', gain=1)
    p.player('frame', 'hand', gain=1)
    for a in ('trombones', 'tuba', 'violins', 'violas', 'trumpet', 'fiddle_short'):
        p.player(a, layer='fight')
    p.player('war', 'kit', 'fight', 2)
    p.player('sticks', 'hand', 'fight', 0, -0.35)
    p.player('rock')
    p.player('stabs')
    p.player('violins_short', gain=1)
    p.band('base', E_STD, 'E F# G A B C D', lead='fight')
    p.player('rock2', layer='fight')
    p.player('choir', layer='fight', gain=2)
    A, B = 'Em | C | D | Bm | Em | C | Bm | Em', 'Cmaj7 | G | Am | Bm | Em | Em | B | B'
    p.chords(1, 'Em | Em | Em | Em | C | C | Am | B')
    p.chords(9, A)
    p.chords(17, A)
    p.chords(25, B)
    p.chords(33, 'Em | Em | F | F | Em | Em | Am | B')
    p.chords(41, A)
    p.chords(49, B)
    o = {
        'a': [(1, 0, 12), (1.5, 0, -14), (2, 0, 2), (2.5, 0, -12), (3, 0, 6), (3.5, 2, -8), (4, 1, -4)],
        'b': [(1, 0, 12), (1.5, 0, -14), (2, 0, 2), (2.5, 2, -6), (3, 3, 6), (3.5, 2, -8), (4, 1, -6)],
        'c': [(1, 0, 10), (2, 0, 0), (3, 0, 6)],
        'd': [(1, 0, 12), (2, 0, 0), (3, 0, 8), (3.5, 0, -8), (4, 0, 2)],
    }
    p.pluck(
        'cellos_short',
        1,
        o,
        'ccdc aaab abaa baab abab aabd bbab baad acac cbdd abab bbad bbab babd',
        'C2',
        84,
        0.42,
    )
    p.pluck(
        'bass_short',
        3,
        {'c': [(1, 0, 6), (2, 0, -6), (3, 0, 2)], 'd': [(1, 0, 6), (3, 0, 2), (4, 0, -6)]},
        'cc cdcd cccd cdcd cccd cdcd cdcd ccdd c.c. cddd cccd cdcd cdcd cddd',
        'E1',
        84,
        0.5,
    )
    hill = (
        'E3:2! B2:1.5 | G3:2 F#3:1.5 | E3:1 F#3:1 D3:1.5! | B2:3.25 -:.25 | '
        'E3:2! B2:1.5 | G3:2 A3:1.5 | B3:1! A3:1 F#3:1.5 | E3:3 -:.5'
    )
    p.tune('horn', 9, hill, 92)
    p.tune('cellos', 9, hill, 84)
    p.tune('horn', 17, 'B3:3.5 | C4:2 E4:1.5 | D4:3.5 | -:2 B3:1.5 | B3:3.5 | C4:3.5! | D4:2 F#4:1.5 | E4:3 -:.5', 82)
    p.tune('cellos', 17, hill, 90)
    p.tune(
        'fiddle',
        17,
        '-:3.5 | -:2 E5:.5 F#5:.5 G5:.5 | F#5:1.5! E5:.5 D5:1.5 | B4:3 -:.5 | '
        '-:3.5 | -:1 G5:.5 F#5:.5 E5:1.5 | F#5:.5 G5:.5 F#5:.5 E5:.5 D5:1.5! | E5:3 -:.5',
        90,
    )
    ridge = (
        'B4:2! C5:1.5 | B4:1 A4:1 G4:1.5 | A4:2 B4:1.5 | F#4:3.25 -:.25 | '
        'G4:2! A4:1.5 | B4:2 E5:1.5 | D#5:2 F#5:1.5! | B4:3 -:.5'
    )
    p.tune('fiddle', 25, ridge, 94)
    p.tune('horn', 25, 'E4:3.5 | D4:3.5 | C4:2 E4:1.5 | D4:3 -:.5 | E4:3.5 | G4:2! E4:1.5 | F#4:3.5 | D#4:3 -:.5', 84)
    p.tune('cellos', 25, 'C3:3.5 | G2:2 B2:1.5 | A2:3.5 | B2:3 -:.5 | E3:3.5 | G3:2 E3:1.5 | F#3:3.5 | B2:3 -:.5', 80)
    p.tune(
        'cellos',
        33,
        '-:3.5 | E2:2 F2:1.5 | A2:3.5! | F2:3 -:.5 | -:3.5 | E2:2 G2:1.5 | C3:2 A2:1.5 | B2:3 -:.5',
        90,
    )
    p.tune(
        'fiddle',
        35,
        '-:2 C6:1.5 | B5:1! A5:.5 F5:2 | -:3.5 | -:2 E5:.5 F#5:.5 G5:.5 | A5:2 E5:1.5 | D#5:3 -:.5',
        84,
    )
    p.tune('horn', 41, hill, 98, 12)
    p.tune('cellos', 41, hill, 92)
    p.tune(
        'fiddle',
        41,
        'G5:1! F#5:.5 E5:2 | E5:2 G5:1.5 | A5:1! G5:.5 F#5:2 | D5:3 -:.5 | '
        'G5:1! F#5:.5 E5:2 | G5:2 E5:1.5 | F#5:.5 G5:.5 F#5:.5 E5:.5 D5:1.5! | E5:3 -:.5',
        94,
    )
    p.tune('horn', 49, ridge, 96, -12 + 0)
    p.tune('fiddle', 49, ridge, 100, 12)
    p.tune(
        'cellos',
        49,
        'C3:2 E3:1.5 | G3:3.5 | A3:2 E3:1.5 | D3:3 -:.5 | E3:3.5 | B3:2! G3:1.5 | B2:3.5 | D#3:3 -:.5',
        88,
    )
    v = {
        'a': [(1.5, (0, 1), -8), (2.5, (0, 1), -6), (3.5, (0, 1), -4), (4, (1, 2), 0)],
        'b': [(2, (0, 1), 0), (3.5, (1, 2), -4), (4, (1, 2), 2)],
    }
    p.pluck('violas_short', 5, v, 'bbbb abab abab abab babb .b.b bbbb abab aaab abab abaa', 'B2', 76, 0.4)
    p.pluck(
        'strum',
        9,
        {
            'a': [(1, (0, 2, 3, 4), 6), (2, (2, 3), -12), (3, (2, 3, 4), 0), (4, (2, 3), -10)],
            'b': [(1, (0, 2, 3), 4), (3, (2, 3, 4), 4), (3.5, (3, 4), -10)],
        },
        'abab abab baba aabb .... .... abab aabb abab aabb',
        'C3',
        74,
        0.7,
    )
    p.pluck(
        'timpani',
        3,
        {'a': [(1, 0, 4), (3, 0, -8)], 'b': [(1, 0, 4), (3, 0, -8), (3.5, 0, -12), (4, 0, -6)], 'c': [(1, 0, 6)]},
        'cc caab abac abab abac abab abab abab a.a. abbb abab abab aaab aabb',
        'D2',
        88,
        1.2,
    )
    d = {
        'a': [(BIG, [(1, 10), (3, 2)])],
        'b': [(BIG, [(1, 10), (2, -8), (3, 4)])],
        'x': [(BIG, [(1, 14), (3, 2)]), (CRASH, [(1, -8)])],
        'c': [(BIG, [(1, 8)])],
    }
    p.beat('drums', 1, d, 'c.c. caab xaba bbab xaba baab xbab aabb x.a. abab xbab abab xbab abbb', 90)
    f = {
        'a': [(FRAME, [(1, 4), (2, -6), (3, 2)]), (SMALL, [(1.5, -20), (2.5, -16), (3.5, -14), (4, -10)])],
        'b': [(FRAME, [(1, 4), (3, 2)]), (SMALL, [(2, -10), (3.5, -8), (4, -4)])],
        'd': [(DUM, [(1, 6), (3, 2)]), (TEK, [(2, 0), (2.5, -10), (3.5, -8), (4, 0)])],
        'f': [(FRAME, [(1, 6), (1.5, -4), (2, 0), (2.5, 0), (3, 6), (3.5, 6), (4, 10)])],
    }
    p.beat('frame', 2, f, 'bab abaf abab baaf abab abaf abba abaf dddb dbdf abab abaf abab abaf', 82)
    # rage
    p.tune(
        'trombones',
        9,
        'E3:2! B2:1.5 | C3:3 -:.5 | D3:2! F#3:1.5 | B2:3 -:.5 | E3:2! B2:1.5 | C3:3.5 | D3:2 B2:1.5 | E3:3 -:.5',
        92,
    )
    p.tune('trombones', 17, hill, 94)
    p.tune(
        'trombones',
        25,
        'E3:3.5 | D3:3.5 | E3:2 C3:1.5 | D3:3 -:.5 | B2:3.5 | E3:3.5! | D#3:2 F#3:1.5 | B2:3 -:.5',
        88,
    )
    p.tune('trombones', 33, '-:3.5 | E2:3 -:.5 | F2:3.5! | -:3.5 | E2:3.5 | -:3.5 | A2:3.5 | B2:3 -:.5', 96)
    p.tune('trombones', 41, hill, 100)
    p.tune('trombones', 49, 'E3:3.5 | G3:3.5 | A3:3.5! | F#3:3 -:.5 | G3:3.5 | B3:3.5! | A3:2 F#3:1.5 | D#3:3 -:.5', 96)
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 4)], 'b': [(1, 0, 6), (3, 0, 0)]},
        '..aa a.ab bbbb bbab abab abbb aaaa abbb a.a. a.ab bbbb bbbb abab aabb',
        'F1',
        84,
        1.6,
    )
    p.tune('violins', 1, '-:3.5 | -:3.5 | B4:3.5 | -:3.5 | C5:3.5 | -:3.5 | E5:3.5 | D#5:3 -:.5', 78)
    p.tune('violins', 9, 'B4:3.5 | C5:2 E5:1.5 | D5:3.5 | F#5:3 -:.5 | G5:3.5! | E5:3.5 | D5:2 F#5:1.5 | E5:3 -:.5', 86)
    p.tune('violins', 17, hill, 92, 24)
    p.tune('violins', 25, ridge, 96)
    p.tune('violins', 41, hill, 100, 24)
    p.tune('violins', 49, ridge, 102)
    p.tune('trumpet', 23, '-:2 F#4:.5 A4:.5 B4:.5 | E5:3! -:.5', 92)
    p.tune(
        'trumpet',
        41,
        '-:2 B4:.5 B4:.5 B4:.5! | C5:3 -:.5 | -:2 D5:.5 D5:.5 D5:.5! | F#5:3 -:.5 | '
        'E5:2! B4:1.5 | G5:3 -:.5 | F#5:2 D5:1.5 | E5:3 -:.5',
        90,
    )
    p.tune(
        'trumpet',
        49,
        'E5:3.5 | D5:3 -:.5 | C5:2 E5:1.5 | D5:3 -:.5 | B4:3.5 | E5:2! G5:1.5 | F#5:3.5 | B4:3 -:.5',
        90,
    )
    p.hold(['violas'], 9, 24, 'E3', 'G4', 80)
    p.hold(['violas'], 41, 16, 'E3', 'G4', 86)
    p.pluck(
        'fiddle_short',
        33,
        {'a': [(1, 0, 6), (1.5, 0, -8), (2, 0, 0), (2.5, 0, -8), (3, 1, 4), (3.5, 0, -4), (4, 0, 0)]},
        'aaaa aaaa',
        'E4',
        82,
        0.4,
    )
    w = {
        'a': [(SNARE, [(2, -10), (3.5, -16), (4, -4)])],
        'b': [(SNARE, [(1.5, -20), (2, -8), (3, -14), (3.5, -8), (4, 0)])],
        'x': [(CRASH, [(1, 0)]), (SNARE, [(2, -10), (4, -4)])],
        'r': [
            (
                SNARE,
                [
                    (1, -14), (1.5, -12), (2, -8), (2.5, -6), (3, -2), (3.25, -10), (3.5, 0), (3.75, -8), (4, 4),
                    (4.25, -2),
                ],
            )
        ],
        's': [(SUS, [(3, -8)])],
        'g': [(GONG, [(1, -8)])],
    }
    p.beat('war', 1, w, 'g..s a.ar xaab abar xaba baab xbab abbr g.s. s.br xbab abbr xbab bbbr', 82)
    p.beat(
        'sticks',
        9,
        {
            'a': [(TEK, [(1.5, -8), (2.5, -4), (3.5, -8), (4, 0)])],
            'b': [(TEK, [(1.5, -8), (1.75, -14), (2.5, -2), (3.5, -4), (4, 2), (4.25, -10)])],
        },
        'abab abab aabb abab .... .... abbb abab bbab bbbb',
        78,
    )
    # the band: two, two, three
    p.riff(
        1,
        {
            'a': 'A-000.0.0.A-B-', 'b': 'A-0.A-0.A-0.0.', 'g': '0.000.0.000.0.', 'r': 'A---A---A-----',
            't': 'A-00A-00A-0000', 'h': 'A-00....A-0...', 'e': 'A-A-B-B-C-C-E-',
        },
        'hhga ggae abab abae abab abte rtrt rtre hhhh hhae abab abte rtrt rtee',
    )
    p.drum(
        'rock',
        1,
        {
            'a': 'K x..xx...x.x... | S ....X.......X. | R X.x.X.x.X.x.x.',
            's': 'K X...X...X...x. | S ..X...X...X... | O X...x...x...x.',
            'd': 'K xxxx.xxxxxxx.x | S ....X.......X. | R X.x.X.x.X.x.x.',
            'b': 'K x.xx..x.x..x.. | S ....X.......X. | H X.x.X.x.X.x.x.',
            'h': 'K X.xx....x.x... | S ........X..... | N X...x...X.....',
            'f': 'K x...x...x..... | S X.xxX.x....... | T .......xX.x... | F ...........xXx',
            'g': 'K x.x.x.x.x.x.x. | S X..xX..xX.X.X. | F ............X.',
        },
        'hhbf bbaf bbab bbaf asas asaf dada dadf hhhh hhbg asas asdf dsds dsdg',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X.............', 'z': 'Z X.............', 'y': 'C X...... | Z .....X.'},
        'xzxy x.zy x.z. x.zy x.z. x.zy xzxz xzxy xzxz xzxy x.z. x.zy xzxz xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (2, (0, 2, 3), 0), (3, (0, 2, 3), 6)],
            'c': [(3, (0, 2, 3), 2), (4, (1, 2, 3), 8)],
        },
        'baba babc a..c a.bc a..c a.bc a.a. a.bc baba babc a..c a.bc b.b. b.bb',
        'E3',
        100,
        0.4,
    )
    run = {
        'a': [
            (1 + i / 4, t, 8 if i in (0, 4, 8) else -6 if i % 2 else 0)
            for i, t in enumerate((0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 3, 4, 3))
        ],
        'b': [(1 + i / 2, t, 6 if i in (0, 2, 4) else -4) for i, t in enumerate((3, 1, 4, 2, 3, 2, 1))],
    }
    p.pluck(
        'violins_short',
        1,
        run,
        'bbbb aaaa bbbb bbba .... .... aaaa aaaa bbbb aaaa .... .... aaaa aaaa',
        'E4',
        92,
        0.2,
    )
    p.tune(
        'lead',
        1,
        'E4:3.5! | G4:2 F#4:1.5 | B4:3.5! | A4:1 G4:1 F#4:1.5 | C5:3.5! | B4:2 G4:1.5 | A4:2 C5:1.5 | D#5:3.5!',
        108,
    )
    p.tune('lead', 9, hill, 108, 12)
    p.tune('lead', 25, ridge, 108)
    p.tune(
        'lead',
        33,
        'E4:3.5! | -:2 B4:1.5 | C5:2! A4:1.5 | F4:3.5 | E5:2! B4:1.5 | G4:3.5 | A4:2 C5:1.5 | B4:3.5',
        108,
    )
    p.tune('lead', 41, hill, 112, 24)
    p.tune('lead', 49, ridge, 112)
    p.sing('choir', 1, 'aaaa aaaa aaaa aaaa .... .... aaaa aaaa aaaa aaaa aaaa aaaa aaaa aaaa')
    p.drum(
        'rock2',
        1,
        {
            'a': 'K .xx..xxx.x.xxx | N X...X...X.....',
            'b': 'K .xx..xxx.x.xxx | N X...X...X..... | F ..........X.X.',
            'c': 'F X.x.X.x.X.xxXx | T ..x...x...X...',
        },
        'aaab aaab aaab aaab aaab aaab aaab aaab ccac ccab aaab aaab abab abab',
        100,
    )
    p.save(
        style='game/battle',
        whole=(
            'A hill was only a stack of scaffolding with saplings grown through; when it stands the planks slide off '
            'one after another and the ground shows its grit.'
        ),
        gives=[
            ('form', 'the players stack up one by one, and it stands', 'wake'),
            ('rhythm', 'seven to the bar, a heavy thing finding its feet', 'all'),
            ('sounds', 'gritty short bows and frame drums before any brass', 'base layer'),
        ],
    )


@piece


def boss_brass():
    p = Piece(
        'boss_brass',
        'Furnace Hymn',
        44,
        152,
        (4, 4),
        [
            ('stoke', 4, 'hammers'),
            ('hymn', 8, 'trombone tune'),
            ('hymn2', 8, 'upside down above it'),
            ('bell', 8, 'second strain'),
            ('vent', 4, 'everything stops but the anvil'),
            ('hymn3', 8, 'the tune complete'),
            ('stoke2', 4, 'back to the hammers'),
        ],
        tail=11,
        lufs=-17,
        c80=9,
    )
    p.player('trombones', gain=2)
    for a in ('cellos_short', 'bass_short', 'bassoon', 'violins', 'violas_short', 'timpani', 'horn'):
        p.player(a)
    p.player('forge', 'metal', gain=2)
    p.player('drums', 'kit', gain=1)
    p.player('organ', layer='fight', gain=-3)
    for a in ('tuba', 'trumpet', 'violins_trem', 'cellos', 'violas'):
        p.player(a, layer='fight')
    p.player('war', 'kit', 'fight', 2)
    p.player('chain', 'metal', 'fight', 0, -0.4)
    p.player('rock')
    p.player('stabs')
    p.player('violins_short', gain=1)
    p.band('base', DROP_D, 'D Eb F# G A Bb C', lead='fight')
    p.player('rock2', layer='fight')
    p.player('choir', layer='fight', gain=2)
    A, B = 'D | D | Gm | D | Gm | Cm | Cm | D', 'D | Gm | Eb | D | Gm | Cm | D | D'
    p.chords(1, 'D | Eb | D | Eb')
    p.chords(5, A)
    p.chords(13, A)
    p.chords(21, B)
    p.chords(29, 'D | Eb | Cm | D')
    p.chords(33, A)
    p.chords(41, 'D | Eb | D | Eb')
    hymn = (
        'D3:2! F#3:1 Eb3:1 | D3:3 A3:1 | Bb3:2! A3:1 G3:1 | F#3:3.5 -:.5 | '
        'G3:2! Bb3:1 A3:1 | G3:2 Eb3:2 | C3:2 Eb3:2! | D3:3 -:1'
    )
    p.tune('trombones', 5, hymn, 92)
    p.tune('trombones', 13, hymn, 94)
    p.tune(
        'trombones',
        21,
        'D3:4 | D3:2 Bb2:2 | Eb3:4 | A2:3 -:1 | G3:2! D3:2 | Eb3:2 C3:2 | F#3:2 A3:2! | D3:3 -:1',
        86,
    )
    p.tune('trombones', 33, hymn, 100)
    p.tune(
        'horn',
        13,
        'A3:4 | F#4:2 Eb4:2 | D4:4! | -:1 D4:1 C4:1 A3:1 | Bb3:2 D4:2 | Eb4:3 C4:1 | G3:2 Bb3:2 | A3:3 -:1',
        84,
    )
    p.tune('horn', 33, hymn, 98)
    p.tune('horn', 21, 'F#4:4 | D4:4 | G4:3! Eb4:1 | D4:3 -:1 | D4:4 | Eb4:2 G4:2 | F#4:4! | A3:3 -:1', 80)
    p.tune(
        'violins',
        13,
        'D5:2! Bb4:1 C5:1 | D5:3 F#4:1 | G4:2 A4:1 Bb4:1 | A4:3.5 -:.5 | '
        'D5:2! Bb4:1 C5:1 | Eb5:2 G5:2 | Eb5:2 C5:2! | D5:3 -:1',
        90,
    )
    bell = (
        'A4:2! Bb4:1 A4:1 | G4:3 D4:1 | Eb4:2 G4:1 Bb4:1 | A4:3.5 -:.5 | '
        'Bb4:1! C5:1 D5:2 | C5:1 Bb4:1 G4:2 | A4:2! F#4:1 Eb4:1 | D4:3 -:1'
    )
    p.tune('violins', 21, bell, 94)
    p.tune('violins', 33, hymn, 98, 24 - 12)
    o = {
        'a': [
            (1, 0, 12), (1.5, 0, -12), (1.75, 0, -16), (2, 0, 0), (2.5, 0, -10), (3, 0, 8), (3.5, 0, -12),
            (3.75, 0, -16), (4, 0, 2), (4.5, 1, -4),
        ],
        'b': [(1, 0, 12), (1.5, 0, -12), (2, 0, 0), (2.5, 1, -6), (3, 0, 8), (3.5, 0, -10), (4, 2, 4), (4.5, 1, -4)],
        'c': [(1, 0, 10), (2, 0, 0), (3, 0, 6), (4, 0, 2)],
        'd': [(1, 0, 12), (3, 0, 6)],
    }
    p.pluck('cellos_short', 1, o, 'dcab abab aabb abab babb ccac abbb d..c abab abbb abac', 'C2', 84, 0.4)
    p.pluck(
        'bass_short',
        1,
        {
            'c': [(1, 0, 6), (2, 0, -4), (3, 0, 4), (4, 0, -2)],
            'd': [(1, 0, 6), (3, 0, 2)],
            'e': [(1, 0, 6), (2.5, 0, -4), (3, 0, 4), (4.5, 0, -4)],
        },
        'ddcc ccec ccee cecc ccec ddcc ecec d..c cecc eecc cccd',
        'E1',
        86,
        0.5,
    )
    p.pluck(
        'bassoon',
        5,
        {'a': [(1.5, 2, 0), (2.5, 2, -6), (3.5, 3, 0), (4.5, 2, -6)], 'b': [(2, 2, 0), (4, 3, 0)]},
        'abab aabb bbab aabb .... aaab abab',
        'D2',
        76,
        0.35,
    )
    p.pluck(
        'violas_short',
        5,
        {
            'a': [(1.5, (0, 1), -4), (2.5, (0, 1), -6), (3.5, (0, 1), 0), (4.5, (1, 2), -4)],
            'b': [(2, (0, 1), 0), (2.5, (0, 1), -10), (4, (1, 2), 2)],
        },
        'bbbb abab aaba bbab .... aabb bbbb',
        'C3',
        78,
        0.35,
    )
    f = {
        'a': [(ANVIL, [(2, 0), (4, 6)])],
        'b': [(ANVIL, [(2, 0), (4, 6)]), (BRAKE, [(3.5, -10), (4.5, -6)])],
        'c': [(ANVIL, [(2, 2), (3.5, -8), (4, 6)]), (BRAKE, [(1.5, -14), (2.5, -12)])],
        'v': [(ANVIL, [(1, 6)])],
        'w': [(ANVIL, [(3, 0), (4, 6)])],
    }
    p.beat('forge', 1, f, 'aabc abac bbac abac babc aabb acbc v.vw babc bacb abac', 82)
    d = {
        'a': [(BIG, [(1, 10), (3, 6)]), (SNARE, [(2, -8), (4, -4)])],
        'b': [(BIG, [(1, 10), (2.5, -4), (3, 6)]), (SNARE, [(2, -8), (4, -4), (4.5, -14)])],
        'x': [(BIG, [(1, 14), (3, 6)]), (SNARE, [(2, -8), (4, -4)]), (CRASH, [(1, -6)])],
        'c': [(BIG, [(1, 10), (3, 4)])],
        'f': [
            (BIG, [(1, 10), (3, 6)]),
            (SNARE, [(2, -10), (2.5, -14), (3, -8), (3.25, -14), (3.5, -4), (4, 0), (4.25, -8), (4.5, 2), (4.75, -4)]),
        ],
        'v': [(BIG, [(1, 14)])],
    }
    p.beat('drums', 1, d, 'cccf xbab abaf xbab baaf vcvc cabf v..f xbab bbaf xbab', 88)
    p.pluck(
        'timpani',
        1,
        {'a': [(1, 0, 4), (3, 0, -4)], 'b': [(1, 0, 4), (3, 0, -4), (4, 0, -8), (4.5, 0, -2)], 'v': [(1, 0, 10)]},
        'aaab aaab aaab abab aaab aaab aabb v.vb abab abab aaab',
        'D2',
        88,
        1.3,
    )
    # rage: the furnace door opens
    for b, c, _, l in p.song.changes():
        if 29 <= b < 33:
            continue
        t = p.tones(b, 1, 'G3', 4)
        r = p.tones(b, 1, 'C2', 4)
        for x in sorted({r[0], r[3], *t[:3]}):
            p.parts['organ'].note(b, 1, x, l - 0.12, velocity=90)
    p.pads.append('organ')
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 6), (3, 0, 0)], 'b': [(1, 0, 6), (3, 0, 0), (4, 2, -4)], 'v': [(1, 0, 10)]},
        'aaaa abab abab aabb abab abab abab v.va abab abbb aaaa',
        'F1',
        88,
        1.4,
    )
    p.tune('trumpet', 8, '-:2 A4:.5 A4:.5 A4:1!', 92)
    p.tune('trumpet', 12, '-:2 D5:1! A4:1', 90)
    p.tune('trumpet', 16, '-:2 A4:.5 Bb4:.5 C5:1!', 92)
    p.tune('trumpet', 21, bell, 90)
    p.tune(
        'trumpet',
        33,
        'D5:2! F#5:1 Eb5:1 | D5:3 A4:1 | Bb4:2! A4:1 G4:1 | A4:3.5 -:.5 | '
        'Bb4:2! D5:1 C5:1 | G5:2! Eb5:2 | C5:2 Eb5:2 | D5:3 -:1',
        96,
    )
    p.hold(['violins_trem'], 1, 28, 'D5', 'D6', 78)
    p.hold(['violins_trem'], 33, 12, 'D5', 'D6', 88)
    p.hold(['violas'], 5, 24, 'F3', 'A4', 80)
    p.hold(['violas'], 33, 12, 'F3', 'A4', 88)
    p.tune('cellos', 5, hymn, 92)
    p.tune('cellos', 13, 'D3:4 | F#3:2 A3:2 | D3:4 | A3:3 -:1 | Bb2:2 D3:2 | G3:4! | Eb3:2 C3:2 | D3:3 -:1', 86)
    p.tune('cellos', 21, bell, 92, -12)
    p.tune('cellos', 33, hymn, 98)
    w = {
        'x': [(CRASH, [(1, 2)])],
        's': [(SUS, [(3, -6)])],
        'y': [(CRASH, [(1, 0), (3, -8)])],
        'g': [(GONG, [(1, 0)])],
        'r': [(ROLL, [(3, -8)]), (SUS, [(4, 0)])],
    }
    p.beat('war', 1, w, 'g..r x..s ..xr x.s. x..r y..s x.xr g..r y.x. y.xr x..s', 86)
    p.beat(
        'chain',
        1,
        {
            'a': [
                (SHAKE, [(1, 0), (1.5, -14), (2, -4), (2.5, -14), (3, 0), (3.5, -14), (4, -4), (4.5, -10)]),
                (BRAKE, [(2.5, -14)]),
            ],
            'b': [
                (BRAKE, [(1.5, -10), (2.75, -8), (3.5, -4), (4.75, -12)]),
                (SHAKE, [(1, 0), (2, -4), (3, 0), (4, -4)]),
            ],
        },
        'aabb abab abab baba bbab abab abbb .... bbab bbbb abab',
        74,
    )
    # the band: a steamroller with a double kick
    p.riff(
        1,
        {
            'a': 'A-000.00A-000.B-', 'b': 'A-0.A-0.A-00B-C-', 'g': '0.000.000.000.00', 'r': 'A-------A---B---',
            't': 'A-00A-00A-00B-00', 'h': 'A---..00A---..0.', 'e': 'A-A-A-A-B-B-E-E-', 'c': '0.00B-0.00C-B-A-',
        },
        'cgce abab abae atat abte rtrt rtre hhhe rtat atte cgce',
    )
    p.drum(
        'rock',
        1,
        {
            'g': 'K x.xx..x.x.xx..xx | S ....X.......X... | R X...x...X...x...',
            's': 'K X...x...x...x.x. | S ..X...X...X...X. | O X...x...X...x...',
            'd': 'K xxxx.xxxxxxx.xxx | S ....X.......X... | R X.x.x.x.X.x.x.x.',
            'h': 'K X.....xxX.....x. | S ....X.......X... | N X...x...X...x...',
            'f': 'K x...x...x...x... | S X.xxX.xx........ | T ........X.xx.... | F ............XxXx',
            'n': 'K x.x.x.x.x.x.x.x. | S X..x..X..x..X.X. | F ..............X.',
        },
        'gsgf gdgd gdgf dgds dgdf sdsd sdsf hhhn dsds dsdf gsgn',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...............', 'z': 'Z X...............', 'y': 'C X....... | Z ......X.'},
        'x.zy x.z. x.zy xzxz x.zy xzxz xzxy xzxy xzxz xzxy x.zy',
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
        'abab a..c a..b a.a. a.ab a.a. a.bb abab a.a. b.bb abab',
        'D3',
        100,
        0.38,
    )
    run = {
        'a': [
            (1 + i / 4, t, 8 if i % 4 == 0 else -6 if i % 2 else 0)
            for i, t in enumerate((0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 1, 3, 4, 3, 2))
        ],
        'b': [(1 + i / 2, t, 6 if i % 4 == 0 else -4) for i, t in enumerate((3, 0, 2, 0, 4, 0, 2, 1))],
    }
    p.pluck('violins_short', 1, run, 'aaaa bbba bbba aaaa aaaa .... .... aaaa aaaa aaaa aaaa', 'D4', 92, 0.2)
    p.tune('lead', 1, 'D4:3! A4:1 | Bb4:2 G4:1 Eb4:1 | F#4:3! A4:1 | Eb5:2! C5:1 A4:1', 108)
    p.tune('lead', 5, hymn, 108, 12)
    p.tune(
        'lead',
        13,
        'D5:2! Bb4:1 C5:1 | D5:3 F#4:1 | G4:2 A4:1 Bb4:1 | A4:3.5 -:.5 | '
        'D5:2! Bb4:1 C5:1 | C5:2 Eb5:2 | Eb5:2 C5:2! | D5:3 -:1',
        110,
    )
    p.tune('lead', 21, bell, 110)
    p.tune('lead', 29, 'A4:3! F#4:1 | G4:2 Bb4:2 | C5:3! Eb5:1 | D5:4', 110)
    p.tune('lead', 33, hymn, 112, 12)
    p.tune('lead', 41, 'D5:3! A4:1 | Bb4:2 G4:1 Eb4:1 | F#4:2 A4:1 D5:1 | Eb5:2! C5:2', 112)
    p.sing('choir', 1, 'aaaa abab abab aaaa aaaa abab abab bbbb abab abab aaaa')
    p.drum(
        'rock2',
        1,
        {
            'a': 'K .x..x.x..x..x.x. | N X...X...X...X...',
            'b': 'K .x..x.x..x..x.x. | N X...X...X...X... | F ............X.X.',
            'c': 'F X.xxX.x.X.xxX.xx | T ....x.......X...',
        },
        'aaab aaab aaab aaab aaab aaab aaab cccc abab abab aaab',
        100,
    )
    p.save(
        style='game/battle',
        whole='A steamroller of a hymn comes down the boardwalk at bedtime, turns a slow somersault and keeps going.',
        gives=[
            ('melody', 'the second verse sets the hymn against its own reflection, a somersault', 'hymn2, violins'),
            ('rhythm', 'a flat, heavy four, hammer on two and four', 'forge'),
            ('sounds', 'a pipe organ opens when the furnace does', 'fight layer'),
        ],
    )


@piece


def boss_abyss():
    p = Piece(
        'boss_abyss',
        'The Drowned Court',
        72,
        192,
        (3, 4),
        [
            ('doors', 8, 'an empty ballroom'),
            ('waltz', 16, 'violins'),
            ('waltz2', 16, 'clarinet, a second partner'),
            ('turn', 16, 'the floor tilts'),
            ('waltz3', 16, 'the whole court'),
        ],
        tail=7,
        lufs=-17,
        c80=8,
    )
    for a in ('violins', 'clarinet', 'psaltery', 'cellos', 'bass_pizz', 'glass', 'timpani', 'violas_short'):
        p.player(a)
    p.player('harp', gain=-1)
    p.player('drums', 'kit', gain=0)
    for a in ('horn', 'trombones', 'tuba', 'violas', 'violins_trem', 'cellos_short', 'trumpet', 'bass_short'):
        p.player(a, layer='fight')
    p.player('war', 'kit', 'fight', 2)
    p.player('rock')
    p.player('stabs')
    p.player('violins_short', gain=1)
    p.band('base', DROP_C, 'C D Eb F G Ab Bb', lead='fight')
    p.player('rock2', layer='fight')
    p.player('choir', layer='fight', gain=2)
    A = 'Cm | Cm | Fm | Cm | Fm | Ab | Eb | G | Cm | Cm | G | Ab | Cm | G7 | Cm | Cm'
    B = 'Ab | Db | Eb | Eb | Ab | Db | Ab | Ab | Bb | Bb | Cm | Cm | Fm | G | G | G'
    p.chords(1, 'Cm | Cm | Ab | Ab | Fm | Fm | G | G')
    p.chords(9, A)
    p.chords(25, A)
    p.chords(41, B)
    p.chords(57, A)
    w1 = (
        'Eb5:2! D5:1 | C5:2 G4:1 | Ab4:3 | G4:2 -:1 | '
        'F4:1 G4:1 Ab4:1 | C5:2! Bb4:1 | G4:3 | G4:2 -:1 | '
        'Eb5:2! F5:1 | G5:2 Eb5:1 | D5:3 | C5:2 Ab4:1 | '
        'G4:1 Ab4:1 G4:1 | F4:2 D4:1 | C4:3 | -:3'
    )
    t1 = (
        'C5:3! | Db5:2 C5:1 | Bb4:3 | -:1 G4:1 Bb4:1 | '
        'Ab4:1 Bb4:1 C5:1 | F5:2! Db5:1 | C5:3 | -:3 | '
        'D5:2! Eb5:1 | F5:2 D5:1 | Eb5:3 | C5:2 -:1 | '
        'Ab4:2 C5:1 | B4:2 D5:1 | G5:3! | -:3'
    )
    p.tune('violins', 9, w1, 88)
    p.tune('clarinet', 25, w1, 86)
    p.tune('violins', 41, t1, 94)
    p.tune(
        'violins',
        57,
        w1.replace('C4:3', 'C5:3').replace('G4:1 Ab4:1 G4:1 | F4:2 D4:1', 'G5:1 Ab5:1 G5:1 | F5:2 D5:1'),
        98,
    )
    p.tune(
        'violins',
        25,
        '-:3 | -:3 | -:1 C5:1 F5:1 | Eb5:3 | '
        '-:3 | -:3 | -:1 Bb4:1 Eb5:1 | D5:3 | '
        '-:3 | -:3 | -:1 G4:1 B4:1 | Eb5:3! | '
        '-:3 | B4:3 | C5:3 | -:3',
        78,
    )
    p.tune(
        'clarinet',
        57,
        '-:3 | -:2 Eb5:1 | C5:3 | -:3 | '
        '-:3 | Eb5:3 | Bb4:2 G4:1 | B4:3 | '
        '-:3 | C5:3 | B4:2 G4:1 | Eb5:3 | '
        '-:3 | B4:3 | G4:3 | -:3',
        82,
    )
    p.tune(
        'cellos',
        41,
        'Ab2:3 | F3:3 | G3:3 | Eb3:2 -:1 | '
        'Ab3:3! | F3:2 Ab3:1 | Eb3:3 | -:3 | '
        'Bb2:3 | D3:3 | C3:2 G3:1 | Eb3:3 | '
        'F3:3 | D3:3 | B2:2 D3:1 | G2:2 -:1',
        84,
    )
    p.tune(
        'cellos',
        57,
        'C3:3 | Eb3:3 | F3:2 Ab3:1 | G3:3 | '
        'F3:3 | Ab3:3 | Bb3:3! | G3:2 -:1 | '
        'C3:3 | Eb3:3 | D3:2 G3:1 | C4:3! | '
        'G3:3 | B2:3 | C3:3 | -:3',
        84,
    )
    q = {
        'a': [(2, (2, 3), 0), (3, (2, 3), -8)],
        'b': [(2, (2, 3, 4), 2)],
        'c': [(3, (2, 3), 0)],
        'd': [(1, 2, -8), (1.5, 3, -10), (2, 4, -4), (2.5, 3, -10), (3, 5, 0)],
    }
    p.pluck(
        'psaltery',
        1,
        q,
        '..b...c. aaba acab aaba acb. dada dbad dada dbb. .... .... .... .... adad abad adad ab..',
        'C5',
        64,
        0.9,
    )
    p.pluck(
        'violas_short',
        9,
        q,
        'aaab aaab abaa aab. aaba aaba abab aab. aaaa aabb aaaa abbb aaab aaab abaa aab.',
        'E3',
        72,
        0.45,
    )
    p.pluck(
        'harp',
        1,
        {
            'a': [(1, (0, 2, 3, 4), 0)],
            'u': [(1, 0, 0), (1.5, 2, -6), (2, 3, -6), (2.5, 4, -4), (3, 5, -2)],
            'b': [(1, 0, 2)],
        },
        'a.b.a.b. .... ..u. .... ...b .... ..u. .... ...b u.a. u.a. u.a. u.a. .... ..u. .... ...b',
        'C2',
        62,
    )
    p.pluck(
        'bass_pizz',
        9,
        {'a': [(1, 0, 0)], 'b': [(1, 2, -4)], 'c': [(1, 0, 0), (3, 0, -12)]},
        'aaab aaaa abaa aac. aaab aaaa abaa aac. abab abaa abab aacc aaab aaaa abaa aac.',
        'E1',
        80,
        0.9,
    )
    p.tune('glass', 1, 'G5:3 | -:3 | C6:3 | -:3 | Ab5:3 | C6:3 | B5:3 | D6:3', 66)
    p.tune('glass', 25, 'G5:3 | -:3 | C6:3 | -:3 | -:3 | Eb6:3 | -:3 | D6:3', 60)
    p.tune('glass', 41, 'Eb6:3 | -:3 | -:3 | G5:3 | -:3 | Db6:3 | -:3 | Ab5:3', 62)
    p.tune('clarinet', 3, '-:2 G4:1 | Ab4:2 -:1 | -:2 G4:1 | F4:2 C4:1 | D4:3 | -:3', 64)
    p.pluck(
        'timpani',
        1,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 2), (3, 0, -10)], 'r': [(1, 0, 0), (2, 0, -6), (2.5, 0, -8), (3, 0, 0)]},
        'a...a..r a.a. a..r a.a. ab.. a.a. a..r a.a. ab.. abab abar abab abrr abab abar abab ab..',
        'D2',
        80,
        0.9,
    )
    p.beat(
        'drums',
        1,
        {
            'a': [(BIG, [(1, 0)])],
            'x': [(BIG, [(1, 8)]), (CRASH, [(1, -14)])],
            't': [(TAMB, [(2, -14), (3, -18)]), (BIG, [(1, 0)])],
            'i': [(TRI, [(1, -16)])],
        },
        'a...a... xa.a .a.a .a.a at.. i.a. .a.a .a.a at.. xaaa taaa xaaa tatt xtat atat xtat at..',
        76,
    )
    # rage: the water comes in
    p.tune(
        'horn',
        9,
        'G3:3 | Eb4:3 | C4:3 | C4:2 -:1 | '
        '-:3 | Eb4:3 | Bb3:2 Eb4:1 | D4:2 -:1 | '
        'G3:3 | G4:3! | G4:2 D4:1 | Eb4:3 | '
        'C4:3 | B3:3 | G3:3 | -:3',
        84,
    )
    p.tune('horn', 25, w1, 92, -12)
    p.tune('horn', 41, t1, 94, -12)
    p.tune('horn', 57, w1, 100, -12)
    low = (
        'C3:3! | -:3 | F2:3 | C3:2 -:1 | '
        'F3:3 | Eb3:3 | Eb3:2 Bb2:1 | G2:2 -:1 | '
        'C3:3! | Eb3:3 | D3:3 | C3:3 | '
        'Eb3:3 | D3:2 B2:1 | C3:3 | -:3'
    )
    p.tune('trombones', 9, low, 88)
    p.tune('trombones', 25, low, 90)
    p.tune(
        'trombones',
        41,
        'Eb3:3! | F3:3 | G3:3 | Eb3:2 -:1 | '
        'C3:3 | Ab3:3! | Eb3:3 | -:3 | '
        'D3:3 | F3:3 | G3:3! | Eb3:2 -:1 | '
        'Ab3:3 | G3:3 | F3:3 | D3:2 -:1',
        92,
    )
    p.tune('trombones', 57, low, 98)
    p.pluck(
        'tuba',
        1,
        {'a': [(1, 0, 4)], 'b': [(1, 0, 4), (3, 0, -8)]},
        'a.a.a.aa aaaa aaab aaaa abaa aaaa aaab aaaa abaa aaaa aaaa aaaa abbb aaaa aaab aaaa abaa',
        'F1',
        84,
        1.8,
    )
    p.tune('trumpet', 23, '-:1 G4:1 G4:1 | C5:3!', 88)
    p.tune('trumpet', 39, '-:1 G4:.5 G4:.5 C5:1 | Eb5:3!', 90)
    p.tune('trumpet', 53, '-:3 | -:1 G4:1 B4:1 | D5:3! | -:1 G4:.5 G4:.5 B4:1', 92)
    p.tune('trumpet', 57, w1, 94)
    p.hold(['violas'], 9, 64, 'F3', 'G4', 84)
    p.hold(['violins_trem'], 1, 24, 'G4', 'G5', 74)
    p.hold(['violins_trem'], 41, 32, 'Ab4', 'Ab5', 84)
    c = {
        'a': [(1, 0, 10), (1.5, 0, -10), (2, 2, 0), (2.5, 0, -10), (3, 3, 0), (3.5, 2, -8)],
        'b': [(1, 0, 10), (2, 2, 0), (2.5, 3, -8), (3, 2, 0)],
    }
    p.pluck(
        'cellos_short',
        9,
        c,
        'abab abab abab aab. abab abab abab aab. abab abab abab aabb aaab aaab aaab aab.',
        'C2',
        84,
        0.4,
    )
    p.pluck(
        'bass_short',
        9,
        {'a': [(1, 0, 6)], 'b': [(1, 0, 6), (3, 0, -4)]},
        'aaab aaab aaab aab. aaab aaab aaab aab. abab abab abab abbb abab abab abab abb.',
        'E1',
        86,
        0.5,
    )
    g = {
        'a': [(BIG, [(1, 6)])],
        'b': [(BIG, [(1, 6)]), (SNARE, [(2, -14), (3, -10)])],
        'x': [(BIG, [(1, 14)]), (CRASH, [(1, 0)])],
        'r': [(BIG, [(1, 6)]), (SNARE, [(2, -8), (2.5, -10), (3, -2), (3.25, -10), (3.5, 0)])],
        's': [(SUS, [(1, -2)])],
        'g': [(GONG, [(1, -2)]), (BIG, [(1, 8)])],
    }
    p.beat('war', 1, g, 'g.....sr xbab abar abab abr. xbab abar abab abrs xbab xbab xbab abrr xbab xbar xbab xbr.', 86)
    # the band: six to the bar under a waltz that will not stop
    p.riff(
        1,
        {
            'a': 'A-0.0.A-0.0.', 'b': 'A-0.A-0.B-0.', 'g': '0.0.0.0.0.0.', 'r': 'A-----------', 'q': 'A-----A-B-0.',
            'h': 'A-0.....A-0.', 'e': 'A---B---C---',
        },
        'hghg hgge abab abgb abab abge aqab aqgb aqab aqge rqrq rqgb rqrq rqee aqaq aqgb aqaq aqge',
    )
    p.drum(
        'rock',
        1,
        {
            'a': 'K X.x.....x.x. | S ......X..... | R X.x.x.X.x.x.',
            'b': 'K x...x...x.x. | S ......X...x. | R X.x.x.X.x.x.',
            'd': 'K x.x.x...x.x. | S ......X..... | O X...x...x...',
            's': 'K X...x...x... | S ..X...X...X. | O x...x...x...',
            'h': 'K X.x.....x.x. | S ......X..... | N X.....x.....',
            'f': 'K x.....x..... | S X.x.X....... | T ......X.x... | F ..........X.',
            'n': 'K x.x.x.x.x.x. | S X...X...X.X. | F ..........X.',
        },
        'hhhh hhbf abab abaf abab abdf dbdb dbdf dbdb dsdf sdsd sdsf sdsd ssdn dsds dsdf dsds dsdn',
    )
    p.drum(
        'rock',
        1,
        {'x': 'C X...........', 'z': 'Z X...........', 'y': 'C X..... | Z ....X.'},
        'x.z. x..y x... z..y x... z..y x.z. x..y x.z. x.zy xzxz x.zy xzxz xzxy x.z. x.zy xzxz xzxy',
        108,
    )
    p.pluck(
        'stabs',
        1,
        {
            'a': [(1, (0, 2, 3), 6)],
            'b': [(1, (0, 2, 3), 6), (2.5, (0, 2, 3), 2)],
            'c': [(1, (0, 2, 3), 6), (2, (0, 2, 3), 0), (3, (1, 2, 3), 6)],
        },
        'a.a. a.bc a... a..c a... a.bc a.a. a..c a.a. a.bc a.a. a.bc b.b. b.cc a.a. a.bc b.b. b.cc',
        'C3',
        100,
        0.42,
    )
    run = {
        'a': [(1 + i / 2, t, 8 if i % 3 == 0 else -4) for i, t in enumerate((0, 2, 3, 4, 3, 2))],
        'b': [(1 + i / 2, t, 8 if i % 2 == 0 else -4) for i, t in enumerate((4, 3, 2, 3, 1, 2))],
    }
    p.pluck(
        'violins_short',
        1,
        run,
        'abab abab .... .... .... .... abab abab abab abab .... .... .... .... .... .... .... ....',
        'C4',
        94,
        0.24,
    )
    p.tune('lead', 1, 'C4:3! | Eb4:2 G4:1 | Ab4:3 | C5:2 Bb4:1 | Ab4:3! | F4:2 C5:1 | B4:3 | D5:3!', 108)
    p.tune('lead', 9, w1, 106)
    p.tune('lead', 25, w1, 108)
    p.tune('lead', 41, t1, 110)
    p.tune('lead', 57, w1.replace('C4:3', 'C5:3'), 112)
    p.sing('choir', 1, 'aaaa ' * 18)
    p.drum(
        'rock2',
        1,
        {
            'a': 'K ..x.x.x.x.x. | N X.....X.....',
            'b': 'K ..x.x.x.x.x. | N X.....X..... | F ........X.X.',
            'c': 'F X.x.X.x.X.x. | T ....x...x...',
        },
        'cccc cccc ' + 'aaab ' * 16,
        98,
    )
    p.save(
        style='game/battle',
        whole=(
            'An elephant of a ballroom, its mosaic floor dissolving; the dancers flutter past the shutters and '
            'nobody has told the band.'
        ),
        gives=[
            ('form', 'a waltz in sixteen-bar turns that will not stop for the flood', 'all'),
            ('sounds', 'a wet psaltery and wine glasses under polite violins', 'base layer'),
            ('harmony', 'the floor tilts: a flat second chord where home should be', 'turn'),
        ],
    )


@piece


def dawn():
    p = Piece(
        'dawn',
        'Lamps Along the Road',
        40,
        [[0, 80], [21, 76], [24, 82], [45, 77], [48, 84], [69, 80], [72, 86], [93, 78], [96, 80], [114, 72]],
        (3, 4),
        [
            ('morning', 8, 'recorder and harp'),
            ('home', 8, 'cello, in the major'),
            ('road', 8, 'second strain'),
            ('all', 8, 'everyone who came along'),
            ('lamp', 8, 'one lamp left'),
        ],
        tail=7,
        lufs=-19,
        c80=8,
    )
    for a in (
        'recorder', 'cello', 'harp', 'alto_flute', 'fiddle', 'violins', 'violas', 'viola', 'horn', 'bass_pizz', 'low',
        'chimes', 'timpani',
    ):
        p.player(a, {'low': 'bass'}.get(a))
    p.player('drum', 'hand', gain=-4)
    T = 'D | G | A | F#m | D | G | A | D'
    p.chords(1, T)
    p.chords(9, T)
    p.chords(17, 'Bm | F#m | G | D | Em | D/F# | G | A')
    p.chords(25, T)
    p.chords(33, 'G | D/F# | Em | D | G | A | D | D')
    m = (
        'D4:2 A3:1 | G4:2! F#4:1 | E4:1.5 F#4:.5 E4:1 | C#4:2.5 -:.5 | '
        'D4:2 A3:1 | B4:2! A4:1 | G4:1.5 F#4:.5 E4:1 | D4:2.5 -:.5'
    )
    p.tune('recorder', 1, m, 66, 12)
    p.tune('cello', 9, m, 80, -12)
    p.tune('violins', 25, m, 88, 12)
    p.tune('horn', 25, m, 80, 0 - 12 + 12)
    p.tune('cello', 25, 'D3:3 | B3:2 G3:1 | C#4:2 A3:1 | A3:3 | F#3:3 | D4:2! B3:1 | E3:2 G3:1 | F#3:3', 78)
    r = (
        'B4:1 C#5:1 D5:1 | F#5:2! E5:1 | D5:1.5 B4:.5 G4:1 | A4:2.5 -:.5 | '
        'G4:1 A4:1 B4:1 | D5:2! A4:1 | B4:1 A4:1 G4:1 | A4:2 C#5:1'
    )
    p.tune('fiddle', 17, r, 82)
    p.tune('alto_flute', 17, 'F#4:3 | A4:3 | B4:2 G4:1 | F#4:3 | E4:3 | F#4:2 D4:1 | D5:3 | C#5:2 E4:1', 64)
    p.tune('alto_flute', 9, '-:3 | -:3 | -:3 | -:1 A4:1 C#5:1 | F#4:3 | -:3 | -:3 | -:1 F#4:1 A4:1', 60)
    p.tune(
        'fiddle',
        25,
        'F#5:3 | -:1 B4:1 D5:1 | C#5:3 | -:1 A4:1 F#5:1! | A5:3 | G5:2 D5:1 | C#5:1 D5:1 E5:1 | F#5:2.5 -:.5',
        72,
    )
    p.tune('cello', 33, 'B2:1 D3:1 G3:1 | F#3:2 D3:1 | E3:3 | -:2 A2:1 | D3:2 A2:1 | -:3 | D3:3 | -:3', 68)
    p.tune('recorder', 33, '-:3 | -:3 | G4:1.5 F#4:.5 E4:1 | D4:3 | -:3 | E4:1.5 F#4:.5 E4:1 | D4:3 | -:3', 60, 12)
    fig = {
        'a': [(1, 0, 4), (2, 2, -5), (2.5, 3, -7), (3, 4, -3)],
        'b': [(1, 0, 4), (1.5, 2, -6), (2, 3, -4), (2.5, 4, -5), (3, 5, 0), (3.5, 4, -8)],
        'c': [(1, 0, 2)],
        'd': [(1, (0, 2, 3, 4), 2)],
        'e': [(1, 0, 3), (2.5, 3, -5), (3, 4, -4)],
    }
    p.pluck('harp', 1, fig, 'cece aeac aeab aeba babe abeb bbab bbad eac. dcd.', 'G2', 58)
    p.hold(['violas'], 17, 16, 'D3', 'E4', 60)
    p.hold(['viola'], 9, 8, 'F#3', 'D4', 48)
    p.tune('horn', 17, 'D4:3 | C#4:3 | B3:3 | D4:2 A3:1 | B3:3 | A3:3 | D4:2 B3:1 | C#4:3', 62)
    p.pluck(
        'bass_pizz',
        9,
        {'a': [(1, 0, 0)], 'b': [(1, 0, 0), (3, 2, -10)]},
        'aaab aaab abab aabb .... .... aaa. a.a.',
        'E1',
        66,
        2.2,
    )
    p.pluck('low', 25, {'a': [(1, 0, 0)]}, 'aaaa aaaa', 'E1', 74, 2.8)
    p.pluck(
        'timpani',
        24,
        {'a': [(1, 0, 0)], 'r': [(1, 0, -14), (1.5, 0, -12), (2, 0, -8), (2.5, 0, -6), (3, 0, 0), (3.5, 0, 0)]},
        'r a.a. a.ar'.replace('ar', 'aa'),
        'D2',
        72,
        2,
    )
    p.beat(
        'drum',
        17,
        {
            'a': [(FRAME, [(1, 0)]), (SMALL, [(3, -18)])],
            'b': [(FRAME, [(1, 0)]), (SMALL, [(2, -20), (2.5, -22), (3, -14)])],
        },
        'a.ab a.bb abab abbb',
        66,
    )
    p.tune('chimes', 8, '-:1 A5:2', 44)
    p.tune('chimes', 32, '-:2 D6:1', 46)
    p.tune('chimes', 39, 'F#5:3 | -:1 A5:2', 40)
    p.save(
        style='game/town',
        whole=(
            'A blanket on a haystack at first light, a duck in the mud, turquoise sky; everyone smells of smoke and '
            'nutmeg and nobody wants to go in yet.'
        ),
        gives=[
            ('form', 'each friend takes the tune in turn before all play', 'morning to all'),
            ('dynamics', 'it ends on one small lamp and not on a fanfare', 'lamp'),
            ('sounds', 'the hub\'s own players come back first', 'morning, home'),
        ],
    )


@piece


def fall():
    p = Piece(
        'fall',
        'One Wick Short',
        6,
        [[0, 66], [12, 58], [16, 50]],
        (3, 4),
        [('out', 6, 'the figure, unfinished')],
        tail=7,
        lufs=-20,
        c80=6,
    )
    for a in ('cello', 'bass', 'harp', 'viola'):
        p.player(a)
    p.player('drum', 'kit', gain=-3)
    p.chords(1, 'Dm | Bb | Gm | Am | Dm | Dm')
    p.tune('cello', 1, 'D3:2! A2:1 | F3:2.5 E3:.5 | D3:1.5 Bb2:1.5 | A2:3 | D2:3, | -:3', 82)
    p.tune('bass', 1, 'D2:3 | Bb1:3 | G1:3 | A1:3 | D2:3, | D2:3,', 60)
    p.tune('viola', 2, 'F4:3 | D4:3 | C4:3 | A3:3', 50)
    p.tune('harp', 4, '-:2 E4:1 | D4:3 | -:3', 50)
    p.beat('drum', 1, {'a': [(BIG, [(1, 0)])]}, 'a...a.', 66)
    p.save(
        loop=False,
        style='game/town',
        whole=(
            'A thimble of oil left in the attic, a badge dropped on the stair; the rickshaw trudges off without its '
            'rider.'
        ),
        gives=[
            ('form', 'the tune loses its last note', 'out'),
            ('dynamics', 'no crash, only less', 'out'),
            ('sounds', 'the hub\'s cello, alone again', 'cello'),
        ],
    )
