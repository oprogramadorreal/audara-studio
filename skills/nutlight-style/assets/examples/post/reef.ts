import * as N from '../../../src/nutlight';
import { R, k, ink, dark, water, mint, coral, plum, gold } from './paint';

function rock(c: N.C2, x: number, y: number, w: number, h: number, base: string, edge: string, seed: number) {
  const r = N.mulberry32(seed);
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const u = 0.46 + 0.14 * r();
  const p = N.smooth(
    [
      [-0.51, 0.1],
      [-0.47, -0.37],
      [-0.38, -0.55],
      [-0.3, -0.75],
      [-0.14, -1],
      [0.076, -0.95],
      [0.19, -0.77],
      [0.3, -0.58],
      [0.44, -0.49],
      [u, 0.12],
    ],
    true,
    0.51
  );
  c.fillStyle = N.lgrad(c, 0, -1, 0, 0, [
    [0, edge],
    [0.19, base],
    [0.66, N.mixs(edge, base, 0.68)],
    [1, base],
  ]);
  c.fill(p);
  c.clip(p);
  c.fillStyle = edge;
  c.fill(
    N.smooth(
      [
        [-0.61, -0.295],
        [-0.191, -0.701],
        [-0.13, -0.71],
        [-0.21, -0.56],
        [-0.041, -0.82],
        [0.19, -0.788],
        [0.12, -1.1],
        [-0.54, -1.12],
      ],
      true,
      0.275
    )
  );
  for (let i = 0; i < 34; i++) {
    c.fillStyle = i % 4 ? N.css(edge, 0.325) : N.css(ink, 0.217);
    c.fill(N.ell(r() - 0.5, -0.69 * r() - 0.075, r() * 0.041 + 0.003, r() * 0.023 + 0.006));
  }
  c.restore();
}

// The same branch rule grows a sea fan, a twig or a chandelier arm.
export function fan(c: N.C2, x: number, y: number, h: number, base: string, lip: string, seed = 52) {
  const rng = N.mulberry32(seed);
  const limb = (x: number, y: number, a: number, r: number, len: number, n: number) => {
    const b = a + (rng() - 0.5) * 0.54;
    const x2 = x + Math.sin(b) * len,
      y2 = y - Math.cos(b) * len;
    const p = new Path2D();
    p.moveTo(x, y);
    p.quadraticCurveTo(x + Math.sin(a) * len * 0.59, y - Math.cos(a) * len * 0.59, x2, y2);
    c.strokeStyle = base;
    c.lineWidth = r;
    c.stroke(p);
    c.save();
    c.strokeStyle = N.css(lip, 0.746);
    c.translate(r * 0.279, -r * 0.12);
    c.lineWidth = r * 0.28;
    c.stroke(p);
    c.restore();
    if (n > 0) {
      limb(x2, y2, b * 0.76 - 0.42 - rng() * 0.28, r * 0.751, len * (0.66 + 0.26 * rng()), n - 1);
      limb(x2, y2, b * 0.72 + 0.47 + rng() * 0.46, r * 0.71, len * (0.58 + 0.29 * rng()), n - 1);
    } else {
      c.fillStyle = lip;
      c.fill(N.ell(x2, y2, r * 0.58, r * 0.67));
    }
  };
  c.save();
  c.lineCap = 'round';
  for (const side of [-1, 0, 1]) limb(x, y, side * 0.4, h * 0.077, h * (0.234 + rng() * 0.107), 4);
  c.restore();
}
function shoal(c: N.C2, x: number, y: number, n: number, r: number, seed: number, color: string) {
  const rng = N.mulberry32(seed);
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = rng() * N.TAU,
      s = Math.sqrt(rng()),
      u = x + s * Math.cos(a) * r * 7,
      v = y + s * Math.sin(a) * r * 2;
    const d = (0.49 + 0.51 * rng()) * r;
    c.fill(N.ell(u, v, d * 0.66, d * 0.277, -0.086));
    c.beginPath();
    c.moveTo(u - d * 0.37, v);
    c.lineTo(u - d * 0.95, v - d * 0.21);
    c.lineTo(u - d * 0.92, v + d * 0.285);
    c.fill();
  }
}

