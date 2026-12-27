// The illustration kit's colour and light (part of the Nutlight kit: scenes import from './index').
// A palette becomes a Look: the same colours as hex (Canvas2D) and linear (GL), the key light as a screen direction,
// the post. Looks mix (mixLook) for a light that changes inside a scene and across a hand-over.
import { ACTS, THREAD, type ActKey, type ActTokens, type MaterialKey } from './palette';
import { DEFAULT_POST, type PostParams } from '../engine/post';
import { clamp, lerp, smoothstep, smootherstep } from '../engine/util';

export type RGB = [number, number, number];
/** A colour as the kit takes it: '#rrggbb' (sRGB) or a linear triplet (may exceed 1 to glow). */
export type Col = string | RGB;

// ---- colour maths ----
const s2l = (s: number) => (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4));
const l2s = (l: number) => (l <= 0.0031308 ? 12.92 * l : 1.055 * Math.pow(l, 1 / 2.4) - 0.055);
const BYTE_LINEAR = Array.from({ length: 256 }, (_, i) => s2l(i / 255));
const LIN_CACHE = new Map<string, RGB>();
/** How bright a colour looks, 0..1. */
export function luma(c: Col) { const [r, g, b] = lin(c); return Math.pow(0.2126 * r + 0.7152 * g + 0.0722 * b, 1 / 2.2); }
/** '#rrggbb' → linear RGB (cached). A triplet passes through. */
export function lin(c: Col): RGB {
  if (typeof c !== 'string') return c;
  let v = LIN_CACHE.get(c);
  if (!v) {
    // A tint mixed at every sample can visit hundreds of thousands
    // of colours in one video. Keep a small working set.
    if (LIN_CACHE.size >= 4096) LIN_CACHE.clear();
    const n = parseInt(c[0] === '#' ? c.slice(1) : c, 16);
    v = [BYTE_LINEAR[(n >> 16) & 255]!, BYTE_LINEAR[(n >> 8) & 255]!, BYTE_LINEAR[n & 255]!];
    LIN_CACHE.set(c, v);
  }
  return v;
}
/** Linear RGB (0..1) → '#rrggbb'. */
export function hex(c: Col): string {
  if (typeof c === 'string') return c;
  const b = (x: number) => Math.round(clamp(l2s(clamp(x)), 0, 1) * 255);
  const rgb = 0x1000000 | (b(c[0]) << 16) | (b(c[1]) << 8) | b(c[2]);
  return '#' + rgb.toString(16).slice(1);
}
/** CSS rgba() of a colour at alpha a (Canvas2D). */
export function css(c: Col, a = 1): string {
  const h = hex(c), n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
/** Mix two colours in linear light (k 0 → a, 1 → b). Returns linear. */
export function mixc(a: Col, b: Col, k: number): RGB {
  const x = lin(a), y = lin(b);
  return [lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k)];
}
/** Mix and return hex (for Canvas2D painters). */
export const mixh = (a: Col, b: Col, k: number) => hex(mixc(a, b, k));
/** Mix in sRGB (perceptual) and return hex: for value design, where "45 % toward the shadow" should look 45 %
 * darker (in linear light it looks much less: a dark mixed into linear light lifts little, a light lifts a lot). */
export function mixs(a: Col, b: Col, k: number): string {
  const x = hex(a), y = hex(b), n1 = parseInt(x.slice(1), 16), n2 = parseInt(y.slice(1), 16);
  const t = clamp(k);
  const ch = (s: number) => Math.round(lerp((n1 >> s) & 255, (n2 >> s) & 255, t));
  // Keep leading zeros without three conversions and an array per stop.
  const rgb = 0x1000000 | (ch(16) << 16) | (ch(8) << 8) | ch(0);
  return '#' + rgb.toString(16).slice(1);
}
// OKLCH: lightness, chroma and hue as the eye spaces them.
function lch(c: Col): RGB {
  const [r, g, b] = lin(c);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const u = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, v = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(u, v), (Math.atan2(v, u) * 180) / Math.PI];
}
function fromLch([L, C, H]: RGB): RGB {
  const u = C * Math.cos((H * Math.PI) / 180), v = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * u + 0.2158037573 * v) ** 3, m = (L - 0.1055613458 * u - 0.0638541728 * v) ** 3, s = (L - 0.0894841775 * u - 1.291485548 * v) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/**
 * A surface with a coloured light on it, `k` of the way from its own colour to the light's. Where the two are far apart in
 * hue it keeps its own at first, then goes over quickly: a navy panel under a lamp turns bronze and then gold. A straight
 * mix of the two is grey half way, and a turn round the colour wheel is pink. Use it wherever paint meets light.
 */
