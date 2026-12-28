// The hard edges of a world in depth. A drawing fades out at its outline, but a block ends where its triangles do, and
// a floor cuts off the sheet that stands on it. The engine's targets take one sample per pixel, so those edges came out
// as stairs in the preview and in a still, and a render averaged up to nine times the sub-frames to be rid of them. So
// once the world is drawn, each of them goes over it again as a line: a pixel the edge crosses takes in its neighbour
// from the far side, by the share of the pixel that lies there.
// Multisampling smooths them too. But where drawings overlap, some GPUs then blend them a rounding step apart from one
// time to the next, and a frame has to come out the same however it is reached.
import * as THREE from 'three';

type Box = readonly [left: number, right: number, low: number, high: number];
/** What cuts off a sheet: a painted floor or the top of a block. `to` takes the world to the surface's own space (z is
 * the height over it) and `back` takes that to the camera's. */
type Surface = { to: ArrayLike<number>; back: THREE.Matrix4; extent: Box };

// A Support's own space: it stands on the middle of its base.
const LOW = [-.5, 0, -.5], HIGH = [.5, 1, .5], LID: Box = [-.5, .5, -.5, .5];
const TOP = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 1, 0, -1, 0, 0, 0, 0, 0, 1);
/** An edge is drawn this much nearer than it is, as a fraction of its distance, or the faces that meet there hide it. */
const NEARER = .004;

const VERT = /* glsl */ `precision highp float;
in vec3 position;
in vec4 line;
in vec3 depth;
uniform vec2 size;
uniform float width;
flat out vec3 edge;
void main() {
  float x = mix(line.z, line.w, position.x), y = line.x * x + line.y + width * position.y;
  edge = vec3(line.xy, depth.z);
  gl_Position = vec4((depth.z > 0.0 ? vec2(y, x) : vec2(x, y)) / size * 2.0 - 1.0, mix(depth.x, depth.y, position.x), 1.0);
}`;
const FRAG = /* glsl */ `precision highp float;
uniform sampler2D picture;
uniform float width;
flat in vec3 edge;
out vec4 color;
vec4 at(ivec2 p) { return texelFetch(picture, clamp(p, ivec2(0), textureSize(picture, 0) - 1), 0); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  color = at(p);
  if (width > 1.0) return; // the first time round it only copies what the second one reads
  bool steep = edge.z > 0.0;
  vec2 q = steep ? gl_FragCoord.yx : gl_FragCoord.xy;
  float ahead = edge.x * q.x + edge.y - q.y; // to the edge, in pixels
  ivec2 over = (steep ? ivec2(1, 0) : ivec2(0, 1)) * (ahead > 0.0 ? 1 : -1);
  // Right on the edge there is no telling which side the pixel fell on.
  if (abs(ahead) < 0.01) color = at(p - over);
  color = mix(color, at(p + over), max(0.0, 0.5 - abs(ahead)));
}`;

function extent({ geometry }: THREE.Mesh): Box {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  return [min.x, max.x, min.y, max.y];
}

/** Keep the part of a segment (x, y, x, y) that lies in a box. */
function trim(s: [number, number, number, number], [left, right, low, high]: Box) {
  const [x, y] = s, dx = s[2] - x, dy = s[3] - y;
  let from = 0, to = 1;
  if (dx) { from = Math.max(from, Math.min((left - x) / dx, (right - x) / dx)); to = Math.min(to, Math.max((left - x) / dx, (right - x) / dx)); }
  else if (x < left || x > right) return false;
  if (dy) { from = Math.max(from, Math.min((low - y) / dy, (high - y) / dy)); to = Math.min(to, Math.max((low - y) / dy, (high - y) / dy)); }
  else if (y < low || y > high) return false;
  s[0] = x + dx * from; s[1] = y + dy * from; s[2] = x + dx * to; s[3] = y + dy * to;
  return from < to;
}

