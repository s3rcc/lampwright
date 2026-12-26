# LAMPWRIGHT — Game Design Plan

An isometric 3D action roguelike for the browser. The structure follows the Hades school
(tight dash combat, build-crafting through patron blessings, a hub that remembers you);
the world, characters, names, art and music are original.

---

## 1. Premise

The Sun did not set. It was *drowned*. Orrhal, the Tide King, dragged it into the Underdeep,
and every star that dived after it went dark.

You are one of **nine Lampwrights**, Maren first among them. Your lantern can still hold a spark, and the fallen
stars will lend you theirs. Go down through three drowned realms, reach the King, and relight the Sun.
When you die, your lantern gutters and you wake in the **Lamphouse**, a little warmer than before.

**Pillars**
1. *Every press answers instantly.* Dash cancels everything; inputs are buffered; hits have weight.
2. *Every run is a different build.* Hero x aspect x Techniques x Calling x stars x duos.
3. *Light against dark.* Danger, power and reward are always the brightest thing on screen.

---

## 2. Core loop

```
Lamphouse (hub) -> pick a hero and aspect, constellations, relic, vows, difficulty
   -> 3 realms x 8 generated chambers:  fight -> coins, Wicks, reward -> choose the next door by its reward
      -> realm guardian (boss) -> next realm -> Tide King
   -> death or victory -> spend Ash and Starshards -> again
```

| Chamber | Content |
|---|---|
| 1 | Combat, guaranteed star Kindling |
| 2-3 | Choice of 2-3 doors, reward shown on each |
| 4 | Miniboss door, Wanderer (story event) door, or the door to the One-Armed Saint (4a) |
| 5-6 | Door choice, elites start to appear |
| 7 | Respite: shop + healing spring |
| 8 | Boss |

**Door rewards:** Kindling (a named star), Technique (changes one of your moves), Stardust (level up a Kindling),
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
| Second hand: bring out what is in it, or put it away | R | LB |
| Build / pause | Tab / Esc | Start |
| Emote wheel: hold, point, let go; or tap, then pick | B, mouse | D-pad down, right stick |
| With friends: chat, voice, point | Enter, V, G | |

### Emotes and emoji
Two ways to say something without words, alone or with friends. Neither changes a fight.

- **Nine emotes** the hero acts out, turned to the camera with empty hands: wave, bow, cheer, applaud, laugh, sit down, the Lamplighter's jig, whirl and slow sway. Walking, any move, being hit or being held ends one at once. It protects nobody. Each one is a small performance: a breath in before it, weight on the feet, the hands later than the back, and an end that comes to rest.
- **Nine emoji**, a picture for 2.6 seconds over the head: grin, tears of laughter, weeping, rage, gasp, asleep, in love, cool and thumbs up. The hero goes on fighting meanwhile. Half a second has to pass between two.
- **The wheel** has eight places for any mix of the eighteen. It opens under the mouse, so every place is equally near, and in the middle of the screen for a finger or a stick. The game goes on under it.
- **Each player fills their own wheel**: *Change* in its middle, or *Emotes* in the pause menu. Pick a place, then what goes there. A sign that already lies on the wheel changes places with the one it replaces. The choice is kept with the settings; *Reset wheel* brings the first one back.
- **The look is flat on purpose**, unlike the rest of the interface: plain colour without texture, shine, outline or frame, the same in both packs, on a plain dark disc. What is pointed at gets a lighter circle. The figures are drawn in `tools/signs/signs.js`. The emoji are the one set of finished pictures in the game, from Google's Noto Emoji (`npm run bake:signs`).

---

## 4. Combat model

- **Life** 80 to 140 by hero. No natural regeneration. **Second Wick** revives once per charge.
- **Lumen** 50 to 90 by hero. Ω moves spend it; it refills slowly, faster once out of combat.
- **Specials** cost nothing but come in charges: two, each back after 2.5 s, one after the other (`src/game/combat/charges.js`). Bram's Turning Guard has three at 1.8 s, one for each turn, and Ilse's Cone Volley three at 1.6 s, because it is what keeps foes away from her. Before, a Special used 150 times a minute was worth more than all other moves together. Its Ω form needs a charge and Lumen. Dots over the button show what is ready.
- **Dash**: cancels any action and cannot be hit while it lasts. Style, distance and cooldown belong to the hero (see 5). Sprint while held.
- **Defense**: a share taken off every blow, 0 to 14% by hero, raised by Mastery, Kindlings and Callings, 60% at most. Shown on the hero page and the pause page.
- **Ω moves**: hold to channel. Movement slows, a ring fills, release at full to unleash. A button down for longer than 0.18 s is a hold (`tapOrHold()` in `src/game/player.js`): the move's wind-up plays meanwhile, and a hold charges without striking first. Letting go before the ring is full gives the ordinary move. Without the Lumen for it, or with the setting off, holding repeats the ordinary move.
- **Nova**: charges from damage dealt. Each hero has two of their own.
- **Standing firm** (`src/game/combat/poise.js`): a foe whose turn it is to attack, or that was staggered within the last 2 s, is not stopped by an Attack; it flashes gold and goes on. Everything with a limit still stops it: Special, Cast, Dash, Nova and every Ω move. So a charge is worth keeping for the blow that must not land. Not on Easy.
- **Armour** (gold bar) prevents stagger until broken. Bosses never stagger, they have phases.
- **Backstab** gives bonus damage. **Wall slam** hits for 18 and stuns for 0.6 s.

**Damage order:** base x (1 + sum of additive bonuses) x aspect x crit x vulnerability x armour / vow modifiers.
All sources flow through one function (`damageEnemy`) so every blessing hooks one place.

**Feel budget per hit:** hit-stop 30-90 ms, white flash, directional sparks, camera kick, layered sound, damage number,
knockback. Crits and kills scale each.

---

## 4a. The second hand and the One-Armed Saint

A hero has a second hand. What is in it is very strong and does not last. One button brings it out and puts it away; while it is out, Attack and Special are its own, and Cast, Nova and the hero's gifts stay as they are.

| Votive arm | Attack | Special | Blows |
|---|---|---|---|
| Noon Lance | a beam through everyone in its way | noon stands still, and you turn it | 28 |
| Passing Bell | slams the floor | tolls: everyone near is stunned | 24 |
| Storm Distaff | lightning from foe to foe | a storm where you aim | 32 |
| Drowned Anchor | flies out on its chain and drags foes back | round and round | 24 |
| Midwinter | mows wide and freezes | three rings of ice | 28 |
| The Undertaker | a shell that buries whoever stands together | seven of them | 21 |
| The Broken Wheel | a burning wheel that rolls from foe to foe | three of them round you | 28 |
| The Little Organ | five pipes, five bolts | a chord that sweeps the room in three waves | 24 |
| The Green Censer | swings wide and leaves smoke that blinds and curses | takes the lid off where you aim | 28 |
| The Black Gospel | three pages that find their reader | reads out six names, and the ground buries them | 32 |

- A blow costs one use, a Special three, and only in a fight. After the last one it breaks, and the hero's own weapon is back. Taking another one puts the one before down in its place, with whatever is left of it.
- While it is out, a **small ring** near the hero says how long it lasts (`src/ui/hud/gauge.js`): its picture in the middle, round it the seconds of a war machine or one piece per blow for an arm, and only the number underneath. A war machine has a second, blue ring inside for its hull. The last quarter is red and pulses, the last five count out loud, and the sign for a pause stands before the number where nobody fights and nothing is used up. On a phone it stands at the top, out of the way of the thumbs. Put away, only the number on its button is left.
- They count as Attack and Special for every blessing, and take the colour of the star on that slot.

**War machines** are worn. They fall out of the dark, kneel and open; the hero is inside when the last lock shuts, which takes 0.85 seconds in which nothing can hurt them. Putting one away opens it again: the hero jumps out ahead and the empty shell folds up behind them.

**The Iron Pilgrim** fights with its fists. It is nearly twice as tall as a hero, has their skeleton with ankles added, their scarf and their face in the cage of its chest.

| Button | What it does |
|---|---|
| Attack | five blows in a row: cross, hook, uppercut, twice round with both arms out, and a jump that comes down with both fists |
| Special | both shoulders fire six shells; every shot kicks the shoulder back |
| Dash | a jump on two flames, over everybody. The landing shakes the floor and ends on one knee |
| Attack out of the jump, or asked for in the air | a long low flight behind one fist |

- It has 75 seconds of fuel, which burn only in a fight; a Special costs 3 more. Its hull takes 420 damage in place of the hero's life. The emptier it is, the blacker the smoke. When fuel or hull is gone it bursts, hurts everybody near, and throws the hero out safely.

**The Iron Stylite** fights from far away: one gun for an arm, a keg on its back, and a stance as wide as a tower.

| Button | What it does |
|---|---|
| Attack | three long shots, each through everybody in the way, and then five shells at once |
| Special | digs its feet in and burns a line 16 m long through the room |
| Dash | a leap away from a powder keg, which stays where it stood |
| Attack out of the leap | a shot from very near that throws foes back |

- 85 seconds of fuel, but only 280 hull: it does not like company.

**The One-Armed Saint** is a drowned reliquary, taller than the Pilgrim. Three drums turn in its chest, and the arm it has left is the lever.

- It stands in a quiet chamber of its own, in the middle of each realm (chamber 4, a third door), and once in every nine floors of the Spire on the middle landing (the Loft or the Broken Stair; the Eye has no room for it).
- The first pull is free, the second costs 40 Glints before the markup, and each one after it 1.4 times as much.
- It pays arms, a war machine, Glints, life, a doom or nothing. Each pull without arms makes them likelier, and after four such pulls the next one is sure (`PAYS`, `SURE` in `src/game/saint/rolls.js`). It does not give what you already carry or have standing there, unless you have all of that kind.
- The drums show pictures, but what falls out is a thing: arms tumble from its hem, bounce and stand up to be looked at; an engine comes down from above and kneels; coins roll and then fly to the purse one by one; a heart beats twice and comes to you. What stands there stays when something else falls, each in a place of its own, five at most: the sixth sends the oldest into the floor. Your own glows softly over a green circle (`src/game/saint/floor.js`).
- **Dooms** (`src/game/saint/dooms.js`) come with three skulls. The thing lands like a stone, turns its face to you and goes through you; no hull and no guard helps. The same one again only starts over, different ones add up, and a heart lifts them all. Those that last show as a ring beside the afflictions, with the number of fights left in it. None of them can kill.

| Doom | What it does | How long |
|---|---|---|
| Pierced Heart | 35% of the life you have | at once |
| Cut Purse | a third of your Glints | at once |
| Lead Feet | a fifth slower | 3 won fights |
| Rust | all damage a fifth lower | 3 won fights |
| Glass Skin | a quarter more damage taken | 3 won fights |
| Short Wick | 25 less life at most | 4 won fights |

- **Fat-Belly Brian** stands beside it. He tosses a coin, points at the Saint when he talks, throws up both arms when you win, and has something to say to every kind of luck and to an empty purse.

---

## 5. The nine Lampwrights (one hero, one weapon)

A hero and a weapon are one thing. Nobody can carry another's weapon; choosing how to fight means choosing who goes down.

