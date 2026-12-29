import type { Pt } from './art';
import { clamp, smoothstep, TAU } from '../engine/util';
import type { BodyPart, Joints } from './squirrel';
import { travel } from './motion';

const direction = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const difference = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const length = (a: Pt, b: Pt) => Math.hypot(b[1] - a[1], b[0] - a[0]);

/** Any rig in drawing units. Angles in radians, clockwise on the page.
 * The elbow and wrist read zero along a straight arm. */
export function measureArm(root: Pt, joint: Pt, hand: Pt, tip: Pt) {
  const shoulder = direction(root, joint),
    forearm = direction(joint, hand),
    paw = direction(hand, tip);
  return {
    shoulder,
    forearm,
    paw,
    upper: length(root, joint),
    fore: length(joint, hand),
    palm: length(hand, tip),
    elbow: difference(shoulder, forearm),
    wrist: difference(forearm, paw),
  };
}

export function armOf(j: Joints, side: 'N' | 'F' = 'N') {
  return side === 'N'
    ? measureArm(j.shoulderN, j.elbowN, j.wristN, j.tip)
    : measureArm(j.shoulderF, j.elbowF, j.wristF, j.tipF);
}

/** Distribute a free gesture over the visible travel of each arm.
 * Crossing the camera axis can turn a forearm much faster than the
 * shoulder. Sample the uneased pose once at setup, then give this
 * function eased progress. The result is a fraction of the original
 * path, with exactly the same endpoints. Move props on that clock too. */
export function paceGesture(at: (u: number) => Joints, arm: 'N' | 'F' | 'both' = 'both') {
  const n = 96,
    d = new Float64Array(n);
  let before = at(0),
    total = 0;
  for (let i = 0; i < n; i++) {
    const after = at((i + 1) / n);
    const cost = (id: 'N' | 'F') => {
      const a = armOf(before, id),
        b = armOf(after, id);
      return Math.hypot(
        difference(a.shoulder, b.shoulder),
        difference(a.forearm, b.forearm),
        difference(a.paw, b.paw),
        (id === 'N' ? length(before.tip, after.tip) : length(before.tipF, after.tipF)) / 85
      );
    };
    const q = arm === 'both' ? Math.hypot(cost('N'), cost('F')) : cost(arm);
    if (!Number.isFinite(q)) throw Error('Non-finite arm position at gesture step ' + (i + 1));
    total += q;
    d[i] = q;
    before = after;
  }
  if (total < 1e-7) return (u: number) => Math.min(1, Math.max(0, u));
  // Smooth the rate before inversion. Leave a little time for
  // foreshortened poses, even a still palm over a moving elbow.
  const s = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const q =
      (d[Math.max(0, i - 2)]! +
        4 * d[Math.max(0, i - 1)]! +
        6 * d[i]! +
        4 * d[Math.min(n - 1, i + 1)]! +
        d[Math.min(n - 1, i + 2)]!) /
      16;
    s[i + 1] = s[i]! + 0.12 / n + (0.88 * q) / total;
  }
  // Monotone cubic interpolation of the inverse. The harmonic mean
  // of adjacent rates keeps velocity continuous at each sample.
  const v = new Float64Array(n + 1);
  v[0] = 1 / s[1]!;
  v[n] = 1 / (s[n]! - s[n - 1]!);
  for (let i = 1; i < n; i++) v[i] = 2 / (s[i + 1]! - s[i - 1]!);
  return (u: number) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let i = 0,
      j = n;
    const target = u * s[n]!;
    while (j > i + 1) {
      const mid = (i + j) >> 1;
      if (s[mid]! <= target) i = mid;
      else j = mid;
    }
    const step = s[j]! - s[i]!,
      f = (target - s[i]!) / step;
    return (i + f * f * (3 - 2 * f) + step * f * (1 - f) * ((1 - f) * v[i]! - f * v[j]!)) / n;
  };
}

/** Retime a pickup, pass or release in seconds. Give the unretimed
 * joints and the intervals where the hands start and stop at rest.
 * Build once, then sample the returned clock for both hands, their
 * elbow turns and any prop that moves with them. The clock stays on
 * the original time between intervals and at each contact. */
export function paceReaches(
  at: (time: number) => Joints,
  intervals: readonly (readonly [number, number])[],
  arm: 'N' | 'F' | 'both' = 'both'
) {
  let end = -Infinity;
  const clips = intervals.map(([a, b]) => {
    if (a < end) throw Error('Give the reaches in time order without overlap');
    const ramp = (b - a) * 0.14;
    const progress = travel(a, b, { launch: ramp, brake: ramp });
    const path = paceGesture((u) => at(u === 1 ? b : a + u * (b - a)), arm);
    end = b;
    return { a, b, progress, path };
  });
  return (t: number) => {
    for (const { a, b, progress, path } of clips) {
      if (t <= a) break;
      if (t < b) return a + (b - a) * path(progress(t));
    }
    return t;
  };
}

