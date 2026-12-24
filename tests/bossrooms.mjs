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

/** everybody: nine halls and nine names, with the number of the realm */
export const BOSS_ROOMS = {
  ...HALLS,
  ...Object.fromEntries(Object.entries(SECOND).map(([id, hall]) => [id, HALLS[hall]])),
};

/** what the test hook room() has to be told to open that place */
export const place = (key) => ({ theme: SECOND[key] || key, boss: SECOND[key] ? key : undefined });

/** the whole call, for code that runs in the page */
export const enterBoss = (key) => `g.room(${BOSS_ROOMS[key]}, 8, 'boss', undefined, ${JSON.stringify(place(key))});`;