| Hero | Weapon | Life / Lumen / Speed | Trait (the gauge above the life bar) | Attack | Special | Cast | Dash |
|---|---|---|---|---|---|---|---|
| **Maren**, the Last Lampwright | Wickstaff | 100 / 60 / 6.9 | *Pilot Light*: Special, Cast and Ω light flames, the third Attack looses them | Sweep and Bolt | Lantern Orb | Thrown Lantern | Lamp-step |
| **Sorrel**, the Candle Thief | Twin Snuffers | 80 / 50 / 7.6 | *Shade*: crits and hits from behind fill it, full means unseen and every hit a crit | Flurry | Fan of Knives | Smoke Lantern | Slip (two blinks) |
| **Bram**, the Gravedigger | Gloamcleaver | 140 / 50 / 6.3 | *Grudge*: being hurt and blocking store it, the slam and Ω spend it | Sweep and Slam | Turning Guard | Grave Marker | Shoulder |
| **Ilse**, the Winter Archer | Sunstring | 85 / 60 / 7.1 | *Focus*: far hits add damage, being hurt breaks it | Three Arrows | Cone Volley | Hunting Post | Vault |
| **Odo**, the Drowned Cantor | Chain Censers | 110 / 85 / 6.7 | *The Rite*: fourteen hits light it; the floor around him burns, he takes less damage and regains Lumen. It burns down in 6 s, and every hit feeds it | Swing, Swing, Cross, Down | Comet Censer | Answering Bell | Undertow |
| **Tove**, the Stoker | Furnace Fists | 115 / 50 / 7.2 | *Heat*: hits build speed, then an overheat that burns | Relentless | Uppercut | Pressure Boiler | Boiler Kick |
| **Nerys**, the Ferrykeeper | Tidepike | 110 / 55 / 6.9 | *Tide*: hits with the point, more than 2 paces away, fill it; full, the next Attack breaks as a wave | Stab, Stab, Sweep | Harpoon | Ferry Lamp | Slack Line |
| **Morrow**, the Necromancer | Candle Scythe | 100 / 80 / 6.8 | *Wake*: blows and those of the dead fill it; full, the dead go wild for 5 s and one Raise comes back | Reap, Reap, Furrow; **held: Raise** | Flying Scythe | Open Grave | Up in Smoke |
| **Ligeia**, the Last Siren | Shell Harp | 95 / 90 / 6.8 | *Refrain*: every different kind of move holds a note, the third lets them all go | Three Notes and a Chord | Glissando | Tide Pool | Breach |

**Defense and dashes.** Each dash is a different answer to danger; distances differ by no more than two to one.

| Hero | Defense | Dash style | Paces | Charges | Cooldown |
|---|---|---|---|---|---|
| Maren | 6% | Step: short and even | 5.1 | 1 | 0.45 s |
| Sorrel | 0%, 6% dodge | Blink: gone and there | 4.1 | 2 | 0.6 s |
| Bram | 14% | Charge: slow to start, shoves foes | 6.8 | 1 | 0.85 s |
| Ilse | 2% | Leap: over everything | 7.3 | 1 | 0.7 s |
| Odo | 8% | Through the floor: gone, and up again with a wave of coals | 5.9 | 1 | 0.62 s |
| Tove | 10% | Kick: tiny, back at once | 3.7 | 1 | 0.28 s |
| Nerys | 10% | There and back: the second dash hauls her to where the first began | 5.1 | 2 | 0.65 s |
| Morrow | 5% | Smoke: gone in a cloud, a candle stays and bursts, and the dead hurry after | 5.7 | 1 | 0.6 s |
| Ligeia | 5% | Breach: a dolphin's leap over everything, and a splash | 6.1 | 1 | 0.62 s |

Every hero also owns three Ω moves, a dash attack and two Novas. Maren and Sorrel are awake from the start; the others cost Ash.

**What belongs to a hero, and lives in one file** (`src/game/heroes/<id>.js`): base stats, trait, moves, 2 Novas, 3 Aspects, 8 Techniques, 12 Mastery nodes, 2 Callings. `src/game/kit.js` holds the helpers they share, `src/game/heroes.js` the registry and the upgrade of old saves.

| Layer | Lasts | What it does |
|---|---|---|
| **Aspect** (3) | for good, Starshards | another make of the same weapon: its own combo, special, both Ω moves and dash strike, and a few stats |
| **Mastery** (4 branches of 3, one of them Defense) | for good, Ash | improves the hero; the third node of one branch wakes the second Nova |
| **Technique** (8) | one run | changes how a move works, not only its number |
| **Calling** (2) | one run | who this hero becomes, see 7d |

**Aspects are movesets.** The first aspect of each hero is the weapon as designed above and plays the moves in the hero's own file. The other two live in `src/game/heroes/forms/<id>.js` and replace `attack`, `special`, `omAttack`, `omSpecial` and `dashAttack`. Trait, lantern, dash and Novas stay with the hero. Rules for a new one:
- Say in one sentence how it is fought with. If the sentence also fits another aspect of the same hero, it is not done.
- It must be told apart by its outline alone: another combo length and rhythm, another shape on the floor, another distance to the foe.
- Use the hero's trait and technique flags, so every Technique, Calling and Mastery still does something. Texts that name a move go through `inWords`, which puts in the name this aspect uses.
- Hitstop belongs to the blow that ends the combo and to the Ω moves, not to every hit.
- Damage over time stays near the first aspect. `tests/forms.mjs` measures it, `tests/formsheet.mjs` takes a picture of every move.

| Hero | Second aspect | Third aspect |
|---|---|---|
| Maren | **Moonlit Taper**: Slow and wide. *Wax and Wane* | **Storm Coil**: Quick jabs, and lightning that finds its own way. *Jab, Jab, Jab, Ground* |
| Sorrel | **Viper Pair**: Long, thin stabs from further away, and poison in every bite. *Strike, Strike, Bite* | **Mist Cutters**: Never stand where you were. *Cut, Cut, Turn, Throw* |
| Bram | **Bulwark Edge**: The blade is a door. *Bash, Chop, Bash, Gate* | **Red Harvest**: Drag them in and cut them down together. *Pull, Pull, Reap* |
| Ilse | **Hart Hunter**: Patient. *Two Heavy Arrows* | **Hailstring**: Fast and light, on the move, until everything is frozen. *Four Flicks and a Handful* |
| Odo | **Sweet Smoke**: Fill the room, and let them walk through it. *Left, Right, Breathe* | **Drowned Bells**: Slow, deep and very heavy. *Ding, Dong* |
| Tove | **Titan Knuckle**: Fewer blows, and the floor feels all of them. *Hook, Hook, Floor* | **Sparkplugs**: Faster than anyone can count, and it spreads. *Six and a Kick* |
| Nerys | **Whaler's Iron**: Two hard hits, and everything on the end of a rope. *In, and Out* | **Moon Gaff**: Always turning, and cold. *Three Turns, a Ring, a Point* |
| Morrow | **Kennel Chain**: A long hooked chain, and a pack that does the biting. *Crack, Crack, Round, Crack* | **Barrow Maul**: Few, heavy knocks, and one huge servant. *Knock, KNOCK* |
| Ligeia | **Fog Conch**: Slow and very loud, every blast a wave that rolls far. *Short, Short, Long* | **Catgut Fiddle**: Quick notes from far away, one for every stroke of the bow. *Up, Down, Up, Down, Through* |

**Ligeia on dry land.** She has a tail and no legs, and she does not hop. A swell of her own sea carries her: it goes with her over the floor, turns slowly under her, and is gone while she leaps or lies down. Standing, she is upright with the flukes behind her on the water; the faster she goes, the more she leans into it and the stroke runs through hips, chest and tail one after the other. Her step is the sound of water. Terraces, stairs and pits are the same for her as for the others. The tail hangs on the bones that are the left leg on everybody else and is moved last (`src/models/swim.js`), so every emote and scene fits her.

**Three heroes send waves, and nobody may take one for another.** They differ in outline, colour and in who rides them, and each belongs to its hero's story:

| Hero | The wave | Outline | Who is in it |
|---|---|---|---|
| Ligeia | her own sea, bright aqua (`fx.roller`) | round, its lip curls over, its ends hang back | small fish that leap over the lip |
| Nerys | the bow wave of her ferry, dark blue river water (`fx.prow`) | a wedge, pointed like her pike, with a torn white crest | the ferry itself, when a full Tide breaks and with the last wave of Spring Tide: two who have paid, and a lit lantern |
| Odo | the wave that took the choir, dark green (`fx.choir`) | an upright wall, fluted like the pipes of an organ, its ends closing in | the drowned, singing on its crest (pixel art, `soul`). In *The Wreck Comes In* there is fire in its pipes and the broken ship burns in the middle (`wreck`) |

A gift that colours the move colours the water; the shadows, the riders and the outline stay.

**All three of Ligeia's instruments reach across a room.** What the harp's Special, the conch and the Ω waves send is `breaker()` in `src/game/heroes/forms/ink.js`: a wave with a body (`fx.roller`, `src/render/roller.js`) that comes out of the floor, rolls and sinks again, with small fish leaping over its lip. It hits across its whole width, each foe once, and can open as it goes (`spread`). The violin lies under her chin all the time. Where it lies and where the bow crosses it are places, and the angles of both arms follow from them (`src/models/fiddler.js`), so the bow stays on the strings through every stroke.

**Odo and Morrow were made again** because blow for blow they were the weakest: an Attack chain dealt 38 to 114 to one foe where the others deal about 120, and a Special 14 to 58 where the others deal about 65. Only the bot, which never forgets the trait, made up for it against a boss. Morrow's dead came by chance. Both now have a trait that answers to every hit, moves that leave something behind, and for Morrow a call of their own.

**Movement is part of the kit.** `MOTION` in `src/models/player.js` gives every hero a stance, idle, walk, dash, cast, Nova and death of their own.

**Thralls** (`src/game/thralls`) are the dead who get up for Morrow. Nobody else has anything that walks beside them.

| Kind | Aspect | At once | Candle | Blow | Told apart by |
|---|---|---|---|---|---|
| Walker | Candle Scythe | 4 | 18 s | 17 | a sheet, and a candle on the head |
| Hound | Kennel Chain | 6, two at a call | 13 s | 7, quickly | ribs, long and low |
| Warden | Barrow Maul | 1, stronger each time it is called | 26 s | 42 around it | armour, a coffin lid for a shield |
| The Old King | the second Nova | 1 | 10 s | 72 around it, and stuns | twice as tall, crowned |

- **Raise is one skill, the same with every weapon: hold the Attack.** A tap stays the ordinary Attack. Two calls are kept in store, each back after 5 s, one after the other (`summon` in `src/game/heroes/morrow.js`). They cost no Lumen, and work with the setting for held Ω moves off. Who keeps the button down calls the second one too, and then strikes. The weapon only says which kind gets up. The calls stand as candles in a ring beside the charges of the Special.
- **Wild** (a full Wake): 60% faster, 50% harder blows, for 5 s.
- The candle is the clock: it burns down on the figure itself, a small green bar above says how much is left, and they go out with it. Calling somebody when all are up gives the lowest candle a new one.
- They go for the foe Morrow struck last, else for the nearest, and keep within 13 paces of Morrow.
- **Foes take no notice of them and cannot hurt them.** Morrow stays the one in danger; the dead are a weapon, not a wall.
- Their light is lime, bone or amber, never the red-pink of foes, and they have a rim of it instead of an ink outline.
- Their blows have the source `thrall`: stars set nothing off with them, and `thrall` in the hero's numbers makes them stronger.
- 14 at once at most. They leave at every gate, when Morrow falls, and when another Aspect is taken up.

**Balance check:** `tests/power.mjs` has the bot fight a boss with each hero. Aim: no hero takes more than twice as long as the quickest.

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

36 ranked foes, three of them only in co-op, 3 minibosses, 18 boss encounters (two per theme, three met per run).

| Rank | Share on Medium | Most per wave | Appears from | Glints |
|---|---|---|---|---|
| Stray | 56% | 8 | chamber 1 | 1-2 |
| Fell | 29% | 4 | chamber 1 or 2 | 3-5 |
| Dread | 9% | 2 | chamber 3 | 8-11 |
| Crowned (any foe, enlarged, armoured, with a twist) | 6% | 1 | chamber 3 | 14-18 |

Shares are measured over 600 planned chambers (`tests/ranks.mjs`). They shift toward Dread and Crowned with depth and difficulty.

**The Sunken Wood** — Husk, Sporecap, Wisp, Thornling, Bark Brute, Veil Moth, Mireling, Hazecap, Snuffer, Lullaby, Bramble Warden. *Miniboss:* Rootmother. **Bosses:** Vesper, Groth, Hesk, Ewald, Morchel, Harrow (see 7a).

**The Brass Necropolis** — Sentinel, Bombard, Saw Hound, Bell Priest, Duelist, Cogwheel, Razorcog, Soot Priest, Scalder, Bell Warden, Red Executor. *Miniboss:* Bell Colossus. **Bosses:** Ossuar, Vharok, Cinder & Rime, Halvard, Brannock, Quillon.

