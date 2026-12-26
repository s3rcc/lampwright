---
name: lampwright-effects
description: How visual effects (VFX) are made in Lampwright - PixelFX pixel art for hits, blasts, slashes, beams, deaths, heals and boss attacks, plus floor warnings, particles and light. Use it before adding or changing any effect in this repository.
---

# Effects of Lampwright

PixelFX is the look of every effect. **First read its own skill, `node_modules/pixelfx/skills/pixelfx/SKILL.md`** (it is there after `npm install`), then "Effects" in section 9 of `DESIGN.md`. Do not replace the style with smooth glows, sprites from elsewhere or an image generator.

## Rules

1. **Layers:** a small white-hot core, the full colour, a deeper neighbour of it (never black), glow in steps, light on the floor, sparks, then thin smoke.
2. **No outlines and no flat fills.** An edge comes from noise and light and breaks up into single pixels.
3. **White only in the core.** Many hits at once must not become a white blob: give a hit effect that comes often a limit in `CAP` in `src/render/pixelfx.js`.
4. **Its size is the area that hits.** Use `fx.fit(name, radius)`.
5. **Warnings on the floor stay plain and red,** so that they are never taken for decoration, and no effect may cover them.
6. **Earth, wood and bone** have their own colour (`DUST`, `WOOD` in `src/game/bosses/ink.js`) and give no light.
7. **The camera looks down.** What spreads over the floor lies flat; what flies up is foreshortened.
8. Pixel size, colour ramp, dither and glow steps are shared in `src/render/tone.js`. Change the look there or not at all.
9. An effect decides nothing. The rules must give the same result without it.
10. **No 3D models in an effect.** Whoever rides in a wave or flies out of a blast is pixel art from `tools/art`, made of light, smoke and noise like the rest. The ferry of Nerys in `prow.js` is older than this rule: do not copy it.

## Which tool

| You need | Use | Drawn in |
|---|---|---|
| hit, blast, death, heal, splash | `fx.px(name, …)` with a ready PixelFX effect | the list in `tools/bake-pixelfx.mjs`, then `npm run bake:fx` |
| a slash, stab, pool or boss attack of its own | `fx.art` once, `fx.show` this frame, `fx.row` along a line | `tools/art`, then `npm run bake:art` |
| rings, beams, breath that change size | `fx.band`, `fx.ray`, `fx.gout`, `fx.ripple`, `fx.flare` | worked out per pixel in `src/render/flow.js` |
| a wave that rolls through the room | `fx.roller`; for a hero's move `breaker()` in `src/game/heroes/forms/ink.js`, with fish | `src/render/roller.js` |
| the bow wave of Nerys's ferry | `fx.prow`; for a hero's move `roll()` in `src/game/heroes/nerys.js` | `src/render/prow.js` |
| the wave that took Odo's choir | `fx.choir`; for a hero's move `organ()` in `src/game/heroes/odo.js`, with the souls and the burning wreck | `src/render/choir.js` |
| a light that marks a place | `fx.shaft`, `gateLight` in `src/game/lights.js` | |
| sparks, dust, glow, floor marks, numbers | `fx.burst`, `fx.glow`, `fx.pool`, `fx.wave`, `fx.number` | `src/render/fx.js` |

Look through the ready PixelFX effects before you draw one. The comments at the top of `src/render/art.js` and `src/render/flow.js` explain every argument.

Where it is called: hits and wounds in `src/game/combat/feedback.js`, attacks of foes in their own files, moves of heroes in `src/game/heroes`.

## Drawing one

1. Say what it is made of, where it comes from, how long it lasts, and when it is strongest. Nearly always it is there at once and fades slowly.
2. Draw it in `tools/art` with the helpers in `tools/art/kit.mjs`. It is painted in eight greys; the game adds the colour, so one drawing serves every star. How it stands is part of the drawing: `lay`, `along`, `stand` or `wall`.
3. Look at a sheet: `SHEET=out.png ONLY=name node tools/bake-art.mjs`. Improve it, look again. The first draft is never the final one.
4. Add a new drawing at the end of the list in `tools/bake-art.mjs`: co-op sends drawings by number. Bake, run Prettier on `src/render/art-data.js`, then look at it in the game: `LIST=hero.aspect` with `tests/formsheet.mjs`, `TH=hall` with `tests/bosssheet.mjs`.
5. In co-op friends see it too. Check with `tests/arttape.mjs`.

Never edit `src/assets/art.webp`, `src/assets/pixelfx.webp` or the `-data.js` files beside `src/render/art.js` by hand.

## Speed and seeds

- One draw call serves all effects of a kind. Do not create meshes, materials or arrays for each effect or frame.
- `tests/framecost.mjs` times the same fight frame by frame. Compare before and after.
- `tests/hitch.mjs` finds the frames that take too long on entering a place. A new shader program that a run needs and the isle does not belongs in `src/render/ready.js`.
- `fx.burst` takes numbers from the same random stream as the rules, so a new one in a fight changes the golden recording. If that was asked for, record again and say so. For chance in new drawing code use `Math.random()`, never `rnd()`.
- Respect the setting for reduced motion: shake and stopping time only through `fx.shake` and `hitstop`.
