// The illustration kit's live things (part of the Nutlight kit: scenes import from './index'): what is drawn every
// frame from t, on a Stage. Built in init() (layouts, seeded tables, baked parts), drawn in render().
import { clamp, hash, lerp, mod, prog, smootherstep, TAU, type V2 } from '../engine/util';
import { F, font, measure } from '../engine/type';
import { Atlas, bake, CRYSTAL_TINT, paintCrystal, paintLens, type Art } from './art';
import { gain, GLOW, lin, mixc, type Col, type Look, type RGB } from './color';
import { Path, pop } from './motion';
import type { Stage, DrawOpts } from './stage';

// ------------------------------------------------------------------------------------------------------------
// Stars
// ------------------------------------------------------------------------------------------------------------
interface Star { x: number; y: number; r: number; c: RGB; b: number; f: number; ph: number; tw: number; sp: boolean }
// The dust: for every star asked for, this many more that are only faint points (the references' skies: most stars
// are a pixel or so and dim, a few are bright, a handful sparkle). Each is a mark drawn every frame, so none is
// made too faint to be seen at 1080p.
const STAR_DUST = 2.4;
const STAR_WARM = '#FFE2A8';
/** A Milky Way: a band of sky (world px, from a to b, `width` across) where stars crowd and a faint glow lies. */
export interface StarBand { a: V2; b: V2; width: number; share?: number }
/**
 * A seeded star field over a world box (at `depth`, default Infinity: fixed in the sky). Sizes follow a steep
 * power law (most are pinpricks), colours lean cool or warm, a few of the brightest carry a sparkle. Twinkle is a
 * smooth sine of t per star. "A few stars" is n ≈ 20-40; open space 200-500. A `band` gives the sky a structure
 * (a share of the stars crowd along it: a Milky Way that can lead the eye), `bright` a few big stars (four-point
 * sparkles a few px across, about two in five of them warm). Behind the `n` stars lies a dust of fainter points,
 * about five for every two of them (one mark apiece), so a sky is deep without a scene asking for more.
 */