export function litBy(base: Col, light: Col, k: number): string {
  const a = lch(base), b = lch(light), t = clamp(k), rad = Math.PI / 180;
  const apart = Math.abs(((b[2] - a[2] + 540) % 360) - 180);
  const quick = lerp(t, smoothstep(0, 0.69, t), smoothstep(50, 110, apart) * clamp(a[1] / 0.05));
  const u = lerp(a[1] * Math.cos(a[2] * rad), b[1] * Math.cos(b[2] * rad), quick), v = lerp(a[1] * Math.sin(a[2] * rad), b[1] * Math.sin(b[2] * rad), quick);
  return hex(fromLch([lerp(a[0], b[0], t), Math.hypot(u, v), Math.atan2(v, u) / rad]));
}
/** The same colour with `k` times as much colour in it. Its lightness and hue stay. Mixing a blue with an orange loses it.
 * One that is already full gains nothing: past that a deep blue turns electric. */
export const vivid = (c: Col, k: number): string => { const [L, C, H] = lch(c); return hex(fromLch([L, C * (k > 1 ? 1 + (k - 1) * (1 - smoothstep(0.13, 0.2, C)) : k), H])); };
/** What a light looks like where it is nearly gone: a lamp's yellow sinks to amber, a cyan to blue, both richer. An orange
 * stays orange: sent on toward rose it turns every floor and sky it falls on pink. */
export function ebb(light: Col): string {
  const [L, C, H] = lch(light), warm = smoothstep(20, 60, (H + 360) % 360) * (1 - smoothstep(110, 135, (H + 360) % 360)), cool = smoothstep(175, 195, (H + 360) % 360) * (1 - smoothstep(250, 270, (H + 360) % 360));
  const k = smoothstep(0.03, 0.09, C) * smoothstep(0.35, 0.6, L);
  return hex(fromLch([L * (1 - 0.16 * k * (warm + cool)), C * (1 + 0.3 * k * (warm + cool)), H + k * (cool * 26 - warm * Math.min(34, Math.max(0, H - 46)))]));
}
/** Scale a colour's linear value (gain > 1 glows: the engine's bloom takes values above ~0.9-1.1, per act). */
export function gain(c: Col, g: number): RGB {
  const x = lin(c);
  return [x[0] * g, x[1] * g, x[2] * g];
}

// ---- the Look: an act's tokens, ready to draw with ----
export interface Look {
  key: ActKey | 'mix';
  name: string;
  /** hex (Canvas2D painters) */
  hex: {
    skyTop: string; skyBottom: string; horizon: string; ground: string; key: string; fill: string; rim: string;
    shadow: string; haze: string; ink: string; paper: string; accents: string[];
    /** the act's materials (palette.ts MaterialKey): the same things in this act's light */
    mat: Record<MaterialKey, string>;
  };
  /** linear (GL) */
  skyTop: RGB; skyBottom: RGB; horizon: RGB; ground: RGB; keyc: RGB; fill: RGB; rim: RGB; shadow: RGB; haze: RGB;
  ink: RGB; paper: RGB; accents: RGB[];
  mat: Record<MaterialKey, RGB>;
  /** the air's colour high in the frame (airOf), where the look sets its own: a hall, whose air is lit all the way up */
  hazeTop?: RGB;
  /** 0 day … 1 night (from the sky's top): painters dim what isn't a light source by it */
  night: number;
  /** unit vector on screen pointing TOWARD the key light (y down) */
  L: [number, number];
  /** the light in 3D (x right, y down, z toward the viewer), unit: spheres, lit marks */
  L3: [number, number, number];
  /** rim strength 0..1, haze per unit of depth past 1 */
  rimK: number;
  hazeK: number;
  post: Partial<PostParams>;
}

