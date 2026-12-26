# Music and sound sources

| File | What it holds |
|---|---|
| `score.py`, `score_bosses.py`, `score_relit.py` | the music, written as notes by bar; the last one for the second forms of the bosses |
| `kit.py` | the players (which recorded instrument, where it sits) and the small helpers the scores use |
| `effects.py` | the 72 effects and 4 beds, as layers of recordings; `WEIGHT` holds what makes the fight sounds big |
| `pack.py` | turns finished renders into `public/audio` and `src/audio/library.json` |

The game does not need any of this to run or build. It is only for changing the sound.

## Setup

About 12 GB, all outside this repository: the [music-production](https://github.com/owoevan-dev/music-skill) and
[sound-effects](https://github.com/owoevan-dev/sfx-skill) skills in `~/.claude/skills`, all their instruments (`fetch_soundbanks.py`) and the
FSD50K library, which can go in any folder, and FFmpeg on the `PATH`. Their location is set by these variables:

| Variable | Points at |
|---|---|
| `MUSIC_SKILL_CONFIG` | the configuration `fetch_soundbanks.py` wrote |
| `SFX_SKILL_LIBRARY` | the imported FSD50K library |
| `LAMP_AUDIO` | where renders go (default `~/.music-skill/lampwright2`) |

## Change something

```
python score.py wood                                          # writes song.json for one piece (no name: all)
python <music-production>/scripts/studio.py render <piece>/song.json --output <piece>/r2   # a new folder every time
python effects.py fx.json
python <sound-effects>/scripts/sfx.py render fx.json --output fx_1
python pack.py fx_1                                           # takes the newest render of each piece
```

The sounds of the choosing screen ship in a file of their own (`cards.mp3`). To change them, render only those (`--sound card --sound deal ...`) and run
`python pack.py fx_2 --sheet cards`: nothing else is touched. The same goes for the sounds of the scenes (`foley.mp3`, `--sheet foley`) and of the numbers at the end of a run (`end.mp3`, `--sheet end`) and of the mermaid's instruments (`song.mp3`, `--sheet song`). For a few pieces of music it is
`python pack.py --songs relit_wood,relit_brass`, which needs no effects at all. A full pack needs masters of every effect, so keep the renders.

Loudness is set in `pack.py`, not in the renders: `LOUD` for the layers of a fight, `LEVEL` for the effects.

The band is written with `Piece.band`, `riff` and `drum` in `kit.py`. A riff is one character a step: `0`-`7` a muted stroke that many
steps up the scale, `A`-`H` an open chord, `-` let it ring, `.` silence. Drums are tablature, one row a drum.
