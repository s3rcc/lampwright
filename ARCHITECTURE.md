# How the code is built

For whoever changes the game. What the game *is* stands in [DESIGN.md](DESIGN.md); how to run and publish it in the [README](README.md).

If you come from web development: think of `sim()` in `src/main.js` as a render loop that runs 60 times a second, of `G` as the global store, and of `src/ui` as an ordinary front end drawn over a canvas.

## Layers

A folder may only import from the ones below it. `npm run lint` checks this.

| Folder | Knows about | Must not know |
|---|---|---|
| `src/main.js` | everything; puts it together and runs the loop | |
| `src/ui` | the game, to show it and to start things | |
| `src/net` | the game, to share it with friends | |
| `src/game` | rules: heroes, foes, rooms, rewards | `ui` (except the icons) and `net`. It asks `G.ui` and `G.net` |
| `src/world` | how places are laid out | what happens in them |
| `src/render`, `src/models` | how things look | the rules |
| `src/core` | input, sound, saving, random numbers, news | anything above |
| `src/constants` | names and numbers shared by all | anything at all |

No file may import itself in a circle, by any number of steps. `tests/unit/architecture.test.js` checks that.

## Four rules

1. **Content is data.** A new reward or crown is an entry in a list, not another `if` in the middle of a fight.
2. **Rules do not draw more than they must.** New calculations go into functions that take values and return values, so a test can call them.
3. **Dependencies are visible.** Import what you need. Do not hang functions on `G`.
4. **One job for each function and file.** If the comment on top needs the word "and", think again.

## Three ways to stay loosely coupled

**A registry** when there are many of a kind. Each entry carries its own behaviour, and the code that uses it never asks which one it has.

**News** (`src/core/events.js`) when something happened and others may care. The one who tells does not know who listens:

```js
emit('foeKilled', foe, src, angle); // combat/blows.js
on('foeKilled', (foe) => { … });    // growth.js counts it
```

The list of news stands at the top of `events.js`. Listeners run at once, in the order they signed up.

**A mode** (`src/game/modes.js`) for a way to play. Rooms, bosses, doors and the end of a run ask `modeOf(run)`; only the mode knows the answer.

## A run, step by step

```
isle (hub.js)
  startMode()            modes.js            which way to play
  newRun()               run/new-run.js      a fresh hero and run
  setArena()             scene.js            clear the stage, build the next place
  updateRun()            run/room-states.js  every frame: enter -> fight -> clear, or enter -> quiet
     ROOM_TYPES[type]    run/room-types.js   what this kind of place does
  placeGift()            rewards/gifts.js    the chest, and giving what is in it
  openDoors()            run/doors.js        and on to the next place
  bossIntro(), bossDown()  run/bossfight.js
     relight            run/relight.js      a Restless boss gets up again (thrown in run/restless.js)
  endRun(), leaveRun()   run/leaving.js      lost, given up, put aside, picked up again
  playScene(moment)      scenes/play.js      what is watched before the first room, after the last one and on the way home
```

`run/descent.js` holds the normal run, `run/spire.js` the Ninefold Spire, `run/vigil.js` the Vigil (one watch of it is `run/watch.js`), `run/voyage.js` the Last Ferry (a stretch is `run/crossing.js`, its end `run/laststand.js`, the ferry `run/ferry.js`; its maps are rooms in rock, drawn by `src/world/under.js` with the walls of `src/world/rock.js`). A place that begins only when its heroes are ready has a `start` in `run/room-types.js`; in co-op that is a vote.

## A blow, step by step

```
hitArc(), shoot(), …     combat/blows.js, projectiles.js   whom it touches
  damageEnemy()          combat/blows.js      does it: life, knockback, the hero's gifts
    strengthOf(), withstand()   combat/damage.js     only sums; no fight needed to test them
    showHit()            combat/feedback.js   numbers, sparks, sound; decides nothing
    shake()              combat/poise.js      does it stop what the foe is doing? stun() asks the same
    killEnemy()          combat/blows.js      tells the news: foeKilled
```

The other way round it is `hurtHero(hero, …)`. Always say which hero: in co-op a foe may be busy with a friend.

## A foe's frame

`updateFoes()` in `foes/update.js` takes each foe through short steps: how fast its time runs, whether it is held, what it plans, where it walks, walls, landing, looks. What makes one foe different from another is in its definition, above all in `ai`:

