import * as THREE from 'three';

/** The rotation from the view's frame (x right, y down, z toward you) to a planet's own: its turn about its axis
 * (spin), the axis's tilt toward the viewer, a roll in the picture plane. */
export function planetFrame(spin: number, tilt: number, roll: number, out = new THREE.Matrix3()): THREE.Matrix3 {
  const cr = Math.cos(roll),
    sr = Math.sin(roll),
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    cs = Math.cos(spin),
    ss = Math.sin(spin);
  // Spin × tilt × roll, written directly into the uniform.
  return out.set(
    cs * cr - ss * st * sr,
    cs * sr + ss * st * cr,
    ss * ct,
    -ct * sr,
    ct * cr,
    -st,
    -ss * cr - cs * st * sr,
    -ss * sr + cs * st * cr,
    cs * ct
  );
}
/** A point on a planet's visible face (u, v in −1..1 across its disc, as seen) in the planet's own frame: where a
 * surface's `hot` cluster goes so it shows there, for the same spin, tilt and roll. */
export function surfacePoint(u: number, v: number, spin: number, tilt = 0.35, roll = 0): [number, number, number] {
  const z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const p = new THREE.Vector3(u, v, z).applyMatrix3(planetFrame(spin, tilt, roll));
  return [p.x, p.y, p.z];
}

const frame = new THREE.Matrix3();

/** Where a surface point is now, in disc radii. x right, y down.
 * z <= 0 means the mark has turned out of sight. With the same
 * angles as Stage.planet this tracks the shader's rotating map.
 * Pass a scratch vector when following many points. */
export function surfaceView(
  point: readonly [number, number, number],
  spin: number,
  tilt = 0.35,
  roll = 0,
  out = new THREE.Vector3()
) {
  // The frame is orthonormal, so the transpose is its inverse.
  return out.set(...point).applyMatrix3(planetFrame(spin, tilt, roll, frame).transpose());
}
