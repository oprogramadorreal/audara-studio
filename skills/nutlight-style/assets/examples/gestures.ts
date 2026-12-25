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

  // Top left. A free swing from a tight curl into a full extension.
  extend(t: number) {
    const u = N.smoothKeys(t, [
      [0, 0.28],
      [0.86, 0],
      [1.92, 1],
      [2.63, 1],
      [3.74, 0.17],
      [4.96, 0.89],
      [6, 0.28],
    ]);
    const pose = { ...stand, turn: 1, armN: { sh: -0.71 + 2.29 * u, el: 2.63 * (1 - u) }, pointN: u };
    return N.alive(N.express(pose, 'smile', u), t, 4, 1, [1.16, 3.38]);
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

  // Bottom centre. Grip the same tablet with both hands, even while tilting it.
  carry(t: number) {
    const pivot: N.Pt = [-70 + 13 * Math.sin(t * 1.6), -126 - 37 * N.window01(t, 0.61, 5.39, 0.82, 0.94)];
    const study = N.window01(t, 0.21, 5.83, 0.61, 0.93);
    const p = N.alive({ ...stand, head: 0.23 * study, turn: 0.34 + 0.1 * Math.sin(t), reachK: 1.1, reachKF: 1.205 }, t, 9);
    // Watch can nod the head. Include the nod when clearing the chin.
    const draw: N.SqDrawOpts = { ...front, face: -1 };
    const card = new N.Attachment(pivot, 0.23 * Math.sin(1.93 * t));
    const look = this.reader.watch(...foot, ...card.point([68, 0]), draw, p, study);
    return N.grasp(this.reader, foot, look, this.tablet, card, draw, { other: [137, 0], chin: { point: [68, -55] } });
  }

  // Bottom right. Cross one wrist above the other, then uncross in reverse.
  fold(t: number) {
    const u = N.clamp((t - 0.76) / 1.12) * N.clamp((5.48 - t) / 1.18);
    return N.alive(N.express({ ...stand, foldArms: u }, 'skeptical', u), t, 2, 1, [1.11, 3.18, 5.65]);
  }

  // Tails and ears follow through. Rehearse what will be drawn.
  acts = (t: number) =>
    N.perform(t, (t) => ({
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
    });
  }

  background = N.bakeAt(640, 540, 320, 0, (c) => {
    c.fillStyle = k.structDeep;
    c.fillRect(-320, 0, 640, 540);
    c.fillStyle = k.towerSide;
    c.fill(N.rr(-316, 4, 632, 532, 26));
    c.fillStyle = k.ink;
    c.fill(N.rr(-314, 7, 628, 526, 24));
    N.pool(c, 0, 260, 406, 442, k.holo, 0.31);
    c.translate(0, 491);
    N.paintPlatform(c, R, 301, 29, 14, { ring: 0.89, polish: 0.8, band: 0.016 });
  });
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const t = f.lt,
      st = this.st,
      acts = this.acts(t);
    st.begin(out);
    const panel = (i: number, shift: number, z: number, draw: () => void) => {
      const x = 320 + 640 * (i % 3),
        y = i < 3 ? 0 : 540;
      st.sprite(this.background, x, y);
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
