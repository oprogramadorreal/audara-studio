import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

// One key, one packet: from a warm desk out to the city that answers it (reference 05).
const R = N.rig('cabin'), O = N.rig('city'), k = R.c, u = O.c;
const kit = N as any;                       // what only one of the two kits has
const PRESS = 1.7, SENT = 1.95, ARRIVE = 6.1;

const ROOF = { peak: 0.53, drop: 140, back: [-690, -30] as N.Pt, thickness: 46 };
const EAVE: N.Pt = [34, 318], WIDE = 1122, RISE = 392;
const ROOM = { x0: 84, x1: 1070, ceiling: 30, floor: 846, floorRight: 772, floorBack: 712, inset: 74, floorRows: 5,
  lamp: { x: 600, y: 356, r: 640 }, seed: 5 };
const DESK = 604, SEAT: N.Pt = [590, 660], KEYS: N.Pt = [686, DESK];

/** The road's course: world point and depth, from the router to the tower. */
const WAY: [number, number, number][] = [[934, 594, 1], [1000, 600, 1], [1080, 630, 1], [1200, 686, 1.4], [1350, 738, 2], [1500, 760, 2.6],
  [1630, 756, 3.1], [1712, 734, 3.4], [1720, 704, 3.5], [1650, 682, 3.5], [1560, 668, 3.5]];