**The Tidal Abyss** — Drowned Knight, Eelcaster, Jelly, Harpooner, Watcher, Reaver Crab, Inkling, Frostfin, Siren, Urchin, The Blind Watcher. *Miniboss:* The Maw. **Bosses:** Ormgrath, Ygrith, Orrhal, Ysmere, Holm, Vael.

**Anywhere** — Gilt Magpie, a thief that flees with coins. In about 9% of combat chambers.

**Only for two heroes or more** — the snatchers. Each seizes one hero until a friend strikes it (8d). Their outline shows where the hero ends up.

| Foe | Realm | How it takes somebody |
|---|---|---|
| Bindweed | Sunken Wood | Throws a vine 9.5 metres along a line and reels them in |
| Gaoler | Brass Necropolis | A cage that charges with open doors, shuts, and walks away from the others |
| Swallower | Tidal Abyss | Hangs over a hero, stands still for the last moment, then drops; drifts away with them |

They come from chamber 2 on, at most one in a wave: in the last wave for two heroes, in the last two for three or four, each time with a chance of 75%. One takes the place of another foe, so a wave is no larger for it. The planner draws them after everything else and never for a hero alone, so a solo run is what it was.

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

**Enemy rules:** every attack has a red telegraph; at most 4 foes attack at once on Medium, one more in each realm; off-screen foes never shoot. Ranged foes prefer high ground.

---

## 7a. Bosses

The theme of a floor's second half decides who waits in chamber 8. A floor never repeats the hall it used last run. Every hall has two bosses: one you have not met comes first, then they take turns. No chance is involved (`src/game/run/lairs.js`), and in co-op the host's choice counts.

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

The second boss of every hall:

| Hall | Boss | Shape | Idea of the fight | Entrance |
|---|---|---|---|---|
| Drowned Chapel | **Ewald**, Who Keeps the Time | choirmaster with a tall mitre and two batons like blades | rhythm: every stroke is beaten twice, and later the water repeats it | an empty hall, and somebody counting it in |
| Mushroom Hollow | **Morchel**, the Sexton | burying beetle with gravestones on its back | keep moving: it digs after you and buries whatever stands still | the floor is dug from below |
| Briar Garden | **Harrow**, the King They Never Lit | wicker giant, a cage for a chest | slow and enormous; dry until half life, then on fire | a pyre nobody lit, until he turns his head |
| Tomb Row | **Halvard**, the Name Left Out | knight with a greatsword and a gravestone for a shield | a fair duel with held-back blows | he kneels at the one stone without a name |
| The Foundry | **Brannock**, the Last Shift | stoker built into a boiler, one arm a press | every move heats him; run him hot and he has to stop and cool | the whistle, the pressure, the furnace door |
| Great Archive | **Quillon**, the Overdue | bird-masked scribe under an open book | he writes on the floor first; the blow comes when the sentence ends | loose pages, then the hand that held them |
| Coral Court | **Ysmere**, the Last Dancer | masked dancer with a rapier and a fan | quick steps in threes; every hit she lands gives her life back | she finishes the figure she was dancing |
| Wreck of the Mercy | **Captain Holm**, Master of the Mercy | drowned captain with his ship's anchor | the anchor's reach, its chain, and broadsides across the deck | a lantern comes along the sea floor and over the rail |
| Crystal Trench | **Vael**, the Star That Fell Wrong | long-armed star, bones and broken light | gravity: wells that pull you in, a fall of stars, dusk | one light too many in the sky |

**Restless bosses.** A boss you have beaten before may not stay down. The door to it says so: the skull over it burns, embers rise, and the text reads "Restless". In that fight the last blow is not the last. The boss falls, something lights inside it, and it gets up in a second form with another body, another name and a life bar of its own.

| Boss | Second form | Look | One new rule | Opening |
|---|---|---|---|---|
| Harrow | **the King Who Burned** | the wicker is gone: a black cage, an ember, a crown of coal | where he has been, his shape in ash stays behind and bursts | strike the bare ember while he breathes in |
| Halvard | **by Name** | the stone is broken; a figure made of the letters of his name, both hands on a longer sword | he answers: strike him while the blade is upright and the blow comes back | wait, and he strikes first and stumbles |
| Orrhal | **the Tide Itself** | black water with a crown; the Sun floats free over the hall | outside the light of the Sun and of fallen stars the water drains you | strike his hand when he reaches for the Sun |
| Vesper | **the Unanswered** | the stone skin has fallen off; thin and black, hair rising as if under water, a candle as long as a sword in each of six hands | the candles light up one after another, and the arms strike in that order | after the sixth cut all six blades are stuck in the floor |
| Vharok | **the Open Furnace** | an iron skeleton that crawls, a furnace door in its chest, a hammer for a tail | he drips iron: hot it burns, cold it is the only place to stand when he floods the hall. His hammer breaks it | after he has emptied the furnace the door will not shut |
| Vael | **the Star That Went Out** | a black disc with a white edge, a skull before it, six long arms round it | the pull changes sides on a beat, in and out, and every shot bends with it, yours too | after its nova, which you survive behind a fallen rock, it is a small golden star |
| Morchel | **the Exhumed** | something pale and long has climbed out of the shell: thin legs, four blades, wet wings; the empty shell stays in the hall | its graves stay open; it goes into one and comes out of another, and the soil trembles at the right one | break the shell while it is inside, and it lies on its back |
| Quillon | **the Last Page** | a great bird of wet ink with pages for wings and a white mask far too small | ink runs along the way you walked, a few seconds behind you | after Blot his mask lies on the floor |
| Holm | **and the Mercy** | the ship has grown into him: her ribs from his shoulders, a sail for a cloak, an anchor in each hand | the floor leans. A bell rings, and everybody slides to another side | when both anchors are thrown he has nothing in his hands |
| Groth | **the Hill That Walks** | the forest slides off his back; he stands up on his hind legs, with a second mouth across the belly | he eats. Every sporecap that goes down gives him life back, so kill them first | after he has thrown himself on his belly he needs his arms to get up |
| Brannock | **Off the Clock** | the boiler has burst open like a flower; a man of pipes on four pistons, the fire behind his ribs | a gauge fills. Strike him from behind at one of two valves to let it down, or he blows up | when both valves are open he sinks to his knees in steam |
| Ormgrath | **the Bare Coil** | she has shed her skin: pale bones, the lamps of the ballroom shining inside them, fins like fans | the rim of the court sinks piece by piece. Water slows you and makes her faster | after she has broken off a piece, her head lies there |
| Ewald | **Who Lost Count** | his mitre has split like a tuning fork, organ pipes stand out of his back like ribs, two more arms conduct behind him | a ring on the floor closes on the beat. It drags (blue) and it runs (gold), and his blows go with it | the closing chord: he holds it with all arms up, far too long |
| Ossuar | **Out of His Grave** | nothing below the ribs: he walks on four hands, his spine curled over him like a scorpion's tail with the chisel at the end | he puts up gravestones. They stop his chisel and what he writes; three blows break one | lure the chisel into a gravestone, and it sticks |
| Ysmere | **and Partner** | the mask has fallen and there is only light behind it; out of a wide gown of coral and jellyfish has stepped a partner in black | the partner stands opposite her and does the same in a mirror. Both hurt you, only she can be hurt | when they take a bow |
| Hesk | **the Hunted** | the horse stays down; what tears loose from it runs on all fours, ribs bare, the stag's skull split, antlers over the whole back | mist covers him. You see two eyes and the grass he bends | when Gore ends at the rim, his antlers hang in the thorns |
| Cinder and Rime | **Noon** | the one who fell first comes to fetch the other: one dancer, half fire and half ice, four arms with clock hands for blades | the floor is a clock face, half hot and half cold. Too long on one half hurts, the other half undoes it, and at every stroke they go on by a quarter | after Twelve the clock has run down |
| Ygrith | **Without the Mercy** | the ship has broken off her; she sits on the deck, small, soft and pale, with one enormous eye | voices drift to her as lights and become a shield, unless you stand in their way | after Eight Ways the eye stays open |

- How often is up to the night (`restless` in `DIFF`, 7c). It is thrown when the door is built, with dice of its own, so the rest of a run stays as it was.
- The second form has 60% of the first one's life, hits a quarter to 40% harder, has at least four attacks of its own and keeps one or two in their strongest version.
- Every hero gets a quarter of their missing life back when it gets up, and nothing can be hurt meanwhile. Alone it is a scene of five seconds that can be skipped; in co-op it plays where it is.
- The hall turns with it, in just under two seconds, and the realm has another piece of music for this fight (section 10). Walls, cover and hazards stay where they were.

| Turn | Whose | The hall |
|---|---|---|
| `fire` | Harrow | the hedge round the floor burns, the plants are charcoal, ash falls, cracks full of embers at the rim |
| `names` | Halvard | cold moonlight; names nobody can read shine on every tomb and obelisk, and the stone has cracked |
| `flood` | Orrhal | the crystals and the towers behind them go dark, and water comes in from the rim until it covers the floor |
| `vigil` | Vesper | the teal light goes out; hundreds of candle flames hang in the air round the floor |
| `molten` | Vharok | the brass is grey iron, red at the foot; liquid metal runs down round the hall and glows in the cracks at the rim |
| `void` | Vael | colour goes out of everything: black, grey, thin white edges |
| `opened` | Morchel | earth as high as a knee on everything, no colour above it; a sick green shines through the cracks and the ceiling lets go of its soil |
| `paper` | Quillon | everything is printed: paper and ink in three tones, violet light, loose pages coming down for ever |
| `gale` | Holm | ghost-ship green, cold fire on everything that stands up, slanting rain, water over the deck |
| `eaten` | Groth | raw and wet as far up as he could reach, bile-green lights, it drips from above |
| `steam` | Brannock | the metal is scoured bright, red lamps go round, steam blows from the joints of the walls |
| `gala` | Ormgrath | mother-of-pearl, and warm lamps on their way down through the water |
| `pipes` | Ewald | everything is pipe metal with gilt rings, and notes of light go up along the wall in his time |
| `uprooted` | Ossuar | red clay up to where it stood in the ground, dry as bone above; earth runs down the walls and there is a light under it |
| `spawning` | Ysmere | coral has grown over everything, and the whole reef lets go of its eggs |
| `mist` | Hesk | silver moonlight, banks of mist going round the wood, and now and then a pair of eyes that is not his |
| `noon` | Noon | the sun stands right above it: white as plaster, fire along one half of the wall and ice along the other, slowly changing places |
| `voices` | Ygrith | pale driftwood under shallow water, and small lights on their way up out of the ship |

- When both have fallen there is one more Starshard, and the Ledger shows the second form under the first.
- All eighteen have one; how they were thought out is in [docs/second-forms.md](docs/second-forms.md). Of a pair the first one falls for good, and only the last blow against the other is not the last. A boss without a second form is never Restless.

Rules:
- 6 to 10 attacks each, stronger versions and new attacks after a phase change. Every attack is drawn on the floor before it lands.
- Entrances last 5 to 7 seconds and can be skipped with attack, dash or interact after 0.8 s.
- Limbs resting on the floor can be hit (`e.limbs`), so the giants at the rim always give an opening.
- The camera widens to keep the hero low and the boss's head high in the frame.
- Each hall has a landmark 12 to 16 units tall behind the arena, weapons of earlier visitors in the floor, and a curtain of light where you came in. The exit appears after the reward is taken.

## 7b. Generated maps

Every chamber is built from a seed: realm -> theme -> pattern -> terraces and stairs -> cover -> hazards -> dressing -> checks.

- **9 themes:** Drowned Chapel, Mushroom Hollow, Briar Garden; Tomb Row, Gear Foundry, Hall of Hours; Coral Court, The Wreck of the Mercy, Crystal Trench. Each has its own light, floor, props, hazards and favoured foes.
- **Two Roads** (`src/world/roads.js`) is planned by hand like the arenas and only comes in co-op, see 8d. It is about 40 metres wide: a high road (2.6 m) and a low road round a chasm, a bridge between them, a lamp and a gate on each, and one court with all the doors at the top.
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
| Extra tricks | none | in co-op | yes | yes |
| A beaten boss is Restless (7a) | never | 25% | 45% | 70% |
| Stand firm (section 4) | no | yes | yes | yes |
| Foes attacking at once, first realm | 2 | 4 | 5 | 6 |
| Ash earned | -20% | 100% | +35% | +80% |
| Glints earned | 100% | 100% | +15% | +30% |

