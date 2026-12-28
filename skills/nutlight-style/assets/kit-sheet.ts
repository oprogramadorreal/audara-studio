// The kit's picture catalogue: the cast, what they can do, and what every painter paints, each under its name. A page a
// second, in the order of PAGES. The `sheet-*.jpg` in kit/ are its frames. After a change to the kit copy this file into
// a video's scenes, give it a second a page in timeline.ts, and save a still from the middle of each over the old one,
// as a JPEG. A rig of your own in PAGES shows the catalogue in your video's light. (`sheet-places.jpg` isn't drawn here:
// it is a still from each of the examples, put together.)
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import { F, font } from '../../../src/engine/type';
import * as N from '../../../src/nutlight';

type Paint = (c: CanvasRenderingContext2D, R: N.Rig) => unknown;
/** What it is called, what paints it, and how many cells it takes. */
type Item = readonly [name: string, paint: Paint, cells?: number];
type Draw = (st: N.Stage, t: number) => void;
/** Words under a drawing: their middle, their foot, and the most room they have. */
type Label = readonly [text: string, x: number, y: number, room: number];
interface Page { labels: Label[]; panels: (readonly [number, number, number, number])[]; draw: Draw; free?: () => void }

const row = (c: CanvasRenderingContext2D, step: number, draw: readonly (() => unknown)[]) =>
  draw.forEach((d, i) => { c.save(); c.translate(i * step, 0); d(); c.restore(); });

// ------------------------------------------------------------------------------------------------------------ props
const PROPS: Item[] = [
  ['paintPage', (c, R) => N.paintPage(c, R, 110, 140)],
  ['paintPage, picture', (c, R) => N.paintPage(c, R, 130, 160, { picture: (c, w, h) => { c.fillStyle = R.c.screen; c.fillRect(0, 0, w, h); [.3, .5, .42, .8].forEach((v, i) => { c.fillStyle = i === 3 ? R.c.windowWarm : R.c.holo; c.fillRect(w * (.14 + .2 * i), h * (.9 - v), w * .13, h * v); }); }, lines: 3 })],
  ['paintOpenBook', (c, R) => N.paintOpenBook(c, R, 190)],
  ['paintOpenBook, pages', (c, R) => N.paintOpenBook(c, R, 190, { pages: true })],
  ['paintBooks', (c, R) => N.paintBooks(c, R, 120)],
  ['paintBookRow', (c, R) => N.paintBookRow(c, R, 260, 84, 4)],
  ...(['lamp', 'globe', 'acorns', 'clock', 'picture', 'sand', 'plant', 'vase'] as const).map((kind): Item =>
    [`paintKeepsake '${kind}'`, (c, R) => N.paintKeepsake(c, R, kind, 100)]),
  ['paintPicture, print: peaks, planet, leaf, sea, acorn', (c, R) => row(c, 108, (['peaks', 'planet', 'leaf', 'sea', 'acorn'] as const).map((print) => () => N.paintPicture(c, R, [0, 0, 92, 116], { print }))), 2],
  ['paintMug', (c, R) => N.paintMug(c, R, 1)],
  ['paintDeskLamp', (c, R) => N.paintDeskLamp(c, R, 1)],
  ['paintPendant', (c, R) => N.paintPendant(c, R, 1)],
  ['paintPottedPlant', (c, R) => N.paintPottedPlant(c, R, 1)],
  ['paintSmallPlant', (c, R) => N.paintSmallPlant(c, R, 1)],
  ['paintDaisy', (c, R) => N.paintDaisy(c, R, 190, 40)],
  ['paintMonitor', (c, R) => N.paintMonitor(c, R, 240, 150)],
  ['paintNotebook', (c, R) => N.paintNotebook(c, R, 220)],
  ['paintNotebook, back', (c, R) => N.paintNotebook(c, R, 220, { back: true })],
  ['paintKeyboard', (c, R) => N.paintKeyboard(c, R, 170)],
  ['paintRouter', (c, R) => N.paintRouter(c, R, 110)],
  ['paintAcorn', (c, R) => N.paintAcorn(c, R, 44)],
  ['paintCrate', (c, R) => N.paintCrate(c, R, 150, 100)],
  ['paintGear', (c, R) => N.paintGear(c, R, 90)],
  ['paintWheel', (c, R) => N.paintWheel(c, R, 60)],
  ['paintLadder', (c, R) => N.paintLadder(c, R, 260)],
  ['paintRug', (c, R) => N.paintRug(c, R, 150)],
  ['paintLeaf', (c, R) => N.paintLeaf(c, 0, 0, 120, 58, .3, R.c.leafMid, { lit: R.c.plantLit })],
  ['paintPetal', (c, R) => N.paintPetal(c, R, 90)],
  ['paintVine', (c, R) => N.paintVine(c, R, N.Path.bezier({ x: 0, y: 0 }, { x: 70, y: 90 }, { x: 130, y: -40 }, { x: 210, y: 70 }))],
  ['paintFolk', (c, R) => row(c, 86, (['sit', 'stand'] as const).map((pose, i) => () => N.paintFolk(c, R, 0, 0, 1, { pose, fur: i ? 'tan' : 'amber' })))],
  ['paintWindowLight', (c, R) => N.paintWindowLight(c, R, [-60, 0, 120, 190])],
  ['paintRays', (c, R) => N.paintRays(c, R, [0, 0], [-90, 210], 40, { endWidth: 120 })],
];

