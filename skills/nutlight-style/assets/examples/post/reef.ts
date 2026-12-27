import * as N from '../../../src/nutlight';
import { R, k, dark, water, mint, coral, plum, gold, jelly, sea } from './paint';

/** A flat lens about (x, y), `w` to a side. */
function lens(p: Path2D, x: number, y: number, w: number, up: number, down: number) {
  p.moveTo(x - w, y);
  p.quadraticCurveTo(x - w * 0.66, y - up, x, y - up);
  p.quadraticCurveTo(x + w * 0.66, y - up, x + w, y);
  p.quadraticCurveTo(x + w * 0.6, y + down, x, y + down);
  p.quadraticCurveTo(x - w * 0.6, y + down, x - w, y);
}
type Tones = { body: string | CanvasGradient; low: string; lit: string; tip: string; pit: string };
const tones = (body: string, lit: string, tip = lit): Tones => ({ body, low: N.mixs(body, dark, 0.42), lit: N.mixs(body, lit, 0.62), tip, pit: N.mixs(body, dark, 0.76) });

// What grows together on a reef. Its painters only add to five paths, so a rank of it is five fills, however many corals
// stand there: detail costs next to nothing here, one more colour does.
class Growth {
  private readonly body = new Path2D();
  private readonly low = new Path2D();
  private readonly lit = new Path2D();
  private readonly tip = new Path2D();
  private readonly pit = new Path2D();
  constructor(private readonly rnd: () => number) {}
  paint(c: N.C2, t: Tones) {
    for (const part of ['body', 'low', 'lit', 'tip', 'pit'] as const) {
      c.fillStyle = t[part];
      c.fill(this[part]);
    }
  }
  /** A limb leaning `a` rad from upright to a round end, the light along its left. Returns that end. */
  limb(x: number, y: number, a: number, len: number, r0: number, r1 = r0 * 0.74) {
    const X = x + Math.sin(a) * len,
      Y = y - Math.cos(a) * len,
      u = Math.cos(a),
      v = Math.sin(a);
    const bar = (p: Path2D, dx: number, dy: number, q: number) => {
      p.moveTo(x + dx - u * r0 * q, y + dy - v * r0 * q);
      p.arc(X + dx, Y + dy, r1 * q, a + Math.PI, a + N.TAU);
      p.lineTo(x + dx + u * r0 * q, y + dy + v * r0 * q);
      p.closePath();
    };
    bar(this.body, 0, 0, 1);
    bar(this.lit, -r0 * 0.36, -r0 * 0.2, 0.4);
    return [X, Y] as const;
  }
  /** Staghorn coral, or with `fine` a sea fan. */
  horn(x: number, y: number, h: number, fine = false) {
    const { rnd } = this,
      open = fine ? 0.33 : 0.46;
    const grow = (x: number, y: number, a: number, len: number, r: number, n: number) => {
      const [X, Y] = this.limb(x, y, a, len, r);
      if (!n) {
        this.tip.moveTo(X + r, Y);
        this.tip.arc(X, Y, r, 0, N.TAU);
        return;
      }
      for (const side of [-1, 1])
        grow(X, Y, a * 0.86 + side * open * (0.55 + 0.75 * rnd()), len * (0.64 + 0.26 * rnd()), r * 0.77, n - 1);
    };
    for (const side of [-1, 0, 1])
      grow(x + side * h * 0.06, y, side * 0.56 + 0.2 * (rnd() - 0.5), h * (0.25 + 0.1 * rnd()), h * (fine ? 0.032 : 0.056), fine ? 4 : 3);
  }
  /** Table coral: flat tiers on a stem. */
  table(x: number, y: number, h: number) {
    const { rnd } = this;
    this.limb(x, y, 0.1 * (rnd() - 0.5), h * 0.86, h * 0.13, h * 0.06);
    for (let i = 0; i < 3; i++) {
      const w = h * (0.88 - 0.2 * i) * (0.8 + 0.4 * rnd()),
        u = x + h * 0.4 * (rnd() - 0.5),
        v = y - h * (0.44 + 0.25 * i);
      lens(this.body, u, v, w, h * 0.075, h * 0.12);
      lens(this.low, u + w * 0.06, v + h * 0.055, w * 0.7, h * 0.03, h * 0.05);
      lens(this.lit, u - w * 0.04, v - h * 0.026, w * 0.9, h * 0.042, h * 0.012);
    }
  }
  /** Brain coral: a grooved dome. */
  brain(x: number, y: number, h: number) {
    const { rnd } = this,
      w = h * 1.16;
    this.body.moveTo(x - w, y + h * 0.3);
    this.body.bezierCurveTo(x - w * 1.08, y - h * 0.6, x - w * 0.55, y - h, x, y - h);
    this.body.bezierCurveTo(x + w * 0.55, y - h, x + w * 1.08, y - h * 0.6, x + w, y + h * 0.3);
    this.body.closePath();
    this.lit.moveTo(x - w * 0.93, y - h * 0.08);
    this.lit.bezierCurveTo(x - w * 0.95, y - h * 0.66, x - w * 0.5, y - h * 0.97, x + w * 0.16, y - h * 0.96);
    this.lit.bezierCurveTo(x - w * 0.24, y - h * 0.82, x - w * 0.7, y - h * 0.56, x - w * 0.93, y - h * 0.08);
    for (let i = 0; i < 16; i++) {
      const b = 0.06 + 0.8 * rnd(),
        a = (rnd() * 2 - 1) * Math.sqrt(1 - b * b) * 0.86;
      lens(this.low, x + a * w, y - b * h * 0.92, h * (0.08 + 0.12 * rnd()), h * 0.024, h * 0.024);
    }
  }
  /** Tube sponges: a cluster of open pipes. */
  tubes(x: number, y: number, h: number) {
    const { rnd } = this,
      n = 4 + Math.floor(3 * rnd());
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * 2 - 1,
        r = h * (0.07 + 0.035 * rnd());
      const [X, Y] = this.limb(x + s * h * 0.24, y, 0.42 * s + 0.12 * (rnd() - 0.5), h * (0.5 + 0.5 * rnd()) * (1 - 0.3 * Math.abs(s)), r * 0.7, r * 1.12);
      lens(this.tip, X, Y - r * 0.56, r * 1.24, r * 0.52, r * 0.52);
      lens(this.pit, X, Y - r * 0.5, r * 0.86, r * 0.32, r * 0.34);
    }
  }
  /** Kelp: a stem with its blades to both sides. */
  kelp(x: number, y: number, h: number) {
    const { rnd } = this,
      lean = 0.34 * (rnd() - 0.5),
      bow = 0.09 * (rnd() < 0.5 ? -1 : 1),
      n = Math.round(h / 19);
    const at = (s: number) => [x + h * (lean * s + bow * Math.sin(4.4 * s)), y - h * s] as const;
    for (let j = 0; j <= n; j++) {
      const s = j / n,
        [u, v] = at(s);
      if (j < n) {
        const [u1, v1] = at((j + 1) / n);
        this.limb(u, v, Math.atan2(u1 - u, v - v1), Math.hypot(u1 - u, v1 - v), 3.4 * (1 - 0.6 * s));
      }
      const a = j === n ? lean : (j % 2 ? 1 : -1) * (1.12 - 0.6 * s) + 0.34 * (rnd() - 0.5),
        len = (0.17 - 0.07 * s) * h * (0.78 + 0.44 * rnd()) + 10,
        w = len * 0.27;
      const tx = u + Math.sin(a) * len,
        ty = v - Math.cos(a) * len,
        mx = (u + tx) / 2,
        my = (v + ty) / 2,
        ox = Math.cos(a) * w,
        oy = Math.sin(a) * w;
      this.body.moveTo(u, v);
      this.body.quadraticCurveTo(mx - ox, my - oy, tx, ty);
      this.body.quadraticCurveTo(mx + ox, my + oy, u, v);
      this.lit.moveTo(u, v);
      this.lit.quadraticCurveTo(mx - ox, my - oy, tx, ty);
      this.lit.closePath();
    }
  }
  /** The ground from 0 to `w`, its crest at `at(x)`, the light along it. */
  ground(at: (x: number) => number, w: number, bottom: number, light: number) {
    const step = 24;
    this.body.moveTo(0, bottom);
    for (let x = 0; x <= w; x += step) this.body.lineTo(x, at(x));
    this.body.lineTo(w, bottom);
    this.body.closePath();
    // Broken into ledges: a light that ran the whole way would be an outline.
    for (let x = 0; x < w; ) {
      const len = 40 + 130 * this.rnd();
      this.lit.moveTo(x, at(x));
      for (let u = x + step; u < x + len; u += step) this.lit.lineTo(u, at(u));
      this.lit.quadraticCurveTo(x + len * 0.6, at(x + len * 0.6) + light * (0.6 + 0.8 * this.rnd()), x, at(x));
      x += len * (0.8 + 0.9 * this.rnd());
    }
  }
}