export class StarField {
  stars: Star[] = [];
  /** the faint points behind them */
  dust: Star[] = [];
  constructor(public o: { seed: number; n: number; x?: number; y?: number; w?: number; h?: number; depth?: number; size?: [number, number]; sparkle?: number; band?: StarBand; bright?: number }) {
    const [x, y, w, h] = [o.x ?? 0, o.y ?? 0, o.w ?? 1920, o.h ?? 1080], [r0, r1] = o.size ?? [0.7, 2.6];
    const B = o.band, share = B ? B.share ?? 0.55 : 0;
    for (let i = 0; i < o.n; i++) {
      const u = hash(o.seed, i, 3), temp = hash(o.seed, i, 4);
      const c = temp < 0.33 ? mixc('#FFFFFF', '#FFD9A8', 0.6) : temp < 0.75 ? mixc('#FFFFFF', '#BFD8FF', 0.55) : lin('#FFFFFF');
      const b = 0.24 + 1.5 * Math.pow(hash(o.seed, i, 5), 3);
      let sx = x + hash(o.seed, i, 1) * w, sy = y + hash(o.seed, i, 2) * h;
      if (B && hash(o.seed, i, 9) < share) { // along the band: gaussian across it
        const k = hash(o.seed, i, 10), g = (hash(o.seed, i, 11) + hash(o.seed, i, 12) + hash(o.seed, i, 13) - 1.5) * 0.9;
        const dx = B.b.x - B.a.x, dy = B.b.y - B.a.y, m = Math.hypot(dx, dy) || 1;
        sx = B.a.x + dx * k - (dy / m) * g * B.width; sy = B.a.y + dy * k + (dx / m) * g * B.width;
      }
      this.stars.push({
        x: sx, y: sy, r: r0 + (r1 - r0) * Math.pow(u, 4.5), c, b,
        f: 0.15 + 0.7 * hash(o.seed, i, 6), ph: TAU * hash(o.seed, i, 7), tw: 0.08 + 0.3 * hash(o.seed, i, 8),
        sp: u > 1 - (o.sparkle ?? 0.008),
      });
    }
    for (let i = 0; i < (o.bright ?? 0); i++) { // a few bright stars, spread out
      const c = hash(o.seed, i, 21) < 0.4 ? mixc('#FFFFFF', STAR_WARM, 0.85) : mixc('#FFFFFF', '#CFE0FF', 0.5);
      this.stars.push({ x: x + (0.08 + 0.84 * hash(o.seed, i, 22)) * w, y: y + (0.06 + 0.8 * hash(o.seed, i, 23)) * h, r: r1 * 1.25, c, b: 1.7, f: 0.2 + 0.3 * hash(o.seed, i, 24), ph: TAU * hash(o.seed, i, 25), tw: 0.12, sp: true });
    }
    // the dust: faint points over the same box (the same share of them along the band), each slow to twinkle
    for (let i = 0, nd = Math.round(o.n * STAR_DUST); i < nd; i++) {
      let sx = x + hash(o.seed, i, 41) * w, sy = y + hash(o.seed, i, 42) * h;
      if (B && hash(o.seed, i, 43) < share) {
        const k = hash(o.seed, i, 44), g = (hash(o.seed, i, 45) + hash(o.seed, i, 46) + hash(o.seed, i, 47) - 1.5) * 1.05;
        const dx = B.b.x - B.a.x, dy = B.b.y - B.a.y, m = Math.hypot(dx, dy) || 1;
        sx = B.a.x + dx * k - (dy / m) * g * B.width; sy = B.a.y + dy * k + (dx / m) * g * B.width;
      }
      const v = 0.4 + 0.6 * hash(o.seed, i, 48);
      this.dust.push({
        x: sx, y: sy, r: 0.42 + 0.3 * v * v, c: hash(o.seed, i, 49) < 0.2 ? mixc('#FFFFFF', STAR_WARM, 0.6) : mixc('#FFFFFF', '#BFD8FF', 0.5), b: 0.1 + 0.38 * v * v * v,
        f: 0.1 + 0.35 * hash(o.seed, i, 50), ph: TAU * hash(o.seed, i, 51), tw: 0.08 + 0.14 * hash(o.seed, i, 52), sp: false,
      });
    }
  }
  /** The band's faint glow (a Milky Way): a row of very soft, broad lights along it, gain kept low. */
  drawBand(st: Stage, o: { alpha?: number; depth?: number; color?: Col; gain?: number; mask?: (x: number, y: number) => number } = {}) {
    const B = this.o.band;
    if (!B) return;
    const d = o.depth ?? this.o.depth ?? Infinity, col = o.color ?? mixc(st.look.fill, st.look.horizon, 0.5), g = o.gain ?? 0.022;
    for (let i = 0; i <= 14; i++) {
      const k = i / 14, px = lerp(B.a.x, B.b.x, k), py = lerp(B.a.y, B.b.y, k), m = o.mask ? o.mask(px, py) : 1;
      if (m <= 0.01) continue;
      const ang = Math.atan2(B.b.y - B.a.y, B.b.x - B.a.x), wob = 0.75 + 0.5 * hash(this.o.seed, i, 31);
      st.glow(px, py, B.width * 2.6 * wob, col, { depth: d, gain: g * m * (0.7 + 0.6 * hash(this.o.seed, i, 32)), alpha: o.alpha, ry: B.width * 1.1 * wob, rot: ang, k: 2.4 });
    }
  }
  /** Draw (alpha 0..1 fades the field; `mask(x, y)` → 0..1 thins it where a glow or the horizon is). */
  draw(st: Stage, t: number, o: { alpha?: number; depth?: number; twinkle?: number; mask?: (x: number, y: number) => number; gain?: number } = {}) {
    const a0 = o.alpha ?? 1;
    if (a0 <= 0) return;
    const d = o.depth ?? this.o.depth ?? Infinity, tk = o.twinkle ?? 1, g0 = o.gain ?? 1;
    const [r0, r1] = this.o.size ?? [0.7, 2.6], big = r0 + (r1 - r0) * 0.62; // (the biggest tenth: sizes go as u^4.5)
    for (const s of this.dust) {
      const m = o.mask ? o.mask(s.x, s.y) : 1;
      if (m <= 0.01) continue;
      st.disc(s.x, s.y, s.r, s.c, { depth: d, gain: s.b * (1 + tk * s.tw * Math.sin(TAU * s.f * t + s.ph)) * g0, alpha: a0 * m, add: 0.6 });
    }
    for (const s of this.stars) {
      const m = o.mask ? o.mask(s.x, s.y) : 1;
      if (m <= 0.01) continue;
      const tw = 1 + tk * s.tw * Math.sin(TAU * s.f * t + s.ph), a = a0 * m, g = s.b * tw * g0;
      if (s.sp) {
        // a sparkle: a small hot point with four rays (a dozen to twenty px across: the few that lead the eye in a
        // sky of points), a little air
        st.glow(s.x, s.y, s.r * 4, s.c, { depth: d, gain: 0.22 * g, alpha: a });
        st.sparkle(s.x, s.y, s.r * 3.5, s.c, { depth: d, gain: 1.05 * g, alpha: a });
        st.disc(s.x, s.y, 0.6 + s.r * 0.36, s.c, { depth: d, gain: 1.3 * g, alpha: a, add: 0.6 });
      } else {
        // a point: the bigger ones only a little bigger, brighter instead; air round the biggest tenth only
        if (s.r > big) st.glow(s.x, s.y, s.r * 3.6, s.c, { depth: d, gain: 0.14 * g, alpha: a });
        st.disc(s.x, s.y, 0.44 + s.r * 0.4, s.c, { depth: d, gain: g, alpha: a, add: 0.6 });
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------------------
// Traffic: hyperlinks are roads, and their traffic flows
// ------------------------------------------------------------------------------------------------------------
/** Positions of n vehicles flowing along a path at time t (both ways: odd ones run back, on the other lane);
 * `angle` is the road's direction there (the way they face is angle + π for dir −1). */
export function traffic(path: Path, t: number, o: { n?: number; speed?: number; seed?: number; lane?: number; oneWay?: boolean } = {}): (V2 & { dir: number; u: number; angle: number })[] {
  const n = o.n ?? 8, len = path.len, out: (V2 & { dir: number; u: number; angle: number })[] = [];
  if (len <= 0) return out;
  for (let i = 0; i < n; i++) {
    const back = !o.oneWay && i % 2 === 1, sp = (o.speed ?? 90) * (0.8 + 0.4 * hash(o.seed ?? 0, i, 9));
    let s = mod(hash(o.seed ?? 0, i, 8) * len + sp * t, len);
    if (back) s = len - s;
    const p = path.at(s), lane = (o.lane ?? 0) * (back ? -1 : 1);
    out.push({ x: p.x - Math.sin(p.angle) * lane, y: p.y + Math.cos(p.angle) * lane, dir: back ? -1 : 1, u: s / len, angle: p.angle });
  }
  return out;
}
/** Draw a road's traffic (the links' life): small elongated capsules lying along the road, in the act's traffic
 * light (white/cyan, never a motif's amber or coral), a faint glow, entering and leaving the road softly. */
export function drawTraffic(st: Stage, path: Path, t: number, o: DrawOpts & { color?: Col; n?: number; speed?: number; seed?: number; r?: number; len?: number; lane?: number; gain?: number; oneWay?: boolean } = {}) {
  const col = o.color ?? st.look.mat.traffic, r = o.r ?? 3, L = o.len ?? r * 3.2, g = o.gain ?? GLOW.window, a0 = o.alpha ?? 1;
  for (const p of traffic(path, t, o)) {
    const a = a0 * smootherstep(0, 0.06, p.u) * smootherstep(1, 0.94, p.u);
    const cx = Math.cos(p.angle) * L / 2, cy = Math.sin(p.angle) * L / 2;
    st.glow(p.x, p.y, L * 1.2, col, { ...o, alpha: a, gain: 0.22 * g, ry: r * 2.5, rot: p.angle });
    st.capsule(p.x - cx, p.y - cy, p.x + cx, p.y + cy, r, col, { ...o, alpha: a, gain: g });
  }
}

// ------------------------------------------------------------------------------------------------------------
// Chat bubble with word-synced typing
// ------------------------------------------------------------------------------------------------------------
export interface WordTime { start: number; end?: number }
interface WordBox { text: string; art: Art; x: number; line: number; w: number }
/**
 * A chat bubble that types its text in time with the words (karaoke from word times: pass the narration's or the
 * quote's word objects). The text is set once in init() (IBM Plex Mono, ≥ 48 px: story text), word by word into
 * an atlas; the bubble grows a line as each line's first word arrives; each word lands with a small rise; a caret
 * waits after the last word while typing goes on. A generic chat window: no product's interface imitated.
 */
export class ChatBubble {
  words: WordBox[] = [];
  lines = 0;
  readonly lineH: number;
  readonly padX: number; readonly padY: number;
  readonly width: number;
  private sender: Art | null = null;
  constructor(text: string, public look: Look, o: { width?: number; size?: number; family?: string; sender?: string; atlas?: Atlas } = {}) {
    const size = Math.max(48, o.size ?? 48), fam = o.family ?? F.mono(500), maxW = o.width ?? 1100;
    this.lineH = size * 1.32; this.padX = size * 0.62; this.padY = size * 0.5;
    const atlas = o.atlas ?? new Atlas(2048, 1024);
    const space = measure(' ', fam, size);
    let x = 0, line = 0, widest = 0;
    for (const wd of text.split(/\s+/).filter(Boolean)) {
      const w = measure(wd, fam, size);
      if (x > 0 && x + w > maxW - 2 * this.padX) { line++; x = 0; }
      const art = atlas.add(Math.ceil(w) + 2, Math.ceil(size * 1.25), (c) => {
        c.fillStyle = '#FFFFFF'; c.font = font(fam, size); c.textBaseline = 'middle'; c.fillText(wd, 1, size * 0.66);
      }, { pad: 3, anchor: [0, 0.5] });
      this.words.push({ text: wd, art, x, line, w });
      x += w + space; widest = Math.max(widest, x - space);
    }
    this.lines = line + 1;
    this.width = Math.min(maxW, widest + 2 * this.padX);
    if (o.sender) this.sender = bakeSender(o.sender, look);
  }
  /**
   * Draw with its top-left at world (x, y). `times`: one per word (the voice's words), or null to type at `rate`
   * words/s from `t0`. Returns the bubble's current height.
   */
  draw(st: Stage, x: number, y: number, t: number, times: readonly WordTime[] | null, o: DrawOpts & { t0?: number; rate?: number; ink?: Col; paper?: Col; tail?: 'left' | 'right' | null; caret?: boolean } = {}) {
    const l = this.look, n = this.words.length;
    const T = (i: number) => (times ? times[Math.min(i, times.length - 1)]!.start : (o.t0 ?? 0) + i / (o.rate ?? 5));
    const first = T(0), last = T(n - 1);
    const appear = smootherstep(first - 0.35, first, t);
    if (appear <= 0) return 0;
    // the bubble grows a line when the line's first word arrives
    let lines = 1;
    for (let k = 1; k < this.lines; k++) {
      const i = this.words.findIndex((w) => w.line === k);
      lines += smootherstep(T(i) - 0.12, T(i) + 0.16, t);
    }
    const h = this.padY * 2 + this.lineH * lines, w = this.width;
    const paper = o.paper ?? l.hex.paper, ink = o.ink ?? l.hex.ink;
    const a = (o.alpha ?? 1) * appear, base: DrawOpts = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip };
    const sc = lerp(0.92, 1, appear);
    st.contact(x + w / 2, y + h + 6, w * 0.95, 26, { ...base, alpha: 0.28 * a });
    // the tail first, in the tone the body's lower edge has under its shading, so the body covers where they join and
    // the two read as one shape
    const tail = o.tail === undefined ? 'left' : o.tail;
    if (tail) {
      const tx = tail === 'left' ? x + 46 : x + w - 46;
      st.tri(tx, y + h + 10, 34, 30, mixc(paper, l.shadow, 0.15), { ...base, alpha: a, rot: Math.PI + (tail === 'left' ? 0.35 : -0.35) });
    }
    st.rect(x + w / 2, y + h / 2, w * sc, h * sc, paper, { ...base, alpha: a, r: 28, lit: 0.35 });
    if (this.sender) st.sprite(this.sender, x + 8, y - 34, { ...base, anchor: [0, 0.5], alpha: a, rim: 0 });
    let lastX = x + this.padX, lastY = y + this.padY + this.lineH / 2;
    for (let i = 0; i < n; i++) {
      const wd = this.words[i]!, ti = T(i);
      if (t < ti - 0.02) break;
      const p = pop(t, ti - 0.02, { dur: 0.3, over: 0.06 });
      const wx = x + this.padX + wd.x, wy = y + this.padY + this.lineH * (wd.line + 0.5);
      st.sprite(wd.art, wx, wy + (1 - p.s) * 10, { ...base, tint: ink, alpha: a * clamp(p.a), rim: 0 });
      lastX = wx + wd.w + 6; lastY = wy;
    }
    if ((o.caret ?? true) && t > first - 0.3 && t < last + 0.8) {
      const blink = 0.55 + 0.45 * Math.cos(TAU * 1.7 * (t - first));
      st.rect(lastX + 4, lastY, 5, this.lineH * 0.62, ink, { ...base, alpha: a * blink, r: 2 });
    }
    return h;
  }
}
function bakeSender(name: string, l: Look) {
  const size = 36, fam = F.archivo(87.5, 600), w = Math.ceil(measure(name, fam, size)) + 4;
  return bake(w, Math.ceil(size * 1.2), (c) => { c.fillStyle = l.hex.paper; c.globalAlpha = 0.85; c.font = font(fam, size); c.textBaseline = 'middle'; c.fillText(name, 2, size * 0.62); }, { anchor: [0, 0.5] });
}

// ------------------------------------------------------------------------------------------------------------
// Light: the sun, a cable with a pulse, the crystal's inner light, the lens
// ------------------------------------------------------------------------------------------------------------
/**
 * The sun: a flat disc with a crisp edge, in a tight corona of its own colour (what makes it the light's source and
 * not a yellow dot) and warm layered glows that leave its limb to be seen (a low sun: put it
 * behind the far ridge, which cuts it). Under a low or a setting light the disc is a pale yellow of its own colour,
 * just under the bloom, and the sky beside it brightens; by full day, or with `gain` 2 or more (a high or a space
 * sun), it is the white-hot ball. The haze of its depth doesn't grey the disc (pass `haze` for a sun seen through
 * dust). Its rim light on things is the look's.
 */
export function drawSun(st: Stage, x: number, y: number, r: number, o: DrawOpts & { color?: Col; gain?: number } = {}) {
  const c = o.color ?? st.look.keyc, g = o.gain ?? 1, hot = Math.max(clamp(g - 1), 1 - smootherstep(0, 0.5, st.look.night));
  // (a low warm sun's disc is a step yellower than its light, so its edge is a change of hue in the glow round it)
  const [cr, cg, cb] = lin(c), warm = clamp((cr - cb) * 2.5) * (1 - hot), core = mixc(mixc(c, '#FFE680', 0.62 * warm), '#FFFFFF', 0.2 * (1 - warm) + 0.5 * hot);
  // (and its glow a step deeper: added to a bright evening sky the light's own colour would run to white beside the disc)
  const halo: RGB = [cr, cg * (1 - 0.24 * warm), cb * (1 - 0.5 * warm)];
  st.glow(x, y, r * 16, c, { ...o, gain: 0.11 * g, k: 3 });
  st.glow(x, y, r * 6, halo, { ...o, gain: (0.26 + 0.08 * warm) * g, k: 3.5 });
  st.glow(x, y, r * 3.4, halo, { ...o, gain: (0.3 + 0.12 * hot + 0.16 * warm) * g, k: 2.4 });
  st.glow(x, y, r * 1.9, core, { ...o, gain: 0.5 * g, k: 2 });
  st.disc(x, y, r, core, { ...o, haze: o.haze ?? 0, gain: (0.98 + 1.1 * hot) * Math.max(1, g * 0.8) });
}
// Clusters of maria in silhouette. Leave a pale lane between the two
// largest seas. Small outliers keep the coast uneven on a closer view.
const MOON_SEAS: readonly (readonly [number, number, number, number, number])[] = [
  [-.44, -.33, .31, .19, -.92], [-.36, -.09, .23, .31, .58], [-.6, .09, .18, .27, -.51],
  [-.36, .29, .18, .08, -.37], [-.23, -.51, .26, .2, .1], [-.18, -.28, .16, .2, -.51],
  [-.07, .09, .12, .082, -.25], [.03, .06, .058, .12, -.53],
  [.24, -.39, .22, .2, .69], [.42, -.16, .24, .14, .65], [.26, .04, .12, .13, -.09],
  [.41, .22, .14, .12, .35], [.69, -.31, .071, .094, -.18], [-.45, .59, .14, .068, .46],
  [.6, .45, .071, .04, -.7], [-.12, .63, .037, .047, .36], [-.67, -.18, .11, .039, -.7],
];
/** The seas of a full moon of radius r, in its own hue and gain. */
export function moonSeas(st: Stage, x: number, y: number, r: number, sea: Col, g: number, o: DrawOpts = {}) {
  for (const [dx, dy, rx, ry, rot] of MOON_SEAS) st.disc(x + dx * r, y + dy * r, rx * r, sea, { ...o, ry: ry * r, rot, gain: g, feather: r * .012 });
}
/**
 * A full moon in marks: a thin halo of `halo` that is gone by a radius and a half from the limb, the disc in `disc`
 * (its own colour, undiluted, at a gain that leaves it its hue: no bloom washes it white), and its seas in `sea`.
 */
function moonMarks(st: Stage, x: number, y: number, r: number, disc: Col, sea: Col, halo: Col, g: number, o: DrawOpts = {}) {
  st.glow(x, y, r * 2.5, halo, { ...o, gain: 0.5 * g, k: 3.4 });
  st.glow(x, y, r * 1.45, halo, { ...o, gain: 0.5 * g, k: 1.6 });
  st.disc(x, y, r, disc, { ...o, gain: g });
  moonSeas(st, x, y, r, sea, g, o);
}
/** The moon: a pale disc with crisp seas a step darker in its own hue, a thin halo in the colour of the air (a light
 * source in the sky: the night's key light). `gain` 1 keeps it just under the bloom, so it holds its colour. */
export function drawMoon(st: Stage, x: number, y: number, r: number, o: DrawOpts & { color?: Col; gain?: number; phase?: number } = {}) {
  const c = o.color ?? st.look.mat.moon, g = o.gain ?? 1;
  moonMarks(st, x, y, r, c, mixc(c, st.look.mat.wood, .13), mixc(st.look.fill, st.look.horizon, 0.5), 0.95 * g, o);
}
/** A hanging cable from a to b (sag px at the middle), as a Path. */
export function cablePath(a: V2, b: V2, sag: number, n = 40): Path {
  return new Path(Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) + sag * 4 * u * (1 - u) }; }));
}
/**
 * Draw a cable: a dark core with a lit edge, an optional light pulse travelling along it (pulse 0..1 along the
 * path, or null) with the cable lit behind it for a moment (a pulse runs toward the path's end; `pulseDir: -1` for
 * one that runs toward its start), and an optional fray (0..1: at its middle the strands part and thin out).
 */
