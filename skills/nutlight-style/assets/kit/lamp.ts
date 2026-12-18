// One cue can move a light, illuminate drawings on different planes
// and leave a pool on a physical surface. It doesn't draw the bulb.
import * as THREE from 'three';
import { lin, type Col } from './color';
import { smoothstep } from '../engine/util';
import type { Source } from './stage';
import type { Support, XYZ } from './depth';
import type { Cutout } from './cutout';

export type Face = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';

// Unit square centred on a face, with +Y pointing up in the artwork.
export function mount(owner: Support, face: Face, m: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) {
  owner.add(m);
  const p = Math.PI * 0.5;
  switch (face) {
    case 'front':
      m.position.set(0, 0.5, 0.5);
      break;
    case 'back':
      m.position.set(0, 0.5, -0.5);
      m.rotation.y = Math.PI;
      break;
    case 'left':
      m.position.set(-0.5, 0.5, 0);
      m.rotation.y = -p;
      break;
    case 'right':
      m.position.set(0.5, 0.5, 0);
      m.rotation.y = p;
      break;
    case 'top':
      m.position.set(0, 1, 0);
      m.rotation.x = -p;
      break;
    case 'bottom':
      m.rotation.x = p;
      break;
  }
  // Move only the depth test by a couple of buffer units. A world
  // offset would separate the ink from a fingertip in close-up.
  m.material.side = THREE.FrontSide;
  m.material.polygonOffset = true;
  m.material.polygonOffsetFactor = -1;
  m.material.polygonOffsetUnits = -2;
}

// Compute the light's footprint in the two axes of the face, even if
// the support is tilted or scaled by a parent. Crop before rasterizing.
// A small light on a long table should cover only a small part of it.
const vertexShader = /* glsl */ `
uniform vec3 source;
uniform float radius;
varying vec3 delta;
#include <fog_pars_vertex>
void main() {
  vec3 u = modelMatrix[0].xyz, v = modelMatrix[1].xyz;
  vec3 n = normalize(cross(u, v));
  vec3 a = cross(v, n), b = cross(n, u);
  a /= dot(a,u);
  b /= dot(b,v);
  vec3 offset = source - modelMatrix[3].xyz;
  float z = dot(offset, n) / radius;
  float r = radius * sqrt(max(0., 1. - z*z)) * step(-1e-5, z);
  vec2 c = vec2(dot(a,offset), dot(b,offset));
  vec2 xy = clamp(c + position.xy * 2. * r * vec2(length(a),length(b)), -.5, .5);
  delta = (xy.x * u + xy.y * v - offset) / radius;
  vec4 mvPosition = modelViewMatrix * vec4(xy, 0., 1.);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragmentShader = /* glsl */ `
uniform vec3 tint;
uniform float power, strength;
varying vec3 delta;
#include <fog_pars_fragment>
void main() {
  float q = dot(delta,delta);
  float edge = max(0., 1.-q);
  float k = strength * power * edge * edge / (1. + q * 12.);
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      k *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      k *= 1. - smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #endif
  gl_FragColor = vec4(tint * k, .35 * k);
}`;

export class Lamp {
  private point = new THREE.Vector3();
  private power = { value: 0 };
  private u = new THREE.Vector3();
  private v = new THREE.Vector3();
  private offset = new THREE.Vector3();
  private plane?: THREE.PlaneGeometry;
  private pools: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];

  constructor(
    private readonly color: Col,
    private readonly reach: number
  ) {
    if (!(reach > 0 && Number.isFinite(reach))) throw Error('Give the light a positive reach');
  }

  /** In setup, choose the faces that receive light. No extra texture,
   * depth write, ray test or change to the support's paint. */
  spill(owner: Support, face: Face = 'top', { radius = this.reach * 0.36, strength = 0.52 } = {}) {
    if (!(radius > 0 && Number.isFinite(radius) && strength >= 0 && strength <= 1))
      throw Error('Use a positive pool radius and strength between 0 and 1');
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      fog: true,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        source: { value: this.point },
        radius: { value: radius },
        power: this.power,
        strength: { value: strength },
        tint: { value: new THREE.Vector3(...lin(this.color)) },
      },
    });
    const mesh = new THREE.Mesh((this.plane ??= new THREE.PlaneGeometry()), material);
    mesh.visible = this.power.value > 0;
    mesh.renderOrder = -11;
    mount(owner, face, mesh);
    this.pools.push(mesh);
    return mesh;
  }

  /** Follow a socket or a placed drawing's anchor after moving it. */
  at(p: XYZ | THREE.Vector3 | THREE.Object3D, power = 1) {
    if (!(power >= 0 && power <= 1)) throw Error('Set lamp power between 0 and 1');
    if ('isObject3D' in p) p.getWorldPosition(this.point);
    else if ('isVector3' in p) this.point.copy(p);
    else this.point.set(...p);
    this.power.value = power;
    for (const pool of this.pools) pool.visible = power > 0;
    return this;
  }

  /** Project the sphere of light onto a drawing. As the drawing moves
   * away, its slice of that sphere grows fainter and narrower. */
  on(card: Cutout): Source {
    const mesh = card.mesh;
    mesh.updateWorldMatrix(true, false);
    const u = this.u.setFromMatrixColumn(mesh.matrixWorld, 0);
    const v = this.v.setFromMatrixColumn(mesh.matrixWorld, 1);
    const d = this.offset.setFromMatrixPosition(mesh.matrixWorld).negate().add(this.point);
    // Project normally to the sheet even when a scaled parent skews
    // its axes. Use the inscribed circle if the footprint is oval.
    const a = u.lengthSq(),
      b = v.lengthSq(),
      c = u.dot(v),
      det = a * b - c * c;
    if (!(det > 0)) throw Error('Give the drawing a nonzero area');
    const dx = u.dot(d),
      dy = v.dot(d);
    const x = (b * dx - c * dy) / det;
    const y = (a * dy - c * dx) / det;
    const depth = d.addScaledVector(u, -x).addScaledVector(v, -y).length();
    const scale2 = 0.5 * (a + b + Math.hypot(a - b, 2 * c));
    const r = Math.sqrt(Math.max(0, (this.reach ** 2 - depth ** 2) / scale2));
    const fade = 1 - smoothstep(0, this.reach, depth);
    return { x, y: -y, r, color: this.color, k: this.power.value * fade, wash: fade };
  }

  dispose() {
    this.plane?.dispose();
    for (const m of this.pools) m.material.dispose();
  }
}
