# Lampwright: final evidence (2026-12-22)

Checked against the threejs-game-skills QA list. Everything here was measured on this machine.

## Frame rate
Production build, headless Edge, 1920x1080, Intel UHD Graphics, medium tier.

| Scene | fps | p95 ms | worst ms | draws | triangles |
|---|---|---|---|---|---|
| Sunken Wood | 59.6 | 16.8 | 49.9 | 58 | 129,628 |
| Brass Necropolis | 59.8 | 16.8 | 33.3 | 74 | 107,544 |
| Tidal Abyss | 60 | 16.8 | 16.9 | 57 | 88,054 |
| Hesk | 60 | 16.8 | 16.9 | 41 | 138,240 |
| Cinder & Rime | 60 | 16.8 | 17.6 | 45 | 93,326 |
| Orrhal | 60 | 16.8 | 17.1 | 42 | 95,304 |

Budgets: desktop 300 draws / 750k triangles, mobile 150 / 300k. Both met. No physical phone was measured.

## Play-tests (automatic player, life refilled, no exceptions)
- After the last balance change: cleaver and bow finished full 24-chamber runs in 14.1 and 26.4 simulated minutes. Censers won from the realm 2 boss onward; bow beat Orrhal in 3 minutes.
- Before it: daggers, and fists with every Vow raised, also finished full runs. Staff was only tested on the final fight in this round.
- With normal life the automatic player died in chambers 3 and 5. No person has played a full run, so real difficulty is unproven.
- All 12 charged moves fire. They release on their own when full, 0.58 to 1.38 s after the button goes down.

## After adding PixelFX (same day)
- Same frame-rate test with the layer on: 59.6 to 60.1 fps in all six scenes, p95 16.8 ms, worst frame 49.9 ms, at most 71 draws, 13 textures.
- Full runs won with daggers and staff, no exceptions.
- With the setting off the atlas is never downloaded. Switching it on in the menu loads it and effects play straight away.
- The image metrics and scorecard below were taken before this layer was added.

## Balance changes made from these tests
- Vampiric elites healed 60 to 156% of their life per fight: heal per hit 12% -> 4% of max life.
- Elite life multiplier 2.1 -> 1.8. Shield foes now have a guard break.
- Orrhal base life 7600 -> 4300 (17,028 after realm scaling).
- Damage per second on Orrhal, 4 runs each, noisy: censers 143, fists 122, cleaver 110, daggers 104, staff 100, bow 90.

## Input, menus, audio
- Desktop 1920x1080 and phone 844x390 / 390x844 (emulated): menus fit, pause, death and return to hub work, no page errors. Portrait was last run before the balance change.
- Fights made louder and fuller (2026-12-23). Same test, before and after, RMS in dB: music in a normal fight, median -34 to -22; effects in it, average -27 to -18; effects in a boss fight, average -23 to -15. The battle layer went from -20.5 LUFS with a range of 9.4 to -13.3 with 4.1; the exploring layer stays near -25, so the start of a fight is a jump of about 11 dB. All 48 effects produce signal, none goes over full scale, every loop joins without a click. Measured only, not judged by ear.
- `bossflow` prints "exit never shown" for the first two realms because it never picks the boss reward, which is what opens the doors. The full run passes them.
- Gamepad code exists but was never run with a controller.

## Image metrics (six fight frames)
| Metric | Target | Range |
|---|---|---|
| Colour entropy | >= 3.0 | 3.96 - 4.93 |
| Dominant colour share | <= 0.6 | 0.15 - 0.23 |
| Edge density | >= 0.04 | 0.134 - 0.207 |
| Luminance contrast | >= 60 | 109 - 167 |

The titles in `final.jpg` lag behind the scene because the test runs faster than real time.

## Scorecard (self-assessed, 0 to 3)
Art direction 3, hero 2, enemies 2, rewards 2, world 2, materials 2, lighting 3, effects 3, interface 3, performance evidence 3. Average 2.5 (target: each >= 2, average >= 2.3).

## Second update: maps, ranks, afflictions, difficulty, growth (2026-12-22)
The sections above describe the first version. This one describes the current build.

