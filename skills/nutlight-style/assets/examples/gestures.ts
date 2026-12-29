// An acting sheet. The floor under each actor is [0,0] in its own panel.
// The same local points drive drawing and contact checks, at any camera scale.
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

const R = N.rig('city'),
  k = R.c,
  foot: N.Pt = [0, 0],
  stand = N.POSE.stand;
const front: N.SqDrawOpts = { view: 'front' },
  side: N.SqDrawOpts = { view: 'side' };

// Six rooms of one house at night, cut open. Each fits what its squirrel does. What they hold stands to the sides and
// keeps to deep tones, so a pose reads before the room does. The origin is at the middle of the ceiling.
const floor = 438;
function stars(c: N.C2, n: number, seed: number, low: number) {
  const rnd = N.mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const r = 0.7 + 1.7 * rnd() ** 4;
    c.fillStyle = N.css(rnd() < 0.24 ? k.windowWarm : k.paper, 0.3 + 0.6 * rnd());
    c.fill(N.ell(-314 + 628 * rnd(), low * rnd(), r, r));
  }
}
function pendant(c: N.C2, x: number, y: number, s: number) {
  c.fillStyle = k.structDeep;
  c.fillRect(x - 1.5, 0, 3, y);
  c.save();
  c.translate(x, y);
  N.pool(c, 0, 90 * s, 190 * s, 210 * s, k.warmLight, 0.34);
  N.paintPendant(c, R, s);
  c.restore();
}
const rooms: ((c: N.C2) => void)[] = [
  // The library.
  (c) =>
    N.paintCabinet(c, R, [-322, 14, 644, floor - 14], {
      rows: 4,
      cols: 3,
      lamp: N.mixs(k.warmLight, k.lampLight, 0.4),
      fill(g, { w, h, row, col }) {
        g.translate(-w / 2, 0);
        N.paintBookRow(g, R, w, 0.9 * h, 5 + 10 * row + col);
      },
    }),
  // A window on the hills.
  (c) => {
    c.fillStyle = N.lgrad(c, 0, 0, 0, 340, [
      [0, k.skyTop],
      [0.6, k.skyMid],
      [1, N.mixs(k.skyMid, k.holo, 0.42)],
    ]);
    c.fillRect(-314, 0, 628, floor);
    stars(c, 90, 4, 260);
    N.pool(c, -84, 82, 170, 170, k.moonGlow, 0.62);
    c.fillStyle = k.moon;
    c.fill(N.ell(-84, 82, 27, 27));
    for (const [y, tall, seed, tone] of [
      [206, 150, 5, 0.5],
      [276, 120, 9, 0.16],
    ] as const) {
      c.save();
      c.translate(-314, y);
      const base = N.mixs(k.hill, k.skyMid, tone);
      N.paintRidge(c, 628, tall, R, { seed, sun: 0.36, base, lit: N.mixs(base, k.moon, 0.42), forest: tone < 0.3 ? 17 : 0 });
      c.restore();
    }
    N.paintArchWall(c, R, { x: -314, y: 0, w: 628, h: floor, ox0: -262, ox1: 262, spring: 280, obottom: 382, panes: [5, 1], slots: 0, seed: 3 });
    for (const [x, s, seed] of [[232, 0.7, 5], [-238, 0.62, 9]] as const) {
      c.save();
      c.translate(x, 388);
      N.paintPottedPlant(c, R, s, seed);
      c.restore();
    }
  },
  // The orrery: brass rings and their planets.
  (c) => {
    c.fillStyle = N.rgrad(c, 0, 200, 430, [
      [0, N.mixs(k.struct, k.skyMid, 0.5)],
      [1, k.structDeep],
    ]);
    c.fillRect(-314, 0, 628, floor);
    stars(c, 120, 12, floor);
    c.save();
    c.translate(0, 214);
    c.rotate(-0.24);
    N.pool(c, 0, 0, 230, 160, k.warmLight, 0.36);
    const ring = (r: number, wide: number, a: number) => {
      c.strokeStyle = N.lgrad(c, -r, 0, r, 0, [
        [0, k.wood],
        [0.3, k.windowWarm],
        [0.62, N.mixs(k.wood, k.windowWarm, 0.3)],
        [1, k.lampLight],
      ]);
      c.globalAlpha = a;
      c.lineWidth = wide;
      c.stroke(N.ell(0, 0, r, 0.37 * r));
      c.globalAlpha = 1;
    };
    for (const [r, wide] of [[168, 3], [226, 4], [292, 6]] as const) ring(r, wide, 0.86);
    ring(300, 1.4, 0.6);
    for (const [r, a, size, tone] of [[168, 2.72, 13, k.packet], [226, 0.36, 19, k.holo], [292, 3.5, 25, k.rug], [292, 5.62, 15, k.slot]] as const) {
      const x = r * Math.cos(a), y = 0.37 * r * Math.sin(a);
      N.pool(c, x, y, 2.2 * size, 2.2 * size, tone, 0.3);
      c.fillStyle = N.rgrad(c, x + size * 0.36, y - size * 0.4, size * 1.5, [
        [0, N.mixs(tone, k.paper, 0.6)],
        [0.45, tone],
        [1, k.structDeep],
      ]);
      c.fill(N.ell(x, y, size, size));
    }
    c.restore();
  },
  // The machines.
  (c) => {
    N.paintRackWall(c, R, { x: -322, y: 10, w: 644, h: floor - 10, cols: 7, rows: 4, warm: 0.3, seed: 9 });
    N.pool(c, 0, 220, 250, 300, k.structDeep, 0.5);
  },
  // A window over the Earth's edge.
  (c) => {
    c.fillStyle = N.lgrad(c, 0, 0, 0, floor, [
      [0, k.structDeep],
      [1, k.skyTop],
    ]);
    c.fillRect(-314, 0, 628, floor);
    stars(c, 130, 21, 260);
    const x = 90, y = 990, r = 800;
    c.fillStyle = N.rgrad(c, x, y, r + 90, [
      [0.88, N.css(k.holo, 0.95)],
      [0.905, N.css(k.skyMid, 0.8)],
      [1, N.css(k.skyMid, 0)],
    ]);
    c.fillRect(-314, 0, 628, floor);
    c.fillStyle = N.rgrad(c, x, y, r, [
      [0.7, k.skyTop],
      [0.93, N.mixs(k.skyMid, k.holo, 0.24)],
      [0.985, N.mixs(k.holo, k.skyMid, 0.3)],
      [1, N.mixs(k.holo, k.paper, 0.6)],
    ]);
    c.fill(N.ell(x, y, r, r));
    c.save();
    c.clip(N.ell(x, y, r, r));
    const rnd = N.mulberry32(6), cloud = new Path2D();
    for (let i = 0; i < 60; i++) {
      const a = -Math.PI / 2 + 0.92 * (rnd() - 0.5), d = r - 26 - 190 * rnd(), w = 14 + 60 * rnd(), px = x + d * Math.cos(a), py = y + d * Math.sin(a);
      cloud.moveTo(px + w, py);
      cloud.ellipse(px, py, w, 2 + 4.5 * rnd(), a + Math.PI / 2, 0, N.TAU);
    }
    c.fillStyle = N.css(k.paper, 0.4);
    c.fill(cloud);
    c.restore();
    // The frame of the window leans out over it.
    for (const s of [-1, 1]) {
      const bar = new Path2D();
      bar.moveTo(s * 206, 0);
      bar.lineTo(s * 226, 0);
      bar.lineTo(s * 292, floor);
      bar.lineTo(s * 264, floor);
      bar.closePath();
      N.relief(c, R, bar, [Math.min(s * 206, s * 292), 0, 86, floor], k.metal, { edge: 4, gloss: 0.4 });
    }
    N.enamel(c, R, [-330, floor - 34, 660, 60], k.metal, { trim: k.slot, radius: 4 });
  },
  // The ready room: warm boards, a shelf and a lamp.
  (c) => {
    c.fillStyle = N.lgrad(c, -314, 0, 314, 0, [
      [0, k.wall],
      [0.62, k.wallLit],
      [1, N.mixs(k.wallLit, k.lampLight, 0.18)],
    ]);
    c.fillRect(-314, 0, 628, floor);
    c.fillStyle = N.css(k.wallShade, 0.42);
    for (let i = -4; i <= 4; i++) c.fillRect(i * 74 - 1.5, 0, 3, floor);
    c.fillStyle = N.lgrad(c, 0, 0, 0, floor, [
      [0, N.css(k.wallShade, 0.62)],
      [0.4, N.css(k.wallShade, 0)],
      [0.72, N.css(k.wallShade, 0.1)],
      [1, N.css(k.wallShade, 0.66)],
    ]);
    c.fillRect(-314, 0, 628, floor);
    for (const [x, y, wide, things] of [
      [-226, 176, 170, ['globe', 'sand']],
      [226, 206, 178, ['picture', 'vase']],
      [-226, 330, 170, ['plant', 'clock']],
      [226, 350, 178, ['acorns', 'plant']],
    ] as const) {
      N.paintSlabEdge(c, R, x - wide / 2, x + wide / 2, y, 12, { col: k.wood });
      things.forEach((what, i) => {
        c.save();
        c.translate(x + (i ? 1 : -1) * wide * 0.24, y);
        N.paintKeepsake(c, R, what, 88 - 14 * i, 3 + i);
        c.restore();
      });
    }
    pendant(c, 176, 52, 0.9);
  },
];

