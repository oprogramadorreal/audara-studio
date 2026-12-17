// Surfaces and equipment share a contact line. Everything here can be baked
// into a busier drawing, or used separately (for example on DepthStage).
import { polyPath, rr, type Pt } from './art';
import { css, mixs } from './color';
import { pool, strip, metal, gleam, relief, type C2 } from './finish';
import { paintGlass } from './instruments';
import type { Rig } from './light';
import { ell, lgrad, paintMonitor, paintKeyboard, paintChairBack, paintSmallPlant } from './props';
import { paintReadout, type ReadoutOptions } from './readout';

export interface WorktopOptions {
  /** Half the apparent depth. (0,0) is the middle of the top. */
  depth?: number;
  /** How far the back edge shifts right, in drawing units. */
  shift?: number;
  base?: string;
  accent?: string;
  /** Front apron below the top. Omit for a slab on its own. */
  cabinet?: number;
  light?: boolean;
  /** Light spilling onto the surface. The lip stays in shade. */
  wash?: string;
  /** Polished inlays and vertical reflections of the trim, 0..1. */
  polish?: number;
  /** Inlays and reflections in the plane of the top. Origin at its centre. */
  surface?: (c: C2, w: number, h: number) => void;
}

/** Origin of a prop resting at (u,v) on this top. (0,0) is the rear
 * left corner, (1,1) is the front right. Figures and props stay upright. */
export function worktopPoint(w: number, u: number, v = 0.5, o: WorktopOptions = {}): Pt {
  const d = o.depth ?? w * 0.062;
  return [(u - 0.5) * w + (0.5 - v) * (o.shift ?? w * 0.14), (v * 2 - 1) * d];
}

/** Curved enamel lip, polished top, optional lit cabinet. The two
 * contact shadows at the edge lie inside the paint of the lip. */