function fromTokens(k: ActKey | 'mix', t: ActTokens): Look {
  const a = (t.light.angle * Math.PI) / 180, e = clamp(t.light.elevation, 0, 1);
  const L: [number, number] = [Math.cos(a), Math.sin(a)];
  const z = Math.sin(e * Math.PI * 0.5), r = Math.cos(e * Math.PI * 0.5);
  return {
    key: k, name: t.name,
    hex: {
      skyTop: t.skyTop, skyBottom: t.skyBottom, horizon: t.horizon, ground: t.ground, key: t.key, fill: t.fill, rim: t.rim,
      shadow: t.shadow, haze: t.haze, ink: t.ink, paper: t.paper, accents: [...t.accents], mat: { ...t.mat },
    },
    skyTop: lin(t.skyTop), skyBottom: lin(t.skyBottom), horizon: lin(t.horizon), ground: lin(t.ground), keyc: lin(t.key),
    fill: lin(t.fill), rim: lin(t.rim), shadow: lin(t.shadow), haze: lin(t.haze), ink: lin(t.ink), paper: lin(t.paper),
    accents: t.accents.map((c) => lin(c)), mat: matLin(t.mat), night: nightOf(t.skyTop),
    L, L3: [L[0] * r, L[1] * r, z], rimK: t.light.rim, hazeK: t.light.haze, post: { ...t.post },
  };
}

function matLin(m: Readonly<Record<MaterialKey, string>>): Record<MaterialKey, RGB> {
  const o = {} as Record<MaterialKey, RGB>;
  for (const k of Object.keys(m) as MaterialKey[]) o[k] = lin(m[k]);
  return o;
}
function matHex(m: Record<MaterialKey, RGB>): Record<MaterialKey, string> {
  const o = {} as Record<MaterialKey, string>;
  for (const k of Object.keys(m) as MaterialKey[]) o[k] = hex(m[k]);
  return o;
}
const nightOf = (skyTop: Col) => { const c = lin(skyTop), y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return clamp(1 - y / 0.12); };

const LOOKS = new Map<ActKey, Look>();
/** The Look of an act ('II'…'VI'). */
export function look(act: ActKey): Look {
  let l = LOOKS.get(act);
  if (!l) { l = fromTokens(act, ACTS[act]); LOOKS.set(act, l); }
  return l;
}

/** An overlap gets one post pass. Ease its numeric overrides with the visible change of light. */
export function mixPost(a: Look, b: Look, k: number) {
  k = clamp(k);
  const post: Partial<PostParams> = {};
  for (const key of new Set([...Object.keys(a.post), ...Object.keys(b.post)]) as Set<keyof PostParams>) {
    const x = a.post[key], y = b.post[key];
    // (a value only one of them sets mixes from what the other one's frames get, the project's default: a rig's own tone
    // shoulder or bloom eases in and out with the light instead of holding and then stepping)
    const d = DEFAULT_POST[key], x1 = x ?? d, y1 = y ?? d;
    if (typeof x1 === 'number' && typeof y1 === 'number') (post as Record<string, number>)[key] = lerp(x1, y1, k);
    else (post as Record<string, unknown>)[key] = k < 0.5 ? x ?? y : y ?? x;
  }
  return post;
}

