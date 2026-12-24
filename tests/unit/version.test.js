import { describe, it, expect } from 'vitest';
import { filesOf, isNewer } from '../../src/ui/version.js';

const page = (js, css) => `<!doctype html><head>
  <link rel="manifest" href="./manifest.webmanifest" />
  <script type="module" crossorigin src="./assets/index-${js}.js"></script>
  <link rel="modulepreload" crossorigin href="./assets/audio-AAAA.js">
  <link rel="stylesheet" crossorigin href="./assets/index-${css}.css">
</head>`;
const MINE = ['index-one.js', 'index-look.css'];

describe('a newer game on the server', () => {
  it('reads the names of scripts and style sheets, whatever folder they are in', () => {
    expect(filesOf(page('one', 'look'))).toEqual(['index-one.js', 'audio-AAAA.js', 'index-look.css']);
  });

  it('reads them also when something is hung on behind, as the dev server does', () => {
    expect(filesOf('<script type="module" src="/src/main.js?t=17"></script>')).toEqual(['main.js']);
  });

  it('is not there while the files are the same', () => {
    expect(isNewer(MINE, page('one', 'look'))).toBe(false);
  });

  it('is there when the code or only the look has changed', () => {
    expect(isNewer(MINE, page('two', 'look'))).toBe(true);
    expect(isNewer(MINE, page('one', 'other'))).toBe(true);
  });

  it('is not made up from an empty answer or the sign-in page of a hotel', () => {
    expect(isNewer(MINE, '')).toBe(false);
    expect(isNewer(MINE, '<html><link rel="stylesheet" href="/hotel.css"><form></form></html>')).toBe(false);
  });
});
