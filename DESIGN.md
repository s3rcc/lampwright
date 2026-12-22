# LAMPWRIGHT — Game Design Plan

An isometric 3D action roguelike for the browser. The structure follows the Hades school
(tight dash combat, build-crafting through patron blessings, a hub that remembers you);
the world, characters, names, art and music are original.

---

## 1. Premise

The Sun did not set. It was *drowned*. Orrhal, the Tide King, dragged it into the Underdeep,
and every star that dived after it went dark.

You are **Maren, the last Lampwright**. Your lantern can still hold a spark, and the fallen
stars will lend you theirs. Go down through three drowned realms, reach the King, and relight the Sun.
When you die, your lantern gutters and you wake in the **Lamphouse**, a little warmer than before.

**Pillars**
1. *Every press answers instantly.* Dash cancels everything; inputs are buffered; hits have weight.
2. *Every run is a different build.* Weapon x form x temperings x stars x duos.
3. *Light against dark.* Danger, power and reward are always the brightest thing on screen.

---

## 2. Core loop

```
Lamphouse (hub) -> pick weapon, form, constellations, relic, vows, difficulty
   -> 3 realms x 8 generated chambers:  fight -> coins, Wicks, reward -> choose the next door by its reward
      -> realm guardian (boss) -> next realm -> Tide King
   -> death or victory -> spend Ash and Starshards -> again
```

| Chamber | Content |
|---|---|
| 1 | Combat, guaranteed star Kindling |
| 2-3 | Choice of 2-3 doors, reward shown on each |
| 4 | Miniboss door or Wanderer (story event) door |
| 5-6 | Door choice, elites start to appear |
| 7 | Respite: shop + healing spring |
| 8 | Boss |

**Door rewards:** Kindling (a named star), Tempering (weapon mod), Stardust (level up a Kindling),
Heartwick (+max life), Lumen Vial (+max Lumen), Glints (gold), Ash / Starshard (permanent).

---

## 3. Controls

| Action | Keyboard + mouse | Gamepad |
|---|---|---|
| Move / aim | WASD / mouse | Left stick / right stick |
| Attack — tap: combo, hold: Ω attack | Left mouse | X |
| Special — tap, hold: Ω special | Right mouse | Y |
| Lantern Cast — tap, hold: Ω cast | Q | B |
| Dash (hold to sprint) | Space / Shift | A |
| Nova (ultimate) | F | RT |
| Interact | E | RB |
| Build / pause | Tab / Esc | Start |

---

## 4. Combat model

- **Life** 100. No natural regeneration. **Second Wick** revives once per charge.
- **Lumen** 60. Ω moves spend it; it refills slowly, faster once out of combat.
- **Dash**: 0.20 s with invulnerability, cancels any action. Sprint while held.
- **Ω moves**: hold to channel. Movement slows, a ring fills, release at full to unleash.
- **Nova**: charges from damage dealt. Four variants found during a run.
- **Armour** (gold bar) prevents stagger until broken. Bosses never stagger, they have phases.
- **Backstab** and **wall slam** give bonus damage.

**Damage order:** base x (1 + sum of additive bonuses) x weapon form x crit x vulnerability x armour / vow modifiers.
All sources flow through one function (`damageEnemy`) so every blessing hooks one place.

**Feel budget per hit:** hit-stop 30-90 ms, white flash, directional sparks, camera kick, layered sound, damage number,
knockback. Crits and kills scale each.

---

## 5. Weapons (6 weapons x 3 forms, 5 temperings each)

| Weapon | Identity | Attack | Special | Ω Attack | Ω Special |
|---|---|---|---|---|---|
| **Wickstaff** | Mid-range all-rounder | 3-hit, last fires a bolt | Exploding orb | Piercing beam | Sun orb, huge blast |
| **Twin Snuffers** | Fast assassin | 5-hit flurry | Knife fan | Blink through foes | Homing knife ring |
| **Gloamcleaver** | Slow heavy | 3 swings, slam | Guarding spin | Whirlwind | Rupture line |
| **Sunstring** | Ranged precision | Quick arrows | Cone volley | Full-draw pierce shot | Arrow rain |
| **Chain Censers** | Wide sweeps, burning ground | Long arcs | Boomerang censer | Orbiting censers | Pillar row |
| **Furnace Fists** | Point-blank pressure | 5 punches | Rising uppercut | Hundred blows | Rocket fists |

**Forms** change stats and one rule each. **Temperings** change how a move works, not only its numbers.

---

## 6. The Fallen Stars (blessings)

Seven patrons. Each has 5 slot Kindlings (Attack, Special, Cast, Dash, Lumen), 4 passives and 1 Legendary.
Nine **Duo** Kindlings need two stars. 79 in total, each in Common / Rare / Epic / Heroic, and each can be levelled.