/** Flag a collapse, hand bent back, or a sudden swing between samples.
 * These are prompts to inspect the pose. Projection, a fast smear or a
 * deliberate fold can look right even when the 2D angles are extreme.
 * Pass consecutive samples from rehearse, never the last player frame. */
export function checkArms(
  j: Joints,
  previous?: Joints,
  limits: {
    wrist?: number;
    elbow?: number;
    step?: number;
  } = {}
) {
  const issues: string[] = [];
  for (const id of ['N', 'F'] as const) {
    const a = armOf(j, id);
    if (!(Math.min(a.upper, a.fore, a.palm) > 1e-5)) issues.push('arm' + id + ' collapsed');
    if (Math.abs(a.wrist) > (limits.wrist ?? 1.62)) issues.push('wrist' + id + ' folded back');
    if (Math.abs(a.elbow) > (limits.elbow ?? 2.93)) issues.push('elbow' + id + ' fully folded');
    if (previous) {
      const b = armOf(previous, id);
      for (const part of ['shoulder', 'forearm', 'paw'] as const)
        if (Math.abs(difference(b[part], a[part])) > (limits.step ?? 0.38)) issues.push(part + id + ' jumped');
    }
  }
  return issues;
}

/** A tapered stroke with a rounded joint. The sample parameters are
 * fixed so a fold can travel continuously through a moving arm. */
export interface Knot {
  x: number;
  y: number;
  r: number;
}
export function limbKnots(S: Pt, E: Pt, W: Pt, r0: number, r1: number, r2: number): Knot[] {
  if (!(r0 > 0 && r1 > 0 && r2 > 0 && Number.isFinite(r0 + r1 + r2))) throw Error('Use positive radii for the limb');
  const dx = E[0] - S[0],
    dy = E[1] - S[1],
    ux = W[0] - E[0],
    uy = W[1] - E[1];
  const a = Math.max(0.0001, Math.hypot(dx, dy)),
    b = Math.max(0.0001, Math.hypot(ux, uy));
  const cos = Math.max(-0.04, Math.min(1, (dx * ux + dy * uy) / (a * b)));
  const run = Math.min(0.66 * a, 0.68 * b, 1.65 * r1 * Math.sqrt((1 - cos) / (1 + cos)));
  const peak = (0.86 * a) / (a + b);
  const knots: Knot[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      d = (a + b) * t - a;
    // A quadratic fillet between the two tangents. On a straight
    // arm run vanishes and these reduce to the two linear pieces.
    const middle = Math.abs(d) < run;
    const u = middle ? (d + run) / (2 * run) : 0;
    const left = (middle ? run * (1 - u) ** 2 : Math.max(0, -d)) / a;
    const right = (middle ? run * u * u : Math.max(0, d)) / b;
    const r = t < peak ? r0 + (r1 - r0) * smoothstep(0, peak, t) : r1 + (r2 - r1) * smoothstep(peak, 1, t);
    knots.push({ x: E[0] - dx * left + ux * right, y: E[1] - dy * left + uy * right, r });
  }
  return knots;
}

/** Sample a cubic without creating a canvas path or an SVG string. */
export function traceCubic(points: Pt[], a: number, b: number, u: number, v: number, x: number, y: number, steps: number) {
  const [l, h] = points[points.length - 1]!;
  for (let j = 1; j <= steps; j++) {
    const t = j / steps,
      s = 1 - t;
    points.push([
      l * s * s * s + 3 * a * t * s * s + 3 * u * s * t * t + x * t * t * t,
      h * s * s * s + 3 * b * t * s * s + 3 * v * s * t * t + y * t * t * t,
    ]);
  }
}

