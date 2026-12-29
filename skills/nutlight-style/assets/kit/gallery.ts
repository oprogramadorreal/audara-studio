// A cylindrical wall of bays, its galleries and the floor. One projection
// places the cabinets, ceilings, landings and the posts of the glass rail.
import { clamp, hash, lerp, mulberry32, smootherstep } from '../engine/util';
import { pack, polyPath, rr, type Art, type Pt } from './art';
import { mixs, css } from './color';
import { bakeAt, ell, lgrad, paintLeaf, paintSmallPlant } from './props';
import { paintCrown } from './nature';
import { paintBalcony } from './structures';
import { paintWorkstation } from './worktop';
import { hallAir, paintFolk } from './folk';
import { paintBay, paintDepths, type Bay, type Lamp } from './hall';
import { band, metal, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { hazeAt, type Stage } from './stage';

type BayPoint = (u: number, v?: number) => Pt;
export interface GalleryOptions {
  /** An open colonnade leaves the view through its windows to the scene. */
  wall?: Bay | 'open';
  /** Left and right limits of the window between the galleries, in stage units. */
  opening?: readonly [number, number];
  /** Replace the plant under each glass cover beside the opening.
   * False leaves just the planted balcony. */
  display?: false | ((c: C2, w: number, h: number, side: -1 | 1) => void);
  /** Draw the desks at the window. Off by default with a custom bay. */
  workstations?: boolean;
  /** Replace individual bays (row 0 at the floor, column 0 at cx).
   * Paint in a local 300 by 320 box. Return true to keep the artwork,
   * or a stock kind to select it. A window shows the scene behind
   * the glass. point(u,v) locates any mark on stage. Omit v for
   * the floor under it. In an open gallery columns start at
   * −1 and 1 in the wings, counting outwards from the window. */
  bay?: (c: C2, row: number, column: number, seed: number, point: BayPoint) => boolean | Bay | void;
  /** Set dressing or equipment in front of the guard rails. Origin
   * at the centre of the floor along the wall, still in stage units. */
  furnish?: (c: C2) => void;
  /** Centre of the curve, horizon and foot of the wall at its deepest point. */
  cx?: number;
  horizon?: number;
  floor?: number;
  /** How much floor is visible below the wall including camera travel. */
  floorDepth?: number;
  /** Distance between floors at the centre and number of bays across the view. */
  pitch?: number;
  bays?: number;
  /** Stair on the right (+1) or left (-1). */
  stairs?: 1 | -1 | false;
  /** How many small squirrels go about their work along the first gallery (default 2, none in an open colonnade). */
  folk?: number;
  /** Stretches of the wall, each from x to x, with something before them that has to read: a machine, a board, an actor
   * with ears and tail. They keep to the blue, without a lit room or a passer-by. */
  clear?: readonly (readonly [number, number])[];
  seed?: number;
  /** Magnification of the baked art for a close-up. */
  res?: number;
  /** Fixed softness of the far wall at setup, in drawing units. */
  defocus?: number;
}

function plan(o: GalleryOptions) {
  const cx = o.cx ?? 908,
    horizon = o.horizon ?? 754,
    floor = o.floor ?? 852;
  const pitch = Math.max(120, o.pitch ?? 320),
    radius = 1080,
    step = 1.48 / clamp(o.bays ?? 5.5, 3, 14);
  const project = (x: number, y: number) => horizon + (y - horizon) * Math.sqrt(1 + ((x - cx) / radius) ** 2);
  const edge = (i: number) => cx + radius * Math.tan((i - 0.5) * step);
  return { cx, horizon, floor, pitch, radius, step, project, edge };
}

type Plan = ReturnType<typeof plan>;

/** How much air stands between the viewer and the wall at x: most at its deepest, nearly none at the sides. */
const airAt = (g: Plan, x: number) => Math.exp(-(((x - g.cx) / 640) ** 2));

/** What fills a storey, in runs of two to four bays: a room is as wide as its run, and the openings between them show
 * the deep hall. The middle stays blue, behind whoever stands there. Warm rooms keep to the sides, and out of the bays
 * the scene wants `clear`. */
function storey(wall: Bay, row: number, count: number, seed: number, clear: (bay: number) => boolean) {
  const cells: { kind: Bay; end: boolean; quiet?: boolean }[] = [];
  if (wall === 'window' || wall === 'view') {
    for (let i = 0; i < count; i++) cells.push({ kind: wall, end: i % 3 === 0 });
    return cells;
  }
  const rnd = mulberry32(seed * 97 + row * 31 + 3),
    mid = (count - 1) / 2;
  const share: Partial<Record<Bay, number>> =
    wall === 'racks'
      ? row === 0 ? { racks: 1, lab: 0.24 } : row % 2 ? { view: 1, racks: 0.4, offices: 0.7 } : { racks: 1, view: 0.6, offices: 0.4 }
      : wall === 'shelves' ? { shelves: 1, view: 0.6, offices: row ? 0.3 : 0 }
      : row === 0 ? { [wall]: 1, racks: wall === 'lab' ? 0.4 : 0.8 } : { offices: 0.7, [wall]: 0.8, view: 0.9, racks: 0.7 };
  while (cells.length < count) {
    const at = cells.length,
      last = cells[at - 1]?.kind;
    let n = 2 + Math.floor(rnd() * 2.4);
    const fits = (kind: string) =>
      kind !== last && (kind !== 'offices' || wall === 'offices' || at + n - 1 < mid - 0.5 || at > mid + 0.5) && (kind !== 'racks' || row === 0 || wall !== 'racks' || at > mid || at + n <= mid || row % 2 === 0);
    const open = Object.entries(share).filter(([kind]) => fits(kind)) as [Bay, number][];
    let pick = rnd() * open.reduce((sum, [, much]) => sum + much, 0);
    const kind = (open.find(([, much]) => (pick -= much) <= 0) ?? open[0] ?? (['view', 1] as const))[0];
    if (kind === 'racks' && row === 0) n++;
    if (wall === 'shelves') n = kind === 'shelves' ? n + 1 : kind === 'view' ? 1 : n;
    for (let j = 0; j < n; j++) cells.push({ kind: kind === 'offices' && clear(at + j) ? 'view' : kind, end: false, quiet: clear(at + j) });
  }
  cells.forEach((cell, i) => (cell.end = cell.kind !== cells[i - 1]?.kind));
  return cells;
}

/** A walk along the gallery to one `side` of its middle, as two distances from it: about `near` to it and `long`, further
 * out than `past`, and off what has to stay clear by half a squirrel's length. */
function openWalk(cx: number, side: number, near: number, long: number, past: number, clear: readonly (readonly [number, number])[]): [number, number] {
  const shut = clear.map(([a, b]) => side > 0 ? [a - cx - 70, b - cx + 70] : [cx - b - 70, cx - a + 70]).filter(([, b]) => b! > past).sort((p, q) => p[0]! - q[0]!);
  for (const [a, b] of shut) {
    if (a! - past >= 200) {
      const from = Math.max(past, Math.min(near, a! - long));
      return [from, Math.min(from + long, a!)];
    }
    past = Math.max(past, b!);
  }
  const from = Math.max(past, near);
  return [from, from + long];
}

/** Draw a curving ribbon between two heights, following the wall even
 * between the projected bay corners. */
const ribbon = (c: C2, g: Plan, y: number, h: number, col: string | CanvasGradient, a = -480, b = 2400) => { c.fillStyle = col; c.fill(along(g, y, h, a, b)); };
function along(g: Plan, y: number, h: number, a = -480, b = 2400) {
  const p = new Path2D(),
    steps = Math.max(1, Math.ceil((b - a) / 32));
  for (let i = 0; i <= steps; i++) {
    const x = lerp(a, b, i / steps);
    p.lineTo(x, g.project(x, y));
  }
  for (let i = steps; i >= 0; i--) {
    const x = lerp(a, b, i / steps);
    p.lineTo(x, g.project(x, y + h));
  }
  p.closePath();
  return p;
}

const underside = (g: Plan, y: number) => clamp((g.horizon - y) / 14, 0, 52);

/** The slab between two storeys: a lit lip, a plain face that turns away with the wall, an underside in the light of
 * the rooms below, and a thin dark rail in front of whoever stands behind it. */
function slab(c: C2, R: Rig, g: Plan, y: number, seed: number, above: (x: number) => Bay | undefined, below: (x: number) => Bay | undefined) {
  const k = R.c,
    depth = 35,
    under = underside(g, y) * 0.84,
    haze = hallAir(R);
  const grade = (col: string, keep = 0.62) =>
    lgrad(c, -480, 0, 2400, 0, Array.from({ length: 13 }, (_, i) => [i / 12, mixs(col, haze, keep * airAt(g, -480 + 240 * i))]));
  const body = mixs(k.struct, k.metal, 0.7),
    edge = mixs(k.metalLit, k.structLit, 0.3);
  const lightOf = (kind: Bay | undefined) => (kind === 'offices' ? k.windowWarm : kind === 'lab' ? k.slot : kind === 'view' ? k.deckLit : null);
  const n = Math.ceil(1.2 / g.step),
    bays: [number, number][] = [];
  for (let i = -n; i <= n; i++) {
    const a = g.edge(i),
      b = g.edge(i + 1);
    if (b > a && a < 2390 && b > -470) bays.push([Math.max(a, -480), Math.min(b, 2400)]);
  }
  ribbon(c, g, y + depth - 1, under + 1, grade(mixs(k.structDeep, k.struct, 0.4)));
  ribbon(c, g, y, depth, grade(mixs(body, k.structLit, 0.3)));
  ribbon(c, g, y + 9, depth - 9, grade(body));
  ribbon(c, g, y + depth * 0.72, depth * 0.28, grade(mixs(body, k.structDeep, 0.4)));
  // A lit room spills along the slab and thins out past its ends.
  const spill = (at: (x: number) => Bay | undefined, paint: (a: number, b: number, light: string, fade: (col: string) => CanvasGradient) => void) => {
    for (let i = 0; i < bays.length; ) {
      const kind = at((bays[i]![0] + bays[i]![1]) / 2),
        a = bays[i]![0];
      let b = bays[i++]![1];
      while (i < bays.length && at((bays[i]![0] + bays[i]![1]) / 2) === kind) b = bays[i++]![1];
      const light = lightOf(kind);
      if (light)
        paint(a, b, light, (col) =>
          lgrad(c, a, 0, b, 0, [
            [0, css(col, 0)],
            [0.12, css(col, 0.94)],
            [0.88, css(col, 0.94)],
            [1, css(col, 0)],
          ])
        );
    }
  };
  ribbon(c, g, y + depth - 1.8, 1.8, css(edge, 0.4));
  ribbon(c, g, y - 2, 2.4, css(edge, 0.72));
  spill(below, (a, b, light, fade) => {
    const warm = light === k.windowWarm;
    if (under > 4) ribbon(c, g, y + depth, under, fade(mixs(mixs(body, haze, 0.2), warm ? mixs(light, k.wallShade, 0.4) : light, 0.32)), a, b);
    ribbon(c, g, y + depth - 2.4, 2.8, fade(mixs(edge, warm ? mixs(light, k.paper, 0.24) : light, warm ? 0.86 : 0.5)), a, b);
  });
  spill(above, (a, b, light, fade) => ribbon(c, g, y - 2, 3.2, fade(mixs(edge, mixs(light, k.paper, 0.2), 0.8)), a, b));
  // A lamp set in its face at each bay, long or short, and what it throws up and down the metal.
  const lamp = mixs(k.windowWarm, k.led, 0.3);
  c.save();
  c.clip(along(g, y, depth + under));
  bays.forEach(([a, b], i) => {
    c.fillStyle = css(k.structDeep, 0.5);
    c.fillRect(a, g.project(a, y + 2), 1.8, g.project(a, y + depth - 3) - g.project(a, y + 2));
    const w = b - a, long = hash(seed, i + 61) < 0.5, u = a + w * (long ? 0.16 : 0.34), v = a + w * (long ? 0.84 : 0.66), m = (u + v) / 2;
    pool(c, m, g.project(m, y + 17), (v - u) * 0.72, depth * 1.05, lamp, 0.42);
    ribbon(c, g, y + 11, 13, css(k.structDeep, 0.66), u - 4, v + 4);
    ribbon(c, g, y + 13, 9, lamp, u, v);
    ribbon(c, g, y + 14.4, 4, mixs(k.lampLight, k.paper, 0.3), u + 2, v - 2);
    if (hash(seed, i) > 0.5) ribbon(c, g, y + 15, 5, k.slot, a + 0.05 * w, a + 0.09 * w);
  });
  c.restore();
}
/** The rail along the edge of a slab. Every thing on it follows the curve, so it closes up toward the middle. */
function rail(c: C2, R: Rig, g: Plan, y: number) {
  const k = R.c, n = Math.ceil(1.2 / g.step), haze = hallAir(R), dark = mixs(k.struct, k.metal, 0.3);
  const tone = lgrad(c, -480, 0, 2400, 0, Array.from({ length: 13 }, (_, i) => [i / 12, mixs(dark, haze, 0.5 * airAt(g, -480 + 240 * i))]));
  c.fillStyle = tone;
  for (let i = -3 * n; i <= 3 * n; i++) {
    const a = g.edge(Math.floor(i / 3)), b = g.edge(Math.floor(i / 3) + 1), x = lerp(a, b, (((i % 3) + 3) % 3) / 3);
    if (!(b > a) || x < -470 || x > 2390) continue;
    c.fillRect(x, g.project(x, y - 41), 3.6, g.project(x, y) - g.project(x, y - 41));
    c.fillRect(x - 1.8, g.project(x, y - 5), 7.2, 4);
  }
  ribbon(c, g, y - 24, 2.2, tone);
  ribbon(c, g, y - 42, 3.8, tone);
  ribbon(c, g, y - 43, 1.3, css(mixs(k.metalLit, k.structLit, 0.3), 0.55));
}
/** Someone going along a gallery in hops of about 46, `from` … `to` and back, with a stop to look about at each end:
 * how far along (0..1), how high off the floor, which way they face and lean. */
function beat(t: number, long: number, stay: number) {
  const hop = 0.44, n = Math.max(1, Math.round(long / 46)), leg = n * hop + stay, u = ((t % (2 * leg)) + 2 * leg) % (2 * leg), back = u >= leg, v = u - (back ? leg : 0);
  const done = Math.min(n, v / hop), i = Math.floor(done), s = Math.min(1, (done - i) / 0.74), along = (i + s * s * (3 - 2 * s)) / n, turned = v > n * hop + stay * 0.6;
  return { along: back ? 1 - along : along, up: 4 * s * (1 - s) * 13, face: back === turned ? 1 : -1, lean: i < n ? 0.16 * Math.sin(2 * Math.PI * s) : 0 };
}

function landing(c: C2, R: Rig, g: Plan, y: number, open: boolean, seed: number) {
  const k = R.c,
    depth = open ? 34 : 45;
  const deep = open ? mixs(k.structDeep, k.wallLit, 0.68) : k.structDeep;
  const surface = open ? k.deck : k.metal,
    reflection = open ? k.structLit : k.metalLit;
  const steel = lgrad(c, -200, 0, 2140, 0, [
    [0, surface],
    [0.23, mixs(surface, deep, 0.48)],
    [0.45, surface],
    [0.54, mixs(surface, reflection, 0.33)],
    [0.72, mixs(surface, deep, 0.27)],
    [0.89, mixs(surface, reflection, 0.45)],
    [1, surface],
  ]);
  const rim = mixs(k.windowWarm, k.lampLight, 0.56);
  // The deeper soffit is visible only from below, narrowing toward the horizon.
  const under = underside(g, y);
  ribbon(c, g, y, depth + under, deep);
  ribbon(c, g, y + depth, under * 0.7, mixs(surface, deep, 0.57));
  ribbon(c, g, y, depth, steel);
  ribbon(c, g, y + depth * 0.94, 2, css(reflection, 0.56));
  ribbon(c, g, y - 3, 4, reflection);
  if (open) ribbon(c, g, y + 23, 4, rim);
  else if (under > 4) {
    ribbon(c, g, y + depth + under * 0.26, 1.8, css(reflection, 0.46));
    ribbon(c, g, y + depth - 1.8, 2.7, css(reflection, 0.94));
  }
  const n = Math.ceil(1.2 / g.step);
  for (let i = -n; i <= n; i++) {
    const x = g.edge(i),
      end = g.edge(i + 1),
      w = end - x;
    if (w <= 0 || x > 2390 || end < -470) continue;
    const h = g.project(x, y + depth) - g.project(x, y);
    c.fillStyle = css(deep, 0.7);
    c.fillRect(x, g.project(x, y), 2, h);
    if (!open) {
      const long = hash(seed, i + 61) < 0.44;
      const u = x + w * (long ? 0.18 : 0.35),
        v = x + w * (long ? 0.86 : 0.65);
      ribbon(c, g, y + 12, 14, css(deep, 0.58), u - 3, v + 3);
      ribbon(c, g, y + 7, 22, css(k.windowWarm, 0.105), u - 8, v + 8);
      ribbon(c, g, y + 14, 10, k.windowWarm, u, v);
      ribbon(c, g, y + 15, 4, rim, u, v);
      if (under > 11) {
        const e = x + w * 0.5;
        ribbon(c, g, y + depth + 3, under - 6, css(reflection, 0.16), e - 7, e + 67);
        ribbon(c, g, y + depth + 1, under - 2, css(deep, 0.65), e - 8, e - 6);
      }
      pool(c, (u + v) / 2, g.project((u + v) / 2, y + 18), 0.37 * w, h, k.windowWarm, 0.4);
      if (hash(seed, i) > 0.6) ribbon(c, g, y + 19, 5, k.slot, x + 0.07 * w, x + 0.11 * w);
    } else if (under > 12) {
      c.fillStyle = k.lampLight;
      c.fill(ell(x + w * 0.5, g.project(x + w * 0.5, y + depth + under * 0.36), 21, 4));
    }
    for (let j = 0; j < 3; j++) {
      const u = lerp(x, end, j / 3);
      c.fillStyle = open ? k.wallLit : k.struct;
      c.fillRect(u, g.project(u, y - 43), 5, g.project(u, y) - g.project(u, y - 43));
      c.fillStyle = css(reflection, 0.6);
      c.fillRect(u, g.project(u, y - 43), 1.6, g.project(u, y) - g.project(u, y - 43));
    }
  }
  ribbon(c, g, y - 42, 41, css(k.deckLit, 0.09));
  ribbon(c, g, y - 43, 5, open ? k.windowWarm : k.struct);
  ribbon(c, g, y - 44, 1.7, reflection);
}

/** Open well staircase from its upper tread to its lower tread. */
export function paintStairs(c: C2, R: Rig, top: Pt, foot: Pt, steps = 24, width = 68) {
  const k = R.c,
    n = clamp(Math.round(steps), 2, 100),
    dir = Math.sign(foot[0] - top[0]) || 1;
  const dx = (foot[0] - top[0]) / n,
    dy = (foot[1] - top[1]) / n;
  const at = (u: number, y = 0, off = 0): Pt => [top[0] + dx * u + dir * off, top[1] + dy * u + y - 0.12 * off];
  const stringer = (h: number, d: number, col: string, off: number) => {
    c.fillStyle = col;
    c.fill(polyPath([at(0, h, off), at(n, h, off), at(n, h + d, off), at(0, h + d, off)]));
  };
  c.save();
  stringer(-58, 4, k.metal, -width);
  for (let i = 0; i <= n; i += 4) {
    c.fillStyle = k.metal;
    c.fillRect(...at(i, -58, -width), 4, 62);
  }
  stringer(3, 27, k.structDeep, -width);
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 5 === 0 ? mixs(k.module, k.metalLit, 0.5) : k.module;
    c.fill(polyPath([at(i, 0, -width), at(i + 1, 0, -width), at(i + 1, 0), at(i, 0)]));
    c.fillStyle = k.structDeep;
    c.fill(polyPath([at(i + 1, 0, -width), at(i + 1, dy, -width), at(i + 1, dy), at(i + 1, 0)]));
    c.strokeStyle = css(k.metalLit, 0.84);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(...at(i + 1, 0, -width));
    c.lineTo(...at(i + 1, 0));
    c.stroke();
  }
  stringer(-3, 27, k.metal, 0);
  stringer(23, 8, k.structDeep, 0);
  stringer(-3, 2.4, k.metalLit, 0);
  stringer(-58, 58, css(k.deckLit, 0.09), 0);
  for (let i = 0; i <= n; i += 4) {
    c.fillStyle = k.struct;
    c.fillRect(...at(i, -58), 6, 62);
    c.fillStyle = k.metalLit;
    c.fillRect(...at(i, -58), 2, 62);
  }
  stringer(-60, 6, k.struct, 0);
  stringer(-61, 4, k.windowWarm, 0);
  stringer(-63, 2, k.lampLight, 0);
  stringer(-57, 6, css(k.windowWarm, 0.23), 0);
  c.restore();
}

