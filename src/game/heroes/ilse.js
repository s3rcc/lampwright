// ILSE, the Winter Archer. Sunstring. Keeps her distance, keeps her breath, and gets more dangerous the
// longer nothing touches her.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rnd, rand, TAU, angOf } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { nearest, alive, gap } from '../combat/space.js';
import { status } from '../combat/status.js';
import { shoot } from '../combat/projectiles.js';
import { T, w, col, face, bolt, pose, lamp, gain, tm, aspect, node } from '../kit.js';
import { tr } from '../../lang/index.js';

const stag = (x, z, a, c, k = 1) => {
  const s = Math.sin(a);
  const o = Math.cos(a);
  fx.glow(x, 1.5, z, 2.6, c, 0.8 * k);
  fx.orb(x + s * 0.9, 2.2, z + o * 0.9, 1, c, 1.3 * k);
  fx.streak(x, 1.3, z, s * 1.5, 0, o * 1.5, 1.1, c, 1.2 * k);
  for (const q of [-1, 1]) {
    const X = x + s * 1 + o * 0.35 * q;
    const Z = z + o * 1 - s * 0.35 * q;
    fx.streak(X + o * 0.35 * q, 3.1, Z - s * 0.35 * q, o * 0.4 * q, 0.6, -s * 0.4 * q, 0.2, C.white, 1.4 * k);
    fx.streak(X + o * 0.7 * q, 3.3, Z - s * 0.7 * q, -s * 0.3, 0.45, -o * 0.3, 0.16, C.white, 1.2 * k);
  }
  fx.lamp(x, 1.6, z, c, 7, 2 * k);
};

