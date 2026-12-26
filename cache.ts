import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

const R = N.rig('blueHour'), k = R.c;
type C = CanvasRenderingContext2D;

// The road from the far store to home: [x, y, squirrel scale], in stage units.
const ROAD: [number, number, number][] = [
  [1545, 612, 0.30], [1492, 668, 0.42], [1450, 728, 0.56], [1360, 790, 0.74],
  [1230, 842, 0.93], [1085, 890, 1.14], [960, 928, 1.34],
];
const HOME: N.Pt = [960, 928];
const S = 1.34;                                   // the squirrel's size at home
const TOP: N.Pt = [748, 790];                     // middle of the stump's top
const SET: N.Pt = [778, 768];                     // where the basket's middle rests

function roadAt(u: number): [number, number, number] {
  const n = ROAD.length - 1, f = N.clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i;
  const P = (j: number) => ROAD[Math.max(0, Math.min(n, j))]!;
  const cr = (a: number, b: number, c: number, d: number) =>
    .5 * (2 * b + (c - a) * r + (2 * a - 5 * b + 4 * c - d) * r * r + (3 * b - a - 3 * c + d) * r * r * r);
  return [0, 1, 2].map(m => cr(P(i - 1)[m]!, P(i)[m]!, P(i + 1)[m]!, P(i + 2)[m]!)) as [number, number, number];
}
// Distance walked in the squirrel's own units, so steps shorten on screen with distance.
const DIST: number[] = [0];
for (let i = 1; i <= 120; i++) {
  const a = roadAt((i - 1) / 120), b = roadAt(i / 120);
  DIST[i] = DIST[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]) / ((a[2] + b[2]) / 2);
}
const distAt = (u: number) => { const f = N.clamp(u) * 120, i = Math.min(119, Math.floor(f)); return N.lerp(DIST[i]!, DIST[i + 1]!, f - i); };
const WALK = 3.15;                                // seconds on the road
const roadU = (t: number) => { const x = N.clamp(t / WALK); return .06 + .94 * (x * .65 + .35 * (x * x * (3 - 2 * x))); };

function acorn(c: C, x: number, y: number, s: number, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const body = new Path2D('M-17 -4 C-19 14 -7 24 0 27 C7 24 19 14 17 -4 Z');
  const g = c.createLinearGradient(-16, -4, 16, 20);
  g.addColorStop(0, '#ffd88a'); g.addColorStop(.45, '#e8933a'); g.addColorStop(1, '#9a4a26');
  c.fillStyle = g; c.fill(body);
  c.fillStyle = 'rgba(255,240,200,.85)'; c.beginPath(); c.ellipse(-8, 5, 3, 8, .35, 0, 7); c.fill();
  const cap = new Path2D('M-20 -2 C-22 -18 -10 -23 0 -23 C10 -23 22 -18 20 -2 C8 3 -8 3 -20 -2 Z');
  const h = c.createLinearGradient(-18, -22, 14, 2);
  h.addColorStop(0, '#b9713c'); h.addColorStop(1, '#5a2c22');
  c.fillStyle = h; c.fill(cap);
  c.save(); c.clip(cap); c.strokeStyle = 'rgba(60,24,20,.55)'; c.lineWidth = 1.6;
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 8 - 16, -26); c.lineTo(i * 8 + 16, 6); c.moveTo(i * 8 + 16, -26); c.lineTo(i * 8 - 16, 6); c.stroke(); }
  c.restore();
  c.strokeStyle = '#5a2c22'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -21); c.quadraticCurveTo(1, -29, 7, -31); c.stroke();
  c.restore();
}

/** A woven basket heaped with `n` of its acorns; the origin is its middle. */
function basket(c: C, n: number) {
  const bowl = new Path2D('M-62 -4 C-58 30 -40 44 0 44 C40 44 58 30 62 -4 C30 8 -30 8 -62 -4 Z');
  c.fillStyle = k.woodDark; c.beginPath(); c.ellipse(0, -5, 62, 14, 0, 0, 7); c.fill();
  const heap: [number, number, number][] = [[-38, -13, -.35], [36, -14, .3], [-13, -19, -.1], [15, -18, .2], [-25, -34, -.25], [24, -36, .25], [1, -41, .05]];
  heap.slice(0, n).forEach(([x, y, r]) => acorn(c, x, y, .92, r));
  const g = c.createLinearGradient(-60, -5, 50, 44);
  g.addColorStop(0, '#f0b863'); g.addColorStop(.5, '#b86e34'); g.addColorStop(1, '#6c3428');
  c.fillStyle = g; c.fill(bowl);
  c.save(); c.clip(bowl); c.lineWidth = 3; c.strokeStyle = 'rgba(80,35,25,.5)';
  for (let y = 10; y < 46; y += 11) { c.beginPath(); c.moveTo(-64, y - 6); c.quadraticCurveTo(0, y + 9, 64, y - 6); c.stroke(); }
  for (let x = -54; x <= 54; x += 13) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x * .82, 46); c.stroke(); }
  c.restore();
  c.strokeStyle = '#ffd590'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-61, -4); c.bezierCurveTo(-30, 9, 30, 9, 61, -4); c.stroke();
}

