// Rehearsal tools. No simulation or state from the preceding frame.
// A 2D rectangle, a world box and a moving furniture mesh use the
// same local test. Tangency is contact. Only the open interior blocks.
import * as THREE from 'three';
import { lerp, smootherstep } from '../engine/util';
import type { Art, Pt } from './art';
import type { Cutout, DrawingBounds } from './cutout';
import type { XYZ } from './depth';
import type { Path } from './motion';
import type { Stage } from './stage';
import { detour } from './route';
import { checkArms } from './limb';
import { cross, inOutline, checkHands, type DrawingPlane } from './overlap';
import { dress, handOver, marked, palmOf, reachOf, release, type Arm } from './hands';
import { endOn, POSE, type ArmAngles, type Joints, type SqDrawOpts, type SqPose, type Squirrel, type BodyPart, type Touch } from './squirrel';

export type Anchor = readonly [number, number] | XYZ | THREE.Vector3;

export interface Edge {
  /** For pin and for a light or mark in the drawing. */
  point: Pt;
  /** Direction out of the solid, expressed on the drawing. */
  normal: Pt;
}

/** Call once at a painting's origin. Inside any nested painter, call
 * the returned function to take a contact back to that origin. The
 * tangent can tilt or flip under a skew, mirror or unequal scales.
 * The normal still points out of the artwork. */
export function sockets(c: Pick<CanvasRenderingContext2D, 'getTransform'>) {
  const inverse = c.getTransform().inverse();
  return ([x, y]: Pt = [0, 0], [nx, ny]: Pt = [0, -1]): Edge => {
    const m = inverse.multiply(c.getTransform());
    const det = m.a * m.d - m.b * m.c;
    const dx = m.d * nx - m.b * ny,
      dy = m.a * ny - m.c * nx;
    const length = Math.hypot(dx, dy) * Math.sign(det);
    if (!length || !Number.isFinite(length)) throw Error('A socket needs a normal and a drawing with area');
    return {
      point: [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f],
      normal: [dx / length, dy / length],
    };
  };
}

/** Move a contact along the drawing's outward normal, then along
 * its tangent (positive to the right on a tabletop). Offsets still
 * work when an attachment rotates or a cutout changes scale. */
export function offsetEdge(edge: Edge, gap: number, along = 0): Edge {
  const { point, normal } = edge;
  const length = Math.hypot(...normal);
  if (!(length > 0)) throw Error('Give the direction away from the surface');
  const x = normal[0] / length,
    y = normal[1] / length;
  return { point: [point[0] + x * gap - y * along, point[1] + y * gap + x * along], normal };
}

export interface Surface extends Edge {
  /** Same point, for measuring the contact in world coordinates. */
  world: THREE.Vector3;
}

function read(p: Anchor, v: THREE.Vector3) {
  return 'isVector3' in p ? v.copy(p) : v.set(p[0], p[1], p[2] ?? 0);
}

// Half edges work even when a non-uniformly scaled parent skews a
// child's box. Keep these only for props that need box/box tests.
class Extent {
  center = new THREE.Vector3();
  edges = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  set(lo: THREE.Vector3, hi: THREE.Vector3, frame: THREE.Matrix4) {
    this.center.addVectors(lo, hi).multiplyScalar(0.5).applyMatrix4(frame);
    for (let i = 0; i < 3; i++)
      this.edges[i]!.setFromMatrixColumn(frame, i).multiplyScalar((hi.getComponent(i) - lo.getComponent(i)) * 0.5);
    return this;
  }
  radius(axis: THREE.Vector3) {
    const [x, y, z] = this.edges;
    return Math.abs(x.dot(axis)) + Math.abs(y.dot(axis)) + Math.abs(z.dot(axis));
  }
}
const pageNormal = new THREE.Vector3(0, 0, 1);

export class Solid {
  private extent?: Extent;
  private span() {
    return (this.extent ??= new Extent().set(this.lo, this.hi, this.frame));
  }
  private lo = new THREE.Vector3();
  private hi = new THREE.Vector3();
  private inv = new THREE.Matrix4();
  private frame = new THREE.Matrix4();
  private reach = new THREE.Vector3(1, 1, 1);
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private toBox = new THREE.Matrix4();
  private flat = new THREE.Vector3();
  private sheet: boolean;

