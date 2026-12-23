// The window over a run that stands still because somebody has lost the line (src/net/coop/comeback.js).
import { G } from '../../core/state.js';
import { net } from '../../net/coop/index.js';
import { ui } from '../ui.js';
import { markup } from '../parts.js';

const SAY = {
  seek: (c, left) => ({
    title: 'The line is lost',
    text: `${c.held ? 'Your run waits where it is. ' : ''}Looking for the host, for another ${left} seconds.`,
    no: 'Stop waiting',
  }),
  queue: () => ({
    title: 'Back in the room',
    text: 'They play on. You come in at the next gate, with the hero you had at the last one.',
    no: 'Leave the room',
  }),
  gather: () => ({
    title: 'Back in the room',
    text: 'The host waits until everybody is here. Then you go on from the last gate.',
    no: 'Leave the room',
  }),
  wait: (c) => ({
    title: 'Waiting for your friends',
    text: `${net.friends.size} of ${c.n} here. They come back by themselves, and you all go on from the last gate.`,
    yes: 'Go on now',
    no: 'End the run',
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
    ui.redraw(html);
  }
  shown = html;
}
