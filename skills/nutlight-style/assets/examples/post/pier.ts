import * as N from '../../../src/nutlight';
import { R, k, gold, brass, water, mint, dark, ink, plum, medallion, stamp, tile } from './paint';
const light = k.slot;
// Reuse the opening as a clipping path, a bevel and the boundary
// for the soft bands of reflected light on the inside of the glass.
const pane = (d: number) => N.rr(-514 - d, -923 - d, 1028 + 2 * d, 794 + 2 * d, 196 + d);
function windowFrame(c: N.C2) {
  const mask = new Path2D();
  mask.rect(-659, -1028, 1318, 1028);
  mask.addPath(pane(0));
  c.fillStyle = N.lgrad(c, 0, -1024, 0, 0, [
    [0, ink],
    [0.23, k.beam],
    [0.72, dark],
    [1, ink],
  ]);
  c.fill(mask, 'evenodd');
  N.moulding(c, R, pane(47), 85, { color: dark, dark: ink, lit: k.beamLit, gloss: 0.53 });
  N.moulding(c, R, pane(62), 8, { color: brass });
  N.moulding(c, R, pane(12), 28, { color: k.metal, lit: k.paper });
  c.strokeStyle = N.css(light, 0.81);
  c.lineWidth = 8;
  c.stroke(pane(-3));
  c.strokeStyle = k.beam;
  c.lineWidth = 8;
  c.stroke(pane(-25));
  c.strokeStyle = N.css(mint, 0.6);
  c.lineWidth = 3;
  c.stroke(pane(-30));
  for (const d of [-1, 1]) {
    for (let i = 0; i < 10; i++) N.stud(c, R, d * 551, -309 - i * 48, 7);
    for (let i = 0; i < 5; i++) {
      const a = i * 0.341;
      N.stud(c, R, d * (318 + 234 * Math.sin(a)), -325 + 234 * Math.cos(a), 6.67);
      N.stud(c, R, d * (318 + 234 * Math.sin(a)), -727 - 234 * Math.cos(a), 6.67);
    }
    for (let i = 1; i < 7; i++) N.stud(c, R, d * (i * 46), -960, 7);
    // Sorting drawers between windows.
    for (let i = 0; i < 13; i++) {
      const y = -101 - i * 67;
      N.enamel(c, R, [d * 613 - 32, y - 63, 64, 59], i % 3 ? k.wall : plum, {
        pins: false,
        radius: 6,
        rim: 3,
        trim: k.beamLit,
      });
      c.fillStyle = gold;
      c.fill(N.rr(d * 613 - 12, y - 31, 24, 5, 2));
      if (i % 5 < 2) stamp(c, d * 613, y - 51, 27, k.paper, k.woodDark);
      N.strip(c, d * 613 - 16, y - 16, 32, 2.4, i % 4 ? gold : water, mint);
    }
  }
  for (const d of [-1, 1]) {
    const x = 416 * d;
    N.moulding(c, R, N.Path.line({ x, y: -286 }, { x, y: -105 }), 8, { color: brass });
    N.enamel(c, R, [x - 101, -286, 202, 119], ink, {
      trim: brass,
      pins: false,
      detail: (g) => {
        for (let i = 0; i < 5; i++)
          N.strip(g, x - 71, -255 + i * 13, 59 + 59 * N.hash(i, 19), 4, i % 2 ? water : gold, mint);
      },
    });
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 123;
    N.stud(c, R, x, -93, 6);
    N.enamel(c, R, [x - 60, -68, 120, 58], k.wall, { radius: 6, rim: 4, pins: false, trim: k.beamLit });
    for (let j = -4; j <= 4; j++) {
      c.fillStyle = ink;
      c.fill(N.rr(x + j * 11 - 3, -56, 6, 34, 3));
      c.fillStyle = k.beamLit;
      c.fillRect(x + j * 11 - 3, -56, 1, 34);
    }
  }
  N.moulding(c, R, N.Path.line({ x: -650, y: -72 }, { x: 650, y: -72 }), 14);
  N.moulding(c, R, N.Path.line({ x: -650, y: -8 }, { x: 650, y: -8 }), 22, { color: k.wall });
  N.strip(c, -312, -121, 624, 6, light, mint, 0.77);
}
function reflection(c: N.C2) {
  c.clip(pane(-3));
  const g = N.lgrad(c, 0, -921, 0, -142, [
    [0, N.css(light, 0.31)],
    [0.45, N.css(mint, 0.032)],
    [0.7, N.css(dark, 0.074)],
    [1, N.css(ink, 0.47)],
  ]);
  c.fillStyle = g;
  c.fillRect(-527, -935, 1061, 841);
  for (const x of [-572, -518, -470, -156, 187, 275, 361, 702]) {
    c.fillStyle = N.css(mint, 0.082);
    c.save();
    c.translate(x, -524);
    c.rotate(0.517);
    c.fillRect(0, -645, 7 + N.hash(x, 9) ** 3 * 118, 1300);
    c.restore();
  }
  for (const i of [-1, 1]) N.gleam(c, 517 * i, -774, 33, 592, mint, { alpha: 0.62, seed: 201 - i });
}
function landing(c: N.C2) {
  const w = 2200,
    h = 1456;
  N.paving(c, R, [0, 0, w, h], tile.base, {
    cols: 18,
    rows: 12,
    edge: 2.7,
    variation: 0.071,
    stagger: 0.5,
    round: 4,
    gap: 2,
    gloss: 0.12,
  });
  c.fillStyle = N.lgrad(c, 0, 0, 0, h, [
    [0, N.css(ink, 0.6)],
    [0.284, N.css(dark, 0.38)],
    [0.51, N.css(ink, 0.39)],
    [1, N.css(ink, 0.84)],
  ]);
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(1100, 728);
  c.scale(118, 118);
  for (const [x, z, r] of [
    [-1.973, -3.13, 1.47],
    [1.77, 0.684, 1.7],
  ] as const) {
    N.pool(c, x, z, r * 1.4, r * 1.26, tile.pool, 0.38);
    for (const d of [0, 0.114, 0.34, 0.48]) {
      if (!d) {
        c.lineWidth = 0.142;
        c.strokeStyle = ink;
        c.stroke(N.ell(x, z, r, r));
        c.lineWidth = 0.103;
        c.strokeStyle = brass;
        c.stroke(N.ell(x, z, r, r));
      }
      c.lineWidth = d === 0 ? 0.072 : 0.018;
      c.strokeStyle = d === 0 ? N.metal(c, R, x - r, x + r, true) : d > 0.23 ? k.beamLit : k.paper;
      c.stroke(N.ell(x, z, r - d, r - d));
    }
    c.save();
    c.translate(x, z);
    for (let i = 0; i < 70; i++) {
      c.rotate(N.TAU / 70);
      c.fillStyle = i % 2 ? k.metal : brass;
      c.beginPath();
      c.moveTo(-0.051, r - 0.21);
      c.lineTo(0, r - 0.15);
      c.lineTo(0.051, r - 0.21);
      c.lineTo(0, r - 0.267);
      c.fill();
    }
    c.restore();
  }
  for (let i = -2; i <= 1; i++) {
    const x = -1.72 + i * 6.48;
    N.pool(c, x, -5.81, 3.85, 7.32, k.slot, 0.29);
    N.gleam(c, x, -5.94, 3.072, 9.36, tile.shine, { alpha: 0.249, drift: -0.44 });
    for (let j = -1; j <= 1; j += 2) N.gleam(c, x + j * 2.744, -5.964, 0.16, 10.013, brass, { alpha: 0.71, drift: -0.53 });
  }
  N.paintRays(c, R, [3.34, -5.3], [-1.37, 4.47], 2.689, {
    endWidth: 5.9,
    color: k.slot,
    seed: 89,
    alpha: 0.244,
    shafts: 9,
  });
  c.restore();
}

