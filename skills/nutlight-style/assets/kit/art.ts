// The illustration kit's baked art (part of the Nutlight kit: scenes import from './index').
// Everything that doesn't change from frame to frame is painted ONCE, in init(), with Canvas2D into a texture
// (an Art), and the Stage draws it every frame as a lit, parallax-projected sprite. Painters below share one
// shape language: geometric, rounded, bold silhouettes; 2-4 values per object (a base, a lit side toward the key
// light, a form shadow away from it, small dark accents) plus a soft gradient; the rim light is added by the
// Stage's shader on the silhouette, so painters never draw it.
//
// Rules for painters (yours too): draw in the art's own px (0..w, 0..h), with save()/translate()/restore(),
// never setTransform() (the context is pre-scaled to the bake's resolution); no shadowBlur; colours from the Look.
import * as THREE from 'three';
import { SCALE, scaleContext2D } from '../engine/gl';
import { F, font, measure } from '../engine/type';
import { clamp, lerp, mulberry32 } from '../engine/util';
import { airNight, css, faces, hex, lin, mixh, mixs, type Col, type Look } from './color';
import { ACTS } from './palette';
import { cell, sheet } from './sheet';
import { through } from './limb';
import type { Curl } from './bend';
import { flexPad, type Flex } from './stir';

// ------------------------------------------------------------------------------------------------------------
// Art: a baked region of a texture
// ------------------------------------------------------------------------------------------------------------
export interface Art {
  tex: THREE.Texture;
  /** the padded region in the texture (u right, v down) */
  u0: number; v0: number; u1: number; v1: number;
  /** content size (art px, = world px at scale 1) and the transparent margin around it */
  w: number; h: number; pad: number;
  /** default anchor (0..1 of the content): where (x, y) of st.sprite() lands */
  ax: number; ay: number;
  /** 0: baked (premultiplied sRGB bytes), 1: a hardware-decoded texture (Layer2D) */
  srcMode: 0 | 1;
  /** the rim light this art takes by default (1; 0 for ground, text, flat backdrops): st.sprite's `rim` overrides */
  rim?: number;
  /** What the painter returned (window rects, joints …), in art units from its origin. */
  data?: any;
  /** The painter's origin in art units from the top left. Defaults to (0, 0). */
  ox?: number; oy?: number;
  /** How it gives in the wind, from the painter's origin (Stage.stir). */
  flex?: Flex;
  /** A part of it that turns by itself, from its anchor (Stage.sprite's `curl`). */
  curl?: Curl;
  /** A repeating sheet that passes by itself, in art units per second to the right (Stage.stir). */
  drift?: number;
}
/** One picture of w by h in layers, from the back, so parts of it can move by themselves (valley()). Stage.sprite and
 * DepthStage.place and .panorama take it like an Art anchored at its centre. The front layer spans the whole width. */
export interface Layered { w: number; h: number; layers: readonly Art[]; data?: any }
/** Put layers together. Each was baked with its origin on the picture's top left corner. */
export function layered(w: number, h: number, layers: readonly Art[], data?: unknown): Layered {
  for (const a of layers) { a.ax = (w / 2 + (a.ox ?? 0)) / a.w; a.ay = (h / 2 + (a.oy ?? 0)) / a.h; }
  if (!layers.length || Math.abs(layers[layers.length - 1]!.w - w) > 1e-6) throw Error('Give the front layer the width of the picture');
  return { w, h, layers, data };
}
export interface BakeOpts {
  /** This painting is uploaded often and never read back on the CPU.
   * Let the browser keep its canvas on the GPU. */
  live?: boolean;
  /** texels per art px over the output scale (default 1; 2 for art the camera pushes into, 0.5 for soft far layers) */
  res?: number;
  /** transparent margin (art px, default 6): room for the rim tap, soft edges and blur */
  pad?: number;
  /** Position of the painter's (0, 0) from the top left, in art units. Also the default anchor when supplied. */
  origin?: readonly [number, number];
  /** Anchor in fractions. Without an origin it defaults to the centre. */
  anchor?: [number, number];
  /** the art's default rim light (default 1): 0 for ground, mounds, backdrops and text, which must not outline
   * like glass (the rim is for silhouettes against the sky or what is behind) */
  rim?: number;
  /** Grass, a crown or a bough that moves in the wind (Stage.stir): what stays, what travels most and how far. From the
   * painter's origin. Leaves its own room around the drawing. */
  flex?: Flex;
}
const padOf = (o: Pick<BakeOpts, 'pad' | 'flex'> | undefined) => Math.max(o?.pad ?? 6, flexPad(o?.flex));

/** Texel accounting: physical texels baked and still held (all scenes; a stage's dispose() gives its own back). */
export const BUDGET = { texels: 0 };

/** The Stage constructed or begun last owns synchronous bakes. After
 * an await, use Stage.build. The owner budgets and releases the art. */
export interface ArtOwner { paintScale?: number; own(tex: THREE.Texture, texels: number): void }
let OWNER: ArtOwner | null = null;
export function setArtOwner(o: ArtOwner | null) { OWNER = o; }
export function releaseArtOwner(o: ArtOwner) { if (OWNER === o) OWNER = null; }
/** Give a synchronous group of bakes to its own scene, even after
 * another scene has taken over the player. */
export function withArtOwner<T>(home: ArtOwner | null, paint: () => T): T {
  const prev = OWNER;
  OWNER = home;
  try { return paint(); } finally { OWNER = prev; }
}
// A costume can hide an entire drawing. Leave it available to a
// custom pass without paying for a canvas, even if first accessed
// between scenes. Once read or assigned it is an ordinary field.
export function spare(parts: object, name: string, paint: () => Art) {
  const home = OWNER;
  const put = (value: Art) => {
    Object.defineProperty(parts, name, { value, writable: true, configurable: true, enumerable: true });
    return value;
  };
  Object.defineProperty(parts, name, {
    configurable: true, enumerable: true, set: put,
    get() {
      return withArtOwner(home, () => put(paint()));
    },
  });
}
// A palette and its layer need the same source pixels in preview and export.
export const paintScale = () => OWNER?.paintScale ?? SCALE;

function makeCanvas(pw: number, ph: number) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(pw));
  cv.height = Math.max(1, Math.ceil(ph));
  return cv;
}
// With an accelerated 8-bit canvas, clipped gradients can round a
// few channels differently when painted after a seek. Accumulate
// *changing* pieces at half precision and round once on upload. The
// textures stay RGBA8. If the browser ignores that option use the
// same CPU raster path as Layer2D. Probe once, outside the draw loop.
const half: CanvasRenderingContext2DSettings = Object.assign({ willReadFrequently: false }, { colorType: 'float16' });
const cpu: CanvasRenderingContext2DSettings = { willReadFrequently: true };
let liveSettings: CanvasRenderingContext2DSettings | undefined;
function liveContext(cv: HTMLCanvasElement): CanvasRenderingContext2D {
  if (!liveSettings) {
    liveSettings = cpu;
    try {
      const probe = makeCanvas(1, 1).getContext('2d', half);
      const attrs = probe?.getContextAttributes?.();
      if (attrs && 'colorType' in attrs && attrs.colorType === 'float16') liveSettings = half;
    } catch { /* older contexts can reject an unknown setting */ }
  }
  return cv.getContext('2d', liveSettings)!;
}
/** The brush of a drawing that changes is the browser's own, and it compiles as well: a shader for each kind of stroke,
 * the first time one is made. Make a drawing like the ones to come, early, and drop it. */
export function warmBrush(renderer: THREE.WebGLRenderer, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const cv = makeCanvas(w, h), c = liveContext(cv), tex = plainTexture(cv);
  if (liveSettings === cpu) return;
  // On a clear sheet, then on a part of one that keeps the rest: to the browser those are two brushes.
  for (const part of [w, w - 1]) {
    c.save();
    c.beginPath(); if (part < w) { c.rect(0, 0, part, h); c.clip(); }
    c.clearRect(0, 0, w, h);
    c.beginPath(); paint(c);
    c.restore();
    tex.needsUpdate = true;
    renderer.initTexture(tex);
  }
  tex.dispose();
}
function plainTexture(cv: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; // sRGB bytes, decoded in the shader after un-premultiplying
  tex.premultiplyAlpha = true;
  tex.flipY = false;
  return tex;
}
function texOf(cv: HTMLCanvasElement) {
  BUDGET.texels += cv.width * cv.height;
  const tex = plainTexture(cv);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  OWNER?.own(tex, cv.width * cv.height);
  return tex;
}

// Use the same margin in live drawings, columns and rows.
export const LIVE_PAD = 6;

/** Two changing pieces in the same upload. Align both origins through
 * three mip levels. Stage.redraw clips each painter to its cell. */
export function livePair(w: number, h: number, density: number): [Art, Art] {
  const res = density * paintScale(), pad = LIVE_PAD;
  const pw = (w + 2 * pad) * res, ph = (h + 2 * pad) * res;
  const stride = 8 * Math.ceil(pw / 8);
  const cv = makeCanvas(2 * stride, ph);
  scaleContext2D(liveContext(cv), res);
  const tex = texOf(cv);
  const cell = (u0: number): Art => ({
    tex, w, h, pad, u0, v0: 0, u1: u0 + pw / cv.width, v1: ph / cv.height,
    ax: .5, ay: .5, srcMode: 0,
  });
  return [cell(0), cell(.5)];
}

// Stand-alone paintings, cells and the large paintings that spill
// off a sheet share one coordinate system, including any marks that
// come back from the painter (lit windows, sockets or moving parts).
function paintOrigin(c: CanvasRenderingContext2D, w: number, h: number, o: BakeOpts) {
  if (!o.origin) return { ax: o.anchor?.[0] ?? .5, ay: o.anchor?.[1] ?? .5 };
  const [ox, oy] = o.origin;
  if (!Number.isFinite(ox + oy)) throw Error('Give a finite painting origin');
  c.translate(ox, oy);
  return { ox, oy, ax: o.anchor?.[0] ?? ox / w, ay: o.anchor?.[1] ?? oy / h };
}

/** Say so when a painter leaves its box empty, as one that drew beside it does. In backing pixels. Most paintings have
 * something on the middle row or column, so the rest is seldom read. */
function checkPainted(c: CanvasRenderingContext2D, x: number, y: number, pw: number, ph: number, size: string, draw: unknown) {
  const any = (x: number, y: number, w: number, h: number) => c.getImageData(x, y, w, h).data.some((v) => v > 0);
  if (any(x, y + (ph >> 1), pw, 1) || any(x + (pw >> 1), y, 1, ph) || any(x, y, pw, ph)) return;
  console.warn(`[bake] a ${size} painting came out empty, so its painter drew beside the box. The origin is the top left corner in bake() and (x, y) in bakeAt(w, h, x, y, paint); bakeFit(paint) finds the box. The painter: ${String(draw).replace(/\s+/g, ' ').slice(0, 90)}`);
}

/** Paint one piece of art into its own texture. By default draw from the upper left. */
export function bake<T = unknown>(w: number, h: number, draw: (c: CanvasRenderingContext2D) => T,
    o: BakeOpts & { defocus?: number } = {}): Art {
  // For a fixed soft plane (e.g. nearby leaves). The drawing and
  // filter both scale with the output. One upload, no per-frame pass.
  const blur = o.live ? 0 : Math.max(0, o.defocus ?? 0);
  const res = (o.res ?? 1) * paintScale(), pad = Math.max(padOf(o), Math.ceil(3 * blur));
  const cv = makeCanvas((w + 2 * pad) * res, (h + 2 * pad) * res);
  const c = scaleContext2D(o.live ? liveContext(cv) : cv.getContext('2d', cpu)!, res);
  c.save();
  c.translate(pad, pad);
  const pivot = paintOrigin(c, w, h, o);
  const data = draw(c);
  c.restore();
  if (!o.live) checkPainted(c, 0, 0, cv.width, cv.height, `${w} × ${h}`, draw);
  if (blur > 0) {
    c.save();
    c.globalCompositeOperation = 'copy';
    c.filter = `blur(${blur}px)`;
    c.drawImage(cv, 0, 0, cv.width / res, cv.height / res);
    c.restore();
  }
  return { tex: texOf(cv), u0: 0, v0: 0, u1: ((w + 2 * pad) * res) / cv.width, v1: ((h + 2 * pad) * res) / cv.height, w, h, pad, ...pivot, srcMode: 0, data, rim: o.rim, flex: o.flex };
}

