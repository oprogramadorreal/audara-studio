// the earlier shared props (part of the Nutlight kit: scenes import from './index'): painters (Canvas2D, once, in a
// scene's fields or init()) and live draws (every frame, on the Stage) that every location uses — foliage and clouds,
// screens with illuminated code that types, a router, the glowing cable and conduits with their data packets, lamps
// with cones of light, plants, frames, a chair, a mug. Colours come from the rig (R.c.*), never typed here.
import { bake, polyPath, smooth, rr, type Art, type Pt } from './art';
import { airNight, css, gain, lin, mixs, type Col } from './color';
import { Path } from './motion';
import type { Stage, DrawOpts } from './stage';
import type { CylData } from './structures';
import { GLOW3, type Rig } from './light';
import { moonSeas } from './live';
import { clamp, hash, lerp, mod, mulberry32, smoothstep, smootherstep, TAU, type V2 } from '../engine/util';

type C2 = CanvasRenderingContext2D;
export const ell = (x: number, y: number, rx: number, ry: number, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
export function lgrad(c: C2, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [k, col] of stops) g.addColorStop(k, col);
  return g;
}
export function rgrad(c: C2, x: number, y: number, r: number, stops: [number, string][], r0 = 0) {
  const g = c.createRadialGradient(x, y, r0, x, y, r);
  for (const [k, col] of stops) g.addColorStop(k, col);
  return g;
}

// ------------------------------------------------------------------------------------------------------------
// Foliage (the references: plants frame the shot and step back in planes). Near the camera, heads of big broad
// leaves from one root (long blades on request), most of them plain and dark, about one in four a step lighter in
// two flat tones split along its fold. In the middle distance a bush is one mass of clumps edged with small leaf
// tips of mixed size, with clusters of lit leaves along its top. Behind them the pines are saw-toothed firs with a lit
// side, a dark side and a stem.
// ------------------------------------------------------------------------------------------------------------
/** A step deeper: a colour's own shade (a multiply, so it holds under any rig). */
const deepen = (col: string, k: number) => mixs(col, '#000000', k);
/** Fill `col` over the part of `shape` that `less` leaves uncovered: with `less` the same shape moved a little, a rim
 * or a plane on one side of it, crisp on both its edges. */
function fillLess(c: C2, shape: Path2D, less: Path2D, col: string | CanvasGradient) {
  const cut = new Path2D(), B = 1e5;
  cut.rect(-B, -B, 2 * B, 2 * B); cut.addPath(less);
  c.save(); c.clip(shape); c.fillStyle = col; c.fill(cut, 'evenodd'); c.restore();
}
// Add colour to an existing shape without thickening translucent edges.
// The caller has saved the context. Respect any other blend in progress.
function keepAlpha(c: C2) {
  if (c.globalCompositeOperation === 'source-over') c.globalCompositeOperation = 'source-atop';
}

/** Fill `col` over the part of a shape that the same shape moved by (dx, dy) leaves uncovered: a rim along every edge
 * that faces (−dx, −dy), crisp on both sides. The shape comes as its `parts` (each one a simple outline; they may
 * overlap one another: a tree's two flanks, a trunk and its limbs), so the rim follows their union. */
function fillRim(c: C2, parts: readonly Path2D[], dx: number, dy: number, col: string | CanvasGradient) {
  const all = new Path2D(), B = 1e5;
  for (const p of parts) all.addPath(p);
  c.save(); c.clip(all); c.translate(dx, dy);
  for (const p of parts) { const cut = new Path2D(); cut.rect(-B, -B, 2 * B, 2 * B); cut.addPath(p); c.clip(cut, 'evenodd'); }
  c.translate(-dx, -dy); c.fillStyle = col; c.fillRect(-B, -B, 2 * B, 2 * B); c.restore();
}
/** Add a leaf's outline to `p`: its stalk at (ox, oy), its tip `len` above; `tip` 0..1 rounds the tip and fills out
 * the upper half (0: the pointed leaf). */
function leafInto(p: Pick<Path2D, 'moveTo' | 'bezierCurveTo' | 'closePath'>, len: number, wid: number, bow: number, ox = 0, oy = 0, tip = 0) {
  const b = bow * wid * 0.5, tx = wid * (0.86 - 0.32 * tip), ty = len * (0.74 + 0.23 * tip);
  p.moveTo(ox, oy);
  p.bezierCurveTo(ox + wid * 1.08 + b * 0.6, oy - len * 0.16, ox + tx + b, oy - ty, ox, oy - len);
  p.bezierCurveTo(ox - tx + b, oy - ty, ox - wid * 1.08 + b * 0.6, oy - len * 0.16, ox, oy);
  p.closePath();
}
/** Add a leaf's outline to `p`, turned: its stalk at (x, y), its tip `len` away in the direction `a` (rad; 0 is +x);
 * `tip` as leafInto's. Wound as an arc or an ellipse is, so a path of leaves and round forms fills as their union. */
function leafToward(p: Path2D, x: number, y: number, a: number, len: number, wid: number, tip = 0, bow = 0) {
  const ux = Math.cos(a), uy = Math.sin(a), tx = wid * (0.86 - 0.32 * tip), ty = len * (0.74 + 0.23 * tip), s = wid * 1.08, f = len * 0.16;
  const b = -bow * wid * .5;
  p.moveTo(x, y);
  p.bezierCurveTo(x + ux * f + uy * (s + b * .6), y + uy * f - ux * (s + b * .6), x + ux * ty + uy * (tx + b), y + uy * ty - ux * (tx + b), x + ux * len, y + uy * len);
  p.bezierCurveTo(x + ux * ty - uy * (tx - b), y + uy * ty + ux * (tx - b), x + ux * f - uy * (s - b * .6), y + uy * f + ux * (s - b * .6), x, y);
  p.closePath();
}
/** A leaf's outline: base at (0, 0), tip at (0, −len), half-width about 0.78 × wid (a broad leaf is wid ≈ len / 3, a
 * long blade wid ≈ len / 7). `bow` swings its belly to one side, so its midline arcs and its tip turns over: ±1 a
 * broad leaf seen a little from its edge, ±2 to ±3 a blade that arches and droops. 0 (the default) is the straight
 * leaf. `tip` 0..1 rounds its tip (0, the default: pointed). */
export function leafPath(len: number, wid: number, bow = 0, tip = 0): Path2D {
  const p = new Path2D();
  leafInto(p, len, wid, bow, 0, 0, tip);
  return p;
}
// Fit both halves of a curled leaf without measuring or cropping
// painted pixels. Splitting each cubic once gives a tighter convex
// hull than the original control polygon, especially at the stalk.
type LeafBox = readonly [left: number, top: number, width: number, height: number];
function fitLeaf([left,top,w,h]: LeafBox, x: number, y: number, len: number, wid: number, rot: number, bow: number, tip: number) {
  const co = Math.cos(rot), si = Math.sin(rot);
  let k = 1, u = 0, v = 0;
  function bound(a: number, b: number) {
    const dx = a * co - b * si, dy = a * si + b * co;
    if (dx) k = Math.min(k, (left - x + (dx > 0 ? w : 0)) / dx);
    if (dy) k = Math.min(k, (top - y + (dy > 0 ? h : 0)) / dy);
  }
  leafInto({
    moveTo(a,b) { u = a; v = b; },
    bezierCurveTo(a,b,c,d,e,f) {
      bound((u+a)/2, (v+b)/2);
      bound((u+2*a+c)/4, (v+2*b+d)/4);
      bound((a+2*c+e)/4, (b+2*d+f)/4);
      bound((c+e)/2, (d+f)/2);
      bound(e, f);
      u = e; v = f;
    },
    closePath() {},
  },len,wid,bow,0,0,tip);
  return k;
}
/**
 * One leaf (bake time): at (x, y) its base, `rot` the turn of its tip from straight up, `col` its colour, a step
 * deeper toward the stalk. `lit` paints the half facing `light` a step lighter: two flat planes that meet along the
 * fold (the references' two-tone leaves; in a bowed leaf the fold lies off the middle, so one half is the broader).
 * No vein is drawn unless `rib` names its colour (then a hairline). `edge` lays a crescent of that colour along the
 * contour facing the light, widest at the leaf's shoulder (a leaf catching a lamp or the moon on its edge; a leaf
 * too small to carry an edge 1.2 px wide gets none; `edgeW` its width as a share of the leaf's, default 0.26: a clump's
 * big leaves take less, so the light stays an edge and never a band). `bow`: see leafPath; left out, the leaf bows a little, away from
 * the side it leans to (no leaf in the references is a symmetric almond). `tip`: see leafPath.
 * With `fit: [left, top, width, height]` the leaf can shrink about its stem to keep its whole outline inside.
 */
export function paintLeaf(c: C2, x: number, y: number, len: number, wid: number, rot: number, col: string, o: { lit?: string; rib?: string | null; light?: Pt; litA?: number; bow?: number; edge?: string; edgeW?: number; tip?: number; fit?: LeafBox } = {}) {
  const bow = o.bow ?? (rot > 0 ? -0.35 : 0.35), tip = o.tip ?? 0;
  if (o.fit) {
    const k = fitLeaf(o.fit, x, y, len, wid, rot, bow, tip);
    if (!(k > 0)) return;
    len *= k; wid *= k;
  }
  const p = leafPath(len, wid, bow, tip), b = bow * wid * 0.5, e = clamp(bow, -1, 1) * wid * 0.24;
  const L = o.light ?? [0.3, -1], sd = Math.sign(L[0] * Math.cos(rot) + L[1] * Math.sin(rot) || 1);
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = lgrad(c, 0, 0, 0, -len, [[0, deepen(col, .37)], [.58, col], [1, o.lit ? mixs(col, o.lit, .22) : col]]);
  c.fill(p);
  if (o.lit || o.edge || o.rib) keepAlpha(c);
  if (o.lit) {
    const far = (wid * 1.7 + Math.abs(b) * 1.3) * sd;
    c.save(); c.clip(p); c.globalAlpha *= o.litA ?? 0.7;
    c.fillStyle = lgrad(c, 0, 0, 0, -len, [[0, css(o.lit, 0.4)], [0.45, o.lit], [1, o.lit]]);
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(b * 0.6 + e * 0.7, -len * 0.16, b + e, -len * 0.74, 0, -len);
    c.lineTo(far, -len); c.lineTo(far, 0); c.closePath(); c.fill();
    c.restore();
  }
  const ew = wid * (o.edgeW ?? 0.26);
  if (o.edge && ew >= 1.2) {
    // the leaf less itself moved off the light: what is left is a crescent, widest where the edge faces the light
    const less = new Path2D();
    leafInto(less, len * 0.97, wid, bow, -sd * ew, -len * 0.01, tip);
    fillLess(c, p, less, lgrad(c, 0, -len * 0.12, 0, -len * 0.5, [[0, css(o.edge, 0)], [1, o.edge]]));
  }
  if (o.rib && len > 9) {
    // a midrib asked for by colour: a hairline sliver that tapers to the tip
    if (o.fit) c.clip(p);
    const rw = clamp(wid * 0.02, 0.6, 1.6);
    c.fillStyle = o.rib;
    c.beginPath(); c.moveTo(-rw, -len * 0.04); c.bezierCurveTo(b * 0.6 + e * 0.7 - rw * 0.6, -len * 0.2, (b + e) * 0.9, -len * 0.7, (b + e) * 0.12, -len * 0.9);
    c.bezierCurveTo((b + e) * 0.9, -len * 0.7, b * 0.6 + e * 0.7 + rw * 0.6, -len * 0.2, rw, -len * 0.04); c.closePath(); c.fill();
  }
  c.restore();
}
/** Trail a stem over a sill, climb a railing or draw a leafy tip.
 * The path runs from root to bud. Leave 1.2 leaf lengths around it. */
export function paintVine(c: C2, R: Rig, path: Path, o: {
  seed?: number; light?: Pt; base?: string; lit?: string; edge?: string;
  /** Leaf length in drawing units and number of pairs along the path. */
  size?: number; pairs?: number; tip?: number;
} = {}) {
  const size = o.size ?? 22, pairs = o.pairs ?? Math.min(256, Math.ceil(path.len / (.79 * size)));
  if (!(size > 0 && path.len > 0 && Number.isFinite(size + path.len) && Number.isSafeInteger(pairs) && pairs > 0))
    throw Error('Give the vine a path, a positive leaf length and a whole number of pairs');
  const rnd = mulberry32(o.seed ?? 31), L = skyLight(R, o.light);
  const base = o.base ?? R.c.plant, lit = o.lit ?? R.c.plantLit, shade = deepen(base, .4);
  const stem = new Path2D();
  path.pts.forEach(({ x, y }, i) => i ? stem.lineTo(x, y) : stem.moveTo(x, y));
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = .119 * size;
  c.strokeStyle = mixs(shade, lit, .21);
  c.stroke(stem);
  // A leaf's position and silhouette depend only on its seed.
  const leaf = (u: number, side: number) => {
    const { x, y, angle } = path.atU(u);
    const a = angle + side * (.74 + rnd() * .63);
    const len = size * (.72 + .28 * rnd()) * (1 - .33 * u ** 3);
    const facing = Math.cos(a) * L[0] + Math.sin(a) * L[1];
    const hit = clamp(.49 + .42 * facing + .17 * (rnd() - .5));
    const col = mixs(shade, base, .47 + .43 * rnd());
    paintLeaf(c, x, y, len, len * (.294 + .125 * rnd()), a + Math.PI / 2, mixs(col, lit, .19 * hit), {
      tip: clamp((o.tip ?? .64) + .18 * (rnd() - .5)), bow: side * (.24 + .66 * rnd()),
      lit, light: L, litA: hit * .73, rib: len > 36 ? shade : null,
      edge: o.edge && hit > .63 ? o.edge : undefined, edgeW: .087,
    });
  };
  for (let j = 0; j < pairs; j++) {
    const side = rnd() < .5 ? 1 : -1;
    leaf((j + .15 + .29 * rnd()) / pairs, side);
    leaf((j + .5 + .21 * rnd()) / pairs, -side);
  }
  leaf(1, 0);
  c.restore();
}

interface ClumpTones { fill: string | CanvasGradient; base: string; deep: string; mid: string; lit: string; rim?: string }
/**
 * A plant near the camera: a fan of leaves from one root at (x, y), the tallest `len` long. Broad leaves with round
 * tips (the references' corner plants: wide enough to overlap their neighbours into one closed head), or with `blade`
 * long arcing blades; the outer ones lean out and droop, every other one stands behind and is a step lighter. Most
 * are plain and dark; about one in four of those not turned from the light (lx, ly) is a step lighter, in two flat
 * tones split along the fold, and with a rim colour (`T.rim`) a few of these carry it on an edge. `lk` 0..1 dims
 * the light. A leaf is shortened to stay inside (3..w−3, 3..), so the art's sides and top cut none (its foot may:
 * the root can sit below the art).
 */
function paintFan(c: C2, rnd: () => number, x: number, y: number, len: number, blade: boolean, T: ClumpTones, lx: number, ly: number, lk: number, w: number) {
  const n = blade ? 5 + Math.floor(rnd() * 5) : 7 + Math.floor(rnd() * 3), spread = ((blade ? 116 : 138) + 26 * rnd()) * (Math.PI / 180), tilt = (rnd() - 0.5) * 0.3, mid = n >> 1;
  const list: { a: number; l: number; wid: number; bow: number; pick: number; face: number; back: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, a = tilt + u * spread + (rnd() - 0.5) * 0.16, k = blade ? 0.12 + 0.05 * rnd() : 0.25 + 0.05 * rnd();
    let l = len * (i === mid ? 1 : blade ? 0.5 + 0.5 * rnd() : 0.82 + 0.18 * rnd()) * (1 - (blade ? 0.3 : 0.22) * Math.abs(u));
    const sn = Math.sin(a), cs = Math.cos(a), m = l * k * 1.8 + 3;
    if (sn > 0.05) l = Math.min(l, (w - m - x) / sn); else if (sn < -0.05) l = Math.min(l, (x - m) / -sn);
    if (cs > 0.05) l = Math.min(l, (y - 3) / cs);
    const bow = -Math.sign(a || 1) * (blade ? 1 + 1.5 * rnd() : 0.3 + 0.6 * rnd()) * Math.min(1, 0.3 + Math.abs(a) * 1.3), pick = rnd();
    if (l > len * 0.28) list.push({ a, l, wid: l * k, bow, pick, face: sn * lx - cs * ly, back: i % 2 === 0 });
  }
  list.sort((p, q) => (p.back ? 0 : 1) - (q.back ? 0 : 1) || q.l - p.l);
  for (const f of list) {
    const col = f.back ? mixs(T.base, T.mid, .69) : T.base, tip = blade ? 0 : .42 + .55 * f.pick;
    if (f.pick > .63 && f.face > -.25 && lk > 0.05) paintLeaf(c, x, y, f.l, f.wid, f.a, mixs(col, T.mid, 0.5), { bow: f.bow, tip, lit: T.lit, light: [lx, ly], litA: 0.35 + 0.65 * lk, edge: T.rim && f.pick > 0.86 && !f.back ? css(T.rim, 0.3 + 0.7 * lk) : undefined, rib: blade ? null : T.deep, edgeW: Math.min(.17, .05 + 1.61 / Math.max(f.wid, 1)) });
    else paintLeaf(c, x, y, f.l, f.wid, f.a, col, { bow: f.bow, tip });
  }
}
/**
 * A sprig: `n` broad leaves fanned from one point (x, y) over `arc` (rad) around the direction `dir` (rad; 0 is +x),
 * within `len` of the base. At this distance the leaflets are small flat patches.
 * Turn the light without changing the silhouette or which one is on top.
 */
function paintSprig(c: C2, rnd: () => number, x: number, y: number, len: number, dir: number, arc: number, n: number, T: ClumpTones, lx: number, ly: number, lit: number) {
  const list: { a: number; l: number; wid: number; bow: number; face: number; pick: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = dir + ((i + 0.5) / n - 0.5) * arc + (rnd() - 0.5) * 0.26, l = len * (0.72 + 0.28 * rnd());
    list.push({ a, l, wid: l * (0.36 + 0.06 * rnd()), bow: (rnd() - 0.5) * 0.9, face: Math.cos(a) * lx + Math.sin(a) * ly, pick: rnd() });
  }
  list.sort((p, q) => p.l - q.l);
  const dx = Math.cos(dir), dy = Math.sin(dir), stem = len * .59;
  c.strokeStyle = T.mid; c.lineWidth = Math.max(1, len * .063);
  c.beginPath(); c.moveTo(x - dx * len * .18, y - dy * len * .18);
  c.lineTo(x + dx * stem, y + dy * stem); c.stroke();
  const dark = mixs(T.base, T.deep, .52);
  for (const [i, f] of list.entries()) {
    // Broad leaflets leave alternate nodes along a shared stem.
    const node = stem * (1 - Math.abs(f.a - dir) / arc * 1.66);
    const px = x + dx * node, py = y + dy * node;
    const l = f.l * (.44 + .34 * (1 - node / stem));
    const w = (f.wid / f.l) * l;
    const p = new Path2D();
    leafToward(p, px, py, f.a, l, w, .63, f.bow);
    const hit = clamp((f.face + .72) * lit * (1.41 - f.pick));
    c.fillStyle = mixs(i % 2 ? T.base : dark, f.pick < .09 && T.rim ? mixs(T.lit, T.rim, .21) : T.lit, hit);
    c.fill(p);
  }
}
/**
 * One clump of a bush: a dome whose outline is a dozen or more small broad leaves of mixed size, their tips out (the
 * outline is leaf tips, never round lobes: those read as cloud), in flat tones: the body, sunk a step deeper on the
 * side away from the light, one leaf in three a near step lighter, and on the side of the light (lx, ly) clusters of
 * lit leaves, the outline's own among them. `lk` 0..1 is how much of the light it takes (a clump deep in the bank
 * takes little). `sprigs`: a few small leaves break its outline (the nearest bank), none of them leaving
 * (3..w−3, 3..h).
 */
function paintScallop(c: C2, rnd: () => number, b: { x: number; y: number; r: number }, T: ClumpTones, lx: number, ly: number, lk: number, sprigs: boolean, w: number, h: number) {
  const r = b.r, S = new Path2D(), nl = 12 + Math.floor(rnd() * 8), ph = rnd() * TAU, rim: { x: number; y: number; r: number; a: number; leaf: [number, number, number, number, number] }[] = [];
  S.ellipse(b.x, b.y + r * 0.1, r * 0.84, r * 0.8, 0, 0, TAU);
  for (let i = 0; i < nl; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / nl - 0.5) * 4.3 + (rnd() - 0.5) * 0.18, lr = r * (0.12 + 0.24 * Math.pow(rnd(), 1.5));
    const D = r * (0.88 + 0.12 * Math.sin(a * 2.3 + ph)) - lr * 0.6, x = b.x + Math.cos(a) * D, y = b.y + Math.sin(a) * D * 0.92;
    // (a leaf at each place round the dome, pointing out along `la`: its tip breaks the outline, its body lies in the dome)
    const la = a + (rnd() - 0.5) * 0.9, ll = lr * 3, leaf: [number, number, number, number, number] = [x + Math.cos(a) * lr - Math.cos(la) * ll, y + (Math.sin(a) * lr - Math.sin(la) * ll) * 0.92, la, ll, lr * 1.05];
    leafToward(S, ...leaf, 0.45); rim.push({ x, y, r: lr, a, leaf });
  }
  c.fillStyle = T.fill; c.fill(S);
  c.save();
  keepAlpha(c);
  fillLess(c, S, ell(b.x + lx * r * 0.24, b.y + ly * r * 0.4, r * 1.1, r * 1.04), css(T.deep, 0.55));
  // (in the shade a clump is still leaves: one in three of its outline's a near step lighter, so the bank's foot and
  // its heart are leaves in two close values and not one flat dark)
  { const Q = new Path2D(); for (const [i, l] of rim.entries()) if (i % 3 === 0) leafToward(Q, ...l.leaf, 0.45); c.fillStyle = css(T.mid, 0.24); c.fill(Q); }
  if (lk > 0.4) { // (a clump that takes little light keeps dark: two or three lit patches would be scraps)
    c.save(); c.clip(S);
    // the lit clusters: the outline's own leaves on the crest that faces the light, whole (so the light's outer edge
    // is the clump's leaves, with no dark line left along it), and a row of leaves inside them, a gap or two left in
    // each; then dark leaves laid back over the light's inner edge, so every edge of the light is a leaf's and it
    // breaks into two or three clusters
    const la = Math.atan2(ly, lx), half = 0.45 + 0.8 * lk, at = (a: number, q: number): Pt => [b.x + Math.cos(a) * q * r, b.y + Math.sin(a) * q * r * 0.92];
    const na = Math.max(3, Math.round(half * 5.5)), g0 = 1 + Math.floor(rnd() * (na - 2)), g1 = na > 5 ? (g0 + 2 + Math.floor(rnd() * (na - 4))) % na : -1;
    c.fillStyle = lgrad(c, b.x, b.y, b.x + lx * r, b.y + ly * r, [
      [0, T.base], [.48, mixs(T.mid, T.lit, .37 * lk)], [1, mixs(T.mid, T.lit, lk)],
    ]);
    const LP = new Path2D();
    for (const [i, l] of rim.entries()) if (Math.abs(Math.atan2(Math.sin(l.a - la), Math.cos(l.a - la))) < half && (i + g0) % 5 !== 0) leafToward(LP, ...l.leaf, 0.45);
    for (const q0 of [0.56 + 0.1 * (1 - lk)]) for (let i = 0; i < na; i++) {
      if (i === g0 || i === g1) continue;
      const an = la + ((i + 0.5) / na - 0.5) * 2 * half + (rnd() - 0.5) * 0.16, [x, y] = at(an, q0 + (rnd() - 0.5) * 0.1), pr = r * (0.14 + 0.12 * rnd());
      const ta = an + (rnd() - 0.5) * 1.1, tl = pr * 2.9;
      leafToward(LP, x - Math.cos(ta) * tl * 0.55, y - Math.sin(ta) * tl * 0.55, ta, tl, pr * 1.0, 0.45);
    }
    c.fill(LP);
    c.fillStyle = T.fill;
    const veil = new Path2D();
    for (let i = 0; i < na; i++) {
      const an = la + ((i + .5) / na - .5) * 2.2 * half + (rnd() - .5) * .2;
      const [x, y] = at(an, .28 + .1 * (1 - lk) + .08 * rnd()), pr = r * (.15 + .1 * rnd());
      const ta = an + (rnd() - .5) * 1.1, tl = pr * 2.9;
      leafToward(veil, x - Math.cos(ta) * tl * .55, y - Math.sin(ta) * tl * .55, ta, tl, pr, .45);
    }
    c.fill(veil);
    c.restore();
  }
  c.restore();
  if (sprigs) for (const [i, l] of rim.entries()) {
    const len = Math.min(r * 0.3, 44);
    if (i % 3 !== 1 || Math.sin(l.a) > 0.1 || l.x < len + 3 || l.x > w - len - 3 || l.y < len + 3 || l.y > h - len) continue;
    paintSprig(c, rnd, l.x, l.y, len, l.a, 2.2, 3 + Math.floor(rnd() * 3), T, lx, ly, lk * clamp(0.3 + Math.cos(l.a) * lx + Math.sin(l.a) * ly));
  }
}
export interface BushOpts { base: string; lit: string; edge?: string; seed?: number; n?: number; r?: [number, number]; light?: Pt; litK?: number; leaves?: boolean; blades?: number }
/**
 * A bank of bushes filling (0..w, 0..h) from the bottom up, its top an uneven line near y = top, its two ends
 * sinking to the ground. With clumps up to the size of the default (`r`, radii in px) it is the middle distance: one
 * dark mass of leafy clumps (each a dome edged with leaf tips), deeper toward its heart and its foot, clusters of lit
 * leaves (`lit`) on the clumps along its top on the side of `light`. With big clumps (`r` reaching 100 px or more) it is the plants near the camera that
 * frame a shot: every clump a dark heart under a head of big broad leaves with round tips, closed into one mass, most
 * of them plain and dark, about one in four a step lighter, and with `edge` (the scene's warm light, for plants
 * beside a lamp) a few carrying it on their rim. `blades` (0..1, default 0) turns that share of the near clumps into
 * fans of long arcing blades. `leaves`: true puts small sprigs of leaves on a middle-distance bank's outline (the
 * nearest of several banks); false keeps even a near bank a mass of clumps.
 */
export function paintBushes(c: C2, w: number, h: number, top: number, o: BushOpts) {
  const rnd = mulberry32(o.seed ?? 1), n = o.n ?? Math.ceil(w / 60), [r0, r1] = o.r ?? [40, 90], L = o.light ?? [0.3, -1];
  const lm = Math.hypot(L[0], L[1]) || 1, lx = L[0] / lm, ly = L[1] / lm;
  const blobs: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * w + (rnd() - 0.5) * (w / n) * 0.8, r = lerp(r0, r1, rnd());
    blobs.push({ x, y: top + r * 0.55 + rnd() * (h - top) * 0.25, r });
  }
  for (let i = 0; i < n * 0.6; i++) blobs.push({ x: r1 + rnd() * (w - 2 * r1), y: top + (h - top) * (0.3 + 0.7 * rnd()), r: lerp(r0, r1, rnd()) * 1.2 });
  // the ends taper (no hard edge where the art stops): clumps sink toward both sides
  const end = (x: number) => clamp(Math.min(x, w - x) / (w * 0.18));
  const litK = clamp(o.litK ?? 1), deep = deepen(o.base, 0.42), near = r1 >= 100 && (o.leaves ?? true), span = h - top;
  for (const b of blobs) {
    const e = end(b.x);
    if (e < 1) { b.y += (1 - e) * span * .6; b.r *= .6 + .4 * e; }
    b.r = Math.min(b.r, Math.max(1, (w - 2) / 2.32));
    b.x = clamp(b.x, b.r * 1.16 + 1, w - b.r * 1.16 - 1);
    // The longest upright leaf reaches a little past the dome.
    if (!near) b.y = Math.max(b.y, 1.145 * b.r + 3);
  }
  // the back clumps first (higher on the bank = farther), so the near ones overlap them
  blobs.sort((a, b) => a.y - a.r * 0.3 - (b.y - b.r * 0.3));
  // Vary the colours under a new light. Keep the shape and number of
  // clusters independent of its strength so later leaves stay put.
  const rim = mixs(o.base, o.edge ?? o.lit, litK);
  const T: ClumpTones = { fill: lgrad(c, 0, top, 0, h, [[0, o.base], [0.55, mixs(o.base, deep, 0.6)], [1, deep]]), base: o.base, deep, mid: mixs(o.base, o.lit, 0.2 * litK), lit: mixs(o.base, o.lit, Math.min(1, (near ? 0.42 : 0.7) * litK)), rim: o.edge ? rim : undefined };
  // (nothing passes the art's foot or its sides: a clump low in the bank is cut by the foot, as the body is)
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = T.fill;
  // the dark mass under the clumps, its two ends rounded down to the ground
  const sh = h - span * 0.3, body = new Path2D(); body.moveTo(0, h); body.quadraticCurveTo(w * 0.012, sh + span * 0.14, w * 0.07, sh - span * 0.08);
  body.bezierCurveTo(w * 0.16, top + r1 * 0.6, w * 0.84, top + r1 * 0.6, w * 0.93, sh - span * 0.08); body.quadraticCurveTo(w * 0.988, sh + span * 0.14, w, h); body.closePath();
  // Join the high clumps to the bank even when the caller asks for
  // only a handful of small heads on a deep strip.
  for (const b of blobs) {
    if (b.y >= sh) continue;
    const x = b.x, y = b.y, r = b.r;
    const dx = .23 * (w * .5 - x);
    if (x > 1.64 * r + 2 && x < w - 1.64 * r - 2) for (let i = 0; i < 3; i++) {
      const side = i % 2 ? -.17 : .14, cy = y + r * (.75 + i * .52);
      if (cy > h) break;
      const u = clamp((cy - y) / (h - y));
      const xc = x + dx*u + r*side, size = r * (.629 + i * .14);
      body.moveTo(xc + size, cy); body.ellipse(xc, cy, size, r * .656, 0, 0, TAU);
      for (const sign of [-1, 1])
        leafToward(body, xc, cy, -Math.PI/2 + sign*(.876 + .24 * i), size*1.295, size*.35, .92, sign*.62);
    }
    body.moveTo(x + r * .36, y + r * .27);
    body.quadraticCurveTo(x + r*.533, (y+h)*.5, x + dx + r*.61, h);
    body.lineTo(x + dx - r*.61, h);
    body.quadraticCurveTo(x - r*.533, (y+h)*.5, x - r * .36, y + r * .27);
    body.closePath();
  }
  c.fill(body);
  if (near) {
    // near the camera every clump is a dark heart under a head of big leaves rooted low in it, its tallest leaf
    // past the clump's top; the clumps low in the bank (the nearest) lie over the others and are the darkest and
    // plainest
    const blades = o.blades ?? 0, heart = css(deep, 0.92);
    for (const b of blobs) {
      const lk = (1 - 0.75 * smootherstep(0.1, 0.7, clamp((b.y - b.r * 0.4 - top) / Math.max(1, span)))) * (0.45 + 0.55 * end(b.x)), blade = rnd() < blades;
      c.fillStyle = heart; c.fill(ell(b.x, b.y + b.r * 0.42, b.r * 0.62, b.r * 0.6));
      paintFan(c, rnd, b.x, b.y + b.r * (blade ? 0.78 : 0.6), b.r * (blade ? 1.95 : 1.92) * (0.95 + 0.1 * rnd()), blade, T, lx, ly, lk, w);
    }
  } else {
    for (const b of blobs) {
      const lk = 1 - .8 * smootherstep(.15, .8, clamp((b.y - b.r * .4 - top) / Math.max(1, span)));
      paintScallop(c, rnd, b, T, lx, ly, lk, o.leaves ?? false, w, h);
    }
  }
  c.restore();
}
/**
 * A conifer's silhouette as one path: a triangle of stepped boughs under a short pointed crown, widest at its foot.
 * Each bough's upper edge leaves the notch steeply, runs out and down, and droops into a pointed tip; its underside
 * cuts back to a notch a little over a third of its reach, so the outline is a sawtooth that still fills its cone.
 * Four to seven boughs a side (three or four on a small tree), no two the same reach, the two sides unlike. The
 * foliage ends `stump` above the foot `yb`. Returned with it: `d` the spacing of its boughs, and `mid`, the line
 * down the tree where its light side meets its dark side (apex to foot: it steps toward the dark side at each
 * bough's tip and back under the bough above, the way stacked cones shade one another).
 */