| Star | Domain | Status |
|---|---|---|
| **Pyrrha**, Ember | Fire | *Scorch* — stacking damage over time |
| **Thalos**, Tide | Water | *Surge* — splash damage and heavy knockback |
| **Voltane**, Storm | Lightning | *Arc* — chains between foes |
| **Nivara**, Frost | Ice | *Chill* — slows, freezes at 8 stacks, then shatters |
| **Morwen**, Moth | Doom | *Hex* — delayed burst |
| **Briar**, Thorn | Hunt | *Crit* — critical strikes and marks |
| **Aurelin**, Dawn | Light | *Dazzle* — weakens foes, sustains you |

---

## 7. Foes, ranks and afflictions

33 ranked foes, 3 minibosses, 9 boss encounters (one per theme, three met per run).

| Rank | Share on Medium | Most per wave | Appears from | Glints |
|---|---|---|---|---|
| Stray | 56% | 8 | chamber 1 | 1-2 |
| Fell | 29% | 4 | chamber 1 or 2 | 3-5 |
| Dread | 9% | 2 | chamber 3 | 8-11 |
| Crowned (any foe, enlarged, armoured, with a twist) | 6% | 1 | chamber 3 | 14-18 |

Shares are measured over 600 planned chambers (`tests/ranks.mjs`). They shift toward Dread and Crowned with depth and difficulty.

**The Sunken Wood** — Husk, Sporecap, Wisp, Thornling, Bark Brute, Veil Moth, Mireling, Hazecap, Snuffer, Lullaby, Bramble Warden. *Miniboss:* Rootmother. **Bosses:** Vesper, Groth, Hesk (see 7a).

**The Brass Necropolis** — Sentinel, Bombard, Saw Hound, Bell Priest, Duelist, Cogwheel, Razorcog, Soot Priest, Scalder, Bell Warden, Red Executor. *Miniboss:* Bell Colossus. **Bosses:** Ossuar, Vharok, Cinder & Rime.

**The Tidal Abyss** — Drowned Knight, Eelcaster, Jelly, Harpooner, Watcher, Reaver Crab, Inkling, Frostfin, Siren, Urchin, The Blind Watcher. *Miniboss:* The Maw. **Bosses:** Ormgrath, Ygrith, Orrhal.

**Anywhere** — Gilt Magpie, a thief that flees with coins. In about 9% of combat chambers.

**Afflictions**

| Name | Effect |
|---|---|
| Gloom | Sight shrinks to a few steps; attack marks still glow |
| Haze | Everything far away is out of focus |
| Mired / Chilled | 40% slower / 25% slower and Dash recovers later |
| Hushed | No Cast, Ω or Nova |
| Dizzy | Steps drift from side to side |
| Rooted | Cannot walk; Dash tears free |
| Scalded / Bleeding | Life drains / drains while moving. Neither can kill |
| Marked | 25% more damage taken |

Rules: one sight affliction at a time, then 4 s of immunity to it. A cleared chamber cures everything.

**Enemy rules:** every attack has a red telegraph; at most ~4 foes attack at once on Medium; off-screen foes never shoot. Ranged foes prefer high ground.

---

## 7a. Bosses

The theme of a floor's second half decides who waits in chamber 8. A floor never repeats the hall it used last run.

| Hall | Boss | Shape | Idea of the fight | Entrance |
|---|---|---|---|---|
| Drowned Chapel | **Vesper**, Abbess of the Drowned Choir | six-armed saint, wheel of candles | patterns to read: censers, floods, a rose of beams | candles light one by one toward a kneeling statue |
| Mushroom Hollow | **Groth**, the Hill That Hungers | giant toad with a forest on its back | leaps, tongue, a gulp that pulls you in | the hill opens an eye |
| Briar Garden | **Hesk**, the Drowned Huntsman | antlered centaur | speed: gallops, spear combos, closing thorns | hooves in the mist, then over the thorns |
| Tomb Row | **Ossuar**, the Gravewright | skeleton giant, waist-deep at the rim | hit the fists after they land; he moves between graves | two hands, then the rest of him |
| The Foundry | **Vharok**, Who Swallowed the Furnace | flying dragon | three phases: ground, strafing runs, a burning floor | a shadow crosses the hall and lands |
| Great Archive | **Cinder & Rime**, the Clockwork Twins | dancers with clock blades | two at once, shared clock attacks | they step down as the hands of the clock |
| Coral Court | **Ormgrath**, the Coil Beneath the Court | sea serpent, 26-joint body | breaches out of the sea, coils around you; the whole body can be hit | lights circle under the floor |
| Wreck of the Mercy | **Ygrith**, Who Took the Mercy | kraken wearing the ship she sank | eight arms over every rail; hit the arms on deck | the ship's bell, arms, then her |
| Crystal Trench | **Orrhal**, the Tide King | drowned king, the Sun behind his ribs | the finale: beams, tides, an eclipse with one safe light | darkness, then a sunrise in a rib cage |

