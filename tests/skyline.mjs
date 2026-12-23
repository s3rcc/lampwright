// The big things behind a map must never stand between the camera and the floor. Many rooms, every layout: a line from
// the camera to each bit of floor (and to a head above it) against each tower, for a near, a far and a tilted camera.
export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G;
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    const out = { rooms: 0, towers: 0, lines: 0, blocked: 0, where: [] };
    const t0 = performance.now();
    const S = Math.SQRT1_2;
    for (let seed = 1; seed < 40 && performance.now() - t0 < 40000; seed++) {
      for (const pattern of ['court', 'isles', 'terrace', 'split', 'ring', 'dais', 'crescent', 'causeway', 'hill', 'boss']) {
        const boss = pattern === 'boss';
        if (boss && seed > 4) continue;
        g.seed(seed);
        g.room(2, boss ? 8 : 3, boss ? 'boss' : 'combat', undefined, boss ? { theme: 'trench' } : { theme: 'trench', pattern });
        const a = G.arena;
        const I = a.sky?.[0];
        if (!I) continue;
        const T = [];
        for (let i = 0; i < I.count; i++) {
          const m = I.instanceMatrix.array.subarray(i * 16, i * 16 + 16);
          const s = m[5];
          T.push([m[12], m[14], 6.2 * s, m[13] + 18 * s]);
        }
        out.rooms++;
        out.towers += T.length;
        const F = [];
        for (let x = a.cx - 26; x < a.cx + 26; x += 1.7) for (let z = a.cz - 26; z < a.cz + 26; z += 1.7) if (a.sdf(x, z) < 0) F.push([x, z]);
        for (const [fx, fz] of F.filter((_, i) => i % 9 === 0)) {
          for (const [D, pt] of [[28.6, 0.92], [42, 0.92], [40, 0.7]]) {
            const h = Math.cos(pt) * D * S, cy = Math.sin(pt) * D, cx = fx + h, cz = fz + h;
            for (const [x, z] of F) {
              if (Math.hypot(x - fx, z - fz) > 16) continue;
              out.lines++;
              for (const [tx, tz, r, top] of T) {
                // nearest point of the line to the tower's axis, seen from above
                const dx = x - cx, dz = z - cz;
                const k = Math.max(0, Math.min(1, ((tx - cx) * dx + (tz - cz) * dz) / (dx * dx + dz * dz)));
                const q = Math.hypot(cx + dx * k - tx, cz + dz * k - tz);
                if (q < r && cy + (0 - cy) * k < top) {
                  out.blocked++;
                  if (out.where.length < 5) out.where.push(seed + ' ' + pattern);
                }
              }
            }
          }
        }
      }
    }
    return out;
  `);