export default class Home extends Scene {
  st = new N.Stage(this.ctx, R);
  pip = new N.Squirrel(N.CAST.amber, { height: 860 });
  clouds = N.bakeAt(1500, 420, 750, 420, c => { c.translate(-750, -420); N.paintCloudBank(c, 1500, 420, O, { seed: 4, lit: N.mixs(u.cloudLit, u.paper, .12), light: [.5, -1] }); }, { res: .7 });
  sky = new N.Horizon(O, { horizon: 760, sun: false, seed: 12 });
  far = N.bakeAt(1500, 760, 0, 420, c => {
    c.translate(0, -420);
    N.paintRidge(c, 1500, 760, O, { base: N.mixs(u.towerHaze, u.towerFar, .5), lit: u.towerHaze, knots: [[0, .3], [.2, .16], [.38, .3], [.6, .1], [.8, .26], [1, .16]], rugged: .7, sun: .8, seed: 9 });
  });
  small = [[52, 420, .82, 3], [40, 340, .86, 5], [92, 560, .7, 8], [60, 460, .78, 13], [120, 520, .62, 21]].map(([w, h, far, seed]) =>
    N.bakeAt(w! + 30, h! + 60, w! / 2 + 15, h! + 60, c => {
      c.translate(-w! / 2 - 15, -h! - 60);
      N.paintCylinder(c, O, { x: 15, top: 60, w: w!, bottom: h! + 60, far, slits: 1, density: .6, mist: true, seed, tiers: [60 + h! * .34] });
    }));
  giant = N.bakeAt(540, 1290, 270, 0, c => {
    c.translate(-270, 0);
    N.paintCylinder(c, O, { x: 30, top: -60, w: 480, bottom: 1290, far: .1, slits: 3, density: .62, warm: .3, cap: 'none', tiers: [330, 760], step: 20, seed: 6, mist: true });
  });
  mid = N.bakeAt(270, 1030, 135, 110, c => {
    c.translate(-135, -110);
    N.paintCylinder(c, O, { x: 28, top: 110, w: 214, bottom: 1030, far: .3, slits: 2, density: .62, warm: .3, tiers: [420, 700], step: 12, seed: 14, mist: true });
  });
  drum = N.bakeAt(420, 720, 210, 90, c => {
    c.translate(-210, -90);
    N.paintCylinder(c, O, { x: 40, top: 90, w: 340, bottom: 720, far: .16, slits: 3, density: .66, warm: .35, tiers: [300], step: 44, seed: 23, mist: true });
  });
  right = N.bakeAt(330, 900, 165, 70, c => {
    c.translate(-165, -70);
    N.paintCylinder(c, O, { x: 20, top: 70, w: 290, bottom: 900, far: .12, slits: 3, density: .6, warm: .3, tiers: [420], step: 14, seed: 31, mist: true });
  });
  // the valley under the towers: mist, and dark shrubs in the shade of the deck
  mist = [[1500, 190, 3], [1300, 150, 8]].map(([w, d, seed]) => N.bakeAt(w!, d! * 2.6, w! / 2, d! * 1.3, c => {
    N.paintMist(c, O, N.Path.through([{ x: -w! / 2 + d!, y: d! * .2 }, { x: -w! * .16, y: -d! * .1 }, { x: w! * .2, y: d! * .14 }, { x: w! / 2 - d!, y: -d! * .04 }]), d! * .62, { base: u.towerHaze, lit: N.mixs(u.towerHaze, u.skyLow, .4), accent: N.mixs(u.towerHaze, u.skyLow, .8), seed, alpha: .8 });
  }, { res: .5 }));
  under = N.bakeAt(900, 300, 0, 300, c => {
    c.translate(0, -300);
    N.paintBushes(c, 900, 300, 60, { base: N.mixs(u.leafNear, u.leafTeal, .7), lit: N.mixs(u.leafTeal, u.leafTealLit, .5), seed: 41, r: [34, 66], light: [.5, -1] });
  });
  loops = [
    N.Path.through([{ x: 1210, y: 206 }, { x: 1390, y: 226 }, { x: 1492, y: 268 }, { x: 1520, y: 330 }, { x: 1512, y: 440 }]),
    N.Path.through([{ x: 1060, y: 512 }, { x: 1190, y: 528 }, { x: 1320, y: 556 }, { x: 1416, y: 596 }, { x: 1444, y: 640 }]),
    N.Path.through([{ x: 1590, y: 296 }, { x: 1700, y: 290 }, { x: 1768, y: 314 }, { x: 1710, y: 342 }, { x: 1590, y: 352 }]),
  ];
  decks = this.loops.map((p, i) => N.bakeTrack(O, p, { scale: () => [.8, 1, .6][i]!, piers: 0 }));
  cliff = N.bakeAt(640, 470, 0, 470, c => {
    c.translate(0, -470);
    N.paintRidge(c, 640, 470, O, { base: N.mixs(u.structDeep, u.towerHaze, .25), lit: N.mixs(u.towerHaze, u.deckLit, .3), knots: [[0, .1], [.22, .12], [.4, .34], [.62, .42], [.72, .8], [1, .96]], rugged: .9, forest: 90, sun: .8, seed: 4 });
  });
  firs = N.bakeAt(1000, 330, 0, 330, c => {
    c.translate(0, -330);
    N.paintPines(c, 1000, 330, { base: N.mixs(u.leafNear, u.leafTealLit, .16), lit: N.mixs(u.leafTealLit, u.structDeep, .4), n: 19, hr: [90, 300], light: [.7, -1], litK: .5, seed: 8 });
  }, { flex: { root: [500, 0], tip: [500, -300], sway: 5 } } as any);
  house = N.bakeAt(1330, 1130, 100, 40, c => {
    c.save();
    c.translate(...EAVE); c.clip(N.gable(WIDE, RISE, ROOF).cut(620)); c.translate(-EAVE[0], -EAVE[1]);
    N.paintInterior(c, R, ROOM);
    this.furnish(c);
    c.restore();
    N.paintSlabEdge(c, R, 60, 1112, 848, 44, { rightY: 770, litTop: true });
    for (const [a, b, w] of [[[1052, 420], [1052, 772], 42], [[92, 330], [92, 846], 46], [[886, 806], [886, 1080], 40], [[1076, 800], [1076, 1080], 44], [[1062, 826], [900, 962], 30]] as [N.Pt, N.Pt, number][])
      N.paintBeam(c, R, a, b, w, { pins: true });
    c.translate(...EAVE);
    N.paintGable(c, R, WIDE, RISE, ROOF);
  }, { res: 1.45 });
  chair = N.bakeAt(150, 210, 75, 200, c => N.paintChairBack(c, R, .74), { res: 2 });
  shade = N.bakeAt(130, 76, 65, 26, c => N.paintPendant(c, R, .92, { crown: 25 }), { res: 2 });
  ivy = N.bakeAt(120, 250, 60, 20, c => {
    N.paintVine(c, R, N.Path.through([{ x: -8, y: 0 }, { x: 12, y: 60 }, { x: 2, y: 128 }, { x: 14, y: 206 }]), { size: 17, seed: 6, edge: k.leafLit });
  }, { res: 1.7, flex: { root: [0, 0], tip: [14, 206], sway: 5 } } as any);
  shrubs = N.bakeAt(1260, 330, 0, 330, c => {
    c.translate(0, -330);
    N.paintBushes(c, 1260, 330, 96, { base: N.mixs(k.leafTeal, k.plant, .45), lit: N.mixs(k.leafWarm, k.warmLight, .16), seed: 12, r: [34, 70], light: [-.2, -1] });
  }, { flex: { root: [630, 0], tip: [630, -230], sway: 4 } } as any);
  near = N.bakeAt(900, 640, 0, 640, c => {
    c.translate(0, -640);
    N.paintBushes(c, 900, 640, 210, { base: u.leafNear, lit: u.leafTealLit, seed: 3, r: [120, 190], light: [.8, -.6], litK: .8 });
  }, { flex: { root: [300, 0], tip: [300, -430], sway: 9 } } as any);
  page = N.codePage(12);

