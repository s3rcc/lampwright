---
name: lampwright-models
description: How the 3D models of Lampwright are built in code, rigged and posed - heroes, weapons, foes, bosses, people, buildings and props - with budgets and checks. Use it before adding or changing any model, skeleton or animation in this repository.
---

# Models of Lampwright

Every model is written in code. No downloaded meshes, no generators, no texture files: colour is a gradient between two vertex colours.

## Shape first

- The outline tells who it is. Foes, heroes and weapons are told apart as black shapes. A hero has one sign of their own: a scarf, a hood, a headstone, antlers, a bell, a boiler, a sou'wester, a crown of candles.
- What a foe does to you can be read from its silhouette and colour before it attacks.
- Put detail into the outline. Leave out faces nobody can see: the camera looks down from +x+z and is far away.
- Light comes from the material in `src/render/materials.js` in two bands, with an ink outline. Do not add a material for one model.
- Glow (`glow` above 1) is for eyes, lamps and cores only.

## Where things are

| What | Model | Notes |
|---|---|---|
| Heroes | `src/models/heroes.js`, `src/models/player.js` | one skeleton, other proportions |
| Weapons | `src/models/weapons.js` | nine, three forms each. Hangs from the wrist, points along +z |
| Thralls | `src/models/thralls.js` | the dead who follow the Necromancer: an entry in `THRALLS`, poses in `poseThrall`. They have a rim of light, foes an ink outline |
| Foes | `src/models/foes.js`, `src/models/foes2.js` | an entry in `FOES`; its poses are `pose` in `src/game/foes` |
| Bosses | `src/models/bosses/` | sculpted with `model()` from `src/render/sculpt.js` |
| People | `src/models/folk.js`, `src/models/folk2.js` | |
| Buildings and things | `src/models/props.js`, `src/models/house.js`, `src/models/landmarks.js` | `addProp(id, make)` from another file; the id must be new |

## The tools

- `src/render/geo.js`: `Geo` joins simple solids into one mesh. `box cyl cone sph dome cap ico oct tor lathe tube ext`. Options: `c` colour, `c2` colour at the bottom, `glow`, `p` place, `r` turn, `s` size. `g.b(bone)` says which bone the next pieces hang on.
- `src/render/sculpt.js`: `Sculpt` for bosses. `cap3`, `ball` and `cut` are blended into one skin by `skin()`; `rope` for tails and tentacles, `web` for wings and fins, `mir` for both sides. Horns, plates and blades are plain `Geo` pieces on top.
- `src/render/rig.js`: `Rig` moves it. `set` turns a bone, `pos` shifts it, `zero` clears the pose, `squash` for weight, `reach` for legs and arms that touch something, `walk` for feet that stay where they stand, `curve` and `spine` for chains.

A skeleton is a table: `head: ['torso', x, y, z]`, the parent and the place relative to it. In a fight an animation is a set of poses that are blended while the game runs. Emotes and scenes are performances: key poses in time, played by a body with weight (see Acting).

## Acting

For emotes (`src/models/emotes.js`), scenes (`moves.js`) and signatures (`signatures.js`). The engine is `src/models/acting/`.

- Say in one line what they are doing and why, then write the keys. The reason decides the pose.
- Gather, do, come to rest. A big move begins with a small one the other way.
- Hips first, then the back, then the arm: put their keys 0.05 to 0.15 s apart, never all at one second. The eyes go before all of them.
- Hands and feet are given as places, not as angles. Feet carry weight or are lifted; they never slide.
- Hold a pose on a breath, not on nothing: two keys that differ a little.
- No two of a kind: change the size or the time of each wave, laugh or clap.
- One performance for nine bodies: look at it on Maren, Bram (wide), Sorrel (low), Odo (floats, no feet) and Ligeia (a tail: `src/models/swim.js` moves it after every pose, so a performance may do with the legs what it likes).
- Two hands on one instrument: give the places and let the arms follow, as `src/models/fiddler.js` does for the violin.
- Judge it from pictures a few frames apart (`tests/scenes.mjs`, `tests/emotes.mjs`), not from the numbers.

## Budgets

Everything is drawn about three times: body, ink, shadow.

| Thing | Limit |
|---|---|
| Bones | 24 for anybody, 44 for a boss |
| Weapon | under 400 triangles on average, 450 for all that a hero holds |
| Boss | 11,000 to 29,000 triangles |
| A whole scene | 300 draw calls and 750,000 triangles; 150 and 300,000 on a phone |

## The steps

1. Look at a neighbour of the same kind and start from its skeleton.
2. Build the big masses, look, then add detail. Two or three rounds are normal.
3. Take pictures from the game: `tests/gallery.mjs` and `tests/zoo.mjs` for foes (add the name to the list in the test), `tests/bosssheet.mjs` for bosses (`TH=hall`), `tests/formsheet.mjs` for heroes and weapons (`LIST=maren.moon`).
4. Test the moves: wind-up, strike, being hit, falling. The wind-up has to be readable before the blow lands.
5. A tall thing behind a map belongs in `skyline` in `src/world/themes.js` only. Check it with `tests/skyline.mjs`.
6. The menus show photographs of the real models. After a change: `npm run bake:portraits`, then `npm run bake:figures` and `python tools/print/pack.py portraits`. `ONLY` limits them, see lampwright-art.

## Before you say it is done

- You have looked at it in the game, moving, next to the hero.
- `npm run check`, `npm run test:golden`, and `tests/fps.mjs` for a boss or anything that stands in numbers.