export function drawCable(st: Stage, path: Path, o: DrawOpts & { width?: number; color?: Col; pulse?: number | null; pulseDir?: 1 | -1; pulseColor?: Col; fray?: number } = {}) {
  const w = o.width ?? 5, col = o.color ?? mixc(st.look.ink, st.look.fill, 0.4), fray = o.fray ?? 0;
  if (fray <= 0) {
    st.line(path.pts, w, col, o);
    st.line(path.pts.map((p) => ({ x: p.x, y: p.y - w * 0.22 })), w * 0.3, mixc(col, st.look.rim, 0.5), { ...o, alpha: (o.alpha ?? 1) * 0.6 });
  } else {
    const L = path.len, gap = L * 0.5;
    for (const k of [-1, 0, 1]) {
      const pts = path.pts.map((p, i) => {
        const s = path.L[i]!, near = Math.exp(-(((s - gap) / (L * 0.12)) ** 2));
        return { x: p.x, y: p.y + k * near * fray * w * 2.6 };
      });
      st.line(pts, w * (k === 0 ? lerp(1, 0.35, fray) : 0.38), col, o);
    }
  }
  if (o.pulse != null && o.pulse >= 0 && o.pulse <= 1) {
    const p = path.atU(o.pulse), pc = o.pulseColor ?? '#BFF4FF', fade = Math.sin(Math.PI * o.pulse);
    // the wake: the cable lit behind the pulse, settling back over a seventh of its length
    const wake: { x: number; y: number; a: number }[] = [], dir = o.pulseDir ?? 1;
    for (let j = 0; j <= 10; j++) { const v = j / 10, u = o.pulse - dir * 0.14 * v; if (u < 0 || u > 1) break; const q = path.atU(u); wake.push({ x: q.x, y: q.y, a: (1 - v) ** 2 }); }
    if (wake.length > 1) st.line(wake, w * 0.5, pc, { ...o, alpha: (o.alpha ?? 1) * fade, gain: 1.5, add: 0.7, feather: w * 0.3 });
    st.glow(p.x, p.y, w * 3.5, pc, { ...o, gain: 0.55 * fade });
    st.disc(p.x, p.y, w * 0.6, pc, { ...o, gain: 1.8, add: 0.6, alpha: (o.alpha ?? 1) * fade });
  }
}

