// What somebody says, over their head.
import { G } from '../../core/state.js';
import { R } from '../../render/renderer.js';
import { $ } from '../parts.js';
import { clamp } from '../../core/utils.js';
import { H } from '../page.js';

export const SPEECH = {
  /** one voice at a time, above the head of whoever is speaking */
  say(n, t) {
    this.sp = { n, t, until: performance.now() + 1500 + t.length * 52 };
    H.say.children[0].textContent = n.c.name;
    H.say.children[1].textContent = t;
    H.say.hidden = false;
    H.say.classList.remove('on');
    void H.say.offsetWidth;
    H.say.classList.add('on');
  },

  hush() {
    this.sp = null;
    $('#fx .bark')?.classList.remove('on');
    if (H.say) H.say.hidden = true;
  },

  voice() {
    const s = this.sp;
    if (!s) return;
    if (performance.now() > s.until || G.swap || G.cine) {
      this.hush();
      return;
    }
    const z = this.zoom || 1;
    const W = innerWidth / z;
    const q = R.toScreen(s.n.x, s.n.h + (s.n.lift || 0) + 0.3, s.n.z);
    const x = clamp(q.x / z, Math.min(150, W / 2), W - Math.min(150, W / 2)) | 0;
    const y = Math.max(q.y / z, 110) | 0;
    H.say.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  },
};