/** The space inside a case. Base is the height of the inner floor
 * above (0,0), arc the rise at either end of the round foot. */
export function vitrineSpace(w: number, h: number) {
  const unit = Math.min(w / 2, h * 0.43);
  const arc = unit * 0.156,
    rim = unit * 0.24,
    base = rim + arc;
  return { width: 0.92 * w, height: h - 2 * base - arc, base, arc, rim, unit };
}

/** Round display case with a lamp in its lid. Set it on the floor at
 * (0,0). Paint the specimen on the inner base, between the rear struts
 * and the glass reflections. The clip keeps its light inside the case. */
export function paintVitrine(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  inside?: (c: C2, w: number, h: number) => void,
  o: { light?: string; brass?: boolean; part?: 'back' | 'glass'; posts?: boolean } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    light = o.light ?? k.windowWarm;
  const r = w / 2;
  const { width, height, base, unit: s, arc: rise, rim } = vitrineSpace(w, h);
  const side = metal(c, R, -r, r, o.brass);
  c.save();
  // The hardware stroke straddles the edge. Keep that last half
  // stroke off the next cell when the case lives on a shared sheet.
  c.clip(rr(-r, -h, w, h, 0));
  c.translate(0, -base);
  const top = -h + 2 * base;
  if (o.part !== 'glass') {
    const ring = (y: number, below: boolean) => {
      const sign = below ? -1 : 1;
      band(c, 0, y, r, rise, rim, side, below ? k.structDeep : k.metal, k.metalLit, below);
      band(c, 0, y + sign * rim * 0.63, r, rise, rim * 0.12, k.rackGroove, k.rack, light, below, r);
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.315,
          x = Math.sin(a),
          v = y + sign * (rise * Math.cos(a) + 0.33 * rim);
        c.fillStyle = css(k.bezel, 0.7);
        c.fillRect(r * x - 0.027 * s, v - 0.12 * rim, 0.054 * s, 0.24 * rim);
        c.fillStyle = i % 3 ? light : k.slot;
        c.fillRect(r * x - 0.017 * s, v - 0.07 * rim, 0.034 * s, 0.14 * rim);
      }
    };
    ring(0, false);
    c.fillStyle = side;
    c.fill(ell(0, 0, 0.92 * r, 0.9 * rise));
    c.fillStyle = k.rackGroove;
    c.fill(ell(0, 0, 0.851 * r, 0.789 * rise));
    for (const x of [-0.72, 0.45, 0.82]) {
      const v = rise * 0.91 * Math.sqrt(1 - x * x);
      c.fillStyle = side;
      c.fillRect(x * r, top, 0.033 * s, -top - v);
      c.fillStyle = css(k.metalLit, 0.546);
      c.fillRect(x * r, top, 0.013 * s, -top - v);
    }
    ring(top, true);
    c.fillStyle = light;
    c.fill(ell(0, top, r * 0.84, rise * 0.91));
    c.fillStyle = k.lampLight;
    c.fill(ell(0, top, r * 0.568, rise * 0.547));
    c.save();
    c.clip(rr(-0.92 * r, top + rise, 1.84 * r, -top, rise));
    pool(c, 0, top, 1.33 * r, -top * 1.21, light, 0.64);
    inside?.(c, width, height);
    c.restore();
  }
  if (o.part !== 'back') {
    const face = new Path2D();
    face.ellipse(0, top, r * 0.932, rise * 0.927, 0, Math.PI, 0, true);
    face.ellipse(0, 0, r * 0.932, rise * 0.927, 0, 0, Math.PI);
    face.closePath();
    c.clip(face);
    c.fillStyle = lgrad(c, -r, 0, r, 0, [
      [0, css(k.paper, 0.56)],
      [0.12, css(k.holo, 0.11)],
      [0.15, css(k.paper, 0.47)],
      [0.18, css(k.paper, 0.09)],
      [0.44, css(k.tower, 0.054)],
      [0.78, css(light, 0.14)],
      [0.8, css(k.paper, 0.52)],
      [0.86, css(k.paper, 0.44)],
      [0.87, css(k.tower, 0.13)],
      [1, css(light, 0.7)],
    ]);
    c.fillRect(-r, top, w, rise - top);
    for (const x of o.posts === false ? [-0.932, 0.902] : [-0.932, -0.64, 0.732, 0.902]) {
      c.fillStyle = side;
      c.fillRect(x * r, top, 0.03 * r, rise - top);
      c.fillStyle = css(k.paper, 0.84);
      c.fillRect(x * r, top, s * 0.009, rise - top);
    }
    c.strokeStyle = css(light, 0.63);
    c.lineWidth = 0.037 * s;
    c.stroke(face);
  }
  c.restore();
}

