import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

import { first as R, tint } from './paint';
import { hit, lamp, globe, cross, onMap, balcony } from './link';
const k = R.c;
const edge: N.Pt = [991, 762];
const rim = [-0.042, 0.103] as const,
  other: N.Pt = [148, 0.088 * 148];
const top: N.Edge = { point: [-4 - 0.346 * 69, -69 - 0.088 * 4], normal: [0.088, -1] };
const A: N.Pt = [438, 835],
  B: N.Pt = [1019, 773],
  C: N.Pt = [1568, 812];
export default class Plans extends Scene {
  st = new N.Stage(this.ctx, R);
  fore = new N.Squirrel({ ...N.CAST.amber, darkTip: true, head: 0.936, plume: 0.937 }, { height: 726 });
  child = new N.Squirrel(
    { ...N.CAST.coral, darkTip: true, tuft: false, plume: 0.816, head: 0.993, slim: 1.059 },
    { height: 557 }
  );
  planner = new N.Squirrel({ ...N.CAST.tan, darkTip: true, head: 0.972, plume: 0.895 }, { height: 558 });
  coast = new N.Vista(R, { horizon: 301, res: 0.853, seed: 63, waterHeight: 447, centre: 967 });
  terrain = N.bakeAt(
    2140,
    820,
    110,
    284,
    (c) => {
      c.save();
      c.transform(1, 0.036, 0, 1, 0, -27);
      N.paintFloor(c, R, 0, { horizon: -322, seed: 53 });
      c.fillStyle = N.css(k.metalLit, 0.12);
      c.fillRect(-110, 0, 2140, 540);
      c.save();
      c.beginPath();
      c.rect(-110, 0, 2140, 510);
      c.clip();
      for (const [x, w, h] of [
        [-6, 78, 497],
        [66, 22, 265],
        [103, 45, 440],
        [229, 14, 260],
        [351, 31, 469],
        [364, 70, 513],
        [1448, 85, 339],
        [1557, 32, 400],
        [1684, 56, 442],
        [1813, 58, 466],
        [1874, 17, 364],
        [1935, 71, 389],
      ]) {
        N.gleam(c, x, 0, w, h, x % 2 || x < 88 ? k.lampLight : k.holo, {
          alpha: 0.51 + 0.092 * Math.cos(x),
          seed: x,
          drift: (x - 960) * 0.012,
        });
      }
      N.pool(c, 980, 255, 716, 202, k.ink, 0.93);
      c.restore();
      c.restore();
      c.save();
      c.translate(-110, -31);
      N.paintRail(c, R, 2140, 246, {
        drop: 77,
        panes: 7,
        base: 69,
        light: k.metalLit,
        lamp: k.lampLight,
        sill: (g) => {
          for (const [x, w, h] of [
            [113, 271, 222],
            [266, 167, 91],
            [660, 301, 79],
            [860, 190, 68],
            [1331, 217, 83],
            [1782, 194, 167],
            [1891, 156, 97],
            [1991, 289, 179],
          ]) {
            g.save();
            g.translate(x, 6);
            N.paintSpray(g, R, w, h, { base: k.leafTeal, lit: k.plantLit, density: 9, seed: x, broad: w > 230 });
            g.restore();
          }
        },
      });
      c.restore();
    },
    { res: 0.756 }
  );
  balcony = N.bakeAt(
    730,
    990,
    366,
    951,
    (c) => {
      N.paintTerrace(c, R, 296, 719, { pitch: 0.162, floors: 3, seed: 113 });
      c.translate(0, 19);
      N.paintQuay(c, R, 711, 94, 381);
    },
    { res: 0.682 }
  );
  blade = N.bakeAt(
    884,
    435,
    442,
    431,
    (c) =>
      N.paintSpray(c, R, 739, 393, {
        base: k.leafTeal,
        lit: k.plantLit,
        seed: 480,
        broad: true,
        light: [0.46, -0.5],
        density: 10,
      }),
    { res: 0.457, defocus: 3.4 }
  );
  tablet = N.bakeAt(
    239,
    186,
    47,
    94,
    (c) => {
      c.transform(1, 0.088, 0.346, 1, 0, 0);
      c.translate(-4, -69);
      N.paintGlass(
        c,
        R,
        154,
        138,
        (z) => {
          z.fillStyle = N.css(k.slot, 0.43);
          z.fillRect(0, 0, 154, 138);
          N.paintReadout(z, R, 154, 138, { diagram: 'network', light: k.paper, focus: true });
        },
        { tint: k.slot, light: k.holo }
      );
    },
    { res: 1.31 }
  );
  table = new N.Diorama(R, {
    rx: 574,
    ry: 148,
    thickness: 158,
    res: 1.27,
    reflection: 72,
    light: N.mixs(k.holo, k.paper, 0.38),
    headroom: 152,
  });
  mast = this.table.point(...edge, 'west');
  // The moving point lands on a particular continent at hit, then
  // turns with it. Both the eyelines and the trail follow that point.
  lamps = Array.from(this.table.marks.keys(), (name) => this.table.point(...edge, name));
  signal = new N.Flight(
    N.Path.bezier({ x: this.mast[0], y: this.mast[1] }, { x: 716, y: 716 }, { x: 824, y: 850 }, onMap(globe, hit)),
    2.46,
    hit,
    { launch: 0.23, brake: 0.187, from: () => ({ x: this.mast[0], y: this.mast[1] }), to: (t) => onMap(globe, t) }
  );
  left = new N.Panel(R, 101, 86, { diagram: 'bars', tilt: 0.193, slant: 0.017, light: k.holo, tint: k.slot, frost: 0.37 });
  front = new N.Panel(R, 76, 100, {
    diagram: 'pie',
    tilt: 0.322,
    slant: 0.011,
    focus: true,
    light: k.holo,
    tint: k.slot,
    frost: 0.55,
  });
  override dispose() {
    this.st.dispose();
  }
  // Inspect the exact same poses between frames. The near arm of
  // the speaker swings in front of the other sleeve. Keep the hands
  // clear and both pairs of contact points still in their own frames.
  override init() {
    if (!this.ctx.params.rehearse) return;
    let previous: N.Joints[] = [];
    N.rehearse(0, 7, (t) => {
      previous = this.verify(this.action(t), previous);
    });
  }
  verify({ o, near, oj, small, held }: ReturnType<Plans['action']>, previous: N.Joints[] = []): N.Joints[] {
    const talk = this.fore.joints(...A, near, o);
    const seated = this.child.joints(...B, small, oj);
    const grip = this.planner.joints(...C, held.pose, held.opts);
    const poses = [talk, seated, grip];
    const parts = [
      this.fore.bounds(...A, near, o),
      this.child.bounds(...B, small, oj),
      this.planner.bounds(...C, held.pose, held.opts),
    ];
    for (const [i, j] of poses.entries()) {
      const problems = [...N.checkArms(j, previous[i]), ...N.checkHands(parts[i]!)];
      if (problems.length) throw Error(i + ' ' + problems.join(', '));
    }
    const contact = (p: N.Pt, q: N.Pt) => {
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.001) throw Error('slip');
    };
    const edgeUp = held.prop.edge(top.point, top.normal);
    if (this.planner.faceGap(...C, held.pose, edgeUp, held.opts) < 4) throw Error('tablet too high');
    contact(grip.grip, held.prop.pivot);
    contact(grip.gripF, held.prop.point(other));
    contact(seated.tip, this.table.rim(...edge, rim[0]));
    contact(seated.tipF, this.table.rim(...edge, rim[1]));
    return poses;
  }
  // Pose and contact are pure functions of scene time. Rehearsal runs the same code.
  action(t: number) {
    const point = N.sweep((t - 0.75) / 0.98, 0.398) * (1 - N.sweep((t - 3.27) / 0.886, 0.425));
    const rise = N.sweep((t - 2.24) / 1.176, 0.39);
    const focus = N.projectionAt(R, ...lamp, { open: rise });
    const p = this.signal.point(t);
    const heat = N.window01(t, 1.603, 4.69, 0.392, 0.42);
    const look = N.sweep((t - 0.376) / 0.567),
      light = N.sweep((t - 1.12) / 0.89);
    // The wave that lights the room reaches the child first.
    const reaction = (place: N.Pt) =>
      N.wave(t, hit, focus, { x: place[0], y: place[1] - 137 }, { speed: 1490, attack: 0.164, decay: 0.567 }).flash;
    const ping = reaction(B),
      answer = reaction(C),
      nod = reaction(A);
    const sources = [focus, { ...p, r: 326, color: k.sun, k: heat }];
    const target: N.Pt = [this.mast[0], this.mast[1] + 12];
    const o: N.SqDrawOpts = { view: 'front', scale: 1.25, sources };
    const a = N.alive(
      {
        ...N.POSE.stand,
        turn: 1,
        yaw: 0.021 + 0.025 * point - 0.034 * nod,
        head: -0.094 + 0.155 * point - 0.059 * nod,
        lean: 0.093 + 0.184 * point,
        sy: 1.104 + 0.019 * nod,
        tail: 0.038 + 0.038 * point,
        tailLift: 31 + 11 * point,
        tailCurl: 1.087 - 0.056 * point,
        armF: { ...N.POSE.stand.armF, across: true, slide: [point * -9, point * 12] },
        armN: {
          ...N.POSE.stand.armN,
          sh: -0.242,
          el: 0.61,
          rot: -0.372,
          idle: 0.921,
          ab: 0.248,
          relax: 0.988,
          curl: 0.785,
        },
      },
      t,
      41
    );
    const watched = this.fore.watch(
      ...A,
      N.lerp(964, p.x, look),
      N.lerp(471, p.y, look),
      o,
      N.express(a, 'smile', 0.67 * nod)
    );
    const near = this.fore.indicate(...A, ...target, o, watched, point, {
      stretch: 1.615,
      extent: 0.986,
      maxDrop: 0.472,
      arm: 'F',
    });
    const oj: N.SqDrawOpts = { view: 'front', face: -1, scale: 0.842, sources };
    const child = N.express(
      N.express(N.POSE.stand, 'surprised', 0.54 * N.sweep((t - 1.06) / 0.66)),
      'eager',
      0.92 * N.sweep((t - 2.672) / 0.61)
    );
    const b = N.alive(
      {
        ...child,
        tailCurl: 1.058,
        tailLift: 19,
        tail: 0.171,
        turn: 0.926 - 0.22 * rise,
        yaw: -0.096 - 0.058 * rise + 0.066 * (1 - look) - 0.243 * N.sweep((t - 2.619) / 1.385),
        head: -0.294 + 0.49 * look + 0.061 * rise - 0.139 * ping,
        sy: 1 + 0.034 * ping,
        ears: 0.39 + 0.44 * ping,
        reachK: 0.947,
        reachKF: 0.952,
        armN: { ...N.POSE.stand.armN, across: true, curl: 0.92 },
        armF: { ...N.POSE.stand.armF, across: true, curl: 0.96 },
      },
      t,
      39
    );
    const eyes = this.child.watch(...B, N.lerp(518, p.x, look), N.lerp(381, p.y, look), oj, b);
    const small = N.pin(
      this.child,
      B,
      N.pin(this.child, B, eyes, this.table.rim(...edge, rim[0]), oj, { normal: [0, -1], pad: true }),
      this.table.rim(...edge, rim[1]),
      oj,
      { joint: 'tipF', normal: [0, -1], pad: true }
    );
    const oc: N.SqDrawOpts = { view: 'front', face: -1, scale: 1.031, sources };
    const c = N.alive(
      {
        ...N.POSE.stand,
        turn: 1,
        yaw: 0.068 * light - 0.066 * answer,
        head: 0.226 - 0.162 * light - 0.054 * answer,
        nod: 0.158 - 0.068 * light - 0.098 * answer,
        sy: 1.026 + 0.016 * answer,
        tail: 0.159 - 0.049 * light,
        tailLift: 28,
        tailCurl: 0.999,
        lean: 0.082,
        reachK: 1.353,
        reachKF: 1.157,
      },
      t,
      13
    );
    const pivot: N.Pt = [
      1348 + 5 * Math.sin(0.836 * t) - 5 * light - 3 * answer,
      633 + 8 * Math.cos(1.99 * t) - 13 * light - 10 * answer,
    ];
    const ang = -0.054 * Math.cos(1.4 * t) - 0.06 + 0.086 * answer;
    const gaze = this.planner.watch(
      ...C,
      N.lerp(pivot[0] + 82, p.x, light),
      N.lerp(pivot[1], p.y, light),
      oc,
      N.express(c, 'surprised', 0.74 * answer)
    );
    const held = N.grasp(this.planner, C, gaze, this.tablet, pivot, oc, { angle: ang, other, chin: top });
    return { o, near, oj, small, held, rise };
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt;
    st.cam = f.tout ? N.matchCam(globe, cross(t, f.tout)) : balcony(t);
    st.begin(out);
    this.coast.draw(st, t, { blur: 0.029 });
    st.sprite(this.balcony, -84, 588, { depth: 1.61, haze: 0.01 });
    st.sprite(this.balcony, 2048, 625, { depth: 1.6, scale: 0.89, haze: 0.05 });
    st.sprite(this.terrain, 0, 692);
    st.glow(287, 832, 318, k.windowWarm, { ry: 200, alpha: 0.34 });
    st.glow(1516, 476, 551, k.metalLit, { ry: 435, alpha: 0.14 });
    const { o, near, oj, small, held, rise } = this.action(t);
    const now = this.fore.drawBehind(st, ...A, near, o, 'elbow', 'F');
    this.planner.draw(st, ...C, held.pose, held.opts);
    const hands = this.child.drawBehind(st, ...B, small, oj, 'wrist');
    st.reflect(...A, 382, 194, { alpha: 0.39, stretch: 0.79 });
    st.reflect(...C, 485, 222, { alpha: 0.45, stretch: 0.73 });
    const dim = N.window01(t, 1.259, 4.389, 0.658, 0.653);
    this.table.draw(st, ...edge, { sources: o.sources, tint: N.mixs(tint.daylight, tint.dim, dim) });
    hands();
    now();
    this.left.draw(st, 775, 568, t, { power: 0.72 });
    this.front.draw(st, 630, 752, t);
    N.drawProjection(st, R, ...lamp, t, { open: rise });
    if (t > hit && t < hit + 1.46) {
      for (const [x, y] of this.lamps) {
        const a = N.wave(t, hit, globe, { x, y }, { speed: 1490, attack: 0.11, decay: 0.44 }).flash;
        if (a > 0) {
          st.glow(x, y, 37, k.sun, { alpha: 0.6 * a });
          st.sparkle(x, y, 13, k.paper, { alpha: a, gain: 2 });
        }
      }
    }
    // The mast comes on under the fingertip, holds, then sends.
    const ignition = N.sweep((t - 1.59) / 0.464);
    const r = ignition * N.lerp(19, 10.9, N.smootherstep(hit - 0.28, hit + 0.68, t));
    N.drawSignal(st, R, this.signal, t, { r, alpha: ignition, trail: 0.286 });
    st.sprite(this.blade, 36, 1152, { depth: 0.74, sy: 0.885, rot: 0.179 });
    st.sprite(this.blade, 1843, 1155, { depth: 0.74, sx: -0.715, sy: 0.792, rot: -0.232 });
    return st.end();
  }
}
