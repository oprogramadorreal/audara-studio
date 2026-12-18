import * as N from '../../../src/nutlight';
import { R, k, mint, brass, ink, gold, stamp } from './paint';

// One path in floor coordinates (x,z). Both the baked inlay and
// the travelling light read it, regardless of camera or resolution.
const line = N.Path.bezier({ x: 2.36, y: 0.836 }, { x: 3.625, y: 0.825 }, { x: 2.69, y: -2.642 }, { x: 2.69, y: -5.935 });
const wire = new N.Flight(line, 8.701, 9.345, { launch: 0.111, brake: 0.082 });
const scale = 132,
  cx = 2.69,
  cz = -2.56;
function inlay(c: N.C2) {
  c.save();
  c.scale(scale, scale);
  c.translate(-cx, -cz);
  N.moulding(c, R, line, 0.137, {
    color: ink,
    lit: brass,
    dark: k.wallShade,
    gloss: 0.44,
    collars: [0.12, 0.28, 0.48, 0.79, 0.96],
  });
  N.moulding(c, R, line, 0.059, { color: k.beamLit, lit: mint, gloss: 0.52, shadow: 0 });
  for (let i = 1; i <= 25; i++) {
    const p = line.atU(i / 26);
    c.fillStyle = k.metalLit;
    c.fill(N.ell(p.x, p.y, 0.027, 0.027));
  }
  c.restore();
}

const fixed = { facing: 'fixed', castShadow: false, occlude: false } as const;
export function signal(st: N.DepthStage, lid: N.Support, panel: N.Support, floor: ReturnType<N.DepthStage['place']>) {
  const cable = N.bakeAt(161, 936, 72, 468, inlay, { res: 1.94 });
  st.place(cable, 161 / scale, [cx, 0.001, cz], { facing: 'ground', order: -18, soft: true });
  const key = st.decal(lid, 'top', [362, 238], { res: 0.82 });
  const display = st.decal(panel, 'front', [356, 248], { res: 0.94 });
  st.mirror(display, floor, { opacity: 0.31, fade: 0.621 });
  const track = st.drawing(242 / scale, [cx, 0.003, cz], {
    ...fixed,
    facing: 'ground',
    size: [242, 996],
    res: 0.825,
    order: -7,
  });
  const slot = st.drawing(1.63, [cx, 0.885, -5.882], { ...fixed, size: [326, 384], res: 0.745, order: 1 });
  const icon = N.bakeAt(132, 88, 66, 44, (c) => stamp(c, 0, 0, 128, k.paper, ink), { res: 0.68 });
  const focus = slot.mesh.position.clone();
  return (t: number, tap: N.Strike, shut: number) => {
    const shine = Math.sin(Math.PI * shut);
    key.mesh.visible = tap.glow > 0 || shine > 0.0001;
    display.mesh.visible = tap.glow > 0;
    track.mesh.visible = t >= 8.689 && t < 9.69;
    slot.mesh.visible = t >= 9.24 && t < 10.51;
    const arrival = N.smootherstep(9.31, 9.52, t);
    const pulse = N.window01(t, 9.265, 9.984, 0.214, 0.383);
    const w = wire.point(t);
    focus.set(w.x, 0.036 + 1.094 * arrival, w.y);
    const draw = () => {
      if (!key.mesh.visible) return;
      key.paint(st, () => {
        if (shine > 0.0001) {
          st.rect(181, 225, 337, 8, mint, { r: 4, gain: 2.7, alpha: shine });
          st.glow(53 + 256 * shut, 221, 85, k.lampLight, { gain: 1.73 * shine, lands: 0 });
        }
        if (!tap.glow) return;
        st.disc(181, 119, 63, k.lampLight, { gain: 0.78 + 1.3 * tap.light, alpha: tap.glow * 0.67 });
        st.glow(181, 119, 120, gold, { gain: 0.61 * tap.light, lands: 0 });
      });
      if (display.mesh.visible)
        display.paint(st, () => {
          for (let i = -3; i <= 3; i++) {
            const x = 178 + i * 23;
            const { rise, flash } = N.wave(
              t,
              8.422,
              { x: -3, y: 0 },
              { x: i, y: 0 },
              { speed: 21, attack: 0.064, decay: 0.34 }
            );
            if (!rise) continue;
            st.rect(x, 197, 10, 15, mint, { gain: 1.2 + flash, r: 5, alpha: rise });
            st.glow(x, 197, 29, k.slot, { gain: 0.35 + 0.74 * flash, alpha: rise, lands: 0 });
          }
          st.glow(178, 108, 126, gold, { gain: 0.28 * tap.light, lands: 0 });
        });
      if (track.mesh.visible)
        track.paint(st, (x, y) => {
          const trail = wire.wake(t, 0.19, 18);
          for (const p of trail) {
            p.x = x + (p.x - cx) * scale;
            p.y = y + (p.y - cz) * scale;
          }
          st.line(trail, 38, gold, { add: 1, feather: 19, gain: 0.619 });
          st.line(trail, 12, mint, { gain: 1.679 });
          const a = x + (w.x - cx) * scale,
            b = y + (w.y - cz) * scale;
          const power = N.window01(t, 8.693, 9.436, 0.094, 0.131);
          st.glow(a, b, 52, gold, { gain: 1.57 * power, lands: 0 });
          st.disc(a, b, 8.5, mint, { gain: 2.14, alpha: power });
        });
      if (slot.mesh.visible)
        slot.paint(st, (x, y) => {
          const alpha = arrival * (1 - N.smootherstep(9.712, 9.844, t));
          const lit = arrival * (1 - N.smootherstep(9.88, 10.51, t));
          st.glow(x, y + 168 - 216 * arrival, 121, gold, { gain: 1.38 * pulse, lands: 0 });
          st.rect(x, y - 48, 171, 85, ink, { alpha: lit, r: 9 });
          st.rect(x, y - 48, 162, 78, k.slot, { alpha: alpha * 0.44 + lit * 0.106, r: 7 });
          st.sprite(icon, x, y - 48, { scale: 0.77, alpha });
        });
    };
    return { focus, draw };
  };
}