**Sharper foes.** Six common foes know one trick more on Hard, on Hell and for two heroes or more on Medium. They use it about every second time, their numbers stay the same, and each trick is shown on the floor before it hits. The Ledger tells it.

| Foe | Its trick | The answer |
|---|---|---|
| Husk | holds the second swipe twice as long | watch the light on the floor |
| Sporecap | two late spores: where the hero is, and where they are running to | turn |
| Sawhound | brakes just behind the hero and charges twice more, ahead of them | stand with your back to a wall |
| Glass Duelist | steps to the hero's other side after its long thrust and gives one more | do not run in at once |
| Harpooner | a second hook after a miss, ahead of the hero | turn |
| Jelly | drifts after the hero while it shocks, four times instead of three | leave sooner |

About half of eligible doors carry an **omen**, a harder chamber that pays more: Eclipse, Swarm, Gilded, Blood Moon, The Hunt, Brittle.

---

## 7d. Growth inside a run

- **Glints** fall out of foes as coins and fly to the hero. Spent with Old Wherry, the ferryman.
- **Blaze:** quick kills in a row raise a multiplier on Glints (steps at 6, 14, 26 and 45).
- **Wicks (levels):** every one adds 2% to all damage and 2 max life by itself, at once and without a window (`PER_WICK` in `src/game/growth.js`). About 15 in a won run. A bottled Spark from the ferryman is one Wick more. Only the Wicks of a Calling stop the player for a choice: a run already asks for some 19 other picks.
- **Callings:** at Wick 3 choose one of the hero's two, 16 in all. Lessons at 6, 9 and 15 (two of your own Calling, one from a shared set), capstone at 12.
- **Kindling flare:** 9% chance that an offered blessing rises one rarity.

---

## 8. Permanent progression

- **Ash** (every chamber): waking heroes, Mastery and constellation cards.
- **Starshards** (minibosses, bosses): Aspects and card capacity.
- **Constellations**: 14 cards, equip within a capacity limit.
- **Relics**: 10 trinkets, one per run (7 of them call a chosen star first).
- **Vows of Dusk**: 8 difficulty modifiers, each adding 10% Ash per rank.
- **The Ledger** in the hub: every foe met, 22 Deeds that pay out, best time and depth per difficulty.
- Each star has a first-meeting speech and a pool of later lines. Four wanderer events.

---

## 8a. The Lamphouse isle
Drawn by hand in `src/world/isle.js`, one walkable island in eight named places. High ground stands at the back so nothing hides the player.

| Place | Level | What is there |
|---|---|---|
| Lamp Court | middle | the Great Lamp, the Descent, the Errand Board |
| Library, Smithy | upper, left and right | the Ledger and Quill; the heroes' house and Hobb |
| Observatory | top | the Orrery and Selka |
| Quiet Garden, Yard | lower, left and right | the Vow Altar (also reached from the choice of a night, see 9) and Fen; the Mastery brazier, straw partners and Tamsin |
| Harbour | lowest, front | the lamp that leads to the Vigil (8f), the bell of the Last Ferry (8g) and Old Wherry |
| Ninefold Spire | across a chained bridge, two terraces up | Cresset and the door |

- **Errands** (`src/game/quests.js`): 23, in a chain of two or three per person. An errand pays Ash and Shards; finishing a chain earns a gift that lasts, such as +20 max life. Up to four you have taken show on screen; all are on the Errand Board.
- **The board's map** marks who wants you, and a press on a place takes you there.

## 8b. The Ninefold Spire (boss rush)
Black iron, old bone and fire from below. Every floor is a boss, and the order is random: none returns until all eighteen have been met.

| Climb | Floors | Opens |
|---|---|---|
| Three Floors | 3 | at once |
| All Nine | 9 of the 18 | at once |
| No Roof | endless | after clearing All Nine |

- The **gatehall** gives three gifts before floor 1. Between floors there is a **landing** (the Loft, the Broken Stair or the Eye, each on several levels): take one gift of three, drink at the well, and sometimes meet someone. On the landing halfway up stands the One-Armed Saint (4a).
- The halls change as you climb: the Bone Gallery, the Furnace Heart, the Crown.
- Bosses can be Restless here as well (7a).
- Bosses have 90% of their life on floor 1 and 20 points more on each floor after it. Best floor and best time are kept for each climb.
- Falling or giving up sets you down at the Spire's door.
- Code: `src/game/run/spire.js` (rules), `src/world/spire.js` (rooms), `src/ui/screens/home.js` and `spire.css` (menus).

## 8c. Saving
- **What is kept**: everything permanent, and one run under way. It lives in this browser; the player can save it to a file and load it on another machine (Settings).
- **Checkpoints** (`src/game/checkpoint.js`): written as each chamber, landing or floor is entered. A checkpoint holds the run, the hero's build, what is in the second hand and how much of it is left, the dooms on the hero, the set-up (aspect, Nova, relic, cards, Vows, difficulty) and the random seed, so coming back builds the same place with the same foes, doors and gifts, from its beginning.
- **Ways back**: Continue on the title, or either gate on the isle. Starting another run gives the old one up. Death, victory and Abandon clear it at once.
- **No farming**: Ash and Starshards found since the checkpoint are taken back before the chamber is played again.
- **Safety** (`src/core/save.js`): a spare copy is made each time a good save is opened and is used if the main one is damaged. Loaded files are checked field by field. The game says so once if the browser will not store anything.
- **Signing in**: a username and password, no email, or a guest account that can take a username later and keep everything. Google and Discord can be linked as a second way in, which is also the only way back after a forgotten password. The server wants an address, so a username is kept as one that no letter can reach (`NOBODY` in `src/net/cloud.js`; never change it).
- **Accounts** (`src/net/cloud.js`): signed in, the save also goes to the account: once a minute during a run, within ten seconds in the Lamphouse, and at once when the page closes. Every write carries `rev` and `at`; if this device and the account have both moved on, the player chooses which to keep.
- **A sign-in that has run out**: it is good for an hour, and the browser renews it by its own clock. Where that clock is slow the server refuses it first; the game then renews it at once and goes on. Only when the server knows no such sign-in any more is the player asked to sign in again. While the server cannot be reached, a player may try again or sign out: nobody is ever locked out of the Online window.

---

## 8d. Together

Up to four players share a run. One opens a room and gives the others its six-letter code. Everybody plays their own hero on their own machine, so a dash or a dodge never waits for the network; the host's machine also plays the foes.

**Harder with more players** (`PARTY` in `src/game/party.js`, on top of 7c)

| Heroes | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Foe life | 100% | 135% | 165% | 195% |
| Boss and guardian life | 100% | 200% | 310% | 430% |
| Foe count (18 at once at most) | 100% | 140% | 175% | 205% |
| Foe damage | 100% | 110% | 120% | 130% |
| Attack speed | 100% | 105% | 109% | 113% |
| Crowned foes | 100% | 130% | 160% | 190% |
| Foes attacking at the same time | base | +2 | +4 | +6 |

**Nobody holds a boss or a guardian in co-op.** Heroes cannot stun, stagger or freeze them, or several could do it in turns for good; cold still slows and shatters. Alone, a guardian can be stunned, a boss only frozen for a moment. What a boss does to itself, like charging into a wall, leaves it open in every case. The host has the last word (`unbowed`).

Bosses gain more than others because four heroes can all strike one body, and they choose a new target for every move. For comparison: Soul Knight adds 50% foe life for each player and more foes; Nightreign's bosses are reported at about three times their solo life for three.

**Case by case**

| Case | Rule |
|---|---|
| A gift appears | Everybody gets their own and chooses alone. Nobody can take a friend's. |
| Somebody is choosing | The game never pauses for the others. They show as *Choosing*. |
| A gate is used | It counts as a vote, and a light in the player's colour hangs over it. Using it again takes the vote back. |
| Everybody has voted | The party moves. Most votes win; the host's breaks a tie. |
| Somebody is not ready | Once half have voted, the rest have 30 seconds. The count runs at a third of the speed while one of them has a choice open. |
| Moved on with a gift untaken | Nothing is lost: the gift comes along and is opened after the next fight. Of three landing gifts where one may be taken, one comes along. |
| The One-Armed Saint | Everybody pulls for themselves, at their own price. What falls out stands there for all to see. For five seconds only its owner may take it, then anybody; whoever it belongs to hands it over, so it never ends up in two hands. Your own glows softly over a green circle, a friend's has none. Everybody may have five there. When a friend leaves the room, what was theirs goes too. A doom lies only on whoever pulled it. What a friend has out of the second hand is sent with their aspect, as `aspect+id`; a game that does not know the id shows their own weapon. |
| The next place loads slowly for one | The fight waits for them, 6 seconds at most. |
| A hero falls | They are down, not out. Foes leave them alone. |
| A foe seizes a hero | They can do nothing; the foe squeezes them once a second for 35% of its blow. Any friend's own blow frees them, also from afar. Fires that still burn and thralls do not count. Everybody else sees a light over that foe and a line that says what to strike. |
| Nobody frees them | It lets go after 7 seconds. It also lets go when it dies, when they fall, and when nobody is left who could help. |
| After being freed | A second of safety, and nobody seizes them again for 8 seconds. A foe struck off its prey reels for 1.2 seconds and takes nobody for 6. |
| Who can be seized | Nobody in the middle of a dash, and never the last hero who could help. Such a hero is hurt instead. If the host says somebody is taken who had already dashed on their own screen, their screen is right. |
| Two Roads: the fifth chamber of every realm, for two heroes or more | Every wave but the last is shared out over a high and a low road; `PARTY` stays as it is. The foes of a road come when somebody walks it, or 12 seconds after the other road was walked. A clear road's lamp can be lit by anybody. Both lamps open the court, and the last wave comes when somebody enters it. |
| Two Roads with one hero left | They can do everything alone, one road after the other. If the friends have left before the gate, it is an ordinary chamber. |
| Other foes while somebody is held | They go for the heroes who can still act. |
| Raising a friend | Stand within 2.8 metres: 3 seconds for the first fall, 5 for the second, 8 after that. A second helper adds 60%. Striking at them helps too, also from afar. They stand up with 40% life and 2.5 seconds of safety. |
| Nobody helps | The progress fades slowly. Winning the fight raises everybody with 35% life, the next gate with 50%. |
| A boss is beaten | Old falls are forgotten, so the next one takes 3 seconds again. |
| Everybody is down | The run is lost for all, and each gets their own summary. |
| The run is won | Everybody reads their own summary and goes home when they like, in any order. Whoever is home is out of the run at once. |
| Reading it | Each window at the end also shows what everybody else did, one by one or side by side. Everybody sends their own account when the run ends; until it arrives, what their card said counts, and what nobody told is a dash. |
| Somebody joins during a run | They wait in the house and come in at the next gate, at the party's level, with up to four blessings to choose. |
| A friend loses the line or reloads | Their run stands still under a window that says so, and the game knocks at the same room by itself for two minutes. They come back at the next gate with the hero they had at the last one. This works in the same tab; in another one the code or the invite link still lets them in, with a new hero. |
| The host reloads or loses the line | The friends wait as above. The host's page opens the same room again and waits for them; then everybody goes on from the last gate. The host can also go on without them, or end the run. |
| The host falls while all the others have lost the line | The run is not lost: the host waits for them, and all go on from the last gate. |
| A phone changes from Wi-Fi to mobile data | As for a lost line. Every try starts on a new line to the server, because the old one is dead without knowing it. |
| A friend leaves | The next place is balanced for those who remain. |
| The host leaves the room | This is said out loud, so nobody waits: the run ends for everybody; what was earned is kept. After the last boss has fallen it still counts as won. |
| The host opens another tab | A clock in the background keeps the run going. |
| Playing without talking | G points at the ground or at a foe. The emote wheel (section 3) works in the house and in a run: friends see the hero act, and an emoji on the name tag, also from somebody who is down. |
| How everybody is doing | A card for each player, your own first: face, life, damage dealt, kills / deaths / assists in this run. |
| Who gets a kill, who an assist | The last blow is the kill. Everybody else who wounded that foe gets an assist. Every fall counts as a death, also if a friend raises you. |
| Something happens to somebody | Their card shows it: fire, frost or blood over the picture, motes for the other afflictions, a fire along the edge that grows with their Blaze, ash when they are down, and gold rising while they are raised. |
| A friend leads the dead | Everybody works out their own thralls. Friends see them walk and strike; what they do to a foe travels like any blow of their hero. A version of the game that does not know them just does not show them. |