  constructor(min: Anchor, max: Anchor) {
    read(min, this.lo);
    read(max, this.hi);
    this.sheet = !('isVector3' in min) && min.length === 2;
    if (this.sheet !== (!('isVector3' in max) && max.length === 2))
      throw Error('Use two 2D corners or two world corners');
    if (![this.lo.x, this.lo.y, this.lo.z, this.hi.x, this.hi.y, this.hi.z].every(Number.isFinite))
      throw Error('Give a solid finite corners');
    if (this.lo.x >= this.hi.x || this.lo.y >= this.hi.y || (!this.sheet && this.lo.z >= this.hi.z))
      throw Error('Give the lower and upper corners of a non-empty box');
  }
  /** The local bounds of a rigid mesh, including its current transform.
   * Use a smaller authored box for a handle or a gap under a table. */
  static of(mesh: THREE.Mesh) {
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!;
    return new Solid(b.min, b.max).follow(mesh);
  }
  /** Update once after moving the prop. Use the local axes even when
   * the object is turned, so its contact surface turns with it. */
  follow(obj: THREE.Object3D | Attachment) {
    if (obj instanceof Attachment) {
      if (!this.sheet) throw Error('A drawn attachment needs a 2D solid');
      obj.matrix(this.frame);
    } else {
      obj.updateWorldMatrix(true, false);
      this.frame.copy(obj.matrixWorld);
    }
    this.extent?.set(this.lo, this.hi, this.frame);
    const determinant = this.frame.determinant();
    if (!Number.isFinite(determinant) || determinant === 0) throw Error('A solid needs finite, nonzero scale');
    const m = this.inv.copy(this.frame).invert().elements;
    this.reach.set(Math.hypot(m[0], m[4], m[8]), Math.hypot(m[1], m[5], m[9]), Math.hypot(m[2], m[6], m[10]));
    return this;
  }
  /** Normalized socket. E.g. at(0,.5,.5) on the left face. */
  at(u: number, v: number, w = 0.5, out = new THREE.Vector3()) {
    const { lo, hi } = this;
    return out.set(lo.x + (hi.x - lo.x) * u, lo.y + (hi.y - lo.y) * v, lo.z + (hi.z - lo.z) * w).applyMatrix4(this.frame);
  }
  /** Height of the top face at XZ. Pass the moving route's world
   * matrix for coordinates in its frame. The inverse transform maps
   * the vertical over this mark to a line through the local box.
   * Its Y row is the face normal, even on a tilted, scaled deck. */
  topAt(x: number, z: number, frame?: THREE.Matrix4, normal?: THREE.Vector3) {
    const m = (frame ? this.toBox.multiplyMatrices(this.inv, frame) : this.inv).elements;
    const a = m[1], b = m[5], c = m[9];
    if (this.sheet || !(b > 1e-8 * Math.hypot(a, b, c)))
      throw Error('Choose an upward facing top on a world box');
    const y = (this.hi.y - m[13] - a * x - c * z) / b;
    const u = m[0] * x + m[4] * y + m[8] * z + m[12];
    const v = m[2] * x + m[6] * y + m[10] * z + m[14];
    if (!(u >= this.lo.x - 1e-8 && u <= this.hi.x + 1e-8 && v >= this.lo.z - 1e-8 && v <= this.hi.z + 1e-8))
      throw Error('Mark outside the top face at ' + x + ', ' + z);
    normal?.set(a, b, c).normalize();
    return y;
  }
  /** A world contact, allowing the same small error on scaled faces. */
  onTop(point: THREE.Vector3, tolerance = 1e-5) {
    if (this.sheet) throw Error('Choose a world box for a top contact');
    const p = this.flat.copy(point).applyMatrix4(this.inv);
    const { lo, hi, reach } = this;
    return Math.abs(p.y - hi.y) <= tolerance * reach.y &&
      p.x >= lo.x - tolerance * reach.x && p.x <= hi.x + tolerance * reach.x &&
      p.z >= lo.z - tolerance * reach.z && p.z <= hi.z + tolerance * reach.z;
  }
  /** One normalized point on a face, e.g. [0,.45] on a drawing or
   * [0,.45,.5] on the left of a moving box. Pass face=1 or -1 to
   * align the actor about its feet, or omit to keep a fixed heading.
   * A face parallel to the drawing has no in-plane approach. */
  surface(uv: readonly [number, number] | XYZ, card?: Cutout, face?: 1 | -1): Surface {
    if (this.sheet === !!card || uv.length !== (this.sheet ? 2 : 3))
      throw Error('Use XY for a flat prop or XYZ and a cutout for a world box');
    let axis = -1;
    for (let i = 0; i < uv.length; i++) {
      const v = uv[i]!;
      if (!(v >= 0 && v <= 1)) throw Error('A surface mark runs from 0 to 1');
      if (v === 0 || v === 1) {
        if (axis !== -1) throw Error('Choose one face, away from the corner');
        axis = i;
      }
    }
    if (axis < 0) throw Error('Choose one face of the solid (0 or 1 on that axis)');
    const world = this.at(uv[0], uv[1], uv[2]);
    if (card && face) card.align(world, face);
    const point: Pt = card ? card.local(world) : [world.x, world.y];
    // The selected coordinate of boxFromDrawing is constant on
    // the face. Its gradient is the normal even for a scaled prop.
    const m = this.boxFromDrawing(card).elements;
    const x = m[axis]!,
      y = (card ? -1 : 1) * m[axis + 4]!;
    const d = Math.hypot(x, y);
    if (d < 1e-10) throw Error('Turn the drawing across the face for a touch');
    const k = (uv[axis] === 0 ? -1 : 1) / d;
    return { point, normal: [k * x, k * y], world };
  }
  private boxFromDrawing(card?: DrawingPlane) {
    if (!card) return this.toBox.copy(this.inv);
    card.mesh.updateWorldMatrix(true, false);
    this.toBox.multiplyMatrices(this.inv, card.mesh.matrixWorld);
    if (card.units !== undefined) this.toBox.scale(this.flat.setScalar(1 / card.units));
    return this.toBox;
  }
  /** Make one tracker per obstacle and per rehearsal. Follow named drawing
   * points through the open box even if a whole crossing fits between two
   * samples. Work in box coordinates so a moving surface can carry them.
   * Exact for straight motion and translation. Sample turns and curves too. */
  static trace() {
    const last = new Map<string, THREE.Vector3>();
    const span = new THREE.Vector3();
    return (box: Solid, marks: Readonly<Record<string, Pt>>, plane?: DrawingPlane) => {
      if (box.sheet === !!plane) throw Error('Use flat marks for XY or give a drawing plane for XYZ');
      const m = box.boxFromDrawing(plane);
      const hits: string[] = [];
      span.subVectors(box.hi, box.lo);
      if (box.sheet) span.z = 1;
      for (const name of last.keys()) if (!Object.hasOwn(marks, name)) last.delete(name);
      for (const name of Object.keys(marks)) {
        const [x, y] = marks[name]!;
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw Error(name + ' needs a finite point');
        const end = box.b.set(x, plane ? -y : y, 0).applyMatrix4(m);
        // A new box may have been built at its new position. Store
        // coordinates relative to its corners, including that case.
        let from = last.get(name);
        if (from) from.multiply(span).add(box.lo);
        else last.set(name, from = end.clone());
        if (box.clip(from, end, 0, box.reach) < 1) hits.push(name);
        from.copy(end).sub(box.lo).divide(span);
      }
      return hits;
    };
  }
  /** Safe fraction of a straight move from a to b. 1 = clear all the
   * way. Pass the half-width of a traveller to leave room on each side.
   * Square corners are conservative. Starts inside return zero. */
  limit(from: Anchor, to: Anchor, radius = 0) {
    return this.clip(
      read(from, this.a).applyMatrix4(this.inv),
      read(to, this.b).applyMatrix4(this.inv),
      radius,
      this.reach
    );
  }
  hits(a: Anchor, b: Anchor = a, radius = 0) {
    return this.limit(a, b, radius) < 1;
  }
  /** Do the interiors overlap? Like hits(), a flush contact is clear. */
  intersects(other: Solid) {
    return this.sweep(other) < 1;
  }
  /** Fraction of a proposed straight move that is clear of this solid.
   * Pass the moving box in its START pose and its translation (if both
   * move, subtract this solid's translation). Split turns into poses. */
  sweep(mover: Solid, by?: Anchor) {
    if (this.sheet !== mover.sheet) throw Error('Compare two rectangles or two world boxes');
    const fixed = this.span(),
      moving = mover.span();
    const offset = this.a.subVectors(moving.center, fixed.center);
    const step = by ? read(by, this.b) : this.b.setScalar(0);
    const axis = this.flat;
    let enter = 0,
      exit = 1;
    // On each separating axis the boxes overlap for one open interval.
    // Restrict the move to the time common to all those intervals.
    const meets = (u: THREE.Vector3, v: THREE.Vector3) => {
      axis.crossVectors(u, v);
      const d = axis.lengthSq();
      if (d <= 1e-24 * u.lengthSq() * v.lengthSq()) return true;
      const r = fixed.radius(axis) + moving.radius(axis),
        x = offset.dot(axis),
        dx = step.dot(axis),
        eps = 1e-7 * Math.sqrt(d);
      if (Math.max(x, x + dx) <= -r + eps || Math.min(x, x + dx) >= r - eps) return false;
      if (Math.abs(dx) < eps) return true;
      const a = (-r - x) / dx,
        b = (r - x) / dx;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      return exit - enter > 1e-14;
    };
    const a = fixed.edges,
      b = moving.edges;
    if (this.sheet) {
      for (let i = 0; i < 2; i++) if (!meets(a[i]!, pageNormal) || !meets(b[i]!, pageNormal)) return 1;
    } else {
      // Six face normals, plus nine possible edge-to-edge contacts.
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        if (!meets(a[i]!, a[j]!) || !meets(b[i]!, b[j]!)) return 1;
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!meets(a[i]!, b[j]!)) return 1;
    }
    return enter;
  }
  /** Check every segment at setup, even between widely spaced keys.
   * A rectangle uses path X/Y. A world box uses X/Z at the given Y. */
  blocks(path: Path, radius = 0, level = 0) {
    const pts = path.pts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!,
        b = pts[i + 1] ?? a;
      if (this.sheet ? this.hits([a.x, a.y], [b.x, b.y], radius) : this.hits([a.x, level, a.y], [b.x, level, b.y], radius))
        return true;
    }
    return false;
  }
  /** Plan a path around fixed rectangles (XY) or boxes (XZ at
   * level). radius is the same clearance as blocks(). For a tall
   * traveller also sweep that volume up by rise. bend gives the
   * distance to trim back at a corner when there is room. */
  static route(
    from: readonly [number, number],
    to: readonly [number, number],
    walls: readonly Solid[],
    { radius = 0, level = 0, rise = 0, bend = Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.12 } = {}
  ) {
    if (![...from, ...to, radius, level, rise, bend].every(Number.isFinite) || Math.min(radius, rise, bend) < 0)
      throw Error('Use finite route marks and nonnegative radius, rise and bend');
    if (from[0] === to[0] && from[1] === to[1]) throw Error('Give a route distinct endpoints');
    const flat = walls[0]?.sheet;
    if (walls.some((w) => w.sheet !== flat) || (flat && rise))
      throw Error('Use either XY rectangles or world boxes. Only world boxes take a rise');
    // Put the path's Y coordinate along Z on the floor.
    const floor = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 0, level, 0, 1, 0, 0, 0, 0, 0, 1);
    return detour(from, to, bend, (pad) =>
      walls.map((w) => {
        const lo = w.lo.clone(),
          hi = w.hi.clone();
        const plane = w.inv.clone();
        if (!flat) plane.multiply(floor);
        for (let i = 0; i < (flat ? 2 : 3); i++) {
          const up = w.inv.elements[4 + i]! * rise;
          const size = w.reach.getComponent(i) * (radius + pad);
          lo.setComponent(i, lo.getComponent(i) - size - Math.max(0, up));
          hi.setComponent(i, hi.getComponent(i) + size - Math.min(0, up));
        }
        const corners = w.outline(1, [], plane, lo, hi).map((edge) => edge[0]);
        return {
          corners,
          blocks: (a, b) =>
            w.clip(
              w.a.set(a[0], a[1], 0).applyMatrix4(plane),
              w.b.set(b[0], b[1], 0).applyMatrix4(plane),
              0,
              w.reach,
              lo,
              hi
            ) < 1,
        };
      })
    );
  }
  private clip(a: THREE.Vector3, b: THREE.Vector3, r: number, k: THREE.Vector3, lo = this.lo, hi = this.hi) {
    let enter = 0,
      exit = 1;
    for (let i = 0; i < (this.sheet ? 2 : 3); i++) {
      const x = a.getComponent(i),
        d = b.getComponent(i) - x;
      const eps = 1e-7 * this.reach.getComponent(i);
      const p = k.getComponent(i) * r;
      const min = lo.getComponent(i) - p,
        max = hi.getComponent(i) + p;
      if (Math.max(x, x + d) <= min + eps || Math.min(x, x + d) >= max - eps) return 1;
      if (Math.abs(d) < eps) continue;
      const e = (min - x) / d,
        l = (max - x) / d;
      enter = Math.max(enter, Math.min(e, l));
      exit = Math.min(exit, Math.max(e, l));
      if (enter >= exit) return 1;
    }
    return enter;
  }
  // Edges of the box where it cuts the drawing, in drawing units.
  // Each row limits x*A+y*B between two offsets. For each boundary
  // line, the other rows trim its length. At most six short segments.
  private outline(
    sign: number,
    lines: [number, number, number][] = [],
    plane = this.toBox,
    low = this.lo,
    high = this.hi
  ) {
    const edges: [Pt, Pt][] = [];
    const m = plane.elements;
    for (let i = 0; i < (this.sheet ? 2 : 3); i++) {
      const a = m[i]!,
        b = m[i + 4]! * sign,
        w = m[i + 12]!,
        d = Math.hypot(a, b);
      if (d < 1e-12) {
        if (w <= low.getComponent(i) + 1e-10 || w >= high.getComponent(i) - 1e-10) return [];
        continue;
      }
      lines.push([a / d, b / d, (high.getComponent(i) - w) / d], [-a / d, -b / d, (w - low.getComponent(i)) / d]);
    }
    for (const [a, b, c] of lines) {
      // (x,y) = (ac,bc) + t*(-b,a)
      let lo = -Infinity,
        hi = Infinity;
      for (const [u, v, w] of lines) {
        const d = a * v - b * u,
          gap = w - c * (a * u + b * v);
        if (d > 1e-10) hi = Math.min(hi, gap / d);
        else if (d < -1e-10) lo = Math.max(lo, gap / d);
        else if (gap < -1e-7) {
          hi = -Infinity;
          break;
        }
      }
      if (hi > lo + 1e-7)
        edges.push([
          [a * c - b * lo, b * c + a * lo],
          [a * c - b * hi, b * c + a * hi],
        ]);
    }
    return edges;
  }
  /** Optional slower check on rendered pixels. Call just after
   * card.draw() on a test pass. A rectangle is local to the drawing,
   * a box is in world space. Returns null or the count of solid
   * pixels inside, the deepest point and its depth in drawing units.
   * Allow for rasterization at the boundary (e.g. one texel). */
  ink(renderer: THREE.WebGLRenderer, card: Cutout, alpha = 0.72) {
    const lines: [number, number, number][] = [];
    this.boxFromDrawing(this.sheet ? undefined : card);
    const edges = this.outline(this.sheet ? 1 : -1, lines);
    if (!edges.length) return null;
    const min: Pt = [Infinity, Infinity],
      max: Pt = [-Infinity, -Infinity];
    for (const edge of edges)
      for (const [x, y] of edge) {
        min[0] = Math.min(min[0], x);
        min[1] = Math.min(min[1], y);
        max[0] = Math.max(max[0], x);
        max[1] = Math.max(max[1], y);
      }
    let depth = 0,
      pixels = 0;
    const point: Pt = [0, 0];
    card.inspect(
      renderer,
      min,
      max,
      (x, y) => {
        let d = Infinity;
        for (const [a, b, c] of lines) d = Math.min(d, c - a * x - b * y);
        if (d <= 1e-7) return;
        pixels++;
        if (d > depth) {
          depth = d;
          point[0] = x;
          point[1] = y;
        }
      },
      alpha
    );
    return pixels ? { pixels, depth, point } : null;
  }

  /** Check a set of named strokes in stage coordinates, or the local
   * drawing of a cutout or placed art. Widths lie in that plane. A
   * broad tail can pass in front of a prop without touching it. These
   * are broad checks, not pixel masks. Review anything reported. */
  crossings(parts: readonly BodyPart[], card?: DrawingPlane, region?: Region) {
    if (this.sheet === !!card) throw Error('Use a drawing plane for XYZ and flat guides for XY');
    const { a, b, flat } = this,
      toBox = this.boxFromDrawing(card);
    const m = toBox.elements;
    // Map the entire drawing's bounds once before testing each
    // sleeve, paw and toe. The sum of the two projected half axes
    // still encloses the art under a turn or nonuniform scale.
    if (region) {
      const { x, y, w, h } = region;
      a.set(x, card ? -y : y, 0).applyMatrix4(toBox);
      for (let i = 0; i < (this.sheet ? 2 : 3); i++) {
        const mid = a.getComponent(i), span = Math.abs(m[i]!) * w + Math.abs(m[i + 4]!) * h;
        if (mid + span < this.lo.getComponent(i) || mid - span > this.hi.getComponent(i)) return [];
      }
    }
    flat.set(Math.hypot(m[0], m[4]), Math.hypot(m[1], m[5]), Math.hypot(m[2], m[6]));
    const reports: string[] = [];
    const sign = card ? -1 : 1;
    let edges: [Pt, Pt][] | undefined;
    for (const part of parts) {
      const [x, y] = part.a,
        [u, v] = part.b ?? part.a;
      a.set(x, y * sign, 0).applyMatrix4(toBox);
      b.set(u, v * sign, 0).applyMatrix4(toBox);
      const r = Math.max(part.r, part.endRadius ?? part.r);
      if (this.clip(a, b, r, flat) >= 1) continue;
      if (part.outline) {
        // Test the edges against the box in its own coordinates.
        // If no edge enters, the drawing may still cover the entire
        // slice. One interior point of the slice settles that case.
        const loop = part.outline,
          end = loop[loop.length - 1]!;
        a.set(end[0], end[1] * sign, 0).applyMatrix4(toBox);
        let inside = false;
        for (const p of loop) {
          b.set(p[0], p[1] * sign, 0).applyMatrix4(toBox);
          if (this.clip(a, b, 0, flat) < 1) {
            inside = true;
            break;
          }
          a.copy(b);
        }
        if (!inside) {
          edges ??= this.outline(sign);
          let x = 0,
            y = 0;
          for (const [p, q] of edges) {
            x += p[0] + q[0];
            y += p[1] + q[1];
          }
          if (!edges.length || !inOutline([x / (2 * edges.length), y / (2 * edges.length)], loop)) continue;
        }
      } else if (r > 0 && this.clip(a, b, 0, flat) >= 1) {
        // An expanded box has square corners. Only pay for the exact
        // outline on a near miss and share it across this whole pose.
        edges ??= this.outline(sign);
        if (!edges.some(([p, q]) => cross(part.a, part.b ?? part.a, p, q, part.r, (part.endRadius ?? part.r) - part.r)))
          continue;
      }
      if (!reports.includes(part.name)) reports.push(part.name);
    }
    return reports;
  }
}