// ------------------------------------------------------------------------------------------- halls, rooms and machines
const HALLS: Item[] = [
  ['paintWorktop', (c, R) => N.paintWorktop(c, R, 420, { cabinet: 150 })],
  ['paintWorkstation', (c, R) => N.paintWorkstation(c, R, 420)],
  ['paintConsole', (c, R) => N.paintConsole(c, R, 420)],
  ['paintReadout, diagram: orbit, network, wire, bars, pie, ring …', (c, R) => row(c, 420, (['orbit', 'network'] as const).map((diagram) => () => N.paintReadout(c, R, 400, 240, { diagram }))), 2],
  ['paintTelemetry', (c, R) => N.paintTelemetry(c, R, 560, 210), 2],
  ['paintGlass', (c, R) => N.paintGlass(c, R, 240, 160, (g) => { g.fillStyle = R.c.windowWarm; g.fillRect(28, 34, 110, 12); g.fillStyle = R.c.paper; for (const y of [66, 88, 110]) g.fillRect(28, y, 184 - y * .4, 7); })],
  ['paintCabinet, fill, label', (c, R) => N.paintCabinet(c, R, [0, 0, 420, 360], { rows: 3, cols: 3, fill: (c, { row, col, w, h }) => { if (row === 2) return false; if ((row + col) % 2) N.paintBookRow(c, R, w * .84, h * .72, row + col); else N.paintKeepsake(c, R, (['globe', 'plant', 'clock', 'lamp'] as const)[row + col] ?? 'vase', h * .68); return true; }, label: (_, col) => ['A – H', 'I – P', 'Q – Z'][col] })],
  ['paintVitrine', (c, R) => N.paintVitrine(c, R, 170, 260, (c) => N.paintSmallPlant(c, R, 1))],
  ['paintChairBack', (c, R) => N.paintChairBack(c, R)],
  ['paintLowChair', (c, R) => N.paintLowChair(c, R)],
  ['paintHighChair', (c, R) => N.paintHighChair(c, R)],
  ['paintArmchair', (c, R) => N.paintArmchair(c, R)],
  ['paintReadingChair', (c, R) => N.paintReadingChair(c, R)],
  ['paintPlatform', (c, R) => N.paintPlatform(c, R, 240, 70, 50)],
  ['paintChip', (c, R) => N.paintChip(c, R, 120, { core: true })],
  ['paintRack', (c, R) => N.paintRack(c, R, 130, 300)],
  ['paintRackWall', (c, R) => N.paintRackWall(c, R, { x: 0, y: 0, w: 420, h: 300 })],
  ['paintHangModule', (c, R) => { c.beginPath(); c.rect(-40, -330, 260, 420); c.clip(); N.paintHangModule(c, R, 130, 190); }],
  ['paintHallRing', (c, R) => N.paintHallRing(c, R, { cx: 0, cy: 0, rx: 300, ry: 80 })],
  ['paintCylinder', (c, R) => N.paintCylinder(c, R, { x: 0, top: 60, w: 180, bottom: 420, cap: 'dome', slits: 5 })],
  ['paintGripper', (c, R) => N.paintGripper(c, R, [30, -170], [170, -150], 1, 45)],
  ['paintConveyor', (c, R) => N.paintConveyor(c, R, 420)],
  ['paintPress, paintPressRam', (c, R) => { N.paintPress(c, R, 240, 300); c.translate(0, -150); N.paintPressRam(c, R, 130); }],
  ['paintMoldShelf', (c, R) => N.paintMoldShelf(c, R, 260, 240)],
  ['paintRail', (c, R) => N.paintRail(c, R, 420, 120)],
  ['paintStairs', (c, R) => N.paintStairs(c, R, [0, 0], [230, 260], 18, 70)],
  ['paintBalcony', (c, R) => N.paintBalcony(c, R, { cx: 0, y: 0, rx: 280, ry: 70, th: 40, lamps: 'strip' })],
  ['paintSlabEdge', (c, R) => N.paintSlabEdge(c, R, 0, 420, 0, 26, { litTop: true })],
  ['paintArches', (c, R) => N.paintArches(c, R, { x0: 0, x1: 640, y: 0, base: 210, n: 3, lamps: 3, rail: true })],
  ['paintArchWall', (c, R) => N.paintArchWall(c, R, { x: 0, y: 0, w: 420, h: 420, ox0: 120, ox1: 300, spring: 190, obottom: 420 })],
  ['paintOpening', (c, R) => N.paintOpening(c, R, 420, 280, { inside: (c) => { c.fillStyle = R.c.skyMid; c.fillRect(0, 0, 420, 280); N.paintDepths(c, R, { from: 0, to: 420, top: 0, foot: 280 }); } })],
  ['paintInterior', (c, R) => N.paintInterior(c, R, { x0: 0, x1: 760, ceiling: 0, floor: 420, inset: 60, lamp: { x: 420, y: 150, r: 380 }, window: { x: 120, y: 120, w: 150, h: 170 } })],
  ['paintGable', (c, R) => N.paintGable(c, R, 420, 170)],
  ['paintBeam', (c, R) => N.paintBeam(c, R, [0, 0], [260, -90], 34)],
  ['paintFloor', (c, R) => { c.beginPath(); c.rect(460, 600, 1000, 420); c.clip(); N.paintFloor(c, R, 600); }],
  ['paintDepths', (c, R) => { c.beginPath(); c.rect(0, 0, 760, 420); c.clip(); N.paintDepths(c, R, { from: 0, to: 760, top: 0, foot: 420 }); }],
];

