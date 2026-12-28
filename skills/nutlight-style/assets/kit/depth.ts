// A perspective camera looking at ordinary Nutlight illustrations.
// Scene coordinates are Y up, +Z towards the default camera. Art is
// still Y down, measured in its own drawing units from its own anchor.
import * as THREE from 'three';
import { SCALE } from '../engine/gl';
import { clamp, smootherstep } from '../engine/util';
import type { Col } from './color';
import type { SqDrawOpts } from './squirrel';
import { bake, BUDGET, type Art, type Layered, type Pt } from './art';
import { Cutout, type CutoutOptions } from './cutout';
import { Cord, type CordOptions } from './cord';
import type { DrawingPlane } from './overlap';
import { Mirror, type MirrorOptions } from './mirror';
import { Attachment, Solid } from './contact';
import { Stage } from './stage';
import { Lamp, mount, type Face } from './lamp';
import type { Focus } from './camera';
import { floating } from './motion';
import { SMOOTH_GLSL } from './stage-gl';
import { breeze, Field, PAPER_STIR, stirMesh, type Wind } from './stir';
import { Edges } from './edges';
import { walkTo } from './squirrel';

export type XYZ = readonly [number, number, number];
// A tuple or an existing socket, such as a mark on a moving desk.
type Position = XYZ | THREE.Vector3;
export type View = { from: Position; at: Position; fov?: number };
function setPoint(p: THREE.Vector3, at: Position) {
  return at instanceof THREE.Vector3 ? p.copy(at) : p.set(...at);
}
export interface PlaceOptions {
  /** upright follows the yaw. camera also follows pitch (floating things).
   * fixed leaves rotation to you. ground lays the art on the XZ plane. */
  facing?: 'upright' | 'camera' | 'fixed' | 'ground';
  /** World normal for a sloping ground illustration. */
  normal?: XYZ;
  order?: number;
  /** Distant artwork beyond the floor, before its shadows and steps. */
  backdrop?: boolean;
  castShadow?: boolean;
  /** Glass, mist or a feathered light. Don't block what's behind the veil. */
  soft?: boolean;
  /** Give this copy its own colour and opacity. Geometry, texture
   * and shader stay shared. Keep the default when batching. */
  ownPaint?: boolean;
}

type Piece = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

// A sky turns with the view. One strip bends the painting around
// the eye. Only the direction of a ray matters, even in a dolly.
type Span = { arc: number; level: number; height: number; art: Pick<Art, 'w' | 'h' | 'data'>; edge: number };

function wrap(art: Art, span: Span) {
  // A layer covers its own part of the whole picture.
  const { w, h } = span.art, part = art === span.art ? [0, 0, 1, 1] : [-(art.ox ?? 0) / w, -(art.oy ?? 0) / h, art.w / w, art.h / h];
  const [px, py, pw, ph] = part as [number, number, number, number];
  const g = new THREE.PlaneGeometry(1, 1, Math.ceil(span.arc * pw * 60), 1);
  const points = g.getAttribute('position'), uv = g.getAttribute('uv');
  const edge = span.edge;
  for (let i = 0; i < points.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), a = (px + u * pw - .5) * span.arc;
    points.setXYZ(i, Math.sin(a), (span.level - py - (1 - v) * ph) * span.height, -Math.cos(a));
    const s = edge + u * (1 - 2 * edge);
    const du = (art.pad + s * art.w) / (2 * art.pad + art.w);
    const dv = (art.pad + (1 - v) * art.h) / (2 * art.pad + art.h);
    uv.setXY(i, art.u0 + du * (art.u1 - art.u0), art.v0 + dv * (art.v1 - art.v0));
  }
  stirMesh(g, art);
  return g;
}

// Reuse both a bake and a single atlas region without copying either.
// A unit of local X is one art width. Z=0 contains the art's anchor.
function planeOf(a: Art) {
  const { pad, w, h, ax, ay, u0, u1, v0, v1 } = a;
  const plane = new THREE.PlaneGeometry(1 + (2 * pad) / w, (h + 2 * pad) / w).translate(0.5 - ax, ((ay - 0.5) * h) / w, 0);
  const uv = plane.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v0 : v1);
  stirMesh(plane, a);
  return plane;
}