/** Offsets from the target in the same coordinates as pin. Give
 * one offset to lead a hand, or two to lift clear of an obstacle
 * and then come over a grip. They steer the arm between poses.
 * Only the final contact is locked. */
export type Approach = Pt | { clear: Pt; over: Pt };

export interface PinOptions {
  joint?: 'tip' | 'tipF' | 'grip' | 'gripF';
  /** Set the fingers flat on the surface. Choose the tangent in
   * rig coordinates (+1 points forward on a table) or let the
   * two hands turn toward each other in the front view. */
  pad?: boolean | 1 | -1;
  /** Front view, turn the elbow towards us with the wrist or grip
   * still on its mark. .5 faces us, 1 reverses the bend. Short
   * reaches and planted palms limit the turn to keep the wrist open. */
  swivel?: number;
  /** The front shoulder follows a long reach by default. In
   * profile a pad on the first hand brings the body with it. A
   * second pin leaves the first in place. For other contacts opt
   * in on the first hand, or give a separate 0..1 anticipation. */
  brace?: boolean | number;
  /** Front view. The weight goes with a long reach too, for the first
   * hand: as the other one closes on its own mark, the body stays with
   * that. Give a share of it, or false to keep the hips where the pose
   * has them. */
  sway?: boolean | number;
  /** Optional direction for the fingers, e.g. across a grip. */
  toward?: Pt;
  /** Radians to either side of the forearm for an aimed grip, or
   * the target bend of a pad or front touch (1.29). PI keeps the length. */
  wristLimit?: number;
  weight?: number;
  tolerance?: number;
  /** For a finite support. Aim past the lip on the way in and
   * out, with this offset from the target in drawing coordinates.
   * Replaces the infinite plane clearance, retaining the pad angle. */
  via?: Approach;
  /** The supporting surface under a raised pad. Its normal can
   * stay fixed while the fingers turn to reach the target. */
  support?: Edge;
  normal?: Pt;
  /** Room as the hand swings, in drawing units. Tapers to zero on contact. */
  clearance?: number;
}