// Refraction around an irregular lattice. Keep the moving light
// inside the glass's footprint, soft at the rim and broken into arcs.
function network(c: N.C2) {
  const rng = N.mulberry32(721);
  const nodes = (i: number, j: number) => {
    const a = i * 68 + (j % 2 ? 29 : 0),
      b = j * 69;
    return [a + (N.hash(i, j + 89) - 0.5) * 46, b + (N.hash(i, j + 257) - 0.5) * 36] as N.Pt;
  };
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 9; j++) {
      const [x, y] = nodes(i, j);
      const t = Math.max(0, 1 - ((x - 338) / 304) ** 2 - ((y - 292) / 268) ** 2);
      if (!t) continue;
      for (const d of [0, 1]) {
        const [a, b] = nodes(i + d, j + 1 - d);
        const p = new Path2D();
        p.moveTo(x, y);
        p.quadraticCurveTo((x + a) * 0.5 + (rng() - 0.5) * 52, (y + b) * 0.5 + (rng() - 0.5) * 52, a, b);
        c.lineWidth = 5 + rng() * 14;
        c.strokeStyle = N.css(k.slot, 0.133 * t);
        c.stroke(p);
        c.lineWidth = 0.94 + rng() ** 3 * 5;
        c.strokeStyle = N.css(mint, (0.11 + 0.54 * rng()) * t);
        c.stroke(p);
      }
      N.pool(c, x, y, 23, 22, k.slot, t * 0.51);
    }
}
function tide(st: N.DepthStage) {
  const light = N.bake(743, 648, network, { res: 0.78 });
  const ripples = Array.from({ length: 5 }, (_, i) => {
    const x = 2.58 * i - 5.36,
      z = -2.16 + 1.742 * Math.sin(i * 5.6);
    const span = 5.872 - 0.31 * Math.cos(i * 4.31);
    const plate = st.place(light, span, [x, 0.0006, z], { facing: 'ground', order: -19, soft: true });
    plate.material.opacity = 0.265;
    return { plate, x, z, span };
  });
  return (t: number) => {
    for (let i = 0; i < ripples.length; i++) {
      const { plate, x, z, span } = ripples[i]!;
      const a = 0.69 * t + i * 3.277,
        b = 0.837 * t - 0.711 * i;
      plate.position.x = x + 0.31 * Math.cos(a);
      plate.position.z = z + 0.33 * Math.sin(b);
      plate.rotation.z = i * 2 + 0.123 * Math.sin(a - 0.49);
      plate.scale.x = span * (1 - 0.169 * Math.sin(a));
      plate.scale.y = span * (1 + 0.22 * Math.sin(b));
    }
  };
}