// ------------------------------------------------------------------------------------------------------ out of doors
const TOWERS = ['slab', 'setback', 'peak', 'round', 'arch', 'blade', 'lantern', 'twin', 'block'] as const;
const OUTSIDE: Item[] = [
  ['paintTower, kind: ' + TOWERS.join(', '), (c, R) => row(c, 150, TOWERS.map((kind, i) => () => N.paintTower(c, R, 0, 0, 110, 330, { kind, seed: i + 2 }))), 3],
  ['paintSkyline', (c, R) => N.paintSkyline(c, R, { from: 0, to: 1500, y: 0, height: 420 }), 2],
  ['paintHighrise', (c, R) => N.paintHighrise(c, R, 0, 0, 120, 380, { crown: true })],
  ['paintDistrict', (c, R) => N.paintDistrict(c, R, 420, 300)],
  ['paintQuay', (c, R) => N.paintQuay(c, R, 420, 90)],
  ['paintTerrace', (c, R) => N.paintTerrace(c, R, 360, 120)],
  ['paintViaduct', (c, R) => N.paintViaduct(c, R, N.Path.bezier({ x: 0, y: 0 }, { x: 160, y: -60 }, { x: 330, y: 30 }, { x: 520, y: -50 }), 60)],
  ['paintPromenade', (c, R) => N.paintPromenade(c, R, N.Path.bezier({ x: 0, y: 0 }, { x: 160, y: -20 }, { x: 330, y: 20 }, { x: 520, y: 0 }), 90)],
  ['paintCupola', (c, R) => N.paintCupola(c, R, 130, 150)],
  ['paintColumn', (c, R) => N.paintColumn(c, R, 420, { ivy: 1 })],
  ['paintBalustrade', (c, R) => N.paintBalustrade(c, R, 420, 100)],
  ['paintFlags', (c, R) => { c.beginPath(); c.roundRect(0, 0, 420, 260, 20); c.clip(); N.paintFlags(c, R, [0, 0, 420, 260]); }],
  ['paintInlay', (c, R) => N.paintInlay(c, R, 150)],
  ['paintBrazier', (c, R) => N.paintBrazier(c, R, 200, 90)],
  ['paintStoneTower', (c, R) => N.paintStoneTower(c, R, 80, 420)],
  ['paintValley', (c, R) => N.paintValley(c, 1200, 675, R), 2],
  ['paintRange', (c, R) => N.paintRange(c, 900, 420, R)],
  ['paintRidge', (c, R) => N.paintRidge(c, 900, 320, R)],
  ['paintLake', (c, R) => { c.beginPath(); c.roundRect(0, 0, 700, 360, 24); c.clip(); N.paintLake(c, 700, 360, R); }],
  ['paintIsland', (c, R) => N.paintIsland(c, 620, 300, R)],
  ['paintCloud', (c, R) => N.paintCloud(c, 420, 200, R)],
  ['paintCloudBank', (c, R) => N.paintCloudBank(c, 900, 300, R)],
  ['paintMist', (c, R) => N.paintMist(c, R, N.Path.bezier({ x: 0, y: 0 }, { x: 160, y: -70 }, { x: 320, y: 60 }, { x: 480, y: -20 }), 60)],
  ['paintMeadow', (c, R) => N.paintMeadow(c, 700, 260, R)],
  ['paintWildflowers', (c, R) => N.paintWildflowers(c, R, 520, 220)],
  ['paintSpray', (c, R) => N.paintSpray(c, R, 300, 260)],
  ['paintBough', (c, R) => N.paintBough(c, R, 420, 240)],
  ['paintCrown', (c, R) => N.paintCrown(c, R, 120)],
  ['paintPines', (c, R) => N.paintPines(c, 520, 300, { base: R.c.leafMid, lit: R.c.plantLit })],
  ['paintBushes', (c, R) => N.paintBushes(c, 520, 200, 60, { base: R.c.leafMid, lit: R.c.plantLit })],
  ['paintWipeTree', (c, R) => N.paintWipeTree(c, R, 420, 620)],
  ['paintRock', (c, R) => N.paintRock(c, R, 260, 160)],
  ['paintStone', (c, R) => N.paintStone(c, R, 300, 110)],
  ['paintBoulder', (c, R) => N.paintBoulder(c, R, 240, 170)],
  ['paintWaterline', (c, R) => N.paintWaterline(c, 420, 260, (c) => { N.paintQuay(c, R, 400, 80); c.translate(0, -30); N.paintDistrict(c, R, 330, 220); }, { inset: N.quayInset(400, 80) })],
  ['paintScree', (c, R) => N.paintScree(c, R, 640, 200)],
  ['paintPod', (c, R) => N.paintPod(c, R, 300, 200)],
  ['paintDome', (c, R) => N.paintDome(c, R, 360, 220)],
  ['paintArray', (c, R) => N.paintArray(c, R, 300, 200)],
  ['paintRover', (c, R) => { N.paintRover(c, R); for (const x of [-48, 48]) { c.save(); c.translate(x, 0); N.paintWheel(c, R, 24); c.restore(); } }],
];