/** The crystal vault, baked: its body (with the blurry miniature inside) and its outline. */
export interface Crystal { body: Art; w: number; h: number }
export function makeCrystal(l: Look, w: number, h: number, inner?: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: { tint?: Col; innerBlur?: number; res?: number } = {}): Crystal {
  const body = bake(w, h, (c) => paintCrystal(c, w, h, l, { tint: o.tint, inner, innerBlur: o.innerBlur }), { res: o.res ?? 1.5, pad: 8, anchor: [0.5, 1] });
  return { body, w, h };
}
/** Draw the crystal standing at (x, y) (its foot), glowing from inside: a breathing core light, a pool on the table,
 * glints that travel up the prism's inner edges. k 0..1 its light. */
export function drawCrystal(st: Stage, cr: Crystal, x: number, y: number, t: number, o: DrawOpts & { k?: number; scale?: number; tint?: Col } = {}) {
  const k = o.k ?? 1, s = o.scale ?? 1, tint = o.tint ?? lin(CRYSTAL_TINT), breathe = 0.85 + 0.15 * Math.sin(TAU * t / 3.1);
  const cx = x, cy = y - cr.h * 0.48 * s;
  st.glow(x, y + 2, cr.w * 1.5 * s, tint, { ...o, ry: cr.w * 0.32 * s, gain: 0.45 * k });
  st.glow(cx, cy, cr.w * 1.7 * s, tint, { ...o, gain: 0.22 * k * breathe, k: 3 });
  st.sprite(cr.body, x, y, { ...o, scale: s, gain: 1 + 0.25 * k, rimColor: mixc(tint, '#FFFFFF', 0.5), rim: 1.2 });
  st.glow(cx, cy + cr.h * 0.05 * s, cr.w * 0.55 * s, mixc(tint, '#FFFFFF', 0.5), { ...o, gain: 0.7 * k * breathe });
  for (let i = 0; i < 2; i++) {
    const u = mod(t * 0.23 + i * 0.5, 1), side = i ? 1 : -1;
    // (up the prism's two inner edges, a fifth of the width from the middle: a glint stays inside the form)
    const gx = cx + side * cr.w * 0.2 * s, gy = y - cr.h * s * lerp(0.2, 0.62, u);
    st.sparkle(gx, gy, cr.w * 0.13 * s, '#FFFFFF', { ...o, gain: 0.8 * k * Math.sin(Math.PI * u) });
  }
}

