// Rows of the settings: a slider, a switch, a choice, a line with a button. The same rows stand on more than one screen.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { markup } from './parts.js';
import { tr } from '../lang/index.js';

export const percent = (v) => `${Math.round(v * 100)}%`;

export const slider = (k, name) =>
  markup`
    <label class="set">
      <span>${name}</span>
      <input type="range" min="0" max="1" step="0.05" value="${G.settings[k]}" data-k="${k}">
      <output>${percent(G.settings[k])}</output>
    </label>
  `;

const switched = (attrs, on, name, note) =>
  markup`
    <button class="set tog ${on ? 'on' : ''}" ${attrs} role="switch" aria-checked="${!!on}">
      <span>${name}${note ? `<small>${note}</small>` : ''}</span>
      <i></i>
    </button>
  `;
export const toggle = (k, name, note) => switched(`data-a="t" data-v="${k}"`, G.settings[k], name, note);
export const doing = (act, on, name, note) => switched(`data-a="${act}"`, on, name, note);

/** l: [[id, words]] */
export const choice = (act, l, on, name, note) =>
  markup`
    <div class="set pickset">
      <span>${name}${note ? `<small>${note}</small>` : ''}</span>
      <span class="seg" role="group" aria-label="${name}">
        ${l.map(([k, words]) => `<button data-a="${act}" data-v="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${words}</button>`).join('')}
      </span>
    </div>
  `;

/** l: [[what it does, words]] */
export const line = (l, name, note) =>
  markup`
    <div class="set">
      <span>${name}${note ? `<small>${note}</small>` : ''}</span>
      <span class="seg">${l.map(([a, words]) => `<button data-a="${a}">${words}</button>`).join('')}</span>
    </div>
  `;

/** where the thumbs press: only for those who use them */
export const touchRows = () =>
  input.touch
    ? slider('pads', tr('ui.settings.touchButtons')) +
      line([['arrange', tr('ui.settings.arrange')]], tr('ui.settings.buttonLayout'), tr('ui.settings.buttonLayoutIs'))
    : '';

/** the number beside a slider follows it; f: what else a change does */
export function slides(e, f) {
  e.addEventListener('input', (q) => {
    const k = q.target.dataset.k;
    if (!k) return;
    G.settings[k] = +q.target.value;
    q.target.nextElementSibling.textContent = percent(G.settings[k]);
    f?.(k);
  });
}
