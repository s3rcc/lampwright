// Shared game context. Modules read each other through G to avoid circular imports.
export const G = {
  mode: 'boot', // boot | title | hub | run
  paused: false, // UI is open and simulation is frozen
  time: 0,
  dt: 0,
  real: 0,
  slow: 1,
  slowT: 0,
  hitstop: 0,
  /** @type {import('../game/types.js').Hero} only ever the one at this screen; what a foe does uses e.target */
  player: null,
  /** @type {import('../game/types.js').Foe[]} */
  enemies: [],
  arena: null,
  /** @type {import('../game/types.js').Run|null} */
  run: null,
  interact: null, // nearest interactable
  interactables: [],
  dark: 0, // darkness amount (final boss)
  settings: null,
  save: null,
};

/** heavy contact only; the loop scales gameplay time to 5% for this long (real seconds) */
export const hitstop = (s) => {
  if (!G.settings.reduced) G.hitstop = Math.max(G.hitstop, s);
};

export const every = []; // per-frame callbacks: (dt) => keep?

export const later = (t, fn) => {
  every.push({ t, fn });
};

export function tickLater(dt) {
  for (let i = every.length - 1; i >= 0; i--) {
    const e = every[i];
    e.t -= dt;
    if (e.t <= 0) {
      every.splice(i, 1);
      e.fn();
    }
  }
}
