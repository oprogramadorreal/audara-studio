// A cylindrical wall of bays, its galleries and the floor. One projection
// places the cabinets, ceilings, landings and the posts of the glass rail.
import { clamp, hash, lerp, mulberry32 } from '../engine/util';
import { polyPath, rr, type Art, type Pt } from './art';
import { mixs, css } from './color';
import { bakeAt, ell, lgrad, paintBookRow, paintLeaf, paintDeskLamp, paintSmallPlant } from './props';
import { paintCrown } from './nature';
import { paintBalcony, paintRack } from './structures';
import { paintOpening, paintWorkstation } from './worktop';
import { paintReadout } from './readout';
import { band, metal, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import type { Stage } from './stage';

type Bay = 'racks' | 'offices' | 'lab' | 'window';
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
type Lamp = { x: number; y: number; seed: number; warm: boolean };

/** One bay in its own coordinates. A rack sits in a recess and an office
 * has its own pool of light behind a second layer of glass. */
function bay(c: C2, R: Rig, kind: Bay, seed: number, width: number, height: number, ceiling: number) {
  const k = R.c,
    dark = k.structDeep,
    lamp = k.windowWarm,
    rnd = mulberry32(seed);
  const wall = mixs(k.struct, k.hubBg, 0.55),
    amber = mixs(k.led, k.lampLight, 0.46);
  const lamps: Lamp[] = [];
  c.save();
  c.scale(width / 300, height / 320);
  if (kind === 'window') {
    // Cut through the backing before tinting it. The floor hides
    // the overlap at the bottom of the tangent.
    c.clearRect(3, 0, 297, 320);
    c.fillStyle = lgrad(c, 0, 0, 0, 320, [
      [0, css(dark, 0.77)],
      [0.19, css(k.towerEdge, 0.12)],
      [0.72, css(k.deckLit, 0.044)],
      [1, css(k.rack, 0.38)],
    ]);
    c.fillRect(3, 0, 297, 320);
    c.save();
    c.clip(rr(7, 0, 293, 320, 0));
    const u = 56 + 228 * rnd();
    c.fillStyle = css(k.holo, 0.069);
    for (const dx of [0, 57]) {
      const x = u + dx,
        w = dx ? 8 : 39;
      c.fill(
        polyPath([
          [x, 0],
          [x + w, 0],
          [x + w - 131, 320],
          [x - 131, 320],
        ])
      );
    }
    c.restore();
    c.fillStyle = lgrad(c, 0, 0, 19, 0, [
      [0, dark],
      [0.58, k.struct],
      [0.66, k.metalLit],
      [0.73, k.rack],
      [1, dark],
    ]);
    c.fillRect(0, 0, 19, 320);
    c.restore();
    return lamps;
  }
  c.fillStyle = lgrad(c, 0, 0, 0, 320, [
    [0, dark],
    [0.32, wall],
    [1, k.metal],
  ]);
  c.fillRect(-1, 0, 302, 323);
  if (kind === 'racks') {
    const count = rnd() > 0.64 ? 3 : 4,
      instrument = rnd() < 0.32;
    c.fillStyle = dark;
    c.fill(rr(15, 31, 270, 302, 18));
    c.save();
    c.translate(21, 45);
    for (let n = 0; n < count; n++) {
      const w = 258 / count;
      c.save();
      c.translate(w * n, 275);
      if (instrument && n === 0) {
        const screen = w * 2 - 5;
        c.fillStyle = k.bezel;
        c.fill(rr(0, -266, screen, 256, 9));
        c.translate(6, -251);
        c.fillStyle = k.screen;
        c.fill(rr(0, 0, screen - 12, 234, 6));
        paintReadout(c, R, screen - 12, 234, { diagram: rnd() > 0.36 ? 'orbit' : 'network', seed });
        pool(c, screen * 0.5, 84, screen * 0.75, 160, k.slot, 0.21);
        n++;
      } else {
        const data = paintRack(c, R, w - 4, 274, {
          d: 5,
          rows: 2 + Math.floor(rnd() * 2),
          strip: 'none',
          warm: 0.16 + 0.21 * rnd(),
          density: 0.49 + 0.5 * rnd(),
          seed: seed * 7 + n,
        });
        const p = data.lights[Math.floor(hash(seed, n) * data.lights.length)];
        if (p)
          lamps.push({
            x: (width * (21 + w * n + p.x + p.w * 0.5)) / 300,
            y: (height * (320 + p.y + p.h * 0.5)) / 320,
            seed: seed * 11 + n,
            warm: p.warm,
          });
      }
      c.restore();
    }
    c.restore();
    c.fillStyle = lgrad(c, 0, 0, 0, 320, [
      [0, css(dark, 0.68)],
      [0.4, css(wall, 0.11)],
      [1, css(k.struct, 0.32)],
    ]);
    c.fillRect(15, 0, 270, 320);
    c.fillStyle = k.metal;
    c.fill(rr(31, 28, 235, 14, 5));
    strip(c, 44, 32, 35 + 90 * rnd(), 4, k.slot, k.paper);
  } else if (kind === 'lab') {
    c.save();
    c.translate(8, ceiling + 7);
    c.scale(1, (314 - ceiling) / 290);
    const w = 290,
      h = 290,
      cool = rnd() > 0.64;
    paintOpening(c, R, w, h, {
      edge: 29,
      radius: 53,
      light: cool ? k.slot : k.windowWarm,
      divisions: cool ? 3 : 2,
      glass: 0.34,
      inside: (q) => {
        q.fillStyle = lgrad(q, 0, 0, 0, h, [
          [0, dark],
          [0.32, k.module],
          [0.85, wall],
          [1, k.metalLit],
        ]);
        q.fillRect(0, 0, w, h);
        q.fillStyle = css(k.metalLit, 0.31);
        q.fillRect(0, 52, 298, 7);
        q.fillStyle = k.device;
        q.fillRect(0, 59, 298, 7);
        for (let i = 0; i < 7; i++) {
          const x = 36 + 32 * i,
            y = 72 + Math.round(72 * rnd());
          strip(q, x, y, 4 + 31 * rnd(), 4, rnd() > 0.5 ? k.led : k.holo, k.paper);
        }
        q.translate(141, 284);
        paintWorkstation(q, R, 288, { seed, plant: rnd() > 0.46, shift: 12 });
      },
    });
    c.restore();
  } else {
    const warm = rnd() < 0.71;
    const lit = warm ? mixs(k.wallLit, lamp, 0.43) : k.metalLit;
    const shade = warm ? mixs(k.woodDark, k.metal, 0.41) : k.module;
    c.save();
    c.clip(rr(7, 31, 286, 292, 24));
    c.fillStyle = lgrad(c, 0, 0, 0, 320, [
      [0, shade],
      [0.29, lit],
      [0.73, mixs(lit, shade, 0.43)],
      [1, shade],
    ]);
    c.fillRect(0, 20, 300, 303);
    c.fillStyle = css(shade, 0.43);
    c.fill(
      polyPath([
        [0, 0],
        [300, 0],
        [300, 62],
        [65, 93],
        [0, 83],
      ])
    );
    c.fillRect(4, 96, 25, 224);
    c.fillRect(235, 72, 11, 239);
    if (rnd() > 0.42) {
      c.save();
      c.translate(52, 170);
      paintBookRow(c, R, 165, 44, seed);
      c.fillStyle = shade;
      c.fillRect(-3, 0, 173, 7);
      c.restore();
    } else {
      c.fillStyle = css(k.paper, 0.15);
      c.fillRect(75, 145, 127, 95);
      c.fillStyle = css(k.ink, 0.3);
      c.fillRect(86, 166, 93, 4);
      c.fillRect(86, 182, 48, 4);
    }
    for (const x of [58, 203]) {
      pool(c, x, 80, 113, 111, lit, 0.54);
      c.fillStyle = k.lampLight;
      c.fill(ell(x, 67, 23, 6));
    }
    c.fillStyle = shade;
    c.fillRect(25, 254, 251, 13);
    c.fillRect(43, 262, 8, 70);
    c.fillRect(239, 262, 8, 70);
    c.save();
    if (rnd() < 0.5) {
      c.translate(300, 0);
      c.scale(-1, 1);
    }
    const n = rnd() < 0.42 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      c.save();
      c.translate(53 + 94 * i, 184 + 3 * i);
      c.fillStyle = k.device;
      c.fillRect(40, 44, 6, 26);
      c.fill(rr(-3, -3, 94, 61, 5));
      c.fillStyle = k.screen;
      c.fillRect(0, 0, 88, 55);
      paintReadout(c, R, 88, 55, { diagram: i === 1 ? 'orbit' : 'code', seed });
      pool(c, 43, 25, 120, 75, k.slot, 0.37);
      c.restore();
    }
    c.save();
    c.translate(243, 254);
    if (n === 1 && rnd() > 0.46) paintDeskLamp(c, R, 0.79);
    else paintSmallPlant(c, R, n === 1 ? 1.22 : 0.62, seed);
    c.restore();
    c.translate(rnd() * 108, 0);
    c.fillStyle = k.chair;
    c.fill(rr(44, 223, 52, 79, 13));
    c.fillRect(64, 272, 9, 51);
    c.restore();
    c.fillStyle = css(k.paper, 0.12);
    c.fill(
      polyPath([
        [118, 23],
        [192, 23],
        [40, 335],
        [-34, 335],
      ])
    );
    c.fillStyle = k.metal;
    for (const x of [9, 98, 200, 282]) c.fillRect(x, 27, 5, 300);
    c.restore();
    strip(c, 28, 29, 244, 6, lamp, k.paper);
  }
  const shade = mixs(k.metal, k.structDeep, 0.56);
  c.fillStyle = lgrad(c, 0, 0, 42, 0, [
    [0, dark],
    [0.26, shade],
    [0.38, k.metal],
    [0.83, k.module],
    [1, dark],
  ]);
  c.fillRect(-6, 6, 43, 312);
  c.fillStyle = css(k.metalLit, 0.41);
  c.fillRect(8, 2, 2, 299);
  c.fillStyle = k.metal;
  c.fill(rr(-11, 28, 53, 19, 8));
  c.fillStyle = dark;
  c.fill(rr(-4, 37, 40, 12, 6));
  if (rnd() > 0.24) {
    strip(c, 4, 65, 26, 8, amber, k.paper);
    strip(c, 14, 70, 7, 38 + 88 * rnd(), amber, k.paper);
    pool(c, 17, 64, 82, 90, lamp, 0.4);
  }
  c.fillStyle = css(dark, 0.83);
  c.fillRect(-6, 280, 43, 4);
  c.restore();
  return lamps;
}

