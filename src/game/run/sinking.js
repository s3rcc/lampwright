// The keel has given way: the ferry is lost, and the voyage with it, for everybody at once.
import { G } from '../../core/state.js';
import { endRun } from './leaving.js';

export function sink() {
  if (G.run.done || G.run.sunk) return;
  G.run.sunk = true;
  if (!G.net.over()) endRun();
}
