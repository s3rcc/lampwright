---
name: lampwright-art
description: The art style of Lampwright and how its pictures are made - colours, realms, icons, tarot cards, frames, portraits, the woodcut and forged packs, interface materials. Use it before making or changing any picture, colour or interface look in this repository.
---

# Art of Lampwright

Section 9 of `DESIGN.md` is the full direction. Read it before you draw. This is what to hold on to, and how to work.

## The look

*Stained glass at the bottom of the sea.* Near-black surroundings, light in two bands, ink outlines, one strong accent for each realm. Strong glow only for what matters.

| Realm | Ground | Accent |
|---|---|---|
| Sunken Wood | mossy flagstone | teal |
| Brass Necropolis | slabs inlaid with brass | crimson and gold |
| Tidal Abyss | wet basalt | violet and cyan |

- The hero is warm gold. Attacks and warnings of foes are red-pink: keep that colour for them. Each star owns one hue.
- Colours in the world: `src/game/combat/colors.js`. Colours of a realm: `src/world/realms.js`. Rarity: `src/constants/rarity.js`. Do not invent a hex value where one of these fits.

## The interface

An illuminated book with forged fittings, lit from the upper left. One material means one kind of thing: leather board for panels, parchment for reading, tarot cards for choosing, wax seals for rarity, forged metal for life and powers. The table is in `DESIGN.md`.

- Headings are gilt blackletter. Whatever has to be read fast is in the plain face.
- Text on parchment has a contrast of at least 4.5:1.
- Words never stand on strokes.
- Picture first, number second, sentence last.
- The centre of the screen stays clear in a fight.
- A list over the game is a `panel()` from `src/ui/panel.js`; a small box is set in `src/ui/slots.css`. Do not style a new one by hand.

## Two packs of pictures

| Pack | Rule | Made in |
|---|---|---|
| Woodcut (the default) | Knife contours, tapered gouge strokes in from the dark edge, bare paper where light falls, flat pigments from `tools/print/pigments.py`. **No gradients, no glow, no bevel.** Tone is made of lines | `tools/print` |
| Forged | Lit metal, enamel and cloth | `tools/ui-forge.js`, `tools/icon-forge.js`, `tools/arcana-forge.js` |

Nearly every picture exists in both; `tools/print/pack.py` names the few that both share, among them the flat signs of the emote wheel (`tools/signs`, `npm run bake:signs`). The idea is drawn in the forge; the cutter makes the woodcut from its shapes. Never edit a finished image in `src/assets` by hand: the next bake replaces it.

An icon is one object in two or three materials with one bright accent, and can be recognised as a black shape at 24 pixels.

## Making or changing one

Needs the dev server on port 5199, and Python with numpy and Pillow for the woodcuts.

1. Change the drawing in the forge.
2. Look at it as a sheet first: `SHEET=1 ONLY=heart npm run bake:icons`. The sheet goes to `artifacts/shots`.
3. Bake it: `ONLY=heart npm run bake:icons`, or `bake:ui`, `bake:arcana`, `bake:portraits`.
4. Cut the woodcut. `ONLY=heart npm run bake:plates`, then `ONLY=heart python tools/print/pack.py icons` (or `arcana`, `ui`).
5. For portraits: `npm run bake:figures`, then `python tools/print/pack.py portraits`.
6. Icons come before the cards that carry them.
7. Look at it in the game with both packs, on a computer and on a phone: `tests/screens.mjs` takes a picture of every screen; `ART=print` or `ART=forged` chooses the pack.

For a new woodcut technique use the public skill claude-drawing, see `SKILLS.md`.

## Before you say it is done

- Look at the picture yourself, at the size it has in the game. Do not judge it by the code.
- Both packs have it. A picture that is in neither the woodcut pack nor the shared list is a bug.
- `npm run check`, and `tests/panels.mjs` if anything on the screen moved.