const MARGIN = 28, HEAD = 62, LABEL = 32;

/** Everything a list of painters paints, each fitted into a cell of its own and standing on its name. */
function gridOf(items: Item[], cols: number, rows: number, R: N.Rig): Page {
  const w = (1920 - 2 * MARGIN) / cols, h = (1080 - HEAD - MARGIN / 2) / rows;
  const labels: Label[] = [], panels: Page['panels'] = [], things: { art: N.Art; x: number; y: number; k: number }[] = [];
  let at = 0;
  for (const [name, paint, cells = 1] of items) {
    if ((at % cols) + cells > cols) at += cols - (at % cols);
    const x = MARGIN + (at % cols) * w, y = HEAD + Math.floor(at / cols) * h, wide = cells * w;
    at += cells;
    panels.push([x + 4, y + 4, wide - 8, h - 8]);
    labels.push([name, x + wide / 2, y + h - 14, wide - 20]);
    // Once small for its size, then at the size it has here.
    const fit = (res: number) => { try { return N.bakeFit((c) => paint(c, R), { res }); } catch (e) { throw Error(name + ': ' + e, { cause: e }); } };
    const box = fit(.05), k = Math.min(1.3, (wide - 32) / box.w, (h - LABEL - 24) / box.h);
    box.tex.dispose();
    things.push({ art: fit(k), x: x + wide / 2, y: y + h - LABEL - 8, k });
  }
  if (at > cols * rows) throw Error(`${at} cells in a page of ${cols * rows}`);
  return {
    labels, panels,
    draw: (st) => { for (const { art, x, y, k } of things) st.sprite(art, x, y - (art.h * k) / 2, { scale: k, anchor: [.5, .5], rim: 0 }); },
    free: () => { for (const { art } of things) art.tex.dispose(); },
  };
}