/** A tangent at the middle of the storey keeps the furniture close
 * to the floor. Leave the corners behind the landing. A bay can be
 * replaced without moving the next one or changing its seed. */
function fillBay(
  c: C2,
  R: Rig,
  g: Plan,
  o: GalleryOptions,
  stock: Bay,
  x: number,
  w: number,
  row: number,
  col: number,
  id: number,
  bays: Map<string, BayPoint>,
  lamps?: Lamp[],
  end = false,
  quiet = false
) {
  const t = g.floor - (row + 1) * g.pitch,
    y = t + g.pitch,
    mid = t + 0.5 * g.pitch;
  const slope = (g.project(x + w, mid) - g.project(x, mid)) / w;
  const top = Math.min(g.project(x, t), g.project(x + w, t) - w * slope);
  const h = Math.max(g.project(x, y), g.project(x + w, y) - w * slope) - top + 9;
  c.save();
  // Keep to the curve of the storey. A pillar may stand over the edge.
  const outline = new Path2D();
  for (let i = -1; i <= 9; i++) outline.lineTo(x + (w * i) / 8, g.project(x + (w * i) / 8, t));
  for (let i = 9; i >= -1; i--) outline.lineTo(x + (w * i) / 8, g.project(x + (w * i) / 8, y) + 9);
  outline.closePath();
  c.clip(outline);
  c.translate(x, top);
  c.transform(1, slope, 0, 1, 0, 0);
  const point: BayPoint = (u, v) => {
    const dx = (u * w) / 300;
    return [x + dx, v === undefined ? g.project(x + dx, y) : top + dx * slope + (v * h) / 320];
  };
  bays.set(col + ',' + row, point);
  let choice: boolean | Bay | void = false;
  if (o.bay) {
    c.save();
    c.scale(w / 300, h / 320);
    c.clip(rr(0, 0, 300, 320, 0));
    choice = o.bay(c, row, col, id, point);
    c.restore();
  }
  if (choice !== true) {
    // The room starts under the slab above. Measure where that curved
    // soffit meets the drawing's local coordinates.
    const kind = choice || stock,
      unit = w / 300,
      level = t + 35 + underside(g, t) * 0.84;
    let clearance = 0;
    for (let i = 0; i <= 8; i++) {
      const dx = (w * i) / 8;
      clearance = Math.max(clearance, g.project(x + dx, level) - top - dx * slope);
    }
    c.scale(unit, unit);
    const lights = paintBay(c, R, kind, {
      h: h / unit,
      top: Math.max(6, clearance / unit - 5),
      seed: id,
      air: airAt(g, x + w / 2),
      above: t < g.horizon - g.pitch * 0.9,
      end,
      quiet,
    });
    if (lamps) for (const p of lights) lamps.push({ ...p, x: x + p.x * unit, y: top + (slope * p.x + p.y) * unit });
  }
  c.restore();
}