What was taken from where: striking a fallen friend to raise them, and each fall costing more until a rest, from Nightreign; standing beside them, and safety after getting up, from Soul Knight.

**Chat and voice** go straight between the players and are stored nowhere. Voices are at full strength within 16 metres, fade until 70 and never fall below half, so friends are always heard. They are lifted and held to one level, the music steps back while somebody speaks, and "Friends' voices" in the settings sets how loud they are (`src/ui/online/voice.js`).

**The Online window** (`src/ui/online/panel.js`) follows four rules:

- Whatever takes time shows it on the button that started it, and the rest waits. Joining can be cancelled.
- A window is never built again to show a change: `src/ui/patch.js` alters only what differs, so nothing jumps, and what was typed stays.
- What cannot be done now is switched off and says why, with the way out beside it: in a run, "Save and leave the run".
- A message stands beside what it is about. Reasons travel as codes (`src/net/fault.js`) and become words in `src/lang/<language>/online.json`.

**What the server does** (`supabase/schema.sql`): accounts, one save for each player, best results, and helping players find each other by code. It never sees a fight, a chat line or a voice. Tables are closed; everything goes through a few functions that check and limit what they are given.

**When no direct line is possible.** Many phone networks allow none. The connection then goes through a relay (Cloudflare), which passes on sealed packets it cannot read. The browsers still try the direct line first, so nobody who has one is slowed down. `supabase/functions/relay` gives a signed-in player a pass for 12 hours; the key itself never leaves the server. If no pass comes within 4 seconds, the room opens without a relay.

**How the code is split** (`src/net`)

| File | Answers |
|---|---|
| `link.js` | Who is connected |
| `relay.js` | How two browsers may reach each other |
| `codec.js`, `stage.js` | How a frame of the game becomes a few bytes, and is drawn again |
| `coop/session.js` | Who is here, how far the shared run has come |
| `coop/messages.js` | Which messages exist, who may send them and when they count |
| `coop/friend.js`, `coop/foes.js` | Friends and foes on every screen |
| `coop/thralls.js` | The dead who follow a friend |
| `coop/captive.js` | Being held by a foe, and freeing a friend; the rule itself is `src/game/foes/seize.js` |
| `coop/account.js` | What everybody did, for the windows at the end |
| `coop/lamps.js` | The lamps of Two Roads; the rule itself is `src/game/run/two-roads.js` |
| `coop/ferry.js` | The Last Ferry: where it is, its hull, casks and the star. The rule itself is `src/game/run/ferry.js`; what a guest does on board is asked of the host |
| `coop/vigil.js` | The oil and the guardian of a Vigil; the rule itself is `src/game/run/watch.js`. Lighting the lamp is a vote like the one for a door (`gates.js`) |
| `coop/knows.js` | Which ways to play a friend's version has. Nobody is taken along to a place their version cannot build |
| `coop/prizes.js` | What stands before the One-Armed Saint, and who gets it; the rule itself is `src/game/saint/floor.js` |
| `coop/journey.js` | Starting, places, winning, losing, coming back |
| `coop/comeback.js` | What happens after a lost line, and which room this tab belongs to |
| `coop/gates.js`, `coop/rescue.js`, `coop/ping.js`, `coop/emoji.js` | One rule each |
| `coop/index.js` | The one object the game talks to |

**Rules for adding to it**

1. The game only asks `G.net`. A new question gets its solo answer in `SOLO` (`src/game/party.js`) first; `coop/index.js` refuses to start if it does not answer it too. The game never asks "is this co-op?" to change a number: numbers go in `PARTY`.
2. A new message is declared once with `hear(kind, { from, when }, fn)` beside the code it belongs to, and sent with `tellAll`, `tell` or `tellHost`. Read numbers with `num` and lists with `list`: the other side may send anything.
3. A new number about a hero is one row in `NUMBERS` or `FLAGS` in `friend.js`. One about how they are doing in the run is an entry in `TALLY` (`src/game/tally.js`), which also feeds this player's own card.
4. A module keeps its own state and clears it with `on('run')` or `on('place')`.
5. A new rule is a new file beside `ping.js`, not a longer one.
6. Every new case gets a line in the table above and a check in `tests/together.mjs`.

## 8e. Scenes: how a run begins and ends
Every way into a run and out of it is a short scene, and most have several, so that the tenth descent does not open like the ninth. Attack, dash or interact skips one after 0.45 s, a tap does on a phone, and **Scenes** in the settings turns them all off.

| Moment | Alone | Together |
|---|---|---|
| The very first game | The Drowned Sun: the pier, the graves, the way down, and who is left | |
| Off the isle | a look back, a leap, neighbours who see them off, the lamp first; up the whole Spire and down again, a boot that has not got all day | nobody waits for the others at the gate |
| Into the first chamber, and into each new realm | a plunge, a lift on a chain, mist, one candle, embers, boots first; sinking into the abyss; the Spire's door falls shut | one lift for four, four plunges, abreast out of the mist, an oath round one candle; then everybody has their name and their gesture |
| Back into a run that was put aside | they were sitting there all the time | |
| Won | the Sun lifted, seven stars going home, a lift out, an explosion nobody looks round at, a dance; a bow for a run without a scratch, a lamp that all but goes out for a close one. On the roof of the Spire a hole in the sky, nine floors of light, or a door that opens by itself | honours one by one, the Blow of the Night, the last one aboard, many hands on one Sun, a dance |
| Lost | the lamp gutters, the tide, the stars, a stranger with a light, the boss from the floor, the stair going dark | from one to the next, all their light going up, side by side |
| Home | with the Sun: the Great Lamp, a feast, the end of the pier. Without: by the lamp, washed ashore, at their own grave, under somebody with an opinion. From the Spire: thrown out, on the doorstep, or by the front door. Given up: out of the gate, shaking their head | everybody has their own way home |
| The first Sun ever brought home | The First Morning, the end of the story | |

- **What is shown** follows from the run: realm, boss, Spire or descent, a close or an untouched victory, difficulty, who has been met on the isle. The last three scenes of a moment do not come again while there are others.
- **Gestures**: each Lampwright has one with their own weapon (`src/models/signatures.js`), and lines of their own for setting out, winning and waking up.
- **Acting**: people, not puppets. They gather themselves before they move and settle after it, feet stay where they stand, eyes go first, nobody is ever quite still, and nobody moves in time with anybody else. Each walks in their own way. What they do fits what has just happened: whoever was thrown out of the Spire sits there first and holds their head.
- **Praise** in a shared run is true and different for everybody: struck hardest, felled the most, always there, burned longest, got up every time, never once fell.
- **Together** all see the same scene with the same people in it, without a message: it is chosen by the seed of the chamber. The host's fight does not wait; if it begins, the scene ends for whoever is still watching. Each may skip for themselves.
- **Length**: an entrance takes 5 to 6 s alone and 7 to 8 s together, a victory 5 s and 7 to 9 s, a defeat about 3 s. Only the prologue (16 s) and the First Morning (20 s) are longer, and each is seen once.
- **Sound**: only what the people in the picture do, close by: boots, cloth, a coat swept round, a knee on stone, a pouch, a wick lit or blown out, a hinge, water, hands. No blow, no spell, no fanfare, nothing deep; the rest of the world falls silent and the music steps back. Steps and cloth follow the body by themselves (`src/game/scenes/foley.js`).
- The rules know nothing of it. The heroes in a scene are stand-ins; the real one is hidden and has not moved.
- **On** for every player until they turn **Scenes** off in the settings. A scene keeps its own time on a slow machine, where a fight slows down: in a shared run everybody waits for the host's.
- Code: `src/game/scenes/`; words in `src/lang/en/scenes.json`; captions in `src/ui/hud/captions.js`.

---

## 8f. The Vigil (one lamp until dawn)
Kills feed the lamp, and everything outside its light belongs to the dark. Old Wherry's ferry in the Harbour goes there.

| Watch | Foes | Guardian | Their life, damage | Oil a second |
|---|---|---|---|---|
| The First | Sunken Wood | Rootmother | ×1.05, ×1 | 1.65 |
| The Second | Brass Necropolis | Bell Colossus | ×1.45, ×1.2 | 1.75 |
| The Last | Tidal Abyss | the Maw | ×2, ×1.4 | 1.85 |

- **The ground** is one of the nine themes, with the lamp in the middle and two terraces that the light never reaches. All three watches are fought on the same ground, built again from the same seed.
- **Before it begins**: three gifts, and nobody hurries. The fight starts when the lamp is lit; gifts still standing then are opened after the watch. The second and third watch begin with one gift of three.
- **The light** reaches 12 m with full oil and 3.5 m with none, and never goes out. A watch begins with 100 oil. Every wave holds 20, shared out by what its foes cost, however many heroes there are; a guardian gives 15 for each quarter of its life. The night decides how fast the lamp drinks (`burn` in `DIFF`): ×0.9, 1, 1.05 and 1.1. A wave that takes 12 s gives back what was burnt; slower ones cost light.
- **The dark** waits 1.5 s, then takes 4 life a second and shrinks sight. Like Scalded and Bleeding it cannot kill.
- **Five waves** (those of chambers 3 and 6). The next one comes when two foes are left or after 30 s, but never more than 18 foes at once. Foes rise outside the light. When the guardian falls, the lamp flares up and whatever is left burns with it.
- **Between two watches** there are two doors: the ferry stall, and the One-Armed Saint (4a). The gift of a kept watch is a blessing with better odds.
- **It pays** 20, 30 and 40 Ash and 1, 1 and 2 Starshards for the guardians, and 40 Ash and a Starshard for the dawn. Best time and most watches are kept for each night. It has no leaderboard.
- **Together** the lamp is lit when everybody is ready, like a door. The host says how much oil there is; what the dark does to a hero is worked out by whoever plays them.
- Red on the floor stays with the blows of foes: the edge of the light is gold even when the oil is low, only the flame turns.
- Code: `src/game/run/vigil.js` (the night), `watch.js` (one watch), `vigil-light.js` (the sums), `watch-light.js` (what is seen), `src/world/vigil.js` (the ground), `src/ui/hud/oil.js` (the display).

---

## 8g. The Last Ferry (an escort)
A ferry with a lamp on its mast sails through the Undercroft, the caves, crypts and cells below the three realms, towards a star that fell through all of it. It steers itself; everything else is up to the heroes: keep foes off its deck, mend its hull, fetch oil when it runs dry, and stand by it while it breaks the star out of its shell. It follows the shape of *Escort Duty* in Deep Rock Galactic, told in the world of the Lampwrights.

| Escort Duty | The Last Ferry |
|---|---|
| The Drilldozer finds its own way to the Heartstone | The ferry follows the black water |
| Swarms come for as long as it drives | The same, and they climb aboard |
| Faster with dwarves near it, slower with bugs near it | The same with heroes and foes |
| Left side, right side, body: they break in this order, and what is broken stays broken | Port, starboard, keel |
| Fuel canisters and oil shale | Casks and oil seeps |
| One or two refuelling stops, in large caves joined by the tunnels it digs | A landing in every stretch, and sluices only the ferry can open |
| The Heartstone: four phases, an attack in the second and another in the fourth | The star's shell: the same |
| A final shockwave clears the cave | The same |