/** Solve after the motion and breathing, before joints or draw.
 * At full weight an unreachable target reports the miss. Choose a
 * closer mark or a longer arm. For a card use [0,0], card.local(pt).
 * The grips are the two handle anchors. For a flat surface, supply
 * Solid.surface(...) or a point and outward normal in the drawing.
 * Otherwise the arc of the elbow can swing a hand past the mark
 * during approach or withdrawal. A hand that already has a mark, from
 * another pin, a grasp or indicate, goes from that one to this. */
export function pin(actor: Squirrel, origin: Pt, p: SqPose, target: Pt | Edge, o: SqDrawOpts = {}, how: PinOptions = {}): SqPose {
  const arm = how.joint === 'tipF' || how.joint === 'gripF' ? 'F' : 'N', key = arm === 'F' ? 'armF' : 'armN';
  const held = reachOf(p, arm), w = Math.max(0, Math.min(1, how.weight ?? 1));
  if (held >= 1 && !w) return p;
  const from = marked(p, arm) ? release(p, arm) : p, q = land(actor, origin, from, target, o, how, w + held * (1 - w));
  if (q === from) return p;
  return handOver(p, { ...q, [key]: { ...q[key], own: from[key] } }, arm, w);
}

/** The hand on its mark, or that far on the way from where the pose has it. The body goes by the weight, and so do the
 * way in and the room it needs. `hold` is the arm's own: more than that for a hand which another mark still has. */
function land(
  actor: Squirrel,
  origin: Pt,
  p: SqPose,
  target: Pt | Edge,
  o: SqDrawOpts,
  {
    joint = 'tip',
    pad,
    swivel = 0,
    toward,
    brace,
    sway,
    wristLimit,
    weight = 1,
    tolerance = 0.5,
    normal,
    via,
    support,
    clearance,
  }: PinOptions,
  hold = weight
): SqPose {
  const mark = 'normal' in target ? target.point : target;
  if ('normal' in target) normal ??= target.normal;
  if (pad) normal ??= support?.normal;
  if (weight <= 0 && (!normal || via)) return p;
  weight = Math.max(0, Math.min(1, weight));
  hold = Math.max(weight, Math.min(1, hold));
  const far = joint === 'tipF' || joint === 'gripF';
  const face = o.face ?? 1;
  // Lead the wrist over the support, then bring the hand home.
  // The grip and every socket coincide exactly at full weight.
  let at = mark;
  if (via && weight < 1) {
    if ('clear' in via) {
      // Extend while lifting. Carry the hand over the lip before
      // removing the last offset. The reverse is the release.
      const u = weight * weight;
      const a = 1 - u,
        b = u - u ** 4;
      at = [mark[0] + a * via.clear[0] + b * via.over[0], mark[1] + a * via.clear[1] + b * via.over[1]];
      weight *= 2 - weight;
      hold *= 2 - hold;
    } else {
      const r = 1 - weight ** 4;
      at = [mark[0] + r * via[0], mark[1] + r * via[1]];
    }
    // Keep a profile's hand ahead of its shoulder on the way: passing
    // behind it would take the elbow right round in one frame.
    if (!endOn(o.view)) {
      const s = Math.abs(o.scale ?? 1), shoulder = actor.joints(...origin, p, o)[far ? 'shoulderF' : 'shoulderN'][0];
      const short = Math.min(face * (mark[0] - shoulder), 70 * s) - face * (at[0] - shoulder);
      at = [at[0] + face * soft(short, 10 * s), at[1]];
    }
  }
  const handle = joint === 'grip' || joint === 'gripF';
  const len = normal ? Math.hypot(...normal) : 1;
  if (!(len > 0)) throw Error('Give the direction away from the surface');
  if (pad && (!normal || handle)) throw Error('A resting pad needs a fingertip and a surface normal');
  const side = pad === true ? (endOn(o.view) && !far ? -1 : 1) : pad || 0;
  const flat = side * hold * hold * (3 - 2 * hold);
  if (side && endOn(o.view)) {
    // On a desk the elbows open outward and the hands turn in.
    // Keep an explicitly authored bend, even for a crossed reach.
    // A flat palm is drawn alike from both sides, so it stays as it was.
    const key = far ? 'armF' : 'armN';
    const arm = p[key];
    if (arm.across === undefined) p = { ...p, [key]: { ...arm, across: far ? side > 0 : side < 0, palm: palmOf(arm) } };
  }
  if (normal && !handle) {
    // At a wall the pad can pass through even when the nominal tip
    // lands exactly. Square the wrist to the surface.
    toward = [-normal[0], -normal[1]];
  }
  if (toward) {
    if (!Math.hypot(...toward)) throw Error('Give distinct points for the two grips');
    const angle = Math.atan2(toward[1], face * toward[0]) - side * (Math.PI / 4);
    // Keep the early surface alignment used to clear a plane.
    // In free space let the fingers follow the moving forearm.
    const follow = handle || !normal || !!via;
    const aim = { angle, weight: 1, follow, ...(side ? { pad: flat } : {}) };
    p = far ? { ...p, touchF: aim } : { ...p, touchN: aim };
  }
  // How far the other hand has yet to close. One already on its mark
  // keeps the body, and lets this one have it only as it lets go.
  const free = 1 - reachOf(p, far ? 'N' : 'F');
  const effort = typeof brace === 'number' ? brace : (1 - (1 - weight) ** 2) * (brace === undefined ? (endOn(o.view) ? 1 : pad ? free : 0) : +brace);
  if (effort) {
    const share = effort * +(sway ?? free);
    if (share) p = actor.sway(...origin, [{ at, arm: far ? 'F' : 'N', toward }], o, p, share);
    p = actor.brace(...origin, ...at, o, p, far ? 'F' : 'N', effort, handle);
  }
  // Keep the existing controls for a deliberately rigid profile.
  // An explicit upper length or an unrestricted wrist retains it.
  const project = side >= 0 && wristLimit !== Math.PI && (far ? p.armF : p.armN).upper === undefined;
  const h = handle
    ? actor.reachGrip(...origin, ...at, o, p, far ? 'F' : 'N', wristLimit, weight, true)
    : actor.reachTip(...origin, ...at, o, p, far ? 'F' : 'N', wristLimit ?? 1.29, weight, true);
  const key = far ? 'armF' : 'armN';
  const turn = hold && endOn(o.view) ? Math.max(0, Math.min(1, swivel)) : 0;
  const route = handle && endOn(o.view) && (hold < 1 || turn > 0);
  // From the front a grip is lifted off a surface as it is drawn. Solving
  // again from the lifted hand could reverse the elbow, and lost its turn.
  const size = Math.abs(o.scale ?? 1), clear = normal && handle && !via ? {
    nx: (face * normal[0]) / len, ny: normal[1] / len,
    offset: ((at[0] - origin[0]) * normal[0] + (at[1] - origin[1]) * normal[1]) / (len * size),
    room: (1 - weight) * (clearance === undefined ? 35 : clearance / size), k: 1,
  } : undefined;
  if (h.upper !== undefined || h.lands || turn || route || clear || p[key].swivel || p[key].handle || p[key].lands) {
    const a = { ...p[key], clear, lands: h.lands };
    if (h.upper !== undefined) a.upper = h.upper;
    a.swivel = turn || undefined;
    a.handle = route ? actor.local(...origin, ...at, o) : undefined;
    p = { ...p, [key]: a };
  }
  if (weight >= 1 && h.short > tolerance) throw Error(`${actor.spec.name} ${joint} missed its mark by ${h.short.toFixed(3)}: [${at.map((v) => v.toFixed(0))}] is too far from the shoulder, or too close to it. Move the actor or the mark (${far ? '' : "standFor() says where he'd reach it, "}joints() where his shoulder is), or give the pose a longer ${far ? 'reachKF' : 'reachK'}`);
  if (toward) {
    const aim = far ? p.touchF! : p.touchN!;
    if (h.angle !== undefined) aim.angle = h.angle;
    aim.weight = hold;
  }
  const result = !hold ? p : far ? { ...p, reachF: h.pt, reachFw: hold } : { ...p, reachN: h.pt, reachNw: hold };
  if (normal && !via && (endOn(o.view) || project) && !handle) {
    // Preserve the projected bend as the fingers turn. Re-solving
    // from the lifted wrist at full length could reverse the elbow.
    const palm = far ? result.touchF! : result.touchN!;
    const scale = o.scale ?? 1;
    const edge = side ? support : undefined,
      axis = edge?.normal ?? normal;
    const d = edge ? Math.hypot(...axis) : len;
    if (!(d > 0)) throw Error('Give the direction away from the support');
    const nx = (face * axis[0]) / d,
      ny = axis[1] / d;
    const point = edge?.point ?? at;
    if (edge && weight >= 1 && (point[0] - at[0]) * axis[0] + (point[1] - at[1]) * axis[1] > tolerance * d)
      throw Error(joint + ' target is inside the support');
    const offset = ((point[0] - origin[0]) * axis[0] + (point[1] - origin[1]) * axis[1]) / (d * scale);
    const along = ((at[0] - origin[0]) * face * ny - (at[1] - origin[1]) * nx) / scale;
    palm.guard = { nx, ny, offset, along, tangent: side, clearance: clearance === undefined ? undefined : clearance / scale };
    return result;
  }
  if (normal && !via && weight < 1 && !clear) {
    const nx = normal[0] / len,
      ny = normal[1] / len;
    const j = actor.joints(...origin, result, o);
    const [x, y] = j[joint];
    const gap = (x - at[0]) * nx + (y - at[1]) * ny;
    // A broad pad can reach the plane with an outer finger while
    // the hand turns into its final angle. Allow for that sweep too.
    const [wx, wy] = far ? j.wristF : j.wristN;
    const swing = flat ? Math.atan2(y - wy, face * (x - wx)) - (far ? p.touchF! : p.touchN!).angle : 0;
    const scale = Math.abs(o.scale ?? 1);
    const stop = (1 - weight) * (clearance ?? 35 * scale) + 28 * scale * Math.abs(flat * Math.sin(swing));
    // Smoothly turn the arc onto the approach, shrinking the round-off
    // as the finger lands. Retain its free motion along the surface.
    const d = stop - gap,
      w = stop * 0.5;
    if (d > -w) {
      const lift = d >= w ? d : ((d + w) * (d + w)) / (4 * w);
      // (On the way a hand can be past its reach. Only the mark is owed.)
      if (!flat)
        return land(actor, origin, p, [x + nx * lift, y + ny * lift], o, {
          joint,
          tolerance: Infinity,
          toward: [x - wx, y - wy],
          brace: false,
        });
      const touch = { angle: Math.atan2(y - wy, face * (x - wx)), weight: 1, pad: flat };
      const base = far ? { ...p, touchF: touch } : { ...p, touchN: touch };
      const q = actor.reachTip(...origin, x + nx * lift, y + ny * lift, o, base, far ? 'F' : 'N');
      return far ? { ...base, reachF: q.pt, reachFw: 1 } : { ...base, reachN: q.pt, reachNw: 1 };
    }
  }
  return result;
}

