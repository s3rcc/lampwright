// The places on the page that more than one file writes to. ui.init() fills them in; nobody else replaces them.

/** root: everything of the interface     hud: the display in a fight */
export const page = { root: null, hud: null };

/** elements of the display, by a short name */
export const H = {};

/** open windows; the last one is on top */
export const stack = [];
export const topWindow = () => stack[stack.length - 1];

/** what the display shows now */
export const last = {};

/** calls f(v) only if v is not what is shown under this name already: the page is touched when something changed */
export const set = (k, v, f) => {
  if (last[k] !== v) {
    last[k] = v;
    f(v);
  }
};

/** the same for one of many alike, such as the card of a friend: what it shows is remembered in the object itself */
export const change = (o, k, v, f) => {
  if (o[k] === v) return;
  o[k] = v;
  f(v);
};

/** a small jump, so that a changed number is noticed */
export function pop(e) {
  e.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], {
    duration: 150,
    easing: 'ease-out',
  });
}

/**
 * one object out of many groups of methods. Two groups may not use the same name, or one would silently
 * replace the other
 */
export function combine(...groups) {
  const all = {};
  for (const group of groups) {
    for (const name of Object.keys(group)) {
      if (Object.hasOwn(all, name)) throw new Error(`two parts of the interface are called ${name}`);
      Object.defineProperty(all, name, Object.getOwnPropertyDescriptor(group, name)); // keeps getters
    }
  }
  return all;
}