/** The middle ground: the hill the road runs down, with the far store's knoll. */
function paintLand(c: C) {
  const hill = new Path2D('M-260 815 C-180 800 -90 790 0 790 C220 728 420 742 640 768 C860 790 1040 770 1170 705 C1290 645 1380 592 1540 590 C1690 586 1820 640 1920 650 L2180 668 L2180 1200 L-260 1200 Z');
  const g = c.createLinearGradient(0, 590, 0, 1080);
  g.addColorStop(0, k.fieldLit); g.addColorStop(.28, k.meadow); g.addColorStop(1, k.fieldShade);
  c.fillStyle = g; c.fill(hill);
  c.save(); c.clip(hill);
  // long soft folds so the slope reads as a solid
  for (const [x, y, rx, ry, a] of [[330, 900, 560, 90, .45], [1760, 860, 420, 120, .5], [1180, 700, 300, 45, .28]] as const)
    N.pool(c, x, y, rx, ry, k.structDeep, a);
  N.pool(c, 1490, 600, 330, 90, k.sun, .5);
  N.pool(c, 930, 915, 420, 90, k.windowWarm, .45);
  // the road, narrowing into the distance
  const L: N.Pt[] = [], Rr: N.Pt[] = [];
  for (let i = -3; i <= 90; i++) {
    const u = i / 54, p = i < 0 ? [1545 + i * -4, 612 + i * 5, .28] : roadAt(u), q = roadAt(Math.min(1, u + .02)), o = roadAt(Math.max(0, u - .02));
    const dx = u > 1 ? -2300 : q[0] - o[0], dy = u > 1 ? 500 : q[1] - o[1], d = Math.hypot(dx, dy) || 1, w = 62 * p[2]!;
    let x = p[0]!, y = p[1]! + 6 * p[2]!;
    if (u > 1) { x = HOME[0] - (u - 1) * 2300; y = HOME[1] + 8 + (u - 1) * 500; }
    L.push([x - dy / d * w, y + dx / d * w * .55]); Rr.push([x + dy / d * w, y - dx / d * w * .55]);
  }
  const road = new Path2D();
  L.forEach(([x, y], i) => i ? road.lineTo(x, y) : road.moveTo(x, y));
  Rr.reverse().forEach(([x, y]) => road.lineTo(x, y)); road.closePath();
  const rg = c.createLinearGradient(1545, 600, 900, 960);
  rg.addColorStop(0, '#ffd694'); rg.addColorStop(1, '#c98a55');
  c.fillStyle = rg; c.fill(road);
  c.restore();
  c.strokeStyle = 'rgba(255,221,130,.75)'; c.lineWidth = 4;
  c.stroke(new Path2D('M0 790 C220 728 420 742 640 768 C860 790 1040 770 1170 705 C1290 645 1380 592 1540 590 C1690 586 1820 640 1920 650 L2180 668'));
  // soft tufts: thin blades a step from the ground's own colour
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 1920, y = 600 + rnd() * 480;
    if (y < (x > 1170 ? 625 : 790)) continue;
    let near = false;
    for (let j = 0; j <= 40; j++) { const p = roadAt(j / 34); if (Math.abs(x - p[0]) < 90 * p[2] && Math.abs(y - p[1]) < 60 * p[2]) near = true; }
    if (near) continue;
    const h = 4 + 26 * ((y - 600) / 480) ** 1.3;
    c.strokeStyle = N.mixs(k.plant, k.plantLit, rnd() * .6); c.globalAlpha = .35 + .4 * rnd(); c.lineWidth = 1 + h * .08;
    c.beginPath();
    for (const d of [-.45, 0, .5]) { c.moveTo(x + d * h * .25, y); c.quadraticCurveTo(x + d * h * .4, y - h * .7, x + d * h * 1.1, y - h * (1 - Math.abs(d) * .5)); }
    c.stroke();
    if (rnd() < .06) { c.globalAlpha = .9; c.fillStyle = '#dfe6ff'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + Math.cos(q * 1.257) * h * .2, y - h + Math.sin(q * 1.257) * h * .14, h * .13, 0, 7); c.fill(); } c.fillStyle = '#ffc45e'; c.beginPath(); c.arc(x, y - h, h * .11, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
}

