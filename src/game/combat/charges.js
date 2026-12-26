// How often something may be used that is kept in store: a Special, and the dead a Necromancer calls. A few charges come
// back one after the other. Only sums; the hero's side of it is in player.js.

/** what a weapon has unless its moves say otherwise (charges in heroes/<id>.js). n: how many, cd: seconds for one */
export const CHARGES = { n: 2, cd: 2.5 };

/** all of them there */
export const full = ({ n }) => ({ left: n, wait: 0 });

/** one back at once, whoever gives it. The wait for the next goes on */
export const regained = ({ left, wait }, { n }) =>
  left + 1 >= n ? full({ n }) : { left: left + 1, wait };

/** one less. The wait for the next begins only if none was on its way */
export const spent = ({ left, wait }, { cd }) => ({ left: left - 1, wait: wait > 0 ? wait : cd });

/** dt seconds later */
export function refilled({ left, wait }, { n, cd }, dt) {
  if (left >= n) return { left, wait: 0 };
  if (wait > dt) return { left, wait: wait - dt };
  return { left: left + 1, wait: left + 1 < n ? cd + wait - dt : 0 };
}
