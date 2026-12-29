// Glass readouts for consoles, panels in the air and instruments on a desk.
// The display and its live marks share a layout, including a sloping panel.
import { clamp, hash, smootherstep, TAU } from '../engine/util';
import { polyPath, rr, type Art, type Pt } from './art';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import { paintGlass } from './instruments';
import { bakeAt, ell } from './props';
import { type Flight, wave } from './motion';
import type { Rig } from './light';
import type { Edge } from './contact';
import type { Stage, DrawOpts } from './stage';

export type Diagram = 'orbit' | 'network' | 'wire' | 'warning' | 'code' | 'bars' | 'pie' | 'ring';
export interface ReadoutOptions {
  diagram?: Diagram;
  light?: string;
  /** Reserve the whole glass for the main image. */
  focus?: boolean;
  /** With a central diagram, replace the small level chart with a
   * second instrument. A focused or full-frame chart takes the page. */
  companion?: Diagram;
  /** Heights in the bar chart (0 to 1), or relative slices of a pie or ring. */
  values?: readonly number[];
  seed?: number;
}

function layout(w: number, h: number, focus = false) {
  if (focus) return { x: w * 0.5, y: h * 0.5, r: Math.min(w, h) * 0.397, tall: h > w };
  const tall = h > w;
  // Keep the larger orbit between the two rails even on a square panel.
  const r = Math.min(Math.min(w, h) * 0.306, Math.max(w, h) * 0.191);
  return { x: tall ? w * 0.5 : w * 0.291, y: tall ? 0.265 * h : 0.48 * h, r, tall };
}

