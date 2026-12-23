// Bring a piece of the page up to date without making it again. What has not changed stays the same element, so
// nothing opens a second time, a list keeps its place, and a field keeps the cursor and what is half typed in it.

/** two elements stand for the same thing when these agree. A page of a menu is only ever itself */
const same = (a, b) =>
  a.nodeType === b.nodeType &&
  a.nodeName === b.nodeName &&
  (a.nodeType !== 1 ||
    (first(a) === first(b) &&
      a.getAttribute('name') === b.getAttribute('name') &&
      a.dataset.a === b.dataset.a &&
      a.dataset.v === b.dataset.v &&
      a.dataset.form === b.dataset.form));

const first = (e) => {
  const c = e.getAttribute('class') || '';
  return c.startsWith('pg') ? c : c.split(' ', 1)[0];
};

function dress(e, to) {
  for (const { name } of [...e.attributes]) if (!to.hasAttribute(name)) e.removeAttribute(name);
  for (const { name, value } of to.attributes) {
    if (e.getAttribute(name) === value) continue;
    e.setAttribute(name, value);
    if (name === 'value' && 'value' in e) e.value = value;
  }
}

function children(e, to) {
  let at = e.firstChild;
  for (const want of [...to.childNodes]) {
    let have = at;
    while (have && !same(have, want)) have = have.nextSibling;
    if (!have) {
      e.insertBefore(want, at);
      continue;
    }
    while (at !== have) {
      const gone = at;
      at = at.nextSibling;
      gone.remove();
    }
    at = have.nextSibling;
    if (have.nodeType !== 1) {
      if (have.data !== want.data) have.data = want.data;
    } else if (!have.isEqualNode(want)) {
      dress(have, want);
      children(have, want);
    }
  }
  while (at) {
    const gone = at;
    at = at.nextSibling;
    gone.remove();
  }
}

export function patch(e, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  children(e, t.content);
}