function pinePath(rnd: () => number, x: number, yb: number, th: number, tw: number, stump: number, side: number): { p: Path2D; d: number; mid: Pt[] } {
  const nb = th < 38 ? 3 : clamp(Math.round(th / 18 + rnd() * 3), 4, 14);
  const y0 = yb - th, yf = yb - stump, d = (yf - y0) / (nb + 0.14), lean = (rnd() - 0.5) * tw * 0.08, p = new Path2D();
  const ax = (y: number) => x + lean * (1 - (y - y0) / th);
  const mid: Pt[] = [[ax(y0), y0]];
  // one flank, apex to foot, as cubic pieces: the right one is drawn as it comes, the left one after it backwards,
  // so the whole tree is a single outline
  const flank = (s: number) => {
    const seg: number[][] = [];
    let px = ax(y0), py = y0, prev = 0;
    const cub = (ax1: number, ay1: number, bx1: number, by1: number, ex: number, ey: number) => { seg.push([px, py, ax1, ay1, bx1, by1, ex, ey]); px = ex; py = ey; };
    const quad = (qx: number, qy: number, ex: number, ey: number) => cub(px + (qx - px) * (2 / 3), py + (qy - py) * (2 / 3), ex + (qx - ex) * (2 / 3), ey + (qy - ey) * (2 / 3), ex, ey);
    for (let i = 0; i < nb; i++) {
      const last = i === nb - 1, u = (i + 1) / nb;
      const hw = Math.max(prev * .79, tw * .5 * (.14 + .86 * Math.pow(u, .81)) * (last ? .86 + .12 * rnd() : .71 + .37 * rnd()));
      const yt = y0 + d * (i + 1.14) + (last ? 0 : (rnd() - .5) * d * .62), A = ax(yt), tx = A + s * hw, dx = tx - px, dy = yt - py;
      // the upper edge: a slight sag, then the droop into the tip
      if (i && th > 50) {
        // A lighter spray rises from the outer bough. Its needles droop
        // a little beyond the notch in the branch below.
        const join = .37 + .21 * rnd();
        quad(px + dx * .13, py + dy * .28, px + dx * .76, py + dy * join);
        quad(px - dx * .25, py + dy * .02, px - dx * .34, py - dy * .08);
        quad(px + dx * .6, py + dy * .72, tx, yt);
      } else cub(px + dx * .18, py + dy * .45, px + dx * .71, py + dy * .92, tx, yt);
      if (s === side) mid.push([A - side * hw * 0.1, yt]);
      if (last) break;
      // the underside, back in and a little up to the notch
      const nx = A + s * hw * (.43 + .18 * rnd()), ny = yt - d * (.12 + .22 * rnd());
      quad(lerp(tx, nx, 0.5), yt - d * 0.015, nx, ny);
      if (s === side) mid.push([A + side * hw * 0.05, ny]);
      prev = hw;
    }
    quad(lerp(px, ax(py), 0.5), py - d * 0.02, ax(py) + s * tw * 0.035, py - d * 0.16);
    return seg;
  };
  const R = flank(1), Lf = flank(-1);
  p.moveTo(R[0]![0]!, R[0]![1]!);
  for (const g of R) p.bezierCurveTo(g[2]!, g[3]!, g[4]!, g[5]!, g[6]!, g[7]!);
  p.lineTo(Lf[Lf.length - 1]![6]!, Lf[Lf.length - 1]![7]!);
  for (let i = Lf.length - 1; i >= 0; i--) { const g = Lf[i]!; p.bezierCurveTo(g[4]!, g[5]!, g[2]!, g[3]!, g[0]!, g[1]!); }
  p.closePath();
  mid.push([ax(yb), yb]);
  return { p, d, mid };
}
// Distant pines keep the tiers but lose the twigs. Keep their paths
// small. Tessellating a single path with thousands of intersections
// took longer in the browser than filling these one at a time.
function pineMark(p: Path2D, x: number, foot: number, h: number, w: number, wind: number) {
  const top = foot - h, tip = x + wind * w * .09;
  p.moveTo(tip, top);
  if (h > 22) {
    // A distant pine is a single stroke. Open gaps between the
    // branches once there is room to see them.
    p.lineTo(x + w * .23, top + h * .29);
    p.lineTo(x + w * .12, top + h * .25);
  }
  p.lineTo(x + w * .32, top + h * .54);
  p.lineTo(x + w * .2, top + h * .49);
  p.lineTo(x + w * .47, top + h * .77);
  p.lineTo(x + w * .31, top + h * .73);
  p.lineTo(x + w * .59, foot);
  p.lineTo(x - w * .56, foot);
  p.lineTo(x - w * .24, top + h * .6);
  p.lineTo(x - w * .4, top + h * .69);
  if (h > 22) {
    p.lineTo(x - w * .15, top + h * .4);
    p.lineTo(x - w * .29, top + h * .46);
    p.lineTo(x - w * .12, top + h * .29);
    p.lineTo(x - w * .164, top + h * .31);
  }
  p.closePath();
}

/**
 * A stand of conifers (reference 05, 07: the pine silhouettes between the towers and on the hills) filling (0..w, 0..h)
 * from the bottom: trees in groups of two to four of unequal height with gaps between the groups. Each is a sawtooth
 * triangle of stepped boughs in three flat tones: `base`; its side away from `light` a step deeper; and on the side
 * of the light a lit plane of `lit` over the top of every bough (none when `lit` is near `base`, or with `litK` 0: a
 * far row keeps its two darks). A short stem shows under the foliage, spreading into its foot; a dark ground strip
 * with a scalloped top binds the feet. `hr` the trees' height range (px).
 */
export function paintPines(c: C2, w: number, h: number, o: { base: string; lit: string; seed?: number; n?: number; hr?: [number, number]; light?: Pt; litK?: number; ground?: number }) {
  const rnd = mulberry32(o.seed ?? 3), n = o.n ?? Math.max(2, Math.round(w / 46)), [h0, h1] = o.hr ?? [h * 0.45, h * 0.95], L = o.light ?? [0.4, -1];
  const litK = Math.min(1, o.litK ?? 1), lit = mixs(o.base, o.lit, 0.62 * litK), deep = deepen(o.base, 0.34), side = L[0] >= 0 ? 1 : -1, B = 1e5;
  const g = o.ground ?? 0.16, gh = h * g;
  const trees: { x: number; th: number }[] = [];
  for (let i = 0; i < n;) {
    // a group: its trees drawn together, one of them the tall one
    const gr = Math.min(n - i, 2 + Math.floor(rnd() * 3)), mid = i + (gr - 1) / 2, tall = Math.floor(rnd() * gr);
    for (let j = 0; j < gr; j++, i++) trees.push({ x: ((mid + (i - mid) * 0.56 + (rnd() - 0.5) * 0.3 + 0.5) / n) * w, th: lerp(h0, h1, j === tall ? 0.62 + 0.38 * rnd() : 0.72 * rnd()) });
  }
  trees.sort((a, b) => a.th - b.th).reverse(); // tall ones behind
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  for (const tr of trees) {
    const tw = Math.min(tr.th * (.29 + .17 * rnd()), (w / n) * 1.9), x = clamp(tr.x, tw * 0.63 + 2, w - tw * 0.63 - 2), s1 = Math.max(1.5, tw * 0.045);
    // (the foliage stops short of the foot: a little of the stem shows over the ground strip)
    const stump = Math.min(tr.th * 0.3, gh * 0.55 + tr.th * 0.07), ys = h - stump - tr.th * 0.06;
    // the stem: narrow under the boughs, spreading into its foot
    c.fillStyle = deep;
    c.beginPath(); c.moveTo(x - s1 * 0.7, ys); c.lineTo(x + s1 * 0.7, ys); c.quadraticCurveTo(x + s1 * 0.9, h - stump * 0.3, x + s1 * 1.9, h);
    c.lineTo(x - s1 * 1.9, h); c.quadraticCurveTo(x - s1 * 0.9, h - stump * 0.3, x - s1 * 0.7, ys); c.fill();
    const { p, d, mid } = pinePath(rnd, x, h, tr.th, tw, stump, side);
    c.fillStyle = lgrad(c, x, h - tr.th, x, h, [[0, mixs(o.base, lit, .25)], [.6, o.base], [1, deep]]);
    c.fill(p);
    // its two sides: everything beyond the middle line away from the light a step deeper; toward the light, the
    // tops of the boughs in the lit tone (the tree less itself moved down and off the light)
    const half = (s: number) => { const q = new Path2D(); mid.forEach(([mx, my], i) => (i ? q.lineTo(mx, my) : q.moveTo(mx, my))); q.lineTo(x + s * B, h); q.lineTo(x + s * B, -B); q.closePath(); return q; };
    c.save();
    keepAlpha(c);
    c.save(); c.clip(p); c.fillStyle = css(deep, 0.72); c.fill(half(-side)); c.restore();
    if (litK > 0) {
      c.save(); c.clip(half(side));
      fillRim(c, [p], -side * Math.max(.8, tw * .048), Math.max(1, d * .28), lit);
      c.restore();
    }
    c.restore();
  }
  if (g > 0) {
    // the ground the stand grows from: a low strip with the scalloped edge of undergrowth, deeper toward its foot
    const s0 = o.seed ?? 3, gy = (x: number) => h - gh * (0.68 + 0.2 * Math.sin(x * 0.012 + s0) + 0.08 * Math.sin(x * 0.031 + s0 * 2.3)), G = new Path2D();
    G.moveTo(0, h); G.lineTo(0, gy(0) + gh * 0.2);
    for (let x = 12; x < w + 12; x += 12) G.lineTo(Math.min(x, w), gy(Math.min(x, w)) + gh * 0.2);
    G.lineTo(w, h); G.closePath();
    for (let x = -gh * 0.2; x < w;) { const r = gh * (0.16 + 0.3 * rnd()), cx = x + r * 0.8, cy = gy(cx) + r * 0.6; G.moveTo(cx + r, cy); G.arc(cx, cy, r, 0, TAU); x += r * 1.3; }
    c.fillStyle = lgrad(c, 0, h - gh, 0, h, [[0, o.base], [1, deep]]); c.fill(G);
  }
  c.restore();
}
/**
 * A strip of meadow (reference 07: a slope of long grass with daisies in it), growing up from the bottom of
 * (0..w, 0..h). A solid body fills it to about half its height (`body`, 0..1 of h: lower for a strip that stands in
 * front of a character's feet), so nothing shows through under its top: a row of mounds of unequal height, each a
 * clump, so the top edge is clumps and not a line, and toward both ends the mounds shrink and stand apart (the strip
 * can end in the open). Over the mounds and down the body's face stand tufts of blades, no two alike in height,
 * width or lean. The blades fan from the tuft's root, most hooking toward `wind` (1 right, −1 left). Four
 * flat tones: the dark gaps beside some tufts, the grass in shade, the grass, and its lit tips on about one blade in
 * three. Small round daisies stand over it on thin stems (`flowers`: how many; 0 none), petals in two tones round a
 * warm heart, one in three half behind a blade; at night they take the night's colour. The foot fades out over the
 * strip's lowest tenth (a short step, so the strip ends in grass and not in a smear), and it sits on the ground it is
 * drawn on without a ruled edge. Bake a strip or two and let
 * them stir (st.sprite's `bend`).
 */
export function paintMeadow(c0: C2, w: number, h: number, R: Rig, o: { seed?: number; n?: number; flowers?: number; base?: string; lit?: string; petal?: string; heart?: string; light?: Pt; body?: number; wind?: 1 | -1 } = {}) {
  const k = R.c, rnd = mulberry32(o.seed ?? 4), n = o.n ?? Math.round(w / 9);
  // (a day palette that names no meadow of its own inherits the night's near-black one: there the plants' greens)
  const own = R.night > 0.5 || luma(k.meadow) > 0.3, base = o.base ?? (own ? k.meadow : mixs(k.plant, k.leafNear, 0.3)), lit = o.lit ?? (own ? k.meadowLit : k.plantLit);
  const [lx, ly] = skyLight(R, o.light), side = o.wind ?? 1, bodyK = clamp(o.body ?? 0.56, 0.1, 0.8);
  const cool = mixs(base, mixs(k.plant, k.leafNear, .26), o.base ? .62 : .97);
  const deep = deepen(cool, 0.31), shade = mixs(base, lit, 0.13), dim = mixs(base, lit, 0.25), mid = mixs(base, lit, 0.4), tipC = mixs(base, lit, 0.74);
  const ends = (x: number) => smootherstep(0, 1, clamp(Math.min(x, w - x) / (w * 0.11)));
  // the mounds: a round crown each, lower and narrower toward the strip's two ends
  const nm = Math.max(3, Math.round(n / 6)), mounds: { x: number; r: number; a: number }[] = [];
  for (let i = 0; i < nm; i++) {
    const x = ((i + 0.5 + (rnd() - 0.5) * 0.7) / nm) * w, e = ends(x);
    mounds.push({ x, r: (w / nm) * (0.7 + 0.5 * rnd()) * (0.55 + 0.45 * e), a: (0.7 + 0.3 * rnd()) * (0.3 + 0.7 * e) });
  }
  const hgt = (x: number) => {
    let m = 0.64 * Math.pow(ends(x), 1.6);
    for (const q of mounds) { const t = (x - q.x) / q.r; if (t > -1 && t < 1) m = Math.max(m, q.a * Math.pow(1 - t * t, 0.8)); }
    return h * bodyK * m;
  };
  // Sample once. A tuft may span a notch between mounds. Give each
  // blade its own foot on the same outline painted below.
  const steps = Math.max(1, Math.ceil(w / 3));
  const crest = Float32Array.from({ length: steps + 1 }, (_, i) => h - hgt(i * w / steps) * smootherstep(0, .071, Math.min(i, steps - i) / steps));
  const top = (x: number) => {
    const u = clamp(x / w) * steps, i = Math.min(Math.floor(u), steps - 1);
    return lerp(crest[i]!, crest[i + 1]!, u - i);
  };
  sheet(c0, w, h, (c) => {
    // the body: the grass in shade, deepest along the foot
    c.fillStyle = lgrad(c, 0, h * (1 - bodyK), 0, h, [[0, shade], [0.5, mixs(shade, deep, 0.5)], [1, deep]]);
    c.beginPath(); c.moveTo(0, h);
    for (let i = 0; i <= steps; i++) c.lineTo(i * w / steps, crest[i]!);
    c.lineTo(w, h); c.closePath(); c.fill();
    // a blade from (x, y0): it rises `len`, leans by `lean` and, with `hook` 0..1, bends over so its tip hangs under
    // its crest; `tip` paints its upper part in the lit tone (a flat step, not a fade)
    const blade = (x: number, y0: number, len: number, lean: number, wid: number, col: string, tip: string | null, hook = 1) => {
      const ground = top(x);
      if (ground > h - Math.max(5, .078 * h)) return;
      y0 = Math.min(h - 2, Math.max(ground + 1, y0));
      if (y0 < 4) return;
      const fit = Math.min(1, (y0 - 2) / len);
      lean *= fit; len *= fit;
      const p = new Path2D(), ty = y0 - len * (1 - 0.1 * hook);
      // The two sides share their height at every point. Even a
      // long downwind blade remains a single taper to the tip.
      const turn = x + lean * (.49 - .21 * hook), crest = y0 - len * (.76 + .14 * hook);
      p.moveTo(x, y0 + 1);
      p.bezierCurveTo(x - 1.71 * wid, y0 - len * .29, turn - .67 * wid, crest, x + lean, ty);
      p.bezierCurveTo(turn + .67 * wid, crest, x + 1.71 * wid, y0 - len * .29, x, y0 + 1);
      p.closePath();
      const stops: [number, string][] = tip ? [[0, mixs(col, deep, 0.4)], [0.3, col], [0.56, col], [0.62, tip], [1, tip]] : [[0, mixs(col, deep, 0.4)], [0.35, col], [1, col]];
      c.fillStyle = lgrad(c, x, y0, x + lean * 0.4, y0 - len, stops);
      c.fill(p);
    };
    // the foot: the body's lowest tenth fades out (the nearest tufts are painted after, so they stand in front of
    // the fade and the strip's lower edge is their roots, not a ruled line)
    const fade = () => {
      const fy = h - Math.max(6, h * 0.11);
      c.save(); c.globalCompositeOperation = 'destination-out';
      c.fillStyle = lgrad(c, 0, fy, 0, h - 1, [[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,1)']]); c.fillRect(0, fy, w, h - fy);
      c.restore();
    };
    // the flowers' places first (the same draws of the dice whatever the grass), their heads painted last
    const nf = o.flowers ?? Math.round(w / 110), flowers: { x: number; y: number; r: number; sx: number; bx: number; a0: number; np: number }[] = [];
    const frnd = mulberry32((o.seed ?? 4) * 7919 + 13);
    for (let i = 0; i < nf; i++) {
      const x = ((i + 0.2 + 0.6 * frnd()) / nf) * w, r = h * (.026 + .066 * frnd() ** 1.5), y = Math.max(r + 3, top(x) + h * (0.1 - 0.4 * frnd())), sx = (frnd() - 0.5) * 10, bx = (frnd() - 0.5) * 8, a0 = frnd() * TAU, np = 6 + Math.floor(frnd() * 3);
      if (x < r * 1.6 + w * 0.05 || x > w - r * 1.6 - w * 0.05) continue;
      flowers.push({ x, y, r, sx, bx, a0, np });
    }
    // a fringe of short blades all along the body's top, in its own tones, so its outline is grass
    for (let i = 0, m = Math.round(n * 1.1); i < m; i++) {
      const x = ((i + rnd()) / m) * w, t = top(x), len = h * (0.07 + 0.11 * rnd()) * (0.5 + 0.5 * ends(x)), lean = len * (side * (0.1 + 0.3 * rnd()) + (rnd() - 0.5) * 0.3), wid = 1.4 + len * 0.07 + 1.4 * rnd();
      if (h - t < 3 || x + lean < 3 || x + lean > w - 3 || x - wid < 1 || x + wid > w - 1) continue;
      blade(x, t + 3, len, lean, wid, i % 3 ? shade : dim, null, rnd() < 0.5 ? 0.2 : 0.8);
    }
    // the tufts, from the farthest (on the mounds' crowns) to the nearest (low on the body's face)
    const tufts: { x: number; depth: number }[] = [];
    for (const q of mounds) tufts.push({ x: q.x + (rnd() - 0.5) * q.r * 0.5, depth: 0 });
    for (let i = 0, m = Math.round(n / 2.6); i < m; i++) tufts.push({ x: rnd() * w, depth: i % 3 === 0 ? 0 : 0.12 + 0.7 * rnd() });
    tufts.sort((a, b) => a.depth - b.depth);
    let stems = false, foot = false;
    for (const tf of tufts) {
      if (!stems && tf.depth > 0.3) { // the flowers' stems stand in the middle of the grass, behind its front tufts
        stems = true; c.fillStyle = dim;
        for (const f of flowers) limb(c, f.x + f.sx, top(f.x) + h * 0.28, f.x + f.bx, (top(f.x) + h * 0.28 + f.y) / 2, f.x, f.y, 2.6, 1.4);
      }
      if (!foot && tf.depth > 0.5) { foot = true; fade(); }
      const cx = tf.x, t = top(cx), e = ends(cx), y0 = Math.min(h - 3, t + tf.depth * (h - t) + (tf.depth ? 0 : 2));
      const tl = h * (.074 + .21 * rnd() ** 2 + .073 * rnd()) * (0.4 + 0.6 * e) * (tf.depth ? 0.9 : 1.1), sp = tl * (0.5 + 0.7 * rnd()), sway = side * (.07 + .54 * rnd());
      if (h - t < h * 0.06) continue; // (no tuft where the body has run out)
      if (tf.depth > 0 && rnd() < 0.6 && cx - tl > w * 0.06 && cx + tl < w * 0.94) {
        c.fillStyle = deep;
        c.beginPath(); c.moveTo(cx - side * tl * 0.62, y0 + 2); c.quadraticCurveTo(cx - side * tl * 0.34, y0 - tl * 0.16, cx - side * tl * 0.16, y0 - tl * 0.42);
        c.quadraticCurveTo(cx - side * tl * 0.04, y0 - tl * 0.14, cx + side * tl * 0.14, y0 + 2); c.closePath(); c.fill();
      }
      const nb = 5 + Math.floor(rnd() * 7);
      for (let j = 0; j < nb; j++) {
        const u = nb > 1 ? j / (nb - 1) - 0.5 : 0, x = cx + u * sp + (rnd() - 0.5) * 3, len = tl * (0.55 + 0.45 * rnd()) * (1 - 0.3 * Math.abs(u));
        const lean = len * (sway + u * 0.7 + (rnd() - 0.5) * 0.16), wid = .86 + len * .032 + 1.48 * rnd() ** 2, pick = rnd(), hook = rnd() < 0.3 ? 0.15 : 0.6 + 0.4 * rnd();
        if (x + lean < 3 || x + lean > w - 3 || x - wid < 1 || x + wid > w - 1) continue; // a blade the art's edge would cut
        const depth = smootherstep(.01, .44, tf.depth + .19 * Math.sin(12 * cx / h));
        const green = mixs(pick < .16 ? shade : pick < .5 ? dim : mid, pick < .5 ? deep : cool, depth);
        const light = mixs(pick > .87 ? lit : tipC, mixs(cool, lit, .21), clamp(depth + Math.max(0, -lx * lean / len) * .48));
        blade(x, y0, len, lean, wid, green, pick > .44 + .35 * depth ? light : null, hook);
      }
    }
    // the flowers: round overlapping petals, those turned from the light a step deeper and under the others; an oval
    // warm heart with a deeper underside. By night they take the night's own light and sink toward the grass.
    // The near face of each clump falls into its own shade. Keep the
    // sunniest row above it and pick out just a few leaf edges below.
    c.save(); c.globalCompositeOperation = 'source-atop';
    c.fillStyle = lgrad(c, 0, h * (1 - bodyK), 0, h, [[0, css(cool,0)], [.39,css(cool,.43)], [1,css(deep,.91)]]);
    c.fillRect(0, 0, w, h);
    c.restore();
    const nearRow = mulberry32(371 + (o.seed ?? 4));
    for (let i = 0; i < n / 3; i++) {
      const x = (i + nearRow()) * 3 * w / n;
      if (x < w * .07 || x > w * .93) continue;
      const y = lerp(top(x), h, .55 + .29 * nearRow());
      const r = (.062 + .135 * nearRow()) * h;
      const lean = side * r * (.21 + .74 * nearRow());
      const hue = mixs(deep, cool, nearRow());
      for (let j = 0; j < 4; j++) {
        const px = x + (j - 2) * r * .15, len = r * (.66 + .44 * nearRow());
        const dx = lean + (j - 2) * .24 * r;
        if (px < r * .18 || px + dx < 2 || px > w - r * .18 || px + dx > w - 2) continue;
        blade(px, y, len, dx, .13 * len, hue, nearRow() < .18 ? mixs(cool, lit, .31) : null);
      }
    }
    const nt = R.night, petal = mixs(mixs(o.petal ?? k.paper, R.hex.fill, 0.34 * nt), base, 0.2 * nt), pShade = mixs(petal, base, 0.34), heart = mixs(o.heart ?? k.led, base, 0.22 * nt);
    for (const [i, f] of flowers.entries()) {
      flowerHead(c, f.x, f.y, f.r, { start:f.a0,count:f.np,tilt:.79+.21*Math.cos(f.a0),lx,ly,petal,shade:pShade,heart,base });
      // One blade across the stem, leaving a clean flower silhouette.
      if (i % 3 === 1) blade(f.x - side * f.r, Math.max(f.y + f.r * 2.3, top(f.x)+2), f.r * 1.74, side * f.r * .59, 1.4 + f.r * .12, mid, tipC);
    }
    if (!foot) fade();
  });
}
// Overlapping petals, tipped around the centre. Used both in the meadow
// and in the bigger sprays seen against dark leaves in the foreground.
function flowerHead(
  c: C2,
  x: number,
  y: number,
  r: number,
  o: {
    start: number;
    count: number;
    tilt: number;
    lx: number;
    ly: number;
    petal: string;
    shade: string;
    heart: string;
    base: string;
  }
) {
  const { start, count, tilt, lx, ly, petal, shade, heart, base } = o;
  c.save();
  c.translate(x, y);
  c.scale(1, tilt);
  const pr = r * 0.467,
    pd = r * 0.533;
  for (let pass = 0; pass < 2; pass++)
    for (let j = 0; j < count; j++) {
      const a = start + (j * TAU) / count,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const away = dx * lx + dy * ly < -0.1;
      if ((pass === 0) !== away) continue;
      const px = dx * pd,
        py = dy * pd;
      const side = away ? mixs(petal, shade, 0.56) : petal;
      c.fillStyle = lgrad(c, 0, 0, px, py, [
        [0, shade],
        [1, side],
      ]);
      const w = pr * (0.74 + 0.074 * Math.sin(a * 2));
      c.fill(ell(px, py, pr, w, a));
      if (r > 10 && !away) {
        c.save(); keepAlpha(c);
        c.fillStyle = css(shade, 0.43);
        c.fill(ell(px * 0.76 - lx * w * 0.41, py * 0.76 - ly * w * 0.41, pr * 0.77, w * 0.51, a)); c.restore();
      }
    }
  c.fillStyle = mixs(heart, base, 0.37);
  c.fill(ell(0, 0.052 * r, 0.307 * r, 0.311 * r));
  c.fillStyle = heart;
  c.fill(ell(0.013 * lx * r, -0.012 * r, 0.31 * r, 0.29 * r));
  if (r > 9) {
    c.fillStyle = mixs(heart, petal, 0.42);
    c.fill(ell(0.136 * r * lx, 0.11 * r * ly, r * 0.12, r * 0.084, -0.37));
  }
  c.restore();
}

/** A small drift of flowers, from the foot at the origin. Leave half
 * the width on either side. Vary the petal and heart for new species.
 * Shade (0..1) cools the flowers under a large plant or tree. */
export function paintWildflowers(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    n?: number;
    seed?: number;
    petal?: string;
    heart?: string;
    base?: string;
    lit?: string;
    light?: Pt;
    shade?: number;
  } = {}
) {
  const n = Math.round(o.n ?? 5);
  if (!(w > 0 && h > 0 && n > 0 && Number.isFinite(n))) return;
  const rnd = mulberry32(o.seed ?? 47),
    k = R.c,
    [lx, ly] = skyLight(R, o.light);
  const base = o.base ?? k.plant,
    lit = o.lit ?? k.plantLit;
  const radius = Math.min(w * 0.16, h * 0.157, (w * 0.92) / (n + 1));
  const flowers = [];
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u = (i + 0.28 + 0.44 * rnd()) / n - 0.5,
      x = u * (w - 2 * radius);
    const y = -(h - radius) * (0.98 - 0.34 * Math.abs(u) - rnd() * 0.36);
    const r = radius * (0.59 + 0.41 * rnd());
    const start = x * 0.71,
      bow = x * 0.67 + (rnd() - 0.5) * w * 0.28;
    const exposure = clamp((o.shade ?? 0) + 0.34 * (y / h + 1) + 0.097 * rnd());
    c.strokeStyle = mixs(base, lit, 0.72 - exposure * 0.58);
    c.lineWidth = 0.154 * r;
    c.beginPath();
    c.moveTo(start, -c.lineWidth / 2);
    c.quadraticCurveTo(bow, y * 0.5, x, y);
    c.stroke();
    for (const side of [-1, 1]) {
      const t = 0.29 + rnd() * 0.28;
      const px = lerp(lerp(start, bow, t), lerp(bow, x, t), t);
      const len = Math.min(-y * 0.42, w * 0.49 - Math.abs(px)) * (0.66 + 0.31 * rnd());
      if (len <= 0) continue;
      paintLeaf(c, px, y * t, len, len * 0.32, side * (0.54 + rnd() * 0.66), base, {
        lit: mixs(base, lit, (1 - exposure) * 0.76),
        bow: side * (rnd() - 0.82),
        light: [lx, ly],
        tip: 0.51,
      });
    }
    const petal = mixs(o.petal ?? mixs(k.paper, k.lampLight, 0.47), R.hex.fill, exposure);
    const heart = mixs(o.heart ?? k.warmLight, base, exposure * 0.58);
    flowers.push({ x, y, r, petal, heart });
  }
  flowers.sort((a, b) => a.y - b.y);
  for (const { x, y, r, petal, heart } of flowers) {
    c.save();
    c.translate(x, y);
    c.rotate((0.42 * x) / w + 0.94 * (rnd() - 0.5));
    flowerHead(c, 0, 0, r, {
      start: rnd() * TAU,
      count: 5 + Math.floor(3 * rnd()),
      tilt: 0.59 + 0.39 * rnd(),
      lx,
      ly,
      petal,
      shade: mixs(petal, k.wallShade, 0.37),
      heart,
      base,
    });
    c.restore();
  }
  c.restore();
}
/** How much of the night a potted thing takes: 0 by day (its own colours), 1 under a cool night key (moon, screens:
 * it sinks to the night's values); a warm key (a lamp-lit room, a low sun) leaves it most of its colour. */
const nightOf = (R: Rig) => {
  const k = R.keyc, warm = clamp(((k[0] - k[2]) / Math.max(1e-3, k[0], k[1], k[2])) * 1.25 + 0.6);
  return R.night * (1 - 0.7 * warm);
};
/**
 * A plant pot (bake time), origin its bottom centre, `pw` its top width, `ph` its height: a tapered body in three
 * values (its face, a shadow plane on the side away from the rig's light, a narrow lit plane toward it), a rim with a
 * lit top around the dark opening, the soil in it, and under the foot a tight contact shadow inside a softer one.
 * Colour: the rig's pot, a cream glaze or terracotta (`kind`); under a night rig the glazes keep their hue and come
 * down to the night's values (a cream pot is a lavender grey by moonlight, not a lamp).
 */
function paintPot(c: C2, R: Rig, pw: number, ph: number, kind: 0 | 1 | 2) {
  const k = R.c, d = nightOf(R), sx = R.L[0] >= 0 ? 1 : -1;
  const glaze = kind === 1 ? mixs(k.paper, k.wallShade, 0.22) : kind === 2 ? mixs(k.wood, k.rug, 0.45) : k.pot;
  // (the night keeps each glaze its hue: the cream sinks toward the palette's own night pot, a lavender grey, the
  // terracotta toward a red-brown; nothing of the night's blue is mixed in here)
  const col = kind === 0 ? glaze : kind === 1 ? mixs(deepen(glaze, 0.66 * d), k.pot, 0.85 * d) : mixs(deepen(glaze, 0.5 * d), k.rugInner, 0.25 * d);
  // (by day its lit side takes the key's colour and its shade the rig's shadow; at night both stay the glaze's own
  // hue, lighter and deeper, or a cool key and a navy shadow would make every pot the same blue-grey)
  const dark = mixs(mixs(col, R.hex.shadow, 0.6), mixs(deepen(col, 0.4), R.hex.shadow, 0.14), d), lit = mixs(mixs(col, R.hex.key, 0.34), mixs(gain(col, 2.1), R.hex.key, 0.06), d), soil = mixs(mixs(k.woodDark, k.wood, 0.25), R.hex.shadow, 0.45 * d);
  const ry = pw * 0.085, yo = -ph * 1.16 + ry, rimH = ph * 0.2, bow = pw * 0.035;
  // the contact shadow, lying a little to the side away from the light
  c.save(); c.translate(-sx * pw * 0.05, 0.5); c.scale(1, Math.min(0.11, 6 / (pw * 0.62)));
  c.fillStyle = rgrad(c, 0, 0, pw * 0.62, [[0, css(R.hex.shadow, 0.5)], [0.55, css(R.hex.shadow, 0.26)], [1, css(R.hex.shadow, 0)]]);
  c.fillRect(-pw * 0.62, -pw * 0.62, pw * 1.24, pw * 1.24);
  c.restore();
  c.fillStyle = css(R.hex.shadow, 0.62); c.fill(ell(-sx * pw * 0.02, 0, pw * 0.4, Math.max(1.2, pw * 0.022)));
  // the body
  const body = (dx: number) => {
    const p = new Path2D();
    p.moveTo(-pw * 0.47 + dx, -ph); p.lineTo(pw * 0.47 + dx, -ph); p.lineTo(pw * 0.385 + dx, -bow * 1.6);
    p.bezierCurveTo(pw * 0.375 + dx, -bow * 0.2, pw * 0.2 + dx, 0, dx, 0); p.bezierCurveTo(-pw * 0.2 + dx, 0, -pw * 0.375 + dx, -bow * 0.2, -pw * 0.385 + dx, -bow * 1.6);
    p.closePath();
    return p;
  };
  const bp = body(0);
  // (the light falls off round it in a soft, steep ramp: lit over the quarter turned to the light, falling across the
  // next third, then its shade side, a little of the sky's light on its far edge)
  c.fillStyle = lgrad(c, sx * pw * 0.47, 0, -sx * pw * 0.47, 0, [[0, lit], [0.22, mixs(col, lit, 0.7)], [0.54, mixs(col, dark, 0.55)], [0.84, dark], [1, mixs(dark, R.hex.fill, 0.14)]]);
  c.fill(bp);
  c.save(); c.clip(bp); // the rim's shadow on the body, the foot turning under
  c.fillStyle = css(dark, 0.7); c.fill(ell(0, yo + rimH + ry * 0.25, pw * 0.56, ry * 1.5));
  c.fillStyle = lgrad(c, 0, -ph * 0.16, 0, 0, [[0, css(dark, 0)], [1, css(dark, 0.6)]]); c.fillRect(-pw, -ph * 0.16, pw * 2, ph * 0.2);
  c.restore();
  // the rim: a band whose top and foot follow the opening's curve
  const rim = new Path2D();
  rim.moveTo(-pw * 0.53, yo); rim.lineTo(-pw * 0.53, yo + rimH - ry * 0.3); rim.bezierCurveTo(-pw * 0.5, yo + rimH + ry * 0.9, pw * 0.5, yo + rimH + ry * 0.9, pw * 0.53, yo + rimH - ry * 0.3); rim.lineTo(pw * 0.53, yo); rim.closePath();
  c.fillStyle = lgrad(c, -sx * pw * 0.53, 0, sx * pw * 0.53, 0, [[0, mixs(col, dark, 0.9)], [0.42, mixs(col, dark, 0.5)], [0.74, mixs(col, lit, 0.5)], [1, lit]]);
  c.fill(rim);
  // its top face, the opening and the soil
  const lip = ell(0, yo, pw * 0.53, ry);
  c.fillStyle = lgrad(c, -sx * pw * 0.53, 0, sx * pw * 0.53, 0, [[0, mixs(col, dark, 0.3)], [0.5, mixs(col, lit, 0.45)], [1, mixs(lit, R.hex.key, 0.25 * (1 - d))]]);
  c.fill(lip);
  const hole = ell(0, yo + ry * 0.06, pw * 0.455, ry * 0.76);
  c.fillStyle = mixs(dark, R.hex.shadow, 0.6); c.fill(hole);
  c.save(); c.clip(hole);
  c.fillStyle = soil; c.fill(ell(0, yo + ry * 0.5, pw * 0.44, ry * 0.72));
  c.fillStyle = mixs(soil, lit, 0.3); c.fill(ell(sx * pw * 0.16, yo + ry * 0.74, pw * 0.2, ry * 0.36));
  c.restore();
}
/**
 * The leaves of a potted plant, laid on a sheet of their own from the back one to the front: each throws a shadow
 * on the leaves it covers before it is painted. By day they are the rig's greens, each in two planes; under a night
 * rig they sink to a dark teal and only the few that face the light keep a lit half, one or two an edge.
 */
function potLeaves(c: C2, R: Rig, box: [number, number, number, number], leaves: { x: number; y: number; len: number; wid: number; rot: number; back: boolean; bow: number }[]) {
  const k = R.c, d = nightOf(R), [lx, ly] = skyLight(R), [bx, by, bw, bh] = box;
  const face = mixs(k.plant, mixs(deepen(k.plant, 0.38), k.leafTeal, 0.25), d), lit = mixs(k.plantLit, mixs(k.leafTealLit, k.plantLit, 0.3), d), back = mixs(face, mixs(k.leafNear, k.leafTeal, 0.5 * d), 0.4);
  const shade = css(deepen(back, 0.5), 0.7), edge = mixs(lit, R.hex.key, 0.35);
  c.save(); c.translate(bx, by);
  sheet(c, bw, bh, (g) => {
    g.translate(-bx, -by);
    for (const [i, l] of leaves.entries()) {
      const dir = l.rot - Math.PI / 2, toLight = Math.cos(dir) * lx + Math.sin(dir) * ly;
      // the share of the light this leaf takes: all of it by day, at night only where it faces the light
      const share = lerp(1, toLight > 0.2 && i % 3 !== 1 ? 0.9 : 0.12, clamp(d * 1.15)), sh = Math.max(2.5, l.len * 0.07);
      g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(l.x - lx * sh, l.y - ly * sh * 0.5 + sh * 0.6); g.rotate(l.rot);
      g.fillStyle = shade; g.fill(leafPath(l.len, l.wid, l.bow));
      g.restore();
      paintLeaf(g, l.x, l.y, l.len, l.wid, l.rot, l.back ? back : face, { lit: l.back ? mixs(face, lit, 0.35) : lit, light: [lx, ly], litA: (l.back ? 0.7 : 0.85) * share, bow: l.bow, tip: .15 + .22 * (i % 3), edgeW: .12, edge: !l.back && share > .5 && i % 3 !== 0 ? edge : undefined });
    }
  });
  c.restore();
}
/** A big leafy plant in a pot (the references' left corner, reference 05's floor plants), origin at the pot's bottom
 * centre: broad leaves fanning from the soil on tapering stems, the back ones darker, each front one shading what it
 * covers. It takes the rig: daylight greens and a light ceramic by day, dark teal leaves and a dim glaze at night. */
