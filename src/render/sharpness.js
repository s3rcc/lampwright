// How many pixels the picture is drawn with. A "scale" is pixels drawn for each CSS pixel to a side, so a scale of
// devicePixelRatio is as sharp as the screen can show. Only sums: the renderer does the drawing.

const BEAT = 1000 / 60; // ms a frame should take
const LEAST = 0.62; // no softer than this, however slow the machine ...
const FEWEST = 4e5; // ... nor with fewer pixels than this: a phone has few CSS pixels, and each of them is large
const WEAK = 1.3e6; // pixels a weak GPU begins with, until it has shown what it can do
const LOOK = 900; // ms between two decisions
const HOLD = 40; // decisions before a slow display is tested again; twice as many each time

const per = (px, w, h) => Math.sqrt(px / (w * h));

/** the sharpest a tier may get in a window of w x h CSS pixels: t.px pixels in all, but never under a scale of t.max */
export const sharpest = (t, w, h, dpr) => Math.min(dpr, Math.max(t.max, per(t.px, w, h)));

export const softest = (w, h, most) => Math.min(most, Math.max(LEAST, per(FEWEST, w, h)));

/** the scale to begin with. known: the pixels this device managed last time, if it could not manage all */
export function firstScale(t, w, h, most, weak, known) {
  if (known > 0) return Math.min(most, Math.max(softest(w, h, most), per(known, w, h)));
  return weak ? Math.min(most, Math.max(t.max * 0.8, per(WEAK, w, h))) : most;
}

/** forget what was measured: s = { ms, scale, ceil, most, least, ... } */
export function restart(s) {
  s.acc = s.good = s.slow = s.drops = s.held = 0;
  s.beat = BEAT;
  s.hold = HOLD;
}

/**
 * Takes the time of one frame and changes s.scale to keep the frame rate: down quickly, up slowly, and s.ceil is the
 * scale that failed. If fewer pixels do not make frames faster, the display itself is slow (30 or 50 Hz, battery
 * saver): the pixels come back, and its own beat is the one to hold.
 * @returns {boolean} whether the scale is another one now
 */
export function pace(s, ms) {
  if (ms > 120) return false;
  s.ms = s.ms * 0.95 + Math.min(ms, s.ms * 2) * 0.05; // one long frame is a hitch, not a slow machine
  s.acc += ms;
  if (s.acc < LOOK) return false;
  s.acc = 0;
  const was = s.scale;
  if (s.beat > BEAT && (s.ms < s.beat * 0.85 || --s.held <= 0)) s.beat = BEAT;
  if (s.ms > s.beat * 1.116) slower(s);
  else if (s.ms < s.beat * 1.038) faster(s);
  return s.scale !== was;
}

function slower(s) {
  s.good = 0;
  const far = s.ms > s.beat * 1.56;
  if (!far && ++s.slow < 2) return;
  s.slow = 0;
  if (s.drops > 1 && s.ms > s.dropMs * 0.94) {
    s.scale = s.dropFrom;
    s.ceil = s.most;
    s.drops = 0;
    s.beat = Math.max(BEAT, s.ms);
    s.held = s.hold;
    s.hold *= 2;
    return;
  }
  if (!s.drops) {
    s.dropMs = s.ms;
    s.dropFrom = s.scale;
  }
  s.drops++;
  s.ceil = Math.max(s.least, s.scale * 0.96);
  s.scale = Math.max(s.least, s.scale * (far ? 0.82 : 0.92));
}

function faster(s) {
  s.slow = s.drops = 0;
  if (s.scale < s.ceil) {
    if (++s.good > 6) {
      s.good = 0;
      s.scale = Math.min(s.ceil, s.scale * 1.06);
    }
  } else if (++s.good > 40) {
    s.good = 0;
    s.ceil = Math.min(s.most, s.ceil * 1.05);
  }
}