  /** The room, back to front. */
  furnish(c: N.C2) {
    N.paintCabinet(c, R, [112, 252, 226, 466], { rows: 4, cols: 2, fill: (g, { w, h, row, col, random }) => {
      if (row === 3) return;
      if ((row + col) % 3 === 2) { g.translate(-w * .2, 0); N.paintSmallPlant(g, R, .62, 3 + row); g.translate(w * .2, 0); g.translate(w * .06, 0); N.paintBookRow(g, R, w * .42, h * .8, 7 + row); return; }
      g.translate(-w / 2, 0); N.paintBookRow(g, R, w * (.72 + .26 * random()), h * .84, 10 * row + col);
    } });
    const put = (x: number, y: number, draw: () => void) => { c.save(); c.translate(x, y); draw(); c.restore(); };
    put(176, 252, () => N.paintSmallPlant(c, R, .9, 4));
    put(300, 252, () => N.paintSmallPlant(c, R, .85, 8));
    const view = (x: number, y: number, w: number, h: number, seed: number) => {
      N.relief(c, R, N.rr(x, y, w, h, 3), [x, y, w, h], k.woodDark, { edge: 3 });
      c.fillStyle = k.paper; c.fillRect(x + 6, y + 6, w - 12, h - 12);
      N.paintInset(c, [x + 13, y + 13, w - 26, h - 26], [260, 200, (g: N.C2) => N.paintValley(g, 260, 200, O, { sun: .5, horizon: .74, relief: 88, seed }), {}] as any);
    };
    view(396, 346, 58, 92, 3); view(664, 336, 74, 104, 5); view(764, 312, 112, 132, 8);
    N.paintCabinet(c, R, [346, 612, 92, 108], { rows: 2, cols: 1 });
    put(384, 612, () => N.paintSmallPlant(c, R, .85, 5));
    // the desk
    N.paintCabinet(c, R, [770, 616, 124, 118], { rows: 3, cols: 1 });
    N.paintBeam(c, R, [980, 616], [980, 752], 26); N.paintBeam(c, R, [560, 616], [560, 724], 22);
    N.paintSlabEdge(c, R, 536, 1004, DESK, 17, { col: k.wood, litTop: true });
    put(752, DESK, () => N.paintMonitor(c, R, 150, 94, { light: true }));
    put(KEYS[0], KEYS[1], () => N.paintKeyboard(c, R, 78));
    put(846, DESK, () => N.paintSmallPlant(c, R, .74, 6));
    put(898, DESK, () => N.paintRouter(c, R, 82));
    put(972, DESK, () => N.paintDeskLamp(c, R, .96));
    // the rug, then what stands on the floor
    for (const [r, ink] of [[1, k.book1], [.9, k.lampShade], [.84, k.windowWarm], [.68, k.book1], [.52, k.windowWarm], [.4, k.wallLit]] as const) {
      c.fillStyle = ink; c.fill(N.ell(606, 766, 214 * r, 27 * r));
    }
    put(214, 806, () => N.paintReadingChair(c, R, .94));
    put(880, 776, () => N.paintPottedPlant(c, R, .44, 4));
    put(1000, 766, () => N.paintPottedPlant(c, R, .52, 7));
  }