/** The far store: a great hollow tree stacked with acorns. Origin at the foot of its door. */
function paintStore(c: C) {
  const clump = (x: number, y: number, r: number, base: string, lit: string, seed: number) => {
    c.save(); c.translate(x, y); N.paintCrown(c, R, r, { seed, base, lit, light: [-.5, -1] }); c.restore();
  };
  [[-150, -285, 95], [-70, -390, 112], [60, -405, 118], [160, -300, 100], [0, -320, 130]].forEach(([x, y, r], i) => clump(x!, y!, r!, k.leafFar, k.leafMid, i + 3));
  [[-160, -300, 62], [-65, -415, 76], [55, -430, 80], [150, -325, 66]].forEach(([x, y, r], i) => clump(x!, y!, r!, k.leafMid, k.plant, i + 11));
  const trunk = new Path2D('M-145 10 C-102 -24 -108 -190 -116 -318 L116 -318 C108 -190 102 -24 148 10 Z');
  const g = c.createLinearGradient(-120, 0, 120, 0);
  g.addColorStop(0, '#b06a55'); g.addColorStop(.4, '#74414a'); g.addColorStop(1, '#3d2546');
  c.fillStyle = g; c.fill(trunk);
  c.strokeStyle = 'rgba(40,18,44,.55)'; c.lineWidth = 5; c.lineCap = 'round';
  for (const x of [-102, -90, 92, 104]) { c.beginPath(); c.moveTo(x, -280); c.quadraticCurveTo(x * 1.04, -150, x, -30); c.stroke(); }
  const opening = (path: Path2D) => {
    const w = c.createLinearGradient(0, -280, 0, 0);
    w.addColorStop(0, '#ffdf8e'); w.addColorStop(1, '#ffb655');
    c.fillStyle = w; c.fill(path);
    c.strokeStyle = '#4c2438'; c.lineWidth = 8; c.stroke(path);
  };
  // three floors of shelves, row on row of acorns: the big far store
  for (const [y, w, h] of [[-278, 66, 56], [-206, 74, 58], [-132, 80, 58]] as const) {
    const p = N.rr(-w, y, w * 2, h, 20); opening(p);
    c.fillStyle = '#7a3c34'; c.fillRect(-w + 4, y + h - 14, w * 2 - 8, 6);
    for (let x = -w + 18; x <= w - 16; x += 21) acorn(c, x, y + h - 27, .48, 0);
  }
  const door = new Path2D('M-36 8 L-36 -30 C-36 -76 36 -76 36 -30 L36 8 Z');
  opening(door);
  c.fillStyle = '#4c2438'; c.beginPath(); c.arc(0, -322, 40, 0, 7); c.fill();
  c.strokeStyle = '#ffdc8c'; c.lineWidth = 5; c.stroke();
  acorn(c, 0, -318, 1.35);
}

function paintStump(c: C) {
  const side = new Path2D('M-112 0 C-108 60 -122 110 -150 136 C-70 150 -40 140 0 146 C50 138 90 152 148 134 C118 108 108 60 112 0 Z');
  const g = c.createLinearGradient(-112, 0, 112, 0);
  g.addColorStop(0, '#d98a4e'); g.addColorStop(.45, '#94513a'); g.addColorStop(1, '#55293a');
  c.fillStyle = g; c.fill(side);
  c.strokeStyle = 'rgba(62,26,34,.6)'; c.lineWidth = 5; c.lineCap = 'round';
  for (const [x, y, h] of [[-82, 36, 62], [-38, 52, 70], [20, 34, 80], [66, 56, 58], [92, 30, 44]] as const) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y + h * .5, x - 2, y + h); c.stroke(); }
  c.fillStyle = '#ffc878'; c.beginPath(); c.ellipse(0, 0, 112, 30, 0, 0, 7); c.fill();
  c.strokeStyle = '#b86c3c'; c.lineWidth = 3;
  for (const r of [.78, .52, .27]) { c.beginPath(); c.ellipse(6, 1, 112 * r, 30 * r, 0, 0, 7); c.stroke(); }
}

