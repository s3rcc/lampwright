// A finger on a button of a window. A phone makes no click of a touch that slipped a little, nor of the first one after a
// drag, so the button is pressed here, when the finger leaves it, and the browser's own click is called off.

/** how far a finger may roll between coming down and leaving, px */
const SLIP = 26;
/** how far the thing under it may have gone meanwhile. More, and the finger was moving a list */
const DRIFT = 6;
/** ms after a list has moved in which a finger only stops it */
const GLIDE = 90;

const stayed = (box, then) => Math.hypot(then.x - box.x, then.y - box.y) <= DRIFT;

/** did a finger mean to press what it came down on? from, to: where it was, box and then: where the thing was, in px */
export function pressed(from, to, box, then) {
  if (Math.hypot(to.x - from.x, to.y - from.y) > SLIP) return false;
  return stayed(box, then);
}

/** what a slider says with a finger at x. An iPhone moves it only by its knob; here the whole of it can be pressed */
export function sliderAt(x, box, knob, { min, max, step }) {
  const part = Math.min(1, Math.max(0, (x - box.x - knob / 2) / (box.width - knob)));
  return Math.min(max, min + Math.round((part * (max - min)) / step) * step);
}

/** width of the knob in skin.css */
const KNOB = 19;

function slide(e, x, was) {
  if (e.value !== was) return; // the browser has moved it already
  const v = sliderAt(x, e.getBoundingClientRect(), KNOB, { min: +e.min, max: +e.max, step: +e.step });
  if (Math.abs(v - e.value) < e.step * 1.5) return; // the finger is on the knob
  e.value = v;
  for (const k of ['input', 'change']) e.dispatchEvent(new Event(k, { bubbles: true }));
}

function press(b) {
  const typing = document.activeElement;
  if (typing !== b && typing?.matches('input, select')) typing.blur();
  b.click();
}

/** ms in which a click of the browser follows the finger, and in which a late one would be the second */
const SOON = 70;
const LATE = 400;

/** a list took the touch for itself and yet stayed where it is: now nobody knows whether the browser makes a click */
function unlessClicked(b, box) {
  let came = false;
  let own = false;
  const hear = (e) => {
    if (!e.isTrusted || !b.contains(e.target)) return;
    came = true;
    if (own) e.stopImmediatePropagation();
  };
  document.addEventListener('click', hear, true);
  setTimeout(() => {
    // the list may have moved a moment after the finger left
    if (came || !b.isConnected || !stayed(box, b.getBoundingClientRect())) return;
    own = true;
    press(b);
  }, SOON);
  setTimeout(() => document.removeEventListener('click', hear, true), LATE);
}

export function readFingers() {
  /** what each finger came down on */
  const down = new Map();
  let glided = -GLIDE;
  const opt = { capture: true, passive: true };
  const forget = (e) => [...e.changedTouches].forEach((t) => down.delete(t.identifier));
  // running text moves by itself all the time
  document.addEventListener('scroll', (e) => !e.target.matches?.('.run, .runy') && (glided = performance.now()), opt);
  document.addEventListener(
    'touchstart',
    (e) => {
      if (performance.now() - glided < GLIDE) return;
      for (const t of e.changedTouches) {
        const on = t.target.closest?.('.modal button, button[data-a], .modal input[type=range]');
        if (on && !on.disabled) {
          down.set(t.identifier, {
            on,
            from: { x: t.clientX, y: t.clientY },
            was: on.value,
            box: on.getBoundingClientRect(),
          });
        }
      }
    },
    opt,
  );
  document.addEventListener('touchcancel', forget, opt);
  document.addEventListener(
    'touchend',
    (e) => {
      const l = [...e.changedTouches].map((t) => [down.get(t.identifier), { x: t.clientX, y: t.clientY }]);
      forget(e);
      if (e.defaultPrevented) return; // it listens to fingers itself
      for (const [d, to] of l) {
        if (!d?.on.isConnected || d.on.disabled) continue;
        if (!pressed(d.from, to, d.box, d.on.getBoundingClientRect())) continue;
        if (d.on.matches('input')) {
          slide(d.on, to.x, d.was);
          continue;
        }
        if (e.cancelable) {
          e.preventDefault();
          press(d.on);
        } else unlessClicked(d.on, d.box);
      }
    },
    { passive: false },
  );
}
