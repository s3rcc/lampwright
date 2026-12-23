// GPU+CPU cost probe for the debug build. Times N frames with a pipeline flush after each.
export function probe(n = 40) {
  const g = window.__THREE_GAME_TEST_HOOKS__;
  const R = g.R;
  const gl = R.r.getContext();
  const px = new Uint8Array(4);
  const flush = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  g.hold(true);
  const S = [];
  const C = [];
  const A = [];
  for (let i = 0; i < n; i++) {
    const a = performance.now();
    g.sim(1 / 60);
    g.ui.tick();
    const b = performance.now();
    R.render(1 / 60);
    const c = performance.now();
    flush();
    const d = performance.now();
    S.push(b - a);
    C.push(c - b);
    A.push(d - b);
  }
  g.hold(false);
  const med = (x) => +x.sort((p, q) => p - q)[x.length >> 1].toFixed(2);
  return {
    sim: med(S),
    submit: med(C),
    render: med(A),
    calls: R.r.info.render.calls,
    tris: R.r.info.render.triangles,
    scale: R.scale,
    w: R.main.width,
    h: R.main.height,
  };
}

/** cost with one thing switched off at a time */
export function ablate() {
  const g = window.__THREE_GAME_TEST_HOOKS__;
  const R = g.R;
  const out = { all: probe() };
  const seen = new Map();
  R.scene.traverse((o) => {
    if (o.isMesh && o.visible) {
      const m = o.material;
      const k = `${m.fragmentShader?.length ?? m.type}|${m.transparent}|${o.renderOrder}|${m.side}`;
      (seen.get(k) || seen.set(k, []).get(k)).push(o);
    }
  });
  for (const [k, l] of seen) {
    l.forEach((o) => (o.visible = false));
    const p = probe(24);
    out['-' + k + ' x' + l.length] = +(out.all.render - p.render).toFixed(2);
    l.forEach((o) => (o.visible = true));
  }
  return out;
}