/** One pivot for a drawn prop, its light, its tip and its collision
 * guides. Art coordinates run from the handle (+Y down). Angles in
 * the picture are clockwise, including on a left-facing character. */
export class Attachment {
  private c: number;
  private s: number;
  readonly pivot: Pt;
  constructor(
    at: Pt,
    readonly angle = 0,
    readonly scale = 1,
    socket: Pt = [0, 0]
  ) {
    if (!(scale > 0)) throw Error('An attachment needs a positive scale');
    this.c = Math.cos(angle) * scale;
    this.s = Math.sin(angle) * scale;
    const [x, y] = socket;
    this.pivot = [at[0] - this.c * x + this.s * y, at[1] - this.s * x - this.c * y];
  }

  /** The same drawing transform for a rectangular Solid. A flat
   * edge can run right up to a grip without an extra round cap. */
  matrix(out = new THREE.Matrix4()) {
    const { c, s, pivot } = this;
    return out.set(c, -s, 0, pivot[0], s, c, 0, pivot[1], 0, 0, 1, 0, 0, 0, 0, 1);
  }

  point([x, y]: Pt): Pt {
    return [this.pivot[0] + this.c * x - this.s * y, this.pivot[1] + this.s * x + this.c * y];
  }

  /** A straight edge of the moving prop. The outward normal is in
   * the art's axes. Use it for a touch, or to check jaw clearance. */
  edge(at: Pt, [x, y]: Pt = [0, -1]): Edge {
    const d = this.scale * Math.hypot(x, y);
    if (!(d > 0)) throw Error('An edge needs an outward direction');
    return { point: this.point(at), normal: [(this.c * x - this.s * y) / d, (this.s * x + this.c * y) / d] };
  }

  /** A named circle, or a stroke which tapers from r to endRadius. */
  part(name: string, r: number, a: Pt, b?: Pt, endRadius = r): BodyPart {
    const part: BodyPart = { name, r: r * this.scale, a: this.point(a), b: b && this.point(b) };
    if (endRadius !== r) part.endRadius = endRadius * this.scale;
    return part;
  }

  /** Paint in the same coordinates as point() and part(). Use this
   * between the back and front of a grip on a custom character. */
  paint<T>(c: CanvasRenderingContext2D, draw: (c: CanvasRenderingContext2D) => T) {
    c.save();
    try {
      c.translate(...this.pivot);
      c.rotate(this.angle);
      c.scale(this.scale, this.scale);
      return draw(c);
    } finally {
      c.restore();
    }
  }

  /** For arbitrary props or a second performer. Use the same anchor
   * on the bake or sprite that the character holds. */
  sprite() {
    return { rot: this.angle, scale: this.scale };
  }
}

export interface GraspOptions {
  /** The point of the prop placed at the target, from the handle in
   * the art's own pixels. Absent puts the handle itself there. */
  socket?: Pt;
  /** First handle relative to the art's anchor, e.g. one end of
   * a shared tray. With a point target and no socket this handle
   * lands at the target. An Attachment positions the whole art. */
  handle?: Pt;
  /** Second handle from the art's anchor, in unrotated drawing units. */
  other?: Pt;
  /** Direction of the fingers in the prop's own axes. For a staff
   * pointing up, [1,0] wraps across the shaft as the staff tilts.
   * Otherwise aim at the second grip, or continue the forearm. */
  toward?: Pt;
  /** On a free carry, keep this edge of the art below the chin.
   * Local point and outward normal (up by default). The prop can
   * shift, so leave this out for a prop fixed to a shelf or table. */
  chin?: { point: Pt; normal?: Pt; gap?: number };
  /** Allow this much wrist turn around a handle (radians). */
  wristLimit?: number;
  angle?: number;
  /** Art scale relative to the actor. */
  scale?: number;
  /** 0 free, 1 closed. The prop stays at the target even at release. */
  weight?: number;
  normal?: Pt;
  clearance?: number;
  /** Offset both approaching hands from their handles, as in pin.
   * For two distinct arcs give the second hand its own offset. */
  via?: Approach;
  otherVia?: Approach;
  /** Front view, turn either elbow around the line to its handle. */
  swivel?: number;
  otherSwivel?: number;
  /** Front view. How much of the weight goes with a long reach: 1 by
   * default, false when the pose already leans to it, or when a tight
   * prop has no room for a body that comes closer. */
  sway?: boolean | number;
  /** -1..1. Positive starts the main hand first and lifts it last.
   * Both hands still close on the same beat. */
  lead?: number;
  /** 0..1 curl at full contact. */
  curl?: number;
}

/** Give the hand a prop and one mark. Solve after the actor's other
 * motion. Use the returned pose and opts for both joints and drawing.
 * An unmoving mark locks a handle for pickup. Move the mark to carry it
 * or rest the prop's base on a shelf, then ease the weight back to zero. */
export function grasp(actor: Squirrel, origin: Pt, pose: SqPose, art: Art, at: Pt | Attachment, o: SqDrawOpts = {}, how: GraspOptions = {}) {
  return seat(actor, origin, pose, art, at, o, how);
}

