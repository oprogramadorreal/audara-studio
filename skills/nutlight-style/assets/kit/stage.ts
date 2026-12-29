// The illustration kit's Stage (part of the Nutlight kit: scenes import from './index'). One per scene: a 2D camera
// with parallax depth, the act's Look (palette, key light, haze, post), and an immediate-mode draw API that
// batches on the GPU in call order. See index.ts for the guide.
import * as THREE from 'three';
import { earthMap, weather } from './earth';
import { planetFrame } from './globe';
export { planetFrame, surfacePoint, surfaceView } from './globe';
import type { SceneCtx } from '../engine/scene';
import type { PostParams } from '../engine/post';
import type { ActKey } from './palette';
import { W, H, SCALE, SUBFRAME, clearRT, makeRT, rtScale } from '../engine/gl';
import { clamp, lerp, smoothstep, smootherstep } from '../engine/util';
import { edgePasses, hazePack, MarkBatch, MK, MAX_POLY, QuadPass, RibbonBatch, RIB_STRIDE, SpriteBatch, SPRITE_STRIDE, planetPass, type PlanetPart, polyPass, reflectionPasses, skyPass, targetSize, underPass } from './stage-gl';
import { bake, livePair, BUDGET, setArtOwner, releaseArtOwner, withArtOwner, LIVE_PAD, type Art, type ArtOwner, type Layered } from './art';
import { AIR_FAR, AIR_KEEPS, airKeeps, airNight, airOf, airTop, gain as gainc, hazeMix, lightIn, lin, look as lookOf, mixc, threadColor, type Col, type Look, type RGB, type ThreadRole } from './color';
import { cam as mkCam, type Cam, type Path } from './motion';
import { breeze, movesOf, setStir, type Wind } from './stir';
import { nebula, type NebulaBand } from './nebula';

/** A point: {x, y} or [x, y], with an optional own depth (d / third element) for lines that recede (each point
 * then fades into the haze by its own depth), and (objects only) a width multiplier w (a road narrowing with
 * distance) and an alpha multiplier a (a contrail thinning with age). */
export type P = { x: number; y: number; d?: number; w?: number; a?: number } | readonly [number, number] | readonly [number, number, number];
/** A circle clip in screen px: draws keep what is inside it (or outside, with outside: true). */
export interface Clip { x: number; y: number; r: number; feather?: number; outside?: boolean }

// A segment can cross a drawing even if it misses at both ends.
function misses(a: Clip, b: Clip, x: number, y: number, w: number, h: number) {
  const r = Math.max(a.r, b.r, .01) + 1.5;
  return x + w + r < Math.min(a.x, b.x) || x - w - r > Math.max(a.x, b.x) ||
    y + h + r < Math.min(a.y, b.y) || y - h - r > Math.max(a.y, b.y);
}

/** A changing illustration in a sheet. A smaller piece can sit
 * beside the previous one. Its coordinates are still its own. */
export type LiveCell = readonly [w: number, h: number, x: number, y: number,
  paint: (c: CanvasRenderingContext2D) => void, rim?: number, beside?: boolean];

export interface DrawOpts {
  /** parallax depth: 1 the focal plane (default), 2 twice as far (pans half as much, zooms less), Infinity the sky,
   * 0.5 a near foreground (pans twice as much). */
  depth?: number;
  /** 0..1 atmospheric fade toward the look's air (default from depth: hazeAt). By day the air is the look's haze and
   * everything sinks into it; in a dark air the darks lift toward it (the sky's deeper tone high in the frame, the
   * look's haze low in it) and the lights keep most of their own brightness and colour (color.ts, "air"). */
  haze?: number;
  alpha?: number;
  /** coordinates are screen px (tags, HUD-like labels): no camera, no parallax */
  screen?: boolean;
  /** a circle clip for this draw (default the stage's current `clip`) */
  clip?: Clip | null;
}
export interface SpriteOpts extends DrawOpts {
  /** Stamp the receiver along a tapered shadow in screen pixels.
   * This takes the place of the rim and circle clip. Use opaque art
   * and a tint as adjacent segments overlap. */
  shadowPath?: readonly { x: number; y: number; r: number }[];
  scale?: number; sx?: number; sy?: number; rot?: number;
  /** 0..1 of the art: the point that lands on (x, y) (default the art's own anchor) */
  anchor?: readonly [number, number];
  tint?: Col; gain?: number;
  /** rim light multiplier (× the act's rim; 0 off), width in screen px (default 3), colour (default look.rim) */
  rim?: number; rimWidth?: number; rimColor?: Col;
  /** 0 alpha-over … 1 pure light (added) */
  add?: number;
  /** soft focus: mip bias (0 sharp … 3 very soft): far layers, the blurry copy inside the crystal */
  blur?: number;
  /** 0..1: the silhouette in the tint colour (cast shadows, colour-match cuts) */
  flat?: number;
  /** nothing in this art gives off light (a character, a cloud, paper, a pale wall): far off in a dark air the whole of
   * it fades, its bright parts with its dark ones, and steadily with its depth (hazeAt's line), so a far character
   * recedes behind planes that stay dark. Without it what is bright in a far art counts as a light (a tower's windows,
   * a rack's slots) and keeps its brightness. Default the stage's `matte` (withMatte). */
  matte?: boolean;
  /** a part of the art, 0..1 of its padded region [u0, v0, u1, v1] */
  crop?: readonly [number, number, number, number];
  /** Only an upright slice of the art, `from` … `to` across it in its own units from its anchor, or with `rest` all but
   * that slice. Draw the rest first and the slice last: together they are exactly the whole picture at any opacity,
   * and what is drawn between them is in front of one part and behind the other (arms coming round a box). For art
   * baked in one piece, without a `bend`: in layers (valley()) each would show the one under it along the cut. */
  slice?: { from: number; to: number; rest?: boolean };
  /** a soft bend (rad): the art's far end turned this much, the way `rot` would turn it, but gradually along its
   * height from the anchor (a circular arc: its length kept), so a plant, a tail, a flag on a pole or a hanging cord
   * flexes instead of turning stiffly. It bends up from an anchor in the art's lower half, down from one in its upper
   * half; what lies on the anchor's other side stays as it is. A function of t like everything else:
   * `bend: sway(t, 0.05, 3.7, seed)`. */
  bend?: number;
  /** how far the art's own curl has turned (rad, Art.curl) */
  curl?: number;
  /** true keeps a painting baked with `flex` still (Stage.stir) */
  still?: boolean;
  /** where the bend starts, 0..1 of the art's height (default the anchor's y): the rim of a pot, a trunk's first fork */
  bendFrom?: number;
  /** lights in the scene that reach this draw (a lit key, a screen, a lamp; Source): the two that reach it most each
   * turn the surface close round them to their colour and paint a rim on the edge facing them, fading out over their
   * reach, in the draw's own composite (its coverage, haze and clip stay the draw's). A flat fill or a pure light (add)
   * takes them in proportion. */
  sources?: readonly Source[] | null;
  /** how much of each source's rim this art takes (default the art's own `rim`, or 1): the squirrels give their limbs
   * none, so the joints of an arm never show */
  sourceRim?: number;
  /** Edge visible to a distant backlight when the art hides a local lamp. */
  backRim?: number;
}
/**
 * A light in the scene, at a world point (a key that lights when it's pressed, a screen, a lamp, a held lantern): what
 * is drawn with it in `sources` (props through Stage.sprite, the squirrels through their draw) takes its colour on the
 * side facing it, strongest at the point and gone at `r`. It is how the light of the action reaches the one doing it:
 * a paw on a lit key, a face over a screen.
 */
export interface Source {
  /** a world point, at `depth`; for a draw in screen px (`screen: true`) the point and the reach are screen px too */
  x: number; y: number;
  /** a rig colour (R.c.*): never typed */
  color: Col;
  /** its reach (world px): gone at r */
  r: number;
  /** strength (default 1; 0 off): drive it with the action (motion.ts's strike().light) */
  k?: number;
  /** its depth (default the draw's) */
  depth?: number;
  /** how far the surfaces nearest it turn toward its colour (at their own value; default SOURCE.wash) and within what
   * share of its reach (default SOURCE.near), the rim on the edge facing it (default SOURCE.rim) and its width (screen
   * px, default SOURCE.width) */
  wash?: number; near?: number; rim?: number; width?: number;
  /** A bright opening or low sun behind the subject. Light grazes the
   * outer fur, keeping the face's pale markings in the light. */
  backlight?: boolean;
}
/** An art that says where its lights are, as it was drawn this frame (Stage.lit): a point (px, py) of what its painter
 * returned lies in the world at x + (px + (art.ox ?? 0) − ax × art.w) × sx, and the same in y, at `depth`. */
export interface LitArt { art: Art; x: number; y: number; sx: number; sy: number; ax: number; ay: number; depth: number; haze?: number }
/** The defaults of a Source: how far the surfaces nearest it turn to its colour and within what share of its reach
 * (close round it: the paw on a key, not the arm), its rim (strongest where an edge looks straight at it, falling off
 * with the cube of the reach) and the rim's width in screen px. A source inside a part's own outline (the key under the paw that presses it) lights the part
 * without a rim, which there would trace the part's inner edge. */
export const SOURCE = { wash: 1, near: 0.2, rim: 3.8, width: 4 } as const;
export interface MarkOpts extends DrawOpts {
  rot?: number;
  /** 0 flat … 1 lit: a terminator toward `shade` away from the key light and a rim on the lit edge */
  lit?: number;
  shade?: Col;
  rim?: number;
  /** soft edge (world px) */
  feather?: number;
  add?: number;
  gain?: number;
  /** for added light (a glow, a beam, a sparkle), 0..1: how much of it lands on what is drawn behind it instead of
   * hanging in the air in front of it. What lands multiplies what is there (by 1 + LANDS × the light): a lit window,
   * warm wood or fur gets brighter in its own colour and the light's, a dark face barely lifts, empty dark air stays
   * empty, so a warm wash over a blue world never turns to grey violet. Default 0 near the action (a pool of light
   * stays a pool); in a dark air, most of a faint wash of light far off (Stage.landsOf). */
  lands?: number;
}
/** How much a wash of light that lands is worth on what it lands on, against the same wash added to the air (the
 * night's own light on a surface is about a quarter of a full light's). */
export const LANDS = 4;
export interface LineOpts extends DrawOpts {
  feather?: number; add?: number; gain?: number;
  /** round sharp corners (turns past ~100°) with a fillet as wide as the line, so wide or glowing lines never fold
   * into a wedge (default true) */
  fillet?: boolean;
  /** width and feather in screen px, whatever the depth's scale (a trajectory seen from far away) */
  px?: boolean;
  /** dashes: [on, off] in screen px */
  dash?: readonly [number, number];
  closed?: boolean;
}
export interface ThreadOpts extends DrawOpts {
  role?: ThreadRole;
  /** width in screen px, whatever the depth's scale */
  px?: boolean;
  /** colour override (linear or hex) */
  color?: Col;
  /** drawn from arc length s0 (default 0) */
  s0?: number;
  width?: number;
  /** halo strength (0 none) and core gain */
  glow?: number; gain?: number;
  /** a glowing head at the drawn end (default true while drawing) */
  head?: boolean;
  /** on paper (verify red as ink): no halo, alpha-over */
  ink?: boolean;
}
export interface PlanetOpts extends DrawOpts {
  /** `atmosphere` is the air round it and `warm` its limb toward the light: blue on a world with a `surface`, else the setting's. */
  day?: Col; day2?: Col; night?: Col; atmosphere?: Col; warm?: Col;
  /** atmosphere glow thickness as a fraction of the radius (default 0.08) */
  atm?: number;
  /** terminator softness (default 0.14), band strength (0.3; from 0.34 to 0.5 the soft bands turn into a giant's belts,
   * with their storm), craters (0) */
  soft?: number; bands?: number; craters?: number; seed?: number;
  /** the light in 3D (x right, y down, z toward you); default the look's */
  light?: readonly [number, number, number];
  ring?: { inner: number; outer: number; tilt: number; angle?: number; color?: Col; k?: number };
  rimK?: number; glowK?: number;
  /** the lit limb and the outer glow away from the sun (default 0.03, 0.05): the limb is gold near the sun, dark
   * blue away from it */
  rimFloor?: number; glowFloor?: number;
  /** a world's surface: continents, oceans, clouds, coastal city lights on the night side, a glint on the oceans */
  surface?: PlanetSurface;
}
export interface PlanetSurface {
  /** 'earth' draws the real continents, deserts and ice in place of random ones. Then `spin` is the longitude at the
   * centre of the disc and `tilt` its latitude, in radians (−0.35 and 0.7 show the North Atlantic). */
  map?: 'earth';
  land?: Col; land2?: Col; ocean?: Col; cloud?: Col; cloudShade?: Col; city?: Col;
  /** the sea level in noise units (−0.2 mostly land … 0.2 mostly sea; default 0.05), the continents' size (1.6) */
  level?: number; scale?: number;
  /** cloud cover 0..1 (default 0.8) and its scale; city lights' strength (0 none) and density (cells per radius) */
  clouds?: number; cloudScale?: number; cities?: number; cityScale?: number;
  /** how far the weather has run along its belts and round its lows, in radians: `t * 0.02` keeps it alive (default 0) */
  drift?: number;
  /** the planet's turn (radians about its axis) and its axis's tilt toward the viewer: which face we see */
  spin?: number; tilt?: number; roll?: number;
  /** a bright cluster of lights at this point of the surface (unit vector in the planet's frame; see surfacePoint) */
  hot?: readonly [number, number, number]; hotK?: number; hotR?: number;
  /** A chart like the projection in 08. The ink of the grid and
   * the number of meridians (default 20). Land and ocean replace
   * the terrain, city and cloud passes at this size. */
  grid?: Col; meridians?: number;
  /** the sun's glint on the oceans (default 0.2, none on the drawn Earth) */
  glint?: number;
  /** close to the ground (they fade out by themselves as the planet shrinks on screen): fields on a lattice of
   * `fields` cells per radius with roads on some borders, a river; `field` the third field colour (default the
   * act's accents[3]: ochre); the land raised around `hot` (hotLand, 0..1: the place is on land); the hot cluster
   * by day as pale specks (`specks` 0..1: a town seen from high up) */
  fields?: number; field?: Col; road?: Col; river?: number; hotLand?: number; specks?: number; speck?: Col;
}
export interface SkyOpts {
  top?: Col; bottom?: Col;
  /** the gradient runs from yTop to yBottom (screen px; default the frame) */
  yTop?: number; yBottom?: number;
  horizon?: { y: number; width?: number; color?: Col; k?: number };
  sun?: { x: number; y: number; r: number; color?: Col; k?: number };
  nebula?: { k: number; c1?: Col; c2?: Col; scale?: number; seed?: number; offset?: readonly [number, number] };
}

