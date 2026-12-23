# Lampwright: progress

- Playable from title to victory: 3 realms x 8 chambers, 7 heroes with one weapon each (21 aspects, 56 techniques, 84 mastery nodes, 14 callings, 14 Novas), each with their own Defense and dash, 7 stars, 33 ranked foes, 3 minibosses, 9 bosses (one per theme, 77 attacks, own hall and entrance).
- Generated maps: 9 themes, 13 patterns, terraces, stairs, cover, hazards.
- 4 difficulties, 6 door omens, 10 afflictions, coin drops, Blaze, Sparks, 22 Deeds, the Ledger.
- The Lamphouse isle: 8 places on several levels, 9 people, 23 errands, a map with fast travel.
- The Ninefold Spire: boss rush in random order, 3 floors, 9 floors or endless; gatehall, 3 landings, 3 halls.
- Permanent progression, 10 relics, 8 Vows, shop, 4 events, settings.
- Saves in the browser with a checkpoint at every chamber, Continue on the title, export and import as a file. Ready for a server, which is not built.
- Mouse and keyboard, gamepad and touch. Gamepad has not been tested on real hardware.
- PixelFX accents: 15 baked effects, one draw call, can be switched off in Settings.
- Medieval interface: leather, parchment, shields, wax seals and stained glass, all original art baked by `npm run bake:ui`.
- Sound: 9 written pieces on recorded instruments (a metal band joins the orchestra in fights), 48 effects from field recordings, two layers that follow the fight, listening room at `listen.html`. Sources in `tools/audio`.
- Open: human balance pass, a listening pass by ear.

Tests (debug build, `?debug`): `tests/bot.js` plays runs. `node tests/cdp.mjs tests/<name>.mjs` runs `isle`, `home`, `keys`, `errands` (the island and its people), `climb`, `death`, `exit` (the Spire and leaving a boss), `fps`, `menus`, `soak`, `audio`, `audiofight` (effects against music in live fights), `loops` (loop seams and the effects sheet), `gallery`, `strip`, `metrics`, `pixelfx`, `walk` (every map pattern on foot), `zoo` (each new foe alone), `look` (afflictions, new menus), `balance` (mortal bot per difficulty), `boss` (model close-ups), `intro` (entrances frame by frame), `moves` (every boss attack), `bosses` (bot fights to the end), `heroes` (move sheets), `heropages`, `growthui`, `kits` (every upgrade of a hero, one at a time), `power` (boss times per hero), `oldsave`, `bossflow` and `bossend` (skip, exit, death, variety), `enter` (load cost of each hall), `hudcost` (what the HUD costs per frame; `OLD=1` on the dev server compares it with the plain look). `node tests/mapgen.mjs 14` and `node tests/ranks.mjs` check the generator and the rank shares.