/** Between two looks (k 0 → a, 1 → b): colours in linear light, the light's direction by angle, post by value. */
export function mixLook(a: Look, b: Look, k: number): Look {
  k = clamp(k);
  if (k <= 0) return a;
  if (k >= 1) return b;
  const m = (x: RGB, y: RGB) => mixc(x, y, k);
  const ang = Math.atan2(a.L[1], a.L[0]) + angleDiff(Math.atan2(a.L[1], a.L[0]), Math.atan2(b.L[1], b.L[0])) * k;
  const L: [number, number] = [Math.cos(ang), Math.sin(ang)];
  const za = a.L3[2], zb = b.L3[2], z = lerp(za, zb, k), r = Math.sqrt(Math.max(0, 1 - z * z));
  const post = mixPost(a, b, k);
  const accents = a.accents.map((c, i) => m(c, b.accents[i] ?? c));
  const mat = {} as Record<MaterialKey, RGB>;
  for (const key of Object.keys(a.mat) as MaterialKey[]) mat[key] = m(a.mat[key], b.mat[key]);
  const out: Look = {
    key: 'mix', name: `${a.name}→${b.name}`,
    skyTop: m(a.skyTop, b.skyTop), skyBottom: m(a.skyBottom, b.skyBottom), horizon: m(a.horizon, b.horizon), ground: m(a.ground, b.ground),
    keyc: m(a.keyc, b.keyc), fill: m(a.fill, b.fill), rim: m(a.rim, b.rim), shadow: m(a.shadow, b.shadow), haze: m(a.haze, b.haze),
    ink: m(a.ink, b.ink), paper: m(a.paper, b.paper), accents, mat, night: lerp(a.night, b.night, k),
    ...(a.hazeTop || b.hazeTop ? { hazeTop: m(airTop(a), airTop(b)) } : {}),
    L, L3: [L[0] * r, L[1] * r, z], rimK: lerp(a.rimK, b.rimK, k), hazeK: lerp(a.hazeK, b.hazeK, k), post,
    hex: {} as Look['hex'],
  };
  out.hex = {
    skyTop: hex(out.skyTop), skyBottom: hex(out.skyBottom), horizon: hex(out.horizon), ground: hex(out.ground), key: hex(out.keyc),
    fill: hex(out.fill), rim: hex(out.rim), shadow: hex(out.shadow), haze: hex(out.haze), ink: hex(out.ink), paper: hex(out.paper),
    accents: accents.map(hex), mat: matHex(mat),
  };
  return out;
}
const angleDiff = (a: number, b: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** A Look with its light turned to `angleDeg` (toward the light, screen degrees), e.g. a lamp in one scene. */
export function withLight(l: Look, angleDeg: number, elevation?: number): Look {
  const a = (angleDeg * Math.PI) / 180, e = elevation ?? Math.asin(clamp(l.L3[2])) / (Math.PI / 2);
  const z = Math.sin(e * Math.PI * 0.5), r = Math.cos(e * Math.PI * 0.5);
  return { ...l, L: [Math.cos(a), Math.sin(a)], L3: [Math.cos(a) * r, Math.sin(a) * r, z] };
}

/** The thread's colour for a role (linear), as light; `ink: true` for verify drawn on paper. */
export type ThreadRole = 'verify' | 'link' | 'route' | 'path';
export function threadColor(role: ThreadRole, ink = false): RGB {
  return lin(role === 'verify' && ink ? THREAD.verifyInk : THREAD[role]);
}

// ---- light, consistently -------------------------------------------------------------------------------------
/**
 * The faces of a box (a page building, a house, a crate) from the act's key light, so every painter gets the
 * same value structure: the roof (top) catches light from above, the front faces the camera a step darker, the
 * side turned toward the light lit, the side turned away darkest. `sideRight`: which side face the camera sees.
 * Returns hex for Canvas2D. Light from above → top lightest; at night the front sinks further (no fill).
 */
export function faces(l: Look, base: Col, o: { sideRight?: boolean } = {}): { top: string; front: string; side: string; edge: string; sideLit: boolean } {
  const up = clamp(-l.L[1]), sx = l.L[0], right = o.sideRight ?? true, sideLit = right ? sx > 0.15 : sx < -0.15;
  const top = mixs(base, l.keyc, 0.16 + 0.2 * up);
  const front = mixs(base, l.shadow, 0.1 + 0.32 * l.night);
  const side = sideLit ? mixs(base, l.keyc, 0.06 + 0.08 * Math.abs(sx)) : mixs(base, l.shadow, 0.38 + 0.2 * l.night);
  return { top, front, side, edge: mixs(base, l.keyc, 0.45 + 0.2 * up), sideLit };
}
/**
 * Named glow gains by role, so 19 scenes glow alike against the acts' bloom thresholds (0.9-1.1): ink and paper
 * stay under it (crisp), a lit window just touches it, a lamp blooms, a star and the thread bloom more, the sun most.
 * Use them as `gain:` on marks, sprites and threads: `st.rect(..., { gain: GLOW.window })`.
 */
export const GLOW = { ink: 0.85, paper: 0.92, window: 1.05, screen: 1.2, lamp: 1.4, star: 1.6, thread: 1.7, motif: 1.25, sun: 2.5 } as const;
/** A physical colour (a red roof, a teal cabinet) as it reads in this act's light: dimmed and cooled at night,
 * warmed a little by day. For painters, so one object keeps its identity across acts. */
export function inLight(l: Look, c: Col, k = 1): string {
  const n = l.night * k;
  return n > 0.02 ? mixs(mixs(c, l.shadow, 0.55 * n), l.fill, 0.3 * n) : mixs(c, l.keyc, 0.06 * k);
}

/** Value structure for painters: a colour lit by the key (k toward the key light) or shaded (k toward the shadow). */
export const lit = (l: Look, c: Col, k = 0.25) => mixh(c, l.keyc, k);
export const shade = (l: Look, c: Col, k = 0.4) => mixh(c, l.shadow, k);
/** A colour pushed into the act's haze (far things): k 0 none … 1 all haze. */
export const hazed = (l: Look, c: Col, k: number) => mixh(c, l.haze, k);

// ---- air: what distance does to a colour ---------------------------------------------------------------------
// The Stage's haze (a draw's `haze`, or its depth's) follows the references (05's towers, 03's far hall, 07's ranges
// of hills, 08's twilight skyline). By day and through the golden hour it is one pale colour everything far sinks
// into, lights included. Once the sun is gone (airNight) distance lifts a far thing's DARKS toward the air and leaves
// its LIGHTS nearly as they were over the first planes and less and less behind them (airKeeps), and the air has the
// colour of the sky behind the thing at its own height, so a far form sits in the sky (its faces at or under the sky's
// value there) with its windows still lit, dimmer and bluer the farther it stands, instead of turning into a pale slab
// laid on it.
/** How much of the haze a light keeps off in a dark air (0 none: it fades like everything else … 1 all: untouched by
 * distance), over the first planes behind the action. */
export const AIR_KEEPS = 0.85;
/** The depths between which that share falls, and the part of it that is left from the second on (AIR_KEEPS_FAR): a
 * light gives way to the air later than the wall it is in, and never all the way, so a city's lights get dimmer and
 * bluer tower behind tower (reference 05: the near towers' lights at 0.85 of value, the far ones' about 0.6 with the
 * sky's blue in them), the brightest lights of a frame stay with what is near, and the farthest tower still has its
 * lights on (it is never a slab of the air's colour). By depth, not by haze: under a rig whose air is thick (dusk, the
 * afterglow) a tower at the same place keeps the same share of its lights. */
export const AIR_KEEPS_FADE: readonly [number, number] = [4.5, 12];
export const AIR_KEEPS_FAR = 0.6;
/** The share of the haze a light at `depth` keeps off in a dark air (AIR_KEEPS up to the first of AIR_KEEPS_FADE). */
export const airKeeps = (depth: number) => AIR_KEEPS * (1 - (1 - AIR_KEEPS_FAR) * smoothstep(AIR_KEEPS_FADE[0], AIR_KEEPS_FADE[1], depth));
/** How far the farthest things' air leans from the sky's tone at their height to the low, luminous haze (0..1): a row
 * of far forms steps back toward the horizon's glow one behind the other, the last ones about the sky's own value. */
export const AIR_FAR = 0.45;
/** How dark the air is: 0 by day and through the golden hour (the sun lights the air all the way up: the haze is the
 * one pale colour, a line with depth, and takes the lights with the walls), 1 from dusk on (the air is as dark as the
 * sky and lit only low down, by the horizon's glow). From the look's `night`, between 0.7 and 0.9. */
export const airNight = (l: Look) => smootherstep(0.7, 0.9, l.night);
/** The air's colour (linear) at height v of the frame (0 its top … 1 its bottom), between the eye and a thing hazed by
 * `h` (0..1). Low down it is the look's haze, where far things meet the horizon's glow. High
 * up, in a dark air (airNight) it is the sky's top colour (so under a sky drawn with the look's colours a far form
 * sinks into the sky behind it), in a sunlit one it stays the haze, pale all the way up; a look's own `hazeTop`
 * replaces that. Eased down the frame as the sky's gradient is. The horizon's glow is far away: the first planes
 * behind the action (a hedge, a row of pines: 0.05 of haze or less) have only the top colour in front of them,
 * whatever their height, and stay dark shapes; the low haze comes in from there to 0.3 of haze, and the more haze a
 * thing takes past 0.4, the more of the low haze is in its air at any height (AIR_FAR at most, by 0.9). */
export function airOf(l: Look, v: number, h: number): RGB {
  const s = clamp(v), k0 = s * s * (3 - 2 * s), t = airTop(l), z = l.haze;
  const k = k0 * smoothstep(0.05, 0.3, h) + (1 - k0) * AIR_FAR * smoothstep(0.4, 0.9, h);
  return [lerp(t[0], z[0], k), lerp(t[1], z[1], k), lerp(t[2], z[2], k)];
}
/** The air's colour at the top of the frame: the look's own `hazeTop`, or its haze in a sunlit air, its sky's top in a
 * dark one. */
export function airTop(l: Look): RGB {
  const n = airNight(l), h = l.haze, sk = l.skyTop;
  return l.hazeTop ?? [lerp(h[0], sk[0], n), lerp(h[1], sk[1], n), lerp(h[2], sk[2], n)];
}
/** How much of a light a colour is in that air (0 a surface: it fades into the air … 1 a light: it shines through it):
 * bright (its strongest channel from `from`, a light by `from` + 0.5) and standing well over the air in some channel.
 * `c` linear, with its gain. What the Stage draws from a colour (a mark, a line, a polygon) is a light when its gain
 * takes it over 1 (`from` 1: a slot, an LED, a lit window, a conduit's core; a pale wall or a pale line is a
 * surface); in baked art, which cannot go over 1, what is bright is a light (`from` 0.2: a far tower's windows),
 * unless its draw says it is matte (a character, a paper wall). */
export function lightIn(c: RGB, air: RGB, from = 1): number {
  const e = Math.max((c[0] - air[0]) / (air[0] + 0.05), (c[1] - air[1]) / (air[1] + 0.05), (c[2] - air[2]) / (air[2] + 0.05));
  const t = clamp((e - 0.25) / 1.25), b = clamp((Math.max(c[0], c[1], c[2]) - from) / 0.5);
  return t * t * (3 - 2 * t) * b * b * (3 - 2 * b);
}
/** A colour (linear, with its gain) seen through h (0..1) of air of colour `air` (airOf): mixed toward the air; in a
 * dark air (`night`: airNight) a light (lightIn, with its `from`) by only a part of h (`keeps`: airKeeps of the
 * thing's depth; left out, a light on the first planes). `add` 0..1 says the
 * colour is light added to what is behind it (a glow): in a dark air the air only thins it (the air's own colour is
 * already in what it is added to). In a sunlit air everything takes the air's colour, and a mark drawn with a `gain`
 * takes it with that gain (a far slot by day is as bright as a near one, washed pale; a faint glow's share of the air
 * is as faint as the glow). The Stage's sprite shader does the same per pixel. */
export function hazeMix(c: RGB, air: RGB, h: number, from = 1, add = 0, night = 1, gain = 1, keeps = AIR_KEEPS): RGB {
  const ad = clamp(add), k = h * (1 - keeps * night * lightIn(c, air, from));
  const a = k * (1 - ad * night) * lerp(gain, 1, night * (1 - ad));
  return [c[0] * (1 - k) + air[0] * a, c[1] * (1 - k) + air[1] * a, c[2] * (1 - k) + air[2] * a];
}