  /** How far along the road the post stands. */
  postOn(p: N.Path) { let best = 0, d = 1e9; for (let s = 0; s < Math.min(p.len, 400); s += 2) { const q = p.at(s), e = Math.hypot(q.x - 1080, q.y - 630); if (e < d) { d = e; best = s; } } return best; }

  override dispose() { this.st.dispose(); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, pip } = this, t = f.lt;
    const base = N.camKeys(t, [[0, N.cam(640, 566, 2.5)], [SENT, N.cam(664, 562, 2.4)], [4.2, N.cam(1010, 600, 1.45)], [ARRIVE + .4, N.cam(960, 540, 1)], [9, N.cam(960, 540, 1)]]);
    st.cam = kit.hover ? kit.hover(base, t, .7) : base;
    const s = st.begin(out) as any; s?.stir?.(t);
    // the city, far to near
    this.sky.draw(st, t);
    N.drawMoonR3(st, O, 1722, 100, 40, { depth: 14 });
    st.sprite(this.clouds, 1385, 580, { depth: 11, haze: 0 });
    st.sprite(this.far, 560, 860, { depth: 9 });
    const spots = [[1392, 900, 7], [1330, 880, 7.6], [1792, 920, 6], [1700, 930, 6.6], [1690, 960, 5.4]] as const;
    spots.forEach(([x, y, depth], i) => st.sprite(this.small[i]!, x, y, { depth }));
    const answer = N.smootherstep(ARRIVE, ARRIVE + 1.4, t);
    st.sprite(this.decks[2]!, 0, 0, { depth: 4.2 });
    N.drawTube(st, O, this.loops[2]!, t, { width: 7, segments: true, packets: { n: 4, speed: 46, size: 11, seed: 5 }, depth: 4.2 });
    st.sprite(this.mid, 1546, 130, { depth: 4.2 });
    st.sprite(this.decks[0]!, 0, 0, { depth: 3.2 });
    N.drawTube(st, O, this.loops[0]!, t, { width: 9, segments: true, packets: { n: 6, speed: 62, size: 15, seed: 2 }, depth: 3.2 });
    st.sprite(this.giant, 1050, -200, { depth: 3.2 });
    st.sprite(this.mist[1]!, 1560 - 10 * t, 960, { depth: 3.7, alpha: .8 });
    st.sprite(this.right, 1922, 300, { depth: 3 });
    st.sprite(this.cliff, 1000, 1110, { depth: 2.7 });
    st.sprite(this.decks[1]!, 0, 0, { depth: 3 });
    N.drawTube(st, O, this.loops[1]!, t, { width: 11, segments: true, packets: { n: 6, speed: 70, size: 18, seed: 9 }, depth: 3 });
    st.sprite(this.drum, 1506, 452, { depth: 3.4 });
    N.drawWindowGlow(st, O, 1506, 640, 330, 380, { depth: 3.4, k: answer * .9, col: u.windowWarm });
    N.drawWindowGlow(st, O, 1546, 420, 220, 560, { depth: 4.2, k: answer * .5 });
    st.sprite(this.mist[0]!, 1500 + 14 * t, 1000, { depth: 2.6, alpha: .85 });
    st.sprite(this.under, 250, 1100, { depth: 1.25 });
    st.sprite(this.firs, 1010, 1130, { depth: 1.5 });
    // the road: each point of it stands at its own depth
    const road = N.Path.through(WAY.map(([x, y, d]) => { const p = st.project(x, y, d); return st.unproject(p.x, p.y, 1); }));
    const sent = N.smootherstep(0, 1, N.clamp((t - SENT) / (ARRIVE - SENT)));
    // the house
    N.drawTube(st, R, road, t, { width: 15, segments: true, packets: { n: 11, speed: 84, size: 25, seed: 4 }, s0: this.postOn(road) - 60 });
    st.sprite(this.house, 0, 0);
    // in front of the post it stands in the room, beyond it the wall hides what lies behind
    const edge = st.project(1080, 630, 1), post = this.postOn(road);
    N.drawTube(st, R, road, t, { width: 15, segments: true, packets: { n: 11, speed: 84, size: 25, seed: 4 }, s1: post + 46, clip: { x: edge.x - 6000, y: edge.y, r: 6000 } });
    const blink = N.window01(t, PRESS + .04, PRESS + .5, .06, .3);
    N.drawCode(st, R, this.page, 752 - 75, DESK - 140, 150, 94, { typed: 160 + 18 * Math.min(t, PRESS), cw: 4.3, lh: 8.6, k: 1 + .25 * blink, cursor: true, t });
    st.sprite(this.ivy, 306, 236);
    const swing = N.sway(t, .016, 5.2, 3);
    st.line([{ x: 600, y: 226 }, { x: 600 + 78 * Math.sin(-swing), y: 300 }], 2.4, k.structDeep);
    st.sprite(this.shade, 600 + 78 * Math.sin(-swing), 302, { rot: swing });
    N.drawLampLight(st, R, 600 + 78 * Math.sin(-swing), 332, { k: .8, dir: Math.PI / 2, len: 280, spread: 1.1, pool: { x: 606, y: 764, rx: 240, ry: 30 } });
    N.drawLampLight(st, R, 941, 481, { k: .7, dir: 2.03, len: 130, spread: .8 });

