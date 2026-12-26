// The one frame every large window is built in. Beside a table it is a leather board: tabs on top, then a title, then the
// page. On a phone it is the whole screen, with the tabs where a thumb is. Its places are in frame.css.
import { input } from '../core/input.js';
import { img, markup, purse } from './parts.js';
import { tr } from '../lang/index.js';

/** tabs: { id: [name, icon] }. Q and E, or the shoulders of a gamepad, turn them */
const ribbon = (tabs, on, act) =>
  markup`
    <nav class="ribbon" style="--n:${Object.keys(tabs).length}">
      <kbd class="k">${input.pad ? 'LB' : 'Q'}</kbd>
      ${Object.entries(tabs)
        .map(
          ([k, [name, icon]]) =>
            markup`
              <button data-a="${act}" data-v="${k}" class="tb ${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}>
                ${img(icon)}
                <span>${name}</span>
              </button>
            `,
        )
        .join('')}
      <kbd class="k">${input.pad ? 'RB' : 'E'}</kbd>
    </nav>
  `;

/**
 * o: { cls, title, sub, tabs, on, act what a tab does, side what stands beside the title, money, body, foot, shut }
 */
export const folio = (o) =>
  markup`
    <div class="panel folio ${o.tabs ? '' : 'plain'} ${o.cls || ''}">
      ${o.tabs ? ribbon(o.tabs, o.on, o.act || 'go') : ''}
      <header class="head">
        <h2>${o.title}</h2>
        ${o.sub ? `<p>${o.sub}</p>` : ''}
      </header>
      <div class="aside">${o.money ? purse() : ''}${o.side || ''}</div>
      ${o.shut === false ? '' : `<button class="shut" data-a="close" aria-label="${tr('menus.frame.close')}"></button>`}
      ${o.body}
      ${o.foot ? `<footer class="foot">${o.foot}</footer>` : ''}
    </div>
  `;

/** the head of one part of a page. n: its number, where the parts are steps to take in order */
export const part = (n, text, more = '') =>
  `<h4 class="part">${n ? `<i>${n}</i>` : ''}<span>${text}</span>${more ? `<small>${more}</small>` : ''}</h4>`;

/** a row of choices of which one holds. l: [[id, words, how many]] */
export const seg = (act, l, on, cls = '') =>
  markup`
    <div class="seg ${cls}" role="group">
      ${l
        .map(
          ([k, words, n]) =>
            `<button type="button" data-a="${act}" data-v="${k}" data-snd="ui" class="sg ${String(k) === String(on) ? 'on' : ''}" aria-pressed="${String(k) === String(on)}">${words}${n === undefined ? '' : `<small>${n}</small>`}</button>`,
        )
        .join('')}
    </div>
  `;

/** a button that costs something for good asks once more: true when this press was the second */
export const sure = (b, text) => {
  if (b.dataset.sure) return true;
  b.dataset.sure = 1;
  b.textContent = text;
  return false;
};
