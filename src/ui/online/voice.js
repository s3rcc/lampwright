// Voices that come from where a friend stands and fade with the distance.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { hypot, clamp } from '../../core/utils.js';
import { link, speak } from '../../net/link.js';
import { $ } from '../parts.js';
import { add, onKey } from './chat.js';

const NEAR = 5; // metres at which a voice is at full strength
const FAR = 22; // and where it is gone

const voices = new Map(); // player id -> Voice
let button = null;

class Voice {
  constructor(ctx, stream) {
    this.stream = stream;
    // Chrome only lets a remote voice into the mixer while some element is playing it
    this.el = new Audio();
    this.el.muted = true;
    this.el.srcObject = stream;
    this.el.play().catch(() => {});
    this.from = ctx.createMediaStreamSource(stream);
    this.gain = ctx.createGain();
    this.pan = ctx.createStereoPanner();
    this.tap = ctx.createAnalyser();
    this.tap.fftSize = 256;
    this.data = new Uint8Array(128);
    this.loud = 0;
    this.gain.gain.value = 0;
    this.from.connect(this.tap);
    this.from.connect(this.gain).connect(this.pan).connect(ctx.destination);
  }

  place(f) {
    const p = G.player;
    const d = hypot(f.x - p.x, f.z - p.z);
    const now = this.gain.context.currentTime;
    this.gain.gain.setTargetAtTime(f.seen ? clamp(1 - (d - NEAR) / (FAR - NEAR), 0, 1) ** 1.5 : 0, now, 0.08);
    this.pan.pan.setTargetAtTime(f.seen ? clamp((f.x - p.x - (f.z - p.z)) * 0.05, -0.8, 0.8) : 0, now, 0.08);
    this.tap.getByteTimeDomainData(this.data);
    let top = 0;
    for (let i = 0; i < this.data.length; i += 4) top = Math.max(top, Math.abs(this.data[i] - 128));
    this.loud = Math.max(top > 8 ? 1 : 0, this.loud - 0.04);
  }

  stop() {
    for (const n of [this.from, this.gain, this.pan]) n.disconnect();
    this.el.srcObject = null;
  }
}

/** made when it is first needed: a voice may come in before the sound has started, or be replaced by a new one */
function voiceOf(f) {
  const { stream } = f.peer;
  const old = voices.get(f.id);
  if (old?.stream === stream) return old;
  forget(f.id);
  const ctx = audio.master?.context;
  if (!stream || !ctx) return null;
  const v = new Voice(ctx, stream);
  voices.set(f.id, v);
  return v;
}

export function forget(id) {
  voices.get(id)?.stop();
  voices.delete(id);
}

/** once a frame. true while the friend is speaking */
export function hearFrom(f) {
  const v = voiceOf(f);
  v?.place(f);
  return v?.loud > 0;
}

export const label = () => {
  const on = !!link.mic;
  button.setAttribute('aria-pressed', on);
  button.firstChild.textContent = on ? 'Voice on ' : 'Voice off ';
};

async function toggle() {
  try {
    await speak(!link.mic);
  } catch {
    add('', 'The microphone is blocked. Allow it for this page to talk.');
  }
  label();
}

export function init(root) {
  button = $('[data-n=mic]', root);
  button.onclick = toggle;
  onKey('KeyV', toggle);
}
