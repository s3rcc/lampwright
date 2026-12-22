# Lampwright

A fast action roguelike for the browser. Carry a lantern down through three drowned realms and bring back the Sun.

**[Play it online](https://s3rcc.github.io/lampwright/)** (desktop or phone, no install)

![A fight with Ossuar, the Gravewright](docs/fight.jpg)

- 6 weapons, 18 forms, blessings from 7 fallen stars
- 33 kinds of foe, 9 bosses, 3 of them each run
- Generated maps in 9 themes, 4 difficulty levels
- 15 pieces of music that build with the fight, all made by code ([listening room](https://s3rcc.github.io/lampwright/listen.html))
- Mouse and keyboard, touch, or gamepad

![The nine bosses](docs/bosses.jpg)

## Run it yourself

Needs Node.js 24.

```
npm install
npm run dev
```

`npm run build` writes the finished game to `dist/`. Every push to `main` builds and publishes it with GitHub Actions.

The full design is in [DESIGN.md](DESIGN.md).

## Third-party work

- [three.js](https://threejs.org), MIT
- Pixel effects baked from [PixelFX](https://github.com/patch-gg/pixelfx), MIT
- Grenze Gotisch and Alegreya Sans fonts, SIL Open Font License 1.1

Licence texts are in `public/` and ship with the game. Models, interface art, sound and music are made by code in this repository.