function far(c: N.C2) {
  const rng = N.mulberry32(75),
    w = 3480,
    h = 1176;
  c.fillStyle = N.lgrad(c, 0, 0, -45, h, [
    [0, '#c2fff5'],
    [0.14, '#0cddd7'],
    [0.43, '#036eab'],
    [0.775, '#072972'],
    [1, dark],
  ]);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 480; i++) {
    const x = rng() * w,
      y = rng() ** 2 * h * 0.272;
    c.fillStyle = N.css(mint, (1 - y / (h * 0.272)) * 0.173);
    c.fill(N.ell(x, y, 37 + 124 * rng(), 5 + rng() * 11, -0.104));
  }
  for (let i = 0; i < 3; i++) {
    const base = ['#0092c0', '#0659a1', '#0f3376'][i]!,
      edge = N.mixs(base, water, 0.46);
    for (let j = 0; j < 19; j++) {
      const x = (j + rng() * 0.014) * 201,
        y = h * (0.94 + 0.12 * rng());
      const d = 168 + 209 * rng(),
        a = (385 + 118 * Math.sin(j * 1.39) + 151 * rng()) * (1 - 0.124 * i);
      rock(c, x, y, d, a, base, edge, i * 93 + j + 117);
      if (i > 0) fan(c, x, y - a * 0.62, 89 + 148 * rng(), base, edge, 42 + i * 33 + j);
    }
  }
  for (let j = 0; j < 9; j++) {
    const x = 233 + 388 * j;
    shoal(c, x, 331 + rng() * 336, 13, 13 + rng() * 17, 103 + j, N.css(dark, 0.31));
    N.paintRays(c, R, [x, -45], [x - 375, 967], 253, { color: '#b9fff0', seed: 67 + j, shafts: 5, alpha: 0.57, dust: 33 });
  }
  for (let i = 0; i < 770; i++) {
    const x = rng() * w,
      y = h * rng(),
      r = 2 + rng() ** 3 * 15;
    c.fillStyle = N.css(mint, 0.074 + 0.074 * rng());
    c.fill(N.ell(x, y, r, r));
  }
}
function shoalFish(c: N.C2) {
  c.fillStyle = N.lgrad(c, 0, -33, 0, 30, [
    [0, mint],
    [0.12, gold],
    [0.76, coral],
    [1, plum],
  ]);
  c.fill(new Path2D('M-26 -8L-56 -24Q-66 -4 -58 22L-28 9Q13 48 57 -1Q21 -46 -26 -8'));
  c.fillStyle = plum;
  c.fill(N.ell(32, -4, 5, 6));
  c.fillStyle = mint;
  c.fill(N.ell(34, -6, 2, 2));
  c.fillStyle = N.css(k.paper, 0.69);
  c.fill(new Path2D('M7 -21Q-3 -5 8 22L-2 19Q-14 6 -3 -20Z'));
}
function kelp(c: N.C2, seed: number) {
  const rng = N.mulberry32(seed);
  for (let i = 0; i < 9; i++) {
    const x = -243 + 66 * i,
      y = -36 - 126 * rng();
    const height = 201 + 253 * rng();
    const p = N.Path.bezier(
      { x, y },
      { x: x - 53, y: y - height * 0.43 },
      { x: x + 126, y: y - height * 0.62 },
      { x: x - 7, y: y - height }
    );
    const base = i % 2 ? '#0e4869' : '#11657d';
    N.moulding(c, R, p, 7, { color: base, lit: water, gloss: 0.29, shadow: 0 });
    for (let j = 0; j < 14; j++) {
      const m = p.atU(0.014 + j * 0.068),
        h = (70 + 36 * rng()) * (1 - 0.022 * j);
      c.save();
      c.translate(m.x, m.y);
      c.rotate(m.angle + Math.PI * 0.5);
      c.scale(j % 2 ? -1 : 1, 1);
      const leaf = new Path2D('M0 0Q-5 -35 58 -75Q49 -14 0 0');
      c.scale(h / 71, h / 70);
      N.relief(c, R, leaf, [0, -79, 59, 81], base, { edge: 2.74, lit: i % 2 ? water : '#54cbc2' });
      c.restore();
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -275 + i * 86,
      y = -55 - 73 * rng();
    rock(c, x, y + 150, 205, 166 + 123 * rng(), dark, '#235283', i * 192);
    if (!(i % 2)) fan(c, x, y, 106 + 172 * rng(), i % 3 ? '#cf4460' : '#ff8839', i % 3 ? coral : gold, 48 + i);
  }
}
// World-space particles. Their pattern repeats only beyond the
// upper and lower edges of the glass. One call for the school
// and one for the air behind the sea fans.
function bubbles(st: N.DepthStage) {
  const dot = N.bake(48, 52, (c) => {
    c.save();
    c.translate(24, 25);
    const p = N.ell(0, 0, 18, 19, 0.33);
    c.fillStyle = N.lgrad(c, 0, -21, -4, 18, [
      [0, N.css(mint, 0.18)],
      [0.32, N.css(mint, 0.034)],
      [0.82, N.css(water, 0.11)],
      [1, N.css(mint, 0.27)],
    ]);
    c.fill(p);
    c.strokeStyle = N.css(mint, 0.29);
    c.lineWidth = 2;
    c.stroke(p);
    c.fillStyle = N.css(mint, 0.65);
    c.fill(N.ell(-9, -11, 6.5, 3.1, -0.55));
    c.restore();
  });
  const tracks = Array.from({ length: 57 }, (_, i) => {
    const x = -4.74 + (i % 6) * 2.668 + (N.hash(i, 568) - 0.5) * 1.29;
    const y0 = 9 * N.hash(i, 211),
      w = 0.048 + 0.254 * N.hash(i, 679) ** 3;
    const p = st.place(dot, w, [x, 0, -12.05 + 0.74 * N.hash(i, 52)], { castShadow: false, order: -6 });
    return { p, x, y0, speed: 0.464 + 2.6 * w };
  });
  st.batch(tracks.map((m) => m.p));
  return (t: number) => {
    for (let i = 0; i < tracks.length; i++) {
      const { p, x, y0, speed } = tracks[i]!;
      p.position.y = -1.23 + N.mod(y0 + speed * t, 9);
      p.position.x = x + 0.118 * Math.sin(i * 3 + t * 1.621) + 0.075 * Math.sin(i + t * 3.11);
    }
  };
}
export function reef(st: N.DepthStage) {
  const rise = bubbles(st);
  const b = N.bake(3480, 1176, far, { anchor: [0.5, 0.697], res: 0.59 });
  st.place(b, 39, [0, 0, -16.3], { backdrop: true, facing: 'fixed' });
  const banks = [1, 2].map((i) => N.bakeAt(844, 743, 422, 693, (c) => kelp(c, i * 303), { res: 0.51 }));
  const grove: ReturnType<N.DepthStage['place']>[] = [];
  for (let i = 0; i < 6; i++) {
    const a = st.place(
      banks[i % 2]!,
      4.91,
      [i * 4.57 - 11.21, -1.59 - 0.46 * Math.cos(3 * i), -10.44 + 0.75 * Math.sin(i * 1.81)],
      { facing: 'fixed', castShadow: false, order: -5 }
    );
    a.scale.y *= 0.83 + 0.23 * Math.cos(2.49 * i);
    grove.push(a);
  }
  const art = N.bakeAt(134, 77, 67, 38, shoalFish, { res: 0.667 });
  const items = Array.from({ length: 21 }, (_, i) => {
    const seed = 79 + i;
    const length = 0.287 + 0.25 * N.hash(seed, 6);
    const fish = st.place(art, length, [0, 0, -9.649 + 1.28 * N.hash(seed, 5)], { castShadow: false, order: -4 });
    const angle = 2.4 * i;
    return { fish, length, dx: -0.217 * i + 0.84 * Math.sin(angle), dy: 0.38 * Math.cos(angle) + 0.137 * Math.sin(i * 5) };
  });
  st.batch(items.map((item) => item.fish));
  const swell = (t: number) => 1.331 * N.window01(t, 1.93, 6.783, 1.975, 1.965);
  return (t: number) => {
    rise(t);
    for (let i = 0; i < grove.length; i++) grove[i]!.rotation.z = 0.038 * Math.sin(0.984 * t + 3.4 * i);
    const tide = swell(t),
      riseRate = (swell(t + 0.04) - swell(t - 0.04)) / 0.08;
    for (let i = 0; i < items.length; i++) {
      const { fish, length, dx, dy } = items[i]!;
      const x = -5.714 + 1.682 * t + dx;
      fish.position.x = x;
      fish.position.y = 2.36 + tide + 0.566 * Math.sin(x * 0.96) + dy + N.bob(t, 0.073, 1.96, i);
      fish.rotation.z =
        0.083 + 0.86 * Math.atan2(riseRate + 0.913 * Math.cos(x * 0.96), 1.682) + 0.089 * Math.cos(i + t * 5);
      fish.scale.x = length * (0.95 + 0.054 * Math.cos(i * 1.45 + t * 12));
    }
  };
}
