# Lampwright

A fast action roguelike for the browser. Carry a lantern down through three drowned realms and bring back the Sun.

**[Play it online](https://s3rcc.github.io/lampwright/)** (desktop or phone, no install)

![A fight with Ossuar, the Gravewright](docs/fight.jpg)

- 7 heroes, each bound to one weapon, with their own moves, dash, trait, animations, stats and upgrades
- 18 aspects, 48 techniques, 12 callings, 12 novas, and blessings from 7 fallen stars
- 33 kinds of foe, 9 bosses, 3 of them each run
- Generated maps in 9 themes, 4 difficulty levels
- A home island to explore on several levels, with 9 people and 23 errands
- The Ninefold Spire: a boss rush in random order, over 3 floors, 9 floors, or with no end
- Progress is saved in your browser, runs included: leave in the middle and continue later, or take your save along as a file
- 9 pieces: dark folk for the road, orchestra and metal for the fights ([listening room](https://s3rcc.github.io/lampwright/listen.html))
- Mouse and keyboard, touch, or gamepad

![The Ninefold Spire](docs/spire.jpg)

![The nine bosses](docs/bosses.jpg)

## Run it yourself

Needs Node.js 24.

```
npm install
npm run dev
```

`npm run build` writes the finished game to `dist/`. Every push to `main` builds and publishes it with GitHub Actions.

The full design is in [DESIGN.md](DESIGN.md).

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
- Grenze Gotisch and Alegreya Sans fonts, SIL Open Font License 1.1

Licence texts are in `public/` and ship with the game. Models and interface art are made by code in this repository. The music is written note by note and the effects are designed layer by layer in [tools/audio](tools/audio/README.md).