export default class Gestures extends Scene {
  st = new N.Stage(this.ctx, R);
  amber = new N.Squirrel(N.CAST.amber, { height: 460 });
  coral = new N.Squirrel({ ...N.CAST.coral, gear: { glasses: true } }, { height: 460 });
  scout = new N.Squirrel(N.CAST.golden, { height: 460 });
  worker = new N.Squirrel(N.CAST.tan, { height: 460 });
  reader = new N.Squirrel(N.CAST.chestnut, { height: 460 });
  pilot = new N.Squirrel({ ...N.CAST.grey, gear: { suit: true } }, { height: 460 });

  tablet = N.bakeAt(198, 138, 30, 69, (c) => {
    N.enamel(c, R, [-11, -55, 159, 110], k.metal, { trim: k.windowWarm, radius: 16 });
    c.translate(9, -38);
    N.paintReadout(c, R, 119, 76, { diagram: 'bars' });
  });
  rail = N.bakeAt(112, 370, 32, 354, (c) => {
    N.enamel(c, R, [0, -332, 57, 332], k.metal, { trim: k.metalLit, radius: 9 });
    c.fillStyle = k.ink;
    c.fill(N.rr(17, -314, 23, 286, 7));
    c.fillStyle = k.slot;
    c.fillRect(26, -314, 4, 286);
    c.translate(28, -8);
    N.paintPlatform(c, R, 38, 7, 11);
  });
  button = N.bakeAt(88, 124, 6, 62, (c) => {
    N.enamel(c, R, [0, -50, 66, 100], k.metal, { trim: k.windowWarm, radius: 12 });
  });