```js
*ai(e) {
  yield* approach(e, 2.4, 3.5);                     // foes/steering.js
  yield* strike(e, { r: 2.3, t: 0.5, lunge: 9 });   // foes/attacks.js: warn, then hit
  yield* wait(e, 0.45);
}
```

That is a generator: each `yield` waits for the next frame. `token()` waits for its turn. From then until the blow has landed the foe stands firm (`brace()` in `combat/poise.js`); a `wait()` that draws a warning counts as a wind-up, one without is a rest. Whoever the foe is dealing with is `e.target`, never `G.player`.

## A thrall's frame

The dead who follow the Necromancer are neither foes nor heroes. `updateThralls()` in `thralls/thralls.js` runs right after the hero and before the foes. Each is in one phase (`rise`, `go`, `wind`, `leap`, `fall`), and `PHASE` says what it does in it.

| File in `src/game/thralls` | What |
|---|---|
| `registry.js` | what makes one kind different: life of the candle, blow, pace |
| `rules.js` | whom they go for, where they stand, how strong they are: only sums |
| `thralls.js` | getting up, a frame of their lives, going out; what a hero can ask of them |

A hero with `summon` in their file calls them by holding the Attack: `tapOrHold()` in `player.js` pays with one of `player.calls`, which are counted by the same sums as the charges of a Special (`combat/charges.js`).

They strike with `damageEnemy()` and the source `thrall`. A hero hears of them through the trait: `bite(p, x, z)` and `out(p, thrall)`. In co-op every machine moves its own; `net/coop/thralls.js` shows them to friends.

## The interface

`src/ui/ui.js` only puts `G.ui` together, from groups of methods:

| Where | What |
|---|---|
| `ui/frame.js`, `ui/frame.css` | `folio()`, the frame of every large window: tabs, head, cross, page, foot, and where each of them goes on a phone |
| `ui/pages/` | what stands in that frame, one file for each page with a stylesheet of the same name; `ui/menus.js` opens them |
| `ui/screens/` | windows, one file for each kind |
| `ui/hud/` | what stays on screen in a fight; `hud.js` has one function for each part of it, `gauge.js` is the ring that shows how long the second hand lasts |
| `ui/finger.js` | presses a button of a window when a finger leaves it, since a phone makes no click of a touch that slipped |
| `ui/running.js` | a text too long for its place runs through it: `.run` sideways, `.runy` up and down |
| `ui/windows.js`, `ui/listen.js` | opening and closing; clicks, keys, gamepad |
| `ui/touch.js`, `ui/controls.js` | the stick and buttons of a phone; where a player has put them |
| `ui/wheel.js` | the emote wheel; `ui/screens/emotes.js` fills it, `ui/hud/emoji.js` draws the picture over a head |
| `ui/version.js` | asks the server for a newer version when the page opens or wakes, and loads it where nobody loses anything |
| `ui/parts.js`, `ui/rows.js`, `ui/panel.js`, `ui/page.js` | the reusable pieces: icons, cards, prices; rows of settings; folding panels; what several files share |
| `ui/online/panel.js`, `ui/online/board.js` | the Online window; its leaderboards |

The rules open a window through `G.ui` and hand over what happens next as a function, so they never know what it looks like.

## Shapes

`src/game/types.js` describes hero, foe, foe definition, blow and run. The editor shows it if you write `/** @param {import('./types.js').Foe} e */`. A test checks that every field in it is still used.

## How to add…

**…a reward.** One entry in `src/game/rewards/registry.js`: `name`, `icon`, `c`, `d`, `weight(p, r)` and `give({ p, r, reward, bonus }, done)`. Always call `done()`. Add the texts to `src/lang/en/game.json`. Doors and chests find it by themselves; the ferry sells it once it is on the shelf in `buildShop()`.

**…a crown for elite foes.** One entry in `src/game/foes/affixes.js` with a colour, a text, and any of `onSpawn`, `onHitPlayer`, `afterHitPlayer`, `onDeath`.