// Shared GPU pools: one scene renders at a time (a crossfade renders its scenes one after the other).
type Pools = {
  sprites: SpriteBatch[]; fewSprites: SpriteBatch[];
  marks: MarkBatch[]; lands: MarkBatch[]; few: MarkBatch[]; fewLands: MarkBatch[];
  ribs: RibbonBatch[]; fewRibs: RibbonBatch[];
  sky?: QuadPass; skyClip?: QuadPass; planets: Record<string, QuadPass>; poly?: QuadPass; under?: QuadPass; mirror?: ReturnType<typeof reflectionPasses>;
  edge?: ReturnType<typeof edgePasses>;
};
const POOLS: Pools = { sprites: [], fewSprites: [], marks: [], lands: [], few: [], fewLands: [], ribs: [], fewRibs: [], planets: {} };
// Different players can use the same entry IDs. Only transitions
// moving both pictures need a copy of the incoming frame.
interface Player {
  live: Map<string, Stage>;
  recent: Stage[];
  plate?: THREE.WebGLRenderTarget;
}
const players = new WeakMap<THREE.WebGLRenderer, Player>();
/** Baked texels a scene may hold (at --scale 1; ×4 at --scale 2), and what the export keeps resident at once. */
export const TEXEL_BUDGET = { perScene: 12e6, resident: 40e6 };

const ONE: RGB = [1, 1, 1];

/** A run of marks (Stage.landBatch): the marks it can hold in wait for the light that lands later in it to be tested
 * against (a run that would hold more ends there), and the most a mark's light may differ from what drawing every
 * mark in turn gives it (linear, at its brightest point: about one step of an 8-bit frame at a middle grey). */
const RUN_MAX = 512, RUN_SLACK = 0.004;
/** The marks a run's two batches hold at first (Stage.landBatch). A light that lands on something bright drawn just
 * before it has to be drawn in its own turn, so a string of such lights is a run each, of a mark or two: their
 * batches are this small, and a run that outgrows one moves to a full-size batch (Stage.grown). A hundred lamps far
 * off so keep a few kB of buffers for the session, where a full-size batch each kept tens of MB. */
const RUN_FEW = 16;
// A page of paws between other textures and a line between two
// pictures rarely need thousands of slots. Keep the short runs small,
// move longer ones into full buffers without splitting a draw call.
const FEW_SPRITES = 64, FEW_RIBS = 512, RIBS = 16384;

/** The most a depth alone hazes a thing: a far form keeps a little of its own values (a face and a shadow side). */
export const HAZE_FAR = 0.92;
/** The most of it in a sunlit air (by day, through the golden hour). There no light shines through the haze (color.ts's
 * hazeMix), so what a far form keeps of its own values is all that tells its lit side from its shadow side and shows
 * its rows of windows: at HAZE_FAR a far tower is a flat slab of the haze's colour. */
export const HAZE_FAR_SUN = 0.78;
/** The default haze of a depth under a look: none at the focal plane, nearer than it and for the sky (Infinity). Past
 * it, in a sunlit air (by day, through the golden hour) it is a line, `look.hazeK` per unit of depth, up to
 * HAZE_FAR_SUN: those rigs' strong pale haze, plane behind plane. In a dark air (color.ts's airNight) it shows as distance adds up,
 * with the square of it: almost nothing over the first planes behind the action (a hedge, a row of pines stay dark
 * shapes), then quickly (about 0.6 where `look.hazeK` × (depth − 1) is 1), up to HAZE_FAR. A draw's own `haze` can
 * still be 1. `matte`: the haze of a thing that gives off no light (SpriteOpts.matte: a character), which is the line
 * under every look: a bright matte thing sinks toward the air as soon as it is behind the action (up to HAZE_FAR in
 * a dark air, HAZE_FAR_SUN in a sunlit one, between them while a look darkens). */
export function hazeAt(l: Look, depth: number, matte = false): number {
  if (!(depth > 1) || depth === Infinity) return 0;
  const dark = airNight(l), most = HAZE_FAR - (HAZE_FAR - HAZE_FAR_SUN) * (1 - dark);
  const x = l.hazeK * (depth - 1), line = Math.min(most, x), n = matte ? 0 : dark;
  return n > 0 ? lerp(line, HAZE_FAR * (1 - Math.exp(-x * x)), n) : line;
}

/** Checks the scenes on this page left for later, the oldest first. The first picture comes before any of them, and then
 * they get what is left of a frame once it is drawn. */
const checks = { jobs: [] as { stage: Stage; work: Iterator<unknown> }[], drawn: false, asked: false };
function askIdle() {
  if (checks.asked || !checks.drawn || !checks.jobs.length) return;
  checks.asked = true;
  requestIdleCallback((idle) => {
    checks.asked = false;
    const until = performance.now() + clamp(idle.timeRemaining() - 2, 2, 8);
    // (a scene that was closed since then took its checks with it)
    for (let job; (job = checks.jobs[0]) && performance.now() < until;) if (job.stage.step(job.work)) checks.jobs.shift();
    askIdle();
  }, { timeout: 100 });
}

const planetOf = (parts: readonly PlanetPart[]) => POOLS.planets[parts.join()] ??= planetPass(parts);
/** The planets a setting is likely to show: the Earth, the Moon, and a chart of one over a table. */
const WORLDS: Record<string, readonly (readonly PlanetPart[])[] | undefined> = {
  space: [['WORLD', 'MAP'], ['ROCK', 'CRATERS']],
  moonbase: [['WORLD', 'MAP'], ['CHART', 'MAP']],
};

/** What nearly every picture is drawn with, asked for as soon as a page has a stage. The browser compiles on threads of
 * its own, so it is ready by the time the scene has painted its art; asked for in the first frame, one after the
 * other, it kept that frame waiting. A file with drawings that change adds one like them (squirrel.ts). */
export const early: ((renderer: THREE.WebGLRenderer) => void)[] = [
  (r) => {
    const { grab, glaze } = POOLS.mirror ??= reflectionPasses(), { open, read } = POOLS.edge ??= edgePasses();
    for (const p of [
      POOLS.fewSprites[0] ??= new SpriteBatch(FEW_SPRITES), POOLS.few[0] ??= new MarkBatch(RUN_FEW), POOLS.fewRibs[0] ??= new RibbonBatch(FEW_RIBS),
      POOLS.sky ??= skyPass(), POOLS.under ??= underPass(), open, read, grab, glaze,
    ]) p.compile(r);
  },
];

export class Stage implements ArtOwner {
  /** the camera (set it every frame: a pure function of t) */
  cam: Cam = mkCam();
  look: Look;
  /** a clip applied to every draw that doesn't pass its own (set it, draw, set it back to null) */
  clip: Clip | null = null;
  /** every sprite that doesn't say otherwise is matte (SpriteOpts.matte): set by withMatte */
  matte = false;
  /** The arts drawn so far this frame whose painter said where their lights are (an Art whose `data` has `bays`: a
   * tower of racks, a rack wall), each with where it was put, in draw order: light that lands in a box later in the
   * frame finds the bays behind it there (props.ts's drawWindowGlow wakes them). Emptied by begin(): nothing is kept
   * from one frame to the next. Arts drawn turned, bent or in screen px are left out. */
  readonly lit: LitArt[] = [];
  /** extra post overrides merged into end()'s result */
  post: Partial<PostParams> = {};
  /** The grade during a handover. Only valid between this frame's begin and end. */
  transitionPost?: Partial<PostParams>;
  out: THREE.WebGLRenderTarget | null = null;
  /** begin()'s target, which target(null) returns to */
  private frameOut: THREE.WebGLRenderTarget | null = null;
  private bounds: [number, number] = [W, H];
  private renderer: THREE.WebGLRenderer;
  private fsi = 0; private fri = 0;
  private si = 0; private mi = 0; private ri = 0; private li = 0; private fi = 0; private fli = 0;
  private cur: { kind: 'sprite'; b: SpriteBatch; tex: THREE.Texture; srcMode: number; stirred: boolean; curl: number; art?: Art } | { kind: 'mark'; b: MarkBatch | null; lb: MarkBatch | null; L: [number, number] } | { kind: 'ribbon'; b: RibbonBatch } | null = null;
  /** the marks waiting in a run that holds landing light (landBatch), nine numbers each: the box on screen (x0, y0,
   * x1, y1), a glow's centre and its sharpness over its radius squared (0: a shape with an edge), the brightest value
   * it draws, and the landed light counted over it so far; `rn` of them, `rfull` when one more did not fit */
  private run = new Float32Array(RUN_MAX * 9); private rn = 0; private rfull = false;
  private rhit = new Int16Array(RUN_MAX); private racc = new Float32Array(RUN_MAX);
  /** inside withOneGlow */
  private glowing = false;
  // derived from the camera's roll and the look's light (recomputed when either changes)
  private k0 = { rc: 1, rs: 0, Lx: 0, Ly: -1, rot: NaN, L: null as null | readonly number[] };
  /** a screen-space magnifier applied after projection (withMagnify) */
  private mag: { x: number; y: number; m: number } | null = null;
  /** the baked textures this stage's scene made (bake / Atlas / label … register themselves) */
  private owned: (THREE.Texture | THREE.WebGLRenderTarget)[] = [];
  private gases: (() => void)[] = [];
  /** physical texels baked by this scene */
  texels = 0;
  /** @internal PixelStage fixes this before baking any of the scene. */
  paintScale: number = SCALE;
  /** @internal Width in drawing units of a pixel block. Zero for continuous art. */
  pixelSpan = 0;
  protected disposed = false;
  /** what a check left for later found wrong: no frame is drawn from then on */
  private fault?: unknown;
  private started = false;
  private building = false;
  private warned = false;
  /** frames begun, whether this one is looked at for bare edges, and whether the scene has been told of one */
  private frames = 0; private watched = false; private told = false;
  private readonly player: Player;

  constructor(protected ctx: SceneCtx, act: ActKey | Look) {
    this.renderer = ctx.renderer;
    this.look = typeof act === 'string' ? lookOf(act) : act;
    let player = players.get(this.renderer);
    const first = !player;
    if (!player) {
      player = { live: new Map(), recent: [] };
      players.set(this.renderer, player);
    }
    if ('compile' in this.renderer) { // (a stand-in has nothing to compile)
      if (first) for (const start of early) start(this.renderer);
      for (const parts of WORLDS[this.look.name] ?? []) planetOf(parts).compile(this.renderer);
      this.renderer.getContext().flush(); // else they stand in line until the first frame
    }
    this.player = player;
    setArtOwner(this); // this scene's fields and synchronous init()
  }