/** A glass dome of the town in the deep, its lamps on. Origin at the middle of its foot. */
function dome(c: N.C2, x: number, y: number, r: number, seed: number) {
  const rnd = N.mulberry32(seed),
    shell = new Path2D('M-1 0A1 0.94 0 0 1 1 0Z'),
    houses = new Path2D(),
    lamps = new Path2D();
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  N.pool(c, 0, -0.35, 2.3, 1.7, gold, 0.42);
  c.fillStyle = N.lgrad(c, 0, -0.94, 0, 0, [
    [0, N.mixs(water, mint, 0.3)],
    [0.36, N.mixs(gold, coral, 0.3)],
    [1, k.lampLight],
  ]);
  c.fill(shell);
  c.save();
  c.clip(shell);
  for (let i = 0; i < 9; i++) {
    const w = 0.13 + 0.1 * rnd(),
      h = (0.24 + 0.42 * rnd()) * (1 - 0.6 * Math.abs(i - 4) * 0.22),
      u = -0.94 + i * 0.21;
    houses.rect(u, -h, w, h);
    for (let j = 0; j < 5; j++) if (rnd() < 0.7) lamps.rect(u + w * (j % 2 ? 0.55 : 0.18), -h + 0.05 + 0.09 * j, w * 0.24, 0.045);
  }
  c.fillStyle = N.css(plum, 0.82);
  c.fill(houses);
  c.fillStyle = k.lampLight;
  c.fill(lamps);
  c.restore();
  c.strokeStyle = N.css(mint, 0.7);
  c.lineWidth = 0.035;
  c.stroke(new Path2D('M-1 0A1 0.94 0 0 1 1 0M-0.42 0A0.42 0.94 0 0 1 0.42 0M-0.84 -0.51Q0 -0.4 0.84 -0.51M0 -0.94V-0.45'));
  c.fillStyle = N.mixs(k.beam, sea.mid, 0.3);
  c.fill(N.rr(-1.14, -0.03, 2.28, 0.3, 0.1));
  c.fillStyle = N.css(mint, 0.8);
  c.fillRect(-1.1, -0.03, 2.2, 0.035);
  c.fillStyle = gold;
  for (let i = -4; i < 5; i++) c.fillRect(i * 0.24 - 0.04, 0.09, 0.08, 0.06);
  c.restore();
}

