// A flexible painted strip. The centre follows its two attachments
// in space. Each cross section turns towards the eye so the stroke
// keeps its width even when the view runs along the line of posts.
import * as THREE from 'three';
import type { Art } from './art';
import type { Solid } from './contact';

export interface CordOptions {
  /** Vertical drop at midspan. Use cord.bow for a bend in another direction. */
  sag?: number;
  segments?: number;
  order?: number;
  castShadow?: boolean;
  soft?: boolean;
}

export class Cord {
  readonly from = new THREE.Vector3();
  readonly to = new THREE.Vector3();
  readonly bow = new THREE.Vector3();
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly count: number;
  private eye = new THREE.Vector3();
  private centre = new THREE.Vector3();
  private across = new THREE.Vector3();
  private tangent = new THREE.Vector3();
  private span = new THREE.Vector3();

  constructor(art: Art, material: THREE.MeshBasicMaterial, public width: number, o: CordOptions) {
    const n = o.segments ?? 32;
    this.count = n;
    if (!Number.isInteger(n) || n < 2) throw Error('Give the cord at least two segments');
    if (!(width > 0) || !Number.isFinite(width)) throw Error('Give the cord a positive width');
    if (!Number.isFinite(o.sag ?? 0)) throw Error('Give the cord a finite sag');
    this.bow.y = -(o.sag ?? 0);
    const g = new THREE.PlaneGeometry(1, 1, n, 1);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.renderOrder = o.order ?? 0;
    this.mesh.castShadow = o.castShadow ?? !o.soft;
    g.boundingSphere = new THREE.Sphere();
    (g.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    // Stretch the content between the marks, leaving the clear
    // margin outside both ends and avoiding the next cell on a sheet.
    const { w, h, pad, u0, u1, v0, v1 } = art;
    const uv = g.getAttribute('uv');
    const du = (u1 - u0) / (w + 2 * pad);
    const dv = (v1 - v0) / (h + 2 * pad);
    for (let i = 0; i <= n; i++) {
      const u = u0 + (pad + w * i / n) * du;
      uv.setXY(i, u, v0 + pad * dv);
      uv.setXY(i + n + 1, u, v1 - pad * dv);
    }
  }

  /** At a fraction across the drawing. Use the same
   * straight spans as the mesh, so even a low detail line carries
   * a moving weight or a travelling pulse precisely along its centre. */
  at(t: number, out = new THREE.Vector3()) {
    const u = THREE.MathUtils.clamp(t, 0, 1);
    if (u === 0 || u === 1) return out.copy(u ? this.to : this.from);
    if (this.from.equals(this.to)) return out.copy(this.from);
    const n = this.count, s = (u * n) % 1;
    const lift = 4 * (u * (1 - u) - s * (1 - s) / (n * n));
    return out.lerpVectors(this.from, this.to, u).addScaledVector(this.bow, lift);
  }

  /** Conservative width along every span. Use when rehearsing, after
   * moving the anchors and any parent. A uniform scale keeps the width. */
  hits(solid: Solid) {
    if (this.from.equals(this.to) || this.width <= 0) return false;
    this.mesh.updateWorldMatrix(true, false);
    const frame = this.mesh.matrixWorld, radius = this.width * .5 * frame.getMaxScaleOnAxis();
    const a = this.centre.copy(this.from).applyMatrix4(frame), b = this.across;
    for (let i = 1; i <= this.count; i++) {
      this.at(i / this.count, b).applyMatrix4(frame);
      if (solid.hits(a, b, radius)) return true;
      a.copy(b);
    }
    return false;
  }

  update(camera: THREE.Camera) {
    const { mesh, from, to, bow, eye, centre, across, tangent, span, count: n } = this;
    const g = mesh.geometry, bounds = g.boundingSphere!;
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    span.subVectors(to, from);
    bounds.center.lerpVectors(from, to, .5).addScaledVector(bow, .5);
    bounds.radius = (span.length() + bow.length() + Math.abs(this.width)) / 2;
    // Coincident attachments have no direction. Omit the stroke
    // until they separate, preserving visibility set by the scene.
    const open = span.lengthSq() > 0 && this.width > 0;
    g.setDrawRange(0, open ? 6 * n : 0);
    if (!open) return;
    const pos = g.getAttribute('position');
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      centre.copy(from).addScaledVector(span, t).addScaledVector(bow, 4 * t * (1 - t));
      tangent.copy(span).addScaledVector(bow, 4 - 8 * t);
      across.subVectors(eye, centre).cross(tangent).normalize().multiplyScalar(.5 * this.width);
      const { x, y, z } = centre;
      pos.setXYZ(i, x + across.x, y + across.y, z + across.z);
      pos.setXYZ(i + n + 1, x - across.x, y - across.y, z - across.z);
    }
    g.boundingBox = null;
    pos.needsUpdate = true;
  }
}
