// A receding ground plane for painted settings. Bake it once, then
// place the painting at any depth. Positive y points toward the viewer.
import { polyPath, type Pt } from './art';
import { css, mixs } from './color';
import { type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad, paintRock } from './props';
import { mulberry32, clamp } from '../engine/util';

/** Pebbles, dunes or broken stone on a low plain. Top left origin.
 * The larger pieces are replaced by the caller's painter when supplied,
 * so the same spacing and shadows work with shells, debris, grass or ice. */
export function paintScree(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    seed?: number;
    base?: string;
    lit?: string;
    rock?: string;
    maxSize?: number;
    density?: number;
    /** A clear path or foundation, in drawing units. */
    clear?: (x: number, y: number, width: number) => boolean;
    /** The painter starts at the foot, centred below a patch w by h. */
    stone?: (c: C2, w: number, h: number, seed: number) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    seed = o.seed ?? 17,
    rnd = mulberry32(seed);
  const base = o.base ?? k.regolithShade,
    lit = o.lit ?? k.regolith,
    rock = o.rock ?? k.rock;
  const max = o.maxSize ?? Math.min(w * 0.058, h * 0.42);
  const side = R.L[0] < 0 ? -1 : 1;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, h, [
    [0, mixs(base, lit, 0.9)],
    [0.25, mixs(base, lit, 0.67)],
    [1, mixs(base, lit, 0.28)],
  ]);
  c.fillRect(0, 0, w, h);
  // Overlapping runs of low ridges. Break the bright edge before
  // the next run so the flats between them stay legible.
  for (let j = 0; j < 19; j++) {
    const t = (j + 0.23 * rnd()) / 19,
      y = t * h,
      dy = (0.013 + t * 0.05) * h;
    const dx = w * (0.012 + 0.037 * t),
      top: Pt[] = [],
      step: Pt[] = [];
    for (let x = -dx; x < w + 2 * dx; x += dx) {
      const point: Pt = [x, y + dy * (rnd() - 0.5)];
      top.push(point);
      if (rnd() < 0.7) step.push([x + 0.42 * dx, point[1] - 0.092 * dy]);
      step.push([x, point[1] + dy * rnd() * 0.38]);
    }
    c.fillStyle = css(j % 3 === 2 ? base : lit, 0.13 + 0.27 * rnd());
    c.fill(polyPath([...top, [w, y + dy], [0, y + dy]]));
    c.fillStyle = css(lit, 0.51 * rnd());
    c.fill(polyPath([...top, ...step.reverse()]));
  }
  const n = Math.round(Math.min(5300, (w * h) / 173));
  for (let i = 0; i < n; i++) {
    const t = rnd(),
      x = rnd() * w,
      y = h * t;
    const rx = (0.1 + 0.9 * t) * h * (0.001 + 0.026 * rnd() ** 3);
    c.fillStyle = css(rnd() < 0.62 ? rock : lit, 0.12 + 0.64 * rnd());
    c.fill(ell(x, y, rx * (i % 11 ? 1 : 4), 0.37 * rx));
  }
  if (max > 0) {
    const count = Math.ceil(140 * clamp(((o.density ?? 1) * w * h) / (max * max * 42), 0, 12));
    // Back to front by construction. Distant pieces coalesce into
    // one shadow and a fleck with no need for their smaller facets.
    for (let j = 0; j < count; j++) {
      const t = (j + rnd()) / count,
        y = h * t,
        x = rnd() * w;
      const a = max * (0.15 + 0.81 * t) * (0.07 + 0.93 * rnd() ** 3),
        b = a * (0.21 + 0.32 * rnd());
      const hue = rnd(),
        stretch = rnd();
      if (o.clear?.(x, y, a)) continue;
      c.save();
      c.translate(x, y);
      c.fillStyle = css(rock, 0.3 + 0.41 * t);
      const dx = -side * (0.65 + stretch * 0.82) * a;
      c.fill(
        polyPath([
          [-0.48 * a, -0.073 * b],
          [dx, -0.16 * b],
          [dx * 0.81, 0.07 * b],
          [dx * 0.51, 0.09 * b],
          [dx * 0.36, 0.18 * b],
          [0.44 * a, 0.032 * b],
        ])
      );
      c.fillStyle = css(rock, 0.78);
      c.fill(ell(0, 0, 0.51 * a, 0.084 * b));
      if (a < 5) {
        c.fill(
          polyPath([
            [-a * 0.5, 0],
            [0, -b],
            [0.5 * a, 0],
          ])
        );
      } else if (o.stone) o.stone(c, a, b, seed + j);
      else {
        c.scale(side, 1);
        paintRock(c, R, a, b, { seed: seed + j, base: mixs(rock, base, 0.46 * hue), lit });
      }
      c.restore();
    }
  }
  c.restore();
}

