// Plan once, then use the same arc-length clock as any authored Path.
// Only the turning points are candidates. This is for a few fixtures
// on a set, not individual blades of grass.
import type { Pt } from './art';
import { Path } from './motion';

type Point = readonly [number, number];
type Fence = {
  corners: Pt[];
  blocks: (a: Point, b: Point) => boolean;
};

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const blocked = (walls: Fence[], a: Point, b: Point) => walls.some((w) => w.blocks(a, b));

// Dijkstra on visible corners. Visit equal length paths in input
// order so a symmetric set gives the same result on every seek.
function corners(from: Point, to: Point, walls: Fence[]) {
  if (blocked(walls, from, from) || blocked(walls, to, to)) return;
  const nodes = [from, to, ...walls.flatMap((w) => w.corners)];
  const cost = new Float64Array(nodes.length).fill(Infinity);
  const seen = new Uint8Array(nodes.length);
  const prev = new Int32Array(nodes.length);
  cost[0] = 0;
  for (;;) {
    let k = -1,
      best = Infinity;
    for (let i = 0; i < nodes.length; i++)
      if (!seen[i] && cost[i]! < best) {
        k = i;
        best = cost[i]!;
      }
    if (k === -1) return;
    if (k === 1) break;
    seen[k] = 1;
    for (let i = 1; i < nodes.length; i++) {
      if (seen[i]) continue;
      const a = nodes[k]!,
        b = nodes[i]!;
      const v = best + distance(a, b);
      if (v < cost[i]! && v < cost[1]! && !blocked(walls, a, b)) {
        prev[i] = k;
        cost[i] = v;
      }
    }
  }
  const path = [to];
  for (let i = 1; i !== 0; ) {
    i = prev[i]!;
    path.push(nodes[i]!);
  }
  return path.reverse();
}

function round(points: Point[], bend: number) {
  const out: Point[] = [points[0]!];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1]!,
      b = points[i]!,
      c = points[i + 1]!;
    const left = distance(a, b),
      right = distance(b, c);
    const d = Math.min(bend, 0.49 * left, 0.49 * right);
    if (!d) {
      out.push(b);
      continue;
    }
    // Trim both legs equally. A quadratic leaves each straight
    // tangentially without swinging out on the other side.
    for (let j = 0; j <= 24; j++) {
      const u = j / 24,
        p = ((1 - u) ** 2 * d) / left,
        q = (u * u * d) / right;
      out.push([b[0] + p * (a[0] - b[0]) + q * (c[0] - b[0]), b[1] + p * (a[1] - b[1]) + q * (c[1] - b[1])]);
    }
  }
  out.push(points[points.length - 1]!);
  return out;
}

export function detour(from: Point, to: Point, bend: number, section: (pad: number) => Fence[]) {
  const path = (points: Point[]) => new Path(points.map(([x, y]) => ({ x, y })));
  const required = section(0);
  if (!blocked(required, from, to)) return path([from, to]);
  for (const [name, p] of [
    ['start', from],
    ['end', to],
  ] as const) {
    const i = required.findIndex((w) => w.blocks(p, p));
    if (i >= 0) throw Error('Route ' + name + ' has no clearance at obstacle ' + i);
  }
  const shortest = corners(from, to, required);
  if (!shortest) throw Error('No clear route between these marks');
  const base = path(shortest);
  if (!bend) return base;
  // On each half of a quadratic the far end contributes at most
  // 1/4 of the trim. Leave that space, then check every segment.
  // Reduce the bend if padding would send us around a whole wall.
  for (let cut = bend; cut >= bend / 1024 && cut > 0; cut /= 4) {
    const points = corners(from, to, section(cut / 4));
    if (!points) continue;
    const curve = round(points, cut);
    const rounded = path(curve);
    if (rounded.len <= base.len + bend / 2 && curve.every((p, i) => !i || !blocked(required, curve[i - 1]!, p)))
      return rounded;
  }
  return base;
}