/** 0..w, 0..h. A plain display for a console's draw callback or glass. */
export function paintReadout(c: C2, R: Rig, w: number, h: number, o: ReadoutOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    col = o.light ?? k.holo,
    hot = mixs(col, k.paper, 0.72);
  const alt = R.night > 0.5 ? k.windowWarm : k.slot;
  const { x, y, r, tall } = layout(w, h, o.focus),
    seed = o.seed ?? 41,
    diagram = o.diagram ?? 'orbit';
  const line = (a: Pt, b: Pt, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  };
  const dot = (p: Pt, d: number, color: string) => {
    c.fillStyle = color;
    c.fill(ell(...p, d, d));
  };
  c.save();
  c.clip(rr(0, 0, w, h, 0));
  c.lineJoin = 'round';
  // A frame broken at its corners and three telltales on the upper rail.
  const margin = Math.min(w, h) * 0.062;
  c.fillStyle = css(col, 0.58);
  c.fillRect(margin, margin, w * 0.31, 1.6);
  c.fillStyle = css(hot, 0.44);
  c.fillRect(margin + w * 0.32, margin, w * 0.11, 1.6);
  for (let i = 0; i < 3; i++) dot([w - margin - r * i * 0.122, margin], r * 0.028, i === 0 ? alt : col);
  for (const [u, v] of [
    [margin, h - margin],
    [w - margin, h - margin],
  ] as Pt[]) {
    line([u, v], [u, v - r * 0.14], 2, col);
    line([u, v], [u + Math.sign(w / 2 - u) * r * 0.14, v], 2, col);
  }
  if (diagram === 'code') {
    const dx = w / 42,
      dy = h / 17;
    for (let i = 0; i < 13; i++) {
      const yy = dy * (i + 2);
      c.fillStyle = css(col, 0.36);
      c.fillRect(3 * dx, yy, dx * 0.78, 0.38 * dy);
      if (i === 6 || i === 10) continue;
      let u = 5 + (i % 5 < 2 ? 0 : 2);
      for (let j = 0; j < 2 + hash(seed, i) * 3; j++) {
        const n = Math.min(38 - u, 1 + Math.floor(hash(i + seed, j) * 11));
        if (n <= 0) break;
        c.fillStyle = [col, css(col, 0.54), alt, hot][(i + j * 3) % 4]!;
        c.fill(rr(u * dx, yy, n * dx, 0.46 * dy, 0.09 * dy));
        u += n + 0.66;
      }
    }
    c.restore();
    return;
  }
  if (diagram === 'bars') {
    const left = 0.14 * w,
      top = 0.21 * h,
      ww = 0.74 * w,
      hh = 0.62 * h;
    const points = o.values ?? [0.22, 0.62, 0.47, 0.78, 0.97];
    const dx = ww / Math.max(1, points.length);
    for (let i = 0; i <= 5; i++) {
      const y = top + hh * (1 - i / 5);
      line([left, y], [left + ww, y], 0.011 * h, css(col, i ? 0.37 : 0.76));
      if (i) line([left - 0.06 * w, y], [left - 0.017 * w, y], 0.019 * h, hot);
    }
    points.forEach((v, i) => {
      const x = left + (i + 0.16) * dx,
        d = clamp(v) * hh;
      c.fillStyle = i % 2 ? col : hot;
      c.fillRect(x, top + hh - d, dx * 0.68, d);
      pool(c, x + 0.34 * dx, top + hh - d, dx, 0.34 * h, col, 0.45);
    });
    c.restore();
    return;
  }
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  const polar = (a: number, d: number): Pt => [Math.cos(a) * d, Math.sin(a) * d];
  const arc = (d: number, a: number, b: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, d, a, b);
    c.stroke();
  };
  if (diagram === 'orbit') {
    pool(c, 0, 0, 1.16, 1.16, col, 0.38);
    dot([0, 0], 0.976, css(col, 0.19));
    dot([0, 0], 0.68, css(k.screen, 0.24));
    for (const d of [0.35, 0.68, 0.97]) arc(d, 0, TAU, 0.012, css(col, 0.73));
    for (let i = 0; i < 64; i++) line(polar((i * TAU) / 64, 1.04), polar((i * TAU) / 64, i % 4 ? 1.065 : 1.12), 0.014, col);
    arc(0.68, 1.8, 5.87, 0.1, col);
    arc(0.68, -0.33, 1.59, 0.1, alt);
    dot([0, 0], 0.27, css(col, 0.46));
    dot([0, 0], 0.108, hot);
    for (let i = 0; i < 7; i++) {
      const p = polar(0.23 + (i * TAU) / 7, 0.97);
      line([0, 0], p, 0.012, css(col, 0.63));
      dot(p, i % 2 ? 0.052 : 0.077, i % 3 ? hot : alt);
    }
  } else if (diagram === 'pie' || diagram === 'ring') {
    const shares = o.values ?? [0.15, 0.17, 0.18, 0.26, 0.24];
    const total = shares.reduce((sum, value) => sum + Math.max(value, 0), 0);
    const colors = [mixs(alt, hot, 0.58), mixs(col, k.paper, 0.38), col, k.windowWarm, mixs(col, k.screen, 0.55)];
    pool(c, 0, 0, 1.38, 1.21, col, 0.54);
    let a = -TAU / 4;
    for (const [i, value] of shares.entries()) {
      if (!(value > 0)) continue;
      const b = a + (TAU * value) / total;
      if (diagram === 'ring') {
        // Hide the join at twelve when there is just one slice.
        const gap = shares.length === 1 ? 0 : Math.min(0.028, (b - a) * 0.16);
        arc(0.817, a + gap, b - gap, 0.247, colors[i % colors.length]!);
        a = b;
        continue;
      }
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 0.92, a, b);
      c.closePath();
      c.fillStyle = colors[i % colors.length]!;
      c.fill();
      c.lineWidth = 0.031;
      c.strokeStyle = css(k.screen, 0.82);
      c.stroke();
      a = b;
    }
    if (diagram === 'ring') {
      arc(0.636, 0, TAU, 0.018, css(hot, 0.56));
      dot([0, 0], 0.052, css(k.screen, 0.76));
    } else arc(0.934, 0, TAU, 0.024, hot);
  } else if (diagram === 'network') {
    pool(c, 0, 0, 1.32, 1.22, col, 0.23);
    const pts: Pt[] = [
      [0.06, 0.04],
      [-0.93, -0.48],
      [-0.18, -0.85],
      [0.91, -0.6],
      [1.05, 0.18],
      [0.21, 0.88],
      [-0.81, 0.61],
    ];
    for (let i = 1; i < pts.length; i++) {
      line(pts[i]!, pts[(i % 6) + 1]!, 0.016, css(hot, 0.83));
      line(pts[i]!, pts[0]!, 0.019, col);
    }
    pts.forEach((p, i) => {
      dot(p, i ? 0.115 : 0.16, i % 3 ? col : alt);
      dot([p[0] - 0.023, p[1] - 0.04], 0.046, hot);
    });
  } else if (diagram === 'warning') {
    const alert = mixs(k.warn, k.led, 0.63);
    pool(c, 0, 0.08, 1.63, 1.4, alert, 0.47);
    const p = polyPath([
      [0, -1.02],
      [0.98, 0.77],
      [-0.98, 0.77],
    ]);
    for (const [color, size] of [
      [css(alert, 0.43), 0.23],
      [alert, 0.108],
      [k.lampLight, 0.05],
    ] as const) {
      c.lineWidth = size;
      c.strokeStyle = color;
      c.stroke(p);
    }
    c.lineCap = 'round';
    line([0, -0.4], [0, 0.13], 0.14, k.lampLight);
    dot([0, 0.46], 0.09, k.lampLight);
  } else {
    // A wireframe cube with an inner cell.
    for (const size of [1, 0.47]) {
      const p = (i: number, j: number, l: number): Pt => [size * (i - j) * 0.48, size * ((i + j) * 0.25 + l * 0.56)];
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          line(p(i, j, -1), p(i, j, 1), 0.021, hot);
          line(p(-1, i, j), p(1, i, j), 0.017, col);
          line(p(i, -1, j), p(i, 1, j), 0.017, hot);
        }
    }
  }
  c.restore();
  if (o.focus) {
    c.restore();
    return;
  }
  if (o.companion) {
    // A smaller instrument across the glass. Its own frame and a
    // strip of running lights tie the two together at a distance.
    const mw = tall ? 0.61 * w : 0.31 * w,
      mh = tall ? 0.34 * h : 0.69 * h;
    c.save();
    c.translate((tall ? 0.195 : 0.524) * w, (tall ? 0.54 : 0.135) * h);
    paintReadout(c, R, mw, mh, { focus: true, light: col, diagram: o.companion, seed });
    c.restore();
    for (let i = 0; i < 8; i++) {
      const a = 0.126 + 0.109 * i,
        col2 = i === 2 || i === 4 ? alt : i % 2 ? hot : col;
      c.fillStyle = css(col2, 0.74);
      c.fill(rr(0.043 * w, a * h, 0.018 * w, 0.034 * h, 1.5));
      c.fillRect(0.879 * w, a * h, (0.031 + 0.047 * hash(seed, i)) * w, 0.023 * h);
      c.fillRect(0.881 * w, (a + 0.039) * h, 0.029 * w, 0.009 * h);
      if (!tall) {
        const u = 0.124 + i * 0.099;
        dot([u * w, h * 0.89], r * 0.061, col2);
        if (i < 7) line([u * w, h * 0.89], [(u + 0.099) * w, h * 0.89], 1.6, col);
      }
    }
    c.restore();
    return;
  }
  const left = w * (tall ? 0.11 : 0.56),
    top = h * (tall ? 0.51 : 0.18);
  const cw = w * (tall ? 0.76 : 0.36),
    ch = h * (tall ? 0.21 : 0.31);
  const bars = o.values ?? [0.58, 0.38, 0.79, 0.46, 0.94, 0.78];
  const dx = cw / Math.max(1, bars.length);
  for (let j = 0; j < 4; j++) {
    c.fillStyle = css(col, 0.26);
    c.fillRect(left, top + (j * ch) / 3, cw, 1.3);
  }
  bars.forEach((v, i) => {
    const d = clamp(v) * ch;
    c.fillStyle = i % 4 === 0 ? alt : i % 3 ? col : hot;
    c.fillRect(left + i * dx, top + ch - d, dx * 0.62, d);
  });
  for (let i = 0; i < 4; i++) {
    const yy = top + ch + h * (tall ? 0.047 : 0.087) * (1 + i);
    c.fillStyle = i === 2 ? alt : col;
    c.fillRect(left, yy, cw * 0.077, r * (tall ? 0.104 : 0.069));
    c.fillStyle = css(i % 3 ? col : hot, 0.7);
    c.fillRect(left + cw * 0.12, yy, cw * (0.4 + 0.43 * hash(seed, i)), r * 0.055);
  }
  c.restore();
}

