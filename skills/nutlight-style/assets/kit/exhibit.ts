// A working suspension rig. Heights are relative to the centre of the
// payload, so the camera and a pointing paw can follow a moving exhibit.
import { clamp, TAU } from '../engine/util';
import { pack, type Art, type Illustration, type Pt } from './art';
import { css, mixs } from './color';
import { band, metal, pool, strip, type C2 } from './finish';
import { drawCube, paintChip } from './instruments';
import { paintReadout, type ReadoutOptions } from './readout';
import type { Rig } from './light';
import { bakeAt, ell, lgrad } from './props';
import type { Stage, DrawOpts, Source } from './stage';

/** Each layer can be a board, a geological section or any other
 * drawing. The origin is the centre of the payload. Positive Y down. */
export interface ExhibitLayer {
  art: Art;
  y: number;
  /** Extra displacement at full spread. */
  travel?: number;
  x?: number;
  scale?: number;
}
export interface ExhibitOptions {
  kind?: 'processor' | 'cubes' | 'stack';
  /** Make your own exploded view instead of one of the stock exhibits.
   * The space between the two collars runs from -308 to 221. */
  layers?: readonly ExhibitLayer[];
  /** Width multiplier for the collars. Leaves the payload alone. */
  span?: number;
  light?: string;
  /** Gold or steel hardware, and an optional glass sleeve. */
  brass?: boolean;
  glass?: boolean | string;
  /** Split the sleeve into left and right readouts. */
  cutaway?: boolean | readonly [ReadoutOptions, ReadoutOptions];
  res?: number;
}
export interface ExhibitFrame extends DrawOpts {
  scale?: number;
  /** Charge lights the chamber. Spread lifts the boards off their contacts. */
  power?: number;
  spread?: number;
  /** Angle of the cubes, in radians. */
  angle?: number;
}

const UPPER = -308,
  LOWER = 221;
// For any yaw a cube fits inside a half-diagonal horizontally.
// At pitch .32 its half-height is under .701 x size. Allow another
// 8 for each moving centre on either side of the gap.
const CUBES = [
  [-126, -136, 34],
  [113, -84, 33],
  [-73, 110, 31],
  [97, 113, 37],
  [13, -184, 62],
  [-119, 13, 47],
  [112, -8, 36],
  [6, 128, 49],
  [0, 0, 95],
] as const;
const boardRise = (i: number, spread: number) =>
  i === 0 ? -165 - 26 * spread : i === 1 ? -85 - 17 * spread : 96 + 34 * spread;

/** Lathed bearing with a recessed lamp and a double crown of contacts.
 * The open end is centred at the origin. */