/** A tilted sheet of glass in a folding stand. Bottom centre.
 * Useful for solar panels, information boards and greenhouse panes.
 * Top edge moves right by slant times h. Draw into the glass in
 * its own coordinates, from (0,0) to (w,h). */
export function paintArray(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    slant?: number;
    base?: string;
    frame?: string;
    cols?: number;
    rows?: number;
    draw?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    steel = o.frame ?? k.baseMetal,
    base = o.base ?? k.solar;
  const shade = mixs(steel, k.structDeep, 0.73),
    lit = mixs(steel, k.paper, 0.71);
  const s = o.slant ?? -0.83,
    dx = h * s,
    bar = 0.052 * h;
  c.save();
  c.fillStyle = css(k.structDeep, 0.69);
  c.fill(ell(dx * 0.26, 0, (w + Math.abs(dx)) * 0.58, 0.07 * h));
  for (const x of [-0.43 * w, 0.43 * w]) {
    const leg = new Path2D();
    leg.moveTo(x + dx, 0);
    leg.lineTo(x + dx, -h);
    leg.lineTo(x, h * -0.03);
    leg.closePath();
    c.lineJoin = 'round';
    c.lineWidth = bar * 1.84;
    c.strokeStyle = shade;
    c.stroke(leg);
    c.lineWidth = 0.54 * bar;
    c.strokeStyle = steel;
    c.stroke(leg);
    c.fillStyle = k.structDeep;
    c.fillRect(x + dx - 2 * bar, -1.2 * bar, 4.3 * bar, 1.5 * bar);
  }
  c.transform(1, 0, -s, 1, dx - w / 2, -h);
  c.fillStyle = shade;
  c.fillRect(-bar, -bar, w + bar * 2, h + bar * 1.18);
  c.fillStyle = lit;
  c.fillRect(-bar, -bar, w + bar * 2, h + bar * 0.79);
  c.fillStyle = lgrad(c, 0, 0, 0, h, [
    [0, mixs(base, k.slot, 0.12)],
    [1, base],
  ]);
  c.fillRect(0, 0, w, h);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.save();
  if (o.draw) o.draw(c);
  else {
    const cols = o.cols ?? 4,
      rows = o.rows ?? 2;
    c.fillStyle = css(lit, 0.83);
    for (let i = 1; i < cols; i++) c.fillRect((i * w) / cols - 0.23 * bar, 0, 0.46 * bar, h);
    for (let i = 1; i < rows; i++) c.fillRect(0, (i * h) / rows - 0.31 * bar, w, 0.62 * bar);
    c.fillStyle = css(k.slot, 0.32);
    for (let i = 1; i < rows * 7; i++) c.fillRect(0, (i * h) / rows / 7, w, 0.116 * bar);
  }
  c.restore();
  c.fillStyle = css(k.paper, 0.11);
  c.fill(
    polyPath([
      [0, 0],
      [w * 0.69, 0],
      [w * 0.22, h],
      [0, h],
    ])
  );
  c.restore();
}

/** Ribbed enamel shell with a recessed end cap, for tunnels, cabins,
 * pipes, tanks. The cap faces right. Centre the origin under the hull.
 * A callback can add a seal, hatch, fan or lens in the unit circle. */
