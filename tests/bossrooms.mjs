/** the halls and their realm, for the boss tests. A hall by itself means its first boss */
const HALLS = { chapel: 0, hollow: 0, briar: 0, tombs: 1, foundry: 1, archive: 1, reef: 2, wreck: 2, trench: 2 };

/** the second boss of each hall is asked for by name */
const SECOND = {
  ewald: 'chapel',
  morchel: 'hollow',
  harrow: 'briar',
  halvard: 'tombs',
  brannock: 'foundry',
  quillon: 'archive',
  ysmere: 'reef',
  holm: 'wreck',
  vael: 'trench',
};

/** who gets up again when they are Restless, asked for as harrowRelit: the hall or the name of the first form */
const RELIT = {
  harrowRelit: 'harrow',
  halvardRelit: 'halvard',
  orrhalRelit: 'trench',
  vesperRelit: 'chapel',
  vharokRelit: 'foundry',
  vaelRelit: 'vael',
  morchelRelit: 'morchel',
  quillonRelit: 'quillon',
  holmRelit: 'holm',
  grothRelit: 'hollow',
  brannockRelit: 'brannock',
  ormgrathRelit: 'reef',
  ewaldRelit: 'ewald',
  ossuarRelit: 'tombs',
  ysmereRelit: 'ysmere',
  heskRelit: 'briar',
  twinsRelit: 'archive',
  ygrithRelit: 'wreck',
};

const realmOf = (key) => HALLS[SECOND[RELIT[key] || key] || RELIT[key] || key];

/** everybody: nine halls, nine names, and those who get up again, with the number of the realm */
export const BOSS_ROOMS = Object.fromEntries(
  [HALLS, SECOND, RELIT].flatMap(Object.keys).map((key) => [key, realmOf(key)]),
);

/** what the test hook room() has to be told to open that place */
export const place = (key) => {
  const first = RELIT[key] || key;
  return { theme: SECOND[first] || first, boss: SECOND[first] ? first : undefined, restless: !!RELIT[key] };
};

/** the first form has been fought and has one blow to go */
const FELL = `
  for (let i = 0; i < 1200 && (!g.G.bosses || g.G.cine); i++) g.sim(1 / 60);
  g.G.player.god = true;
`;

/** the call that opens the hall, for code that runs in the page */
export const enterHall = (key) => `g.room(${BOSS_ROOMS[key]}, 8, 'boss', undefined, ${JSON.stringify(place(key))});`;

/** and until the one asked for stands there. A second form gets up without its scene */
export const enterBoss = (key) => enterHall(key) + (RELIT[key] ? FELL + 'g.risen();' : '');