function bearing(c: C2, R: Rig, color: string, brass: boolean, cap: boolean) {
  const k = R.c,
    edge = mixs(k.paper, color, 0.66),
    hot = mixs(k.paper, color, 0.24);
  const deep = k.rackGroove,
    drum = brass ? k.device : k.metal;
  const shade = brass ? mixs(k.module, k.hubBg, 0.31) : k.struct;
  const bronze = mixs(deep, k.wood, 0.44);
  const face = lgrad(c, -200, 0, 200, 0, [
    [0, drum],
    [0.164, deep],
    [0.214, brass ? bronze : deep],
    [0.33, brass ? mixs(shade, bronze, 0.46) : shade],
    [0.44, drum],
    [0.534, brass ? mixs(k.wood, color, 0.36) : shade],
    [0.72, deep],
    [0.81, brass ? bronze : drum],
    [0.83, deep],
    [1, drum],
  ]);
  c.save();
  if (cap) c.scale(1, -1);
  const pitch = cap ? 0.221 : 0.147;
  const collar = (r: number, y: number, h: number, dark = false) => {
    const side = metal(c, R, -r, r, brass);
    band(c, 0, y, r, r * pitch, h, dark ? shade : side, face, dark ? k.metal : edge);
  };
  const rail = (r: number, y: number, width: number, col: string, front = false) => {
    c.lineWidth = width;
    c.strokeStyle = col;
    c.beginPath();
    c.ellipse(0, y, r, r * pitch, 0, 0, front ? Math.PI : TAU);
    c.stroke();
  };
  const r = cap ? 264 : 227,
    upper = cap ? 32 : 57;
  collar(r + 16, upper + 123, 104, true);
  rail(r + 16, upper + 207, 12, css(edge, 0.31), true);
  rail(r + 16, upper + 211, 2, edge, true);
  for (let i = 0; i < 13; i++) {
    const a = (Math.PI * (i + 0.5)) / 13;
    const x = (r + 16) * Math.cos(a),
      y = upper + 142 + (r + 16) * pitch * Math.sin(a);
    c.fillStyle = metal(c, R, x - 10, x + 10, brass);
    c.fillRect(x - 10, y, 20, 52);
    strip(c, x - 2, y + 4, 5, 23, color, hot, 0.76);
  }
  collar(r + 16, upper + 84, 47);
  collar(r + 9, upper + 66, 29, true);
  collar(r + 13, upper + 58, 12);
  collar(r, upper, 65);
  const seams = brass ? 22 : 30;
  for (let i = 0; i < seams; i++) {
    const a = (Math.PI * (i + 0.5)) / seams,
      x = r * Math.cos(a),
      y = upper + pitch * r * Math.sin(a);
    c.fillStyle = css(deep, 0.7);
    c.fillRect(x, y, 2, 55);
    c.fillStyle = css(hot, 0.7);
    c.fillRect(x + 2, y, 1, 52);
    if (i % 5 === 2) strip(c, x - 4, y + 20, 9, 15, color, hot);
    else if (i % 3) {
      c.fillStyle = css(deep, 0.82);
      c.fillRect(x, y + 19, 5, 21);
      c.fillStyle = css(edge, 0.55);
      c.fillRect(x + 1, y + 17, 2, 3);
    }
  }
  // Reflections break where the light hits the split in the band.
  // Let their width shrink around the rim with the same foreshortening
  // as the bolts. Both rings use the same finish, seen from opposite ends.
  const turning = (r: number, y: number, pitchY: number, width: number) => {
    const n = 44;
    for (let j = 0; j < n; j++) {
      const theta = ((j + 0.15) * Math.PI) / n;
      const a = Math.sin(theta),
        b = Math.cos(theta);
      const x = r * b,
        v = y + r * pitchY * a,
        w = width * (0.15 + 0.85 * a);
      c.save();
      c.translate(x, v);
      c.transform(1, (-pitchY * b) / Math.max(0.17, a), 0, 1, 0, 0);
      c.fillStyle = css(j % 4 ? deep : hot, 0.23 + 0.23 * b * b);
      c.fillRect(-w * 0.51, 0, w, 0.39 * width);
      if (j % 3) {
        c.fillStyle = css(j % 2 ? color : k.paper, 0.83);
        c.fillRect(-w * 0.51, 0, w * 0.27, 0.48 * width);
        c.fillStyle = css(hot, 0.64);
        c.fillRect(-w * 0.32, 0.14 * width, w * 0.48, 1);
      }
      c.restore();
    }
  };
  turning(r, upper + 1, pitch, 12);
  rail(r, upper + 8, 1.4, css(edge, 0.68), true);
  rail(r, upper + 11, 2.1, css(deep, 0.73), true);
  rail(r, upper + 54, 4, shade, true);
  rail(r, upper + 59, 2, edge, true);
  collar(r - 9, upper - 19, 17, true);
  const turns = metal(c, R, 202, -202, brass);
  c.lineWidth = 18;
  c.strokeStyle = turns;
  c.beginPath();
  c.ellipse(0, upper - 21, r - 52, (r - 52) * pitch, 0, 0, TAU);
  c.stroke();
  rail(r - 20, upper - 19, 31, css(color, 0.22));
  rail(r - 20, upper - 19, brass ? 18 : 13, color);
  rail(r - 20, upper - 19, brass ? 12 : 6, hot);
  collar(158, upper - 14, 24);
  collar(149, upper - 26, 18, true);
  collar(140, upper - 29, 6);
  // The inner drum catches the light from the device and a much
  // narrower strip from the glass. Keep its open end level with y=0.
  collar(125, 0, cap ? 32 : 37);
  turning(125, cap ? 19 : 25, pitch, 7.5);
  rail(125, cap ? 23 : 30, 1.6, css(hot, 0.93), true);
  rail(125, cap ? 26 : 33, 1.1, css(deep, 0.86), true);
  rail(124, 0, 3.4, brass ? k.windowWarm : edge);
  rail(120, 0, 2.8, deep);
  for (let i = brass ? 2 : 0; i < 4; i++) rail(49 + i * 19, 0, i === 3 ? 3.2 : 1.3, i % 2 ? edge : color);
  c.fillStyle = color;
  c.fill(ell(0, 0, 37, 37 * pitch));
  c.fillStyle = hot;
  c.fill(ell(0, 0, 27, 27 * pitch));
  if (brass) {
    const contact = metal(c, R, -4, 4, true);
    for (let i = 0; i < 34; i++) {
      const a = ((i + 0.5) * TAU) / 34,
        h = i % 3 ? 12 : 24;
      c.save();
      c.translate(87 * Math.cos(a), 87 * pitch * Math.sin(a));
      c.fillStyle = contact;
      c.fillRect(-4, -h, 8, h);
      c.fillStyle = hot;
      c.fill(ell(0, -h, 3.8, 1.5));
      c.restore();
    }
  }
  if (brass) {
    for (const side of [-1, 1]) pool(c, side * 122, 7, 105, 81, color, 0.19);
    pool(c, 2, 8, 227, 60, color, 0.36);
  }
  pool(c, 0, 0, 171, 50, color, 0.32);
  c.restore();
}