/** Draw a curving ribbon between two heights, following the wall even
 * between the projected bay corners. */
function ribbon(c: C2, g: Plan, y: number, h: number, col: string | CanvasGradient, a = -480, b = 2400) {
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
  c.fillStyle = col;
  c.fill(p);
}

const underside = (g: Plan, y: number) => clamp((g.horizon - y) / 14, 0, 52);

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
  lamps?: Lamp[]
) {
  const t = g.floor - (row + 1) * g.pitch,
    y = t + g.pitch,
    mid = t + 0.5 * g.pitch;
  const slope = (g.project(x + w, mid) - g.project(x, mid)) / w;
  const top = Math.min(g.project(x, t), g.project(x + w, t) - w * slope);
  const h = Math.max(g.project(x, y), g.project(x + w, y) - w * slope) - top + 9;
  c.save();
  c.translate(x, top);
  c.transform(1, slope, 0, 1, 0, 0);
  let choice: boolean | Bay | void = false;
  if (o.bay) {
    c.save();
    c.scale(w / 300, h / 320);
    c.clip(rr(0, 0, 300, 320, 0));
    choice = o.bay(c, row, col, id, (u, v) => {
      const dx = (u * w) / 300;
      return [x + dx, v === undefined ? g.project(x + dx, y) : top + dx * slope + (v * h) / 320];
    });
    c.restore();
  }
  if (choice !== true) {
    // The upper balcony can hide the entire light over a bay. Measure
    // where its curved soffit meets the drawing's local coordinates.
    const kind = choice || stock;
    const level = t + 45 + underside(g, t);
    let clearance = 0;
    if (kind === 'lab')
      for (let i = 0; i <= 8; i++) {
        const dx = (w * i) / 8;
        clearance = Math.max(clearance, g.project(x + dx, level) - top - dx * slope);
      }
    const ceiling = clamp((320 * clearance) / h, 16, 135);
    const lights = bay(c, R, kind, id, w, h, ceiling);
    if (lamps) for (const p of lights) lamps.push({ ...p, x: x + p.x, y: top + slope * p.x + p.y });
  }
  c.restore();
}