**…a foe.** `D('name', { … })` at the end of `src/game/foes/ordinary.js` or `tricksters.js`, with `realm`, `rank`, `from` and `cost` for the planner in `rules.js`, and `ai` and `pose`. Its model is an entry in `src/models/foes.js`. `FoeDef` in `types.js` lists the fields. `tests/unit/content.test.js` tells you what is missing. With `heads: 2` it only comes for two heroes or more and takes the place of another foe. One that seizes a hero (`foes/snatchers.js`) also needs `grip`, `touch: grab(e, …)` in its attack, `carry()` in its plan and `squeeze` in its `tick`, all from `foes/seize.js`. A trick for Hard, Hell and co-op is a line in the foe's `ai` behind `tricky(e)`, a text in `trick` and a sign in `tests/tricks.mjs`; from how many heroes on is `tricks` in `DIFF`.

**…a boss.** `boss('name', { … })` in a file of `src/game/bosses/`, its model in `src/models/bosses/`, and its id at the end of a hall's list in `BOSSES` in `src/game/bosses.js`; who of the list waits is decided in `run/lairs.js`. It also needs an entrance in `bosses/intro2.js` (tools in `bosses/stage.js`) and a view in `bosses/intro.js`, its words in `TAUNT` and `LAST` in `run/bossfight.js`, its music in `BOSS` in `src/core/audio.js`, texts in `foes.json`, and a portrait in both packs (`BIG` in `tools/studio-sets.js`). `tests/unit/bosses.test.js` tells you what is missing.

**…a second form of a boss.** `boss('nameRelit', { … })` with its own model, a `line` it says, a `wake` for the moment it stands up (and a `calls` for the breath before it, while the first form still lies there) and the poses `rise` and `roar`; one line in `RELIT` in `src/game/bosses.js` makes the first form able to be Restless. It also needs a view in `bosses/intro.js`, its words in `LAST` in `run/bossfight.js`, texts in `foes.json`, a portrait in both packs, a line in `RELIT` in `tests/bossrooms.mjs`, its music in `BOSS` in `src/core/audio.js` (one piece for each realm) and `hall`, the name of what becomes of the hall. The first form must keep its `kneel` pose. `again(MOVES, 'name')` from `bosses/kit.js` keeps an old attack. The design of each is in `docs/second-forms.md`.

**…a performance** (an emote, something the heroes do in a scene, a signature). A `clip()` of key poses in `src/models/emotes.js`, `moves.js` or `signatures.js`: seconds, and what matters at each. What a key can say stands at the top of `src/models/acting/clip.js`. `acting/body.js` plays it on any of the nine: it gives the joints weight, brings hands and feet to where they are meant to be, lowers the hips until the feet reach the floor and lets cloth, hair and lantern trail behind. `acting/feet.js` walks and turns, `acting/limbs.js` has the sums. Only emotes and scenes are performed; in a fight the poses of `player.js` and the moves apply as they are. The body writes finished angles into the rig, so friends need no message for any of it. `tests/unit/acting.test.js` checks every performance.

**…a scene a run begins or ends with.** `scene('id', { at, party, weight, must, *play(f, heroes) })` in the file of its moment in `src/game/scenes/` (`departures`, `entrances`, `victories`, `defeats`, `homecomings`, and `party-…` for shared runs). `at` lists its `MOMENT`s, `weight(f)` and `must(f)` read the facts of `scenes/facts.js`. `play` is a generator that yields once a frame; `heroes[0]` is this screen's own hero, and all of them are stand-ins (`scenes/cast.js`), so a scene may move, drop or hide them. The camera, the light, mist, a sun and the words are in `scenes/kit.js`, the gesture of each hero in `scenes/flourishes.js`; use the camera of the kit, which goes round whatever hides the heroes in a generated room (`scenes/sightline.js`). What the heroes do is a performance from `src/models/moves.js`: `d.play(moves.kneel)`, `d.rest()`, `d.act('bow')` for an emote. `d.look` is who or what they look at, `d.spot` what their hands are about. They walk with `d.walk()`, which gets going and slows down by itself, so wait for `d.way` instead of counting seconds; `d.halt()` before the scene moves them itself. Things on the set are in `src/models/stagecraft.js`, words in `src/lang/en/scenes.json`. A scene has a chance of its own (`aside()` in `src/core/utils.js`) and changes nothing a rule reads: call no `hurtHero`, give nothing, and write to nothing but `G.ui`'s captions. Scenes of a shared run may only weigh what every machine knows, or friends see different ones. `tests/scenes.mjs` plays every scene and draws a strip of each in `artifacts/shots`. A scene is heard through `say()` alone, with the names in `FOLEY` (`scenes/foley.js`); everything else of the world is silent meanwhile, and `tests/scenes.mjs` listens.