  // ---- what the scene baked ------------------------------------------------------------------------------------
  // A turned face changes its silhouette at each sample. A fresh texture per
  // angle grows without bound, and repainting one canvas under a pending batch
  // changes earlier draws. Reuse one surface per simultaneous drawing instead.
  private drawings = new Map<string, { next: number; ready: number; slots: Art[] }>();
  private inputs = new WeakMap<Art, readonly unknown[]>();
  // Paired sleeves share a canvas. Don't queue drawings into its two
  // clipped cells off screen. Some canvas backends coalesce commands
  // across samples and then round the next visible gradient differently.
  private waiting = new Map<THREE.Texture, (() => void)[]>();
  /** An optional list of all the painter's inputs skips an identical
   * repaint: this slot's last use is compared, value by value. For
   * moments nobody can tell apart to share a drawing, round what it is
   * painted from (the squirrel's pose, in squirrel.ts), never the
   * comparison, or a frame would depend on the one drawn before it.
   * Don't share a pending drawing between two actors. For a drawing
   * used only in Stage.sprite, 'visible' waits to paint until a sprite
   * reaches the frame. true pairs two of the same size on one upload
   * (e.g. sleeves). Submit both before drawing either sprite.
   * Deferred painters capture their inputs by value. */
  redraw(w: number, h: number, x: number, y: number, res: number, paint: (c: CanvasRenderingContext2D) => void, rim?: number, inputs?: readonly unknown[], mode: boolean | 'visible' = false): Art {
    const pair = mode === true;
    const key = [w, h, res, this.paintScale, pair].join('/');
    let pool = this.drawings.get(key);
    if (!pool) this.drawings.set(key, pool = { next: 0, ready: 0, slots: [] });
    const idx = pool.next++;
    if (pair && !pool.slots[idx]) pool.slots.push(...livePair(w, h, res));
    const a = pool.slots[idx] ??= bake(w, h, () => {}, { res, live: true, pad: LIVE_PAD });
    // Upload before painting, also on the first use after eviction. On some
    // GPUs the first upload rounds a few edge pixels differently from later
    // updates. Keep that step out of the frame the viewer sees.
    if (idx === pool.ready) {
      if (!pair || !(idx & 1)) this.renderer.initTexture(a.tex);
      pool.ready++;
    } else if (inputs && a.ax === x / w && a.ay === y / h) {
      const prev = this.inputs.get(a);
      if (prev && inputs.length === prev.length && inputs.every((v,i) => v === prev[i])) {
        a.rim = rim;
        return a;
      }
    }
    a.ax = x / w; a.ay = y / h; a.rim = rim;
    this.inputs.delete(a);
    if (mode) {
      let q = this.waiting.get(a.tex);
      if (!q) this.waiting.set(a.tex, q = []);
      q.push(() => this.repaint(a, x, y, res, paint, inputs, pair ? idx & 1 : undefined));
    } else this.repaint(a, x, y, res, paint, inputs);
    return a;
  }
  /** Stack changing parts of similar width in one upload. Give
   * each cell its size, origin, painter and optional rim as in redraw.
   * Set the final field to true to continue the previous row.
   * Keep the layout fixed. For static art use pack().
   * The parts can still turn, cast shadows and overlap separately. */
  redrawRows<K extends string>(
    rows: Record<K, LiveCell>,
    res: number, inputs?: readonly unknown[], mode: boolean | 'visible' = false,
  ): Record<K, Art> {
    const names = Object.keys(rows) as K[];
    const top: number[] = [], left: number[] = [];
    const key = inputs && [this.redrawRows, names.length, ...inputs];
    const scale = this.paintScale * res, pad = LIVE_PAD;
    if (!names.length || !(scale > 0 && Number.isFinite(scale))) throw Error('Give rows and a positive density');
    const after = (end: number) => 8 * Math.ceil((end + 2 * pad) * scale / 8) / scale;
    let width = 0, height = 0, u = 0, v = 0;
    for (const name of names) {
      const [w, h, x, y, , , beside] = rows[name];
      if (!(w > 0 && h > 0 && Number.isFinite(w + h + x + y))) throw Error('Invalid size or origin for ' + name);
      // Align the next origin through three levels of reduction.
      if (height && !beside) { v = after(height); u = 0; }
      left.push(u);
      top.push(v);
      key?.push(name, w, h, x, y, u, v);
      height = Math.max(height, v + h);
      width = Math.max(width, u + w);
      u = after(u + w);
    }
    // An odd pixel at the far edge would shift marks when the
    // texture shrinks. Round the page up to whole blocks too.
    // Bias down one rounding error before bake takes the ceiling.
    const span = (end: number) => after(end) * (1 - Number.EPSILON) - 2 * pad;
    width = span(width);
    height = span(height);
    const page = this.redraw(width, height, 0, 0, res, c => {
      for (let i = 0; i < names.length; i++) {
        const [w, h, x, y, paint] = rows[names[i]!];
        c.save();
        try {
          c.beginPath();
          c.rect(left[i]! - pad, top[i]! - pad, w + pad * 2, h + pad * 2);
          c.clip();
          c.beginPath();
          c.translate(left[i]! + x, top[i]! + y);
          paint(c);
        } finally { c.restore(); }
      }
    }, 0, key, mode);
    const dx = (page.u1 - page.u0) / (width + 2 * pad);
    const dy = (page.v1 - page.v0) / (height + 2 * pad);
    const result: Record<K, Art> = Object.create(null);
    for (let i = 0; i < names.length; i++) {
      const name = names[i]!, [w, h, x, y, , rim] = rows[name];
      const u0 = page.u0 + left[i]! * dx, v0 = page.v0 + top[i]! * dy;
      result[name] = { tex: page.tex, w, h, ax: x / w, ay: y / h, pad, rim, srcMode: 0,
        u0, v0, u1: u0 + (w + pad * 2) * dx, v1: v0 + (h + pad * 2) * dy };
    }
    return result;
  }
  private repaint(a: Art, x: number, y: number, res: number, paint: (c: CanvasRenderingContext2D) => void, inputs?: readonly unknown[], cell?: number) {
    const h = a.h;
    const pair = cell !== undefined;
    const cv = a.tex.image as HTMLCanvasElement, c = cv.getContext('2d')!;
    const stride = cv.width / ((pair ? 2 : 1) * res * this.paintScale);
    c.save();
    if (pair) {
      if (cell) c.translate(stride, 0);
      c.beginPath(); c.rect(0, 0, stride, h + 2 * a.pad + 1); c.clip();
    }
    c.clearRect(-1, -1, stride + 2, h + 2 * a.pad + 2);
    c.beginPath(); c.translate(x + a.pad, y + a.pad);
    try { paint(c); } finally { c.restore(); }
    if (inputs) this.inputs.set(a, inputs.slice());
    a.tex.needsUpdate = true;
  }
  /** After an await in init(), another scene may be drawing.
   * Build the remaining art in one synchronous call here. */
  build<T>(paint: () => T) {
    if (this.disposed) throw Error('Stage already released');
    const wasBuilding = this.building;
    this.building = true;
    try { return withArtOwner(this, paint); }
    finally { this.building = wasBuilding; }
  }
  /** (called by bake / Atlas) a texture this stage's scene made */
  own(tex: THREE.Texture | THREE.WebGLRenderTarget, texels: number) {
    this.owned.push(tex);
    this.texels += texels;
    const budget = TEXEL_BUDGET.perScene * SCALE * SCALE;
    if (!this.warned && this.texels > budget) {
      this.warned = true;
      console.warn(`[illo budget] scene '${this.ctx.id}' has baked ${(this.texels / SCALE / SCALE / 1e6).toFixed(1)} megatexels (the budget is ${TEXEL_BUDGET.perScene / 1e6} per scene at --scale 1): bake far layers at res 0.5, share an Atlas, crop`);
    }
  }
  /** Banks of glowing gas along paths, for a sky: an Art of w by h to draw with `sprite`, the paths and the anchor from its
   * middle. The GPU paints it once, in the time of a frame, and again if its memory was given up in between. */
  nebula(w: number, h: number, bands: readonly NebulaBand[], o: { res?: number; light?: readonly [number, number, number?] } = {}): Art {
    const { rt, paint } = nebula(this.renderer, w, h, (o.res ?? 0.6) * this.paintScale, o.light ?? this.look.L, bands);
    BUDGET.texels += rt.width * rt.height;
    this.own(rt, rt.width * rt.height);
    let bare = true, shown = false;
    const fill = () => { if (bare) { bare = false; paint(); } };
    rt.addEventListener('dispose', () => { bare = true; });
    // (a piece in depth takes the texture once and keeps it)
    this.gases.push(() => { if (shown) fill(); });
    return {
      get tex() { shown = true; fill(); return rt.texture; },
      u0: 0, v0: 0, u1: 1, v1: 1, w, h, pad: 0, ax: 0.5, ay: 0.5, srcMode: 0, rim: 0,
    };
  }
  /** @internal Leave a check of this scene for the preview's idle moments, a step at a time. False when it can't wait:
   * a render's page has to know before its first frame. */
  later(work: Iterator<unknown>) {
    if (this.ctx.export || typeof requestIdleCallback !== 'function' || new URLSearchParams(location.search).has('export')) return false;
    checks.jobs.push({ stage: this, work });
    askIdle();
    return true;
  }
  /** @internal True when there is no more to do. */
  step(work: Iterator<unknown>) {
    try { return !!withArtOwner(this, () => work.next()).done; }
    catch (e) {
      this.fault = e;
      console.error(`scene ${this.ctx.id}`, e); // (it may not be the scene on screen)
      return true;
    }
  }
  /** Free this scene's baked textures on the GPU (call it from the scene's dispose()). */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    checks.jobs = checks.jobs.filter((job) => job.stage !== this);
    for (const resource of this.owned) resource.dispose();
    BUDGET.texels -= this.texels;
    releaseArtOwner(this);
    this.strip?.dispose();
    this.drawings.clear();
    this.waiting.clear();
    const { recent, live, plate } = this.player;
    const i = recent.indexOf(this); if (i >= 0) recent.splice(i, 1);
    if (live.get(this.ctx.id) === this) live.delete(this.ctx.id);
    if (!live.size && plate) { plate.dispose(); this.player.plate = undefined; }
  }
  /** In export, keep the most recently drawn stages' textures resident (TEXEL_BUDGET.resident) and release the rest. */
  private touch() {
    if (!this.ctx.export) return;
    const LRU = this.player.recent;
    const i = LRU.indexOf(this);
    if (i >= 0) LRU.splice(i, 1);
    LRU.push(this);
    let sum = LRU.reduce((n, s) => n + s.texels, 0);
    const cap = TEXEL_BUDGET.resident * SCALE * SCALE;
    while (sum > cap && LRU.length > 2) {
      const old = LRU.shift()!;
      for (const resource of old.owned) resource.dispose();
      for (const pool of old.drawings.values()) pool.ready = 0;
      sum -= old.texels;
    }
  }

  // ---- frame ------------------------------------------------------------------------------------------------
  /** Start a frame into `out`, emptied to the look's skyTop. Set `cam` (and `look`, if it changes) before or right
   * after. `keep` leaves what is already there, for a backdrop of your own painted first. */
  begin(out: THREE.WebGLRenderTarget, l?: Look, keep = false) {
    if (this.disposed) throw Error('Stage already released');
    if (this.fault) throw this.fault;
    if (!this.started && !this.building) {
      // A first player frame also retires a scene with no dispose hook.
      // An offscreen draw in build(), e.g. to find a 16-bit palette,
      // can happen while Engine.reload is still showing the old scene.
      const { live } = this.player;
      const old = live.get(this.ctx.id);
      live.set(this.ctx.id, this);
      if (old && old.ctx !== this.ctx) old.dispose();
      this.started = true;
    }
    if (l) this.look = l;
    this.transitionPost = undefined;
    this.out = out; this.frameOut = out;
    this.bounds[0] = W; this.bounds[1] = H;
    setArtOwner(this); // art baked lazily in render() is this scene's too
    this.touch();
    for (const refill of this.gases) refill();
    this.fsi = 0; this.fri = 0;
    this.si = 0; this.mi = 0; this.ri = 0; this.li = 0; this.fi = 0; this.fli = 0; this.cur = null;
    this.rn = 0; this.rfull = false;
    this.waiting.clear();
    for (const pool of this.drawings.values()) pool.next = 0;
    this.lit.length = 0;
    this.prepare();
    // Old pixels in a gap would change with the way a frame was reached.
    if (!keep) clearRT(this.renderer, out, lin(this.look.skyTop));
    // With no alpha to start from, end() can tell what nothing covered. It looks once for each frame of a render, which
    // is up to 324 of these, and in one of eight in the preview.
    this.watched = !keep && !this.told && (this.ctx.export ? SUBFRAME.k < 1 : this.frames++ % 8 === 0);
    if (this.watched) {
      const { open } = POOLS.edge ??= edgePasses(), [w, h] = targetSize(out);
      open.place(w / 2, h / 2, [w / 2, 0], [0, h / 2]);
      open.render(this.renderer, out);
    }
    return this;
  }
  /** Say so, once, when a layer stops short of the frame and the empty backdrop shows along an edge. */
  private checkEdges() {
    const { read, rt } = POOLS.edge!;
    read.u.source!.value = this.frameOut!.texture;
    try { read.render(this.renderer, rt); }
    finally { read.u.source!.value = null; }
    const px = new Uint8Array(16), { x, y, zoom } = this.cam, density = rtScale(this.frameOut);
    const report = () => {
      const gaps = ['left', 'right', 'top', 'bottom'].map((side, i) => ({ side, share: px[4 * i]! / 255, from: px[4 * i + 1]! / 255, deep: px[4 * i + 2]!, any: px[4 * i + 3]! }));
      const gap = gaps.filter((g) => g.any).sort((a, b) => b.share - a.share)[0];
      if (!gap || this.told) return;
      this.told = true;
      const at = gap.side === 'left' || gap.side === 'right' ? `y ${Math.round(gap.from * H)}` : `x ${Math.round(gap.from * W)}`;
      console.warn(`[stage] scene '${this.ctx.id}': nothing is drawn along the ${gap.side} edge of the frame, ${gap.deep < 255 ? Math.ceil(gap.deep / density) : 'over 250'} px deep on ${Math.max(1, Math.round(100 * gap.share))}% of it from ${at}, with the camera at ${Math.round(x)}, ${Math.round(y)}, zoom ${zoom.toFixed(2)}. The empty backdrop shows there. Carry that layer past the frame, or call st.clear(colour) after begin if a flat backdrop is what you want`);
    };
    // Asked for without waiting for the GPU. An export has the answer before it has the frame, the preview soon after.
    this.renderer.readRenderTargetPixelsAsync(rt, 0, 0, 4, 1, px).then(report, () => {});
  }
  /** Flush everything and return the post overrides for this frame: the act's, then `post`, then `extra`. */
  end(extra: Partial<PostParams> = {}): Partial<PostParams> {
    this.flush();
    if (this.watched) { this.watched = false; this.checkEdges(); }
    if (!checks.drawn) { checks.drawn = true; askIdle(); }
    return { ...(this.transitionPost ?? this.look.post), ...this.post, ...extra };
  }
  /** Draw into another target from here on (an offscreen pass); begin()'s target again with target(null). */
  target(rt: THREE.WebGLRenderTarget | null, keep = false) {
    this.flush();
    if (rt && !keep) clearRT(this.renderer, rt, [0, 0, 0], 0);
    this.out = rt ?? this.frameOut;
    // An offscreen drawing (e.g. a cutout in a portrait project) can
    // extend beyond the frame. Cull at its own edges.
    this.bounds = targetSize(this.out);
  }
  private prepare() {
    const r = this.cam.rot, L = this.look.L;
    this.k0.rc = Math.cos(r); this.k0.rs = Math.sin(r);
    this.k0.Lx = L[0] * this.k0.rc - L[1] * this.k0.rs; this.k0.Ly = L[0] * this.k0.rs + L[1] * this.k0.rc;
    this.k0.rot = r; this.k0.L = L;
  }
  private sync() { if (this.cam.rot !== this.k0.rot || this.look.L !== this.k0.L) this.prepare(); }
  private wind: { t: number; blow: Wind } | null = null;
  private calm?: Wind;
  /** Set the setting moving. Call it every frame with the time: whatever was baked with `flex` (grass, crowns, a bough)
   * bends to the wind, and the sun's path moves on the water. Pass a breeze() of your own to share it with a flag, a mill
   * or a tail. Two shots of one place keep one clock. null stops everything. */
  stir(t: number | null, wind?: Wind) {
    this.wind = t === null ? null : { t, blow: wind ?? (this.calm ??= breeze()) };
    return this;
  }
  /** Fill the target with one colour (instead of a sky); under a clip, only what the clip keeps. */
  clear(col: Col) {
    if (this.clip) { this.sky({ top: col, bottom: col }); return; }
    this.flush(); clearRT(this.renderer, this.out, lin(col));
  }

  /** Apply a full frame pass, optionally giving it the picture just
   * drawn under a sampler name. Never sample the active render target. */
  composite(pass: QuadPass, capture?: string) {
    this.flush();
    const source = capture ? pass.u[capture] : undefined;
    if (source && this.out) {
      const plate = this.spare(this.out);
      this.ctx.comp.draw(this.renderer,this.out.texture,plate,{mode:'replace',premult:false});
      source.value = plate.texture;
    }
    try { pass.render(this.renderer,this.out); }
    finally { if (source) source.value = null; }
  }

  /** @internal A target like this one to read the picture back from. The stages of a player share it. */
  protected spare(out: THREE.WebGLRenderTarget) {
    const [w, h] = targetSize(out);
    let { plate } = this.player;
    if (plate && (plate.width !== out.width || plate.height !== out.height)) { plate.dispose(); plate = undefined; }
    return (this.player.plate = plate ?? makeRT(w, h, { depthBuffer: false, pxScale: out.width / w }));
  }

  private strip?: THREE.WebGLRenderTarget;
  /** A glossy floor under an actor or a machine. After drawing it, reflect the
   * pixels already there, from (x,y) at the feet down h, across w centred on x.
   * For a receding edge pass its slope (rise in y for each unit right).
   * A round base centred on x over the full width takes arc, how
   * far its ends sit above y. Keep y on the nearest point at the front.
   * Objects and their reflections stay upright on both sides of the edge.
   * Includes the backdrop in that rectangle. Draw foreground objects afterwards.
   * Pass waterTime in seconds for a broken reflection on a rippling surface. */
  reflect(x: number, y: number, w: number, h: number, o: DrawOpts & { blur?: number; stretch?: number; waterTime?: number; slope?: number; arc?: number } = {}) {
    if (!this.out || !(w > 0 && h > 0) || o.alpha === 0) return;
    this.flush();
    const [cx, cy, s] = this.proj(x, y, o.depth ?? 1, o.screen);
    const a = o.screen ? 0 : this.cam.rot, co = Math.cos(a), si = Math.sin(a);
    const dx = w * s / 2, dy = h * s, stretch = Math.max(0.05, o.stretch ?? 1);
    const strip = this.strip ??= makeRT(768, 192, { depthBuffer: false, pxScale: this.paintScale });
    const { grab, glaze } = POOLS.mirror ??= reflectionPasses();
    grab.place(384, 96, [384, 0], [0, 96]);
    grab.u.source!.value = this.out.texture;
    grab.u.foot!.value.set(cx, cy);
    const slope = o.slope ?? 0, ux = (co - slope * si) * dx, uy = (si + slope * co) * dx;
    grab.u.across!.value.set(ux, uy);
    grab.u.down!.value.set(-si * dy / stretch, co * dy / stretch);
    const arc = Math.max(0, o.arc ?? 0);
    grab.u.arc!.value = arc * stretch / h;
    grab.u.size!.value.set(...targetSize(this.out));
    try { grab.render(this.renderer, strip); }
    finally { grab.u.source!.value = null; }
    const mid = (dy - arc * s) / 2, radius = (dy + arc * s) / 2;
    glaze.place(cx - si * mid, cy + co * mid, [ux, uy], [-si * radius, co * radius]);
    glaze.u.arc!.value = arc / h;
    glaze.u.strip!.value = strip.texture;
    glaze.u.strength!.value = clamp(o.alpha ?? 0.36);
    glaze.u.blur!.value = (o.blur ?? 3) * this.paintScale;
    glaze.u.water!.value.set(o.waterTime ?? 0, o.waterTime === undefined ? 0 : w, h, 1 / w);
    glaze.u.clip!.value.set(...this.clipOf(o));
    try { glaze.render(this.renderer, this.out); }
    finally { glaze.u.strip!.value = null; }
  }

  // ---- the camera ---------------------------------------------------------------------------------------------
  /** World point at depth d → screen px, and the scale there (screen px per world px). */
  project(x: number, y: number, d = 1): { x: number; y: number; s: number } {
    const p = this.proj(x, y, d, false);
    return { x: p[0], y: p[1], s: p[2] };
  }
  /** Screen px → the world point at depth d under it (inside withMagnify, the point shown there). */
  unproject(sx: number, sy: number, d = 1): { x: number; y: number } {
    const g = this.mag;
    if (g) { sx = g.x + (sx - g.x) / g.m; sy = g.y + (sy - g.y) / g.m; }
    const c = this.cam, k = d === Infinity ? 0 : 1 / Math.max(d, 0.02), s = this.scaleK(k, d);
    const dx = sx - W / 2, dy = sy - H / 2, rc = Math.cos(-c.rot), rs = Math.sin(-c.rot);
    const ux = (dx * rc - dy * rs) / s, uy = (dx * rs + dy * rc) / s;
    return { x: ux + W / 2 + (c.x - W / 2) * k, y: uy + H / 2 + (c.y - H / 2) * k };
  }
  /** Rehearsal. How far does a flat sprite extend past each edge
   * of the shot? Measured in the drawing's own units and axes before
   * rotation or mirroring. Negative is short. Check each camera pose.
   * Tests the painted rectangle and crop, ignoring opacity and masks. */
  spriteMargins(
    art: Pick<Art, 'w' | 'h' | 'ax' | 'ay' | 'pad'>,
    x: number,
    y: number,
    o: SpriteOpts = {},
    [left, top, width, height]: readonly [number, number, number, number] = [0, 0, this.bounds[0], this.bounds[1]]
  ) {
    if (o.bend) throw Error('Use an unbent backdrop to measure its margins');
    const [ax, ay] = o.anchor ?? [art.ax, art.ay];
    const [u0, v0, u1, v1] = o.crop ?? [0, 0, 1, 1];
    const [x0, y0, s] = this.proj(x, y, o.depth ?? 1, o.screen);
    const scale = s * (o.scale ?? 1),
      sx = scale * (o.sx ?? 1),
      sy = scale * (o.sy ?? 1);
    const theta = (o.rot ?? 0) + (o.screen ? 0 : this.cam.rot);
    const { w, h, pad } = art;
    const crop = u0 >= 0 && v0 >= 0 && u0 < u1 && v0 < v1 && u1 <= 1 && v1 <= 1;
    const size = width > 0 && height > 0 && w > 0 && h > 0 && pad >= 0 && sx && sy;
    if (!crop || !size || !Number.isFinite(left+top+width+height+x0+y0+sx+sy+ax+ay+theta+w+h+pad))
      throw Error('Give a finite picture rectangle and a flat sprite with a positive crop and nonzero scales');
    // Undo the rotation at the centre. Project the two half-spans
    // onto the drawing's axes. The extrema land on opposite corners.
    const c = Math.cos(theta),
      sn = Math.sin(theta);
    const dx = left + width / 2 - x0,
      dy = top + height / 2 - y0;
    const u = ax * w + (c * dx + sn * dy) / sx,
      v = ay * h + (c * dy - sn * dx) / sy;
    const du = (Math.abs(c) * width + Math.abs(sn) * height) / (2 * Math.abs(sx));
    const dv = (Math.abs(sn) * width + Math.abs(c) * height) / (2 * Math.abs(sy));
    // The crop uses padded UVs. The pad itself cannot hide a gap.
    const pw = w + 2 * pad,
      ph = h + 2 * pad;
    return {
      left: u - du - Math.max(0, u0 * pw - pad),
      right: Math.min(w, u1 * pw - pad) - u - du,
      top: v - dv - Math.max(0, v0 * ph - pad),
      bottom: Math.min(h, v1 * ph - pad) - v - dv,
    };
  }
  /** Scale (screen px per world px) of things at depth d (with withMagnify's, as project's s). */
  scaleAt(d = 1) { return this.scaleK(d === Infinity ? 0 : 1 / Math.max(d, 0.02), d) * (this.mag?.m ?? 1); }
  /** zoom^(1/d), times the dolly's d / (d + back) */
  private scaleK(k: number, d: number) {
    const b = this.cam.back ?? 0;
    const z = Math.pow(this.cam.zoom, k);
    return b === 0 || d === Infinity ? z : z * (Math.max(d, 0.02) / Math.max(1e-3, Math.max(d, 0.02) + b));
  }
  /** The same for every point at depth `d`: x → a·x − b·y + x0, y → b·x + a·y + y0 on screen, and the scale. */
  private mapAt(d: number, screen: boolean | undefined) {
    const [x0, y0, s] = this.proj(0, 0, d, screen), m = this.mag?.m ?? 1;
    return { a: screen ? m : s * this.k0.rc, b: screen ? 0 : s * this.k0.rs, x0, y0, s };
  }
  private proj(x: number, y: number, d: number, screen: boolean | undefined): [number, number, number] {
    let px: number, py: number, s: number;
    if (screen) { px = x; py = y; s = 1; }
    else {
      this.sync();
      const c = this.cam, k = d === Infinity ? 0 : 1 / Math.max(d, 0.02);
      s = this.scaleK(k, d);
      const dx = (x - (W / 2 + (c.x - W / 2) * k)) * s, dy = (y - (H / 2 + (c.y - H / 2) * k)) * s;
      px = W / 2 + dx * this.k0.rc - dy * this.k0.rs; py = H / 2 + dx * this.k0.rs + dy * this.k0.rc;
    }
    const m = this.mag;
    if (m) { px = m.x + (px - m.x) * m.m; py = m.y + (py - m.y) * m.m; s *= m.m; }
    return [px, py, s];
  }
  /** A draw's haze: its own, or its depth's (hazeAt). Light added in the air (`add` 0..1: a glow, a beam, an additive
   * sprite or line) thins faster than a surface does, `look.hazeK` per unit of depth up to hazeAt's most: a faint wash of light
   * far off is all but gone, and a bright light keeps its own (inAir). Matte art takes that line too. */
  private hazeOf(o: DrawOpts, add = 0, matte = false) {
    if (o.haze !== undefined) return o.haze;
    const d = o.depth ?? 1, line = hazeAt(this.look, d, true);
    if (matte || !(line > 0)) return line;
    const h = hazeAt(this.look, d);
    return add > 0 ? lerp(h, line, Math.min(1, add)) : h;
  }
  /** A colour (linear, with its gain) through `hz` of the air at screen height y: color.ts's hazeMix, as the sprite
   * shader does it per pixel. A colour drawn by the stage is a light in a dark air only when its gain takes it over 1 (a
   * slot, a lit window, a conduit's core: a pale line or a pale wall is a surface and fades); added light (`add`) has to
   * be about full strength to count as one, and a dark air only thins it. `g`: a mark's own gain, which its share of a
   * sunlit air takes too. `keeps`: how much of the haze a light keeps off at the draw's depth (color.ts's airKeeps). */
  private inAir(c: RGB, hz: number, y: number, add = 0, g = 1, keeps = AIR_KEEPS): RGB {
    if (!(hz > 0)) return c;
    const l = this.look, a = Math.min(1, add);
    return hazeMix(c, airOf(l, y / H, hz), hz, 1 - 0.5 * a, a, airNight(l), g, keeps);
  }
  /** The shaded side of a lit mark or polygon whose face is hazed by `hz` (`c`: the face through the air; `c0`: as
   * drawn, without its gain `g`). In a dark air it takes six tenths of the face's haze, so a far ball keeps its two
   * values: its face sinks into the air first and its shadow side stays a step under it. In a sunlit air it is the
   * hazed face mixed toward the look's shadow, or the draw's own `shade` through `day` of the haze. */
  private shadeIn(c: RGB, c0: RGB, shade: Col | undefined, hz: number, y: number, add: number, g: number, day: number, keeps = AIR_KEEPS): RGB {
    const l = this.look, n = airNight(l);
    const s0 = shade !== undefined ? lin(shade) : mixc(c0, l.shadow, 0.45);
    const dark = this.inAir([s0[0] * g, s0[1] * g, s0[2] * g], hz * (shade !== undefined ? lerp(day, 0.6, n) : 0.6), y, add, g, keeps);
    if (shade !== undefined || n >= 1) return dark;
    const sun = mixc(c, [l.shadow[0] * g, l.shadow[1] * g, l.shadow[2] * g], 0.45);
    return [lerp(sun[0], dark[0], n), lerp(sun[1], dark[1], n), lerp(sun[2], dark[2], n)];
  }
  /** How much of an added light (linear, with its gain) hazed by `hz` lands on what is behind it (MarkOpts.lands): the
   * draw's own `lands`, or, in a dark air, most of a faint wash far off (from 0.1 of haze, all of it by 0.6), none of a
   * light bright enough to be seen as one (its glow belongs to it and stays in the air). */
  landsOf(c: RGB, hz: number, y: number, o: MarkOpts): number {
    if (o.lands !== undefined) return clamp(o.lands);
    const l = this.look, n = airNight(l);
    if (!(hz > 0.1) || n <= 0) return 0;
    return n * smoothstep(0.1, 0.6, hz) * (1 - lightIn(c, airOf(l, y / H, hz), 0.5));
  }
  /** Nothing of a draw (bounding circle at px, py, radius R) is inside the clip that keeps the inside. */
  private culledByClip(px: number, py: number, R: number, o: DrawOpts) {
    const c = o.clip === undefined ? this.clip : o.clip;
    return !!c && !c.outside && Math.hypot(px - c.x, py - c.y) > c.r + R + (c.feather ?? 1);
  }
  private clipOf(o: DrawOpts): [number, number, number, number] {
    const c = o.clip === undefined ? this.clip : o.clip;
    if (!c) return [0, 0, 0, 0];
    return [c.x, c.y, c.outside ? -Math.max(c.r, 0.01) : Math.max(c.r, 0.01), c.feather ?? 1];
  }
  /** Run `fn` with another camera (a lens's magnified view, an inset), then restore. */
  withCam(c: Cam, fn: () => void) {
    const old = this.cam; this.cam = c; this.prepare();
    try { fn(); } finally { this.cam = old; this.prepare(); }
  }
  /** Run `fn` with everything magnified m times around screen point (x, y) (a lens: combine with a clip). */
  withMagnify(x: number, y: number, m: number, fn: () => void) {
    const old = this.mag; this.mag = { x, y, m };
    try { fn(); } finally { this.mag = old; }
  }
  /** Run `fn` with a clip on every draw, then restore. */
  withClip(c: Clip | null, fn: () => void) {
    const old = this.clip; this.clip = c;
    try { fn(); } finally { this.clip = old; }
  }
  /** Run `fn` with its added lights as one glow: they land on what is behind all of them (MarkOpts.lands), not on each
   * other. The halo along a road or a string of lamps goes down in two draw calls so, where each light that reaches the
   * one before it would take two of its own. */
  withOneGlow(fn: () => void) {
    this.flush();
    const old = this.glowing; this.glowing = true;
    try { fn(); } finally { this.glowing = old; }
  }
  /** Run `fn` with every sprite in it matte (SpriteOpts.matte), then restore: for something drawn by code that doesn't
   * pass the option on (a character or a paper thing far off in a dark air). */
  withMatte(fn: () => void, on = true) {
    const old = this.matte; this.matte = on;
    try { fn(); } finally { this.matte = old; }
  }

  // ---- batching -------------------------------------------------------------------------------------------------
  /** Flush what is pending (the next draw of another kind does it by itself). */
  flush() {
    this.sync();
    const c = this.cur;
    if (!c || !this.out) { this.cur = null; return; }
    if (c.kind === 'sprite') {
      const l = this.look, n = airNight(l);
      c.b.setHaze(airTop(l), l.haze, H, AIR_KEEPS * n, n, AIR_FAR);
      // A pooled material outlives the scene. Bind only while drawing,
      // including when we promote a short batch to a longer one.
      c.b.setTexture(c.tex, c.srcMode);
      if (!c.stirred) c.b.still();
      c.b.setCurl(c.art, c.curl);
      try { c.b.flush(this.renderer, this.out); }
      finally { c.b.mat.uniforms.tex!.value = null; }
    }
    else if (c.kind === 'mark') {
      // (a run's landing light first: it multiplies what was there before the run, then the run's marks go over it)
      if (c.lb) { c.lb.setLight(c.L); c.lb.flush(this.renderer, this.out); }
      if (c.b) { c.b.setLight(c.L); c.b.flush(this.renderer, this.out); }
      this.rn = 0; this.rfull = false;
    }
    else c.b.flush(this.renderer, this.out);
    this.cur = null;
  }
  private spriteBatch(tex: THREE.Texture, srcMode: number, stirred = false, curl = 0, art?: Art): SpriteBatch {
    const c = this.cur;
    if (c && c.kind === 'sprite' && c.tex === tex && c.srcMode === srcMode && !stirred && !c.stirred && c.curl === curl && c.art === art) {
      if (!c.b.full) return c.b;
      if (c.b.capacity === FEW_SPRITES) {
        const big = POOLS.sprites[this.si] ??= new SpriteBatch(1024);
        this.si++; this.fsi--;
        big.take(c.b);
        return (c.b = big);
      }
    }
    this.flush();
    const b = POOLS.fewSprites[this.fsi] ??= new SpriteBatch(FEW_SPRITES);
    this.fsi++;
    // A preview edit can interrupt the previous frame before end().
    // Open each run empty even if it last belonged to another scene.
    b.count = 0;
    this.cur = { kind: 'sprite', b, tex, srcMode, stirred, curl, art };
    return b;
  }
  private shortMarks() {
    const b = POOLS.few[this.fi] ??= new MarkBatch(RUN_FEW);
    this.fi++;
    b.count = 0;
    return b;
  }
  private markBatch(): MarkBatch {
    // (a batch has one light, set when it flushes: a camera's roll (withCam) or the look's light changing mid-frame
    // starts a new batch, so every mark keeps the light it was drawn under)
    this.sync();
    const c = this.cur, Lx = this.k0.Lx, Ly = this.k0.Ly;
    if (c && c.kind === 'mark' && c.L[0] === Lx && c.L[1] === Ly && !this.rfull) {
      // (a run that has only landing light so far gets its batch of marks when the first one comes: a small one,
      // which gives way to a full-size one if the run goes on)
      if (!c.b) return (c.b = this.shortMarks());
      if (!c.b.full) return c.b;
      if (c.b.capacity === RUN_FEW) return (c.b = this.grown(c.b, false));
    }
    this.flush();
    const b = this.shortMarks();
    this.cur = { kind: 'mark', b, lb: null, L: [Lx, Ly] };
    return b;
  }
  /**
   * The batch for light that lands on what is there (MarkOpts.lands): one that multiplies, drawn before the marks of
   * its run. A run is the marks from the first landing light on, for as long as each later landing light may be drawn
   * ahead of the marks that came before it in the run without the frame showing it: its light must multiply
   * everything drawn before it, and drawn ahead it misses the run's earlier marks, so it joins only while what it
   * would have added to each of them stays under RUN_SLACK (the mark's brightest value × the landing light's
   * strength × how much of the one lies on the other: for two glows the most their two falloffs reach together, for
   * a shape with an edge all of it wherever the boxes meet). Faint lights spread over a far plane (a town's windows,
   * a conduit's halo) so make two draw calls a run where every one of them would make two; a light that lands on
   * something bright drawn just before it starts a new run, and is drawn in its own turn.
   * (x, y, ex, ey): the landing mark's box on screen, centre and half size; `g`: a glow's sharpness over its radius
   * squared, else 0; `lk`: the most it multiplies by, less 1.
   */
  private landBatch(x: number, y: number, ex: number, ey: number, g: number, lk: number): MarkBatch {
    this.sync();
    const c = this.cur, Lx = this.k0.Lx, Ly = this.k0.Ly;
    if (c && c.kind === 'mark' && c.lb && !(c.lb.full && c.lb.capacity > RUN_FEW) && c.L[0] === Lx && c.L[1] === Ly && (this.glowing || this.runTakes(x, y, ex, ey, g, lk))) {
      if (c.lb.full) c.lb = this.grown(c.lb, true);
      return c.lb;
    }
    this.flush();
    const lb = POOLS.fewLands[this.fli] ?? (POOLS.fewLands[this.fli] = new MarkBatch(RUN_FEW, true));
    this.fli++;
    lb.count = 0;
    this.cur = { kind: 'mark', b: null, lb, L: [Lx, Ly] };
    return lb;
  }
  /** A full-size batch holding what a run's small one (RUN_FEW) held, for a run that goes on: the small one was not
   * drawn yet, so the next run takes it again. */
  private grown(b: MarkBatch, lands: boolean): MarkBatch {
    let big: MarkBatch;
    if (lands) { big = POOLS.lands[this.li] ?? (POOLS.lands[this.li] = new MarkBatch(256, true)); this.li++; this.fli--; }
    else { big = POOLS.marks[this.mi] ?? (POOLS.marks[this.mi] = new MarkBatch(4096)); this.mi++; this.fi--; }
    big.take(b);
    return big;
  }
  /** Whether a landing light may join the run (landBatch), and if so its light counted over the marks it reaches. */
  private runTakes(x: number, y: number, ex: number, ey: number, g: number, lk: number): boolean {
    if (this.rfull) return false;
    const R = this.run, hit = this.rhit, acc = this.racc, x0 = x - ex, x1 = x + ex, y0 = y - ey, y1 = y + ey;
    let nh = 0;
    for (let i = 0, j = 0; i < this.rn; i++, j += 9) {
      if (R[j]! >= x1 || R[j + 2]! <= x0 || R[j + 1]! >= y1 || R[j + 3]! <= y0) continue;
      // how much of the one lies on the other at most: two glows, where their falloffs' product peaks between their
      // centres; a glow and a shape with an edge, the glow at the shape's nearest point; two shapes with edges, all
      const gi = R[j + 6]!;
      let p = 1;
      if (gi > 0 && g > 0) { const dx = R[j + 4]! - x, dy = R[j + 5]! - y; p = Math.exp(-(dx * dx + dy * dy) * (gi * g) / (gi + g)); }
      else if (gi > 0) { const dx = Math.max(0, Math.abs(R[j + 4]! - x) - ex), dy = Math.max(0, Math.abs(R[j + 5]! - y) - ey); p = Math.exp(-(dx * dx + dy * dy) * gi); }
      else if (g > 0) { const dx = Math.max(R[j]! - x, x - R[j + 2]!, 0), dy = Math.max(R[j + 1]! - y, y - R[j + 3]!, 0); p = Math.exp(-(dx * dx + dy * dy) * g); }
      const a = R[j + 8]! + lk * p;
      if (R[j + 7]! * a > RUN_SLACK) return false;
      hit[nh] = i; acc[nh] = a; nh++;
    }
    for (let n = 0; n < nh; n++) R[hit[n]! * 9 + 8] = acc[n]!;
    return true;
  }
  /** Notes a mark just added to a run's batch (landBatch): where it is and the brightest value it draws. */
  private runNote(x: number, y: number, ex: number, ey: number, g: number, peak: number) {
    if (this.rn >= RUN_MAX) { this.rfull = true; return; }
    const R = this.run, j = this.rn++ * 9;
    R[j] = x - ex; R[j + 1] = y - ey; R[j + 2] = x + ex; R[j + 3] = y + ey; R[j + 4] = x; R[j + 5] = y; R[j + 6] = g; R[j + 7] = peak; R[j + 8] = 0;
  }
  private longRibbons(nv: number) {
    // One continuous curve cannot be split at a buffer boundary:
    // that would introduce another pair of end caps.
    let b = POOLS.ribs[this.ri];
    if (!b || b.capV < nv) {
      b?.dispose();
      b = POOLS.ribs[this.ri] = new RibbonBatch(Math.max(RIBS, 2 ** Math.ceil(Math.log2(nv))));
    }
    this.ri++;
    return b;
  }
  private ribbonBatch(nv: number): RibbonBatch {
    const c = this.cur;
    if (c && c.kind === 'ribbon') {
      if (c.b.room(nv)) return c.b;
      if (c.b.capV === FEW_RIBS && c.b.nv + nv <= RIBS) {
        const big = this.longRibbons(c.b.nv + nv);
        big.take(c.b);
        this.fri--;
        return (c.b = big);
      }
    }
    this.flush();
    let b: RibbonBatch;
    if (nv > FEW_RIBS) b = this.longRibbons(nv);
    else {
      b = POOLS.fewRibs[this.fri] ??= new RibbonBatch(FEW_RIBS);
      this.fri++;
    }
    b.nv = b.ni = 0;
    this.cur = { kind: 'ribbon', b };
    return b;
  }

  // ---- sprites (baked art) -----------------------------------------------------------------------------------
  /** Draw an Art at world (x, y): parallax, rim light, haze, tint/gain, soft focus, silhouette. */
  sprite(a: Art | Layered, x: number, y: number, o: SpriteOpts = {}): void {
    if ('layers' in a) {
      if (o.slice) throw Error('A picture in layers has no slices. Bake it in one piece to cut it');
      const at = o.anchor;
      if (o.haze === undefined && a.data?.haze !== undefined) o = { ...o, haze: a.data.haze };
      for (const l of a.layers) this.sprite(l, x, y, at ? { ...o, anchor: [(at[0] * a.w + (l.ox ?? 0)) / l.w, (at[1] * a.h + (l.oy ?? 0)) / l.h] } : o);
      return;
    }
    const alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    // A picture with a sky of its own has its air painted in (paintValley returns haze: 0). A second helping took the
    // golden hour's lake to one flat peach.
    if (o.haze === undefined && a.data?.haze !== undefined) o = { ...o, haze: a.data.haze };
    const d = o.depth ?? 1, sc = o.scale ?? 1, sx = (o.sx ?? 1) * sc, sy = (o.sy ?? 1) * sc;
    if (sx === 0 || sy === 0) return;
    const rot = o.rot ?? 0, [axn, ayn] = o.anchor ?? [a.ax, a.ay];
    const lcx = a.w * (0.5 - axn) * sx, lcy = a.h * (0.5 - ayn) * sy, cr = Math.cos(rot), sr = Math.sin(rot);
    const [px, py, s] = this.proj(x + lcx * cr - lcy * sr, y + lcx * sr + lcy * cr, d, o.screen);
    const hx = (a.w / 2 + a.pad) * sx * s, hy = (a.h / 2 + a.pad) * sy * s;
    const tr = rot + (o.screen ? 0 : this.cam.rot), c2 = Math.cos(tr), s2 = Math.sin(tr);
    // (A bend that has died away to next to nothing is none. The shader would take its pivot for a slice.)
    const bend = Math.abs(o.bend ?? 0) < 1e-9 ? 0 : o.bend!, R = (Math.abs(hx) + Math.abs(hy)) * (1 + Math.min(1.5, Math.abs(bend)));
    // Use the projected corners while the drawing is flat. Keep
    // the larger reach for bends and lamps spilling out of windows.
    const wide = bend || a.data?.bays;
    const ex = wide ? R : Math.abs(hx * c2) + Math.abs(hy * s2);
    const ey = wide ? R : Math.abs(hy * c2) + Math.abs(hx * s2);
    if (px + ex < -2 || px - ex > this.bounds[0] + 2 || py + ey < -2 || py - ey > this.bounds[1] + 2) return;
    // The same hand casts onto a coat and both knees. Reject a
    // missed receiver before queueing the sprite. Test the disc
    // against the padded, rotated rectangle in its own axes. A
    // bending sprite can reach outside it, so keep its wider bound.
    const clip = o.clip === undefined ? this.clip : o.clip;
    const path = o.shadowPath;
    let first = 1;
    if (path) {
      while (first < path.length && misses(path[first - 1]!, path[first]!, px, py, ex, ey)) first++;
      if (first >= path.length) return;
    } else if (clip && !clip.outside) {
      if (bend) {
        if (this.culledByClip(px, py, R, o)) return;
      } else {
        const dx = px - clip.x, dy = py - clip.y;
        const rx = Math.max(0, Math.abs(c2 * dx + s2 * dy) - Math.abs(hx));
        const ry = Math.max(0, Math.abs(c2 * dy - s2 * dx) - Math.abs(hy));
        const r = Math.max(0.01, clip.r) + Math.max(0.5, clip.feather ?? 1) + 0.5;
        if (rx * rx + ry * ry > r * r) return;
      }
    }
    if (this.waiting.size) {
      const q = this.waiting.get(a.tex);
      if (q) {
        for (const draw of q) draw();
        this.waiting.delete(a.tex);
      }
    }
    if (a.data && a.data.bays && rot === 0 && bend === 0 && !o.screen && !o.crop && (!o.slice || o.slice.rest) && this.lit.length < 64) this.lit.push({ art: a, x, y, sx, sy, ax: axn, ay: ayn, depth: d, haze: o.haze });
    let u0 = a.u0, v0 = a.v0, u1 = a.u1, v1 = a.v1;
    if (a.drift && this.wind && o.still !== true) {
      const gone = ((a.drift * this.wind.t) / a.w) % 1 * (u1 - u0);
      u0 -= gone; u1 -= gone;
    }
    let qx = hx, qy = hy, ox = 0, oy = 0;
    if (o.crop) { // a part: shrink the quad to it, move its centre
      const [c0, c1, c3, c4] = o.crop;
      const nu0 = u0 + (u1 - u0) * c0, nv0 = v0 + (v1 - v0) * c1, nu1 = u0 + (u1 - u0) * c3, nv1 = v0 + (v1 - v0) * c4;
      ox = ((c0 + c3) / 2 - 0.5) * 2 * hx; oy = ((c1 + c4) / 2 - 0.5) * 2 * hy;
      qx = hx * (c3 - c0); qy = hy * (c4 - c1);
      u0 = nu0; v0 = nv0; u1 = nu1; v1 = nv1;
    }
    // A slice's sides on this quad (−1..1), the other way round for all but the slice.
    let from = 0, to = 0;
    if (o.slice) {
      if (bend) throw Error('A drawing with a bend has no slices');
      const on = (u: number) => clamp(((u + (axn - 0.5) * a.w) * sx * s - ox) / qx, -2, 2);
      const l = on(o.slice.from), r = on(o.slice.to);
      // (Too thin for the GPU's numbers to tell its sides apart, it is none.)
      if (r - l > 1e-5) [from, to] = o.slice.rest ? [r, l] : [l, r];
      else if (!o.slice.rest) return;
    }
    const cx = px + ox * c2 - oy * s2, cy = py + ox * s2 + oy * c2;
    // A drawing that moves by itself is a run of its own. The place of each side carries the wind across it.
    const moves = this.wind && !path && o.still !== true ? movesOf(a) : null;
    const curl = a.curl && o.curl ? o.curl : 0, turned = curl ? a : undefined;
    const b = this.spriteBatch(a.tex, a.srcMode, !!moves, curl, turned), D = b.data, i = b.next(bend);
    if (moves) {
      const at = (u: number) => x + (u - axn * a.w) * sx * cr;
      setStir(b.mat.uniforms, a, moves, this.wind!.blow, this.wind!.t, at(-a.pad), at(a.w + a.pad), Math.sign(sx), Math.sign(sy));
    }
    D[i] = cx; D[i + 1] = cy;
    D[i + 2] = qx * c2; D[i + 3] = qx * s2;
    D[i + 4] = -qy * s2; D[i + 5] = qy * c2;
    D[i + 6] = u0; D[i + 7] = v0; D[i + 8] = u1; D[i + 9] = v1;
    const tint = o.tint === undefined ? ONE : lin(o.tint), g = o.gain ?? 1;
    D[i + 10] = tint[0] * g; D[i + 11] = tint[1] * g; D[i + 12] = tint[2] * g; D[i + 13] = alpha;
    // (the haze, with the share of itself a light keeps at this depth and, in its sign, whether the art is matte: the
    // shader's air step)
    const matte = o.matte ?? this.matte, hz = this.hazeOf(o, o.add ?? 0, matte);
    D[i + 14] = hazePack(hz, airKeeps(d) / AIR_KEEPS, matte); D[i + 15] = o.add ?? 0; D[i + 16] = o.blur ?? 0; D[i + 17] = o.flat ?? 0;
    const rimK = (o.rim ?? a.rim ?? 1) * this.look.rimK;
    if (!path && rimK > 0 && !(o.flat && o.flat >= 1) && qx !== 0 && qy !== 0) {
      const lx0 = this.k0.Lx, ly0 = this.k0.Ly;
      const lx = (lx0 * c2 + ly0 * s2) * Math.sign(sx), ly = (-lx0 * s2 + ly0 * c2) * Math.sign(sy);
      const rw = o.rimWidth ?? 3;
      D[i + 18] = (lx * rw) / (2 * Math.abs(qx)) * (u1 - u0);
      D[i + 19] = (ly * rw) / (2 * Math.abs(qy)) * (v1 - v0);
      const rc = lin(o.rimColor ?? this.look.rim);
      D[i + 22] = rc[0] * rimK; D[i + 23] = rc[1] * rimK; D[i + 24] = rc[2] * rimK;
    } else { D[i + 18] = 0; D[i + 19] = 0; D[i + 22] = 0; D[i + 23] = 0; D[i + 24] = 0; }
    // the bend: its curvature (the turn over the art's length from the pivot to its far end, in screen px; mirrored with
    // the art, so it turns the way `rot` does) and its pivot on this quad (−1..1 on both axes: the anchor, or `bendFrom`)
    if (bend !== 0 && qx !== 0 && qy !== 0) {
      const pqx = ((axn - 0.5) * a.w) / (a.w / 2 + a.pad), pqy = (((o.bendFrom ?? ayn) - 0.5) * a.h) / (a.h / 2 + a.pad);
      D[i + 20] = (bend / (Math.abs(hy) * (1 + Math.abs(pqy)))) * Math.sign(sx * sy);
      D[i + 21] = (pqx * hx - ox) / qx; D[i + 25] = (pqy * hy - oy) / qy;
    } else { D[i + 20] = 0; D[i + 21] = from; D[i + 25] = to; }
    if (!path) {
      const cl = this.clipOf(o);
      D[i + 26] = cl[0]; D[i + 27] = cl[1]; D[i + 28] = cl[2]; D[i + 29] = Math.max(.5, cl[3]);
    }
    for (let j = 30; j < 54; j++) D[i + j] = 0;
    if (o.sources && o.sources.length) this.lightOf(D, i, a, o, cx, cy, qx, qy, c2, s2, sx, sy, u1 - u0, v1 - v0);
    if (path) {
      // Every link has the same projection and light. Set those up
      // just once, even if the path crosses a batch boundary.
      let dest = b;
      for (let n = first; n < path.length; n++) {
        const start = path[n - 1]!, end = path[n]!;
        let j = i;
        if (n > first) {
          if (misses(start, end, px, py, ex, ey)) continue;
          if (dest.full) dest = this.spriteBatch(a.tex, a.srcMode, false, curl, turned);
          j = dest.next(bend);
          if (dest === b) D.copyWithin(j, i, i + SPRITE_STRIDE);
          else dest.data.set(D.subarray(i, i + SPRITE_STRIDE), j);
        }
        const d = dest.data;
        d[j + 22] = end.x; d[j + 23] = end.y; d[j + 24] = Math.max(.01, end.r);
        d[j + 26] = start.x; d[j + 27] = start.y; d[j + 28] = Math.max(.01, start.r); d[j + 29] = -1;
      }
    }
  }
  /** A sprite's light from the scene's sources (D[i + 30..53]), lit in the sprite's own composite (stage-gl.ts): the two
   * sources that show most on this art, each evaluated at every pixel (two lamps at either end of a panel light both
   * ends; two that reach a part equally both show, so nothing changes hands in a frame). Per light: its colour, its
   * reach and how much of it the surface turns in, and its rim's tap toward it (fading out as the source comes inside
   * the box: the key under the paw that presses it). */
  private lightOf(D: Float32Array, i: number, a: Art, o: SpriteOpts, cx: number, cy: number, qx: number, qy: number, c2: number, s2: number, sx: number, sy: number, du: number, dv: number) {
    // the receiver's share (a flat fill or a pure light takes the light in proportion): it scales the colour each light
    // gives, not the size of its patch, which is the emitter's (its k)
    const keep = (1 - clamp(o.add ?? 0)) * (1 - clamp(o.flat ?? 0));
    if (!(keep > 0) || qx === 0 || qy === 0) return;
    const d = o.depth ?? 1, hw = Math.abs(qx), hh = Math.abs(qy), partRim = o.sourceRim ?? a.rim ?? 1;
    const all: { S: Source; n: number; w: number; x: number; y: number; r: number; rk: number }[] = [];
    o.sources!.forEach((S, n) => {
      const k = S.k ?? 1, wash = S.wash ?? SOURCE.wash;
      if (!(k > 0) || !(S.r > 0)) return;
      const [lx, ly, ls] = this.proj(S.x, S.y, S.depth ?? d, o.screen);
      // the source in the art's box axes (px): its distance to the box (0 inside it), and whether it sits inside it
      const dx = lx - cx, dy = ly - cy, ux = dx * c2 + dy * s2, uy = -dx * s2 + dy * c2, r = S.r * ls;
      const box = Math.hypot(Math.max(Math.abs(ux) - hw, 0), Math.max(Math.abs(uy) - hh, 0));
      const edge = S.backlight ? o.backRim ?? partRim : partRim;
      const rk = (S.rim ?? SOURCE.rim) * edge * smootherstep(0.7, 1.3, Math.max(Math.abs(ux) / hw, Math.abs(uy) / hh));
      // what it can show here: its rim (the reach, k) or its patch (near × the reach × √k, the patch drawing in with
      // the light), whichever reaches further into the box
      // (each channel by how much it can show: a rim by its strength and its width in px, a patch by how far it turns)
      const wRim = rk > 0 ? k * clamp(rk) * clamp((S.width ?? SOURCE.width) / 1.5) * (1 - smootherstep(0, r, box)) : 0;
      const wWash = wash > 0 ? Math.min(1, k) * clamp(wash) * (1 - smootherstep(0, clamp(S.near ?? SOURCE.near, 0.0005, 1) * r * Math.sqrt(Math.min(1, k)), box)) : 0;
      const w = Math.max(wRim, wWash);
      if (w > 0.002) all.push({ S, n, w, x: lx, y: ly, r, rk });
    });
    if (!all.length) return;
    // the two that show most (on a tie, the earlier in the sources: two steady lamps stay lit whatever a third does,
    // and a third that overtakes one takes its place at once), written in the sources' own order so their overlap
    // never changes as their weights cross
    all.sort((p, q) => q.w - p.w || p.n - q.n);
    const two = all.slice(0, 2).sort((p, q) => p.n - q.n);
    two.forEach((t, slot) => {
      const { S, x: bx, y: by, r: br, rk } = t, j = i + 30 + 12 * slot;
      const k = S.k ?? 1, L = lin(S.color), lm = Math.max(1e-3, L[0], L[1], L[2]);
      if (k <= 0.002) return;
      const dx = bx - cx, dy = by - cy, m = Math.hypot(dx, dy);
      const nx = m > 1e-3 ? dx / m : 0, ny = m > 1e-3 ? dy / m : -1, rw = S.width ?? SOURCE.width;
      const lx = (nx * c2 + ny * s2) * Math.sign(sx), ly = (-nx * s2 + ny * c2) * Math.sign(sy);
      D[j] = bx; D[j + 1] = by; D[j + 2] = br; D[j + 3] = (S.backlight ? -1 : 1) * clamp(S.near ?? SOURCE.near, 0.0005, 1);
      D[j + 4] = L[0] / lm; D[j + 5] = L[1] / lm; D[j + 6] = L[2] / lm; D[j + 7] = k;
      D[j + 8] = rk > 0 ? (lx * rw) / (2 * hw) * du : 0; D[j + 9] = rk > 0 ? (ly * rw) / (2 * hh) * dv : 0;
      D[j + 10] = rk * keep; D[j + 11] = (S.wash ?? SOURCE.wash) * keep;
    });
  }

  // ---- marks (procedural shapes) ----------------------------------------------------------------------------
  private mark(kind: number, x: number, y: number, hx: number, hy: number, param: number, col: Col, o: MarkOpts, defAdd = 0) {
    const alpha = o.alpha ?? 1;
    if (alpha <= 0) return;
    const [px, py, s] = this.proj(x, y, o.depth ?? 1, o.screen);
    const sx = hx * s, sy = hy * s, R = Math.abs(sx) + Math.abs(sy) + (o.feather ?? 0) * s + 2;
    if (px + R < 0 || px - R > this.bounds[0] || py + R < 0 || py - R > this.bounds[1]) return;
    if (this.culledByClip(px, py, R, o)) return;
    const tr = (o.rot ?? 0) + (o.screen ? 0 : this.cam.rot);
    const g = o.gain ?? 1, add = o.add ?? defAdd, hz = this.hazeOf(o, add), l = this.look, kp = airKeeps(o.depth ?? 1);
    // (the colour with its gain, then the air: a light keeps its own colour through it, a dark lifts)
    const c0 = lin(col), cg: RGB = [c0[0] * g, c0[1] * g, c0[2] * g], c = this.inAir(cg, hz, py, add, g, kp);
    // (added light, the part of it that lands on what is behind it: the same shape drawn first into a batch that
    // multiplies, as strong as the thing it lands on is still seen through the air, and the rest added as it was)
    const land = add > 0 ? this.landsOf(cg, hz, py, o) * Math.min(1, add) : 0;
    // (the mark's box on screen, as its quad is drawn, and a glow's falloff: what a run of marks is tested with)
    const cr = tr ? Math.cos(tr) : 1, sr = tr ? Math.sin(tr) : 0, fe = (o.feather ?? 0) * s;
    const edge = kind === MK.glow || kind === MK.sparkle || kind === MK.beam ? 0 : fe + 1.5, wx = Math.max(0.01, sx), wy = Math.max(0.01, sy), bx = wx + edge, by = wy + edge;
    const ct = Math.abs(cr), sn = Math.abs(sr), ex = ct * bx + sn * by, ey = sn * bx + ct * by;
    const gq = kind === MK.glow ? (param > 0 ? param : 4) / (Math.max(bx, by) * Math.max(bx, by)) : 0;
    const cl = this.clipOf(o), shape = kind === MK.rect || kind === MK.ring ? param * s : param;
    const put = (b: MarkBatch, lit: number, r: number, gr: number, bl: number, al: number) => {
      const D = b.data, i = b.next();
      D[i] = px; D[i + 1] = py; D[i + 2] = wx; D[i + 3] = wy; D[i + 4] = cr; D[i + 5] = sr;
      D[i + 6] = kind; D[i + 7] = shape; D[i + 8] = fe; D[i + 9] = lit;
      D[i + 10] = r; D[i + 11] = gr; D[i + 12] = bl; D[i + 13] = al;
      D[i + 14] = 1; D[i + 15] = 1; D[i + 16] = 1; D[i + 17] = 1; D[i + 18] = 0; D[i + 19] = 0; D[i + 20] = 0; D[i + 21] = 0;
      D[i + 22] = cl[0]; D[i + 23] = cl[1]; D[i + 24] = cl[2]; D[i + 25] = cl[3];
      return i;
    };
    if (land > 0.004) {
      const k = LANDS * (1 - (o.haze ?? hazeAt(l, o.depth ?? 1)));
      put(this.landBatch(px, py, ex, ey, gq, Math.max(cg[0], cg[1], cg[2]) * k * alpha * land), 0, cg[0] * k, cg[1] * k, cg[2] * k, alpha * land);
      if (land >= 0.996) return;
    }
    const b = this.markBatch(), lit = o.lit ?? 0, i = put(b, lit, c[0], c[1], c[2], alpha * (1 - land)), D = b.data;
    D[i + 17] = add;
    let rk = 0;
    if (lit > 0) {
      const sh = this.shadeIn(c, c0, o.shade, hz, py, add, g, 1, kp);
      D[i + 14] = sh[0]; D[i + 15] = sh[1]; D[i + 16] = sh[2];
      rk = (o.rim ?? 1) * l.rimK;
      D[i + 18] = l.rim[0] * rk; D[i + 19] = l.rim[1] * rk; D[i + 20] = l.rim[2] * rk;
    }
    const cu = this.cur;
    if (cu && cu.kind === 'mark' && cu.lb) this.runNote(px, py, ex, ey, gq, (Math.max(c[0], c[1], c[2]) + (rk > 0 ? Math.max(l.rim[0], l.rim[1], l.rim[2]) * rk : 0)) * alpha * (1 - land));
  }
  /** A disc (radius r) or, with ry, an ellipse. */
  disc(x: number, y: number, r: number, col: Col, o: MarkOpts & { ry?: number } = {}) { this.mark(MK.ellipse, x, y, r, o.ry ?? r, 0, col, o); }
  /** A rectangle centred on (x, y), corner radius `r` (world px; min(w,h)/2 makes a capsule). */
  rect(x: number, y: number, w: number, h: number, col: Col, o: MarkOpts & { r?: number } = {}) { this.mark(MK.rect, x, y, w / 2, h / 2, o.r ?? 0, col, o); }
  /** A capsule from a to b, radius r (limbs, pills, rounded bars). */
  capsule(ax: number, ay: number, bx: number, by: number, r: number, col: Col, o: MarkOpts = {}) {
    const len = Math.hypot(bx - ax, by - ay);
    this.mark(MK.rect, (ax + bx) / 2, (ay + by) / 2, len / 2 + r, r, r, col, { ...o, rot: Math.atan2(by - ay, bx - ax) + (o.rot ?? 0) });
  }
  /** A ring (an ellipse's outline) of thickness `th` (world px) inside radius r. */
  ring(x: number, y: number, r: number, th: number, col: Col, o: MarkOpts & { ry?: number } = {}) { this.mark(MK.ring, x, y, r, o.ry ?? r, th, col, o); }
  /** Soft light (added by default): a gaussian disc of radius r, `gain` > 1 to bloom; k sharpens (default 4). */
  glow(x: number, y: number, r: number, col: Col, o: MarkOpts & { ry?: number; k?: number } = {}) { this.mark(MK.glow, x, y, r, o.ry ?? r, o.k ?? 4, col, o, 1); }
  /** A four-pointed sparkle (the brightest stars, a glint). */
  sparkle(x: number, y: number, r: number, col: Col, o: MarkOpts = {}) { this.mark(MK.sparkle, x, y, r, r, 0, col, o, 1); }
  /** An isosceles triangle, apex up before `rot`, w wide and h tall, centred. */
  tri(x: number, y: number, w: number, h: number, col: Col, o: MarkOpts = {}) { this.mark(MK.tri, x, y, w / 2, h / 2, 0, col, o); }
  /** A cone of light from an apex at (x, y) toward angle `dir` (radians, 0 = right, π/2 = down), `len` long and
   * `spread` wide at its end, `apex` (0..1 of spread) wide at the apex: a search beam, a lamp's cone. Added. */
  beam(x: number, y: number, dir: number, len: number, spread: number, col: Col, o: MarkOpts & { apex?: number } = {}) {
    const cx = x + Math.cos(dir) * len / 2, cy = y + Math.sin(dir) * len / 2;
    this.mark(MK.beam, cx, cy, spread / 2, len / 2, o.apex ?? 0.08, col, { ...o, rot: dir - Math.PI / 2 + (o.rot ?? 0) }, 1);
  }
  /**
   * Puffs that merge into one stylized cloud (smoke, steam, clouds): every puff's shade disc first, then every lit
   * disc shifted toward the key light and a little smaller, so the set reads as one opaque, two-tone body with no
   * seams inside. A puff fades by shrinking (r → 0); `alpha` applies to each disc (keep it 1 while puffs overlap).
   */
  puffs(list: readonly { x: number; y: number; r: number }[], lit: Col, shade: Col, o: MarkOpts & { k?: number; hi?: Col } = {}) {
    const k = o.k ?? 0.2, L = this.look.L, base: MarkOpts = { depth: o.depth, haze: o.haze, alpha: o.alpha, screen: o.screen, clip: o.clip, gain: o.gain };
    for (const p of list) if (p.r > 0.3) this.disc(p.x, p.y, p.r, shade, { ...base, feather: o.feather ?? p.r * 0.03 });
    for (const p of list) if (p.r > 0.3) this.disc(p.x + L[0] * p.r * k, p.y + L[1] * p.r * k, p.r * (1 - k * 0.85), lit, { ...base, feather: o.feather ?? p.r * 0.03 });
    if (o.hi) for (const p of list) if (p.r > 6) this.disc(p.x + L[0] * p.r * 0.42, p.y + L[1] * p.r * 0.42, p.r * 0.3, o.hi, { ...base, alpha: (o.alpha ?? 1) * 0.6, feather: p.r * 0.1 });
  }
  /** A soft contact shadow on the ground under something (ellipse w × h, centred at its foot). */
  contact(x: number, y: number, w: number, h: number, o: MarkOpts = {}) {
    this.mark(MK.glow, x, y, w / 2, h / 2, 2.6, this.look.shadow, { alpha: 0.5, ...o, add: 0 });
  }

  // ---- lines (ribbons) --------------------------------------------------------------------------------------
  /** A polyline of width `width` (world px at its depth): round caps, mitred joins, AA; feather for soft glows. */
  line(pts: readonly P[], width: number, col: Col, o: LineOpts = {}) {
    const alpha = o.alpha ?? 1;
    if (alpha <= 0 || pts.length < 2) return;
    const d0 = o.depth ?? 1, add = o.add ?? 0, hz0 = this.hazeOf(o, add), perHaze = o.haze === undefined && !o.screen, fea = o.feather ?? 0;
    let L: Float64Array = lineRoom(pts.length + 1), n = 0, d = d0, on = this.mapAt(d, o.screen), hz = hz0, airy = hz0 > 0, sharp = false;
    for (const p of pts) {
      let x: number, y: number, dp = d0, w = 1, a = 1;
      if (Array.isArray(p)) { x = p[0]; y = p[1]; dp = p[2] ?? d0; }
      else { const v = p as { x: number; y: number; d?: number; w?: number; a?: number }; x = v.x; y = v.y; dp = v.d ?? d0; w = v.w ?? 1; a = v.a ?? 1; }
      if (dp !== d) {
        d = dp; on = this.mapAt(d, o.screen); hz = perHaze && d !== d0 ? this.hazeOf({ depth: d }, add) : hz0;
        if (hz > 0) airy = true;
      }
      const X = on.a * x - on.b * y + on.x0, Y = on.b * x + on.a * y + on.y0, j = n * LINE;
      if (n && Math.abs(X - L[j - LINE]!) < 0.01 && Math.abs(Y - L[j - LINE + 1]!) < 0.01) continue;
      L[j] = X; L[j + 1] = Y; L[j + 2] = (o.px ? 1 : on.s) * w; L[j + 3] = a; L[j + 4] = hz;
      if (n) {
        const dx = L[j - 3] = X - L[j - LINE]!, dy = L[j - 2] = Y - L[j - LINE + 1]!;
        L[j - 1] = Math.sqrt(dx * dx + dy * dy);
        if (n > 1 && dx * L[j - LINE - 3]! + dy * L[j - LINE - 2]! < 0) sharp = true;
      }
      n++;
    }
    if (sharp && (o.fillet ?? true)) [L, n] = filletSharp(L, n, width / 2, fea);
    const closed = !!o.closed && n > 2;
    if (closed) {
      L.copyWithin(n * LINE, 0, 5);
      const j = n++ * LINE, dx = L[j - 3] = L[0]! - L[j - LINE]!, dy = L[j - 2] = L[1]! - L[j - LINE + 1]!;
      L[j - 1] = Math.sqrt(dx * dx + dy * dy);
    }
    if (n < 2) return;
    const b = this.ribbonBatch(n * 2), D = b.data, I = b.idx, base = b.nv;
    const g = o.gain ?? 1, cl0 = lin(col), c0: RGB = [cl0[0] * g, cl0[1] * g, cl0[2] * g];
    // (a line's lights keep the haze off by the line's own depth, wherever its points stand)
    const [dash0, dash1] = o.dash ?? [0, 0], cl = this.clipOf(o), kp = airKeeps(d0);
    // its length on screen, in px
    let len = 0;
    for (let i = 0; i < n - 1; i++) len += L[i * LINE + 7]!;
    let along = 0, c = c0, tx0 = 0, ty0 = 0;
    if (closed) { const j = (n - 2) * LINE, m = L[j + 7]! || 1; tx0 = L[j + 5]! / m; ty0 = L[j + 6]! / m; }
    for (let i = 0, j = 0; i < n; i++, j += LINE) {
      // the way in, the way out, and the miter between them
      const last = i === n - 1, out = last ? (closed ? 0 : -1) : j;
      let tx1 = tx0, ty1 = ty0;
      if (out >= 0) { const m = L[out + 7]! || 1; tx1 = L[out + 5]! / m; ty1 = L[out + 6]! / m; }
      if (!i && !closed) { tx0 = tx1; ty0 = ty1; }
      let tx = tx0 + tx1, ty = ty0 + ty1; const tm = Math.sqrt(tx * tx + ty * ty);
      if (tm < 1e-6) { tx = tx1; ty = ty1; } else { tx /= tm; ty /= tm; }
      const s = L[j + 2]!, hw = (width / 2) * s, fe = fea * s, ext = hw + fe + 1.5, mit = ext / Math.max(0.4, ty * ty1 + tx * tx1);
      let px = L[j]!, py = L[j + 1]!, at = along;
      if (!closed && !i) { px -= tx * ext; py -= ty * ext; at = -ext; }
      if (!closed && last) { px += tx * ext; py += ty * ext; at = len + ext; }
      if (airy) c = this.inAir(c0, L[j + 4]!, L[j + 1]!, add, g, kp);
      for (let side = -1, k = b.nv * RIB_STRIDE; side < 2; side += 2, k += RIB_STRIDE) {
        D[k] = px - ty * mit * side; D[k + 1] = py + tx * mit * side;
        D[k + 2] = ext * side; D[k + 3] = at; D[k + 4] = closed ? 1e9 : len; D[k + 5] = hw; D[k + 6] = fe;
        D[k + 7] = c[0]; D[k + 8] = c[1]; D[k + 9] = c[2]; D[k + 10] = alpha * L[j + 3]!; D[k + 11] = add;
        D[k + 12] = dash0; D[k + 13] = dash1;
        D[k + 14] = cl[0]; D[k + 15] = cl[1]; D[k + 16] = cl[2]; D[k + 17] = cl[3];
      }
      b.nv += 2;
      along += L[j + 7]!; tx0 = tx1; ty0 = ty1;
    }
    for (let i = 0, a = base, k = b.ni; i < n - 1; i++, a += 2, k += 6) {
      I[k] = a; I[k + 1] = a + 1; I[k + 2] = a + 2;
      I[k + 3] = a + 1; I[k + 4] = a + 3; I[k + 5] = a + 2;
    }
    b.ni += (n - 1) * 6;
  }
  /**
   * The thread: a luminous line drawn along `path` up to arc length `s1` (world px), with a soft halo, a glowing
   * head while it draws, its colour by role (verify red, link cyan, route gold, path warm white).
   */
  thread(path: Path, s1: number, o: ThreadOpts = {}) {
    const s0 = o.s0 ?? 0, pts = path.slice(s0, s1);
    if (pts.length < 2) return;
    const col = o.color !== undefined ? lin(o.color) : threadColor(o.role ?? 'route', o.ink), w = o.width ?? 4, glow = o.glow ?? 1, g = o.gain ?? 1.6;
    const base: DrawOpts = { depth: o.depth, haze: o.haze, alpha: o.alpha, screen: o.screen, clip: o.clip }, px = !!o.px;
    if (!o.ink && glow > 0) {
      this.line(pts, w * 6, gainc(col, 0.22 * glow), { ...base, px, feather: w * 3, add: 1 });
      this.line(pts, w * 2.2, gainc(col, 0.45 * glow), { ...base, px, feather: w * 0.9, add: 1 });
    }
    this.line(pts, w, o.ink ? col : gainc(col, g), { ...base, px, add: o.ink ? 0 : 0.5 });
    if ((o.head ?? true) && s1 < path.len - 0.5 && !o.ink) {
      const p = path.at(s1), q = this.project(p.x, p.y, o.depth ?? 1), k = px ? 1 / Math.max(q.s, 1e-4) : 1;
      this.glow(p.x, p.y, w * 9 * k, col, { ...base, gain: 1.3 * glow });
      this.disc(p.x, p.y, w * 1.05 * k, gainc(col, 2.6), { ...base, add: 0.7 });
    }
  }

  // ---- shader quads -------------------------------------------------------------------------------------------
  /** The sky (opaque: it also clears, except under a clip). Colours default to the look's sky; positions are screen
   * px, magnified with everything else under withMagnify. */
  sky(o: SkyOpts = {}) {
    this.flush();
    const p = this.clip ? (POOLS.skyClip ??= skyPass(false)) : (POOLS.sky ??= skyPass()), u = p.u, l = this.look, m = this.mag;
    const cl = this.clipOf({}); (u.clip!.value as THREE.Vector4).set(cl[0], cl[1], cl[2], cl[3]);
    (u.mag!.value as THREE.Vector3).set(m?.x ?? 0, m?.y ?? 0, m ? 1 / m.m : 1);
    const set3 = (k: string, c: RGB) => (u[k]!.value as THREE.Vector3).set(c[0], c[1], c[2]);
    set3('top', lin(o.top ?? l.skyTop)); set3('bot', lin(o.bottom ?? l.skyBottom));
    const y0 = o.yTop ?? 0, y1 = o.yBottom ?? H;
    u.yTop!.value = y0; u.invSpan!.value = 1 / Math.max(1, y1 - y0);
    if (o.horizon) {
      set3('hor', lin(o.horizon.color ?? l.horizon)); u.horY!.value = o.horizon.y; u.horInvW!.value = 1 / Math.max(1, o.horizon.width ?? 160); u.horK!.value = o.horizon.k ?? 0.6;
    } else u.horK!.value = 0;
    if (o.sun) {
      set3('sunCol', lin(o.sun.color ?? l.keyc)); (u.sun!.value as THREE.Vector2).set(o.sun.x, o.sun.y); u.sunInvR!.value = 1 / Math.max(1, o.sun.r); u.sunK!.value = o.sun.k ?? 1;
    } else u.sunK!.value = 0;
    if (o.nebula && o.nebula.k > 0) {
      set3('neb1', lin(o.nebula.c1 ?? l.accents[1]!)); set3('neb2', lin(o.nebula.c2 ?? l.accents[2]!));
      u.nebK!.value = o.nebula.k; u.nebScale!.value = o.nebula.scale ?? 0.0016; u.nebSeed!.value = o.nebula.seed ?? 0;
      (u.nebOff!.value as THREE.Vector2).set(o.nebula.offset?.[0] ?? 0, o.nebula.offset?.[1] ?? 0);
    } else u.nebK!.value = 0;
    p.place(W / 2, H / 2, [W / 2, 0], [0, H / 2]);
    p.render(this.renderer, this.out);
  }
  /** A planet of radius r at world (x, y): shaded sphere, atmosphere, optional rings. */
  planet(x: number, y: number, r: number, o: PlanetOpts = {}) {
    if ((o.alpha ?? 1) <= 0) return;
    this.flush();
    const sf = o.surface, parts: PlanetPart[] = [!sf ? 'ROCK' : sf.grid ? 'CHART' : 'WORLD'];
    if (o.ring) parts.push('RING');
    if (sf?.map) parts.push('MAP');
    if (!sf && (o.bands ?? 0.3) > 0.34) parts.push('BELTS');
    if (!sf && o.craters) parts.push('CRATERS');
    if (sf?.fields || sf?.river) parts.push('FIELDS');
    const p = planetOf(parts), u = p.u, l = this.look;
    const [px, py, s] = this.proj(x, y, o.depth ?? 1, o.screen);
    const R = r * s, atm = o.atm ?? 0.08, ext = R * Math.max(1 + atm * 5, o.ring ? o.ring.outer * 1.05 : 0);
    if (px + ext < 0 || px - ext > this.bounds[0] || py + ext < 0 || py - ext > this.bounds[1] || this.culledByClip(px, py, ext, o)) return;
    const set3 = (k: string, c: RGB) => (u[k]!.value as THREE.Vector3).set(c[0], c[1], c[2]);
    (u.pc!.value as THREE.Vector2).set(px, py); u.invR!.value = 1 / R; u.r!.value = R;
    const cl = this.clipOf(o); (u.clip!.value as THREE.Vector4).set(cl[0], cl[1], cl[2], cl[3]);
    const soft = Math.max(1e-3, o.soft ?? 0.14);
    u.atm!.value = atm; u.invAtm!.value = 1 / Math.max(atm, 1e-4); u.soft!.value = soft; u.invSoft2!.value = 1 / (2 * soft);
    const pxRadius = R * rtScale(this.out);
    u.invAA!.value = pxRadius; u.invAAr!.value = pxRadius / 3; // one physical px (and 1.5 for the rings' two edges)
    u.bandK!.value = o.bands ?? 0.3; u.craterK!.value = o.craters ?? 0; u.seed!.value = o.seed ?? 0;
    u.rimFloor!.value = o.rimFloor ?? 0.03; u.glowFloor!.value = o.glowFloor ?? 0.05;
    let L3 = o.light ? [...o.light] : [...l.L3];
    if (!o.light) { const rc = this.k0.rc, rs = this.k0.rs; L3 = [L3[0]! * rc - L3[1]! * rs, L3[0]! * rs + L3[1]! * rc, L3[2]!]; }
    const m3 = Math.hypot(L3[0]!, L3[1]!, L3[2]!) || 1;
    set3('L3', [L3[0]! / m3, L3[1]! / m3, L3[2]! / m3]);
    const lm = Math.hypot(L3[0]!, L3[1]!);
    (u.Lxy!.value as THREE.Vector2).set(lm > 1e-4 ? L3[0]! / lm : 0, lm > 1e-4 ? L3[1]! / lm : -1);
    const hz = this.hazeOf(o), kp = airKeeps(o.depth ?? 1), hzc = (c: RGB) => this.inAir(c, hz, py, 0, 1, kp);
    set3('cDay', hzc(lin(o.day ?? l.ground))); set3('cDay2', hzc(lin(o.day2 ?? o.day ?? l.fill))); set3('cNight', hzc(lin(o.night ?? l.shadow)));
    // A living world has blue air of its own, whatever setting it is seen from.
    const alive = sf && !sf.grid;
    set3('cAtm', lin(o.atmosphere ?? (alive ? '#5ECBF5' : l.horizon))); set3('cWarm', lin(o.warm ?? (alive ? '#E6F7FF' : l.keyc)));
    u.alpha!.value = o.alpha ?? 1; u.rimK!.value = o.rimK ?? 1; u.glowK!.value = o.glowK ?? 1;
    u.meridians!.value = sf?.grid ? clamp(Math.round(sf.meridians ?? 20), 4, 96) : 0;
    if (sf?.grid) set3('gridInk', lin(sf.grid));
    if (sf) {
      const mt = l.mat, cs = sf.cityScale ?? 60;
      const drawn = sf.map === 'earth';
      u.map!.value = drawn ? earthMap() : null;
      u.landLevel!.value = sf.level ?? (drawn ? 0 : 0.05); u.surfScale!.value = sf.scale ?? 1.6;
      u.cloudK!.value = sf.clouds ?? 0.8; u.cloudScale!.value = sf.cloudScale ?? 2.2;
      u.cityK!.value = sf.cities ?? 0; u.cityScale!.value = cs; u.pxCell!.value = R / cs; // logical px per lattice cell
      // a world is lit by its own sun, not by the air of the setting it is seen from: these are daylight's
      set3('cLand', hzc(lin(sf.land ?? '#2B8660'))); set3('cLand2', hzc(lin(sf.land2 ?? '#86C062'))); set3('cOcean', hzc(lin(sf.ocean ?? '#0C49B4')));
      set3('cCloud', hzc(lin(sf.cloud ?? '#F8FBFF'))); set3('cCloudSh', hzc(lin(sf.cloudShade ?? '#93B2F0'))); set3('cCity', lin(sf.city ?? mt.city));
      const hp = sf.hot ?? [0, 0, 1]; set3('hotDir', [hp[0], hp[1], hp[2]]); u.hotK!.value = sf.hotK ?? 0; u.hotR2inv!.value = 1 / Math.max(1e-4, (sf.hotR ?? 0.05) ** 2);
      u.glintK!.value = sf.glint ?? (drawn ? 0 : 0.2);
      weather(drawn ? undefined : o.seed ?? 0, u.lows!.value as THREE.Vector4[], u.lowR!.value as Float32Array);
      (u.driftCS!.value as THREE.Vector2).set(Math.cos(sf.drift ?? 0), Math.sin(sf.drift ?? 0));
      const fs = sf.fields ?? 0, cellPx = fs > 0 ? R / fs : 0;
      u.fieldK!.value = fs > 0 ? smootherstep(30, 110, cellPx) : 0; u.fieldScale!.value = fs || 1; u.roadW!.value = cellPx > 0 ? Math.min(0.08, 1.3 / cellPx) : 0;
      const rw = (0.012 * R) / 38; // the river's width in px at this size
      u.riverK!.value = (sf.river ?? 0) * smootherstep(0.6, 2.2, rw); u.riverW!.value = 0.012;
      u.hotLand!.value = sf.hotLand ?? 0; u.speckK!.value = sf.specks ?? 0;
      set3('cField', hzc(lin(sf.field ?? '#E0A850'))); set3('cRoad', hzc(lin(sf.road ?? mt.street))); set3('cSpeck', hzc(lin(sf.speck ?? mt.wall)));
      // the half vector between the light and the viewer (0, 0, 1), from the CPU
      const hx = L3[0]! / m3, hy = L3[1]! / m3, hz2 = L3[2]! / m3 + 1, hm = Math.hypot(hx, hy, hz2) || 1;
      set3('glintH', [hx / hm, hy / hm, hz2 / hm]);
      planetFrame(sf.spin ?? 0, sf.tilt ?? 0.35, sf.roll ?? 0, u.rotM!.value as THREE.Matrix3);
    }
    if (o.ring) {
      u.ringIn!.value = o.ring.inner; u.ringOut!.value = o.ring.outer; u.ringInvTilt!.value = 1 / Math.max(0.02, o.ring.tilt); u.ringK!.value = o.ring.k ?? 0.8;
      const a = (o.ring.angle ?? 0) + this.cam.rot; (u.ringCS!.value as THREE.Vector2).set(Math.cos(a), Math.sin(a));
      set3('cRing', lin(o.ring.color ?? l.paper));
    } else u.ringK!.value = 0;
    p.place(px, py, [ext, 0], [0, ext]);
    p.render(this.renderer, this.out);
  }
  /** A filled polygon (world points, up to 64; more are resampled by the caller), crisp, optionally lit. */
  poly(pts: readonly P[], col: Col, o: MarkOpts = {}) {
    if ((o.alpha ?? 1) <= 0 || pts.length < 3) return;
    if (pts.length > MAX_POLY) throw new Error(`st.poly: ${pts.length} points (max ${MAX_POLY}; resample() first)`);
    this.flush();
    const p = POOLS.poly ?? (POOLS.poly = polyPass()), u = p.u, l = this.look;
    const arr = u.pts!.value as THREE.Vector2[];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, sMax = 0;
    pts.forEach((q, i) => {
      const x = Array.isArray(q) ? (q as number[])[0]! : (q as { x: number }).x, y = Array.isArray(q) ? (q as number[])[1]! : (q as { y: number }).y;
      const r = this.proj(x, y, o.depth ?? 1, o.screen);
      arr[i]!.set(r[0], r[1]);
      x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0]); y1 = Math.max(y1, r[1]); sMax = Math.max(sMax, r[2]);
    });
    if (x1 < 0 || x0 > this.bounds[0] || y1 < 0 || y0 > this.bounds[1]) return;
    u.n!.value = pts.length;
    const hz = this.hazeOf(o), g = o.gain ?? 1, yc = (y0 + y1) / 2;
    const c0 = lin(col), c = this.inAir([c0[0] * g, c0[1] * g, c0[2] * g], hz, yc, 0, g, airKeeps(o.depth ?? 1));
    const sh = this.shadeIn(c, c0, o.shade, hz, yc, 0, g, 0, airKeeps(o.depth ?? 1));
    (u.col!.value as THREE.Vector3).set(c[0], c[1], c[2]);
    (u.col2!.value as THREE.Vector3).set(sh[0], sh[1], sh[2]);
    const rk = (o.rim ?? 1) * l.rimK;
    (u.rimC!.value as THREE.Vector3).set(l.rim[0] * rk, l.rim[1] * rk, l.rim[2] * rk);
    u.lit!.value = o.lit ?? 0; u.invEdge!.value = 1 / (1 / rtScale(this.out) + (o.feather ?? 0) * sMax); u.alpha!.value = o.alpha ?? 1; u.add!.value = o.add ?? 0;
    u.rimW!.value = Math.max(1.5, 0.06 * Math.min(x1 - x0, y1 - y0));
    (u.L!.value as THREE.Vector2).set(this.k0.Lx, this.k0.Ly);
    (u.cen!.value as THREE.Vector2).set((x0 + x1) / 2, (y0 + y1) / 2);
    (u.invHalf!.value as THREE.Vector2).set(2 / Math.max(1, x1 - x0), 2 / Math.max(1, y1 - y0));
    const cl = this.clipOf(o); (u.clip!.value as THREE.Vector4).set(cl[0], cl[1], cl[2], cl[3]);
    const m = 2 + (o.feather ?? 0) * sMax;
    p.place((x0 + x1) / 2, (y0 + y1) / 2, [(x1 - x0) / 2 + m, 0], [0, (y1 - y0) / 2 + m]);
    p.render(this.renderer, this.out);
  }
  /**
   * The previous scene's frame (f.under, in a scene with handlesTransition = true) through a mask, over what this
   * scene has drawn so far: `circle` (screen px) keeps it outside the circle (an iris opening from an object; inside
   * with keep 'inside'); `wipe` keeps it ahead of an edge through (x, y) with normal (nx, ny).
   */
  under(tex: THREE.Texture | null, m: { circle?: { x: number; y: number; r: number }; wipe?: { x: number; y: number; nx: number; ny: number }; feather?: number; keep?: 'outside' | 'inside' }) {
    if (!tex) return;
    this.flush();
    const p = POOLS.under ?? (POOLS.under = underPass()), u = p.u;
    u.under!.value = tex;
    if (m.circle) { (u.m!.value as THREE.Vector4).set(m.circle.x, m.circle.y, m.circle.r, 0); u.kind!.value = 0; }
    else if (m.wipe) { (u.m!.value as THREE.Vector4).set(m.wipe.x, m.wipe.y, 0, 0); const k = Math.hypot(m.wipe.nx, m.wipe.ny) || 1; (u.nrm!.value as THREE.Vector2).set(m.wipe.nx / k, m.wipe.ny / k); u.kind!.value = 1; }
    u.inside!.value = m.keep === 'inside' ? 1 : 0; u.feather!.value = Math.max(0.5, m.feather ?? 2);
    u.invW!.value = 1 / W; u.invHh!.value = 1 / H;
    p.place(W / 2, H / 2, [W / 2, 0], [0, H / 2]);
    try { p.render(this.renderer, this.out); }
    finally { u.under!.value = null; }
  }

}

