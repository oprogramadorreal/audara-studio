// Adapt one house palette to a character with a different silhouette.
// The face and limbs still use the cast's painters. Coordinates are
// local to the middle of the bell, including the incoming envelope.
import * as N from '../../../src/nutlight';
import { k, gold, mint, plum, stamp } from './paint';

const peach = '#ff8879',
  pink = '#fa5790',
  wine = '#941877',
  violet = '#42248e',
  lilac = '#c89efc';
const f = N.coat(pink, { shade: wine, deep: violet, light: peach, cream: k.paper, tailStrand: k.lampLight }, N.FUR.coral);
const slide = N.smootherstep,
  s = 0.0075;
const start = 9.631,
  caught = 10.589;
const pulse = (t: number) => Math.sin(5.32 * t + 0.45);
const enter = (t: number) => slide(8.722, 10.18, t);
const joy = (t: number) => slide(caught, caught + 0.33, t);
const ring = (t: number) => Math.sin(Math.PI * slide(caught, caught + 0.925, t));
const at = (t: number) => ({
  x: 5.503 + 0.196 * Math.sin(t * 3.229) + 1.352 * (1 - enter(t)),
  y: 2.771 - 4.384 * (1 - enter(t)) + 0.138 * pulse(t) + 0.175 * ring(t),
});
const base = (t: number) => 153 - 13 * joy(t) + 3.7 * pulse(t - 0.22);
const socket = (t: number) => {
  const p = at(t);
  return { x: p.x, y: p.y - base(t) * s };
};
const startAt = { x: 2.77, y: 1.031 };
const flight = new N.Flight(
  N.Path.bezier(startAt, { x: 3.141, y: 2.426 }, { x: 4.14, y: 1.328 }, socket(caught)),
  start,
  caught,
  { to: socket, launch: 0.258, brake: 0.335, sight: 0.018 }
);

function bell(c: N.C2, t: number) {
  const beat = pulse(t - 0.082),
    a = ring(t),
    lit = joy(t);
  const sx = 1 - 0.051 * beat + 0.036 * a;
  c.save();
  c.scale(sx, 1 - 0.93 * (sx - 1));
  const cap = new Path2D(
    'M-173 15 C-183 -70 -129 -168 -19 -177 C87 -186 172 -112 172 -1 Q180 62 132 59 Q118 88 87 76 Q55 104 16 86 Q-17 100 -43 78 Q-85 98 -107 66 Q-168 82 -173 15Z'
  );
  c.fillStyle = N.lgrad(c, -32, -169, 47, 99, [
    [0, mint],
    [0.1, k.lampLight],
    [0.29, peach],
    [0.65, pink],
    [0.846, wine],
    [1, violet],
  ]);
  c.fill(cap);
  c.save();
  c.clip(cap);
  N.pool(c, 22, -115, 122, 118, k.lampLight, 0.63);
  c.fillStyle = N.css(violet, 0.18);
  c.fill(new Path2D('M36 -193 C125 -169 120 -42 104 -12 Q84 48 7 114 L235 121 V-217Z'));
  c.fillStyle = N.css(wine, 0.29);
  c.fill(new Path2D('M-186 -79Q-146 64 -38 45Q109 51 185 -92L192 113H-203Z'));
  c.fillStyle = N.css(k.paper, 0.32);
  c.fill(new Path2D('M-165 -69Q-54 -188 144 -74Q72 -211 -63 -179Z'));
  c.lineWidth = 5;
  c.strokeStyle = N.css(mint, 0.89);
  c.stroke(cap);
  // Two soft arcs under the eyes and an upper row of dapple.
  c.fillStyle = N.lgrad(c, -12, -104, 30, 66, [
    [0, k.paper],
    [0.45, '#ffd3ad'],
    [1, peach],
  ]);
  c.fill(new Path2D('M-139 12Q-151 -44 -109 -80Q-70 -109 -35 -70Q11 -95 37 -56C70 -19 49 43 -5 63C-67 82 -131 60 -139 12'));
  for (let i = 0; i < 15; i++) {
    const u = 3.53 + i * 0.163,
      x = 160 * Math.cos(u),
      y = 144 * Math.sin(u);
    const r = 3 + Math.pow(N.hash(i, 19), 1.72) * 11;
    c.fillStyle = N.css(i % 2 ? mint : k.lampLight, 0.56 + 0.33 * lit);
    c.fill(N.ell(x, y, r * 0.66, r, u - 1.57));
  }
  for (const x of [71, 97, 124]) {
    const y = -53 + (x - 71) * 0.29;
    c.fillStyle = N.css(mint, 0.87);
    c.fill(N.ell(x, y, 7, 9, 0.43));
    c.fill(N.ell(x - 8, y + 19, 3.4, 4, 0.43));
  }
  c.fillStyle = N.css(mint, 0.86);
  c.fill(N.ell(79, -135, 28, 12, 0.474));
  c.fill(N.ell(115, -111, 7, 6, 0.7));
  for (const x of [-119, 34]) N.pool(c, x, 14, 31, 18, pink, 0.83);
  c.restore();
  const p = N.alive(
    N.express(
      { ...N.POSE.stand, turn: 0.28 - 0.18 * lit },
      {
        lookX: 0.56 - 0.32 * lit,
        lookY: 0.58 + 0.26 * (1 - lit),
        wide: 0.34 + 0.51 * a,
        open: 0.245 + 0.46 * a,
        smile: 0.326 + 0.67 * lit,
      }
    ),
    t,
    76
  );
  const q = N.faceInk(f, p);
  c.translate(-42, -21);
  c.scale(-0.96, 0.96);
  c.translate(-0.5 * (q.near[0] + q.far[0]), -0.5 * (q.near[1] + q.far[1]));
  q.eyes(c);
  q.mouth(c);
  c.restore();
}