// ---------------------------------------------------------------------------------------------------------- the cast
type Actor = { spec: Partial<N.SquirrelSpec>; name: string; pose?: (t: number) => N.SqPose; o?: N.SqDrawOpts };
const S = N.POSE.stand, turned = (turn: number) => () => ({ ...S, turn });
const CAST: Actor[][] = [
  (Object.keys(N.CAST) as (keyof typeof N.CAST)[]).map((fur) => ({ spec: N.CAST[fur], name: 'CAST.' + fur, pose: turned(.85), o: { view: 'front' } })),
  (['vest', 'hat', 'cap', 'glasses', 'backpack', 'suit'] as const).map((piece) => ({ spec: { ...N.CAST.amber, gear: { [piece]: true } }, name: `gear: { ${piece} }`, pose: turned(piece === 'backpack' ? 1.5 : .85), o: { view: 'front' } })),
  [0, .5, 1, 1.5, 2].map((turn) => ({ spec: N.CAST.amber, name: `view 'front', turn ${turn}`, pose: turned(turn), o: { view: 'front' } })),
  [
    ...[0, 1, 2].map((turn): Actor => ({ spec: N.CAST.amber, name: `view 'side', turn ${turn}`, pose: turned(turn), o: { view: 'side' } })),
    { spec: N.CAST.amber, name: "view 'back'", o: { view: 'back' } },
    { spec: N.CAST.amber, name: "view 'away', turn 0.4", pose: turned(.4), o: { view: 'away' } },
  ],
];

/** Rows of actors, each on its name. */
function castOf(rows: Actor[][], scale: number): Page {
  const h = (1080 - HEAD - MARGIN / 2) / rows.length, labels: Label[] = [], panels: Page['panels'] = [];
  const who = rows.flatMap((actors, r) => actors.map((a, i) => {
    const w = (1920 - 2 * MARGIN) / actors.length, x = MARGIN + i * w, y = HEAD + r * h, front = a.o?.view === 'front';
    panels.push([x + 4, y + 4, w - 8, h - 8]);
    labels.push([a.name, x + w / 2, y + h - 14, w - 16]);
    return { ...a, sq: new N.Squirrel({ ...N.CAST.amber, ...a.spec }, { height: 400 }), x: x + w / 2 + scale * (front ? 90 : 130), y: y + h - LABEL - 12 };
  }));
  return { labels, panels, draw: (st, t) => { for (const { sq, x, y, pose, o } of who) sq.draw(st, x, y, pose?.(t) ?? S, { scale, ...o }); } };
}