### The voyage
| Place | What happens |
|---|---|
| The first stretch | Three gifts at the quay. At the end a gift, and a choice of two courses |
| The second | One gift of three at the quay, as in every place from here on. At its end two doors: the ferry stall, and the One-Armed Saint (4a) |
| The third | Again a choice of two courses |
| The star | The last stand, then home |

- **The chart** is drawn when a voyage begins: still water for the first stretch and two courses for each of the other two, each with its own kind of place, its own foes, its own seed and one **sign**. The three kinds come in any order, and never the same one twice running; a kind that comes back has other foes in it. The choice stands on the gates, and is known to everybody.

| Sign | Makes it harder | Pays |
|---|---|---|
| Still water | nothing | nothing more |
| Hoards | more foes in every wave | two more hoards to loot |
| Crowned | one foe in every other wave wears a crown | 1 Starshard |
| Shoals | the ferry is a quarter slower | two seeps more, and a heart |
| Gloom | hardly a torch burns | 25 Ash |

### The Undercroft
Everywhere else a chamber is an island in the dark, open to the sky. Here it is the other way round: rooms cut out of the rock, with walls that rise around them, tunnels between them, and nothing but black where nobody has dug. The models are the dungeons of Diablo III and IV (a set of parts for each kind of place, laid out anew every time; you never see more than a small piece of a labyrinth) and the caves of Halls of Torment.

| Kind | Built | What stands there | Foes from |
|---|---|---|---|
| The Weeping Caverns | washed out: round halls, a winding course, boulders | stalagmites, glowing caps, cocoons | Hollow, Reef, Briar |
| The Drowned Catacombs | dug by masons: square halls, corners, rows of columns, alcoves with graves | skull shelves, opened tombs, the hooded dead, coffins | Chapel, Tombs, Archive |
| The Sunken Cells | square halls with guardhouses, rows of cells along the passages | bars, racks, cages, irons, barricades | Foundry, Wreck, Trench |
| The Star Pit | one round pit with three terraces | the last stand only | Trench, Chapel, Tombs |

Each has three moods of colour, chosen by the seed. In every second map one hall is built like another kind: a crypt that breaks into a cave.

One long map without a door in the middle, drawn from its seed (`src/world/under.js`, its course in `src/world/river.js`):
quay hall -> passage -> **landing hall** -> sluice -> passage -> lock hall. The third stretch has a second landing for three heroes or four.

- **Vaults** lie off the water, with one way in. In them are the hoards. **Galleries** leave a hall and come back to the water further on. Terraces with stairs stand in the halls, never in the water.
- **A sluice** shuts the way behind every landing. Only the ferry opens it, and no gallery leads round it, so nobody runs ahead and leaves the ferry alone.
- **Walls** (`src/world/rock.js`) are high at the back and knee-high in front, so that they never hide a floor. They stop shots.
- **Light**: it is dark. Torches hang on the walls and light what is near them; the lamp of the ferry lights 12 m around it, 9 m under the sign of Gloom; heroes carry their own small light. Warnings on the floor shine and are seen everywhere.
- A map is thrown away and drawn again until every hoard, seep and bell can be reached on foot.

**By the number of heroes** (`CREW` in `src/game/run/ferry-sums.js`), on top of what every fight already grows by (`PARTY`):

| Heroes | Length of a stretch | Halls and passages | Hoards | Casks at a landing | Hull of each part |
|---|---|---|---|---|---|
| 1 | 74 m | ×1 | 2 | 2 | ×1 |
| 2 | 86 m | ×1.12 | 3 | 3 | ×1.3 |
| 3 | 98 m | ×1.24 | 4 | 4 | ×1.6 |
| 4 | 110 m | ×1.36 | 5 | 5 | ×1.9 |

### The ferry
- **The deck** can be walked on by anybody and carries them along. It is as high as a step, so foes climb over the rail wherever they reach it.
- **The bell** at the stern makes it start and stop. It may be stopped anywhere, to mend it or to loot; foes keep coming, only half of each group and more slowly.
- **Its pace** is 1.5 m a second. Every foe within 6 m takes a tenth off that, down to 35%. With no hero within 10 m it goes at 60%.
- **The hull** has three parts. All damage goes to the first that still holds. Hold *use* beside a part to mend it; two mend twice as fast. A broken part cannot be mended, but at every lock the yard gives one back and makes the others whole. When the keel breaks, the voyage is lost, for everybody.
- **Boarders**: more than half of the foes go for the ferry. Whoever strikes one draws it away for three seconds. Only they hurt the hull: a blow meant for a hero does nothing to the planks they stand on. To a foe the ferry looks like a hero who never dodges (`src/game/combat/ward.js`).
- **Waves** are those of a chamber as deep, one after another for as long as it takes. Whoever comes after they have come twice is worth nothing, so nobody gains by waiting.

### A landing
The ferry runs dry and stops. Take an empty cask from the stern, set it down on a seep, and hold the place while it fills: 7 s, less with more heroes there. Carry it back and pour it in. A seep fills one cask. The bell starts the ferry again. Until then small groups come, and after a minute a full wave every time.

### Loot
Hoards lie in the vaults. One with coins, Ash or a heart is emptied at once; one with a gift is opened at the end of the stretch, with the others, so no window opens in a fight. Everybody has their own share.

### The star
The ferry sails into a round pit and makes fast. There its ram works on the shell by itself; foes near the ferry slow that down as well.

| Turn | Lasts | What happens |
|---|---|---|
| 1 | 35 s | waves |
| 2 | 40 s | few foes, and one of the star's three answers |
| 3 | 45 s | waves |
| 4 | 50 s | few foes, and another of its answers |

- **Falling stones** gather above the shell and throw themselves at the ferry after 8 s. They can be broken before.
- **Glass spires** grow around the pit and burn the ferry until they are struck down. Their light does nothing to a hero.
- **Chains** seek one hero and close after 3 s. Carried away from the ferry they cost that hero a moment; beside it they tear the hull.
- After every turn the shell bursts outward: a red circle shows how far.
- After the fourth the star is free. Its light clears the pit, and the ferry carries it home.

### What it pays
A stretch 15, 20 and 25 Ash and 1 Starshard; the star 50 Ash and 2 Starshards; signs as above. Best time and most stretches are kept for each night. Two Deeds: *Safe Harbour* (bring a star home) and *Not a Plank* (do it without losing a part of the hull). No leaderboard: that would need a change on the server.

### Together
The host decides where the ferry is, its hull, the casks, the seeps, the shell and all foes, and tells them twice a second and with every change. In between every machine sails its own ferry by the same sums, and carries its own hero. A guest who uses something on board asks the host. Hoards and gifts are everybody's own.

Code: `src/game/run/voyage.js` (the voyage), `crossing.js` (a stretch), `laststand.js` (the star), `ferry.js` (the ferry and what can be done on board), `ferry-sums.js` (all numbers and sums), `ferry-light.js` and `star-light.js` (what is seen), `src/game/foes/star.js` (stones and spires), `src/world/river.js` (the course), `under.js` (the rooms) and `rock.js` (walls and torches), `src/models/voyage.js` and `under.js`, `src/ui/hud/voyage.js` (the display), `src/net/coop/ferry.js`.

---

## 9. Models and art direction

Look: *stained glass at the bottom of the sea.* Near-black surroundings, two-band cel light, ink outlines, one saturated accent per realm, HDR glow reserved for things that matter.