export class Edges {
  private picture = { value: null as THREE.Texture | null };
  private size = { value: new THREE.Vector2() };
  private width = { value: 1 };
  private material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { picture: this.picture, size: this.size, width: this.width },
    side: THREE.DoubleSide, blending: THREE.NoBlending, depthWrite: false,
  });
  private mesh = new THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material>(undefined, this.material);
  private scene = new THREE.Scene().add(this.mesh);
  // One instance per edge: y = slope * x + start in the target's pixels, from one x to another, and the depth at both.
  // On a steep edge x and y change places.
  private line!: THREE.InstancedBufferAttribute;
  private depth!: THREE.InstancedBufferAttribute;
  private n = 0;
  private eye = new THREE.PerspectiveCamera();
  private surfaces: Surface[] = [];
  private m = new THREE.Matrix4();
  private at = new THREE.Vector3();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();

  constructor() {
    this.mesh.frustumCulled = false;
    this.room(64);
  }
  private room(n: number) {
    const g = new THREE.InstancedBufferGeometry(), was = this.mesh.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, 1, -.5, 0, 1, .5, 0, 0, .5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const longer = (old: THREE.InstancedBufferAttribute | undefined, size: number) => {
      const all = new Float32Array(n * size);
      if (old) all.set(old.array);
      return new THREE.InstancedBufferAttribute(all, size).setUsage(THREE.DynamicDrawUsage);
    };
    g.setAttribute('line', (this.line = longer(this.line, 4)));
    g.setAttribute('depth', (this.depth = longer(this.depth, 3)));
    this.mesh.geometry = g;
    was.dispose();
  }

  /** Start on a picture of this size, in pixels, seen through this lens. */
  begin(eye: THREE.PerspectiveCamera, width: number, height: number) {
    this.n = this.surfaces.length = 0;
    this.eye = eye;
    this.size.value.set(width, height);
  }
  /** The edges of a block with a face towards the eye, and its top for `sheet`. */
  block(piece: THREE.Object3D) {
    const { eye, m, a, b } = this, p = [0, 0, 0];
    const at = this.at.setFromMatrixPosition(eye.matrixWorld).applyMatrix4(m.copy(piece.matrixWorld).invert()).toArray();
    const shows = (axis: number, high: number) => high ? at[axis]! > HIGH[axis]! : at[axis]! < LOW[axis]!;
    m.multiplyMatrices(eye.matrixWorldInverse, piece.matrixWorld);
    for (let along = 0; along < 3; along++) for (let i = 0; i < 4; i++) {
      const v = (along + 1) % 3, w = (along + 2) % 3;
      if (!shows(v, i & 1) && !shows(w, i >> 1)) continue;
      p[v] = (i & 1 ? HIGH : LOW)[v]!;
      p[w] = (i >> 1 ? HIGH : LOW)[w]!;
      p[along] = LOW[along]!;
      a.fromArray(p).applyMatrix4(m);
      p[along] = HIGH[along]!;
      this.add(a, b.fromArray(p).applyMatrix4(m));
    }
    if (shows(1, 1)) this.surface(m.multiplyMatrices(piece.matrixWorld, TOP), LID);
  }
  /** A floor seen from above. Its own space has x across, y back and z up. */
  floor(piece: THREE.Mesh) {
    this.surface(piece.matrixWorld, extent(piece));
  }
  private surface(world: THREE.Matrix4, extent: Box) {
    const to = new THREE.Matrix4().copy(world).invert();
    if (this.at.setFromMatrixPosition(this.eye.matrixWorld).applyMatrix4(to).z > 0)
      this.surfaces.push({ to: to.elements, back: new THREE.Matrix4().multiplyMatrices(this.eye.matrixWorldInverse, world), extent });
  }
  /** Where a floor or the top of a block cuts off a sheet that stands on it, by its anchor. One that only passes through
   * (a card whose arms reach over a table) is left alone: the line would run over bare table. */
  sheet(piece: THREE.Mesh) {
    const box = extent(piece), [left, right, low, high] = box, e = piece.matrixWorld.elements;
    for (const { to, back, extent } of this.surfaces) {
      // How high the sheet's origin is over the surface, and how much higher one step across and one step up it.
      const h = to[2]! * e[12] + to[6]! * e[13] + to[10]! * e[14] + to[14]!, hy = to[2]! * e[4] + to[6]! * e[5] + to[10]! * e[6], d = hy * low, u = hy * high;
      if (Math.abs(h) > .03 * Math.abs(u - d)) continue;
      const hx = to[2]! * e[0] + to[6]! * e[1] + to[10]! * e[2], l = hx * left, r = hx * right;
      if (h + Math.min(l, r) + Math.min(d, u) >= 0 || h + Math.max(l, r) + Math.max(d, u) <= 0) continue;
      const s: [number, number, number, number] = Math.abs(u - d) > Math.abs(r - l)
        ? [left, -(h + l) / hy, right, -(h + r) / hy] : [-(h + d) / hx, low, -(h + u) / hx, high];
      if (!trim(s, box)) continue;
      for (const i of [0, 2]) {
        const x = s[i]! * e[0] + s[i + 1]! * e[4] + e[12], y = s[i]! * e[1] + s[i + 1]! * e[5] + e[13], z = s[i]! * e[2] + s[i + 1]! * e[6] + e[14];
        s[i] = to[0]! * x + to[4]! * y + to[8]! * z + to[12]!;
        s[i + 1] = to[1]! * x + to[5]! * y + to[9]! * z + to[13]!;
      }
      if (trim(s, extent)) this.add(this.a.set(s[0], s[1], 0).applyMatrix4(back), this.b.set(s[2], s[3], 0).applyMatrix4(back));
    }
  }
  /** An edge between two points in the camera's space. */
  private add(a: THREE.Vector3, b: THREE.Vector3) {
    const { near } = this.eye, e = this.eye.projectionMatrix.elements, { x: W, y: H } = this.size.value;
    if (a.z > -near && b.z > -near) return;
    if (a.z > -near) a.lerp(b, (a.z + near) / (a.z - b.z));
    else if (b.z > -near) b.lerp(a, (b.z + near) / (b.z - a.z));
    let x = (1 - e[0] * a.x / a.z - e[8]) * W / 2, y = (1 - e[5] * a.y / a.z - e[9]) * H / 2, z = -e[10] - e[14] / (a.z * (1 - NEARER));
    let u = (1 - e[0] * b.x / b.z - e[8]) * W / 2, v = (1 - e[5] * b.y / b.z - e[9]) * H / 2, w = -e[10] - e[14] / (b.z * (1 - NEARER));
    const steep = Math.abs(v - y) > Math.abs(u - x), long = steep ? H : W, across = steep ? W : H;
    if (steep) [x, y, u, v] = [y, x, v, u];
    if (x > u) [x, y, z, u, v, w] = [u, v, w, x, y, z];
    if (u - x < 1e-3) return; // it points at the eye
    // Half a pixel further at both ends takes in the pixels at the corners.
    const slope = (v - y) / (u - x), start = y - slope * x, sink = (w - z) / (u - x), from = Math.max(x - .5, 0), to = Math.min(u + .5, long);
    const ends = [slope * from + start, slope * to + start] as const;
    if (from >= to || Math.max(...ends) < -1 || Math.min(...ends) > across + 1) return;
    if (this.n === this.line.count) this.room(2 * this.n);
    this.line.setXYZW(this.n, slope, start, from, to);
    this.depth.setXYZ(this.n++, z + (from - x) * sink, z + (to - x) * sink, steep ? 1 : 0);
  }
  compile(r: THREE.WebGLRenderer) { r.compile(this.scene, this.eye); }
  /** Go over the picture in `out`. `spare` is a target of the same size to read it from. */
  render(r: THREE.WebGLRenderer, out: THREE.WebGLRenderTarget, spare: THREE.WebGLRenderTarget) {
    if (!this.n) return;
    for (const list of [this.line, this.depth]) {
      list.clearUpdateRanges();
      list.addUpdateRange(0, this.n * list.itemSize);
      list.needsUpdate = true;
    }
    this.mesh.geometry.instanceCount = this.n;
    for (const [from, to, width] of [[out, spare, 4], [spare, out, 1]] as const) {
      this.picture.value = from.texture;
      this.width.value = width;
      r.setRenderTarget(to);
      r.render(this.scene, this.eye);
    }
    this.picture.value = null;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
