// Voices that come from where a friend stands and grow softer with the distance, but can always be made out.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { hypot, clamp } from '../../core/utils.js';
import { link, speak } from '../../net/link.js';
import { tr } from '../../lang/index.js';
import { $, press } from '../parts.js';
import { add, onKey } from './chat.js';

const NEAR = 16; // metres at which a voice is at full strength
const FAR = 70; // and where it is as quiet as it gets
const LEAST = 0.5; // friends are never out of earshot, only further away
const LIFT = 3.2; // microphones come in far below the music and the blows
const LONG = 600; // ms the music stays down after a word

let bus = null; // all voices together, on their own way to the speakers
let spoke = 0;
let hushed = false;

/** loud, and still never clipping: a lift with a limiter behind it */
function busOf(ctx) {
  if (bus?.context === ctx) return bus;
  bus = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9;
  limit.ratio.value = 14;
  limit.attack.value = 0.003;
  limit.release.value = 0.16;
  limit.knee.value = 8;
  bus.connect(limit).connect(ctx.destination);
  return bus;
}

/** what the slider says. The master volume only takes away once it is well down */
const strength = () => {
  const s = G.settings;
  return LIFT * (s.voice / 0.8) ** 1.6 * clamp(s.master * 1.5, 0, 1);
};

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
    this.from.connect(this.gain).connect(this.pan).connect(busOf(ctx));
  }

  place(f) {
    const p = G.player;
    const d = hypot(f.x - p.x, f.z - p.z);
    const now = this.gain.context.currentTime;
    const near = f.seen ? clamp(1 - (d - NEAR) / (FAR - NEAR), 0, 1) : 0;
    this.gain.gain.setTargetAtTime(LEAST + (1 - LEAST) * near, now, 0.08);
    this.pan.pan.setTargetAtTime(f.seen ? clamp((f.x - p.x - (f.z - p.z)) * 0.02, -0.5, 0.5) : 0, now, 0.08);
    this.tap.getByteTimeDomainData(this.data);
    let top = 0;
    for (let i = 0; i < this.data.length; i += 4) top = Math.max(top, Math.abs(this.data[i] - 128));
    this.loud = Math.max(top > 5 ? 1 : 0, this.loud - 0.04);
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

/** once a frame, after everybody has been heard */
export function mix() {
  if (bus) bus.gain.setTargetAtTime(strength(), bus.context.currentTime, 0.05);
  if ([...voices.values()].some((v) => v.loud > 0)) spoke = performance.now();
  const now = spoke > 0 && performance.now() - spoke < LONG;
  if (now === hushed) return;
  hushed = now;
  audio.hushFor(now);
}

export const label = () => {
  const on = !!link.mic;
  button.setAttribute('aria-pressed', on);
  button.firstChild.textContent = `${on ? tr('online.hud.voiceOn') : tr('online.hud.voiceOff')} `;
};

async function toggle() {
  if (button.disabled) return;
  button.disabled = true;
  // the browser may be asking the player just now
  const asked = setTimeout(() => (button.firstChild.textContent = `${tr('online.hud.voiceAsk')} `), 250);
  try {
    await speak(!link.mic);
  } catch (e) {
    add('', e?.name === 'NotFoundError' ? tr('online.hud.micNone') : tr('online.hud.micBlocked'));
  }
  clearTimeout(asked);
  button.disabled = false;
  label();
}

export function init(root) {
  button = $('[data-n=mic]', root);
  press(button, toggle);
  onKey('KeyV', toggle);
}
