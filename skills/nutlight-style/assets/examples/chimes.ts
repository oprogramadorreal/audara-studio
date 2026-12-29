import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

// The same stairs support a climb and a descent. The tread surfaces,
// planted feet, light changes and moving notes share one set of marks.
const gold = N.rig('golden').c;
const R = N.relight('blueHour', { key: gold.sun, rim: gold.sunEdge, angle: -155, rimK: 2.14 });
const k = R.c,
  h = 2 / 520;
const sky = N.relight('golden', {
  palette: {
    skyLow: N.mixs(gold.skyLow, k.cloudLit, 0.91),
    skyMid: k.skyMid,
    hill: N.mixs(gold.hill, k.hill, 0.34),
    leafMid: k.leafMid,
    water: N.mixs(k.water, gold.water, 0.29),
    cloudLit: k.cloudLit,
  },
});
const n = 10,
  from = 0.4,
  to = 4.16;
const lids = [0.427, 3.2];
const view = { view: 'front' } as const;
type Drawing = ReturnType<N.DepthStage['place']>;
function blocks() {
  return N.pack(
    {
      front: [
        184,
        126,
        (c) => {
          c.fillStyle = N.lgrad(c, 0, 0, 0, 126, [
            [0, k.struct],
            [0.15, k.structLit],
            [0.78, k.rack],
            [1, k.structDeep],
          ]);
          c.fillRect(0, 0, 184, 126);
          N.enamel(c, R, [3, 4, 178, 115], k.struct, { trim: k.towerEdge, rim: 6, radius: 10 });
          N.enamel(c, R, [24, 28, 136, 64], k.metal, { rim: 3 });
          N.strip(c, 53, 49, 78, 17, k.metalLit, k.towerEdge);
          for (const x of [17, 167]) for (const y of [23, 99]) N.stud(c, R, x, y, 5);
        },
      ],
      side: [
        640,
        126,
        (c) => {
          c.fillStyle = k.struct;
          c.fillRect(0, 0, 640, 126);
          N.paving(c, R, [0, 0, 640, 126], k.metal, { cols: 3, rows: 1, edge: 6 });
        },
      ],
      top: [
        184,
        640,
        (c) => {
          c.fillStyle = N.lgrad(c, 0, 0, 0, 640, [
            [0, k.metalLit],
            [0.09, k.wallLit],
            [0.4, k.paper],
            [0.96, k.wallLit],
            [1, k.metal],
          ]);
          c.fillRect(0, 0, 184, 640);
          N.enamel(c, R, [2, 2, 180, 636], N.mixs(N.litBy(k.metal, k.windowWarm, 0.86), k.lampLight, 0.36), { trim: k.windowWarm, rim: 7 });
          for (const x of [7, 177]) N.strip(c, x - 2, 51, 4, 538, k.paper, k.lampLight);
        },
      ],
    },
    1,
    { color: N.mixs(k.struct, k.wallLit, 0.49), width: 4.75 }
  );
}