// A line's points as they are drawn, eight numbers each: where on screen, scale, alpha and haze, then the way to the next
// one and its length. Kept from one line to the next, since a picture can have hundreds.
const LINE = 8;
let points = new Float64Array(LINE * 512);
function lineRoom(n: number) { return n * LINE <= points.length ? points : (points = new Float64Array(LINE * 2 ** Math.ceil(Math.log2(n)))); }
/**
 * Round the sharp corners of a projected polyline (turns past ~100°): a fillet as wide as the line's extent, so a
 * glowing or wide ribbon doesn't fold its inner side into a wedge.
 */
function filletSharp(L: Float64Array, n: number, hw: number, fe: number): [Float64Array, number] {
  const P = Array.from({ length: n }, (_, i) => Array.from(L.subarray(i * LINE, i * LINE + 5)));
  for (let i = n - 2; i >= 1; i--) {
    const [x, y, s] = P[i] as [number, number, number], ax = x - P[i - 1]![0]!, ay = y - P[i - 1]![1]!, bx = P[i + 1]![0]! - x, by = P[i + 1]![1]! - y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < 1e-3 || lb < 1e-3) continue;
    const cosT = (ax * bx + ay * by) / (la * lb);
    if (cosT > -0.17) continue; // gentler than ~100°: the miter holds
    const phi = Math.max(0.05, Math.PI - Math.acos(Math.max(-1, Math.min(1, cosT)))); // the corner's own angle
    const ext = (hw + fe) * s + 1.5;
    const td = Math.min(ext / Math.tan(phi / 2), 0.48 * la, 0.48 * lb), rf = td * Math.tan(phi / 2);
    const ux = ax / la, uy = ay / la, vx = bx / lb, vy = by / lb;
    const p0x = x - ux * td, p0y = y - uy * td, p1x = x + vx * td, p1y = y + vy * td;
    // the fillet's centre: from p0 along the normal toward the turn
    const turn = Math.sign(ux * vy - uy * vx) || 1, nx = -uy * turn, ny = ux * turn;
    const cx = p0x + nx * rf, cy = p0y + ny * rf;
    const a0 = Math.atan2(p0y - cy, p0x - cx), a1 = Math.atan2(p1y - cy, p1x - cx);
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const k = Math.max(3, Math.ceil(Math.abs(da) / 0.2));
    P.splice(i, 1, ...Array.from({ length: k + 1 }, (_, j) => { const a = a0 + (da * j) / k; return [cx + Math.cos(a) * rf, cy + Math.sin(a) * rf, ...P[i]!.slice(2)]; }));
  }
  const R = lineRoom(P.length + 1);
  P.forEach((p, i) => {
    const q = P[i + 1] ?? p, dx = q[0]! - p[0]!, dy = q[1]! - p[1]!;
    R.set([p[0]!, p[1]!, p[2]!, p[3]!, p[4]!, dx, dy, Math.hypot(dx, dy)], i * LINE);
  });
  return [R, P.length];
}