/** The poses, a few moves, and the looks close by. */
function actingOf(R: N.Rig): Page {
  const amber = new N.Squirrel(N.CAST.amber, { height: 420 }), coral = new N.Squirrel(N.CAST.coral, { height: 420 }), close = new N.Squirrel(N.CAST.amber, { height: 700 });
  const crate = N.bakeFit((c) => N.paintCrate(c, R, 130, 86, { shadow: 0 })), page = N.bakeFit((c) => N.paintPage(c, R, 110, 140)), front = { view: 'front' } as const;
  type Move = [name: string, draw: (st: N.Stage, x: number, y: number, who: N.Squirrel, o: N.SqDrawOpts) => void];
  const pose = (p: N.SqPose, view: N.SqDrawOpts = {}) => (st: N.Stage, x: number, y: number, who: N.Squirrel, o: N.SqDrawOpts) => who.draw(st, x, y, p, { ...o, ...view });
  const take = (art: N.Art, view: N.SqDrawOpts) => (st: N.Stage, x: number, y: number, who: N.Squirrel, o: N.SqDrawOpts) => {
    const held = N.carry(who, [x, y], S, art, { ...o, ...view });
    who.draw(st, x, y, held.pose, held.opts);
  };
  const moves: Move[] = [
    ...(Object.keys(N.POSE) as (keyof typeof N.POSE)[]).map((name): Move => ['POSE.' + name, pose(N.POSE[name])]),
    ['walk(phase)', pose(N.walk(.14))],
    ['carry', take(crate, {})],
    ["POSE.stand, 'front'", pose(S, front)],
    ['wavePaw', pose(N.wavePaw(S, 1.05, 0), front)],
    ['foldArms: 1', pose({ ...S, foldArms: 1 }, front)],
    ["carry, 'front'", take(page, front)],
  ];
  const looks = Object.keys(N.EXPR) as (keyof typeof N.EXPR)[];
  const labels: Label[] = [], panels: Page['panels'] = [], cols = 8, w = (1920 - 2 * MARGIN) / cols, h = 270, below = HEAD + 2 * h, cw = (1920 - 2 * MARGIN) / 7, ch = (1080 - MARGIN / 2 - below) / 2;
  moves.forEach(([name], i) => {
    const x = MARGIN + (i % cols) * w, y = HEAD + Math.floor(i / cols) * h;
    panels.push([x + 4, y + 4, w - 8, h - 8]);
    labels.push([name, x + w / 2, y + h - 14, w - 16]);
  });
  const faces = looks.map((name, i) => {
    const x = MARGIN + (i % 7) * cw, y = below + Math.floor(i / 7) * ch;
    panels.push([x + 4, y + 4, cw - 8, ch - 8]);
    labels.push([`'${name}'`, x + cw / 2, y + ch - 14, cw - 16]);
    return { name, x: x + cw / 2, y: y + (ch - LABEL) / 2 + 4 };
  });
  return {
    labels, panels,
    draw: (st) => {
      moves.forEach(([, draw], i) => draw(st, MARGIN + ((i % cols) + .5) * w + (i < 12 ? 26 : 0), HEAD + (Math.floor(i / cols) + 1) * h - LABEL - 14, i % 2 ? coral : amber, { scale: .38 }));
      for (const { name, x, y } of faces)
        close.draw(st, x, y + 226, N.express({ ...S, turn: .7 }, name, 1), { view: 'front', scale: .54, clip: { x, y: y - 6, r: (ch - LABEL) / 2 - 6 } });
    },
    free: () => { crate.tex.dispose(); page.tex.dispose(); },
  };
}