function feelers() {
  const strands = Array.from(
    { length: 9 },
    (_, i) =>
      new N.Strand(164 + N.hash(i, 811) * 96, (u) => (i % 2 ? 17 : 10) * (1 - 0.72 * u) + 3 * Math.sin(Math.PI * u) ** 2)
  );
  return (c: N.C2, t: number) => {
    for (let i = 0; i < strands.length; i++) {
      const d = (i - 4) / 4,
        l = strands[i]!;
      const x = 138 * d * (1 - 0.043 * pulse(t));
      l.bend(
        t,
        [x, 22],
        (v, u) =>
          Math.PI / 2 -
          d * 0.24 +
          0.41 * Math.sin(v * 3 + i * 1.391 + u * 9) +
          0.21 * Math.sin(4.56 * v - 7 * u - i) +
          0.127 * pulse(v + 0.31) -
          0.32 * (1 - enter(v)),
        0.58
      );
      const a = l.shape();
      c.fillStyle = N.lgrad(c, x, 23, l.tip.x, l.tip.y, [
        [0, violet],
        [0.38, i % 2 ? wine : lilac],
        [0.747, i % 2 ? pink : peach],
        [1, mint],
      ]);
      c.fill(a);
      c.save();
      c.clip(a);
      c.strokeStyle = N.css(k.paper, 0.44);
      c.lineWidth = 2.9;
      c.stroke(a);
      c.fillStyle = N.css(mint, 0.59);
      for (let j = 10; j < 27; j += 4) {
        const m = l.knots[j]!;
        c.fill(N.ell(m.x + 0.31 * m.r, m.y, m.r * 0.265, m.r * 0.27));
      }
      c.restore();
      c.fillStyle = mint;
      c.fill(N.ell(l.tip.x, l.tip.y, l.tip.r * 1.18, l.tip.r * 1.18));
    }
  };
}