/** Moves a prop once the body is where it will be. `short` is what a paw misses a point by, its fingers as they will be. */
type Settle = (prop: Attachment, pose: SqPose, short: (arm: Arm, at: Pt) => number) => void;
function seat(
  actor: Squirrel,
  origin: Pt,
  pose: SqPose,
  art: Art,
  at: Pt | Attachment,
  o: SqDrawOpts,
  {
    socket,
    handle,
    other,
    toward: direction,
    chin,
    wristLimit = 1.17,
    angle = 0,
    scale = 1,
    weight = 1,
    normal,
    clearance,
    lead = 0,
    via,
    otherVia = via,
    swivel,
    otherSwivel,
    sway = true,
    curl = 0.8,
  }: GraspOptions,
  settle?: Settle
) {
  const s = o.scale ?? 1;
  if (at instanceof Attachment) {
    if (socket || scale !== 1 || angle !== 0) throw Error('The attachment already sets the socket, angle and scale');
    angle = at.angle;
    scale = at.scale / s;
    at = at.pivot;
  } else socket ??= handle;
  // The chin correction below is local to this pose. A supplied
  // attachment can safely be shared with another hand or reused.
  const prop = new Attachment(at, angle, scale * s, socket);
  const k = Math.max(0, Math.min(1, weight));
  const grips = () => {
    const first = handle ? prop.point(handle) : prop.pivot, edge = other && prop.point(other);
    const span: Pt | undefined = edge && [edge[0] - first[0], edge[1] - first[1]];
    return { first, edge, span, toward: direction ? prop.edge([0, 0], direction).normal : span };
  };
  // Both hands pull on the same chest. Move it before measuring the
  // chin, so the head is already where the arms will leave it. A hand
  // on another mark keeps it where that needs it.
  const free = 1 - Math.max(reachOf(pose, 'N'), reachOf(pose, 'F'));
  if (sway && free) {
    const { first, edge, span, toward } = grips();
    const marks: { at: Pt; arm: 'N' | 'F'; toward?: Pt }[] = [{ at: first, arm: 'N', toward }];
    if (edge && span) marks.push({ at: edge, arm: 'F', toward: [-span[0], -span[1]] });
    pose = actor.sway(...origin, marks, o, pose, +sway * free * (edge ? 1 - (1 - k) ** 2 : k));
  }
  if (chin) {
    const edge = prop.edge(chin.point, chin.normal);
    const d = (chin.gap ?? 4) * s - actor.faceGap(...origin, pose, edge, o);
    // Ease into the constraint across a small band. Both wrists
    // solve against the same displaced prop, never against the jaw.
    const w = 6 * s;
    if (d > -w) {
      const shift = d >= w ? d : ((d + w) * (d + w)) / (4 * w);
      prop.pivot[0] -= shift * edge.normal[0];
      prop.pivot[1] -= shift * edge.normal[1];
    }
  }
  // A grip on each side of a panel leaves both elbows outside the
  // wrists. Use the handles at rest, so tilting it past vertical
  // never flips the hinges in the middle of a carry.
  if (other && endOn(o.view)) {
    const across = (other[0] - (handle?.[0] ?? 0)) * (o.face ?? 1) < 0;
    const bent = (a: ArmAngles) => {
      const own = a.own ?? a, palm = palmOf(own);
      return own.across === undefined ? dress(a, { across, palm: palm + (+across - palm) * k }) : a;
    };
    pose = { ...pose, armN: bent(pose.armN), armF: bent(pose.armF) };
  }
  if (settle) {
    const { span, toward } = grips(), bare = release(release(pose, 'N'), 'F');
    const aimed = (d?: Pt): Touch | undefined => d && { angle: Math.atan2(d[1], (o.face ?? 1) * d[0]), weight: 1, follow: true };
    const free = { ...bare, touchN: aimed(toward), touchF: aimed(span && [-span[0], -span[1]]) };
    settle(prop, bare, (arm, at) => {
      const led = endOn(o.view) ? actor.brace(...origin, ...at, o, free, arm, 1, true) : free;
      return actor.reachGrip(...origin, ...at, o, led, arm, wristLimit, 1, true).short;
    });
  }
  const opts: SqDrawOpts = {
    ...o,
    hold: art,
    holdWeight: k,
    holdBoth: !!other,
    holdScale: scale,
    holdRot: angle * (o.face ?? 1),
    holdAt: actor.local(...origin, ...prop.pivot, o),
  };
  const { first, edge, span, toward } = grips();
  const from = pose.armN.curl ?? 0;
  const hand = { ...pose, pointN: pose.pointN * (1 - k), armN: dress(pose.armN, { curl: from + (curl - from) * k }) };
  // On opposite edges of a tablet the two sets of fingers curl
  // toward each other, even when a wrist folds across the forearm.
  const shift = other ? Math.min(1, Math.max(-1, lead)) * k * (1 - k) : 0;
  let solved = pin(actor, origin, hand, first, opts, {
    joint: 'grip',
    sway: false,
    swivel,
    weight: k + shift,
    via,
    toward,
    wristLimit,
    normal,
    clearance,
  });
  if (edge && span) {
    const rest = hand.armF.curl ?? 0;
    const both = {
      ...solved,
      pointF: (pose.pointF ?? 0) * (1 - k),
      armF: dress(pose.armF, { curl: rest + (curl - rest) * k }),
    };
    solved = pin(actor, origin, both, edge, opts, {
      joint: 'gripF',
      sway: false,
      swivel: otherSwivel,
      weight: k - shift,
      via: otherVia,
      toward: [-span[0], -span[1]],
      wristLimit,
      normal,
      clearance,
    });
  }
  return { pose: solved, opts, prop, grip: first, gripF: edge };
}

export interface CarryOptions extends Omit<GraspOptions, 'handle' | 'other' | 'socket' | 'chin' | 'toward' | 'normal' | 'clearance'> {
  /** Where the paws hold it, two points of the art from its anchor. Left out, they are at its sides near the foot, or higher
   * on a tall load, no farther apart than the arms can hold. From the front one well inside a side brings its arm over. */
  grips?: readonly [Pt, Pt];
  /** Its place when it isn't in the arms (where the art's anchor goes, and its angle) and how far it is there: 0
   * carried, 1 at rest. Close the paws with `weight` first, then move `k` to lift it or to set it down. */
  rest?: { at: Pt; angle?: number; k: number };
  /** Moves the hold this far forward and down, in the actor's units. */
  shift?: Pt;
}

/** How far to give way once a margin of `room` is entered by x: nothing at its edge, then smoothly all of it. */
const soft = (x: number, room: number) => (x <= 0 ? 0 : x < 2 * room ? (x * x) / (4 * room) : x - room);

/** Where each load has been looked at while it rests, and where the head was. */
const PLACES = new WeakMap<Art, (readonly number[])[]>();
/** Nothing here moves a load off its place. One that stands too high goes through the face, or sinks through what it
 * stands on as the arms take it. Look once at each place, and again once the head has moved. */
function lookAtRest(actor: Squirrel, origin: Pt, art: Art, [x, y]: Pt, { pose, opts, prop }: { pose: SqPose; opts: SqDrawOpts; prop: Attachment }, carried: () => Attachment) {
  const s = opts.scale ?? 1, now = [x, y, ...actor.joints(...origin, pose, opts).head], seen = PLACES.get(art) ?? [];
  if (seen.length > 7 || seen.some((then) => then.every((v, i) => Math.abs(v - now[i]) < 10 * s))) return;
  PLACES.set(art, [...seen, now]);
  // The corner of a drawing is often empty.
  const { w, h } = art, left = -art.ax * w, top = -art.ay * h, m = Math.min((5 * s) / prop.scale, w / 4, h / 4);
  const load = `[carry] ${actor.spec.name}: the load resting at (${Math.round(x)}, ${Math.round(y)})`;
  const face = opts.view === 'back' || opts.view === 'away' ? [] : actor.bounds(...origin, pose, opts).filter(({ name }) => name === 'head' || name === 'muzzle');
  if (new Solid([left + m, top + m], [left + w - m, top + h]).follow(prop).crossings(face).length) {
    const high = origin[1] - Math.min(prop.point([left, top])[1], prop.point([left + w, top])[1]);
    console.warn(`${load} goes into the face. Its top is ${Math.round(high)} px above the feet and belongs at about ${Math.round((endOn(opts.view) ? 230 : 200) * s)}: stand it lower`);
  }
  const lowest = (at: Attachment) => Math.max(...[top, top + h].flatMap((v) => [left + m, left + w - m].map((u) => at.point([u, v])[1])));
  const sinks = lowest(carried()) - lowest(prop);
  if (sinks > 4 * s) console.warn(`${load} sinks ${Math.round(sinks)} px through what it stands on, on the way to the arms: stand it that much lower`);
}

/** A load in both arms, standing or on a walk, in any view. It finds a hold that both paws reach with their elbows bent,
 * goes with the shoulders and keeps under the chin. Draw with the returned pose and opts: they draw the load too, also
 * at rest and with the paws open. */
