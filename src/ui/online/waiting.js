// The window over a run that stands still because somebody has lost the line (src/net/coop/comeback.js).
import { G } from '../../core/state.js';
import { net } from '../../net/coop/index.js';
import { tr } from '../../lang/index.js';
import { ui } from '../ui.js';
import { markup } from '../parts.js';

const SAY = {
  seek: (c, left) => ({
    title: tr('online.wait.lost'),
    text: `${c.held ? `${tr('online.wait.held')} ` : ''}${tr('online.wait.seek', { n: left })}`,
    no: tr('online.wait.stop'),
  }),
  queue: () => ({
    title: tr('online.wait.back'),
    text: tr('online.wait.queue'),
    no: tr('online.wait.leave'),
  }),
  gather: () => ({
    title: tr('online.wait.back'),
    text: tr('online.wait.gather'),
    no: tr('online.wait.leave'),
  }),
  wait: (c) => ({
    title: tr('online.wait.friends'),
    text: tr('online.wait.of', { n: net.friends.size, of: c.n }),
    yes: tr('online.wait.goOn'),
    no: tr('online.wait.end'),
  }),
};

const view = ({ title, text, yes, no }) => markup`
  <div class="panel">
    <header><h2>${title}</h2></header>
    <div class="body"><p role="status">${text}</p></div>
    <footer>
      ${yes ? `<button class="btn" data-a="yes">${yes}</button>` : ''}
      <button class="btn ${yes ? 'sm' : ''}" data-a="no">${no}</button>
    </footer>
  </div>
`;

let win = null;
let shown = '';

/** a summary or a victory is not covered: whoever reads it is not waiting for anything */
const wanted = () => {
  const c = net.comeback;
  return c && (c.held || G.mode !== 'run') ? c : null;
};

export function tick() {
  const c = wanted();
  if (!c) {
    if (win) ui.close();
    return;
  }
  const html = view(SAY[c.kind](c, Math.max(0, Math.ceil((c.until - Date.now()) / 1000))));
  if (!win) {
    win = ui.open(html, { yes: net.goOn, no: net.giveUp }, { close: false, onClose: () => (win = null) });
  } else if (html !== shown) {
    ui.redraw(html, { on: win });
  }
  shown = html;
}