/** A drawing placed by its own origin, in a box found for you, so no side of it is cut. It is drawn twice: once small to
 * see how far it reaches, then for real. Use `bakeAt` for a picture that fills or is cut by its box, like a wall or a sky. */
export function bakeFit<T = unknown>(draw: (c: CanvasRenderingContext2D) => T,
    o: Pick<BakeOpts, 'res' | 'rim' | 'flex'> & { defocus?: number } = {}): Art {
  const far = 2048, step = 8, n = (2 * far) / step;
  const c = scaleContext2D(makeCanvas(n, n).getContext('2d', cpu)!, 1 / step);
  c.translate(far, far);
  draw(c);
  const px = c.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let i = 0; i < n * n; i++) {
    if (!px[4 * i + 3]) continue;
    const x = i % n, y = (i - x) / n;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y;
  }
  if (x1 < 0) throw Error('bakeFit: nothing is drawn near the origin');
  if (Math.min(x0, y0) === 0 || Math.max(x1, y1) === n - 1) throw Error(`bakeFit: the drawing reaches ${far} units from its origin. Give bakeAt the box to keep`);
  // One more cell on every side, for what is too faint to show at this size.
  const origin = [far - (x0 - 1) * step, far - (y0 - 1) * step] as const;
  return bake((x1 - x0 + 3) * step, (y1 - y0 + 3) * step, draw, { origin, res: o.res, rim: o.rim ?? 0, pad: 4, defocus: o.defocus, flex: o.flex });
}

/** One seamless drawing repeated by the sampler. Paint all the way
 * to matching edges. The anchor and returned size span the whole run.
 * Socket marks and other painter data come from the first tile. */
export function bakeTiles<T>(w: number, h: number, repeat: number | readonly [number, number],
    draw: (c: CanvasRenderingContext2D) => T, o: Pick<BakeOpts, 'res' | 'anchor' | 'rim'> & {
      /** Passes by itself, in art units per second to the right, once the stage is stirred (Stage.stir): clouds, traffic
       * far below. What leaves at one side comes in at the other. */
      drift?: number } = {}): Art {
  const [cols, rows] = typeof repeat === 'number' ? [repeat, 1] : repeat;
  const density = (o.res ?? 1) * paintScale();
  if (!(Number.isSafeInteger(cols) && Number.isSafeInteger(rows) && Math.min(cols, rows, w, h, density) > 0 &&
    Number.isFinite(w * cols + h * rows + density))) throw Error('Give a positive tile size, density and whole counts');
  const tile = bake(w, h, (c) => {
    // The backing canvas rounds up. A fraction of an empty texel
    // shows through every seam, especially under minification.
    c.scale(c.canvas.width / (w * density), c.canvas.height / (h * density));
    return draw(c);
  }, { res: o.res, anchor: o.anchor, rim: o.rim ?? 0, pad: 0 });
  if (cols > 1 || o.drift) tile.tex.wrapS = THREE.RepeatWrapping;
  if (rows > 1) tile.tex.wrapT = THREE.RepeatWrapping;
  return { ...tile, u1: cols, v1: rows, w: w * cols, h: h * rows, drift: o.drift };
}

// CPU copies of baked art (e.g. the same floor plan on a notice
// board). drawImage clips at the first repeat of a wrapped texture.
function stamp(c: CanvasRenderingContext2D, src: Art, x: number, y: number, w: number, h: number) {
  const img = src.tex.image as HTMLCanvasElement;
  if (src.u1 > 1 || src.v1 > 1) {
    c.save();
    c.translate(x, y);
    const pw = src.u1 * img.width, ph = src.v1 * img.height;
    c.scale(w / pw, h / ph);
    c.fillStyle = c.createPattern(img, 'repeat')!;
    c.fillRect(0, 0, pw, ph);
    c.restore();
  } else {
    c.drawImage(img, src.u0 * img.width, src.v0 * img.height,
      (src.u1 - src.u0) * img.width, (src.v1 - src.v0) * img.height, x, y, w, h);
  }
}

/**
 * Many pieces of art in one texture (one draw call for all of them when drawn one after another): a town's
 * buildings, a set of words, a kit of props. `add()` paints a piece and returns its Art. Shelf-packed.
 */
export class Atlas {
  private cv: HTMLCanvasElement;
  private c: CanvasRenderingContext2D;
  readonly tex: THREE.Texture;
  private x = 0; private y = 0; private rowH = 0;
  private res: number;
  constructor(public w = 2048, public h = 2048, res = 1) {
    this.res = res * paintScale();
    this.cv = makeCanvas(w * this.res, h * this.res);
    this.c = scaleContext2D(this.cv.getContext('2d', { willReadFrequently: true })!, this.res);
    this.tex = texOf(this.cv);
  }
  add<T = unknown>(w: number, h: number, draw: (c: CanvasRenderingContext2D) => T, o: BakeOpts = {}): Art {
    const pad = padOf(o), [gw,gh] = cell(w,h,pad);
    if (gw > this.w) throw new Error(`Atlas: a ${w}×${h} piece doesn't fit a ${this.w}-wide atlas`);
    if (this.x + gw > this.w) { this.x = 0; this.y += this.rowH; this.rowH = 0; }
    if (this.y + gh > this.h) throw new Error(`Atlas full (${this.w}×${this.h}): make it bigger or use a second one`);
    const x0 = this.x + 1, y0 = this.y + 1;
    this.x += gw; this.rowH = Math.max(this.rowH, gh);
    const c = this.c;
    c.save();
    c.beginPath(); c.rect(x0, y0, w + 2 * pad, h + 2 * pad); c.clip();
    c.translate(x0 + pad, y0 + pad);
    const pivot = paintOrigin(c, w, h, o);
    const data = draw(c);
    c.restore();
    checkPainted(c, ...[x0, y0, w + 2 * pad, h + 2 * pad].map((v) => Math.round(v * this.res)) as [number, number, number, number], `${w} × ${h}`, draw);
    this.tex.needsUpdate = true;
    // Ceil rounds the backing canvas up to a whole texel. Match the
    // painted transform even on the far shelf at fractional density.
    const dx = this.res / this.cv.width, dy = this.res / this.cv.height;
    return { tex: this.tex, u0: x0 * dx, v0: y0 * dy, u1: (x0 + w + 2 * pad) * dx, v1: (y0 + h + 2 * pad) * dy, w, h, pad, ...pivot, srcMode: 0, data, rim: o.rim, flex: o.flex };
  }
}

/** A named set of baked illustrations. Give the size, painter, and
 * optional origin, anchor, padding and rim. Group things used together.
 * Fit the sheets before painting, at the same layout in preview and
 * export. Large sets spill onto more sheets in declaration order. */
export type Illustration = readonly [
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => unknown,
  options?: Pick<BakeOpts, 'origin' | 'anchor' | 'pad' | 'rim' | 'flex'>,
];
/** For adjacent painted faces use a common trim. The outer stroke
 * also covers the edge texels in the padding. Its colour tapers
 * into each face, so a turning corner keeps one continuous line. */
export function pack<K extends string>(drawings: Record<K, Illustration>, res = 1,
    trim?: { color: string; width?: number }): Record<K, Art> {
  if (!(res > 0 && Number.isFinite(res))) throw Error('Give a positive illustration density');
  const width = trim?.width ?? 4;
  if (!(width > 0 && Number.isFinite(width))) throw Error('Give a positive trim width');
  function drawing(name: K): Illustration {
    if (!trim) return drawings[name];
    const [w, h, paint, o] = drawings[name], [ox, oy] = o?.origin ?? [0, 0];
    return [w, h, c => {
      c.save();
      const marks = paint(c);
      c.restore();
      c.strokeStyle = trim.color;
      // Four bands from 1/4 strength to solid at the join.
      for (let i = 4; i > 0; i--) {
        c.lineWidth = width * i / 2;
        c.globalAlpha = 1 / i;
        c.strokeRect(-ox, -oy, w, h);
      }
      return marks;
    }, o];
  }
  const names = Object.keys(drawings) as K[];
  const sizes = names.map((name) => {
    const [w, h, , o] = drawings[name],
      pad = padOf(o);
    if (!(w > 0 && h > 0 && pad >= 0 && Number.isFinite(w + h + 2 * pad))) throw Error('Invalid dimensions of ' + name);
    return cell(w, h, pad);
  });
  const out = Object.create(null) as Record<K, Art>;
  // Up to 4096 physical texels across at 2x. A single artwork
  // larger than that keeps its resolution on its own texture.
  const limit = Math.max(1, Math.floor(2048 / res));
  for (let start = 0; start < names.length; ) {
    const { w, h, count } = sheet(sizes, limit, limit, { start });
    if (!count) {
      const name = names[start++]!,
        [a, b, draw, options] = drawing(name);
      out[name] = bake(a, b, draw, { ...options, res });
    } else {
      const atlas = new Atlas(w, h, res);
      for (let i = 0; i < count; i++) {
        const name = names[start++]!,
          [a, b, draw, options] = drawing(name);
        out[name] = atlas.add(a, b, draw, options);
      }
    }
  }
  return out;
}

/** Fit artwork to a window, page or label inside another painting.
 * Use an Illustration to paint at the new size, a static Art to reuse
 * the pixels. The overlay keeps the original painting origin.
 * A frame can be skewed, mirrored or already part of a larger sheet. */
export function paintInset(
  c: CanvasRenderingContext2D,
  [x, y, w, h]: readonly [number, number, number, number],
  src: Art | Illustration,
  o: {
    fit?: 'cover' | 'contain';
    align?: readonly [number, number];
    overlay?: (c: CanvasRenderingContext2D) => void;
  } = {}
) {
  const baked = 'tex' in src;
  const sw = baked ? src.w : src[0], sh = baked ? src.h : src[1];
  const [ax, ay] = o.align ?? [.5, .5];
  if (!(Math.min(w, h, sw, sh) > 0 && Number.isFinite(w + h + sw + sh + x + y) &&
    ax >= 0 && ax <= 1 && ay >= 0 && ay <= 1)) throw Error('Give a positive inset and alignment from 0 to 1');
  const contain = o.fit === 'contain';
  const scale = contain ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh);
  const ox = (baked ? src.ox : src[3]?.origin?.[0]) ?? 0;
  const oy = (baked ? src.oy : src[3]?.origin?.[1]) ?? 0;
  c.save();
  try {
    const crop = new Path2D();
    const dw = sw * scale, dh = sh * scale;
    const left = x + ax * (w - dw), top = y + ay * (h - dh);
    if (contain) crop.rect(left, top, dw, dh);
    else crop.rect(x, y, w, h);
    c.clip(crop);
    c.transform(scale, 0, 0, scale, left + ox * scale, top + oy * scale);
    if (baked) {
      if (src.srcMode !== 0) throw Error('Use a baked drawing for the inset');
      const p = src.pad;
      stamp(c, src, -ox - p, -oy - p, sw + 2 * p, sh + 2 * p);
    } else {
      c.save();
      try { src[2](c); } finally { c.restore(); }
    }
    o.overlay?.(c);
  } finally { c.restore(); }
}

/** A Layer2D (or any sRGB CanvasTexture with flipY) as an Art, for text that changes: redraw it only when it changes. */
export function layerArt(layer: { texture: THREE.Texture; w: number; h: number }, anchor: [number, number] = [0.5, 0.5]): Art {
  return { tex: layer.texture, u0: 0, v0: 1, u1: 1, v1: 0, w: layer.w, h: layer.h, pad: 0, ax: anchor[0], ay: anchor[1], srcMode: 1 };
}