  // Top left. A free swing from a tight curl to a pointing finger, his eyes along it. Then he turns to us with an open
  // hand: a second reach has something new to say.
  extend(t: number) {
    const [sh, el, pointN, turn] = [0, 1, 2, 3].map((i) =>
      N.smoothKeys(t, ([
        [0, -0.07, 1.89, 0.28, 0.9],
        [0.86, -0.71, 2.63, 0, 0.5],
        [1.92, 1.58, 0, 1, 0.35],
        [2.63, 1.58, 0, 1, 0.35],
        [3.62, -0.2, 2.2, 0, 1.1],
        [4.5, 0.86, 0.8, 0, 1.6],
        [5.24, 0.92, 0.72, 0, 1.55],
        [6, -0.07, 1.89, 0.28, 0.9],
      ] as const).map((key) => [key[0], key[i + 1]!]))
    ) as [number, number, number, number];
    const told = N.window01(t, 3.7, 5.9, 0.6, 0.6);
    const pose = { ...stand, turn, armN: { sh, el }, pointN, head: 0.05 * (told - pointN) };
    return N.alive(N.express(N.express(pose, 'smile', 0.7 * pointN), 'eager', 0.85 * told), t, 4, 1, [0.62, 3.2]);
  }

  // Top centre. The wrist follows the elbow. The other hand answers.
  wave(t: number) {
    const pose = N.alive(N.express(stand, 'eager', 0.61), t, 7, 1, [2.71, 5.47]);
    return N.wavePaw(N.wavePaw(pose, t, 0.25), t, 3.05, 'F');
  }