export function paintPottedPlant(c: C2, R: Rig, s = 1, seed = 3) {
  const k = R.c, rnd = mulberry32(seed), d = nightOf(R);
  c.save(); c.scale(s, s);
  paintPot(c, R, 100, 80, (seed % 3) as 0 | 1 | 2);
  // stems, then broad leaves fanning out (back ones darker)
  const leaves: { a: number; len: number; back: boolean }[] = [];
  for (let i = 0; i < 11; i++) leaves.push({ a: -Math.PI / 2 + (i / 10 - 0.5) * 2.5 + (rnd() - 0.5) * 0.25, len: 70 + 60 * rnd(), back: i % 2 === 0 });
  const list: { x: number; y: number; len: number; wid: number; rot: number; back: boolean; bow: number }[] = [];
  c.fillStyle = mixs(mixs(k.plant, k.woodDark, 0.3), k.leafNear, 0.6 * d);
  for (const back of [true, false]) for (const L of leaves) {
    if (L.back !== back) continue;
    const bx = Math.cos(L.a) * L.len * .34, by = -84 + Math.sin(L.a) * L.len * .38;
    limb(c, 0, -81, bx * 0.4, -84 + (by + 84) * 0.2, bx, by, 4.2, 2.4);
    list.push({ x: bx, y: by, len: L.len * (.71 + .13 * rnd()), wid: L.len * (.14 + .12 * rnd()),
      rot: L.a + Math.PI / 2 + .34 * Math.cos(L.a), back, bow: (rnd() - .5) * 1.6 });
    if (!back) list.push({ x: bx * .4, y: -83 + (by + 83) * .17, len: L.len * .53, wid: L.len * .16,
      rot: L.a + Math.PI / 2 + (rnd() - .4), back, bow: (rnd() - .5) * 1.4 });
  }
  potLeaves(c, R, [-186, -326, 372, 300], list);
  c.restore();
}
/** Origin at the pot's bottom centre. A number counts hanging vines.
 * Set length from the pot rim in drawing units before scale. */
export function paintSmallPlant(c: C2, R: Rig, s = 1, seed = 5, trail: number | { count?: number; length?: number } = 0) {
  const count = typeof trail === 'number' ? trail : trail.count ?? 2;
  const length = typeof trail === 'number' ? 156 : trail.length ?? 156;
  if (!Number.isFinite(count + length)) throw Error('Use a finite count and length for the vines');
  const k = R.c, rnd = mulberry32(seed), d = nightOf(R), [lx, ly] = skyLight(R);
  const face = mixs(k.plant, mixs(deepen(k.plant, 0.38), k.leafTeal, 0.25), d), dark = mixs(face, mixs(k.leafNear, k.leafTeal, 0.5 * d), 0.4), lit = mixs(k.plantLit, mixs(k.leafTealLit, k.plantLit, 0.3), d);
  c.save(); c.scale(s, s);
  paintPot(c, R, 36, 24, (seed % 3) as 0 | 1 | 2);
  const steps = Math.max(1, Math.round(length / 13));
  for (let j = 0; j < count && length > 0; j++) {
    const dir = j % 2 ? 1 : -1, pts: [number, number][] = [];
    let x = dir * 14, y = -20;
    for (let i = 0; i <= steps; i++) {
      pts.push([x, y]);
      x += dir * (2 + rnd() * 5) * (i < 4 ? 1.4 : i <= 12 ? .6 : .45 * Math.cos(.24 * (i-12)));
      y += length / steps;
    }
    c.strokeStyle = dark; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    pts.forEach((p, i) => {
      if (i === 0) return;
      const side = i % 2 ? 1 : -1, sz = 9 + 3 * rnd() - i * 3 / steps, rot = side * (1.9 + 0.4 * rnd()) + (dir > 0 ? 0.2 : -0.2);
      paintLeaf(c, p[0], p[1], sz * 1.5, sz * 0.75, rot, i % 3 ? face : dark, { lit, light: [lx, ly], litA: 0.75 * lerp(1, i % 3 === 0 ? 0.6 : 0.12, clamp(d * 1.15)), bow: side * 0.3 });
    });
  }
  const list: { x: number; y: number; len: number; wid: number; rot: number; back: boolean; bow: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.1 + (rnd() - 0.5) * 0.3, len = 26 + 16 * rnd();
    list.push({ x: 7 * Math.sin(a), y: -26, len, wid: len * (.15 + .17 * rnd()), rot: a + .26 * Math.sin(a), back: i % 2 === 0, bow: (rnd() - .5) * 1.5 });
  }
  // (the back leaves first, then the front ones over them)
  list.sort((p, q) => (p.back ? 0 : 1) - (q.back ? 0 : 1));
  potLeaves(c, R, [-62, -110, 124, 96], list);
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// Sky: clouds and the moon
// ------------------------------------------------------------------------------------------------------------
/**
 * A sheet of the painter's own: `paint` draws on a scratch canvas that covers (0..w, 0..h) at the caller's resolution,
 * and the sheet is then laid onto `c`. What is erased or masked on it (destination-out) touches nothing painted earlier
 * on `c`, and nothing lands outside the box. `s`: device px per art px, for a filter's lengths.
 */
function sheet(c: C2, w: number, h: number, paint: (g: C2, s: number) => void) {
  const m = CanvasRenderingContext2D.prototype.getTransform.call(c); // the device matrix (a baked context reports art px)
  const s = Math.hypot(m.a, m.b) || 1, fx = m.e - Math.floor(m.e), fy = m.f - Math.floor(m.f);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * s + fx) + 1; cv.height = Math.ceil(h * s + fy) + 1;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.translate(fx, fy); g.scale(s, s); // (the sheet's texels fall on the caller's: laid back, nothing is resampled)
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  paint(g, s);
  c.drawImage(cv, -fx / s, -fy / s, cv.width / s, cv.height / s);
}
/** The rig's key light as a painter of things under the open sky takes it: its side, and always from above. */
const skyLight = (R: Rig, light?: Pt): Pt => {
  const x = light ? light[0] : R.L[0], y = light ? light[1] : Math.min(R.L[1], -0.38), m = Math.hypot(x, y) || 1;
  return [x / m, y / m];
};

// Cumulus (references 05, 07, 08): a cloud is a stack of scalloped ranks. The back rank is the tallest and the lightest,
// its lobes of very different sizes, those the light reaches carrying a crisp lighter cap; each nearer rank is lower and
// a step deeper, a different rhythm of lobes; the last sinks into the sky's own colour and the base dissolves.
interface Lobe { x: number; y: number; r: number }
const LOBE_W = 1.1; // a lobe is a little wider than tall
/**
 * A rank of overlapping lobes from x0 to x1 over the base line `by`: each lobe's top touches `top(u)` (px above the
 * base, u 0..1 along the rank), its radius one of three sizes of `rad(u)` (never the same size twice running) and at
 * most `dome` × its height: under 1 it stands as a round head, over 1 only the broad crown of a larger round shows.
 */
function lobeRank(rnd: () => number, x0: number, x1: number, by: number, top: (u: number) => number, rad: (u: number) => number, rmin: number, dome = 0.62): Lobe[] {
  const out: Lobe[] = [], span = Math.max(1, x1 - x0);
  let cls = Math.floor(rnd() * 3), x = x0, prev = 0;
  for (let i = 0; i < 90; i++) {
    cls = (cls + 1 + Math.floor(rnd() * 2)) % 3;
    const f = (cls === 0 ? 1 : cls === 1 ? 0.64 : 0.4) * (0.88 + 0.24 * rnd()), gap = .46 + .34 * rnd();
    let r = rmin, cx = x, u = 0;
    for (let it = 0; it < 3; it++) { // (its radius depends on where it stands, and that on its radius)
      cx = i === 0 ? x0 + r * LOBE_W : x + (prev + r) * LOBE_W * gap;
      u = clamp((cx - x0) / span);
      r = Math.max(rmin, Math.min(rad(u) * f, top(u) * dome));
    }
    if (cx + r * LOBE_W > x1 && out.length > 1) break;
    out.push({ x: cx, y: by - Math.max(top(u), r * .55) + r * (1 + .24 * rnd()), r });
    x = cx; prev = r;
  }
  // spread the rank so its last lobe ends on x1
  const a = out[0]!, b = out[out.length - 1]!, k = b.x > a.x ? (x1 - b.r * LOBE_W - a.x) / (b.x - a.x) : 1;
  for (const l of out) l.x = a.x + (l.x - a.x) * Math.min(k, 1.3);
  return out;
}
/** Whether a rank lies over the point: one of its lobes or, with `mass`, what hangs under them. */
function rankOver(ls: Lobe[], px: number, py: number, mass = true, start = 0) {
  for (let j = start; j < ls.length; j++) {
    const l = ls[j]!;
    if (((px - l.x) / (l.r * LOBE_W)) ** 2 + ((py - l.y) / l.r) ** 2 < 1) return true;
  }
  if (mass) for (let i = 1; i < ls.length; i++) { const a = ls[i - 1]!, b = ls[i]!; if (px >= a.x && px <= b.x) return py > lerp(a.y, b.y, (px - a.x) / Math.max(1e-6, b.x - a.x)); }
  return false;
}
/**
 * Paint one rank: its mass (the lobes and all that is under them) in one fill that runs from `c0` at the rank's top
 * to `c1` at the base line, so no lobe shows an edge inside it; then the light, as a broad plane of `cap` on the
 * lit side of the lobes that stand clear there, fading to the body of each lobe. Only the big lobes carry one, at most `capN` of them, the biggest first (a plane on every lobe is a
 * pattern), and none whose plane a nearer lobe or one of the nearer ranks (`front`) would mostly hide: what is left
 * of it would be a sliver. `capK` scales its depth.
 */
function paintRank(g: C2, ls: Lobe[], by: number, yb: number, c0: string, c1: string, cap: string | null, lx: number, ly: number, rnd: () => number, capK = 1, capN = 99, front: Lobe[][] = [], edge = 0) {
  if (!ls.length) return;
  const y0 = Math.min(...ls.map((l) => l.y - l.r)), rmax = Math.max(...ls.map((l) => l.r));
  g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 1e5 + yb); g.clip(); // (nothing of a rank reaches under the line where its foot is gone)
  g.fillStyle = lgrad(g, 0, y0, 0, by, [[0, c0], [1, c1]]);
  g.beginPath(); g.moveTo(ls[0]!.x - ls[0]!.r * LOBE_W * 0.6, yb);
  for (const l of ls) g.lineTo(l.x, Math.min(l.y, yb));
  g.lineTo(ls[ls.length - 1]!.x + ls[ls.length - 1]!.r * LOBE_W * 0.6, yb); g.closePath(); g.fill();
  const order = [...ls].sort((a, b) => a.y - b.y); // the high ones behind
  if (!cap) {
    for (const l of order) g.fill(ell(l.x, l.y, l.r * LOBE_W, l.r));
    g.restore(); return;
  }
  // the lobes whose side to the light stands clear: of five points across the plane, at most two under a nearer lobe
  // of this rank or under a nearer rank
  const la = Math.atan2(ly, lx), open = order.filter((l, i) => {
    if (l.r < rmax * (.58 - edge * .18)) return false;
    let n = 0;
    for (const da of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const px = l.x + Math.cos(la + da) * l.r * LOBE_W * 0.8, py = l.y + Math.sin(la + da) * l.r * 0.8;
      if (!rankOver(order, px, py, false, i + 1) && !front.some((f) => rankOver(f, px, py))) n++;
    }
    return n >= (edge > .5 ? 2 : 3);
  });
  const may = new Set(open.sort((a, b) => b.r - a.r).slice(0, capN));
  for (const l of order) {
    const outline = ell(l.x, l.y, l.r * LOBE_W, l.r);
    g.fill(outline); // cover the planes of the lobes behind it
    const wide = rnd();
    if (!may.has(l)) continue;
    // A single plane that follows the lobe and tapers to a point at
    // either end. The thick part sits above the light, even at sunset.
    const dir = Math.atan2(ly - .44, lx), r = l.r, da = .59 + .78 * wide + .34 * (1 - wide) * edge;
    const tip = new Path2D();
    tip.ellipse(l.x, l.y, r * LOBE_W, r, 0, dir - da, dir + da);
    const inner = r * (1 - (.4 + .3 * wide) * capK * (1 - .34 * edge));
    const point = (a: number, d: number): Pt => [l.x + d * Math.cos(a) * LOBE_W, l.y + d * Math.sin(a)];
    if (edge) {
      const d = (4 * inner - r * Math.cos(da)) / 3, offset = .37 * r * Math.sin(da);
      const a = Math.atan2(offset,d), mag=Math.hypot(d,offset);
      tip.bezierCurveTo(...point(dir+a,mag), ...point(dir-a,mag), ...point(dir-da,r));
    } else tip.quadraticCurveTo(...point(dir, 2 * inner - r * Math.cos(da)), ...point(dir - da, r));
    g.save(); g.clip(outline);
    g.fillStyle = lgrad(g, l.x, l.y - r, l.x, l.y + .5 * r, [[0, mixs(cap,c0,.5 - .46 * edge)], [.29, mixs(c0,cap,.19 + .72 * edge)], [.64,mixs(c0,cap,.63 * edge)], [1,c1]]);
    g.fill(tip);
    // Break the inner edge with smaller billows in the same bank.
    const scallops = new Path2D();
    for (let i = 0; i < 4; i++) {
      const a = dir + da * (-.55 + i * .41);
      const [x, y] = point(a, inner - .18 * r * (Math.sin(i + wide) + 1.24 * edge));
      const s = r * (.28 + .073 * Math.sin(34 * wide + i * 2));
      scallops.addPath(ell(x, y, s * LOBE_W, s));
    }
    g.fillStyle = lgrad(g, 0, y0, 0, by, [[0, css(c0,.71)], [1, css(c1,.84)]]);
    g.fill(scallops);
    g.restore();
  }
  g.restore();
}
/** A few ribbons shear away from the denser part of the cloud. Keep the
 * cool underside broad between them and catch the light on the top edge. */
function wisps(c: C2, w: number, h: number, rnd: () => number, shade: string, lit: string, wind: number) {
  c.save();
  for (let i = 0; i < 6; i++) {
    const length = w * (.17 + .31 * rnd());
    const x = length * .5 + (w - length) * (i < 2 ? .5 + .42 * wind : rnd());
    const y = h * (i < 2 ? .77 + .028 * i : .54 + .28 * rnd()), r = (.012 + .028 * rnd()) * h;
    c.fillStyle = lgrad(c, x, y - r, x, y + r, [[0, css(lit,.76)], [.37, css(lit,.43)], [.45, css(shade,.66)], [1, css(shade,.12)]]);
    const dx = length / 2;
    c.beginPath(); c.moveTo(x - dx, y);
    c.quadraticCurveTo(x + wind * .5 * dx, y - 2 * r, x + dx, y - r * .3);
    c.quadraticCurveTo(x, y + r, x - dx, y); c.fill();
  }
  c.restore();
}

/** Dissolve the foot of what is on the sheet: fully there above y0, gone by y1, with soft bites up into it so the
 * underside is no ruled line: each bite is centred on the line where the foot is gone, about as deep as the step from
 * y0 to y1 and a few of it wide, so between two bites the foot hangs its full depth, a shallow lobe; `ends` (px) thins
 * the two ends as well. */