const GLASS = 195,
  WINDOW = 0.657;
function sleeve(c: C2, R: Rig, light: string, span = 1, side: -1 | 0 | 1 = 0, readout?: ReadoutOptions) {
  const r = GLASS,
    cutaway = side !== 0;
  const k = R.c,
    h = LOWER - UPPER;
  const lip = mixs(k.paper, light, 0.48);
  // The closed pane fits between the rings. For a cutaway bring
  // the broken edges forward. The centre is open air.
  const a = cutaway ? 0 : Math.acos(r / 244);
  const upper = cutaway ? { r, y: 109, p: 0.235 } : { r: 244, y: -12, p: 0.221 };
  const lower = cutaway ? { r, y: h - 81, p: 0.157 } : { r, y: h, p: 0.147 };
  const pane = new Path2D();
  const half = (start: number, end: number) => {
    const b = cutaway ? start : 0,
      e = cutaway ? end : Math.PI;
    // The camera looks up at the open wings above the horizon.
    const f = cutaway ? -1 : 1;
    pane.ellipse(0, upper.y, upper.r, upper.r * upper.p, 0, f * start, f * end, cutaway);
    pane.lineTo(lower.r * Math.cos(e), lower.y + lower.r * lower.p * Math.sin(e));
    pane.ellipse(0, lower.y, lower.r, lower.r * lower.p, 0, e, b, true);
    pane.closePath();
  };
  const arc = Math.acos(WINDOW);
  if (side > 0) half(0, arc);
  else if (side < 0) half(Math.PI - arc, Math.PI);
  else half(a, Math.PI - a);
  c.save();
  c.translate(0, UPPER);
  c.scale(span, 1);
  c.save();
  c.clip(pane);
  c.fillStyle = lgrad(c, -r, 0, r, 0, [
    [0, css(light, 0.71)],
    [0.015, css(light, 0.36)],
    [0.095, css(k.screenGlow, 0.18)],
    [0.156, css(k.paper, 0.037)],
    [0.178, css(light, 0.15)],
    [0.25, css(light, 0.025)],
    [0.5, css(light, 0.013)],
    [0.85, css(k.holo, 0.062)],
    [0.876, css(k.paper, 0.124)],
    [0.95, css(light, 0.28)],
    [1, css(lip, 0.74)],
  ]);
  c.fillRect(-r, 0, 2 * r, h + 64);
  for (const sign of [-1, 1]) {
    if (side && side !== sign) continue;
    const u = sign * (r - 6);
    const v = sign < 0 ? upper.y + 110 : lower.y - 45;
    pool(c, u, v, 28, 176, light, 0.36);
    c.fillStyle = css(lip, 0.44);
    c.fillRect(u, sign < 0 ? 14 : h * 0.51, 1.15, h * 0.48);
    pool(c, sign * (r - 41), upper.y + 32, 79, 12, light, 0.59);
  }
  if (!cutaway) {
    // The back rim of the collector is seen through the glass.
    c.lineWidth = 2.24;
    c.strokeStyle = css(lip, 0.69);
    c.beginPath();
    c.ellipse(0, h, r - 2, r * 0.147, 0, Math.PI, TAU);
    c.stroke();
  } else {
    const gap = r * Math.cos(arc),
      w = (r - gap - 5) * span;
    c.fillStyle = css(mixs(k.screen, k.screenGlow, 0.38), 0.5);
    c.fillRect(-r, 0, r * 2, h);
    c.transform(1 / span, 0, 0, 1, side > 0 ? gap + 2 : -r + 3, upper.y - 4);
    paintReadout(c, R, w, lower.y - upper.y + 9, { light, ...readout });
  }
  c.restore();
  c.strokeStyle = css(light, 0.38);
  c.lineWidth = 5;
  c.stroke(pane);
  c.strokeStyle = css(lip, 0.81);
  c.lineWidth = 1.63;
  c.stroke(pane);
  c.restore();
}