export function carry(
  actor: Squirrel,
  origin: Pt,
  pose: SqPose,
  art: Art,
  o: SqDrawOpts = {},
  { grips, rest, shift = [0, 0], angle = 0, scale = 1, weight = 1, ...how }: CarryOptions = {}
) {
  const start = pose,
    s = o.scale ?? 1,
    face = o.face ?? 1,
    front = endOn(o.view),
    turn = pose.turn ?? 0,
    k = Math.max(0, Math.min(1, rest?.k ?? 0));
  const left = -art.ax * art.w,
    top = -art.ay * art.h;
  let [a, b]: readonly [Pt, Pt] = grips ?? [
    [0, 0],
    [0, 0],
  ];
  // How far he has turned to the side. In profile the load stands ahead of him, and as he turns there from the front it goes
  // round with him.
  const side = o.view === 'front' ? smootherstep(1, 2, turn) : +!front;
  // From the front a paw comes round an edge as far as about 44 in. Farther in, its arm lies over the load too.
  let whole = [a, b].some(([x]) => Math.min(x - left, left + art.w - x) * scale > 44);
  if (!grips) {
    // From the front, a paw round either side, as far apart as they go. In profile it stands against the belly, a long one
    // partly behind it.
    const w = art.w * scale,
      wide = Math.min(Math.max(0.34 * w, 0.5 * w - 36), 112),
      half = lerp(wide, Math.min(0.24 * w, 21), side),
      ahead = Math.min(0.6 * w, 74 + 0.6 * Math.max(0, w - 180)),
      x = left + lerp(w / 2, face > 0 ? ahead : w - ahead, side) / scale,
      y = top + Math.min(0.92 * art.h, 104 / scale);
    whole = 0.5 * w - wide > 44;
    a = [x - half / scale, y];
    b = [x + half / scale, y];
  }
  // From the front each paw takes its own side. In profile the near one takes the side by the body.
  if ((b[0] - a[0]) * face * (front ? 1 : -1) > 0) [a, b] = [b, a];
  const middle: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // A little more arm, as the shoulder blades come forward round a load, and more as it tips: one corner comes up to
  // the chin and the paw at the other end goes down.
  const w = (0.14 + 2 * Math.sin(angle) ** 2) * Math.min(1, 2 * weight);
  pose = { ...pose, reachK: Math.max(pose.reachK ?? 1, 1 + w), reachKF: Math.max(pose.reachKF ?? 1, 1 + w) };
  // It goes where the shoulders go, up and down a little less.
  const chest = (p: SqPose): Pt => {
    const { shoulderN: n, shoulderF: f } = actor.joints(...origin, p, o);
    return [(n[0] + f[0]) / 2, (n[1] + f[1]) / 2];
  };
  const from = chest({ ...POSE.stand, turn }),
    to = chest(pose);
  const near = o.view === 'front' ? Math.min(1, turn) : turn,
    best: Pt = [lerp(16 * near, 122, side), lerp(-166 - 14 * near, -158, side)];
  const hold = new Attachment(
    [origin[0] + face * (best[0] + shift[0]) * s + to[0] - from[0], origin[1] + (best[1] + shift[1]) * s + 0.84 * (to[1] - from[1])],
    angle, scale * s, middle
  );
  // The chin rests above the load and never on the paws. (Behind a back the load is on the other side of the chin.)
  const under = (at: Attachment, p: SqPose) => {
    const edge = at.edge([middle[0], top]);
    return o.view === 'back' ? 0 : soft(11 * s - actor.faceGap(...origin, p, edge, o), 6 * s) / Math.max(0.5, -edge.normal[1]);
  };
  const mark: Pt = [hold.pivot[0], hold.pivot[1] + under(hold, pose)];
  // Up first and then in. On the way back, over its place and then down. From a place above the hold it comes in first,
  // so that it never sinks into what it stood on.
  const over = 1 - (1 - k) ** 2,
    land = rest && rest.at[1] < mark[1] ? 1 - (1 - k) ** 3 : k * k;
  const prop = rest
    ? new Attachment([mark[0] + (rest.at[0] - mark[0]) * over, mark[1] + (rest.at[1] - mark[1]) * land], angle + ((rest.angle ?? 0) - angle) * k, scale * s)
    : new Attachment(mark, angle, scale * s);
  // The body bends to a load that stands ahead of it, before the paws close and until they have let go.
  const effort = Math.min(1, 1.6 * weight) * over;
  if (effort > 0 && !front) pose = actor.brace(...origin, ...prop.point(b), o, pose, 'F', effort * effort * (3 - 2 * effort), true);
  // Before an arm is straight it draws the load in, so a stride that swings one shoulder back never pulls a paw off. It
  // draws harder as the load leaves its place, where nothing moves it. The load comes in under the chin first. What an
  // arm still lacks then comes to it by the shortest way.
  const draw = smootherstep(0, 0.5, 1 - k);
  const settle: Settle = (prop, p, short) => {
    const J = actor.joints(...origin, p, o), at = prop.pivot;
    for (let i = 0; i < 7 && draw; i++) {
      const hug = i < 4, low = hug ? under(prop, p) : 0, room = (hug ? 14 : 4) * s;
      at[1] += (1 - over) * low;
      for (const [arm, grip, [x, y]] of [['N', a, J.shoulderN], ['F', b, J.shoulderF]] as const) {
        const [u, v] = prop.point(grip), m = Math.hypot(u - x, v - y) || 1, dx = (u - x) / m, dy = (v - y) / m;
        const pull = draw * soft(short(arm, [u + dx * room, v + dy * room]), room);
        at[0] -= dx * pull;
        at[1] -= dy * pull * Math.exp(-low / s);
      }
    }
  };
  // From the front the open paws are behind the load with their arms. They swing out until they are clear of its sides,
  // two thirds of the way there, and close over it from outside.
  const round = o.view === 'front';
  if (round && !how.via && weight > 0 && weight < 1) {
    const { pawN, pawF } = actor.joints(...origin, pose, o), right = Math.sign(a[0] - b[0]);
    const swing = ([x, y]: Pt, sign: number, paw: Pt): Pt => {
      const edge = sign * prop.point([left + (sign > 0 ? art.w : 0), y])[0], from = sign * paw[0], to = sign * prop.point([x, y])[0];
      const out = 1.25 * (1.5 * (edge + 20 * s - from) - (to - from));
      return [sign * (1 - side) * Math.max(0, Math.min(140 * s, out)), 0];
    };
    how = { ...how, via: swing(a, right, pawN), otherVia: how.otherVia ?? swing(b, -right, pawF) };
  }
  const held = seat(actor, origin, pose, art, prop, o, { ...how, weight, handle: a, other: b }, settle);
  // They are round it just before the paws have closed. Slowing down with them, the last sliver of it lingers.
  if (round) held.opts.holdRound = [Math.max(0, Math.min(1, (weight - 0.74) / 0.22)), middle[0], whole];
  if (!front) held.opts.holdBetween = true;
  if (rest && k > 0.98 && weight > 0.98) lookAtRest(actor, origin, art, rest.at, held, () => {
    try {
      return carry(actor, origin, start, art, o, { grips, shift, angle, scale, weight, ...how }).prop;
    } catch {
      return held.prop; // (out of reach there, which the lift will say)
    }
  });
  return held;
}

interface Region {
  x: number; y: number;
  w: number; h: number;
}

function regionOf(parts: readonly BodyPart[]): Region {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const { a, b = a, r, endRadius = r } of parts) {
    left = Math.min(left, a[0] - r, b[0] - endRadius);
    right = Math.max(right, a[0] + r, b[0] + endRadius);
    top = Math.min(top, a[1] - r, b[1] - endRadius);
    bottom = Math.max(bottom, a[1] + r, b[1] + endRadius);
  }
  return { x:(left + right) / 2, y:(top + bottom) / 2, w:(right - left) / 2, h:(bottom - top) / 2 };
}

type Joint = Exclude<keyof Joints, 's'>;
interface PoseCheck {
  /** Origin and drawing options exactly as used to paint. */
  at?: Pt;
  draw?: SqDrawOpts;
  card?: Cutout;
  margin?: number;
  /** Measure the required crop instead of testing the current one. */
  measure?: DrawingBounds;
  /** When the same rig draws two actors in one shot, name each. */
  key?: string;
  /** Paws may overlap in profile and back views, and from the front once he has turned past three quarters. Still check
   * each against the head. */
  layeredHands?: boolean;
  /** Flag a sleeve crossing the cheek, even when the hand is clear. */
  clearForearms?: boolean | 'N' | 'F';
  extra?: readonly BodyPart[];
  against?: Readonly<Record<string, Solid>> | readonly Solid[];
  /** Compare the walking marks with the actual top under the actor. */
  floor?: Solid;
  /** Drawing marks or world contacts for a cutout. Omit a released grip. */
  lock?: Partial<Record<Joint, Pt | Edge | Surface | THREE.Vector3>>;
}

interface Sample {
  joints: Joints;
  parts: BodyPart[];
}
export type CheckActor = (actor: Squirrel, pose: SqPose, options?: PoseCheck) => Sample;

type Tracks = Map<Squirrel | Cutout | string, {
  joints: Joints;
  walls: Map<string, ReturnType<typeof Solid.trace>>;
}>;

/** One kind of fault in a rehearsal, and when it was first and last there. */
interface Fault {
  /** Whose it is. What the scene itself returns or throws has none. */
  key?: Squirrel | Cutout | string;
  name: string;
  /** The check that found it, or the scene's own words. */
  kind: string;
  /** All it was found on, after the words that lead up to them. */
  found: string[]; lead: string;
  from: number; to: number;
  /** The error for it, and whether that was thrown, which ends a sample. */
  e: unknown; thrown: boolean;
}
type Note = (kind: string, found: readonly string[], o?: Partial<Pick<Fault, 'key' | 'name' | 'lead' | 'e' | 'thrown'>>) => void;