function dissolveFoot(g: C2, w: number, h: number, y0: number, y1: number, rnd: () => number, bites: number, ends = 0) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.fillStyle = lgrad(g, 0, y0, 0, y1, [[0, 'rgba(0,0,0,0)'], [0.35, 'rgba(0,0,0,0.22)'], [0.75, 'rgba(0,0,0,0.8)'], [1, 'rgba(0,0,0,1)']]);
  g.fillRect(0, y0, w, h - y0);
  for (let i = 0; i < bites; i++) {
    const s = y1 - y0, x = ((i + 0.15 + 0.7 * rnd()) / bites) * w, rx = s * (1.3 + 1.5 * rnd()), ry = s * (0.9 + 0.6 * rnd());
    g.save(); g.translate(x, y1 + ry * 0.12); g.scale(rx / ry, 1);
    g.fillStyle = rgrad(g, 0, 0, ry, [[0, 'rgba(0,0,0,1)'], [0.55, 'rgba(0,0,0,0.9)'], [0.82, 'rgba(0,0,0,0.42)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(-ry, -ry, ry * 2, ry * 2);
    g.restore();
  }
  if (ends > 0) for (const [xa, xb] of [[0, ends], [w, w - ends]] as const) {
    g.fillStyle = lgrad(g, xa, 0, xb, 0, [[0, 'rgba(0,0,0,1)'], [0.5, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(Math.min(xa, xb), 0, ends, h);
  }
  g.restore();
}
/** How light a colour is, 0..1, as the eye takes it. */
const luma = (col: Col) => { const [r, g, b] = lin(col); return Math.pow(0.2126 * r + 0.7152 * g + 0.0722 * b, 1 / 2.2); };
/**
 * The three ranks' tones from the cloud's two colours, by the light the rig gives a sky. At night the cloud is flat
 * blues over the sky, each rank a step deeper than the one behind, and the one or two big lobes turned to the light
 * carry a plane a little lighter than the cloud's lit colour (`caps` 2). Under a low sun its body keeps close to the
 * sky's own value, a shape of hue, and the light is a broad plane on the one or two big lobes that face it. By day,
 * where a rig's cloud and its lit colour are nearly one, the top rank is nearly the lit colour, the shade is taken a
 * step toward the sky's blue, and every big lobe open to the light carries its plane.
 */
function cloudTones(R: Rig, base0: string, lit: string) {
  const sky = R.c.skyMid, night = smootherstep(0.9, 0.96, R.night), dl = luma(lit) - luma(base0), flat = clamp(1 - dl / 0.16), day = (1 - night) * flat, sun = (1 - night) * (1 - flat);
  // (by day the shade is the lit colour a step toward the sky's blue: a cream mixed with that blue would be a grey)
  const body = mixs(base0, mixs(mixs(lit, base0, 0.4), R.c.skyTop, 0.24), day);
  const base = mixs(body, R.c.hill, .47 * sun), m = (kn: number, ks: number, kd: number) => mixs(base, lit, night * kn + sun * ks + day * kd);
  // (a cloud far darker than its light, a blue one under a peach sun: its back rank stands in that light, or the
  // lit planes would be bright pieces apart from it)
  const far = 0.5 * clamp((dl - 0.22) / 0.16);
  return {
    cap: night > 0.5 ? mixs(lit, R.c.moonGlow, 0.34) : mixs(lit, base, 0.2 * sun), capB: night > 0.5 ? mixs(lit, R.c.moonGlow, 0.08) : m(0, 0.6, 0.86), caps: night > .5 ? 1 : sun > .5 ? 2 : 4,
    a0: m(.56, .19 + far, .77), a1: m(.31, .08 + far * .45, .49),
    b0: m(.28, .1 + far * .66, .42), b1: m(.15, .055 + far * .3, .33),
    c0: m(.14, .07 + far * .24, .1), c1: mixs(m(.055, .08, 0), sky, .21),
  };
}
/**
 * A bank of cloud (0..w, 0..h) standing behind a horizon or at a city's feet: a long range of cumulus, taller in a
 * swell or two, in three ranks (the back one lit, toward `light`; the nearer ones lower and deeper). Its top is a
 * crisp scalloped edge; its foot and its two ends dissolve, so it lies in the air without a ruled base. `n`: about
 * how many big lobes across.
 */
export function paintCloudBank(c: C2, w: number, h: number, R: Rig, o: { seed?: number; n?: number; base?: string; lit?: string; light?: Pt; edge?: number } = {}) {
  if (!(w > 0 && h > 0)) return;
  const rnd = mulberry32(o.seed ?? 7), n = o.n ?? Math.ceil(w / 70), base = o.base ?? R.c.cloud, lit = o.lit ?? R.c.cloudLit, [lx, ly] = skyLight(R, o.light);
  const T = cloudTones(R, base, lit), by = h * .8, H = by - 3, big = Math.min(H * .41, Math.max(H * .258, (w / n) * 1.04)), yb = h * 0.975;
  // the range's height: low at both ends, a main swell off the middle and a second, lower one
  const u0 = 0.28 + 0.44 * rnd(), u1 = u0 < 0.5 ? u0 + 0.3 + 0.14 * rnd() : u0 - 0.3 - 0.14 * rnd(), p0 = rnd() * TAU, p1 = rnd() * TAU;
  const swell = (u: number) => Math.pow(Math.sin(Math.PI * clamp(u)), 0.45) * (0.372 + 0.657 * Math.exp(-(((u - u0) / 0.224) ** 2)) + 0.318 * Math.exp(-(((u - u1) / 0.137) ** 2)) + 0.07 * Math.sin(u * 17 + p0));
  const top = (k: number, ph: number, lift: number) => (u: number) => H * clamp(k * swell(u) * (1 + 0.14 * Math.sin(u * 9 + ph)) / 1.14 + lift * Math.sin(Math.PI * u), 0.02, 1);
  sheet(c, w, h, (g) => {
    const m = w * 0.012 + 2;
    const A = lobeRank(rnd, m + w * 0.03 * rnd(), w - m - w * 0.03 * rnd(), by, top(1, p0, 0), () => big, h * .044),
      B = lobeRank(rnd, m, w - m, by, top(.54, p1, .114), () => big * .78, h * .059, .83),
      C = lobeRank(rnd, m, w - m, by, top(.234, p0 + 2, .043), () => big, h * .077, 1.24);
    // Break the broad tops with smaller bulges on their shoulders.
    // Keep them in the same rank so they cast the same silhouette
    // when the light changes. Place every bulge over its own lobe.
    const detail = mulberry32((o.seed ?? 7) + 422);
    for (const rank of [A, B, C]) {
      const count = rank.length;
      for (let i = 0; i < count; i++) {
        const { x, y, r } = rank[i]!;
        if (r < 7) continue;
        const dir = detail() > .5 ? 1 : -1;
        const a = -Math.PI * .5 + (.69 + .806 * detail()) * dir;
        const d = r * (.285 + .217 * detail()), b = r - (.25 + .36 * detail()) * d;
        const u = x + LOBE_W * b * Math.cos(a);
        rank.push({ x: u, y: Math.max(2 + d, y + b * Math.sin(a)), r: d });
      }
      rank.sort((a, b) => a.x - b.x);
    }
    const edge = clamp(o.edge ?? 0);
    paintRank(g, A, by, yb, T.a0, T.a1, T.cap, lx, ly, rnd, .68, T.caps + Math.round(n * edge * .171), [B, C], edge);
    paintRank(g, B, by, yb, T.b0, T.b1, T.capB, lx, ly, rnd, .46, T.caps > 3 ? 99 : 1 + Math.round(edge * 1.36), [C], edge);
    paintRank(g, C, by, yb, T.c0, T.c1, null, lx, ly, rnd);
    wisps(g, w, h, rnd, T.c0, T.a1, Math.sign(lx));
    // (the foot goes over a short step, so the bank keeps its level base as a shape)
    dissolveFoot(g, w, h, lerp(h * 0.66, yb, 0.55), yb, rnd, Math.max(3, Math.round(w / (h * 1.1))), w * 0.05);
  });
}
/**
 * A cloud on its own in the sky (references 05, 07, 08: cumulus, banked in layers), filling (0..w, 0..h): a lopsided
 * pile, its tower well to one side and smaller lobes trailing to the other, in three ranks of lobes of very different
 * sizes; the back rank the lightest, the nearer ones lower and deeper; the light on it as the rig's sky gives it,
 * from `light` (default: the rig's key): a broad lit plane on the big lobes open to it, one or two of them at night
 * and under a low sun. Its base dissolves into the sky (paintCloudBank is the range that stands behind a horizon).
 * `streak`: instead of a pile, one of the thin level clouds that lie near a low sun, filling the box: a long lens
 * pointed at both ends, fuller toward one of them, its top in the lit colour over a slightly deeper underside (bake
 * several, of unequal length). The same `seed`, the same cloud. Bake one or two; drift them at different depths and
 * speeds. With a low key, edge (0..1) turns the broad highlight into a bright sliver.
 */
export function paintCloud(c: C2, w: number, h: number, R: Rig, o: { seed?: number; base?: string; lit?: string; light?: Pt; streak?: boolean; edge?: number } = {}) {
  if (!(w > 0 && h > 0)) return;
  const rnd = mulberry32(o.seed ?? 5), base = o.base ?? R.c.cloud, lit = o.lit ?? R.c.cloudLit, [lx, ly] = skyLight(R, o.light);
  const T = cloudTones(R, base, lit), by = h * 0.8, H = by - 3, yb = h * 0.955;
  if (o.streak) {
    // the lens, and a shorter one riding on it toward its fuller end, so the top is not a ruled spindle
    // A distant streak can be only a few units across. Both ends
    // stay inside the box so the fringe's sine taper stays positive.
    const inset = Math.min(2, w * .17);
    const dir = rnd() < 0.5 ? -1 : 1, x0 = inset + w * 0.06 * rnd(), x1 = w - inset - w * 0.06 * rnd(), yc = h * 0.58, th = h * 0.42, mx = lerp(x0, x1, 0.5 + dir * (0.1 + 0.14 * rnd()));
    const ac = 0.5 + dir * (0.13 + 0.08 * rnd()), al = 0.17 + 0.07 * rnd(), a0 = lerp(x0, x1, ac - al), a1 = lerp(x0, x1, Math.min(0.96, ac + al)), am = lerp(a0, a1, 0.5 + dir * 0.16), ya = yc - th * 0.28;
    const big = new Path2D(), small = new Path2D();
    big.moveTo(x0, yc); big.quadraticCurveTo(mx, yc - th * 1.05, x1, yc); big.quadraticCurveTo(mx, yc + th * 1.2, x0, yc); big.closePath();
    small.moveTo(a0, ya); small.quadraticCurveTo(am, ya - th * 0.9, a1, ya); small.quadraticCurveTo(am, ya + th * 0.8, a0, ya); small.closePath();
    c.fillStyle = T.cap; c.fill(big); c.fill(small);
    // (the underside: what the same shape, moved up, leaves uncovered)
    fillRim(c, [big, small], 0, -th * 0.52, T.capB);
    if (o.edge) {
      // Tiny breakaways travel along the trail rather than another ruled line.
      c.save(); c.globalAlpha *= clamp(o.edge);
      for (let j=0;j<27;j++) {
        const x = lerp(x0, x1, rnd()), t = Math.sin(Math.PI * x / w), r = t * (1.1 + rnd() * .69) * th;
        c.fillStyle = j % 3 ? T.cap : T.capB;
        c.fill(ell(x, yc - r * (.07 + .7 * rnd()), w * (.006 + .04 * rnd()), r * (.18 + .31 * rnd())));
      }
      c.restore();
    }
    return;
  }
  // the mass: a main tower well to one side, a lower shoulder beside it, small lobes trailing to the far end
  const q = rnd(), u0 = q < 0.5 ? 0.22 + 0.26 * q : 0.65 + 0.26 * (q - 0.5), s0 = 0.17 + 0.07 * rnd(), u1 = u0 < 0.5 ? u0 + 0.28 + 0.12 * rnd() : u0 - 0.28 - 0.12 * rnd(), a1 = 0.4 + 0.2 * rnd(), ph = rnd() * TAU, tail = u0 < 0.5 ? 1 : -1;
  const env0 = (u: number) => Math.pow(Math.sin(Math.PI * clamp(u)), 1.1) * Math.min(1, 0.22 + 0.78 * Math.exp(-(((u - u0) / s0) ** 2)) + a1 * Math.exp(-(((u - u1) / 0.14) ** 2)));
  let peak = 0;
  for (let i = 1; i < 40; i++) peak = Math.max(peak, env0(i / 40));
  const env = (u: number) => env0(u) / peak;
  const top = (k: number, lift: number, sh: number) => (u: number) => H * clamp(k * env(clamp(u + sh * (0.5 - u))) + lift * Math.sin(Math.PI * u) * (1 + 0.25 * Math.sin(u * 8 + ph)), 0.02, 1);
  sheet(c, w, h, (g) => {
    // (the body stops short of the art's end on the side its lobes trail to)
    const i0 = w * (tail < 0 ? 0.13 + 0.05 * rnd() : 0.03 + 0.04 * rnd()), i1 = w * (tail > 0 ? 0.13 + 0.05 * rnd() : 0.03 + 0.04 * rnd());
    const A = lobeRank(rnd, 2 + i0, w - 2 - i1, by, top(1, 0, 0), (u) => H * 0.58 * Math.max(0.36, env(u)), h * 0.07), B = lobeRank(rnd, 2 + i0 * 0.8, w - 2 - i1 * 0.8, by, top(.37, .08, .22), () => H * 0.62, h * 0.1, 1.1), C = lobeRank(rnd, 2 + i0 * 0.7, w - 2 - i1 * 0.7, by, top(.11, .07, .65), () => H * 0.9, h * 0.1, 2.4);
    const edge = clamp(o.edge ?? 0);
    if (edge > 0 && H > 3 && i1 + i0 < w) {
      // One high, round tower against the low scallops. Let its lit side
      // break free of the smaller lobes that would cut the light in pieces.
      const x = lerp(i0, w - i1, u0), r = Math.min(H * .54, (w - x) * .8, x * .8);
      for (const l of A) {
        const t = clamp(1.6 - Math.abs(l.x - x) / r);
        l.y += t * edge * .26 * H;
      }
      A.push({ x, y: by - .98 * H + r, r });
      A.sort((a,b)=>a.x-b.x);
    }
    paintRank(g, A, by, yb, T.a0, T.a1, T.cap, lx, ly, rnd, 1, edge > .5 ? 1 : T.caps, [B, C], edge);
    paintRank(g, B, by, yb, T.b0, T.b1, T.capB, lx, ly, rnd, 0.7, T.caps > 3 ? 99 : 1, [C], edge*.52);
    paintRank(g, C, by, yb, T.c0, T.c1, null, lx, ly, rnd);
    wisps(g, w, h, rnd, T.c0, edge ? T.capB : T.a1, tail);
    // (the foot goes over a short step, so the cloud keeps its flat base as a shape)
    dissolveFoot(g, w, h, lerp(h * 0.66, yb, 0.55), yb, rnd, Math.max(2, Math.round(w / (h * 0.9))));
  });
}
/** The moon: a cream disc in the rig's moon colour with a soft halo, its seas a few large connected shapes a step
 * darker in the same hue (twenty marks including the halo). */
export function drawMoonR3(st: Stage, R: Rig, x: number, y: number, r: number, o0: DrawOpts & { k?: number } = {}) {
  // the moon keeps its own colour (reference 05's pale cream disc): a light source is never sunk into the haze its
  // depth would give it (that turned it the sky's blue)
  const o = { ...o0, haze: o0.haze ?? 0.06 }, k = o.k ?? 1;
  st.glow(x, y, r * 4.2, R.c.moonGlow, { ...o, gain: 0.14 * k, k: 2.2 });
  st.glow(x, y, r * 1.7, R.c.moon, { ...o, gain: 0.3 * k, k: 3 });
  // the disc just under the bloom and flat, so it holds its cream; the seas crisp on it
  const g = Math.min(1, 0.7 + 0.25 * k);
  st.disc(x, y, r, R.c.moon, { ...o, gain: g });
  moonSeas(st, x, y, r, mixs(R.c.moon, R.c.wood, .13), g, o);
}

// ------------------------------------------------------------------------------------------------------------
// Illuminated code: a screen whose lines type themselves (live marks, no text rasterized per frame)
// ------------------------------------------------------------------------------------------------------------
export interface CodeLine { indent: number; toks: { w: number; c: number }[] }
/** A seeded page of code: lines of coloured tokens (widths in chars; colour index 0 cyan, 1 amber, 2 coral, 3 pale). */
export function codePage(seed: number, n = 40): CodeLine[] {
  const rnd = mulberry32(seed), out: CodeLine[] = [];
  let indent = 0;
  for (let i = 0; i < n; i++) {
    if (rnd() < 0.12) { out.push({ indent, toks: [] }); continue; }
    const toks: { w: number; c: number }[] = [];
    const m = 1 + Math.floor(rnd() * 4);
    for (let j = 0; j < m; j++) toks.push({ w: 2 + Math.floor(rnd() * 9), c: j === 0 ? (rnd() < 0.5 ? 0 : 2) : rnd() < 0.5 ? 3 : rnd() < 0.6 ? 1 : 0 });
    out.push({ indent, toks });
    if (rnd() < 0.25 && indent < 3) indent++; else if (rnd() < 0.3 && indent > 0) indent--;
  }
  return out;
}
export interface ScreenOpts extends DrawOpts {
  /** characters typed so far (a function of t: e.g. (t - t0) * 14); Infinity shows the page whole */
  typed?: number;
  /** char width and line height in world px */
  cw?: number; lh?: number;
  /** brightness */
  k?: number;
  /** a blinking cursor */
  cursor?: boolean; t?: number;
  /** highlight one line index (a found line, an error) in this colour */
  mark?: { line: number; col: Col; k: number } | null;
  /** first line shown (scroll) */
  scroll?: number;
  /** colours for token indices 0..3 (default the rig's code1..4) */
  palette?: Col[];
}
/**
 * Draw lines of code into a screen rect (world px, top-left x, y, size w × h): each token a short bar with eased
 * corners in its colour, drawn near its own value so amber stays amber and coral coral (the glow is a thin halo round
 * each bar, not a gain that washes it pale). Behind one line in five a dim track to most of the width, after some
 * others a short dim bar, before some indented lines a bullet: the quiet marks a working screen carries beside its
 * bright ones. The dim ones are light added in the screen's own glow colour, so they can only brighten what is under
 * them (code drawn over a pale page, a hologram or through a lens gets no dark bars). What has just been typed is a
 * little brighter than the rest, settling as the typing moves on; the cursor's blink is eased.
 */
export function drawCode(st: Stage, R: Rig, page: CodeLine[], x: number, y: number, w: number, h: number, o: ScreenOpts = {}) {
  const cw = o.cw ?? 7, lh = o.lh ?? 13, th = Math.max(2, lh * 0.38), pad = cw * 1.2, k = o.k ?? 1, A = o.alpha ?? 1;
  const pal = o.palette ?? [R.c.code1, R.c.code2, R.c.code3, R.c.code4], quiet = R.c.screenGlow, g = GLOW3.code * k * 0.72;
  const rows = Math.floor((h - pad) / lh), typed = o.typed ?? Infinity, right = x + w - pad;
  // how far the typing has got: line by line, so the page scrolls when it fills
  let left = typed, last = 0, lastX = x + pad;
  const lens = page.map((l) => l.toks.reduce((s, t) => s + t.w + 1, 0) + 1);
  let total = 0; for (const n of lens) { if (left <= 0) break; left -= n; total++; }
  const scroll = o.scroll ?? Math.max(0, total - rows);
  left = typed;
  let before = 0; // characters on the lines above this one
  for (let i = 0; i < page.length && left > 0; i++) {
    const L = page[i]!, n = lens[i]!, row = i - scroll;
    const shown = Math.min(left, n);
    left -= n; before += n;
    if (row < 0) continue;
    if (row >= rows) break;
    const yy = y + pad * 0.6 + row * lh + lh * 0.5, x0 = x + pad + L.indent * cw * 2, come = typed === Infinity ? 1 : clamp(shown / 4);
    let xx = x0, used = 0;
    if (o.mark && o.mark.line === i && o.mark.k > 0) st.rect(x + w / 2, yy, w - pad, lh * 0.95, o.mark.col, { ...o, r: th * 0.4, alpha: A * 0.35 * o.mark.k, gain: 1.1 });
    // (which lines carry the quiet marks comes from the line itself as well as its place, so two screens showing
    // different pages don't carry them on the same rows)
    const own = L.toks.length > 0 ? L.toks[0]!.w * 5 + L.toks[0]!.c + L.toks.length * 31 + L.indent * 7 : 0;
    const kind = L.toks.length > 0 ? hash(i, own, 23) : 1;
    // (the highlighted line carries its band and its tokens only: a dim track or tail on the band reads as one more
    // token of the found line, so they go as the highlight comes)
    const plain = o.mark && o.mark.line === i ? 1 - clamp(o.mark.k) : 1;
    // the track behind one line in five (it comes up as the line starts), a bullet before some indented lines
    if (kind < 0.22 && plain > 0) {
      const x1 = Math.min(right, x + w * (0.66 + 0.16 * hash(i, own, 17)));
      if (x1 > x0 + cw * 4) st.rect((x0 + x1) / 2, yy, x1 - x0, th, quiet, { ...o, r: th * 0.3, add: 1, gain: 0.24 * k, alpha: A * come * plain });
    }
    if (L.indent > 0 && L.toks.length > 0 && hash(i, own, 29) < 0.3) st.disc(x0 - cw * 1.05, yy, th * 0.6, pal[L.toks[0]!.c === 3 ? 0 : L.toks[0]!.c]!, { ...o, gain: g * 0.9, alpha: A * come });
    for (const t of L.toks) {
      const vis = clamp(shown - used, 0, t.w);
      if (vis > 0 && xx < right) {
        const ww = Math.min(vis * cw, right - xx), fresh = typed === Infinity ? 0 : clamp(1 - (typed - (before - n + used + t.w)) / 14), col = pal[t.c]!;
        st.rect(xx + ww / 2, yy, ww, th, col, { ...o, r: th, feather: th * 0.9, add: 1, gain: 0.3 * k, alpha: A }); // its halo
        st.rect(xx + ww / 2, yy, ww, th, col, { ...o, r: th * 0.34, gain: g * (1 + 0.3 * fresh) });
      }
      used += t.w + 1; xx += (t.w + 1) * cw;
    }
    // the short dim bar after a finished line (one line in four), fading in as the line ends
    const tail = 3 + Math.floor(8 * hash(i, own, 17)), room = Math.min(right, x + w * 0.84) - xx;
    if (kind >= 0.22 && kind < 0.47 && shown > n - 1 && room > cw * 2 && plain > 0) {
      const ww = Math.min(tail * cw, room);
      st.rect(xx + ww / 2, yy, ww, th, quiet, { ...o, r: th * 0.3, add: 1, gain: 0.42 * k, alpha: A * plain * clamp(typed === Infinity ? 1 : (typed - (before - 1)) / 6) });
    }
    last = row; lastX = x + pad + L.indent * cw * 2 + Math.min(shown, n) * cw;
  }
  if (o.cursor) {
    const ph = mod(o.t ?? 0, 1), a = smootherstep(0, 0.07, ph) * (1 - smootherstep(0.5, 0.57, ph));
    if (a > 0.01) st.rect(lastX + cw * 0.6, y + pad * 0.6 + last * lh + lh * 0.5, cw * 0.8, lh * 0.8, R.c.code4, { ...o, r: cw * 0.12, gain: 1.3 * k, alpha: A * a });
  }
}

// ------------------------------------------------------------------------------------------------------------
// Devices: monitor, keyboard, router, desk lamp, pendant lamp, mug, chair
// ------------------------------------------------------------------------------------------------------------
// How these are shaded: each thing in three values placed as crisp shapes (its face, a shadow plane, a lit plane or
// edge), a narrow highlight on the side of the rig's key light, and a contact shadow where it stands. What is lit
// from inside (a bulb, a screen, an antenna) is drawn lit, and lights the parts of the thing that face it.
/** The one colour here that is not the rig's: the core of a light source is white under every rig. Only ever mixed
 * into the rig's own light colour (a bulb, the foot of a lit antenna), never used alone. */
// Light leaks through the small vents stamped into the metal shade.
function shadeVents(c: C2, R: Rig, y: number, step: number) {
  for (let i = -3; i <= 3; i++) {
    const x = step * i, w = step * (.39 - .013 * i * i);
    c.fillStyle = css(R.c.rackGroove, .76);
    c.fill(rr(x, y, w, 3.86, w / 2));
    c.fillStyle = css(R.c.warmLight, .77);
    c.fill(rr(x, y + 1.25, w, 2.15, w / 2));
  }
}

const HOT = '#FFFFFF';
/** Which side the rig's key light is on: 1 right, -1 left. */
const litSide = (R: Rig) => (R.L[0] >= 0 ? 1 : -1);
/** The rig's rim light and shadow colours (a mixed rig carries none: the palette's nearest then). */
const rimOf = (R: Rig) => R.hex.rim ?? R.c.metalLit;
/** How warm the rig's rim light is (1 warm, 0 cool). */
const warmth = (R: Rig) => { const n = parseInt(rimOf(R).slice(1), 16); return clamp((((n >> 16) & 255) - (n & 255)) / 60 + 0.5); };
const shadowOf = (R: Rig) => (R.hex.shadow ? mixs(R.hex.shadow, R.c.rackGroove, 0.5) : R.c.rackGroove);
/** Where a thing meets its surface: a soft shadow `rx` to each side of x, and inside it a tight dark core hugging the
 * foot (the references' things sit: the core is what says so at viewing size). `k` scales its strength. */
function footShadow(c: C2, R: Rig, x: number, rx: number, o: { y?: number; ry?: number; k?: number } = {}) {
  const col = shadowOf(R), y = o.y ?? 0, ry = o.ry ?? Math.max(2.6, rx * 0.13), kk = o.k ?? 1;
  c.save(); c.translate(x, y + ry * 0.3); c.scale(1, ry / rx);
  c.fillStyle = rgrad(c, 0, 0, rx, [[0, css(col, 0.5 * kk)], [0.6, css(col, 0.3 * kk)], [1, css(col, 0)]]); c.fill(ell(0, 0, rx, rx));
  c.restore();
  c.fillStyle = css(col, 0.78 * kk); c.fill(ell(x, y + 0.7, rx * 0.8, Math.max(1.1, ry * 0.3)));
}
/** A band of soft light just outside a box (x, y, w, h): `a` its strength at the box's edge, nothing `m` away. Painted
 * behind a screen's frame it is the screen's own light on the air right round it. */
function haloRect(c: C2, x: number, y: number, w: number, h: number, m: number, col: Col, a: number) {
  const stops: [number, string][] = [[0, css(col, a)], [0.4, css(col, a * 0.4)], [1, css(col, 0)]];
  c.fillStyle = lgrad(c, 0, y, 0, y - m, stops); c.fillRect(x, y - m, w, m);
  c.fillStyle = lgrad(c, 0, y + h, 0, y + h + m, stops); c.fillRect(x, y + h, w, m);
  c.fillStyle = lgrad(c, x, 0, x - m, 0, stops); c.fillRect(x - m, y, m, h);
  c.fillStyle = lgrad(c, x + w, 0, x + w + m, 0, stops); c.fillRect(x + w, y, m, h);
  for (const [cx, cy, qx, qy] of [[x, y, -1, -1], [x + w, y, 0, -1], [x, y + h, -1, 0], [x + w, y + h, 0, 0]] as const) {
    c.fillStyle = rgrad(c, cx, cy, m, stops); c.fillRect(cx + qx * m, cy + qy * m, m, m);
  }
}
/**
 * A desktop monitor (screen w × h, its stand), origin the stand's foot. Returns the screen rect (art px from the
 * origin: x, y top-left). The frame is dark and thin (reference 03) or, `light`, a pale shell with a chin (05's desk
 * monitor): its face, the face under it a step away in value, a lit bevel inside its edge along the top and the side
 * toward the rig's light; a neck that widens to an oval foot. The glass is deep, a thin luminous line round its edge
 * and one narrow band of reflection across it, and it carries what an idle screen shows (`chrome`, 0 none: a plain
 * glass for a scene that draws its own picture): a header strip (its marks at the right end, so a first row of code
 * drawn into the strip reads as its tabs), a footer strip, and down the right edge a narrow column of dim bars
 * (screens 150 wide or more: an outline of the page beside its text); `side` makes that column a panel 27 % wide
 * (give drawCode 0.72 of the width then). The screen is a light (`glow`, 0 off): a faint band just outside the frame
 * (fainter still in a warm room, where a cool fringe would show against the wall), its colour on the foot and on the
 * surface under it.
 */
export function paintMonitor(c: C2, R: Rig, w: number, h: number, o: { light?: boolean; chrome?: number; glow?: number; side?: boolean } = {}): { x: number; y: number; w: number; h: number } {
  const k = R.c, b = 10, sx = -w / 2, sy = -h - 46, light = !!o.light, lx = litSide(R), on = o.glow ?? 1, chrome = o.chrome ?? 1;
  const fr = light ? mixs(k.metalLit, k.paper, 0.55) : k.bezel, frLit = light ? mixs(k.paper, k.lampLight, 0.4) : mixs(k.bezel, rimOf(R), 0.3);
  const frDark = light ? mixs(fr, k.metal, 0.45) : mixs(k.bezel, k.rackGroove, 0.5), frUnder = light ? mixs(fr, k.metal, 0.3) : mixs(k.bezel, k.metal, 0.45);
  const chin = light ? clamp(h * 0.13 - b, 6, 18) : 0, bot = sy + h + b + chin, fw = clamp(w * 0.29, 56, 110), n0 = clamp(w * 0.16, 20, 56) / 2, n1 = clamp(w * 0.22, 26, 76) / 2;
  // the screen's light on the surface under it, then the foot's shadow on that surface
  if (on > 0) {
    const cool = lerp(0.32, 1, R.night * (1 - warmth(R)));
    c.save(); c.translate(0, 2); c.scale(1, 5.5 / (w * 0.5));
    c.fillStyle = rgrad(c, 0, 0, w * 0.5, [[0, css(k.screenGlow, 0.3 * on * cool)], [0.5, css(k.screenGlow, 0.15 * on * cool)], [1, css(k.screenGlow, 0)]]); c.fill(ell(0, 0, w * 0.5, w * 0.5));
    c.restore();
    haloRect(c, sx - b + 8, sy - b + 8, w + 2 * b - 16, h + 2 * b + chin - 16, 19, k.screenGlow, 0.36 * on * cool);
  }
  footShadow(c, R, 0, fw * 0.56);
  // the stand: a neck widening downward (in the frame's shadow at its top, a lit plane down the side toward the
  // light), an oval foot with its top plane catching the screen
  const neck = new Path2D(); neck.moveTo(-n0, bot - 4); neck.lineTo(n0, bot - 4); neck.lineTo(n1, -7); neck.lineTo(-n1, -7); neck.closePath();
  c.fillStyle = lgrad(c, 0, bot, 0, -7, [[0, frDark], [0.45, light ? mixs(fr, frDark, 0.45) : mixs(fr, frUnder, 0.5)], [1, light ? mixs(fr, frDark, 0.2) : frUnder]]); c.fill(neck);
  const nl = new Path2D(); nl.moveTo(lx * n0, bot + 4); nl.lineTo(lx * n1, -7); nl.lineTo(lx * (n1 - 4.5), -7); nl.lineTo(lx * (n0 - 3.2), bot + 4); nl.closePath();
  c.fillStyle = lgrad(c, 0, bot, 0, -7, [[0, css(frLit, 0)], [0.3, css(frLit, 0.75)], [1, css(frLit, 0.9)]]); c.fill(nl);
  c.fillStyle = frDark; c.fill(rr(-fw / 2, -9.5, fw, 9.5, 4.7));
  c.fillStyle = light ? mixs(fr, frLit, 0.5) : mixs(frUnder, k.screenGlow, 0.22 * on); c.fill(ell(0, -7.6, fw / 2 - 1.5, 3.7));
  c.fillStyle = css(light ? frLit : mixs(k.screenGlow, k.code4, 0.3), light ? 0.9 : 0.5 * on); c.fill(ell(-fw * 0.06, -8.6, fw * 0.3, 1.2));
  // the frame: the face under it, then its front; a lit bevel inside its edge, along the top and down the side toward
  // the light (a band a step above the face, widest at the corner toward the light and gone before the far corner)
  c.fillStyle = frUnder; c.fill(rr(sx - b + 5, bot - 6, w + 2 * b - 10, 10, [0, 0, 5, 5]));
  const frame = rr(sx - b, sy - b, w + 2 * b, bot - sy + b, 8);
  c.fillStyle = lgrad(c, 0, sy - b, 0, bot, [[0, light ? mixs(fr, frLit, 0.5) : fr], [0.1, fr], [1, light ? fr : frDark]]); c.fill(frame);
  c.save(); c.clip(frame);
  c.strokeStyle = lgrad(c, lx > 0 ? sx + w + b : sx - b, sy - b, lx > 0 ? sx - b : sx + w + b, bot, [[0, css(frLit, 1)], [0.4, css(frLit, 0.8)], [0.62, css(frLit, 0)], [1, css(frLit, 0)]]);
  c.lineWidth = 9; c.stroke(frame);
  c.restore();
  if (light) { // the chin: a seam under the glass, a dot
    c.fillStyle = mixs(fr, frDark, 0.4); c.fillRect(sx - b + 6, sy + h + 3.5, w + 2 * b - 12, 1.5);
    c.fillStyle = mixs(fr, frDark, 0.55); c.fill(ell(0, (sy + h + 4 + bot) / 2, 3.2, 3.2));
    c.fillStyle = mixs(fr, frDark, 0.25); c.fillRect(sx - b + 6, bot - 1.6, w + 2 * b - 12, 1.6);
  }
  if (w > 96 && !light) {
    const y = sy + h + b * .61;
    c.fillStyle = mixs(frDark, k.metalLit, .38);
    for (let i = 0; i < 3; i++) c.fill(rr(sx + w - 37 + i * 7, y - .69, 4.5, 1.37, .65));
    c.fillStyle = mixs(frDark, k.slot, on);
    c.fill(ell(sx + w - 10, y, 1.18, 1.18));
  }
  // the glass, set into the frame: lighter toward its top, a shade deeper into its lower corners
  const glass = rr(sx, sy, w, h, 3);
  c.fillStyle = k.rackGroove; c.fill(rr(sx - 1.5, sy - 1.5, w + 3, h + 3, 4));
  c.fillStyle = lgrad(c, 0, sy, 0, sy + h, [[0, mixs(k.screen, k.screenGlow, 0.3)], [1, k.screen]]);
  c.fill(glass);
  c.save(); c.clip(glass);
  c.fillStyle = rgrad(c, sx + w * 0.5, sy + h * 0.42, Math.hypot(w, h) * 0.62, [[0, css(k.rackGroove, 0)], [0.62, css(k.rackGroove, 0)], [1, css(k.rackGroove, 0.3)]]); c.fillRect(sx, sy, w, h);
  if (chrome > 0) {
    // tones a step and two above the glass where they sit (the glass is lighter toward its top)
    const tone = (v: number, up: number, col: string = k.screenGlow) => css(mixs(mixs(k.screen, k.screenGlow, 0.3 * (1 - v)), col, up), chrome);
    const hh = 6, fh = 5.5, m = 8.4, tab = clamp(w * 0.07, 10, 24);
    // the header: a strip, at its right end three dots and a short tab
    c.fillStyle = tone(0, 0.36); c.fillRect(sx, sy, w, hh);
    c.fillStyle = tone(0, 0.74);
    for (let i = 0; i < 3; i++) c.fill(rr(sx + w - m - 3 - i * 5.6, sy + 1.6, 3, 2.8, 0.9));
    c.fill(rr(sx + w - m - 3 - 2 * 5.6 - 6 - tab, sy + 1.8, tab, 2.4, 0.9));
    // the footer: a strip, a longer bar at its left end and a short one at its right
    c.fillStyle = tone(1, 0.3); c.fillRect(sx, sy + h - fh, w, fh);
    c.fillStyle = tone(1, 0.66); c.fill(rr(sx + m, sy + h - fh + 1.6, clamp(w * 0.16, 20, 60), 2.3, 0.9));
    c.fill(rr(sx + w - m - clamp(w * 0.07, 10, 26), sy + h - fh + 1.6, clamp(w * 0.07, 10, 26), 2.3, 0.9));
    if (o.side) {
      // the side panel: behind a thin rule, a column of dim bars with a dot each (one bar in five the amber) on a
      // ground a shade above the glass
      const u = clamp(h / 180, 0.6, 1.5), px0 = sx + w * 0.73, px1 = sx + w - 9, py0 = sy + hh + 6, py1 = sy + h - fh - 6, pw = px1 - px0;
      c.fillStyle = tone(0.5, 0.3); c.fillRect(px0 - 5, py0, 1.2, py1 - py0);
      c.fillStyle = tone(0.5, 0.08); c.fill(rr(px0, py0, pw, py1 - py0, 3 * u));
      const pitch = clamp(h * 0.062, 7, 15), bh = pitch * 0.36, nb = Math.floor((py1 - py0 - 9 * u) / pitch), y0 = py0 + ((py1 - py0) - (nb - 1) * pitch - bh) / 2;
      for (let i = 0; i < nb; i++) {
        const y = y0 + i * pitch, bw = (pw - 20 * u) * (0.4 + 0.6 * hash(11, i)), v = (y - sy) / h, col = i % 5 === 1 ? k.code2 : k.screenGlow;
        c.fillStyle = tone(v, 0.6, col); c.fill(ell(px0 + 7 * u, y + bh / 2, bh * 0.8, bh * 0.8)); c.fillRect(px0 + 12 * u, y, bw, bh);
        c.fillStyle = tone(v, 0.2); c.fillRect(px0 + 12 * u + bw + 2 * u, y, Math.max(0, pw - 20 * u - bw - 2 * u), bh);
      }
    } else if (w >= 150) {
      // the column of dim bars down the right edge: the page in outline, in groups with a gap between them (one bar
      // in six the amber), on a ground a shade above the glass; the part of the page in view a step lighter
      const cwid = clamp(w * 0.115, 17, 40), px0 = sx + w - 6.5 - cwid, py0 = sy + hh + 5, py1 = sy + h - fh - 5, pitch = clamp(h * 0.034, 4.4, 7.5), bh = pitch * 0.46;
      c.fillStyle = tone(0.5, 0.07); c.fill(rr(px0, py0, cwid, py1 - py0, 2.4));
      c.fillStyle = tone(0.2, 0.2); c.fill(rr(px0, py0, cwid, (py1 - py0) * 0.3, 2.4));
      const nb = Math.floor((py1 - py0 - 5) / pitch);
      for (let i = 0; i < nb; i++) {
        if (hash(13, i) < 0.2) continue; // a blank line
        const y = py0 + 3 + i * pitch, ind = Math.floor(hash(13, i, 2) * 3) * cwid * 0.1, bw = (cwid - 6 - ind) * (0.35 + 0.65 * hash(13, i, 3)), v = (y - sy) / h;
        c.fillStyle = tone(v, 0.52, i % 6 === 2 ? k.code2 : k.screenGlow); c.fill(rr(px0 + 3 + ind, y, bw, bh, bh * 0.3));
      }
    }
  }
  // the line of light round the glass's edge, then the one reflection: a narrow slanted band, faint
  c.strokeStyle = lgrad(c, 0, sy, 0, sy + h, [[0, css(mixs(k.screenGlow, k.code4, 0.25), 0.62)], [1, css(k.screenGlow, 0.42)]]); c.lineWidth = 3; c.stroke(glass);
  c.fillStyle = css(k.code4, 0.045); c.beginPath(); c.moveTo(sx + w * 0.63, sy); c.lineTo(sx + w * 0.73, sy); c.lineTo(sx + w * 0.47, sy + h); c.lineTo(sx + w * 0.37, sy + h); c.fill();
  c.restore();
  return { x: sx, y: sy, w, h };
}
/**
 * A keyboard seen from in front and a little above (reference 03: a dark wedge), origin the middle of its near edge;
 * it stands about w / 8 tall (at most 24). The top plane with three rows of keys, narrower toward its far edge, every
 * key a clear step above the plane and its far part lit in the screen's colour (the screen it faces lights it); the
 * front face under the plane, the darkest value; where the two meet, a narrow plane a step above the front; a contact
 * shadow. The key callback starts at the centre of the key top. Rows start at the far edge,
 * columns at the left, both from zero. The space bar occupies columns 4–7 in row 2 and is
 * called once, at 4. Return true for a key you'll paint or animate yourself.
 */
export function paintKeyboard(c: C2, R: Rig, w = 150, o: {
  key?: (c: C2, row: number, column: number, width: number, height: number) => boolean | void;
} = {}) {
  if (!(w > 0)) return;
  const k = R.c, H = Math.min(24, w / 8), top = 2 - H, lip = 2 - H * 0.3, inset = w * 0.055;
  const plane = mixs(k.device, k.rackGroove, 0.45), keyC = mixs(k.device, k.metal, 0.9), keyLit = mixs(keyC, mixs(k.screenGlow, k.code4, 0.55), 0.8), front = mixs(k.device, k.rackGroove, 0.62);
  footShadow(c, R, 0, w * 0.53, { y: 2, ry: 3.2 });
  c.fillStyle = front; c.fill(rr(-w / 2, lip - 2, w, 4 - lip, [0, 0, 3, 3]));
  const face = new Path2D();
  face.moveTo(-w / 2 + inset + 3, top); face.lineTo(w / 2 - inset - 3, top); face.quadraticCurveTo(w / 2 - inset, top, w / 2 - inset + 0.6, top + 3);
  face.lineTo(w / 2, lip); face.lineTo(-w / 2, lip); face.lineTo(-w / 2 + inset - 0.6, top + 3); face.quadraticCurveTo(-w / 2 + inset, top, -w / 2 + inset + 3, top); face.closePath();
  c.fillStyle = plane; c.fill(face);
  // three rows of keys, each half a key over from the last, taller toward us; the near row carries the space bar
  const rows = 3, n = 12, y0 = top + 2, span = lip - 2.4 - y0, hs = [0.29, 0.33, 0.38];
  let y = y0;
  for (let r = 0; r < rows; r++) {
    const rh = span * hs[r]!, v = (y + rh / 2 - top) / (lip - top), rw = w - 2 * inset * (1 - v) - 9, kw = rw / (n + 0.5), x0 = -rw / 2 + (r % 2) * kw * 0.5, yy = y, gap = Math.max(1.2, rh * 0.26);
    const key = (x: number, ww: number, column: number) => {
      const width = Math.max(.5, ww - 1.45), h = Math.max(.52, rh - gap);
      if (o.key) {
        c.save(); c.translate(x + width / 2, yy + h / 2);
        const custom = o.key(c, r, column, width, h);
        c.restore();
        if (custom === true) return;
      }
      const cap = r === 0 && x < -rw * .39 ? mixs(keyLit, k.led, .74) : keyLit;
      c.fillStyle = mixs(keyC, front, .23);
      c.fill(rr(x, yy, width, h + .59, .81));
      c.fillStyle = lgrad(c, x, yy, x + width * .038, yy + h,
        [[0, cap], [.5, mixs(cap, keyC, .33)], [1, keyC]]);
      c.fill(rr(x + .31, yy, Math.max(.37, width - .62), h, .79));
      if (h >= 2.6 && width > 6) {
        c.fillStyle = css(k.code4, .49); c.fillRect(x + 1.7, yy + .53, Math.min(4.4, .3 * width), .74);
      }
    };
    for (let i = 0; i < n; i++) {
      if (r === rows - 1 && i >= 4 && i <= 7) { if (i === 4) key(x0 + i * kw, kw * 4, i); continue; }
      key(x0 + i * kw, kw, i);
    }
    y += rh;
  }
  // the narrow plane between the top and the front: a step above the front, lighter toward the rig's light
  const lx = litSide(R), edge = mixs(front, k.metal, 0.75);
  c.fillStyle = lgrad(c, -w / 2, 0, w / 2, 0, lx > 0 ? [[0, mixs(front, edge, 0.5)], [1, edge]] : [[0, edge], [1, mixs(front, edge, 0.5)]]); c.fillRect(-w / 2 + 0.6, lip - 1, w - 1.2, 2.4);
}
/**
 * A router (reference 05): a low dark box seen a little from above and from its left (the front, a thin top face lit
 * by its antennas, a short end face), four equal antennas standing on it, luminous across their whole width, brightest
 * at the foot and tapering, each with a halo no wider than itself; a dark window for the row of LEDs (their positions
 * returned: art px from the origin, its bottom centre); a contact shadow.
 */
export function paintRouter(c: C2, R: Rig, w = 96): Pt[] {
  const k = R.c, h = 26, e = w * 0.09, lx = litSide(R), front = mixs(k.device, k.rackGroove, 0.3), end = mixs(k.device, k.metal, lx > 0 ? 0.42 : 0.12);
  footShadow(c, R, 0, w * 0.55);
  // the box: front, end face, top face
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(front, k.metal, 0.22)], [0.3, front], [1, mixs(front, k.rackGroove, 0.5)]]); c.fill(rr(-w / 2, -h + 3, w - e, h - 3, [0, 0, 3, 5]));
  const endP = new Path2D(); endP.moveTo(w / 2 - e, -h + 3); endP.lineTo(w / 2 - 1.5, -h); endP.quadraticCurveTo(w / 2, -h, w / 2, -h + 2); endP.lineTo(w / 2, -6); endP.quadraticCurveTo(w / 2, -3.4, w / 2 - 2, -2.8); endP.lineTo(w / 2 - e, 0); endP.closePath();
  c.fillStyle = end; c.fill(endP);
  c.save(); c.clip(endP);
  c.fillStyle = mixs(front, k.rackGroove, .82);
  for (let i = 0; i < 5; i++) c.fill(rr(w * .5 - e + 1.7, -h + 6 + i * 3, e * .68, 1.48, .65));
  c.restore();
  const topP = new Path2D(); topP.moveTo(-w / 2, -h + 3); topP.lineTo(-w / 2 + e * 0.7, -h); topP.lineTo(w / 2 - 1.5, -h); topP.lineTo(w / 2 - e, -h + 3); topP.closePath();
  c.fillStyle = mixs(k.slotDim, k.metalLit, 0.3); c.fill(topP);
  c.fillStyle = css(mixs(k.slot, k.code4, 0.5), 0.75); c.fillRect(-w / 2 + 2, -h + 2.2, w - e - 3, 0.9);
  // the antennas: a tight halo, the lit rod (its edge a step deeper than its core), a dark collar at the foot
  const ah = h * 2.3, rw = 5.6;
  for (let i = 0; i < 4; i++) {
    const ax = -w * 0.35 + i * (w * 0.7 / 3) + e * 0.25, y0 = -h + 1.2, y1 = y0 - ah;
    c.save(); c.translate(ax, (y0 + y1) / 2 + ah * 0.05); c.scale(1, (ah * 0.54) / (rw * 1.5));
    c.fillStyle = rgrad(c, 0, 0, rw * 1.5, [[0, css(k.slot, 0.34)], [0.55, css(k.slot, 0.16)], [1, css(k.slot, 0)]]); c.fill(ell(0, 0, rw * 1.5, rw * 1.5));
    c.restore();
    const rod = (half0: number, half1: number, yb: number, yt: number) => { const p = new Path2D(); p.moveTo(ax - half0, yb); p.lineTo(ax - half1, yt + half1); p.quadraticCurveTo(ax - half1, yt, ax, yt); p.quadraticCurveTo(ax + half1, yt, ax + half1, yt + half1); p.lineTo(ax + half0, yb); p.closePath(); return p; };
    c.fillStyle = lgrad(c, 0, y0, 0, y1, [[0, mixs(k.slot, k.slotDim, 0.25)], [1, mixs(k.slotDim, k.metal, 0.3)]]); c.fill(rod(rw / 2, rw * 0.36, y0, y1));
    c.fillStyle = lgrad(c, 0, y0, 0, y1, [[0, mixs(k.slot, HOT, 0.75)], [0.5, mixs(k.slot, k.code4, 0.55)], [1, mixs(k.slot, k.code4, 0.2)]]); c.fill(rod(rw * 0.27, rw * 0.17, y0 - 1, y1 + 2.4));
    c.fillStyle = css(front, .59);
    for (const y of [y0 - 11, y0 - 8]) c.fillRect(ax - .5 * rw, y, rw, 1.07);
    c.fillStyle = mixs(front, k.rackGroove, 0.3); c.fill(rr(ax - rw * 0.8, y0 - 3.4, rw * 1.6, 5, 1.6));
    c.fillStyle = css(mixs(k.slot, k.code4, 0.5), 0.8); c.fillRect(ax - rw * 0.62, y0 - 3.4, rw * 1.24, 0.9);
  }
  // the LED strip's dark window, a lit lower lip
  c.fillStyle = mixs(front, k.rackGroove, 0.75); c.fill(rr(-w / 2 + 8, -h * 0.62, w * 0.64, h * 0.34, 3));
  c.fillStyle = css(k.metal, 0.6); c.fillRect(-w / 2 + 10.5, -h * 0.28 - 0.6, w * 0.64 - 5, 0.9);
  return [0, 1, 2, 3, 4].map((i) => [-w / 2 + 16 + i * 12, -h * 0.45] as Pt);
}
/**
 * An arm desk lamp (reference 05: a dark dome shade with a cap on its crown, where a jointed arm joins it), origin its
 * base; returns the bulb (art px). The shade's mouth faces down and to the left, toward the work, away from the arm:
 * inside it the bulb (near white) and the shade's lit wall, pale by the bulb and orange at the lip. The lamp lights
 * what it stands on: a warm pool under the mouth, from the surface line down (the lit edge of a desk seen from in
 * front), inside the lamp's own box, so a lamp drawn on a desk warms the desk's edge with no live draw. `pool` its
 * strength: 0 for a lamp on a surface seen from above, where drawLampLight's `pool` lays the whole pool under the
 * things that stand in it.
 */
export function paintDeskLamp(c: C2, R: Rig, s = 1, o: { pool?: number } = {}): Pt {
  const k = R.c, sh = k.lampShade, shLit = mixs(k.lampShade, k.wallLit, 0.4), shDark = mixs(sh, k.rackGroove, 0.5);
  const warm = mixs(sh, k.warmLight, 0.5), sky = mixs(sh, rimOf(R), 0.32), lx = litSide(R);
  // the shade's frame: its axis leans TILT from straight down toward the left; the bulb sits in the mouth, DEPTH along
  // the axis from the crown (so the crown follows from the bulb, which is what scenes aim their light at)
  const BULB: Pt = [-32, -128], TILT = 0.47, DEPTH = 44, HALF = 37, RY = 11.5;
  const ax = -Math.sin(TILT), ay = Math.cos(TILT), crown: Pt = [BULB[0] - ax * (DEPTH - 1), BULB[1] - ay * (DEPTH - 1)];
  const local = (x: number, y: number): Pt => [crown[0] + x * ay + y * ax, crown[1] - x * ax + y * ay];
  const base: Pt = [0, -8], elbow: Pt = [42, -106], wrist = local(15, -6);
  c.save(); c.scale(s, s);
  // the pool on the surface under the mouth, then the shadow the base lays on it. The pool is drawn from the surface
  // line down only (the edge of the desk the lamp stands on, brightest along its top), so it never lies over the foot
  // of a thing standing beside the lamp
  const pk = o.pool ?? 1;
  if (pk > 0) {
    c.save(); c.beginPath(); c.rect(-100, 0, 160, 14); c.clip();
    // (it has fallen to nothing 94 units left of the base, inside this clip and inside the box a scene bakes the lamp
    // in, about 95 units to that side: its edge is its own fall-off and never a cut)
    c.translate(-44, 0.2); c.scale(1, 0.24);
    c.fillStyle = rgrad(c, 0, 0, 50, [[0, css(k.lampLight, 0.86 * pk)], [0.4, css(k.warmLight, 0.62 * pk)], [0.78, css(k.warmLight, 0.2 * pk)], [1, css(k.warmLight, 0)]]); c.fill(ell(0, 0, 50, 50));
    c.restore();
  }
  footShadow(c, R, 2, 27);
  // the base: a weighted disc, its top plane in the lamp's light
  c.fillStyle = lgrad(c, -24, 0, 24, 0, [[0, mixs(sh, warm, 0.5)], [0.3, sh], [1, shDark]]); c.fill(rr(-24, -10, 48, 10, 5));
  c.fillStyle = mixs(shLit, k.warmLight, 0.3); c.fill(ell(-1, -9, 21, 3));
  c.fillStyle = css(k.lampLight, 0.55); c.fill(ell(-7, -9.6, 9, 1.1));
  // the cable, slack beside the lower arm, and a loop of it from the arm to the cap
  c.lineCap = 'round'; c.strokeStyle = shDark; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(8, -13); c.quadraticCurveTo(46, -50, 44, -98); c.stroke();
  c.beginPath(); c.moveTo(22, -136); c.quadraticCurveTo(18, -176, ...local(2, -13)); c.stroke();
  // two arm segments: a dark rod, its shadow side, and a lit edge on the side that faces the bulb
  for (const [a, b] of [[base, elbow], [elbow, wrist]] as const) {
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy), nx = -dy / m, ny = dx / m, side = nx * (BULB[0] - a[0]) + ny * (BULB[1] - a[1]) > 0 ? 1 : -1;
    c.strokeStyle = sh; c.lineWidth = 6.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    c.strokeStyle = css(shDark, 0.9); c.lineWidth = 2; c.beginPath(); c.moveTo(a[0] - nx * side * 2.1, a[1] - ny * side * 2.1); c.lineTo(b[0] - nx * side * 2.1, b[1] - ny * side * 2.1); c.stroke();
    c.strokeStyle = css(a === base ? warm : sky, 0.95); c.lineWidth = 1.5; c.beginPath(); c.moveTo(a[0] + nx * side * 2.2, a[1] + ny * side * 2.2); c.lineTo(b[0] + nx * side * 2.2, b[1] + ny * side * 2.2); c.stroke();
  }
  // the joints: a disc, a darker hub, a glint toward the light
  for (const [[jx, jy], jr] of [[base, 5], [elbow, 6.5], [wrist, 5]] as const) {
    c.fillStyle = sh; c.fill(ell(jx, jy, jr, jr));
    c.fillStyle = shDark; c.fill(ell(jx, jy, jr * 0.5, jr * 0.5));
    c.fillStyle = css(sky, 0.95); c.fill(ell(jx + lx * jr * 0.42, jy - jr * 0.5, jr * 0.34, jr * 0.26));
  }
  // the shade, in its own frame (x across the mouth, y down the axis from the crown)
  c.save(); c.translate(crown[0], crown[1]); c.rotate(TILT);
  // the cap and its bracket to the arm
  c.strokeStyle = sh; c.lineWidth = 5; c.beginPath(); c.moveTo(8, -6); c.lineTo(15, -6); c.stroke();
  c.fillStyle = lgrad(c, -11, 0, 11, 0, lx * Math.cos(TILT) > 0 ? [[0, shDark], [0.55, sh], [1, sky]] : [[0, sky], [0.45, sh], [1, shDark]]); c.fill(rr(-10, -13, 20, 17, [4, 4, 1, 1]));
  c.fillStyle = shDark; c.fillRect(-11.5, 0.5, 23, 2.6);
  // the dome's outside: dark, a soft warm bounce toward the lip, a narrow highlight on the side of the rig's light
  const dome = new Path2D();
  dome.moveTo(-11, 2); dome.bezierCurveTo(-HALF * 0.82, 3, -HALF, DEPTH * 0.5, -HALF, DEPTH); dome.ellipse(0, DEPTH, HALF, RY, 0, Math.PI, 0, true);
  dome.bezierCurveTo(HALF, DEPTH * 0.5, HALF * 0.82, 3, 11, 2); dome.closePath();
  c.fillStyle = lgrad(c, 0, 0, 0, DEPTH + RY, [[0, sh], [0.5, sh], [1, mixs(sh, k.wallLit, 0.34)]]); c.fill(dome);
  c.save(); c.clip(dome);
  const hs = lx * Math.cos(TILT) > 0 ? 1 : -1; // which side of the shade's own frame the rig's light is on
  shadeVents(c, R, 4.8, 4.2);
  c.fillStyle = css(shDark, 0.75); c.fill(ell(-hs * HALF * 1.05, DEPTH * 0.55, HALF * 0.5, DEPTH * 0.8));
  c.strokeStyle = css(sky, 0.9); c.lineWidth = 2.6; c.beginPath(); c.moveTo(hs * 15, 6.5); c.bezierCurveTo(hs * HALF * 0.74, 9, hs * (HALF - 5), DEPTH * 0.42, hs * (HALF - 4.6), DEPTH * 0.7); c.stroke();
  c.restore();
  // the mouth: the lit wall inside (pale by the bulb, orange at the lip), the bulb and its halo, the lip's bright line
  const mouth = ell(0, DEPTH, HALF - 1.2, RY - 0.8);
  c.fillStyle = rgrad(c, 0, DEPTH - 2, HALF, [[0, mixs(k.lampLight, k.warmLight, 0.3)], [0.42, mixs(k.lampLight, k.warmLight, 0.62)], [1, mixs(k.warmLight, k.wallLit, 0.65)]]); c.fill(mouth);
  c.save(); c.clip(mouth);
  c.fillStyle = css(mixs(k.warmLight, k.wallLit, 0.8), 0.5); c.fill(ell(0, DEPTH + RY * 1.5, HALF * 1.1, RY)); // the near wall turning away
  c.fillStyle = rgrad(c, 0, DEPTH - 1, 19, [[0, css(mixs(k.lampLight, HOT, 0.5), 0.9)], [0.45, css(mixs(k.lampLight, HOT, 0.25), 0.7)], [1, css(k.lampLight, 0)]]); c.fillRect(-20, DEPTH - 20, 40, 40);
  c.fillStyle = mixs(k.lampLight, HOT, 0.55); c.fill(ell(0, DEPTH - 1, 8.5, 7.5));
  c.restore();
  c.strokeStyle = css(mixs(k.warmLight, k.wallLit, 0.4), 0.95); c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, DEPTH, HALF - 0.6, RY - 0.4, 0, Math.PI, TAU); c.stroke();
  c.strokeStyle = css(k.lampLight, 0.95); c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, DEPTH, HALF - 0.6, RY - 0.4, 0, 0.12, Math.PI - 0.12); c.stroke();
  c.restore();
  c.restore();
  return [BULB[0] * s, BULB[1] * s];
}
/**
 * A pendant lamp's shade (reference 05: a dark dome with a cap on its crown, warming to brown at its rim), origin the
 * cord's end; the bulb sits under it at (0, 34): near white, a whole disc seen up inside the gold mouth, its halo on
 * the mouth round it. The rim is 124 wide at y 34 and its lowest point is at y 40. A narrow highlight lies on the dome on
 * the side of the rig's light. `crown` lifts the crown and its cap that many units above the cord's end (0: the whole
 * shade stays below y -4): 25 makes the deep bell of the reference, for a scene that bakes that much more room above
 * the origin.
 */
