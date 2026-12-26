---
name: lampwright-sound
description: How music, sound effects and ambience of Lampwright are designed, written, rendered, levelled and played. Use it before adding or changing any sound or music in this repository.
---

# Sound of Lampwright

Read section 10 of `DESIGN.md` for the direction and `tools/audio/README.md` for the setup. Music is made with the public skill `music-production`, effects with `sound-effects`; versions and installation are in `SKILLS.md`. Load the one you need and follow its steps too.

**Nothing comes from an audio generator.** Every note is written by hand and played by recorded instruments. Every effect is built from recordings of real things.

## Music

- Dark folk for places. A fight is an orchestra with a metal band in front of it.
- One figure runs through everything, the lamp motif: a fall of a fourth, a leap of a sixth, a step back down. A new piece uses it in a form of its own.
- A place or boss has two layers in step, quiet and fight. The fight layer strikes in every half bar; the quiet one keeps its silences.
- Pieces are loops. The end has to run into the start without a gap.
- Written in `tools/audio/score.py`, `tools/audio/score_bosses.py` and `tools/audio/score_relit.py` (second forms, one piece for each realm), with the players in `tools/audio/kit.py`.

## Effects

- A stack of contact, body, weight and tail. Contact and body are recordings.
- In a fight, a driven middle from 300 to 800 Hz carries the blow on small speakers, and a low drop to 30-60 Hz on large ones.
- Materials are steel, oak, stone, water and flame.
- What is heard often has 3 to 6 takes and stays short.
- Rewards are harp, chimes and glass, written in D. The game tunes them to the music.
- Windows with cards are quiet. No sound of combat belongs there.
- Written in `tools/audio/effects.py`; `WEIGHT` there holds what makes the fight sounds big.

## Changing or adding one

1. Write down what it is, what it is made of, how long it is and how important. Copy the entry of a neighbour.
2. Render, listen or measure, change, render again. The commands are in `tools/audio/README.md`.
3. Set the loudness in `tools/audio/pack.py`, not in the render: `LEVEL` for an effect, `LOUD` for the layers of a piece. A new effect needs an entry in `LEVEL`.
4. `python pack.py` writes `public/audio` and `src/audio/library.json`. Never edit these by hand. A full pack needs the masters of every effect; for the card sounds alone use `--sheet cards`, for the notes at the end of a run `--sheet end`, for some pieces of music `--songs relit_wood`.
5. Play it with `audio.play('name', { x, z, v, p })`: place, loudness, pitch. In a fight from `src/game/combat/feedback.js`, or from the foe or move it belongs to. Give `x` and `z` to everything that happens somewhere.
6. Only CC0 recordings or ones of your own making. Add a new source to `README.md` and the credits in `public`.

## Before you say it is done

- `tests/audio.mjs`: every effect can be heard, and what it costs. `tests/audiofight.mjs`: effects against music in real fights. `tests/cardsound.mjs` for the choosing windows.
- An agent cannot hear. Say plainly that you measured it, and ask the person to listen in the listening room, `listen.html`.