Rules:
- 6 to 10 attacks each, stronger versions and new attacks after a phase change. Every attack is drawn on the floor before it lands.
- Entrances last 5 to 7 seconds and can be skipped with attack, dash or interact after 0.8 s.
- Limbs resting on the floor can be hit (`e.limbs`), so the giants at the rim always give an opening.
- The camera widens to keep the hero low and the boss's head high in the frame.
- Each hall has a landmark 12 to 16 units tall behind the arena, weapons of earlier visitors in the floor, and a curtain of light where you came in. The exit appears after the reward is taken.

## 7b. Generated maps

Every chamber is built from a seed: realm -> theme -> pattern -> terraces and stairs -> cover -> hazards -> dressing -> checks.

- **9 themes:** Drowned Chapel, Mushroom Hollow, Briar Garden; Tomb Row, Gear Foundry, Hall of Hours; Coral Court, The Wreck of the Mercy, Crystal Trench. Each has its own light, floor, props, hazards and favoured foes.
- **13 patterns:** court, dais, split, hill, isles, ring, nave, maze, causeway, cross, keep, terrace, crescent.
- **Height:** terraces with real stairs. Anyone can drop off a ledge; climbing needs the staircase.
- **Cover:** tall pieces block shots and sight, low pieces block feet only. Many break, casks explode.
- **Checks:** at least 93% of the floor must be reachable on foot. A layout that fails is thrown away and drawn again.

---

## 7c. Difficulty and omens

| | Easy | Medium | Hard | Hell |
|---|---|---|---|---|
| Foe life | -25% | 100% | +25% | +55% |
| Foe damage | -35% | 100% | +30% | +70% |
| Foe count | -20% | 100% | +20% | +40% |
| Dread and Crowned | -40% | 100% | +50% | +120% |
| Affliction length | -40% | 100% | +20% | +40% |
| Ash earned | -20% | 100% | +35% | +80% |
| Glints earned | 100% | 100% | +15% | +30% |

About half of eligible doors carry an **omen**, a harder chamber that pays more: Eclipse, Swarm, Gilded, Blood Moon, The Hunt, Brittle.

---

## 7d. Growth inside a run

- **Glints** fall out of foes as coins and fly to the hero. Spent at the Ferry Stall.
- **Blaze:** quick kills in a row raise a multiplier on Glints (steps at 6, 14, 26 and 45).
- **Wicks (levels):** each gives a choice of 3 Sparks from 18, in 4 rarities.
- **Paths:** at Wick 3 choose Keeper (defence), Reaver (speed and kills) or Stargazer (Ω and Nova). Lessons at 6, 9 and 15, capstone at 12.
- **Kindling flare:** 9% chance that an offered blessing rises one rarity.

---

## 8. Permanent progression

- **Ash** (every chamber): weapons and constellation cards.
- **Starshards** (minibosses, bosses): weapon forms and card capacity.
- **Constellations**: 14 cards, equip within a capacity limit.
- **Relics**: 10 trinkets, one per run (7 of them call a chosen star first).
- **Vows of Dusk**: 8 difficulty modifiers, each adding 10% Ash per rank.
- **The Ledger** in the hub: every foe met, 18 Deeds that pay out, best time and depth per difficulty.
- Each star has a first-meeting speech and a pool of later lines. Four wanderer events.

---

## 9. Models and art direction

Look: *stained glass at the bottom of the sea.* Near-black surroundings, two-band cel light, ink outlines, one saturated accent per realm, HDR glow reserved for things that matter.

- All models are **authored in code** (lathes, tapered prisms, extrusions, tubes) with gradient vertex colours — no downloads.
- Each character is one mesh with rigid bone weights (max 24 bones), posed by blended procedural animation.
- Readability: player warm gold; enemy attacks red-pink; each star owns one hue.

| Realm | Ground | Accent | Music |
|---|---|---|---|
| Sunken Wood | mossy flagstone | teal | E minor, 7/8 |
| Brass Necropolis | brass-inlaid slabs | crimson / gold | D hijaz, 4/4, 117 bpm, anvils |
| Tidal Abyss | wet basalt | violet / cyan | C minor, 5/4, harp and choir |

### Boss models and rigs

Bosses are sculpted in code (`src/render/sculpt.js`): capsules, balls and cuts blended into one smooth skin, membranes for wings and fins, then bound to a skeleton of up to 44 joints. `src/render/rig.js` adds two-bone inverse kinematics for legs and arms, spring chains for cloth and hair, and curves that lay a chain of joints along a path (tentacles, the serpent). 11,000 to 29,000 triangles each. Poses are tables per attack, blended at run time.

### Interface: an illuminated book with forged fittings