export function paintPendant(c: C2, R: Rig, s = 1, o: { crown?: number } = {}) {
  const k = R.c, sh = k.lampShade, shDark = mixs(sh, k.rackGroove, 0.55), lx = litSide(R);
  const W = 62, LIP = 34, RY = 6, up = Math.max(0, o.crown ?? 0), top = 5 - up, capH = 8 + up * 0.36;
  c.save(); c.scale(s, s);
  // the cap on the crown
  c.fillStyle = lgrad(c, -13, 0, 13, 0, lx > 0 ? [[0, shDark], [0.6, sh], [1, mixs(sh, k.warmLight, 0.16)]] : [[0, mixs(sh, k.warmLight, 0.16)], [0.4, sh], [1, shDark]]);
  c.fill(rr(-13, top - capH, 26, capH + 2, [4, 4, 1, 1]));
  c.fillStyle = shDark; c.fillRect(-15, top - 1.2, 30, 2.4);
  // the dome: dark at the crown, warming to brown at the rim (its own light, bounced back off the room)
  const dome = new Path2D();
  dome.moveTo(-15, top + 1); dome.bezierCurveTo(-W * 0.66, top + 1.5, -W, LIP - (LIP - top) * 0.52, -W, LIP); dome.ellipse(0, LIP, W, RY, 0, Math.PI, 0, true);
  dome.bezierCurveTo(W, LIP - (LIP - top) * 0.52, W * 0.66, top + 1.5, 15, top + 1); dome.closePath();
  c.fillStyle = lgrad(c, 0, top, 0, LIP + RY, [[0, shDark], [0.3, sh], [0.72, mixs(sh, k.warmLight, 0.3)], [1, mixs(sh, k.warmLight, 0.56)]]); c.fill(dome);
  // the narrow highlight on the dome's shoulder, on the side of the rig's light
  c.save(); c.clip(dome);
  shadeVents(c, R, top + 5, 5.5);
  c.strokeStyle = css(mixs(sh, rimOf(R), 0.36), 0.9); c.lineWidth = 2.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(lx * 22, top + 4.6); c.bezierCurveTo(lx * W * 0.6, top + 6, lx * (W - 9), LIP - (LIP - top) * 0.62, lx * (W - 6.5), LIP - (LIP - top) * 0.34); c.stroke();
  c.restore();
  // the mouth: the lit wall inside, pale by the bulb and orange toward the rim; the rim's far edge dark, its near edge lit
  const mouth = ell(0, LIP, W - 1.4, RY - 0.7);
  c.fillStyle = rgrad(c, 0, LIP - 1, W, [[0, mixs(k.lampLight, k.warmLight, 0.2)], [0.5, mixs(k.lampLight, k.warmLight, 0.5)], [1, mixs(k.warmLight, sh, 0.25)]]); c.fill(mouth);
  c.strokeStyle = css(mixs(k.warmLight, sh, 0.45), 0.95); c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, LIP, W - 0.6, RY - 0.3, 0, Math.PI, TAU); c.stroke();
  // the bulb's halo on the mouth, then the bulb: a whole disc, in front of the mouth's far edge and inside its near one
  c.save(); c.clip(mouth);
  c.save(); c.translate(0, LIP); c.scale(1, 0.4);
  c.fillStyle = rgrad(c, 0, 0, 30, [[0, css(mixs(k.lampLight, HOT, 0.5), 0.9)], [0.42, css(mixs(k.lampLight, HOT, 0.25), 0.62)], [1, css(k.lampLight, 0)]]); c.fill(ell(0, 0, 30, 30));
  c.restore();
  c.restore();
  c.save(); c.clip(dome);
  c.fillStyle = mixs(k.lampLight, HOT, 0.6); c.fill(ell(0, LIP - 0.9, 6.6, 6.3));
  c.restore();
  c.strokeStyle = css(k.lampLight, 0.95); c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, LIP, W - 0.6, RY - 0.3, 0, 0.08, Math.PI - 0.08); c.stroke();
  c.restore();
}
/**
 * A mug (reference 03-04: dark navy with a ringed planet on it, its ring tilted, the planet amber), origin the middle
 * of its foot; steam leaves it at (0, -40). Flat navy with one crisp shadow plane on the side away from the rig's
 * light and one narrow highlight near its lit edge; the rim a light ring round the dark coffee; the handle a band
 * closed on the body at both ends; the planet in two flat tones; a contact shadow.
 */
export function paintMug(c: C2, R: Rig, s = 1) {
  const k = R.c, lx = litSide(R), body = mixs(k.device, k.chairLit, 0.3), lit = mixs(body, rimOf(R), 0.6), dark = mixs(body, k.rackGroove, 0.55);
  c.save(); c.scale(s, s);
  footShadow(c, R, 2, 24);
  // the handle: its ends run into the body; its outer edge takes the light when the light is on its side
  const loop = (dx: number) => { const p = new Path2D(); p.moveTo(15, -34.6); p.bezierCurveTo(31.6 + dx, -36.4, 31.6 + dx, -8.6, 15, -10.4); return p; };
  c.lineCap = 'butt'; c.strokeStyle = lx > 0 ? mixs(body, dark, 0.25) : dark; c.lineWidth = 3.4; c.stroke(loop(0));
  c.strokeStyle = css(lit, lx > 0 ? 0.9 : 0.4); c.lineWidth = 1; c.stroke(loop(1.6));
  // the body: its face, the shadow plane, the highlight stripe
  const bodyP = rr(-18, -40, 36, 40, [0, 0, 6, 6]);
  c.fillStyle = lgrad(c, lx * 18, -24, -lx * 18, -12,
    [[0, mixs(body, lit, .43)], [.26, mixs(body, lit, .16)], [.46, body], [1, dark]]);
  c.fill(bodyP);
  c.save(); c.clip(bodyP);
  c.fillStyle = css(dark, .75); c.fillRect(lx > 0 ? -18 : 18 - 9, -40, 9, 40);
  c.fillStyle = css(lit, .24); c.fill(rr(lx > 0 ? 9 : -12, -33, 2.7, 15, .92));
  c.fillStyle = css(k.rackGroove, .36); c.fill(ell(0, -.84, 17, 1.4));
  c.fillStyle = css(lit, 0.9); c.fill(rr(lx > 0 ? 18 - 2.2 - 1.7 : -18 + 2.2, -35, 1.7, 30, 0.85));
  c.restore();
  // the ringed planet: the far half of its ring, the disc in two tones (a crisp terminator), the near half over it
  const px = 0, py = -20, pr = 7.4, planet = mixs(k.code2, k.brain, 0.45), shade = mixs(planet, k.brainShade, 0.6), ring = mixs(planet, k.lampLight, 0.5);
  c.lineCap = 'round'; c.strokeStyle = ring; c.lineWidth = 1.9; c.beginPath(); c.ellipse(px, py, 14.4, 4, -0.3, Math.PI, TAU); c.stroke();
  const disc = ell(px, py, pr, pr);
  c.fillStyle = shade; c.fill(disc);
  c.save(); c.clip(disc); c.fillStyle = planet; c.fill(ell(px + lx * pr * 0.34, py - pr * 0.3, pr * 1.02, pr * 1.02)); c.restore();
  c.strokeStyle = ring; c.beginPath(); c.ellipse(px, py, 14.4, 4, -0.3, 0, Math.PI); c.stroke();
  // the rim: a light ring exactly as wide as the body, the dark coffee inside it
  c.fillStyle = mixs(lit, k.code4, 0.3); c.fill(ell(0, -40, 18, 3.5));
  c.fillStyle = mixs(k.woodDark, k.rackGroove, 0.5); c.fill(ell(0, -39.8, 16.2, 2.3));
  c.fillStyle = css(mixs(k.woodDark, k.warmLight, 0.35), 0.8); c.fill(ell(-lx * 5, -40.4, 6, 0.9));
  c.restore();
}
// The chairs: upholstery as slabs in crisp values (a face, a bevel band along the top and the side toward the light, a
// shadow plane), a gas post with its collar, a star base on ball casters, a contact shadow.
const chairTones = (R: Rig) => {
  const k = R.c, metal = mixs(k.chair, k.metal, 0.35), cool = R.night * (1 - warmth(R)); // a cool night: the bevel stays under mid value
  return {
    face: k.chair, bevel: mixs(k.chair, k.chairLit, 0.55 - 0.2 * cool), top: mixs(k.chair, k.chairLit, 0.42), shade: mixs(k.chair, k.structDeep, 0.5),
    deep: mixs(k.chair, k.structDeep, 0.8), rim: mixs(k.chairLit, rimOf(R), 0.14), metal, mLit: mixs(metal, k.metalLit, 0.5), mDark: mixs(metal, k.rackGroove, 0.45),
  };
};
type ChairTones = ReturnType<typeof chairTones>;
/**
 * A cushion or a chair's back as a slab in crisp values: the whole `shape` in its bevel tone, its face laid over that
 * shifted away from the light (which leaves a band `band` wide along the top and the side toward the light, with a
 * crisp inner edge), a shadow plane `shadeW` wide down the side away from the light, and, inside the bevel, a narrower
 * lit band `rim` wide round the corner toward the light, the bevel's own tone lifted toward the rig's rim light and
 * fading along its length (a plane of the form, never a line on its contour). `box` the shape's bounds [x0, y0, x1, y1].
 */
function slab(c: C2, R: Rig, shape: Path2D, box: [number, number, number, number], T: { face: string; bevel: string; shade: string; rim: string }, o: { band?: number; shadeW?: number; rim?: number } = {}) {
  const lx = litSide(R), [x0, y0, x1, y1] = box, W = x1 - x0, H = y1 - y0, band = o.band ?? W * 0.11, sw = o.shadeW ?? W * 0.2, rim = o.rim ?? Math.max(4, band * 0.42);
  c.save(); c.clip(shape);
  c.fillStyle = T.bevel; c.fillRect(x0 - 4, y0 - 4, W + 8, H + 8);
  if (rim > 0) { // the lit band belongs to warm light: under a cool one it is all but gone
    const ra = 0.25 + 0.75 * warmth(R), col = T.rim;
    c.strokeStyle = lgrad(c, lx > 0 ? x1 : x0, y0, lx > 0 ? x0 : x1, y1, [[0, css(col, ra)], [0.3, css(col, 0.8 * ra)], [0.52, css(col, 0)], [1, css(col, 0)]]);
    c.lineWidth = 2 * rim; c.stroke(shape);
  }
  c.save(); c.translate(-lx * band, band); c.clip(shape);
  const faceLight = mixs(T.face, T.rim, .25);
  c.fillStyle = lgrad(c, lx > 0 ? x1 : x0, y0, lx > 0 ? x0 : x1, y1,
    [[0, faceLight], [.38, mixs(faceLight, T.face, .72)], [.72, T.face], [1, T.shade]]);
  c.fillRect(x0 - 4, y0 - 4, W + 8, H + 8);
  c.lineWidth = clamp(.019 * W, 1.1, 3); c.strokeStyle = css(T.rim, .28); c.stroke(shape);
  if (sw > 0) { c.fillStyle = T.shade; c.fillRect((lx > 0 ? x0 - 4 : x1 - sw) + lx * band, y0 - 4, sw + 4, H + 8); }
  c.restore();
  c.restore();
}
/** A swivel chair's gas post from yTop (under the seat) down to yBot (the hub): a thin piston in the seat's shadow, a
 * wider sleeve with its collar, the sleeve's shadow side and its lit edge. */
function gasPost(c: C2, R: Rig, x: number, yTop: number, yBot: number, w: number, T: ChairTones) {
  const lx = litSide(R), ys = yTop + (yBot - yTop) * 0.42;
  c.fillStyle = T.mDark; c.fillRect(x - w * 0.3, yTop, w * 0.6, ys - yTop + 2);
  c.fillStyle = lgrad(c, x - lx * w * .5, 0, x + lx * w * .5, 0,
    [[0, T.mDark], [.48, T.metal], [.78, T.mLit], [1, T.mDark]]);
  c.fill(rr(x - w / 2, ys, w, yBot - ys, [2, 2, 0, 0]));
  c.fillStyle = T.mDark; c.fillRect(lx > 0 ? x - w / 2 : x + w * 0.14, ys + 1, w * 0.36, yBot - ys - 1);
  c.fillStyle = css(T.mLit, 0.85); c.fillRect(lx > 0 ? x + w * 0.3 : x - w * 0.44, ys + 1, w * 0.14, yBot - ys - 1);
  c.fillStyle = T.mLit; c.fill(rr(x - w * 0.62, ys - 2.5, w * 1.24, 5, 2.2));
}
/** A swivel chair's star base seen from a little above: five spokes from the hub at (x, hubY), tapering to casters
 * that stand on the floor (y 0) on an ellipse `reach` wide and `ry` deep; the far spokes first and a step darker; each
 * spoke's upper face lit, each caster a small wheel (`cr` wide to each side, a little flatter than round) with a
 * glint; `sw` half a spoke's width at the hub. */
function starBase(c: C2, R: Rig, x: number, hubY: number, reach: number, ry: number, cr: number, T: ChairTones, a0 = 0.35, sw = cr * 0.85) {
  const lx = litSide(R), w0 = sw, w1 = sw * 0.5, ch = cr * 0.84;
  const ends = [0, 1, 2, 3, 4].map((i) => { const a = a0 + (i * TAU) / 5; return { x: x + Math.cos(a) * reach, y: -ch + Math.sin(a) * ry, far: Math.sin(a) < -0.2 }; }).sort((p, q) => p.y - q.y);
  for (const e of ends) {
    const ty = e.y - ch * 0.7, dx = e.x - x, dy = ty - hubY, m = Math.max(1e-3, Math.hypot(dx, dy)), nx = -dy / m, ny = dx / m, up = ny < 0 ? 1 : -1;
    const spoke = new Path2D(); spoke.moveTo(x + nx * w0, hubY + ny * w0); spoke.lineTo(e.x + nx * w1, ty + ny * w1); spoke.lineTo(e.x - nx * w1, ty - ny * w1); spoke.lineTo(x - nx * w0, hubY - ny * w0); spoke.closePath();
    c.fillStyle = e.far ? T.mDark : T.metal; c.fill(spoke);
    // the spoke's upper face: the upper third of its width, a step lighter
    const lit = new Path2D(); lit.moveTo(x + nx * up * w0, hubY + ny * up * w0); lit.lineTo(e.x + nx * up * w1, ty + ny * up * w1); lit.lineTo(e.x + nx * up * w1 * 0.3, ty + ny * up * w1 * 0.3); lit.lineTo(x + nx * up * w0 * 0.3, hubY + ny * up * w0 * 0.3); lit.closePath();
    c.fillStyle = css(T.mLit, e.far ? 0.3 : 0.7); c.fill(lit);
    c.fillStyle = e.far ? T.deep : mixs(T.metal, R.c.rackGroove, 0.55); c.fill(ell(e.x, e.y, cr, ch));
    c.fillStyle = css(T.mLit, e.far ? 0.4 : 0.85); c.fill(ell(e.x + lx * cr * 0.34, e.y - ch * 0.4, cr * 0.32, ch * 0.22));
  }
  c.fillStyle = T.metal; c.fill(ell(x, hubY, w0 * 1.7, w0 * 0.7));
  c.fillStyle = css(T.mLit, 0.6); c.fill(ell(x + lx * w0 * 0.3, hubY - w0 * 0.2, w0 * 0.9, w0 * 0.25));
}
/** An office chair seen from behind (its back toward us, reference 05), origin the floor under the seat: the back a
 * rounded slab, under it the seat's cushion with its top plane lit, the bracket that carries the back (a part
 * standing a little off it, a step lighter than its face, never darker: a dark one reads as a hole) and its post, a
 * gas post and a star base on casters. */
export function paintChairBack(c: C2, R: Rig, s = 1) {
  const T = chairTones(R), lx = litSide(R);
  c.save(); c.scale(s, s);
  footShadow(c, R, 4, 82, { y: 1, ry: 5.5 });
  starBase(c, R, 4, -31, 68, 4.5, 7, T, 0.35, 5.4);
  gasPost(c, R, 4, -68, -31, 22, T);
  // the seat: a cushion seen from behind and a little above (its top plane a band of light, its rear face in shadow,
  // its underside the darkest)
  const seat = rr(-70, -100, 150, 34, 13);
  c.fillStyle = T.shade; c.fill(seat);
  c.save(); c.clip(seat); c.fillStyle = T.top; c.fillRect(-72, -102, 154, 13); c.fillStyle = T.deep; c.fillRect(-72, -74, 154, 10); c.restore();
  slab(c, R, rr(-64, -238, 136, 148, [30, 30, 18, 18]), [-64, -238, 72, -90], T);
  // the bracket and its post down to the mechanism: first the shadow they lay on the back and the seat (away from
  // the light and down), then the part, its top plane and its side toward the light a step lighter still
  const part = mixs(T.face, T.metal, 0.75), post = rr(-6, -150, 20, 82, 6), block = rr(-20, -160, 48, 30, 9);
  c.save(); c.translate(-lx * 3, 3.5); c.fillStyle = css(T.deep, 0.5); c.fill(post); c.fill(block); c.restore();
  c.fillStyle = part; c.fill(post); c.fill(block);
  c.save(); c.clip(block); c.fillStyle = mixs(part, T.bevel, 0.7); c.fillRect(-22, -161, 52, 6); c.fillRect(lx > 0 ? 22 : -20, -160, 6, 30); c.restore();
  c.restore();
}

/** A high-backed chair seen from behind (reference 03), origin the floor under the seat: a dark shell with the
 * cushion's panel set into it, each a slab in crisp values; the seat block behind it and an armrest; a gas post and a
 * star base on casters, so it stands on the floor. */
export function paintHighChair(c: C2, R: Rig) {
  const T = chairTones(R), lx = litSide(R);
  footShadow(c, R, 15, 150, { y: 1, ry: 6.5 });
  starBase(c, R, 15, -38, 126, 6, 9, T, 0.35, 8);
  gasPost(c, R, 15, -84, -38, 38, T);
  // the seat block behind the back: its rear face in shadow, its top plane showing either side of the back, its
  // underside the darkest
  const seat = rr(-130, -150, 290, 70, 26);
  c.fillStyle = T.shade; c.fill(seat);
  c.save(); c.clip(seat); c.fillStyle = T.top; c.fillRect(-132, -152, 294, 17); c.fillStyle = T.deep; c.fillRect(-132, -100, 294, 22); c.restore();
  // the armrest: a block, its top plane lit, its side away from the light a step down
  const arm = rr(90, -210, 70, 120, 18);
  c.fillStyle = T.face; c.fill(arm);
  c.save(); c.clip(arm); c.fillStyle = T.bevel; c.fillRect(88, -212, 74, 14); c.fillStyle = T.shade; c.fillRect(lx > 0 ? 88 : 146, -198, 14, 110); c.restore();
  const back = smooth([[-118, -110], [-132, -330], [-104, -440], [20, -458], [96, -420], [108, -110]], true, 0.32);
  slab(c, R, back, [-134, -460, 110, -108], { face: T.shade, bevel: T.face, shade: T.deep, rim: T.rim }, { band: 12, shadeW: 30 });
  const panel = smooth([[-92, -130], [-104, -326], [-82, -410], [16, -426], [74, -394], [84, -130]], true, 0.3);
  slab(c, R, panel, [-106, -428, 86, -128], T, { band: 20, shadeW: 36, rim: 0 });
  c.save(); c.clip(panel);
  for (const x of [-55, -21, 13, 47]) {
    const pad = rr(x, -353, 17, 174, 8.5);
    c.fillStyle = lgrad(c, x, -287, x + 17, -287,
      [[0, css(T.shade, .09)], [.57, css(T.shade, .64)], [.79, css(T.deep, .8)], [1, css(T.bevel, .48)]]);
    c.fill(pad);
  }
  c.restore();
}
/** Which part of a seated character's chair to paint: the SEAT goes BEFORE her (she sits on it: its top plane shows
 * where her body doesn't), the BACK after her (it hides her lower back); 'all' both, for a chair with nobody in it. */
export type ChairPart = 'all' | 'seat' | 'back';
/** a flat quad with its corners eased a hair (a cushion's plane) */
const quad = (p: Pt[], r = 0.12) => smooth(p, true, r);
/**
 * A LOW-backed swivel chair turned THREE-QUARTER, seen from behind and above (the hub, the Moon base; the references): the back
 * a rounded pad on the left, its rear face toward us and its right edge's thickness showing; the seat reaching right
 * toward the desk, its TOP PLANE a parallelogram receding up and right, one value step lighter than its faces (it
 * catches the screens' light), the side face toward the desk a step down, the near face darkest; a gas post and a star
 * base on casters, a contact shadow. NO armrest: nothing crosses the typing forearm (the critic's rule: the chair never
 * hides the action). Origin the floor under the seat; the seat point 190 u up (`s` scales it).
 */
export function paintLowChair(c: C2, R: Rig, s = 1, part: ChairPart = 'all') {
  const k = R.c, T = chairTones(R), body = k.chair, lit = k.chairLit;
  c.save(); c.scale(s, s);
  if (part !== 'back') {
    footShadow(c, R, 4, 150, { y: 3, ry: 11 });
    starBase(c, R, 0, -51, 123, 15, 14.5, T, 0.35, 12.6);
    gasPost(c, R, 0, -160, -51, 38, T);
    // the seat in three-quarter: near edge NL→NR, far edge FL→FR (up and to the right), 34 u thick: the side face
    // toward the desk, the near face (the darkest, its underside darker still), the top plane
    const NL: Pt = [-150, -170], NR: Pt = [150, -180], FR: Pt = [214, -222], FL: Pt = [-86, -212], Th = 34;
    c.fillStyle = mixs(body, T.shade, 0.35); c.fill(quad([NR, FR, [FR[0], FR[1] + Th - 6], [NR[0], NR[1] + Th]]));
    const near = quad([NL, NR, [NR[0], NR[1] + Th], [NL[0], NL[1] + Th]]);
    c.fillStyle = T.shade; c.fill(near);
    c.save(); c.clip(near); c.fillStyle = T.deep; c.fill(quad([[NL[0] - 4, NL[1] + Th - 9], [NR[0] + 4, NR[1] + Th - 9], [NR[0] + 4, NR[1] + Th + 4], [NL[0] - 4, NL[1] + Th + 4]], 0)); c.restore();
    const topQ = quad([NL, NR, FR, FL], 0.18);
    c.fillStyle = lgrad(c, NL[0], NL[1], FR[0], FR[1], [[0, mixs(T.top, body, 0.4)], [0.65, T.top], [1, mixs(T.top, lit, 0.4)]]); c.fill(topQ);
    // the top plane's far edge lit (the light comes from the desk): a band inside the plane, fading toward the back
    c.save(); c.clip(topQ);
    c.strokeStyle = lgrad(c, FL[0], 0, FR[0], 0, [[0, css(T.rim, 0)], [0.35, css(T.rim, 0.6)], [1, css(T.rim, 0.85)]]); c.lineWidth = 11;
    c.beginPath(); c.moveTo(FL[0], FL[1]); c.lineTo(FR[0], FR[1]); c.stroke();
    c.restore();
  }
  if (part !== 'seat') {
    // the back: its right edge's thickness (lit by the desk), then its rear face toward us, tilted back
    c.fillStyle = mixs(body, lit, 0.4);
    c.fill(smooth([[-62, -326], [-34, -314], [-22, -190], [-40, -172], [-52, -176]], true, 0.35));
    const back = smooth([[-172, -168], [-182, -262], [-162, -326], [-104, -344], [-58, -326], [-48, -172]], true, 0.4);
    slab(c, R, back, [-184, -346, -46, -166], T, { band: 13, shadeW: 30 });
    // The rounded bracket stands clear of the pad and folds under
    // the seat. Keep a light edge on it even against a dark back.
    c.fillStyle = T.mDark; c.fill(new Path2D('M-137 -217H-111V-157Q-111 -149 -99 -149H-51V-132H-99Q-137 -132 -137 -157Z'));
    c.fillStyle = T.metal; c.fill(rr(-133, -211, 14, 62, 6));
    c.fillStyle = T.deep; c.fill(rr(-158, -247, 65, 43, 14));
    c.fillStyle = mixs(T.metal,T.bevel,.53); c.fill(rr(-155, -246, 58, 36, 12));
    c.fillStyle = css(T.mLit,.57); c.fill(rr(-146, -245, 39, 3.1, 1.5));
  }
  c.restore();
}
/**
 * A lounge armchair turned THREE-QUARTER, seen from behind (the references): a tall rounded back on the left (its rear face
 * toward us, its right edge's thickness lit), the seat cushion reaching right toward the desk with its TOP PLANE showing
 * (one value step lighter than its faces), the far armrest a block at the seat's end, below the desk's edge and below
 * her forearm, a gas post and a star base on casters. The optional near armrest goes with the back,
 * over the sitter's knee. Origin the floor under the seat's middle. Lit from the upper right.
 */
export function paintArmchair(c: C2, R: Rig, s = 1, part: ChairPart = 'all', nearArm = false) {
  const k = R.c, T = chairTones(R), lit = k.chairLit;
  c.save(); c.scale(s, s);
  if (part !== 'back') {
    footShadow(c, R, 26, 150, { y: 0, ry: 9 });
    starBase(c, R, 24, -32, 118, 9, 8, T, 0.2, 6.3);
    gasPost(c, R, 24, -54, -32, 20, T);
    // the seat block (its near face dark, its underside darker, its side face toward the desk a step up) and the
    // cushion's top plane
    const NL: Pt = [-114, -88], NR: Pt = [128, -92], FR: Pt = [168, -122], FL: Pt = [-74, -118], Th = 44;
    c.fillStyle = mixs(k.chair, T.shade, 0.4); c.fill(quad([NR, FR, [FR[0], FR[1] + Th - 6], [NR[0], NR[1] + Th]]));
    const near = quad([NL, NR, [NR[0], NR[1] + Th], [NL[0], NL[1] + Th]]);
    c.fillStyle = T.shade; c.fill(near);
    c.save(); c.clip(near); c.fillStyle = T.deep; c.fill(quad([[NL[0] - 4, NL[1] + Th - 11], [NR[0] + 4, NR[1] + Th - 11], [NR[0] + 4, NR[1] + Th + 4], [NL[0] - 4, NL[1] + Th + 4]], 0)); c.restore();
    const topQ = quad([NL, NR, FR, FL], 0.2);
    c.fillStyle = lgrad(c, -100, -100, 160, -120, [[0, mixs(T.top, k.chair, 0.35)], [0.7, T.top], [1, mixs(T.top, lit, 0.45)]]); c.fill(topQ);
    // the top plane's far edge lit: a band inside the plane, fading toward the back
    c.save(); c.clip(topQ);
    c.strokeStyle = lgrad(c, FL[0], 0, FR[0], 0, [[0, css(T.rim, 0)], [0.35, css(T.rim, 0.6)], [1, css(T.rim, 0.85)]]); c.lineWidth = 12;
    c.beginPath(); c.moveTo(FL[0], FL[1]); c.lineTo(FR[0], FR[1]); c.stroke();
    c.restore();
    // the far armrest at the seat's end: a block, its top plane lit, its face toward us dark
    c.fillStyle = T.shade; c.fill(quad([[120, -132], [170, -136], [170, -84], [120, -80]], 0.2));
    c.fillStyle = k.chair; c.fill(quad([[170, -136], [196, -156], [196, -104], [170, -84]], 0.2));
    c.fillStyle = T.bevel; c.fill(quad([[120, -132], [170, -136], [196, -156], [146, -152]], 0.25));
  }
  if (part !== 'seat') {
    // the back: its right edge's thickness (lit), then its rear face, tilted back, as high as the sitter's shoulder blades
    c.fillStyle = mixs(k.chair, lit, 0.4);
    c.fill(smooth([[-22, -228], [0, -214], [10, -84], [-10, -76], [-16, -80]], true, 0.35));
    const back = smooth([[-130, -70], [-142, -180], [-124, -236], [-62, -248], [-16, -224], [-6, -80]], true, 0.4);
    slab(c, R, back, [-144, -250, -4, -68], T, { band: 13, shadeW: 30 });
    if (nearArm) {
      const frame = new Path2D(
        'M-63 -115 Q-64 -134 -43 -136 Q34 -141 109 -140 Q142 -140 142 -116 V-65 H124 V-104 Q125 -115 109 -115 Q37 -116 -36 -112 V-72 H-55Z'
      );
      c.fillStyle = T.deep;
      c.fill(frame);
      c.fillStyle = lgrad(c, -65, -110, 143, -110, [
        [0, T.face],
        [0.61, T.deep],
        [1, T.shade],
      ]);
      c.fill(
        new Path2D(
          'M-60 -115 Q-62 -135 -45 -136 Q36 -142 112 -140 Q139 -140 140 -114 V-73 H129 V-108 Q129 -125 107 -124 Q37 -126 -41 -121 L-42 -88 H-54 Z'
        )
      );
      c.fillStyle = lgrad(c, -65, -146, 141, -146, [
        [0, T.bevel],
        [0.47, T.face],
        [1, T.bevel],
      ]);
      c.fill(
        new Path2D(
          'M-62 -125 Q-63 -140 -44 -143 Q29 -148 105 -146 Q132 -145 138 -129 Q129 -136 110 -136 Q41 -137 -39 -133 Q-56 -132 -62 -125Z'
        )
      );
      c.strokeStyle = css(T.rim, 0.69);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-43, -142);
      c.quadraticCurveTo(36, -148, 105, -145);
      c.stroke();
      c.fillStyle = T.shade;
      c.fill(rr(-99, -105, 49, 34, 10));
      c.fillStyle = T.face;
      c.fill(rr(-95, -104, 44, 26, 9));
    }
  }
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// Light: a lamp's cone and pool, live
// ------------------------------------------------------------------------------------------------------------
/**
 * A warm lamp: its bulb, a soft halo round it, a faint cone of light down (dir radians), a pool where it lands. `k`
 * its brightness. The light is read on what it lands on more than in the air: the halo is the lamp's own warmth in the
 * air just out of its mouth, about a shade wide (what says the lamp is on, against a night sky as against a wall; none
 * of it behind the shade), and the cone stays faint; the pool turns its surface toward the light's colour, with a
 * brighter core. `wall` (a radius, px) when a wall stands right behind the lamp: a patch of the wall that far round the
 * bulb turned toward the light's colour.
 */
