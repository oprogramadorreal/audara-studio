// The driver and the brake share drawing coordinates. The seat, rails,
// glazing and light all ride in the same swinging group. Only the cable,
// station, other actor and landscape live directly on the world stage.
import * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

import { R, k, navy, gold, warm, hardware } from './car';
import { hillside } from './hillside';

const ease = N.smootherstep;
// Work in drawing units inside the car. One 520-unit squirrel is 2 m tall here.
const S = 2 / 520,
  seatX = -54,
  axle: N.Pt = [194, -17],
  socket: N.Pt = [0, 125];
const hinge = 706; // height of the suspension above the seat, in drawing units
const swingKeys: [number, number][] = [
  [0, -0.008],
  [0.73, 0.012],
  [3, -0.012],
  [4.47, -0.022],
  [5.44, 0.132],
  [6.17, -0.047],
  [6.75, 0.027],
  [7.52, -0.008],
  [8, 0.001],
];
const greet = { view: 'front', face: -1 } as const;
export default class Tram extends Scene {
  st = new N.DepthStage(this.ctx, R);
  art = hardware();
  flight = new N.Flight(N.Path.line({ x: -9, y: 0 }, { x: 6, y: 0 }), 0, 6.03, { launch: 0, brake: 1.57 });
  trolley = new THREE.Group();
  car = new THREE.Group();
  seat = this.st.support([756, 60, 200], [seatX, -60, 0], { front: this.art.base, top: this.art.cushion });
  // The cutout sizes come from DrawingBounds.fit over the full action.
  card = this.st.cutout(520, [0, 0, 0], { facing: 'fixed', res: 1.74, size: [719, 544], origin: [437, 524], contact: 350 });
  lamp = this.st.place(
    N.bakeAt(
      157,
      134,
      78,
      72,
      (c) => {
        N.pool(c, 0, -17, 67, 34, gold, 0.54);
        N.pool(c, 0, -4, 39, 21, warm, 0.93);
        c.fillStyle = k.lampLight;
        c.fill(N.ell(0, 0, 12, 12));
      },
      { res: 1.23 }
    ),
    157,
    [axle[0], -axle[1], 7],
    { facing: 'fixed', ownPaint: true, soft: true }
  );
  brake = this.st.lamp(k.warmLight, S * 319);
  driver = this.card.actor({ ...N.CAST.amber, creamCheeks: 0.52, tuft: true, darkTip: 'roll' });
  sky = this.st.panorama(
    N.valley(2232, 1154, R, { sun: 0.661, radius: 72, seed: 9, horizon: 0.46, relief: 324, islands: 6, res: 0.84 }),
    105,
    { level: 0.46 }
  );
  sun = this.st.sunlight(this.sky, { color: N.mixs(k.windowWarm, k.sunEdge, 0.624) });
  platform = this.st.support([5, 0.27, 2.48], [10.39, -0.32, 0], { front: this.art.base, top: this.art.deck });
  key = this.st.shadows([0, 1, 0], 7.4, {
    onto: [this.seat, this.platform],
    direction: this.sun.direction,
    res: 1024,
    opacity: 0.62,
  });
  origin = this.key.position.clone();
  friend = this.st.cutout(1.465, [8.89, -0.05, 0.21], { facing: 'fixed', res: 1.49, size: [636, 624], origin: [239, 603] });
  birds = new N.Flock(this.st, R, { n: 6, seed: 5 });
  scout = this.friend.actor({ ...N.CAST.coral, head: 1.1, plume: 0.82, creamCheeks: 1 });
  override init() {
    const { st, car, seat, card, art } = this;
    st.world.add(this.trolley);
    this.trolley.scale.setScalar(S);
    this.trolley.add(car);
    car.position.set(-seatX, -hinge, 0);
    const panel = st.place(art.face.base, 810, [seatX, -49, 112], { facing: 'fixed', castShadow: false });
    const roof = st.place(art.face.roof, 804, [seatX, 551, 108], { facing: 'fixed', castShadow: false });
    const rails = [-424, 316].map((x) => {
      const rail = st.place(art.face.side, 558, [x, 220, 110], { facing: 'fixed', castShadow: false });
      rail.rotation.z = Math.PI * 0.5;
      return rail;
    });
    car.add(card.mesh, seat, roof, panel, this.lamp, ...rails);
    st.batch([roof, panel, ...rails]);
    this.brake.spill(seat);
    car.add(st.place(art.bearing, 88, [axle[0], 0, 3], { facing: 'fixed' }));
    car.add(st.place(art.arc, 660, [seatX, 558, 0], { facing: 'fixed', castShadow: false }));
    car.add(st.place(art.shade, 718, [seatX, 0, -98], { facing: 'fixed', castShadow: false, soft: true }));
    const cable = N.bake(2600, 18, (c) => N.moulding(c, R, new Path2D('M0 9 H2600'), 9, { color: navy, lit: gold }));
    st.place(cable, 39, [0, S * hinge, -0.032], { facing: 'fixed', castShadow: false });
    const { near, far, forest } = hillside(st);
    if (this.ctx.params?.rehearse) {
      const bumper = new THREE.Vector3(),
        joint = new THREE.Vector3();
      N.rehearse(0, 8, (t, check) => {
        const { ride: { pose, opts, prop }, hail } = this.acts(t);
        const landing = this.platform.solid;
        if (seat.solid.intersects(landing)) throw Error('seat against platform');
        // The trim projects past the seat. Check its two right corners too.
        const edge = landing.at(0, 0.5).x;
        for (const y of [-103, -5])
          if (car.localToWorld(bumper.set(343, y, 112)).x >= edge) throw Error('bumper against platform');
        const pin = card.point(prop.point(socket), joint);
        if (pin.distanceTo(car.localToWorld(bumper.set(axle[0], -axle[1], 0))) > 1e-6) throw Error('axle moved');
        if (st.coverScale(this.sky) > 1) throw Error('panorama');
        for (const tree of [near, far]) if (st.exposedEdges(tree, 'top', 'left').length) throw Error('tree edge');
        for (const line of forest) if (st.exposedEdges(line, 'bottom').length) throw Error('pine edge');
        check(this.scout, hail, { card: this.friend, draw: greet, margin: 16, against: { landing } });
        const bar = prop.part('shaft', 9, [0, 42], socket),
          knob = prop.part('grip', 12, [0, -25], [0, 32]);
        const { parts } = check(this.driver, pose, {
          card,
          draw: opts,
          lock: { grip: prop.pivot },
          against: { seat: seat.solid, landing },
          extra: [bar, knob],
          margin: 16,
        });
        // Only the holding hand and its wrist wrap around the knob.
        // Even the gripping arm stays off the bare shaft.
        const body = parts.filter((p) => p !== bar && p !== knob);
        const free = body.filter((p) => !['forearmN', 'pawN', 'fingerN'].includes(p.name));
        return N.overlaps(body, [bar])
          .concat(N.overlaps(free, [knob]))
          .flat();
      }, { stage: st });
    }
  }
  // Both tails swing on after the car. The scout watches the driver through the same camera, so the two are one act: at
  // each moment it moves the car and the camera first. perform() reads the present last, which leaves them there.
  acts = N.perform((t: number) => ({ ride: this.action(t), hail: this.greeting(t) }));
  greeting(t: number) {
    // Finish with the waving paw up as the car settles.
    const b = ease(6.04, 6.69, t);
    const p = N.mixPose(N.POSE.stand, N.POSE.lookUp, b);
    const ready = {
      ...p,
      turn: 0.72 + 0.18 * b,
      head: -0.05 - 0.067 * b + 0.096 * N.window01(t, 7, 7.55, 0.23, 0.24),
      tailBend: 0.119 * N.window01(t, 6.24, 7.045, 0.512, 0.27),
      expr: { smile: 0.83, open: b * 0.83 },
    };
    const q = N.alive(N.wavePaw(ready, t, 6.19), t, 38);
    return this.scout.watch(0, 0, ...this.friend.project(this.st.eye, this.card.point([89, -331])), greet, q);
  }
  action(t: number) {
    const { st, trolley, driver, flight } = this;
    const { x } = flight.point(t);
    const turn = ease(0.72, 4.6, t),
      lift = ease(1.5, 3, t),
      stop = ease(5.55, 6.98, t);
    const a = N.smoothKeys(t, swingKeys);
    // Rotate about the suspension, keeping its world position on the cable.
    trolley.rotation.z = a;
    trolley.position.set(x, S * hinge, 0);
    this.key.target.position.x = x + 0.983;
    this.key.position.copy(this.origin).x += x + 0.983;
    // Approach the driver, then pull back and aim ahead for the greeting.
    const d = 7.54 - 3.46 * lift + 2.72 * stop;
    const yaw = -0.19 + 0.41 * turn - 0.24 * stop;
    const cx = x + 0.51 - 0.26 * lift + 1.27 * stop;
    st.view(
      [cx + d * Math.sin(yaw), 1.98 - 0.54 * lift + 0.27 * stop, d * Math.cos(yaw)],
      [cx, 1.06 - 0.19 * lift + 0.21 * stop, 0],
      33
    ).hover(t);
    st.air([x, 1, 0], 26, k.hill);
    const pull = ease(4.06, 4.78, t);
    const lever = 0.25 + 0.104 * ease(3.68, 4.12, t) - 0.72 * pull + 0.29 * ease(6.08, 6.59, t);
    const glance = ease(2.99, 3.27, t) - ease(3.73, 4.04, t);
    const meadow = ease(0.19, 0.85, t) - ease(1.57, 2.36, t),
      surprise = ease(1.95, 2.45, t) - ease(2.72, 3.23, t);
    const smile = ease(5.81, 6.47, t);
    const p = driver.onSeat(
      N.alive(
        {
          ...N.POSE.sit,
          lean: 0.135 + 0.365 * lever,
          head: -0.142 + 0.17 * glance + 0.147 * meadow + 0.165 * smile,
          turn: 0.72 + 0.45 * meadow - 0.32 * smile,
          tailBend: -0.082 * meadow + 0.47 * a,
          ears: 0.55 * surprise + 0.323 * smile - 0.37 * glance,
          eye: 1 + 0.12 * surprise,
          reachK: 1.21,
          armF: { sh: -0.756, el: 1.94 },
          expr: {
            smile: 0.36 + 0.52 * smile + 0.36 * meadow,
            lookY: 0.41 * meadow - 0.24,
            lookX: 0.53 - 1.21 * meadow,
            open: 0.81 * smile + 0.193 * meadow + 0.56 * surprise,
            lidU: 0.29 * pull * (1 - smile),
          },
        },
        t,
        28,
        1,
        [1.933, 4.53, 6.22]
      )
    );
    // The socket is at the far end of the handle drawing. Lock that end
    // to the bearing. Solve the hand at the other end after the lean.
    const held = N.grasp(driver, [0, 0], p, this.art.lever, axle, {}, { socket, angle: lever, toward: [1, 0] });
    if (glance) held.pose = driver.watch(0, 0, ...held.prop.pivot, held.opts, held.pose, glance);
    const see = ease(4.81, 5.72, t);
    if (see)
      held.pose = driver.watch(
        0,
        0,
        ...this.card.project(st.eye, this.friend.point([-58, -382])),
        held.opts,
        held.pose,
        see
      );
    return held;
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, card, driver } = this;
    st.begin(out).stir(f.lt);
    const { ride: { pose, opts }, hail } = this.acts(f.lt);
    const source = this.sun.on(card);
    const lit = ease(4.36, 4.68, f.lt) * (1 - ease(6.23, 6.93, f.lt));
    this.lamp.visible = lit > 0;
    this.lamp.material.opacity = lit;
    this.brake.at(this.lamp, lit);
    if (lit) source.sources = [...(source.sources ?? []), this.brake.on(card)];
    card.draw(st, driver, pose, { ...opts, ...source });
    // The other actor is out of frame until the pullback. Avoid repainting her
    // target and rendering its shadow through the first part of the ride.
    this.friend.mesh.visible = f.lt > 5.3;
    if (this.friend.mesh.visible)
      this.friend.draw(st, this.scout, hail, { ...greet, ...this.sun.on(this.friend, 0.88) });
    this.birds.draw(f.lt, [5 + 1.2 * f.lt, 5.7, -34]);
    st.show();
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
