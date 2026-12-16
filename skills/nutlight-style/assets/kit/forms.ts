// Rounded shapes for new creatures, plants, cables, pottery and other
// custom pieces. Fixed topology, so a pose updates vertices in place.
import * as THREE from 'three';
import { TAU } from '../engine/util';
import type { XYZ } from './spatial';

export type Ring3D = readonly [height: number, widthRadius: number, depthRadius?: number, z?: number, x?: number];
export type Knot3D = readonly [x: number, y: number, z: number, radius: number];

function cubic(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

function section<T>(rows: readonly T[], u: number, get: (row: T) => number) {
  const n = rows.length - 1,
    i = Math.min(n - 1, Math.floor(u * n));
  return cubic(get(rows[Math.max(0, i - 1)]!), get(rows[i]!), get(rows[i + 1]!), get(rows[Math.min(i + 2, n)]!), u * n - i);
}

/** An open cylinder grid with a UV seam at the back. All longitudes
 * meet on each end ring for which the author sets a zero radius. */
class Grid extends THREE.BufferGeometry {
  protected p: THREE.BufferAttribute;
  protected n: THREE.BufferAttribute;
  protected sin: Float64Array;
  protected cos: Float64Array;
  constructor(
    protected rows: number,
    protected sides: number
  ) {
    super();
    if (!Number.isInteger(sides) || sides < 3 || !Number.isInteger(rows) || rows < 2)
      throw new Error('Use at least three sides and two rows');
    this.sin = new Float64Array(sides + 1);
    this.cos = new Float64Array(sides + 1);
    for (let j = 0; j <= sides; j++) {
      const angle = (j / sides - 0.5) * TAU;
      this.sin[j] = j === 0 || j === sides ? 0 : Math.sin(angle);
      this.cos[j] = Math.cos(angle);
    }
    const count = (sides + 1) * (rows + 1);
    this.p = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
    this.n = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
    this.setAttribute('position', this.p);
    this.setAttribute('normal', this.n);
    const uv = new THREE.BufferAttribute(new Float32Array(2 * count), 2);
    const indices: number[] = [];
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= sides; j++) {
        const a = i * (sides + 1) + j,
          b = a + sides + 1;
        uv.setXY(a, j / sides, i / rows);
        if (i < rows && j < sides) indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    this.setIndex(indices);
    this.setAttribute('uv', uv);
  }

  protected finishShape() {
    // Adjacent rows give both tangents directly. This also gives the
    // duplicate vertices at the UV seam identical normals. Walking all
    // six incident triangles dominated the cost of a moving character.
    const p = this.p.array,
      n = this.n.array,
      w = 3 * this.sides,
      stride = w + 3;
    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity,
      maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;
    for (let i = 0; i <= this.rows; i++) {
      const row = i * stride,
        start = i === 0 ? 0 : -stride,
        end = i === this.rows ? 0 : stride;
      for (let j = 0; j < w; j += 3) {
        const at = row + j;
        const x = p[at]!,
          y = p[at + 1]!,
          z = p[at + 2]!;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
        const a = at + (j === 0 ? w - 3 : -3),
          b = at + 3,
          c = at + start,
          d = at + end;
        let ux = p[b]! - p[a]!,
          uy = p[b + 1]! - p[a + 1]!,
          uz = p[b + 2]! - p[a + 2]!;
        if (ux === 0 && uy === 0 && uz === 0) {
          const next = i === this.rows ? -stride : stride;
          ux = p[b + next]! - p[a + next]!;
          uy = p[b + next + 1]! - p[a + next + 1]!;
          uz = p[b + next + 2]! - p[a + next + 2]!;
        }
        const vx = p[d]! - p[c]!,
          vy = p[d + 1]! - p[c + 1]!,
          vz = p[d + 2]! - p[c + 2]!;
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const inv = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        n[at] = nx * inv;
        n[at + 1] = ny * inv;
        n[at + 2] = nz * inv;
      }
      n[row + w] = n[row]!;
      n[row + w + 1] = n[row + 1]!;
      n[row + w + 2] = n[row + 2]!;
    }
    this.n.needsUpdate = true;
    this.p.needsUpdate = true;
    const box = (this.boundingBox ??= new THREE.Box3());
    box.min.set(minX, minY, minZ);
    box.max.set(maxX, maxY, maxZ);
    box.getBoundingSphere((this.boundingSphere ??= new THREE.Sphere()));
  }
}

/** Shape a mass with a series of elliptical cross sections, bottom
 * to top. Vary the two radii and move the centre along X or Z. */
export class Loft extends Grid {
  constructor(rings: readonly Ring3D[], sides = 40, per = 4) {
    super(Math.max(2, (rings.length - 1) * per), sides);
    this.shape(rings);
  }
  shape(rings: readonly Ring3D[]) {
    if (rings.length < 2) throw new Error('Loft needs two or more rings');
    for (let i = 0; i <= this.rows; i++) {
      const u = i / this.rows;
      const rx = Math.max(
          0,
          section(rings, u, (r) => r[1])
        ),
        rz = Math.max(
          0,
          section(rings, u, (r) => r[2] ?? r[1])
        );
      const y = section(rings, u, (r) => r[0]),
        cx = section(rings, u, (r) => r[4] ?? 0),
        cz = section(rings, u, (r) => r[3] ?? 0);
      for (let j = 0; j <= this.sides; j++) {
        this.p.setXYZ(i * (this.sides + 1) + j, cx + rx * this.sin[j]!, y, cz + rz * this.cos[j]!);
      }
    }
    this.finishShape();
    return this;
  }
}

export type Rail3D = readonly [left: XYZ, right: XYZ, radius: number];

/** A rounded ribbon between two drawn contours. Travel in matching
 * order on both edges. The radius is half the thickness along axis.
 * The winding is that of a stroke moving up, left to right along +Z
 * and bulging along +X. Curves can change width on a tight bend without
 * folding the inside of a round tube back through itself. */
export class Ribbon3D extends Grid {
  constructor(
    rails: readonly Rail3D[],
    private axis: XYZ = [1, 0, 0],
    sides = 24,
    per = 4
  ) {
    super(Math.max(2, (rails.length - 1) * per), sides);
    this.shape(rails);
  }
  shape(rails: readonly Rail3D[]) {
    if (rails.length < 2) throw new Error('Ribbon3D needs two or more cross sections');
    const [ax, ay, az] = this.axis;
    for (let i = 0; i <= this.rows; i++) {
      const u = i / this.rows;
      const x = section(rails, u, (k) => k[0][0]),
        y = section(rails, u, (k) => k[0][1]),
        z = section(rails, u, (k) => k[0][2]);
      const dx = section(rails, u, (k) => k[1][0]) - x,
        dy = section(rails, u, (k) => k[1][1]) - y,
        dz = section(rails, u, (k) => k[1][2]) - z;
      const r = Math.max(
        0,
        section(rails, u, (k) => k[2])
      );
      for (let j = 0; j <= this.sides; j++) {
        const w = 0.5 - 0.5 * this.sin[j]!,
          h = r * this.cos[j]!;
        this.p.setXYZ(i * (this.sides + 1) + j, x + w * dx + h * ax, y + w * dy + h * ay, z + w * dz + h * az);
      }
    }
    this.finishShape();
    return this;
  }
}

/** A stroke with real thickness. Transport the cross section along the
 * spine so an inflection or a straight segment cannot flip the shape.
 * The optional axis and flattening set the width of a ribbon or leaf. */
export class Stroke3D extends Grid {
  private centres: THREE.Vector3[] = [];
  private axis: THREE.Vector3;
  private across = new THREE.Vector3();
  private side = new THREE.Vector3();
  private tangent = new THREE.Vector3();
  private flatten: number;
  constructor(knots: readonly Knot3D[], o: { sides?: number; per?: number; axis?: XYZ; flatten?: number } = {}) {
    super(Math.max(2, (knots.length - 1) * (o.per ?? 5)), o.sides ?? 12);
    this.axis = new THREE.Vector3(...(o.axis ?? [0, 0, 1]));
    this.flatten = o.flatten ?? 1;
    for (let i = 0; i <= this.rows; i++) this.centres.push(new THREE.Vector3());
    this.shape(knots);
  }
  shape(knots: readonly Knot3D[]) {
    if (knots.length < 2) throw new Error('Stroke3D needs two or more knots');
    const { centres, across, side, tangent } = this;
    for (let i = 0; i <= this.rows; i++) {
      const u = i / this.rows;
      centres[i]!.set(
        section(knots, u, (k) => k[0]),
        section(knots, u, (k) => k[1]),
        section(knots, u, (k) => k[2])
      );
    }
    across.copy(this.axis);
    tangent.set(0, 1, 0);
    for (let i = 0; i <= this.rows; i++) {
      const p = centres[i]!,
        q = centres[Math.min(this.rows, i + 1)]!,
        b = centres[Math.max(0, i - 1)]!;
      if (q.distanceToSquared(b) > 1e-10) tangent.subVectors(q, b).normalize();
      if (Math.abs(tangent.dot(across)) > 0.9999) {
        if (Math.abs(tangent.y) < 0.9) across.set(0, 1, 0);
        else across.set(1, 0, 0);
      }
      side.crossVectors(tangent, across).normalize();
      across.crossVectors(side, tangent);
      const r = Math.max(
        0,
        section(knots, i / this.rows, (k) => k[3])
      );
      for (let j = 0; j <= this.sides; j++) {
        const x = r * this.cos[j]! * this.flatten,
          y = r * this.sin[j]!;
        this.p.setXYZ(
          i * (this.sides + 1) + j,
          p.x + x * across.x + y * side.x,
          p.y + x * across.y + y * side.y,
          p.z + x * across.z + y * side.z
        );
      }
    }
    this.finishShape();
    return this;
  }
}