// A short brass mouth at the back of a key. The long resonator
// below the key is a separate drawing, clear of the walking surface.
function bell(c: N.C2) {
  const lip = new Path2D('M-70 -40 Q-51 -29 -49 0 H49 Q51 -29 70 -40Z');
  c.fillStyle = N.metal(c, R, -70, 70, true);
  c.fill(lip);
  N.band(c, 0, -46, 76, 22, 13, N.metal(c, R, -76, 76, true), k.woodDark, k.windowWarm);
  c.fillStyle = N.rgrad(c, 0, -49, 56, [
    [0, k.structDeep],
    [1, k.woodDark],
  ]);
  c.fill(N.ell(0, -46, 68, 18));
  c.strokeStyle = k.lampLight;
  c.lineWidth = 3;
  c.stroke(N.ell(0, -46, 69, 19));
  c.fillStyle = k.structDeep;
  c.fill(N.ell(0, -41, 55, 12));
}
function pier(c: N.C2) {
  c.fillStyle = N.metal(c, R, -55, 55, true);
  c.fillRect(-55, -389, 110, 680);
  for (const y of [-396.5, -318, -268, 92, 185]) {
    N.band(c, 0, y, 63, 5, 36, N.metal(c, R, -63, 63), k.struct, k.towerEdge, false, 55);
    N.band(c, 0, y + 19, 64, 5, 5, k.lampLight, k.windowWarm, k.wood, false, 63);
  }
  c.fillStyle = N.lgrad(c, 0, -426, 0, -301, [
    [0, k.structDeep],
    [1, N.css(k.structDeep, 0)],
  ]);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillRect(-75, -427, 150, 179);
  c.restore();
  for (const x of [-23, 0, 23]) {
    c.fillStyle = k.struct;
    c.fill(N.rr(x - 6, -131, 12, 139, 7));
    c.fillStyle = k.metalLit;
    c.fill(N.rr(x - 4, -124, 8, 119, 5));
  }
}
function parts() {
  const spark = N.bakeAt(188, 188, 94, 94, (c) => {
    N.pool(c, 0, 8, 88, 83, k.windowWarm, 0.43);
    const note = new Path2D('M-6 38V-50Q7 -33 22 -29Q44 -21 39 5Q35 -12 3 -14L4 39C1 62 -50 64 -43 39Q-38 22 -6 24Z');
    c.fillStyle = N.lgrad(c, 0, -50, 0, 56, [
      [0, k.paper],
      [0.59, k.windowWarm],
      [0.89, k.lampLight],
      [1, k.paper],
    ]);
    c.lineWidth = 4;
    c.strokeStyle = k.wood;
    c.stroke(note);
    c.fill(note);
    c.fillStyle = k.paper;
    c.fill(N.ell(-27, 34, 9, 4, -0.42));
  });
  const flare = N.bakeAt(237, 112, 118, 56, (c) => {
    N.pool(c, 0, 0, 116, 55, k.windowWarm, 0.79);
    c.fillStyle = k.lampLight;
    c.fill(N.rr(-39, -9, 78, 18, 8));
    N.strip(c, -39, -3, 78, 6, k.paper, k.lampLight);
  });
  const pulse = N.bakeAt(128, 576, 64, 288, (c) => {
    c.fillStyle = k.lampLight;
    c.fill(N.rr(-58, -285, 116, 570, 6));
    N.strip(c, -53, -282, 4, 554, k.paper, k.lampLight);
    N.strip(c, 50, -282, 4, 554, k.paper, k.lampLight);
  });
  return {
    pillar: N.bakeAt(170, 730, 85, 33, (c) => {
      c.translate(0, 402);
      pier(c);
    }),
    pipe: N.bakeAt(170, 79, 85, 76, bell),
    spark,
    pulse,
    flare,
  };
}