function paintTag(c: C) {
  c.strokeStyle = '#5a2c22'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-34, -24); c.lineTo(-46, -2); c.moveTo(34, -24); c.lineTo(46, -2); c.stroke();
  const p = N.rr(-62, -4, 124, 46, 12);
  const g = c.createLinearGradient(0, -4, 0, 42); g.addColorStop(0, '#fff0c4'); g.addColorStop(1, '#f2bd72');
  c.fillStyle = g; c.fill(p); c.strokeStyle = '#7a4128'; c.lineWidth = 4; c.stroke(p);
  c.fillStyle = '#5a2a24'; c.font = '800 31px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('CACHE', 0, 20);
}

export default class Cache extends Scene {
  st = new N.Stage(this.ctx, R);
  sky = N.valley(2160, 1100, R, { sun: .36, horizon: .46, radius: 74, seed: 12, relief: 260, res: .9 });
  land = N.bakeAt(2440, 1200, 260, 0, c => paintLand(c), { res: 1.15 });
  store = N.bakeAt(640, 620, 320, 560, c => paintStore(c), { res: 1.2 });
  stump = N.bakeAt(330, 210, 165, 40, c => paintStump(c), { res: 1.5 });
  tag = N.bakeAt(150, 90, 75, 34, c => paintTag(c), { res: 1.8 });
  baskets = [4, 5, 6, 7].map(n => N.bakeAt(150, 140, 75, 80, c => basket(c, n), { res: 2 }));
  nut = N.bakeAt(60, 70, 30, 34, c => acorn(c, 0, 0, 1), { res: 2.4 });
  bough = N.bake(900, 560, c => N.paintBough(c, R, 900, 560, { seed: 5 }), { res: 1, anchor: [0, 0] });
  brush = N.bake(620, 300, c => N.paintBushes(c, 620, 300, 110, { base: k.leafNear, lit: k.plant, r: [55, 105], seed: 9 }), { res: 1, anchor: [.5, 1] });
  pip = new N.Squirrel(N.CAST.amber, { height: 560 });
  act = N.perform((t: number) => this.pose(t));

  override dispose() { this.st.dispose(); }

  /** Where the squirrel is and how big. */
  spot(t: number) { const [x, y, s] = roadAt(roadU(t)); return { x, y, s }; }

  /** The reach that puts the middle of the near paw on a point. */
  private mark(p: N.SqPose, at: N.Pt, w: number): N.SqPose {
    if (w <= 0) return p;
    const r = this.pip.reach(HOME[0], HOME[1], at[0], at[1], { scale: S, face: -1, view: 'side' }, 'N', p);
    return { ...p, reachN: r.pt, reachNw: w };
  }