/** A magnifying lens, baked (its rim and handle: `handle` long, at `angle`, down and to the left by default). */
export interface Lens { rim: Art; r: number }
export function makeLens(l: Look, r: number, o: { handle?: number; angle?: number } = {}): Lens {
  // the bounds hold the rim and the handle's far end, on whichever side the handle points (paintLens puts the glass's
  // centre at (r + 10, r + 10): it moves to the bounds' origin)
  const hl = o.handle ?? r * 1.1, a = o.angle ?? Math.PI * 0.75, e = r + 6 + hl, hw = r * 0.14, R = r + 8, c0 = r + 10;
  const x0 = Math.min(-R, Math.cos(a) * e - hw), x1 = Math.max(R, Math.cos(a) * e + hw);
  const y0 = Math.min(-R, Math.sin(a) * e - hw), y1 = Math.max(R, Math.sin(a) * e + hw);
  const w = x1 - x0, h = y1 - y0;
  const rim = bake(w, h, (c) => { c.translate(-x0 - c0, -y0 - c0); paintLens(c, r, l, o); }, { pad: 12, res: 1.25, anchor: [-x0 / w, -y0 / h] });
  return { rim, r };
}
/**
 * Draw the lens with its glass centre at world (x, y): `inside` draws the world again (the same calls as the
 * scene's) and the lens shows it magnified `m` times, clipped to the glass; then a cool glass tint, a highlight
 * and the rim. Magnification is exact in screen space, for every depth.
 */