export function paintWorktop(c: C2, R: Rig, w: number, o: WorktopOptions = {}) {
  if (!(w > 0)) return;
  const k = R.c,
    d = o.depth ?? w * 0.062,
    shift = o.shift ?? w * 0.14;
  const low = o.base ?? k.metal,
    accent = o.accent ?? k.windowWarm;
  const high = mixs(low, k.metalLit, 0.66),
    dark = mixs(low, k.structDeep, 0.72);
  const t = Math.max(4, Math.min(d * 0.84, w * 0.036)),
    x = -w * 0.5 - shift * 0.5;
  if (!(d > 0)) throw Error('Give the worktop positive depth');
  c.save();
  if (o.cabinet && o.cabinet > t * 1.4) {
    const h = o.cabinet;
    pool(c, x + w * 0.5, d + h, w * 0.57, t * 1.23, k.structDeep, 0.72);
    relief(c, R, rr(x + 0.045 * w, d, 0.91 * w, h, t * 0.5), [x, d, w, h], low, {
      edge: 0.24 * t,
      gloss: 0.16,
      detail: (g) => {
        for (let j = 0; j < 4; j++) {
          const z = x + w * (0.061 + 0.22 * j);
          g.fillStyle = lgrad(g, z, d, z + 0.21 * w, d, [
            [0, dark],
            [0.14, low],
            [0.85, dark],
            [1, k.structDeep],
          ]);
          g.fill(rr(z, d + t, 0.213 * w, h - 1.4 * t, t * 0.29));
          g.fillStyle = high;
          g.fill(rr(z + w * 0.042, d + 0.29 * h, 0.13 * w, 0.17 * t, 0.06 * t));
        }
      },
    });
    if (o.light !== false) {
      for (const u of [0.052, 0.948])
        strip(c, x + w * u - t * 0.11, d + 1.16 * t, t * 0.22, (h - 1.32 * t) * 0.81, accent, k.paper, 0.83);
    }
  }
  c.save();
  c.transform(1, 0, -shift / (2 * d), 1, 0, 0);
  const top = rr(-w * 0.5, -d, w, 2 * d, Math.min(d * 0.46, t * 0.84));
  // Carry the casing right around the near corner, also when the
  // vanishing point is to the left. The overlap closes the curved ends.
  c.fillStyle = dark;
  c.fill(top);
  c.restore();
  if (shift) {
    const side = x + (shift > 0 ? w : 0),
      reach = side + shift;
    const sx = Math.sign(shift) * Math.min(d * 0.46, t * 0.84);
    c.fillStyle = lgrad(c, reach, -d, side, d, [
      [0, low],
      [0.1, high],
      [0.28, low],
      [1, dark],
    ]);
    c.fill(
      polyPath([
        [reach - sx, -d],
        [reach, -d + 0.31 * t],
        [reach, -d + t],
        [side, d + 0.76 * t],
        [side - sx, d + 0.98 * t],
        [side - 2 * sx, d - 0.33 * t],
      ])
    );
  }
  c.fillStyle = lgrad(c, x, 0, x + w, 0, [
    [0, dark],
    [0.024, high],
    [0.085, low],
    [0.43, dark],
    [0.88, low],
    [0.98, high],
    [1, dark],
  ]);
  c.fill(rr(x, d - t * 0.42, w, t * 1.47, t * 0.5));
  if (o.light !== false) {
    strip(c, x + w * 0.06, d + t * 0.48, w * 0.88, t * 0.28, accent, k.paper);
    for (const f of [0.14, 0.84]) pool(c, x + w * f, d + 0.6 * t, t * 3, t * 1.14, accent, 0.38);
  }
  c.save();
  c.transform(1, 0, -shift / (2 * d), 1, 0, 0);
  c.clip(top);
  c.fillStyle = lgrad(c, -w * 0.5, 0, w * 0.5, 0, [
    [0, high],
    [0.07, low],
    [0.23, mixs(low, accent, 0.26)],
    [0.29, mixs(high, accent, 0.54)],
    [0.32, low],
    [0.57, dark],
    [0.75, low],
    [0.94, high],
    [1, low],
  ]);
  c.fillRect(-0.5 * w, -d, w, 2 * d);
  for (const q of [0.07, 0.12, 0.88, 0.91]) {
    c.fillStyle = css(k.paper, 0.16);
    c.fillRect((q - 0.5) * w, -d, 0.012 * w, d * 2);
  }
  if (o.wash) {
    c.fillStyle = lgrad(c, -w * 0.5, 0, w * 0.5, 0, [
      [0, css(o.wash, 0.23)],
      [0.18, css(o.wash, 0.47)],
      [0.64, css(o.wash, 0.88)],
      [1, css(o.wash, 0.19)],
    ]);
    c.fillRect(-0.5 * w, -d, w, 2 * d);
  }
  if (o.polish) {
    c.save();
    c.globalAlpha *= Math.min(1, Math.max(0, o.polish));
    const s = Math.min(w, d * 12);
    for (const f of [-0.412, -0.354, -0.328, -0.21, -0.127, -0.077, 0.022, 0.058, 0.13, 0.189, 0.28, 0.39, 0.444]) {
      const z = Math.sin(55 * f) ** 2;
      gleam(c, w * f, -d, s * (0.004 + 0.026 * z), (2.13 + z) * d, z > 0.25 ? accent : k.paper, {
        seed: Math.round(312 * f),
        drift: 1.46 * shift,
      });
    }
    for (const v of [-0.96, -0.53, 0.79, 0.92]) {
      c.fillStyle = metal(c, R, -0.5 * w, 0.5 * w, true);
      c.fillRect(-0.5 * w, d * v, w, 0.044 * d);
      strip(c, -0.5 * w, d * (v + 0.033), w, 0.024 * d, accent, k.lampLight);
    }
    for (let i = -4; i <= 4; i++) {
      c.fillStyle = css(k.paper, 0.48);
      c.fillRect(i * 0.109 * w, -d, 0.0014 * s, d * 2);
    }
    c.restore();
  }
  if (o.surface) {
    c.save();
    o.surface(c, w, 2 * d);
    c.restore();
  }
  c.strokeStyle = css(k.paper, 0.52);
  c.lineWidth = 0.11 * t;
  c.stroke(top);
  c.restore();
  c.restore();
}

/** Open portable screen, seen from either side. Origin beneath the
 * hinge. The screen callback receives the upright 288 by 173 display. */
