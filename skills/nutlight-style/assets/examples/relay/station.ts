import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

import { Cart, chassis, wake } from './rover';
import { R, bridge, counter, camp, dish, poles } from './camp';
import { reading, arrive, receiver, moon } from './link';
const k = R.c,
  lamp: [number, number, number] = [reading.x, reading.y + reading.r * 1.52, reading.r];
const A: N.Pt = [494, 876],
  B: N.Pt = [1485, 913];
const mark = receiver(reading),
  start = 2.76,
  hit = 3.53;
const key = { x: 808, y: 751 };
const edge: N.Edge = { point: [key.x, key.y], normal: [0.039, -1] };
const strike = (t: number) => N.strike(t, 4.098, { travel: 0.474, rest: 0.357, lift: 0.593, lock: true });
const surface = (t: number) => N.offsetEdge(edge, -12 * strike(t).sink);
const restKey: N.Pt = [674, 741],
  soles: [N.Pt, N.Pt] = [
    [68, -4.15],
    [-64, 3.9],
  ];
const dishAt = { x: 1658, y: 320 };
const listenAt = (t: number) => N.sweep((t - 4.28) / 1.02);
const angle = (t: number) => 0.45 - 0.916 * listenAt(t);
const feed = (t: number) => ({ x: dishAt.x + 103 * Math.sin(angle(t)), y: dishAt.y - 103 * Math.cos(angle(t)) });
const lampAt = (t: number) => {
  const q = chassis(t).beacon;
  return { x: q[0], y: q[1] };
};
const keyDown = (t: number) => {
  const [x, y] = surface(t).point;
  return { x, y };
};
export default class Station extends Scene {
  override handlesTransition = true;
  st = new N.Stage(this.ctx, R);
  sky = new N.StarField({ seed: 112, x: -190, y: -90, w: 2240, h: 572, n: 853, bright: 1, size: [0.32, 1.59] });
  land = camp();
  room = bridge();
  desk = counter();
  dish = dish();
  chair = N.bakeAt(507, 577, 254, 552, (c) => {
    c.transform(1, 0.068, 0.227, 1, 0, 0);
    N.paintHighChair(
      c,
      N.relight('moonbase', { palette: { chair: '#303767', chairLit: '#867FD9', structDeep: '#181C3B' } })
    );
  });
  operator = new N.Squirrel(
    { ...N.CAST.amber, darkTip: 'coil', plume: 0.963, head: 0.982, creamCheeks: 0.98, gear: { suit: true } },
    { height: 715 }
  );
  child = new N.Squirrel(
    { ...N.CAST.coral, tuft: false, plume: 1.047, head: 1.135, slim: 0.794, creamCheeks: 1, gear: { suit: true } },
    { height: 493 }
  );
  rest: N.ArmAngles = { sh: 0.392, rot: -0.662, el: 1.85, curl: 0.75, ab: 0.295, slide: [-19, -29] };
  openN = this.child.gesture('N', N.POSE.stand.armN, { sh: 1.924, el: 0.803, rot: 0.752, ab: 0.732, curl: 0.61 });
  openF = this.child.gesture('F', this.rest, { sh: 1.61, el: 0.851, rot: 0.928, ab: 0.711, curl: 0.48, slide: [-4, -14] });
  signal = new N.Flight(N.Path.bezier(mark, { x: 1147, y: 842 }, { x: 925, y: 650 }, key), start, hit, {
    launch: 0.19,
    brake: 0.246,
    from: () => mark,
  });
  rover = new Cart();
  tracks = [
    new N.Orbit({ radius: 1.54, tilt: 0.408, roll: -0.136, phase: 2.658, rate: 0.578, marks: 2, light: '#8CEFFF' }),
    new N.Orbit({ radius: 1.313, tilt: 0.726, roll: 1.03, phase: 1.31, rate: -0.718, marks: 1 }),
  ];
  burst = new N.Flight(N.Path.bezier(keyDown(4.29), { x: 1005, y: 550 }, { x: 1432, y: 671 }, feed(5.263)), 4.29, 5.263, {
    from: keyDown,
    to: feed,
    launch: 0.132,
    brake: 0.243,
  });
  link = new N.Flight(N.Path.bezier(feed(5.342), { x: 1696, y: 193 }, { x: 1740, y: 229 }, lampAt(wake)), 5.342, wake, {
    from: feed,
    to: lampAt,
    launch: 0.085,
    brake: 0.1,
  });
  override dispose() {
    this.st.dispose();
  }
  override init() {
    if (!this.ctx.params.rehearse) return;
    let previous: N.Joints[] = [];
    N.rehearse(0, 8.81, (t) => {
      const { A, B, near, small, o, oj, pad, touch, tap } = this.action(t);
      const joints = [this.operator.joints(...A, near, o), this.child.joints(...B, small, oj)];
      const parts = [this.operator.bounds(...A, near, o), this.child.bounds(...B, small, oj)];
      for (const [i, j] of joints.entries()) {
        const e = [...N.checkArms(j, previous[i]), ...N.checkHands(parts[i]!)];
        if (e.length) throw Error(i + ' ' + e.join(', '));
      }
      const lock = (a: N.Pt, b: N.Pt) => {
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.001) throw Error('contact moved');
      };
      lock(joints[0]!.tip, touch.point);
      const hold = strike(t).press === 1;
      if (hold) lock(joints[0]!.tip, pad.point);
      if ((joints[0]!.tip[0] - pad.point[0]) * 0.039 < joints[0]!.tip[1] - pad.point[1] - 0.001)
        throw Error('hand through key');
      lock(joints[0]!.tipF, restKey);
      if (tap === 1) lock(joints[1]!.tip, [mark.x, mark.y]);
      for (const [i, foot] of [joints[1]!.soleN, joints[1]!.soleF].entries()) {
        const [x, y] = soles[i]!;
        lock(foot, [B[0] - oj.scale! * x, B[1] + oj.scale! * y]);
      }
      previous = joints;
    });
  }
  action(t: number) {
    const p = this.signal.point(t);
    const alive = N.sweep((t - 0.647) / 0.881),
      rest = N.sweep((t - 2.838) / 0.892);
    const hitKey = strike(t);
    const press = hitKey.sink;
    const windup = N.window01(t, 3.316, 4.072, 0.372, 0.314);
    const listen = listenAt(t);
    const look = t < hit ? p : t < 5.31 ? this.burst.point(t) : this.link.point(t);
    const light = N.projectionAt(R, ...lamp),
      sources = [light, { x: p.x, y: p.y, r: 191, k: rest, color: k.windowWarm }];
    const o: N.SqDrawOpts = { scale: 1.186, view: 'back', sources };
    const a = N.alive(
      {
        ...N.POSE.sitType,
        lean: 0.239 + 0.038 * rest + 0.051 * press - 0.027 * windup - 0.023 * listen,
        head: -0.205 + 0.086 * rest + 0.115 * press - 0.053 * windup - 0.233 * listen,
        turn: 0.915 - 0.521 * listen,
        tail: -0.159 + 0.036 * press,
        tailCurl: 0.962,
        tailBend: -0.023,
        tailLift: 0,
        sy: 1.009,
        reachK: 1.406,
        reachKF: 1.122,
      },
      t,
      77,
      0.733
    );
    const nod = N.sweep((t - 7.44) / 0.684) - N.sweep((t - 8.18) / 0.521) * 0.43;
    const accept = N.sweep((t - 7.21) / 0.741);
    const op = this.operator.watch(
      ...A,
      N.lerp(look.x, B[0], accept),
      N.lerp(look.y, B[1] - 283, accept),
      o,
      N.express({ ...a, turn: a.turn + 0.681 * accept, head: a.head + 0.246 * nod }, 'smile', 0.72 * listen)
    );
    const pad = surface(t);
    const hover = 1 - hitKey.press;
    const touch = N.offsetEdge(pad, hover * (56 + 24 * windup), -hover * (22 + 11 * windup));
    // Let the wrist unfold above the key. It squares up as it lands.
    touch.normal = [0.039 - 0.59 * hover, -1];
    const fore = N.pin(this.operator, A, op, touch, o, { pad: true });
    const near = N.pin(this.operator, A, fore, restKey, o, { joint: 'tipF', normal: [0.039, -1], pad: true });
    const oj: N.SqDrawOpts = { scale: 0.787, view: 'front', face: -1, sources };
    // Make room at the chest for the return of the pointing hand.
    const curl = N.window01(t, 0.897, 3.657, 0.496, 0.54);
    const b = N.alive(
      {
        ...N.POSE.stand,
        lift: 44,
        grade: -0.061,
        frontSoles: soles,
        lean: 0.076 - 0.116 * listen,
        head: -0.273 + 0.306 * alive - 0.195 * rest - 0.114 * listen,
        turn: 1,
        yaw: 0.061 + 0.024 * alive - 0.141 * listen,
        tail: -0.039,
        tailLift: 17,
        tailCurl: 0.939,
        sy: 1.036,
        armF: N.lerpArm(this.rest, { ...this.rest, sh: 0.629, rot: -1.185, el: 2.104, ab: 0.152 }, curl),
      },
      t,
      36
    );
    const happy = N.express(N.express(b, 'surprised', 0.6 * alive * (1 - rest)), 'eager', 0.59 * alive + 0.41 * listen);
    // Crouch, then open the arms a fraction apart as the rover brakes.
    const wind = N.window01(t, 7.241, 7.754, 0.297, 0.266);
    const wave = N.smootherstep(7.376, 8.153, t),
      echo = N.smootherstep(7.434, 8.336, t);
    const celebrate = { ...happy, armN: this.openN(wave), armF: echo > 0 ? this.openF(echo) : happy.armF };
    const eyes = this.child.watch(...B, look.x, look.y, oj, {
      ...celebrate,
      lift: 44 - 18 * wind + 6 * wave,
      sy: celebrate.sy - 0.036 * wind + 0.062 * wave - 0.031 * echo,
      turn: 1 - 0.369 * wave,
      eye: celebrate.eye * (1 - 0.971 * wind),
      mouth: celebrate.mouth + 0.56 * wave,
      tail: celebrate.tail + 0.083 * echo - 0.096 * wind,
      head: celebrate.head + 0.39 * wind - 0.134 * wave + 0.26 * echo,
    });
    const tap = alive * (1 - rest);
    const small = N.pin(
      this.child,
      B,
      {
        ...eyes,
        reachK: 1 + 0.473 * tap + 0.31 * wave,
        reachKF: 1 + 0.39 * echo,
        pointN: N.smootherstep(0.17, 0.856, tap),
      },
      [mark.x, mark.y],
      oj,
      { weight: tap }
    );
    return { A, B, o, near, oj, small, tap, pad, touch, rest };
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt,
      focus = arrive(f.tin);
    st.cam =
      f.tin < 1
        ? N.matchCam(reading, focus)
        : N.camKeys(t, [
            [1.21, N.cam()],
            [1.94, N.cam(967, 549, 1.022)],
            [2.97, N.cam(1210, 611, 1.255)],
            [4.07, N.cam(880, 634, 1.532)],
            [5.272, N.cam(1293, 413, 1.321)],
            [6.26, N.cam(1450, 342, 1.907)],
            [7.41, N.cam(1244, 377, 1.577)],
            [8.81, N.cam(942, 552, 1.034)],
          ]);
    st.begin(out);
    const { A, B, o, near, oj, small, pad, rest } = this.action(t);
    st.sky({ top: '#001435', bottom: '#114482' });
    this.sky.draw(st, t);
    st.planet(1487, 151, 107, {
      day: '#D1E6FF',
      night: '#14244A',
      atm: 0.064,
      warm: k.paper,
      atmosphere: '#75BFFF',
      light: [0.71, -0.53, 0.647],
      soft: 0.167,
      rimK: 1.7,
      glowK: 1.23,
      surface: {
        ocean: '#0B409A',
        land: '#37638E',
        land2: '#648987',
        cloud: '#EEF8FC',
        cloudShade: '#779CEF',
        clouds: 0.681,
        spin: 1.713 + t * 0.033,
        tilt: 0.181,
        roll: 0.14,
        level: 0.011,
      },
    });
    st.sprite(this.land.ground, 0, 0);
    st.sprite(this.dish, dishAt.x, dishAt.y, { anchor: [78 / 153, 118 / 147], rot: angle(t) });
    for (const [x, y] of poles) {
      const pulse = 0.648 + 0.352 * Math.cos(3 * t + 0.021 * x);
      st.glow(x, y, 13, '#FF2520', { gain: 1.1, alpha: pulse });
      st.disc(x, y, 2.87, '#FF634D', { gain: 2.4 });
    }
    this.rover.draw(st, t);
    st.sprite(this.land.stones, 208, 303);
    const sending = N.window01(t, 5.1, 6.19, 0.16, 0.39);
    st.glow(1402, 339, 184, k.windowWarm, { ry: 122, alpha: sending * 0.716, gain: 1.9 });
    st.sprite(this.room, 0, 0);
    st.glow(185, 101, 190, k.led, { alpha: 0.347 });
    st.glow(273, 561, 269, k.windowWarm, { alpha: 0.549 });
    st.glow(900, 656, 196, k.holo, { alpha: 0.119 });
    st.glow(1359, 835, 375, k.windowWarm, { alpha: 0.346 });
    st.disc(1552, 914, 152, k.ink, { ry: 18, alpha: 0.536, rot: 0.045, feather: 9 });
    st.contact(1184, 886, 473, 63, { alpha: 0.72 });
    // Leave the wrist outside the cap. Its centre sits six units
    // farther along the console than the contact itself.
    const [bx, by] = N.offsetEdge(edge, 0, 6).point;
    const [px, py] = N.offsetEdge(pad, 0, 6).point;
    st.rect(bx, by + 22, 76, 12, k.ink, { rot: 0.039, r: 3 });
    st.rect(bx, by + 19, 72, 5, k.metalLit, { rot: 0.039, r: 2 });
    st.rect(px, 0.5 * (by + 18 + py), 55, by + 18 - py, k.lampLight, { rot: 0.039 });
    st.rect(px, py + 4.5, 68, 9, k.ink, { rot: 0.039, r: 3 });
    st.rect(px, py + 3, 58, 6, k.windowWarm, { rot: 0.039, gain: 1.64, r: 2 });
    N.drawProjection(st, R, ...lamp, t, {
      orbits: this.tracks,
      draw: (x, y, r, layer) =>
        st.planet(x, y, r, {
          ...layer,
          day: '#79E7FF',
          day2: '#023ADB',
          night: '#004BCC',
          atmosphere: k.holo,
          warm: k.paper,
          seed: 58,
          craters: 1.361,
          light: [-0.36, -0.39, 0.51],
          bands: 0.221,
          atm: 0.087,
          glowK: 0.42,
          rimK: 1.61,
          rimFloor: 0.861,
          glowFloor: 0.34,
          soft: 0.39,
        }),
    });
    const r = N.lerp((13 * 0.64 * reading.r) / moon.r, 11, N.smootherstep(1.062, 2.583, t));
    N.drawSignal(st, R, this.signal, t, { r, alpha: 1 - N.smootherstep(hit, hit + 0.32, t) });
    st.glow(key.x, pad.point[1], 81, k.led, { ry: 29, alpha: rest * 0.62, gain: 1.26 });
    if (t < 5.47)
      N.drawSignal(st, R, this.burst, t, { r: 11.9, alpha: N.window01(t, hit, 5.47, 0.201, 0.236), pulse: 0.51 });
    if (t > 5.21 && t < 6.456)
      N.drawSignal(st, R, this.link, t, { r: 7.81, alpha: N.window01(t, 5.21, 6.456, 0.132, 0.544), trail: 0.118 });
    this.operator.draw(st, ...A, near, o);
    st.sprite(this.chair, 434, 1088, { scale: 1.025 });
    this.child.draw(st, ...B, small, oj);
    st.sprite(this.desk, 0, 910);
    N.worldUnder(st, f, {
      kind: 'match',
      focus,
      closing: true,
      postFrom: N.rig('space'),
      ring: { color: R.cl.holo, k: 1.14 },
      feather: 5,
    });
    return st.end();
  }
}
