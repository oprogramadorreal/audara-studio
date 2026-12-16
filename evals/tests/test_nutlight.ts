// bun evals/tests/test_nutlight.ts — run the rig without baking its sprites or starting WebGL.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const kit = path.resolve(import.meta.dir, '../../skills/nutlight-style/assets/kit');
const src = path.resolve(import.meta.dir, '../../skills/code-video/assets/template-webgl/src');
// Under an initialized project the optional mesh test can resolve
// Three.js from its node_modules. There is no install or network step.
const project = process.argv[2] && path.resolve(process.argv[2]);
if (project) assert.ok(await Bun.file(path.join(project, 'node_modules/three/package.json')).exists(), 'Pass an initialized project with three installed');
const dir = mkdtempSync(path.join(project || tmpdir(), 'nutlight-test-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const file of ['squirrel', 'motion', 'spatial', 'light', 'color', 'palette'])
  await Bun.write(path.join(dir, 'kit', file + '.ts'), Bun.file(path.join(kit, file + '.ts')));
await Bun.write(path.join(dir, 'engine/util.ts'), Bun.file(path.join(src, 'engine/util.ts')));
await Bun.write(path.join(dir, 'video.ts'), 'export const VIDEO = { fps: 60 }');
await Bun.write(path.join(dir, 'engine/gl.ts'), 'export const W = 1920, H = 1080, PW = W, PH = H, SCALE = 1, SS_TAP = {value:-1}');
await Bun.write(path.join(dir, 'engine/post.ts'), 'export const DEFAULT_POST = {}');
await Bun.write(path.join(dir, 'kit/art.ts'), `
// Record how a drawing will be lit without touching canvas or WebGL.
export const smooth = null;
export function bake(w, h, _, { anchor: [ax, ay] = [.5, .5], rim, pad = 6 }) {
  if (pad) return { w, h, ax, ay, pad, rim };
  return { w, h, ax, ay, pad, rim, tex: { image: { width:w, height:h } }, u0:0, v0:0, u1:1, v1:1 };
}
export class Atlas {
  add(w, h, _, { anchor: [ax, ay], pad, rim }) { return { w, h, ax, ay, pad, rim }; }
}
`);
await Bun.write(path.join(dir, 'kit/stage.ts'), 'export const SOURCE = {}');
const { Squirrel, CAST, POSE, withPose, mixPose, poseKeys, headTurn, heldTurn, typing, walkTo } = await import(path.join(dir, 'kit/squirrel.ts'));
const { lightBank, charLight, rig, mixRig } = await import(path.join(dir, 'kit/light.ts'));
const { strike, sweep, compareAt, Flight, Path, follow, cam, wave } = await import(path.join(dir, 'kit/motion.ts'));
const { orbit, viewKeys, reach3, walk3 } = await import(path.join(dir, 'kit/spatial.ts'));
const { mixPost } = await import(path.join(dir, 'kit/color.ts'));
const close = (actual: number, expected: number, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} != ${expected}`);

// The same planted heel used in profile, now on a diagonal at a
// different scale. At rest in the set it should not follow the root.
{
  const scale = .74;
  let last: number | undefined, held = 0;
  for (let i = 0; i <= 360; i++) {
    const { position: [x, y, z], yaw, pose } = walk3(i / 120, 0, 3, [3, 2, -1], [-1, 2, 2], scale);
    close(y, 2);
    close(Math.sin(yaw), -.8);
    close(Math.cos(yaw), .6);
    const [dx, dy] = pose.plantN ?? [0, 0];
    const dist = Math.hypot(x - 3, z + 1) + dx * scale / 100;
    if (dy === 0 && pose.footN === 0) {
      if (last !== undefined) { close(dist, last); held++; }
      last = dist;
    } else last = undefined;
  }
  assert.ok(held > 80);
}
{
  const d = (a: number[], b = [0, 0, 0]) => Math.hypot(...a.map((x, i) => x - b[i]!));
  for (const [upper, lower] of [[1, 1], [1, .5], [.6, 1.3]]) {
    for (const target of [[0, 0, 0], [.1, 0, 0], [0, 1.2, 0], [-1, .1, .2], [2, 3, 4]]) {
      const { hand, elbow, short } = reach3([0, 0, 0], target, [0, -1, 0], upper, lower);
      close(d(elbow), upper);
      close(d(hand, elbow), lower);
      close(short, d(hand, target));
      close(short, Math.max(0, d(target) - upper - lower, Math.abs(upper - lower) - d(target)));
    }
  }
  const a = orbit([2, 0, 3], 7, Math.PI / 2, 0, 27), b = orbit([7, 0, 4], 5, 0, .4, 32);
  close(a.eye[0], 9);
  const marks = [[.5, a], [2, b]];
  const read = (t: number) => viewKeys(t, marks);
  close(d(read(0).eye, a.eye), 0);
  close(d(read(3).at, b.at), 0);
  close(read(3).fov, 32);
  close(d(read(.5001).eye, a.eye), 0);
  const mid = read(1.25);
  assert.ok(mid.fov > 27 && mid.fov < 32);
  read(.67);
  assert.deepEqual(read(1.25), mid);
}

// A move can spend most of its time slowing down and still join at
// equal speed. The four sides all need coverage between the key poses.
for (const p of [.19, .4, .83]) {
  close(sweep(0, p), 0);
  close(sweep(p, p), p);
  close(sweep(1, p), 1);
  for (const step of [-1e-5, 1e-5]) close((sweep(p + step, p) - p) / step, 3);
}
for (const from of ['top', 'bottom', 'left', 'right']) {
  const axis = ['top', 'bottom'].includes(from) ? 'y' : 'x';
  const size = axis === 'x' ? 1920 : 1080, forward = from === 'right' || from === 'bottom';
  for (const share of [.25, .5, .75]) {
    const o = { from, share, outFocus: size * .42, inFocus: size * .6 };
    close(compareAt(0, o).outgoing[axis], 0);
    close(compareAt(1, o).incoming[axis], 0);
    const m = compareAt(.5, o);
    close(m.k, share);
    close(o.outFocus + m.outgoing[axis], (m.edge + (forward ? 0 : size)) / 2);
    close(o.inFocus + m.incoming[axis], (m.edge + (forward ? size : 0)) / 2);
    assert.deepEqual(compareAt(.22, o), compareAt(.76, o));
    for (const focus of [-size, size / 2, size * 2]) for (let n = 0; n <= 240; n++) {
      const q = compareAt(n / 240, { from, share, outFocus: focus, inFocus: focus });
      for (const [shift, right] of [[q.outgoing[axis], !forward], [q.incoming[axis], forward]] as const) {
        const a = right ? q.edge : 0, b = right ? size : q.edge;
        assert.ok(a - shift >= -1e-6 && b - shift <= size + 1e-6);
      }
    }
  }
}
{
  const a = rig('hub'), b = rig('prize');
  for (const k of [0, .5, 1]) close(mixPost(a, b, k).bloom, a.post.bloom * (1 - k) + b.post.bloom * k);
  const trip = new Flight(Path.line({ x: 500, y: 520 }, { x: 1450, y: 520 }), 2, 5, { launch: .4, brake: .6 });
  close(trip.cruise, 380);
  for (const t of [3.4, 1, 2, 2.3, 2.4, 4.4, 4.7, 5, 6, 3.4]) {
    const p = trip.at(t);
    close((trip.at(t + 1e-5).x - trip.at(t - 1e-5).x) / 2e-5, p.speed);
    close(p.x, 500 + 950 * p.u);
    const wake = trip.wake(t);
    if (t > 2 && t < 5.24) close(wake.at(-1)!.x, p.x);
    else assert.equal(wake.length, 0);
  }
  const arc = new Flight(Path.arc(0, 0, 100, -1, 2), 0, 1, { launch: .9, brake: .7 });
  close(arc.at(.5625).u, .5625);
  close(arc.at(1).u, 1);
  assert.ok(arc.at(.57).angle > arc.at(.55).angle);
  const base = cam(300, 120, 1.3, .3, .6), anchor = { x: 429, y: 392 };
  for (const d of [.6, 1, 2.4]) {
    const c = follow(base, 2.5, (t: number) => trip.at(t), { depth: d, anchor, blur: 0, lag: 0 });
    const p = trip.at(2.5), s = c.zoom ** (1 / d) * d / (d + c.back);
    const x = (p.x - 960 - (c.x - 960) / d) * s, y = (p.y - 540 - (c.y - 540) / d) * s;
    close(960 + x * Math.cos(c.rot) - y * Math.sin(c.rot), anchor.x);
    close(540 + y * Math.cos(c.rot) + x * Math.sin(c.rot), anchor.y);
  }
  const at = (t: number) => trip.at(t);
  assert.ok(follow(cam(), 5, at).x < 1450);
  close(follow(cam(), 5.25, at).x, 1450);
  const from = { x: 0, y: 0 }, to = { x: 300, y: 400 };
  const hit = wave(3.12, 2, from, to, { speed: 500 });
  close(hit.crest, 500);
  close(hit.flash, 1);
  close(wave(12, 2, from, to).flash, 0);
  close(wave(12, 2, from, to).rise, 1);
  close(wave(2, 2, from, to, { angle: 0, speed: 300 }).age, -1);
}
const sq = Object.assign(Object.create(Squirrel.prototype), { spec: CAST.amber, slim: 1.04, headK: 1.1 });
// Each paw uncurls as it rises and returns to the same contact shape.
// The keys are targets for the paw centres, so curling leaves their path alone.
{
  const rest = { ...POSE.sitType, lean: .18, turn: 1, reachN: [221, -87], reachF: [198, -87] };
  const seen = new Set<string>();
  let prev = typing(rest, 0);
  for (let i = 0; i < 1440; i++) {
    const p = typing(rest, i / 240);
    for (const key of ['armN', 'armF'] as const) {
      const other = key === 'armN' ? 'armF' : 'armN', r = key === 'armN' ? 'reachN' : 'reachF';
      const a = p[key].curl;
      assert.ok(a >= 0 && a <= 1 && Math.abs(prev[key].curl - a) < .04);
      assert.equal(a === 1, p[r][1] === rest[r][1]);
      if (a < .9 && p[other].curl === 1) seen.add(key);
      if (a === 1 && p[other].curl === 1) seen.add('rest');
      const q = mixPose(p, rest, .5);
      assert.equal(q[key].curl, a / 2);
    }
    prev = p;
  }
  assert.equal(seen.size, 3);
}
const stretch = withPose(POSE.stand, { reachK: 1.6 });
const dist = ([x, y]: number[], [u, v]: number[]) => Math.hypot(x - u, y - v);
for (const view of ['front', 'side', 'back'] as const) for (const face of [-1, 1]) {
  const o = { scale: 0.64, face, view };
  const rest = sq.joints(50, 400, POSE.stand, o);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    for (const pose of [mixPose(POSE.stand, stretch, t), poseKeys(t, [[0, POSE.stand], [1, stretch]], 1)]) {
      const j = sq.joints(50, 400, pose, o);
      assert.ok(Math.abs(dist(j.shoulderF, j.elbowF) - dist(rest.shoulderF, rest.elbowF)) < 1e-6);
      assert.ok(Math.abs(dist(j.grip, j.wristN) - 12 * o.scale) < 1e-6);
    }
  }
  // The nose and the visible eye move through the old drawing boundaries.
  // Sample off-frame too, as a shutter can straddle the middle of a turn.
  const limit = view === 'front' ? 1 : 2;
  let previous = rest;
  for (let step = 1; step <= 480; step++) {
    const t = step / 480, turn = headTurn(t, limit, 0, .75, Math.round(t * 30) / 30);
    assert.equal(heldTurn(turn, .5), turn);
    const p = { ...POSE.stand, turn, pointN: t };
    const j = sq.joints(50, 400, p, o);
    assert.ok(dist(previous.eye, j.eye) < .75);
    assert.ok(dist(previous.nose, j.nose) < .85);
    assert.ok(dist(previous.tip, j.tip) < .5);
    previous = j;
  }
  assert.ok(Math.abs(dist(previous.tip, previous.wristN) - 56 * o.scale) < 1e-6);
  const x = rest.shoulderF[0] + face * (view === 'front' ? -1 : 1) * 170 * o.scale;
  const y = rest.shoulderF[1];
  assert.equal(sq.reach(50, 400, x, y, o, 'F', stretch).ok, false);
  const both = { ...stretch, reachKF: 1.4 };
  const far = sq.reach(50, 400, x, y, o, 'F', both);
  assert.ok(far.ok);
  assert.ok(dist(sq.joints(50, 400, { ...both, reachF: far.pt }, o).pawF, [x, y]) < 1e-6);
  // Pointing across the chest at the model in 08 uses the other paw.
  // In front view the elbow's hinge is mirrored, independently of face.
  const show = { ...both, pointF: 1, reachFw: .32 };
  const tx = rest.shoulderF[0] + face * 158 * o.scale;
  for (let i = 0; i <= 60; i++) {
    const k = i / 60, ty = y + 61 * k * o.scale;
    const p = mixPose(both, show, k);
    assert.ok(Math.abs((p.pointF ?? 0) - k) < 1e-7);
    const r = sq.reachTip(50, 400, tx, ty, o, p, 'F');
    const j = sq.joints(50, 400, { ...p, reachF: r.pt, reachFw: 1 }, o);
    assert.ok(r.ok && dist(j.tipF, [tx, ty]) < 1e-6);
  }
  assert.equal(sq.reachTip(50, 400, tx + face * 500, y, o, show, 'F').ok, false);
  const tap = { ...POSE.tap, reachNw: 0.4 };
  const [sx, sy] = sq.joints(50, 400, tap, o).shoulderN;
  // Approach a moving button, stay on it through the downstroke and lift clear.
  for (let frame = -10; frame <= 25; frame += 0.5) {
    const hit = strike(1 + frame / 60, 1);
    const edge = sx + face * (165 + 10 * hit.sink) * o.scale;
    const gap = frame < 0 ? 40 * (1 - hit.press) : Math.max(0, frame - 15) ** 2 / 4;
    const tx = edge - face * gap * o.scale;
    const ty = sy + 76 * o.scale;
    const r = sq.reachTip(50, 400, tx, ty, o, tap);
    const j = sq.joints(50, 400, { ...tap, reachN: r.pt, reachNw: 1 }, o);
    assert.ok(r.ok && dist(j.tip, [tx, ty]) < 1e-6);
  }
  for (const span of [0, 65, 95, 125, 165, 180, 210, 260]) {
    const tx = sx + face * span * o.scale, ty = sy + Math.sin(span) * 10 * o.scale;
    const r = sq.reachTip(50, 400, tx, ty, o, tap);
    const j = sq.joints(50, 400, { ...tap, reachN: r.pt, reachNw: 1 }, o);
    assert.equal(r.ok, span >= 65 && span <= 210);
    assert.equal(dist(j.tip, [tx, ty]), r.short);
    if (r.ok) assert.ok(r.short < 1e-6);
  }
}

// The legs can swing well clear of the floor, but a planted foot keeps its
// world mark. Cover a first step, a long walk, a run and the closing half step.
for (const [duration, distance] of [[4, 500], [3, -410], [2, 1080], [.4, 120], [1.3, -1550]] as const) {
  const o = { face: Math.sign(distance), view: 'side' };
  const rest = sq.joints(0, 0, POSE.stand, o);
  let planted = 0, bothUp = 0;
  let last = [NaN, NaN];
  for (let f = 0; f <= 600; f++) {
    const { x, pose } = walkTo(duration * f / 600, 0, duration, 0, distance);
    const j = sq.joints(x, 0, pose, o);
    if (!f || f === 600) assert.equal(x, f ? distance : 0);
    const marks = [NaN, NaN];
    for (const [i, side] of ['N', 'F'].entries()) {
      const plant = pose['plant' + side], heel = j['heel' + side];
      if (!plant || Math.abs(plant[1]) > 1e-6) continue;
      assert.ok(Math.abs(heel[1] - rest['heel' + side][1]) < .001);
      if (Number.isFinite(last[i])) {
        assert.ok(Math.abs(heel[0] - last[i]!) < .001);
        planted++;
      }
      marks[i] = heel[0];
    }
    if (j.heelN[1] < rest.heelN[1] - 9 && j.heelF[1] < rest.heelF[1] - 9) bothUp++;
    last = marks;
  }
  assert.ok(planted > 35);
  if (Math.abs(distance / duration) > 480) assert.ok(bothUp > 10);
}

// Lean into a touch without losing the soles. Also test the separate,
// shorter rise that keeps the front haunches on the walking feet.
const front = { view: 'front' };
const planted = sq.joints(0, 0, POSE.stand, front);
// The front feet pivot on the sole. The reflected toes should touch it.
assert.equal(planted.heelN[1], 0);
assert.equal(planted.heelF[1], 0);
for (let i = 0; i <= 360; i++) {
  const t = i / 360;
  const p = { ...POSE.stand, turn: t, lean: .24 * t, head: .25 * t };
  const j = sq.joints(0, 0, p, front);
  for (const heel of ['heelN', 'heelF']) assert.deepEqual(j[heel], planted[heel]);
  if (i === 360) assert.ok(j.neck[0] - planted.neck[0] > 50);
  for (const distance of [300, 1050]) {
    const { pose } = walkTo(t * 1.5, 0, 1.5, 0, distance);
    const z = sq.joints(0, 0, pose, front);
    for (const leg of ['N', 'F']) {
      const floor = planted['heel' + leg][1];
      assert.ok(Math.abs(z['heel' + leg][1] + pose['step' + leg] - floor) < .01);
    }
  }
}

// A weight shift should leave room for the contact shadow under the
// belly. Project the lower corners of frontShape through the draw transform.
for (const slim of [.86, 1.04, 1.22]) {
  const actor = new Squirrel({ ...CAST.amber, slim: slim / 1.04 });
  for (const lean of [-.3, -.16, 0, .16, .3]) {
    const p = { ...POSE.stand, turn: 1, lean };
    const { root, lean: rot, sy } = actor.solve(p, 'front');
    const floor = actor.joints(0, 0, p, front).heelN[1];
    for (const [x, y] of [[0, 11], [54, 5], [76, 2], [97, -4]] as const) {
      assert.ok(root[1] + x * slim * Math.abs(Math.sin(rot)) + y * sy * Math.cos(rot) <= floor);
    }
  }
}

// The wrist turns outward as the tucked paw uncurls, then comes back
// along the same arc. Sample the curve, including the instant it points up.
for (const face of [-1, 1]) {
  const view = { face, view: 'front' };
  const p = { ...POSE.stand, turn: 1, lean: .12, reachK: 1.3 };
  const target = sq.reachTip(0, 0, 236 * face, -235, view, { ...p, pointN: 1 });
  assert.ok(target.ok);
  let last: number[] | undefined, delta: number[] | undefined;
  for (let i = 0; i <= 120; i++) {
    const t = .5 - .5 * Math.cos(Math.PI * i / 60);
    const q = { ...p, pointN: Math.max(0, 2 * t - 1), reachN: target.pt, reachNw: t };
    const { wristN, elbowN, tip } = sq.joints(0, 0, q, view);
    assert.ok(dist(wristN, elbowN) > 14);
    if (last) {
      const d = [tip[0] - last[0], tip[1] - last[1]];
      if (delta) assert.ok(dist(d, delta) < 1.5);
      delta = d;
    }
    last = tip;
  }
}

// A setting sun draws an edge on its own side, the indoor counter on
// the opposite side. Move one into the other without a lighting cut.
const gold = rig('golden'), hub = rig('hub');
assert.ok(charLight(gold).dir[0] * gold.L[0] > 0);
assert.ok(charLight(hub).dir[0] * hub.L[0] < 0);
let lastDir = charLight(hub).dir;
for (let i = 1; i <= 240; i++) {
  const dir = charLight(mixRig(hub, gold, i / 240)).dir;
  assert.ok(dist(lastDir, dir) < .15);
  lastDir = dir;
}

// The in-betweens use a reusable drawing instead of either baked torso.
// Losing the rim on it makes the whole flank flash at the end of a turn.
for (const suit of [false, true]) {
  const actor = new Squirrel({ ...CAST.amber, gear: { suit } });
  const chest = suit ? actor.parts.suitFront : actor.parts.front;
  assert.ok(chest.rim > 0);
  const rims: number[] = [], sprites: { w: number; h: number }[] = [];
  const stage = {
    redraw: (w: number, h: number, x: number, y: number, _res: number, _paint: unknown, rim?: number) =>
      ({ w, h, ax: x / w, ay: y / h, pad: 6, rim: rim ?? 0 }),
    sprite(art: { w: number; h: number }, _x: number, _y: number, o: { sourceRim: number }) {
      sprites.push(art);
      if (art.w === chest.w && art.h === chest.h) rims.push(o.sourceRim);
    },
  };
  const turns = [0, .004, .5, .996, 1];
  for (const turn of turns)
    actor.draw(stage, 0, 0, { ...POSE.stand, turn }, { view: 'front', light: false, screen: true, flat: 1 });
  assert.deepEqual(rims, turns.map(() => chest.rim));

  // Even a tiny movement revealed the change of pixel grid at close range.
  // Match the size, anchor, padding and rim on both sides of the change.
  const rest = actor.parts.paw;
  assert.deepEqual(rest, actor.parts.pawPoint);
  if (!suit) assert.deepEqual(chest, actor.parts.quarter);
  sprites.length = 0;
  actor.draw(stage, 0, 0, { ...POSE.stand, turn: .5, armN: { ...POSE.stand.armN, curl: 1e-5 } },
    { view: 'front', light: false, screen: true, flat: 1 });
  for (const held of [chest, rest, actor.parts.footFront]) {
    const moving = sprites.find(a => a !== held && a.w === held.w && a.h === held.h);
    assert.deepEqual(moving, held);
  }

  if (!suit) {
    // Chest, vest and backpack straps have the same bounds. Check them
    // in drawing order so a matching chest cannot stand in for the gear.
    const dressed = new Squirrel({ ...CAST.amber, gear: { vest: true, backpack: true } });
    const layers = [dressed.parts.front, dressed.parts.vestFront, dressed.parts.straps];
    for (const turn of [0, .081, .9]) {
      sprites.length = 0;
      dressed.draw(stage, 0, 0, { ...POSE.stand, turn }, { view: 'front', light: false, screen: true, flat: 1 });
      const group = sprites.filter(a => a.w === chest.w && a.h === chest.h);
      assert.deepEqual(group, layers);
      group.forEach((a, i) => assert.equal(a === layers[i], turn === 0));
    }
  }

  // A table shared by several characters. The far hand can already
  // be above the chin. Queue each selected hand exactly once.
  for (const view of ['side', 'front', 'back']) for (const from of ['elbow', 'wrist']) {
    for (const arm of [undefined, 'F', 'N']) {
      const pose = { ...POSE.cheer, pointN: 1, turn: .92 };
      const o = { view, light: false, screen: true, flat: 1, alpha: .46 };
      const delayed = [arm !== 'N' && actor.parts.paw, arm !== 'F' && actor.parts.pawPoint].filter(Boolean);
      const waiting = () => sprites.filter(a => delayed.includes(a));
      sprites.length = 0;
      const inFront = actor.drawBehind(stage, 0, 0, pose, o, from, arm);
      assert.equal(waiting().length, 0);
      const before = sprites.length;
      inFront();
      assert.deepEqual(waiting(), delayed);
      const layers = (from === 'elbow' ? (suit ? 3 : 2) : 1) * (arm ? 1 : 2);
      assert.equal(sprites.length - before, layers);
    }
  }
}

const a = Object.freeze({ x: 20, y: 30, r: 60, color: '#ff0000', k: 0.25 });
const b = { x: 40, y: 50, r: 80, color: '#0000ff', k: 0.75 };
assert.deepEqual(lightBank(a, b), { x: 35, y: 45, r: 75, color: [0.25, 0, 0.75], k: 1 });
assert.equal(lightBank(a, b, a).k, 1);
assert.equal(lightBank({ ...a, k: 0 }, b).x, b.x);
assert.equal(lightBank({ ...a, k: 0 }, { ...b, k: 0 }).k, 0);
console.log('Nutlight turn, reach, gait and light checks passed');

// Pass an initialized code-video project to exercise the real meshes,
// camera and hierarchy with that project's installed version of three.
if (project) {
  for (const file of ['forms', 'world', 'squirrel3d'])
    await Bun.write(path.join(dir, 'kit', file + '.ts'), Bun.file(path.join(kit, file + '.ts')));
  await Bun.write(path.join(dir, 'kit/props.ts'), 'export const lgrad = null');
  const { World3D } = await import(path.join(dir, 'kit/world.ts'));
  const { Squirrel3D } = await import(path.join(dir, 'kit/squirrel3d.ts'));
  const { Loft, Ribbon3D, Stroke3D } = await import(path.join(dir, 'kit/forms.ts'));
  const world = new World3D({}, rig('hub'));
  const parent = world.group();
  parent.position.set(5, .6, -3);
  parent.rotation.y = .32;
  parent.scale.setScalar(1.6);
  const sq = new Squirrel3D(world, { ...CAST.coral, gear: { glasses: true, hat: true, vest: true } });
  parent.add(sq.root);
  sq.root.position.set(-4, 1, 2);
  sq.root.rotation.y = .98;
  sq.root.scale.setScalar(.61);
  const d = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]!));
  for (const j of [0, .001, .4, .99, 1]) {
    const a = sq.point(sq.root, [-.79, 2.3, 1.54]), b = sq.point(sq.root, [.5, 1.92, 1.06]);
    const p = { ...POSE.stand, pointN: j, pointF: 1 - j };
    sq.pose(p, { tipN: a, tipF: b, watch: a });
    close(d(sq.point(sq.near.tip), a), 0);
    close(d(sq.point(sq.far.tip), b), 0);
    sq.pose(p, { pawN: a, pawF: b });
    close(d(sq.point(sq.near.palm), a), 0);
    close(d(sq.point(sq.far.palm), b), 0);
  }
  sq.pose(POSE.stand, { pawN: [30, -50, 88] });
  assert.ok(sq.near.short > 1);
  const shape = (p: unknown) => {
    sq.pose(p);
    return [sq.point(sq.head), sq.point(sq.near.tip), ...[sq.tail.children[0].geometry, sq.near.arm].map(g =>
      [g.attributes.position.array.slice(), g.attributes.normal.array.slice()])];
  };
  const before = shape(POSE.shrug);
  for (const p of Object.values(POSE)) shape(p);
  assert.deepEqual(shape(POSE.shrug), before);
  const a = new Loft([[0, 0], [1, .5], [2, 0]]);
  const b = new Ribbon3D([[[0, 0, -1], [0, 0, 1], .1], [[0, 1, -1], [0, 1, 1], .5]]);
  const c = new Stroke3D([[0, 0, 0, 0], [0, 1, 0, .3], [0, 1.1, 1, .1]]);
  for (const g of [a, b, c]) {
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const v = [position.getX(i), position.getY(i), position.getZ(i)];
      assert.ok(d(v, g.boundingSphere.center.toArray()) <= g.boundingSphere.radius + 1e-6);
      close(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)), 1);
    }
  }
  world.view(orbit([0, 2, 0], 9, 0));
  const centre = world.screen([0, 2, 0]);
  close(centre.x, 960); close(centre.y, 540); close(centre.depth, 9);
  assert.equal(centre.visible, true);
  assert.equal(world.screen([0, 2, 20]).visible, false);
  const copies = world.repeat(world.ball([0, 0, 0], .5, '#574267'), 30, (o: any, i: number) => o.position.x = i);
  assert.equal(copies.count, 30);
  assert.equal(copies.instanceMatrix.array[29 * 16 + 12], 29);
  let freed = 0;
  for (const resource of [copies, copies.material, copies.geometry, sq.near.eye.mesh.material])
    resource.addEventListener('dispose', () => freed++);
  world.dispose();
  assert.equal(freed, 4);
  console.log('Nutlight mesh, camera, transformed contact, seek and resource checks passed');
}
