// Signs in the world: names, prices, and badges at the edge for what is out of sight.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { R } from '../../render/renderer.js';
import { img, markup } from '../parts.js';
import { free, box } from '../room.js';
import { short } from '../../lang/index.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { page, H, stack, last, set } from '../page.js';

export const MARKS = {
  /** Signposts. What you can see needs no label: a ware shows its price, a station its name, the prompt says the rest.
   *  What you cannot see gets one round badge at the edge of the screen, with an arrow. */
  marks() {
    const run = G.mode === 'run' && G.run;
    const still = G.swap || G.cine || G.player?.dead;
    const l = G.mode === 'hub' || (run && !still) ? G.interactables.filter((i) => i.mark) : [];
    if (run && !still && run.state === ROOM_STATE.FIGHT) {
      const f = G.enemies.filter((e) => !e.dead && e.def);
      if (f.length < 4) l.push(...f);
    }
    set('mk', l.map((i) => (i.def ? 'f' + i.uid : `${i.label}${i.cost || ''}${i.poor ? 'p' : ''}`)).join(), () => {
      H.marks.innerHTML = l
        .map(
          (i) =>
            markup`
              <span>
                ${
                  i.ware
                    ? `${img('gold')}<b class="${i.poor ? 'poor' : ''}">${i.cost}</b>`
                    : markup`
                      ${img(i.def ? (i.boss ? 'boss' : 'skull') : i.mark)}${i.own || i.def ? '' : `<b>${short(i.label)}</b>`}${i.warn ? img(i.warn, '#ff8a6a', 'wn') : ''}
                      <i></i>
                    `
                }
              </span>
            `,
        )
        .join('');
      for (let n = 0; n < 16; n++) last['mk' + n] = null;
    });
    if (!this.zoom || this.zw !== innerWidth) {
      this.zw = innerWidth;
      this.zoom = +getComputedStyle(page.root).zoom || 1;
    }
    const put = (this.badges = []); // friends' names keep off these
    if (!l.length || stack.length) return;
    const z = this.zoom;
    const W = innerWidth / z;
    const T = innerHeight / z;
    l.forEach((i, n) => {
      const q = R.toScreen(i.x, i.ware ? 0 : i.def || i.own ? 0.8 : (i.top ?? 3), i.z);
      const px = q.x / z;
      const py = q.y / z + (i.ware ? 40 : i.def || i.own ? 0 : -18);
      const far =
        !i.ware &&
        !(G.mode === 'hub' && !i.big && !i.own) &&
        (px < 34 || px > W - 34 || py < (i.own ? 60 : 24) || py > T - 12);
      const seen = !far && (i.ware || !(i.own || i.def));
      const k0 = seen && !i.ware;
      let x = px | 0;
      let y = py | 0;
      if (k0 && x > W - 330) y = Math.max(y, 84);
      if (far) {
        const half = input.touch ? 24 : 30;
        [x, y] = free(px, py, half, half, input.touch ? 4 : 14, z, put).map(Math.round);
        put.push(box(x, y, half, half));
      }
      const a = far ? Math.round(Math.atan2(py - T / 2, px - W / 2) * 12) / 12 : 0;
      const k = far ? 'far' : seen ? (i.ware ? 'ware' : 'name') : 'gone';
      set('mk' + n, x + '_' + y + k + a + (G.interact === i), () => {
        const e = H.marks.children[n];
        e.className = `${k} ${i.def ? 'foe' : ''} ${G.interact === i ? 'on' : ''}`;
        if (k === 'gone') return;
        e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
        if (far) e.lastChild.style.transform = `rotate(${a}rad) translateX(${input.touch ? 24 : 31}px)`;
      });
    });
  },
};