**…a turn of a hall.** An entry in `TURNS` in `src/world/turns.js`: colours that replace those of the realm, how the models that stand there are painted (`cast`, with `more` for pieces added to them), cracks or water on the floor, and what moves there afterwards (`live`). It has to work in every hall, the Spire's too, so it names models it knows and has an `else` for all others. `src/models/recast.js` paints a copy of a finished model once; no draw call is added. `G.arena.prepare(name)` paints ahead, one model a frame, and `G.arena.turn(name)` turns the hall. It changes nothing a rule reads.

**…a thrall.** One entry at the *end* of `THRALL` in `src/game/thralls/registry.js` (co-op sends the kind by number), a model of the same name in `src/models/thralls.js` with a bone called `candle`, its poses in `poseThrall()`, and a name under `heroes.thralls` in `src/lang/en/heroes.json`. Call it with `raiseThrall()`.

**…a new kind of attack.** A generator in `src/game/foes/attacks.js` that warns before it hits. Ask `eachHero((hero) => …)` whom it touches.

**…a bonus to damage.** A number in `S0()` in `src/game/player.js`, one line at the end of a list in `src/game/combat/damage.js`, and a test beside the others in `tests/unit/damage.test.js`.

**…a screen.** A file in `src/ui/screens/` that exports an object with one method calling `this.open(html, { button: action })`, and its name in the list in `src/ui/ui.js`. A large one builds its html with `folio()` from `src/ui/frame.js`, and whatever can be too long for a phone stands in a `.scroll`: nothing else in a window follows a finger. Give its boxes set heights, and a text that may be too long the class `run` or `runy`; add the window to `tests/still.mjs`, which finds whatever jumps. Look at it with `tests/uisizes.mjs` at every size and add it to the list there and in `tests/touchui.mjs`. Two parts with the same method name are refused at the start.

**…something on the display.** A function in `src/ui/hud/hud.js`, called from `tick()`. Write to the page only inside `set(name, value, …)`, which runs when the value has changed.

**…something for the second hand.** A weapon is one entry at the *end* of `VOTIVES` in `src/game/spare/votives.js`: `id`, `name`, `d`, `icon`, `c`, `most` uses, `costs`, and `moves` with `attack` and `special`, written like a hero's; its model in `src/models/votives.js`, a picture in `tools/icon-forge.js` and its texts in `src/lang/en/spare.json`. Something to wear has a `hull` as well, and may have a `dash`, a `dashAttack` and a motion set of its own: `src/game/spare/pilgrim.js` with `src/models/pilgrim.js`, or `stylite.js` in both places. What all engines share is in `src/models/engine.js` (skeleton, putting it on, folding up, falling apart) and `src/game/spare/engines.js` (climbing in and out); it needs an entry in `ENGINES` in `src/models/player.js`. Shells that are left behind are drawn by `src/game/spare/shells.js`. A body that is worn keeps the names and the order of a hero's bones, and new bones go at the end, because poses are sent to friends by number. `src/game/spare/hand.js` draws, uses up and breaks them. The One-Armed Saint (`src/game/saint/`) finds a new one by itself, and `prizes.js` there lets its model fall out.

**…a doom.** One entry at the *end* of `DOOMS` in `src/game/saint/dooms.js`: `icon`, `c`, and either `fights` with `st(s)`, which changes the hero's numbers in `recalc()`, or `life` or `gold`, taken at once. Also a model in `DOOM_FORMS` in `src/models/prizes.js` and texts under `doom` in `src/lang/en/saint.json`. `curse.js` lays it on the hero and counts it down with the news `fightWon`; the list is `G.run.dooms`, saved with the run.

**…a person.** A model in `src/models/folk2.js` and an entry in `CAST` in `src/game/folk.js` with a place on the isle, or in `ABROAD` for somebody who is only met where they work. `addFolk()` puts them there; `react(n, kind)` lets them speak a line of that kind.

**…an emote or an emoji.** One entry in `EMOTES` or `EMOJI` in `src/game/emotes.js`, its name in `src/lang/en/game.json`, and a flat picture `act-…` (a figure in `tools/signs/signs.js`) or `emo-…` (an svg beside it), written by `npm run bake:signs`. An emote also needs its performance in `EMOTE_CLIPS` in `src/models/emotes.js`. Never rename an id: saved wheels and friends know it. `tests/emotes.mjs` takes a picture of every emote.