export function drawLampLight(st: Stage, R: Rig, x: number, y: number, o: DrawOpts & { k?: number; dir?: number; len?: number; spread?: number; pool?: { x: number; y: number; rx: number; ry: number }; wall?: number } = {}) {
  const k = o.k ?? 1;
  if (k <= 0) return;
  const { k: _k, dir: _d, len: _l, spread: _s, pool, wall, ...d } = o;
  void _k; void _d; void _l; void _s;
  if (wall) st.glow(x, y, wall, R.c.warmLight, { ...d, k: 1.8, add: 0, alpha: Math.min(1, 0.36 * k) * (d.alpha ?? 1) });
  st.beam(x, y, o.dir ?? Math.PI / 2, o.len ?? 360, o.spread ?? 420, R.c.warmLight, { ...d, gain: 0.026 * k, apex: 0.15, feather: 30 });
  if (pool) {
    st.glow(pool.x, pool.y, pool.rx * 1.1, R.c.warmLight, { ...d, ry: pool.ry * 1.1, k: 1.6, add: 0, alpha: Math.min(1, 0.4 * k) * (d.alpha ?? 1) });
    st.glow(pool.x, pool.y, pool.rx * 0.75, R.c.lampLight, { ...d, ry: pool.ry * 0.75, k: 2.2, gain: 0.2 * k });
  }
  // (the halo's middle lies a little out of the mouth, the way the light goes: behind the shade the air stays dark,
  // so what stands behind the lamp's head keeps its own colours)
  const hd = o.dir ?? Math.PI / 2;
  st.glow(x + Math.cos(hd) * 28, y + Math.sin(hd) * 28, 84, mixs(R.c.warmLight, R.c.lampLight, 0.25), { ...d, gain: 0.3 * k, k: 3.4 });
  st.glow(x, y, 22, R.c.lampLight, { ...d, gain: GLOW3.lamp * k, k: 3 });
}
/**
 * A light that falls in a visible shaft from (x, y) onto a pool in its own hue: the pool turns the surface toward the
 * light's colour (a hue of its own against the room, not only a brighter patch), with a soft edge and a brighter core,
 * and the shaft between them, wider at the pool, a pale sheet of air fading toward its sides. The light of a lamp over a
 * desk, a skylight on a floor, a screen's glow on a console: `color` a rig colour (default the warm light). Draw it over
 * the surface and under what stands in the light; the pool belongs to the surface, so a camera move keeps it there.
 */
export function drawShaft(st: Stage, R: Rig, x: number, y: number, pool: { x: number; y: number; rx: number; ry: number }, o: DrawOpts & { color?: Col; k?: number; shaft?: number; tint?: number } = {}) {
  const k = o.k ?? 1;
  if (!(k > 0)) return;
  const col = o.color ?? R.c.warmLight, { color: _c, k: _k, shaft: _s, tint: _t, ...d } = o;
  void _c; void _k; void _s; void _t;
  // the pool: the surface mixed toward the light's colour (alpha-over, never more than covering it), then a little light
  // added in its core
  st.glow(pool.x, pool.y, pool.rx * 1.12, col, { ...d, ry: pool.ry * 1.12, k: 1.5, add: 0, alpha: Math.min(1, (o.tint ?? 0.5) * k) * (d.alpha ?? 1) });
  st.glow(pool.x, pool.y, pool.rx * 0.8, col, { ...d, ry: pool.ry * 0.8, k: 2, gain: 0.32 * k });
  // the shaft: from the source to the pool's far edge, as wide as the pool there
  const dx = pool.x - x, dy = pool.y - y, len = Math.hypot(dx, dy), dir = Math.atan2(dy, dx), sk = (o.shaft ?? 1) * k;
  if (sk > 0 && len > 1) {
    st.beam(x, y, dir, len + pool.ry * 0.4, pool.rx * 1.9, col, { ...d, gain: 0.05 * sk, apex: 0.12 });
    st.beam(x, y, dir, len + pool.ry * 0.4, pool.rx * 1.25, col, { ...d, gain: 0.045 * sk, apex: 0.08 });
  }
}
/** Dust motes drifting in a cone of light (pure function of t; seeded): few and slow, each sinking and wandering on its
 * own clock, the nearer ones larger, softer and a little quicker; each comes and goes over seconds (nothing blinks). */
export function drawMotes(st: Stage, R: Rig, cx: number, cy: number, w: number, h: number, t: number, o: DrawOpts & { n?: number; seed?: number } = {}) {
  const n = o.n ?? 12, seed = o.seed ?? 3, col = mixs(R.c.lampLight, R.c.warmLight, 0.6);
  for (let i = 0; i < n; i++) {
    const ph = hash(seed, i, 1), z = hash(seed, i, 5), sp = 0.012 + 0.016 * hash(seed, i, 2) + 0.012 * z;
    const u = mod(ph + t * sp, 1), y = cy - h / 2 + u * h;
    const x = cx + (hash(seed, i, 3) - 0.5) * w + 10 * Math.sin(TAU * (t * 0.05 + ph)) + 4 * Math.sin(TAU * (t * 0.11 + 2 * ph));
    const a = smootherstep(0, 0.14, u) * (1 - smootherstep(0.84, 1, u)) * (0.5 + 0.5 * hash(seed, i, 4)) * (1 - 0.25 * z);
    // (a point that carries: 2 to 5 px across with its soft edge, a little over the lamp's own value, so it is seen
    // at the frame's size and not only enlarged)
    st.disc(x, y, 1.1 + 1.3 * z, col, { ...o, alpha: a * (o.alpha ?? 1), gain: 1.5, add: 1, feather: 0.6 + 1.0 * z });
  }
}

/** Steam over a cup, a pot or a vent (live; a pure function of t, seeded): a few thin wisps rising from (x, y) to about
 * `h` above it, swaying wider and thinning out as they climb. `k` its strength (0 none). */
export function drawSteam(st: Stage, R: Rig, x: number, y: number, t: number, o: DrawOpts & { h?: number; w?: number; n?: number; seed?: number; k?: number; color?: Col } = {}) {
  const hgt = o.h ?? 70, wid = o.w ?? 16, n = o.n ?? 3, seed = o.seed ?? 2, k = o.k ?? 1, col = o.color ?? R.c.paper;
  if (!(k > 0)) return;
  const d: DrawOpts = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip };
  for (let i = 0; i < n; i++) {
    // each wisp a length of line climbing the column on its own clock (the clocks spread, so the column is never
    // empty and never all at its fullest): it leaves the surface thin and near the middle, widens and curls further
    // out as it climbs, and has thinned to nothing before the top; in over its first fifth, out over its last two
    const u = mod(t / (3.6 + 1.6 * hash(seed, i, 1)) + hash(seed, i, 2) * 0.3 + i / n, 1), x0 = x + (i - (n - 1) / 2) * wid * 0.3, ph = hash(seed, i, 3);
    const life = smootherstep(0, 0.2, u) * (1 - smootherstep(0.6, 1, u)), pts: { x: number; y: number; a: number; w: number }[] = [];
    for (let j = 0; j <= 12; j++) {
      const v = j / 12, rise = u * 0.6 + v * 0.4;
      const curl = Math.sin(TAU * (rise * 1.15 - t * 0.2 + ph)) * (0.14 + 0.86 * rise) * 0.5 + Math.sin(TAU * (rise * 0.55 + t * 0.08 + ph * 3)) * rise * 0.22;
      pts.push({ x: x0 + curl * wid, y: y - hgt * rise, a: Math.sin(Math.PI * v) ** 1.3 * (1 - 0.72 * rise), w: 0.5 + 1.5 * rise });
    }
    st.line(pts, 2.6, col, { ...d, feather: 3, alpha: (o.alpha ?? 1) * 0.32 * k * life, add: 0.5 });
  }
}
/**
 * Glints on water or a polished floor (live; a pure function of t, seeded), inside the box centred on (x, y), w × h,
 * gathered toward the box's middle column (the path a sun, a moon or a lamp lays on the surface).
 * On water (the references' motion: "small changes in reflection animate the water"): short level strokes of light,
 * each swelling and fading on its own clock, longer toward the box's bottom (nearer). `len` the longest.
 * On a polished floor (`streak` 1): what the floor mirrors of the lights above it, a few short upright streaks bunched
 * under the box's middle, each a crisp mark brightest at its top and fading toward us, standing still and only
 * breathing (level strokes on a floor read as water). `len` the longest streak then (default 0.8 of the box's height).
 * `color` the light's. `streak` defaults to 1 when a `color` is given (a lamp's light on a floor) and to 0 without
 * one (the rig's lit water): say `streak: 0` for water in a colour of its own.
 */
export function drawGlints(st: Stage, R: Rig, x: number, y: number, w: number, h: number, t: number, o: DrawOpts & { n?: number; seed?: number; k?: number; color?: Col; len?: number; streak?: number } = {}) {
  const n = o.n ?? 26, seed = o.seed ?? 6, k = o.k ?? 1, col = o.color ?? R.c.waterLit, len = o.len ?? w * 0.16;
  if (!(k > 0)) return;
  const d: DrawOpts = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip };
  if ((o.streak ?? (o.color !== undefined ? 1 : 0)) >= 0.5) {
    const ns = Math.max(3, Math.round(n / 4)), top = o.len ?? h * 0.8;
    for (let i = 0; i < ns; i++) {
      const g = (hash(seed, i, 1) + hash(seed, i, 2) + hash(seed, i, 3)) / 3 - 0.5, near = 1 - Math.min(1, Math.abs(g) * 2.4);
      const breathe = 0.82 + 0.18 * Math.sin(TAU * (t / (4.5 + 3 * hash(seed, i, 5)) + hash(seed, i, 6)));
      const sx = x + g * w * 0.72, y0 = y - h / 2 + h * 0.16 * hash(seed, i, 4), l = top * (0.4 + 0.6 * hash(seed, i, 7)) * (0.55 + 0.45 * near), wd = 3 + 3.6 * hash(seed, i, 8);
      st.line([{ x: sx, y: y0, a: 0.95 }, { x: sx, y: y0 + l * 0.3, a: 0.6 }, { x: sx, y: y0 + l * 0.65, a: 0.22 }, { x: sx, y: y0 + l, a: 0 }], wd, col,
        { ...d, feather: wd * 0.4, alpha: (o.alpha ?? 1) * k * breathe * (0.35 + 0.65 * near), gain: 1 + 0.5 * near, add: 0.6 });
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const g = (hash(seed, i, 1) + hash(seed, i, 2) + hash(seed, i, 3)) / 3 - 0.5, v = hash(seed, i, 4);
    const ph = t / (1.4 + 1.8 * hash(seed, i, 5)) + hash(seed, i, 6), a = Math.max(0, Math.sin(TAU * ph)) ** 2;
    if (a < 0.02) continue;
    const near = 1 - Math.min(1, Math.abs(g) * 2.4), l = len * (0.35 + 0.65 * hash(seed, i, 7)) * (0.5 + 0.5 * v) * (0.6 + 0.4 * a);
    st.rect(x + g * w * 1.6 * (0.35 + 0.65 * v) + 3 * Math.sin(TAU * ph * 0.5), y - h / 2 + v * h, l, 1.6 + 1.6 * v, col,
      { ...d, r: 1.5, alpha: (o.alpha ?? 1) * a * k * (0.25 + 0.75 * near), gain: 1 + 0.6 * near, add: 0.6 });
  }
}

// ------------------------------------------------------------------------------------------------------------
// The cable and the conduits: glowing tubes that carry data packets
// ------------------------------------------------------------------------------------------------------------
export interface TubeOpts extends DrawOpts {
  /** tube width (world px) */
  width?: number;
  /** glow strength (0 dark: the city off) */
  k?: number;
  /** packets: n on the tube, speed (px/s), seeded */
  packets?: { n: number; speed: number; seed?: number; color?: Col; size?: number; k?: number } | null;
  /** couplings every `ring` px (the bright amber nodes of the references' conduits) */
  ring?: number;
  /** a pulse of light running along it (arc length, px): a bright head, and round it the tube's core lit, easing up
   * ahead of the head and settling back behind it over about eight tube widths each way. The draw can't tell which way
   * a pulse runs from where it is: say it with `pulseDir` (1 toward the path's end, -1 toward its start) and the light
   * becomes a wake, fourteen widths behind the head and a short lead ahead. A pulse just past either end of the path
   * (or of s0..s1) still shows the part of its light that is on the tube, so it drains out, never cut in one frame */
  pulse?: number | null; pulseDir?: 1 | -1;
  /** frayed (0..1): flickers and dims (the storm) */
  fray?: number; t?: number;
  /** draw only from s0 to s1 (px) */
  s0?: number; s1?: number;
  /** the glow's strength (1; 0.6 for conduits in the second plane, so the lit room stays the brightest thing) */
  glow?: number;
  /** the references' segmented light (the city's conduits): a cyan glow band with a warm-white rail in it (reference 05's lit
   * tracks), the couplings as clamps, the packets as short trains of cyan and golden squares.
   * With 'rail' run lit cars on two tracks. Draw the path left to right to carry them above.
   * Negative speed sends them back on the same side. */
  segments?: boolean | 'rail';
  /** Squares per packet. Default 3 for true, otherwise 1. */
  convoy?: number;
}
/** One data packet (reference 05): a glowing SQUARE with a bright core, turned along its path. */
export function drawPacket(st: Stage, R: Rig, x: number, y: number, sz: number, col: Col, k: number, o: DrawOpts & { rot?: number; glow?: number; lands?: number } = {}) {
  if (k <= 0) return;
  const g = o.glow ?? 1;
  st.glow(x, y, sz * 2.1, col, { ...o, gain: 0.36 * k * g, k: 3 });
  st.rect(x, y, sz, sz, col, { ...o, rot: o.rot, r: sz * 0.14, gain: GLOW3.packet * k * (0.7 + 0.3 * g) });
  st.rect(x, y, sz * 0.46, sz * 0.46, mixs(typeof col === 'string' ? col : R.c.packet, R.c.code4, 0.6), { ...o, rot: o.rot, r: sz * 0.08, gain: GLOW3.packet * 1.15 * k, alpha: (o.alpha ?? 1) * 0.85 });
}
/** A glowing data conduit along a path (reference 05): a dark translucent tube, a luminous core, couplings,
 * square packets; a tight halo of its colour on what it lies on, about its own width to each side. Far away (`depth`)
 * the tube's dark sleeve takes the haze and its light keeps its brightness. */
export function drawTube(st: Stage, R: Rig, path: Path, t: number, o: TubeOpts = {}) {
  const w = o.width ?? 14, k0 = o.k ?? 1, fr = o.fray ?? 0;
  const flick = fr > 0 ? 1 - fr * (0.5 + 0.5 * Math.sin(TAU * (t * 7.3 + hash(3, Math.floor(t * 9))))) : 1;
  const k = k0 * flick, s0 = o.s0 ?? 0, s1 = o.s1 ?? path.len;
  const pts = s0 > 0 || s1 < path.len ? path.slice(s0, s1) : path.pts;
  if (pts.length < 2 || !(path.len > 0 && w > 0)) return;
  const base: DrawOpts = { depth: o.depth, haze: o.haze, alpha: o.alpha, screen: o.screen, clip: o.clip }, gl = o.glow ?? 1;
  const lit: DrawOpts = base; // (what glows keeps its brightness through a dark air: the stage's rule)
  // the halo: soft round lights along the tube, close enough to run together (a wide feathered ribbon drew spikes at
  // the bends), reaching about the tube's width to each side
  if (k * gl > 0.02) { const step = Math.max(5, w * 0.8); for (let s = s0 + step * 0.5; s < s1; s += step) { const q = path.at(s); st.glow(q.x, q.y, w * 1.7, R.c.conduitGlow, { ...lit, gain: 0.085 * k * gl, k: 2.2 }); } }
  const rail = o.segments === 'rail';
  if (!rail) {
    st.line(pts, w * 1.25, R.c.conduit, base);
    st.line(pts, w, gain(mixs(R.c.conduit, R.c.conduitGlow, 0.45 * k), 0.75 + 0.3 * k), { ...base, feather: 1 });
  }
  if (rail) {
    const light = gain(R.c.packet, k * (1.51 + .74 * gl));
    st.line(pts, w * 1.2, light, lit);
    st.line(pts, w * .974, R.c.conduit, base);
    st.line(pts, w * .71, light, lit);
    st.line(pts, w * .47, R.c.conduit, base);
    st.line(pts, w * .178, R.c.conduitGlow, { ...lit, gain: k * 2.55 });
  } else if (o.segments) {
    // the lit track: a cyan band, and a warm-white rail running in it (the references' golden rails)
    st.line(pts, w * 0.56, gain(R.c.conduitGlow, 0.55 * GLOW3.conduit * k * (0.55 + 0.45 * gl)), { ...lit, add: 0.6, feather: w * 0.14 });
    st.line(pts, w * 0.24, gain(mixs(R.c.packet, R.c.code4, 0.45), 1.15 * GLOW3.conduit * k * (0.6 + 0.4 * gl)), { ...lit, add: 0.5, feather: w * 0.05 });
  } else st.line(pts, w * 0.42, gain(mixs(R.c.conduitGlow, R.c.code4, 0.3), GLOW3.conduit * k * (0.55 + 0.45 * gl)), { ...lit, add: 0.6, feather: w * 0.08 });
  if (o.ring && o.ring > 0 && k > 0.05) { let j = 0; for (let s = s0 + o.ring * 0.5; s < s1; s += o.ring, j++) {
    const p = path.at(s);
    if (rail) {
      // The ties stay below the wheel line.
      st.rect(p.x, p.y, w * .34, w * .95, R.c.conduit, { ...base, rot: p.angle });
      st.rect(p.x, p.y, w * .17, w * .91, R.c.deckLit, { ...base, rot: p.angle });
      continue;
    }
    if (o.segments) { // a clamp round the sleeve: a dark band, a lit edge, now and then a small amber marker light
      st.rect(p.x, p.y, w * 0.42, w * 1.42, mixs(R.c.conduit, R.c.rackGroove, 0.35), { ...base, rot: p.angle, r: w * 0.12 });
      st.rect(p.x - Math.cos(p.angle) * w * 0.14, p.y - Math.sin(p.angle) * w * 0.14, w * 0.1, w * 1.36, R.c.deckLit, { ...base, rot: p.angle, alpha: (o.alpha ?? 1) * 0.8 });
      if (j % 3 === 1) st.disc(p.x + Math.sin(p.angle) * w * 0.48, p.y - Math.cos(p.angle) * w * 0.48, w * 0.15, R.c.led, { ...lit, gain: 1.9 * k * (0.6 + 0.4 * gl) }); // on the clamp, at its upper end
      continue;
    }
    st.rect(p.x, p.y, w * 1.0, w * 1.0, R.c.packet, { ...lit, rot: p.angle, r: w * 0.2, gain: 1.5 * k * (0.6 + 0.4 * gl) });
  } }
  if (o.packets && k > 0.05) {
    const P = o.packets, nc = Math.max(1, Math.round(o.convoy ?? (o.segments === true ? 3 : 1)));
    const count = rail ? Math.ceil(P.n) : P.n;
    if (!Number.isFinite(count) || !Number.isFinite(nc)) throw Error('Give a finite packet and convoy count');
    const spacing = path.len / Math.max(1, count), request = P.size ?? w * (o.segments ? 1.2 : .95);
    // Leave some of each train's interval for the gap and the seeded variation.
    const sz = rail ? Math.min(request, .376 * spacing / nc) : request, gap = sz * 1.75;
    const jitter = rail ? Math.min(.223 * spacing, 30) : 30;
    const direction = Math.sign(P.speed || 1);
    for (let i = 0; i < count; i++) {
      const s = mod((i / count) * path.len + t * P.speed + hash(P.seed ?? 1, i) * jitter, path.len);
      for (let j = 0; j < nc; j++) {
        // A following car stays on screen after the engine leaves.
        const along = s - j * gap * direction;
        const sj = rail && j ? mod(along, path.len) : along;
        if (sj < s0 || sj > s1 || (j > 0 && (sj < 0 || sj > path.len))) continue;
        const col = P.color ?? ((nc > 1 || rail) && (i + j) % 2 === 1 ? R.c.conduitGlow : R.c.packet);
        const fade = smootherstep(0, 40, sj - s0) * smootherstep(0, 40, s1 - sj), pk = P.k ?? 1;
        const power = k * Math.max(pk, .3) * (j === 0 ? 1 : .85);
        const alpha = (o.alpha ?? 1) * fade * clamp(pk * 1.5);
        const size = sz * (j === 0 ? 1 : .86);
        if (rail) {
          const side = size * (.74 + .459 * hash(P.seed ?? 1, i, j, 3));
          if (!(side > 0)) continue;
          const car = path.roll(sj, w * .6 + side / 2);
          // These are self-luminous. The halo travels with each car,
          // so the whole train can share a single additive/ink batch.
          drawPacket(st, R, car.x, car.y, side, col, power, { ...lit, alpha, glow: gl, rot: car.tangent, lands: 0 });
        } else {
          const p = path.at(sj);
          drawPacket(st, R, p.x, p.y, size, col, power, { ...lit, alpha, glow: gl, rot: p.angle });
        }
      }
    }
  }
  if (o.pulse != null) {
    // the tube's core lit round the head, brightest at the head and settling away from it: `lo` px toward the path's
    // start, `hi` toward its end (even when the way it runs isn't given; with it, a long wake behind and a short lead).
    // Only the part on the tube is drawn, so the light drains out when the head has left by either end
    const pu = o.pulse, dir = o.pulseDir ?? 0, lo = w * (dir > 0 ? 14 : dir < 0 ? 3 : 8), hi = w * (dir > 0 ? 3 : dir < 0 ? 14 : 8);
    const a = Math.max(s0, pu - lo), b = Math.min(s1, pu + hi);
    if (b - a > 0.5) {
      const cuts = pu > a && pu < b ? [a, pu, b] : [a, b], swell: { x: number; y: number; a: number }[] = [];
      for (let i = 0; i < cuts.length - 1; i++) for (let j = i === 0 ? 0 : 1; j <= 7; j++) {
        const sj = lerp(cuts[i]!, cuts[i + 1]!, j / 7), q = path.at(sj), away = sj < pu ? (pu - sj) / lo : (sj - pu) / hi;
        swell.push({ x: q.x, y: q.y, a: (1 - Math.min(1, away)) ** 2 });
      }
      st.line(swell, w * 0.5, mixs(R.c.conduitGlow, R.c.code4, 0.5), { ...lit, add: 0.8, feather: w * 0.3, gain: 2.4 * k0 });
    }
    // the head; past an end it stays at that end for a moment, going out
    const out = Math.max(0, s0 - pu, pu - s1), ha = (1 - Math.min(1, out / (w * 8))) ** 2;
    if (ha > 0.01) {
      const p = path.at(clamp(pu, s0, s1));
      st.glow(p.x, p.y, w * 4, R.c.conduitGlow, { ...lit, gain: 0.9 * k0 * ha });
      st.disc(p.x, p.y, w * 0.6, R.c.conduitGlow, { ...lit, gain: 3 * k0, add: 0.8, alpha: (o.alpha ?? 1) * ha });
    }
  }
}
/** A smooth path through points (world px). */
export const pathThrough = (pts: V2[], per = 20) => Path.through(pts, false, per);

/**
 * A tower of racks waking under light that lands on it: the bays of the lit arts behind the box (Stage.lit: a tower
 * or a rack wall drawn earlier this frame at the same depth) come alive as `k` rises, each at a strength of its own:
 * the ones in the box's middle first, the ones at its edge last. A bay that is awake has its own lights brighter (the
 * light lands inside its recess: what is lit there takes it, the near-black round it barely, and the tower's face
 * none of it, so no veil lies on the face), and some of its unlit units come on where they are, each a bar of the
 * tower's own light (the colours its painter lit the others with, about four in ten of them amber), a little over
 * the baked ones' brightness, on or off within a narrow step of `k` (few are ever caught between). By `k` 0.8 the bays
 * in the box are awake and about two woken units in three are on; the rest come on above that, all of them by 1.6, as
 * a flash peaks, and go off again as it settles (a `k` that jumps takes them all in the same few frames: the spread
 * shows in a `k` that ramps, and in the settling). A bay in the mist at a far tower's foot wakes by as much of its
 * light as the mist leaves it (CylData's `a`). Only in a dark air (color.ts's airNight), where a light shines
 * through: by day and through the golden hour nothing wakes, and the light is the soft one drawWindowGlow lays on any
 * wall. False when no such art is behind the box or the air is sunlit.
 */
function wakeBays(st: Stage, R: Rig, x: number, y: number, w: number, h: number, k: number, col: Col, opts: DrawOpts): boolean {
  const depth = opts.depth ?? 1, night = airNight(st.look);
  if (!(night > 0)) return false;
  let found = false;
  for (const n of st.lit) {
    if (n.depth !== depth) continue;
    const a = n.art, D = a.data as CylData, sx = Math.abs(n.sx), sy = Math.abs(n.sy);
    const X = (px: number) => n.x + (px + (a.ox ?? 0) - n.ax * a.w) * n.sx, Y = (py: number) => n.y + (py + (a.oy ?? 0) - n.ay * a.h) * n.sy;
    // The art fills 0..w in canvas space. Only the painter's
    // marks are offset by the origin passed to bakeAt.
    const cx = n.x + (.5 - n.ax) * a.w * n.sx, cy = n.y + (.5 - n.ay) * a.h * n.sy;
    if (Math.abs(cx - x) * 2 > w + a.w * sx || Math.abs(cy - y) * 2 > h + a.h * sy) continue;
    // Carry an explicit haze on the building into its windows. A
    // clear tower in mist should not need a landing pass per light.
    const d = opts.haze === undefined && n.haze !== undefined ? { ...opts, haze: n.haze } : opts;
    // the strength at which the thing at (wx, wy) comes on: a draw of its own and its distance from the box's middle,
    // later toward the box's edge (which so has no line of its own), and `late` of them later still (0..1 of them)
    const from = (wx: number, wy: number, i: number, salt: number, late: number) => {
      const ux = (wx - x) / (w / 2), uy = (wy - y) / (h / 2), e = Math.max(Math.abs(ux), Math.abs(uy));
      if (e >= 1) return 1e3; // (outside the box: never)
      return 0.04 + 0.62 * (0.5 * hash(i, salt) + 0.5 * Math.min(1, Math.hypot(ux, uy))) + 0.7 * smoothstep(0.78, 1, e) + 0.7 * clamp((hash(i, salt + 1) - 1 + late) / Math.max(late, 1e-3));
    };
    for (let i = 0; i < D.bays.length; i++) {
      const b = D.bays[i]!, bx = X(b.x + b.w / 2), by = Y(b.y + b.h / 2), th = from(bx, by, i, 31, 0);
      if (Math.abs(bx - x) < w / 2 && Math.abs(by - y) < h / 2) found = true;
      const aw = smootherstep(th, th + 0.2, k);
      if (aw < 0.01) continue;
      const ins = clamp(b.w * 0.09, 1.5, 4), bw = Math.max(1, (b.w - 2 * ins) * sx), bh = Math.max(1, (b.h - 2 * ins) * sy);
      st.rect(bx, by, bw, bh, col, { ...d, r: 2, feather: 1.5, add: 1, gain: (0.24 + 0.3 * k) * aw * night * (b.a ?? 1), lands: 1 });
    }
    const off = D.unlit ?? [], cool = D.tone?.cool ?? R.c.slot, warm = D.tone?.warm ?? R.c.led;
    for (let j = 0; j < off.length; j++) {
      if (hash(j, 37) > 0.72) continue; // (some units stay off: a tower at work is never all lit)
      const u = off[j]!, ux = X(u.x + u.w / 2), uy = Y(u.y + u.h / 2), th = from(ux, uy, j, 41, 0.25), aw = smootherstep(th, th + 0.06, k) * night * (u.a ?? 1);
      if (aw < 0.02) continue;
      const c = u.warm || hash(j, 43) < 0.2 ? warm : cool, uw = u.w * sx, uh = u.h * sy;
      st.rect(ux, uy, uw + uh * 2, uh * 3, c, { ...d, r: uh * 1.5, feather: uh * 1.2, add: 1, gain: 0.16 * aw });
      st.rect(ux, uy, uw, uh, c, { ...d, r: Math.min(uw, uh) * 0.4, gain: 1.45 + 0.25 * clamp(k - 1), alpha: (d.alpha ?? 1) * aw });
    }
  }
  return found;
}

/**
 * The light of lit windows seen from outside (live), in the box centred on (x, y), w × h; `k` its strength. No veil
 * in the air round it: the light stays on the box, a little on the face itself and a halo that hugs its edge (a
 * third of a small window wide, never more than about a window's width on a wall). A box the size of a wall (the
 * face of a tower that answers) takes less of it per px, so the wall's own lights still read through it; and where
 * the wall is an art that says where its bays are (a tower of racks, a rack wall: structures.ts's CylData), the light
 * wakes those bays instead (wakeBays): their own lights rise and more of their units come on, in place, and the
 * face between them takes nothing (in a dark air; in a sunlit one the wall takes the soft light, and between the
 * two, while a look darkens, each has its share).
 * `panes` lights windows of the wall's own grid instead, for a scene that knows that grid: [columns, rows] (or the
 * columns alone) of the grid the box covers; a seeded share of its windows come on as `k` rises, about one in four
 * at most, each a small lit pane with a halo its own size, fading in over a spread of `k`; one in four in the
 * light's colour and the rest in the rig's cool slot light. `seed` which panes. A far wall's light keeps its
 * brightness through the haze.
 */
export function drawWindowGlow(st: Stage, R: Rig, x: number, y: number, w: number, h: number, o: DrawOpts & { k?: number; col?: Col; panes?: number | readonly [number, number]; seed?: number } = {}) {
  const k = o.k ?? 1;
  if (!(k > 0)) return;
  const col = o.col ?? R.c.warmLight, { k: _k, col: _c, panes, seed: _s, ...d0 } = o;
  void _k; void _c; void _s;
  const d: DrawOpts = d0, cols = Math.round(typeof panes === 'number' ? panes : panes?.[0] ?? 0);
  if (cols <= 0) {
    // where bays wake, the soft light gives way to them as the air darkens, by the measure their own light rises with
    // (airNight): all of it while the air is sunlit, none in the night, so while a look darkens (a rig mixed toward a
    // night one) the one fades as the other comes and nothing goes out between two frames
    const soft = wakeBays(st, R, x, y, w, h, k, col, d) ? 1 - airNight(st.look) : 1;
    if (!(soft > 0)) return;
    // `ins`: on a wall the light eases in from the box's edge over that much more, so the box shows no edge of its own
    const m0 = Math.min(w, h) * 0.32, m = Math.min(m0, 34), ins = (m0 - m) * 1.3, big = clamp(200 / Math.max(w, h), 0.55, 1);
    st.rect(x, y, w - 2 * ins, h - 2 * ins, col, { ...d, r: m * 0.25 + ins * 0.5, feather: m * 4.4 + 2 * ins, add: 1, gain: 0.1 * k * big * soft, lands: 1 });
    st.rect(x, y, w - 2 * ins, h - 2 * ins, col, { ...d, r: m * 0.25 + ins * 0.5, feather: m * 1.5 + 2 * ins, add: 1, gain: 0.2 * k * big * soft, lands: 1 });
    return;
  }
  const px = w / cols, rows = Math.max(1, Math.round(typeof panes === 'object' ? panes[1] : h / (px * 0.62))), py = h / rows, pw = px * 0.36, ph = Math.max(2, Math.min(py * 0.34, pw * 0.6));
  const seed = o.seed ?? 4, share = Math.min(0.25, 0.14 * k), level = Math.min(1.2, 0.7 + 0.3 * k);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = smootherstep(0, 0.08, share - 0.92 * hash(seed, i, j));
    if (a < 0.01) continue;
    const cx = x - w / 2 + (i + 0.5) * px, cy = y - h / 2 + (j + 0.5) * py, c = hash(seed, i, j, 2) < 0.25 ? col : mixs(R.c.slot, R.c.slotDim, 0.35);
    st.rect(cx, cy, pw, ph, c, { ...d, r: ph * 0.3, feather: ph * 2, add: 1, gain: 0.26 * a * level });
    st.rect(cx, cy, pw, ph, c, { ...d, r: ph * 0.3, gain: GLOW3.window * level, alpha: (d.alpha ?? 1) * a });
  }
}

/** A tapered limb (a branch, a stem) as two simple outlines, its length and its round tip: along the curve from
 * (x0, y0) to (x1, y1) bowed through (qx, qy), `w0` wide at its root and `w1` at the tip. */
