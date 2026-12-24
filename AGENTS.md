# Instructions for coding agents

Lampwright is a browser action roguelike: plain JavaScript modules, three.js, Vite, and Supabase for accounts and co-op. There is no TypeScript and no framework.

These rules are binding. If a request can only be met by breaking one, stop and ask the person first.

## Read first

| When | Read |
|---|---|
| Before any change to the code | [ARCHITECTURE.md](ARCHITECTURE.md): layers, how a run, a blow and a foe work, "How to add…", names |
| Before changing how the game plays, looks or sounds | the matching section of [DESIGN.md](DESIGN.md) |
| Running, texts, accounts, tests | [README.md](README.md) |
| The fields of a hero, foe, blow or run | `src/game/types.js` |

## Skills

Before you start, open the skill for the task and follow it. Your program may load them by itself; if not, read the file.

| Task | Skill |
|---|---|
| Any change to the code | [change-lampwright](.claude/skills/change-lampwright/SKILL.md) |
| Pictures, colours, the look of the interface | [lampwright-art](.claude/skills/lampwright-art/SKILL.md) |
| 3D models, skeletons, animation | [lampwright-models](.claude/skills/lampwright-models/SKILL.md) |
| Visual effects | [lampwright-effects](.claude/skills/lampwright-effects/SKILL.md) |
| Music and sound | [lampwright-sound](.claude/skills/lampwright-sound/SKILL.md) |

The public skills the game was built with, and which one wins if they disagree, are in [SKILLS.md](SKILLS.md).

## Always

1. **Work on a branch.** Every push to `main` publishes the game. Commit, push or merge only when the person asks.
2. **Keep the layers.** `constants` < `core` < `render`, `models`, `world` < `game` < `net`, `ui` < `main.js`. The game never imports `net`, and from `ui` only the icons; it asks `G.net` and `G.ui`. No circular imports.
3. **Content is data.** Add an entry to a registry. Do not add an `if` for one special case in the middle of a rule.
4. **Rules do not draw.** Sums go into functions that take values and return values, with a unit test. What is seen and heard in a fight goes into `src/game/combat/feedback.js`.
5. **Tell others with news.** Use `emit()` and `on()` from `src/core/events.js`. Do not hang functions on `G`.
6. **A foe deals with `e.target`,** never with `G.player`. Hurt a hero with `hurtHero(hero, …)`.
7. **Every text a player reads** is in `src/lang/en/*.json` and asked for with `tr()`.
8. **One job for each file and function,** and names as in the table in ARCHITECTURE.md. It is *foe*, never *enemy*, in new code.
9. **Keep the guides true.** If you move or rename something they mention, change them in the same commit.

## Never

- **Rename a value that is saved or sent:** ids, fields of a save, names of co-op messages. Players' saves would break.
- **Change the order of random numbers** unless that is the task. No new `rnd()`, `rand()`, `chance()` or `pick()` in the middle of existing rules; new entries go at the end of a registry.
- **Remove `!e.net` or `G.net.guest` checks.** In co-op only the host decides.
- **Weaken a check to make it pass:** no disabled lint rules, no deleted tests, no new golden recording unless the change in play was asked for. Then say so in the commit.
- **Run a test against the real server without asking:** `tests/live.mjs`, `tests/progress.mjs`, `tests/comeback.mjs`, `tests/relay.mjs` and `tests/site.mjs`. Run `tests/account.mjs`, `tests/onlineui.mjs` and `tests/stale.mjs` only against `tests/standin.mjs` on port 5301. A dev server uses the real one as soon as there is an `.env`.
- **Bring in finished assets:** no downloaded models, pictures or sounds and no generators for them. Everything is made by code, or from CC0 recordings. No hand edits to baked files.
- **Commit `.env`,** keys, passwords, personal details or paths of somebody's computer.

## Before you say it is done

```
npm run check          # always: style, layers, unit tests, texts, maps
npm run test:golden    # after any change in src; needs: npm run dev -- --port 5199
```

Commands in the guides are written for a POSIX shell (Git Bash on Windows). In PowerShell set the variables first: `$env:ONLY='heart'`.

Which browser and co-op tests to add is in the skill. Report what you ran and what failed. Do not call something tested that you did not run.
