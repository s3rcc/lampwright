// Out of a run and back into it: lost, given up, put aside, picked up again.
import { G } from '../../core/state.js';
import { on } from '../../core/events.js';
import { store } from '../../core/save.js';
import { R } from '../../render/renderer.js';
import { forget, revive, settle } from '../checkpoint.js';
import { enterHub } from '../hub.js';
import { currentMode } from '../modes.js';
import { transition } from '../scene.js';

on('playerDied', () => {
  if (G.net.down()) return;
  endRun();
});

/** the light is out for good: count the run and go home */
export function endRun() {
  forget();
  store();
  currentMode().lose(G.run);
}

/** back into a run that was left */
export function resumeRun() {
  if (G.swap?.f || G.net.on) return false;
  const go = revive();
  if (go) transition(go);
  return !!go;
}

/** out to the title; the run waits at the start of this chamber */
export function leaveRun(then) {
  settle();
  R.satT = 1;
  transition(() => {
    enterHub(true);
    then?.();
  });
}

/** give up: nothing is counted, nothing waits */
export function quitRun() {
  const { home } = currentMode();
  G.net.quit();
  forget();
  store();
  R.satT = 1;
  transition(() => enterHub(home));
}
