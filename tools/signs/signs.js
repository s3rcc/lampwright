// The pictures of the emote wheel: flat colour, no light, no lines, the same in both packs.   npm run bake:signs
// The emoji are the svg files beside this one, from Noto Emoji by Google (Apache License 2.0, see README.md), unchanged.
// The figures of the emotes are drawn here, in a -50..50 box.
const SIZE = 160;
const SKIN = '#fcc21b';
const SHIRT = '#26b3a4';
const LEGS = '#f4ecdc';
const NOTE = '#ffffff';

const path = (points) => new Path2D(`M${points.map((p) => p.join(' ')).join('L')}`);

/** points: h head, n neck, p hips; armL, armR, legL, legR are [elbow or knee, hand or foot]. more: signs beside it */
const FIGURES = {
  wave: {
    h: [-4, -28],
    n: [-4, -8],
    p: [-4, 10],
    armL: [
      [-20, 2],
      [-19, 18],
    ],
    armR: [
      [14, -12],
      [21, -31],
    ],
    legL: [
      [-11, 27],
      [-12, 43],
    ],
    legR: [
      [4, 27],
      [6, 43],
    ],
    more: 'M33 -43C39 -36 39 -29 36 -22',
  },
  bow: {
    h: [-32, 0],
    n: [-15, -10],
    p: [12, 3],
    armL: [
      [-14, 12],
      [-1, 21],
    ],
    armR: [
      [3, -26],
      [22, -30],
    ],
    legL: [
      [10, 24],
      [8, 43],
    ],
    legR: [
      [23, 22],
      [32, 41],
    ],
  },
  cheer: {
    h: [0, -25],
    n: [0, -5],
    p: [0, 11],
    armL: [
      [-20, -12],
      [-28, -34],
    ],
    armR: [
      [20, -12],
      [28, -34],
    ],
    legL: [
      [-18, 19],
      [-15, 37],
    ],
    legR: [
      [18, 19],
      [15, 37],
    ],
    more: 'M-10 46L10 46',
  },
  clap: {
    h: [0, -12],
    n: [0, 7],
    p: [0, 21],
    armL: [
      [-24, -6],
      [-5, -32],
    ],
    armR: [
      [24, -6],
      [5, -32],
    ],
    legL: [
      [-7, 32],
      [-8, 44],
    ],
    legR: [
      [7, 32],
      [8, 44],
    ],
    more: 'M0 -48L0 -45M-19 -45L-15 -40M19 -45L15 -40',
  },
  laugh: {
    h: [13, -27],
    n: [5, -8],
    p: [-5, 12],
    armL: [
      [-19, 0],
      [-6, 9],
    ],
    armR: [
      [24, 4],
      [8, 11],
    ],
    legL: [
      [-14, 27],
      [-16, 43],
    ],
    legR: [
      [7, 26],
      [6, 43],
    ],
    more: 'M33 -38L42 -44M36 -25L46 -25M33 -12L41 -7',
  },
  sit: {
    h: [-10, -24],
    n: [-10, -3],
    p: [-10, 24],
    armL: [
      [-27, 10],
      [-30, 29],
    ],
    armR: [
      [4, 9],
      [16, 5],
    ],
    legL: [
      [14, 31],
      [38, 32],
    ],
    legR: [
      [14, 7],
      [23, 32],
    ],
    more: 'M-42 45L44 45',
  },
  jig: {
    h: [-3, -27],
    n: [-3, -7],
    p: [-2, 9],
    armL: [
      [-23, -12],
      [-21, -33],
    ],
    armR: [
      [18, -1],
      [6, 8],
    ],
    legL: [
      [-6, 26],
      [-9, 43],
    ],
    legR: [
      [20, 11],
      [28, 28],
    ],
    more: 'M33 -21A4 4 0 1 0 33 -20.9M37 -21L37 -42L45 -36',
  },
  whirl: {
    h: [0, -32],
    n: [0, -12],
    p: [0, 4],
    armL: [
      [-20, -11],
      [-38, -18],
    ],
    armR: [
      [20, -9],
      [38, -2],
    ],
    legL: [
      [0, 21],
      [0, 38],
    ],
    legR: [
      [17, 12],
      [6, 24],
    ],
    more: 'M-20 31C-40 36 -28 46 0 46C28 46 40 36 20 31',
  },
  sway: {
    h: [6, -21],
    n: [2, -2],
    p: [-8, 14],
    armL: [
      [-14, -18],
      [-9, -39],
    ],
    armR: [
      [23, -14],
      [31, -34],
    ],
    legL: [
      [-19, 27],
      [-17, 43],
    ],
    legR: [
      [6, 27],
      [7, 43],
    ],
    more: 'M-36 -30C-42 -22 -42 -15 -38 -8M44 -12C47 -5 46 1 41 7',
  },
};

function figure(x, { h, n, p, armL, armR, legL, legR, more }) {
  const line = (colour, width, shape) => {
    x.strokeStyle = colour;
    x.lineWidth = width;
    x.stroke(typeof shape === 'string' ? new Path2D(shape) : path(shape));
  };
  x.lineCap = x.lineJoin = 'round';
  if (more) line(NOTE, 4, more);
  for (const leg of [legL, legR]) line(LEGS, 10, [p, ...leg]);
  for (const arm of [armL, armR]) {
    line(SKIN, 9, arm);
    line(SHIRT, 9, [n, arm[0]]);
  }
  line(SHIRT, 17, [n, p]);
  x.fillStyle = SKIN;
  x.beginPath();
  x.arc(h[0], h[1], 12.5, 0, Math.PI * 2);
  x.fill();
}

async function emoji(x, url) {
  const m = new Image();
  m.src = url;
  await m.decode();
  x.drawImage(m, -46, -46, 92, 92);
}

/** every picture as a webp address, by its name in src/assets/icons */
export async function bake(faces) {
  const out = {};
  const draw = async (name, f) => {
    const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    const x = c.getContext('2d');
    x.scale(SIZE / 100, SIZE / 100);
    x.translate(50, 50);
    await f(x);
    out[name] = c.toDataURL('image/webp', 0.92);
  };
  for (const [id, o] of Object.entries(FIGURES)) await draw(`act-${id}`, (x) => figure(x, o));
  for (const id of faces) await draw(`emo-${id}`, (x) => emoji(x, `/tools/signs/emo-${id}.svg`));
  return out;
}