/** The curved sill crosses the window. Below it, space for the view
 * between free standing bays at the foot of each mullion. */
function arcade(c: C2, R: Rig, g: Plan, seed: number, o: GalleryOptions, bays: Map<string, BayPoint>) {
  const k = R.c,
    top = g.floor - 2.02 * g.pitch,
    apron = g.floor - 0.84 * g.pitch;
  const [left, right] = o.opening ?? [g.cx - 198, g.cx + 713];
  if (!(left < right && Number.isFinite(left + right)))
    throw Error('Give the left and right sides of the opening in that order');
  const n = Math.ceil(1.19 / g.step),
    unit = clamp(g.pitch / 384, 0.38, 1.54);
  const gear = { ...R, c: { ...k, struct: k.rack, structDeep: k.rackGroove, structLit: k.metalLit } };
  ribbon(c, g, -520, 520 + top, k.deck);
  ribbon(c, g, top - 57, 8, k.wallShade);
  ribbon(c, g, top - 47, 4, k.wallLit);
  ribbon(c, g, apron + (g.floor - apron) * 0.58, g.pitch, k.deck);
  for (let i = -n; i <= n; i++) {
    const x = g.edge(i);
    if (x < -450 || x > 2380 || !(i % 2)) continue;
    const w = 16 * Math.hypot(1, (x - g.cx) / g.radius);
    // The sun strikes just the inward edge of each mullion.
    c.fillStyle = lgrad(c, x - w, 0, x + w, 0, [
      [0, k.wallShade],
      [0.13, k.deck],
      [0.68, k.deck],
      [0.7, k.wallLit],
      [0.97, k.lampLight],
      [1, k.wallShade],
    ]);
    c.fillRect(x - w, g.project(x, top), 2 * w, g.project(x, g.floor) - g.project(x, top));
    c.fillStyle = css(k.lampLight, 0.27);
    c.fillRect(x + w, g.project(x, top), 5, g.project(x, g.floor) - g.project(x, top));
  }
  landing(c, R, g, top, true, seed);
  landing(c, R, g, apron, true, seed);
  for (const side of [-1, 1] as const) {
    const edge = clamp(side < 0 ? left : right, -470, 2390);
    const inner = edge + side * unit * 329;
    const count = Math.max(0, Math.ceil((side > 0 ? 2390 - inner : inner + 470) / (unit * 286)));
    if (edge === (side < 0 ? -470 : 2390)) continue;
    for (let row = 0; row * g.pitch < g.floor + 330; row++) {
      for (let j = 0; j < count; j++) {
        const column = side * (j + 1),
          id = seed + row * 131 + column;
        const w = 286 * unit,
          x = inner + (side > 0 ? j : -j - 1) * w;
        fillBay(c, gear, g, o, 'racks', x, w, row, column, id, bays);
      }
    }
    // Sunlit piers run behind the cantilevers.
    for (let j = 0; j < count; j++) {
      const x = inner + j * side * unit * 286;
      c.save();
      c.translate(x, 0);
      c.scale(-side * unit, 1);
      c.fillStyle = lgrad(c, -23, 0, 23, 0, [
        [0, k.wallShade],
        [0.28, k.wallLit],
        [0.66, k.wallLit],
        [0.67, k.deckLit],
        [0.91, k.deckLit],
        [1, k.deck],
      ]);
      c.fillRect(-23, -330, 46, g.project(x, g.floor) + 330);
      c.restore();
    }
    const rx = 196 * unit;
    for (let j = 0; j <= count; j++) {
      const x = edge + side * (rx + j * rx * 1.52);
      const y = g.project(x, g.floor - (1.259 + 0.127 * j) * g.pitch),
        ry = clamp((g.horizon - y) * 0.093, 0, 54);
      const id = seed + j * 705 + side * 11;
      c.save();
      c.translate(x, y);
      const foot = g.project(x, g.floor) - y;
      const th = 47 * unit;
      c.fillStyle = k.wallShade;
      c.fill(ell(0, th, rx, ry));
      c.fillStyle = mixs(k.wallShade, k.deck, 0.45);
      c.fill(ell(0, th, rx * 0.86, 0.74 * ry));
      for (let a = -2; a <= 2; a++) {
        const u = a * 0.38;
        c.fillStyle = k.lampLight;
        c.fill(ell(rx * u, th - ry * 0.32 * Math.sqrt(1 - u * u), 21 * unit, 6 * unit));
      }
      for (const u of [-0.61, 0.61]) {
        const w = 0.147 * rx;
        c.save();
        c.translate(u * rx, 0);
        c.scale(-side, 1);
        c.fillStyle = lgrad(c, -w, 0, w, 0, [
          [0, k.wallShade],
          [0.23, k.deck],
          [0.61, k.wallLit],
          [0.63, k.deckLit],
          [0.88, k.deckLit],
          [1, k.deck],
        ]);
        c.fillRect(-w, th, w * 2, foot - th);
        c.fillStyle = css(k.woodDark, 0.3);
        c.fillRect(-w, th, w * 2, w);
        band(c, 0, th + 9 * unit, w * 1.083, 0.22 * w, 13 * unit, k.deck, k.wallShade, k.lampLight, true);
        c.restore();
      }
      // Shrubs behind glass and vines spilling over the near edge.
      for (let b = 0; b < 9; b++) {
        const u = -0.82 + 0.205 * b;
        c.save();
        c.translate(u * rx, -ry * Math.sqrt(1 - u * u));
        paintCrown(c, R, (17 + hash(id, b) * 36) * unit, { seed: id + b, base: k.leafTeal, lit: k.leafLit });
        c.restore();
      }
      if (j === 0 && o.display !== false) {
        c.save();
        c.translate(side * rx * 0.1, -ry);
        paintVitrine(c, R, 163 * unit, 222 * unit, (q, w, h) => {
          if (o.display) return o.display(q, w, h, side);
          q.fillStyle = k.leafTeal;
          q.fillRect(-0.017 * w, -0.71 * h, 0.036 * w, 0.73 * h);
          for (let b = 0; b < 7; b++) {
            const a = b === 6 ? 0 : (b % 2 ? 1 : -1) * (1 - 0.051 * b);
            paintLeaf(q, 0, -(b * 0.109 + 0.027) * h, 0.282 * h, w * 0.087, a, k.leafTeal, { lit: k.leafTealLit });
          }
        });
        c.restore();
      }
      paintBalcony(
        c,
        { ...R, c: { ...k, struct: mixs(k.metalLit, k.tower, 0.26), structLit: k.wallLit } },
        { cx: 0, y: 0, rx, ry: -ry, th, rail: true, glowUnder: true }
      );
      if (j > 0) {
        c.translate(-side * rx * 0.64, -ry * 0.8);
        paintSmallPlant(c, R, unit, id, 3);
        c.translate(-side * rx * 0.192, ry * 0.23);
        paintSmallPlant(c, R, 0.764 * unit, id + 64, 2);
      }
      c.restore();
    }
  }
  if (!(o.workstations ?? !o.bay)) return;
  for (let i = -n; i <= n; i++) {
    const x = g.edge(i),
      w = g.edge(i + 1) - x;
    if (w <= 0 || x > 2390 || x + w < -470) continue;
    const y = g.project(x, g.floor);
    c.save();
    c.translate(x, y);
    c.transform(1, (g.project(x + w, g.floor) - y) / w, 0, 1, 0, 0);
    c.translate(0.46 * w, -3);
    const width = Math.min(w * 0.89, 290 * unit);
    paintWorkstation(c, R, width, {
      seed: seed + i,
      screens: i % 3 === 0 ? 1 : i % 3 === 1 ? 3 : 2,
      shift: width * 0.17 * Math.sin(-i * g.step),
      chair: hash(seed + 581, i) < 0.34,
      plant: hash(seed, i) < 0.42,
    });
    c.restore();
  }
}