/** The curved sill crosses the window. Below it, space for the view
 * between free standing bays at the foot of each mullion. */
function arcade(c: C2, R: Rig, g: Plan, seed: number, o: GalleryOptions) {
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
        fillBay(c, gear, g, o, 'racks', x, w, row, column, id);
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
  private lights: Lamp[] = [];
  private floor: number;
  private blur: number;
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
    this.wall = bakeAt(
      2840,
      1660,
      460,
      300,
      (c) => {
        if (which === 'open') arcade(c, R, g, seed, o);
        else {
          const n = Math.ceil(1.15 / g.step);
          c.fillStyle = k.structDeep;
          c.fillRect(-480, -320, 2880, 1730);
          for (let row = 0; row * g.pitch < g.floor + 330; row++) {
            const y = g.floor - row * g.pitch;
            for (let i = -n; i <= n; i++) {
              const x = g.edge(i),
                u = g.edge(i + 1),
                w = u - x;
              if (w <= 0 || x > 2390 || u < -470) continue;
              const id = seed + row * 131 + i;
              const stock =
                which === 'racks' ||
                (which !== 'window' && hash(seed, id) <= (which === 'lab' ? 0.24 : row === 0 ? 0.81 : 0.53))
                  ? 'racks'
                  : which;
              fillBay(c, R, g, o, stock, x, w, row, i, id, this.lights);
            }
            landing(c, R, g, y, false, seed + row);
          }
          pool(c, g.cx, g.floor - 87, 1040, 817, k.deckLit, 0.38);
          pool(c, g.cx + 261, 140, 454, 571, k.hubBg, 0.24);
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
    const first = g.floor - (o.furnish ? 570 : 205);
    this.deck = bakeAt(
      2840,
      g.floor - first + (o.floorDepth ?? 650),
      460,
      -first,
      (c) => {
        paintFloor(c, R, g.floor, o);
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

  draw(st: Stage, t: number, o: { depth?: number; blur?: number; lights?: number } = {}) {
    const depth = o.depth ?? 1.62,
      blur = o.blur ?? this.blur,
      k = this.R.c;
    st.sprite(this.wall, 0, 0, { depth, blur });
    for (const q of this.lights) {
      const a = (o.lights ?? 1) * Math.max(0, Math.sin(2.3 * t + q.seed)) ** 6;
      if (a > 0.01) st.glow(q.x, q.y, 8, q.warm ? k.led : k.slot, { depth, alpha: a * 0.77 });
    }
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