// Catmull–Rom segments shared by smooth() and its clearance guide.
export function through(
  p: Pick<Path2D, 'moveTo' | 'bezierCurveTo'>,
  pts: readonly Pt[],
  closed: boolean,
  tension: number
) {
  const n = pts.length;
  if (n < 2) return;
  const P = (i: number) => (closed ? pts[(i + n) % n]! : pts[clamp(i, 0, n - 1)]!);
  p.moveTo(pts[0]![0], pts[0]![1]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = tension / 3;
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
}

/** Sample a closed smooth() path. Keep a static outline beside the
 * baked art. Transform those points with outlinePart at rehearsal. */
export function smoothOutline(pts: readonly Pt[], tension = 0.5, steps = 5) {
  if (pts.length < 3 || !Number.isInteger(steps) || steps < 1) throw Error('Give a loop and sample each curve');
  const points: Pt[] = [];
  through({
    moveTo: (x, y) => points.push([x, y]),
    bezierCurveTo: (a, b, c, d, u, v) => traceCubic(points, a, b, c, d, u, v, steps),
  }, pts, true, tension);
  points.pop(); // leave the closing edge to outlinePart
  return points;
}

// Straight, quadratic and cubic segments, all in one drawing space.
export type ProfileSegment = Pt | [number, number, number, number] | [number, number, number, number, number, number];

/** One closed shape for the painter and the collision check. Begin at
 * a point. Each new segment ends at its last pair of coordinates,
 * with zero, one or two control points before it. Use at setup. */
export function profile(arcs: readonly [Pt, ...ProfileSegment[]], steps = 8) {
  if (!Number.isInteger(steps) || steps < 1) throw Error('Sample each curve at least once');
  const points = [arcs[0]],
    corners = [0];
  let d = 'M' + arcs[0].join(' ');
  for (let i = 1; i < arcs.length; i++) {
    const arc = arcs[i]!;
    d += (arc.length === 2 ? 'L' : arc.length === 4 ? 'Q' : 'C') + arc.join(' ');
    const [x, y] = points[points.length - 1]!;
    const [a, b] = arc;
    if (arc.length === 2) points.push(arc);
    else if (arc.length === 6) traceCubic(points, ...arc, steps);
    else
      for (let j = 1; j <= steps; j++) {
        const t = j / steps,
          s = 1 - t;
        points.push([x * s * s + 2 * a * s * t + arc[2] * t * t, y * s * s + 2 * b * s * t + arc[3] * t * t]);
      }
    corners.push(points.length - 1);
  }
  return { points, corners, path: () => new Path2D(d + 'Z') };
}

/** A filled, simple outline, in boundary order. Either winding. Leave
 * the closing edge to us. Use several parts for a shape with a hole.
 * Pass an Attachment to keep the vertices fixed on a moving prop. */
export function outlinePart(
  name: string,
  points: readonly Pt[],
  space?: { point(p: Pt): Pt; outline?(points: readonly Pt[]): Pt[] }
): BodyPart {
  if (points.length < 3) throw Error('An outline needs at least three points');
  const outline = space?.outline?.(points) ?? (space ? points.map((p) => space.point(p)) : points);
  let l = Infinity,
    t = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const [x, y] of outline) {
    l = Math.min(l, x);
    t = Math.min(t, y);
    r = Math.max(r, x);
    b = Math.max(b, y);
  }
  if (!(l < r && t < b && Number.isFinite(r - l + (b - t)))) throw Error('Give a finite outline with width and height');
  return { name, a: [(l + r) / 2, (t + b) / 2], r: Math.hypot(r - l, b - t) / 2, outline };
}

/** Approximate an ellipse by tapered stems for limbBounds. The centres
 * of its inscribed circles lie on the long axis. Sample closer together
 * at either end where the radius changes fastest. Works in drawing units,
 * before the same rotation and scale as the rest of a moving part. */
export function ovalKnots([x, y]: Pt, rx: number, ry: number): Knot[] {
  const a = Math.max(rx, ry),
    b = Math.min(rx, ry);
  if (!(b > 0 && Number.isFinite(a))) throw Error('Use positive radii for the oval');
  if (a === b) return [{ x, y, r: a }];
  const span = a - b * (b / a);
  const knots: Knot[] = [];
  for (const u of [-1, -Math.sqrt(0.75), -0.5, 0, 0.5, Math.sqrt(0.75), 1]) {
    const h = u * span,
      r = b * Math.hypot(Math.sqrt(1 - u * u), (u * b) / a);
    knots.push({ x: x + (rx > ry ? h : 0), y: y + (rx > ry ? 0 : h), r });
  }
  return knots;
}

/** Follow the same changing radii as limbShape. Works for a custom
 * arm or a Strand as well. Pass an Attachment to transform its local
 * curves with the rest of a moving prop. */
export function limbBounds(
  knots: readonly Knot[],
  name: string | ((i: number) => string) = 'limb',
  space?: { scale: number; point(p: Pt): Pt }
) {
  const size = Math.abs(space?.scale ?? 1);
  const parts: BodyPart[] = [];
  const point = ({ x, y }: Knot): Pt => (space ? space.point([x, y]) : [x, y]);
  if (!knots.length) return parts;
  let a = point(knots[0]!);
  // A one-knot stroke is just a disc. Keep nested discs too,
  // as limbShape does when a bend doubles back.
  for (let i = 0; i < Math.max(1, knots.length - 1); i++) {
    const start = knots[i]!,
      end = knots[i + 1] ?? start,
      b = point(end);
    parts.push({ name: typeof name === 'string' ? name : name(i), a, b, r: start.r * size, endRadius: end.r * size });
    a = b;
  }
  return parts;
}

// Reuse the tangent angles. Nothing references them after the path
// is built. Unwrap the direction so it can cross ±π during a turn.
const low: number[] = [],
  high: number[] = [];