function limbParts(x0: number, y0: number, qx: number, qy: number, x1: number, y1: number, w0: number, w1: number): Path2D[] {
  const a: Pt[] = [], b: Pt[] = [], N = 14, p = new Path2D();
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, x = u * u * x0 + 2 * u * t * qx + t * t * x1, y = u * u * y0 + 2 * u * t * qy + t * t * y1;
    const dx = u * (qx - x0) + t * (x1 - qx), dy = u * (qy - y0) + t * (y1 - qy), m = Math.hypot(dx, dy) || 1, hw = lerp(w0, w1, t) / 2;
    // (wound the way an ellipse is, so a limb, a trunk and a knot fill and clip as one shape)
    a.push([x + (dy / m) * hw, y - (dx / m) * hw]); b.push([x - (dy / m) * hw, y + (dx / m) * hw]);
  }
  a.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  for (let i = N; i >= 0; i--) p.lineTo(b[i]![0], b[i]![1]);
  p.closePath();
  return [p, ell(x1, y1, w1 / 2, w1 / 2)];
}
/** A tapered limb, filled in the current colour (see limbParts). */
function limb(c: C2, x0: number, y0: number, qx: number, qy: number, x1: number, y1: number, w0: number, w1: number) {
  for (const p of limbParts(x0, y0, qx, qy, x1, y1, w0, w1)) c.fill(p);
}
/**
 * A foreground tree (the silhouette that motivates a wipe as the camera travels the street; reference 07's tree by
 * day). Its trunk is the height of the frame: a flared foot on x = w/2, straight to above the middle, then leaning
 * a little into a fork of three bending limbs that taper to a third; under the fork two lower limbs leave it, one
 * to each side, and rise into the canopy's underside. The wood is three planes: its shade; a lit plane down the
 * side of the rig's light, one smooth-edged shape whose width swells and thins a little on its way (broad and warm
 * in warm light; at night a quiet step of the bark toward the moon's rim, wide enough to be a plane and never a pale
 * line down the trunk's edge) and thins to nothing under the lower limb of that side; and a thin
 * plane of the sky's light on the far side. The canopy is leaves: sprigs of five to seven broad leaves, closed into
 * a dark core over the trunk and open toward its edge, where thin branches cross the gaps; its underside ends in
 * leaves that hang from the mass (nothing dangles under it). About one leaf in four, on the side of the light, is
 * whole in the lit tone. Near-black at night, a step up toward navy in warm light. Everything stays inside the bake
 * (w × h): no clipped edge.
 */
export function paintWipeTree(c: C2, R: Rig, w: number, h: number, seed = 5) {
  const k = R.c, rnd = mulberry32(seed), cx = w / 2, d = nightOf(R), [lx, ly] = skyLight(R), sx = lx >= 0 ? 1 : -1, ln = rnd() < 0.5 ? -1 : 1;
  const dark = mixs(k.leafNear, k.leafTeal, lerp(0.8, 0.25, d)), litC = mixs(k.leafTealLit, R.hex.key, 0.3 * (1 - d));
  // (the bark is the leaves' dark with the rig's dark wood in it, more of the wood by day; its lit plane is a step
  // of the same bark toward the rig's wood in the key's light, not that wood itself: a stripe of another colour)
  const bark = mixs(dark, k.woodDark, lerp(0.7, 0.3, d)), woodLit = mixs(mixs(bark, mixs(R.hex.rim, R.hex.fill, 0.55), 0.2), mixs(bark, mixs(k.wood, R.hex.key, 0.3), 0.62), 1 - d), hot = mixs(woodLit, R.hex.key, 0.28), bounce = mixs(bark, R.hex.fill, 0.24);
  // the trunk: centre line and half-width down its height, and the fork
  const yf = h * .45;
  const mid = (y: number) => cx + ln * h * (.032 * clamp((.67 - y / h) / .22) ** 2 - .014 * Math.sin(8 * (1 - y / h)));
  const hw = (y: number) => h * (.044 + .009 * ((y / h - .7) * 4) ** 2 + .009 * smootherstep(.87, 1, y / h));
  const tr = new Path2D(), xf = mid(yf);
  tr.moveTo(cx - hw(h), h);
  for (const s of [-1, 1]) for (let i = 0; i <= 52; i++) {
    const y = lerp(yf, h, s < 0 ? 1 - i / 52 : i / 52);
    tr.lineTo(mid(y) + s * hw(y), y);
  }
  tr.closePath();
  const ends: Pt[] = [[cx + ln * w * 0.25, h * 0.2], [cx - ln * w * 0.29, h * 0.25], [cx + ln * w * 0.01, h * 0.12]];
  const W: Path2D[] = [tr, ell(xf, yf, hw(yf), h * 0.058),
    ...limbParts(xf, yf + h * .013, xf + ln * w * 0.04, h * 0.3, ends[0]![0], ends[0]![1], h * 0.078, h * 0.022),
    ...limbParts(xf, yf + h * .012, xf - ln * w * 0.1, h * 0.37, ends[1]![0], ends[1]![1], h * 0.064, h * 0.019),
    ...limbParts(xf, yf + h * 0.02, xf + ln * w * 0.03, h * 0.3, ends[2]![0], ends[2]![1], h * 0.044, h * 0.014)];
  // where the sprigs sit: one over the fork, a ring round it, an open ring at the canopy's edge, and one at the end
  // of each lower limb, in the canopy's underside
  const fit: LeafBox = [2, 2, w - 4, h - 4];
  const ll = Math.min(h * .076, w * .165), ccx = cx + ln * h * 0.03, ccy = h * 0.235, rx = w / 2 - ll * 1.08 - 4, ry = h * 0.21 - ll * 0.75;
  const at = (u: number, v: number): Pt => [clamp(ccx + u * rx, ll * 1.06 + 4, w - ll * 1.06 - 4), Math.max(ll * 1.06 + 4, ccy + v * ry)];
  const sprigs: { x: number; y: number; dir: number; arc: number; ring: number; len: number }[] = [];
  const put = (u: number, v: number, ring: number, dir?: number, arc?: number) => {
    const [x, y] = at(u, v);
    sprigs.push({ x, y, dir: dir ?? Math.atan2(v * ry, u * rx), arc: arc ?? 3.5 + rnd() * 1.05, ring, len: ll * (0.82 + 0.36 * rnd()) });
  };
  for (let i = 0, n = 11, a0 = rnd() * TAU; i < n; i++) { const a = a0 + ((i + (rnd() - 0.5) * 0.5) / n) * TAU, q = 0.8 + 0.2 * rnd(); put(Math.cos(a) * q, Math.sin(a) * q * (Math.sin(a) > 0 ? 0.86 : 1), 2); }
  for (let i = 0, n = 9, a0 = rnd() * TAU; i < n; i++) { const a = a0 + ((i + (rnd() - 0.5) * 0.4) / n) * TAU, q = 0.6 + 0.12 * rnd(); put(Math.cos(a) * q, Math.sin(a) * q, 1); }
  for (let i = 0, n = 4, a0 = rnd() * TAU; i < n; i++) { const a = a0 + (i / n) * TAU; put(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0, a, TAU); }
  const low: Pt[] = [at(-ln * 0.74, 0.96), at(ln * 0.56, 0.92)];
  for (const [i, e] of low.entries()) put((e[0] - ccx) / rx, (e[1] - ccy) / ry, 3, Math.PI / 2 + (i ? ln : -ln) * 0.5, 4.2);
  // the two lower limbs: out of the trunk's side and up to their sprig
  const lowParts = low.flatMap((e, i) => {
    const s = i ? ln : -ln, y0 = h * (i ? 0.545 : 0.61), x0 = mid(y0) + s * hw(y0) * 0.3;
    return limbParts(x0, y0, lerp(x0, e[0], 0.66), y0 - (y0 - e[1]) * 0.26, e[0], e[1], h * (i ? 0.027 : 0.032), h * 0.011);
  });
  const wood = new Path2D();
  for (const p of [...W, ...lowParts]) wood.addPath(p);
  // the core behind the leaves, darkest (it shows only in the gaps), closed over the trunk line
  c.fillStyle = deepen(dark, 0.4);
  c.fill(ell(ccx, ccy, rx * .76, ry * .72));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + rnd(), r = rx * (.22 + .13 * rnd()); c.fill(ell(ccx + Math.cos(a) * rx * .55, ccy + Math.sin(a) * ry * .45, r, Math.min(r * .85, ry * .31))); }
  // thin branches out to the sprigs at the edge, from the nearest limb's end
  // Break up the underside where the fork is seen against the sky.
  for (let i = 0; i < 24; i++) {
    const a = (.04 + i * .039) * Math.PI, r = ll * (.17 + .31 * hash(seed, i, 52));
    const x = ccx + Math.cos(a) * rx * .75, y = ccy + Math.sin(a) * ry * .66;
    c.fill(ell(x, y, r * .77, r, Math.cos(a)));
  }
  c.fillStyle = bark;
  for (const s of sprigs) if (s.ring === 2) {
    const e = ends.reduce((p, q) => (Math.hypot(q[0] - s.x, q[1] - s.y) < Math.hypot(p[0] - s.x, p[1] - s.y) ? q : p));
    limb(c, e[0], e[1], (e[0] + s.x) / 2 + (rnd() - 0.5) * ll * 0.5, (e[1] + s.y) / 2 - ll * 0.3, s.x, s.y, h * 0.012, h * 0.004);
  }
  // the wood and its planes: each a band down one edge of the trunk, from where the canopy's shadow lets go of it
  // to the foot (`wid`: its width at a height)
  c.fill(wood);
  const tw = h * 0.094, lw = tw * lerp(0.4, 0.3, d), ph = rnd() * TAU, y1 = h * 0.5;
  // (a plane grows out of nothing under the lower limb of its side, which passes in front of the trunk there)
  const out = (y: number, s: number) => smootherstep(0, 1, clamp((y - h * ((s === ln ? 0.545 : 0.61) + 0.025)) / (h * 0.16)));
  const band = (s: number, wid: (y: number) => number) => {
    const q = new Path2D(), N = 36;
    for (let i = 0; i <= N; i++) { const y = lerp(y1, h, i / N), x = mid(y) + s * (hw(y) + 2); if (i) q.lineTo(x, y); else q.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const y = lerp(y1, h, i / N); q.lineTo(mid(y) + s * (hw(y) - wid(y)), y); }
    q.closePath();
    return q;
  };
  const litW = (y: number) => lw * (0.82 + 0.14 * Math.sin((y / h) * 10 + ph) + 0.5 * Math.pow(clamp((y - h * 0.84) / (h * 0.16)), 2)) * out(y, sx);
  c.save(); c.clip(tr); keepAlpha(c);
  c.fillStyle = css(bounce, .38); c.fill(band(-sx, (y) => tw * (.081 + .043 * Math.cos(y / h * 29)) * out(y, -sx)));
  c.fillStyle = woodLit; c.fill(band(sx, litW));
  if (d < 0.9) { c.fillStyle = css(hot, 1 - d); c.fill(band(sx, (y) => litW(y) * 0.3)); }
  c.restore();
  // (the lower limbs pass in front of the trunk's planes; the canopy's shade lies on the limbs and the top of the trunk)
  c.fillStyle = bark;
  for (const p of lowParts) c.fill(p);
  c.save(); c.clip(wood); keepAlpha(c);
  for (const [i, p] of low.entries()) {
    const dir = i ? ln : -ln;
    const x = mid(yf) + dir * hw(yf) * .65;
    c.fillStyle = css(dir === sx ? woodLit : bounce, dir === sx ? .5 : .35);
    c.fill(polyPath([p, [lerp(x, p[0], .6) + dir * ll * .16, h * .475],
      [x, h * .578], [lerp(x, p[0], .56), h * .474]]));
  }
  // Long facets along the turn of the trunk. A break in the canopy picks
  // out a few planes, leaving the underside of the fork cool.
  const grain = mulberry32(seed + 713);
  for (let i = 0; i < 28; i++) {
    const y = h * (.39 + .62 * grain()), v = grain() * 1.93 - .94;
    const x = mid(y) + v * hw(y), r = tw * (.018 + .13 * grain()), dy = tw * (.53 + 1.63 * grain());
    const bend = mid(y + dy) - mid(y) + tw * (grain() - .5) * .25;
    const warm = grain() > .33 && v * sx > -.1;
    c.fillStyle = css(warm ? woodLit : dark, (.09 + grain() * .39) * (1 - .5 * d));
    c.fill(polyPath([[x, y], [x + r, y - dy * .16], [x + r + bend * .36, y + dy * .55], [x + bend, y + dy], [x - r, y + dy * .24]]));
  }
  c.fillStyle = lgrad(c, 0, h * 0.3, 0, h * 0.56, [[0, css(deepen(bark, 0.25), 0.85)], [1, css(bark, 0)]]); c.fillRect(0, 0, w, h * 0.56);
  c.restore();
  // the leaves: the edge of the canopy first and a step lighter (it is the farther), the core over it
  // (at night a leaf's lit edge is little over its lit plane: where other leaves cover the rest of the leaf, what
  // shows is a sliver of a lit leaf between them and never a pale arc of its own)
  const tones = (col: string, lk: number): ClumpTones => {
    const lit = mixs(col, litC, lerp(0.7, 0.48, d) * lk);
    return { fill: col, base: col, deep: deepen(col, 0.42), mid: mixs(col, litC, 0.22), lit, rim: mixs(mixs(litC, R.hex.key, 0.3 * (1 - 0.8 * d)), lit, 0.6 * d) };
  };
  const far = tones(mixs(dark, k.leafMid, 0.3), 0.85), nearT = tones(dark, 1);
  // Cover the forks with short twigs at different heights.
  for (const [i, e] of low.entries()) {
    const sign = i ? 1 : -1;
    put((e[0] - ccx + sign * ll * .34) / rx, (e[1] - ccy - ll * .18) / ry, 3, 1.5 - sign, 2.8);
    put((e[0] - ccx - sign * ll * .26) / rx, (e[1] - ccy - ll * .34) / ry, 3, 1.5 + sign, 3);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    put(Math.cos(a) * .65, Math.sin(a) * .69, 1, a, 3.6);
  }
  for (const ring of [2, 3, 1, 0]) for (const s of sprigs) if (s.ring === ring) {
    // the light reaches the sprigs on the canopy's side toward it and on its top; little of it under the canopy
    const u = (s.x - ccx) / rx, v = (s.y - ccy) / ry, face = clamp(0.2 + 0.85 * (u * lx + v * ly)) * (ring === 3 ? 0.4 : 1) * lerp(1, 0.7, d);
    // Split into short, overlapping shoots along a stem. Leaves near
    // the tip trail off to one side, the longer ones hang under the twig.
    const T = ring === 2 ? far : nearT, a = s.dir + .64 * (rnd() - .5);
    const dx = Math.cos(a) * s.len, dy = Math.sin(a) * s.len;
    c.fillStyle = T.deep;
    limb(c, s.x - .44 * dx, s.y - .44 * dy, s.x, s.y, s.x + .63 * dx, s.y + .63 * dy, .072 * ll, .016 * ll);
    const n = (ring === 3 ? 11 : 8) + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      const u = rnd() * .78 - .26, sign = j % 2 ? -1 : 1;
      const dir = a + sign * (.14 + s.arc * .27 * rnd());
      const len = s.len * (.42 + .45 * rnd() - .32 * Math.max(0, u));
      const rot = dir + Math.PI / 2 + .38 * Math.cos(dir);
      const px = s.x + u * dx, py = s.y + u * dy;
      const reach = Math.cos(dir) * lx + Math.sin(dir) * ly;
      const exposure = clamp(face * (.75 + .41 * reach) + .24 * rnd());
      const lit = rnd() > .26 && exposure > .38;
      const col = mixs(T.deep, lit ? T.mid : T.base, .39 + .58 * rnd());
      paintLeaf(c, px, py, len, len * (.19 + .15 * rnd()), rot, col,
        { fit, bow: (rnd() - .5) * 1.19, tip: .08, lit: lit ? T.lit : T.mid, light: [lx, ly],
          litA: lit ? exposure : .56 * exposure, edge: lit && exposure > .57 ? T.rim : undefined, edgeW: .09 });
    }
  }
}

/** Bake helper: an art whose origin (0, 0) is placed at (ox, oy) of a w × h canvas. */
export function bakeAt<T = unknown>(w: number, h: number, ox: number, oy: number, paint: (c: C2) => T, o: { res?: number; rim?: number; pad?: number; defocus?: number } = {}): Art {
  return bake(w, h, paint, { origin: [ox, oy], res: o.res, rim: o.rim ?? 0, pad: o.pad ?? 4, defocus: o.defocus });
}
export { lin };

// The rock faces and treeline use the same vertices as the ridge.
// Independent random streams keep the planting in place on a relight.
interface Ridge {
  path: Pt[];
  mountain: Path2D;
  h: number;
  forest: number;
  rock: number;
  seed: number;
  base: string;
  lit: string;
  sun: number;
}
function cliffFaces(c: C2, k: Rig['c'], { path, mountain, h, forest, rock, seed, base, lit, sun }: Ridge) {
  const rnd = mulberry32(seed + 669);
  c.globalAlpha *= rock;
  const dark = deepen(mixs(base, k.leafNear, 0.33), 0.55);
  let i = 0;
  // Successive planes share this broken edge down to the valley.
  const tail = ([x, y]: Pt): [Pt, Pt, Pt] => {
    const lean = (x < sun ? 1 : -1) * (0.11 + 0.296 * rnd());
    const d = h - y,
      f = 0.21 + 0.42 * rnd();
    return [
      [x + d * lean * f, y + f * d],
      [x + d * lean * (f + 0.18), y + (f + 0.071) * d],
      [x + lean * d, h],
    ];
  };
  let prev = tail(path[0]!);
  while (i < path.length - 1) {
    const [x, y] = path[i]!,
      span = Math.min(0.216 * h, forest) * (0.38 + 1.31 * rnd());
    let j = i + 1;
    while (j < path.length - 1 && Math.hypot(path[j]![0] - x, path[j]![1] - y) < span) j++;
    const [u, v] = path[j]!,
      side = x < sun ? 1 : -1,
      dz = h - y,
      dx = u - x;
    const light = rnd() < 0.22 || (v - y) * side > dx * 0.13;
    const foot = tail(path[j]!);
    const back = [prev[2], prev[1], prev[0]];
    c.fillStyle = css(light ? lit : dark, 0.19 + 0.32 * rnd());
    c.fill(polyPath([...path.slice(i, j + 1), ...foot, ...back]));
    const reach = 0.396 + 0.604 * rnd(),
      a = rnd() * 0.38 + 0.067;
    c.fillStyle = css(dark, 0.17 + 0.45 * rnd());
    c.fill(
      polyPath([[x, y], [x + a * dx, y + (v - y) * a], [x + a * dx + 0.124 * side * dz * reach, y + dz * reach], ...back])
    );
    c.fillStyle = css(lit, 0.063 + 0.23 * rnd());
    c.fill(
      polyPath([
        [u, v],
        [u - dx * 0.2, v],
        [u + side * dz * 0.034, v + dz * 0.132],
        [u + side * dz * 0.087 + dx * 0.012, v + dz * 0.334],
        foot[0],
      ])
    );
    // Small breaks follow the same lean as their face.
    const at = (z: number, s: number): Pt => {
      const y0 = lerp(y, v, z),
        footX = lerp(prev[2][0], foot[2][0], z);
      return [lerp(lerp(x, u, z), footX, s), lerp(y0, h, s)];
    };
    for (let chip = 0; chip < 7; chip++) {
      const t = rnd() * 0.684 + 0.081,
        offset = rnd() * 0.77 + 0.09,
        width = 0.062 + rnd() * 0.172;
      const a = offset,
        b = a + width,
        z = t + rnd() * 0.138 + 0.029;
      c.fillStyle = css(rnd() < 0.43 ? lit : dark, 0.106 + 0.22 * rnd());
      c.fill(polyPath([at(a, t), at(b, t + 0.012), at(b + 0.043, z - 0.012), at(a + 0.126, z), at(a + 0.036, t + 0.047)]));
    }
    prev = foot;
    i = j;
  }
  c.fillStyle = lgrad(c, 0, 0.238 * h, 0, h, [
    [0, css(lit, 0)],
    [0.73, css(lit, 0.26)],
    [1, css(mixs(lit, k.haze, 0.42), 0.706)],
  ]);
  c.fill(mountain);
}

function ridgeTrees(c: C2, k: Rig['c'], { path, mountain, h, forest, rock, seed, base, lit, sun }: Ridge) {
  const rnd = mulberry32(seed + 213);
  const shade = deepen(mixs(base, k.leafNear, 0.26), rock * 0.35);
  c.save();
  c.clip(mountain);
  c.fillStyle = lgrad(c, 0, 0, 0, h, [
    [0, css(shade, 0.77 - 0.71 * rock)],
    [0.72, css(shade, 0.45 - 0.44 * rock)],
    [1, css(shade, 0)],
  ]);
  c.fill(mountain);
  if (rock) {
    const lower = path.map(([x, y]): Pt => [x, y + Math.min(h * 0.1, forest) * (0.12 + 0.41 * rnd())]);
    c.fillStyle = css(shade, 0.63 * rock);
    c.fill(polyPath([...path, ...lower.reverse()]));
  }
  c.restore();
  const inks = [css(shade, 0.992), css(shade, 0.34), css(shade, 0.18)];
  const light = css(lit, 0.33);
  // Space trees along the skyline, independent of its subdivisions.
  // Each trunk meets this segment. The lower rows take root below
  // it even at the edge of a nearly vertical drop.
  const growth = mulberry32(seed + 803);
  const lip = css(shade, 0.88 * rock),
    green = css(mixs(lit, k.leafWarm, 0.48), 0.77 * rock);
  const rows = Math.floor(4 * (1 - rock));
  let at = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1]!,
      [u, v] = path[i]!;
    if (u <= x || Math.min(y, v) >= h - 0.1) continue;
    const steepness = (v - y) / (u - x);
    const slope = rock ? smootherstep(0.444, 1.28, Math.abs(steepness)) : 0;
    const groundAt = (t: number) => lerp(y, v, (t - x) / (u - x));
    for (at = Math.max(x, at); at < u; ) {
      const j = at,
        ground = groundAt(j);
      at += Math.max(1.44, forest * (0.079 + 0.106 * rnd()) * (1 + 0.76 * rock));
      const cover = rock ? 0.74 + 0.26 * Math.cos((12 * j) / forest + 1.4 * Math.cos(j / forest)) : 1;
      const height =
        forest *
        (0.22 + 0.78 * rnd()) *
        lerp(1, cover * clamp(1 - slope * 1.12), rock) *
        smootherstep(h, h - forest * 1.8, ground);
      const foot = Math.min(h, ground + height * (0.21 + 0.47 * rnd()) * (1 - 0.758 * rock));
      const ht = Math.min(foot - 2, height);
      if (ht < 1 + rock * 5 || ground >= h - 0.1) continue;
      const side = sun > j ? 1 : -1;
      let tree: Path2D;
      if (ht < 39) {
        tree = new Path2D();
        pineMark(tree, j, foot, ht, ht * 0.4, 1);
      } else tree = pinePath(rnd, j, foot, ht, ht * 0.45, 0, side).p;
      c.fillStyle = inks[0]!;
      c.fill(tree);
      // A small irregular ledge ties the roots to the rock.
      // On a steep face it dwindles with the tree.
      if (rock && ht > 4) {
        const lipW = ht * (0.247 + growth() * 0.219);
        const tilt = clamp(steepness, -0.73, 0.73);
        const edge = (x: number, u: number): Pt => [j + lipW * x, foot + lipW * (u + tilt * x)];
        c.fillStyle = lip;
        c.fill(
          polyPath([
            edge(-1, 0.022),
            edge(-0.44, -0.26),
            edge(0.52, -0.112),
            edge(0.91, 0),
            edge(1, 0.094),
            edge(0.36, 0.285),
            edge(0.15, 0.47),
            edge(-0.41, 0.237),
          ])
        );
        for (let idx = 0; idx < 8; idx++) {
          const [bx, by] = edge(0.192 * idx - 0.754, -0.079),
            a = lipW * (0.13 + 0.23 * growth());
          c.fill(ell(bx, by, a, a * 0.74));
          if (growth() < 0.49) {
            c.fillStyle = green;
            c.fill(ell(bx + side * a * 0.255, by - a * 0.408, 0.39 * a, 0.216 * a));
            c.fillStyle = lip;
          }
        }
      }
      if ((v - y) * side > 0 && ht > forest * 0.57) {
        c.save();
        c.clip(tree);
        c.fillStyle = light;
        c.fill(
          polyPath([
            [j, foot - ht],
            [j + ht * 0.17 * side, foot - ht * 0.3],
            [j, foot - ht * 0.56],
          ])
        );
        c.restore();
      }
      for (let z = 1; z <= rows; z++) {
        const q = clamp(j + ht * (rnd() - 0.5) * 0.47, x, u);
        const d = 0.112 * z + 0.17 * rnd();
        const baseY = lerp(Math.max(foot, groundAt(q)), h, d);
        if (baseY >= h) continue;
        tree = new Path2D();
        pineMark(tree, q, baseY, ht, ht * 0.42, 1);
        c.fillStyle = inks[d > 0.38 ? 2 : 1]!;
        c.fill(tree);
      }
    }
  }
}

/** A side view of solid ground, from left to right, y down. For the
 * skyline in paintRidge, a custom ledge, or several props on one shelf.
 * Keep points in drawing coordinates. A vertical step needs two spans. */
export class GroundLine {
  private readonly edge: readonly Pt[];

  constructor(points: readonly (readonly [number, number])[]) {
    if (points.length < 2) throw Error('Give at least two points along the ground');
    this.edge = points.map(([x, y], i): Pt => {
      if (!Number.isFinite(x) || !Number.isFinite(y) || (i > 0 && x <= points[i - 1]![0]))
        throw Error('Draw a continuous ground line with increasing x');
      return [x, y];
    });
  }

  private segment(x: number) {
    const p = this.edge;
    let i = 0, j = p.length - 1;
    if (!(x >= p[i]![0] && x <= p[j]![0])) throw Error('Keep the whole base on the ground line');
    while (i + 1 < j) {
      const mid = (i + j) >>> 1;
      if (p[mid]![0] <= x) i = mid;
      else j = mid;
    }
    return i;
  }

  private height(x: number, i: number) {
    const [a, y] = this.edge[i]!, [b, v] = this.edge[i + 1]!;
    return lerp(y, v, (x - a) / (b - a));
  }

  /** First contact under a point or a rigid horizontal base. Check
   * every intervening peak, including one away from the centre. */
  y(x: number, width = 0) {
    if (width === 0) return this.height(x, this.segment(x));
    if (!(width > 0)) throw Error('Give a positive base width');
    const l = x - width / 2, r = x + width / 2, i = this.segment(l), j = this.segment(r);
    let y = Math.min(this.height(l, i), this.height(r, j));
    for (let k = i + 1; k <= j; k++) y = Math.min(y, this.edge[k]![1]);
    return y;
  }

  /** At setup, fill up to a level bearing and return its top.
   * Follow the ground between the corners, even in a hollow. */
  footing(c: C2, x: number, width: number, fill: string | CanvasGradient, lip = 1) {
    if (!(width > 0 && lip >= 0 && Number.isFinite(lip))) throw Error('Give the footing a width and a nonnegative lip');
    const l = x - width / 2, r = x + width / 2, top = this.y(x, width) - lip;
    const p = new Path2D(), a = this.y(l), b = this.y(r);
    let bottom = Math.max(a, b);
    p.moveTo(l, a);
    for (let i = this.segment(l) + 1; i < this.edge.length; i++) {
      const [u, v] = this.edge[i]!;
      if (u >= r) break;
      p.lineTo(u, v);
      bottom = Math.max(bottom, v);
    }
    p.lineTo(r, b);
    // Two antialiased edges drawn separately leave up to a quarter
    // of the sky showing through. Cover the join by one texel on
    // either side, clipped to the sides and the exact bearing.
    c.save();
    const m = c.getTransform();
    const row = Math.hypot(m.a, m.b), col = Math.hypot(m.c, m.d);
    const area = Math.abs(m.a * m.d - m.b * m.c);
    if (area > 0) {
      // Frobenius norm of the inverse drawing transform.
      const guard = 1.1 * Math.hypot(row, col) / area;
      const clip = new Path2D();
      clip.rect(l, top, width, bottom - top + 2 * guard);
      c.save();
      c.clip(clip);
      c.strokeStyle = fill;
      c.lineJoin = 'round';
      c.lineWidth = 2 * guard;
      c.stroke(p);
      c.restore();
    }
    p.lineTo(r, top);
    p.lineTo(l, top);
    p.closePath();
    c.fillStyle = fill;
    c.fill(p);
    c.restore();
    return top;
  }
}

/** A single mountain plane. The two sides of a summit share the same broken
 * ridgeline, with the lit face falling away on the side toward the sun. Pass
 * normalized [x,y] knots (including both ends) to leave a valley for the sun. */
export function paintRidge(c: C2, w: number, h: number, R: Rig, o: {
  seed?: number; knots?: Pt[]; base?: string; lit?: string; sun?: number; forest?: number;
  /** 0 to 1. Broken facets on rock, ice or snow. With a forest this opens cliffs below the trees. */
  rugged?: number;
  /** Place custom drawings on the broken skyline, before the trees. */
  crest?: (c: C2, ground: GroundLine) => void;
} = {}) {
  const k = R.c, rnd = mulberry32(o.seed ?? 11);
  const base = o.base ?? k.hill, lit = o.lit ?? k.hillLit;
  const path: Pt[] = [], knots = o.knots ?? [[0,.48],[.12,.32],[.18,.45],[.33,.1],[.42,.42],[.47,.35],[.61,.69],[.68,.53],[.81,.83],[1,.54]];
  if (knots.length < 2 || !(w > 0 && h > 0)) return;
  const split = (a: Pt, b: Pt, n: number) => {
    if (!n || b[0] - a[0] < 1) { path.push(a); return; }
    const x = lerp(a[0], b[0], .35 + rnd() * .3);
    const offset = (rnd() - .5) * (b[0] - a[0]) * (n < 4 ? .41 : .24);
    // Keep the broken edge between the bounds when its two
    // guides are inside. Otherwise a long near-horizontal crest
    // could hit the top of the canvas and turn into a straight cut.
    const mark = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
    const room = Math.max(.001, offset < 0 ? mark - 2 : h - mark);
    const extra = Math.max(0, Math.abs(offset) - room * .46);
    const rise = offset - Math.sign(offset) * extra * extra / (extra + room * .54);
    const y = Math.min(a[1], b[1]) >= h ? h : mark + rise;
    const m: Pt = [x, y];
    split(a, m, n - 1); split(m, b, n - 1);
  };
  const px = ([x, y]: Pt): Pt => [x * w, y * h];
  for (let i = 1; i < knots.length; i++) split(px(knots[i - 1]!), px(knots[i]!), 5);
  path.push(px(knots[knots.length - 1]!));
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const mountain = polyPath([...path, [w, h], [0, h]]);
  c.fillStyle = lgrad(c, 0, 0, 0, h, [[0, mixs(base, k.skyTop, .18)], [.46, base], [.83, mixs(base, k.leafMid, .29)], [1, mixs(base, k.haze, .42)]]);
  c.fill(mountain);
  c.save(); c.clip(mountain);
  // The large sun-facing planes give each peak a direction. Smaller ridges
  // below them break up the edge and fade into the same colour at the foot.
  for (let i = 1; i < knots.length - 1; i++) {
    const [x, y] = px(knots[i]!);
    if (y >= h * Math.min(knots[i - 1]![1], knots[i + 1]![1])) continue;
    const side = (o.sun ?? .8) * w > x ? 1 : -1;
    const d = h - y, shoulder = px(knots[i + side]!);
    const q = polyPath([[x, y - 4], [shoulder[0], y - 4], [shoulder[0], shoulder[1] - 3], [shoulder[0] + side * d * .36, h], [x - side * d * .22, h],
      [x + side * d * .18, y + d * .61], [x + side * d * .13, y + d * .35], [x + side * d * .17, y + d * .28]]);
    c.fillStyle = lgrad(c, x, y, x, h, [[0, css(lit,.32)], [.76, css(lit,0)]]);
    c.fill(q);
  }
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1]!, [u, v] = path[i]!, side = (o.sun ?? .8) * w > x ? 1 : -1;
    if ((v - y) * side <= 0) continue;
    const d = (h - y) * (.029 + .32 * rnd());
    const drift = .12 + .68 * rnd();
    c.fillStyle = lgrad(c, x, y, x, y + d, [[0, css(lit, .088 + .37 * rnd())], [1, css(lit, 0)]]);
    c.fill(polyPath([[x, y - 1], [u, v - 1], [u + side * d * drift * .43, v + d * .42], [x + d * side * drift, y + d], [x + d * side * drift * .29, y + d * .4]]));
  }
  const rock = clamp(o.rugged ?? 0), forest = o.forest ?? 0;
  const ridge = { path, mountain, h, forest, rock, seed: o.seed ?? 11, base, lit, sun: (o.sun ?? .8) * w };
  if (rock && forest > 0) cliffFaces(c, k, ridge);
  else if (rock) {
    // Carry each crest down in broken planes. The short highlights
    // and the longer gullies share their fall and the same skyline.
    c.globalAlpha *= rock;
    const dark = mixs(base,k.leafNear,.54);
    for (let i = 1; i < path.length; i++) {
      const [x,y] = path[i-1]!, [u,v] = path[i]!;
      const side = (o.sun ?? .8) * w > x ? 1 : -1;
      const sun = (path[Math.min(i+2,path.length-1)]![1]-path[Math.max(0,i-2)]![1])*side > 0;
      const d = Math.max(0, h-y);
      if (!d) continue;
      const width = (.02 + rnd()*.083) * d;
      const edge = side * (.19 + rnd()*.612) * d;
      const tone = sun ? lit : dark;
      const a:Pt = [x,y-3], b:Pt = [u+width*side,v-4];
      const f:Pt = [x+.71*edge, y+.646*d];
      c.fillStyle = lgrad(c, x,y,x,y+d,[[0,css(tone,.27+.312*rnd())],[.72,css(tone,.113)],[1,css(tone,0)]]);
      c.fill(polyPath([a,b,[u+.37*edge+side*width,v+.29*d],[u+.43*edge,v+.37*d],
        [x+edge+width*side,y+.88*d], f,[x+.36*edge-width*side,y+.37*d],[x+.42*edge,y+.34*d]]));
      const t = .027+.747*rnd(), l = d*(.018+.111*rnd());
      const px = x + edge*(t+.12*rnd()), py = y + d*t;
      c.fillStyle = css(rnd() < (sun ? .285 : .70) ? lit : dark, .16+.53*rnd());
      c.fill(polyPath([[px,py],[px+l*side*.52,py+l*.33],[px+l*side*.672,py+l],[px-.62*l*side,py+.73*l]]));
    }
    c.fillStyle = lgrad(c,0,.51*h,0,h,[[0,css(lit,0)],[1,css(lit,.62)]]);
    c.fill(mountain);
  }
  c.restore();
  if (o.crest) {
    c.save();
    o.crest(c, new GroundLine(path));
    c.restore();
  }
  if (forest > 0) ridgeTrees(c, k, ridge);
  c.restore();
}

/** Lake in a w by h box. sun is the fraction across the horizon under the
 * light, or null for open shade. The distance between ripples grows toward us. */