/** A polished floor with radial seams. The scene can put its own
 * platform and contact reflections on the same surface. */
export function paintFloor(c: C2, R: Rig, y: number, o: { cx?: number; horizon?: number; seed?: number } = {}) {
  const k = R.c,
    cx = o.cx ?? 960,
    h = Math.min(y - 30, o.horizon ?? y - 94);
  const warm = R.night < 0.45,
    rnd = mulberry32(o.seed ?? 41);
  const base = warm ? k.deck : k.metal,
    lit = warm ? k.lampLight : k.metalLit;
  const deep = warm ? k.wallShade : k.structDeep;
  c.save();
  c.translate(0, y);
  c.fillStyle = lgrad(c, 0, 0, 0, 450, [
    [0, base],
    [0.22, mixs(base, lit, 0.46)],
    [0.55, base],
    [1, deep],
  ]);
  c.fillRect(-480, 0, 2880, 824);
  c.save();
  c.clip(rr(-480, 0, 2880, 824, 0));
  for (let i = 0; i < 37; i++) {
    const x = -410 + rnd() * 2750,
      w = 1 + rnd() ** 3 * 71,
      a = 0.12 + rnd() * 0.36;
    const col = i % 5 === 0 ? k.windowWarm : i % 2 ? deep : lit;
    c.fillStyle = lgrad(c, x - w, 0, x + w, 0, [
      [0, css(col, 0)],
      [0.46, css(col, a)],
      [0.59, css(col, a)],
      [1, css(col, 0)],
    ]);
    c.fillRect(x - w, 0, 2 * w, 600);
  }
  for (let i = -10; i <= 10; i++) {
    const x = cx + i * 165,
      x2 = cx + ((x - cx) * (850 + y - h)) / (y - h);
    c.fillStyle = css(deep, 0.6);
    c.fill(
      polyPath([
        [x, 0],
        [x + 1, 0],
        [x2 + 5, 850],
        [x2, 850],
      ])
    );
    c.fillStyle = css(lit, 0.56);
    c.fill(
      polyPath([
        [x - 2, 0],
        [x, 0],
        [x2, 850],
        [x2 - 4, 850],
      ])
    );
  }
  for (const gap of [14, 38, 82, 162, 314, 652]) {
    c.fillStyle = css(deep, 0.75);
    c.fillRect(-460, gap, 2840, 1 + 0.01 * gap);
    c.fillStyle = css(lit, 0.74);
    c.fillRect(-460, gap + 1 + 0.01 * gap, 2840, 1 + 0.005 * gap);
  }
  c.restore();
  c.restore();
}