/** The open water: light from above, three ranks of reef going pale with distance, the town between them. */
function far(c: N.C2) {
  const rnd = N.mulberry32(75),
    w = 3480,
    h = 1176;
  c.fillStyle = N.lgrad(c, 0, 0, -45, h, [
    [0, sea.foam],
    [0.14, sea.surface],
    [0.43, sea.mid],
    [0.68, N.mixs(sea.mid, sea.deep, 0.62)],
    [1, sea.deep],
  ]);
  c.fillRect(0, 0, w, h);
  // The swell overhead, its lens-shaped lights denser toward the surface.
  for (let i = 0; i < 4; i++) {
    const p = new Path2D();
    for (let j = 0; j < 90; j++) lens(p, rnd() * w, 90 * i + 90 * rnd(), 30 + 110 * rnd(), 3 + 6 * rnd(), 3 + 7 * rnd());
    c.fillStyle = N.css(mint, 0.2 - 0.048 * i);
    c.fill(p);
  }
  const shoals = new Path2D();
  for (let i = 0; i < 9; i++) shoal(shoals, 233 + 388 * i, 331 + rnd() * 250, 17, 13 + rnd() * 15, rnd);
  c.fillStyle = N.css(sea.deep, 0.42);
  c.fill(shoals);
  const rank = (seed: number, crest: number, rough: number, size: readonly [number, number], every: number, t: Tones, light: number) => {
    const r = N.mulberry32(seed),
      g = new Growth(r),
      at = (x: number) => crest + rough * (Math.sin(x / 263 + seed) + 0.6 * Math.sin(x / 117 + 2.1 * seed) + 0.3 * Math.sin(x / 47 + seed));
    for (let x = 20 + every * r(); x < w; x += every * (0.35 + 1.2 * r())) {
      const s = N.lerp(size[0], size[1], r() ** 1.5),
        y = at(x) + s * 0.08,
        kind = Math.floor(r() * 6);
      if (kind === 0) g.table(x, y, s * 0.8);
      else if (kind === 1) g.brain(x, y, s * 0.42);
      else if (kind === 2) g.tubes(x, y, s * 0.8);
      else if (kind === 3) g.kelp(x, y, s * 1.6);
      else g.horn(x, y, s, kind === 4);
    }
    g.ground(at, w, h, light);
    g.paint(c, t);
  };
  const pale = N.mixs(sea.mid, sea.surface, 0.36),
    blue = N.mixs(sea.mid, sea.deep, 0.34),
    deep = N.mixs(sea.deep, dark, 0.32);
  rank(3, 598, 30, [44, 104], 74, { ...tones(pale, sea.foam), low: N.mixs(pale, sea.mid, 0.6), pit: sea.mid, lit: N.mixs(pale, sea.foam, 0.22), tip: N.mixs(pale, sea.foam, 0.4) }, 12);
  for (const [x, y, r] of [[560, 716, 78], [706, 730, 44], [1330, 706, 92], [1496, 724, 56], [2130, 712, 84], [2284, 728, 50], [2900, 712, 90]] as const) {
    c.fillStyle = N.mixs(k.beam, sea.mid, 0.4);
    c.fill(N.rr(x, y - 11, r * 1.9, 20, 10));
    dome(c, x, y, r, x);
  }
  rank(11, 716, 34, [70, 150], 92, { ...tones(blue, water), lit: N.mixs(blue, water, 0.5), tip: N.mixs(water, mint, 0.3) }, 16);
  c.fillStyle = N.lgrad(c, 0, 640, 0, 830, [
    [0, N.css(sea.mid, 0)],
    [1, N.css(sea.mid, 0.4)],
  ]);
  c.fillRect(0, 640, w, 190);
  rank(23, 800, 30, [80, 170], 120, { ...tones(deep, water), lit: N.mixs(deep, water, 0.36), tip: N.mixs(deep, water, 0.7) }, 16);
  for (const [n, r, a] of [[330, 3, 0.2], [120, 6, 0.12], [36, 14, 0.08]] as const) {
    const p = new Path2D();
    for (let i = 0; i < n; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        q = r * (0.5 + 0.7 * rnd());
      p.moveTo(x + q, y);
      p.arc(x, y, q, 0, N.TAU);
    }
    c.fillStyle = N.css(mint, a);
    c.fill(p);
  }
}
function shoal(p: Path2D, x: number, y: number, n: number, r: number, rnd: () => number) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * N.TAU,
      s = Math.sqrt(rnd()),
      u = x + s * Math.cos(a) * r * 7,
      v = y + s * Math.sin(a) * r * 2 - s * Math.cos(a) * r * 1.3,
      d = (0.5 + 0.5 * rnd()) * r;
    lens(p, u, v, d * 0.7, d * 0.25, d * 0.25);
    p.moveTo(u - d * 0.45, v);
    p.lineTo(u - d, v - d * 0.27);
    p.lineTo(u - d * 0.86, v);
    p.lineTo(u - d, v + d * 0.27);
    p.closePath();
  }
}
/** A whale far off, as pale as the water it swims in. It looks to the right. */
function whale(c: N.C2) {
  const body = new Path2D(
    'M-206 -8C-150 -34 -96 -86 6 -90C120 -94 236 -72 288 -22Q300 -6 284 8C250 34 214 66 118 72C20 78 -96 46 -206 10C-236 14 -262 30 -316 34Q-296 8 -276 -2Q-300 -22 -322 -52Q-262 -44 -206 -8Z'
  );
  const skin = N.mixs(sea.mid, sea.surface, 0.2);
  c.fillStyle = N.mixs(skin, sea.mid, 0.5);
  c.fill(new Path2D('M150 40Q138 96 54 128Q40 124 52 108Q86 78 92 44Z'));
  c.fillStyle = N.lgrad(c, 0, -92, 0, 74, [
    [0, N.mixs(skin, sea.foam, 0.42)],
    [0.2, skin],
    [1, N.mixs(skin, sea.mid, 0.5)],
  ]);
  c.fill(body);
  c.fill(new Path2D('M-84 -62Q-116 -92 -132 -96Q-124 -66 -138 -44Z'));
  c.save();
  c.clip(body);
  c.fillStyle = N.mixs(skin, sea.foam, 0.34);
  c.fill(new Path2D('M296 -2C210 22 150 28 60 34C10 40 -40 40 -96 34L-60 90H300Z'));
  c.strokeStyle = N.mixs(skin, sea.mid, 0.4);
  c.lineWidth = 3;
  c.stroke(new Path2D('M284 10C220 38 150 42 76 46M262 26C210 50 150 54 84 58M236 44C190 62 150 64 98 68'));
  c.restore();
  c.fillStyle = sea.deep;
  c.fill(N.ell(204, -4, 6, 6));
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
/** A garden at the foot of the glass, 1000 wide. Each coral has its colour, and all of them sink into the blue below. */
function garden(c: N.C2, seed: number) {
  const rnd = N.mulberry32(seed);
  const crest = (x: number) => -118 - 34 * Math.sin(x / 170 + seed) - 16 * Math.sin(x / 61 + seed) + 110 * Math.abs(x / 500) ** 3;
  const one = (t: Tones, draw: (g: Growth) => void) => {
    const g = new Growth(rnd);
    draw(g);
    g.paint(c, t);
  };
  const weed = tones(sea.frond, sea.lit),
    fan = tones(sea.fan, coral, N.mixs(coral, gold, 0.3)),
    stag = tones(sea.anemone, gold, k.lampLight),
    dome = tones(jelly.wine, jelly.pink),
    pipe = tones(jelly.violet, jelly.lilac, jelly.lilac);
  one({ ...tones(sea.weed, sea.lit), lit: N.mixs(sea.weed, sea.lit, 0.34) }, (g) => {
    for (let i = 0; i < 7; i++) g.kelp(-390 + 130 * i + 50 * rnd(), -60, 250 + 170 * rnd());
  });
  const at = (i: number) => -400 + i * 133 + 50 * (rnd() - 0.5),
    order = [0, 5, 2, 3, 6, 1, 4].map((i) => (i + seed) % 7);
  for (const i of [1, 3, 5, 0, 2, 4, 6]) {
    const x = at(i),
      y = crest(x) + 16,
      kind = order[i]!;
    if (kind === 0) one(fan, (g) => g.horn(x, y, 190 + 60 * rnd(), true));
    else if (kind === 1) one(stag, (g) => g.horn(x, y, 150 + 40 * rnd()));
    else if (kind === 2) one(dome, (g) => g.brain(x, y, 64 + 20 * rnd()));
    else if (kind === 3) one(pipe, (g) => g.tubes(x, y, 150 + 40 * rnd()));
    else if (kind === 4) one(tones(sea.table, mint), (g) => g.table(x, y, 120 + 30 * rnd()));
    else if (kind === 5) one(fan, (g) => (g.horn(x - 40, y, 120, true), g.brain(x + 50, y, 46)));
    else one(weed, (g) => [-1, 0, 1].forEach((s) => g.kelp(x + 30 * s, y, 170 + 90 * rnd())));
  }
  one({ ...tones(sea.rock, water), lit: N.mixs(sea.rock, water, 0.6) }, (g) => {
    c.save();
    c.translate(-500, 0);
    g.ground((x) => crest(x - 500), 1000, 20, 18);
  });
  c.restore();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = N.lgrad(c, 0, -330, 0, -40, [
    [0, N.css(sea.deep, 0)],
    [0.5, N.css(sea.deep, 0.3)],
    [1, N.css(sea.deep, 0.86)],
  ]);
  c.fillRect(-520, -560, 1040, 600);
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
  const b = N.bake(3480, 1176, far, { anchor: [0.5, 0.697], res: 0.585 });
  st.place(b, 39, [0, 0, -16.3], { backdrop: true, facing: 'fixed' });
  // The light comes down in sheets of its own, at several depths: they brighten and drift with the swell overhead.
  const shafts = [67, 71].map((seed) =>
    N.bakeAt(860, 960, 590, 0, (c) => N.paintRays(c, R, [0, 4], [-330, 940], 270, { color: N.mixs(sea.surface, sea.ray, 0.46), seed, shafts: 4, alpha: 0.8, dust: 16 }), { res: 0.5 })
  );
  const light = Array.from({ length: 6 }, (_, i) => {
    const x = -10.6 + 4.5 * i,
      z = -14.6 + 1.9 * N.hash(i, 8);
    return { x, z, sheet: st.place(shafts[i % 2]!, 8.9, [x, 8.1, z], { facing: 'fixed', castShadow: false, order: -6.5, soft: true, ownPaint: true }) };
  });
  const giant = st.place(N.bakeAt(680, 280, 340, 140, whale, { res: 0.55 }), 6.4, [0, 0, -15.9], { facing: 'fixed', castShadow: false, order: -7 });
  const banks = [1, 2, 3].map((i) => N.bakeAt(1040, 600, 520, 560, (c) => garden(c, i), { res: 0.56 }));
  const grove: ReturnType<N.DepthStage['place']>[] = [];
  for (let i = 0; i < 6; i++) {
    const a = st.place(
      banks[i % 3]!,
      6.05,
      [i * 4.57 - 11.21, -0.3 - 0.16 * Math.cos(3 * i), -10.44 + 0.75 * Math.sin(i * 1.81)],
      { facing: 'fixed', castShadow: false, order: -5 }
    );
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
    for (let i = 0; i < grove.length; i++) grove[i]!.rotation.z = 0.02 * Math.sin(0.984 * t + 3.4 * i);
    light.forEach(({ x, z, sheet }, i) => {
      sheet.position.set(x + 0.26 * Math.sin(0.43 * t + 1.9 * i), 8.1, z);
      sheet.material.opacity = 0.72 + 0.26 * Math.sin(0.62 * t + 2.3 * i);
    });
    giant.position.set(-2.6 + 0.24 * t, 4.5 + 0.16 * Math.sin(0.5 * t), -15.9);
    giant.rotation.z = 0.05 * Math.sin(0.5 * t + 1.2);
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