export default {
  name: tr('heroes.ilse.name'),
  title: tr('heroes.ilse.title'),
  weapon: tr('heroes.ilse.weapon'),
  arm: 'bow',
  role: tr('heroes.ilse.role'),
  icon: 'reach',
  cost: 60,
  size: 1.03,
  rate: [3, 4, 5, 2],
  line: tr('heroes.ilse.line'),
  blurb: tr('heroes.ilse.blurb'),
  base: {
    life: 85,
    lumen: 60,
    speed: 7.1,
    regen: 4,
    armor: 0.02,
    st: (s) => {
      s.crit += 0.03;
    },
  },
  trait: {
    name: tr('heroes.ilse.trait.name'),
    icon: 'eye',
    max: 6,
    pips: 1,
    d: tr('heroes.ilse.trait.d'),

    hit: (p, e, d, src) => {
      if (src === 'attack') {
        if (gap(e, p.x, p.z) > 4.5) {
          gain(p, 1);
        } else {
          p.trT = 0;
        }
      }
    },

    hurt: (p) => {
      p.tr = T(p).has('steady') ? Math.floor(p.tr / 2) : 0;
    },

    tick: (p, dt) => {
      p.trT += dt;
      if (p.trT > 3 + (p.st.f_calm || 0)) p.tr = Math.max(0, p.tr - dt * 2);
      p.trAdd = Math.floor(p.tr) * 0.05;
      p.critB = p.st.f_heart && p.tr >= p.trMax ? 1 : 0;
    },
  },
  combo: 3,
  range: 13,
  castCd: 3.2,
  charges: { n: 3, cd: 1.6 }, // the volley is what keeps them away from her
  sk: {
    attack: [tr('heroes.ilse.sk.attack.0'), tr('heroes.ilse.sk.attack.1')],
    special: [tr('heroes.ilse.sk.special.0'), tr('heroes.ilse.sk.special.1')],
    cast: [tr('heroes.ilse.sk.cast.0'), tr('heroes.ilse.sk.cast.1')],
    dash: [tr('heroes.ilse.sk.dash.0'), tr('heroes.ilse.sk.dash.1')],
    omA: [tr('heroes.ilse.sk.omA.0'), 14, 0.65, tr('heroes.ilse.sk.omA.3')],
    omS: [tr('heroes.ilse.sk.omS.0'), 24, 0.75, 'Arrows fall where you aim.'],
    omC: [tr('heroes.ilse.sk.omC.0'), 25, 0.6, tr('heroes.ilse.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.ilse.aspects.base.name'),
      tr('heroes.ilse.aspects.base.d'),
      (s) => {
        s.far += 0.15;
      },
      0xffd060,
      0,
    ),
    aspect(
      'hunter',
      tr('heroes.ilse.aspects.hunter.name'),
      tr('heroes.ilse.aspects.hunter.d'),
      (s) => {
        s.crit += 0.05;
        s.speed -= 0.03;
      },
      0x7ce04a,
    ),
    aspect(
      'hail',
      tr('heroes.ilse.aspects.hail.name'),
      tr('heroes.ilse.aspects.hail.d'),
      (s) => {
        s.atkSpeed += 0.06;
        s.lumRegen += 0.8;
      },
      0x7fe8ff,
    ),
  ],
  techs: [
    tm('double', 'twins', tr('heroes.ilse.techs.double.name'), tr('heroes.ilse.techs.double.d')),
    tm('pierceA', 'lance', tr('heroes.ilse.techs.pierceA.name'), 'Arrows pierce 2 foes.'),
    tm('storm', 'meteors', tr('heroes.ilse.techs.storm.name'), tr('heroes.ilse.techs.storm.d')),
    tm('quickdraw', 'bolt', tr('heroes.ilse.techs.quickdraw.name'), tr('heroes.ilse.techs.quickdraw.d')),
    tm('blastA', 'cinder', tr('heroes.ilse.techs.blastA.name'), tr('heroes.ilse.techs.blastA.d')),
    tm('steady', 'calm', tr('heroes.ilse.techs.steady.name'), tr('heroes.ilse.techs.steady.d')),
    tm('post', 'crowd', tr('heroes.ilse.techs.post.name'), tr('heroes.ilse.techs.post.d')),
    tm('spring', 'wing', tr('heroes.ilse.techs.spring.name'), tr('heroes.ilse.techs.spring.d')),
  ],

  tech: (p, s) => {
    if (T(p).has('quickdraw')) s.atkSpeed += 0.25;
    if (T(p).has('steady')) s.trMax += 3;
    if (T(p).has('spring')) s.dashes += 1;
  },

  mastery: [
    {
      name: tr('heroes.ilse.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.ilse.mastery.0.nodes.a1.name'),
          tr('heroes.ilse.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.ilse.mastery.0.nodes.a2.name'),
          tr('heroes.ilse.mastery.0.nodes.a2.d'),
          (s) => {
            s.crit += 0.05;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.ilse.mastery.0.nodes.a3.name'),
          tr('heroes.ilse.mastery.0.nodes.a3.d'),
          (s) => {
            s.omega += 0.25;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.ilse.mastery.1.name'),
      icon: 'eye',
      nodes: [
        node(
          'b1',
          tr('heroes.ilse.mastery.1.nodes.b1.name'),
          tr('heroes.ilse.mastery.1.nodes.b1.d'),
          (s) => {
            s.speed += 0.06;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.ilse.mastery.1.nodes.b2.name'),
          tr('heroes.ilse.mastery.1.nodes.b2.d'),
          (s) => {
            s.f_calm = 2;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.ilse.mastery.1.nodes.b3.name'),
          tr('heroes.ilse.mastery.1.nodes.b3.d'),
          (s) => {
            s.f_start = 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.ilse.mastery.2.name'),
      icon: 'mark',
      nodes: [
        node(
          'c1',
          tr('heroes.ilse.mastery.2.nodes.c1.name'),
          tr('heroes.ilse.mastery.2.nodes.c1.d'),
          (s) => {
            s.castDur += 1.5;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.ilse.mastery.2.nodes.c2.name'),
          tr('heroes.ilse.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.ilse.mastery.2.nodes.c3.name'), tr('heroes.ilse.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.ilse.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.ilse.mastery.3.nodes.d1.name'),
          tr('heroes.ilse.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.ilse.mastery.3.nodes.d2.name'),
          tr('heroes.ilse.mastery.3.nodes.d2.d'),
          (s) => {
            s.maxHp += 12;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.ilse.mastery.3.nodes.d3.name'),
          tr('heroes.ilse.mastery.3.nodes.d3.d'),
          (s) => {
            s.dodge += 0.07;
          },
          75,
        ),
      ],
    },
  ],

  draw: (r) => {
    r.set('torso', 0.05, -1.1, 0);
    r.set('head', 0, 1.0, 0);
    r.set('armL', -1.55, 0, 1.15);
    r.set('foreL', 0);
    r.set('wL', 1.55, 0, 0);
    r.set('armR', -1.5, 0, 0.9);
    r.set('foreR', -2.0);
    r.set('legL', -0.4, 0.3);
    r.set('legR', 0.45, -0.3);
  },

  loose: (r) => {
    r.set('torso', 0.05, -1.15, 0);
    r.set('head', 0, 1.0, 0);
    r.set('armL', -1.55, 0, 1.15);
    r.set('wL', 1.55, 0, 0);
    r.set('armR', -1.2, 0, -0.9);
    r.set('foreR', -0.6);
    r.set('legL', -0.4, 0.3);
    r.set('legR', 0.45, -0.3);
  },

  *attack(p, n) {
    face(p);
    pose(p, this.draw, 36);
    yield* w(p, 0.11);
    face(p);
    pose(p, this.loose, 44);
    audio.play('arrow', { v: 0.6 });
    p.lunge(-1.5);
    const L = n === 2;
    const off = T(p).has('double') ? [-0.05, 0.05] : [0];
    for (const o of off) {
      bolt(p, {
        off: o,
        sp: 34,
        dmg: (L ? 32 : 21) * (off.length > 1 ? 0.75 : 1),
        r: 0.3,
        size: L ? 0.6 : 0.46,
        style: 'streak',
        life: 0.65,
        pierce: T(p).has('pierceA') ? 2 : 0,
        home: p.critB ? 5 : 0,
        boom: L && T(p).has('blastA') ? 1.8 : 0,
        kb: L ? 8 : 4,
        pc: L ? 1.2 : 0.8,
        soft: false,
      });
    }
    yield* w(p, L ? 0.27 : 0.15);
  },

  *special(p) {
    face(p);
    pose(p, this.draw, 34);
    yield* w(p, 0.14);
    pose(p, this.loose, 44);
    audio.play('arrow', { v: 0.8, p: 0.85 });
    p.lunge(-5);
    const n = 7 + (p.st.f_more || 0);
    for (let i = 0; i < n; i++) {
      bolt(p, {
        off: (i - (n - 1) / 2) * 0.115,
        src: 'special',
        sp: rand(24, 29),
        dmg: 12,
        r: 0.25,
        size: 0.4,
        style: 'streak',
        life: 0.38,
        kb: 5,
        pc: 0.4,
      });
    }
    yield* w(p, 0.28);
  },

  *omAttack(p) {
    face(p);
    pose(p, this.loose, 50);
    audio.play('arrow', { v: 1, p: 0.7 });
    audio.play('beam', { v: 0.4, p: 1.4 });
    p.lunge(-9);
    fx.shake(0.35);
    const c = col(p, 'attack');
    fx.wave(p.x + Math.sin(p.yaw), p.z + Math.cos(p.yaw), 2, c, 0.25);
    bolt(p, {
      sp: 50,
      dmg: 105,
      r: 0.6,
      size: 1.15,
      style: 'streak',
      life: 0.6,
      pierce: 99,
      kb: 12,
      om: 1,
      pc: 2,
      crit: 0.1,
      soft: false,
      lit: 1,
      snd: 'hitH',
    });
    yield* w(p, 0.3);
  },

  *omSpecial(p) {
    const t = p.aimPoint(11);
    pose(
      p,
      (r) => {
        this.draw(r);
        r.set('torso', -0.5, -1.1, 0);
      },
      40,
    );
    audio.play('arrow', { v: 1, p: 0.8 });
    const c = col(p, 'special');
    const D = T(p).has('storm') ? 3.6 : 1.8;
    const R = 3.6;
    zone({
      x: t.x,
      z: t.z,
      r: R,
      dur: D,
      every: 0.18,
      own: 0,

      draw: (z, k, a) => {
        fx.rune(z.x, z.z, R, c, a * 0.8, 1, 0.6);
        for (let i = 0; i < 3; i++) {
          const an = rand(TAU);
          const q = Math.sqrt(rand()) * R;
          const y = rand(0, 5);
          fx.streak(
            z.x + Math.sin(an) * q + y * 0.15,
            y,
            z.z + Math.cos(an) * q + y * 0.15,
            -0.12,
            -1,
            -0.12,
            0.2,
            c,
            1.3,
          );
        }
      },

      tick: (z) => {
        audio.play('hit2', { x: z.x, z: z.z, v: 0.2, p: 1.5 });
        hitCircle(z.x, z.z, R, 16, 'special', { om: 1, pc: 0.35, soft: true, kb: 0, stag: 0.1 });
      },
    });
    yield* w(p, 0.3);
  },

  cast(p, om) {
    const c = p.slotCol.cast || C.gold;
    const t = p.aimPoint(7);
    const R = om ? 2.9 : 2.3;
    audio.play('spawn', { v: 0.7, p: 1.5 });
    fx.bolt(p.x, 1.4, p.z, t.x, 1.8, t.z, c, 0.25, 0.4, 3);
    const look = (z, k, a, R) => {
      fx.rune(z.x, z.z, R, c, a * 0.7, 1, 1.4);
      fx.beam(z.x, 0, z.z, z.x, 1.9, z.z, 0.14, c, 0.9 * a);
      fx.orb(z.x, 2.1, z.z, 0.5, c, 1.3 * a);
      for (const q of [0, 1, 2]) {
        const an = z.t * 2 + (q * TAU) / 3;
        fx.streak(
          z.x + Math.sin(an) * 0.4,
          2.1,
          z.z + Math.cos(an) * 0.4,
          Math.sin(an) * 0.35,
          0,
          Math.cos(an) * 0.35,
          0.13,
          C.white,
          a,
        );
      }
      fx.lamp(z.x, 2, z.z, c, 6, 1.1 * a);
    };
    const fire = (z, n) => {
      const seen = new Set();
      for (let i = 0; i < n; i++) {
        const e = nearest(z.x, z.z, 11, seen);
        if (!e) break;
        seen.add(e);
        if (om) status.mark(e, 2.5);
        audio.play('arrow', { x: z.x, z: z.z, v: 0.35, p: 1.25 });
        shoot({
          x: z.x,
          z: z.z,
          y: 1.7,
          ang: angOf(e.x - z.x, e.z - z.z),
          src: 'cast',
          sp: 32,
          dmg: 17,
          r: 0.35,
          size: 0.42,
          style: 'streak',
          life: 0.5,
          kb: 2,
          pc: 0.5,
          om,
          c,
        });
      }
    };
    lamp(p, {
      ...t,
      r: R,
      dmg: 5,
      every: 0.55,
      dur: 4.6,
      c,
      draw: (z, k, a, c, R) => look(z, k, a, R),
      tick: (z) => fire(z, om ? 3 : 1),
    });
    if (T(p).has('post')) {
      const q = { x: p.x * 2 - t.x, z: p.z * 2 - t.z };
      G.arena.collide(q, 0.6);
      zone({
        ...q,
        r: 1.8,
        own: 0,
        dur: 4.6,
        every: 0.7,
        draw: (z, k, a) => look(z, k, a * 0.8, 1.8),
        tick: (z) => fire(z, 1),
      });
    }
  },

  dash: {
    style: tr('heroes.ilse.dash.style'),
    t: 0.25,
    v: 29,
    inv: 0.3,
    cd: 0.7,
    n: 1,
    window: 0.16,

    start(p) {
      p.hop = 0.28;
      p.twirl = 0.26;
    },

    end(p) {
      fx.burst({
        n: 5,
        x: p.x,
        z: p.z,
        y: 0.1,
        c: [0.24, 0.24, 0.26],
        kind: 2,
        size: 0.35,
        sp: 3,
        up: 1,
        life: 0.4,
        a: 0.35,
      });
    },
  },

  *dashAttack(p) {
    const n = T(p).has('spring') ? 5 : 3;
    p.hop = Math.max(p.hop, 0.2);
    pose(
      p,
      (r) => {
        this.loose(r);
        r.set('legL', -1.2, 0.3);
        r.set('shinL', 1.5);
        r.set('legR', 0.7, -0.3);
      },
      60,
    );
    yield* w(p, 0.02);
    face(p);
    audio.play('arrow', { v: 0.9, p: 1.1 });
    for (let i = 0; i < n; i++) {
      bolt(p, {
        off: (i - (n - 1) / 2) * 0.14,
        y: 1.3,
        sp: 38,
        dmg: 19,
        r: 0.32,
        size: 0.5,
        style: 'streak',
        life: 0.5,
        pierce: 2,
        kb: 5,
        pc: 0.6,
        soft: false,
      });
    }
    yield* w(p, 0.2);
  },

  novas: {
    meteors: {
      name: tr('heroes.ilse.novas.meteors.name'),
      icon: 'meteors',
      chips: [
        ['might', '14 × 80', 'damage'],
        ['mark', '', tr('heroes.ilse.novas.meteors.chips.1.2')],
      ],
      d: tr('heroes.ilse.novas.meteors.d'),

      *run(p) {
        audio.play('nova', { v: 0.7 });
        for (let i = 0; i < 14; i++) {
          const cs = [C.ember, C.tide, C.storm, C.frost, C.moth, C.thorn, C.dawn][i % 7];
          hazard({
            own: 0,
            hide: true,
            wait: i * 0.13,
            x: 0,
            z: 0,
            r: 2.4,
            delay: 0.45,

            follow: (h) => {
              if (!h.set) {
                h.set = 1;
                const l = G.enemies.filter((e) => alive(e) && !e.ghost);
                const e = l.length ? l[(rnd() * l.length) | 0] : null;
                const q = e || p.aimPoint(8);
                h.x = q.x + rand(-1, 1);
                h.z = q.z + rand(-1, 1);
              }
            },

            draw: (h, k) => {
              fx.circ(h.x, h.z, h.r, cs, 0.5, k);
              const y = (1 - k) * 16;
              fx.streak(h.x + y * 0.3, y + 1, h.z - y * 0.2, -0.9, -3, 0.6, 0.9, cs, 1.8);
              fx.orb(h.x + y * 0.3 - 0.9, y - 1, h.z - y * 0.2 + 0.6, 0.9, cs, 1.4);
            },

            fn: (h) => {
              fx.boom(h.x, h.z, h.r, cs, 1);
              audio.play('boom', { x: h.x, z: h.z, v: 0.6 });
              hitCircle(h.x, h.z, h.r, 80, 'nova', { heavy: true, kb: 8 });
            },
          });
        }
        yield* w(p, 0.3);
      },
    },
    hart: {
      name: tr('heroes.ilse.novas.hart.name'),
      icon: 'runner',
      chips: [
        ['might', '3 × 130', 'damage'],
        ['reach', '', tr('heroes.ilse.novas.hart.chips.1.2')],
      ],
      d: tr('heroes.ilse.novas.hart.d'),

      *run(p) {
        audio.play('nova', { v: 0.8, p: 1.2 });
        fx.wave(p.x, p.z, 6, C.frost, 0.6);
        pose(p, (r) => {
          r.set('armL', -2.9, 0, 0.3);
          r.set('armR', -2.9, 0, -0.3);
          r.set('torso', -0.3);
          r.set('head', -0.3);
        });
        yield* w(p, 0.18);
        for (let i = 0; i < 3; i++) {
          p.yaw = p.aim;
          const a = p.yaw + [0, 0.16, -0.16][i];
          const s = Math.sin(a);
          const o = Math.cos(a);
          const L = 18;
          const x = p.x - s * 1.5;
          const z = p.z - o * 1.5;
          const seen = new Set();
          let d = 0;
          audio.play('dash', { v: 0.8, p: 0.7 });
          zone({
            x,
            z,
            r: 1.9,
            own: 0,
            dur: 0.5,
            every: 9,

            move: (q, dt) => {
              d += (L / 0.5) * dt;
              q.x = x + s * d;
              q.z = z + o * d;
              for (const e of G.enemies) {
                if (alive(e) && !e.ghost && !seen.has(e) && gap(e, q.x, q.z) < 2) {
                  seen.add(e);
                  hitCircle(e.x, e.z, 0.1, 130, 'nova', { heavy: true, kb: 14, stag: 0.7, c: C.frost });
                }
              }
            },

            draw: (q) => {
              stag(q.x, q.z, a, C.frost);
              fx.burst({ n: 3, x: q.x, z: q.z, y: 0.8, rad: 0.6, c: C.frost, sp: 2, up: 2, life: 0.5 });
            },

            tick: () => {},
          });
          yield* w(p, 0.24);
        }
      },
    },
  },
  callings: {
    stalker: {
      name: tr('heroes.ilse.callings.stalker.name'),
      icon: 'eye',
      scene: 'thorn',
      c: 0x9ae06a,
      line: tr('heroes.ilse.callings.stalker.line'),
      steps: {
        sk0: {
          icon: 'mark',
          name: tr('heroes.ilse.callings.stalker.steps.sk0.name'),
          d: tr('heroes.ilse.callings.stalker.steps.sk0.d.specialMarksFoesThey'),
          hit: (e, d, src) => {
            if (src === 'special') status.mark(e, 4);
          },
        },
        sk1: {
          icon: 'eye',
          name: tr('heroes.ilse.callings.stalker.steps.sk1.name'),
          d: tr('heroes.ilse.callings.stalker.steps.sk1.d.criticalChance8And'),

          st: (s) => {
            s.crit += 0.08;
            s.markCrit += 0.15;
          },
        },
        sk2: {
          icon: 'reach',
          name: tr('heroes.ilse.callings.stalker.steps.sk2.name'),
          d: 'Foes far from you take <b>+22%</b> damage.',
          st: (s) => {
            s.far += 0.22;
          },
        },
        sk3: {
          icon: 'lumen',
          name: tr('heroes.ilse.callings.stalker.steps.sk3.name'),
          d: tr('heroes.ilse.callings.stalker.steps.sk3.d.aKillRestores8'),

          kill: () => {
            const p = G.player;
            p.gainLumen(8);
            gain(p, 2);
          },
        },
        skc: {
          cap: 1,
          icon: 'crown',
          name: tr('heroes.ilse.callings.stalker.steps.skc.name'),
          d: 'While Focus is full, critical hits deal <b>+100%</b> more and your arrows seek.',
          st: (s) => {
            s.f_heart = 1;
          },
        },
      },
    },
    fletcher: {
      name: tr('heroes.ilse.callings.fletcher.name'),
      icon: 'meteors',
      scene: 'storm',
      c: 0xffe14a,
      line: tr('heroes.ilse.callings.fletcher.line'),
      steps: {
        fl0: {
          icon: 'meteors',
          name: tr('heroes.ilse.callings.fletcher.steps.fl0.name'),
          d: tr('heroes.ilse.callings.fletcher.steps.fl0.d.every6thHitCalls'),

          hit: (e) => {
            const p = G.player;
            p.flN = (p.flN || 0) + 1;
            if (p.flN < 6) return;
            p.flN = 0;
            hazard({
              x: e.x,
              z: e.z,
              r: 1.5,
              own: 0,
              hide: true,
              delay: 0.3,
              dmg: 40,
              src: 'burst',
              c: C.gold,

              follow: (o) => {
                if (alive(e)) {
                  o.x = e.x;
                  o.z = e.z;
                }
              },

              draw: (o, k) => fx.streak(o.x, 0.5 + (1 - k) * 12, o.z, 0, 1.6, 0, 0.3, C.gold, 1.6),
            });
          },
        },
        fl1: {
          icon: 'bolt',
          name: tr('heroes.ilse.callings.fletcher.steps.fl1.name'),
          d: 'Attack speed <b>+14%</b>.',
          st: (s) => {
            s.atkSpeed += 0.14;
          },
        },
        fl2: {
          icon: 'special',
          name: tr('heroes.ilse.callings.fletcher.steps.fl2.name'),
          d: tr('heroes.ilse.callings.fletcher.steps.fl2.d.coneVolleyFires4'),

          st: (s) => {
            s.f_more = 4;
            s.special += 0.15;
          },
        },
        fl3: {
          icon: 'mark',
          name: tr('heroes.ilse.callings.fletcher.steps.fl3.name'),
          d: tr('heroes.ilse.callings.fletcher.steps.fl3.d.huntingPostIsReady'),

          st: (s) => {
            s.castHaste = Math.max(s.castHaste || 0, 0.4);
            s.castRate += 0.35;
          },
        },
        flc: {
          cap: 1,
          icon: 'nova',
          name: tr('heroes.ilse.callings.fletcher.steps.flc.name'),
          d: tr('heroes.ilse.callings.fletcher.steps.flc.d.everyMoveIsFollowed'),

          omega: (p) => {
            for (let i = 0; i < 8; i++) {
              const e = nearest(p.x, p.z, 14, i % 2 ? undefined : new Set([p.flE]));
              if (!e) break;
              p.flE = e;
              hazard({
                x: e.x + rand(-1.2, 1.2),
                z: e.z + rand(-1.2, 1.2),
                r: 1.7,
                own: 0,
                hide: true,
                delay: 0.4 + i * 0.08,
                dmg: 38,
                src: 'burst',
                c: C.storm,
                draw: (o, k) => fx.streak(o.x, 0.5 + (1 - k) * 13, o.z, 0, 1.6, 0, 0.32, C.storm, 1.6),
              });
            }
          },
        },
      },
    },
  },
};