  // Top right. Point across the chest at a moving light. The gaze goes first.
  point(t: number) {
    const mark: N.Pt = [279, -203 - 135 * Math.cos(1.86 * t)];
    const u = N.window01(t, 0.4, 5.84, 0.8, 0.94);
    const rest = N.alive({ ...stand, turn: 0.95, armF: { ...stand.armF, across: true } }, t, 6);
    const pose = this.scout.watch(...foot, ...mark, front, rest, N.window01(t, 0.07, 6, 0.35, 0.39));
    return { mark, pose: this.scout.indicate(...foot, ...mark, front, pose, u, { arm: 'F', maxDrop: 0.28 }) };
  }

  // Bottom left. Push and follow a moving face, then lift clear and release.
  press(t: number) {
    const ready = N.window01(t, 0.21, 5.77, 0.73, 0.77);
    const hit = N.strike(t, 1.43, { lock: true, rest: 2.97 });
    const rise = N.window01(t, 1.83, 4.19, 0.98, 0.83);
    const x = 216 + 15 * hit.sink,
      y = -169 - 63 * rise;
    const solid = new N.Solid([x, y - 30], [245, y + 30]),
      edge = solid.surface([0, 0.5]);
    const p = N.alive({ ...stand, pointN: ready, head: 0.04 * ready - 0.22 * rise, lean: 0.08 * ready }, t, 12);
    const arm = N.pin(this.worker, foot, p, N.offsetEdge(edge, 36 * (1 - hit.press)), side, { weight: ready });
    return { solid, edge, hit, pose: this.worker.watch(...foot, ...edge.point, side, arm, ready) };
  }

  // Bottom centre. Grip the same tablet with both hands. It is held still to be read, and tilted once, to read it better.
  carry(t: number) {
    const near = N.window01(t, 2.35, 5.1, 0.72, 0.8), study = N.window01(t, 0.21, 5.83, 0.61, 0.93);
    const pivot: N.Pt = [-70 + 8 * near, -126 - 37 * N.window01(t, 0.61, 5.39, 0.82, 0.94) + 1.6 * Math.sin(1.3 * t)];
    const p = N.alive(N.express({ ...stand, head: 0.23 * study, turn: 0.3 + 0.16 * near, reachK: 1.1, reachKF: 1.205 }, 'smile', 0.8 * N.window01(t, 2.95, 5.7, 0.4, 0.6)), t, 9, 1, [2.42, 5.2]);
    // Watch can nod the head. Include the nod when clearing the chin.
    const draw: N.SqDrawOpts = { ...front, face: -1 };
    const card = new N.Attachment(pivot, -0.1 * study + 0.29 * near);
    const look = this.reader.watch(...foot, ...card.point([68, 0]), draw, p, study);
    return N.grasp(this.reader, foot, look, this.tablet, card, draw, { other: [137, 0], chin: { point: [68, -55] } });
  }

  // Bottom right. Cross one wrist above the other, then uncross in reverse.
  fold(t: number) {
    const u = N.clamp((t - 0.76) / 1.12) * N.clamp((5.48 - t) / 1.18);
    return N.alive(N.express({ ...stand, foldArms: u }, 'skeptical', u), t, 2, 1, [1.11, 3.18, 5.65]);
  }

  // Tails and ears follow through. Rehearse what will be drawn.
  acts = N.perform((t: number) => ({
    extend: this.extend(t),
    wave: this.wave(t),
    point: this.point(t),
    press: this.press(t),
    carry: this.carry(t),
    fold: this.fold(t),
  }));

  support = new N.Solid([245, -332], [311, 0]);

  override init() {
    if (!this.ctx.params.rehearse) return;
    N.rehearse(0, 6, (t, check) => {
      const acts = this.acts(t),
        { press: wall, carry } = acts;
      check(this.amber, acts.extend, { draw: side, clearForearms: true });
      check(this.coral, acts.wave, { draw: front, clearForearms: true });
      check(this.scout, acts.point.pose, { draw: front, clearForearms: true });
      check(this.worker, wall.pose, {
        draw: side,
        against: { button: wall.solid, rail: this.support },
        clearForearms: true,
        lock: { tip: wall.hit.press === 1 ? wall.edge : undefined },
      });
      check(this.reader, carry.pose, {
        draw: carry.opts,
        lock: { grip: carry.grip, gripF: carry.gripF },
        clearForearms: true,
      });
      const rim = carry.prop.edge([68, -55]);
      if (this.reader.faceGap(...foot, carry.pose, rim, carry.opts) < 4 - 1e-6) return 'tablet under chin';
      check(this.pilot, acts.fold, { draw: front, clearForearms: true, layeredHands: true });
    }, { stage: this.st });
  }