/** One gallery whose bays are each of another kind. */
function hallOf(R: N.Rig): Page {
  const kinds = [['window', 'offices', 'racks', 'lab', 'view', 'shelves'], ['racks', 'shelves', 'view', 'racks', 'offices', 'lab']] as const, labels: Label[] = [];
  const hall = new N.Gallery(R, { stairs: false, bays: 5.2, bay: (_, row, col, __, point) => {
    const kind = kinds[row]?.[col + 3];
    if (!kind) return;
    const [x, y] = point(150, 96);
    if (x > 90 && x < 1830 && y > HEAD) labels.push([`'${kind}'`, x, y, 200]);
    return kind;
  } });
  return { labels, panels: [], draw: (st, t) => hall.draw(st, t) };
}

const PAGES: { title: string; light: Parameters<typeof N.rig>[0]; make: (R: N.Rig) => Page }[] = [
  { title: 'The cast', light: 'hub', make: () => castOf(CAST, .36) },
  { title: 'Poses, moves and looks', light: 'hub', make: actingOf },
  { title: 'Props', light: 'cabin', make: (R) => gridOf(PROPS, 9, 5, R) },
  { title: 'Rooms, halls and machines', light: 'hub', make: (R) => gridOf(HALLS, 8, 5, R) },
  { title: 'Out of doors', light: 'golden', make: (R) => gridOf(OUTSIDE, 9, 5, R) },
  { title: 'Gallery: its kinds of bay', light: 'hub', make: hallOf },
];

export default class KitSheet extends Scene {
  private open?: { page: Page; st: N.Stage; back: N.Art; names: N.Art; n: number };
  private at(n: number) {
    if (this.open?.n === n) return this.open;
    this.shut();
    const { title, light, make } = PAGES[n]!, R = N.rig(light), st = new N.Stage(this.ctx, R), page = make(R);
    const set = page.panels.length > 0;
    const back = N.bake(1920, 1080, (c) => {
      c.fillStyle = N.mixs(R.c.skyTop, R.hex.shadow, .5); c.fillRect(0, 0, 1920, 1080);
      for (const [x, y, w, h] of page.panels) {
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, R.c.skyMid); g.addColorStop(1, N.mixs(R.c.skyMid, R.c.skyLow, .8));
        c.fillStyle = g; c.fill(N.rr(x, y, w, h, 10));
      }
    }, { pad: 0, rim: 0 });
    const names = N.bake(1920, 1080, (c) => {
      c.textAlign = 'center';
      c.font = font(F.archivo(84, 600), 21);
      for (const [text, x, y, room] of page.labels) {
        const w = Math.min(room, c.measureText(text).width) + 22;
        c.fillStyle = N.css(R.hex.shadow, .62); c.fill(N.rr(x - w / 2, y - 22, w, 30, 8));
        c.fillStyle = '#FFFFFF'; c.fillText(text, x, y, room);
      }
      c.textAlign = 'left'; c.font = font(F.archivo(100, 700), 32);
      c.fillStyle = '#FFFFFF'; c.fillText(title, MARGIN + 6, 43);
      const w = c.measureText(title).width;
      c.font = font(F.archivo(84, 500), 23); c.globalAlpha = .8; c.fillText(`rig('${light}')`, MARGIN + w + 26, 42);
    }, { pad: 0, rim: 0 });
    return this.open = { page, st, back, names, n };
  }
  private shut() {
    const { page, st, back, names } = this.open ?? {};
    page?.free?.(); back?.tex.dispose(); names?.tex.dispose(); st?.dispose();
    this.open = undefined;
  }
  override dispose() { this.shut(); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { page, st, back, names } = this.at(Math.min(PAGES.length - 1, Math.max(0, Math.floor(f.lt))));
    st.cam = N.cam();
    st.begin(out);
    st.sprite(back, 960, 540, { anchor: [.5, .5], rim: 0 });
    page.draw(st, f.lt);
    st.sprite(names, 960, 540, { anchor: [.5, .5], rim: 0 });
    return st.end({ vignette: 0 });
  }
}