export function paintLake(c: C2, w: number, h: number, R: Rig, o: { seed?: number; sun?: number | null; base?: string; lit?: string; glare?:number } = {}) {
  const k = R.c, rnd = mulberry32(o.seed ?? 24), base = o.base ?? k.water, lit = o.lit ?? k.waterLit;
  const sun = (o.sun ?? .8) * w, shine = o.sun !== null, glare=clamp(o.glare??1);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, h, [[0, mixs(base, k.skyLow, .36)], [.12, mixs(base,k.hill,.43)], [.26, mixs(base,k.leafMid,.12)], [.58, base], [1, mixs(base, k.leafMid, .58)]]);
  c.fillRect(0, 0, w, h);
  if (shine) {
    c.save(); c.globalAlpha *= glare; c.translate(sun, 0); c.scale(1, 4.7 * h / w);
    c.fillStyle = rgrad(c, 0, 0, w * .38, [[0, lit], [.13, css(lit, .68)], [.58, css(k.skyMid, .38)], [1, css(lit, 0)]]);
    c.fillRect(-w, 0, 2 * w, w); c.restore();
    // Broad calmer reaches pick up the sky between patches of short waves.
    for (let i=1; i<8; i++) {
      const v=(i/9)**1.62;
      const b=(.009 + v*.013)*h, u=w*(.07+rnd()*.73);
      c.fillStyle=lgrad(c,u-b*17,0,u+b*16,0,[[0,css(lit,0)],[.58,css(lit,.091*glare)],[1,css(lit,0)]]);
      c.fill(ell(u,h*v,.69*w,b));
    }
    // Break the edge of the path into rows of ripples, thinner near the horizon.
    for (let i = 0; i < 200; i++) {
      const t = i / 200, x = sun + (rnd() - .5) * (.019 + t * .06) * w;
      const dx = (.019 + t * .043) * w * (.42 + rnd());
      c.fillStyle = css(k.lampLight, glare * (1 - t) ** 1.65 * (.09 + rnd() * .16));
      c.fill(ell(x, h * t, dx, h * .006));
    }
  }
  for (let i = 0; i < 850; i++) {
    const t = rnd() ** 1.55, bright = shine && i % 3 === 0;
    const x = bright ? sun + (rnd() + rnd() - 1) * w * (.039 + .105 * t) : rnd() * w;
    c.fillStyle = bright ? css(k.lampLight, (.14 + rnd() * .48) * (1 - t) * glare) : css(i % 2 ? k.skyLow : k.hill, rnd() * .27);
    c.fill(ell(x, t * h, (.002 + rnd() ** 2 * .04) * w * (.6 + t), (.0008 + .003 * t) * h));
  }
  c.restore();
}

/** A rounded patch of deciduous leaves, its foot at the origin (07, 08).
 * The sun touches only the outer clusters, even in a large tree. */
export function paintCrown(c: C2, R: Rig, radius: number, o: {
  seed?: number; base?: string; lit?: string; light?: Pt;
} = {}) {
  if (!(radius > 0)) return;
  const rnd = mulberry32(o.seed ?? 29), [lx, ly] = skyLight(R, o.light);
  const base = o.base ?? R.c.plant, lit = o.lit ?? R.c.plantLit;
  const shade = mixs(base, R.c.leafNear, .39), mid = mixs(base, lit, .26);
  // Draw each cluster once. Its little leaf tips are part of the
  // silhouette at every light angle. Batch patches of the same tone.
  const shadow = new Path2D(), body = new Path2D(), warm = new Path2D(), tips = new Path2D();
  const tuft = (p: Path2D, x: number, y: number, w: number, h: number) => {
    p.moveTo(x + w, y); p.ellipse(x, y, w, h, 0, 0, TAU);
  };
  tuft(shadow, 0, -.323, .752, .298);
  for (let j = 0; j < 8; j++) {
    const x = j / 5.2 - .664, s = .119 + .133 * rnd(), y = -.14 - .139 * rnd();
    tuft(shadow, x, y, s * 1.13, Math.min(-y, s));
    leafToward(body, x, y, -Math.PI * .42 + .67 * rnd(), s * 1.47, s * .49, .86);
  }
  const count = radius < 40 ? 3 : radius < 102 ? 4 : 6;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * ((i + .76 * rnd()) / 11.71 - 1);
    const d = i % 3 ? .72 : .38;
    const x = d * Math.cos(a), y = -.29 + .8 * d * Math.sin(a);
    const r = .211 + .138 * rnd(), face = lx * x + ly * (y + .46) + .24 * rnd();
    const s = Math.sin(a), t = Math.cos(a);
    tuft(shadow, x, y, .837 * r, .819 * r);
    tuft(body, x + t * .096 * r, y + s * .053 * r, .701 * r, .667 * r);
    for (let j = 0; j < count; j++) {
      const u = (j + .5 + .35 * (rnd() - .5)) / count - .5;
      const theta = a + u * 3.51, sx = Math.cos(theta), sy = Math.sin(theta);
      const l = (.437 + .286 * rnd()) * r, w = l * (.294 + .194 * rnd());
      const h = face + .61 * (lx * sx + ly * sy) + .82 * rnd() - .25;
      const p = h > 1.452 ? tips : h > .71 ? warm : h > .21 ? body : shadow;
      const px = x + sx * r * .36, py = y + sy * r * .326;
      leafToward(shadow, px, py, theta, l, w, .89, u * 1.8);
      if (p !== shadow) leafToward(p, px, py, theta, l, w, .89, u * 1.8);
    }
  }
  c.save(); c.scale(radius, radius);
  c.fillStyle = shade; c.fill(shadow); keepAlpha(c);
  c.fillStyle = base; c.fill(body);
  c.fillStyle = mid; c.fill(warm);
  c.fillStyle = mixs(mid, lit, .81); c.fill(tips);
  c.restore();
}

/** Paint from the centre of a waterline, in the w by h box ABOVE
 * it. Draw once. Reflect the same silhouette and colour below it,
 * broken by wider ripples away from the shore. For a boat, pier
 * or shore moving in one piece. Use Stage.reflect for live action. */
export function paintWaterline<T>(
  c: C2,
  w: number,
  h: number,
  draw: (c: C2) => T,
  o: {
    seed?: number;
    alpha?: number;
    stretch?: number;
    ripple?: number;
    /** Distance of the mirror line above the nearest edge, e.g. the
     * vertical radius of a round platform. The lip hides its own reflection. */
    inset?: number;
  } = {}
): T {
  const k = clamp(o.alpha ?? 0.61),
    depth = h * (o.stretch ?? 0.79),
    drift = o.ripple ?? 1,
    inset = clamp(o.inset ?? 0, 0, h);
  if (!(w > 0 && h > 0) || !Number.isFinite(w + h + depth + k + drift + inset) || depth < 0)
    throw Error('Give the waterline a finite box and a nonnegative stretch');
  const src = document.createElement('canvas'),
    m = c.getTransform();
  const scale = Math.min(Math.max(0.5, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), 3072 / w, 1536 / h);
  src.width = Math.ceil(w * scale);
  src.height = Math.ceil(h * scale);
  const ink = src.getContext('2d', { willReadFrequently: true })!;
  ink.translate(src.width / 2, src.height);
  ink.scale(src.width / w, src.height / h);
  const value = draw(ink);
  if (k > 0 && depth > 0) {
    const rnd = mulberry32(o.seed ?? 46);
    c.save();
    c.translate(0, -inset * (1 + depth / h));
    c.scale(1, -1);
    ripples(c, src, w, depth, rnd, rnd() * TAU, k, drift);
    c.restore();
  }
  c.drawImage(src, -w / 2, -h, w, h);
  src.width = src.height = 1;
  return value;
}

// Distort integer rows in a scratch canvas before scaling the whole
// reflection. Compositing separate rows at fractional y leaves seams.
function ripples(
  c: C2,
  cv: HTMLCanvasElement,
  w: number,
  h: number,
  rnd: () => number,
  phase: number,
  alpha?: number,
  drift = 1
) {
  const mask = document.createElement('canvas');
  mask.width = cv.width;
  mask.height = cv.height;
  const wave = mask.getContext('2d', { willReadFrequently: true })!;
  const spread = Math.min(cv.width * 0.042, cv.height * 0.118) * drift;
  for (let j = 0; j < cv.height; j++) {
    const distance = 1 - j / cv.height;
    const swell = Math.sin(j * 0.33 + phase) * 0.22 + Math.sin(j * 0.177) * 0.11;
    // Keep the reflection attached to the rim. Let the ripples
    // widen only once clear of the lip and its contact shadow.
    const f = alpha == null ? distance : distance * clamp((distance - 0.1) * 4);
    const dx = Math.round((swell + 0.52 * (rnd() - 0.5)) * f * spread);
    if (alpha != null) wave.globalAlpha = alpha * (1 - distance) ** 1.49;
    wave.drawImage(cv, 0, j, cv.width, 1, dx, j, cv.width, 1);
  }
  c.drawImage(mask, -w / 2, -h, w, h);
  mask.width = mask.height = 1;
}

/** A pine island, centred on (0, 0) at the waterline. The same firs reflected
 * below it in broken strips, which shorten into the colour of the lake.
 * Set the high shore with `crest` (1 right or −1 left) independently of `light`. */
export function paintIsland(
  c: C2,
  w: number,
  h: number,
  R: Rig,
  o: { seed?: number; base?: string; lit?: string; reflection?: number; light?: Pt; crest?: 1 | -1 } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const seed = o.seed ?? 28,
    k = R.c,
    rnd = mulberry32(seed);
  const base = o.base ?? k.leafMid,
    lit = o.lit ?? k.leafMoon;
  const sun = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1;
  // Moving the key should neither move the cliff nor reseed the trees.
  const crest = o.crest ?? (hash(seed, 42) < .5 ? -1 : 1);
  const skew = (rnd() - 0.5) * 0.201 + crest * 0.278,
    wind = rnd() < 0.5 ? -1 : 1;
  const crown = 0.364 + 0.122 * rnd(),
    phase = rnd() * TAU;
  const ridge = (u: number) => {
    const m = u < skew ? (u + 0.5) / (0.5 + skew) : (0.5 - u) / (0.5 - skew);
    const elevation = Math.max(0, Math.sin(m * Math.PI * 0.5)) ** (crest * (u - skew) > 0 ? 0.51 : 1.16);
    return (
      elevation *
      h *
      (crown + 0.07 * Math.sin(u * 17 + phase) + 0.057 * Math.sin(u * 36 + 0.6) + 0.027 * Math.sin(71 * u + phase))
    );
  };
  const shore = new Path2D();
  shore.moveTo(-w / 2, 0);
  const divisions = clamp(Math.ceil(w / 6), 72, 384);
  for (let i = 0; i <= divisions; i++) {
    const u = i / divisions - 0.5;
    shore.lineTo(w * u, -ridge(u));
  }
  shore.closePath();
  const firs = new Path2D(),
    stand = new Path2D(),
    rims = new Path2D();
  const count = clamp(Math.round((55 * w) / Math.max(67, h)), 92, 763);
  for (let i = 0; i < count; i++) {
    const u = rnd() * 0.982 - 0.491,
      y = ridge(u);
    const ht = Math.min(h, y * 1.67) * (0.084 + 0.213 * rnd() + 0.053 * Math.cos(29 * u + phase));
    const foot = i < count * 0.74 ? -0.917 * y : -0.18 * y;
    const needles = i < count * 0.74 ? firs : stand;
    const tall = Math.max(1, Math.min(ht, h + foot)),
      wide = Math.min(w * 0.064, ht * 0.41);
    pineMark(needles, u * w, foot, tall, wide, wind);
    if (needles === firs && tall > h * 0.13 && sun * (u - skew) > 0) {
      const x = u * w + wind * wide * 0.09;
      rims.addPath(
        polyPath([
          [x, foot - tall],
          [u * w + sun * wide * 0.32, foot - tall * 0.46],
          [x, foot - tall * 0.74],
        ])
      );
    }
  }
  const reflection = o.reflection ?? 0.72;
  const silhouette = reflection > 0 ? new Path2D(shore) : null;
  c.fillStyle = mixs(base, lit, 0.039);
  c.fill(firs);
  c.save(); c.clip(firs);
  keepAlpha(c);
  c.fillStyle = mixs(base, lit, 0.43);
  c.fill(rims); c.restore();
  c.fillStyle = lgrad(c, 0, -h * 0.45, 0, 0, [
    [0, base],
    [1, mixs(base, k.leafNear, 0.35)],
  ]);
  c.fill(shore);
  c.fillStyle = mixs(base, k.leafNear, 0.32);
  c.fill(stand);
  const forest = mulberry32(seed * 117 + 29);
  const span = Math.min(0.04 + 0.061 * forest(), (0.39 * h) / w),
    cliff = crest * (0.489 - span - 0.016 * forest());
  c.save();
  c.clip(shore); keepAlpha(c);
  // The exposed face is continuous, with a single lighter shelf.
  for (let u = cliff - span; u < cliff + span; ) {
    const step = span * (0.145 + 0.34 * forest()),
      x = u * w,
      dx = step * w;
    const y = -ridge(u) * (0.73 + 0.25 * forest()),
      pitch = y * crest * 0.34;
    const top = lerp(x, x + dx, 0.32 + 0.36 * forest());
    c.fillStyle = mixs(base, k.hill, forest() * 0.4);
    c.fill(
      polyPath([
        [x, y * 0.78],
        [top, y],
        [x + dx, y * 0.62],
        [x + dx - pitch, 2],
        [x - pitch, 2],
      ])
    );
    const lip = sun < 0 ? x : x + dx,
      side = (u + step * 0.5 - cliff) * sun;
    c.fillStyle = mixs(base, lit, (0.021 + 0.067 * forest()) * (side < 0 ? 0.52 : 1));
    c.fill(
      polyPath([
        [top, y],
        [lip, y * (sun < 0 ? 0.78 : 0.62)],
        [lip - pitch, 2],
        [top - pitch * 0.91, 2],
      ])
    );
    if (side >= 0.43 * span) {
      const ey = y * (sun < 0 ? 0.78 : 0.62),
        inset = dx * sun * 0.093;
      c.fillStyle = mixs(base, lit, 0.31 + 0.68 * (side / span));
      c.fill(
        polyPath([
          [top, y],
          [lip, ey],
          [lip - pitch, 2],
          [lip - pitch * 0.53 - inset, ey * 0.25],
          [lip - inset, ey * 0.91],
        ])
      );
    }
    u += step * 0.91;
  }
  c.restore();
  // Let the light pick out the tops of small groups of leaves.
  // A pair of equally bright dots on every crown reads as a pattern.
  // Keep some tall firs clear of the ridge. The others grow through
  // the deciduous cover in shorter, darker tiers.
  const growth = new Path2D(
    'M-.97 .17 Q-1.12 -.47 -.78 -.51 Q-.73 -.91 -.39 -.82 Q-.03 -1.37 .28 -.91 Q.63 -1.02 .72 -.59 Q1.12 -.51 .94 .21 L.3 .45 L.17 .26 Q-.36 .76 -.97 .17Z'
  );
  const leaf = new Path2D(
    'M-.3 -.83 Q-.07 -1.23 .28 -.91 Q.63 -1.02 .72 -.59 Q1.12 -.51 .86 -.07 Q.73 -.57 .58 -.42 Q.28 -.71 .12 -.36 Q.27 -.79 -.3 -.83Z'
  );
  const green = mixs(base, k.plant, 0.17),
    blue = mixs(base, k.leafNear, 0.36);
  const spacing = clamp(h / w, 0.054, 0.21);
  for (let j = 0; j < 5; j++) {
    const v = j / 5;
    for (let u = -0.476; u < 0.476; u += spacing * (0.061 + forest() * 0.091)) {
      const y = ridge(u),
        x = w * u;
      if (y < h * 0.026 || (Math.abs(u - cliff) < span && j > 0 && j < 4 && forest() < 0.965)) continue;
      const r = Math.min(y * (0.058 + 0.119 * forest()), w * 0.023);
      const tone = clamp(0.32 + 0.39 * Math.sin(u * 23 + phase + v * 2) - v * 0.48 + 0.31 * sun * u + forest() * 0.62);
      const foot = -y * (1 - v) + r * 0.24;
      const mid = mixs(blue, green, 0.21 + tone * 0.79);
      c.save();
      c.translate(x, foot);
      const ry = r * (1.16 + 0.53 * forest());
      // Keep the winding of the filled crowns in the reflection.
      // The lit side reverses, the shape of the clump stays put.
      if (silhouette && j < 2) silhouette.addPath(growth, { a: r * 0.87, d: ry, e: x, f: foot });
      c.scale(r * 0.87, ry);
      c.fillStyle = mid;
      c.fill(growth);
      keepAlpha(c);
      c.fillStyle = mixs(mid, lit, 0.057 + 0.55 * tone ** 2.52);
      c.scale(sun, 1);
      c.fill(leaf);
      c.restore();
      if (forest() < (j ? 0.657 : 0.831)) {
        const height = Math.min(h + foot, y * (0.23 + forest() * (j ? 0.38 : 0.32)));
        const fir = new Path2D(),
          width = height * (0.33 + 0.125 * forest());
        pineMark(fir, x, foot, height, width, wind);
        c.fillStyle = mixs(base, k.leafNear, 0.12 + 0.33 * forest());
        c.fill(fir);
        if (j < 3) silhouette?.addPath(fir);
        if (tone > 0.37 && height > 3) {
          c.save();
          c.clip(fir);
          keepAlpha(c);
          const tip = x + wind * width * 0.09;
          if (height > 22) {
            const edge = width * sun,
              y = foot - height;
            c.fillStyle = mixs(base, lit, 0.39 * tone ** 2);
            c.fill(
              polyPath([
                [x + edge * 0.32, y + height * 0.54],
                [x + edge * 0.49, y + height * 0.77],
                [x + edge * 0.354, y + height * 0.74],
                [x + edge * 0.43, y + height * 0.84],
                [x + edge * 0.126, y + height * 0.65],
                [x + edge * 0.242, y + height * 0.68],
              ])
            );
          }
          c.fillStyle = mixs(base, lit, 0.81 * tone ** 1.62);
          c.fill(
            polyPath([
              [tip, foot - height],
              [x + sun * width * 0.32, foot - height * 0.46],
              [tip, foot - height * 0.79],
            ])
          );
          c.restore();
        }
      }
    }
  }
  if (silhouette) {
    c.save();
    c.scale(1, -reflection);
    // Ripple a single silhouette. Re-filling hundreds of tree contours
    // under every strip clip used to take longer than painting the shore.
    const cv = document.createElement('canvas');
    cv.width = Math.min(1536, Math.ceil(w * 1.35));
    cv.height = Math.min(720, Math.max(1, Math.ceil(h * reflection)));
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.translate(cv.width * 0.5, cv.height);
    g.scale(cv.width / w, cv.height / h);
    g.fillStyle = lgrad(g, 0, 0, 0, -h, [
      [0, css(base, 0.94)],
      [0.44, css(base, 0.49)],
      [1, css(base, 0.025)],
    ]);
    silhouette.addPath(firs);
    silhouette.addPath(stand);
    g.fill(silhouette);
    ripples(c, cv, w, h, rnd, phase);
    cv.width = cv.height = 1;
    for (let i = 0; i < 65; i++) {
      c.fillStyle = css(i % 2 ? k.waterLit : k.water, 0.039 + 0.108 * rnd());
      c.fill(ell((rnd() - 0.5) * 0.9 * w, -h * rnd() * 0.66, 0.05 * w * rnd(), 0.009 * h));
    }
    c.restore();
  }
  // A narrow line of breakers catches the light under the lee of the cliff.
  c.fillStyle = css(base, 0.53);
  c.fill(ell(0, 0.003 * h, w * 0.48, h * 0.009));
  for (let j = 0; j < 8; j++) {
    const x = crest * (0.43 + j * 0.008) * w;
    c.fillStyle = mixs(base, k.hill, 0.27);
    const length = Math.min(0.026 * w, 0.15 * h),
      thick = h * (0.006 + 0.026 * forest());
    c.fill(ell(x, 0, length, thick));
    if (j > 3) {
      c.fillStyle = css(lit, 0.48);
      c.fill(ell(x + length * 0.2 * crest, thick, 0.69 * length, h * 0.0047));
    }
  }
  for (let i = 0; i < 29; i++) {
    const x = (forest() - 0.5) * 0.978 * w;
    c.fillStyle = css(i % 2 ? k.waterLit : base, 0.19 + forest() * 0.27);
    c.fill(ell(x, h * forest() * 0.037, Math.min(w * 0.038, h * 0.25) * (0.2 + 0.74 * forest()), h * 0.0041));
  }
}

/** A fractured slab at the waterline, in a meadow or among the craters
 * (04, 07). Origin at the foot, with the broad face toward the light. */
export function paintRock(c: C2, R: Rig, w: number, h: number, o: { seed?: number; base?: string; lit?: string; round?: number } = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, base = o.base ?? k.rock, lit = o.lit ?? k.regolith;
  const rnd = mulberry32(o.seed ?? 1), x = -.27 + .38 * rnd(), split = x + .12 + .13 * rnd();
  const top: Pt = [x,-1], peak: Pt = [split, -.92 + .13 * rnd()];
  const corner: Pt = [.37 + .11 * rnd(), -.58 + .34 * rnd()];
  const left: Pt = [-.36 - .08 * rnd(), -.71 + .43 * rnd()];
  c.save(); c.scale(w, h);
  const points:Pt[] = [[-.5,0], left, top, peak, corner, [.5,0]];
  const slab = o.round ? smooth(points, true, .72 * clamp(o.round)) : polyPath(points);
  c.clip(slab);
  c.fillStyle = lgrad(c, -.3, -.9, 0, 0, [[0,base],[1,mixs(base,k.leafNear,.47)]]);
  c.fill(slab);
  c.fillStyle = mixs(base, lit, .45);
  c.fill(polyPath([left, top, peak, [split - .16, -.74], [x - .12,-.78]]));
  c.fillStyle = mixs(base, lit, .22);
  c.fill(polyPath([peak, [split - .16,-.74], [split - .03,-.46], [split - .21,0], [split + .03,0], corner]));
  c.fillStyle = mixs(base, lit, .74);
  c.fill(polyPath([peak, corner, [.51,.07], [.36,0]]));
  c.fillStyle = css(lit,.3);
  c.fill(polyPath([[x,-1],[x + .015,-.78],[x - .17,-.27],[x - .08,-.65]]));
  if (o.round) {
    c.fillStyle = css(lit,.45);
    c.fill(polyPath([peak,[split+.079,-.611],[.43,-.139],[split-.023,-.5]]));
    c.fillStyle = css(base,.83);
    c.fill(polyPath([[split,-.53],[split+.056,-.59],[split+.117,-.33],[split+.11,-.13]]));
    for (let i=0;i<7;i++) {
      c.fillStyle = css(i % 2 ? base : lit, .12 + .42*rnd());
      c.fill(ell(rnd()-.5,-rnd(),.012+.038*rnd(),.042+.076*rnd(),-.41));
    }
  }
  c.restore();
}

/** A single petal from its base at the origin, pointing up. */
export function paintPetal(c: C2, R: Rig, len: number) {
  const k = R.c;
  c.save(); c.scale(len, len);
  c.fillStyle = lgrad(c, 0, 0, .26, -1, [[0, k.windowWarm], [.55, k.paper], [1, k.lampLight]]);
  c.fill(new Path2D('M0 0 C-.17 -.12 -.51 -.67 -.25 -.92 C-.15 -1.02 -.04 -.99 .02 -.93 C.37 -1.1 .49 -.38 0 0Z'));
  c.fillStyle = css(k.leafWarm,.31);
  c.fill(new Path2D('M0 0 Q-.1 -.25 .02 -.87 Q.03 -.38 .14 -.22Z'));
  c.restore();
}

/** At the foot of the stalk, bloom at (0,-height). Petals 0..7 clockwise
 * from the top, each radius long. Pass the one carried off by the breeze. */
export function paintDaisy(c: C2, R: Rig, height: number, radius: number, missingPetalIndex = -1) {
  const k = R.c;
  c.save(); c.strokeStyle = k.plantLit; c.lineWidth = radius * .13;
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-height * .12, -height * .55, 0,-height); c.stroke();
  for (const d of [-1,1]) paintLeaf(c,-.05 * height,-height * (.36 + .07 * d), .38 * height, .18 * height, d * 1.1, k.plant,
    { lit: k.plantLit, edge: k.leafLit, edgeW: .096 });
  c.translate(0, -height);
  for (let i = 0; i < 8; i++) {
    if (i !== missingPetalIndex) paintPetal(c, R, radius);
    c.rotate(TAU / 8);
  }
  c.fillStyle = k.fieldShade; c.fill(ell(0, radius * .05, radius * .29, radius * .26));
  c.fillStyle = k.fieldLit; c.fill(ell(0, 0, radius * .27, radius * .25));
  c.fillStyle = k.lampLight; c.fill(ell(.08 * radius, -.1 * radius, .12 * radius, .07 * radius));
  c.restore();
}

/** Three cloth-bound volumes (01, 03, 04). Origin under the middle one.
 * Keep 0.65w clear either side for the stepped covers and the shadow. */
export function paintBooks(c: C2, R: Rig, w = 120) {
  if (!(w > 0)) return;
  const k = R.c, gold = mixs(k.led, k.warmLight, .37);
  c.save(); c.scale(w / 120, w / 120);
  footShadow(c, R, 2, 72, { ry: 5.5 });
  const volume = (x: number, y: number, width: number, h: number, dx: number, ink: string) => {
    const u = x - width / 2, v = x + width / 2;
    const shadow = mixs(ink, k.rackGroove, .61), lit = mixs(ink, k.metalLit, .43);
    const cream = mixs(k.paper, k.wood, .24);
    c.fillStyle = css(k.structDeep, .63);
    c.fill(rr(u + 1, y - 3.5, width, 5, 2));
    c.fillStyle = ink;
    c.fill(rr(u, y - h, width, h, [1.2, 4.6, 4.6, 1.6]));
    c.fillStyle = lgrad(c, u, 0, v, 0, [[0, lit], [.55, ink], [1, shadow]]);
    c.fill(polyPath([[u, y - h], [u + dx, y - h - 7], [v + dx - 3, y - h - 7], [v - 3, y - h]]));
    // The page block sits just inside the cover and curves into the spine.
    c.fillStyle = lgrad(c, 0, y - h, 0, y,
      [[0, shadow], [.32, mixs(cream, shadow, .4)], [.59, cream], [1, mixs(cream, shadow, .45)]]);
    c.fill(rr(u + 1.5, y - h + 2.4, width - 23, h - 4.7, [0, 3.2, 3.2, 0]));
    c.fillStyle = css(shadow, .52);
    for (let i = 0; i < 3; i++) c.fillRect(u + 2, y - 4 - i * (h - 7) * .4, (width - 37) * (.7 + i * .08), .55);
    c.fillStyle = lgrad(c, v - 22, 0, v, 0, [[0, shadow], [.19, ink], [.76, lit], [1, shadow]]);
    c.fill(rr(v - 21, y - h, 21, h, [1.7, 4.5, 4.5, 1.7]));
    c.fillStyle = gold; c.fillRect(v - 15, y - h + 1, 1.38, h - 2);
    c.fillRect(v - 11, y - h + 1, .69, h - 2);
    c.fillStyle = css(lit, .79); c.fillRect(u, y - h, width - 21, 1.2);
  };
  volume(0, 0, 120, 18, 5, mixs(k.wood, k.led, .31));
  volume(6, -18, 108, 13, -5, k.struct);
  volume(-5, -31, 114, 17, 8, k.chair);
  c.fillStyle = mixs(k.code3, k.led, .38);
  c.fill(polyPath([[-41,-37], [-33,-37], [-34,-19], [-38,-24], [-42,-19]]));
  c.restore();
}

/** An upright row of books. Left end of the shelf at the origin, with room
 * above shorter spines. Leave the gap beside it for a pot or a lamp. */
export function paintBookRow(c: C2, R: Rig, w: number, h: number, seed = 1) {
  if (!(w > 0 && h > 0 && Number.isFinite(w / h))) return;
  const rnd = mulberry32(seed), k = R.c;
  const colors = [k.book2, k.book1, k.wallLit, k.woodDark, k.book4, k.book3, k.wall, k.rack];
  const gold = css(k.windowWarm, .82), foil = css(k.lampLight, .33);
  const spine = css(k.rackGroove, .38), lip = css(k.lampLight, .21);
  c.save(); c.scale(h, h);
  const limit = w / h;
  const spines = colors.map(ink => lgrad(c, 0, -1, 0, 0, [
    [0, mixs(ink, k.woodDark, .67)], [.34, ink], [.76, ink], [1, mixs(ink, k.ink, .44)],
  ]));
  const height = () => .62 + .36 * rnd();
  let x = 0, v = height(), braced = false;
  while (x === 0 || x < limit - .085) {
    const gap = Math.min(limit - x, .105 + .2 * rnd());
    const lean: number = rnd() > .76 && !braced && limit - x > gap + .3 ? .21 : 0;
    const ink = spines[Math.floor(rnd() * spines.length)]!;
    const seal = rnd(), stamp = seal > .37 ? rnd() : 0;
    c.save();
    c.translate(x, 0); c.transform(1, 0, -lean, 1, 0, 0);
    // Cloth, a ridge at the binding and a slim lip catching the lamp.
    c.fillStyle = ink;
    c.fillRect(0, -v, gap, v);
    c.fillStyle = spine;
    c.fillRect(0, .015 - v, gap * .16, v - .015);
    c.fillRect(gap * .86, .025 - v, gap * .14, v - .025);
    c.fillStyle = lip;
    c.fillRect(gap * .77, .004 - v, gap * .071, v - .015);
    c.fillRect(gap * .14, -v, gap * .68, .023);
    c.fillStyle = seal > .7 ? gold : foil;
    if (seal <= .37) {
      c.fillRect(gap * .36, -.119, gap * .39, .038);
      if (seal < .24) c.fillRect(gap * .43, .09 - v, gap * .12, v * .177);
    } else {
      const size = gap * (.059 + .06 * stamp);
      c.fill(ell(.51 * gap, .136 - v, size, size));
      if (stamp < .51) c.fillRect(gap * .26, .204 - v, gap * .46, .014);
      c.fillRect(gap * .18, -.102, gap * .65, .027);
    }
    c.restore();
    // On a lean, touch the upright neighbour at the lower top.
    const next = height();
    braced = lean > 0;
    x += gap + (lean ? lean * Math.min(v, next) : .004);
    v = next;
  }
  c.restore();
}

/** A reading chair, with its feet centred on the origin (05). Width 260,
 * height 198. A warm throw runs from the back down over the seat. */
export function paintReadingChair(c: C2, R: Rig, s = 1) {
  const k = R.c, fabric = mixs(k.chair, k.woodDark, .21);
  const dark = mixs(fabric, k.rackGroove, .58), edge = mixs(k.chairLit, k.wallLit, .41);
  c.save(); c.scale(s, s);
  footShadow(c, R, 0, 125, { y: 0, ry: 12 });
  for (const x of [-95, 92]) {
    c.fillStyle = k.woodDark; c.fill(rr(x - 7, -29, 16, 29, 2));
    c.fillStyle = k.wood; c.fillRect(x + 5, -25, 4, 21);
  }
  const pillow = (x: number, y: number, w: number, h: number, radius: number) => {
    const p = rr(x, y, w, h, radius);
    c.fillStyle = lgrad(c, x, y, x, y + h, [[0, edge], [.12, mixs(fabric, k.chairLit, .19)], [.85, dark], [1, k.rackGroove]]);
    c.fill(p);
    c.save(); c.clip(p);
    c.fillStyle = lgrad(c, x, y, x + w, y, [[0, css(edge, .3)], [.13, css(edge, 0)],
      [.8, css(k.wallLit, 0)], [1, css(k.wallLit, .3)]]);
    c.fillRect(x, y, w, h);
    c.strokeStyle = css(edge, .55); c.lineWidth = 1.7;
    c.stroke(rr(x + 5, y + 4, w - 10, h, radius * .89));
    c.restore();
  };
  pillow(-111, -198, 223, 146, 32);
  // The back creases just above the cushion and behind the throw.
  c.fillStyle = css(k.ink, .46);
  c.fill(new Path2D('M-41 -194Q-42 -151 -29 -109Q-38 -170 -41 -194M55 -195Q54 -159 61 -139Q59 -181 55 -195'));
  c.fillStyle = css(k.lampLight, .082);
  c.fill(new Path2D('M-41 -194Q-42 -151 -29 -109L-44 -153ZM55 -195L66 -135Q55 -163 55 -195'));
  pillow(-122, -78, 245, 59, 14);
  pillow(-105, -95, 210, 36, 14);
  const cloth = smooth([[6,-198],[80,-198],[72,-155],[86,-103],[76,-92],[94,-64],[86,-39],
    [47,-35],[47,-64],[27,-95],[32,-107]], true, .24);
  c.save(); c.translate(-8,5);
  c.fillStyle = css(k.ink, .52); c.fill(cloth); c.restore();
  c.save(); c.clip(cloth);
  c.fillStyle = lgrad(c, 0, -198, 0, -29, [[0,k.wallLit],[.3,k.wood],[.53,k.woodDark],[.69,k.wallLit],[.79,k.wall],[1,k.beam]]);
  c.fillRect(0, -200, 107, 176);
  c.fillStyle = css(k.woodDark,.31);
  c.fill(new Path2D('M39 -202Q35 -174 57 -128L45 -177L47 -208ZM55 -124L60 -77L68 -52Q68 -63 60 -92ZM36 -56L92 -58L91 -62L36 -59Z'));
  c.fillStyle = css(k.lampLight,.26);
  c.fill(new Path2D('M31 -205Q44 -149 51 -111L20 -202ZM75 -167L88 -96L69 -145Z'));
  c.strokeStyle = css(k.windowWarm,.47); c.lineWidth = 2;
  for (const dx of [0,5]) { c.translate(dx,0); c.stroke(cloth); }
  c.restore();
  c.save(); c.translate(-38, -122); c.rotate(-.18);
  const cushion = smooth([[-49,-49],[0,-44],[47,-48],[40,-2],[46,39],[4,33],[-46,41],[-39,-5]],true,.23);
  c.save(); c.translate(-9,8);
  c.fillStyle = css(k.ink,.71); c.fill(cushion); c.restore();
  c.fillStyle = lgrad(c,37,-42,-19,41,[[0,k.lampLight],[.11,k.wallLit],[.62,k.wall],[1,k.beamLit]]); c.fill(cushion);
  c.strokeStyle = css(k.lampLight,.46); c.lineWidth = 2.2; c.stroke(cushion);
  c.fillStyle = css(k.woodDark,.21);
  for(const a of [-1,1]) {
    c.save(); c.scale(a,1); c.fill(new Path2D('M43 -46Q32 -28 20 -17L34 -23ZM43 37Q31 23 14 19L29 30Z')); c.restore();
  }
  c.restore();
  for (const x of [-130, 83]) pillow(x, -114, 47, 99, 15);
  c.restore();
}
