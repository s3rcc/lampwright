---
name: change-lampwright
description: The steps for changing the code of Lampwright - adding or fixing foes, bosses, attacks, rewards, rooms, game modes, damage rules, screens, the fight display or co-op, and refactoring. Use it before editing anything in src or tests of this repository.
---

# Changing Lampwright

The rules are in `AGENTS.md`, the structure in `ARCHITECTURE.md`. This is the order of work. If the task also touches pictures, models, effects or sound, open that skill too (`SKILLS.md`).

## 1. Find the place

1. Read the part of `ARCHITECTURE.md` that covers the task. If it is something new, start from its entry under "How to add…".
2. Read an existing neighbour from start to end and follow its form: another foe, reward or screen.
3. Make sure you are not on `main`: `git branch --show-current`.

## 2. Decide what kind of change it is

- **Clean-up:** the game must play exactly as before. `npm run test:golden` has to stay the same without recording again.
- **New or different play:** the recordings may change. Do it in a commit of its own, never together with a clean-up.

## 3. Write it

| Task | Where |
|---|---|
| Foe, crown | `src/game/foes/ordinary.js` or `src/game/foes/tricksters.js`, `src/game/foes/affixes.js` |
| Attack, movement of foes | `src/game/foes/attacks.js`, `src/game/foes/steering.js` |
| Boss | `src/game/bosses/`, `src/game/bosses.js` |
| Damage | `src/game/combat/damage.js` for sums, `src/game/combat/feedback.js` for what is seen |
| Reward | `src/game/rewards/registry.js` |
| Room, wave, end of a run | `src/game/run/` |
| Scene at the start or the end of a run | `src/game/scenes/` |
| Way to play | `src/game/modes.js` and a file beside `src/game/run/spire.js` |
| Window | a file in `src/ui/screens/`, listed in `src/ui/ui.js` |
| Display in a fight | `src/ui/hud/` |
| Co-op | `src/net/coop/`, after section 8d of `DESIGN.md` |

A new file that signs itself up needs a line in `src/game/content.js`. Texts go into `src/lang/en/`. New sums get a test in `tests/unit/`.

Lay out the files you touched with Prettier and the rules in `.prettierrc.json`: `npx prettier --write <files>`.

## 4. Check it

Always `npm run check`. Then start the dev server with `npm run dev -- --port 5199`. If it was running while you edited, restart it first; otherwise tests may load a second copy of a file.

| Changed | Also run |
|---|---|
| anything in `src` | `npm run test:golden` |
| combat, foes | `PLAYERS=2 PART=fight node tests/together.mjs`, and `PART=boss`; `PART=seize` for foes that hold a hero; `tests/tricks.mjs` for the tricks of sharper foes; `tests/aim.mjs` (with `--mobile`) for aim assist |
| rooms, rewards, doors | co-op parts `gate` and `quiet`, `roads` and `alone` for Two Roads; `tests/chest.mjs`, `tests/errands.mjs`, `tests/resume.mjs` |
| the second hand, the One-Armed Saint | `tests/spare.mjs` (with `ONLY=pilgrim`), `tests/gauge.mjs` (also with `--mobile`), `tests/saint.mjs`, co-op part `saint` |
| modes, end of a run | co-op parts `climb`, `vigil`, `voyage` and `star`, `win`, `home` and `fall`; `tests/climb.mjs`, `tests/vigil.mjs` (with `PART=light`, `run`, `fall` and `back`), `tests/voyage.mjs` (with `PART=tour` and `THEME=caverns`, `catacombs` or `cells`, `look`, `run`, `star`, `sink` and `back`), `tests/death.mjs`, `tests/exit.mjs`, `tests/ending.mjs` (also with `--mobile`) |
| scenes at the start and the end of a run | `tests/scenes.mjs` (with `ONLY=plunge,lift`, and look at the strips), co-op part `scenes`, and `test:golden` once more with `SCENES=1`. All other tests run without scenes |
| bosses | co-op part `boss`; `tests/bossflow.mjs`, `tests/intro.mjs`. A second form is asked for as `harrowRelit`, with `TH` or with `BOSS` in co-op |
| interface | `tests/home.mjs`, `tests/panels.mjs`, `tests/marks.mjs`, and look at a screenshot; `tests/emotes.mjs` for the emote wheel; for the touch buttons `tests/thumb.mjs`, `tests/arrange.mjs` `tests/touchui.mjs` and `tests/taps.mjs` with `--mobile`, in both directions; for a window `tests/uisizes.mjs` at every size (1920x1080, 1366x768, 1024x768, 390x844, 360x740, 844x390, 740x360) and with `ART=forged`, and `tests/still.mjs`, where nothing may change its size |
| signing in (`src/net/cloud.js`) | `tests/account.mjs`, `tests/onlineui.mjs` and `tests/stale.mjs`, only against `tests/standin.mjs` |
| saves | `tests/oldsave.mjs`, `tests/resume.mjs` |
| how players connect (`src/net/link.js`, `src/net/relay.js`) | co-op part `fight`. On the real server, only after asking: `tests/relay.mjs`, `tests/comeback.mjs` |

One browser test:

```
node tests/cdp.mjs tests/chest.mjs --size 1280x720 --max 200 --url "http://localhost:5199/?debug"
```

Run at most two co-op parts at a time. With more, the browsers get too slow and the test fails for no reason of yours. If a test fails, find out why before you run it again or call it a coincidence.

## 5. Finish

1. If you moved or renamed something, correct `ARCHITECTURE.md`, `AGENTS.md`, this file and `DESIGN.md`.
2. Make small commits that each leave a playable game. The message says what changed and whether play is different.
3. Tell the person what changed, what you ran, and what you did not check.