  cells = rooms.map((room, i) =>
    N.bakeAt(640, 540, 320, 0, (c) => {
      c.fillStyle = k.structDeep;
      c.fillRect(-320, 0, 640, 540);
      c.save();
      c.clip(N.rr(-314, 7, 628, 526, 24));
      c.save();
      room(c);
      c.restore();
      const warm = i === 5, sunk = [0.3, 0.1, 0.06, 0.3, 0.06, 0.1][i]!;
      // The room sinks back behind a pool of light. The boards run toward us.
      c.fillStyle = N.css(k.structDeep, sunk);
      c.fillRect(-320, 0, 640, floor);
      N.pool(c, 0, 280, 330, 300, warm ? k.lampLight : k.holo, warm ? 0.26 : 0.2);
      c.fillStyle = N.lgrad(c, 0, floor, 0, 540, warm ? [[0, k.woodDark], [1, k.wood]] : [[0, k.structDeep], [1, k.struct]]);
      c.fillRect(-320, floor, 640, 102);
      c.strokeStyle = N.css(k.structDeep, 0.5);
      c.lineWidth = 2;
      for (let j = -9; j <= 9; j++) {
        c.beginPath();
        c.moveTo(j * 42, floor);
        c.lineTo(j * 78, 540);
        c.stroke();
      }
      c.fillStyle = N.css(warm ? k.warmLight : k.slot, 0.5);
      c.fillRect(-320, floor - 2, 640, 2.4);
      c.translate(0, 491);
      N.paintPlatform(c, R, 301, 29, 14, { ring: 0.89, polish: 0.8, band: 0.016 });
      c.restore();
      c.strokeStyle = N.css(k.metalLit, 0.4);
      c.lineWidth = 2.4;
      c.stroke(N.rr(-314, 7, 628, 526, 24));
    })
  );
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const t = f.lt,
      st = this.st,
      acts = this.acts(t);
    st.begin(out);
    const panel = (i: number, shift: number, z: number, draw: () => void) => {
      const x = 320 + 640 * (i % 3),
        y = i < 3 ? 0 : 540;
      st.sprite(this.cells[i]!, x, y);
      st.withCam(N.cam((960 - x - shift) / z, (540 - y - 491) / z, z), draw);
    };
    panel(0, 52, 0.81, () => this.amber.draw(st, ...foot, acts.extend, side));
    panel(1, 44, 0.82, () => this.coral.draw(st, ...foot, acts.wave, front));
    panel(2, 42, 0.76, () => {
      const { mark, pose } = acts.point;
      st.glow(...mark, 68, k.windowWarm, { alpha: 0.48 });
      st.ring(...mark, 22, 3, k.windowWarm);
      st.sparkle(...mark, 15, k.windowWarm, { gain: 1.7 });
      this.scout.drawBehind(st, ...foot, pose, front, 'elbow', 'F')();
    });
    panel(3, 36, 0.787, () => {
      const { edge, hit, pose } = acts.press,
        [x, y] = edge.point;
      st.sprite(this.rail, 249, 0);
      st.rect((245 + x) / 2, y, 245 - x, 60, k.windowWarm, { r: 2, gain: 0.64 + hit.glow });
      st.rect(x + 2, y, 4, 58, k.windowWarm, { gain: 0.94 + hit.glow, r: 1 });
      st.sprite(this.button, 245, y);
      st.disc(278, y, 16, k.windowWarm, { gain: 0.3 + hit.glow });
      st.glow(278, y, 66, k.windowWarm, { alpha: hit.glow });
      st.glow(x, y, 28, k.windowWarm, { alpha: hit.glow });
      this.worker.draw(st, ...foot, pose, { ...side, sources: [{ x, y, r: 122, k: hit.glow, color: k.windowWarm }] });
    });
    panel(4, -77, 0.815, () => {
      const { pose, opts } = acts.carry;
      this.reader.draw(st, ...foot, pose, opts);
    });
    panel(5, 70, 0.806, () => this.pilot.draw(st, ...foot, acts.fold, front));
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