export function drawLens(st: Stage, lens: Lens, x: number, y: number, inside: () => void, o: DrawOpts & { m?: number; tint?: Col; scale?: number } = {}) {
  const p = st.project(x, y, o.depth ?? 1), s = (o.scale ?? 1) * p.s, r = lens.r * s, m = o.m ?? 1.6;
  st.withClip({ x: p.x, y: p.y, r, feather: 1.2 }, () => st.withMagnify(p.x, p.y, m, inside));
  const tint = o.tint ?? st.look.accents[0]!, a = o.alpha ?? 1;
  st.disc(p.x, p.y, r, tint, { screen: true, alpha: 0.08 * a, add: 0.6 });
  st.ring(p.x, p.y, r, r * 0.16, tint, { screen: true, alpha: 0.16 * a, add: 1, feather: r * 0.08 });
  // a crescent of reflected sky on the glass, toward the light, and a small hot glint
  const lx = st.look.L[0], ly = st.look.L[1];
  st.glow(p.x + lx * r * 0.42, p.y + ly * r * 0.42, r * 0.5, '#FFFFFF', { screen: true, gain: 0.22 * a, ry: r * 0.2, rot: Math.atan2(ly, lx) + Math.PI / 2 });
  st.disc(p.x + lx * r * 0.6, p.y + ly * r * 0.6, r * 0.045, '#FFFFFF', { screen: true, gain: 1.6, alpha: a, add: 0.5 });
  st.sprite(lens.rim, p.x, p.y, { screen: true, scale: s, alpha: o.alpha, rim: 1.3 });
}

