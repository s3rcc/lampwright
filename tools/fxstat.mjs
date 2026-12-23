// How PixelFX spends opacity and light: per effect, the share of pixels that are solid, see-through and light only
import { createFx, createFrame, clearFrame } from 'pixelfx';
for (const id of process.argv.slice(2)) {
  const m = await import(`pixelfx/fx/${id}`);
  const [w, h] = m.meta.size;
  const x = createFx(m, { x: m.meta.origin[0], y: m.meta.origin[1] });
  const d = m.meta.duration || 1.2;
  let solid = 0,
    soft = 0,
    sa = 0,
    lit = 0,
    white = 0,
    hot = 0,
    ls = 0,
    area = 0,
    dark = 0;
  const la = [];
  for (let i = 0; i < 24; i++) {
    x.update(d / 25);
    const f = createFrame(w, h);
    clearFrame(f);
    x.draw(f);
    let mx = 0;
    for (let k = 0; k < w * h; k++) {
      const c = f.color[k],
        a = c >>> 24,
        l = f.light[k];
      const L = Math.max(l & 255, (l >> 8) & 255, (l >> 16) & 255);
      const v = Math.max(c & 255, (c >> 8) & 255, (c >> 16) & 255),
        n = Math.min(c & 255, (c >> 8) & 255, (c >> 16) & 255);
      if (a > 250) {
        solid++;
        if (n > 200) white++;
        else if (v > 200) hot++;
        else if (v < 60) dark++;
      } else if (a > 4) {
        soft++;
        sa += a / 255;
      }
      if (L > 6) {
        lit++;
        ls += L / 255;
        if (L > mx) mx = L;
      }
    }
    la.push(mx);
  }
  const p = (v, t) => ((v / Math.max(1, t)) * 100).toFixed(0).padStart(3) + '%';
  console.log(
    id.padEnd(28),
    'solid: white',
    p(white, solid),
    'bright',
    p(hot, solid),
    'near black',
    p(dark, solid),
    '| see-through px / solid',
    (soft / Math.max(1, solid)).toFixed(2),
    'mean alpha',
    (sa / Math.max(1, soft)).toFixed(2),
    '| lit px / solid',
    (lit / Math.max(1, solid)).toFixed(1),
    'mean light',
    (ls / Math.max(1, lit)).toFixed(2),
    'peak',
    (Math.max(...la) / 255).toFixed(2),
  );
}