function guard(c: C2, R: Rig, x: number, y: number, side: number) {
  const k = R.c,
    warm = R.night < 0.45;
  const dark = warm ? k.woodDark : k.structDeep,
    edge = warm ? k.deck : k.metalLit;
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  c.fillStyle = dark;
  c.fillRect(20, -36, 1130, 38);
  pool(c, 206, 1, 406, 14, dark, 0.86);
  c.transform(1, -0.014, 0, 1, 0, 0);
  c.fillStyle = metal(c, R, 0, 610, warm);
  c.fill(rr(0, -95, 1150, 97, 14));
  c.fillStyle = lgrad(c, 0, -95, 0, 0, [
    [0, k.metal],
    [0.28, dark],
    [1, k.metal],
  ]);
  c.fill(rr(33, -86, 1103, 87, 6));
  c.fillStyle = edge;
  c.fillRect(14, -94, 1128, 4);
  for (let i = 0; i < 5; i++) {
    const x = 16 + 246 * i;
    c.fillStyle = dark;
    c.fillRect(x, -162, 6, 68);
    c.fillStyle = edge;
    c.fillRect(x, -162, 2, 68);
    c.fillStyle = css(k.paper, 0.09);
    c.fillRect(x, -161, 245, 65);
    c.fillStyle = metal(c, R, x - 14, x + 21, warm);
    c.fill(rr(x - 14, -96, 35, 97, 9));
    strip(c, x - 4, -83, 10, 72, k.windowWarm, k.lampLight);
  }
  c.fillStyle = dark;
  c.fillRect(16, -164, 1128, 6);
  c.fillStyle = k.windowWarm;
  c.fillRect(16, -165, 1128, 3);
  c.restore();
}

/** Back wall and galleries on one plane, stairs, guardrails and floor
 * on a nearer one. The open variant goes over a skyline, garden or sky. */