// ------------------------------------------------------------------------------------------------------------
// The contrail and the counter
// ------------------------------------------------------------------------------------------------------------
/** One sample of a trail: where the thing was, and how long ago (s). */
export interface TrailPt { x: number; y: number; age: number }
/**
 * A contrail (a plume): what something leaves behind as it flies. Young, it is a narrow bright core; with age it
 * widens and fades, and past `life` it is gone, so the trail never ties the flyer to where it started (a kite's
 * string). Samples newest first (age 0 at the flyer). Soft (feathered), alpha-over in the act's cloud colours.
 */
export function drawPlume(st: Stage, pts: readonly TrailPt[], o: DrawOpts & { w0?: number; w1?: number; life?: number; color?: Col; core?: Col; coreK?: number; px?: boolean } = {}) {
  const life = o.life ?? 1.2, w0 = o.w0 ?? 6, w1 = o.w1 ?? 46, col = o.color ?? st.look.mat.cloud;
  const live = pts.filter((p) => p.age < life && p.age >= 0);
  if (live.length < 2) return;
  const wMax = w1;
  const body = live.map((p) => { const k = p.age / life; return { x: p.x, y: p.y, w: lerp(w0, w1, Math.sqrt(k)) / wMax, a: Math.pow(1 - k, 1.6) * smootherstep(0, 0.04, p.age + 0.02) }; });
  st.line(body, wMax, col, { ...o, feather: wMax * 0.35, px: o.px });
  const coreK = o.coreK ?? 1, young = live.filter((p) => p.age < life * 0.35);
  if (coreK > 0 && young.length > 1)
    st.line(young.map((p) => { const k = p.age / (life * 0.35); return { x: p.x, y: p.y, w: lerp(1, 0.4, k), a: (1 - k) * coreK }; }), w0 * 0.8, o.core ?? st.look.paper, { ...o, feather: w0 * 0.3, gain: GLOW.paper, px: o.px });
}

/**
 * A rolling counter (a value that changes on screen: 1 %, 100 : 1, 300 MB, 115 MB) in IBM Plex Mono, ≥ 48 px: the
 * digits 0-9 are baked once as a vertical strip and every digit is a crop of it, so a value rolls like an odometer
 * (each digit turns only while the one below it passes 9 → 0) and nothing is redrawn in render(). Other characters
 * (` :,.%` and letters) come from the same atlas.
 */
export class Counter {
  private strip: Art; private glyphs = new Map<string, Art>();
  readonly adv: number; readonly lineH: number;
  constructor(public look: Look, o: { size?: number; family?: string; chars?: string; atlas?: Atlas } = {}) {
    const size = Math.max(48, o.size ?? 56), fam = o.family ?? F.mono(500);
    this.adv = measure('0', fam, size); this.lineH = Math.round(size * 1.2);
    const lh = this.lineH, w = Math.ceil(this.adv) + 2, chars = [...new Set(o.chars ?? ' :,.%MBGkx')].filter((ch) => ch !== ' ');
    // (the strip is the first shelf's height, so every glyph fits beside it when the atlas is wide enough for all)
    const wide = chars.reduce((sum, ch) => sum + Math.ceil(measure(ch, fam, size)) + 12, w + 16);
    const atlas = o.atlas ?? new Atlas(Math.max(160, wide), lh * 12 + 40, 1.5);
    this.strip = atlas.add(w, lh * 11, (c) => {
      c.fillStyle = '#FFFFFF'; c.font = font(fam, size); c.textBaseline = 'middle';
      for (let i = 0; i <= 10; i++) c.fillText(String(i % 10), 1, lh * i + lh * 0.54);
    }, { pad: 2, rim: 0 });
    for (const ch of chars) {
      const cw = Math.ceil(measure(ch, fam, size)) + 2;
      this.glyphs.set(ch, atlas.add(cw, lh, (c) => { c.fillStyle = '#FFFFFF'; c.font = font(fam, size); c.textBaseline = 'middle'; c.fillText(ch, 1, lh * 0.54); }, { pad: 2, rim: 0 }));
    }
  }
  /** Width (px) of a text of n characters. */
  width(n: number) { return n * this.adv; }
  /**
   * Draw `text` with its left edge at x, centred on y. Each '#' in it is a digit of `value` (the last '#' the
   * units; a ',' or '.' inside the run splits off `decimals`): "### : 1" with value 100 → "100 : 1". The value may
   * be fractional while it rolls. Leading zeros are dropped (blank) unless `pad`.
   */
  draw(st: Stage, x: number, y: number, text: string, value: number, o: DrawOpts & { color?: Col; gain?: number; decimals?: number; pad?: boolean } = {}) {
    const col = o.color ?? st.look.paper, g = o.gain ?? GLOW.paper, dec = o.decimals ?? 0;
    const slots = [...text].filter((ch) => ch === '#').length, V = Math.max(0, value) * Math.pow(10, dec);
    let k = slots - 1; // the power of ten of the next '#'
    const base: DrawOpts = { depth: o.depth, haze: o.haze, alpha: o.alpha, screen: o.screen, clip: o.clip };
    const A = this.strip, H2 = A.h + 2 * A.pad;
    [...text].forEach((ch, i) => {
      const cx = x + (i + 0.5) * this.adv;
      if (ch === '#') {
        const kk = k--, p10 = Math.pow(10, kk), whole = Math.floor(V / p10), rest = V - whole * p10;
        let pos = (whole % 10) + (kk === 0 ? V - Math.floor(V) : Math.max(0, rest - (p10 - 1)));
        if (!o.pad && whole === 0 && kk > dec && pos < 0.02) return; // a leading zero: blank
        pos = mod(pos, 10);
        const v0 = (A.pad + pos * this.lineH) / H2, v1 = (A.pad + (pos + 1) * this.lineH) / H2, vc = (v0 + v1) / 2;
        st.sprite(A, cx, y - (vc - 0.5) * H2, { ...base, crop: [0, v0, 1, v1], tint: col, gain: g, rim: 0 });
      } else if (ch >= '0' && ch <= '9') { // a fixed digit, from the strip
        const pos = +ch, v0 = (A.pad + pos * this.lineH) / H2, v1 = (A.pad + (pos + 1) * this.lineH) / H2, vc = (v0 + v1) / 2;
        st.sprite(A, cx, y - (vc - 0.5) * H2, { ...base, crop: [0, v0, 1, v1], tint: col, gain: g, rim: 0 });
      } else if (ch !== ' ') {
        const gl = this.glyphs.get(ch);
        if (gl) st.sprite(gl, cx, y, { ...base, tint: col, gain: g, rim: 0 });
      }
    });
  }
}