/**
 * A soft shadow of an art's silhouette (black, blurred by `blur` art px), baked at low resolution: draw it with
 * st.sprite(shadowArt, …, { flat: 1, tint: look.shadow, alpha: 0.4 }) offset away from the light.
 */
export function softShadow(src: Art, blur = 18, res = 0.35): Art {
  const img = src.tex.image as HTMLCanvasElement;
  const sw = (src.u1 - src.u0) * img.width, sh = (src.v1 - src.v0) * img.height;
  const pw = src.w + 2 * src.pad, ph = src.h + 2 * src.pad;
  const pad = src.pad + blur * 1.5;
  return bake(src.w, src.h, (c) => {
    const tmp = document.createElement('canvas');
    tmp.width = Math.ceil(sw); tmp.height = Math.ceil(sh);
    const t = tmp.getContext('2d', { willReadFrequently: true })!;
    stamp(t, src, 0, 0, sw, sh);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = '#000';
    t.fillRect(0, 0, tmp.width, tmp.height);
    c.filter = `blur(${blur * 0.5}px)`;
    c.drawImage(tmp, -src.pad, -src.pad, pw, ph);
    c.filter = 'none';
  }, { res, pad, anchor: [src.ax, src.ay] });
}

// ------------------------------------------------------------------------------------------------------------
// Text: labels and honesty tags (Archivo for labels, IBM Plex Mono for data; >= 36 px labels, >= 48 px story text)
// ------------------------------------------------------------------------------------------------------------
export interface LabelOpts {
  size?: number;            // px (default 40; never under 36)
  family?: string;          // default F.archivo(87.5, 700)
  color?: Col;              // default the look's paper
  bg?: Col | null;          // a pill behind it (default none)
  bgAlpha?: number;
  padX?: number; padY?: number; radius?: number;
  tracking?: number;        // px between letters
  res?: number;
  dot?: Col;                // a small dot before the text (honesty tags)
}
/** A one-line label as an Art (anchored at its centre). */
export function label(text: string, o: LabelOpts = {}, atlas?: Atlas): Art {
  const size = Math.max(36, o.size ?? 40), fam = o.family ?? F.archivo(87.5, 700), tr = o.tracking ?? 0;
  const tw = measure(text, fam, size, tr), padX = o.bg ? o.padX ?? size * 0.55 : 2, padY = o.bg ? o.padY ?? size * 0.3 : 2;
  const dotW = o.dot ? size * 0.62 : 0;
  const w = Math.ceil(tw + dotW + 2 * padX), h = Math.ceil(size * 1.18 + 2 * padY);
  const draw = (c: CanvasRenderingContext2D) => {
    if (o.bg) {
      c.fillStyle = css(o.bg, o.bgAlpha ?? 1);
      c.beginPath(); c.roundRect(0, 0, w, h, o.radius ?? h / 2); c.fill();
    }
    if (o.dot) { c.fillStyle = css(o.dot); c.beginPath(); c.arc(padX + size * 0.2, h / 2, size * 0.14, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = css(o.color ?? '#FFFFFF');
    c.font = font(fam, size);
    (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tr}px`;
    c.textBaseline = 'middle';
    c.fillText(text, padX + dotW, h / 2 + size * 0.04);
  };
  return atlas ? atlas.add(w, h, draw, { pad: 4, rim: 0 }) : bake(w, h, draw, { pad: 4, res: o.res ?? 1.25, rim: 0 });
}


// ------------------------------------------------------------------------------------------------------------
// Shape language for painters
// ------------------------------------------------------------------------------------------------------------
export type Pt = [number, number];
/** A rounded rectangle path. */
export function rr(x: number, y: number, w: number, h: number, r: number | number[]): Path2D {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}
/** A closed smooth path through points (Catmull-Rom as Béziers): organic but controlled silhouettes. */
export function smooth(pts: readonly Pt[], closed = true, tension = 0.5): Path2D {
  const p = new Path2D();
  through(p, pts, closed, tension);
  if (closed) p.closePath();
  return p;
}
/** A polygon path. */
export function polyPath(pts: Pt[]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
/** A linear gradient along the key light across a box: lit side → base → shade side. */
export function litGrad(c: CanvasRenderingContext2D, l: Look, base: Col, x: number, y: number, w: number, h: number, k = 0.5): CanvasGradient {
  const cx = x + w / 2, cy = y + h / 2, r = Math.hypot(w, h) / 2;
  const g = c.createLinearGradient(cx + l.L[0] * r, cy + l.L[1] * r, cx - l.L[0] * r, cy - l.L[1] * r);
  g.addColorStop(0, mixs(base, l.keyc, 0.2 * k));
  g.addColorStop(0.5, hex(base));
  g.addColorStop(1, mixs(base, l.shadow, 0.3 * k));
  return g;
}
/**
 * The kit's form fill: the base colour as a soft gradient along the light, a form shadow (a crescent of the shade
 * colour on the side away from the light, `shadow` of the size) and a lit crescent toward it (`light`). The rim
 * itself comes from the Stage. Bounds (x, y, w, h) size the crescents.
 */
export function formFill(c: CanvasRenderingContext2D, path: Path2D, base: Col, l: Look, x: number, y: number, w: number, h: number,
  o: { shadow?: number; light?: number; shadeCol?: Col; litCol?: Col; grad?: number } = {}) {
  const s = Math.min(w, h), sh = o.shadow ?? 0.16, li = o.light ?? 0.07;
  const ax = l.L[0] * s, ay = l.L[1] * s;
  c.save();
  c.clip(path);
  c.fillStyle = css(o.shadeCol ?? mixs(base, l.shadow, 0.3));
  c.fill(path);
  // what the path covers when moved toward the light by `shadow`: all but the far crescent
  c.translate(ax * sh, ay * sh); c.clip(path); c.translate(-ax * sh, -ay * sh);
  c.fillStyle = css(o.litCol ?? mixs(base, l.keyc, 0.2));
  c.fill(path);
  // and moved away by `light`: all but the near crescent, which stays lit
  c.translate(-ax * li, -ay * li); c.clip(path); c.translate(ax * li, ay * li);
  c.fillStyle = litGrad(c, l, base, x, y, w, h, o.grad ?? 0.5);
  c.fill(path);
  c.restore();
}
/** A plain fill with the light's gradient (small things, far things). */
export function gradFill(c: CanvasRenderingContext2D, path: Path2D, base: Col, l: Look, x: number, y: number, w: number, h: number, k = 0.5) {
  c.fillStyle = litGrad(c, l, base, x, y, w, h, k);
  c.fill(path);
}
/**
 * A pale matte thing (paper, a glaze, enamel, steel) as a rig's light leaves it, for a painter whose scene gave it no
 * colour of its own: itself by day and through the golden hour; in a dark air (airNight) it keeps about half its light
 * and takes the tint of the rig's fill, the sky's light (a warm key, a lamp-lit room, leaves it its cream). So on a
 * night table it is the palest matte thing there, near 0.6 of luma, and still a step under every light. An act's look
 * (it carries no world colours, `c`) keeps its paper as it is: there the paper is one of the lights.
 */
function paleAt(l: Look, col: Col): string {
  const d = 'c' in l ? airNight(l) : 0;
  if (!(d > 0)) return hex(col);
  const k = l.keyc, warm = clamp(((k[0] - k[2]) / Math.max(1e-3, k[0], k[1], k[2])) * 1.25 + 0.6);
  const f = l.fill, m = Math.max(1e-3, f[0], f[1], f[2]), t = 0.45 * d * (1 - warm), v = 1 - 0.5 * d, p = lin(col);
  return hex([p[0] * lerp(1, f[0] / m, t) * v, p[1] * lerp(1, f[1] / m, t) * v, p[2] * lerp(1, f[2] / m, t) * v]);
}

// ------------------------------------------------------------------------------------------------------------
// Painters: land, sea, a town
// ------------------------------------------------------------------------------------------------------------
/** The top edge of a range of rounded hills across w (y of the edge at each x): smooth, seeded. */
export function hillEdge(w: number, h: number, seed: number, o: { bumps?: number; amp?: number; level?: number } = {}): Pt[] {
  const rnd = mulberry32(seed), n = o.bumps ?? 4, amp = (o.amp ?? 0.35) * h, level = (o.level ?? 0.55) * h;
  const hs = Array.from({ length: n }, () => ({ c: rnd(), wdt: 0.12 + rnd() * 0.22, a: 0.45 + rnd() * 0.55 }));
  const pts: Pt[] = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    let y = level;
    for (const b of hs) { const d = (u - b.c) / b.wdt; y -= amp * b.a * Math.exp(-d * d); }
    pts.push([u * w, y]);
  }
  return pts;
}
/**
 * A layer of hills (or dunes, or a far shore) rising from the bottom of (0..w, 0..h); its top edge is hillEdge's,
 * returned to stand things on. Flat planes that overlap: the range itself and two nearer folds rolling across its
 * face, each a step deeper. The light lies on a plane as a broad shoulder under its top edge, only where the slope
 * faces the look's light: deepest on the steepest slope, nothing on a level crest or on the side turned away, and
 * fading out downhill. It is the plane's own colour made lighter, with a little of the key in it, so a hill keeps its
 * hue in the light (`lit` names that tone instead). `trees` stand along the crest in groups of one to three: small
 * firs and round crowns on a stem, in one dark tone (`treeCol`) with their side to the light a step lighter.
 */
export function paintHills(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { seed?: number; base?: Col; bumps?: number; amp?: number; level?: number; trees?: number; treeCol?: Col; lit?: Col } = {}) {
  const base = o.base ?? l.hex.ground, seed = o.seed ?? 1, edge = hillEdge(w, h, seed, o), sx = l.L[0] >= 0 ? 1 : -1, day = 1 - 0.6 * l.night;
  // a tone in the light: itself, lighter, and a little of the key's colour
  const inKey = (tone: Col, k: number) => { const [r, g, b] = lin(tone), q = 1 + 2 * k * day, up: Col = [r * q, g * q, b * q]; return mixh(up, l.keyc, 0.26 * k * day); };
  // the plane under a top edge (its ends carried past the art)
  const under = (pts: readonly Pt[]) => {
    const p = new Path2D(), a = pts[0]!, b = pts[pts.length - 1]!;
    p.moveTo(-w, h * 2); p.lineTo(-w, a[1]);
    for (const [x, y] of pts) p.lineTo(x, y);
    p.lineTo(w * 2, b[1]); p.lineTo(w * 2, h * 2); p.closePath();
    return p;
  };
  // the light's shoulder on a plane: under its edge, as deep as the slope there faces the light (measured against
  // the edge's steepest slope), laid in thin layers that each reach a little less far down, so it fades downhill
  const shoulder = (pts: readonly Pt[], col: string, deep: number) => {
    const n = pts.length, sl = pts.map((_, i) => { const a = pts[Math.max(0, i - 2)]!, b = pts[Math.min(n - 1, i + 2)]!; return (sx * (b[1] - a[1])) / Math.max(1, b[0] - a[0]); });
    const smax = Math.max(1e-4, ...sl), D = sl.map((s) => { const q = clamp((s / smax - 0.12) / 0.6); return deep * q * q * (3 - 2 * q); });
    c.save(); c.clip(under(pts)); c.fillStyle = css(col, 0.1);
    for (let j = 1; j <= 16; j++) {
      const p = new Path2D();
      pts.forEach(([x, y], i) => (i ? p.lineTo(x, y - 2) : p.moveTo(x, y - 2)));
      for (let i = n - 1; i >= 0; i--) p.lineTo(pts[i]![0], pts[i]![1] + D[i]! * (j / 16));
      p.closePath(); c.fill(p);
    }
    c.restore();
  };
  const plane = (pts: readonly Pt[], tone: string, litK: number, deep: number) => {
    const top = Math.min(...pts.map((e) => e[1])), g = c.createLinearGradient(0, top, 0, h);
    g.addColorStop(0, mixh(tone, l.keyc, 0.06 * day)); g.addColorStop(0.45, hex(tone)); g.addColorStop(1, mixh(tone, l.shadow, 0.4));
    c.fillStyle = g; c.fill(under(pts));
    shoulder(pts, o.lit ? mixh(tone, o.lit, clamp(litK * 2.2)) : inKey(tone, litK), deep);
  };
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  plane(edge, hex(base), 0.34, h * 0.3);
  const frnd = mulberry32(seed * 17 + 5);
  for (const [j, lo, hi] of [[1, 0.22, 0.62], [2, 0.58, 0.94]] as const) {
    // a nearer fold: a slow wave between two depths of the face under the crest, so it never runs level with it
    const f = 0.7 + 0.9 * frnd(), ph = frnd() * Math.PI * 2, f2 = 2.2 + frnd(), ph2 = frnd() * Math.PI * 2;
    plane(edge.map(([x, y]): Pt => { const u = x / w, q = 0.5 + 0.38 * Math.sin(u * Math.PI * 2 * f + ph) + 0.12 * Math.sin(u * Math.PI * 2 * f2 + ph2); return [x, y + (h - y) * lerp(lo, hi, q)]; }), mixh(base, l.shadow, 0.13 * j), 0.24 - 0.06 * j, h * (0.2 - 0.04 * j));
  }
  c.restore();
  // trees on the crest, read at a distance: a fir is a few saw-teeth a side on a stem, a leafy tree a crown of three
  // rounds on a stem. One dark tone; the side to the light is what the same shape, moved off the light, leaves.
  const rnd = mulberry32(seed * 31 + 7), col = o.treeCol ?? mixh(base, l.shadow, 0.3), colLit = inKey(col, 0.3);
  const edgeY = (u: number) => { const q = clamp(u) * 64, i = Math.min(63, Math.floor(q)); return lerp(edge[i]![1], edge[i + 1]![1], q - i); };
  let cu = 0, left = 0, pine = true;
  for (let i = 0; i < (o.trees ?? 0); i++) {
    if (left === 0) { cu = rnd(); left = 1 + Math.floor(rnd() * 3); pine = rnd() < 0.6; }
    left--;
    const s = h * (0.05 + rnd() * 0.05) * (left === 0 ? 1 : 0.78), u = clamp(cu + ((rnd() - 0.5) * s * 3.2) / w, 0.01, 0.99), x = u * w, y = edgeY(u) + 3, p = new Path2D();
    const q = 0.85 + 0.3 * rnd();
    c.fillStyle = css(col);
    if (pine) {
      const th = s * 2.3, hw = th * 0.27, st = th * 0.12, nb = th > 30 ? 4 : 3, R: Pt[] = [[0, -th]];
      for (let t = 1; t <= nb; t++) {
        const v = t / nb, yy = -st - (th - st) * (1 - v), ww = hw * (0.24 + 0.76 * Math.pow(v, 0.9)) * (t < nb ? 0.9 + 0.2 * q : 1);
        R.push([ww, yy]);
        if (t < nb) R.push([ww * 0.5, yy - (th - st) * 0.035]);
      }
      R.push([0, -st]);
      R.forEach(([px, py], k) => (k ? p.lineTo(x + px, y + py) : p.moveTo(x + px, y + py)));
      for (let k = R.length - 2; k > 0; k--) p.lineTo(x - R[k]![0], y + R[k]![1]);
      p.closePath();
      c.fillRect(x - Math.max(0.8, th * 0.03), y - st - 1, Math.max(1.6, th * 0.06), st + 2);
    } else {
      const st = s * 0.5;
      p.ellipse(x, y - st - s * 0.62, s * 0.6 * q, s * 0.6, 0, 0, Math.PI * 2);
      p.ellipse(x - s * 0.46, y - st - s * 0.34, s * 0.4, s * 0.38, 0, 0, Math.PI * 2);
      p.ellipse(x + s * 0.44, y - st - s * 0.38, s * 0.44 * q, s * 0.42, 0, 0, Math.PI * 2);
      c.fillRect(x - Math.max(0.8, s * 0.07), y - st - s * 0.3, Math.max(1.6, s * 0.14), st + s * 0.3 + 1);
    }
    c.fillStyle = colLit; c.fill(p);
    c.save(); c.clip(p); c.translate(-sx * s * (pine ? 0.2 : 0.24), s * 0.12); c.fillStyle = css(col); c.fill(p); c.restore();
  }
  return edge;
}
/**
 * The sea, filling (0..w, 0..h) from the horizon at its top: paler and hazier far off, deeper near. Long thin swells
 * lie across it a step deeper, and the light's glints gather in a column under the light (`lightX`, 0..1 of w; by
 * default the side the look's light comes from): many and small at the horizon, fewer and longer nearer, with a few
 * strays out to the sides. Flat pointed lenses, for a harbour or a far ocean.
 */
export function paintSea(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { base?: Col; seed?: number; lightX?: number } = {}) {
  const base = o.base ?? l.hex.accents[2] ?? l.hex.ground, lu = o.lightX ?? clamp(0.5 + 0.42 * l.L[0], 0.08, 0.92);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mixh(base, l.haze, 0.45)); g.addColorStop(0.3, mixh(base, l.haze, 0.16)); g.addColorStop(1, mixh(base, l.shadow, 0.35));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const rnd = mulberry32(o.seed ?? 3);
  const lens = (x: number, y: number, len: number, th: number, col: string) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(x - len / 2, y); c.quadraticCurveTo(x, y - th, x + len / 2, y); c.quadraticCurveTo(x, y + th, x - len / 2, y); c.fill();
  };
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const deep = mixh(base, l.shadow, 0.32);
  for (let i = 0; i < 9; i++) {
    const v = Math.pow((i + rnd()) / 9, 1.3), y = h * (0.07 + 0.9 * v);
    lens(rnd() * w, y, w * (0.1 + 0.2 * rnd()) * (0.5 + v), 1.2 + 5 * v, css(deep, 0.5));
  }
  const lit = mixh(base, l.keyc, 0.55);
  for (let i = 0; i < 46; i++) {
    const v = Math.pow(rnd(), 1.5), y = h * (0.02 + 0.95 * v), col = i % 5 !== 0;
    const x = col ? lu * w + (rnd() + rnd() - 1) * w * (0.03 + 0.2 * v) : rnd() * w, len = (14 + 60 * rnd()) * (0.35 + 1.1 * v) * (col ? 1 : 0.8);
    lens(x, y, len, 0.9 + 2.6 * v, css(lit, col ? 0.5 + 0.4 * (1 - v) : 0.26));
  }
  c.restore();
}

/** A window that is a line of text: a rect in art px, and its words (x ranges inside it); `tag` what rowWords gave;
 * `k` its brightness as painted (0.45 dim … 1 … 1.3 bright). */
export interface TextLine { x: number; y: number; w: number; h: number; words: [number, number][]; tag?: string; k: number }
export interface PageBuildingOpts {
  seed?: number;
  /** the facade's base colour (default: the look's ground, lifted) */
  wall?: Col;
  /** the roof face's visible rise and the side face's visible width (art px; 0 none): a projection's numbers */
  roof?: number; side?: number;
  /** roof shape on top of the facade: 'flat' (a parapet), 'gable', 'page' (a folded top-right corner) */
  top?: 'flat' | 'gable' | 'page';
  /** text lines: rows, line height and the text lines' colour (`unlit`; at night, a lit window colour) */
  rows?: number; lineH?: number; unlit?: Col;
  /** words of a given row (widths in line heights, from the left), e.g. a motif phrase; `tag` names it in data */
  rowWords?: (row: number) => { widths: number[]; tag: string } | undefined;
  /** a doorway at the foot (where a road arrives) */
  door?: boolean;
  /** which side face the camera sees (default the right one: the camera stands right of the building) */
  sideRight?: boolean;
  /** a heading (a thicker, shorter first line; default with 4+ rows) and a picture block on the page (default by seed) */
  heading?: boolean; image?: boolean;
  /** shares of dim and of brighter lines (default 0.15 and 0.08): no two windows alike */
  dim?: number; bright?: number;
  /** the folded corner's size for top 'page', as a share of the facade's width (default 0.3) */
  ear?: number;
}
/**
 * A page building: a sheet of text standing up, whose windows are its lines. Front facade (the page) + an oblique
 * roof face (we see the town from above) + a side face, all three from faces(): the roof catches the key light,
 * the front sits a step darker so its lit lines read, the side away from the light darkest; the roof's edge shades
 * the top of the page, the page's edge on the light's side catches it, and a tight dark line runs where the building
 * stands (a little of it falls on the ground just under the content box, in the bake's margin). A big folded corner
 * (top 'page'), a heading and a picture block make it a page, not an office block. The text lines are painted at
 * their own brightness (no two windows alike); their rects come back in art.data.lines (art px, from the content's
 * top-left) so the scene can light some per frame (st.rect, a motif). Content box: w × h, the roof inside it above
 * the facade (pass h including `roof`).
 */
export function paintPageBuilding(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: PageBuildingOpts = {}): { lines: TextLine[]; face: [number, number, number, number] } {
  const rnd = mulberry32((o.seed ?? 1) * 977 + 13);
  const roof = o.roof ?? Math.round(w * 0.28), side = o.side ?? Math.round(w * 0.16);
  const right = o.sideRight ?? true;
  const fx = right ? 0 : side, fw = w - side, fy = roof, fh = h - roof;
  const wall = o.wall ?? l.hex.mat.wall;
  const top = o.top ?? 'flat';
  const F = faces(l, wall, { sideRight: right });
  // side face
  const sx = right ? fw : 0;
  const sp = right
    ? polyPath([[sx, fy], [sx + side, fy - roof], [sx + side, fy + fh - roof], [sx, fy + fh]])
    : polyPath([[side, fy], [0, fy - roof], [0, fy + fh - roof], [side, fy + fh]]);
  c.fillStyle = css(F.side); c.fill(sp);
  // (the side sinks toward the ground)
  { const g = c.createLinearGradient(0, fy + fh * 0.4, 0, fy + fh); g.addColorStop(0, css(l.shadow, 0)); g.addColorStop(1, css(l.shadow, 0.28)); c.fillStyle = g; c.fill(sp); }
  // roof face: the facade's top edge pushed back, lit
  const rx0 = fx, rx1 = fx + fw, dx = right ? side : -side;
  const ear = top === 'page' ? Math.min(fw * (o.ear ?? 0.3), fh * 0.3) : 0;
  if (top === 'gable') {
    const peak = Math.min(roof, fw * 0.45);
    const gp = polyPath([[rx0, fy], [rx1, fy], [rx1 + dx * 0.6, fy - peak * 0.5], [(rx0 + rx1) / 2 + dx * 0.5, fy - peak], [rx0 + dx * 0.4, fy - peak * 0.5]]);
    c.fillStyle = css(F.top); c.fill(gp);
    c.fillStyle = css(mixh(F.top, F.front, 0.55)); c.fill(polyPath([[(rx0 + rx1) / 2, fy], [rx1, fy], [rx1 + dx * 0.6, fy - peak * 0.5], [(rx0 + rx1) / 2 + dx * 0.5, fy - peak]]));
  } else {
    const rx1e = rx1 - ear; // a page's top edge stops where its corner folds
    const rp = polyPath([[rx0, fy], [rx1e, fy], [rx1e + dx, fy - roof], [rx0 + dx, fy - roof]]);
    c.fillStyle = css(F.top); c.fill(rp);
    if (top === 'flat' && roof > 5) {
      // the parapet's back edge in shade (a thin band), and now and then a roof box (a stair housing, a tank)
      c.fillStyle = css(mixh(F.top, F.front, 0.45));
      c.fill(polyPath([[rx0 + dx, fy - roof], [rx1 + dx, fy - roof], [rx1 + dx * 0.88, fy - roof * 0.88], [rx0 + dx * 0.95, fy - roof * 0.88]]));
      if (rnd() < 0.45 && fw > 30) {
        const bw = fw * (0.18 + rnd() * 0.14), bx = rx0 + fw * (0.2 + rnd() * 0.45) + dx * 0.4, by = fy - roof * 0.4, bh = Math.max(3, roof * 0.55);
        c.fillStyle = css(F.front); c.fillRect(bx, by - bh, bw, bh);
        c.fillStyle = css(F.top); c.fill(polyPath([[bx, by - bh], [bx + bw, by - bh], [bx + bw + dx * 0.18, by - bh - roof * 0.18], [bx + dx * 0.18, by - bh - roof * 0.18]]));
      }
    }
    // the lit front edge of the roof (where the moon or the sun catches it)
    c.fillStyle = css(F.edge); c.fillRect(rx0, fy - Math.max(1.2, roof * 0.08), rx1e - rx0, Math.max(1.2, roof * 0.08));
  }
  // facade: the page (its top-right corner folded for 'page')
  const rad = Math.min(8, fw * 0.06);
  const facePath = ear > 0
    ? polyPath([[fx, fy], [fx + fw - ear, fy], [fx + fw, fy + ear], [fx + fw, fy + fh], [fx, fy + fh]])
    : rr(fx, fy, fw, fh, [rad, rad, 3, 3]);
  formFill(c, facePath, F.front, l, fx, fy, fw, fh, { shadow: 0.04, light: l.night > 0.5 ? 0 : 0.015, grad: l.night > 0.5 ? 0.22 : 0.55, litCol: l.night > 0.5 ? F.front : undefined });
  if (ear > 0) { // the flap: the page's back, lit, folded down over the face, with its shadow
    c.fillStyle = css(mixh(F.front, l.shadow, 0.35));
    c.fill(polyPath([[fx + fw - ear, fy + ear * 0.12], [fx + fw - ear * 0.12, fy + ear * 1.1], [fx + fw - ear * 1.05, fy + ear * 1.12]]));
    c.fillStyle = css(mixh(F.top, l.keyc, 0.2));
    c.fill(polyPath([[fx + fw - ear, fy], [fx + fw, fy + ear], [fx + fw - ear, fy + ear]]));
  }
  // the roof's edge casts a thin shadow down the top of the page, and the page sinks where it meets the ground
  { const es = clamp(fh * 0.014, 2, 6), g1 = c.createLinearGradient(0, fy + es, 0, fy + es * 4), g2 = c.createLinearGradient(0, fy + fh * 0.92, 0, fy + fh);
    g1.addColorStop(0, css(l.shadow, 0.16)); g1.addColorStop(1, css(l.shadow, 0)); g2.addColorStop(0, css(l.shadow, 0)); g2.addColorStop(1, css(l.shadow, 0.3));
    c.save(); c.clip(facePath);
    c.fillStyle = css(l.shadow, 0.3); c.fillRect(fx, fy, fw - ear, es);
    c.fillStyle = g1; c.fillRect(fx, fy + es, fw - ear, es * 3);
    c.fillStyle = g2; c.fillRect(fx, fy + fh * 0.92, fw, fh * 0.08);
    c.restore(); }
  // where it stands: a tight dark line along the foot of the page and of the side, inside that softer sink, and a
  // little of it on the ground just under the page (in the bake's margin)
  { const ct = clamp(fh * 0.01, 1.4, 3.5), g = c.createLinearGradient(0, fy + fh, 0, fy + fh + 4);
    c.fillStyle = css(l.shadow, 0.5);
    c.save(); c.clip(facePath); c.fillRect(fx, fy + fh - ct, fw, ct); c.restore();
    if (side > 0) c.fill(right ? polyPath([[sx, fy + fh - ct], [sx + side, fy + fh - roof - ct], [sx + side, fy + fh - roof], [sx, fy + fh]]) : polyPath([[side, fy + fh - ct], [0, fy + fh - roof - ct], [0, fy + fh - roof], [side, fy + fh]]));
    g.addColorStop(0, css(l.shadow, 0.3)); g.addColorStop(1, css(l.shadow, 0)); c.fillStyle = g; c.fillRect(fx, fy + fh, fw, 4); }
  // an edge of light down the page's edge on the light's side
  if (Math.abs(l.L[0]) > 0.15) {
    const ew = clamp(fw * 0.012, 1.2, 2.4), g = c.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, css(F.edge, 0.7)); g.addColorStop(1, css(F.edge, 0.15));
    c.save(); c.clip(facePath); c.fillStyle = g; c.fillRect(l.L[0] > 0 ? fx + fw - ew : fx, fy, ew, fh); c.restore();
  }
  // the text: lines of word-bars, like a printed page; a heading, a picture
  const lineH = o.lineH ?? Math.max(5, Math.round(fw * 0.075));
  const marginX = Math.max(4, fw * 0.12), y0 = fy + Math.max(6, fh * 0.07) + (ear > 0 ? ear * 0.35 : 0);
  const maxRows = Math.floor((fh * (o.door ? 0.76 : 0.88) - (y0 - fy)) / (lineH * 1.9));
  const rows = Math.min(o.rows ?? maxRows, maxRows);
  const lines: TextLine[] = [];
  // (a line that is not lit still reads on the page: where the light brings it to the page's own value, a step under it)
  const lumOf = (col: Col) => { const n = parseInt(hex(col).slice(1), 16); return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
  const unlit0 = o.unlit ?? mixh(wall, l.shadow, 0.45), unlit = o.unlit === undefined && Math.abs(lumOf(unlit0) - lumOf(F.front)) < 0.05 ? mixs(F.front, l.shadow, 0.3) : unlit0;
  const dim = o.dim ?? 0.15, bright = o.bright ?? 0.08;
  const heading = (o.heading ?? rows >= 4) && rows >= 2;
  const image = (o.image ?? rnd() < 0.35) && rows >= 7 && fw > 24;
  const imgRow = image ? 1 + Math.floor(rnd() * Math.max(1, rows - 5)) : -1, imgRows = 3;
  const avail = fw - 2 * marginX - (ear > 0 ? ear * 0.2 : 0);
  let r = 0;
  for (let row = 0; row < rows; row++) {
    const y = y0 + row * lineH * 1.9;
    if (image && row >= imgRow && row < imgRow + imgRows) {
      if (row === imgRow) { // a picture on the page: a framed block with a hill and a sun, in the page's own values
        const iw = avail * (0.55 + rnd() * 0.3), ih = lineH * 1.9 * imgRows - lineH * 0.9, ix = fx + marginX;
        c.fillStyle = css(mixh(unlit, F.front, 0.62)); c.beginPath(); c.roundRect(ix, y, iw, ih, lineH * 0.35); c.fill();
        c.fillStyle = css(mixh(unlit, F.front, 0.25));
        c.beginPath(); c.moveTo(ix, y + ih); c.lineTo(ix + iw * 0.38, y + ih * 0.42); c.lineTo(ix + iw * 0.62, y + ih * 0.7); c.lineTo(ix + iw * 0.78, y + ih * 0.52); c.lineTo(ix + iw, y + ih); c.closePath(); c.fill();
        c.beginPath(); c.arc(ix + iw * 0.75, y + ih * 0.28, Math.max(1, ih * 0.14), 0, Math.PI * 2); c.fill();
      }
      continue;
    }
    const given = row === 0 && heading ? undefined : o.rowWords?.(r);
    const isHead = row === 0 && heading;
    const lh = isHead ? lineH * 1.5 : lineH, yy = isHead ? y - lineH * 0.35 : y;
    const lw = isHead ? avail * (0.45 + rnd() * 0.25) : given ? avail * (0.85 + rnd() * 0.15) : row === rows - 1 || rnd() < 0.15 ? avail * (0.35 + rnd() * 0.4) : avail * (0.82 + rnd() * 0.18);
    const words: [number, number][] = [];
    let x = 0;
    if (given) for (const g of given.widths) { const ww = Math.min(avail - x, g * lineH); if (ww > 1) words.push([x, x + ww]); x += ww + lineH * 0.7; }
    while (x < lw - 4) {
      const ww = Math.min(lw - x, lh * (isHead ? 2.2 + rnd() * 2 : 1.3 + rnd() * 3.2));
      words.push([x, x + ww]);
      x += ww + lineH * 0.7;
    }
    const q = rnd(), k = given || isHead ? 1.1 : q < dim ? 0.45 : q > 1 - bright ? 1.3 : 0.82 + 0.22 * rnd();
    const tl: TextLine = { x: fx + marginX, y: yy, w: lw, h: lh, words, tag: given?.tag, k };
    lines.push(tl);
    if (!isHead) r++;
    c.fillStyle = css(k < 1 ? mixh(unlit, F.front, (1 - k) * 0.9) : mixh(unlit, l.hex.paper, (k - 1) * 1.1));
    for (const [a, b] of words) { c.beginPath(); c.roundRect(tl.x + a, yy, b - a, lh, lh * 0.35); c.fill(); }
  }
  if (o.door) {
    // the door: a frame a step off the page, a dark leaf, a fanlight lit from inside, a step
    const dw = Math.max(8, fw * 0.2), dh = Math.max(12, fh * 0.12), dx0 = fx + fw / 2 - dw / 2, dy0 = fy + fh - dh, fr = Math.max(1.5, dw * 0.08), step = Math.max(1.5, fh * 0.008);
    c.fillStyle = css(mixs(F.front, F.edge, 0.3)); c.beginPath(); c.roundRect(dx0 - fr, dy0 - fr, dw + 2 * fr, dh + fr, [dw / 2 + fr, dw / 2 + fr, 0, 0]); c.fill();
    c.fillStyle = css(mixh(F.front, l.shadow, 0.6));
    c.beginPath(); c.roundRect(dx0, dy0, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fill();
    c.fillStyle = css(l.hex.mat.lamp, 0.35 + 0.55 * l.night); c.beginPath(); c.arc(fx + fw / 2, dy0 + dw / 2, dw * 0.32, Math.PI, Math.PI * 2); c.fill();
    c.fillStyle = css(mixs(F.front, F.edge, 0.4)); c.fillRect(dx0 - fr * 2, fy + fh - step, dw + fr * 4, step);
  }
  return { lines, face: [fx, fy, fw, fh] };
}

/** A small house (yours): a gable roof with its courses and the slope toward the light lit, a chimney, a warm window
 * that glows from inside in its frame, a door with a step; the eaves' shadow on the wall, and the dark where the wall
 * meets the ground. Content w × h, anchored at its foot. */
export function paintHouse(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { wall?: Col; roofCol?: Col; windowCol?: Col } = {}) {
  const wall = o.wall ?? l.hex.mat.wall, roofCol = o.roofCol ?? l.hex.mat.roof;
  const bodyY = h * 0.42, bw = w * 0.84, bx = (w - bw) / 2, bh = h - bodyY, right = l.L[0] > 0;
  const down = (y0: number, y1: number, a: string, b: string) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  // chimney behind the roof: a front, a side toward the light, a cap
  { const cx = bx + bw * 0.68, cy = h * 0.1, cw = bw * 0.11, ch = h * 0.25, cc = mixh(roofCol, l.shadow, 0.35);
    c.fillStyle = css(cc); c.fillRect(cx, cy, cw, ch);
    c.fillStyle = css(mixs(cc, l.keyc, 0.2)); c.fillRect(right ? cx + cw * 0.6 : cx, cy, cw * 0.4, ch);
    c.fillStyle = css(mixs(cc, l.keyc, 0.38)); c.fillRect(cx - cw * 0.1, cy, cw * 1.2, Math.max(2, ch * 0.1)); }
  const body = rr(bx, bodyY, bw, bh, [4, 4, 6, 6]);
  formFill(c, body, wall, l, bx, bodyY, bw, bh, { shadow: 0.12 });
  const roof = smooth([[0, bodyY + 4], [w / 2, h * 0.04], [w, bodyY + 4], [w * 0.5, bodyY + 1]], true, 0.12);
  formFill(c, roof, roofCol, l, 0, 0, w, bodyY, { shadow: 0.1 });
  // the roof: courses of tiles, the slope toward the light lit along its edge
  c.save(); c.clip(roof);
  { const g = c.createLinearGradient(w / 2, 0, right ? w : 0, 0); g.addColorStop(0, css(mixs(roofCol, l.keyc, 0.5), 0)); g.addColorStop(1, css(mixs(roofCol, l.keyc, 0.5), 0.2)); c.fillStyle = g; c.fillRect(right ? w / 2 : 0, 0, w / 2, bodyY + 4); }
  for (let y = bodyY * 0.86; y > h * 0.1; y -= Math.max(5, bodyY * 0.15)) { c.fillStyle = css(l.shadow, 0.3); c.fillRect(0, y, w, 1.4); c.fillStyle = css(mixs(roofCol, l.keyc, 0.4), 0.22); c.fillRect(0, y + 1.4, w, 1.1); }
  c.strokeStyle = css(mixs(roofCol, l.keyc, 0.45), 0.8); c.lineWidth = Math.max(3, h * 0.022);
  c.beginPath(); c.moveTo(w / 2, h * 0.04); c.lineTo(right ? w : 0, bodyY + 4); c.stroke();
  c.restore();
  const win = o.windowCol ?? l.hex.mat.lamp;
  const ww = bw * 0.34, wh = bh * 0.36, wx = bx + bw * 0.12, wy = bodyY + bh * 0.22, fc = mixh(wall, l.shadow, 0.5);
  // the wall: faint courses, the eaves' shadow (a band with an edge, a softer one under it), the dark at the ground,
  // and by night the window's glow on the wall around it
  c.save(); c.clip(body);
  c.fillStyle = css(l.shadow, 0.06); for (let y = bodyY + bh * 0.3; y < h - 2; y += Math.max(6, bh * 0.15)) c.fillRect(bx, y, bw, 1.2);
  const es = Math.max(3, h * 0.03);
  c.fillStyle = css(l.shadow, 0.38); c.fillRect(bx, bodyY, bw, es + 2);
  c.fillStyle = down(bodyY + es + 2, bodyY + es * 3 + 2, css(l.shadow, 0.2), css(l.shadow, 0)); c.fillRect(bx, bodyY + es + 2, bw, es * 2);
  c.fillStyle = down(h - bh * 0.14, h, css(l.shadow, 0), css(l.shadow, 0.3)); c.fillRect(bx, h - bh * 0.14, bw, bh * 0.14);
  if (l.night > 0.3) { const g = c.createRadialGradient(wx + ww / 2, wy + wh / 2, Math.min(ww, wh) * 0.4, wx + ww / 2, wy + wh / 2, ww * 1.15); g.addColorStop(0, css(win, 0.3 * l.night)); g.addColorStop(1, css(win, 0)); c.fillStyle = g; c.fillRect(bx, bodyY, bw, bh); }
  c.restore();
  // the window: its frame, the panes lit from inside (brightest low in the middle, a pelmet's shade along the top),
  // the bars, a sill with its shadow
  c.fillStyle = css(fc); c.beginPath(); c.roundRect(wx - 3, wy - 3, ww + 6, wh + 6, 5); c.fill();
  { const g = c.createRadialGradient(wx + ww / 2, wy + wh * 0.62, 0, wx + ww / 2, wy + wh * 0.62, ww * 0.75); g.addColorStop(0, css(mixs(win, l.hex.paper, 0.5))); g.addColorStop(1, css(win)); c.fillStyle = g; }
  c.beginPath(); c.roundRect(wx, wy, ww, wh, 3); c.fill();
  c.fillStyle = css(mixs(win, wall, 0.3), 0.55); c.fillRect(wx, wy, ww, wh * 0.16);
  c.fillStyle = css(fc); c.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); c.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
  const sill = Math.max(2.5, h * 0.014);
  c.fillStyle = css(mixs(wall, l.keyc, 0.3)); c.fillRect(wx - 5, wy + wh + 3, ww + 10, sill);
  c.fillStyle = css(l.shadow, 0.3); c.fillRect(wx - 4, wy + wh + 3 + sill, ww + 8, 2);
  // the door: its frame, a leaf darker toward its foot, a panel, a knob, a step
  const dw = bw * 0.2, dh = bh * 0.55, dx = bx + bw * 0.66, dc = mixh(roofCol, l.shadow, 0.45);
  c.fillStyle = css(mixs(wall, l.keyc, 0.22)); c.beginPath(); c.roundRect(dx - 2.5, h - dh - 2.5, dw + 5, dh + 2.5, [dw / 2 + 2.5, dw / 2 + 2.5, 0, 0]); c.fill();
  c.fillStyle = down(h - dh, h, css(mixs(dc, l.keyc, 0.12)), css(dc)); c.beginPath(); c.roundRect(dx, h - dh, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fill();
  c.strokeStyle = css(l.shadow, 0.3); c.lineWidth = 1.2; c.beginPath(); c.roundRect(dx + dw * 0.18, h - dh * 0.8, dw * 0.64, dh * 0.64, [dw * 0.32, dw * 0.32, 2, 2]); c.stroke();
  c.fillStyle = css(win); c.beginPath(); c.arc(dx + dw * (right ? 0.22 : 0.78), h - dh * 0.42, Math.max(1.2, dw * 0.07), 0, Math.PI * 2); c.fill();
  c.fillStyle = css(mixs(wall, l.keyc, 0.35)); c.fillRect(dx - 5, h - sill, dw + 10, sill);
  return { window: [wx, wy, ww, wh] as [number, number, number, number] };
}

/** A document card: paper, rounded corners, a title bar and lines of text as bars (no fake readable text). */
export function paintCard(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { paper?: Col; ink?: Col; lines?: number; title?: boolean; seed?: number; accent?: Col } = {}) {
  const paper = o.paper ?? paleAt(l, l.hex.paper), ink = o.ink ?? mixh(l.hex.ink, paper, 0.55), r = Math.min(w, h) * 0.06;
  const p = rr(0, 0, w, h, r);
  formFill(c, p, paper, l, 0, 0, w, h, { shadow: 0.035, light: 0.01, grad: 0.35 });
  const rnd = mulberry32(o.seed ?? 5), m = w * 0.1, lh = Math.max(4, h * 0.045);
  let y = h * 0.12;
  if (o.title ?? true) { c.fillStyle = css(o.accent ?? ink); c.beginPath(); c.roundRect(m, y, w * (0.35 + rnd() * 0.2), lh * 1.5, lh * 0.5); c.fill(); y += lh * 3.2; }
  const n = o.lines ?? Math.floor((h - y - m) / (lh * 2));
  c.fillStyle = css(ink, 0.8);
  for (let i = 0; i < n; i++) {
    const lw = (w - 2 * m) * (i === n - 1 ? 0.45 + rnd() * 0.3 : 0.8 + rnd() * 0.2);
    c.beginPath(); c.roundRect(m, y, lw, lh, lh * 0.45); c.fill();
    y += lh * 2;
  }
}

// ------------------------------------------------------------------------------------------------------------
// The crystal vault (the picture of the model) and the lens
// ------------------------------------------------------------------------------------------------------------
/** The crystal's own colour (Act III's cyan light): the same vault in every act. */
export const CRYSTAL_TINT = ACTS.III.accents[0];
/** The crystal's outline in its content box (a quartz point: hexagonal prism with a faceted top and foot). */
export function crystalOutline(w: number, h: number): Pt[] {
  return [[w * 0.5, 0], [w * 0.9, h * 0.2], [w, h * 0.3], [w, h * 0.78], [w * 0.5, h], [0, h * 0.78], [0, h * 0.3], [w * 0.1, h * 0.2]];
}
/**
 * The crystal vault: cool, faceted, premium, lit from inside. Facets in 3-4 values of the act's cool light, edge
 * glints, an inner glow; `inner` paints a miniature (the town, a page) inside it, blurred like a lossy copy
 * (`innerBlur` art px). Draw it with gain ~1.15 and a live glow (crystalGlow in live.ts) for the light inside.
 */
export function paintCrystal(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { tint?: Col; inner?: (c: CanvasRenderingContext2D, w: number, h: number) => void; innerBlur?: number } = {}) {
  const tint = o.tint ?? CRYSTAL_TINT; // the model is cool in every act: its own colour, not the act's first accent
  const out = crystalOutline(w, h), body = polyPath(out);
  const deep = mixh(tint, l.ink, 0.72), mid = mixh(tint, l.ink, 0.45), bright = mixh(tint, '#FFFFFF', 0.35);
  // body
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, mid); g.addColorStop(1, deep);
  c.fillStyle = g; c.fill(body);
  // the miniature, inside, soft
  c.save(); c.clip(body);
  if (o.inner) {
    c.save();
    c.filter = `blur(${o.innerBlur ?? 3}px)`;
    c.globalAlpha = 0.85;
    o.inner(c, w, h);
    c.restore();
  }
  // inner light
  const ig = c.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, w * 0.62);
  ig.addColorStop(0, css(bright, 0.75)); ig.addColorStop(0.55, css(tint, 0.25)); ig.addColorStop(1, css(tint, 0));
  c.fillStyle = ig; c.fillRect(0, 0, w, h);
  // facets: three faces of the prism, the top's facets, the foot
  const facet = (pts: Pt[], col: Col, a: number) => { c.fillStyle = css(col, a); c.fill(polyPath(pts)); };
  const litLeft = l.L[0] < 0;
  facet([[0, h * 0.3], [w * 0.3, h * 0.36], [w * 0.3, h * 0.86], [0, h * 0.78]], litLeft ? bright : deep, litLeft ? 0.32 : 0.38);
  facet([[w, h * 0.3], [w * 0.7, h * 0.36], [w * 0.7, h * 0.86], [w, h * 0.78]], litLeft ? deep : bright, litLeft ? 0.38 : 0.32);
  facet([[w * 0.3, h * 0.36], [w * 0.7, h * 0.36], [w * 0.7, h * 0.86], [w * 0.3, h * 0.86]], tint, 0.12);
  facet([[w * 0.5, 0], [w * 0.1, h * 0.2], [0, h * 0.3], [w * 0.3, h * 0.36]], bright, 0.42);
  facet([[w * 0.5, 0], [w * 0.3, h * 0.36], [w * 0.7, h * 0.36]], '#FFFFFF', 0.22);
  facet([[w * 0.5, 0], [w * 0.7, h * 0.36], [w, h * 0.3], [w * 0.9, h * 0.2]], mid, 0.3);
  facet([[0, h * 0.78], [w * 0.3, h * 0.86], [w * 0.5, h], [w * 0.7, h * 0.86], [w, h * 0.78], [w * 0.5, h]], deep, 0.5);
  c.restore();
  // edges: thin light lines, brighter toward the light
  c.lineJoin = 'round';
  c.strokeStyle = css(bright, 0.85); c.lineWidth = Math.max(1.5, w * 0.012);
  c.stroke(body);
  c.strokeStyle = css('#FFFFFF', 0.45); c.lineWidth = Math.max(1, w * 0.007);
  c.beginPath();
  for (const [a, b] of [[[w * 0.3, h * 0.36], [w * 0.3, h * 0.86]], [[w * 0.7, h * 0.36], [w * 0.7, h * 0.86]], [[w * 0.3, h * 0.36], [w * 0.7, h * 0.36]], [[w * 0.5, 0], [w * 0.3, h * 0.36]], [[w * 0.5, 0], [w * 0.7, h * 0.36]], [[0, h * 0.3], [w * 0.3, h * 0.36]], [[w, h * 0.3], [w * 0.7, h * 0.36]]] as [Pt, Pt][]) {
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
  }
  c.stroke();
  // a glint just inside the lit top edge, lying along it
  const ea = Math.atan2(0.2 * h, 0.4 * w), gx = litLeft ? w * 0.29 : w * 0.71, gy = h * 0.105 + Math.max(2.2, w * 0.03);
  c.save(); c.clip(body);
  c.fillStyle = css('#FFFFFF', 0.9);
  c.beginPath(); c.ellipse(gx, gy, w * 0.075, Math.max(1, w * 0.011), litLeft ? -ea : ea, 0, Math.PI * 2); c.fill();
  c.restore();
  return { outline: out };
}

/** A magnifying lens: a thick rim with a lit edge and a short handle (the glass itself is drawn live). Content
 * box 2r+handle; data.centre = the glass centre, data.r = its radius. */
export function paintLens(c: CanvasRenderingContext2D, r: number, l: Look, o: { rim?: Col; handle?: number; angle?: number } = {}) {
  const rimCol = o.rim ?? mixh(l.hex.ink, l.hex.paper, 0.3), hl = o.handle ?? r * 1.1, a = o.angle ?? Math.PI * 0.75;
  const cx = r + 10, cy = r + 10;
  // handle
  const hx = cx + Math.cos(a) * (r + 6), hy = cy + Math.sin(a) * (r + 6);
  c.save(); c.translate(hx, hy); c.rotate(a);
  const hp = rr(0, -r * 0.12, hl, r * 0.24, r * 0.12);
  formFill(c, hp, mixh(l.hex.ink, l.hex.fill, 0.45), l, 0, -r * 0.12, hl, r * 0.24);
  c.fillStyle = css(rimCol); c.fillRect(-2, -r * 0.14, r * 0.18, r * 0.28);
  c.restore();
  // rim
  const ring = new Path2D(); ring.arc(cx, cy, r + 8, 0, Math.PI * 2); ring.arc(cx, cy, r - 2, 0, Math.PI * 2, true);
  formFill(c, ring, rimCol, l, cx - r - 8, cy - r - 8, 2 * r + 16, 2 * r + 16, { shadow: 0.03, light: 0.01 });
  return { centre: [cx, cy] as Pt, r };
}

// ------------------------------------------------------------------------------------------------------------
// A small machine vocabulary
// ------------------------------------------------------------------------------------------------------------
/** A conveyor: a belt over rollers on a frame with legs. The belt's moving marks are live (beltMarks). */
export function paintConveyor(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { frame?: Col; belt?: Col } = {}) {
  const frame = o.frame ?? l.hex.accents[1] ?? '#F2B84B', belt = o.belt ?? mixh(l.hex.ink, l.hex.ground, 0.25);
  const bh = h * 0.22;
  for (const x of [w * 0.12, w * 0.88]) { const leg = rr(x - w * 0.02, bh, w * 0.04, h - bh, 4); formFill(c, leg, mixh(frame, l.shadow, 0.25), l, x - w * 0.02, bh, w * 0.04, h - bh); }
  const bp = rr(0, 0, w, bh, bh / 2);
  formFill(c, bp, belt, l, 0, 0, w, bh, { shadow: 0.2 });
  const side = rr(w * 0.02, bh * 0.55, w * 0.96, bh * 0.45, bh * 0.2);
  formFill(c, side, frame, l, 0, bh * 0.55, w, bh * 0.45);
  const n = Math.max(3, Math.round(w / (bh * 1.6)));
  for (let i = 0; i < n; i++) {
    const x = bh / 2 + (i * (w - bh)) / (n - 1);
    c.fillStyle = css(mixh(frame, l.shadow, 0.5)); c.beginPath(); c.arc(x, bh * 0.77, bh * 0.12, 0, Math.PI * 2); c.fill();
    c.fillStyle = css(mixs(frame, l.keyc, 0.4), 0.7); c.beginPath(); c.arc(x - bh * 0.03, bh * 0.74, bh * 0.04, 0, Math.PI * 2); c.fill();
  }
  // the light along the belt's top run and the rail's top edge; the rail's shadow on the legs; a foot under each leg
  c.fillStyle = css(mixs(belt, l.keyc, 0.3), 0.7); c.fillRect(bh / 2, 0, w - bh, Math.max(1.2, bh * 0.07));
  c.fillStyle = css(mixs(frame, l.keyc, 0.45), 0.8); c.fillRect(w * 0.02 + bh * 0.2, bh * 0.55, w * 0.96 - bh * 0.4, Math.max(1.2, bh * 0.06));
  for (const x of [w * 0.12, w * 0.88]) {
    c.fillStyle = css(l.shadow, 0.35); c.fillRect(x - w * 0.02, bh, w * 0.04, Math.min(h - bh, bh * 0.5));
    c.fillStyle = css(mixh(frame, l.shadow, 0.45)); c.fill(rr(x - w * 0.035, h - Math.max(3, h * 0.04), w * 0.07, Math.max(3, h * 0.04), 2));
  }
}
/** A press: two pillars, a top beam and a base plate (the ram is separate: paintPressRam). */
export function paintPress(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { col?: Col } = {}) {
  const col = o.col ?? l.hex.accents[0] ?? '#E8553E';
  const pw = w * 0.12, beam = h * 0.14, base = h * 0.1;
  for (const x of [0, w - pw]) formFill(c, rr(x, beam * 0.5, pw, h - beam * 0.5 - base * 0.5, 6), mixh(col, l.shadow, 0.15), l, x, 0, pw, h);
  // (the beam's shadow on the pillars under it)
  for (const x of [0, w - pw]) { const g = c.createLinearGradient(0, beam, 0, beam * 1.7); g.addColorStop(0, css(l.shadow, 0.4)); g.addColorStop(1, css(l.shadow, 0)); c.fillStyle = g; c.fillRect(x, beam, pw, beam * 0.7); }
  formFill(c, rr(0, 0, w, beam, beam * 0.3), col, l, 0, 0, w, beam);
  formFill(c, rr(-w * 0.03, h - base, w * 1.06, base, base * 0.3), mixh(col, l.ink, 0.45), l, 0, h - base, w, base);
  // the light along the beam's top and the base's, the beam's bolts, the base's dark foot
  c.fillStyle = css(mixs(col, l.keyc, 0.5), 0.8); c.fillRect(beam * 0.3, 0, w - beam * 0.6, Math.max(1.5, beam * 0.07));
  c.fillStyle = css(mixs(mixh(col, l.ink, 0.45), l.keyc, 0.35), 0.8); c.fillRect(-w * 0.03 + base * 0.3, h - base, w * 1.06 - base * 0.6, Math.max(1.5, base * 0.08));
  c.fillStyle = css(l.shadow, 0.35); c.fillRect(-w * 0.03 + base * 0.3, h - Math.max(2, base * 0.16), w * 1.06 - base * 0.6, Math.max(2, base * 0.16));
  for (let i = 0; i < 4; i++) { const bx = w * (0.14 + 0.24 * i), r = Math.max(1.5, beam * 0.09); c.fillStyle = css(mixh(col, l.shadow, 0.5)); c.beginPath(); c.arc(bx, beam * 0.5, r, 0, Math.PI * 2); c.fill(); c.fillStyle = css(mixs(col, l.keyc, 0.5), 0.8); c.beginPath(); c.arc(bx - r * 0.3, beam * 0.5 - r * 0.3, r * 0.4, 0, Math.PI * 2); c.fill(); }
}
/** The press's ram: a rod and its block (the content's top is the rod's top), a lit top edge and a dark plate under the block. */
export function paintPressRam(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { col?: Col } = {}) {
  const col = o.col ?? mixh(l.hex.paper, l.hex.ink, 0.35);
  formFill(c, rr(w * 0.38, 0, w * 0.24, h * 0.7, 6), col, l, w * 0.38, 0, w * 0.24, h * 0.7);
  formFill(c, rr(0, h * 0.62, w, h * 0.38, h * 0.1), mixh(col, l.keyc, 0.1), l, 0, h * 0.62, w, h * 0.38);
  c.fillStyle = css(mixs(col, l.keyc, 0.55), 0.8); c.fillRect(h * 0.1, h * 0.62, w - h * 0.2, Math.max(1.5, h * 0.02));
  c.fillStyle = css(l.shadow, 0.4); c.fill(rr(0, h * 0.9, w, h * 0.1, [0, 0, h * 0.1, h * 0.1]));
}

// ------------------------------------------------------------------------------------------------------------
// The kitchen
// ------------------------------------------------------------------------------------------------------------
/**
 * A retro toaster seen from the front, a little from above: a chrome body (a bright band, the room's reflection,
 * a warm floor reflection), two slots on its top face, a lever slot on its side, a dial, feet. Content w × h,
 * anchored at its feet. data: slots (centre x of each, the top face's y), lever (x, y top, y bottom), dial (x, y, r).
 * part 'back' paints only the top face with its slots and 'front' everything else: draw back, the toast, front,
 * and the toast sits in its slot.
 */
export function paintToaster(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { body?: Col; accent?: Col; part?: 'all' | 'back' | 'front' } = {}) {
  const body = o.body ?? paleAt(l, mixh(l.hex.paper, l.hex.fill, 0.35)), accent = o.accent ?? l.hex.accents[0] ?? '#E8553E';
  const topH = h * 0.16, feet = h * 0.06, bh = h - feet, part = o.part ?? 'all';
  // (what is mixed into a body of the painter's own, its top face and the window's bars, follows it into the night)
  const pale = (col: Col) => (o.body ? hex(col) : paleAt(l, col));
  const slots: number[] = [];
  const topFace = () => {
    c.fillStyle = css(mixh(body, pale('#FFFFFF'), 0.4)); c.beginPath(); c.roundRect(w * 0.07, topH * 0.15, w * 0.86, topH * 0.8, topH * 0.4); c.fill();
    for (const k of [0.33, 0.67]) {
      const x = w * k; slots.push(x);
      c.fillStyle = css(mixh(l.hex.ink, body, 0.15)); c.beginPath(); c.roundRect(x - w * 0.14, topH * 0.35, w * 0.28, topH * 0.36, topH * 0.18); c.fill();
      c.fillStyle = css(l.hex.accents[1] ?? '#FFD24D', 0.55); c.beginPath(); c.roundRect(x - w * 0.12, topH * 0.5, w * 0.24, topH * 0.12, topH * 0.06); c.fill();
    }
  };
  if (part === 'back') { topFace(); return { slots, top: topH * 0.5, lever: [0, 0, 0] as [number, number, number], dial: [0, 0, 0] as [number, number, number] }; }
  // the shadow under the body, between and round the feet (inside the box: the toaster sits)
  c.fillStyle = css(mixs(l.hex.shadow, l.hex.ink, 0.5), 0.6); c.beginPath(); c.roundRect(w * 0.07, bh - 3, w * 0.86, feet * 0.7 + 3, feet * 0.35); c.fill();
  // feet
  for (const x of [w * 0.16, w * 0.84]) { c.fillStyle = css(mixh(l.hex.ink, body, 0.25)); c.beginPath(); c.roundRect(x - w * 0.06, bh - 4, w * 0.12, feet + 4, 4); c.fill(); }
  // the body
  const p = rr(0, topH * 0.45, w, bh - topH * 0.45, [w * 0.22, w * 0.22, w * 0.12, w * 0.12]);
  c.save(); c.clip(p);
  // enamel in hard-edged values, the flat style's chrome: a lit shoulder, the base, the form turning under, a warm
  // floor reflection, the side away from the light; the window's reflection as two hard bars on the lit side
  const y0 = topH * 0.45, bodyH = bh - y0;
  c.fillStyle = css(body); c.fill(p);
  c.fillStyle = css(mixh(body, l.keyc, 0.38)); c.fillRect(0, y0, w, bodyH * 0.2);
  c.fillStyle = css(mixh(body, l.shadow, 0.16)); c.fillRect(0, y0 + bodyH * 0.64, w, bodyH * 0.2);
  c.fillStyle = css(mixh(body, l.hex.ground, 0.5)); c.fillRect(0, y0 + bodyH * 0.84, w, bodyH * 0.16);
  const litRight = l.L[0] > 0;
  c.fillStyle = css(mixh(body, l.shadow, 0.3)); c.fillRect(litRight ? 0 : w * 0.9, y0, w * 0.1, bodyH);
  const sx = litRight ? w * 0.66 : w * 0.22;
  c.fillStyle = css(mixh(body, pale(l.hex.paper), 0.42));
  c.beginPath(); c.roundRect(sx, y0 + bodyH * 0.1, w * 0.085, bodyH * 0.6, w * 0.04); c.fill();
  c.beginPath(); c.roundRect(sx + w * 0.115, y0 + bodyH * 0.1, w * 0.03, bodyH * 0.6, w * 0.015); c.fill();
  c.restore();
  // the top face with two slots (in 'front', the scene draws it behind the toast with part 'back')
  if (part === 'all') topFace(); else for (const k of [0.33, 0.67]) slots.push(w * k);
  // the lever slot and the dial on the front
  const lx = w * 0.88, ly0 = bh * 0.38, ly1 = bh * 0.74;
  c.fillStyle = css(mixh(l.hex.ink, body, 0.25)); c.beginPath(); c.roundRect(lx - w * 0.018, ly0, w * 0.036, ly1 - ly0, w * 0.018); c.fill();
  const dx = w * 0.14, dy = bh * 0.7, dr = w * 0.06;
  c.fillStyle = css(mixh(body, l.shadow, 0.3)); c.beginPath(); c.arc(dx, dy + 2, dr * 1.12, 0, Math.PI * 2); c.fill();
  formFill(c, (() => { const q = new Path2D(); q.arc(dx, dy, dr, 0, Math.PI * 2); return q; })(), accent, l, dx - dr, dy - dr, 2 * dr, 2 * dr);
  // a stripe of the accent along the foot
  c.fillStyle = css(accent); c.beginPath(); c.roundRect(w * 0.06, bh * 0.86, w * 0.88, bh * 0.04, bh * 0.02); c.fill();
  return { slots, top: topH * 0.5, lever: [lx, ly0, ly1] as [number, number, number], dial: [dx, dy, dr] as [number, number, number] };
}
/** The toaster's lever knob (live: it moves along the lever slot). */
export function paintKnob(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { col?: Col } = {}) {
  formFill(c, rr(0, 0, w, h, h / 2), o.col ?? mixh(l.hex.ink, l.hex.paper, 0.2), l, 0, 0, w, h);
}
/** A slice of toast: the classic bread silhouette (a domed top over a square foot), crust, toasted crumb. */
export function toastOutline(w: number, h: number): Pt[] {
  return [[w * 0.12, h], [w * 0.08, h * 0.42], [w * 0.0, h * 0.22], [w * 0.1, h * 0.04], [w * 0.5, h * 0.0], [w * 0.9, h * 0.04], [w * 1.0, h * 0.22], [w * 0.92, h * 0.42], [w * 0.88, h]];
}
export function paintToast(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { done?: number; seed?: number } = {}) {
  // bread in the look's own colours, so it sits in the room it is in, and warm under every look (its keys are the
  // look's warm ones: wood, lamp, the amber accent; never the ink or the shadow, which turn it grey at night). The
  // crust runs from the wood lifted toward amber to the wood at under half its value as it toasts; the crumb from pale
  // (paper warmed by the lamp) to amber deepened by the wood, so `done` 0 to 1 spans from barely coloured to toasted.
  // A key is taken from the look only where it is warm there (more red than green than blue): an act's second accent
  // can be a teal, a rose or a pale blue and a night act's wood a navy or a plum, and bread built from those is
  // olive or slate. Then the amber is the lamp's colour deepened, and the wood that colour deepened again and
  // darkened to a crust's brown: each deepened until its green is a set share of its red (the amber's 0.54, a crust
  // brown's 0.28), so the bread has one hue under a pale yellow lamp and under an orange one (deepened by a fixed
  // step, an orange lamp's bread is tangerine)
  const warmIn = (col: Col) => { const [r, g, b] = lin(col); return r > g * 1.15 && g > b * 1.15; };
  const deepened = (col: Col, gr: number, v: number) => {
    const q = lin(col), m = Math.max(1e-3, q[0], q[1], q[2]), p = clamp(Math.log(gr) / Math.log(clamp(q[1] / m, 0.05, 0.98)), 1, 4);
    return hex([(q[0] / m) ** p * m * v, (q[1] / m) ** p * m * v, (q[2] / m) ** p * m * v]);
  };
  const done = o.done ?? 0.6, lamp = l.hex.mat.lamp, a1 = l.hex.accents[1], pale = mixs(l.hex.paper, lamp, 0.6);
  const amber = a1 && warmIn(a1) ? a1 : deepened(lamp, 0.54, 1), wood = warmIn(l.hex.mat.wood) ? l.hex.mat.wood : deepened(lamp, 0.28, 0.45);
  const wl = lin(wood), deep = hex([wl[0] * 0.45, wl[1] * 0.45, wl[2] * 0.45]);
  const crust = mixs(mixs(wood, amber, 0.35), deep, done * 0.6), crumb = mixs(mixs(pale, amber, 0.22), mixs(amber, wood, 0.5), done);
  const outer = smooth(toastOutline(w, h), true, 0.55);
  formFill(c, outer, crust, l, 0, 0, w, h, { shadow: 0.1 });
  const iw = w * 0.82, ih = h * 0.84, ix = (w - iw) / 2, iy = h * 0.075;
  const inner = smooth(toastOutline(iw, ih).map(([x, y]) => [x + ix, y + iy] as Pt), true, 0.55);
  c.save(); c.clip(inner);
  const g = c.createRadialGradient(w * 0.5, h * 0.48, w * 0.05, w * 0.5, h * 0.5, w * 0.6);
  g.addColorStop(0, mixs(crumb, pale, 0.35)); g.addColorStop(0.65, crumb); g.addColorStop(1, mixh(crumb, crust, 0.55));
  c.fillStyle = g; c.fill(inner);
  const rnd = mulberry32(o.seed ?? 11);
  c.fillStyle = css(mixh(crumb, crust, 0.5), 0.45);
  for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(ix + rnd() * iw, iy + rnd() * ih, 1 + rnd() * w * 0.025, 1 + rnd() * w * 0.015, rnd() * 3, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return { outline: toastOutline(w, h) };
}
/** A plate seen a little from above: a rim, a well, a highlight. */
export function paintPlate(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { col?: Col } = {}) {
  const col = o.col ?? paleAt(l, l.hex.paper);
  const outer = new Path2D(); outer.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  formFill(c, outer, col, l, 0, 0, w, h, { shadow: 0.06 });
  const well = new Path2D(); well.ellipse(w / 2, h * 0.52, w * 0.33, h * 0.3, 0, 0, Math.PI * 2);
  c.fillStyle = css(mixh(col, l.shadow, 0.12)); c.fill(well);
  c.strokeStyle = css(mixh(col, l.keyc, 0.6), 0.8); c.lineWidth = 2;
  c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.46, h * 0.42, 0, Math.PI * 1.1, Math.PI * 1.65); c.stroke();
}
/** A butter knife, pointing right: a rounded blade with a lit edge, a handle. */
export function paintKnife(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { handle?: Col } = {}) {
  const steel = paleAt(l, mixh(l.hex.paper, l.hex.fill, 0.4)), handle = o.handle ?? l.hex.accents[1] ?? '#2FA39A';
  const blade = smooth([[w * 0.38, h * 0.32], [w * 0.92, h * 0.18], [w, h * 0.45], [w * 0.92, h * 0.72], [w * 0.38, h * 0.7]], true, 0.3);
  formFill(c, blade, steel, l, w * 0.38, 0, w * 0.62, h);
  formFill(c, rr(0, h * 0.25, w * 0.42, h * 0.5, h * 0.25), handle, l, 0, h * 0.25, w * 0.42, h * 0.5);
}

// ------------------------------------------------------------------------------------------------------------
// The blueprint: a floor plan as light lines
// ------------------------------------------------------------------------------------------------------------
/**
 * Re-colour a channel-coded drawing (R ink, G fine ink, B stamp) into light lines on
 * transparency: R → `line`, G → `fine` at `fineAlpha`, B dropped. Paint the coded drawing with `draw` (it gets a
 * context cleared to black); the result is an Art to draw with add 1 and a little gain.
 */
export function blueprint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, o: { line: Col; fine: Col; fineAlpha?: number; res?: number;
  /** the lines warm toward `col` along a direction (art px, from a to b: 0 at a, `k` at b): the side facing the sun */
  warm?: { col: Col; a: [number, number]; b: [number, number]; k?: number } }): Art {
  return bake(w, h, (c) => {
    const tmp = document.createElement('canvas');
    const res = (o.res ?? 1.5) * paintScale();
    tmp.width = Math.ceil(w * res); tmp.height = Math.ceil(h * res);
    const t = scaleContext2D(tmp.getContext('2d', { willReadFrequently: true })!, res);
    t.fillStyle = '#000'; t.fillRect(0, 0, w, h);
    t.save(); t.lineCap = 'round'; t.lineJoin = 'round'; draw(t); t.restore();
    const img = t.getImageData(0, 0, tmp.width, tmp.height), d = img.data;
    const L = lin(o.line), Fi = lin(o.fine), fa = o.fineAlpha ?? 0.55, wm = o.warm, Wc = wm ? lin(wm.col) : L;
    const wdx = wm ? wm.b[0] - wm.a[0] : 1, wdy = wm ? wm.b[1] - wm.a[1] : 0, wl2 = wdx * wdx + wdy * wdy || 1, wk = wm?.k ?? 0.7;
    const enc = (x: number) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055));
    const tw = tmp.width;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i]! / 255, g = (d[i + 1]! / 255) * fa;
      const a = Math.min(1, r + g * (1 - r));
      if (a <= 0) { d[i + 3] = 0; continue; }
      const k = r / Math.max(a, 1e-4);
      let cr = lerp(Fi[0], L[0], k), cg = lerp(Fi[1], L[1], k), cb = lerp(Fi[2], L[2], k);
      if (wm) {
        const px = ((i >> 2) % tw) / res, py = Math.floor((i >> 2) / tw) / res;
        const u = clamp(((px - wm.a[0]) * wdx + (py - wm.a[1]) * wdy) / wl2) * wk;
        cr = lerp(cr, Wc[0], u); cg = lerp(cg, Wc[1], u); cb = lerp(cb, Wc[2], u);
      }
      d[i] = enc(cr); d[i + 1] = enc(cg); d[i + 2] = enc(cb); d[i + 3] = Math.round(a * 255);
    }
    t.putImageData(img, 0, 0);
    c.drawImage(tmp, 0, 0, w, h);
  }, { res: o.res ?? 1.5, pad: 4, rim: 0 });
}
/** A blueprint's paper: a faint sheet of the act's fill with a lit edge and one corner curling up toward the light.
 * Draw it under the blueprint's lines, alpha ~0.3: the plan is a drawing on something, not lines in the void. */
export function paintBlueprintSheet(c: CanvasRenderingContext2D, w: number, h: number, l: Look, o: { curl?: number } = {}) {
  const k = Math.min(w, h) * (o.curl ?? 0.16);
  const body = polyPath([[0, 0], [w, 0], [w, h - k], [w - k, h], [0, h]]);
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, mixh(l.hex.fill, l.hex.ground, 0.3)); g.addColorStop(1, mixh(l.hex.ground, l.hex.shadow, 0.3));
  c.fillStyle = g; c.fill(body);
  c.strokeStyle = css(mixh(l.hex.fill, l.hex.key, 0.5), 0.7); c.lineWidth = 2; c.stroke(body);
  // the curl: the sheet's back, lit, rolled over at the bottom-right corner, its shadow under it
  c.fillStyle = css(l.hex.shadow, 0.45); c.fill(polyPath([[w, h - k], [w - k, h], [w - k * 1.15, h - k * 1.05]]));
  c.fillStyle = css(mixh(l.hex.fill, l.hex.key, 0.45)); c.fill(smooth([[w, h - k], [w - k * 0.92, h - k * 0.92], [w - k, h]], true, 0.3));
}


export { scatter } from './overlap';