export class Gallery {
  private wall: Art;
  private deck: Art;
  /** The far end of the hall, on a plane of its own. A custom bay may leave its glass clear for the scene behind, so
   * there the depths are painted into the wall. */
  private deep?: Art;
  private lights: Lamp[] = [];
  /** Who walks the first gallery, and its rail, which stands in front of them. */
  private folk: { art: Art; from: number; to: number; phase: number; stay: number; at: (x: number) => Pt }[] = [];
  private rail?: Art;
  private floor: number;
  private blur: number;
  private bays = new Map<string, BayPoint>();
  /** The wall's own distance from the stage, unless `draw` is given another. What goes on it is drawn at it too. */
  readonly depth = 1.62;
  constructor(
    private R: Rig,
    o: GalleryOptions = {}
  ) {
    const g = plan(o),
      seed = o.seed ?? 12,
      which = o.wall ?? 'racks';
    const k = R.c,
      res = o.res ?? 1;
    this.floor = g.floor;
    this.blur = (o.defocus ?? 0) > 0 ? 0 : 1.04;
    if (!Number.isFinite(o.floorDepth ?? 650) || (o.floorDepth ?? 650) < 0)
      throw Error('Give a finite, non-negative floor depth');
    const stairs = o.stairs ?? (which === 'racks' ? 1 : false);
    if (which !== 'open' && which !== 'window' && !o.bay)
      this.deep = bakeAt(2840, g.floor + 340, 460, 300, (c) => paintDepths(c, R, { from: -460, to: 2380, top: -300, foot: g.floor + 40, cx: g.cx, seed }), {
        res: 0.5 * res,
      });
    const first = g.floor - g.pitch, walkers = which === 'open' || first < 60 ? 0 : clamp(Math.round(o.folk ?? 2), 0, 4);
    if (walkers) {
      const high = Math.min(g.project(-460, first - 44), g.project(2380, first - 44), first - 44) - 6, rnd = mulberry32(seed + 71);
      this.rail = bakeAt(2840, Math.max(first, g.project(2380, first)) + 8 - high, 460, -high, (c) => rail(c, R, g, first), { res: 0.71 * res });
      const cast = pack({
        amber: [148, 134, (c) => paintFolk(c, R, 0, 0, 1, { pose: 'stand', fur: 'amber', far: 0.05 }), { origin: [90, 128] }],
        coral: [148, 134, (c) => paintFolk(c, R, 0, 0, 1, { pose: 'stand', fur: 'coral', far: 0.05 }), { origin: [90, 128] }],
      }, 0.8 * res);
      const gone = [0, 0];
      for (let i = 0; i < walkers; i++) {
        // One to each side of the middle, where the action stands, and the next ones further out.
        const side = i % 2 ? 1 : -1, near = 230 + 380 * Math.floor(i / 2) + 120 * rnd(), long = 190 + 200 * rnd();
        const [from, to] = openWalk(g.cx, side, near, long, gone[i % 2]!, o.clear ?? []);
        gone[i % 2] = to;
        this.folk.push({ art: i % 2 ? cast.coral : cast.amber, from: g.cx + side * from, to: g.cx + side * to, phase: 40 * rnd(), stay: 2.4 + 3 * rnd(), at: (x) => [g.project(x, first) - 2, Math.sqrt(1 + ((x - g.cx) / g.radius) ** 2)] });
      }
    }
    this.wall = bakeAt(
      2840,
      1660,
      460,
      300,
      (c) => {
        if (which === 'open') arcade(c, R, g, seed, o, this.bays);
        else {
          const n = Math.ceil(1.15 / g.step),
            rows = Math.ceil((g.floor + 330) / g.pitch),
            // (a room may stand up to a quarter behind what has to read)
            clear = (bay: number) => { const l = g.edge(bay - n), r = g.edge(bay - n + 1); return (o.clear ?? []).some(([a, b]) => Math.min(r, b) - Math.max(l, a) > 0.25 * (r - l)); },
            plan = Array.from({ length: rows + 1 }, (_, row) => storey(which, row, 2 * n + 1, seed, clear));
          const kindAt = (row: number) => (x: number) => plan[row]?.[Math.floor(Math.atan((x - g.cx) / g.radius) / g.step + 0.5) + n]?.kind;
          if (!this.deep && which !== 'window') paintDepths(c, R, { from: -460, to: 2380, top: -300, foot: g.floor + 40, cx: g.cx, seed });
          for (let row = 0; row < rows; row++) {
            for (let i = -n; i <= n; i++) {
              const x = g.edge(i),
                u = g.edge(i + 1),
                w = u - x;
              if (w <= 0 || x > 2390 || u < -470) continue;
              const cell = plan[row]![i + n]!;
              fillBay(c, R, g, o, cell.kind, x, w, row, i, seed + row * 131 + i, this.bays, this.lights, cell.end, cell.quiet);
            }
            slab(c, R, g, g.floor - row * g.pitch, seed + row, kindAt(row), kindAt(row - 1));
            if (row && !(row === 1 && walkers)) rail(c, R, g, g.floor - row * g.pitch);
          }
          ribbon(c, g, g.floor + 34, 300, k.structDeep);
        }
        // The upper tread and its balcony stay together on a dolly.
        if (stairs) {
          const x = g.cx + stairs * 417,
            end = x + stairs * 510;
          paintStairs(c, R, [x, g.project(x, g.floor - g.pitch)], [end, g.floor - 2], 28, 92);
        }
      },
      { res: 0.71 * res, defocus: o.defocus }
    );
    const above = g.floor - (o.furnish ? 570 : 205);
    this.deck = bakeAt(
      2840,
      g.floor - above + (o.floorDepth ?? 650),
      460,
      -above,
      (c) => {
        paintFloor(c, R, g.floor, o);
        this.mirror(c, g.floor);
        guard(c, R, g.cx - 286, g.floor + 13, -1);
        guard(c, R, g.cx + 677, g.floor + 19, 1);
        if (o.furnish) {
          c.save();
          c.translate(g.cx, g.floor);
          o.furnish(c);
          c.restore();
        }
      },
      { res: 0.83 * res, defocus: (o.defocus ?? 0) * 0.53 }
    );
  }