export function paintNotebook(
  c: C2,
  R: Rig,
  w: number,
  o: ReadoutOptions & {
    back?: boolean;
    slant?: number;
    tilt?: number;
    draw?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0)) return;
  const k = R.c,
    d = k.structDeep,
    light = o.light ?? k.slot;
  const metalLit = mixs(k.metalLit, k.paper, 0.48),
    back = o.back ?? false;
  c.save();
  c.scale(w / 320, w / 320);
  c.transform(1, o.tilt ?? 0.051, 0, 1, 0, 0);
  pool(c, 0, 1, 203, 27, d, 0.88);
  const x = back ? 39 : -37,
    z = back ? -1 : 1;
  c.save();
  c.transform(1, 0, (x / 38) * z, z, 0, -5);
  c.fillStyle = d;
  c.fill(rr(-166, -8, 332, 48, 5));
  c.fillStyle = metal(c, R, -164, 164);
  c.fill(rr(-165, -10, 330, 44, 5));
  c.fillStyle = k.device;
  c.fill(rr(-161, -10, 322, 41, 4));
  if (!back) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 12; i++) {
        c.fillStyle = j === 0 && i === 11 ? k.led : k.metal;
        c.fill(rr(-144 + 24 * i, 7 * j, 20, 5, 1.2));
      }
    c.fillStyle = k.metalLit;
    c.fillRect(-27, 21, 54, 8);
  }
  c.restore();
  c.save();
  c.transform(1, 0, o.slant ?? (back ? -0.32 : 0.23), 1, 0, -14);
  const frame = rr(-160, -198, 320, 198, 12);
  c.fillStyle = metal(c, R, -165, 161);
  c.fill(rr(-165, -201, 327, 202, 13));
  c.strokeStyle = css(k.windowWarm, 0.8);
  c.lineWidth = 2.7;
  c.stroke(frame);
  c.fillStyle = lgrad(c, -160, -201, 156, 0, [
    [0, k.metal],
    [0.29, k.device],
    [1, d],
  ]);
  c.fill(frame);
  c.save();
  c.clip(frame);
  if (back) {
    pool(c, 0, -101, 79, 69, light, 0.36);
    c.lineWidth = 6;
    c.strokeStyle = mixs(k.paper, light, 0.79);
    c.stroke(ell(0, -101, 23, 23));
    c.fillStyle = css(metalLit, 0.07);
    c.fill(
      polyPath([
        [-132, -201],
        [-76, -201],
        [-153, 0],
        [-219, 0],
      ])
    );
  } else {
    c.translate(-144, -186);
    paintGlass(
      c,
      R,
      288,
      173,
      (g) => {
        g.fillStyle = k.screen;
        g.fillRect(0, 0, 288, 173);
        if (o.draw) o.draw(g);
        else paintReadout(g, R, 288, 173, o);
      },
      { light }
    );
  }
  c.restore();
  c.restore();
  c.fillStyle = d;
  c.fill(rr(-160, -16, 320, 13, 4));
  c.fillStyle = k.metal;
  c.fill(rr(-160, -16, 320, 4, 1));
  c.fillStyle = metalLit;
  c.fillRect(-151, -15, 79, 1.6);
  c.fillRect(121, -15, 19, 1.6);
  c.restore();
}

/** Rounded opening for an interior, shopfront, tank or cutaway (01,
 * 04, 05). Paint the view through the opening first or use inside().
 * The haze, mullions and lamp are in front of that picture. */