  pose(t: number): N.SqPose {
    const hold: N.SqPose = { ...N.POSE.stand, lean: .08, turn: .7, armN: { sh: .55, el: .95 }, armF: { sh: .45, el: 1.1 } };
    if (t < WALK) {
      const phase = distAt(roadU(t)) / 190, stop = 1 - N.smootherstep(2.75, WALK, t);
      let p = N.walk(phase, stop);
      // a weary haul: bent over the load, ears down
      p = { ...p, lean: p.lean + .16 * stop, head: p.head + .1 * stop, ears: -.55 * stop, armN: { sh: .55, el: .95 }, armF: { sh: .45, el: 1.1 }, turn: .45 };
      p = N.express(p, 'sad', .8 * stop);
      return N.alive(N.mixPose(p, hold, N.smootherstep(2.7, WALK, t)), t, 3, .8, [1.3, 2.6]);
    }
    // home
    const rest: N.SqPose = { ...N.POSE.stand, turn: 1.15, armN: { sh: .35, el: .75 }, armF: { sh: .25, el: .8 } };
    const relief = N.express({ ...rest, lean: -.07, head: -.12, ears: .2 }, 'smile', 1);
    const eye: N.SqPose = { ...rest, turn: .55, head: .1, lean: .1, ears: .5 };
    const joy = N.express({ ...rest, turn: 1.45, lean: -.06, head: -.13, ears: .9, armF: { sh: .9, el: 1.5 } }, 'delighted', 1);
    const chew = N.express({ ...rest, turn: 1.3, head: .06, ears: .35, armF: { sh: .9, el: 1.5 } }, 'smile', 1);
    const proud = N.express({ ...rest, turn: 1.6, head: -.06, ears: .7, lean: -.08 }, 'delighted', .65);
    let p = N.poseKeys(t, [
      [WALK, hold], [3.5, { ...hold, lean: .24, head: .12 }], [3.72, { ...hold, lean: .24, head: .12 }],
      [4.12, relief], [4.42, eye], [4.68, { ...eye, lean: .16 }],
      [5.08, joy], [5.55, joy], [5.85, chew], [6.22, chew],
      [6.45, { ...eye, lean: .16, turn: 1.0 }], [6.82, joy], [7.2, joy], [7.6, proud], [8, proud],
    ], .34);
    // set the basket down on the stump
    const down = N.smootherstep(3.2, 3.6, t), away = N.smootherstep(3.68, 4.05, t);
    if (t < 4.1) p = this.mark(p, [SET[0] + 30, SET[1] - 2], down * (1 - away));
    // two quick dips into the basket
    const nutAt: N.Pt = [SET[0] + 12, SET[1] - 50];
    for (const [a, hit, back, mouth] of [[4.5, 4.74, 4.8, 5.08], [6.28, 6.5, 6.56, 6.84]] as const) {
      const go = N.smootherstep(a, hit, t), up = N.smootherstep(back, mouth, t);
      const out = a < 6 ? N.smootherstep(6.0, 6.28, t) : 0;
      if (t > a && (a < 6 ? t < 6.28 : true)) {
        const high: N.Pt = [HOME[0] - 122, HOME[1] - 292];
        const at: N.Pt = [N.lerp(nutAt[0], high[0], up), N.lerp(nutAt[1], high[1], up) - 30 * Math.sin(Math.PI * up)];
        p = this.mark(p, at, go * (1 - out));
      }
    }
    return N.alive(p, t, 3, .8, [1.3, 2.6, 3.95, 5.9, 7.45]);
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st, t = f.lt, pip = this.pip;
    st.cam = N.camKeys(t, [
      [0, N.cam(1010, 560, 1.04)], [1.2, N.cam(1020, 562, 1.06)], [3.0, N.cam(1000, 600, 1.12)],
      [4.45, N.cam(1020, 640, 1.23)], [6.9, N.cam(1022, 636, 1.27)], [8, N.cam(1000, 575, 1.08)],
    ]);
    st.begin(out).stir(t);
    st.clear(k.structDeep);
    st.sprite(this.sky, 960, 500, { depth: 2.2 });
    st.sprite(this.land, 0, 0);
    st.glow(1545, 470, 330, k.sun, { alpha: .22, lands: .4 });
    st.sprite(this.store, 1550, 604, { sx: .9, sy: .9 });
    st.glow(1550, 500, 170, k.windowWarm, { gain: .8 + .08 * Math.sin(t * 3), alpha: .7 });

    // the steps it took: a long dotted trail from the store
    const U = t < WALK ? roadU(t) : 1;
    for (let i = 0; i < 17; i++) {
      const u = .07 + i * .052;
      if (u > U) break;
      const [x, y, s] = roadAt(u), born = N.smootherstep(0, .05, U - u);
      const fade = 1 - .45 * N.smootherstep(3.6, 4.6, t);
      const dy = (i % 2 ? 9 : -5) * s;
      st.disc(x, y + dy + 6 * s, 9 * s * born, '#fff1b8', { gain: 1.25, alpha: fade });
      st.glow(x, y + dy + 6 * s, 28 * s, k.sun, { alpha: .45 * born * fade });
    }

    const at = t < WALK ? this.spot(t) : { x: HOME[0], y: HOME[1], s: S };
    const o: N.SqDrawOpts = { view: 'side', face: -1, scale: at.s };
    const pose = this.act(t);
    const carrying = t < 3.62;
    const behindStump = () => { st.glow(TOP[0], TOP[1] + 20, 230, k.windowWarm, { alpha: .22 }); st.contact(TOP[0] + 6, TOP[1] + 142, 340, 46, { alpha: .6 }); st.sprite(this.stump, TOP[0], TOP[1]); };
    if (!carrying) behindStump();

    // shadow under the walker
    st.contact(at.x, at.y + 4, 180 * at.s, 34 * at.s, { alpha: .55 });
    const J = pip.joints(at.x, at.y, pose, o);
    const nuts = t < 4.77 ? 3 : t < 6.53 ? 2 : 1;
    const front = pip.drawBehind(st, at.x, at.y, pose, o, 'wrist');

    // the effort of the long haul: drops flying off its brow
    if (t < WALK) for (let i = 0; i < 5; i++) {
      const u = (t - .25 - i * .56) / .55;
      if (u <= 0 || u >= 1) continue;
      const hx = J.head[0] - (48 + 62 * u) * at.s, hy = J.head[1] + (-70 - 40 * u + 70 * u * u) * at.s;
      const a = Math.min(1, (1 - u) * 2.2);
      st.disc(hx, hy, 12 * at.s, '#bfeaff', { gain: 1.15, alpha: a });
      st.capsule(hx, hy, hx + 14 * at.s, hy + 1 * at.s - 6 * at.s * (1 - 2 * u), 5 * at.s, '#bfeaff', { alpha: a });
    }

    // the basket: in its arms on the road, then on the stump for good
    const held: N.Pt = [J.grip[0] - 30 * at.s, J.grip[1] + 8 * at.s];
    if (carrying) behindStump();
    const land = N.smootherstep(3.3, 3.62, t);
    const bx = carrying ? N.lerp(held[0], SET[0], land) : SET[0], by = carrying ? N.lerp(held[1], SET[1], land) : SET[1];
    const bs = carrying ? N.lerp(at.s * .9, 1.18, land) : 1.18;
    const bump = t > 3.62 && t < 3.95 ? Math.sin((t - 3.62) * 30) * Math.exp(-(t - 3.62) * 14) * .09 : 0;
    st.sprite(this.baskets[nuts]!, bx, by, { sx: bs * (1 + bump), sy: bs * (1 - bump) });
    st.sprite(this.tag, bx, by + 24 * bs, { sx: bs * .86, sy: bs * .86 });
    front();

    // the acorn in its paw
    const first = t >= 4.77 && t < 5.98, second = t >= 6.53;
    if (first || second) {
      const bite = first ? 1 - N.smootherstep(5.62, 5.98, t) : 1;
      const nx = J.grip[0] - 8, ny = J.grip[1] - 16;
      st.glow(nx, ny, 80, k.sun, { alpha: .28 * bite });
      st.sprite(this.nut, nx, ny, { sx: 1.45 * bite, sy: 1.45 * bite });
      if (first && t > 5.65) for (let i = 0; i < 9; i++) {
        const u = N.clamp((t - 5.65 - (i % 3) * .11) / .42);
        if (u > 0 && u < 1) st.disc(nx + (i - 4) * 10 * u, ny + 8 + 90 * u * u - (i % 4) * 9, 4.5 * (1 - u), '#ffd889', {});
      }
    }
    // the short way, in the same dots as the long one
    for (const [t0, t1] of [[4.76, 5.7], [6.52, 7.7]] as const) {
      for (let i = 0; i < 4; i++) {
        const born = N.smootherstep(t0 + i * .05, t0 + .12 + i * .05, t), fade = 1 - N.smootherstep(t1 - .3, t1, t);
        if (born * fade <= 0) continue;
        const u = i / 3.4, x = SET[0] + 4 - 62 * Math.sin(Math.PI * u * .8), y = N.lerp(SET[1] - 60, SET[1] - 175, u);
        st.disc(x, y, 7 * born, '#fff1b8', { gain: 1.3, alpha: fade });
        st.glow(x, y, 24, k.sun, { alpha: .45 * born * fade });
      }
      const pop = (t - t0) / .4;
      if (pop > 0 && pop < 1) st.ring(SET[0] + 4, SET[1] - 55, 30 + 60 * pop, 4 * (1 - pop), '#fff1b8', { alpha: .55 * (1 - pop), add: 1 });
    }

    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996, x = 120 + ((i * 487) % 1700) + 26 * Math.sin(t * .7 + a), y = 700 + ((i * 173) % 300) + 18 * Math.sin(t * .9 + a * 2);
      const on = .5 + .5 * Math.sin(t * 1.7 + a * 3);
      st.disc(x, y, 2.6, '#ffe9a0', { gain: 1.4, alpha: on });
      st.glow(x, y, 16, k.sun, { alpha: .3 * on });
    }
    st.sprite(this.bough, -30, -20, { sx: .82, sy: .82, blur: .8 });
    st.sprite(this.brush, 150, 1150, { depth: .86, blur: 1.4 });
    st.sprite(this.brush, 1790, 1160, { depth: .86, blur: 1.4, sx: -1 });
    return st.end({ exposure: 1.04 });
  }
}