function column(c: N.C2) {
  c.fillStyle = N.lgrad(c, -77, 0, 77, 0, [
    [0, k.wallLit],
    [0.18, dark],
    [0.57, ink],
    [0.72, dark],
    [1, k.beamLit],
  ]);
  c.fillRect(-76, -1171, 152, 1164);
  for (const j of [-1, 1]) {
    const x = 65 * j;
    N.moulding(c, R, N.Path.line({ x, y: -1250 }, { x, y: -74 }), 13, {
      color: k.metal,
      lit: brass,
      collars: [0.27, 0.379, 0.757],
    });
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 21;
    N.relief(c, R, N.rr(x - 8, -1085, 16, 899, 8), [x - 8, -1085, 16, 899], k.beam, {
      inset: true,
      edge: 5.8,
      lit: k.beamLit,
    });
  }
  // Each collar wraps around the section immediately below it.
  for (const [r, y, h, shaft] of [
    [88, -939, 241, 76],
    [79, -915, 55, 76],
    [88, -271, 80, 76],
    [91, -205, 34, 88],
    [88, -172, 118, 91],
    [91, -87, 43, 88],
    [101, -57, 44, 88],
    [105, -28, 17, 101],
  ] as const) {
    const under = y < -588;
    N.band(c, 0, y, r, 8, h, y === -172 || y === -939 ? k.beam : N.metal(c, R, -r, r, true), dark, brass, under, shaft);
  }
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.313,
      x = 87 * Math.sin(a),
      w = 19 * Math.cos(a);
    N.enamel(c, R, [x - w * 0.5, -157, w, 64], dark, { pins: false, rim: w * 0.11, radius: 2, trim: k.wallLit });
    N.stud(c, R, x, -190, 5.4);
  }
  c.save();
  c.clip(N.rr(-87, -264, 174, 49, 3));
  N.strip(c, -80, -264, 160, 7, k.slot, mint, 0.89);
  c.restore();
  N.pool(c, 0, -260, 111, 24, k.slot, 0.28);
  medallion(c, 0, -474, 39);
}
export function pier(st: N.DepthStage) {
  // Tile edge to edge. Let the paint run past the sides of an
  // unpadded bake so even the last texel is opaque. The guest
  // stays outside at -3, the columns inside at the default 0.
  const frame = N.bakeAt(1300, 1042, 650, 1034, windowFrame, { res: 0.787, pad: 0 });
  const glass = N.bakeAt(1090, 900, 545, 954, reflection, { res: 0.44 });
  for (const j of [-1, 0, 1, 2]) {
    const x = -1.72 + 6.48 * j;
    st.place(frame, 6.48, [x, 0, -5.94], { facing: 'fixed', castShadow: false, order: -2 });
    st.place(glass, 5.433, [x, 0, -5.93], { facing: 'fixed', castShadow: false, order: -1, soft: true });
  }
  const floor = N.bake(2200, 1456, landing, { res: 0.757 });
  const ground = st.place(floor, 2200 / 118, [0, 0, 0], { facing: 'ground' });
  st.shadows([0.8, 0, -1], 15, { direction: [3, 5, -2.5], opacity: 0.53 });
  const art = N.bakeAt(226, 1190, 113, 1178, column, { res: 1.389 });
  const post = st.place(art, 1.016, [-1.401, 0, 1.91], { castShadow: true });
  st.footprint(post, 1.24);
  for (const x of [-5.225, 1.578, 8.04]) {
    const p = st.place(art, 1.17, [x, 0, -5.43], { castShadow: false });
    st.footprint(p, 1.32);
  }
  return { post, ground, light: tide(st) };
}