export class Exhibit {
  private cap: Art;
  private foot: Art;
  private boards: Art[] = [];
  private layers?: readonly ExhibitLayer[];
  private stack: boolean;
  private span: number;
  private glass?: Art;
  private windows?: { left: Art; right: Art };
  private light: string;
  private hot: string;

  constructor(
    private R: Rig,
    o: ExhibitOptions = {}
  ) {
    const boards = !!o.layers || o.kind !== 'cubes',
      brass = o.brass ?? (boards && R.night < 0.5);
    this.span = o.span ?? (o.cutaway ? 1.76 : 1);
    if (!(this.span > 0 && Number.isFinite(this.span))) throw Error('Give the collars a positive width');
    const light = (this.light = o.light ?? (boards ? R.c.led : R.c.slot));
    this.hot = mixs(light, R.c.paper, 0.54);
    const res = o.res ?? 1.2;
    const housing = pack(
      {
        cap: [598, 398, (c) => bearing(c, R, light, brass, true), { origin: [299, 325] }],
        foot: [524, 398, (c) => bearing(c, R, light, brass, false), { origin: [262, 74] }],
      },
      res
    );
    this.cap = housing.cap;
    this.foot = housing.foot;
    if (o.glass ?? (o.cutaway || !boards)) {
      const tint = typeof o.glass === 'string' ? o.glass : light;
      if (o.cutaway) {
        const pair = o.cutaway === true ? ([{ diagram: 'orbit' }, { diagram: 'network' }] as const) : o.cutaway;
        // Bake just the two strips, at the width they occupy. The air
        // between them never takes texture space or a blending pass.
        const margin = Math.ceil(3 * this.span);
        const wing = (side: -1 | 1, options: ReadoutOptions): Illustration => [
          GLASS * (1 - WINDOW) * this.span + 2 * margin,
          406,
          (c) => sleeve(c, R, tint, this.span, side, options),
          { origin: [margin + (side < 0 ? GLASS : -GLASS * WINDOW) * this.span, 238] },
        ];
        this.windows = pack({ left: wing(-1, pair[0]), right: wing(1, pair[1]) }, res * 1.12);
      } else this.glass = bakeAt(400, 552, 200, 296, (c) => sleeve(c, R, tint), { res: 0.81 * res });
    }
    this.stack = !o.layers && o.kind === 'stack';
    if (o.layers) this.layers = o.layers;
    else if (o.kind === 'stack') {
      // A board higher than the eye shows its underside. Keep room
      // between the pins even at the narrowest spacing.
      const specs = [
        [262, -0.126, -131, -26],
        [177, -0.067, -65, -10],
        [282, -0.086, 10, 7],
        [300, 0.119, 85, 28],
      ] as const;
      const sheets: Record<string, Illustration> = {};
      specs.forEach(([size, pitch], i) => {
        sheets[i] = [
          size * 1.47,
          size * 0.36,
          (c) => paintChip(c, R, size, { pitch, light, yaw: 0.65, brass: true }),
          { origin: [size * 0.735, size * (pitch < 0 ? 0.236 : 0.124)] },
        ];
      });
      const plates = pack(sheets, res * 1.17);
      this.layers = specs.map(([, , y, travel], i) => ({ art: plates[i]!, y, travel }));
    } else if (boards) {
      const face = (size: number, pitch: number): Illustration => [
        1.5 * size,
        0.47 * size,
        (c) => paintChip(c, R, size, { pitch, light, yaw: 0.73 }),
        { origin: [0.75 * size, (pitch < 0 ? 0.28 : 0.164) * size] },
      ];
      const chips = pack({ top: face(236, -0.228), middle: face(165, -0.154), bottom: face(213, 0.154) }, res * 1.28);
      this.boards.push(chips.top, chips.middle, chips.bottom);
      this.boards.push(
        bakeAt(
          185,
          168,
          92.5,
          84,
          (c) => {
            c.translate(0, -50);
            paintChip(c, R, 116, { core: true, pitch: 0.109, light, yaw: 0.53 });
          },
          { res: res * 1.54 }
        )
      );
    }
  }