/** A wide instrument in 0..w and 0..h. Give the centre to a project
 * drawing in a square from -1 to +1. Rails, insets and indicators
 * keep the same light as the console even when the subject changes. */
export function paintTelemetry(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    draw?: (c: C2) => void;
    light?: string;
    levels?: readonly number[];
    seed?: number;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    col = o.light ?? k.holo,
    white = mixs(k.paper, col, 0.31),
    warm = k.windowWarm;
  const seed = o.seed ?? 37;
  // Marks of one tone go down together: a screen has over a hundred of them.
  const marks = new Map<string, Path2D>();
  const ink = (x: number, y: number, w: number, h: number, color: string, opacity = 1) => {
    const tone = css(color, Math.round(opacity * 12) / 12);
    let p = marks.get(tone);
    if (!p) marks.set(tone, (p = new Path2D()));
    p.roundRect(x, y, w, h, Math.min(w, h, 7) * 0.32);
  };
  const print = () => {
    for (const [tone, p] of marks) {
      c.fillStyle = tone;
      c.fill(p);
    }
    marks.clear();
  };
  c.save();
  c.clip(rr(0, 0, w, h, 0));
  c.scale(w / 490, h / 275);
  const grid = css(col, 0.139);
  c.fillStyle = grid;
  for (let i = 0; i < 18; i++) c.fillRect(11 + i * 27, 19, 1.1, 230);
  for (let i = 0; i < 9; i++) c.fillRect(12, 28 + 26 * i, 466, 1.2);
  const pane = (x: number, y: number, w: number, h: number) => {
    c.strokeStyle = css(col, 0.52);
    c.lineWidth = 1.64;
    c.stroke(rr(x, y, w, h, 7));
    ink(x, y, w, h, k.screen, 0.29);
  };
  pane(19, 48, 72, 176);
  pane(390, 46, 84, 178);
  print();
  for (let i = 0; i < 7; i++) {
    ink(30, 62 + i * 12, 20 + 32 * hash(i, seed), 3.6, i % 5 ? col : white, 0.5 + 0.5 * hash(seed + 2, i));
    ink(405, 137 + i * 11, 21 + 33 * hash(i, seed + 1), 4, i === 4 ? warm : col, 0.79);
  }
  const levels = o.levels ?? [0.4, 0.68, 0.61, 1, 0.7, 0.95, 0.83];
  for (let i = 0; i < levels.length; i++) {
    const x = 52 / levels.length;
    const h = Math.max(1, clamp(levels[i]!) * 68);
    ink(31 + i * x, 213 - h, 0.68 * x, h, i === 4 ? white : i === 0 ? warm : col);
  }
  for (let i = 0; i < 5; i++) {
    ink(20 + i * 12, 240, 9, 12, i === 3 ? white : col, 0.82);
    ink(421, 20 + i * 7, 45, 2.3, col, 0.31);
  }
  ink(21, 18, 107, 14, warm);
  ink(134, 18, 33, 14, warm);
  ink(175, 18, 71, 5, col, 0.72);
  ink(175, 28, 36, 3.2, white, 0.84);
  for (let i = 0; i < 31; i++) {
    ink(83 + 9.7 * i, 243, 5.6, 9.6, i % 7 === 1 ? warm : i % 4 === 0 ? white : col, 0.29 + 0.71 * hash(i + 66, seed));
  }
  ink(389, 243, 88, 5, warm);
  print();
  c.strokeStyle = col;
  c.lineWidth = 2.2;
  c.stroke(ell(432, 88, 27, 27));
  c.fillStyle = css(col, 0.87);
  c.fill(ell(432, 88, 9, 9));
  c.beginPath();
  c.arc(432, 88, 19, 3.91, 8.62);
  c.stroke();
  c.save();
  c.translate(239, 138);
  c.scale(109, 109);
  if (o.draw) o.draw(c);
  else {
    const lens = c.createRadialGradient(-0.074, -0.04, 0.021, 0.031, 0.011, 0.288);
    lens.addColorStop(0, k.paper);
    lens.addColorStop(0.61, col);
    lens.addColorStop(1, mixs(k.screen, col, 0.21));
    pool(c, 0, 0, 0.95, 0.88, col, 0.68);
    c.rotate(-0.377);
    c.lineWidth = 0.015;
    for (let i = 0; i < 4; i++) {
      const r = 0.492 + i * 0.236,
        b = 0.48 * r;
      c.strokeStyle = i === 2 ? col : css(col, 0.7);
      c.stroke(ell(0, 0, r, b));
      const a = 4.38 + i * 1.921 + hash(i, seed);
      const x = r * Math.cos(a),
        y = b * Math.sin(a);
      c.fillStyle = i % 3 ? white : warm;
      c.fill(ell(x, y, i === 3 ? 0.115 : 0.066, i === 3 ? 0.115 : 0.066));
    }
    c.fillStyle = lens;
    c.fill(ell(0, 0, 0.27, 0.27));
    c.save();
    c.clip(ell(0, 0, 0.27, 0.27));
    c.fillStyle = css(k.screen, 0.29);
    c.fill(
      new Path2D(
        'M-.4 -.08 L-.12 -.13 Q-.05 -.08 -.019 -.1 L.04 -.008 L-.17 .122 L-.28 .064Z M.22 -.11 Q-.22 .035 .021 .31 L.35 .31Z'
      )
    );
    c.restore();
    c.strokeStyle = white;
    c.stroke(ell(0, 0, 0.27, 0.27));
    c.lineWidth = 0.011;
    c.stroke(ell(0, 0, 0.34, 0.122));
  }
  c.restore();
  c.restore();
}

