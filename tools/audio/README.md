# Music and sound sources

| File | What it holds |
|---|---|
| `score.py`, `score_bosses.py` | the music, written as notes by bar |
| `kit.py` | the players (which recorded instrument, where it sits) and the small helpers the scores use |
| `effects.py` | the 44 effects and 4 beds, as layers of recordings |
| `pack.py` | turns finished renders into `public/audio` and `src/audio/library.json` |

The game does not need any of this to run or build. It is only for changing the sound.

## Setup

About 12 GB, all outside this repository: the [music-production](https://github.com/owoevan-dev/music-skill) and
[sound-effects](https://github.com/owoevan-dev/sfx-skill) skills in `~/.claude/skills`, their instruments (`orchestra,world`) and the
FSD50K library in `~/.music-skill`, and FFmpeg. Point `MUSIC_SKILL_CONFIG` at `~/.music-skill/local-config.json`.

## Change something

```
python score.py wood                                          # writes song.json for one piece (no name: all)
python <music-production>/scripts/studio.py render <piece>/song.json --output <piece>/r2   # a new folder every time
python effects.py fx.json
python <sound-effects>/scripts/sfx.py render fx.json --output fx_1
python pack.py fx_1                                           # takes the newest render of each piece
```

Renders go to `LAMP_AUDIO` (default `~/.music-skill/lampwright2`). Loudness is set in `pack.py`, not in the renders.