**…something for sale.** Prices are in `PRICES` in `src/game/shop.js`. Services both traders offer are small functions such as `warmBroth()`.

**…a wanderer.** One entry at the *end* of `ENCOUNTERS` in `src/game/encounters.js`. Saved runs remember them by number.

**…a kind of place in the Undercroft.** An entry in `BUILT` in `src/world/under.js` (how its halls and passages are made), one of the same name in `THEMES.under` (its props, its moods, and in `haunts` whose foes live there), its name in `src/lang/en/world.json`, and what stands there in `src/models/under.js`. `tests/plan.mjs` then tries it by itself; add it to `KINDS` in `tests/unit/undercroft.test.js`; look at it with `PART=tour THEME=name SEED=3 node tests/cdp.mjs tests/voyage.mjs`.

**…a kind of room.** A name in `src/constants/rooms.js`, an entry in `ROOM_TYPES`, and a door that leads to it, in the mode. One with a map and goals of its own, like Two Roads, has a plan in `src/world/roads.js` that says where things stand, and a rule in `run/two-roads.js` that only reads those places.

**…a way to play.** A name in `src/constants/modes.js`, a file beside `run/spire.js` that calls `registerMode()`, and a line in `src/game/content.js`. The comment in `modes.js` lists what a mode must answer, and it refuses to start with one missing. Set `run.mode` in `setUp()`.

**…an effect on a player's card.** A function in `PAINT` in `src/ui/online/card-fx.js` that gives the light of one pixel, and when it shows in `layersOf()`. `tests/cards.mjs` takes a picture of every state.

**…something for co-op.** See "Rules for adding to it" in section 8d of [DESIGN.md](DESIGN.md).

Anything in a new file that signs itself up needs its line in `src/game/content.js`.

## Names

| What | How | Example |
|---|---|---|
| Files | lowercase with hyphens | `room-types.js` |
| Functions, variables | camelCase, starting with a verb for functions | `placeGift` |
| Classes | PascalCase | `Player` |
| Constants, registries | capitals; plural for a list | `ROOM_TYPE`, `REWARDS` |
| Every frame | `update…`, or `draw…` if it only draws | `updateRun` |
| Making something | `create…`, or `spawn…` if it appears in the world | `spawnFoe` |
| Yes or no | `is…`, `has…`, `can…` | `canRaise` |
| News | what has happened | `foeKilled` |
| Countdowns | end in `Time` | `freezeTime` |

It is always *foe*, never *enemy*. `G`, `fx` and `tr` stay as short as they are; other short names only inside a small function. Older code does not follow all of this yet: rename when you work on a piece, not all at once.

## What must not change

- **Values that are saved or sent.** `'maren'`, `'hearth'`, `'mini'`, `'run'`, `'climb'`, field names in a save, names of co-op messages. Players have saves with them. The constant in front of a value may be renamed.
- **The order of random numbers.** A place is built again from its seed. One more `rnd()` in the middle, or another order of entries in a registry, gives players other rooms than the ones they saved. Add at the end.
- **`!e.net` and `G.net.guest`.** In co-op only the host decides what happens. Without these checks an effect happens twice.

## Checks

| Command | What | How long |
|---|---|---|
| `npm run check` | style and layers, unit tests, texts, maps. Runs before every release | 20 s |
| `npm run test:golden` | plays recorded scenes again and compares every number. Needs the dev server | 30 s |
| browser and co-op tests | see the README | 1 to 2 min |

`test:golden` tells you whether a clean-up changed the game. If you *meant* to change it, record again with `RECORD=1`, and say so in the commit.

Restart the dev server before the browser tests if you have edited while it ran. Vite then serves an edited file under a second address, and a test that imports the file itself gets a copy the game does not use. Tests should reach the game through `__THREE_GAME_TEST_HOOKS__`.

Every push to `main` is published, so work on a branch.

## Known limits

- **One stream of random numbers** serves the rules and the effects. A new effect that uses `rnd()` therefore changes what comes after it in a seeded run. Separating them would change every saved seed and the recordings, so it needs a decision of its own.
- **`ui/pages/heroes.js`, `game/foes/ordinary.js` and the bosses** are long, but they are lists of separate pieces. Take one out when you work on it.