export function paintPod(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    base?: string;
    accent?: string;
    ribs?: number;
    end?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    steel = o.base ?? k.baseMetal,
    hot = o.accent ?? k.windowWarm;
  const a = Math.min(0.318 * h, w * 0.243),
    x = w * 0.5 - a,
    y = h * 0.468;
  const deep = mixs(steel, k.structDeep, 0.64),
    face = mixs(steel, k.structDeep, 0.27),
    lit = mixs(steel, k.paper, 0.79);
  c.save();
  c.fillStyle = css(deep, 0.81);
  c.fill(ell(-w * 0.196, 0, w * 0.71, h * 0.053));
  for (const dx of [-0.84, 0.046, 0.861]) {
    c.fillStyle = deep;
    c.fillRect(dx * x - h * 0.061, -h * 0.158, h * 0.158, h * 0.148);
    c.fillStyle = steel;
    c.fillRect(dx * x + h * 0.034, -h * 0.158, h * 0.061, h * 0.148);
    c.fillStyle = k.structDeep;
    c.fillRect(dx * x - h * 0.092, -h * 0.048, h * 0.224, h * 0.069);
  }
  c.translate(0, -h * 0.521);
  const body = new Path2D();
  body.ellipse(-x, 0, a, y, 0, Math.PI * 0.5, Math.PI * 1.5);
  body.ellipse(x, 0, a, y, 0, -Math.PI * 0.5, Math.PI * 0.5);
  body.closePath();
  c.fillStyle = lgrad(c, 0, -y, 0, y, [
    [0, lit],
    [0.14, steel],
    [0.21, face],
    [0.25, steel],
    [0.64, face],
    [0.79, deep],
    [0.83, face],
    [1, deep],
  ]);
  c.fill(body);
  c.save();
  c.clip(body);
  const edge = (dx: number, colour: string, size: number) => {
    const rim = new Path2D();
    rim.ellipse(dx, 0, a, y, 0, Math.PI * 0.5, Math.PI * 1.5);
    c.lineWidth = size * h;
    c.strokeStyle = colour;
    c.stroke(rim);
  };
  const n = Math.max(1, Math.round(o.ribs ?? 5));
  for (let j = 0; j < n; j++) {
    const dx = -x + (2 * x * j) / n;
    edge(dx, deep, 0.032);
    edge(dx + h * 0.011, steel, 0.021);
    edge(dx + h * 0.022, lit, 0.008);
    if (j % 2 === 0) {
      c.fillStyle = k.structDeep;
      c.fillRect(dx - a * 0.746, -y * 0.332, a * 0.396, y * 0.147);
      c.fillStyle = hot;
      c.fillRect(dx - a * 0.702, -y * 0.302, a * 0.31, y * 0.09);
    }
  }
  edge(x - 0.22 * h, deep, 0.092);
  edge(x - 0.218 * h, steel, 0.065);
  edge(x - 0.197 * h, lit, 0.018);
  c.restore();
  c.translate(x, 0);
  c.scale(a, y);
  c.fillStyle = lgrad(c, -0.72, -0.51, 0.82, 0.46, [
    [0, steel],
    [0.61, lit],
    [0.83, steel],
    [1, deep],
  ]);
  c.fill(ell(0, 0, 1, 1));
  c.fillStyle = deep;
  c.fill(ell(0, 0, 0.783, 0.783));
  c.fillStyle = lgrad(c, -0.79, 0, 0.74, 0, [
    [0, deep],
    [0.76, face],
    [1, steel],
  ]);
  c.fill(ell(0.038, 0, 0.747, 0.747));
  c.scale(0.739, 0.739);
  c.clip(ell(0, 0, 1, 1));
  if (o.end) o.end(c);
  else {
    c.fillStyle = deep;
    c.fillRect(-0.04, -1, 0.072, 2);
    c.fillRect(-1, -0.288, 2, 0.039);
    c.fillStyle = lit;
    c.fillRect(0.012, -1, 0.031, 2);
    c.fillStyle = hot;
    c.fillRect(-0.59, -0.55, 0.39, 0.126);
    c.fillStyle = k.structDeep;
    c.fillRect(0.208, 0.052, 0.28, 0.115);
  }
  c.restore();
}
