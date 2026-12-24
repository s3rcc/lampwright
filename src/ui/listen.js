// Clicks, keys and the gamepad while a window is open. In a fight, input.js belongs to the hero.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { $ } from './parts.js';
import { ROOM_STATE } from '../constants/rooms.js';
import { page, stack, topWindow } from './page.js';

export function listen(ui) {
  const { root } = page;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'pause') {
      ui.pause();
      return;
    }
    if (b.dataset.a === 'net' && !stack.length) {
      audio.play('uiOk', { v: 0.5 });
      ui.online();
      return;
    }
    const m = topWindow();
    if (!m || performance.now() - m.at < ui.guard) return;
    audio.start();
    const f = m.on?.[b.dataset.a];
    if (f) {
      audio.play(b.dataset.snd || 'uiOk', { v: b.matches('.tarot') ? 1 : 0.5 });
      f(b.dataset.v, b);
    }
  });
  const over = (b) => {
    if (!b.matches('.hand > .tarot')) audio.play('ui', { v: 0.25 });
    // cards that are dealt under a resting pointer are not touched
    else if (performance.now() - (topWindow()?.at || 0) > 600) audio.play('cardUp', { gap: 0.07 });
  };
  const tell = (e) => {
    const t = e.target.closest?.('[data-d]');
    const m = topWindow();
    if (!t || !m?.page?.detail || m.told === t.dataset.d) return;
    m.told = t.dataset.d;
    $('.detail', m.e).innerHTML = m.page.detail(t.dataset.d);
    m.page.show?.(t.dataset.d, m.e);
  };
  root.addEventListener('pointerover', tell);
  root.addEventListener('focusin', tell);
  root.addEventListener('pointerover', (e) => {
    const b = e.target.closest('button');
    if (b && b !== ui.hov && !b.disabled) over(b);
    ui.hov = b;
  });
  root.addEventListener('focusin', (e) => {
    if (e.target.matches('button:focus-visible')) over(e.target);
  });
  // a card is heard when it is seen: its own animation calls the sound, however long the window took to draw, and a
  // window that is gone calls nothing
  root.addEventListener('animationstart', (e) => {
    const m = topWindow();
    if (!m?.e.contains(e.target) || !e.target.matches('.hand > .tarot')) return;
    if (e.animationName === 'turn') audio.play('card', { gap: 0.02 });
    if (e.animationName === 'sheen') audio.play('rare', { gap: 0.6 });
  });
  input.onMenu = (a) => {
    const m = topWindow();
    if (m) {
      if (m.close) {
        audio.play('ui', { v: 0.4 });
        ui.close();
      }
    } else if (ui.wheelOpen) {
      ui.closeWheel();
    } else if (G.mode === 'run' || G.mode === 'hub') {
      if (!G.player.dead && !G.cutscene && !G.swap && G.run?.state !== ROOM_STATE.WON) ui.pause(a === 'build');
    }
  };
  input.onNav = (d) => ui.nav(d);
  input.onConfirm = () => {
    if (stack.length) document.activeElement?.click?.();
  };
  input.onPage = (d) => topWindow()?.turn?.(d);
  input.onKey = (c) => {
    if (!stack.length) return;
    if (c === 'KeyQ' || c === 'KeyE') {
      input.onPage(c === 'KeyQ' ? -1 : 1);
      return;
    }
    const d = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3, KeyW: 0, KeyS: 1, KeyA: 2, KeyD: 3 }[c];
    if (d !== undefined && document.activeElement?.type !== 'range') ui.nav(d);
    const n = +(/^Digit(\d)$/.exec(c)?.[1] || 0);
    if (n) $(`[data-key="${n}"]`, topWindow().e)?.click();
  };
  input.onBlur = () => {
    if (G.net.live) return;
    if (
      G.mode === 'run' &&
      !stack.length &&
      !G.player.dead &&
      !G.cutscene &&
      !G.swap &&
      G.run.state === ROOM_STATE.FIGHT
    ) {
      ui.pause();
    }
  };
}