export function paintOpening(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    edge?: number;
    radius?: number;
    light?: string;
    tint?: string;
    divisions?: number;
    /** Optional opening at each inset distance, measured in drawing units. */
    outline?: (inset: number) => Path2D;
    /** Strength of the built-in strip above the window. */
    lamp?: number;
    glass?: number;
    inside?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    b = o.edge ?? 0.075 * Math.min(w, h),
    r = o.radius ?? 0.17 * Math.min(w, h);
  if (!(b > 0 && 2 * b < Math.min(w, h))) throw Error('Leave space inside the opening');
  const l = o.light ?? k.windowWarm,
    wall = R.night > 0.4 ? k.metal : k.wallLit;
  const s = mixs(wall, R.hex.shadow, 0.53);
  const p = (d: number) =>
    o.outline ? new Path2D(o.outline(d)) : rr(d, d, w - 2 * d, h - 2 * d, Math.max(0, r - 0.71 * d));
  const ring = (d0: number, d1: number, fill: string | CanvasGradient) => {
    const line = p(d0);
    line.addPath(p(d1));
    c.fillStyle = fill;
    c.fill(line, 'evenodd');
  };
  c.save();
  c.clip(p(b));
  if (o.inside) {
    c.save();
    o.inside(c);
    c.restore();
  }
  c.fillStyle = lgrad(c, 0, 0, w, 0, [
    [0, css(s, 0.87)],
    [0.18, css(s, 0)],
    [0.86, css(s, 0)],
    [1, css(s, 0.72)],
  ]);
  c.fillRect(0, 0, w, h);
  const n = o.divisions ?? 1;
  for (let i = 1; i < n; i++) {
    const x = b + ((w - 2 * b) * i) / n;
    c.fillStyle = s;
    c.fillRect(x - b * 0.18, b, b * 0.36, h);
    c.fillStyle = wall;
    c.fillRect(x - b * 0.16, b, b * 0.22, h);
    c.fillStyle = css(l, 0.51);
    c.fillRect(x - b * 0.16, b, b * 0.057, h);
  }
  const glass = o.glass ?? 0.41;
  if (glass > 0) {
    c.globalAlpha *= glass;
    const g = o.tint ?? k.holo;
    c.fillStyle = lgrad(c, 0, 0, w, h, [
      [0, css(g, 0.18)],
      [0.72, css(g, 0.54)],
      [1, css(g, 0.22)],
    ]);
    c.fillRect(0, 0, w, h);
    c.fillStyle = css(k.paper, 0.21);
    c.fill(
      polyPath([
        [w * 0.25, 0],
        [w * 0.41, 0],
        [w * 0.13, h],
        [w * -0.04, h],
      ])
    );
    c.fill(
      polyPath([
        [w * 0.78, 0],
        [w * 0.815, 0],
        [w * 0.55, h],
        [w * 0.49, h],
      ])
    );
  }
  c.restore();
  c.save();
  ring(
    0,
    b,
    lgrad(c, 0, 0, 0, h, [
      [0, mixs(wall, l, 0.56)],
      [0.37, wall],
      [0.96, s],
      [1, wall],
    ])
  );
  ring(0, 0.1 * b, css(k.paper, 0.53));
  ring(
    0.43 * b,
    b,
    lgrad(c, 0, 0, w, 0, [
      [0, s],
      [0.08, mixs(wall, l, 0.43)],
      [0.11, s],
      [0.65, wall],
      [0.894, s],
      [1, mixs(l, wall, 0.22)],
    ])
  );
  ring(0.87 * b, b, s);
  const lamp = (col: string, a: number) =>
    lgrad(c, 0, 0, 0, h, [
      [0, css(col, a)],
      [0.22, css(col, a * 0.96)],
      [0.6, css(col, 0)],
    ]);
  c.globalAlpha *= o.lamp ?? 1;
  ring(0, 0.49 * b, lamp(l, 0.37));
  ring(0.12 * b, 0.36 * b, lamp(l, 1));
  ring(0.12 * b, 0.2 * b, lamp(mixs(k.paper, l, 0.46), 1));
  pool(c, 0.24 * w, 0, 0.38 * w, b * 3, l, 0.39);
  c.restore();
}

/** A desk for a distant row of workers, seen from behind.
 * Origin at the floor under the top. Set chair:false to put a live
 * character there. Paint a custom display inside its screen bounds. */
export function paintWorkstation(
  c: C2,
  R: Rig,
  w: number,
  o: {
    screens?: 1 | 2 | 3;
    chair?: boolean;
    plant?: boolean;
    seed?: number;
    shift?: number;
    display?: (c: C2, i: number, w: number, h: number) => void;
  } = {}
) {
  if (!(w > 0)) return;
  const n = o.screens ?? 2,
    seed = o.seed ?? 13,
    shift = o.shift ?? 0.075 * w;
  const k = R.c,
    u = w / 522;
  c.save();
  c.scale(u, u);
  c.translate(0, -206);
  pool(c, -shift / (2 * u), 224, 310, 36, k.structDeep, 0.67);
  const desk = { shift: shift / u, depth: 32, cabinet: 174 };
  paintWorktop(c, R, 522, desk);
  const space = o.plant ? 0.78 : 0.96,
    gap = (522 * space) / n;
  for (let i = 0; i < n; i++) {
    const x = 0.02 + ((i + 0.5) * space) / n,
      z = Math.min(258, gap - 33);
    c.save();
    c.translate(...worktopPoint(522, x, 0.26, desk));
    const r = paintMonitor(c, R, z, z * 0.614, { chrome: 0 });
    c.translate(r.x, r.y);
    c.clip(rr(0, 0, r.w, r.h, 3));
    if (o.display) o.display(c, i, r.w, r.h);
    else paintReadout(c, R, r.w, r.h, { diagram: (i + seed) % 2 ? 'network' : 'orbit', seed: seed + i });
    pool(c, r.w * 0.5, r.h * 0.6, r.w * 0.7, r.h * 0.9, k.holo, 0.29);
    c.restore();
  }
  if (o.plant) {
    c.save();
    c.translate(...worktopPoint(522, 0.894, 0.43, desk));
    paintSmallPlant(c, R, 1.12, seed);
    c.restore();
  }
  c.translate(...worktopPoint(522, 0.45, 0.82, desk));
  paintKeyboard(c, R, 149);
  if (o.chair !== false) {
    c.translate(19, 233);
    paintChairBack(c, R, 1.453);
  }
  c.restore();
}