export interface PanelOptions extends ReadoutOptions {
  tint?: string;
  /** Extra veil of the tint behind the diagram, from 0 to 1. */
  frost?: number;
  slant?: number;
  tilt?: number;
  res?: number;
  /** Paint a custom display in place of the diagram. */
  draw?: (c: C2) => void;
}

/** Centre the glass at (x,y). Slant and tilt are slopes. point maps
 * fractions of the glass to stage coordinates before the camera. */
export class Panel {
  private art: Art;
  private col: string;
  constructor(
    R: Rig,
    readonly w: number,
    readonly h: number,
    private o: PanelOptions = {}
  ) {
    const dx = Math.abs(o.slant ?? 0) * h,
      dy = Math.abs(o.tilt ?? 0) * w;
    this.col = o.light ?? R.c.holo;
    this.art = bakeAt(
      w + dx + 30,
      h + dy + 30,
      (w + dx) / 2 + 15,
      (h + dy) / 2 + 15,
      (c) => {
        c.transform(1, o.tilt ?? 0, o.slant ?? 0, 1, 0, 0);
        c.translate(-w / 2, -h / 2);
        paintGlass(c, R, w, h, o.draw ?? ((ctx) => paintReadout(ctx, R, w, h, o)), {
          light: this.col,
          tint: o.tint,
          frost: o.frost,
        });
      },
      { res: o.res ?? 1.2 }
    );
  }
  point(x: number, y: number, u: number, v: number): Pt {
    const a = (u - 0.5) * this.w,
      b = (v - 0.5) * this.h;
    return [x + a + (this.o.slant ?? 0) * b, y + b + (this.o.tilt ?? 0) * a];
  }
  /** A mark along a straight rim, e.g. for pin. Keep fingers away
   * from the rounded corners. t runs rightwards or downwards. */
  edge(x: number, y: number, t: number, side: 'top' | 'bottom' | 'left' | 'right' = 'top'): Edge {
    const up = this.o.tilt ?? 0,
      skew = this.o.slant ?? 0;
    switch (side) {
      case 'top':
        return { point: this.point(x, y, t, 0), normal: [up, -1] };
      case 'bottom':
        return { point: this.point(x, y, t, 1), normal: [-up, 1] };
      case 'left':
        return { point: this.point(x, y, 0, t), normal: [-1, skew] };
      case 'right':
        return { point: this.point(x, y, 1, t), normal: [1, -skew] };
    }
  }
  /** Power drives the indicators. Gain brightens the printed glass
   * itself, including a custom display. On a table, spill lights up
   * the bottom edge and the surface underneath it. */
  draw(st: Stage, x: number, y: number, t: number, o: DrawOpts & { power?: number; gain?: number; spill?: number } = {}) {
    st.sprite(this.art, x, y, o);
    const a = (o.alpha ?? 1) * clamp(o.power ?? 1);
    if (!a) return;
    const p = (u: number, v: number) => this.point(x, y, u, v);
    if (o.spill && o.spill > 0) {
      const [u, v] = p(0.5, 1),
        tilt = this.o.tilt ?? 0;
      const scale = Math.sqrt(1 + tilt * tilt),
        width = this.w * scale;
      const size = Math.min(this.w, this.h),
        d = size * 0.095;
      const glow = { ...o, alpha: a, gain: o.spill, rot: Math.atan(tilt) };
      st.glow(u, v, 0.66 * width, this.col, { ...glow, ry: 0.09 * size });
      st.rect(u, v, width - 2 * d, 0.018 * size, this.col, { ...glow, add: 0.83, gain: 2.1 * o.spill });
      for (let end = -1; end <= 1; end += 2) {
        const dx = end * (0.5 * this.w - d / scale);
        const x = u + dx,
          y = v + tilt * dx;
        st.glow(x, y, 4 * d, this.col, glow);
        st.glow(x, y + 2.8 * d, 1.3 * d, this.col, { ...glow, rot: 0, ry: 5.7 * d, alpha: 0.52 * a });
      }
    }
    if (this.o.draw) return;
    if (!this.o.diagram || this.o.diagram === 'orbit') {
      const { x: u, y: v, r } = layout(this.w, this.h, this.o.focus),
        angle = t * 1.31;
      const lamp = p((u + r * 0.68 * Math.cos(angle)) / this.w, (v + r * 0.68 * Math.sin(angle)) / this.h);
      st.glow(...lamp, r * 0.36, this.col, { ...o, alpha: a * 0.89 });
      st.disc(...lamp, r * 0.068, this.col, { ...o, add: 0.82, gain: 2.4, alpha: a });
    }
    st.glow(...p(0.05, 0.94), this.h * 0.4, this.col, { ...o, alpha: a * 0.27 });
    if (this.o.diagram === 'warning') {
      const q = layout(this.w, this.h, this.o.focus);
      st.glow(...p(q.x / this.w, q.y / this.h), q.r * 1.7, this.col, { ...o, alpha: a * (0.19 + 0.14 * Math.sin(5 * t)) });
    }
  }
}

