// A courier, two grips and a moving support. The whole trip uses
// a single timeline entry. See action() for the contact and camera,
// init() to check them between video frames.
import type * as THREE from 'three';
import { Scene, type Frame, type SceneCtx } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { desks } from './counter';
import { reef } from './reef';
import { guest, checkDelivery } from './guest';
import { signal } from './signal';
import { pier } from './pier';
import { setup, paintTube } from './depot';
import { R, k } from './paint';

// The route runs from (A,U) to (B,V) in world X,Z. One drawing
// unit takes s world units. At either end the card is parallel to
// its stand, with the same dock height and two matching handles.
const s = 0.0042;
const origin: N.Pt = [0, 0],
  o = { view: 'front' as const };
const A = -2.66,
  B = 1.28,
  U = -3.15,
  V = 0.69;
const dock = 236,
  seat = 131,
  radius = 27,
  grip = 46;
const other: N.Pt = [-grip * 2, 0],
  center: N.Pt = [-grip, 0];
// Follow the raised rings too. A single rounded bar misses their
// outer corners just where one can meet a cheek or a raised knee.
const ring: N.Pt[] = [
  [31, -23], [32, -27], [55, -27], [61, -26], [65, -24], [66, -20],
  [66, 20], [65, 24], [61, 26], [55, 27], [32, 27], [31, 23],
];
const tubeEdge: N.Pt[] = [...ring, ...ring.map(([x, y]): N.Pt => [-x, -y])].map(([x, y]): N.Pt => [x - grip, y]);
const pick = 1.09,
  lower = 6.36,
  free = 7.086;
const collect = [0.281, pick] as const,
  letGo = [lower + 0.07, free] as const,
  extend = [7.302, 8.251] as const,
  retract = [9.18, 9.788] as const;