    // the squirrel: types, sends, and watches it go
    const o: N.SqDrawOpts = { view: 'side', scale: .56, sources: [{ x: 560, y: 330, color: k.lampLight, r: 620, k: 1, wash: .1, rim: 3.4, width: 4, backlight: true }, { x: 752, y: 520, color: k.screenGlow, r: 150, k: .35 }] };
    const act = (t: number) => {
      const lift = N.window01(t, PRESS - .34, PRESS - .02, .2, .07), tap = N.window01(t, PRESS - .03, PRESS + .26, .04, .2);
      const busy = 1 - N.smootherstep(PRESS - .62, PRESS - .36, t), done = N.smootherstep(PRESS + .35, PRESS + 1.0, t);
      const far: N.Pt = [KEYS[0] - 2, KEYS[1] - 12], hand: N.Pt = [KEYS[0] - 16 + 16 * (lift + tap), KEYS[1] - 10 - 22 * lift + 2 * tap];
      let p: N.SqPose = { ...N.POSE.sitType, reachN: pip.reach(...SEAT, ...hand, o).pt, reachF: pip.reach(...SEAT, ...far, o, 'F').pt };
      p = N.alive(N.typing(p, t, busy), t, 5, 1, [3.05]);
      p = N.express(p, 'eager', .8 * done);
      const at = road.atU(N.clamp(sent)), x = N.lerp(752, Math.min(at.x, 1500), done), y = N.lerp(520, at.y, done);
      return pip.watch(...SEAT, x, y, o, p, .35 + .5 * done);
    };
    const pose = kit.perform ? kit.perform(act)(t) : act(t);
    pip.draw(st, ...SEAT, pose, o);
    st.sprite(this.chair, 572, 738);

    // the packet
    if (t > SENT && t < ARRIVE + .3) {
      const a = road.atU(sent), b = road.atU(Math.max(0, sent - .035)), gone = 1 - N.smootherstep(ARRIVE - .1, ARRIVE + .3, t);
      N.drawPacket(st, R, a.x, a.y, 19 - 5 * sent, k.packet, 1.2 * gone, { rot: a.angle });
      N.drawPacket(st, R, b.x, b.y, 15 - 4 * sent, k.conduitGlow, gone, { rot: b.angle });
    }
    st.glow(912, 588, 30, k.slot, { gain: .9 * N.window01(t, PRESS + .08, SENT + .2, .08, .3) });
    st.sprite(this.shrubs, 60, 1150, { depth: .97 });
    st.sprite(this.near, -170, 1170, { depth: .74, blur: .8 });
    return st.end({ exposure: 1.06 });
  }
}
