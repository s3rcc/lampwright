// The browser around the game on a phone: no zoom by pinch or double tap, and a way to hide the bars.
//   node tests/cdp.mjs tests/phone.mjs --url http://localhost:5199/?debug --size 390x844 --mobile [--iphone]
export default async (p) => {
  const e = (s) =>
    p.eval(`const u=__THREE_GAME_TEST_HOOKS__.G.ui;u.guard=0;const $=(s)=>document.querySelector(s);${s}`);
  const way = /iPhone/.test(await p.eval('return navigator.userAgent')) ? 'ph-iphone' : 'ph-android';
  const out = {};
  const bad = [];
  const check = (what, ok, more) => {
    out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`;
    if (!ok) bad.push(what);
  };
  await p.wait(800);
  const g = await e(`
    const l = [];
    for (const k of ['gesturestart', 'gesturechange']) {
      const v = new Event(k, { bubbles: true, cancelable: true }); $('#c').dispatchEvent(v); l.push(v.defaultPrevented);
    }
    for (const n of [1, 2]) {
      const v = new Event('touchmove', { bubbles: true, cancelable: true }); v.touches = Array(n).fill({});
      $('#c').dispatchEvent(v); l.push(v.defaultPrevented);
    }
    return l`);
  check('two fingers do not zoom, one still scrolls', g.join() === 'true,true,false,true', g);
  const ta = await e(
    "return [getComputedStyle(document.documentElement).touchAction, getComputedStyle($('#c')).touchAction]",
  );
  check('a double tap does not zoom', ta[0] === 'pan-x pan-y' && ta[1] === 'none', ta);
  const small = await e(
    "u.online('room'); const l=[...document.querySelectorAll('.net input')].map(i=>parseFloat(getComputedStyle(i).fontSize)); u.close(); return l",
  );
  check(
    'typing does not zoom',
    small.every((s) => s >= 16),
    small,
  );
  const m = await p.eval(
    "const l=document.querySelector('link[rel=manifest]').href; const j=await (await fetch(l)).json(); const ok=await Promise.all(j.icons.map(async i=>(await createImageBitmap(await (await fetch(new URL(i.src,l))).blob())).width)); return [j.display, ok]",
  );
  check('an icon on the home screen opens without bars', m[0] === 'fullscreen' && m[1].join() === '192,512', m);

  check('the title offers the full screen', await e("return !!$('.titlem [data-a=full]')"));
  await p.shot(way + '-title');
  await e("$('.titlem [data-a=full]').click()");
  await p.wait(500);
  if (way === 'ph-iphone') {
    check('an iPhone is told how', await e("return document.querySelectorAll('.ways li').length === 3"));
    await p.shot(way + '-how');
  } else {
    await e('u.settings()');
    await p.wait(300);
    await p.shot(way + '-settings');
    check('the settings have it too', await e("return !!$('.sets [data-a=full]')"));
  }
  out.bad = bad;
  return out;
};