  /** Follow a mark on an exploded layer as the stack opens. */
  point(i: number, x: number, y: number, scale = 1, spread = 0.42, offset: Pt = [0, 0]): Pt {
    const layer = this.layers?.[i];
    if (!layer) throw Error('No such exhibit layer');
    const k = layer.scale ?? 1;
    return [
      x + scale * ((layer.x ?? 0) + offset[0] * k),
      y + scale * (layer.y + clamp(spread) * (layer.travel ?? 0) + offset[1] * k),
    ];
  }
  /** Centre of the amber socket on the forward face, or the main cube. */
  target(x: number, y: number, scale = 1): Pt {
    return this.boards.length ? [x - Math.sin(0.53) * 58 * scale, y + Math.cos(0.53) * 58 * 0.109 * scale] : [x, y];
  }

  draw(st: Stage, x: number, y: number, t: number, o: ExhibitFrame = {}): Source {
    const s = o.scale ?? 1,
      a = o.alpha ?? 1,
      power = clamp(o.power ?? 0.86);
    const spread = clamp(o.spread ?? 0.42),
      light = this.light,
      hot = this.hot;
    const [tx, ty] = this.target(x, y, s);
    const source = { x: tx, y: ty, r: 466 * s, color: light, k: power * a, depth: o.depth };
    if (!(a > 0 && s > 0)) return source;
    const { depth, haze, screen, clip } = o,
      layer = { depth, haze, screen, clip };
    const art = (img: Art, h: number) => st.sprite(img, x, y + h * s, { ...layer, scale: s, alpha: a });
    const glow = (u: number, v: number, rx: number, ry: number, k: number) =>
      st.glow(x + u * s, y + v * s, rx * s, light, { ...layer, ry: ry * s, gain: k * power, alpha: a });
    const hardware = { ...layer, sx: s * this.span, sy: s, alpha: a };
    st.sprite(this.cap, x, y + UPPER * s, hardware);
    st.sprite(this.foot, x, y + LOWER * s, hardware);
    glow(0, UPPER, 242, 72, this.layers ? 0.45 : 0.86);
    glow(0, LOWER, 225, 57, this.layers ? 0.49 : 1.12);
    glow(0, -32, 215, 465, this.layers ? 0.056 : 0.24);
    const guide = (u: number, start: number, end: number, j: number, width: number) => {
      const xx = x + u * s,
        top = y + s * start,
        h = (end - start) * s;
      st.rect(xx, top + h * 0.5, width * s, h, light, { ...layer, gain: 0.66 + 0.79 * power, alpha: a * 0.78, add: 0.34 });
      // The moving charge has time to clear both contacts before wrapping.
      const v = 0.5 + 0.5 * Math.sin(0.97 * t + 1.27 * j),
        k = Math.sin(Math.PI * v);
      st.rect(xx, top + v * h, 1.4 * width * s, Math.min(37 * s, h * 0.28) * k, hot, {
        ...layer,
        alpha: a * power * k,
        add: 0.62,
        gain: 1.83,
      });
    };
    if (this.layers) {
      for (let i = -3; i <= 3; i++) guide(i * 49, UPPER, LOWER, i, i % 2 ? 2.9 : 1.39);
      for (const z of this.layers) {
        const u = x + s * (z.x ?? 0),
          v = y + s * (z.y + spread * (z.travel ?? 0)),
          scale = s * (z.scale ?? 1);
        const width = z.art.w * scale;
        st.glow(u, v, width * 0.65, light, { ...layer, ry: width * 0.172, gain: 0.173 * power, alpha: a });
        if (!this.stack) st.sprite(z.art, u, v, { ...layer, scale, alpha: a });
      }
      if (this.stack) {
        // Bake and draw the four boards together. Keep all four pools
        // behind the pins so the sheet can go through in a single run.
        for (const z of this.layers) art(z.art, z.y + spread * z.travel!);
        const base = this.layers[this.layers.length - 1]!;
        const h = base.y + spread * base.travel! + 17;
        st.glow(x, y + h * s, base.art.w * s * 0.47, this.R.c.slot, { ...layer, ry: 39 * s, gain: 0.66 * power, alpha: a });
      }
    } else if (this.boards.length) {
      const top = boardRise(0, spread),
        low = boardRise(2, spread);
      for (let i = -5; i <= 5; i++) {
        const u = 13 * i;
        guide(u, UPPER + 6, LOWER - 5, i, i % 3 ? 1.4 : 3);
        for (const yy of [top - 17, low + 20]) {
          st.rect(x + s * u, y + s * yy, 3.7 * s, 13 * s, hot, { ...layer, alpha: a * 0.93 });
        }
      }
      for (let i = 0; i < 3; i++) art(this.boards[i]!, boardRise(i, spread));
      for (let i = 0; i < 3; i++) {
        const h = boardRise(i, spread);
        glow(0, h, 184, 37, 0.21);
        glow(60, h + 8, 83, 17, 0.26 + 0.14 * Math.sin(3 * t + i));
      }
      art(this.boards[3]!, 0);
      st.glow(tx, ty, 74 * s, light, { ...layer, alpha: a, gain: power * 0.52 });
      st.rect(tx, ty, 22 * s, 24 * s, hot, { ...layer, add: 0.71, alpha: a * power, gain: 1.33 });
    } else {
      let j = 0;
      for (const [u, v, size] of CUBES) {
        const xx = u * (0.94 + spread * 0.28),
          yy = v * (0.95 + 0.09 * spread) + (v ? 8 * Math.sin(t * 0.93 + j) : 0);
        guide(xx, UPPER, yy, j, size > 60 ? 2.4 : 1.3);
        if (size > 60) guide(xx, yy, LOWER, j, 1.6);
        drawCube(st, this.R, x + s * xx, y + s * yy, size * s, (o.angle ?? 0.68 + t * 0.34) + j * 1.54, {
          ...layer,
          power,
          alpha: a,
          light,
          pitch: 0.32,
        });
        j++;
      }
    }
    if (this.glass) st.sprite(this.glass, x, y, hardware);
    if (this.windows) {
      art(this.windows.left, 0);
      art(this.windows.right, 0);
    }
    return source;
  }
}
