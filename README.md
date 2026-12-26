# Lampwright

A fast action roguelike for the browser. Carry a lantern down through three drowned realms and bring back the Sun.

**[Play it online](https://s3rcc.github.io/lampwright/)** (desktop or phone, no install)

![A fight with Ossuar, the Gravewright](docs/fight.jpg)

- 9 heroes, each bound to one weapon, with their own moves, dash, trait, animations, stats and upgrades
- 27 aspects: every weapon comes in 3 makes, each with its own combo, special, Ω moves and dash strike
- 72 techniques, 18 callings, 18 novas, and blessings from 7 fallen stars
- A Necromancer whose dead get up when you hold the attack, walk beside you and fight until their candles burn down
- A mermaid who fights with a harp, a conch or a fiddle, and brings her own water to swim on
- 33 kinds of foe, 18 bosses, two for every hall, 3 of them each run. One you have beaten before may be Restless, and get up again as somebody else
- Generated maps in 9 themes, 4 difficulty levels
- A home island to explore on several levels, with 9 people and 23 errands
- The Ninefold Spire: a boss rush in random order, over 3 floors, 9 floors, or with no end
- The Vigil: keep one lamp burning until dawn, through three watches of waves. Kills feed it, and the dark outside its light bites
- The Last Ferry: see a ferry through caves, crypts and cells under the ground that are new every time and grow with the party. Foes board it, it runs dry, it has to be mended, and a fallen star waits at the end
- Progress is saved in your browser, runs included: leave in the middle and continue later, or take your save along as a file
- 12 pieces: dark folk for the road, orchestra and metal for the fights ([listening room](https://s3rcc.github.io/lampwright/listen.html))
- Mouse and keyboard, touch, or gamepad
- Co-op for up to four with a room code, voices that fade with distance, and chat
- Optional account: progress on every device, and leaderboards

![The Ninefold Spire](docs/spire.jpg)

![Nine of the bosses](docs/bosses.jpg)

## Run it yourself

Needs Node.js 24.

```
npm install
npm run dev
```

`npm run build` writes the finished game to `dist/`. Every push to `main` builds and publishes it with GitHub Actions.

The full design is in [DESIGN.md](DESIGN.md). To change the code, start with [ARCHITECTURE.md](ARCHITECTURE.md). Coding agents follow [AGENTS.md](AGENTS.md); the skills for code, art, models, effects and sound are in [SKILLS.md](SKILLS.md).

## Accounts and co-op

The game runs without a server; the Online page then says it is not set up. To switch it on:

1. Make a free project at [supabase.com](https://supabase.com) and run `supabase/schema.sql` in its SQL editor. It can be run again after a change.
2. Copy `.env.example` to `.env` and fill in the project's URL and **publishable** key. `.env` is ignored by git. The secret key is never needed.
3. For the published page, add the same names as repository secrets: Settings > Secrets and variables > Actions.
4. In Supabase, turn off Confirm email (usernames have no address to write to), allow anonymous sign-ins for guests, set the Site URL to the game's address, and turn off public access under Realtime settings.
5. For Google or Discord: turn the provider on in Supabase, allow manual linking, and add `google` or `discord` to `VITE_SIGN_IN`.
6. For players whose network allows no direct line, as on many phones: make a TURN key at [Cloudflare](https://dash.cloudflare.com/?to=/:account/realtime/turn) (Realtime > TURN Server). In Supabase, under Edge Functions, deploy `supabase/functions/relay/index.js` as a function named `relay`, and under its Secrets add `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. The key never goes into `.env` or the page. Without this step co-op works, but not from every network.

To try co-op without a server, open `http://localhost:5199/?debug&localnet` in two tabs of one browser.

## Texts and languages

Every text the player reads is in `src/lang/en/*.json`; the code asks for it by name with `tr('ui.title.settings')`. `{name}` marks what is filled in, and a text with `one` and `other` picks by number.

To add a language, copy the `en` folder (for example to `src/lang/vi`), translate the values, and add its name to `LANGS` in `src/lang/index.js`. It then appears in the settings; whatever is missing stays English. `node tests/lang.mjs` finds missing or unused texts, wrong placeholders, and texts left in the code.

## Full screen on phones

Android: *Full screen* on the title screen or in the settings. An iPhone does not let a page hide Safari's bars; add the game to the home screen (Share > Add to Home Screen) and start it from there. That icon keeps its own save, so sign in to bring progress along.

A phone keeps an app on the home screen in memory and does not load it again when it is opened. So the game asks the server as it opens and when it wakes, and loads a newer version by itself (`src/ui/version.js`): at once while it starts and on the title screen, on the isle only as it wakes. It never does so in a run, whose chamber would start again, during a scene, or during a night with friends; then it waits for the next title screen. It does it at most once in ten minutes, so it cannot go round in circles. *Settings > Load the game again* does it by hand.

## Tests

`npm run check` runs the quick checks (style, unit tests, texts, maps); GitHub runs them too and publishes nothing if one fails. `tests/scenes.mjs` plays every scene a run begins or ends with and draws a strip of pictures of each; the other tests leave the scenes out unless `SCENES=1` is set. `npm run test:golden` plays recorded scenes again and compares every number, to show that a clean-up has not changed the game.

The others drive the installed Edge or Chrome and need the dev server on port 5199 (`npm run dev -- --port 5199`).

```
PLAYERS=3 PART=gate node tests/together.mjs
node tests/cdp.mjs tests/resume.mjs --url "http://localhost:5199/?debug"
```

`tests/balance.mjs`, `tests/vigilbalance.mjs` and `tests/voyagebalance.mjs` let a clumsy bot play a descent, a Vigil and a voyage of the Last Ferry, and say how far it came. They judge nothing: compare them before and after a change of numbers.

`node tests/live.mjs` checks the real server in `.env`: two guests sign in, one takes a username, they meet by code and play, and their accounts are deleted again. `tests/progress.mjs` plays a run on one account and picks it up in a second browser. `tests/comeback.mjs` breaks the line between two players in every way and looks whether they find each other again. `tests/relay.mjs` lets two players meet who are forbidden any direct line, as on a phone network. `tests/site.mjs` checks the published site through its own pages. All of them take a url.

`tests/onlineui.mjs`, `tests/account.mjs` and `tests/stale.mjs` walk through the Online window against `tests/standin.mjs`, a small server that forgets everything when it stops, so no real account is touched. `tests/phone.mjs` checks zoom and full screen on phones, `tests/sharp.mjs` that the picture uses every pixel of phones and scaled desktops, `tests/newversion.mjs` the button that loads a newer version.

`PART` is any of meet, emote, fight, gate, quiet, saint, late, boss, win, climb, vigil, voyage, star, fall, part. Each opens its own browser, so two or three can run side by side.

## Code style

The code is laid out by [Prettier](https://prettier.io); `.prettierrc.json` holds the rules. In VS Code, install the Prettier extension and turn on *Format on Save*. A few things Prettier leaves to you:

- One declaration per `const` or `let`, and braces around any body that does not fit beside its `if` or loop.
- Page markup in `src/ui` longer than a line goes in a `` markup`...` `` template (in `src/ui/parts.js`). It drops the line breaks and indents, so the page is the same as if it were written on one line. A space that matters has to be on the same line as the words around it.
- Shaders have one statement a line.

## Third-party work

- [three.js](https://threejs.org), MIT
- Pixel effects baked from [PixelFX](https://github.com/patch-gg/pixelfx), MIT
- Instrument recordings: [VSCO 2 Community Edition and VCSL](https://versilian-studios.com) by Versilian Studios, Karoryfer Samples (cello, bass, drums, voice) and FreePats electric guitar, all CC0; University of Iowa Musical Instrument Samples, free for any use
- Sound effects from CC0 recordings in [FSD50K](https://zenodo.org/records/4060432) and Freesound
- Nine emoji from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google, Apache License 2.0. In love, rage and cool were changed: without glow and shine, and rage is red
- Grenze Gotisch and Alegreya Sans fonts, SIL Open Font License 1.1

Licence texts are in `public/` and ship with the game. Models and all other interface art are made by code in this repository. The music is written note by note and the effects are designed layer by layer in [tools/audio](tools/audio/README.md).