export interface OrbitOptions {
  /** Orbit radius relative to the object at the centre. */
  radius?: number;
  /** Tilt above edge-on, and the direction of the long axis, in radians. */
  tilt?: number;
  roll?: number;
  /** Angle at t=0 and radians per second. Negative rates reverse travel. */
  phase?: number;
  rate?: number;
  /** Number of equally spaced lights. Zero draws just the path. */
  marks?: number;
  light?: string;
}

/** A ring for a projection, planet or illustration. Pass t in seconds.
 * Its two halves let the middle drawing hide the far arc and markers.
 * Keep the instance on the scene. Only the positions change per frame. */
export class Orbit {
  private readonly radius: number;
  private readonly phase: number;
  private readonly rate: number;
  private readonly marks: number;
  private readonly light?: string;
  private readonly u: Pt;
  private readonly v: Pt;
  private readonly z: number;
  private readonly half: Pt[] = [];
  private readonly points: Pt[] = [];

  constructor(o: OrbitOptions = {}) {
    this.radius = o.radius ?? 1.43;
    this.phase = o.phase ?? 0;
    this.rate = o.rate ?? 0.93;
    this.marks = Math.max(0, Math.floor(o.marks ?? 1));
    if (!Number.isFinite(this.marks)) throw Error('Give a finite number of orbit markers');
    this.light = o.light;
    const a = o.roll ?? -0.24,
      b = clamp(o.tilt ?? 0.36, -Math.PI / 2, Math.PI / 2);
    this.u = [Math.cos(a), Math.sin(a)];
    this.v = [-this.u[1] * Math.sin(b), this.u[0] * Math.sin(b)];
    this.z = Math.cos(b);
    for (let i = 0; i <= 48; i++) {
      this.half.push(this.local((i * Math.PI) / 48));
      this.points.push([0, 0]);
    }
  }
  private local(a: number): Pt {
    const x = this.radius * Math.cos(a),
      y = this.radius * Math.sin(a);
    return [this.u[0] * x + this.v[0] * y, this.u[1] * x + this.v[1] * y];
  }
  /** A mark that a hand, camera or signal can follow. z grows toward us. */
  at(x: number, y: number, r: number, t: number, i = 0) {
    const a = t * this.rate + this.phase + (i * TAU) / Math.max(1, this.marks);
    const p = this.local(a);
    return { x: x + r * p[0], y: y + r * p[1], z: r * this.radius * this.z * Math.sin(a) };
  }
  draw(st: Stage, R: Rig, x: number, y: number, r: number, t: number, side: 'far' | 'near', o: DrawOpts = {}) {
    const alpha = o.alpha ?? 1;
    if (!(r > 0 && alpha > 0)) return;
    const front = side === 'near',
      d = front ? r : -r;
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i]!,
        q = this.half[i]!;
      p[0] = x + d * q[0];
      p[1] = y + d * q[1];
    }
    const col = this.light ?? R.c.holo,
      width = Math.max(0.8, r * 0.011);
    st.line(this.points, width, col, { ...o, alpha: alpha * 0.84, add: 0.67, gain: 1.72, fillet: false });
    for (let i = 0; i < this.marks; i++) {
      const p = this.at(x, y, r, t, i);
      if (front !== p.z >= 0) continue;
      const s = Math.max(2, r * 0.054);
      st.glow(p.x, p.y, s * 4.2, col, { ...o, alpha: alpha * 0.7 });
      st.disc(p.x, p.y, s * 1.58, col, { ...o, alpha: alpha * 0.57 });
      st.ring(p.x, p.y, s * 1.74, width, col, { ...o, add: 0.5, gain: 2 });
      st.disc(p.x, p.y, s * 0.78, R.c.paper, { ...o, gain: 1.45 });
    }
  }
}