function checkSample(before: Tracks, now: Tracks, staged: boolean, cards: Set<Cutout>, note: Note): CheckActor {
  return (actor, pose, o = {}) => {
    const { at = [0,0], draw = {}, card, key = card ?? actor } = o;
    if (card) cards.add(card);
    if (now.has(key)) throw Error('Give each actor its own key in this sample');
    const last = before.get(key);
    const label = o.key ?? actor.spec.name;
    if (!at.every(Number.isFinite)) throw Error(label + ' needs a finite origin');
    const scale = draw.scale ?? 1;
    if (!(Number.isFinite(scale) && scale > 0)) throw Error(label + ' needs a positive drawing scale');
    // Outlining the whole body takes longer than all the rest. Read guides.parts only for something that looks at it.
    const guides = actor.guides(...at, pose, draw), { joints } = guides;
    const { s, ...marks } = joints;
    for (const id of Object.keys(marks) as Joint[]) {
      const point = marks[id];
      if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) throw Error(label + ' invalid ' + id);
    }
    // A fault is noted and the sample goes on: the actors after this one are checked too.
    const tell = (kind: string, found: readonly string[], lead = '') => note(kind, found, { key, name: label, lead });
    tell('arms', checkArms(joints, last?.joints));
    tell('hands', checkHands(guides.reach, o.layeredHands ?? (!endOn(draw.view) || pose.turn > 1), o.clearForearms));
    tell('feet', actor.checkFeet(...at, pose, draw, joints));
    // (his marks belong to the pose he is drawn in, which can have turned since the walk)
    card?.follow(actor, pose, draw);
    if (o.floor) {
      if (!card || card.soles.some(s => !Number.isFinite(s.lift)))
        throw Error('Check the floor after card.walk');
      for (const [i, sole] of card.soles.entries()) {
        if (!o.floor.onTop(sole.ground) || (sole.lift <= 1e-6 && !o.floor.onTop(sole.at)))
          tell('floor', ['heel' + (i ? 'F' : 'N') + ' off floor']);
      }
    }
    if (o.extra) guides.parts.push(...o.extra);
    if (o.measure) {
      if (staged) throw Error('Measure in a rehearsal without a stage: what is built from it cannot wait');
      o.measure.add(guides.parts);
    } else if (card) tell('crop', card.clipped(guides.parts, o.margin), 'cropped at ');
    for (const id of Object.keys(o.lock ?? {}) as Joint[]) {
      const target = o.lock![id];
      if (!target) continue;
      const point = joints[id];
      let onMark: boolean;
      if ('isVector3' in target || (card && 'world' in target)) {
        if (!card) throw Error('Give a cutout for a world contact');
        const world = 'isVector3' in target ? target : target.world;
        onMark = card.point(point).distanceTo(world) <= 1e-5;
      } else {
        const [x,y] = 'point' in target ? target.point : target;
        onMark = Math.hypot(point[0] - x, point[1] - y) <= .001;
      }
      if (!onMark) tell(id, [id + ' off mark']);
    }

    // Sweep named joints. The number of knots in a sleeve or tail
    // can change, so never connect outlines by array index.
    const walls = new Map<string, ReturnType<typeof Solid.trace>>();
    if (o.against) {
      const boxes = Object.entries(o.against), { parts } = guides;
      const region = boxes.length > 2 ? regionOf(parts) : undefined;
      for (const [name, box] of boxes) {
        const hits = box.crossings(parts, card, region);
        // (coming out of a solid he was in is no fault of its own)
        const trace = (!hits.length && last?.walls.get(name)) || Solid.trace();
        tell('in ' + name, hits, name + ' intersects ');
        if (!hits.length) tell('through ' + name, trace(box, marks, card), name + ' crossed by ');
        walls.set(name, trace);
      }
    }
    now.set(key, { joints, walls });
    return guides;
  };
}

export interface RehearseOptions {
  /** Samples a second (default 240). */
  hz?: number;
  /** The stage the scene draws on. The preview then shows the picture first and checks in its idle moments. A failure
   * comes up at that stage's next frame, among the preview's errors. A render still checks before its first frame. */
  stage?: Stage;
}
/** Check both ends and the poses between. Run during setup or a test,
 * with the very same pose function as render. Return names (or throw)
 * on a failure. The optional second callback argument does the routine
 * checks on a pose and returns its guides for any further tests.
 * The error names every actor's faults, one line for each kind, and when they last. The preview's idle moments stop at
 * the first sample with any. An error thrown by the callback ends its sample, with whatever was still to be checked there.
 * Returns the number of samples, or 0 when the stage left them for later. */
export function rehearse(
  start: number, end: number,
  check: (t: number, actor: CheckActor) => void | string | readonly string[] | Sample,
  o: number | RehearseOptions = {}
) {
  const { hz = 240, stage } = typeof o === 'number' ? { hz: o } : o;
  if (!(end >= start && hz > 0 && [start, end, hz].every(Number.isFinite)))
    throw Error('Give a finite rehearsal interval and a positive sample rate');
  const count = Math.ceil((end - start) * hz);
  if (!Number.isSafeInteger(count)) throw Error('Give a finite number of rehearsal samples');
  const how = { staged: !!stage, all: true }, run = samples(start, end, count, hz, check, how);
  if (stage?.later(run)) {
    how.all = false;
    return 0;
  }
  while (!run.next().done);
  return count + 1;
}
const NUMBER = /(\[[-\d. ]+,[-\d., ]+\]|(?:\bby )?(?<![\w.])-?\d+(?:\.\d+)?(?:e[-+]\d+)?(?: ?(?:px|ms|s|units?|degrees)\b| ?[%°])?)/;
/** The same fault at another place or by another amount is one kind. A whole number alone can be a name, like courier 2 or
 * courier[2]. */
const sameFault = (a: string, b: string) => {
  const p = a.split(NUMBER), q = b.split(NUMBER), whole = /^-?\d+$/;
  return p.length === q.length && p.every((x, i) => x === q[i] || (i % 2 === 1 && !(whole.test(x) && whole.test(q[i]!))));
};
/** With this many kinds of fault a rehearsal ends early. */
const MOST = 40;
/** One sample a step. What a sample needs of the one before it stays in here, so a run can stop between any two. */
function* samples(start: number, end: number, count: number, hz: number, check: Parameters<typeof rehearse>[2], how: { staged: boolean; all: boolean }) {
  // Both maps belong to this run. Seeking in the player never writes them.
  const a: Tracks = new Map(), b: Tracks = new Map();
  // (a sample starts as a frame does, with no walk left on a card)
  const cards = new Set<Cutout>();
  const faults: Fault[] = [];
  let t = start;
  const note: Note = (kind, found, { key, name = '', lead = '', thrown = false, e = undefined } = {}) => {
    if (!found.length) return;
    const seen = faults.find((f) => f.key === key && (key === undefined ? sameFault(f.kind, kind) : f.kind === kind));
    if (seen) {
      seen.to = t;
      if (key !== undefined) seen.found.push(...found.filter((x) => !seen.found.includes(x)));
    } else faults.push({ key, name, kind, lead, found: [...found], from: t, to: t, thrown, e: thrown ? e : Error((name && name + ' ') + lead + found.join(', ')) });
  };
  const even = checkSample(b, a, how.staged, cards, note), odd = checkSample(a, b, how.staged, cards, note);
  for (let i = 0; i <= count; i++) {
    if (i) yield;
    t = i === count ? end : start + i / hz;
    for (const card of cards) card.rest();
    try {
      (i % 2 ? b : a).clear();
      const result = check(t, i % 2 ? odd : even);
      if (typeof result === 'string') { if (result) note(result, [result]); }
      else if (Array.isArray(result)) for (const x of result) note(x, [x]);
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e);
      note(text, [text], { e, thrown: true });
    }
    if (faults.length && (!how.all || faults.length >= MOST)) break;
  }
  if (!faults.length) return;
  // What one actor has over the very same time goes on one line.
  const lines: Fault[][] = [];
  for (const f of faults) {
    const line = lines.find(([g]) => g!.key === f.key && g!.from === f.from && g!.to === f.to);
    if (line) line.push(f); else lines.push([f]);
  }
  const found = lines.map((line) => {
    const { name, from, to } = line[0]!, says = line.map((f) => f.lead + f.found.join(', ')).join(', ');
    return `${from.toFixed(5)} s: ${name && name + ' '}${says}${to > from ? ` (until ${to.toFixed(5)} s)` : ''}`;
  });
  const cut = faults.some((f) => f.thrown) ? '\n  (an error ends its sample: what it still had to check there comes once that is mended)' : '';
  throw Error('Rehearsal at ' + found.join('\n  and at ') + cut + (faults.length >= MOST ? '\n  (it stopped there)' : ''), { cause: faults[0]!.e });
}