function paper(a: Art, soft: boolean, field: Field) {
  const m = new THREE.MeshBasicMaterial({
    map: a.tex,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: !soft,
    alphaTest: soft ? 0.002 : 0.02,
    premultipliedAlpha: true,
    toneMapped: false,
  });
  m.forceSinglePass = true;
  // Baked art contains premultiplied sRGB bytes. Unmultiply BEFORE
  // decoding (like stage-gl). Otherwise thin lines go dark in motion.
  // Keep Three's normal map and alpha test for the shadow pass.
  if (a.srcMode === 0)
    m.onBeforeCompile = (s) => {
      // Grass bends and water sparkles by reading the paint from another place (stir.ts).
      Object.assign(s.uniforms, field.uniforms);
      s.vertexShader = PAPER_STIR.vertexHead + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + PAPER_STIR.vertex);
      s.fragmentShader = PAPER_STIR.fragmentHead + SMOOTH_GLSL + s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 inkUv = stir(vMapUv);
      vec4 ink = smoothRead(texture2D(map, inkUv), map, inkUv, vStirRoom.z > 0.0 ? vStirRoom : vec4(0.0, 0.0, 1.0, 1.0), dFdx(inkUv), dFdy(inkUv), 0.0);
      vec3 dye = ink.rgb / max(ink.a, 0.001);
      if (ink.a < 0.3) {
        // Nearly clear paint: take its colour from a few texels round, as the sprites do (stage-gl.ts).
        vec4 wide = textureGrad(map, inkUv, dFdx(inkUv) * 5.0, dFdy(inkUv) * 5.0);
        dye = mix(wide.rgb / max(wide.a, 0.001), dye, smoothstep(0.1, 0.3, ink.a));
      }
      diffuseColor *= sRGBTransferEOTF(vec4(dye, ink.a));`
      );
    };
  return m;
}

// A cast shadow removes light even on darker paint. Interpolate
// between destination and destination * shadow, preserving coverage.
// Far shadows vanish into the air already painted on the floor.
function shade(m: THREE.Material) {
  if (m.blending === THREE.CustomBlending) return; // shared contacts
  m.blending = THREE.CustomBlending;
  m.premultipliedAlpha = true;
  m.blendSrc = THREE.DstColorFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneFactor;
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <fog_fragment>',
      THREE.ShaderChunk.fog_fragment.replace('fogColor', 'vec3(1.0)')
    );
  };
}

/** A rigid contact surface dressed with ordinary illustrations.
 * Its origin is the centre of the bottom. Use one per solid part
 * (e.g. a desk top and its legs, leaving room underneath). */
type Paint = THREE.MeshBasicMaterial;
export class Support extends THREE.Mesh<THREE.BoxGeometry, Paint | Paint[]> {
  private bounds = Solid.of(this);
  /** Read after placing this part. The same Solid follows any parent. */
  get solid() {
    return this.bounds.follow(this);
  }
}
export interface Faces {
  front: Art;
  side?: Art;
  top?: Art;
  back?: Art;
  bottom?: Art;
}

// Each face fills the support, ignoring the painter’s anchor. Turn
// the top of the lid away from us and keep the sides upright.
function skin(arts: Art[]) {
  const g = new THREE.BoxGeometry().translate(0, 0.5, 0);
  const uv = g.getAttribute('uv');
  arts.forEach(({ w, h, pad, u0, u1, v0, v1 }, face) => {
    const s = (u1 - u0) / (w + 2 * pad),
      t = (v1 - v0) / (h + 2 * pad);
    for (let j = 0; j < 4; j++) {
      const i = 4 * face + j;
      uv.setXY(i, uv.getX(i) ? u1 - pad * s : u0 + pad * s, uv.getY(i) ? v0 + pad * t : v1 - pad * t);
    }
  });
  return g;
}

// A pitched camera sees a tall drawing's centre nearer than a short
// one's, even if the whole tall plane is behind. Compare the two at
// the same height. Three uses the bounding sphere for both sorting
// and culling. Move only its centre along the view axis and extend
// its radius by the same amount. The mesh, sockets and depth stay put.
type Ordered = Piece & { boundingSphere?: THREE.Sphere };
/** A sheet in the picture: the depth it sorts by (`key`, more is nearer) and the one it ends up with (`z`), whether its
 * depth changes across it, and seen from the eye its plane (n·p = d), its outline and the box round that. */
type Sheet = {
  piece: Ordered; offset: number; key: number; z: number; slant: boolean; done: boolean; n: THREE.Vector3; d: number; outline: Outline; patch: Patch;
};
type Patch = [left: number, right: number, bottom: number, top: number];
/** The corners of a convex shape, x and y by turns, counterclockwise. */
type Outline = number[];
/** The part of an outline on one side of a line, where a·x + b·y >= c. */
function partOf(o: Outline, a: number, b: number, c: number) {
  const part: Outline = [];
  for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) {
    const x = o[i]!, y = o[i + 1]!, u = o[j]!, v = o[j + 1]!, now = a * x + b * y - c, was = a * u + b * v - c;
    if (now < 0 !== was < 0) part.push(u + ((x - u) * was) / (was - now), v + ((y - v) * was) / (was - now));
    if (now >= 0) part.push(x, y);
  }
  return part;
}
/** A point inside what two outlines share, if they share anything. */
function shared(o: Outline, q: Outline) {
  for (let i = 0, j = q.length - 2; i < q.length && o.length; j = i, i += 2) {
    const a = q[j + 1]! - q[i + 1]!, b = q[i]! - q[j]!;
    o = partOf(o, a, b, a * q[j]! + b * q[j + 1]!);
  }
  if (o.length < 6) return;
  let x = 0, y = 0;
  for (let i = 0; i < o.length; i += 2) { x += o[i]!; y += o[i + 1]!; }
  return [(2 * x) / o.length, (2 * y) / o.length] as const;
}
function holds(o: Outline, x: number, y: number) {
  for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2)
    if ((o[i]! - o[j]!) * (y - o[j + 1]!) < (o[i + 1]! - o[j + 1]!) * (x - o[j]!)) return false;
  return true;
}
const STEP = 1e-7;
class PaperOrder {
  // Sort keys for ink in the same plane should tie. A different
  // offset or scale can leave a few bits after a transform and reverse
  // the mix. Favour later drawings within rounding error, just as
  // Three does on an exact tie. Move only the sorting sphere.
  private origin = 0;
  private unit = 0;
  private height = 0;
  private z = new THREE.Vector3();
  private axis = new THREE.Vector3();
  private transpose = new THREE.Matrix3();
  private seen = new THREE.Matrix4();
  private moved = new Map<THREE.Mesh, number>();
  private correction(piece: THREE.Mesh, x: number, y: number, z: number) {
    if (piece.geometry.type !== 'PlaneGeometry') return 0;
    const tie = (piece.id - this.origin) * this.unit;
    const e = piece.matrixWorld.elements;
    const ny = e[2] * e[4] - e[0] * e[6];
    const nx = e[1] * e[6] - e[2] * e[5],
      nz = e[0] * e[5] - e[1] * e[4];
    const lateral = nx * nx + nz * nz;
    // A pan can put the side of a window ahead of the trim even
    // though the two planes never cross. For pieces mounted on one
    // group compare the projections of its pivot on their planes.
    // Using one ray for the whole world misorders distant scenery.
    if (piece.parent && 'isGroup' in piece.parent) {
      const m = piece.parent.matrixWorld.elements;
      const dx = m[12] - x, dy = m[13] - y, dz = m[14] - z;
      const norm = lateral + ny * ny;
      if (!norm) return 0;
      const d = (dx * nx + dy * ny + dz * nz) / norm;
      return (dx - d * nx) * this.z.x + (dy - d * ny) * this.z.y + (dz - d * nz) * this.z.z + tie;
    }
    if (!ny) return (this.height - y) * this.z.y + tie;
    // Intersect the sloping sheet with the same horizontal plane.
    // Fade this correction toward zero as a sheet lies flat.
    const tilt = this.z.y * lateral - ny * (this.z.x * nx + this.z.z * nz);
    return ((this.height - y) * tilt) / Math.max(lateral, 0.25 * ny * ny) + tie;
  }
  set(eye: THREE.PerspectiveCamera, height: number, singles: Set<Ordered>) {
    const m = eye.matrixWorld.elements;
    this.origin = eye.id;
    this.unit = 16 * Number.EPSILON * Math.max(eye.far, Math.abs(m[12]), Math.abs(m[13]), Math.abs(m[14]));
    this.height = height;
    this.z.setFromMatrixColumn(eye.matrixWorld, 2);
    this.moved.clear();
    const sheets: Sheet[] = [], { x: zx, z: zz } = this.z;
    for (const piece of singles) {
      let p: THREE.Object3D | null = piece;
      while (p && p.visible) p = p.parent;
      if (p) continue;
      if (!piece.geometry.boundingSphere) piece.geometry.computeBoundingSphere();
      const box = (piece.boundingSphere ??= new THREE.Sphere()).copy(piece.geometry.boundingSphere!);
      piece.updateWorldMatrix(true, false);
      const { x, y, z } = this.axis.copy(box.center).applyMatrix4(piece.matrixWorld);
      const offset = this.correction(piece, x, y, z), key = this.axis.dot(this.z) + offset;
      const w = piece.matrixWorld.elements, turn = Math.abs(w[0] * zx + w[2] * zz) + Math.abs(w[4] * zx + w[6] * zz);
      const slant = turn > 1e-6 * (Math.hypot(w[0], w[1], w[2]) + Math.hypot(w[4], w[5], w[6]));
      sheets.push({ piece, offset, key, z: key, slant, done: false, n: new THREE.Vector3(), d: 0, outline: [], patch: [0, 0, 0, 0] });
    }
    if (sheets.some((s) => s.slant)) this.settle(eye, sheets);
    for (const { piece, offset } of sheets) {
      if (!offset) continue;
      const box = piece.boundingSphere!, c = box.center;
      this.axis.copy(this.z).applyMatrix3(this.transpose.setFromMatrix4(piece.matrixWorld).transpose());
      const length = this.axis.lengthSq();
      if (length > 1e-16) {
        c.addScaledVector(this.axis, offset / length);
        box.radius += Math.abs(offset) / Math.sqrt(length);
      }
    }
  }
  // A sheet at an angle to the view has no one depth. By their middles a ladder can come out farther than the long shelf
  // it leans on, and then it is drawn first: its soft edges keep the colour of the wall behind both, and the shelf is
  // missing there. So where two sheets share a patch of the picture, a ray through the inside of the patch tells which is
  // in front. One that sorts out of turn moves: a sheet at an angle to just behind what stands in front of it, then
  // any other to just past what stands behind it.
  private settle(eye: THREE.PerspectiveCamera, sheets: Sheet[]) {
    const p = eye.projectionMatrix.elements, list: Sheet[] = [];
    const left = (p[8] - 1) / p[0], right = (p[8] + 1) / p[0], bottom = (p[9] - 1) / p[5], top = (p[9] + 1) / p[5];
    for (const s of sheets) {
      const { geometry, matrixWorld } = s.piece, m = this.seen.multiplyMatrices(eye.matrixWorldInverse, matrixWorld).elements;
      s.n.set(m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]);
      s.d = s.n.x * m[12] + s.n.y * m[13] + s.n.z * m[14];
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      // (what reaches past the eye is cut off just ahead of it)
      let o: Outline = [min.x, min.y, max.x, min.y, max.x, max.y, min.x, max.y];
      if (o.some((_, i) => !(i % 2) && -(m[2] * o[i]! + m[6] * o[i + 1]! + m[14]) < eye.near)) o = partOf(o, -m[2], -m[6], eye.near + m[14]);
      for (let i = 0; i < o.length; i += 2) {
        const x = o[i]!, y = o[i + 1]!, depth = -(m[2] * x + m[6] * y + m[14]);
        o[i] = (m[0] * x + m[4] * y + m[12]) / depth; o[i + 1] = (m[1] * x + m[5] * y + m[13]) / depth;
      }
      if (s.d > 0) for (let i = 0, j = o.length - 2; i < j; i += 2, j -= 2) [o[i], o[i + 1], o[j], o[j + 1]] = [o[j]!, o[j + 1]!, o[i]!, o[i + 1]!];
      const box = (): Patch => {
        let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
        for (let i = 0; i < o.length; i += 2) { l = Math.min(l, o[i]!); r = Math.max(r, o[i]!); b = Math.min(b, o[i + 1]!); t = Math.max(t, o[i + 1]!); }
        return [l, r, b, t];
      };
      let [l, r, b, t] = box();
      if (l < left || r > right || b < bottom || t > top) {
        o = partOf(partOf(partOf(partOf(o, 1, 0, left), -1, 0, -right), 0, 1, bottom), 0, -1, -top);
        [l, r, b, t] = box();
      }
      s.outline = o;
      s.patch = [Math.max(l, left), Math.min(r, right), Math.max(b, bottom), Math.min(t, top)];
      if (s.patch[0] < s.patch[1] && s.patch[2] < s.patch[3]) list.push(s);
    }
    list.sort((a, b) => a.key - b.key);
    // Each of 32 columns of the picture has a list of its own, so that a narrow sheet asks only those around it.
    const columns: Sheet[][] = Array.from({ length: 32 }, () => []), column = (x: number) => Math.min(31, Math.floor(32 * (x - left) / (right - left)));
    for (const s of list) for (let i = column(s.patch[0]); i <= column(s.patch[1]); i++) columns[i]!.push(s);
    const around = ({ patch: [l, r] }: Sheet) => column(r) - column(l) > 3 ? list : columns.slice(column(l), column(r) + 1).flat();
    const behind = (a: Sheet, b: Sheet) => {
      if (a === b || a.piece.renderOrder !== b.piece.renderOrder) return false;
      const l = Math.max(a.patch[0], b.patch[0]), r = Math.min(a.patch[1], b.patch[1]);
      const d = Math.max(a.patch[2], b.patch[2]), u = Math.min(a.patch[3], b.patch[3]);
      if (l >= r || d >= u) return false;
      if (a.slant || b.slant) {
        // (the middle of what their boxes share is a point of both, mostly)
        let x = (l + r) / 2, y = (d + u) / 2;
        if (!holds(a.outline, x, y) || !holds(b.outline, x, y)) {
          const at = shared(a.outline, b.outline);
          if (!at) return false;
          [x, y] = at;
        }
        const far = a.d / (a.n.x * x + a.n.y * y - a.n.z), near = b.d / (b.n.x * x + b.n.y * y - b.n.z);
        // In one plane the later drawing lies on top.
        if (far > 0 && near > 0) return Math.abs(far - near) > 1e-9 * far ? far > near : a.piece.id < b.piece.id;
      }
      return a.key < b.key;
    };
    for (const s of list) if (s.slant) for (const o of around(s)) if (!o.slant && o.key <= s.z && behind(s, o)) s.z = o.key - STEP;
    const settled = (s: Sheet) => {
      if (s.done) return s.z;
      s.done = true;
      for (const o of around(s)) if (behind(o, s) && settled(o) >= s.z) s.z = o.z + STEP;
      return s.z;
    };
    list.forEach(settled);
    for (const s of list) if (s.z !== s.key) {
      this.moved.set(s.piece, s.z - s.key);
      s.offset += s.z - s.key;
    }
  }
  at(piece: THREE.Mesh, sphere: THREE.Sphere) {
    piece.updateWorldMatrix(true, false);
    sphere.copy(piece.geometry.boundingSphere!).applyMatrix4(piece.matrixWorld);
    const offset = this.correction(piece, sphere.center.x, sphere.center.y, sphere.center.z) + (this.moved.get(piece) ?? 0);
    sphere.center.addScaledVector(this.z, offset);
    sphere.radius += Math.abs(offset);
    return sphere.center.dot(this.z);
  }
}

// The originals keep their parents, sockets and visibility. Draw each
// sheet in depth order. If a character walks through the group, a
// single sort key would put every soft leaf edge over (or behind)
// them. Split at the current camera depth of each such drawing.
type Copy = { piece: Piece; z: number; band: number; slot: number };
class PaperBatch {
  readonly bands: { mesh: THREE.InstancedMesh | THREE.BatchedMesh; active: Copy[] }[] = [];
  private list: Copy[];
  private relative = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  private cuts: { mesh: THREE.Mesh; z: number }[];
  constructor(pieces: readonly Piece[], through: readonly (Cutout | THREE.Mesh)[], eye: THREE.Camera) {
    const first = pieces[0];
    if (
      !first ||
      !first.material.depthWrite ||
      new Set(pieces).size !== pieces.length ||
      pieces.some(
        (p) =>
          p.layers.mask !== 1 ||
          p.material !== first.material ||
          p.renderOrder !== first.renderOrder ||
          p.castShadow !== first.castShadow
      )
    )
      throw Error('Batch distinct solid drawings on one texture with the same order and shadow settings');
    this.cuts = through.map((p) => ({ mesh: p instanceof Cutout ? p.mesh : p, z: 0 }));
    if (new Set(this.cuts.map((p) => p.mesh)).size !== this.cuts.length) throw Error('List each visitor just once');
    for (const { mesh } of this.cuts) {
      if (mesh.renderOrder !== first.renderOrder || mesh.layers.mask !== 1 || pieces.includes(mesh as Piece))
        throw Error('Give the group and each separate visitor the same draw order');
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    }
    const shapes = new Set(pieces.map((p) => p.geometry));
    this.list = [...pieces].sort((a, b) => a.id - b.id).map((piece) => ({ piece, z: 0, band: -1, slot: 0 }));
    for (let i = 0; i <= through.length; i++) {
      let mesh: THREE.InstancedMesh | THREE.BatchedMesh;
      if (shapes.size === 1) {
        mesh = new THREE.InstancedMesh(first.geometry, first.material, pieces.length);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      } else {
        // Each cell has its own quad, pivot and UVs. Reserve once so
        // an entire flock can pass the same subject without reallocating.
        const sheet = new THREE.BatchedMesh(pieces.length, 4 * shapes.size, 6 * shapes.size, first.material);
        const ids = new Map([...shapes].map((g) => [g, sheet.addGeometry(g)]));
        for (const item of this.list) {
          item.slot = sheet.addInstance(ids.get(item.piece.geometry)!);
          sheet.setVisibleAt(item.slot, false);
        }
        // All slots are allocated in list order at setup. Three's
        // sort callback exposes the instance index on each draw.
        sheet.setCustomSort((draws, camera) => {
          if (camera !== eye) {
            // Keep the shadow map's own front-to-back order.
            draws.sort((a, b) => a.z - b.z);
            return;
          }
          for (const d of draws) {
            const slot = (d as typeof d & { index?: number }).index;
            if (slot !== undefined) d.z = -this.list[slot]!.z;
          }
          draws.sort((a, b) => b.z - a.z);
        });
        mesh = sheet;
      }
      // Each local matrix takes the drawing into camera space, like
      // Three's single draw. Compose in double precision before the
      // instance buffer rounds to floats. The batch itself takes it
      // back into the world for culling, picking and cast shadows.
      mesh.matrixWorldAutoUpdate = false;
      mesh.boundingSphere = new THREE.Sphere();
      mesh.renderOrder = first.renderOrder;
      mesh.castShadow = first.castShadow;
      this.bands.push({ mesh, active: [] });
    }
    for (const g of shapes) if (!g.boundingSphere) g.computeBoundingSphere();
    for (const p of pieces) p.layers.disableAll();
  }
  update(world: THREE.Scene, order: PaperOrder, eye: THREE.Camera) {
    for (const { mesh, active } of this.bands) {
      mesh.matrixWorld.copy(eye.matrixWorld);
      mesh.boundingSphere!.makeEmpty();
      active.length = 0;
    }
    for (const cut of this.cuts) cut.z = order.at(cut.mesh, this.sphere);
    if (this.cuts.length > 1) this.cuts.sort((a, b) => a.z - b.z);
    for (const item of this.list) {
      const { piece, slot } = item;
      let p: THREE.Object3D | null = piece;
      while (p && p.visible && p !== world) p = p.parent;
      let i = -1;
      if (p === world) {
        item.z = order.at(piece, this.sphere);
        i = 0;
        while (i < this.cuts.length && item.z > this.cuts[i]!.z) i++;
      }
      if (i !== item.band) {
        const old = this.bands[item.band]?.mesh;
        if (old instanceof THREE.BatchedMesh) old.setVisibleAt(slot, false);
        item.band = i;
      }
      if (i < 0) continue;
      const { mesh, active } = this.bands[i]!;
      mesh.boundingSphere!.union(this.sphere);
      if (mesh instanceof THREE.BatchedMesh) {
        mesh.setVisibleAt(slot, true);
        mesh.setMatrixAt(slot, this.relative.multiplyMatrices(eye.matrixWorldInverse, piece.matrixWorld));
      } else active.push(item);
    }
    for (const { mesh, active } of this.bands) {
      mesh.visible = !mesh.boundingSphere!.isEmpty();
      if (!mesh.visible) continue;
      mesh.boundingSphere!.applyMatrix4(eye.matrixWorldInverse);
      if (mesh instanceof THREE.BatchedMesh) continue;
      mesh.count = active.length;
      active.sort((a, b) => a.z - b.z || a.piece.id - b.piece.id);
      for (let i = 0; i < mesh.count; i++)
        mesh.setMatrixAt(i, this.relative.multiplyMatrices(eye.matrixWorldInverse, active[i]!.piece.matrixWorld));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

// Opaque steps or shelves can share a draw even as they move.
// Keep their original transforms for sockets, children and Solid.
// The shadow pass compares depth for equality so it needs the same
// instance transforms as the colour pass, down to rounding.
type Shade = THREE.Mesh<THREE.BoxGeometry, THREE.ShadowMaterial>;
class SupportBatch {
  private paint: THREE.InstancedMesh;
  private shadow?: THREE.InstancedMesh;
  private catches = new Set<Support>();
  private items: Support[];
  private relative = new THREE.Matrix4();
  constructor(items: readonly Support[], world: THREE.Scene) {
    const base = items[0]!;
    if (
      new Set(items).size !== items.length ||
      items.some(p => p.layers.mask !== 1 || p.geometry !== base.geometry || p.material !== base.material ||
        p.renderOrder !== base.renderOrder || p.castShadow !== base.castShadow)
    ) throw Error('Batch distinct supports with the same faces, order and shadow settings');
    this.items = [...items];
    this.paint = new THREE.InstancedMesh(base.geometry, base.material, items.length);
    this.paint.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Match the camera-relative matrices of the illustrated batches.
    this.paint.matrixWorldAutoUpdate = false;
    this.paint.renderOrder = base.renderOrder;
    this.paint.castShadow = base.castShadow;
    world.add(this.paint);
    for (const p of items) p.layers.disableAll();
  }
  receive(world: THREE.Scene, ink: THREE.ShadowMaterial, covers: Map<Support, Shade | null>) {
    for (const p of this.items) {
      if (!covers.has(p)) continue;
      // shadows() may have already made the individual receiver.
      covers.get(p)?.removeFromParent();
      covers.delete(p);
      this.catches.add(p);
    }
    if (!this.catches.size) return;
    this.shadow = new THREE.InstancedMesh(this.paint.geometry, ink, this.catches.size);
    this.shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadow.matrixWorldAutoUpdate = false;
    this.shadow.receiveShadow = true;
    this.shadow.renderOrder = -15;
    world.add(this.shadow);
  }
  update(world: THREE.Scene, eye: THREE.Camera) {
    const { paint, shadow } = this;
    paint.matrixWorld.copy(eye.matrixWorld);
    if (shadow) shadow.matrixWorld.copy(eye.matrixWorld);
    paint.count = 0;
    if (shadow) shadow.count = 0;
    for (const p of this.items) {
      let root: THREE.Object3D | null = p;
      while (root && root.visible && root !== world) root = root.parent;
      if (root !== world) continue;
      p.updateWorldMatrix(true, false);
      if (p.matrixWorld.determinant() < 0) throw Error('Use positive scale for batched supports');
      this.relative.multiplyMatrices(eye.matrixWorldInverse, p.matrixWorld);
      paint.setMatrixAt(paint.count++, this.relative);
      if (shadow && this.catches.has(p)) shadow.setMatrixAt(shadow.count++, this.relative);
    }
    this.refresh(paint);
    if (shadow) this.refresh(shadow);
  }
  private refresh(mesh: THREE.InstancedMesh) {
    mesh.visible = !!mesh.count;
    if (!mesh.visible) return;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  dispose() {
    this.paint.dispose();
    this.shadow?.dispose();
  }
}

export class DepthStage extends Stage {
  private readonly field = new Field();
  private blowing: { t: number; wind: Wind } | null = null;
  private lull?: Wind;
  /** As on a Stage: everything placed that was baked with `flex` bends to the wind and the sun's path sparkles. A gust
   * crosses the ground at a slant. For a flag or a mill read your breeze() at x − z/2. Give it the span of ground in the
   * shot (default 12). */
  override stir(t: number | null, wind?: Wind) {
    this.blowing = t === null ? null : { t, wind: wind ?? (this.lull ??= breeze({ span: 12 })) };
    return this;
  }
  private supportGroups: SupportBatch[] = [];
  private batches: PaperBatch[] = [];
  private singles = new Set<Ordered>();
  private paperOrder = new PaperOrder();
  private sightHeight = 0;
  /** Submit copies of one drawing or sheet together, e.g. a flock in
   * front of hills and behind a window. List any individual visitors
   * who pass through the group. Each costs one extra batch. Use
   * place alone for glass. A set of supports with the same faces
   * needs no visitors. Call once. */
  batch(pieces: readonly Piece[], through?: readonly (Cutout | THREE.Mesh)[]): void;
  batch(pieces: readonly Support[]): void;
  batch(pieces: readonly (Piece | Support)[], through: readonly (Cutout | THREE.Mesh)[] = []) {
    if (pieces.length && pieces.every((p): p is Support => p instanceof Support)) {
      if (through.length || pieces.some(p => !this.stock.some(s => s.geometry === p.geometry)))
        throw Error('Batch supports from this stage without visitors');
      const group = new SupportBatch(pieces, this.world);
      this.supportGroups.push(group);
      if (this.shadeInk) group.receive(this.world, this.shadeInk, this.receivers);
      return;
    }
    if (!pieces.every((p): p is Piece => !(p instanceof Support))) throw Error('Keep supports in their own group');
    for (const p of pieces) if (!this.placedArt.has(p.geometry)) throw Error('Batch art from place() on this stage');
    const batch = new PaperBatch(pieces, through, this.eye);
    this.batches.push(batch);
    for (const piece of pieces) this.singles.delete(piece);
    for (const { mesh } of batch.bands) this.world.add(mesh);
  }
  private stock: { arts: Art[]; geometry: THREE.BoxGeometry; paint: Paint | Paint[] }[] = [];
  // What ends at a hard edge, or stands on something that cuts it off (smooth).
  private solids: Support[] = [];
  private floors: Piece[] = [];
  private standing = new Set<Piece>();
  private edges = new Edges();
  readonly world = new THREE.Scene();
  readonly eye = new THREE.PerspectiveCamera(34, this.ctx.W / this.ctx.H, 0.03, 300);
  private mirrors: Mirror[] = [];
  private cords: Cord[] = [];
  private skies = new Map<Piece, Span>();
  private baked = new WeakSet<THREE.Material>();
  private upright: THREE.Object3D[] = [];
  private facing: THREE.Object3D[] = [];
  private pieces = new Map<Art, THREE.PlaneGeometry>();
  private paints = new Map<THREE.Texture, Map<number, THREE.MeshBasicMaterial>>();
  private cards: Cutout[] = [];
  private placedArt = new WeakMap<THREE.BufferGeometry, Art>();
  private parentQ = new THREE.Quaternion();
  private upDir = new THREE.Vector3();
  private softSpot?: Art;
  private individual: Paint[] = [];
  private footprints: {
    piece: Piece;
    owner: THREE.Object3D;
    width: number;
    depth: number;
    card?: Cutout;
    normal?: THREE.Vector3;
    mark?: Cutout['soles'][0];
  }[] = [];
  private light?: THREE.DirectionalLight;
  private receiver?: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private receivers = new Map<Support, Shade | null>();
  private shadeInk?: THREE.ShadowMaterial;
  private normalQ = new THREE.Quaternion();
  private vertical = new THREE.Vector3(0, 1, 0);
  private lookDir = new THREE.Vector3();
  private aim = new THREE.Vector3();

  // Keep the width along +X on level ground and use the same
  // tangent plane for the artwork and its cast shadows.
  private level(obj: THREE.Object3D, normal?: XYZ) {
    obj.rotation.x = -Math.PI / 2;
    if (!normal) return;
    this.upDir.set(...normal);
    if (!this.upDir.lengthSq()) throw Error('Give the ground an upward normal');
    obj.quaternion.premultiply(this.normalQ.setFromUnitVectors(this.vertical, this.upDir.normalize()));
  }
  private add(piece: Piece, at: Position, o: PlaceOptions) {
    const face = o.facing ?? 'upright';
    if (face === 'ground') this.level(piece, o.normal);
    else if (face === 'camera') this.facing.push(piece);
    else if (face === 'upright') this.upright.push(piece);
    setPoint(piece.position, at);
    piece.renderOrder = o.order ?? (o.backdrop ? -30 : face === 'ground' ? -20 : 0);
    piece.castShadow = o.castShadow ?? (face !== 'ground' && !o.soft && !o.backdrop);
    this.world.add(piece);
    if (face === 'ground') { if (piece.material.depthWrite) this.floors.push(piece); }
    else if (!o.backdrop) { this.singles.add(piece); this.standing.add(piece); }
    return piece;
  }
  /** Wrap a distant painting around the camera. Give its horizontal
   * angle in degrees. level is the fraction down the art at eye
   * height. The shot looks at its centre at yaw (radians). */
  panorama(art: Art | Layered, degrees = 160, { level = .5, yaw = 0 } = {}): Piece {
    if (!(degrees > 0 && degrees <= 360 && level >= 0 && level <= 1 && Number.isFinite(yaw)))
      throw Error('Wrap at most 360 degrees. Put eye level between 0 and 1');
    const arc = degrees * Math.PI / 180;
    // Keep the seam in ink. Even one clear texel can leave a bright
    // line as a full circle shrinks on screen.
    const many = 'layers' in art;
    if (many && degrees >= 360) throw Error('Wrap a picture in layers less than all the way round');
    const edge = many || degrees < 360 || (!art.pad && !art.u0 && art.u1 >= 1)
      ? 0 : Math.min(.015, Math.max(1 / 640, 1.5 / art.w));
    const span: Span = { arc, level, height: arc * art.h / art.w, edge, art };
    if (many) {
      // The front layer carries the rest, so it is the one to turn or hide.
      const [front, ...rest] = [...art.layers].reverse().map((a, i) => this.skyStrip(a, span, -31 - .1 * i));
      front!.add(...rest);
      front!.position.copy(this.eye.position);
      front!.rotation.y = yaw;
      this.skies.set(front!, span);
      this.world.add(front!);
      return front!;
    }
    const piece = this.skyStrip(art, span, -31);
    piece.position.copy(this.eye.position);
    piece.rotation.y = yaw;
    this.skies.set(piece, span);
    this.world.add(piece);
    return piece;
  }
  private skyStrip(art: Art, span: Span, order: number): Piece {
    const paint = paper(art, true, this.field), before = paint.onBeforeCompile;
    paint.fog = false;
    // Draw at the far plane behind opaque scenery, even through
    // a steep tilt. Preserve the ordinary sRGB decode for bakes.
    paint.onBeforeCompile = (s, r) => {
      before.call(paint, s, r);
      const project = '#include <project_vertex>';
      s.vertexShader = s.vertexShader.replace(project, project + '\n gl_Position.z = gl_Position.w;');
    };
    paint.customProgramCacheKey = () => 'panorama' + art.srcMode;
    const piece = new THREE.Mesh(wrap(art, span), paint);
    piece.renderOrder = order;
    return piece;
  }

  private lamps: Lamp[] = [];
  /** Local light for nearby surfaces and any number of drawings.
   * Reach and pool radii use world units. Call once in setup. */
  lamp(color: Col, reach: number) {
    const lamp = new Lamp(color, reach);
    this.lamps.push(lamp);
    return lamp;
  }

  /** Aim one distant light at a detail in a panorama. The mark is
   * in art units from the top left. paintValley returns it. Set the
   * sky's yaw before this call. Use direction for cast shadows. */
  sunlight(sky: Piece, { at, color = this.look.hex.key }: { at?: Pt; color?: Col } = {}) {
    const span = this.skies.get(sky);
    if (!span) throw Error('Choose a panorama from this stage');
    const { art, height, level, edge } = span;
    const [x, y] = at ?? [art.data?.x, art.data?.y];
    if (!(Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= art.w && y <= art.h))
      throw Error('Locate the light on the sky painting');
    // Interpolate the actual strip between vertices, including the
    // inset at a wrapped seam. Translation has no effect at infinity.
    const pos = sky.geometry.getAttribute('position'), last = pos.count / 2 - 1;
    const u = clamp((x / art.w - edge) / (1 - 2 * edge)) * last;
    const i = Math.min(last - 1, Math.floor(u)), f = u - i;
    sky.updateWorldMatrix(true, false);
    const ray = new THREE.Vector3(
      pos.getX(i) * (1 - f) + pos.getX(i + 1) * f, (level - y / art.h) * height,
      pos.getZ(i) * (1 - f) + pos.getZ(i + 1) * f
    ).transformDirection(sky.matrixWorld);
    const direction: XYZ = [ray.x, ray.y, ray.z];
    // The view ray parallel to the light meets each drawing at a
    // different point. Fade out before it becomes parallel to the
    // sheet or passes round to the camera side.
    const on = (card: Cutout, strength = 1): Pick<SqDrawOpts, 'tint' | 'light' | 'sources'> => {
      if (!(strength >= 0 && strength <= 1)) throw Error('Set sunlight between 0 and 1');
      card.mesh.updateWorldMatrix(true, false);
      const inv = this.frame.copy(card.mesh.matrixWorld).invert();
      const d = this.lookDir.copy(ray).transformDirection(inv);
      const eye = this.upDir.copy(this.eye.position).applyMatrix4(inv);
      const k = strength * smootherstep(0, .28, -Math.sign(eye.z) * d.z);
      if (!k) return {};
      eye.addScaledVector(d, -eye.z / d.z);
      return {
        tint: [1 - .352 * k, 1 - .32 * k, 1 - .413 * k],
        light: { rim: 1 - .42 * k },
        sources: [{ x: eye.x, y: -eye.y, r: 2940, near: .87, width: 7.7, wash: .51 * k, rim: 3.6 * k, backlight: true, color }],
      };
    };
    return { direction, on };
  }

  /** Paint a horizontal stroke once. Move its two ends in XYZ.
   * Width is the full height of the drawing in scene units. */
  cord(art: Art, width: number, from: Position, to: Position, o: CordOptions = {}) {
    const cord = new Cord(art, this.paintOf(art, !!o.soft), width, o);
    setPoint(cord.from, from);
    setPoint(cord.to, to);
    this.cords.push(cord);
    this.world.add(cord.mesh);
    return cord;
  }
  /** Static or moving Art. Repeating an Art shares its geometry, paint
   * and texture. Width excludes transparent padding, includes the drawing. */
  place(art: Art | Layered, width: number, at: Position, o: PlaceOptions = {}): Piece {
    if ('layers' in art) {
      // The front layer carries the rest. Move, turn or hide that one, and measure on it as on one painting.
      const n = art.layers.length - 1, front = art.layers[n]!, piece = this.place(front, width, at, o);
      this.placedArt.set(piece.geometry, { ...front, w: art.w, h: art.h, ax: .5, ay: .5 });
      for (let i = 0; i < n; i++) {
        const a = art.layers[i]!;
        const back = this.place(a, a.w / art.w, [0, 0, 0], { ...o, facing: 'fixed', soft: true, castShadow: false, order: piece.renderOrder - .1 * (n - i) });
        this.singles.delete(back);
        this.standing.delete(back);
        piece.add(back);
      }
      return piece;
    }
    let g = this.pieces.get(art);
    if (!(width > 0)) throw Error('Place art at a positive width');
    if (!g) {
      this.pieces.set(art, (g = planeOf(art)));
      this.placedArt.set(g, art);
    }
    const piece = this.add(new THREE.Mesh(g, this.paintOf(art, !!o.soft, false, !!o.backdrop)), at, o);
    piece.scale.setScalar(width);
    if (o.ownPaint) {
      const paint = piece.material;
      piece.material = paint.clone();
      // Three's clone copies the image and parameters, not the
      // decoding hook. Reflections also need to know the format.
      piece.material.onBeforeCompile = paint.onBeforeCompile;
      if (this.baked.has(paint)) this.baked.add(piece.material);
      this.individual.push(piece.material);
    }
    return piece;
  }
  private paintOf(art: Art, soft: boolean, solid = false, backdrop = false) {
    let group = this.paints.get(art.tex);
    if (!group) this.paints.set(art.tex, (group = new Map()));
    // A solid floor can hide the lower edges of distant art. A
    // translucent wash leaves the depth buffer to what's behind it.
    const key = art.srcMode + (solid ? 4 : soft ? 2 : 0) + (backdrop ? 8 : 0);
    let m = group.get(key);
    if (!m) {
      m = paper(art, soft, this.field);
      m.fog = !backdrop;
      if (art.srcMode === 0) this.baked.add(m);
      if (solid) {
        // All faces are covered. Cull the inside of the support and
        // write just the nearest face before any blended illustration.
        m.side = THREE.FrontSide;
        m.transparent = false;
      }
      group.set(key, m);
    }
    return m;
  }

  /** Paint a simple solid surface for a physical interaction. Fill
   * the art to its edges. Faces on one atlas use one draw call. */
  support(size: XYZ, at: Position, { front, side = front, top = side, back = front, bottom = top }: Faces) {
    if (!(Math.min(...size) > 0)) throw Error('Give positive width, height and depth');
    const arts = [side, side, top, bottom, front, back];
    let stock = this.stock.find((s) => s.arts.every((a, i) => a === arts[i]));
    if (!stock) {
      const mats = arts.map((a) => this.paintOf(a, false, true));
      const paint = mats.every((m) => m === mats[0]) ? mats[0]! : mats;
      this.stock.push((stock = { arts, geometry: skin(arts), paint }));
    }
    const piece = new Support(stock.geometry, stock.paint);
    setPoint(piece.position, at);
    piece.scale.set(...size);
    piece.castShadow = true;
    this.world.add(piece);
    this.solids.push(piece);
    return piece;
  }
  /** A live drawing over one solid face. Use a small canvas for a
   * button, screen or gauge and leave the rest of the box baked.
   * Its origin is the top left. Its axes match the face painter's,
   * even as a lid travels or the whole box turns under the camera. */
  decal(
    owner: Support,
    face: Face,
    [w, h]: Pt,
    { res = 1, order = 0 }: { res?: number; order?: number } = {}
  ) {
    const card = this.drawing(1, [0, 0, 0], {
      size: [w, h],
      origin: [0, 0],
      res,
      order,
      facing: 'fixed',
      castShadow: false,
      occlude: false,
    });
    const m = card.mesh;
    mount(owner, face, m);
    m.position.add(this.upDir.set(-0.5, 0.5, 0).applyQuaternion(m.quaternion));
    m.scale.set(1 / w, 1 / h, 1);
    return card;
  }

  /** Reflect a cutout, illustration or support on a rectangular,
   * painted floor. The reflected image follows both transforms.
   * Use on gloss, water or glass, optionally animate its opacity. */
  mirror(actor: Piece | Cutout | Support, floor: Piece, options: MirrorOptions = {}) {
    const art = this.placedArt.get(floor.geometry);
    if (!art) throw Error('Place a rectangular floor on this stage before adding reflections');
    const mirror = new Mirror(actor, floor, art, this.baked, options);
    this.mirrors.push(mirror);
    this.world.add(mirror.mesh);
    return mirror;
  }
  /** A named detail on placed art, in world coordinates. Give the
   * offset from its anchor in drawing units. E.g. a door handle or
   * a perch on a moving branch. Call after view and moving the art. */
  socket(piece: Piece, [dx, dy]: Pt, out = new THREE.Vector3()) {
    const w = this.widthOf(piece);
    return piece.localToWorld(out.set(dx / w, -dy / w, 0));
  }

  /** For overlaps and Solid.crossings on baked art. Draw the
   * guides in socket coordinates. The plane tracks the mesh even
   * in a batch or a moving parent. No extra geometry or texture. */
  plane(piece: Piece): DrawingPlane {
    return { mesh: piece, units: this.widthOf(piece) };
  }

  private pose = new THREE.Matrix4();
  private frame = new THREE.Matrix4();
  private widthOf(piece: Piece) {
    const width = this.placedArt.get(piece.geometry)?.w;
    if (!width) throw Error('Use art from this stage’s place()');
    return width;
  }

  private limits(back: Piece | Cutout) {
    const g = (back instanceof Cutout ? back.mesh : back).geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    // A placed drawing's transparent texture padding can't cover sky.
    const art = this.placedArt.get(g);
    if (!art && !(back instanceof Cutout)) throw Error('Use a placed drawing or a cutout');
    const l = art ? art.ax : -min.x,
      r = art ? 1 - art.ax : max.x;
    const b = art ? ((1 - art.ay) * art.h) / art.w : -min.y,
      t = art ? (art.ay * art.h) / art.w : max.y;
    return { l, r, b, t };
  }
  private frustum?: THREE.Frustum;

  /** Rehearsal for artwork with an open side such as an overhanging
   * branch. Report any requested border that comes into frame. This
   * tests the whole edge, including when both ends are off screen. */
  exposedEdges(back: Piece | Cutout, ...edges: ('left' | 'right' | 'top' | 'bottom')[]) {
    const { l, r, b, t } = this.limits(back);
    const piece = back instanceof Cutout ? back.mesh : back;
    piece.updateWorldMatrix(true, false);
    const camera = this.frame.multiplyMatrices(this.eye.projectionMatrix, this.eye.matrixWorldInverse);
    const frustum = (this.frustum ??= new THREE.Frustum()).setFromProjectionMatrix(camera.multiply(piece.matrixWorld));
    if (!edges.length) edges.push('left', 'right', 'top', 'bottom');
    return edges.filter((edge) => {
      // Clip the segment in drawing coordinates against the six
      // sides of the camera volume. This also handles the near plane.
      const x = edge === 'right' ? r : -l,
        y = edge === 'top' ? t : -b;
      const dx = edge === 'top' || edge === 'bottom' ? l + r : 0;
      const dy = dx ? 0 : b + t;
      let start = 0,
        end = 1;
      for (const { normal, constant } of frustum.planes) {
        const d = x * normal.x + y * normal.y + constant;
        const slope = dx * normal.x + dy * normal.y;
        if (slope > 0) start = Math.max(start, -d / slope);
        else if (slope < 0) end = Math.min(end, -d / slope);
        else if (d < 0) return false;
        if (start > end) return false;
      }
      return true;
    });
  }

  /** Rehearsal. How much to enlarge the painted rectangle around
   * its anchor to fill a region of the picture. A result above 1
   * exposes an edge. Infinity means no enlargement can cover it.
   * Test after view(), taking the maximum over the entire move. */
  coverScale(
    back: Piece | Cutout,
    [x, y, w, h]: readonly [number, number, number, number] = [0, 0, this.ctx.W, this.ctx.H]
  ) {
    if (!(w > 0 && h > 0 && Number.isFinite(x + y + w + h))) throw Error('Use a finite, positive screen rectangle');
    const piece = back instanceof Cutout ? back.mesh : back;
    piece.updateWorldMatrix(true, false);
    // Send four rays into paper space. Using -1 for their view Z
    // gives the distance along the optical axis at each intersection.
    const m = this.frame.copy(piece.matrixWorld).invert().multiply(this.eye.matrixWorld).elements;
    const p = this.eye.projectionMatrix.elements;
    let scale = 0;
    const sky = this.skies.get(piece);
    if (sky) {
      // Same rays, measured in angle across the strip and height
      // on the unit cylinder. Corners bound the heading. Also
      // test the steepest ray on each edge, including the poles.
      const left = (2 * x / this.ctx.W - 1 + p[8]) / p[0], right = left + 2 * w / this.ctx.W / p[0];
      const top = (1 - 2 * y / this.ctx.H + p[9]) / p[5], bottom = top - 2 * h / this.ctx.H / p[5];
      let lo = Infinity, hi = -Infinity;
      for (const u of [left, right, Math.min(right, Math.max(left, 0))]) {
        // In an upright camera the vertical part of a ray is
        // (v*m[5]-m[9])/sqrt(1+u²+v²). Test its turning point.
        const peak = m[9] && -m[5] * (1 + u * u) / m[9];
        for (const v of [top, bottom, Math.min(top, Math.max(bottom, peak))]) {
          const a = u * m[0] + v * m[4] - m[8], b = u * m[2] + v * m[6] - m[10];
          const d = v * m[5] - m[9], r = Math.hypot(a, b), angle = Math.atan2(a, -b);
          if (r < 1e-8) return Infinity;
          lo = Math.min(lo, angle);
          hi = Math.max(hi, angle);
          if (d) scale = Math.max(scale, Math.abs(d) / (r * sky.height * (d > 0 ? sky.level : 1 - sky.level)));
        }
      }
      const horizontal = hi - lo > Math.PI ? Math.PI : Math.max(-lo, hi);
      return Math.max(scale, 2 * horizontal / sky.arc);
    }
    const { l, r, b, t } = this.limits(back);
    if (Math.min(l, b, r, t) < 0) throw Error('Place the anchor inside the art before fitting');
    for (let i = 0; i < 4; i++) {
      const u = ((2 * (x + (i & 1) * w)) / this.ctx.W - 1 + p[8]) / p[0];
      const v = (1 - (2 * (y + (i >> 1) * h)) / this.ctx.H + p[9]) / p[5];
      const d = -m[14] / (u * m[2] + v * m[6] - m[10]);
      if (!(d > this.eye.near && d < this.eye.far)) return Infinity;
      const a = m[12] + d * (u * m[0] + v * m[4] - m[8]),
        c = m[13] + d * (u * m[1] + v * m[5] - m[9]);
      const dx = a < 0 ? l : r,
        dy = c < 0 ? b : t;
      if ((a && !dx) || (c && !dy)) return Infinity;
      if (a) scale = Math.max(scale, Math.abs(a) / dx);
      if (c) scale = Math.max(scale, Math.abs(c) / dy);
    }
    return scale;
  }

  /** Transfer a free drawing to a hand without changing the picture.
   * Call after positioning both. Pass the result to grasp in cutout
   * coordinates and hide the free copy while the actor draws it. */
  take(piece: Piece, card: Cutout) {
    const w = this.widthOf(piece);
    card.mesh.updateWorldMatrix(true, false);
    piece.updateWorldMatrix(true, false);
    const m = this.frame.copy(card.mesh.matrixWorld).invert().multiply(piece.matrixWorld).elements;
    // A 2D attachment can turn and scale. Reject a projection, skew
    // or flip which would put one handle out of the drawing plane.
    const d = Math.hypot(m[0], m[1]);
    if (
      !(d > 0) ||
      Math.abs(m[14]) > 0.01 ||
      Math.max(Math.abs(m[2]), Math.abs(m[6]), Math.abs(m[0] - m[5]), Math.abs(m[1] + m[4])) > 1e-6 * d
    )
      throw Error('Align the prop and the hands in the same plane at pickup');
    return new Attachment([m[12], -m[13]], Math.atan2(-m[1], m[0]), d / w);
  }

  /** The reverse trip, e.g. set a held package on a moving belt.
   * Use facing:'fixed' on the free copy. Evaluate at the handoff
   * pose even on seeks, then apply any motion after release. */
  release(piece: Piece, card: Cutout, prop: Attachment) {
    const width = this.widthOf(piece) * prop.scale;
    const [x, y] = prop.pivot;
    card.mesh.updateWorldMatrix(true, false);
    const t = this.pose.makeRotationZ(-prop.angle);
    t.scale(this.upDir.setScalar(width)).setPosition(x, -y, 0).premultiply(card.mesh.matrixWorld);
    if (piece.parent) {
      piece.parent.updateWorldMatrix(true, false);
      t.premultiply(this.frame.copy(piece.parent.matrixWorld).invert());
    }
    if (!(t.determinant() > 0)) throw Error('Provide positive scale at release');
    t.decompose(piece.position, piece.quaternion, piece.scale);
    piece.updateMatrix();
    const p = piece.matrix.elements,
      r = t.elements;
    const tolerance = Math.max(piece.scale.x, piece.scale.y, piece.scale.z) * 1e-6;
    for (let i = 0; i < 12; i++)
      if (Math.abs(r[i]! - p[i]!) > tolerance)
        throw Error('Use uniform parent scales to avoid shearing the released drawing');
    return piece;
  }

  /** Any live 2D drawing measured by its width in the world, e.g.
   * a sign, a puppet or an animated view through a window. Repaint
   * with .paint(thisStage, (x,y)=>...). The default surface covers
   * the stage and has its centre at the anchor. For a background
   * set backdrop:true to keep it fixed, behind the floor. */
  drawing(
    width: number,
    at: Position,
    o: CutoutOptions & {
      facing?: PlaceOptions['facing'];
      backdrop?: boolean;
    } = {}
  ) {
    const size: Pt = o.size ?? [this.ctx.W, this.ctx.H];
    const origin: Pt = o.origin ?? [size[0] / 2, size[1] / 2];
    const far = !!o.backdrop;
    return this.cutout((width * 520) / size[0], at, {
      contact: 0,
      facing: far ? 'fixed' : 'upright',
      order: far ? -30 : 0,
      occlude: !far,
      fog: !far,
      castShadow: !far,
      ...o,
      size,
      origin,
    });
  }
  /** A live drawing. Repaint it each frame with draw or paint.
   * For walk(), steps casts a small shadow at each world footfall. */
  cutout(
    height: number,
    at: Position,
    o: CutoutOptions & { facing?: PlaceOptions['facing']; contact?: number; steps?: boolean } = {}
  ) {
    const card = new Cutout(height, { fog: true, ...o });
    // Live drawings participate in the Stage's export eviction policy.
    // One repaint repopulates a released target on a seek back here.
    const pixels = card.image.width * card.image.height;
    BUDGET.texels += pixels;
    this.own(card.image, pixels);
    this.add(card.mesh, at, o);
    this.cards.push(card);
    const w = o.contact ?? height * 0.79;
    if (w > 0) {
      const piece = this.spot(w, w * 0.49);
      this.footprints.push({ piece, owner:card.mesh, card, width:w, depth:piece.scale.y });
    }
    if (o.steps)
      for (const mark of card.soles) {
        const piece = this.spot(height * 0.273, height * 0.126, true);
        this.footprints.push({ piece, owner: card.mesh, normal: mark.normal, mark, width: piece.scale.x, depth: piece.scale.y });
      }
    return card;
  }
  /** A moving backdrop can uncover old pixels even at alpha .999.
   * Start from the sky colour. Keep only a base painted for this sample. */
  override begin(out: THREE.WebGLRenderTarget, look?: typeof this.look, keep = false) {
    for (const card of this.cards) card.rest();
    super.begin(out, look, true); // open sky is a backdrop here, so no look at the edges
    if (!keep) this.clear(this.look.skyTop);
    return this;
  }
  /** Follow the pivot. Optionally supply the support's unit normal in world space. */
  footprint(owner: THREE.Object3D, width: number, depth = width * 0.49, normal?: THREE.Vector3) {
    const piece = this.spot(width, depth);
    this.footprints.push({ piece, owner, normal, width, depth });
    return piece;
  }
  /** A loose prop can leave its own shadow on a shelf. The socket
   * [u,v] and both spans are fractions of the top, from left and
   * back. Fade material.opacity on lift or landing. The patch stays
   * flush when the support moves, turns or tilts. */
  contactShadow(owner: Support, [u, v]: Pt = [0.5, 0.5], width = 0.7, depth = 0.39) {
    if (!(width > 0 && width <= 2 * Math.min(u, 1 - u) + 1e-9 && depth > 0 && depth <= 2 * Math.min(v, 1 - v) + 1e-9))
      throw Error('Fit the contact shadow inside the top of the support');
    const piece = this.spot(width, depth, true);
    owner.add(piece);
    piece.position.set(u - 0.5, 1, v - 0.5);
    piece.material.side = THREE.FrontSide;
    piece.material.polygonOffset = true;
    piece.material.polygonOffsetFactor = -1;
    piece.material.polygonOffsetUnits = -2;
    return piece;
  }
  private spot(width: number, depth: number, animate = false) {
    const art = (this.softSpot ??= bake(
      128,
      128,
      (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        const col = this.look.hex.shadow;
        g.addColorStop(0, col + 'b0');
        g.addColorStop(0.55, col + '63');
        g.addColorStop(1, col + '00');
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      },
      { pad: 0, res: 0.5 }
    ));
    const piece = this.place(art, width, [0, 0, 0], { facing: 'ground', order: -10, soft: true, ownPaint: animate });
    shade(piece.material);
    piece.scale.y = depth;
    return piece;
  }
  /** Cast onto the named solids, or one painted floor. Centre the
   * shadow window on the action. Set up once. */
  shadows(
    center: XYZ,
    span: number,
    {
      direction,
      normal,
      onto,
      opacity = 0.34,
      res = 1024 * Math.min(SCALE, 2),
    }: { direction?: XYZ; normal?: XYZ; onto?: readonly Support[]; opacity?: number; res?: number } = {}
  ) {
    if (this.light) throw Error('Call shadows once, at setup');
    const [x, y, z] = this.look.L3;
    const sun = (this.light = new THREE.DirectionalLight());
    sun.target.position.set(...center);
    sun.position
      .set(...(direction ?? [x, Math.max(0.45, -y), Math.max(0.38, z)]))
      .normalize()
      .multiplyScalar(span * 2)
      .add(sun.target.position);
    sun.castShadow = true;
    sun.shadow.mapSize.set(res, res);
    const p = sun.shadow.camera,
      d = span / 2;
    Object.assign(p, { left: -d, right: d, bottom: -d, top: d, near: 0.01, far: span * 4 });
    p.updateProjectionMatrix();
    sun.shadow.bias = -0.00008;
    const shadeInk = new THREE.ShadowMaterial({ opacity, color: this.look.hex.shadow, depthWrite: false });
    shade(shadeInk);
    if (onto?.length) {
      // The solid already owns these triangles. Share them as a
      // transparent pass only at pixels occupied by the painted face.
      shadeInk.depthFunc = THREE.EqualDepth;
      this.shadeInk = shadeInk;
      for (const p of onto) this.receivers.set(p, null);
      for (const group of this.supportGroups) group.receive(this.world, shadeInk, this.receivers);
      for (const owner of this.receivers.keys()) {
        const cover = new THREE.Mesh(owner.geometry, shadeInk);
        cover.receiveShadow = true;
        cover.renderOrder = -15;
        owner.add(cover);
        this.receivers.set(owner, cover);
      }
      this.world.add(sun, sun.target);
      return sun;
    }
    const receiver = (this.receiver = new THREE.Mesh(new THREE.PlaneGeometry(span, span), shadeInk));
    receiver.position.set(...center);
    this.level(receiver, normal);
    receiver.position.addScaledVector(normal ? this.upDir : this.vertical, 0.0003);
    receiver.receiveShadow = true;
    receiver.renderOrder = -15;
    this.world.add(receiver, sun, sun.target);
    return sun;
  }
  /** Fade the set toward the air colour over span world units.
   * Give a distance from the camera or a point to keep clear.
   * For a moving subject call after view or frameOn on every sample.
   * A backdrop contains its own distant colour and stays as painted. */
  air(from: number | Position, span: number, color = this.look.hex.haze) {
    const near =
      typeof from === 'number' ? from : -setPoint(this.lookDir, from).applyMatrix4(this.eye.matrixWorldInverse).z;
    if (!(span > 0 && Number.isFinite(near + span))) throw Error('Give a finite distance and a positive haze span');
    let fog = this.world.fog;
    if (!(fog instanceof THREE.Fog)) this.world.fog = fog = new THREE.Fog(color);
    fog.color.set(color);
    fog.near = near;
    fog.far = near + span;
    return this;
  }

  private lens(fov: number) {
    if (this.eye.fov !== fov) {
      this.eye.fov = fov;
      this.eye.updateProjectionMatrix();
    }
    return this.eye.projectionMatrix.elements;
  }

  /** Frame a point in the world at a given screen position and size.
   * The radius is in world units parallel to the screen. A positive yaw
   * orbits toward +X, positive pitch rises above the mark. Both in radians.
   * Call instead of view, e.g. with the same matchAt as a 2D shot. */
  frameOn(at: Position, radius: number, screen: Focus, { yaw = 0, pitch = 0, fov = 34 } = {}) {
    if (!(Number.isFinite(yaw) && Math.abs(pitch) < Math.PI / 2 && fov > 0 && fov < 180))
      throw Error('Use a finite yaw, pitch within ±π/2 and a field of view between 0 and 180 degrees');
    if (!(radius > 0 && screen.r > 0 && Number.isFinite(screen.x) && Number.isFinite(screen.y)))
      throw Error('Use positive radii and a finite screen position');
    const { W, H } = this.ctx;
    const p = this.lens(fov);
    const d = (radius * p[5] * H) / (2 * screen.r);
    if (!(d > this.eye.near && d < this.eye.far)) throw Error('The framing puts the mark outside the camera depth range');
    // Offset the view axis in the plane through the mark. The distance
    // is along the lens axis, even for a mark at the edge of the shot.
    const dx = ((1 - p[8] - (2 * screen.x) / W) * d) / p[0];
    const dy = (((2 * screen.y) / H - 1 - p[9]) * d) / p[5];
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      h = Math.sin(pitch),
      v = Math.cos(pitch);
    const axis = setPoint(this.lookDir, at);
    axis.x += c * dx - s * h * dy;
    axis.y += v * dy;
    axis.z -= s * dx + c * h * dy;
    const eye = this.eye.position.set(axis.x + s * v * d, axis.y + h * d, axis.z + c * v * d);
    return this.view(eye, axis, fov);
  }

  /** Where this mark lands under the current camera, in logical px.
   * Radius is measured vertically, parallel to the picture plane. */
  focusAt(at: Position, radius = 1): Focus {
    if (!(Number.isFinite(radius) && radius > 0)) throw Error('Use a positive radius');
    const a = setPoint(this.lookDir, at).applyMatrix4(this.eye.matrixWorldInverse);
    if (!(-a.z > this.eye.near && -a.z < this.eye.far)) throw Error('The mark is outside the camera depth range');
    const { W, H } = this.ctx;
    const p = this.eye.projectionMatrix.elements;
    const scale = (H * p[5]) / (-2 * a.z);
    return { x: (W / 2) * (1 - p[8] - (a.x * p[0]) / a.z), y: (H / 2) * (1 + p[9]) - a.y * scale, r: radius * scale };
  }

  /** Move between two live views. Pass eased progress, e.g. from
   * smootherstep. Keep each arc under half a turn and away from
   * the vertical. No prior sample is needed, even on a moving set. */
  arc(a: View, b: View, u: number) {
    const at = setPoint(this.lookDir, a.at);
    const to = setPoint(this.upDir, b.at);
    const p = setPoint(this.axis, a.from).sub(at);
    const q = setPoint(this.across, b.from).sub(to);
    const r = p.length(),
      s = q.length();
    const f = a.fov ?? 34,
      g = b.fov ?? 34;
    const { near, far } = this.eye;
    if (!(r > near && r < far && s > near && s < far))
      throw Error('Keep both camera targets inside the depth range');
    if (!(Number.isFinite(u) && f > 0 && f < 180 && g > 0 && g < 180))
      throw Error('Use finite progress and fields of view between 0 and 180 degrees');
    const h = Math.hypot(p.x, p.z),
      k = Math.hypot(q.x, q.z);
    if (h < 1e-6 * r || k < 1e-6 * s) throw Error('Offset each view horizontally for a camera arc');
    if (u <= 0) return this.view(a.from, a.at, f);
    if (u >= 1) return this.view(b.from, b.at, g);
    // Crossing ±π takes the short way. Keep the eye outside the
    // subject even on a large turn. A straight chord cuts through it.
    const delta = Math.atan2(p.z * q.x - p.x * q.z, p.x * q.x + p.z * q.z);
    const yaw = Math.atan2(p.x, p.z) + u * delta;
    const pitch = (1 - u) * Math.atan2(p.y, h) + u * Math.atan2(q.y, k);
    const d = r * (s / r) ** u;
    // Pixels per unit at the mark are proportional to 1/(d*tan(fov/2)).
    // Even progress changes apparent size by an even ratio.
    const rad = Math.PI / 360;
    const w = Math.tan(f * rad);
    const fov = f === g ? f : Math.atan(w * (Math.tan(g * rad) / w) ** u) / rad;
    at.lerp(to, u);
    const flat = d * Math.cos(pitch);
    p.set(flat * Math.sin(yaw), d * Math.sin(pitch), flat * Math.cos(yaw)).add(at);
    return this.view(p, at, fov);
  }

  /** A camera that rests longer than a beat turns the picture into a still. Call this after view, arc or frameOn: the eye
   * circles what it looks at, by one degree and slowly, so the subject stays put and the world in front of it and behind
   * it slides. For a shot that looks past its subject give the subject as `about`. `k` fades it: 0 where a join needs
   * the exact frame. The setting must reach a little past the frame (coverScale). */
  hover(t: number, k = 1, o: { seed?: number; about?: Position } = {}) {
    if (!k) return this;
    const f = floating(t, o.seed), aim = this.aim.clone(), c = o.about ? setPoint(new THREE.Vector3(), o.about) : aim.clone();
    const right = new THREE.Vector3().setFromMatrixColumn(this.eye.matrixWorld, 0), up = new THREE.Vector3(0, 1, 0);
    const turn = (p: THREE.Vector3) => p.sub(c).multiplyScalar(1 + 0.008 * k * f.z).applyAxisAngle(right, -0.006 * k * f.y).applyAxisAngle(up, 0.019 * k * f.x).add(c);
    return this.view(turn(this.eye.position.clone()), turn(aim), this.eye.fov);
  }

  /** Set each frame before projecting any reaches or anchors. */
  view(from: Position, at: Position, fov = 34) {
    const eye = this.eye;
    this.lens(fov);
    setPoint(eye.position, from);
    eye.lookAt(setPoint(this.aim, at));
    this.sightHeight = this.aim.y;
    eye.updateMatrixWorld();
    const d = eye.getWorldDirection(this.lookDir);
    const yaw = d.x * d.x + d.z * d.z < 1e-12 ? 0 : Math.atan2(-d.x, -d.z);
    for (const sky of this.skies.keys()) sky.position.copy(eye.position);
    for (const obj of this.upright) {
      const p = obj.parent;
      if (!p || p === this.world) obj.rotation.y = yaw;
      else {
        const a = this.upDir.copy(d).applyQuaternion(p.getWorldQuaternion(this.parentQ).invert());
        obj.rotation.y = a.x * a.x + a.z * a.z < 1e-12 ? 0 : Math.atan2(-a.x, -a.z);
      }
    }
    for (const obj of this.facing) {
      obj.quaternion.copy(eye.quaternion);
      const p = obj.parent;
      if (p && p !== this.world) obj.quaternion.premultiply(p.getWorldQuaternion(this.parentQ).invert());
    }
    return this;
  }
  private axis = new THREE.Vector3();
  private across = new THREE.Vector3();
  private patch = new THREE.Matrix4();

  private placeContacts() {
    const { axis, across, upDir } = this;
    for (const { piece, owner, normal, card, mark, width, depth } of this.footprints) {
      let p: THREE.Object3D | null = owner;
      while (p && p.visible && p !== this.world) p = p.parent;
      const stair = mark?.inset !== undefined, fade = stair ? 14 : 30;
      piece.visible = p === this.world && (!mark || mark.lift < fade);
      if (!piece.visible) continue;
      owner.getWorldPosition(piece.position);
      // Dimensions are in the parent's units. Exclude the owner's
      // own scale, which maps illustration pixels to those units.
      const deck = owner.parent === this.world ? null : owner.parent;
      const k = deck ? axis.setFromMatrixColumn(deck.matrixWorld, 0).length() : 1;
      piece.scale.set(k * width * (stair ? .58 : 1), k * depth, 1);
      if (mark) {
        piece.position.copy(mark.ground);
        // A narrower patch fits a stair. Move its centre from
        // the heel toward the toes without moving the pivot.
        if (mark.inset) piece.position.addScaledVector(axis.setFromMatrixColumn(owner.matrixWorld, 0), mark.inset);
        const t = Math.max(0, mark.lift) / fade;
        piece.material.opacity = (1 - t) * (1 - t) * (1 + 2 * t);
      }
      upDir.copy(this.vertical);
      if (normal) upDir.copy(normal);
      else if (card && Number.isFinite(card.soles[0].lift)) upDir.copy(card.up);
      else if (deck) upDir.transformDirection(deck.matrixWorld);
      piece.position.addScaledVector(upDir, .0006);
      // Use the same tangent as the feet through pitch, yaw and roll.
      axis.setFromMatrixColumn(owner.matrixWorld, 0).projectOnPlane(upDir);
      if (axis.lengthSq() < 1e-16) axis.setFromMatrixColumn(owner.matrixWorld, 2).cross(upDir);
      axis.normalize();
      across.crossVectors(upDir, axis);
      piece.quaternion.setFromRotationMatrix(this.patch.makeBasis(axis, across, upDir));
    }
  }

  private shown = false;
  /** Draw over the sky. Pass frame seconds for rippling reflections. */
  show(time = 0) {
    this.flush();
    if (!this.out) throw Error('Call begin before show');
    const { eye, blowing } = this,
      r = this.ctx.renderer,
      shadows = r.shadowMap.enabled;
    eye.updateWorldMatrix(true, false);
    // The wind is laid out round the camera, so it waits for this frame's
    // view. Round the last frame's it came out a rounding step apart.
    if (blowing) this.field.set(blowing.t, blowing.wind, eye.position.x - eye.position.z / 2);
    else this.field.still();
    for (const cord of this.cords) if (cord.mesh.visible) cord.update(this.eye);
    this.paperOrder.set(this.eye, this.sightHeight, this.singles);
    for (const batch of this.batches) batch.update(this.world, this.paperOrder, this.eye);
    for (const group of this.supportGroups) group.update(this.world, this.eye);
    for (const mirror of this.mirrors) mirror.update(this.world, this.eye, time);
    this.placeContacts();
    try {
      r.shadowMap.enabled = !!this.light;
      r.setRenderTarget(this.out);
      r.clearDepth();
      // A world's papers are several programs. Started together they compile side by side.
      if (!this.shown) {
        r.compile(this.world, this.eye);
        this.edges.compile(r);
      }
      this.shown = true;
      r.render(this.world, this.eye);
    } finally {
      r.shadowMap.enabled = shadows;
    }
    this.smooth(this.out);
  }
  /** Smooth the edges of the blocks, and of what stands on a floor or a block where that cuts it off (edges.ts). */
  private smooth(out: THREE.WebGLRenderTarget) {
    const { edges, solids, floors, standing, cards, world } = this;
    if (!solids.length && !floors.length) return;
    const shown = (piece: THREE.Mesh) => {
      let p: THREE.Object3D | null = piece;
      while (p && p.visible && p !== world) p = p.parent;
      return p === world;
    };
    edges.begin(this.eye, out.width, out.height);
    for (const p of solids) if (shown(p)) edges.block(p);
    for (const p of floors) if (shown(p)) edges.floor(p);
    // A walk plants its feet on the ground, wherever its card stands.
    const walking = new Set<THREE.Mesh>();
    for (const { mesh, soles } of cards) if (Number.isFinite(soles[0].lift)) walking.add(mesh);
    for (const p of standing) if (!walking.has(p) && shown(p)) edges.sheet(p);
    edges.render(this.ctx.renderer, out, this.spare(out));
  }
  override dispose() {
    if (this.disposed) return;
    for (const batch of this.batches) for (const { mesh } of batch.bands) mesh.dispose();
    for (const mirror of this.mirrors) mirror.dispose();
    for (const cord of this.cords) cord.mesh.geometry.dispose();
    for (const card of this.cards) card.dispose(false);
    for (const g of this.pieces.values()) g.dispose();
    for (const sky of this.skies.keys())
      for (const part of [sky, ...(sky.children as Piece[])]) {
        part.geometry.dispose();
        part.material.dispose();
      }
    this.skies.clear();
    for (const s of this.stock) s.geometry.dispose();
    for (const group of this.paints.values()) for (const m of group.values()) m.dispose();
    for (const paint of this.individual) paint.dispose();
    for (const lamp of this.lamps) lamp.dispose();
    this.light?.shadow.dispose();
    this.receiver?.geometry.dispose();
    this.receiver?.material.dispose();
    for (const group of this.supportGroups) group.dispose();
    this.shadeInk?.dispose();
    this.field.dispose();
    this.edges.dispose();
    for (const cover of this.receivers.values()) cover?.removeFromParent();
    this.receivers.clear();
    this.singles.clear();
    this.world.clear();
    super.dispose();
  }
}

/** Apply the original walk cycle to a straight route on the ground.
 * Choose front, side or back in draw. Position includes the small
 * follow-through past the last planted step. */
export function walkIn(t: number, start: number, end: number, from: XYZ, to: XYZ, height: number) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2],
    d = Math.hypot(dx, dy, dz);
  const { x, k, pose } = walkTo(t, start, end, 0, d, height / 520);
  const u = d ? x / d : 0;
  const at: XYZ = [from[0] + u * dx, from[1] + u * dy, from[2] + u * dz];
  return { at, k, pose };
}