/** Where a corner tag sits (screen px, inside the title-safe area), for st.sprite(tag, x, y, { screen: true, anchor }). */

export function corner(which: 'tl' | 'tr' | 'bl' | 'br', W = 1920, H = 1080): { x: number; y: number; anchor: [number, number] } {
  const x = which[1] === 'l' ? 96 : W - 96, y = which[0] === 't' ? 54 + 24 : H - 54 - 24;
  return { x, y, anchor: [which[1] === 'l' ? 0 : 1, which[0] === 't' ? 0 : 1] };
}

/** A gentle glow pulse 0..1 that follows a word or an event: rises fast on t0, decays over `hl` s. */
export const flare = (t: number, t0: number, hl = 0.35) => (t < t0 ? 0 : Math.exp(-(t - t0) / hl) * clamp((t - t0) / 0.05));
/** Fade in/out window. */
export const fadeIn = (t: number, a: number, d = 0.4) => prog(t, a, a + d, (x) => x * x * (3 - 2 * x));

/** A small flame for a candle, torch, lantern or signal. The tongues
 * share one silhouette and bend independently from the wick. */
export class Flame {
  private shape = bake(96,154,c=>{
    c.fillStyle='#ffffff';
    c.fill(new Path2D('M47 152 C-11 148 8 88 27 66 Q28 90 36 83 C60 52 18 42 51 2 C43 31 99 58 71 99 Q84 99 87 80 C102 117 83 153 47 152Z'));
  },{anchor:[.49,152/154],rim:0});
  constructor(private hot:Col, private core:Col, private edge:Col) {}
  draw(st:Stage,x:number,y:number,height:number,t:number,
    o: DrawOpts & {wind?:number;sparks?:number;seed?:number;gain?:number}={}){
    if(!(height>0&&(o.alpha??1)>0))return;
    const seed=o.seed??0, a=t*8+seed*32.7;
    const w=o.wind??0, flicker=.13*Math.sin(a)+.05*Math.sin(a*1.83);
    const scale=height/152, base={depth:o.depth,screen:o.screen,haze:o.haze,clip:o.clip,alpha:o.alpha};
    const power=(o.gain??1)*(1+flicker*.4);
    st.glow(x,y-height*.4,height*1.68,this.edge,{...base, gain:.33*power});
    for(let i=0;i<4;i++){
      const phase=a+3.72*i, side=i<2?i*2-1:0;
      const sy=(i<2?.6:i===2?1:.49)+.093*Math.cos(phase)+.086*Math.sin(phase*1.37);
      st.sprite(this.shape,x+side*height*.19,y-Math.abs(side)*height*.055,{...base,
        flat:1,tint:i<2?this.edge:i===2?this.hot:this.core,gain:(i===3?1.31:1)*power,
        sx:scale*(i%2?-.66:.84),sy:sy*scale,rot:side*.27+w*.15,
        bend:w+.35*Math.sin(phase)+.15*Math.cos(phase*.61)});
    }
    st.glow(x,y-height*.27,height*.83,this.hot,{...base,gain:.39*power});
    for(let i=0;i<(o.sparks??7);i++){
      const u=mod(t*(.65+.61*hash(i,seed))+hash(i+419,seed),1);
      const dx=(hash(i+74,seed)-.5)*(.53+u*.3)+Math.sin(a*.54+i)*.09+w*u;
      st.disc(x+height*dx,y-height*(.44+u*1.34),height*(.008+.023*hash(i+8,seed)),this.core,
        {...base,alpha:(o.alpha??1)*Math.sin(Math.PI*u),gain:2*power});
    }
  }
}

