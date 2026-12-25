// A receding ground plane for painted settings. Bake it once, then
// place the painting at any depth. Positive y points toward the viewer.
import { polyPath, rr } from './art';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad } from './props';
import { paintStone, streakPath } from './nature';
import { mulberry32, clamp, lerp, noise2 } from '../engine/util';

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
    /** Put stones rooted below the path and their shadows on a second,
     * transparent painting. Use the same origin. Draw it over the actors. */
    front?: { c: C2; edge: number | ((x: number) => number) };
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
  // Long drifts of dust, pale over dark, flatter and closer together with distance. None of them crosses the whole
  // plain, and wide stretches are left alone.
  const drifts = Math.round(clamp((w / h) * 9, 14, 90));
  for (let j = 0; j < drifts; j++) {
    const t = ((j + rnd()) / drifts) ** 1.35,
      wide = lerp(0.1, 0.42, rnd() ** 1.6) * Math.min(w, h * 7),
      thick = h * lerp(0.008, 0.055, t) * (0.6 + 0.9 * rnd()),
      dark = rnd() < 0.46;
    c.save();
    c.translate(rnd() * (w + wide) - wide, t * h);
    c.fillStyle = css(dark ? mixs(base, rock, 0.24) : lit, dark ? 0.2 + 0.22 * rnd() : 0.2 + 0.36 * rnd());
    c.fill(streakPath(rnd, wide, thick));
    c.restore();
  }
  // Grit, in patches. Each larger grain is lit on one side and throws a little shade to the other.
  const n = Math.round(Math.min(4200, (w * h) / 210));
  for (let i = 0; i < n; i++) {
    const t = rnd(),
      x = rnd() * w,
      y = h * t;
    if (noise2(x / (60 + 200 * t), y / (14 + 46 * t), seed) < 0.36) continue;
    const r = (0.12 + 0.88 * t) * h * (0.0014 + 0.014 * rnd() ** 4);
    c.fillStyle = css(rock, 0.24 + 0.5 * rnd());
    c.fill(ell(x - side * r * 0.5, y, r * 1.5, r * 0.42));
    if (r > 0.9) {
      c.fillStyle = css(lit, 0.8);
      c.fill(ell(x + side * r * 0.3, y - r * 0.3, r * 0.66, r * 0.36));
    }
  }
  if (max > 0) {
    const ground = c,
      front = o.front;
    if (front) {
      front.c.save();
      front.c.beginPath();
      front.c.rect(0, 0, w, h);
      front.c.clip();
    }
    const count = Math.ceil(140 * clamp(((o.density ?? 1) * w * h) / (max * max * 42), 0, 12));
    // Back to front by construction. Distant pieces coalesce into
    // one shadow and a fleck with no need for their smaller facets.
    for (let j = 0; j < count; j++) {
      const t = (j + rnd()) / count,
        y = h * t,
        x = rnd() * w;
      // A few boulders, and many more stones than those.
      const a = max * (0.15 + 0.81 * t) * (0.05 + 0.95 * rnd() ** 5),
        b = a * (0.3 + 0.2 * rnd());
      const hue = rnd(),
        stretch = rnd();
      if (o.clear?.(x, y, a)) continue;
      const c = front && y > (typeof front.edge === 'number' ? front.edge : front.edge(x)) ? front.c : ground;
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
        const soil = mixs(base, lit, lerp(0.8, 0.34, t)),
          stone = mixs(rock, base, 0.42 + 0.3 * hue);
        paintStone(c, R, a, b, { seed: seed + j, base: stone, lit: mixs(base, lit, 0.94), round: hue, ground: soil });
        // Its own rubble gathers at the foot. It stays inside the stone's width so a clear lane stays clear.
        if (a > 22) {
          const chips = 2 + Math.floor(4 * hue);
          for (let q = 0; q < chips; q++) {
            const u = (((q * 0.618 + hue) % 1) - 0.5) * 0.92,
              s = a * (0.05 + 0.08 * ((q * 0.37 + stretch) % 1));
            c.save();
            c.translate(a * u, b * (0.05 + 0.08 * ((q * 0.71 + hue) % 1)));
            paintStone(c, R, s, s * 0.6, { seed: seed + j * 7 + q, base: stone, lit });
            c.restore();
          }
        }
      }
      c.restore();
    }
    front?.c.restore();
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
    edge(dx, deep, 0.024);
    edge(dx + h * 0.011, steel, 0.017);
    edge(dx + h * 0.014, lit, 0.005);
    if (h > 46) {
      // Hinge plates keep the same foreshortening as the rib.
      for (const v of [-0.81, -0.33, 0.41, 0.852]) {
        const t = dx - a * Math.sqrt(1 - v * v);
        c.fillStyle = deep;
        c.fillRect(t - h * 0.034, y * v, h * 0.082, h * 0.064);
        c.fillStyle = mixs(face, lit, 0.4);
        c.fillRect(t - h * 0.027, y * v, h * 0.067, h * 0.032);
        c.fillStyle = lit;
        c.fillRect(t + h * 0.018, y * v, h * 0.011, h * 0.044);
      }
    }
    if (j % 2 === 0) {
      c.fillStyle = k.structDeep;
      c.fillRect(dx - a * 0.746, -y * 0.332, a * 0.396, y * 0.147);
      c.fillStyle = hot;
      c.fillRect(dx - a * 0.702, -y * 0.302, a * 0.31, y * 0.09);
      pool(c, dx - 0.56 * a, -0.26 * y, 0.56 * a, 0.34 * y, hot, 0.36);
    }
  }
  if (h > 43) {
    for (const v of [-0.737, 0.312]) {
      c.fillStyle = css(deep, 0.52);
      c.fillRect(-w / 2, y * v, w, h * 0.012);
      c.fillStyle = css(lit, 0.33);
      c.fillRect(-w / 2, y * v, w, h * 0.006);
    }
    // A lit hatch in the long wall. Keep the opening narrow
    // enough to fit behind the end collar on a short hull.
    if (w > h * 1.373) {
      const d = -x - 0.22 * a;
      c.fillStyle = deep;
      c.fill(rr(d, -0.02 * y, 0.249 * h, y, 0.095 * h));
      c.fillStyle = hot;
      c.fill(rr(d + 0.028 * h, 0.04 * y, 0.181 * h, y, 0.067 * h));
      c.fillStyle = lit;
      c.fillRect(d + 0.168 * h, 0.249 * y, 0.019 * h, 0.664 * y);
      c.fillStyle = css(deep, 0.68);
      c.fillRect(d, 0.393 * y, 0.216 * h, 0.017 * h);
      pool(c, d + 0.12 * h, 0.53 * y, 0.27 * h, 0.87 * y, hot, 0.46);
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
  if (h > 42) {
    for (let i = 0; i < 11; i++) {
      const t = (i * Math.PI * 2) / 11,
        x = 0.88 * Math.cos(t),
        y = 0.88 * Math.sin(t);
      c.fillStyle = deep;
      c.fill(ell(x, y, 0.039, 0.025));
      c.fillStyle = lit;
      c.fill(ell(x + 0.014, y - 0.018, 0.018, 0.009));
    }
  }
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

/** Wheel at the origin. All marks turn with the tread. Add light
 * from the room with the sprite so it stays put as the wheel rolls. */
export function paintWheel(
  c: C2,
  R: Rig,
  r: number,
  o: {
    tread?: number;
    rim?: string;
    accent?: string;
    hub?: (c: C2) => void;
  } = {}
) {
  if (!(r > 0)) return;
  const k = R.c,
    rim = o.rim ?? k.metalLit,
    accent = o.accent ?? k.led;
  const dim = mixs(rim, k.structDeep, 0.51),
    dark = mixs(k.structDeep, k.ink, 0.67);
  const t = Math.round(o.tread ?? 16);
  c.save();
  c.scale(r, r);
  c.fillStyle = dark;
  c.fill(ell(0, 0, 1, 1));
  c.fillStyle = mixs(k.metal, dark, 0.72);
  c.fill(ell(0, 0, 0.88, 0.88));
  c.save();
  c.clip(ell(0, 0, 1, 1));
  for (let i = 0; i < t; i++) {
    c.fillStyle = dim;
    c.fill(rr(-1, -0.783 / t, 0.17, 1.566 / t, 0.032));
    c.rotate((2 * Math.PI) / t);
  }
  c.restore();
  for (const [a, col] of [
    [0.71, dark],
    [0.6, rim],
    [0.51, dim],
    [0.46, dark],
  ] as const) {
    c.fillStyle = col;
    c.fill(ell(0, 0, a, a));
  }
  c.save();
  c.scale(0.52, 0.52);
  if (o.hub) {
    c.clip(ell(0, 0, 1, 1));
    o.hub(c);
  } else {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = rim;
      c.fill(
        polyPath([
          [-0.11, -1],
          [0.12, -1],
          [0.22, -0.17],
          [-0.19, -0.17],
        ])
      );
      c.rotate(Math.PI / 3);
    }
    c.fillStyle = dim;
    c.fill(ell(0, 0, 0.63, 0.63));
    c.fillStyle = accent;
    c.fill(ell(0, 0, 0.44, 0.44));
  }
  c.restore();
  c.restore();
}