export interface ProjectionOptions extends DrawOpts {
  /** Motion and occlusion around the projected subject. */
  orbits?: readonly Orbit[];
  /** 0 off, 1 fully extended. Height is from the lamp to the centre. */
  open?: number;
  height?: number;
  spin?: number;
  light?: string;
  seed?: number;
  draw?: (x: number, y: number, r: number, layer: DrawOpts) => void;
}

/** Position of the image and light before it draws, for actors
 * behind the display to watch it or take its light in their eyes. */
export function projectionAt(R: Rig, x: number, y: number, r: number, o: ProjectionOptions = {}) {
  const u = clamp(o.open ?? 1);
  return {
    x,
    y: y - (o.height ?? r * 1.52) * u,
    r: 4.32 * r,
    color: o.light ?? R.c.holo,
    k: u * (o.alpha ?? 1),
    depth: o.depth,
  };
}

/** A live tabletop projection. Origin at the lamp. Raise a map,
 * an Art, or a custom drawing on the beam. Return the light at the
 * centre for the eyes and for nearby surfaces. */
export function drawProjection(st: Stage, R: Rig, x: number, y: number, r: number, t: number, o: ProjectionOptions = {}) {
  const { depth, haze, screen, clip } = o,
    k = R.c,
    a = o.alpha ?? 1;
  const source = projectionAt(R, x, y, r, o);
  const u = clamp(o.open ?? 1),
    { color, y: cy } = source,
    h = y - cy;
  if (!(r > 0 && u > 0 && a > 0)) return source;
  const layer = { depth, haze, screen, clip, alpha: a };
  const light = { ...layer, add: 0.82, gain: 1.64 };
  const power = Math.min(1, u * 4) * a;
  const width = Math.max(1, r * 0.018);
  // Three low rings and a pulse travelling away from the lamp.
  st.glow(x, y, 1.32 * r, color, { ...layer, ry: r * 0.46, alpha: power * 0.78 });
  for (const q of [0.33, 0.62, 1.13]) st.ring(x, y, r * q, width, color, { ...light, ry: r * q * 0.196, alpha: power });
  const cycle = t * 0.8 - Math.floor(t * 0.8);
  st.ring(x, y, r * (0.17 + cycle), width * 1.9, k.paper, {
    ...light,
    ry: r * (0.17 + cycle) * 0.196,
    alpha: Math.sin(Math.PI * cycle) ** 2 * power * 0.67,
  });
  const radius = r * u;
  const stem = { ...light, alpha: power * 0.62 };
  st.rect(x, cy + h * 0.5, width, h, k.paper, stem);
  st.glow(x, cy + h * 0.5, r * 0.54, color, { ...layer, ry: h, alpha: power * 0.34 });
  for (let i = 0; i < 19; i++) {
    const q = i * 4.311,
      v = t * (0.48 + 0.32 * Math.sin(q)) + i * 0.17;
    const p = v - Math.floor(v),
      size = Math.sin(p * Math.PI);
    const shift = Math.cos(q + t * 0.75) * (0.32 + p * 0.97) * radius;
    st.rect(x + shift, y - h * p, width * 0.84, Math.max(1, 0.09 * radius * size), i % 5 ? color : k.windowWarm, {
      ...light,
      alpha: power * size * 0.73,
    });
  }
  st.glow(x, cy, 2.1 * radius, color, { ...layer, alpha: power * 0.31 });
  if (o.orbits) for (const path of o.orbits) path.draw(st, R, x, cy, radius, t, 'far', layer);
  if (o.draw) o.draw(x, cy, radius, layer);
  else
    st.planet(x, cy, radius, {
      ...layer,
      atm: 0.114,
      rimFloor: 0.76,
      glowFloor: 0.42,
      rimK: 0.92,
      glowK: 0.58,
      warm: k.paper,
      atmosphere: color,
      surface: {
        map: 'earth',
        ocean: mixs(k.moduleTop, color, 0.27),
        land: mixs(k.paper, color, 0.66),
        grid: k.paper,
        spin: o.spin ?? t * 0.32,
        tilt: 0.15,
        roll: 0.13,
        meridians: 18,
      },
      light: [-0.45, -0.49, 0.51],
      seed: o.seed ?? 3,
    });
  if (o.orbits) for (const path of o.orbits) path.draw(st, R, x, cy, radius, t, 'near', layer);
  return source;
}