  /** The wall upside down in the polish of the floor, gone within a few steps of it. */
  private mirror(c: C2, floor: number) {
    const a = this.wall,
      from = a.tex.image as HTMLCanvasElement | undefined;
    if (!from?.width || !this.deep) return;
    const tall = 300,
      sheet = document.createElement('canvas'),
      s = 0.5;
    sheet.width = Math.ceil(a.w * s);
    sheet.height = Math.ceil(tall * s);
    const q = sheet.getContext('2d', { willReadFrequently: true })!;
    q.setTransform(s, 0, 0, -s, 0, tall * s);
    const u = (a.u1 - a.u0) * from.width / (a.w + 2 * a.pad);
    const v = (a.v1 - a.v0) * from.height / (a.h + 2 * a.pad);
    q.drawImage(from, a.u0 * from.width + a.pad * u, a.v0 * from.height + (a.pad + 300 + floor - tall) * v, a.w * u, tall * v, 0, 0, a.w, tall);
    q.globalCompositeOperation = 'destination-in';
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.fillStyle = lgrad(q, 0, 0, 0, sheet.height, [
      [0, 'rgba(0,0,0,.42)'],
      [0.4, 'rgba(0,0,0,.2)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    q.fillRect(0, 0, sheet.width, sheet.height);
    c.drawImage(sheet, -460, floor, a.w, tall);
  }

  /** A place on the wall, on the stage: the bay as `bay` counts them, and the spot in its 300 by 320. Without v, the
   * floor under it. For a book that lights up, or something that flies off to its shelf. */
  at(column: number, row: number, u = 150, v?: number): Pt {
    const point = this.bays.get(column + ',' + row);
    if (!point) throw Error(`This gallery has no bay in column ${column} of floor ${row}`);
    return point(u, v);
  }
  draw(st: Stage, t: number, o: { depth?: number; blur?: number; lights?: number } = {}) {
    const depth = o.depth ?? this.depth,
      blur = o.blur ?? this.blur,
      k = this.R.c;
    // The wall's own colours carry its distance. What the stage adds is a share of its air.
    const closed = !!this.deep,
      haze = closed ? 0.3 * hazeAt(st.look, depth) : undefined;
    if (this.deep) {
      const far = { depth: 1 + (depth - 1) * 2.5, haze: 0 };
      st.sprite(this.deep, 0, 0, { ...far, blur });
      // Cabins ride between the storeys and wait at each end, no two in step.
      for (const [i, q] of (this.deep.data.lifts as { x: number; top: number; foot: number }[]).entries()) {
        const u = (t / (15 + 4 * i) + 0.37 * i) % 2,
          y = lerp(q.foot, q.top, smootherstep(0.12, 0.88, u < 1 ? u : 2 - u)),
          light = i % 3 ? k.slot : k.windowWarm;
        st.rect(q.x, y, 13, 21, mixs(light, k.paper, 0.3), { ...far, r: 3 });
        st.glow(q.x, y, 46, light, { ...far, alpha: 0.42 });
      }
    }
    st.sprite(this.wall, 0, 0, { depth, blur, haze });
    for (const q of this.lights) {
      const a = (o.lights ?? 1) * Math.max(0, Math.sin(2.3 * t + q.seed)) ** 6;
      if (a > 0.01) st.glow(q.x, q.y, 8, q.warm ? k.led : k.slot, { depth, alpha: a * 0.77 });
    }
    for (const q of this.folk) {
      const { along, up, face, lean } = beat(t + q.phase, Math.abs(q.to - q.from), q.stay), x = lerp(q.from, q.to, along), [y, s] = q.at(x), dir = face * Math.sign(q.to - q.from);
      st.sprite(q.art, x, y - up * s, { depth, blur, haze, sx: dir * 0.9 * s, sy: 0.9 * s, rot: lean * dir, rim: 0 });
    }
    if (this.rail) st.sprite(this.rail, 0, 0, { depth, blur, haze });
    st.sprite(this.deck, 0, 0, { depth: 1 + (depth - 1) * 0.46, blur: blur * 0.63 });
    st.glow(904, this.floor - 32, 890, k.holo, { ry: 174, depth, alpha: 0.13 });
  }
}

/** Glass guard between two posts, with more posts at equal intervals.
 * Starts at the left foot and runs to (w,drop). The leading edge,
 * reflected lights and rails all follow the same slope. */
export function paintRail(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    drop?: number;
    panes?: number;
    light?: string;
    seed?: number;
    base?: number;
    /** Paint along the base, behind its lip and in front of the
     * glass. Local x runs from 0 to w and y=0 is the top of the lip. */
    sill?: (c: C2, w: number) => void;
    lamp?: string;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    drop = o.drop ?? 0,
    n = Math.max(1, Math.round(o.panes ?? (w / h) * 0.61));
  const rnd = mulberry32(o.seed ?? 13),
    dx = w / n;
  const light = o.light ?? k.metalLit,
    s = Math.min(0.054 * h, 0.033 * dx),
    foot = o.base ?? s * 3;
  c.save();
  c.transform(1, drop / w, 0, 1, 0, 0);
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [
    [0, css(light, 0.19)],
    [0.46, css(k.paper, 0.067)],
    [0.82, css(k.tower, 0.17)],
    [1, css(light, 0.31)],
  ]);
  c.fillRect(0, -h, w, h);
  for (let j = 0; j < n; j++) {
    const x = dx * (j + 0.19 + 0.42 * rnd()),
      r = dx * (0.025 + 0.13 * rnd());
    c.fillStyle = css(k.paper, 0.056);
    c.fill(
      polyPath([
        [x, -h],
        [x + r, -h],
        [x + r - 0.17 * dx, 0],
        [x - 0.17 * dx, 0],
      ])
    );
    c.fillStyle = css(k.paper, 0.091);
    c.fill(
      polyPath([
        [x + r * 1.12, -h],
        [x + r * 1.27, -h],
        [x + r * 1.27 - 0.17 * dx, 0],
        [x + r * 1.12 - 0.17 * dx, 0],
      ])
    );
    c.fillStyle = css(k.paper, 0.48);
    c.fillRect(j * dx, -0.46 * h, dx, 1.21);
  }
  for (let j = 0; j <= n; j++) {
    const x = dx * j;
    c.fillStyle = metal(c, R, x - s * 0.5, x + s * 0.5);
    c.fillRect(x - s * 0.5, -h, s, h);
    c.fillStyle = k.metalLit;
    c.fillRect(x - s, -foot - s, s * 2, s);
  }
  c.fillStyle = lgrad(c, 0, -h, 0, -h + s, [
    [0, k.paper],
    [0.24, light],
    [0.66, k.tower],
    [1, k.towerSide],
  ]);
  c.fillRect(-s * 0.5, -h, w + s, s);
  if (o.sill) {
    c.save();
    c.translate(0, -foot);
    o.sill(c, w);
    c.restore();
  }
  c.fillStyle = lgrad(c, 0, -foot, 0, 0, [
    [0, light],
    [0.24, k.deck],
    [1, k.towerSide],
  ]);
  c.fillRect(-s, -foot, w + 2 * s, foot);
  c.fillStyle = light;
  c.fillRect(-s, -0.22 * foot, w + 2 * s, 0.22 * foot);
  pool(c, w * 0.48, 0, w * 0.53, foot * 0.81, light, 0.26);
  if (o.lamp && foot > 0) {
    c.fillStyle = lgrad(c, 0, -foot, 0, 0, [
      [0, k.paper],
      [0.04, k.metalLit],
      [0.4, k.metal],
      [0.49, k.structDeep],
      [0.68, o.lamp],
      [0.82, k.struct],
      [1, k.towerSide],
    ]);
    c.fillRect(-s, -foot, w + 2 * s, foot);
    for (let i = 0; i < n; i++) {
      const x = i * dx;
      c.fillStyle = css(k.towerSide, 0.21);
      c.fillRect(x, -foot * 0.94, s * 0.64, foot * 0.89);
      c.fillStyle = css(k.paper, 0.39);
      c.fillRect(x + s * 0.61, -foot * 0.96, s * 0.23, foot * 0.89);
      strip(c, x + dx * 0.018, -0.51 * foot, 0.964 * dx, foot * 0.244, o.lamp, k.paper, 0.96);
    }
  }
  c.restore();
}