**Maps.** 644 generated chambers: no fallback layouts, no two alike. A walker reached all 216 targets (doors and random spots) across the 13 patterns. That walk found a routing bug, foes sent up the side of a staircase, which is fixed.

**Frame rate.** Production build, 1920x1080, Intel UHD Graphics, medium tier, Medium difficulty.

| Scene | fps | p95 ms | worst ms |
|---|---|---|---|
| Sunken Wood | 57.6 | 17.0 | 34.4 |
| Brass Necropolis | 58.6 | 16.8 | 103.4 |
| Tidal Abyss | 60 | 16.9 | 20.2 |
| Hesk | 56.7 | 16.8 | 100 |
| Cinder & Rime | 58.6 | 16.8 | 115.6 |
| Orrhal | 60 | 16.8 | 24.3 |

One frame of about 0.1 s remains in some scenes. In a separate trace the 0.1 s frames fell at the chamber change, behind the closed iris. Render resolution settled at 80 to 95% here; heavier runs dropped to 63%.

**Play-tests** (automatic player, life refilled): full 24-chamber runs won with all six weapons, across all four difficulties, no errors. At most 89 draws and 275k triangles.

**Difficulty** (automatic player, normal life): fell in chambers 5-8 on Easy, 2-5 on Medium, 1-2 on Hard, 1 on Hell. The order is right. The player is clumsy, so the absolute level is unproven.

**Rank shares** Stray/Fell/Dread/Crowned: Easy 60/31/5/4, Medium 56/29/9/6, Hard 54/28/11/8, Hell 50/25/15/10. Wave caps never broken.

**Afflictions.** Each new foe landed its own affliction on a hero who does not dodge. Reduced motion removes shake, hit freeze, colour split and the dizzy warp.

**Screens.** All menus fit at 1600x900, 844x390 and 390x844. No physical phone or gamepad was tested.

## Third update: medieval interface (2026-12-22)
**Speed.** Production build, 1920x1080, Intel UHD Graphics. "Plain" is the same build with only `skin.css` removed. Runs were made one after another.

| Run | fps over six scenes | Render resolution |
|---|---|---|
| New look, first version | 47.5 to 58.2 | 62 to 80% |
| New look, HUD filters removed | 58.2 to 60 | 74 to 76% |
| Plain | 55.8 to 60 | 74 to 76% |
| New look again | 55.2 to 60 | 62 to 68% |

Runs vary a lot on this machine. In one fight with the two looks alternated (8 pairs, GPU overloaded on purpose), the new look cost 1.05 ms more per frame, standard error 0.43. So it is slightly heavier, and in some runs the game answers by lowering its render resolution.

**Readability.** Text in nine menus and card screens is at least 4.5:1 against its parchment or leather. Buttons, tabs and star cards were left out of that measurement.

**Screens.** Menus fit at 1600x900, 844x390 and 390x844 (emulated); long ones scroll. No physical phone was tested.

**Fixed on the way.** A living boss's life bar flickered to its "dead" look whenever its life changed. Boss dialogue covered the boss's title. The Reduced motion setting now also stops HUD animations.

## Boss redesign (22 December 2026)

Development server, headless Edge, Intel UHD Graphics, 1920x1080, automatic resolution scale 0.62 to 0.95.

| Boss | fps | Median ms | 95% ms | Worst ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|
| Vesper | 59.4 | 16.7 | 16.8 | 33 | 49 | 151,738 |
| Groth | 59.4 | 16.7 | 16.8 | 33 | 49 | 274,321 |
| Hesk | 60 | 16.7 | 16.8 | 22 | 45 | 196,986 |
| Ossuar | 57.2 | 16.7 | 16.8 | 234 | 45 | 151,106 |
| Vharok | 60 | 16.7 | 16.8 | 17 | 45 | about 184,000 |
| Cinder & Rime | 59.8 | 16.7 | 16.8 | 33 | 51 | 147,940 |
| Ormgrath | 60 | 16.7 | 16.8 | 20 | 45 | 159,620 |
| Ygrith | 60 | 16.7 | 16.8 | 17 | 48 | 170,148 |
| Orrhal | 60 | 16.7 | 16.8 | 18 | 43 | 131,782 |