One material means one kind of thing, and every piece is lit from the upper left.

| Material | Used for |
|---|---|
| Leather board, iron edge, gilt filigree corners | Every panel |
| Torn parchment, dark ink | Anything you read or choose |
| Heraldic shield | A power and the slot it fills |
| Wax seal | Rarity, by colour, with the word beside it |
| Lancet window in stained glass | The star who is speaking |
| Forged mounts and rings | Life, Lumen, Wick, Nova, Cast, afflictions, touch buttons |
| Scroll | "Press E" prompts |

- Headings are gilt blackletter; everything you need to read quickly stays in the plain face.
- Text on parchment uses an ink-dark version of its colour, at least 4.5:1 against the darkest common tone of the leaf.
- Order in a fight: life first, then the goal, then feedback, then flavour. The centre of the screen stays clear.

---

## 10. Sound design

All sound is made by code in `src/audio`, with no audio files. Workers render it while the title screen shows.

- **Theme.** One tune, the Lampwright theme: up a fourth, up a third, one step back. It opens in the Lamphouse, its shape
  seeds every realm melody, the Tidal bosses play it dark on horns, defeat ends on it, and victory turns it to the major.
- **Pieces.** 15: hub, three realms, nine bosses, victory, defeat. Bosses share one piece per realm, and each has its own key,
  pace, lead and extra colour. Melodies, chords and patterns are written out in `scores.js`.
- **Instruments.** 11 modelled ones (lute, harp, santur, bass, strings, short strings, viol, flute, horn, choir, glass, plus a
  bell), rendered every 3 to 5 semitones, and 15 kinds of percussion with several takes each.
- **Layers follow the fight.** Each part has an intensity where it enters. Changes land on the half bar. Bosses under half life
  bring in the upper drums.
- **Effects.** 44, each built from contact, body, weight and tail. Common ones have 3 to 6 takes. Musical ones (coins, blessings,
  menus) are written in D and follow the key of the music, so they never clash.
- **Place.** A quiet looping bed for each realm: fire, wind and drips, furnace, deep water.
- **Mix.** Music, effects and air buses; a hall for music and a small room for effects; big sounds push the music back; menus
  muffle it; glue compressor, then limiter. Sliders are squared so they feel even.

`listen.html` is a listening room for every track and effect. `node tests/score.mjs <song> 12 --wav` mixes a song to a file and
measures level, balance and each instrument.

---

## 11. Technical plan and performance

**Target:** 60 fps at 1080p on integrated graphics, with ~20 foes on screen.

| Technique | Why |
|---|---|
| One draw call per character + outline + shadow | Typical rigs cost 15+ |
| Planar stencil shadows | No shadow map pass, crisp look |
| GPU ring-buffer particles (one draw) | No per-particle CPU work |
| Two instanced batches for telegraphs, projectiles, beams, bars, numbers | One draw each |
| Instanced props, one merged floor | Whole arena in ~15 draws |
| 6 shared light slots, picked per frame | No shader recompiles when lights change |
| Pooled entities, no per-frame allocation in hot paths | No GC stutter |
| Dynamic resolution + 3 quality tiers | Holds frame rate on weak GPUs; the last good resolution is remembered |
| A chamber's foe models are built behind the closed iris | No hitch when a wave arrives |
| Interface art is baked to 22 small images (438 KB), and the fight HUD uses no CSS filters | HUD repaints stay cheap |

```
src/core    state, utils, input, audio (mixer, music director), save
src/audio   dsp, instruments, effects, scores, player, worker
src/render  renderer + post, materials, geometry builder, rig, effects
src/models  player, enemies, bosses, props
src/world   realms, themes, field (height, collision, routes), map generator, arena
src/game    player, weapons, blessings, combat, enemies, bosses, run, hub, meta,
            rules (ranks, difficulty, omens), afflict, setpieces, growth
src/ui      HUD, menus, icons, portraits (style.css = layout, skin.css = materials)
tools       ui-forge.js draws the interface art; `npm run bake:ui` writes src/assets/ui
            (needs the dev server on port 5199)
```

---

## 12. Not in this version

Voice acting, localisation, online features, a hub keeper with branching dialogue.

---

## 13. Quality standard

[threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) is the anchor for this project: its game-feel timings, render budgets, UI rules and QA checklist decide what counts as finished. Results are in `artifacts/final-evidence.md`.

[PixelFX](https://github.com/patch-gg/pixelfx) (MIT) 0.3.1 supplies the pixel-art accents: 15 effects on hits, crits, blocks, blasts, deaths, heals and star powers. `npm run bake:fx` bakes them into one 2048x1204 atlas (`src/assets/pixelfx.png`), storing brightness, coverage and glow so the shader can tint one bake to any star's colour. The whole layer is one draw call, no PixelFX code ships in the game, and Settings > Pixel effects turns it off.