- All models are **authored in code** (lathes, tapered prisms, extrusions, tubes) with gradient vertex colours — no downloads.
- Each character is one mesh with rigid bone weights (max 24 bones), posed by blended procedural animation. Emotes and scenes are performed from key poses by a body with weight (`src/models/acting/`).
- Readability: player warm gold; enemy attacks red-pink; each star owns one hue. Bars over foes are red, bars of allies (friends' life, the time a thrall has left) are green.

| Realm | Ground | Accent | Music |
|---|---|---|---|
| Sunken Wood | mossy flagstone | teal | A minor jig, 6/8, fiddle and frame drum |
| Brass Necropolis | brass-inlaid slabs | crimson / gold | D minor march, 4/4, bass clarinet and anvils |
| Tidal Abyss | wet basalt | violet / cyan | C minor, 5/4, bass flute and wine glasses |
| The Undercroft (8g) | bare earth, or flags with black water between them | torchlight | the songs of the three realms |

### Boss models and rigs

Bosses are sculpted in code (`src/render/sculpt.js`): capsules, balls and cuts blended into one smooth skin, membranes for wings and fins, then bound to a skeleton of up to 44 joints. `src/render/rig.js` adds two-bone inverse kinematics for legs and arms, spring chains for cloth and hair, and curves that lay a chain of joints along a path (tentacles, the serpent). 11,000 to 29,000 triangles each. Poses are tables per attack, blended at run time.

### Interface: an illuminated book with forged fittings

One material means one kind of thing, and every piece is lit from the upper left.

| Material | Used for |
|---|---|
| Leather board, iron edge, gilt filigree corners | Every panel |
| Torn parchment, dark ink | Anything you read or choose |
| Tarot card, crimson and gilt | Anything you choose between: Kindlings, Callings, Techniques, trades. Cards are turned over as they are dealt |
| Wax seal | Rarity, by colour, with the word beside it. The card also has a little light of that colour behind it (`.lit` in `cards.css`): the rarer, the stronger, but never more than a soft edge. A card without a rarity, such as a Technique, does not shine |
| Forged mounts and rings | Life, Lumen, Wick, Nova, Cast, afflictions, touch buttons |
| Scroll | "Press E" prompts |
| Small box of tooled leather with a gold fillet | Every row, tab and tile: dark to press, red when chosen or worn, gold leaf for the tab that is open. All of them are set in `slots.css`; a new box joins the list there |

Each way to grow in a run is dealt in a place of its own (`src/ui/screens/growth.js`, `growth.css`), so a player knows what kind of gift it is before reading a word: a Technique in a smithy with the hero's own weapon on the anvil, Stardust on a chart of the sky, a Calling in a chapel with the hero between the two cards, a lesson in the book of the Calling. The chosen card is struck for a third of a second before the window goes; in the smithy it drops to the anvil and the hammer falls. With reduced motion the window goes at once. `tests/growthfit.mjs` measures all of it for every hero. The place is always darker than the cards (`--dusk` in `growth.css`): the smithy most of all, since it is as red as they are, and only the fire behind them lights it.

The Ninefold Spire is a page of the same book: a block print of the tower on a leaf, its windows lit as far as you have climbed.

#### Two packs of pictures
Settings > Artwork chooses between them. Only the pack in use is downloaded, and changing it needs no reload (`usePack` in `src/ui/parts.js`, frames in `src/ui/print.css`).

| Pack | What it is | Made by |
|---|---|---|
| Woodcut (the default) | Every icon, card, frame, scene, hero and foe cut anew from its bare shapes: knife contours heavy in the shade, tapered gouge strokes in from the dark edge, bare paper where the light falls, flat pigments a little out of register | `tools/print`, into `src/assets/print` |
| Forged | Lit metal, enamel and cloth | the `bake:` scripts |

- A woodcut has no gradients, no glow and no bevel. If a surface needs tone, it needs lines.
- The idea of a picture belongs to the forge, the hand to the cutter: `bake:plates` runs a drawing again and keeps only its shapes, `bake:figures` does the same with the models (each solid, its bare paint, which way it faces). `cut.py` and `figure.py` then cut them, with the pigments of `pigments.py`.
- Words never stand on strokes: parchment stays bare, and on button plates the strokes stay short.
- Small black things are printed in slate or violet, or they are lost on dark leather. Eyes and lamps get a heavy line.
- The sun disc behind heroes and Techniques stays calm, so the figure in front reads first. It is the lost Sun.
- `tools/print/spire.py`, `slots.py` and `windows.py` cut the tower, the small boxes and the chart, chapel and book from nothing; both packs share them. The smithy is drawn like the scenes on the cards (`tools/smithy.js`) and exists in both. Hood, hearth and anvil have to stay where `growth.css` expects them. The cutting tools (`core.py`, `linocut.py`) come from [claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill), MIT.
- After changing an icon, card, frame or model: `npm run bake:plates` or `bake:figures`, then `python tools/print/pack.py icons` (or `arcana`, `ui`, `portraits`). `ONLY=a,b` limits both, `NEW=1` prints only what is missing. Icons come before the cards that carry them. All of it takes about 5 minutes and needs Python with numpy and Pillow.
- The pixel-art effects belong to neither pack and never change.

- Headings are gilt blackletter; everything you need to read quickly stays in the plain face.
- Text on parchment uses an ink-dark version of its colour, at least 4.5:1 against the darkest common tone of the leaf.
- Order in a fight: life first, then the goal, then feedback, then flavour. The centre of the screen stays clear.

### Kindling cards
The beast says which power the card changes; the colours say which star gave it. So a card reads before its text does.

| Card | Beast |
|---|---|
| Attack | Dragon |
| Special | Phoenix |
| Cast | Unicorn |
| Dash | Jackalope |
| Lumen | Sea serpent |
| Always on | Nine-tailed fox, star stag |
| Legendary | Winged sun lion |
| Duo | The fox, half in each star's colours |

`tools/arcana-forge.js` draws 8 beasts for 7 stars (56 images, about 1.5 MB; those of a star are fetched when it is near, the rest in the background). `npm run bake:arcana` writes them; `ONLY=a,b` limits a `bake:ui` or `bake:arcana` run to the names given.

### The people
Ten characters stand in the world (`src/models/folk.js` and `folk2.js` for the bodies, `src/game/folk.js` for who they are, what they say and where they live).

| Who | Where you meet them | What they do |
|---|---|---|
| Old Wherry, ferryman | the shop, sitting in his boat | sells |
| Hobb, smith | Wanderer chamber | teaches a Technique, or lets you rest |
| Selka, astronomer | Wanderer chamber | star bargains |
| Pip, a moth in a jar | Wanderer chamber | odd bargains |
| The Other Lampwright | Wanderer chamber | you, if you had stopped |
| Quill, archivist | the Lamphouse, in the Library | keeps the book |
| Tamsin, knight of one door | the Lamphouse, in the Yard | drills you on the straw partners |
| Fen, gardener | the Lamphouse, in the Quiet Garden | plants what you bring back; the beds bloom |
| Cresset, doorward | the foot of the Ninefold Spire, and some landings inside | opens the Spire |
| Fat-Belly Brian, keeper of the arm | beside the One-Armed Saint, and nowhere else | cheers, or is sorry for you |

- They turn their head to you, speak one line in a bubble when you come near, and never stop play to do it. Lines move on each time you meet.
- Whoever you have met below (all but Brian, who does not leave the Saint) comes to live in the Lamphouse, beside the station that suits them.
- The shop shows three wares on plinths, each with only its picture and price. Everything else (broth, a bottled Spark, new stock) is asked for by talking to the ferryman, who answers a sale, or an empty purse, in his own words.
- The camera leans toward the person waiting and comes a little closer once you stand together.

### Finding the way
- If you can see a thing it needs no label. If you stand beside it, the one prompt names it. If it is off screen, one round badge with an arrow points to it. The ring in its picture is its whole frame: no border or outline, which would be square.
- Exceptions: a ware shows its price (red when you cannot pay) and a Lamphouse station shows its name.
- When three foes or fewer remain, red skull badges point at the ones you cannot see.
- One banner at a time; toasts queue behind it. The place name fades after a few seconds and the depth track stays.
- Names under buttons and purses show for the first two descents only. Ash and Shards appear in a run only when they change.
- A gift comes in a chest (`src/game/chests.js`): it drops in when the chamber falls quiet, waits with its lock shining and the sign of the gift above it, and is thrown open. A better gift has a bigger chest. It stays open where it stood. Doors light up in the colour of what they give.
- The hero stands in a forged ring (`fx.mark`): an iron band with rivets between two brass rims, a dark edge round every part so it reads on any floor, and a spearhead with a ruby toward the aim. The ring is thin and partly see-through so it stays behind the fight; only the spearhead is nearly solid. It turns with the aim while its light stays up and left, as in the interface. Friends have the same ring with rims in their own colour, without the spearhead. The mouse pointer is a dagger and the aiming mark a brass ring with four spear points, both from `tools/ui-forge.js` in two sizes. Arrows at the edge of the screen wear the frame of the round buttons. Warnings on the floor stay plain on purpose: they must be read at once.

### Panels over the game
Everything that is a list over the game (friends, errands, chat, the keys) is one piece: `panel()` in `src/ui/panel.js`, dressed by `src/ui/panel.css`. Do not style a new list by hand.
- A panel has a head (picture, name, count) and rows. Pressing the head folds it to the picture and the count; what is folded is kept in the settings. The chat is `fixed`: it never folds, so that Write and Voice are always one press away. Its lines hide by themselves after eight seconds, and come back while somebody writes.
- Panels in one corner stand in a `.dock`, one under the other, so they cannot cover each other however long they get.
- The cards of a shared run (`src/ui/online/cards.js`) stand in such a panel, each see-through and without a frame, so the fight stays in view, with a small picture of the hero. A phone has no room for the picture: there the coloured name says who it is. What burns or freezes on them is painted by `card-fx.js`, pixel by pixel in the steps of PixelFX: tall over the face, low where words stand. An affliction gets a picture of its own through `OWN` there; without one it is a haze in its colour. With reduced motion the picture stands still.
- In a low window (`.shallow`) the cards stand closer and the chat keeps to two lines.
- What moves goes round what stands still: arrows at the edge and friends' names ask `free()` in `src/ui/room.js` for the nearest free place. A new fixed block only has to be added to the list there.
- In a run the errands open for a moment when one of them moves, and show only that one.
- On a phone the errands begin folded, and opening one list folds the others. The chat has a corner of its own there, on the right under pause: two round signs, Write and Voice, with the last two lines under them.
- `tests/panels.mjs` measures every block on the screen and fails when two of them touch. `tests/thumb.mjs` presses the chat and the heads with a finger on a phone, and looks that the stick stays out of it.

### On a phone
The game owns the screen (`src/ui/touch.css`, all of it under `.touch`; the logic is `touch()` and `thumbs()` in `src/ui/touch.js`).

- Nothing sits in the middle and nothing has a frame. Life, Lumen and level are three thin lines in the top corner.
- The stick appears under the thumb, anywhere on the lower left, and follows it. It lies under the interface: the chat and the heads of the lists take their own presses, and no stick is born on them. At rest it is not drawn (a faint one shows during the first two descents).
- One thumb cannot walk one way and aim another. So while a move lasts (attack, special, lantern, Nova, charging included) the hero stays turned to a foe in reach, wherever the stick leads: the one closest to where the stick points, and once chosen it is not left for a mere tremble. With nobody in reach the stick aims, and between moves the hero looks where they walk. The sums are in `src/game/combat/aiming.js`; `tests/aim.mjs` runs away from a foe with every move.
- Buttons are flat and see-through. *Controls* has a slider for how strongly they show.
- *Controls > Button layout* (`src/ui/screens/arrange.js`) lets a player drag the stick and every button on the game itself, and set the size (70 to 180%) and opacity of one, or of all with none picked. The board with the sliders keeps to the half of the screen the picked button is not in. A phone held upright has a layout of its own. A stick that rests on the right is called from the right half. The first places are in `touch.css`; `settings.layout` keeps only what was changed, counted from the nearer side so that it fits another phone (`src/ui/controls.js`). A new button needs its place in `touch.css` and its name in `CONTROLS`. `tests/arrange.mjs` does all of it with a finger.
- The emote wheel has a small button in the top corner beside pause. A tap opens the wheel, a second one takes a place, and a tap beside it closes it. Safari sends mouse events after a touch, so a mouse press within a second of a finger is not one (`src/core/input.js`): it would strike.
- Only what can be used is drawn: special and lantern leave between fights, the Nova button exists only when the ring is full.
- Beside a person, a ware, a gift or a door, the attack button turns into that thing. It waits for half a second without an attack, so a hammering thumb never picks a door by accident.
- A boss entrance hides the whole interface, and a tap anywhere skips it. Bosses speak in subtitles.
- Held upright, the camera stands further back than on a desktop.
- A tap in a window counts when the finger leaves the button, even if it rolled a little (26 px), stayed long or came straight after a drag; a finger that has moved a list presses nothing. A slider goes where it is pressed (`src/ui/finger.js`). `tests/taps.mjs` presses the buttons of every window that way, and with `IPHONE=1` as strictly as Safari.
- A window never follows the finger: only a `.scroll` in it does (`holdStill()` in `src/ui/device.js`). `tests/touchui.mjs` tries to drag every one of them with a finger, and taps the emote wheel the way Safari does.

### Effects
PixelFX is the look of every hit, blast, death and heal. Follow its own guide, `node_modules/pixelfx/skills/pixelfx/SKILL.md`: use the ready-made effect, stand it on its origin, keep hard pixels, recolour through the tint. Do not swap these for another style. PixelFX draws from the side and the game's camera looks down, so `npm run bake:fx` bakes the same painter, colours and timing from the game's angle (`tools/look-down.mjs`): what spreads over the floor (shock rings, cracks, smoke, shards) is flattened to the floor, what flies up is foreshortened. Small sparks of a blow stay side on. In `src/render/pixelfx.js`, `SPAN` is how wide each effect was drawn, so `fx.fit(name, radius)` covers the area it really hits, and `LIFT` lowers the few that hang too high. After changing the angle or an effect, bake again.

A light that marks a place (a gate, a gift, a spire, a friend's ping) is `fx.shaft`: dithered light standing on a round foot with sparks rising in it. Gates and stations use `gateLight` in `src/game/lights.js`, which adds the pool on the floor and the lamp.

Weapon moves and boss attacks have pixel art of their own, drawn in `tools/art` with PixelFX's painter and baked by `npm run bake:art` into one sheet (`src/assets/art.webp`, about 1 MB; `tools/squeeze.py` packs it without changing a pixel). Each channel is a layer: red is brightness (upper half takes the effect's colour, lower half is smoke, stone or bone), green is how solid it is, blue is the light around it. `src/render/art.js` sets it into the world in one draw call: `fx.art` plays a picture once, `fx.show` draws it this frame, `fx.row` plays several along a line. How it stands belongs to the drawing: `lay` is flat (slashes at blade height, pools on the floor), `along` runs from hand to point (stabs, arrows, ropes), `stand` faces the camera from its floor spot, `wall` stands across the aim.

Rings, beams and breaths that change size are worked out per pixel in `src/render/flow.js` (`fx.band`, `fx.ray`, `fx.gout`; `fx.ripple` and `fx.flare` play by themselves). A wave is a thing in the room, not a card: `fx.roller` in `src/render/roller.js` has a back, a lip and a hollow under it, `fx.prow` (`prow.js`) is a wedge with a ferry in it, `fx.choir` (`choir.js`) a wall of organ pipes. The wave is only water: fish, souls and a burning ship in it are pixel art from `tools/art/song.mjs`, never models. What they share, the mesh, the light on what rides in them and the one call for all, is in `src/render/herd.js`. Everything, base weapons included, shares the pixel size, colour ramp, dither and glow steps of `src/render/tone.js`: change the look there.

Rules for an effect:
- **Layers**: a small white-hot core, the full colour, a deeper neighbour of it (never black), a stepped glow, light on the floor, sparks, then thin smoke.
- **No outlines and no flat fills.** An edge comes from noise and light, and breaks up into single pixels.
- White is for the core only. Many hits at once must not add up to a white blob: give a new hit effect a limit in `CAP` (`src/render/pixelfx.js`).
- Its size is the area that hits. Red warnings stay plain, so that they never look like an effect.
- Earth, wood and bone take their own colour (`DUST`, `WOOD` in `bosses/ink.js`) and give no light.
- **Settings > Effect quality** (High, Medium, Low, Minimal) makes effects thinner, and play is the same (`SOLID` in `src/render/fx.js`). Minimal also leaves out bloom and the pools of light that say nothing (`fx.ambient`): they cost the most, so a weak device can spend that time on a sharper picture. What flashes by thins most, a hero's own shots and places a little. Whatever a foe threatens with stays whole: draw it outside `fx.thin()`.

Look at new art first as a sheet (`SHEET=out.png ONLY=name node tools/bake-art.mjs`), then in the game (`tests/formsheet.mjs` with `LIST=hero.aspect`, `tests/bosssheet.mjs` with `TH=hall`). `tests/framecost.mjs` times the same fight frame by frame.

### Reading a menu without reading
Picture first, number second, sentence last. Every icon is forged in colour by `tools/icon-forge.js` (`npm run bake:icons`); every hero, aspect, foe, boss and character is a photograph of its real model (`npm run bake:portraits`). Run both again after changing a model or an icon, then the woodcut pack. Each Lampwright has a card for every weapon, 21 in all: its own stance (`STANCE` in `tools/studio-sets.js`) before its own country (`COUNTRY` in `src/ui/pages/heroes.js`). Pointing at a weapon turns its card up.

- Every large window has the same frame (`folio()` in `src/ui/frame.js`): tabs, a title, a cross, the page, and a foot for what is done with it. On a desktop the tabs are at the top (Q and E, or the bumpers), on a phone held upright at the foot, on its side at the left. Each page has pictures to choose from and one spot that explains whatever you point at. Numbered parts (1, 2, 3) say in which order to look.
- **Nothing jumps.** No box in a window grows, shrinks or moves because something else was chosen, filtered or turned over: every card, row and strip has a set height for each size of screen, a list that is longer than its place scrolls, and the pictures of heroes, foes and bosses are squares of one size. On a phone the heroes stand in one row that goes sideways. `tests/still.mjs` presses everything there is to look at and measures it.
- **Running text.** A line that is too long for its place runs slowly to its end and back (class `run`), and so does a text of a few lines, up and down (`runy`); `src/ui/running.js` moves them. With *reduced motion* it turns over like a page instead. It is a way out, not a style: a text that can be shorter is made shorter, and a window does not explain what its picture or its button says already.
- The Mastery page has the tree, both Novas beside it, and one strip that explains the chosen node or Nova. There is no separate page for Novas.
- The tabs of the Lamphouse are Heroes, Orrery, Mastery, Ledger and Errands. **The Vow Altar is not among them**: vows and the relic belong to one descent, so the way there is the choice of the night (*How dark is the night?*) and the door of the Spire. Coming back from it goes on with that choice. Its place on the isle opens it too.
- Learning a Mastery asks for a press on *Learn*, after the node has been looked at: it cannot be taken back.
- Settings are grouped (audio, display and graphics, gameplay and accessibility, danger zone). What belongs to the hands, such as the opacity and the layout of the touch buttons, is under *Controls*. *Reset defaults* leaves the emote wheel and the button layout alone.
- The leaderboard shows your own rank, best value and hero, and keeps your row in sight below the list. The server sends the first fifty, so looking for a name and turning pages happen among those (`src/ui/online/board.js`).
- The end of a run (`src/ui/pages/end.js`, `src/ui/screens/summary.js`) has two looks, and nobody should need to read the title to know which. **Victory** is wide and gold: the sunrise behind the hero, the numbers on parchment. **Defeat** is a burnt-out frame: the hero in the dark, who felled them, the way down with the place where it ended, the numbers as a plain list. A climb shows the bosses of its floors instead of the way.
- Its lines come one after another, about a fifth of a second apart, each with a note: upwards on a victory, downwards on a defeat. A press anywhere shows them all and never leaves the window. With *reduced motion* everything is there at once, with one sound. A new line is an entry in `LINES` and in `ACCOUNT` (`src/game/tally.js`).
- `tests/uisizes.mjs` opens every window at one size of screen and says what is cut off, covered or too small for a finger.
- Effects are chips read from the upgrade's own `st()`, so a menu can never disagree with the game. Green helps, red costs, gold is chosen.
- Foes and bosses you have not met are silhouettes in the Ledger.
- In a run, the bar at the lower right shows each button; a gift tints it and pins its star there. In the Lamphouse, every station has a name plate that points the way when it is off screen.

### Big things behind a map
A theme may name a `skyline` (`src/world/themes.js`): five large models behind the arena. The camera always looks from +x+z, so `arena.js` sets each one further back than all the floor in its line of view; nothing tall may stand anywhere else. `tests/skyline.mjs` traces the lines of sight. Model names are shared by every file (`addProp`), so a new one needs a name of its own.

### Triangle budget
Every mesh is drawn about three times (body, ink, shadow), so small things stay cheap: a weapon averages under 400 triangles, and `geo.js` gives small balls, capsules and rings fewer faces on its own.

---

## 10. Sound design

Dark folk for the places. A fight is an orchestra with a metal band in front of it: two guitars, bass, a rock kit, brass, a choir. Every note is written out by hand in `tools/audio` and played by
recordings of real instruments; every effect is made from recordings of real things. Nothing comes from an audio generator.

- **Theme.** One figure runs through everything, the lamp motif: a fall of a fourth, a leap of a sixth, a step back down. A solo
  cello has it in the Lamphouse. The wood bends it into a jig, the deep slows it to an oar stroke, defeat loses its last note, and
  victory turns it to the major.

| Piece | Heard | Players |
|---|---|---|
| The Lamp Stays Lit | Lamphouse | solo cello, alto flute, folk harp |
| Under the Drowned Trees | Sunken Wood | harp, bass recorder; the fight is a fiddle jig at a gallop, guitars and double kick |
| Names in the Slag | Brass Necropolis | bass clarinet, thumb piano, zither; the fight is a thrash beat at twice the speed, low brass, choir and anvils |
| What the Water Kept | Tidal Abyss | bass flute, wine glasses, harp; the fight is ten strokes to the bar (3+3+2+2), low guitars, horn and choir |
| The Hill Stands Up | every boss of the Sunken Wood | 7/8 at 170, guitars, horns, frame drums |
| Furnace Hymn | every boss of the Brass Necropolis | 152, double kick, trombones, anvils, then the pipe organ |
| The Drowned Court | every boss of the Tidal Abyss | a waltz at 192 over a six-beat gallop, then the brass and choir |
| What the Fire Left | second forms of the Sunken Wood | 188, a 3+3+2 pull, fiddle, frame drum and double kick; the harp is gone |
| The Name on the Stone | second forms of the Brass Necropolis | 6/8: a cello and a viola alone against each other over a slow beat, then everybody at once, then the organ |
| The Names of the Drowned | second forms of the Tidal Abyss | a waltz at 208 that the choir sings, with the band far down on one low note before the end |
| Lamps Along the Road | victory | the Lamphouse players, then everyone |
| One Wick Short | defeat | cello, once |

- **Layers follow the fight.** Places and bosses have two layers in step. In a realm the quiet one is for walking; when the doors
  shut, a horn and two war drums sound and the band is in within a quarter of a second, about 11 dB louder. The last wave, an elite and
  a guardian push it further. A boss has the band from its first bar; under half life it roars and the choir, the low brass, a
  lead guitar and a second kit join.
- **A fight has no holes.** Something strikes in every half bar of a battle layer, and those layers are squeezed so that the quiet
  bars stay close to the loud ones. Places keep their silences.
- **Effects.** 54, each a stack: contact, body, weight, tail. Contact and body are recordings. In a fight, a driven middle (300 to
  800 Hz) carries the blow on small speakers and a low drop falling to 30-60 Hz carries it on large ones. The kill that ends a wave,
  an elite or something heavy has a sound of its own. Common ones have 3 to 6 takes. Materials are steel, oak,
  stone, water and flame. Rewards are a folk harp, chimes and a wine glass; they are played in D and follow the key of the music.
- **Choosing.** A window with cards is quiet: what still rings from the fight fades, the deck comes to the table, and each card is
  heard as it turns. The sound is called by the card's own animation (`animationstart` in `ui/listen.js`), so a slow frame moves both and a
  closed window is silent. Real cards on oak, two harp strings for the pick, a glass for a rare one, a soft drum and an open chord
  for a calling. No combat sound belongs here. `tests/cardsound.mjs` measures loudness and timing.
- **The account.** The numbers at the end of a run each have a note, called by their own animation too: a bright harp string and a
  touch of glass going up on a victory, a low string and a soft drum going down on a defeat. Both follow the key of the music.
- **Place.** A quiet looping bed for each realm: hearth, wind and drips, furnace, deep water.
- **Mix.** Music, effects and air buses, and a small stone room for distant effects. Big sounds push the music back; a heavy blow does so for a fifth of a second, which is what makes it land. Menus muffle
  it. Sliders are squared so they feel even.
- **Loading.** The sounds and the music of the isle come right after the start, all other music later in the background, into the browser's store and not into memory (section 11). A piece is decoded when it is about to play; only the current piece stays in memory. The music of the second forms is fetched when a Restless fight begins, not before: most fights never need it.

`listen.html` is a listening room for every track and effect. [tools/audio](tools/audio/README.md) has the scores and the way to
render them again.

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
| Dynamic resolution + 3 quality tiers (`src/render/sharpness.js`) | Holds frame rate on weak GPUs. A tier is limited by the number of pixels, never by a fixed device pixel ratio, so phones and scaled desktops can reach every pixel they have. What a device manages is remembered on that device, not in the save |
| A chamber's foe models are built behind the closed iris | No hitch when a wave arrives |
| Everything is fetched before it is needed (`src/core/ahead.js`), but only once the title screen is up: first sounds and menus, then the rest, one file at a time | The start waits for nothing it does not show, and later nothing waits. On mobile data, a slow line or with data saving on, as far as the browser tells, the rest is fetched when needed; while friends play, it waits |
| Shader programs of floors and bosses are built and used once behind the title screen (`src/render/ready.js`) | The first boss came with a stop of half a second |
| Interface art is baked to 30 small images (715 KB), and the fight HUD uses no CSS filters | HUD repaints stay cheap |

`tests/load.mjs` times the start with an empty cache on a slow line (`MBIT`, `PING`, `CPU`), `tests/hitch.mjs` finds the frames that take too long on entering every hall and boss room.

```
src/constants  names and numbers shared by all
src/core    state, events, utils, input, audio (mixer, music director), save (and where it is kept)
src/lang    every text the player reads, one folder for each language, and tr() that looks them up
src/audio   the list of tracks and effect takes (the sound itself is in public/audio)
src/render  renderer + post, materials, geometry builder, rig, effects
src/models  player, enemies, bosses, props
src/world   realms, themes, field (height, collision, routes), map generator, arena
src/game    player, kit, heroes/ (one file each), blessings, combat, enemies, bosses, hub, meta, modes,
            run/ (the ways to play, rooms, doors, waves), rewards/, shop, encounters,
            rules (ranks, difficulty, omens), party (what more players change), afflict, setpieces, growth, checkpoint
src/net     accounts and saves on the server, links between players, coop/ (see 8d)
src/ui      online/ (rooms, chat, voice, friends on screen), HUD, menus, icons, portraits (style.css = layout, skin.css = materials, frame.css = the frame of every large window, pages/ = one stylesheet for each page, stations.css = shared parts, cards.css = tarot cards, signposts, speech and the trade panel, slots.css = the small boxes, growth.css = the places where a hero grows, print.css = the woodcut pack, touch.css = everything about phones)
tools       ui-forge.js draws the interface art; `npm run bake:ui` writes src/assets/ui; bake:arcana, bake:icons and bake:portraits write their folders
            (needs the dev server on port 5199)
```

---

## 12. Not in this version

Voice acting, languages other than English (the texts are ready for them: `src/lang`), matchmaking with strangers, passing a run to another host, branching dialogue.

---

## 13. Quality standard

[threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) is the anchor for this project: its game-feel timings, render budgets, UI rules and QA checklist decide what counts as finished. Results are in `artifacts/final-evidence.md`.

[PixelFX](https://github.com/patch-gg/pixelfx) (MIT) 0.3.1 supplies the pixel-art accents: 15 effects on hits, crits, blocks, blasts, deaths, heals and star powers. `npm run bake:fx` bakes them into one 2048x1204 atlas (`src/assets/pixelfx.webp`), storing brightness, coverage and glow so the shader can tint one bake to any star's colour. The whole layer is one draw call, no PixelFX code ships in the game, and Settings > Pixel effects turns it off.

