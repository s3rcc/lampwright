# The skills this game is made with

Two kinds: skills of this project, which ship with the repository, and public skills by other people, which it was built with.

If two of them disagree, the higher one wins: the person you work for, then [AGENTS.md](AGENTS.md) and [DESIGN.md](DESIGN.md), then the project skills, then the public ones.

## Project skills

| Task | Skill |
|---|---|
| Any change to the code | [change-lampwright](.claude/skills/change-lampwright/SKILL.md) |
| Pictures: icons, cards, frames, portraits, colours, the look of a realm | [lampwright-art](.claude/skills/lampwright-art/SKILL.md) |
| Heroes, weapons, foes, bosses, people, buildings in 3D | [lampwright-models](.claude/skills/lampwright-models/SKILL.md) |
| Hits, blasts, slashes, beams, warnings, light | [lampwright-effects](.claude/skills/lampwright-effects/SKILL.md) |
| Music, sound effects, ambience | [lampwright-sound](.claude/skills/lampwright-sound/SKILL.md) |

An agent that does not load skills by itself has to open the file and follow it.

## Public skills

The version is the one this list was checked against (December 2026).

| Skill | For | Version, licence | In this project |
|---|---|---|---|
| [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) | the anchor for the whole game: game feel, graphics, interface, speed, final checks | `def2d5b`, MIT | followed as a guide; `tests/metrics.mjs` measures its visual scorecard |
| [PixelFX](https://github.com/patch-gg/pixelfx) | the style of every effect | `5294518`, MIT | comes with `npm install`; its skill is `node_modules/pixelfx/skills/pixelfx/SKILL.md` |
| [music-production](https://github.com/owoevan-dev/music-skill) | all music | `a1ac2f3`, MIT, three scripts GPL-3.0-or-later | makes the audio files; nothing of it ships |
| [sound-effects](https://github.com/owoevan-dev/sfx-skill) | all effects and ambience | `c28bc08`, MIT | makes the audio files; nothing of it ships |
| [claude-drawing](https://github.com/cloveric/claude-drawing-skill) | the woodcut pictures | `6af36dc`, MIT | its cutting tools are in `tools/print` |

### Which part of threejs-game-skills

| Part | Use it for | Here |
|---|---|---|
| `threejs-game-director`, `threejs-gameplay-systems` | planning, game feel, encounters | our own structure stays: no TypeScript, no scaffold |
| `threejs-aaa-graphics-builder` | light, materials, visual scorecard, budgets | models are written in code |
| `threejs-aaa-vfx-builder` | timing and variety of shapes | the look is PixelFX; do not copy its starter kit in |
| `threejs-game-ui-designer` | layout, touch, fitting text | materials and rules in section 9 of DESIGN.md |
| `threejs-debug-profiler`, `threejs-qa-release` | speed, checks before a release | our tests, see change-lampwright |
| `threejs-3d-generator`, `threejs-image-generator`, `threejs-audio-generator` | not used | they fetch assets from paid services; everything here is made by code or from recordings |

### Read for ideas while designing

Not needed to work on the game. [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache-2.0): `level-design`, `procedural-gen`, `roguelike` for the maps, `game-ui-ux` for the menus. [MengTo's skills](https://github.com/MengTo/Skills): encounters, action combat and rigging for the bosses; `rig-modular-characters` and `game-dev-combat-animation` for how people move in emotes and scenes. [awesome-design-skills](https://github.com/bergside/awesome-design-skills): `fantasy` for the interface. [open-ui](https://github.com/21ar/open-ui): recordings of how other apps handle a gesture or a transition. It names no licence, so look at how something behaves and copy nothing out of it.

## Installing them

Ask the person first: these are programs by other people, and the sound skills need about 12 GB of instruments and recordings.

```
npx skills add majidmanzarpour/threejs-game-skills
git clone https://github.com/cloveric/claude-drawing-skill.git ~/.claude/skills/claude-drawing
```

For music and sound, clone the two repositories and copy `skills/music-production` and `skills/sound-effects` into `~/.claude/skills`. The rest of the setup is in [tools/audio/README.md](tools/audio/README.md).