- One-off long frames: Groth 381 ms in one of three runs, Ossuar 234 ms in one of two. Cause not found.
- All 77 attacks ran without errors. A bot that cannot die beat every boss with staff and bow in 38 to 214 seconds after tuning.
- Six full 24-chamber runs won with 0 errors: six weapons, all four difficulties.
- Entrance skip tried at three moments in all nine halls. 60 new runs: each hall drawn 17 to 22 times, no hall twice in a row.
- Entering a hall takes 0.2 to 0.5 s, hidden by the wipe.
- Not tested: difficulty with human players, a physical phone, a gamepad.

## The isle and the Ninefold Spire (23 December 2026)
- `plan.mjs`: every station, home, lamp and crate on the isle can be reached; the 4 Spire rooms pass on 40 seeds each.
- `keys.mjs`: with real key presses, talk, take an errand, open the board, travel, walk from the court to the Spire's door (8.1 s) and go in.
- `errands.mjs`: all 23 errands listen for an event the game sends; the lamp and crate errands were finished on the isle.
- `climb.mjs`: Three Floors cleared from start to end. All Nine was checked in two overlapping parts (floors 1 to 7, then 6 to 9 with its ending), because one test is limited to a minute. Bosses were felled by the test, not fought, so difficulty is unproven.
- `death.mjs`: falling, waking at the door, floor 12 of No Roof, then a normal run.
- `exit.mjs`: after each of the six bosses of the first two realms the way down opens and leads on.
- Isle speed on this computer (Intel UHD, medium): 60 fps at 1080p once settled (53 in the first seconds), 121 draws, 225k triangles.
- Spire halls at 720p: 59 to 60 fps.
- Phones: menus checked at 844x390 and 390x844 in an emulated phone, not on a real one.

## Six heroes, one weapon each (23 December 2026)
- `kits.mjs`: all 6 heroes, every Aspect, Technique, Calling step, Mastery node and second Nova one at a time, then all together, with every move. 0 errors after one crash was fixed (Maren's Keeper lesson).
- `soak.mjs`: six full 24-chamber runs in god mode, one per hero, all reached Dawn, 0 errors. God mode refills life, so survival is unproven.
- `power.mjs`: after tuning, bot times against a boss were 49 to 58 s (Maren) and 42 to 52 s (Odo) in the chapel. Largest gap in one hall: Bram 161 s, Odo 72 s (foundry, one seed). Bram had the fewest life refills in the full runs (9; the others 23 to 50).
- `oldsave.mjs`: a save with the old weapons, forms, Nova and errands opens with its progress kept.
- `heropages`, `growthui`: hero, Mastery, Nova and choice screens looked at on desktop and on emulated phones.
- Frame rate at 1080p (Intel UHD, medium): 59 to 60 fps in ten of twelve halls, 56 and 55 in Ormgrath's and Orrhal's.
- Not tested: balance with human players, a physical phone, a gamepad.

## Speech, Defense, dashes, Nerys and saving (23 December 2026)
- `bark.mjs`: boss speech measured in four halls on three screen sizes. It sits right under the life bar and clear of the hero.
- `kits.mjs`: all 7 heroes with every Aspect, Technique, Calling step, Mastery node and Nova, 0 errors.
- `power.mjs`: Nerys felled Vesper in 48 to 71 s after tuning; the other six took 33 to 74 s (two seeds each).
- `bosses.mjs`: Nerys beat eight of the nine bosses in god mode, 56 to 164 s, 0 errors (Vesper through `power.mjs`). `soak.mjs`: a full 24-chamber run in god mode with each of the seven, all reached Dawn, 0 errors.
- `resume.mjs`: a run in chamber 13, the Spire's gatehall, a floor and a landing were left by reloading the page and came back identical (hero, build, foes, doors, seed). Ash won since the checkpoint was not counted twice. Death cleared the run. A damaged save fell back on the spare copy; a bad file was refused.
- `oldsave.mjs`: a save from before the heroes still opens.
- Frame rate at 720p (Intel UHD): 56 to 60 fps in the twelve fights measured.
- `keys.mjs`: passed when run alone; one run straight after the heavy tests stopped short of the Spire's door.
- Not tested: balance with human players, a physical phone, a gamepad, saving in other browsers than Edge.
