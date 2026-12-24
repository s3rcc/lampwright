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
emit('foeKilled', foe, src, angle); // combat.js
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
  endRun(), leaveRun()   run/leaving.js      lost, given up, put aside, picked up again
```

`run/descent.js` holds the normal run, `run/spire.js` the Ninefold Spire.

## How to add…

**…a reward.** One entry in `src/game/rewards/registry.js`: `name`, `icon`, `c`, `d`, `weight(p, r)` and `give({ p, r, reward, bonus }, done)`. Always call `done()`. Add the texts to `src/lang/en/game.json`. Doors and chests find it by themselves; the ferry sells it once it is on the shelf in `buildShop()`.

**…a crown for elite foes.** One entry in `src/game/affixes.js` with a colour, a text, and any of `onSpawn`, `onHitPlayer`, `afterHitPlayer`, `onDeath`.

**…something for sale.** Prices are in `PRICES` in `src/game/shop.js`. Services both traders offer are small functions such as `warmBroth()`.

**…a wanderer.** One entry at the *end* of `ENCOUNTERS` in `src/game/encounters.js`. Saved runs remember them by number.

**…a kind of room.** A name in `src/constants/rooms.js`, an entry in `ROOM_TYPES`, and a door that leads to it, in the mode.

**…a way to play.** A name in `src/constants/modes.js`, a file beside `run/spire.js` that calls `registerMode()`, and a line in `src/game/content.js`. The comment in `modes.js` lists what a mode must answer, and it refuses to start with one missing. Set `run.mode` in `setUp()`.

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

Every push to `main` is published, so work on a branch.

## Not done yet

- **Combat** (`combat.js`): working out damage and showing it are still one function.
- **Foes** (`updateFoes` in `foekit.js`): one long function, and co-op swaps `G.player` while foes think.
- **Interface** (`ui/ui.js`): the display in a fight and all windows are one file.
- **Types**: hero, foe and run have no written shape yet.