export default class Chimes extends Scene {
  st = new N.DepthStage(this.ctx, R);
  card = this.st.cutout(2, [0, 0, 0], {
    facing: 'fixed',
    contact: 0,
    steps: true,
    origin: [452, 650],
    size: [690, 690],
    res: 1.34,
  });
  actor = this.card.actor({ ...N.CAST.golden, fur: N.FUR.amber, darkTip: 'roll', gear: { vest: true } });
  back!: Drawing;
  birds = new N.Flock(this.st, sky, { n: 6, seed: 12 });
  pipes: Drawing[] = [];
  down = !!this.ctx.params?.down;
  flight = N.stairs(Array(this.down ? n - 1 : n).fill(this.down ? -26 : 26));
  marks = this.flight.marks;
  keys: N.Support[] = [];
  play: ((t: number, x: number, y: number) => void)[] = [];
  lights: N.Source[] = [];
  override init() {
    const st = this.st;
    const art = N.valley(3280, 1690, sky, { sun: 0.139, horizon: 0.454, islands: 16, radius: 69, relief: 246, sky: 0.3, res: 0.8 });
    this.back = st.panorama(art, 149, { level: 0.454, yaw: -0.075 });
    const faces = blocks(),
      { pipe, pillar, pulse, spark, flare } = parts(),
      voices: Drawing[] = [];
    const { tops, run } = this.flight;
    // Flat landings before and after the musical steps.
    for (let i = -4; i < n + 6; i++) {
      const at = N.clamp(i, 0, n),
        [u, v] = tops[at]!;
      const key = st.support([run * h, 87 * h, 403 * h], [(u + (i - at) * run) * h, (-v - 87) * h, 0], faces);
      this.keys.push(key);
      const { x, y } = key.solid.at(0.5, 1, 0.5);
      const support = st.place(pillar, 0.427, [x, key.position.y, 0.32], { facing: 'fixed', castShadow: false });
      support.scale.y = 1.16;
      voices.push(support);
      if (i <= 0 || i > n) continue;
      const drum = st.place(pipe, 0.353, key.solid.at(0.5, 1, 0.073), { facing: 'fixed' });
      drum.scale.y = 0.162 + 0.001 * i;
      this.pipes.push(drum);
      st.contactShadow(key, [0.5, 0.073], 0.73, 0.133);
      const high = st.socket(drum, [0, -46]);
      const note = st.place(spark, 0.56, [high.x, high.y, high.z + 0.087], { facing: 'camera', soft: true });
      const lamp = st.place(flare, 0.568, key.solid.at(0.5, 1 - 57.5 / 126, 1), {
        facing: 'fixed',
        soft: true,
        ownPaint: true,
      });
      lamp.position.z += 0.001;
      const cover = st.place(pulse, 0.42, [x, y + 0.0008, 0], { facing: 'ground', order: -19, soft: true, ownPaint: true });
      cover.scale.y = 0.337;
      const node: N.Source = { x: 0, y: 0, color: k.windowWarm, k: 0, r: 265, width: 3.8 };
      // At contact the key stays lit. A shorter pulse reaches the
      // character, then a note lifts from the pipe at the rear.
      const reach = 3.21 + 0.19 * Math.sin(i),
        rise = 1.37 + 0.218 * N.hash(i, 23),
        size = 0.527 + 0.17 * N.hash(i, 8);
      const onset = from + ((to - from) * i) / this.marks.length;
      cover.material.color.setRGB(1.4, 0.87, 0.47);
      note.material.color.setRGB(1.96, 1.11, 0.51);
      this.play.push((t, ox, oy) => {
        const age = t - onset;
        const glow = N.window01(age, -0.004, 0.81, 0.082, 0.615);
        const lit = N.smootherstep(-0.004, 0.141, age);
        lamp.visible = age > -0.004;
        lamp.material.color.setRGB(1.72 + 0.53 * glow, 1.08 + 0.43 * glow, 0.71 + 0.16 * glow);
        lamp.material.opacity = lit;
        cover.visible = glow > 0;
        cover.material.opacity = 0.69 * glow;
        node.x = x / h - ox;
        node.y = -y / h - oy;
        node.k = 0.56 * glow;
        if (glow > 0.002) this.lights.push(node);
        const q = N.clamp((age - 0.015) / 1.291);
        note.visible = q > 0 && q < 1;
        if (!note.visible) return;
        note.position.x =
          high.x +
          N.smootherstep(-0.062, 0.224, q) * (reach * (1 - (1 - q) ** 2) + 0.21 * Math.sin(q * 8 + Math.sin(i) * 0.44));
        note.position.y =
          high.y +
          0.595 * N.smootherstep(0, 0.19, q) +
          rise * N.smootherstep(0.02, 0.93, q) +
          0.232 * Math.sin(3 * Math.PI * q);

        note.rotateZ(0.19 * Math.cos(9 * q));
        note.scale.setScalar(size * N.window01(q, 0, 1, 0.244, 0.228));
      });
    }
    const vase = N.bakeAt(310, 268, 155, 254, (c) => N.paintPottedPlant(c, R, 0.91, 16));
    const bouquet = N.bakeAt(332, 264, 166, 249, (c) => {
      c.translate(0, -48);
      N.paintWildflowers(c, R, 217, 168, {
        seed: 266,
        n: 12,
        base: k.leafTeal,
        lit: k.plantLit,
        petal: k.lampLight,
        heart: k.warmLight,
      });
      c.translate(0, 48);
      N.paintSmallPlant(c, R, 2.34, 5);
    });
    for (const i of [-3, -2, n + 4, n + 5]) {
      const key = this.keys[i + 4]!;
      const at = key.solid.at(0.5, 1, i % 2 ? 0.812 : 0.72);
      st.place(i % 2 ? vase : bouquet, i % 2 ? 1.22 : 0.944, at, { facing: 'fixed' });
      st.contactShadow(key, [0.5, i % 2 ? 0.812 : 0.72], 0.958, 0.32);
    }
    st.batch(this.keys);
    st.batch(voices);
    st.batch(this.pipes);
    st.shadows([2.54, 0, 0], 10.2, { onto: this.keys, direction: [-1, 2.9, 1], opacity: 0.52 });
    if (this.ctx.params?.rehearse) this.rehearse();
  }
  override dispose() {
    this.st.dispose();
  }
  // The tail and the ears settle after each landing.
  act = N.perform((t: number) => this.motion(t));
  // He climbs in profile and comes round to us at the top, all of it in the front view.
  motion(t: number) {
    const { x, y, pose } = N.climb(t, from, to, this.marks);
    this.card.mesh.position.set(x * h, -y * h, 0);
    const aim = N.window01(t, 0.98, 3.52, 0.27, 0.21),
      final = N.smootherstep(to + 0.08, to + 0.86, t),
      held = N.smootherstep(6.7, 7.3, t); // the wave over, a smile that reaches his eyes
    const side = N.fromSide({ ...pose, turn: 0.62 - 0.44 * (pose.gait ?? 0) });
    const facing = N.turnTo(
      {
        ...side,
        yaw: side.yaw! * (1 - final),
        head: pose.head + 0.096 - 0.21 * aim - 0.1 * final,
        earTwitch: 0.72 * N.window01(t, 0.85, 1.36, 0.17, 0.28),
        expr: {
          lookX: 0.45 * (1 - final),
          lookY: 0.4 - 0.61 * aim - 0.44 * final,
          smile: final,
          open: N.window01(t, 1.15, 1.81, 0.32, 0.41) * 0.51 + N.window01(t, to + 0.6, 7.1, 0.27, 0.6) * 0.72,
          lidL: 0.24 * held,
          cheek: 0.4 * held,
          round: 0.54 * aim,
        },
      },
      t,
      to - 0.03,
      0.36,
      1
    );
    const p = N.alive(N.wavePaw(facing, t, to + 0.62), t, 4, 1, lids);
    const u = N.smootherstep(-1.2, 7.4, t);
    this.st.frameOn(
      [x * h, -y * h + 0.89, 0],
      1,
      { x: 723 + 116 * u, y: 554, r: 288 + 39 * Math.sin(u * Math.PI) },
      { yaw: 0.56 * Math.sin((u - 0.49) * 3), pitch: 0.141 - 0.097 * u }
    );
    return { x, y, p };
  }
  private rehearse() {
    const { st, card, actor } = this;
    const rim: N.Pt[] = Array.from({ length: 16 }, (_, i) => [
      81 * Math.cos((i * Math.PI) / 8),
      -46 + 31 * Math.sin((i * Math.PI) / 8),
    ]);
    const mouth = [N.outlinePart('rim', rim)];
    const pipes = this.pipes.map((pipe) => ({ pipe, plane: st.plane(pipe) }));
    const against = this.keys.map((key) => key.solid);
    N.rehearse(0, 8, (t, check) => {
      const { p } = this.act(t);
      const { parts } = check(actor, p, { card, against, margin: 6, draw: view });
      const issues = [];
      if (st.coverScale(this.back) > 1) issues.push('horizon ends');
      // Keep the waving hand off the cheek and clear of the pipes.
      const arm = parts.filter((v) => /^(paw|finger|tip|forearm)N$/.test(v.name));
      const head = parts.filter((v) => v.name === 'head' || v.name === 'muzzle');
      if (N.overlaps(arm, head).length) issues.push('wave covers face');
      for (const { pipe, plane } of pipes) {
        if (N.overlaps(parts, mouth, card, plane).length) issues.push('pipe through character');
        // A pipe behind the actor can still look held in this view.
        const seen = rim.map((pt) => card.project(st.eye, st.socket(pipe, pt)));
        if (N.overlaps(arm, [N.outlinePart('pipe', seen)]).length) issues.push('pipe behind paw');
      }
      return issues;
    }, { stage: st });
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, card, actor } = this;
    const t = f.lt,
      { x, y, p } = this.act(t);
    st.begin(out).stir(t);
    st.air([x * h, 0.71, 0], 7, N.mixs(k.haze, k.skyMid, 0.54));
    this.lights.length = 0;
    for (const cue of this.play) cue(t, x, y);
    card.draw(st, actor, p, { ...view, sources: this.lights });
    this.birds.draw(t, [-9 + 0.5 * t, 7.4 + 0.06 * t, -30]);
    st.show();
    return st.end();
  }
}
