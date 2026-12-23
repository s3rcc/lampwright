// The browser around the game: its bars, and its own zoom gestures.
const root = document.documentElement;
const iPhone = /iPhone|iPod/.test(navigator.userAgent);

/** opened from an icon on the home screen, where there are no bars */
export const installed = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

const now = () => document.fullscreenElement || document.webkitFullscreenElement;
const ask = root.requestFullscreen || root.webkitRequestFullscreen;

/** 'on' and 'off' where the page can hide the bars, 'icon' on an iPhone, where only the home screen can, else '' */
export function screenWay() {
  if (now()) return 'on';
  if (installed()) return '';
  if (ask && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled)) return 'off';
  return iPhone ? 'icon' : '';
}

export async function toggleScreen() {
  try {
    if (now()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await ask.call(root, { navigationUI: 'hide' });
  } catch {
    // the browser may say no; the game goes on as it was
  }
}

export function onScreenChange(f) {
  for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, f);
}

/** Two thumbs on the glass must never zoom the page. Safari ignores the viewport's user-scalable, so its gestures are
 *  stopped here; a double tap is stopped by touch-action in style.css. The game reads pointers and loses nothing. */
export function holdStill() {
  const no = (e) => e.cancelable && e.preventDefault();
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, no, { passive: false });
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && no(e), { passive: false });
}