const slide = (t: number, a: number, b: number) => N.smootherstep(a, b, t);
export default class Mail extends Scene {
  st = new N.DepthStage(this.ctx, R);
  seated = new N.Attachment([dock, -seat - radius], 0, 1, center);
  tube = N.bakeAt(
    142,
    66,
    71 + grip,
    33,
    (c) => {
      c.translate(-grip, 0);
      paintTube(c);
    },
    { res: 1.34 }
  );
  card = this.st.cutout(520 * s, [A, 0, U], { steps: true, size: [808, 632], origin: [436, 563], res: 1.14 });
  outside = reef(this.st);
  visit = guest(this.st);
  hall = pier(this.st);
  furniture = desks(this.st);
  actor = this.card.actor({ ...N.CAST.amber, darkTip: true, plume: 0.94 });
  capsule = this.st.place(this.tube, 142 * s, [A + (dock + grip) * s, (seat + radius) * s, U], { facing: 'fixed' });
  road = N.Path.through([
    { x: A, y: U },
    { x: A - 0.075, y: -2.29 },
    { x: -2.07, y: -1.278 },
    { x: -0.845, y: -0.498 },
    { x: 0.36, y: 0.299 },
    { x: B, y: V },
  ]);
  depot = setup(this.st, { A, B, U, V, dock, seat, s });
  pickup = this.st.contactShadow(this.depot.tray, [0.5, 0.5], 1, 0.43);
  landing = this.st.contactShadow(this.depot.platform, [0.5, 0.5], 0.991, 0.468);
  beam = signal(this.st, this.depot.lid, this.depot.walls[3]!, this.hall.ground);
  constructor(ctx: SceneCtx) {
    super(ctx);
    const { ground, post } = this.hall;
    this.st.mirror(this.card, ground, { opacity: 0.407, fade: 0.926, blur: 4.81 });
    for (const piece of [this.depot.tray, this.depot.walls[3]!, this.depot.walls[2]!, post])
      this.st.mirror(piece, ground, { opacity: 0.328, fade: 0.627 });
  }
  // Read the unretimed pose once to give each turn its share of
  // the approach. The head and camera stay on the original clock.
  handTime = N.paceReaches(
    (t) => {
      const { pose, opts } = this.action(t, t);
      return this.actor.joints(0, 0, pose, opts);
    },
    [collect, letGo, extend, retract]
  );
  override init() {
    if (!this.ctx.params.rehearse) return;
    const {
      actor,
      card,
      depot: { tray, lid, walls, platform },
    } = this;
    const p = this.hall.post.position;
    const pillar = new N.Solid([p.x - 0.46, 0, p.z - 0.46], [p.x + 0.46, 5, p.z + 0.46]);
    if (pillar.blocks(this.road, 0.63)) throw Error('walk around the post');
    // Check the empty chute and lid through *all* of each slide,
    // including the time between frames. The edges can rest flush.
    this.action(0);
    for (const wall of walls) {
      if (wall.solid.sweep(lid.solid, [0, 0, 124 * s]) < 1 || wall.solid.sweep(platform.solid, [0, -101 * s, 0]) < 1)
        throw Error('drawer jammed');
    }
    const fixtures = [tray, ...walls, ...this.furniture].map((o) => o.solid).concat(pillar);
    for (let i = 1; i < fixtures.length; i++) {
      if (fixtures.slice(0, i).some((box) => box.intersects(fixtures[i]!))) throw Error('overlapping fixtures ' + i);
    }
    N.rehearse(0, 12, (t, check) => {
      const { pose, opts, prop, hold, tap } = this.acts(t);
      const mail = this.capsule.visible ? this.st.take(this.capsule, card) : prop;
      const shape = N.outlinePart('capsule', tubeEdge, mail);
      const { parts } = check(actor, pose, {
        card,
        draw: opts,
        clearForearms: true,
        extra: [shape],
        against: [...fixtures, lid.solid, platform.solid],
        lock: {
          grip: hold === 1 ? mail.pivot : undefined,
          gripF: hold === 1 ? mail.point(other) : undefined,
          tip: tap.press === 1 ? lid.solid.at(0.48, 1, 0.5) : undefined,
        },
      });
      if (card.soles.every((f) => f.lift > 0.001)) throw Error('unplanned flight');
      if (!this.capsule.visible) {
        const seal = mail.part('seal', 18, center);
        if (
          N.overlaps(
            [seal],
            parts.filter((p) => /^(tip|finger|paw)/.test(p.name))
          ).length
        )
          throw Error('fingers over the seal');
      }
      if (hold === 1) {
        if (
          N.overlaps(
            [shape],
            parts.filter((p) => /^(ear|head|neck|muzzle|leg)/.test(p.name))
          ).length
        )
          throw Error('tube too close to the body');
      }
      if (t <= pick || t >= lower) {
        const shelf = t <= pick ? tray : platform;
        const mark = shelf.solid.at(0.5, 1, 0.5);
        if (card.point(mail.point([-grip, 27])).distanceTo(mark) > 0.00001) throw Error('capsule off its cradle');
      }
    }, { stage: this.st });
    checkDelivery(this.st);
  }
  // The tail follows the courier through. perform() reads the present last, so the set is left as it is at t.
  acts = N.perform((t: number) => this.action(t));
  action(t: number, h = this.handTime(t)) {
    // Read the whole action from local seconds. The same pose drives
    // rehearsal, off-line samples and random seeks in the player.
    const {
      st,
      card,
      actor,
      depot: { lid, platform },
      capsule,
    } = this;
    const hold = slide(h, ...collect) * (1 - slide(h, ...letGo));
    const carry = slide(t, 1.16, 1.995) * (1 - slide(t, 5.38, lower));
    const walk = slide(t, 1.81, 5.54),
      show = slide(t, 9.04, 10.66);
    const edge = slide(t, 1.61, 2.76) * (1 - slide(t, 4.33, 5.45));
    const swing = slide(t, 3.41, 5.73),
      near = slide(t, 5.51, 6.65) * (1 - slide(t, 8.88, 10));
    const brace = slide(t, 7.075, 7.73) * (1 - slide(t, 7.81, 8.51));
    const press = slide(t, 6.83, 8.42) * (1 - slide(t, 8.864, 9.63));
    const from: N.XYZ = [
      A - 1.27 + 5.78 * walk + 1.177 * swing - 0.86 * show,
      1.67 + 0.41 * edge + 0.33 * near,
      1.99 + 4.366 * walk + 1.44 * edge - 0.86 * near + 0.565 * show - 0.283 * press,
    ];
    const at: N.XYZ = [
      A + 0.16 + 3.98 * walk + 0.34 * near + 0.84 * show + 0.118 * press,
      1.035 - 0.114 * near + 0.41 * show - 0.046 * press,
      U + (V - U) * walk,
    ];
    if (this.ctx.params.close) {
      // Keep both cameras moving. Inspect the two grips as they
      // open, circle the press and return to follow the light.
      const u = slide(t, 5.98, 9.78);
      st.arc(
        { from, at, fov: 33.6 },
        {
          from: [4.06 - 3.69 * u, 2.488 - 0.958 * u, 4.18 + 0.472 * u],
          at: [1.994, 0.985 + 0.38 * show, V],
          fov: 25.4 + 1.54 * press,
        },
        slide(t, 4.15, 5.98) * (1 - slide(t, 8.92, 10.93))
      );
    } else st.view(from, at, 33.6);
    st.hover(t);
    // Face the travelling camera. Turn back to the fixed supports
    // for pickup and release so their contact planes coincide.
    card.mesh.rotation.y *= edge;
    const g = card.walk(actor, this.road, st.eye, t, 1.99, 5.376, { ...o, gait: 'walk' });
    const tap = N.strike(t, 8.42, { lock: true, rest: 0.34, travel: 0.42, lift: 0.51 });
    const downward = slide(t, free, 7.471),
      shut = slide(t, 7.59, 8.03);
    platform.position.y = (seat - 12 - 101 * downward) * s;
    lid.position.z = V - 124 * s * (1 - shut);
    lid.scale.y = s * (31 - 15 * tap.sink);
    const arm = slide(h, ...extend) * (1 - slide(h, ...retract));
    const reach =
      slide(t, 0.176, 1.037) * (1 - slide(t, 1.27, 1.973)) + slide(t, 5.374, 6.202) * (1 - slide(t, 6.744, 7.35));
    const look = slide(t, 0.03, 0.45) * (1 - slide(t, 1.257, 1.816)) + slide(t, 5.084, 5.704) * (1 - slide(t, 8.71, 9.325));
    const joy = slide(t, 9.41, 9.95),
      lift = slide(t, 9.01, 9.49);
    const face = 0.7 + 0.235 * reach + 0.2 * (1 - (1 - arm) * (1 - lift)) - 0.139 * brace;
    const p = N.alive(
      N.express(
        {
          ...g,
          lean: g.lean + 0.138 * reach + 0.11 * arm - 0.06 * lift - 0.102 * brace,
          head: g.head - 0.05 * look - 0.122 * lift - 0.055 * brace,
          turn: face,
          tailLift: 12,
          tail: g.tail - 0.086 * reach + 0.118 * lift + 0.084 * brace,
          ears: 0.23 * lift - 0.2 * reach + 0.253 * brace,
          reachK: 1 + (0.287 + 0.407 * reach - 0.2 * carry) * hold + 0.36 * arm ** 2,
          reachKF: 1 + (0.286 + 0.396 * reach - 0.2 * carry) * hold,
        },
        {
          smile: 0.46 - 0.33 * look + 0.433 * joy,
          open: 0.371 * lift - 0.29 * joy + 0.25 * brace,
          wide: lift * 0.84 + 0.43 * brace,
          lookX: 0.44 + 0.375 * look + 0.24 * lift,
          lookY: 0.766 * look - 0.918 * lift,
        }
      ),
      t,
      32
    );
    const fold = slide(t, 7.23, 7.735) * (1 - slide(t, 9.63, 10.077));
    p.armN.el += 0.19 * fold;
    p.armN.across = true;
    p.armF.across = true;
    // The rings sit on the tray. Lift into the chest in an arc.
    // While walking, the load goes with the shoulders, up, down and
    // side to side. The two grips then solve to that one attachment.
    this.pickup.material.opacity = 1 - slide(t, 1.16, 1.551);
    this.pickup.visible = this.pickup.material.opacity > 0;
    this.landing.material.opacity = slide(t, 5.95, lower);
    this.landing.visible = this.landing.material.opacity > 0 && shut < 0.96;
    let prop = this.seated;
    if (carry > 0) {
      const neck = actor.joints(0, 0, p, o).neck;
      const lever = 0.78 * (-neck[1] - 246);
      const sway = 0.86 * (neck[0] - actor.joints(0, 0, { ...p, tilt: 0 }, o).neck[0]);
      const ang = (-0.047 + 0.046 * Math.sin(t * 7.9)) * carry;
      // The nearer knee comes up under the rings on the turn.
      // Lower the load before looking down to find the cradle.
      const rise = 53 + 11 * edge - 5 * slide(t, 3.24, 4.32);
      const mark: N.Pt = [N.lerp(dock, 103 + sway, carry), -seat - radius - (rise + lever) * carry - 16 * Math.sin(Math.PI * carry)];
      prop = new N.Attachment(mark, ang, 1, center);
    } else if (t <= pick) {
      capsule.position.set(A + (dock + grip) * s, (seat + radius) * s, U);
      capsule.scale.setScalar(142 * s);
      capsule.quaternion.identity();
      prop = st.take(capsule, card);
    }
    capsule.visible = t > free;
    let pose = p,
      opts: N.SqDrawOpts = o;
    if (!capsule.visible) {
      // Roll the elbow as the hands pass over the rings. Keep it
      // low under the cheek during the carry, clear of the seal.
      const reachOver = slide(h, 0.29, 0.654) * (1 - slide(h, 0.786, 1.06));
      const cradle = slide(t, 1.145, 1.724) * (1 - slide(t, 5.88, 6.288));
      const withdraw = slide(h, 6.405, 6.655) * (1 - slide(h, 6.705, 7.2));
      const swivel = 0.575 * (reachOver + withdraw) + 0.553 * cradle;
      const held = N.grasp(actor, origin, p, this.tube, prop, o, {
        other,
        weight: hold,
        swivel,
        via: { clear: [-129, -95], over: [31, -91] },
        otherVia: [-81, -72],
        lead: 0.116,
      });
      pose = held.pose;
      opts = held.opts;
    } else {
      st.release(capsule, card, this.seated);
      capsule.position.y -= 101 * s * downward;

      if (arm > 0) {
        // Rise above the future landing point while the lid is
        // still sliding. Only use its live socket once it arrives.
        const edge: N.Edge =
          shut === 1
            ? lid.solid.surface([0.48, 1, 0.5], card)
            : { point: card.local(lid.solid.at(0.48, 1, 0.5).setZ(V)), normal: [0, -1] };
        pose = N.pin(actor, origin, p, N.offsetEdge(edge, (1 - tap.press) * 35), o, {
          pad: 1,
          weight: arm,
          swivel: 0.49 * arm,
          via: [0, -33],
        });
      }
    }
    // As the light runs to the window the courier's gaze goes
    // from the depressed switch to the cable, then to the reply.
    const welcome = this.visit(t);
    const beam = this.beam(t, tap, shut);
    if (t >= 8.42) {
      const at = lid.solid.at(0.48, 1, 0.5);
      const [u, v] = card.project(st.eye, at);
      opts = { ...opts, sources: [{ x: u, y: v, r: 342, color: k.lampLight, k: 1.186 * tap.light }] };
      const target = beam.focus.lerp(welcome.focus, slide(t, 9.47, 9.73));
      const [x, y] = card.project(st.eye, target);
      pose = actor.watch(0, 0, x, y, o, pose, slide(t, 8.69, 9.175));
    }
    return { pose, opts, prop, hold, tap, welcome, beam };
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st;
    st.begin(out);
    const q = this.acts(f.lt);
    this.outside(f.lt);
    this.hall.light(f.lt);
    q.beam.draw();
    q.welcome.draw();
    this.card.draw(st, this.actor, q.pose, q.opts);
    st.show();
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
