// Bodies that nobody is in any more: the hull that somebody has climbed out of, or that has burst round them, and the
// hero who is just being closed in. They are only there to be seen, and gone in a moment.

/** @type {{ rig: import('../../render/rig.js').Rig, t: number, d: number, draw: Function }[]} */
const shells = [];

/** takes the rig over where it stands, and gives it back after d seconds. draw(rig, k): its pose, k from 0 to 1 */
export function addShell(rig, d, draw) {
  rig.rate = 60;
  shells.push({ rig, t: 0, d, draw });
}

export function tickShells(dt) {
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i];
    s.t += dt;
    if (s.t >= s.d) {
      s.rig.free();
      shells.splice(i, 1);
      continue;
    }
    s.draw(s.rig, s.t / s.d);
    s.rig.update(dt);
  }
}

export function clearShells() {
  for (const s of shells) s.rig.free();
  shells.length = 0;
}