// Round a disc in straight lines, each along its tangent, never more than 1/40 of a drawing unit off it (a tenth pixel at
// 4×). With arcs, Chrome on an integrated GPU filled a tight fold wrong now and then, and a corner of the sleeve shot out
// for one frame.
function join(path: Path2D, p: Knot, inset: number, from: number, to: number) {
  const r = Math.max(1e-4, p.r - inset);
  const d = (to - from) * 0.5;
  const n = Math.max(1, Math.ceil(Math.abs(d) * Math.max(5.6, Math.sqrt(r / 0.048))));
  const half = d / n, f = r / Math.cos(half);
  for (let i = 0; i < n; i++) {
    const a = from + (2 * i + 1) * half;
    path.lineTo(p.x + f * Math.cos(a), p.y + f * Math.sin(a));
  }
}

/** One non-zero winding. A tight fold adds to the existing silhouette.
 * A range on either side of a prop uses the same tangents as the whole. */
export function limbShape(knots: readonly Knot[], start = 0, end = knots.length - 1, inset = 0) {
  const path = new Path2D();
  // Trace both sides of a chain at once instead of painting two half
  // circles per segment. At each shared disc the two caps cancel one
  // turn, leaving a short arc on each side (reversed on the inside of
  // a bend). The swept disc stays filled even in a hairpin.
  for (let a = start; a <= end; ) {
    let b = a,
      angle = 0;
    for (; b < end; b++) {
      const p = knots[b]!,
        q = knots[b + 1]!;
      const dx = q.x - p.x,
        dy = q.y - p.y,
        d = Math.sqrt(dx * dx + dy * dy);
      const dr = Math.max(1e-4, p.r - inset) - Math.max(1e-4, q.r - inset);
      if (d <= Math.abs(dr)) break; // One disc contains the other. Cap both.
      const delta = Math.atan2(dy, dx) - angle;
      angle += delta - TAU * Math.round(delta / TAU);
      const half = Math.acos(dr / d);
      low[b] = angle - half;
      high[b] = angle + half;
    }
    const p = knots[a]!,
      r = Math.max(1e-4, p.r - inset);
    if (a === b) {
      path.moveTo(p.x + r, p.y);
      path.arc(p.x, p.y, r, 0, TAU);
    } else {
      path.moveTo(p.x + r * Math.cos(low[a]!), p.y + r * Math.sin(low[a]!));
      for (let i = a + 1; i < b; i++) join(path, knots[i]!, inset, low[i - 1]!, low[i]!);
      join(path, knots[b]!, inset, low[b - 1]!, high[b - 1]!);
      for (let i = b - 1; i > a; i--) join(path, knots[i]!, inset, high[i]!, high[i - 1]!);
      join(path, p, inset, high[a]!, low[a]! + TAU);
    }
    path.closePath();
    a = b + 1;
  }
  return path;
}

/** A flexible attachment such as a scarf, antenna, cable or tentacle.
 * Supply the heading along its length in radians, clockwise from +X.
 * Each point reads the same motion a little later than its neighbour.
 * The first point stays pinned and the arc length stays fixed. */
export class Strand {
  readonly knots: Knot[];
  private readonly step: number;
  constructor(length: number, radius: number | ((u: number) => number), segments = 28) {
    if (!(length > 0 && Number.isFinite(length) && Number.isInteger(segments) && segments > 0))
      throw Error('Give a positive length and a whole number of segments');
    this.step = length / segments;
    this.knots = Array.from({ length: segments + 1 }, (_, i) => {
      const r = typeof radius === 'function' ? radius(i / segments) : radius;
      if (!(r > 0 && Number.isFinite(r))) throw Error('Use positive radii for the strand');
      return { x: 0, y: 0, r };
    });
  }
  /** Reuses its points. Heading receives the delayed time and the
   * fraction from base to tip. Pass zero delay for a rigid path. */
  bend(t: number, [x, y]: Pt, heading: (time: number, u: number) => number, delay = 0.32) {
    const knots = this.knots,
      n = knots.length - 1;
    knots[0]!.x = x;
    knots[0]!.y = y;
    for (let i = 1; i <= n; i++) {
      const u = (i - 0.5) / n;
      const a = heading(t - u * delay, u);
      const p = knots[i]!;
      x += this.step * Math.cos(a);
      y += this.step * Math.sin(a);
      p.x = x;
      p.y = y;
    }
    return this;
  }
  get tip() {
    return this.knots[this.knots.length - 1]!;
  }
  /** A continuous tapered silhouette. Use the same knots for other
   * details, depth checks or a stripe on part of the curve. */
  shape(inset = 0) {
    return limbShape(this.knots, 0, this.knots.length - 1, inset);
  }
}
