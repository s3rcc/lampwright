// The lamp of a Vigil (src/game/run/watch.js). It burns down by itself on every machine; what feeds it is up to the
// host, who says how much there is whenever that changes. Lighting it is a vote like the one for a door (gates.js), and
// what the dark does to a hero is worked out by whoever plays them.
import { FULL } from '../../game/run/vigil-light.js';
import { hearOil, meetGuardian } from '../../game/run/watch.js';
import { hosting } from './session.js';
import { hear, num, tellAll } from './messages.js';
import { foeBy } from './foes.js';

export const oil = (v, wave) => hosting() && tellAll('oil', { v: +v.toFixed(1), w: wave });
export const guardian = (foe) => hosting() && tellAll('guardian', { u: foe.uid });

hear('oil', { from: 'host' }, (m) => hearOil(num(m.v, 0, FULL, FULL), num(m.w, 0, 99)));

hear('guardian', { from: 'host' }, (m) => {
  const foe = foeBy(m.u);
  if (foe) meetGuardian(foe);
});