/** Keep a moving mark readable over an illustrated background.
 * The outer edge is opaque even against a bright lamp. A pulse
 * outlives the landing. Flight.from and Flight.to can carry the
 * light at either end. */
export function drawSignal(
  st: Stage,
  R: Rig,
  flight: Flight,
  t: number,
  o: DrawOpts & { r?: number; color?: string; trail?: number; pulse?: number } = {}
) {
  const p = flight.point(t);
  const a = (o.alpha ?? 1) * (flight.from ? 1 : smootherstep(flight.start - 0.28, flight.start, t));
  const size = o.r ?? 10;
  if (a <= 0 || size <= 0) return p;
  const { x, y } = p,
    { depth, haze, clip, screen } = o,
    k = R.c;
  const base = { depth, haze, clip, screen, alpha: a };
  const col = o.color ?? k.spark;
  const trail = o.trail ?? 0.269;
  const age = t - flight.end;
  const hit = wave(age, -0.062, p, p, { attack: 0.063, decay: 0.51 }).flash * (o.pulse ?? 1);
  const m = 1 - smootherstep(0.075, 0.51, age);
  const r = size * (0.64 + 0.36 * m + hit * 0.37);
  if (trail > 0 && t > flight.start && age < trail) {
    const pts = flight.wake(t, trail);
    st.line(pts, size * 1.91, k.ink, { ...base, alpha: a * 0.63 });
    st.line(pts, size * 1.47, col, base);
    st.line(pts, size * 0.49, k.lampLight, { ...base, add: 0.66 });
  }
  const power = m * (flight.from ? smootherstep(flight.start - 0.46, flight.start, t) : 1);
  if (power > 0) {
    st.glow(x, y, 6.7 * r, col, { ...base, alpha: a * power * 0.57 });
    st.sparkle(x, y, 3.46 * r, k.lampLight, { ...base, alpha: a * power * 0.88 });
  }
  if (age >= 0 && hit > 0) {
    const rad = size * (0.52 + 8.72 * smootherstep(-0.07, 0.62, age));
    st.ring(x, y, rad, size * 0.36, k.lampLight, { ...base, alpha: a * hit, add: 0.77 });
  }
  st.disc(x, y, r * 1.176, k.ink, base);
  st.disc(x, y, r, col, base);
  st.disc(x, y, r * 0.615, k.sun, base);
  st.disc(x - r * 0.11, y - r * 0.16, r * 0.345, k.paper, { ...base, add: 0.57, gain: 1.64 });
  return p;
}