// A cut between the front and back of the grip is safe only
// while the fingertip clears the paper. Check both sides at the
// change, then follow both attachments through the whole lift.
export function checkDelivery() {
  N.rehearse(start, 12, (t) => {
    const { letter, arms } = delivery(t);
    for (const { d, e, grip } of arms) {
      const { point, normal } = letter.edge([d * 74, 0], [d, 0]);
      const clear = (e[0] - point[0]) * normal[0] + (e[1] - point[1]) * normal[1];
      if (Math.abs(t - 10.4) < 0.005 && clear <= 17) throw Error('tip inside paper at layer change');
      if (t >= caught && Math.hypot(e[0] - grip[0], e[1] - grip[1]) > 0.001) throw Error('grip slipped');
    }
    for (const d of [-1, 1]) {
      const [x, y] = letter.point([d * 74, -47]);
      if (Math.abs(x + 36) < 122 && y < 63) throw Error('letter over face');
      if (x < -448) throw Error('letter outside drawing');
    }
  });
}
// A single attachment supplies the art and both grips. Transfer
// from the flight to the moving socket without a second drawing.
const z = -7.88;
function delivery(t: number) {
  const p = at(t),
    send = flight.at(t);
  const angle = 0.151 * Math.sin(Math.PI * send.u) - 0.151 * Math.sin(N.TAU * send.u);
  const letter = new N.Attachment([(send.x - p.x) / s, (p.y - send.y) / s], angle, 0.41 + 0.59 * slide(0, 0.71, send.u));
  const take = slide(caught - 0.221, caught, t);
  const reach = slide(9.43, 10.293, t) * (1 - take);
  const arm = (d: -1 | 1) => {
    const grip = letter.point([d * 67, 4]);
    const arc = (d < 0 ? 57 : 3) * reach;
    const a: N.Pt = [d * 91, 23],
      b: N.Pt = [d * (121 - 17 * take) - arc, 166 + 11 * take];
    const e: N.Pt = [N.lerp(d * 83, grip[0], take) - arc, N.lerp(137 + 19 * reach, grip[1], take)];
    return { a, b, e, grip, d };
  };
  return { p, send, letter, arms: [arm(-1), arm(1)] };
}
function paper(c: N.C2) {
  stamp(c, 0, 0, 144, k.paper, plum);
  c.fillStyle = plum;
  c.fill(N.ell(0, 11, 12, 12));
  c.fillStyle = pink;
  c.fill(N.ell(0, 10, 11, 11));
  c.fillStyle = k.lampLight;
  c.fill(new Path2D('M-1 16C-5 11 -9 7 -5 5Q-2 4 0 8Q6 1 7 9Q6 12 -1 16Z'));
}
export function guest(st: N.DepthStage) {
  const card = st.drawing(798 * s, [0, 0, z], {
    size: [798, 646],
    origin: [484, 271],
    res: 0.914,
    facing: 'fixed',
    castShadow: false,
    occlude: false,
  });
  const tentacles = feelers();
  const focus = card.mesh.position.clone();
  const hidden = { draw: () => {}, focus };
  return (t: number) => {
    card.mesh.visible = t > 8.722;
    if (!card.mesh.visible) return hidden;
    const { p, send, letter, arms } = delivery(t);
    card.mesh.position.set(p.x, p.y, z);
    // Follow the dispatch light with the eyes, then lift to the reply.
    focus.set(send.x, send.y, z).lerp(card.mesh.position, slide(caught, caught + 0.34, t));
    const ink = (c: N.C2) => {
      tentacles(c, t);
      for (const { a, b, e, d } of arms) {
        N.paintLimb(c, f, a, b, e, [17, 13, 12], { side: d });
      }
      bell(c, t);
      const tip = ({ e, d }: (typeof arms)[number]) => {
        N.pool(c, e[0] - d * 4, e[1] + 5, 18, 15, plum, 0.57 * slide(caught - 0.096, caught, t));
        c.fillStyle = N.lgrad(c, e[0], e[1] - 10, e[0], e[1] + 10, [
          [0, k.paper],
          [0.4, peach],
          [0.92, pink],
          [1, wine],
        ]);
        c.fill(N.ell(e[0] - d * 3, e[1], 13, 11, d * 0.43));
        c.fillStyle = mint;
        c.fill(N.ell(e[0] - d * 6, e[1] - 5, 4, 3));
      };
      // The left tip passes behind the moving sheet. Roll it over the
      // edge only when the envelope is already between the two hands.
      if (t < 10.4) tip(arms[0]!);
      if (t >= start) letter.paint(c, paper);
      if (t >= 10.4) tip(arms[0]!);
      tip(arms[1]!);
    };
    const draw = () => {
      card.paint(st, (x, y) => {
        st.glow(x, y, 266, lilac, { gain: 0.36 + 0.69 * ring(t), lands: 0 });
        if (t >= start)
          st.glow(x + letter.pivot[0], y + letter.pivot[1], 134, gold, { gain: 0.59 + 0.25 * ring(t), lands: 0 });
        st.sprite(st.redraw(751, 560, 451, 207, 0.914, ink), x, y);
        st.glow(x, y + base(t), 133, gold, { gain: 0.33 * ring(t), lands: 0 });
      });
    };
    return { draw, focus };
  };
}
