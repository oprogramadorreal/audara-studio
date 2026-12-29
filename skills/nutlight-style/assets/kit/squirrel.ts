// The squirrels (part of the Nutlight kit: scenes import from './index'). One design for every character, drawn after
// the style's references (assets/references in the nutlight-style skill; in a project, docs/style/nutlight/): 01 the
// full front, 02 the head turned three-quarter, 03-08 the cast at work and at rest. Each video casts its own
// characters from it: a name, a fur (FUR), a few proportions and gear (SquirrelSpec); the design itself stays.
//
// THE DESIGN
//   A big head wider than tall, widest low at the cheeks, about as wide as the body and sitting low into the
//   shoulders; a short snub muzzle; big eyes: white eyeballs with a near-black iris toward the nose, a brown crescent
//   along its bottom, one catchlight toward the key, a thick dark upper lid line, a lash
//   flick at the outer corner and small tapered brows once the head turns; a cream patch round each eye, the
//   forehead's fur coming down between them to the nose, and one cream lower face (the muzzle's bun over the chin)
//   running into the chest and a long cream belly; a dark heart-shaped nose with a glint, one thin mouth line with
//   upturned ends; leaf-shaped ears, widest low with a pointed tip, a light rim and a darker rust hollow; a few
//   filled blades of fur at the cheeks and a small forelock.
//   A compact pear body, short thick arms (each ONE tapering tube from the shoulder
//   through a rounded elbow to a mitten paw), broad hind paws. The TAIL enormous: a broad C rising steeply up the back,
//   its dome a little above the skull, then ONE hook at the far side (a thick question mark), in a few flat nested bands
//   (the fur's rim tone, FUR.*.tailAmber / Orange / Core / Deep), pale crest to deep body side. No outlines; volume from
//   soft internal gradients, broad soft shadow planes and narrow highlights.
//   Every feature sits at a longitude on the head (the face model FM), so the profile, every angle through the
//   three-quarter (42°) and the front are one head turned, never a profile's mask pasted on a turned skull. From the
//   front the body comes round with it, all the way into the profile the side view draws (turnTo, fromSide).
//
// LIT BY THE SCENE (by itself, from st.look, the rig the scene's Stage already has; light.ts's charLight): the fur
// takes the key light's colour (a multiply that keeps its values: warm under a lamp, cooler under screens), a thin rim
// from the location's other source runs along the outer masses on the side away from the key, and a soft contact
// shadow lies under the feet, the haunch and the tail's root. Opt out per draw with `light: false`, or scale a part:
// `light: { contact: 0 }` where the scene draws its own shadow or there is no ground under the character.
//
// The atlas holds the fixed shapes like ears, haunches and tail. Parts that move between held
// drawings keep those drawings on the same pixel grid as the in-betweens. Stage.redraw reuses
// small surfaces for each changing contour, including the face at its current angle and the
// continuous sleeve drawn round the shoulder, elbow and wrist.
//
//   const pip = new Squirrel({ name: 'Pip', fur: FUR.amber, gear: { cap: true } }); // a field of the scene (after its Stage)
//   const p = alive(typing(POSE.sitType, t), t, 1);                   // a pose + breathing, blinks, tail, ears
//   pip.draw(st, 640, 760, p, { scale: 0.62, view: 'back' });         // (x, y): the seat / ground point
//   const j = pip.joints(640, 760, p, { scale: 0.62, view: 'back' }); // where the paw, eye, nose are
//   // reaching: the middle of the paw lands on the target (README, "Paws on things")
//   const r = pip.reach(640, 760, kb.x, kb.y, o);                     // { pt, ok, short }: pt goes in reachN
//   const x = pip.standFor(panel.x, panel.y, groundY, o);             // where to stand so the paw gets there
//   // acting: an expression blended in by an amount (restraint: most of the time 0.4-0.8 reads)
//   const q = express(p, 'worried', smootherstep(t0, t0 + 0.4, t));   // or withPose(p, { expr: EXPR.worried })
//   pip.draw(st, 960, 900, express(POSE.shrug, 'skeptical'), { view: 'front' }); // the whole body toward us
//
// Units: rig units (u); a standing squirrel is about 520 u from ear tip to toes, the head 200 u across; scale turns
// them into world px. (x, y) is the ground point under the hip (standing) or the seat point (sitting).
import type { Edge } from './contact';
import { dress, eachArm, handOver, heldBy, marked, nudge, palmOf, reachOf, release, type Held } from './hands';
import { curled, spriteSpace } from './bend';
import { Atlas, bake, spare, smooth, polyPath, warmBrush, type Art, type Pt } from './art';
import { css, lin, mixs, type Col, type RGB } from './color';
import { SOURCE, early, type Stage, type LiveCell, type DrawOpts, type Clip, type Source, type SpriteOpts } from './stage';
import { limbKnots, profile, smoothOutline, through, traceCubic, outlinePart, ovalKnots, limbBounds, limbShape, paceGesture, type Knot } from './limb';
import { charLight, CHAR_LIGHT } from './light';
import { between as turned, rays, type Rays } from './morph';
import { FUR, GEAR, type FurPalette } from './palette';
import { cell, sheet } from './sheet';
import { clamp, hash, lerp, smoothstep, smootherstep, TAU } from '../engine/util';
import { drift1, lead, lookBack, softLimit, springPull, springRest } from './motion';

// ------------------------------------------------------------------------------------------------------------
// The cast
// ------------------------------------------------------------------------------------------------------------
export interface Gear {
  hat?: boolean; vest?: boolean; glasses?: boolean; backpack?: boolean; suit?: boolean;
  /** a plain red cap (no letter or emblem), drawn like the hard hat */
  cap?: boolean;
}
export interface SquirrelSpec {
  name: string;
  fur: FurPalette;
  /** body width (1; a hair slimmer for some of the cast) */
  slim?: number;
  /** head size (1; a young one's head is bigger for its body) */
  head?: number;
  /** A long lock on the crown. Everyone else has a short one. */
  tuft?: boolean;
  /** The cheeks behind the muzzle: 0 the golden fur of 01, 1 the
   * cream of the muzzle carried back past the eye (03, 04). The
   * same from every side. */
  creamCheeks?: number;
  /** Sunlit curl (01), 'roll' in warm shade (02), true for the
   * other face of the curl (08), 'coil' for the short turn (03, 04). */
  darkTip?: boolean | 'coil' | 'roll';
  /** Set the feet for a shot held in three-quarter view (07).
   * 0 faces the camera, 1 turns the stance towards the action.
   * Independent of the head and shoulder turn, so a glance can't
   * slide the feet. Front drawings only. */
  stanceTurn?: number;
  /** Plume size relative to the body. 1 is the usual adult. */
  plume?: number;
  gear?: Gear;
}
/** Starting points for a cast, one per fur (a video gives each character its own name, role and gear:
 * `{ ...CAST.coral, name: 'Rue', gear: { glasses: true } }`). Every character is a squirrel of this one design. */
export const CAST = {
  amber: { name: 'amber', fur: FUR.amber },
  coral: { name: 'coral', fur: FUR.coral, slim: 0.96, tuft: true },
  tan: { name: 'tan', fur: FUR.tan },
  chestnut: { name: 'chestnut', fur: FUR.chestnut, slim: 0.95 },
  grey: { name: 'grey', fur: FUR.grey },
  golden: { name: 'golden', fur: FUR.golden, slim: 0.92, head: 1.1, tuft: true },
} as const satisfies Record<string, SquirrelSpec>;
export type CastKey = keyof typeof CAST;

// ------------------------------------------------------------------------------------------------------------
// Expressions: the face's controls, blended in by an amount (all 0 = the approved neutral face)
// ------------------------------------------------------------------------------------------------------------
/**
 * The face's controls (each 0 at rest; optional in a pose's `expr`). Read in every view: profile, three-quarter, front.
 *   lidU   the upper lids lowered (0 open … 1 shut; beyond the blink, which `eye` keeps)
 *   lidL   the lower lids raised (0 … 1: a smile's squint turns the eyes into crescents)
 *   slant  the upper lids' tilt: + their inner corners up (worried, sad), − down (determined, cross)
 *   wide   the eyes opened wider (0 … 1)
 *   lookX  the gaze: + toward the way the squirrel faces, − away (−1 … 1)
 *   lookY  the gaze: + down, − up (−1 … 1)
 *   converge  bring both eyes toward a target near the nose (0 … 1)
 *   wander  how far the eyes still go their own way in alive()'s glances (0 … 1). Left out, they do wherever nothing here
 *          directs them. A look that comes or goes sets it, so that a glance fades instead of stopping short
 *   smile  the closed mouth: + the bigger 'w' smile, − a frown (−1 … 1; 0 the neutral 'w' / the profile's curve)
 *   flat   a small flat line (0 … 1)       wavy  the worried wavy mouth (0 … 1)
 *   open   the mouth open (0 … 1; with the pose's `mouth`, the larger wins)   round  0 a wide open grin … 1 a round 'o'
 *   cheek  the cheeks raised: the lower lids pushed up and a faint blush (0 … 1)
 *   asym   one side more than the other (−1 … 1: skeptical: one lid lower, the mouth pulled to one side)
 *   ears   added to the pose's ears (+ pricked, − drooped back)
 *   droop  (an option off by default: 0 changes nothing) the ears laid flat back along the head and a
 *          little shorter, dejected (0 … 1)
 */
export interface Expr {
  lidU: number; lidL: number; slant: number; wide: number; lookX: number; lookY: number; converge?: number; wander?: number;
  smile: number; flat: number; wavy: number; open: number; round: number; cheek: number; asym: number; ears: number;
  droop: number;
}
const EXPR0: Expr = { lidU: 0, lidL: 0, slant: 0, wide: 0, lookX: 0, lookY: 0, converge: 0, smile: 0, flat: 0, wavy: 0, open: 0, round: 0, cheek: 0, asym: 0, ears: 0, droop: 0 };
const EXPR_KEYS = Object.keys(EXPR0) as (keyof Expr)[];
/** Named expressions (use them at an amount: express(p, 'worried', 0.7)). Restrained by design: none is a take. */
export const EXPR = {
  neutral: {},
  /** a pleased smile: the bigger 'w', the cheeks up, the lower lids a little */
  smile: { smile: 0.8, lidL: 0.24, cheek: 0.4, ears: 0.1 },
  /** joy: the mouth open in a grin, the eyes squeezed into crescents, the cheeks up, ears up */
  delighted: { smile: 1, open: 0.7, round: 0, lidL: 0.52, cheek: 0.9, ears: 0.55 },
  /** The open smile in 04, 06 and 08. Keep looking at the thing that just happened. */
  eager: { smile: .83, open: .86, wide: .42, cheek: .2, ears: .49 },
  /** eyes wide, a round 'o', ears pricked */
  surprised: { wide: 1, open: 0.5, round: 1, ears: 0.9, lookY: -0.1 },
  /** eyes open wide under lids whose inner corners are up (in profile an arched lid: a lifted brow), the wavy mouth (in
   * profile the lips just parted, the corner down), ears back (watching something go wrong) */
  worried: { slant: 1.15, lidU: 0.14, wide: 0.5, wavy: 0.9, ears: -0.6, lookY: 0.05 },
  /** lids a little lowered and level, a flat mouth, ears forward */
  focused: { lidU: 0.32, slant: -0.3, flat: 0.8, lookY: 0.15, ears: 0.35 },
  /** one lid lower than the other, the flat mouth pulled to one side */
  skeptical: { lidU: 0.36, asym: 0.85, slant: -0.25, flat: 0.85, ears: -0.1 },
  /** eyes up and away, the mouth small and to one side */
  thinking: { lookX: -0.45, lookY: -0.85, lidU: 0.16, asym: 0.35, flat: 0.6, ears: 0.1 },
  /** lids heavy with the inner corners up, a frown, ears down, the gaze down */
  sad: { slant: 0.85, lidU: 0.42, smile: -0.9, ears: -0.95, lookY: 0.55 },
  /** lids lowered with the inner corners down, a firm flat mouth, ears up */
  determined: { slant: -0.8, lidU: 0.3, lidL: 0.16, flat: 0.75, smile: -0.12, ears: 0.6 },
  /** worn out: the lids half down and heavy at their outer corners, the mouth slack, the ears hanging. Let the body say
   * it too: the head and the tail a little low */
  tired: { lidU: 0.58, slant: 0.78, smile: -0.62, lookY: 0.34, ears: -0.8 },
  /** an effort (a load, a push, a stuck lever): the brows pressed down, the eyes narrowed from below too, the mouth
   * clenched */
  strained: { slant: -0.45, lidU: 0.36, lidL: 0.34, flat: 0.5, wavy: 0.7, ears: -0.45 },
} as const satisfies Record<string, Partial<Expr>>;
export type ExprKey = keyof typeof EXPR;
const directs = (e?: Partial<Expr>) => e?.lookX !== undefined || e?.lookY !== undefined || !!e?.converge;
const wanderOf = (e?: Partial<Expr>) => e?.wander ?? +!directs(e);
/** An expression whose eyes are left to themselves that far. */
function wandering(e: Partial<Expr>, k: number) { if (k !== +!directs(e)) e.wander = k; return e; }
/** Between two expressions (k 0 → a, 1 → b). */
export function mixExpr(a: Partial<Expr> | undefined, b: Partial<Expr> | undefined, k: number): Partial<Expr> | undefined {
  if (!a && !b) return undefined;
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o: Partial<Expr> = {};
  for (const key of EXPR_KEYS) {
    const x = a?.[key] ?? 0, y = b?.[key] ?? 0;
    if (x !== 0 || y !== 0) o[key] = lerp(x, y, k);
  }
  return wandering(o, lerp(wanderOf(a), wanderOf(b), k));
}
/** A pose with an expression blended in by k (0 none … 1 the named one), over whatever expression it already has. */
export function express(p: SqPose, e: ExprKey | Partial<Expr>, k = 1): SqPose {
  if (k <= 0) return p;
  const to = typeof e === 'string' ? EXPR[e] : e;
  return { ...p, expr: mixExpr(p.expr, to, clamp(k)) };
}
/** A pose taking aim by k (0..1: motion.ts's strike().aim): the eyes narrow a little (the upper lids down, the lower up, one a
 * touch more), on top of whatever expression it has, so the look it already has stays; and the body draws back and up
 * from what it aims at, over feet that stay where they stand, the head kept on the target: the wind-up of the
 * press. As the aim lets go (the paw on its way in) the body goes in with it, where only the arm moved. */
export function aimed(p: SqPose, k: number): SqPose {
  if (!(k > 0)) return p;
  const e = p.expr ?? {};
  return overFeet(p, {
    ...p, lean: p.lean - AIM_BACK * k, head: p.head + 0.7 * AIM_BACK * k, sy: p.sy * (1 + 0.02 * k),
    expr: { ...e, lidU: (e.lidU ?? 0) + 0.12 * k, lidL: (e.lidL ?? 0) + 0.2 * k, asym: (e.asym ?? 0) + 0.2 * k },
  });
}
/** how far a pose taking aim leans back from its target (rad): the shoulders 25 u back, which is seen as a wind-up;
 * at 0.08 it was a hesitation */
const AIM_BACK = 0.125;
/** the mouth's share of the face: it answers after the eyes */
const MOUTH_E: ReadonlySet<keyof Expr> = new Set(['smile', 'flat', 'wavy', 'open', 'round', 'cheek']);
/** Between two expressions, the face's parts each on their own clock (0 → a, 1 → b): the gaze (kG), the eyes with the
 * lids, the brows' slant and the ears (kE), the mouth with the cheeks (kM). */
function mixExprBy(a: Partial<Expr> | undefined, b: Partial<Expr> | undefined, kG: number, kE: number, kM: number): Partial<Expr> | undefined {
  if (!a && !b) return undefined;
  if (kG <= 0 && kE <= 0 && kM <= 0) return a;
  if (kG >= 1 && kE >= 1 && kM >= 1) return b;
  const o: Partial<Expr> = {};
  for (const key of EXPR_KEYS) {
    const x = a?.[key] ?? 0, y = b?.[key] ?? 0;
    if (x !== 0 || y !== 0) o[key] = lerp(x, y, key === 'lookX' || key === 'lookY' || key === 'converge' ? kG : MOUTH_E.has(key) ? kM : kE);
  }
  return wandering(o, lerp(wanderOf(a), wanderOf(b), clamp(kG)));
}
/** Expression keys over time ([[t, name or controls], …]): each change eased over `blend` s before its time, like
 * poseKeys, and in a face's order: the gaze leaves first and fastest, the lids and the brows with it, and the mouth
 * answers after them (it starts three eighths of the blend later and arrives on the key's time; the eyes are there
 * that much before it). */
export function exprKeys(t: number, ks: [number, ExprKey | Partial<Expr>][], blend = 0.4): Partial<Expr> | undefined {
  if (!ks.length) return undefined;
  const of = (e: ExprKey | Partial<Expr>) => (typeof e === 'string' ? EXPR[e] : e);
  let x: Partial<Expr> | undefined = of(ks[0]![1]);
  for (let i = 1; i < ks.length; i++) {
    const [ti, ei] = ks[i]!, b = Math.min(blend, Math.max(0.05, ti - ks[i - 1]![0])), e = 0.375 * b;
    if (t <= ti - b) break;
    x = mixExprBy(x, of(ei), lead((t - (ti - b)) / (b - e)), smootherstep(ti - b, ti - e, t), smootherstep(ti - b + e, ti, t));
  }
  return x;
}
function exprOf(p: SqPose): Expr {
  if (!p.expr) return EXPR0;
  // Partial expressions can carry a missing direction all the way
  // to the last key. Treat it just as mixExpr does in between.
  const out = { ...EXPR0 };
  for (const key of EXPR_KEYS) out[key] = p.expr[key] ?? 0;
  return out;
}

// ------------------------------------------------------------------------------------------------------------
// The pose
// ------------------------------------------------------------------------------------------------------------
/** An arm's angles: `sh` the shoulder (0 hanging, + forward), `el` the elbow's bend from the upper arm (+ forward and
 * up). The views from either end ('front' and 'away') read two more: `rot` swings the forearm out
 * to the side (+: a shrug's open palms, a cheer) or in across the chest (−), `ab` opens the upper arm out from the body
 * (default 0.16). An arm without `rot` rests there as reference 01's do: the elbow tucked at the body's side, the paws apart
 * under the chest. */
export interface ArmAngles {
  sh: number; el: number; rot?: number; ab?: number;
  /** Lower a resting forearm from the chest toward the belly (0..1). */
  relax?: number;
  /** How much of that a gesture may still add to: all where a pose leaves `relax` out, nothing where it gives it, and
   * between in a mix of the two. Set by mixPose and indicate. */
  loose?: number;
  /** Turn a free paw up from its resting slope as the arm opens
   * to its own side. Radians. A locked reach takes priority. */
  flex?: number;
  /** Fingers curved over keys (0..1). typing() sets it for each stroke.
   * On a surface, 0 arches the fingers and 1 curls them over the edge
   * without displacing the fingertip. */
  curl?: number;
  /** From the front, bend the elbow for a reach across the chest.
   * Keep the same bend for the whole gesture. Free poses ignore it. */
  across?: boolean;
  /** From the front, how far the far palm has turned over (0..1).
   * Follows `across` unless pin, grasp or mixPose sets it on the way. */
  palm?: number;
  /** Turn about the line to the wrist or grip. Set by pin. */
  swivel?: number;
  /** The original grip, before accounting for wrist orientation. */
  handle?: Pt;
  /** What of the hand goes to the mark: the point `past` the wrist on the forearm's line, where that is from the reach, and
   * how far from the wrist along the paw the mark itself is. Set by pin from the front. Past three quarters he is drawn
   * between two arms, each bent in its own way, and each brings that point there. Without it a reach is for the middle of
   * the paw. */
  lands?: { past: number; by: Pt; len: number };
  /** From the front, a surface which the grip keeps `room` away from on
   * its way in, in the rig's axes, and how much of that counts. Set by pin. */
  clear?: { nx: number; ny: number; offset: number; room: number; k: number };
  /** The shoulder before the weight went toward the mark. Set by sway.
   * The arm keeps the way round it chose from there. */
  from?: Pt;
  /** Projected fraction of the upper arm (1 in the picture plane). */
  upper?: number;
  /** Shoulder travel in the front drawing, [x,y] from its place
   * on the chest in rig units. pin() sets it on a long reach. */
  slide?: Pt;
  /** from the front, how much of the side pose's idle (no `rot`) is left while a blend turns it into a posed arm:
   * set by mixPose, 0..1 (absent: 1 without `rot`, 0 with it) */
  idle?: number;
  /** The endpoints and unmodified angles of a projected arm swing.
   * Set by mixPose, poseKeys and gesture. */
  swing?: readonly [from: ArmAngles, to: ArmAngles, progress: number, base?: ArmAngles];
  /** The arm before pin or indicate fitted it to a mark. A second mark
   * for the same hand starts again from it. */
  own?: ArmAngles;
  /** On its way from one mark to another: the hand on each, and how far
   * it has come. Set by handOver. */
  over?: { was: Held; now: Held; k: number };
}
/** The wrist in the drawing. pin sets pad from the support's normal
 * and the direction the fingers curl across it. */
export interface Touch {
  angle: number; weight: number; pad?: number;
  /** Apply the target bend as the forearm turns into position. */
  follow?: boolean;
  /** Approach plane in the rig's axes. Installed by pin after posing. */
  guard?: { nx: number; ny: number; offset: number; along?: number; tangent?: 1 | -1 | 0; clearance?: number };
  /** Between two poses: the touches of both with a guard, and how much each still counts. Set by mixPose. */
  guards?: [Touch, number][];
}

/**
 * A pose (angles in radians). Arm angles are measured from hanging straight down, positive swinging forward (toward
 * the way the squirrel faces); `el` bends the elbow forward/up from the upper arm. `reachN` / `reachF` (rig units from
 * the character's origin, facing right: use sq.reach()) override an arm's angles: the PAW lands on that point.
 */
export interface SqPose {
  /** the body's lean (+ forward) */
  lean: number;
  /** the hip above the origin (u): 0 sitting on the seat point, 16 standing (the soles and the haunch on the ground) */
  lift: number;
  /** Sit on a flat support through the actor's origin. Set by onSeat. */
  seat?: boolean;
  /** body squash-stretch (1 none; breathing, a hop) */
  sy: number;
  head: number;          // head tilt relative to the body (+ nods down/forward, − looks up)
  /** Side/back: 0 profile, 1 three-quarter, 2 facing us (the head alone). Front: 0 facing us, 1 three-quarter, 2 profile,
   * the whole body.
   * Away: 0 looking ahead into the distance, 1 looking sideways over the shoulder. */
  turn: number;
  /** Turn the head independently, in radians. Positive goes toward profile,
   * negative returns to the end view. The shoulders and holds stay in place. */
  yaw?: number;
  /** Nod toward the feet (+) or lift the chin (−), in radians.
   * Visible head-on. In profile use the tilt of the head itself. */
  nod?: number;
  ears: number;          // 0 relaxed … 1 pricked up (startled); −1 drooped (a shrug)
  earTwitch: number;     // −1..1 a quick flick of the near ear
  eye: number;           // 0 closed … 1 open (blinks), >1 wide (startled)
  mouth: number;         // 0 closed … 1 open (cheer, startled, "oh")
  armN: ArmAngles; armF: ArmAngles;
  /** Front view. Fold both free arms over the chest from rest (0..1). */
  foldArms?: number;
  reachN?: Pt | null; reachF?: Pt | null;
  /** how much of each arm its reach takes, 0..1 (absent: all of it). mixPose sets it when only one of two poses
   * reaches, so the paw travels from where the arm's angles put it to the target, instead of jumping halfway */
  reachNw?: number; reachFw?: number;
  /** Optional wrist direction at a touch, in local radians from +X.
   * pin sets it from the contact surface. Without one the finger
   * continues the forearm. */
  touchN?: Touch; touchF?: Touch;
  /** paws: 0 relaxed, 1 a pointing paw (index out) */
  pointN: number; pointF?: number;
  thighN: number; thighF: number;   // thigh swing (+ forward)
  footN: number; footF: number;     // foot pitch (absolute; 0 flat)
  /** The weight up on the feet, exposing the ankle. Set by walk and walkTo. */
  gait?: number;
  /** foot lift off the ground (u), walking */
  stepN: number; stepF: number;
  /** a foot held where it stands while the body moves over it (absent or null: the leg hangs from its thigh's angle,
   * as above): where its heel is, in rig units from where it rests in POSE.stand ([0, 0] is the standing foot; + x
   * forward, + y down, so a lifted foot is − y). From the side the leg turns to that point and its haunch gives along
   * its length (0.6 to 1.6 at rest, up to 2.46 on the ankle in a stride), and the thigh's
   * angle and the step are not read; from the front the step still is. walk(), walkTo() and hop() set it, and aimed(),
   * alive() and a point or a reach that leans him plant a foot that has none where the pose's own leg puts it: a change
   * to dx, dy, lift, lean or a step made after them leaves that foot where it was (the leg gives toward it), so aimed()
   * comes after the pose is made and before hop(), and alive() is the last thing done to a pose. */
  plantN?: Pt | null; plantF?: Pt | null;
  /** Height of the supporting tread under each sole (N, F in
   * drawing Y from the foot). Set by climb for contact shadows. */
  treads?: Pt;
  /** Front-view soles projected from a path in depth. Each pair is an
   * absolute rig point from the foot, including that step's rise. */
  frontSoles?: [Pt, Pt];
  /** Blend of projected soles with the pose's own feet. mixPose sets this. */
  frontSolesWeight?: number;
  /** Gentle ground slope under the torso, in the actor's local
   * coordinates (+ downhill to its right before mirroring). */
  grade?: number;
  /** Set by fromSide: the planted feet lie on that slope already. */
  onBank?: boolean;
  tail: number;          // tail sway (rad; + toward the head, − back)
  tailCurl: number;      // 1 normal; >1 curls tighter (a happy squirrel), <1 relaxes
  /** the tail's flex (rad; absent: 0): its plume turned this much further than its root, the way `tail` swings it, along
   * a soft arc, so the tail trails a move and settles after it instead of turning as a board. alive(), walk(), hop() and
   * poseKeys() set it; a scene adds its own for a gust or a flick */
  tailBend?: number;
  /** The curl's own turn about the crown (rad; + over toward the head, − back and down). The last part of the tail to
   * answer: it leaves after the plume and settles after it. alive(), walk(), hop() and poseKeys() set it. */
  tailTip?: number;
  /** Raise the root from the seat toward the hip (0–52 rig units). */
  tailLift?: number;
  /** the near arm's length (1 rest; a raised, pointing or reaching arm stretches, cartoon-style: the references' raised
   * arms are half again as long as their resting ones) */
  reachK: number;
  /** the far arm's stretch (1 at rest), independent of the near arm */
  reachKF?: number;
  /** sideways body shift (u), a hop or a step */
  dx: number; dy: number;
  /** the face's expression (EXPR.*, or controls of your own; missing = the neutral face). express() blends one in. */
  expr?: Partial<Expr>;
  /** End views. The weight over one foot (rad, + toward the drawing's right before mirroring).
   * The hips follow a little, the spine bends and the soles stay where they are. */
  tilt?: number;
  /** End views. Tip the head to one side (rad, + toward the drawing's right before mirroring): curious, listening, warm.
   * 0.1 shows, 0.2 is a question. */
  headTilt?: number;
  /** What watch() has done to the head: the yaw, nod and tilt it added, how
   * free the pose under it leaves the head to turn, nod and tip (1, or 0 where
   * the pose gives its own), and the yaw and nod it left, if any. A second
   * watch starts again from the pose underneath. */
  gaze?: Gaze;
  /** What poseKeys() added behind its own keys: to the tail, its bend, its
   * curl and the ears. perform() puts its own in their place. */
  behind?: Behind;
  /** set by poseKeys() around a blink of its own: how long until its lids are shut (s; negative once they have been).
   * alive() then leaves out a blink of its schedule that would fall beside it (two blinks side by side read as a tic).
   * `blinkAlso`: the same for a second blink of its own, when two are within a second of now (a look over and back).
   * A scene that leaves poseKeys() for another pose within a second of such a blink passes both fields on to that pose
   * (withPose(next, { blinkIn, blinkAlso }) from poseKeys' pose at that time): without them the schedule's blink
   * comes back from that frame on, part-way through if it is under way. */
  blinkIn?: number;
  blinkAlso?: number;
}
export type Gaze = readonly [yaw: number, nod: number, head: number, turns: number, nods: number, tips: number, yawLeft?: number, nodLeft?: number];
export type Behind = readonly [tail: number, bend: number, tip: number, ears: number];
/** The resting arm in profile: bent, the upper arm back along the chest, the forearm forward, the paw over the belly's
 * cream (a stretched resting arm read as a third leg). The far one a little more folded, hidden behind the body. */
const A0 = { sh: -0.6, el: 1.95 };
export const BASE_POSE: SqPose = {
  lean: 0, lift: 16, sy: 1, head: 0, turn: 0, ears: 0, earTwitch: 0, eye: 1, mouth: 0,
  armN: { ...A0 }, armF: { sh: A0.sh - 0.1, el: A0.el + 0.1 }, reachN: null, reachF: null, pointN: 0,
  thighN: 0.15, thighF: 0.05, footN: 0, footF: 0, stepN: 0, stepF: 0, tail: 0, tailCurl: 1, reachK: 1, dx: 0, dy: 0,
};
const P = (o: Partial<SqPose>): SqPose => ({ ...BASE_POSE, ...o, armN: { ...BASE_POSE.armN, ...(o.armN ?? {}) }, armF: { ...BASE_POSE.armF, ...(o.armF ?? {}) } });
/** Named poses. Sitting ones put the seat point at (x, y). Each reads from the front too (view: 'front'). Each has its
 * own line through the whole body (the lean, the body's stretch or squash, the hips' height, the head, the ears, the
 * tail's swing and bend), so no two share a torso: a pose is told by its silhouette before its paws. A standing one's
 * `lift` goes with its lean: the lift that keeps the body's base on the ground, within 1 u (a body that leans back
 * rocks on its rump, so its seat rides higher: cheer, lookUp, startled), and its legs take up the rest, since a
 * standing foot stands on the ground (standOn). Chosen for the feet instead, as the legs were then as long as they
 * are, those three sat 3 to 8 u in the floor. The tail keeps clear of the head (back, where the head tips back). They carry no
 * expression (the face is the scene's call: express(POSE.cheer, 'delighted'), express(POSE.startled, 'surprised'),
 * express(POSE.shrug, 'skeptical' or 'worried')). */
export const POSE = {
  stand: P({}),
  /** sitting upright (on a chair, a ledge, the floor) */
  sit: P({ lift: 0, thighN: 1.35, thighF: 1.25, footN: 0.1, footF: 0.1, armN: { sh: 0.55, el: 0.8 }, armF: { sh: 0.45, el: 0.9 } }),
  /** at the keyboard: hunched in (the shoulders forward, the head dropped toward the screen), both paws forward (give reachN / reachF from sq.reach(); typing() moves them) */
  sitType: P({ lift: 0, lean: 0.34, head: 0.04, ears: 0.2, thighN: 1.35, thighF: 1.25, footN: 0.1, footF: 0.1, armN: { sh: 0.62, el: 0.62 }, armF: { sh: 0.52, el: 0.72 }, tail: -0.1, tailBend: 0.08, reachK: 1.2, reachKF: 1.2 }),
  /** pointing up and forward (reference 03's squirrel at the warning panel): ONE BENT CURVE, the upper arm forward and a little
   * up from under the cheek, the forearm rising, the paw at eye level a paw's width ahead of the snout (never across
   * the muzzle); the far arm tucked at the chest at its resting length (only two feet touch the floor). In a scene,
   * aim it with sq.pointAt(), which keeps the paw there. From the front: the arm out to the side and up. */
  point: P({ lean: 0.14, sy: 1.03, lift: 17, head: -0.2, armN: { sh: 1.38, el: 1.058, rot: 1.25, ab: 0.5 }, armF: { sh: -.67, el: 2.06 }, pointN: 1, tail: -0.12, tailBend: -0.14, ears: 0.5, reachK: 1.75, reachKF: 1 }),
  /** a tap forward at chest height */
  tap: P({ lean: 0.15, sy: 0.985, lift: 17, head: 0.06, armN: { sh: 1.314, el: .202, rot: 0.6, ab: 0.4 }, armF: { sh: -.65, el: 1.99 }, pointN: 1, tail: -0.07, tailBend: -0.06, ears: 0.25, reachK: 1.3, reachKF: 1 }),
  /** joy: both paws up in front (the near one at the chin, the far one at the chest: both read), mouth open, ears
   * up, tail curled tight (add hop() for a jump); from the front, both paws up and out */
  cheer: P({ lean: -0.12, sy: 1.06, lift: 20.5, head: -0.2, armN: { sh: 1.55, el: 1.12, rot: 0.55, ab: 0.45 }, armF: { sh: 1.14, el: 0.94, rot: 0.55, ab: 0.45 }, mouth: 1, ears: 0.8, tail: -0.06, tailBend: 0.02, tailCurl: 1.12, eye: 1.05, reachK: 1.25, reachKF: 1.25 }),
  /** forearms out, palms up, head tilted toward us, ears drooped */
  shrug: P({ lean: -0.04, sy: 0.96, lift: 17, head: 0.16, turn: 1, armN: { sh: 0.5, el: 1.55, rot: 1.25, ab: 0.3 }, armF: { sh: 0.4, el: 1.65, rot: 1.25, ab: 0.3 }, ears: -0.8, tail: -0.1, tailBend: -0.14, tailCurl: 0.94 }),
  /** looking up (the question, the stars) */
  lookUp: P({ lean: -0.15, sy: 1.03, lift: 21.5, head: -0.5, armN: { sh: 0.4, el: 0.95 }, armF: { sh: 0.35, el: 0.95 }, ears: -0.15, tail: -0.16, tailBend: -0.1 }),
  /** holding something in both paws at the chest (pass the thing as draw's `hold`) */
  hold: P({ lean: 0.06, lift: 16.5, head: 0.08, armN: { sh: .982, el: 1.0 }, armF: { sh: .864, el: 1.1 }, tail: -0.03 }),
  /** drawn back and low, the ears pinned, eyes wide, paws up: something went wrong */
  startled: P({ lean: -0.2, sy: 0.94, lift: 22, head: -0.06, ears: -0.9, eye: 1.18, mouth: 0.7, armN: { sh: 1.3, el: 1.35, rot: .44, ab: .66 }, armF: { sh: 1.2, el: 1.45, rot: .45, ab: .57 }, tail: 0.05, tailBend: -0.16, tailCurl: 0.85 }),
} as const;
export type PoseKey = keyof typeof POSE;

// ---- the pose his drawings are painted from ------------------------------------------------------------------------
/** The face, the sleeves and the paws are drawn again for each new pose. A frame is a dozen samples or more, a quarter of
 * a millisecond apart, and nobody can see what a breath or a slow turn changes in that time. Painted from the pose on a
 * grid, a hundredth of a unit a step or less, such samples share one drawing (Stage.redraw compares what each was painted
 * from). Every part is still put where the pose itself has it. The grid takes the pose alone, never the drawing before,
 * so a moment looks the same whichever way it is reached. */
const fine = (v: number, steps = 16384) => Math.round(v * steps) / steps;
/** A copy of a value with its numbers on that grid (a pair of numbers is a point, in rig units). `all` takes each of
 * them, to tell two copies apart. */
function onGrid<T>(v: T, all: unknown[], steps?: number): T {
  if (Array.isArray(v)) return v.map(q => onGrid(q, all, v.length === 2 && typeof v[0] === 'number' ? 256 : steps)) as T;
  if (v && typeof v === 'object') {
    const copy = {} as T;
    for (const key in v) { all.push(key); copy[key] = onGrid(v[key], all, steps); }
    return copy;
  }
  const q = typeof v === 'number' ? fine(v, steps) as T : v;
  all.push(q);
  return q;
}
/** What of a pose the arms take, and what else falls on his back in the view from behind. */
const ARM_KEYS = ['lean', 'lift', 'seat', 'sy', 'head', 'headTilt', 'tilt', 'turn', 'dx', 'dy', 'gait', 'grade', 'onBank', 'foldArms', 'armN', 'armF',
  'reachN', 'reachF', 'reachNw', 'reachFw', 'reachK', 'reachKF', 'touchN', 'touchF', 'pointN', 'pointF'] as const satisfies readonly (keyof SqPose)[];
const REAR_KEYS = ['yaw', 'nod', 'tail', 'tailBend', 'tailTip', 'tailCurl', 'tailLift'] as const satisfies readonly (keyof SqPose)[];
const LENGTHS: readonly string[] = ['lift', 'dx', 'dy', 'tailLift'];

// ---- a planted foot (the pose's plantN / plantF): the leg that reaches it ------------------------------------------
/** The haunch can give a little way. Rising into a step uncovers the
 * ankle too, adding its own length to the reach of a planted leg. */
const LEG_GIVE = [0.6, 1.6] as const;
/** a heel from its hip, for a leg at angle a (the lean less 0.6 of the thigh) whose haunch is k of its length */
const heelFrom = (a: number, k = 1): Pt => { const c = Math.cos(a), s = Math.sin(a), y = SK.heel[1] * k; return [SK.heel[0] * c - y * s, SK.heel[0] * s + y * c]; };
/** where a standing squirrel's heel is from its origin (`slim`: the body's width, which the hips' x takes) */
const restHeel = (near: boolean, slim: number): Pt => {
  const h = near ? SK.hipN : SK.hipF, r = heelFrom(-0.6 * (near ? BASE_POSE.thighN : BASE_POSE.thighF));
  return [h[0] * slim + r[0], h[1] - BASE_POSE.lift + r[1]];
};
/** the leg from `hip` whose heel is at `plant` (from the standing heel), as near as its give allows: its angle, its give */
const legTo = (near: boolean, slim: number, plant: Pt, hip: Pt, stride = 0, grade = 0): [number, number] => {
  const r = restHeel(near, slim), hx = r[0] + plant[0] - hip[0], hy = r[1] + plant[1] - hip[1];
  // (a leg asked for more than its give comes up to the limit without a jolt, and its foot leaves the plant by the rest)
  const need = Math.sqrt(Math.max(0, hx * hx + hy * hy - SK.heel[0] * SK.heel[0])) / SK.heel[1];
  // Leave the same give for the stride when its landing is downhill.
  const drop = clamp(grade * (r[0] + plant[0]) / SK.heel[1], 0, .64);
  const k = need >= 1 ? 1 + softLimit(need - 1, LEG_GIVE[1] - 1 + .86 * stride + drop, 0.87) : 1 - softLimit(1 - need, 1 - LEG_GIVE[0], 0.8);
  return [Math.atan2(hy, hx) - Math.atan2(SK.heel[1] * k, SK.heel[0]), k];
};
/** how near the ground (u, above or under it) a standing leg's own heel is put on it; from twice that it is left where
 * the leg's angle has it */
const STAND_ON = 11;
/**
 * A standing foot stands on the ground: where a leg that hangs from its thigh's angle would leave its heel `d` u
 * under the ground (above it: −), the height it is given instead. A pose leans, stretches, sinks or rides a little
 * higher than POSE.stand by its body, and its legs take that up, as a planted leg's haunch does (LEG_GIVE): without
 * this each such pose had to choose between feet in the air or in the floor and a body sunk into it. Not for a
 * sitting pose (by its `lift`: none under 6 u, all from 12), whose feet hang where its legs put them, nor for a leg
 * swung well off the ground; the ground is where the pose's dy has it, so a jump made with dy takes the feet along.
 */
const standOn = (d: number, lift: number) => lerp(d, d * smootherstep(STAND_ON, 2 * STAND_ON, Math.abs(d)), smootherstep(6, 12, lift));
// The boot stays planted while the hip leans or rises. Blend the X of
// a foot near the floor from its hanging position to the same leg
// under an upright hip. An authored thigh swing still moves the foot.
function supportX(p: SqPose, near: boolean, offset: number, d: number) {
  const step = near ? p.stepN : p.stepF;
  const w = smootherstep(6, 12, p.lift) * (1 - smootherstep(STAND_ON, 2 * STAND_ON, Math.abs(d)))
    * (1 - smootherstep(0, STAND_ON, Math.abs(step)));
  if (!w) return offset;
  const th = near ? p.thighN : p.thighF, rest = near ? BASE_POSE.thighN : BASE_POSE.thighF;
  const move = th === rest ? 0 : heelFrom(-.6 * th)[0] - heelFrom(-.6 * rest)[0];
  return lerp(offset, p.dx + move, w);
}
/** How much of a lean the hips take. The spine bends for the rest, so the rump stays over the feet, the shoulders
 * lead and the neck still arrives where a stiff body would have carried it. Seated, the hips hardly roll at all. */
const hipLean = (p: Seated, lean: number) => lerp(.5, .18, sitting(p)) * lean;
const spineBend = (p: Seated, lean: number) => {
  const s = sitting(p);
  return (s && s * softLimit(1.97 * lean, 1.13, .73)) + (s < 1 ? (1 - s) * softLimit(1.24 * lean, .82, .7) : 0);
};
type Seated = Pick<SqPose, 'seat' | 'lift'>;
/** how far a pose sits, by its lift (1 up to 5 u, none from 12) or because it is on a seat */
const sitting = (p: Seated) => p.seat ? 1 : 1 - smootherstep(5, 12, p.lift);
/** how far a sitting body's base is below its seat point (a chair painted round the hip takes it into the cushion) */
const SIT_BASE = 14;
/** Sitting with no floor under it, the feet rest level with the body's own base, the more a thigh swings forward the
 * further out: a plant, from the standing heel. */
const seatPlant = (p: SqPose, near: boolean): Pt => {
  const th = near ? p.thighN : p.thighF, rest = near ? BASE_POSE.thighN : BASE_POSE.thighF;
  return [p.dx + .5 * (heelFrom(-.6 * th)[0] - heelFrom(-.6 * rest)[0]), p.dy + SIT_BASE - (near ? p.stepN : p.stepF)];
};
/** The same from the front, where a lean is a shift of the chest over haunches that stay put. */
const FRONT_HIPS = .4;
/** where a leg that hangs from its thigh's angle leaves its heel, from the standing heel */
const hang = (p: SqPose, near: boolean): Pt => {
  const h = near ? SK.hipN : SK.hipF, roll = hipLean(p, p.lean), x = h[0] * BODY_W, y = h[1] * p.sy, c = Math.cos(roll), s = Math.sin(roll);
  const r = heelFrom((p.seat ? p.lean : roll) - 0.6 * (near ? p.thighN : p.thighF)), r0 = restHeel(near, BODY_W);
  return [p.dx + x * c - y * s + r[0] - r0[0], -p.lift + x * s + y * c + r[1] - r0[1]];
};
/** where pose p's own leg leaves its heel, as a plant (from the standing heel): a foot planted there has not moved */
const heelOff = (p: SqPose, near: boolean): Pt => {
  if (p.turn > 1) return heelOff(inProfile(p), !near); // (the profile draws it as the other leg)
  const [x, d] = hang(p, near), own: Pt = [supportX(p, near, x, d), p.dy + standOn(d, p.lift) - (near ? p.stepN : p.stepF)];
  return p.seat ? own : lerpP(own, seatPlant(p, near), sitting(p));
};
/** Pose q, which moves the body of p, with the feet where p has them, on the floor or in the air. */
const overFeet = (p: SqPose, q: SqPose): SqPose => ({ ...q, plantN: p.plantN ?? heelOff(p, true), plantF: p.plantF ?? heelOff(p, false) });
/** Lean from the hips with the soles where they are. The neck gives
 * most of it back, so the face stays on what it was looking at. */
const leanBy = (p: SqPose, delta: number, level = .66): SqPose => overFeet(p, { ...p, lean: p.lean + delta, head: p.head - level * delta });
/** how far the hands are already locked to something (0 free) */
const locked = (p: SqPose) => Math.max(reachOf(p, 'N'), reachOf(p, 'F'), clamp(p.touchN?.weight ?? 0), clamp(p.touchF?.weight ?? 0));
/** A yaw or a nod given to a pose is the pose's own, before a watch or after one. A nod of its own, even 0, keeps the whole head.
 * `left` is the yaw a move leaves there that is not: the head's lead in a turn. */
const gazeOf = ({ yaw, nod, gaze: g }: SqPose, left = yaw): Gaze => {
  const ownYaw = yaw !== undefined && yaw !== g?.[6], ownNod = nod !== undefined && nod !== g?.[7];
  return [
    ownYaw ? 0 : g?.[0] ?? 0, ownNod ? 0 : g?.[1] ?? 0, g?.[2] ?? 0,
    ownYaw || ownNod ? 0 : g?.[3] ?? 1, ownNod ? 0 : g?.[4] ?? 1, ownNod ? 0 : g?.[5] ?? 1, left, nod,
  ];
};
/** Between two poses, one with a yaw or a nod of its own and one without, the head gets free bit by bit. */
const mixGaze = (a: SqPose, b: SqPose, k: number, { yaw, nod }: SqPose): Gaze => {
  const u = gazeOf(a), v = gazeOf(b), at = (i: number) => lerp(u[i]!, v[i]!, k);
  return [at(0), at(1), at(2), at(3), at(4), at(5), yaw, nod];
};
const lerpU = (a: number | undefined, b: number | undefined, k: number) => (a === undefined && b === undefined ? undefined : lerp(a ?? (b as number), b ?? (a as number), k));
const idleOf = (a: ArmAngles) => (a.rot === undefined ? 1 : a.idle ?? 0);
const looseOf = (a: ArmAngles) => (a.relax === undefined ? 1 : a.loose ?? 0);
/** A resting arm lowered at least `k` of the way, as far as its pose leaves that open: opened by `out`, its paw `drop` down. */
const makeRoom = (a: ArmAngles, k: number, out: number, drop = 0): ArmAngles => {
  const was = a.relax ?? 0, loose = looseOf(a), more = loose * (k - was), [x, y] = a.slide ?? [0, 0];
  return more > 0 ? { ...a, relax: was + more, loose, ab: abOf(a) + out * more, ...(drop && { slide: [x, lerp(y, Math.max(y, drop * k), loose)] as Pt }) } : a;
};
// Breathing and follow-through may soften a bent arm, but a
// straight arm has no room for more opening. An authored angle
// outside the usual range gets the room back as it leaves it.
const bendBy = (angle: number, delta: number) => angle + softLimit(delta, Math.abs(delta < 0 ? angle : Math.PI - angle), .68);

const abOf = (x: ArmAngles) => x.ab ?? (x.rot === undefined ? .1 : .16);

/** Use the two *projected* poses for a front view. The blend still
 * exposes its angles for a profile, follow-through and edits by the
 * caller. Keep an existing path at a held key or between two copies
 * of the same gesture instead of doubling the work at every blend. */
function swingArm(a: ArmAngles, b: ArmAngles, k: number, base: ArmAngles): ArmAngles {
  if (a === b || k <= 0 || k >= 1 || (a.swing && a.swing === b.swing)) {
    const path = k >= 1 ? b.swing : a.swing;
    return path ? { ...base, swing: path } : base;
  }
  return { ...base, swing: [a, b, k, base] };
}

/** Apply edits made after blending to both ends of the swing. This
 * includes breathing, typing and the free arm making way for a point. */
function swingEnd(z: ArmAngles, a: ArmAngles, base: ArmAngles): ArmAngles {
  const ds = a.sh - base.sh, de = a.el - base.el;
  const same = a.upper === base.upper && a.ab === base.ab && a.relax === base.relax
    && a.rot === base.rot && a.idle === base.idle;
  if (same && !ds && !de) return z;
  const q = { ...z, sh: z.sh + ds, el: z.el + de };
  if (!same) {
    if (a.upper !== base.upper) q.upper = (z.upper ?? 1) + (a.upper ?? 1) - (base.upper ?? 1);
    if (a.ab !== base.ab) q.ab = abOf(z) + abOf(a) - abOf(base);
    if (a.relax !== base.relax) q.relax = (z.relax ?? 0) + (a.relax ?? 0) - (base.relax ?? 0);
    if (a.idle !== base.idle) q.idle = clamp(idleOf(z) + idleOf(a) - idleOf(base));
    if (a.rot !== base.rot) {
      if (base.rot === undefined || a.rot === undefined) q.rot = a.rot;
      else if (z.rot !== undefined) q.rot = z.rot + a.rot - base.rot;
    }
  }
  return q;
}

/** Blend one free arm (0..1), including its opening, roll, fingers
 * and shoulder motion. Use separate clocks for staggered gestures. */
export const lerpArm = (a: ArmAngles, b: ArmAngles, k: number): ArmAngles => {
  const o: ArmAngles = { sh: lerp(a.sh, b.sh, k), el: lerp(a.el, b.el, k) };
  const ia = idleOf(a), ib = idleOf(b);
  // (each side's effective opening: the front view's idle takes 0.1, a posed arm armFront's 0.16)
  const r = lerpU(a.rot, b.rot, k), ab = a.ab === undefined && b.ab === undefined && ia === ib ? undefined : lerp(abOf(a), abOf(b), k);
  if (r !== undefined) o.rot = r;
  if (a.curl !== undefined || b.curl !== undefined) o.curl = lerp(a.curl ?? 0, b.curl ?? 0, k);
  if (a.flex !== undefined || b.flex !== undefined) o.flex = lerp(a.flex ?? 0, b.flex ?? 0, k);
  if (a.across || b.across) o.across = true;
  if (palmOf(a) !== palmOf(b) || a.palm !== undefined || b.palm !== undefined) o.palm = lerp(palmOf(a), palmOf(b), k);
  if (a.relax !== undefined || b.relax !== undefined) { o.relax = lerp(a.relax ?? 0, b.relax ?? 0, k); o.loose = lerp(looseOf(a), looseOf(b), k); }
  if (a.slide || b.slide) o.slide = lerpP(a.slide ?? [0,0], b.slide ?? [0,0], k);
  if (a.upper !== undefined || b.upper !== undefined) o.upper = lerp(a.upper ?? 1, b.upper ?? 1, k);
  if (ab !== undefined) o.ab = ab;
  // (a blend between an idle arm and a posed one fades the front view's idle out, instead of jumping at k > 0)
  if (r !== undefined && (ia > 0 || ib > 0)) o.idle = lerp(ia, ib, k);
  // What a mark asked of the elbow goes with the hand's hold on it.
  if (a.swivel || b.swivel) o.swivel = lerp(a.swivel ?? 0, b.swivel ?? 0, k);
  for (const key of ['handle', 'from'] as const) if (a[key] || b[key]) o[key] = lerpP(a[key] ?? b[key]!, b[key] ?? a[key]!, k);
  if (a.clear || b.clear) {
    const u = a.clear ?? { ...b.clear!, k: 0 }, v = b.clear ?? { ...a.clear!, k: 0 };
    o.clear = { nx: lerp(u.nx, v.nx, k), ny: lerp(u.ny, v.ny, k), offset: lerp(u.offset, v.offset, k), room: lerp(u.room, v.room, k), k: lerp(u.k, v.k, k) };
  }
  if (a.lands || b.lands) {
    const u = a.lands ?? MID_PAW, v = b.lands ?? MID_PAW;
    o.lands = { past: lerp(u.past, v.past, k), by: lerpP(u.by, v.by, k), len: lerp(u.len, v.len, k) };
  }
  if (a.own || b.own) o.own = lerpArm(a.own ?? a, b.own ?? b, k);
  return o;
};
/** An arm's stretch in pose p: the near arm's reachK, the far arm's reachKF (each defaults to 1). */
const armK = (p: SqPose, arm: 'N' | 'F') => (arm === 'N' ? p.reachK : p.reachKF) ?? 1;
const upperOf = (a: ArmAngles) => SK.upper * clamp(a.upper ?? 1, .45, 1);
// Pick the elbow's side once for the gesture. Switching at the
// centre of the chest would pop when the mark passes the shoulder.
const bendSide = (front: boolean, arm: ArmAngles, side: 1 | -1) => front ? (arm.across ? -side : side) : 1;
/** One arm's reach between two poses: a target both have moves between them, on a path that bows a tenth of its
 * length (up; forward when the two are one above the other), since a paw swings on an arm and does not slide on a
 * ruler: it still starts on one target and ends on the other, and never passes it (`straight`: the ruler, as the kit
 * moved it at first). A target only one has stays where it is while its weight (reachNw / reachFw) fades in or out,
 * and solve() blends the arm from its angles to the reach. */
const mixReach = (a: Pt | null | undefined, b: Pt | null | undefined, wa: number | undefined, wb: number | undefined, k: number, straight = false): [Pt | null, number | undefined] => {
  if (!a && !b) return [null, undefined];
  const w = lerp(a ? wa ?? 1 : 0, b ? wb ?? 1 : 0, k);
  if (!(a && b)) return [(a ?? b)!, w >= 1 ? undefined : w];
  if (straight) return [[lerp(a[0], b[0], k), lerp(a[1], b[1], k)], w >= 1 ? undefined : w];
  // (up for a move mostly across, forward for one mostly up or down; where those are opposite sides the bow passes
  // through none between them, so a target that moves across that line doesn't swing the paw to the other side at once)
  const dx = b[0] - a[0], dy = b[1] - a[1], bow = 0.1 * Math.sin(Math.PI * clamp(k));
  const up = lerp(Math.sign(dy), Math.sign(dx), smootherstep(0.1, 0.3, Math.abs(dx) / (Math.abs(dy) + 1e-9)));
  return [[lerp(a[0], b[0], k) + up * dy * bow, lerp(a[1], b[1], k) - up * dx * bow], w >= 1 ? undefined : w];
};
/** A move across this band prompts a blink. All angles, including the middle, can be held. */
export const TURN_BAND = [0.46, 0.54] as const;

/** Kept for scenes that pass the frame centre. There are no drawing cuts to avoid now. */
export function heldTurn(turn: number, _atFrame: number): number { return turn; }

/** Feed eased progress. Ease the middle of the turn a little less quickly for a longer dwell.
 * The old kFrame arguments still work on clocks that start between two frames. */
export function headTurn(k: number, to = 1, from = 0, dwell = 0.85, _kFrame?: number): number {
  return turnBy(k, to, from, dwell, false);
}
function turnBy(k: number, to: number, from: number, dwell: number, straight: boolean): number {
  const u = clamp(k);
  return lerp(from, to, straight ? u : u + 0.45 * clamp(dwell) * u * (1 - u) * (1 - 2 * u));
}
/** Between two poses. Ease k yourself so a move starts and ends at rest. */
export function mixPose(a: SqPose, b: SqPose, k: number, turnDwell = 0.6, _kFrame?: number): SqPose {
  return mixBy(a, b, k, turnDwell, false);
}
/** mixPose(), or with `plain` the blend as the kit made it at first (poseKeys' `plain`): a paw between two reach
 * targets on a straight line, the head's turn in straight spans */
function mixBy(a: SqPose, b: SqPose, k: number, turnDwell: number, plain: boolean, arc = !plain): SqPose {
  if (k <= 0) return withBlinks(a, b);
  if (k >= 1) return withBlinks(b, a);
  const o = { ...a } as SqPose;
  for (const key of Object.keys(a) as (keyof SqPose)[]) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number' && key !== 'blinkIn' && key !== 'blinkAlso') (o as unknown as Record<string, number>)[key] = lerp(x, y, k);
  }
  const hand = (a: Held, b: Held): Held => {
    const u = a.touch, v = b.touch, from = a.arm.over, over = from ?? b.arm.over;
    const [reach, weight] = mixReach(a.reach, b.reach, a.weight, b.weight, k, plain), own = (h: Held) => h.arm.own ?? h.arm;
    const swing = (x: ArmAngles, y: ArmAngles) => (plain ? lerpArm(x, y, k) : swingArm(x, y, k, lerpArm(x, y, k)));
    const walls = [...surfaces(u, 1 - k), ...surfaces(v, k)];
    return {
      reach, weight,
      touch: u || v ? {
        angle: u && v ? lerpAng(u.angle, v.angle, k) : (u ?? v)!.angle,
        weight: lerp(u?.weight ?? 0, v?.weight ?? 0, k),
        ...((!u || u.follow) && (!v || v.follow) ? { follow: true } : {}),
        ...(u?.pad || v?.pad ? { pad: lerp(u?.pad ?? 0, v?.pad ?? 0, k) } : {}),
        ...(walls.length && { guards: walls }),
      } : undefined,
      // (poseKeys gives each free arm its own clock below. With a mark, which may come or go on the way, the arm is the same)
      arm: {
        ...(plain || arc || a.reach || b.reach ? swing(a.arm, b.arm) : a.arm), ...((a.arm.own || b.arm.own) && { own: swing(own(a), own(b)) }),
        // (a hand between two marks stays between them, each on its way to the other pose's hand)
        ...(over && { over: { was: from ? hand(from.was, b) : hand(a, over.was), now: from ? hand(from.now, b) : hand(a, over.now), k: over.k } }),
      },
    };
  };
  ({ arm: o.armN, reach: o.reachN, weight: o.reachNw, touch: o.touchN } = hand(heldBy(a, true), heldBy(b, true)));
  ({ arm: o.armF, reach: o.reachF, weight: o.reachFw, touch: o.touchF } = hand(heldBy(a, false), heldBy(b, false)));
  if (a.pointF !== undefined || b.pointF !== undefined) o.pointF = lerp(a.pointF ?? 0, b.pointF ?? 0, k);
  o.reachKF = lerp(armK(a, 'F'), armK(b, 'F'), k);
  if (a.foldArms !== undefined || b.foldArms !== undefined) o.foldArms = lerp(a.foldArms ?? 0, b.foldArms ?? 0, k);
  if (a.grade !== undefined || b.grade !== undefined) o.grade = lerp(a.grade ?? 0, b.grade ?? 0, k);
  if (a.treads || b.treads) o.treads = lerpP(a.treads ?? [0,0], b.treads ?? [0,0], k);
  if (a.frontSoles || b.frontSoles) {
    const wa = a.frontSoles ? (a.frontSolesWeight ?? 1) * (1 - k) : 0;
    const wb = b.frontSoles ? (b.frontSolesWeight ?? 1) * k : 0;
    o.frontSolesWeight = wa + wb;
    const foot = (i: 0 | 1): Pt => {
      const l = a.frontSoles![i], r = b.frontSoles![i], u = wb / (wa + wb || 1);
      return [lerp(l[0], r[0], u), lerp(l[1], r[1], u)];
    };
    o.frontSoles = a.frontSoles && b.frontSoles ? [foot(0), foot(1)] : a.frontSoles ?? b.frontSoles;
  }
  if (a.gait !== undefined || b.gait !== undefined) o.gait = lerp(a.gait ?? 0, b.gait ?? 0, k);
  if (a.tailLift !== undefined || b.tailLift !== undefined) o.tailLift = lerp(a.tailLift ?? 0, b.tailLift ?? 0, k);
  if (a.tailBend !== undefined || b.tailBend !== undefined) o.tailBend = lerp(a.tailBend ?? 0, b.tailBend ?? 0, k);
  if (a.tailTip !== undefined || b.tailTip !== undefined) o.tailTip = lerp(a.tailTip ?? 0, b.tailTip ?? 0, k);
  if (a.tilt !== undefined || b.tilt !== undefined) o.tilt = lerp(a.tilt ?? 0, b.tilt ?? 0, k);
  if (a.headTilt !== undefined || b.headTilt !== undefined) o.headTilt = lerp(a.headTilt ?? 0, b.headTilt ?? 0, k);
  // (a planted foot blends from or to where the other pose's own leg leaves its heel)
  if (a.plantN || b.plantN) { const x = a.plantN ?? heelOff(a, true), y = b.plantN ?? heelOff(b, true); o.plantN = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; }
  if (a.plantF || b.plantF) { const x = a.plantF ?? heelOff(a, false), y = b.plantF ?? heelOff(b, false); o.plantF = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; }
  o.turn = turnBy(k, b.turn, a.turn, turnDwell, plain);
  if (a.yaw !== undefined || b.yaw !== undefined) o.yaw = lerp(a.yaw ?? 0, b.yaw ?? 0, k);
  if (a.nod !== undefined || b.nod !== undefined) o.nod = lerp(a.nod ?? 0, b.nod ?? 0, k);
  if (a.gaze || b.gaze || o.yaw !== undefined || o.nod !== undefined) o.gaze = mixGaze(a, b, k, o);
  const ex = mixExpr(a.expr, b.expr, k);
  if (ex) o.expr = ex; else delete o.expr;
  return withBlinks(o, b);
}
/** A pose with some fields changed. */
export const withPose = (p: SqPose, o: Partial<SqPose>): SqPose => ({ ...p, ...o });
/**
 * How a change of pose arrives in poseKeys, after the way animators stage one: the parts don't move together. The gaze
 * gets there first (`gaze` s before the key, at a 0.45 s blend; shorter blends shorten every lead in proportion), then
 * the head (`head`), the body (`body`), and the paws on the key's time, the far paw `far` s before the near one (twins
 * never land together). The head and the body, which accompany, ease evenly; an arm that makes a gesture (neither pose
 * reaches with it) leaves fast and arrives slowly, its upper arm a few frames ahead of its forearm, and passes its
 * mark by `arm` of the change, once, coming back over a quarter of a second. The head's tilt settles just past the key
 * (`over` of the change, a few frames after it arrives, back over a third of a second); the body's lean, which is its
 * mass, stops on its mark. Before a big change of the body (from a third of 0.15 rad of lean or 10 u of lift, in full
 * from there) the lean first gives `dip` of it the other way, slowly; a small gesture has no wind-up. The mouth answers the
 * eyes (it takes the last two thirds of the blend). The turn, the reaches, the lift and the mouth stay monotone (a
 * reach never passes its target, a turn stays on course). Then the tail and the ears follow
 * through: they trail the body's lean and the head's tilt and swing past them once before settling (a damped spring
 * that starts from rest: `tail`, `ears` how much of the change; `lag` s after the body; the tail never more than `max`
 * rad, the ears never more than 0.35, both limits soft). The tail's plume trails its root (`flex` times the root's
 * share as a bend, `flexLag` s later, never more than `flexMax` rad) and its curl trails the plume (`tip`), so the change
 * runs up the tail and leaves at the end of it.
 */
export const ACT = { gaze: 0.3, head: 0.13, body: 0.04, far: 0.07, dip: 0.06, over: 0.05, arm: 0.04, tail: 0.85, ears: 2.2, lag: 0.14, max: 0.2, flex: 1.7, flexLag: 0.08, flexMax: 0.32, tip: 2.3 } as const;
const BODY_F = ['lift', 'dx', 'dy', 'sy', 'thighN', 'thighF', 'footN', 'footF', 'stepN', 'stepF', 'tail', 'tailCurl'] as const;
/** a smooth bump on [0, 1], 0 with no slope at both ends */
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2);
/** an arrival with weight, `x` s into a window `w` s long: an even ease, then `over` of the way past the mark (at its
 * furthest 0.07 s after the window, back over 0.36 s, once) and, by `big` (0 … 1), a little against the move first,
 * eased in and out over the first 45% of the window so it reads as a gathering, not a hitch */
const weighty = (x: number, w: number, big: number, over: number) => (x <= 0 ? 0 : x >= w + 0.43 ? 1
  : smootherstep(0.18 * big, 1, x / w) - ACT.dip * big * bump(x / (0.45 * w)) + over * smootherstep(0.75 * w, w + 0.07, x) * (1 - smootherstep(w + 0.07, w + 0.43, x)));
/** the spring a loose part follows through on: from rest, past its mark once, and exactly home 2 s on (what is left of
 * the swing by then is far too small to see, and a held pose is then the key's own) */
const follow = (x: number, freq: number, damping: number) => (x >= 2 ? 1 : 1 + (springRest(x, freq, damping) - 1) * (1 - smootherstep(1.5, 2, x)));
/**
 * Pose keys over time: [[t, pose], …] → the pose at t, each change eased over `blend` s and arriving on the key's time.
 * A key's pose holds on its time: the next change starts after it (its leads and blends shortened when the next key is
 * near). By default a change arrives part by part as ACT says (the gaze, the head, the body, then the paws; the tail
 * and the ears following through), and where the head crosses TURN_BAND, or moves the gaze far (half its
 * range or more), the eyes blink once on the way, as eyes do (not when the pose before arrived under half a second
 * earlier: a key that repeats the pose before it, the same object, is a hold, and counts from when that pose arrived;
 * and a far look not within 1.3 s of the blink before it: a face that blinks at every change is restless. A turn's
 * blink, timed to the middle of the turn, is left out only within half a second of the blink before it, so a look
 * over and back blinks both ways; the pose says when in blinkIn and blinkAlso, which a scene that switches to
 * another pose within a second of such a blink passes on: see SqPose);
 * eyes that open wide lower their lids a hair first. `{ plain: true }` moves every part together on one smootherstep,
 * as the kit did at first (a paw between two reaches on a straight line, the turn in straight spans).
 * Times may be local or absolute. The old start option is accepted for existing scenes.
 */
export function poseKeys(t: number, ks: [number, SqPose][], blend = 0.45, o: { plain?: boolean; start?: number } = {}): SqPose {
  return keysAt(t, ks, blend, o);
}
/** poseKeys() at t, the head's turn as the keys give it at that very moment */
function keysAt(t: number, ks: [number, SqPose][], blend: number, o: { plain?: boolean }): SqPose {
  if (!ks.length) return BASE_POSE;
  let p = ks[0]![1];
  if (o.plain) {
    for (let i = 1; i < ks.length; i++) {
      const [ti, pi] = ks[i]!, b = Math.min(blend, Math.max(0.05, ti - ks[i - 1]![0]));
      if (t <= ti - b) break;
      // Linger longer in the middle of a quick turn.
      p = mixBy(p, pi, smootherstep(ti - b, ti, t), clamp(0.32 / b, 0.2, 0.85), true);
    }
    return p;
  }
  let tail = 0, ears = 0, flex = 0, tip = 0, mark = NaN, mark2 = NaN, last = -Infinity, ahead = false;
  /** smootherstep over [a, b], a step at b when the window has no width */
  const ss = (a: number, b: number, x: number) => (b - a > 1e-6 ? smootherstep(a, b, x) : x >= b ? 1 : 0);
  for (let i = 1; i < ks.length; i++) {
    const [ti, pi] = ks[i]!, tp = ks[i - 1]![0], gap = ti - tp;
    // (past the first change that has not begun, the keys are read on only for their blinks, a second ahead)
    if (ahead && tp > t + 1) break;
    // coincident keys (or a zero blend): a step on the key's time
    if (gap <= 1e-6 || blend <= 0) { if (t < ti) ahead = true; if (!ahead) p = pi; continue; }
    const b = Math.min(blend, gap), lk = b / 0.45;
    // each part's window ends `lead` before the key and never starts before the previous key's time, so a key's pose
    // holds on its own time and the next change can't reach back past it (a short gap shortens the leads, then the blends)
    const win = (lead: number) => { const te = ti - Math.min(lead * lk, gap / 2); return [te, Math.min(b, te - tp)] as const; };
    const [tg, bg] = win(ACT.gaze), [th, bh] = win(ACT.head), [tb, bb] = win(ACT.body), [tf, bf] = win(ACT.far);
    const from = Math.min(tg - bg, th - bh, tb - bb, tf - bf, ti - b);
    // a blink on the way: shut as the head crosses TURN_BAND, or a moment after the gaze has left. When it is shut
    // follows from the keys alone (the pose before is the key before's by the time this change begins), so the pose
    // can say a blink is coming before the change has begun
    let held = i - 1, shut = NaN, len: number = BLINK;
    const dwell = clamp(0.32 / b, 0.2, 0.85);
    while (held > 0 && ks[held - 1]![1] === ks[held]![1]) held--;
    if (ti - ks[held]![0] >= 0.5) {
      const q = ks[i - 1]![1], [lo, hi] = TURN_BAND, cross = (q.turn <= lo && pi.turn >= hi) || (q.turn >= hi && pi.turn <= lo);
      const far = Math.abs((pi.yaw ?? 0) - (q.yaw ?? 0)) > .42 || Math.abs((pi.expr?.lookX ?? 0) - (q.expr?.lookX ?? 0)) + Math.abs((pi.expr?.lookY ?? 0) - (q.expr?.lookY ?? 0)) >= 0.5;
      // Close just before the turn's fastest part. Meet the new direction with open eyes.
      if (cross) len = clamp(0.8 * bh, 0.17, BLINK);
      const cut = th - 0.56 * bh;
      // (never shut sooner than a blink that starts with the change can be: the lids don't move before it does)
      shut = Math.max(from + LID_SHUT * len, cross ? cut : far ? tg - bg + 0.1 + LID_SHUT * BLINK : NaN);
      if (shut - last < (cross ? BLINK_APART : BLINK_GAP)) shut = NaN; else if (shut === shut) last = shut;
    }
    // (the nearest two: with one, a blink of the schedule beside the other came back as the nearest changed)
    if (shut === shut && Math.abs(shut - t) < 1) { const d = shut - t; if (!(Math.abs(mark) < Math.abs(d))) { mark2 = mark; mark = d; } else if (!(Math.abs(mark2) < Math.abs(d))) mark2 = d; }
    if (ahead) continue;
    if (t <= from) { ahead = true; continue; }
    const a = p;
    const kB = ss(tb - bb, tb, t), kH = ss(th - bh, th, t);
    const gX = a.expr?.lookX !== undefined || pi.expr?.lookX !== undefined, gY = a.expr?.lookY !== undefined || pi.expr?.lookY !== undefined;
    // (every part has arrived and settled: the key's own pose, and only the tail and the ears still follow through. A
    // gaze either end directs stays directed, at the key's own or 0, as it is all through the change: left out, alive()
    // would start its glance on that frame, part-way through a glance and its blink)
    let m: SqPose = (gX && pi.expr?.lookX === undefined) || (gY && pi.expr?.lookY === undefined) ? { ...pi, expr: { ...pi.expr, ...(gX ? { lookX: pi.expr?.lookX ?? 0 } : {}), ...(gY ? { lookY: pi.expr?.lookY ?? 0 } : {}) } } : pi;
    if (t < ti + 0.45) {
      const kA = ss(ti - b, ti, t), kG = ss(tg - bg, tg, t), kM = ss(ti - (2 / 3) * b, ti, t), uH = bh > 1e-6 ? (t - (th - bh)) / bh : t >= th ? 1 : 0;
      const big = smootherstep(1 / 3, 1, Math.max(Math.abs(pi.lean - a.lean) / 0.15, Math.abs(pi.lift - a.lift) / 10));
      const wH = bh > 1e-6 ? weighty(t - (th - bh), bh, 0, ACT.over) : kH, wB = bb > 1e-6 ? weighty(t - (tb - bb), bb, big, 0) : kB;
      m = { ...mixBy(a, pi, kA, dwell, false, false) };
      // The fold has its own lead and settle on each arm. Easing
      // its clock again made a crossing finish in a few frames.
      if (Math.abs((a.foldArms ?? 0) - (pi.foldArms ?? 0)) === 1)
        m.foldArms = lerp(a.foldArms ?? 0, pi.foldArms ?? 0, clamp((t - (ti - b)) / b));
      for (const f of BODY_F) m[f] = lerp(a[f], pi[f], kB);
      if (a.gait !== undefined || pi.gait !== undefined) m.gait = lerp(a.gait ?? 0, pi.gait ?? 0, kB);
      if (a.tailLift !== undefined || pi.tailLift !== undefined) m.tailLift = lerp(a.tailLift ?? 0, pi.tailLift ?? 0, kB);
      if (a.tailBend !== undefined || pi.tailBend !== undefined) m.tailBend = lerp(a.tailBend ?? 0, pi.tailBend ?? 0, kB);
      if (a.tailTip !== undefined || pi.tailTip !== undefined) m.tailTip = lerp(a.tailTip ?? 0, pi.tailTip ?? 0, kB);
      if (a.tilt !== undefined || pi.tilt !== undefined) m.tilt = lerp(a.tilt ?? 0, pi.tilt ?? 0, wB);
      m.ears = lerp(a.ears, pi.ears, kH); m.earTwitch = lerp(a.earTwitch, pi.earTwitch, kH); m.mouth = lerp(a.mouth, pi.mouth, kM);
      m.lean = lerp(a.lean, pi.lean, wB);
      m.head = lerp(a.head, pi.head, wH);
      if (a.yaw !== undefined || pi.yaw !== undefined) m.yaw = lerp(a.yaw ?? 0, pi.yaw ?? 0, wH);
      if (a.nod !== undefined || pi.nod !== undefined) m.nod = lerp(a.nod ?? 0, pi.nod ?? 0, wH);
      if (a.gaze || pi.gaze || m.yaw !== undefined || m.nod !== undefined) m.gaze = mixGaze(a, pi, wH, m);
      if (a.headTilt !== undefined || pi.headTilt !== undefined) m.headTilt = lerp(a.headTilt ?? 0, pi.headTilt ?? 0, wH);
      m.turn = headTurn(kH, pi.turn, a.turn, dwell);
      // an arm that makes a gesture: fast out and slow in, the upper arm ahead of the forearm, once past its mark.
      // An arm let down a long way makes none: it is let go, slow to leave and soft to arrive, all through its window
      // (fast out, a raised arm was down in six frames, a snap, and the rest of the change stood still)
      const gesture = (x: ArmAngles, y: ArmAngles, te: number, bw: number): [ArmAngles, number] => {
        if (bw <= 1e-6) return t >= te ? [y, 1] : [x, 0];
        const e = Math.min(0.05 * lk, 0.25 * bw), past = ACT.arm * smootherstep(te - 0.2 * bw, te + 0.05, t) * (1 - smootherstep(te + 0.05, te + 0.3, t));
        const down = smootherstep(.3, 1, x.sh - y.sh);
        const ease = (u: number) => lerp(lead(u, 1.27), smoothstep(0, 1, u), .52 + .48 * down);
        const kS = ease((t - (te - bw)) / (bw - e)), kE = ease((t - (te - bw) - e) / (bw - e));
        // Turn the shoulder in the chest frame. Open the elbow a
        // little later so a rising arm clears the chin on its way.
        const travel = Math.max(Math.abs(y.sh - x.sh), Math.abs(y.el - x.el));
        const lower = 2 * (lerp(a.lean, pi.lean, kS) - m.lean) * smootherstep(0, .28, travel);
        const ahead = (kS - kE) * Math.max(0, y.sh - x.sh, x.el - y.el);
        const base = lerpArm(x, y, kS);
        base.el = lerp(x.el, y.el, kE);
        const elbow = bendBy(base.el, (y.el - x.el) * past);
        const u = turnBy(.5 * (kS + kE), 1, 0, .89, false);
        const arm = swingArm(x, y, u, base);
        arm.sh = lerp(x.sh, y.sh, kS + .4 * past) + lower;
        arm.el = elbow - softLimit(.56 * ahead, .33 * Math.max(0, elbow));
        return [arm, kE];
      };
      if (!a.reachN && !pi.reachN) { let kE: number; [m.armN, kE] = gesture(a.armN, pi.armN, ti, b); m.pointN = lerp(a.pointN, pi.pointN, kE); m.reachK = lerp(a.reachK, pi.reachK, kE); }
      if (!a.reachF && !pi.reachF) {
        let kE: number; [m.armF, kE] = gesture(a.armF, pi.armF, tf, bf);
        if (a.pointF !== undefined || pi.pointF !== undefined) m.pointF = lerp(a.pointF ?? 0, pi.pointF ?? 0, kE);
        m.reachKF = lerp(armK(a, 'F'), armK(pi, 'F'), kE);
      }
      // the face: the gaze on its own clock (even when one end has no expression at all), the eyes on the head's, the
      // mouth after them; eyes that open wide lower their lids a hair first and then open fast
      const wide = Math.max(smootherstep(0.06, 0.12, pi.eye - a.eye), smootherstep(0.25, 0.5, (pi.expr?.wide ?? 0) - (a.expr?.wide ?? 0)));
      const kE = wide > 0 ? lerp(kH, lead(uH), wide) : kH;
      const e: Partial<Expr> = { ...(mixExprBy(a.expr, pi.expr, kG, kE, kM) ?? {}) };
      if (gX) e.lookX = lerp(a.expr?.lookX ?? 0, pi.expr?.lookX ?? 0, kG);
      if (gY) e.lookY = lerp(a.expr?.lookY ?? 0, pi.expr?.lookY ?? 0, kG);
      if (gX || gY) e.wander = lerp(wanderOf(a.expr), 0, kG);
      if (Object.keys(e).length) m.expr = e; else delete m.expr;
      m.eye = lerp(a.eye, pi.eye, kE) * (1 - 0.15 * wide * bump(uH / 0.3));
      if (shut === shut) m.eye *= 1 - blinkDepth(m.expr) * lid((t - shut) / len + LID_SHUT);
    }
    // follow-through: a damped spring let go from rest half-way through the body's move, less where the body already is
    const sB = follow(t - (tb - bb / 2) - ACT.lag, 1.7, 0.55) - kB, sH = follow(t - (th - bh / 2) - ACT.lag, 2.1, 0.55) - kH;
    // (the tail trails toward the back as the body leans forward; the ears lag back, drooping, as the head nods down)
    const roll = pi.lean - a.lean + (pi.tilt ?? 0) - (a.tilt ?? 0) + 0.004 * (pi.dx - a.dx);
    tail += -ACT.tail * roll * sB;
    // (the plume a beat behind its root, and further: the tail arrives as a soft thing, root first)
    flex += -ACT.tail * ACT.flex * (roll + 0.0025 * (pi.lift - a.lift)) * (follow(t - (tb - bb / 2) - ACT.lag - ACT.flexLag, 1.6, 0.5) - kB);
    // (and the curl after that, the longest to settle)
    tip += -ACT.tail * ACT.tip * (roll + 0.003 * (pi.lift - a.lift)) * (follow(t - (tb - bb / 2) - ACT.lag - 2.4 * ACT.flexLag, 1.45, 0.4) - kB);
    ears += ACT.ears * (pi.head - a.head + .45 * ((pi.nod ?? 0) - (a.nod ?? 0)) + .5 * (pi.lean - a.lean)) * sH;
    p = m;
  }
  if (mark === mark) p = mark2 === mark2 ? { ...p, blinkIn: mark, blinkAlso: mark2 } : { ...p, blinkIn: mark };
  if (tail === 0 && ears === 0 && flex === 0 && tip === 0) return p;
  return loosen(p, tail, flex, tip, ears);
}
/** The loose parts carried behind a move, each within its limit. */
function loosen(p: SqPose, tail: number, bend: number, tip: number, ears: number): SqPose {
  const b: Behind = [softLimit(tail, ACT.max, .6), softLimit(bend, ACT.flexMax, .6), softLimit(tip, .3, .6), softLimit(ears, .35, .6)];
  return { ...p, tail: p.tail + b[0], tailBend: (p.tailBend ?? 0) + b[1], tailTip: (p.tailTip ?? 0) + b[2], ears: p.ears + b[3], behind: b };
}
/**
 * A whole act with its follow-through. Give the act as a function of time, the pose with its looks, gestures and holds
 * all in it, and draw what comes back at each t: the root of the tail, its plume and then its curl come along behind the
 * body, and the ears behind the head. A start drags them, a stop lets them run on and settle, and a gesture put away is
 * not the gesture played backwards. It looks back over the last second and a half of the act, so it is still a function
 * of time. Only the tail and the ears change: every paw and foot stays where the act put it. `k` scales it.
 *
 *     act = N.perform((t: number) => pip.indicate(x, y, ...mark(t), o, pip.watch(x, y, ...mark(t), o, N.alive(base, t, 3), look(t)), point(t)));
 *     // in render
 *     pip.draw(st, x, y, this.act(t), o);
 *
 * Make it once, a field of the scene: it remembers where the act was, and a frame then asks for the act about once, not
 * seventeen times. So the act takes all it depends on from its own t.
 *
 * An act can return everything the frame needs, a record or a list (`{ near, small, held, signal }`): each pose in it
 * comes back with its follow-through, and so does the pose inside a hold; the rest is returned as it is at t. The act is
 * asked for t last, so one that also moves a card, a lever or the camera leaves them where they are now. Two actors who
 * look at each other, or a camera one of them needs, belong in one act: read from another act, they are where that one
 * left them. The console says so when an act gives two answers for one time.
 */
export function perform<T extends object>(act: (t: number) => T, k = 1): (t: number) => T {
  const looks = lookBack((t) => loadsOf(act(t)), sameLoads);
  return (t) => {
    if (!(k > 0)) return act(t);
    const past = looks(t), now = act(t);
    looks.keep(t, loadsOf(now));
    return eachPose(now, (p, at) => trailing(p, past.map((q) => q[at]), k));
  };
}
const isPose = (p: any): p is SqPose => typeof p?.lean === 'number' && typeof p.sy === 'number' && typeof p.tail === 'number' && !!p.armN && !!p.armF;
/** What an act returned with each of its poses changed, by its place in there. Only what holds a pose is copied. */
function eachPose<V>(v: V, change: (p: SqPose, at: string) => SqPose, at = '', deep = 3): V {
  if (isPose(v)) return change(v, at) as V;
  const list = Array.isArray(v);
  if (!deep || !v || (!list && Object.getPrototypeOf(v) !== Object.prototype)) return v;
  let out: any = v;
  for (const [name, x] of Object.entries(v)) {
    const y = eachPose(x, change, at + '/' + name, deep - 1);
    if (y !== x) { if (out === v) out = list ? [...v] : { ...v }; out[name] = y; }
  }
  return out;
}
/** What pulls the loose parts along: how far the body leans, how high it is, and how far down the face is turned. */
type Load = { roll: number; lift: number; face: number };
const loadOf = (q: SqPose): Load => ({
  // (a walk swings the tail itself, so its roll from foot to foot adds nothing here)
  roll: q.lean + (q.tilt ?? 0) * (1 - clamp(q.gait ?? 0)) + .004 * q.dx,
  lift: q.lift,
  face: q.head + .45 * (q.nod ?? 0) + .7 * (q.headTilt ?? 0) + .5 * (q.lean + (q.tilt ?? 0)),
});
/** the load of every pose in what an act returned, by its place in there */
function loadsOf(acted: unknown): Record<string, Load> {
  const out: Record<string, Load> = {};
  eachPose(acted, (p, at) => { out[at] = loadOf(p); return p; });
  return out;
}
const sameLoads = (a: Record<string, Load>, b: Record<string, Load>) =>
  Object.entries(a).every(([at, { roll, lift, face }]) => !b[at] || Math.abs(roll - b[at]!.roll) + .01 * Math.abs(lift - b[at]!.lift) + Math.abs(face - b[at]!.face) < 1e-6);
function trailing(p: SqPose, past: (Load | undefined)[], k: number): SqPose {
  const root = springPull(1.7, .55, ACT.lag), plume = springPull(1.6, .5, ACT.lag + ACT.flexLag);
  const curl = springPull(1.45, .4, ACT.lag + 2.4 * ACT.flexLag), ear = springPull(2.1, .55, ACT.lag), here = loadOf(p);
  let tail = 0, bend = 0, tip = 0, ears = 0;
  past.forEach((q = here, i) => {
    const r = q.roll - here.roll, up = q.lift - here.lift;
    tail += root[i + 1]! * r;
    bend += plume[i + 1]! * (r + .0025 * up);
    tip += curl[i + 1]! * (r + .003 * up);
    ears += ear[i + 1]! * (q.face - here.face);
  });
  const b = p.behind;
  const own = b ? { ...p, tail: p.tail - b[0], tailBend: (p.tailBend ?? 0) - b[1], tailTip: (p.tailTip ?? 0) - b[2], ears: p.ears - b[3] } : p;
  return loosen(own, -ACT.tail * k * tail, -ACT.tail * ACT.flex * k * bend, -ACT.tail * ACT.tip * k * tip, ACT.ears * k * ears);
}

/** A pose with one more blink of its own, shut in `d` seconds. It names the nearest two, as poseKeys() does. */
function withBlink(p: SqPose, d: number): SqPose {
  if (!(Math.abs(d) < 1)) return p;
  const [blinkIn, blinkAlso] = [d, p.blinkIn, p.blinkAlso].filter((x) => x !== undefined).sort((a, b) => Math.abs(a) - Math.abs(b));
  return { ...p, blinkIn, blinkAlso };
}

/** ...and with the blinks another pose names, for a mix of the two: alive() leaves out the same ones all the way. */
const withBlinks = (p: SqPose, { blinkIn, blinkAlso }: SqPose) =>
  [blinkIn, blinkAlso].reduce<SqPose>((q, d) => (d === undefined || d === q.blinkIn || d === q.blinkAlso ? q : withBlink(q, d)), p);

/** A turn on the spot, his whole body with his head: from the pose's own `turn` to `to`, from `t0` over `dur` seconds. In
 * the front view 0 faces us, 1 is three quarters and 2 is profile, drawn as the side view draws it, so a walk in
 * `view: 'side'` can follow. Turn him back to us with `to` 0. The eyes go first, then the head, with a blink on the way.
 * The body comes round after it over two short steps, and the tail swings in last (half of `dur` more). */
export function turnTo(p: SqPose, t: number, t0: number, to = 2, dur = .8): SqPose {
  const by = to - p.turn, u = dur > 0 ? (t - t0) / dur : t < t0 ? -1 : 9, k = Math.min(1, Math.abs(by)), way = Math.sign(by);
  // (alive() leaves out a blink beside this one whole, so it has to know before that one could start, and however far the
  // turn is by then: the pose he turns from may be changing)
  const shut = t0 + .4 * dur - t;
  if (dur > 0) p = withBlink(p, shut);
  if (!by || u <= -.15) return p;
  const go = (a: number, b: number) => smootherstep(a, b, u), up = (a: number, b: number) => go(a, (a + b) / 2) * (1 - go((a + b) / 2, b));
  const turned: SqPose = { ...p, turn: lerp(p.turn, to, go(.06, 1)) };
  if (u >= 1.6) return turned;
  // He steps off with the foot on the side he turns to and brings the other round after it, up a little on his legs
  // meanwhile, so that a foot in the air has none of the belly under it. That is as far as the foot he stands on still
  // reaches the ground. (Walking he is up on them already.)
  const off = 11 * k * up(.06, .42), round = 13 * k * up(.38, .87);
  const rise = (1 - sitting(p)) * (1 - clamp(p.gait ?? 0)) * clamp(STAND_ON + Math.max(hang(p, true)[1], hang(p, false)[1]), 0, 8);
  const lids = dur > 0 ? smootherstep(.5, .75, k) * lid(-shut / Math.min(BLINK, .4 * dur) + LID_SHUT) : 0, yaw = (p.yaw ?? 0) + .22 * way * k * up(0, .9);
  // (one that a walk has in the air already needs no more)
  const more = (up: number, step: number) => up * (1 - smootherstep(0, 14, step)), upN = more(way > 0 ? off : round, p.stepN), upF = more(way > 0 ? round : off, p.stepF);
  const { plantN, plantF, frontSoles: soles } = p, raised = ([a, b]: Pt, by: number): Pt => [a, b - by];
  return {
    ...turned,
    // (a foot on a mark comes up off that mark)
    stepN: p.stepN + upN, stepF: p.stepF + upF, ...(plantN && { plantN: raised(plantN, upN) }), ...(plantF && { plantF: raised(plantF, upF) }),
    ...(soles && { frontSoles: [raised(soles[0], upN), raised(soles[1], upF)] }),
    lift: p.lift + rise * k * go(.04, .2) * (1 - go(.74, .98)),
    sy: p.sy * (1 - .034 * k * up(.08, .86) + .012 * k * up(.8, 1.4)),
    head: p.head + .06 * k * up(.05, .8), yaw, gaze: gazeOf(p, yaw),
    tilt: (p.tilt ?? 0) + .05 * way * k * (up(.36, .98) - .7 * up(.02, .5)),
    tail: p.tail - way * k * (.09 * up(.08, .9) - .045 * up(.82, 1.5)),
    tailBend: (p.tailBend ?? 0) - way * k * (.15 * up(.14, 1) - .08 * up(.92, 1.58)),
    tailTip: (p.tailTip ?? 0) - way * k * (.12 * up(.2, 1.1) - .07 * up(1, 1.6)),
    ears: p.ears - .3 * k * up(.06, .7),
    eye: p.eye * (1 - blinkDepth(p.expr) * lids),
    expr: { ...p.expr, lookX: (p.expr?.lookX ?? 0) + .75 * way * k * (go(-.15, .1) - go(.3, .8)), wander: wanderOf(p.expr) * (1 - smootherstep(0, .25, k) * go(-.15, .3) * (1 - go(.8, 1.6))) },
  };
}

// ------------------------------------------------------------------------------------------------------------
// Secondary motion: every function a pure function of t (and a seed per character, so two squirrels don't blink
// together). alive() adds all of them to a pose.
// ------------------------------------------------------------------------------------------------------------
/** a calm blink's length (s), and where in it the lids are shut */
const BLINK = 0.28, LID_SHUT = 0.5;
/** The lids through one blink, u 0 … 1 of its length (0 open … 1 shut), a mirror about its middle: they start slowly
 * and are fastest as they shut (7.5 parts of 17), stay shut for 2, and open as they closed: fast at first, slow at
 * the end. */
const lid = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.pow(Math.min(1, (Math.min(u, 1 - u) * 17) / 7.5), 2.2));
/** A blink's depth on the lids as drawHeadAt draws them, in one place (refit these when the lids are redrawn; the test
 * is a face at each amount of smile through one blink, frame by frame). `shut`: the share of the pose's `eye` a blink
 * takes at its shut (the eye is drawn as a line from 0.07 down). `rise`, `from`: how much less of it per unit the lower
 * lids are up past `from` (none: a shutting eye flattens up to its upper lid whatever the lower lid does, so a
 * smile's blink shuts as a neutral one's; stopped short, it left a slit between two lids for the shut frames).
 * `none`: how far up the lower lids are (lidL + `cheek` of the cheeks) where the eyes are crescents with nothing left
 * to blink: no blink from its second value, all of it up to its first (a narrow step, so a held face is on one side). */
const LIDS = { shut: 0.94, rise: 0, from: 0.1, cheek: 0.35, none: [0.53, 0.67] } as const;
/** How near a blink of the pose's own (SqPose.blinkIn, blinkAlso) a blink of the schedule is left out (s between
 * their shuts: nearer, the two run into one long blink or a flutter; further apart they read as the double that eyes
 * do now and then), which is also the least time between a turn's blink and the pose's own blink before it. And the
 * least time before a far look's blink: twice that and a blink's length. The pose names the nearest two of its own,
 * so a blink of the schedule is left out whole or not at all, whichever of them is nearer at the moment. */
const BLINK_APART = 0.5, BLINK_GAP = 2 * BLINK_APART + BLINK;
// One closure centred on `at`. Leave it out whole near a turn, including at sub-frame samples.
function closure(t: number, at: number, len: number, own: number, also: number) {
  return Math.abs(at - own) < BLINK_APART || Math.abs(at - also) < BLINK_APART
    ? 0 : lid((t - at) / len + LID_SHUT);
}
/** the blink schedule's lids at t (0 open … 1 shut); `own`, `also`: when a blink of the pose's own is shut (none: NaN) */
function blinkLids(t: number, seed: number, len: number, own = NaN, also = NaN): number {
  let tb = -1.3 + 2.0 * hash(seed, 1), i = 0;
  // (a blink stays the one read until its double, shut 0.72 of a length after it, has opened again)
  const keep = Math.max(0.6, 0.08 + 1.22 * len);
  while (tb < t - keep && i < 400) { tb += 2.6 + 2.6 * hash(seed, i, 2); i++; }
  // (a blink is shut 0.08 s after its time on the schedule, whatever its length)
  const near = (tc: number) => closure(t, tc + 0.08, len, own, also);
  return clamp(near(tb) + near(tb - 2.6 - 2.6 * hash(seed, i - 1, 2)) + (hash(seed, i, 3) < 0.25 ? near(tb + 0.72 * len) : 0));
}
/** Eye openness from a seeded blink schedule (a blink every 2.6-5.2 s, `len` s long: 0.28 is a calm blink, 0.17 a
 * brisk one; now and then a double, the second starting as the first has nearly reopened). */
export function blink(t: number, seed = 0, len = BLINK): number { return 1 - LIDS.shut * blinkLids(t, seed, len); }
/** Breathing: a slow rise of the chest (−1 … 1; body squash-stretch, a hair of head bob). In a little quicker than
 * out, and a rest before the next breath; its pace wanders a little, so two breaths are not the same length. */
export const breathe = (t: number, seed = 0, k = 1) => {
  const c = t / 3.6 + hash(seed, 7) + 0.05 * drift1(t * 0.09, seed + 19), x = c - Math.floor(c);
  return k * (x < 0.4 ? -Math.cos((Math.PI * x) / 0.4) : x < 0.86 ? Math.cos((Math.PI * (x - 0.4)) / 0.46) : -1);
};
/** The tail's idle sway (rad): a slow swing whose size and pace wander, so no two swings are alike, a slower one
 * under it and a drift: nothing in it repeats on a beat. */
export const tailSway = (t: number, seed = 0, k = 1) => k * (0.034 * (1 + 0.4 * drift1(t * 0.13, seed + 43)) * Math.sin(TAU * (t / 4.3 + hash(seed, 8)) + 1.3 * drift1(t * 0.085, seed + 47))
  + 0.02 * Math.sin(TAU * (t / 6.1 + hash(seed, 12))) + 0.028 * drift1(t * 0.36, seed + 3));
/** Ear twitches: now and then a flick (−1..1), seeded: out fast, back past its place a little, and home slowly. */
export function earTwitch(t: number, seed = 0): number {
  const period = 4.5, k = Math.floor(t / period), u = (t - k * period - 3.2 * hash(seed, k, 9)) / 0.36;
  return u > 0 && u < 1 && hash(seed, k, 10) < 0.6 ? 1.38 * Math.sin(TAU * u) * Math.pow(1 - u, 1.2) * smootherstep(0, 0.25, u) : 0;
}
/** one glance of the schedule at t: its offsets, when its way back is half done, and whether a blink hides that */
function glanceAt(t: number, seed: number): { g: [number, number]; back: number; hid: boolean } {
  const period = 5.3, k = Math.floor(t / period), ts = k * period + 3.4 * hash(seed, k, 31), u = t - ts, hold = 0.5 + 0.65 * hash(seed, k, 32);
  if (u <= 0 || u >= hold + 0.35 || hash(seed, k, 33) < 0.2) return { g: [0, 0], back: NaN, hid: false };
  const e = lead(u / 0.2) * (1 - smootherstep(hold + 0.05, hold + 0.35, u)), a = TAU * hash(seed, k, 34);
  return { g: [e * 0.85 * Math.cos(a), e * 0.4 * Math.sin(a)], back: ts + hold + 0.2, hid: hash(seed, k, 35) < 0.5 };
}
/** Small changes of gaze: now and then the eyes slide to something near (0.2 s, fast at first), rest there a moment
 * and come back more slowly (0.3 s) (offsets for lookX and lookY, 0 most of the time), seeded. */
export function glance(t: number, seed = 0): [number, number] { return glanceAt(t, seed).g; }
/** How far a blink brings a face's eyes down (the share of the pose's `eye` it takes at its shut), by LIDS: the same
 * blink at every amount of smile, never a lid stopped half-way over an open eye, and none on eyes already squeezed
 * into crescents (delighted). */
function blinkDepth(e: Partial<Expr> | undefined) {
  if (!e) return LIDS.shut;
  const up = clamp((e.lidL ?? 0) + LIDS.cheek * (e.cheek ?? 0), 0, 1);
  return (LIDS.shut - LIDS.rise * Math.max(0, up - LIDS.from)) * (1 - smootherstep(LIDS.none[0], LIDS.none[1], up));
}
/**
 * A pose brought to life, never still and never busy. The breath reaches the chest first, then the shoulders and the
 * arms, the head, the tail. The weight shifts slowly (a hair of lean; the head stays level over it and the tail
 * answers late). An arm the pose does not pin with a reach drifts a little on its shoulder. The tail sways with its
 * plume trailing the root, the ears twitch now and then, the eyes blink, and where the pose doesn't direct them (no
 * lookX or lookY in its expression) they glance aside now and then, the head giving a hair toward it a moment later;
 * half of the glances come back under a blink. `k` scales it all but the blinks, and 0 is the pose untouched.
 * `blinks` gives exact times for the lids to be shut, replacing the idle and glance blinks for this take.
 * Pass [] to leave only poseKeys' blinks. The other motion, including the glance itself, keeps its seed.
 */
export function alive(p: SqPose, t: number, seed = 0, k = 1, blinks?: readonly number[]): SqPose {
  if (!(k > 0)) return p;
  const b = breathe(t, seed, k), bA = breathe(t - 0.22, seed, k), bH = breathe(t - 0.38, seed, k), bT = breathe(t - 0.6, seed, k);
  // (a look that comes lets go of a glance in its first quarter)
  const free = smootherstep(.75, 1, wanderOf(p.expr)), G = free ? glanceAt(t, seed) : null, g = G ? G.g : [0, 0];
  // (the lids: the schedule's blinks and the one that hides a glance's way back. `k` leaves them alone: a blink is
  // whole at any k, since half a blink is a squint)
  // (a blink of the pose's own, poseKeys' on a turn or a far look, stands alone: the schedule's beside it is left out)
  const own = p.blinkIn === undefined ? NaN : t + p.blinkIn, also = p.blinkAlso === undefined ? NaN : t + p.blinkAlso;
  let shut = 0;
  if (blinks) {
    for (const at of blinks) shut = Math.max(shut, closure(t, at, BLINK, own, also));
  } else {
    shut = blinkLids(t, seed, BLINK, own, also);
    if (G?.hid) shut = Math.max(shut, free * closure(t, G.back, BLINK, own, also));
  }
  const shift = (at: number) => 0.007 * k * drift1(at * 0.13, seed + 29);
  // (`free`: how much of the arm its angles still hold, 1 less its reach's weight: the drift fades as a reach takes the
  // arm over and comes back as it lets go, instead of stopping and starting on one frame)
  const arm = (a: ArmAngles, free: number, s: number): ArmAngles => (free <= 0 ? a : { ...a, sh: a.sh + free * (k * 0.012 * drift1(t * 0.3, seed + s) + 0.012 * bA), el: bendBy(a.el, free * (k * .02 * drift1(t * .27, seed + s + 4) + .014 * bA)) });
  const out: SqPose = {
    ...p,
    sy: p.sy * (1 + 0.02 * b),
    lean: p.lean + shift(t),
    tilt: (p.tilt ?? 0) + 2.1 * shift(t),
    head: p.head + 0.016 * bH + k * 0.02 * drift1(t * 0.35, seed + 5) - 0.6 * shift(t - 0.15) + (free ? 0.02 * k * free * glanceAt(t - 0.2, seed).g[1] : 0),
    armN: eachArm(heldBy(p, true), (a, free) => arm(a, free, 13)), armF: eachArm(heldBy(p, false), (a, free) => arm(a, free, 15)),
    eye: p.eye * (1 - blinkDepth(p.expr) * shut),
    ears: p.ears + 0.03 * k * drift1(t * 0.23, seed + 31),
    earTwitch: p.earTwitch + k * earTwitch(t, seed),
    tail: p.tail + tailSway(t, seed, k) - 0.7 * shift(t - 0.5),
    // the plume answers the root's sway a beat later and rises a hair with each breath
    tailBend: (p.tailBend ?? 0) + 1.5 * tailSway(t - 0.45, seed, k) + 0.02 * bT,
    tailTip: (p.tailTip ?? 0) + 2.2 * tailSway(t - 1.02, seed, k) + 0.024 * breathe(t - 0.95, seed, k),
    tailCurl: p.tailCurl * (1 + k * (0.014 * Math.sin(TAU * (t / 5.1 + hash(seed, 11))) + 0.006 * drift1(t * 0.21, seed + 37))),
  };
  if (g[0] !== 0 || g[1] !== 0) out.expr = { ...p.expr, lookX: (p.expr?.lookX ?? 0) + k * free * g[0]!, lookY: (p.expr?.lookY ?? 0) + k * free * g[1]! };
  // The feet stay where the pose puts them while the body breathes and shifts over them (a foot that breathed with
  // the body slid on the ground, and jumped by that much when a walk or a hop took it over or let it go).
  return overFeet(p, out);
}
/** Wave one free paw and settle back into the pose underneath. The body greets first: it rises, leans off the arm and
 * tips the head toward the paw. The shoulder and elbow lead the wrist, the fingers come last. A paw that holds something
 * keeps the body still. In profile the far shoulder has less room under the muzzle. */
export function wavePaw(p: SqPose, t: number, start: number, arm: 'N'|'F' = 'N', beats = 2): SqPose {
  const near = arm === 'N', d = t - start, up = .62, down = .68, period = .54;
  const rest = up + beats * period, end = rest + down;
  if (d <= 0 || d >= end || beats <= 0) return p;
  const reach = near ? p.reachN && (p.reachNw ?? 1) : p.reachF && (p.reachFw ?? 1);
  const touch = near ? p.touchN : p.touchF;
  const free = 1 - clamp(Math.max(p.foldArms ?? 0, reach ?? 0, touch?.weight ?? 0));
  if (!free) return p;
  const u = free * smootherstep(.04, up, d) * (1 - smootherstep(rest, end - .06, d));
  const k = smootherstep(up - .16, up + .1, d) * (1 - smootherstep(rest - .17, rest + .09, d));
  // A broader first arc. Leave a little more time for the last.
  const q = smootherstep(up, rest, d);
  const ph = TAU * ((d - up) / period + .26 * q * (1 - q));
  const snap = (lag: number) => k * (1 - .18 * q) * Math.sin(ph - lag);
  const b = {
    sh: (near ? 1.13 : .95) - p.lean * 1.34 + .07 * snap(-.6),
    el: .86 + .135 * snap(0),
    ab: 1.39 + .161 * snap(-.82), rot: -.155 + .379 * snap(0),
    flex: .643 + .294 * snap(.8), curl: .21 - .18 * snap(1.16),
  };
  const r = eachArm(heldBy(p, near), (a) => swingArm(a, b, u, lerpArm(a, b, u)));
  const body = free * (1 - locked(p)) * smootherstep(0, up * .85, d) * (1 - smootherstep(rest + .1, end, d)), side = near ? 1 : -1;
  const greet = {
    sy: p.sy * (1 + .02 * body), tilt: (p.tilt ?? 0) - side * body * (.064 + .018 * snap(-.4)),
    headTilt: (p.headTilt ?? 0) + side * body * (.1 + .035 * snap(.5)), ears: p.ears + .1 * body, tail: p.tail + .03 * body * snap(1),
  };
  return near
    ? { ...p, ...greet, armN: r, reachK: lerp(p.reachK, 1.228, u), pointN: p.pointN * (1 - u) }
    : { ...p, ...greet, armF: r, reachKF: lerp(p.reachKF ?? 1, 1.265, u), pointF: (p.pointF ?? 0) * (1 - u) };
}

/**
 * Typing: the paws pat the keys in turn, about 7 strokes a second between them (k 0..1 how hard; 0 rests). A paw
 * stays on its key a moment, lifts easily and comes down gathering speed, stopped by the key; it moves to its next key
 * only while it is in the air. The strokes come in bursts with short rests between (both paws on the keys), no two the
 * same height, and the head and the shoulders answer by a hair.
 */
export function typing(p: SqPose, t: number, k = 1, seed = 0): SqPose {
  if (k <= 0) return p;
  // time in stretches of eight strokes; a stretch types them all (one in seven), or rests for one, two or three
  // strokes' length somewhere inside it (0.2 to 0.8 s with both paws down): the strokes' clock eases to a stop there
  // and starts again, and the paws settle on their keys meanwhile
  const RATE = 3.4, L = 8 / RATE, e = 0.12, tt = t + L * hash(seed, 21), cell = Math.floor(tt / L), x = tt - cell * L;
  const rests = (c: number) => { const h = hash(seed, c, 26); return h < 0.15 ? 0 : h < 0.55 ? 1 : h < 0.88 ? 2 : 3; };
  const n = rests(cell), R = n / RATE, r0 = 0.35 + (L - R - e - 0.7) * hash(seed, cell, 24);
  const s0 = clamp((x - r0) / e), s1 = clamp((x - r0 - R) / e), area = (s: number) => s * s * s * (1 - 0.5 * s);
  const rest = n ? s0 * s0 * (3 - 2 * s0) * (1 - s1 * s1 * (3 - 2 * s1)) : 0;
  const c = RATE * (x - (n ? e * area(s0) + clamp(x - r0 - e, 0, R - e) + e * (s1 - area(s1)) : 0));
  const hard = k * (1 - rest) * (0.78 + 0.22 * drift1(t * 0.45, seed + 2));
  /** a seeded number per stroke (a stroke past this stretch's last is the next stretch's first) */
  const per = (cc: number, i: number, salt: number): number => { const m = 8 - rests(cc); return i >= m ? per(cc + 1, i - m, salt) : hash(seed, cc * 16 + i, salt); };
  // one paw `cs` strokes into the stretch: how high it is over its key (0 on it … 1) and where along the keys
  const paw = (cs: number, salt: number): [number, number] => {
    const i = Math.floor(cs), f = cs - i, up = f < 0.2 ? 0 : f < 0.62 ? smootherstep(0.2, 0.62, f) : 1 - Math.pow((f - 0.62) / 0.38, 2.2);
    return [up * (0.7 + 0.6 * per(cell, i, salt + 1)), 5 * (2 * lerp(per(cell, i, salt), per(cell, i + 1, salt), smootherstep(0.25, 0.9, f)) - 1)];
  };
  const [uN, xN] = paw(c, 22), [uF, xF] = paw(c + 0.5, 27), sN = uN * hard, sF = uF * hard;
  const handN = nudge(heldBy(p, true), [k * xN, -8 * sN]), handF = nudge(heldBy(p, false), [k * xF, -8 * sF]);
  // Spread the fingers a little on the way up, close them on the keys.
  const stroke = (s: number) => (a: ArmAngles): ArmAngles => ({ ...a, sh: a.sh + .02 * s, el: bendBy(a.el, .07 * s), curl: lerp(a.curl ?? 0, 1 - .35 * s, clamp(k)) });
  // (an arm the pose gives no reach types with its angles: the forearm comes up at the elbow, the shoulder a hair with
  // it, which lifts the paw about as far as a reaching one, 8 u. Opening the elbow instead took the paw down as it
  // should come up, by 3 u: it tapped upward)
  return {
    ...p, reachN: handN.reach, reachF: handF.reach, armN: eachArm(handN, stroke(sN)), armF: eachArm(handF, stroke(sF)),
    head: p.head + 0.009 * (sN - sF) + 0.006 * hard * drift1(t * 0.8, seed + 6), lean: p.lean + 0.004 * (sF + sN) * 0.5,
  };
}
/** The walk's proportions; a pair is a walk's value and a run's (GAIT.pace: `run` 0 … 1 between them). The haunch is
 * drawn on its heel, so it goes along the body as far as the foot does and rises as far as the heel does: a foot stays
 * down while the body goes `stance` u over it (what the haunch can go and still be the body's rear; a run leans in,
 * which takes the hips forward, so its leg trails further). So the share of a cycle a foot is on the ground is `duty`
 * for short steps and less for longer ones (dutyOf: a 70 u step is in the air a little longer than it is down, and for
 * a moment between two steps neither foot is down, as in a trot; a long step is a bound from one foot to the other);
 * over the last `peel` of that share its heel comes up over the toe (to `pitch` rad). How far ahead of its standing
 * place a foot lands (`ahead` u, and never more than `aheadK` of a step: the leg's reach); the toe the heel turns over
 * (from the sole pivot). A step shows in the air, where the haunch may leave the ground with its foot: how high the heel
 * passes (`clear` u), how far the toes come up before it lands (`toes` rad), and how much the foot is left behind as
 * it leaves, coming through late and fast (`trail` 0 … 1). The body: how far it leans into its pace (`lean` rad) and
 * rocks with each step (`rock`: most upright as it comes down onto a foot, leaning in most off the push), how much
 * higher than it stands it rides (`ride` u: by more than its `bob` and its lean take its base down, so the belly
 * stays over the ground at the lowest of every step), how far it rides up and down (`bob` u each way)
 * and gives along its length (`squash`: shorter as a foot takes its weight, longer off the push). `pace`: the
 * speeds (u/s) between which a walk becomes a run (it leans in, rides higher, bounds, lifts its feet and trails its
 * tail: `run` 0 … 1 below). `cad`: the most steps a second: a faster walk takes longer steps instead (seven steps a
 * second were a shiver under a gliding body), up to `long` u a step (past that the trailing leg cannot follow, and a
 * dash takes quicker steps again). From the front a foot shows a step only by its lift (the pose's stepN /
 * stepF, which the side view does not read from a planted foot): `front` times the heel's, to `frontMax` u. */
const GAIT = {
  stance: [65, 75], duty: 0.56, peel: 0.38, ahead: [32, 42], aheadK: 0.48, toe: 60, pitch: [0.2, 0.34], clear: [23, 35], toes: [0.24, 0.34], trail: [0.2, 1],
  lean: [0.15, 0.4], rock: [0.02, 0.07], ride: [42, 53], bob: [9.5, 13], squash: [0.016, 0.05],
  pace: [200, 480], cad: 4, long: 150, front: 1.5, frontMax: 24,
} as const;
/** a pair of GAIT at `run` (0 a walk … 1 a run) */
const gaitAt = (v: readonly [number, number], run: number) => lerp(v[0], v[1], run);
/** the share of a cycle a foot is on the ground, for steps `h` u long */
const dutyOf = (h: number, run = 0) => clamp(gaitAt(GAIT.stance, run) / (2 * h), 0.08, GAIT.duty);
/** how far ahead of its standing place a foot lands, for steps `h` u long */
const aheadOf = (h: number, run = 0) => Math.min(gaitAt(GAIT.ahead, run), GAIT.aheadK * h);
/** a step's size for a gait `run` of the way from a walk to a run, on steps `h` u long: how far the heel comes up over
 * the toe, how high it passes (short steps lift less), how far the toes come up, how much the foot is left behind */
const stepAir = (run: number, h: number) => ({ pitch: gaitAt(GAIT.pitch, run) * clamp(h / 70, 0.4, 1), clear: gaitAt(GAIT.clear, run) * clamp(h / 70, 0.4, 1), toes: gaitAt(GAIT.toes, run), trail: gaitAt(GAIT.trail, run) });
/** a heel's lift as the front view shows it (the pose's stepN / stepF) */
const frontStep = (heelY: number) => GAIT.front * softLimit(-heelY, GAIT.frontMax / GAIT.front, 0.5);
/** where a heel is, from where it lies flat, when the foot has turned f rad over its toe */
const peelAt = (f: number): Pt => [GAIT.toe * (1 - Math.cos(f)), -GAIT.toe * Math.sin(f)];
/**
 * One step of one foot, as a plant under a body that has gone `X` along its way (rig units) and the foot's pitch: the
 * foot stood at `s0` along the way and lands at `s1`. `peel` 0 … 1 is its heel coming up over the toe, which stays;
 * `u` 0 … 1 its way through the air (0 still on its toe, 1 landed, flat), `air` its size there (stepAir). A `first`
 * step leaves from standing flat, so `u` is the whole of it: the heel comes up over the toe through its first third
 * (the toe stays where it stands), and the foot leaves from there. In the air the heel comes up as the foot leaves,
 * the toes hanging a moment (longer in a run, where the foot is left behind, sole to the back, and comes through late
 * and fast); it passes high, the toes come up as it reaches, and it lands flat. The foot has no speed
 * along the ground when it leaves or when it lands (it stops on its place late and quickly, so it is never far ahead
 * of where it lands: a long, early stop took it past the leg's reach), and its toe never goes under the ground.
 */
function footStep(X: number, s0: number, s1: number, peel: number, u: number, first: boolean, air: { pitch: number; clear: number; toes: number; trail: number }): [Pt, number] {
  const clear = air.clear;
  if (first) {
    if (u <= 0) return [[s0 - X, 0], 0];
    if (u >= 1) return [[s1 - X, 0], 0];
    // (a low step at first: the foot leaves from under the hip, where the leg has little room to fold, and lifts as
    // it gets ahead)
    const f1 = 0.55 * air.pitch * smootherstep(0, 0.34, u), d1 = peelAt(f1), v = clamp((u - 0.24) / 0.76);
    const up = clear * (0.33 + 0.5 * smootherstep(0.35, 0.75, v)) * Math.sin(Math.PI * v) ** 2;
    return [[lerp(s0 + d1[0], s1, smootherstep(0, 1, v)) - X, d1[1] * (1 - smootherstep(0.34, 0.82, u)) - up], f1 * (1 - smootherstep(0.22, 0.7, u)) - air.toes * bump((u - 0.45) / 0.55)];
  }
  const f0 = air.pitch * smootherstep(0, 1, peel), d0 = peelAt(f0);
  if (u <= 0) return [[s0 + d0[0] - X, d0[1]], f0];
  if (u >= 1) return [[s1 - X, 0], 0];
  // (the toes hang as the foot leaves, by as much as the heel's height leaves them room over the ground, and come up
  // as it reaches; it lands flat)
  // (highest behind, as it leaves; lower as it passes under the hip, where the other foot has the body at its lowest)
  const up = clear * smootherstep(0, 0.17, u) * (1 - 0.35 * smootherstep(0.2, 0.55, u)) * (1 - smootherstep(0.6, 1, u));
  // (a foot left behind already has its toes down from the peel: it hangs them little further, or they would dip under the ground)
  const f = f0 * (1 - smootherstep(0.12, lerp(0.5, 0.68, air.trail), u)) + 0.011 * (1 - 0.7 * air.trail) * clear * bump(u / 0.55) - air.toes * bump((u - 0.42) / 0.58);
  return [[lerp(s0 + d0[0], s1, cruise(u, lerp(0.1, 0.46, air.trail), 0.07)[0]) - X, d0[1] * (1 - smootherstep(0, 0.6, u)) - up], f];
}
/**
 * The walking body at `c` cycles (the near foot lands on whole numbers, the far one half a cycle later), without its
 * feet: `w` how far it is into the walking posture (0 standing … 1), `m` how much of the cycle's swing it has (0 … 1)
 * and `q` how much of that its quick parts keep, `duty` the share of a cycle a foot is on the ground, `run` how far
 * the gait is from a walk (0) to a run (1). The whole body works with the legs: it leans into its pace and rides
 * higher than it stands (GAIT's ride, which goes in and out with the posture, as the bob does: slowing to a stop it
 * never dips under standing height); once a step it comes down onto the foot that lands, shorter and more upright as
 * that foot takes its weight (lowest a moment after the landing while a foot is always down, and in the middle of a
 * foot's time on the ground when neither is down between two steps), and goes up off it, leaning in and longer off
 * the push (GAIT's rock, bob and squash); the arms pump against the legs, the elbow closing as the arm comes forward
 * (a run holds them bent at the chest, a runner's, where a reach out level with the chest read as a sitting pose
 * carried along); the head rides the lean with its nose up, level in a run, and nods a beat after each landing; the
 * ears lie back with the pace and flop a beat behind the body; in a run the tail leans in with the body, long, its
 * plume bent back (laid back from the root it stood off the back, a wedge of sky between them, and read as a sack
 * hung on the rump), its root answering the hips and its plume a beat after the root; the two sides are not twins.
 */
function walkBody(c: number, w: number, m: number, q = 1, duty: number = GAIT.duty, run = 0): SqPose {
  // (`at`: how far into a cycle the hips are lowest, as an angle of the bob)
  const A = TAU * c, s = POSE.stand, mq = m * q, sw = m * Math.sqrt(q), at = lerp(0.63, TAU * duty, clamp((0.5 - duty) / 0.1)), G = (v: readonly [number, number]) => gaitAt(v, run);
  const arm = (a: ArmAngles, sh: number, el: number, swing: number, lag: number): ArmAngles =>
    ({ sh: lerp(a.sh, sh, w) - swing * sw * Math.cos(A - lag), el: lerp(a.el, el, w) + 0.35 * swing * sw * Math.cos(A - lag - 0.4) });
  return {
    ...s,
    gait: w,
    // (head-on: the weight rolls over the foot that stands, the hips with it, and the head stays level)
    tilt: (0.066 - 0.022 * run) * m * Math.sin(A - 0.3),
    lean: G(GAIT.lean) * w + G(GAIT.rock) * mq * Math.cos(2 * A - at - 2.5),
    lift: s.lift + w * (G(GAIT.ride) - G(GAIT.bob) * m * Math.pow(q, 1.5) * Math.cos(2 * A - at) - 0.5 * mq * Math.cos(A - 0.3)),
    sy: 1 - G(GAIT.squash) * mq * Math.cos(2 * A - at - 0.55),
    armN: arm(s.armN, -.13 - .43 * run, 1.22 + .42 * run, .55 + .16 * run, .39),
    armF: arm(s.armF, -.12 - .38 * run, 1.3 + .38 * run, -.5 - .19 * run, .49),
    head: -(0.03 + 0.25 * run) * w + (0.014 + 0.026 * run) * mq * Math.cos(2 * A - at - 1.1) + 0.008 * m * Math.cos(A - 1.3),
    ears: -(0.12 + 0.3 * run) * w + (0.07 + 0.11 * run) * mq * Math.cos(2 * A - at - 1.3),
    tail: (0.2 * run - 0.03) * w + 0.045 * m * Math.cos(A - 0.9) + (0.012 + 0.03 * run) * mq * Math.cos(2 * A - at - 1.2),
    tailBend: -(0.06 + 0.26 * run) * w + 0.085 * m * Math.cos(A - 1.9) + (0.04 + 0.07 * run) * mq * Math.cos(2 * A - at - 2.2),
    tailTip: -(0.03 + 0.12 * run) * w + 0.12 * m * Math.cos(A - 2.8) + (0.06 + 0.06 * run) * mq * Math.cos(2 * A - at - 3.3),
    // (a run's tail is long behind it)
    tailCurl: s.tailCurl * (1 + 0.07 * run * w),
  };
}
/**
 * Walking at `phase` cycles (a step per half cycle; the near foot lands on whole numbers): a full pose for any phase.
 * Each foot stays where it landed while the body passes over it, for a body that advances 140 u (times the
 * squirrel's scale) per cycle, which is walkTo()'s default stride; its heel comes up over the toe, it swings through
 * and lands flat. The hips sink after each landing and rise as the other foot passes, the arms swing against the legs,
 * the head and the tail answer late. `k` blends from standing (0) to the walk (1).
 */
export function walk(phase: number, k = 1): SqPose {
  const h = 70, a = aheadOf(h), duty = dutyOf(h), peel = GAIT.peel * duty, air = stepAir(0, h);
  const foot = (c: number) => { const i = Math.floor(c), fr = c - i; return footStep(2 * h * c, 2 * h * i + a, 2 * h * (i + 1) + a, clamp((fr - duty + peel) / peel), clamp((fr - duty) / (1 - duty)), false, air); };
  const [pn, fn] = foot(phase), [pf, ff] = foot(phase - 0.5);
  return mixPose(POSE.stand, { ...walkBody(phase, 1, 1, 1, duty), plantN: pn, plantF: pf, footN: fn, footF: ff, stepN: frontStep(pn[1]), stepF: frontStep(pf[1]) }, k);
}
/** Lay out a flight once. Positive rises ascend, zero crosses a
 * landing. Each top is its centre at floor height. Leave level
 * ground before the first and beyond the last. */
export function stairs(rises: readonly number[], run = 116) {
  if (!rises.length || !(run > 0 && Number.isFinite(run)) || !rises.every(Number.isFinite))
    throw Error('Use finite rises and a positive run');
  const n = rises.length + Number(rises[rises.length - 1]! < 0);
  const marks: Pt[] = [], tops: Pt[] = [];
  let y = 0;
  for (let i = 0; i <= n; i++) {
    if (i) y -= rises[i - 1] ?? 0;
    // A standing toe needs a little extra space before the
    // first riser. On a descent, give the tail one more step.
    marks.push([i * run - (!i && rises[0]! > 0 ? 20 : 0), y]);
    tops.push([i * run + 36, y]);
  }
  return { marks, tops, run };
}

/** Climb between stance marks in profile. Use drawing units (520 tall)
 * before facing and scaling, X forward and Y down. The first foot goes
 * alone, the last catches up. Phase counts touchdowns from zero. */
export function climb(t: number, start: number, end: number, marks: readonly Pt[]) {
  const n = marks.length;
  if (n < 2 || !(end > start) || !Number.isFinite(t + start + end))
    throw Error('Give a timed climb with two or more marks');
  const phase = n * clamp((t - start) / (end - start));
  const i = Math.min(n - 1, Math.floor(phase)), u = phase - i;
  const a = marks[Math.max(0, i - 1)]!, b = marks[i]!, c = marks[Math.min(n - 1, i + 1)]!;
  if (!Number.isFinite(a[0] + a[1] + b[0] + b[1] + c[0] + c[1]) ||
      (i && a[0] >= b[0]) || (i < n - 1 && c[0] <= b[0]))
    throw Error('Set finite marks in ascending X before mirroring');

  // A quadratic spline carries the weight across the planted foot,
  // with a shared tangent at each landing and no speed at the ends.
  const body = (axis: 0 | 1) =>
    b[axis] + .5 * ((a[axis] - b[axis]) * (1 - u) ** 2 + (c[axis] - b[axis]) * u * u);
  const x = body(0), y = body(1);
  const k = smootherstep(0, .84, phase) * smootherstep(0, .58, n - phase);
  const p = walkBody((phase + 1) / 2, k, k, 1, dutyOf(70));

  // Lift before advancing. Where the middle tread stands higher
  // than the line from takeoff to landing, make room for the toe.
  const w = smootherstep(0, 1, u), air = smootherstep(0, .29, u) * smootherstep(0, .26, 1 - u);
  const crown = clamp(.5 * (a[1] + c[1]) - b[1], -14, 16);
  const arc = 28 + .85 * crown * smootherstep(0, .94, phase) * smootherstep(0, .94, n - phase);
  const moving: Pt = [lerp(a[0], c[0], w) - x, lerp(a[1], c[1], w) - y - arc * air];
  const planted: Pt = [b[0] - x, b[1] - y];
  const pitch = -.16 * Math.sin(Math.PI * u * 1.4) * air;
  // Transfer the contact shadow only while the foot is out of range.
  const floor = lerp(a[1], c[1], smootherstep(.27, .73, u)) - y;

  // Carry the plume over the preceding risers on the way down.
  let drop = 0;
  for (let j = Math.max(0, i - 3); j <= i; j++) {
    const age = phase - j;
    drop = Math.max(drop, (y - marks[j]![1]) * smootherstep(0, 1, age) * smootherstep(0, 1, 4 - age));
  }
  const down = smootherstep(0, 24, drop);
  const pose: SqPose = {
    ...p, lean: p.lean * .72,
    lift: 16 + k * (36 - 3 * Math.cos(TAU * u - .35) - 4 * smootherstep(0, 1, 2 - phase)),
    tailLift: down * 39, tail: p.tail + .17 * down,
    plantN: i % 2 ? planted : moving, plantF: i % 2 ? moving : planted,
    footN: i % 2 ? 0 : pitch, footF: i % 2 ? pitch : 0,
    treads: i % 2 ? [planted[1], floor] : [floor, planted[1]],
  };
  return { x, y, pose, phase, index: i };
}

/** the height (u) a body under standing height presses over: what its squash takes the shoulders down by */
const BODY_TOP = 220;
/** A hop's times and sizes: the take-off speed of its arc, the crouch before it (depth `c`, `pre` s long: down, held
 * `hold` s, and the last `tp` of them the push), the give after it (depth `g`, `tl` s down, `tr` s back up) and how
 * long after the landing the loose parts take to come home (`post`). */
function hopPlan(height: number, dur: number) {
  const v0 = (4 * height) / dur, hk = clamp(height / 40, 0, 1.6);
  const c = clamp(height / 6, 1.2, 14), tp = (2.4 * c) / v0, g = clamp(0.2 * height, 1.5, 16), tl = (2.4 * g) / v0, tr = 0.4;
  const hold = 0.03 + 0.03 * Math.min(hk, 1);
  return { height, dur, v0, hk, c, tp, hold, pre: 0.15 + 0.04 * hk + hold + tp, g, tl, tr, post: tl + tr + 0.16 };
}
/** The body's height over standing (u, + up) T s after take-off, smooth in value and in speed all the way: down
 * into the crouch, pushed off to the arc's own take-off speed, the arc (gravity's: it hangs at the top), caught by
 * the legs past standing, and back up once. */
function hopY(T: number, H: ReturnType<typeof hopPlan>): number {
  if (T <= -H.pre || T >= H.dur + H.tl + H.tr) return 0;
  // (down, and still sinking a little while it holds: a crouch that is seen, never a stop)
  if (T < -H.tp) return -H.c * (0.86 * smootherstep(-H.pre, -H.tp - H.hold, T) + 0.14 * smootherstep(-H.pre, -H.tp, T));
  if (T < 0) { const s = (T + H.tp) / H.tp, s2 = s * s, s3 = s2 * s; return -H.c * (2 * s3 - 3 * s2 + 1) + H.v0 * H.tp * (s3 - s2); }
  if (T < H.dur) { const u = T / H.dur; return 4 * H.height * u * (1 - u); }
  if (T < H.dur + H.tl) { const s = (T - H.dur) / H.tl, s2 = s * s, s3 = s2 * s; return -H.v0 * H.tl * (s3 - 2 * s2 + s) - H.g * (3 * s2 - 2 * s3); }
  return -H.g * (1 - lead((T - H.dur - H.tl) / H.tr, 1.4));
}
/**
 * A hop of joy: a jump with weight. The body is in the air from t0 to t0 + dur and `height` u up at the top, half-way
 * through, whatever else is tuned here. Before it, a crouch that is seen (0.3 s before t0 for the defaults, 18 frames:
 * down in about 0.2 s, held three or four frames still sinking a hair, then the push, three frames): the body goes
 * down over its legs by a sixth of the height (its seat by 2 u of that at most, since its base is on the ground
 * already, and the rest as the body's own squash: the shoulders and the head come down, the rump and the belly do not
 * go through the floor) and gathers, squashed, leaning in, the hips back, the arms swung back, the head and the ears a
 * moment behind, the tail pressed, on feet that stay where they stand; with it the head goes down by about 0.7 of the
 * height at 40 to 54 u, and by half of it in a high hop (85 u) and in a small one (20 u, which gathers little). The
 * push stretches the body (the stretch goes with the speed: none at the top; a small hop stretches little), the legs
 * long under it, so the feet leave the ground after the body does, toes down but never through the ground; the arc
 * is gravity's; in the air the legs tuck and reach for the ground, the arms go up and float. The landing gives: the
 * legs catch the body past standing (a fifth of the height, taken as the crouch is), it squashes and comes back up
 * once, softly (0.46 s after t0 + dur). The ears trail the rise and float on the fall; the tail and its plume are
 * dragged back by the rise, come forward only a little on the fall (never over the head) and are long with the speed;
 * the landing presses the tail short and wide and swings it back a moment after the body, and it comes home last
 * (0.16 s more). Every part moves without a jump in place or in speed.
 */
export function hop(p: SqPose, t: number, t0: number, height = 40, dur = 0.5): SqPose {
  if (!(height > 0) || !(dur > 0)) return p;
  const H = hopPlan(height, dur), T = t - t0;
  if (T <= -H.pre || T >= dur + H.post) return p;
  const Y = hopY(T, H), hk = H.hk, hs = Math.pow(Math.min(hk, 1.25), 0.7), ss = smootherstep;
  // the gathered pose: in through the crouch, let go through the push and the first frames of the air. Its size goes
  // with the hop's: under 40 u it falls off as the square of the height (a hop of 20 gathers a quarter of what one of
  // 40 does, so the head goes down by under a third of its rise there, as it does in a high hop: a small hop that
  // gathered as much as half its rise read as a duck before a twitch)
  const small = hk < 1 ? (hk * hk) / hs : 1, Q = small * ss(-H.pre, -H.tp - H.hold, T) * (1 - ss(-H.tp - 0.01, 0.07, T));
  // (the head and the ears go down after the hips and come up after them)
  const Qh = small * ss(-H.pre + 0.04, -H.tp - 0.3 * H.hold, T) * (1 - ss(-H.tp + 0.01, 0.1, T));
  // the stretch goes with the speed: on through the push, none at the top, some of it back for the fall, gone on landing
  const E = ss(-H.tp, 0.03, T) * (1 - ss(0.04, 0.45 * dur, T)) + 0.6 * ss(0.58 * dur, 0.9 * dur, T) * (1 - ss(dur - 0.03, dur + 0.6 * H.tl, T));
  // the landing's squash at T: on as the legs catch the body, back out with its rise (fast, then a long soft end)
  const G = (x: number) => ss(dur - 0.015, dur + H.tl, x) * (1 - lead((x - dur - H.tl) / H.tr, 1.4));
  // the arms: thrown up through the push a moment after the body, floating at the top, down with the landing
  const up = ss(-H.tp + 0.02, 0.15, T) * (1 - 0.5 * ss(0.3 * dur, 0.62 * dur, T)) * (1 - ss(dur - 0.05, dur + 0.12, T));
  // what trails: a loose part is where the body was `lag` s ago (−1 rising at take-off speed … +1 falling at it), so
  // it hangs back on the way up, floats on the way down, and comes down after the landing, through the give, once
  const trail = (lag: number) => (hopY(T - lag, H) - Y) / (H.v0 * lag);
  // (the tail is dragged back and down by the rise, all of it; floating on the fall it comes forward only a little,
  // since forward is over the head: thrown that way as far as it trails the rise, its plume was a hood over the face
  // through the landing. What the fall and the landing do to it shows in its length instead, below)
  const tailTrail = (lag: number) => { const x = trail(lag); return x > 0 ? softLimit(x, 0.3, 0) : x; };
  // the body under standing height: the legs fold, and the body's base is already on the ground, so the seat goes
  // down by 2 u at most and the rest of the way is the body's own squash (BODY_TOP: the height it presses over), which
  // takes the shoulders and the head down as far as a sunk seat did, without the rump and the belly going through the floor
  const Yr = Y < 0 ? -softLimit(-Y, 2, 0.5) : Y, press = (Yr - Y) / BODY_TOP;
  // the feet: on the ground through the crouch and the give; in the air the legs stay long a moment, tuck toward the
  // top and reach down again, so the feet leave after the body and meet the ground a hair before it would
  const tuck = ss(0.1 * dur, 0.45 * dur, T) * (1 - ss(0.55 * dur, 0.9 * dur, T)), reach = ss(0.72 * dur, 0.95 * dur, T);
  const ext = T < 0 || T > dur ? 0 : 8 * hs * (1 - ss(0.1 * dur, 0.38 * dur, T)) - Math.min(20, 0.32 * height) * tuck + 5 * hs * reach;
  const over = Y - ext, footUp = T > 0 && T < dur && over > 0 ? (over * over) / (over + 3) : 0;
  // (toes down as the feet leave, never through the ground; up for the landing, flat on it)
  // (the toe is 75 u from the heel: turned down by no more than the heel's height over 80, it stays over the ground)
  const pitch = softLimit(footUp / 80, 0.4 * ss(0, 0.06, T) * (1 - ss(0.2 * dur, 0.5 * dur, T)), 0.5) - 0.16 * ss(0.6 * dur, 0.9 * dur, T) * (1 - ss(dur - 0.01, dur + 0.05, T));
  const baseN = p.plantN ?? heelOff(p, true), baseF = p.plantF ?? heelOff(p, false), fx = 8 * hs * tuck, step = footUp - Yr;
  // (the arms swing from the shoulder: back in the crouch, up with the push; the elbow only opens a little in the air)
  const Gd = G(T - 0.035), arm = (a: ArmAngles): ArmAngles => ({ ...a, sh: a.sh + hs * (-0.28 * Q + 0.26 * up - 0.1 * Gd), el: bendBy(a.el, hs * (.08 * up + .08 * Gd)) });
  return {
    ...p,
    dy: p.dy - Yr, dx: p.dx - 5 * hs * Q,
    // (a small hop stretches as little as it gathers: stretched as a full one is, its head was highest a tenth of a
    // second after take-off, well before the top)
    sy: p.sy * (1 - 0.08 * hs * Q + 0.07 * hs * small * E - 0.1 * hs * G(T)) * (1 - press),
    lean: p.lean + hs * (0.07 * Q - 0.04 * small * E + 0.05 * G(T)),
    head: p.head + hs * (0.06 * Qh - 0.07 * ss(-H.tp + 0.03, 0.08, T) * (1 - ss(0.25 * dur, 0.6 * dur, T)) + 0.08 * G(T - 0.05)),
    armN: eachArm(heldBy(p, true), arm), armF: eachArm(heldBy(p, false), arm),
    plantN: [baseN[0] + fx, baseN[1] - footUp], plantF: [baseF[0] + fx, baseF[1] - footUp],
    stepN: p.stepN + step, stepF: p.stepF + step, footN: p.footN + pitch, footF: p.footF + pitch,
    ears: p.ears - 0.34 * hs * Qh + 0.52 * hk * trail(0.07),
    tail: p.tail - 0.06 * hs * Q + 0.14 * hk * tailTrail(0.07) - 0.05 * hs * G(T - 0.03),
    tailBend: (p.tailBend ?? 0) + 0.07 * hs * Q + 0.34 * hk * tailTrail(0.13) - 0.08 * hs * G(T - 0.08),
    tailTip: (p.tailTip ?? 0) + 0.05 * hs * Q + 0.4 * hk * tailTrail(0.2) - 0.12 * hs * G(T - 0.14),
    // (the tail is long with the speed, as the body is, and the landing presses it short and wide a moment after the body)
    tailCurl: p.tailCurl * (1 + 0.05 * hs * small * E - 0.1 * hs * G(T - 0.045)),
  };
}
/** A walk's way along its line, `x` of the way through its time (0 … 1): how far it has gone (0 … 1) and its speed
 * (ways per time). It gets going over `ra` of the time, keeps a steady pace, and slows over `rd`. */
function cruise(x: number, ra: number, rd: number): [number, number] {
  if (x <= 0) return [0, 0];
  if (x >= 1) return [1, 0];
  const v = 1 / (1 - (ra + rd) / 2);
  if (x < ra) { const s = x / ra; return [v * ra * s * s * s * (1 - 0.5 * s), v * s * s * (3 - 2 * s)]; }
  if (x > 1 - rd) { const s = (1 - x) / rd; return [1 - v * rd * s * s * s * (1 - 0.5 * s), v * s * s * (3 - 2 * s)]; }
  return [v * (x - ra / 2), v];
}
/** when cruise() has gone `y` of the way (0 … 1 of its time) */
function cruiseAt(y: number, ra: number, rd: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 26; i++) { const x = (lo + hi) / 2; if (cruise(x, ra, rd)[0] < y) lo = x; else hi = x; }
  return (lo + hi) / 2;
}
/**
 * A walk between two points: where the character is at t (`x`, exactly x0 up to t0 and x1 from t1; on arriving it
 * goes up to 12 u, times the scale, past x1 and comes back to it by t1, see below), which way it
 * faces, how far it has gone (`k` 0 … 1) and its pose (exactly POSE.stand up to t0 and from t1). The way is cut into
 * whole steps of about half a `stride` (rig units; the squirrel's `scale` turns x into them), and every foot stays
 * where it landed while the body passes over it. It gets going over the first quarter of the time (at most 0.5 s),
 * the first foot leaving as the body starts and the body leaning in ahead of its pace; keeps a steady pace; slows over
 * the last 35% (at most 0.7 s), where the steps slow with it and the body comes upright. The last foot comes up beside
 * the other and rests about a fifth of a second before t1; the body carries on over its stopped feet (a little
 * forward, which is in `x` with the feet as far back in the pose, so what follows the walker by `x` goes with its
 * body and a walk seen from the front does not slide sideways; and down, as a squash over a base that stays on the
 * ground, leaning in) and settles back more slowly than it went, the head nodding, the plume and the ears swinging
 * forward past their rest once behind it, all of it over by t1 (the last 0.42 s). A quick walk does not take quicker
 * steps than four a second: it takes longer ones, and with its pace (GAIT.pace) turns into a run, which leans in far
 * (0.4 rad, the head kept level over it), rides high over its feet, lifts them higher, tucks its arms and pumps
 * them, carries its tail in with it, the plume bent back, and is off the ground between two steps. Choose 'walk'
 * to keep a foot planted through a brisk passage or a delicate carry.
 */
export function walkTo(t: number, t0: number, t1: number, x0: number, x1: number, scale = 1, stride = 140, gait: 'auto'|'walk' = 'auto'): { x: number; face: 1 | -1; k: number; pose: SqPose } {
  const face: 1 | -1 = x1 >= x0 ? 1 : -1, T = t1 - t0, D = Math.abs(x1 - x0) / Math.max(1e-6, Math.abs(scale));
  if (!(t > t0)) return { x: x0, face, k: 0, pose: POSE.stand };
  if (!(t < t1)) return { x: x1, face, k: 1, pose: POSE.stand };
  const ra = Math.min(0.25, 0.5 / T), rd = Math.min(0.35, 0.7 / T), vc = 1 / (1 - (ra + rd) / 2);
  const at = (time: number) => cruise((time - t0) / T, ra, rd), [k, v] = at(t), X = k * D;
  if (D < 0.5) return { x: lerp(x0, x1, k), face, k, pose: POSE.stand };
  // whole steps of about half a stride; fewer and longer ones (to GAIT.long) where those would come faster than
  // GAIT.cad a second
  const pace = (vc * D) / T, planted = gait === 'walk', run = planted ? 0 : smootherstep(GAIT.pace[0], GAIT.pace[1], pace);
  const requested = Math.round(D / Math.max(1, stride / 2));
  const cadence = Math.max(Math.round(GAIT.cad * D / pace), Math.ceil(D / GAIT.long - 1e-6));
  // Without a flight phase, add steps instead of stretching the shin.
  const n = Math.max(planted ? Math.ceil(D / 103) : 1, Math.min(requested, cadence));
  const h = D / n, a = aheadOf(h, run);
  // Hold each ground mark until the other foot lands. The flat
  // heel matters from the front, where there is no toe roll to
  // hide a rising heel. Keep the toe action during the swing.
  const duty = Math.max(planted ? .529 : 0, dutyOf(h, run));
  const air = 2 * h * (1 - duty), pl = 2 * h * GAIT.peel * duty, clear = stepAir(run, h);
  if (planted) clear.pitch = 0;
  // the closing step is timed, not paced: it leaves when its time on the ground is up, or as the last pacing foot
  // has landed if that comes first, and rests before t1, after that foot has landed
  const Xn = n * h - a + 0.03 * h, Xc = Math.min(Xn, (n - 1) * h - a + 2 * h * duty), tl = t0 + T * cruiseAt(Xc / D, ra, rd);
  const tc = Math.min(t1, Math.max(t1 - 0.22, t0 + T * cruiseAt(Xn / D, ra, rd) + 0.07));
  const foot = (odd: boolean): [Pt, number] => {
    if (((n + 1) % 2 === 1) === odd && X >= Xc - pl) return footStep(X, (n - 1) * h, D, clamp((X - (Xc - pl)) / pl), clamp((t - tl) / (tc - tl)), false, clear);
    // (the latest of this foot's steps whose heel has begun to come up)
    let j = Math.min(Math.floor((X + a + air + pl) / h), n);
    if ((j % 2 === 1) !== odd) j--;
    if (j < 1) return [[-X, 0], 0];
    const lx = Math.max(0, j * h - a - air), u = clamp((X - lx) / (j * h - a - lx));
    return footStep(X, Math.max(0, j - 2) * h, j * h, clamp((X - (lx - pl)) / pl), u, j === 1, clear);
  };
  const [pn, fn] = foot(true), [pf, ff] = foot(false);
  // the posture in over the start (ahead of the pace: the body leans in, then goes) and out as it slows, upright
  // before the last foot is down; the cycle's swing with the pace; the quick parts by the steps a second at pace
  const end = Math.min(0.42, 0.45 * T);
  const w = smootherstep(t0, t0 + Math.min(0.26, 0.35 * T), t) * (1 - smootherstep(t1 - Math.min(0.5, 0.55 * T), t1 - 0.45 * end, t)), m = v / vc;
  const q = clamp((4.6 * h) / pace, 0.5, 1);
  const b = walkBody(((X + a) / h - 1) / 2, w, m, q, duty, run), late = (lag: number) => at(t - lag)[1] / vc;
  // the arrival, all of it over by t1: the body carries on over its stopped feet (forward, down onto both legs,
  // leaning in a little) and settles back; the head nods behind it; the plume and the ears, which trailed the pace,
  // swing forward past their rest once
  // (each part's swing: up over the first 0.45 of its time, which is `from` of the arrival's, and back, more slowly, by t1)
  const arrive = (from: number) => { const x = (t - (t1 - from * end)) / (from * end); return smootherstep(0, 0.45, x) * (1 - smootherstep(0.45, 1, x)); };
  const out = 1 - smootherstep(t1 - 0.8 * end, t1 - 0.2 * end, t);
  const size = clamp(pace / 300, 0.3, 1) * clamp(T / 0.8, 0.3, 1);
  // (the way the body carries on is in `x`, with the feet as far back under it: the picture from the side is the same
  // as a shift of the pose would give, and from the front, where the way is toward us, nothing slides sideways)
  const carry = 12 * size * arrive(1);
  return {
    x: lerp(x0, x1, k) + face * carry * Math.abs(scale), face, k,
    pose: {
      ...b, plantN: [pn[0] - carry, pn[1]], plantF: [pf[0] - carry, pf[1]], footN: fn, footF: ff, stepN: frontStep(pn[1]), stepF: frontStep(pf[1]),
      lift: b.lift - 2 * size * arrive(0.95),
      lean: b.lean + 0.07 * size * arrive(1),
      sy: b.sy * (1 - 0.045 * size * arrive(0.95)),
      armN: { ...b.armN, sh: b.armN.sh + 0.16 * size * arrive(0.9) }, armF: { ...b.armF, sh: b.armF.sh + 0.12 * size * arrive(0.86) },
      head: b.head + 0.07 * size * arrive(0.85),
      ears: b.ears - 0.14 * late(0.08) * out + 0.26 * size * arrive(0.8),
      tail: b.tail - 0.04 * late(0.06) * out + 0.06 * size * arrive(0.85),
      tailBend: (b.tailBend ?? 0) - 0.09 * late(0.15) * out + 0.1 * size * arrive(0.78),
      tailTip: (b.tailTip ?? 0) - 0.13 * late(0.24) * out + 0.16 * size * arrive(0.7),
    },
  };
}

// ------------------------------------------------------------------------------------------------------------
// The rig's skeleton (rig units, facing right, y down)
// ------------------------------------------------------------------------------------------------------------
const SK = {
  // on the body (origin: the seat point, the bottom of the pelvis)
  neck: [30, -204] as Pt, neckBack: [44, -208] as Pt,
  shoulderN: [46, -176] as Pt, shoulderF: [22, -184] as Pt, shoulderBack: [78, -166] as Pt, shoulderBackF: [40, -176] as Pt,
  hipN: [-4, -58] as Pt, hipF: [-16, -62] as Pt,
  tailBase: [-72, -4] as Pt, tailBaseBack: [-88, -24] as Pt,
  upper: 64, fore: 58, paw: 20,
  // arm radii for the shoulder, elbow and wrist
  rSh: 26, rEl: 26, rWr: 18,
  // on the head (origin: the neck), profile
  head: [4, -94] as Pt, eye: [52, -94] as Pt, nose: [114, -54] as Pt, mouth: [102, -30] as Pt, lip: [110, -42] as Pt,
  earN: [-34, -159] as Pt, earF: [24, -157] as Pt,
  // on the haunch: the heel
  heel: [16, 58] as Pt,
};
/** The body from the front (reference 01; origin the seat point, the N side +x): shoulders, hips, feet, the tail's root
 * behind the far haunch. */
const SKF = {
  neck: [0, -206] as Pt,
  shoulderN: [46, -170] as Pt, shoulderF: [-46, -170] as Pt,
  /** how far out a posed arm's shoulder sits from a resting one's (the shoulder's outer corner) */
  shoulderOut: 16,
  hipN: [78, -46] as Pt, hipF: [-78, -46] as Pt,
  footN: [79, BASE_POSE.lift] as Pt, footF: [-79, BASE_POSE.lift] as Pt,
  tailBase: [-47, 2] as Pt,
};
/** between two angles the short way round */
const lerpAng = (a: number, b: number, k: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
/** The same between two that both change on the way. Where they come to point opposite ways, either way round is as
 * short: it keeps to the nearer end and goes over in the middle, so passing that point turns nothing round at once. */
const passAng = (a: number, b: number, k: number) => {
  const d = lerpAng(0, b - a, 1), far = smootherstep(2.6, 3.1, Math.abs(d));
  return a + lerp(d * k, far && Math.atan2(k * Math.sin(d), 1 - k + k * Math.cos(d)), far);
};
/** A way to a mark is cut on its circle where no arm goes. The nearer a mark comes to lie there, `d` from the shoulder and
 * `off` past the cut (0 … 2π), the more of the arm goes the other way round: half of it where it lies right across, so a
 * mark that comes past takes the arm over bit by bit. + when the other way is a turn further. */
const eitherWay = (off: number, d: number) => {
  const by = Math.min(off, TAU - off);
  return (off < Math.PI ? .5 : -.5) * (1 - smootherstep(0, 10 + .25 * d, d * Math.sin(Math.min(by, Math.PI / 2)))) * (1 - smootherstep(.6, 1.6, by));
};
/** From the front, how much a paw can hang from a forearm at angle a2: none with the forearm straight up, all of it
 * from about 34° off the vertical. (Up is where hanging toward the ground switches sides, so a paw fading into the
 * forearm's line there never flips from one side to the other as the forearm passes it.) */
const hangRoom = (a2: number) => smootherstep(0, 1.51, Math.abs(lerpAng(0, a2 + Math.PI / 2, 1)));
/**
 * From the front, an arm between two placements of it (elbow, wrist) at t (0 → p0, 1 → p1): the upper arm turns and
 * changes length, the forearm bends at the elbow and changes length, so the forearm never shrinks to a point between
 * two opposed ones (lerping the joints' positions did, and its direction then spun). Angles from hanging down, + to the
 * arm's own side (m mirrors the −x arm), each cut on its circle where no arm goes, so it never wraps mid-blend: the
 * upper arm over the head to the other side (−2.36), the bend at a complete fold. When the forearm
 * changes sides it swings toward the lens and opens out with the elbow. Passing straight back across the
 * shoulder made a raised paw turn inside out. `u1` replaces p1's upper arm (a
 * reach's, taken through its target's direction). `side`: an arm in profile, cut into the torso, which turns in the
 * picture plane and never toward the lens. `cut`: the direction no arm takes, where its circle is cut to be blended.
 * `round`: how much of it goes the other way round, eitherWay().
 */
function armBetween(sh: Pt, p0: [Pt, Pt], p1: [Pt, Pt], t: number, m: number, u1?: number, bend?: number, side = false, cut = side ? -.65 : -2.36, round = 0): [Pt, Pt] {
  const ang = (p: Pt, q: Pt) => Math.atan2(m * (q[0] - p[0]), q[1] - p[1]);
  const from = (x: number, lo: number) => lo + ((((x - lo) % TAU) + TAU) % TAU);
  const len = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const ua = from(ang(sh, p0[0]), cut), ub = u1 ?? from(ang(sh, p1[0]), cut);
  const ba = from(ang(p0[0], p0[1]) - ua, -Math.PI), bb = bend ?? from(ang(p1[0], p1[1]) - ub, -Math.PI);
  const l1 = lerp(len(sh, p0[0]), len(sh, p1[0]), t), l2 = lerp(len(p0[0], p0[1]), len(p1[0], p1[1]), t);
  type Way = [upper: number, bend: number, curl: number, lift: number];
  const way = (ub: number, ba: number): Way => {
    const curl = side ? 0 : smootherstep(1, 2.6, Math.abs(ua + ba - ub - bb)) * Math.sin(Math.PI * t) ** 2, lift = smootherstep(.65, 2.26, Math.abs(ba - bb)) * curl;
    return [lerp(ua, ub, t) + (u1 === undefined ? .3 : .11) * lift, lerp(ba, bb, t), curl, lift];
  };
  const both = (a: Way, b: Way, k: number): Way => [passAng(a[0], b[0], k), passAng(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
  // (a forearm folded right back opens to one side as well as to the other)
  const fold = .5 * (1 - smootherstep(0, .12, Math.PI - Math.abs(ba)));
  const bent = (ub: number) => fold ? both(way(ub, ba), way(ub, ba - Math.sign(ba) * TAU), fold) : way(ub, ba);
  const [u, bow, curl, lift] = round ? both(bent(ub), bent(ub + Math.sign(round) * TAU), Math.abs(round)) : bent(ub);
  const v = u + bow, upper = l1 * (1 - .18 * lift);
  const e = addP(sh, [m * Math.sin(u) * upper, Math.cos(u) * upper]);
  // When a tucked paw opens toward a target the forearm turns through
  // the picture plane. Show it foreshortened on that arc, keeping a
  // finite length so its direction never flips at the elbow.
  // A forearm already aimed toward us gets less foreshortening.
  const projected = lerp(l2, Math.min(l2, roundedFloor(.46 * l2, 15, 1.8)), curl);
  return [e, addP(e, [m * Math.sin(v) * projected, Math.cos(v) * projected])];
}
/** A bent arm's elbow, from the shoulder: the bones, where the lower one ends, and which side it bends to (−1 … 1, at us
 * between). */
function elbowOf(l1: number, l2: number, [x, y]: Pt, side: number): Pt {
  const d = Math.max(1e-6, Math.hypot(x, y)), along = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), off = side * Math.sqrt(l1 * l1 - along * along);
  return [(along * x - off * y) / d, (along * y + off * x) / d];
}
/**
 * A hand on its way from one mark to another: a and b are the arm on each, k how far it has come, pa and pb how far past
 * the wrist what they have on it is. That point goes the way a pose's target does (mixReach), or round the shoulder where
 * the straight way would pass through it, and the arm comes after it, bent as those two are. On either mark it is that
 * arm exactly.
 */
function armOver(a: ArmSolved, b: ArmSolved, k: number, side: boolean, m: number, pa: number, pb: number): ArmSolved {
  const from = ({ sh }: ArmSolved, p: Pt): Pt => [p[0] - sh[0], p[1] - sh[1]], dir = (p: Pt, q: Pt) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const [u, v] = [from(a, fromWrist(a, pa)), from(b, fromWrist(b, pb))], [eu, ev] = [from(a, a.elbow), from(b, b.elbow)];
  const d0 = Math.hypot(...u), d1 = Math.hypot(...v), dx = v[0] - u[0], dy = v[1] - u[1];
  const t = clamp(-(u[0] * dx + u[1] * dy) / Math.max(1e-6, dx * dx + dy * dy));
  const turn = smootherstep(.9, .5, Math.hypot(u[0] + t * dx, u[1] + t * dy) / Math.max(1e-6, Math.min(d0, d1)));
  const cut = side ? -.65 : -2.36, d = lerp(d0, d1, k), to = mixReach(u, v, 1, 1, k)[0]!;
  const ways = ([x, y]: Pt, d: number) => { const off = (((Math.atan2(m * x, y) - cut) % TAU) + TAU) % TAU, r = eitherWay(off, d); return [[off, 1 - Math.abs(r)], [off + Math.sign(r) * TAU, Math.abs(r)]] as const; };
  if (turn) {
    let x = 0, y = 0;
    for (const [p, i] of ways(u, d0)) for (const [q, j] of ways(v, d1)) { const at = cut + lerp(p, q, k); x += i * j * m * Math.sin(at) * d; y += i * j * Math.cos(at) * d; }
    to[0] += turn * (x - lerp(u[0], v[0], k)); to[1] += turn * (y - lerp(u[1], v[1], k));
  }
  // What each arm has of its own (a guard's lift, a wrist turned to its mark) passes from one to the other.
  const bones = (e: Pt, p: Pt): [number, number, number] => {
    const l1 = Math.hypot(...e);
    return [l1, Math.hypot(p[0] - e[0], p[1] - e[1]), clamp((p[0] * e[1] - p[1] * e[0]) / Math.max(1e-6, .12 * l1 * Math.hypot(...p)), -1, 1)];
  };
  const A = bones(eu, u), B = bones(ev, v), own = ([l1, l2, s]: typeof A, e: Pt, p: Pt): Pt => { const q = elbowOf(l1, l2, p, s); return [e[0] - q[0], e[1] - q[1]]; };
  const e = addP(elbowOf(lerp(A[0], B[0], k), lerp(A[1], B[1], k), to, lerp(A[2], B[2], k)), lerpP(own(A, eu, u), own(B, ev, v), k));
  const paw = (q: ArmSolved, e: Pt, p: Pt) => lerpAng(0, q.aPaw - dir(e, p), 1), aPaw = dir(e, to) + passAng(paw(a, eu, u), paw(b, ev, v), k), past = lerp(pa, pb, k);
  const sh = lerpP(a.sh, b.sh, k), elbow = addP(sh, e), wrist = addP(sh, [to[0] - past * Math.cos(aPaw), to[1] - past * Math.sin(aPaw)]);
  return { sh, elbow, wrist, a1: dir(sh, elbow), a2: dir(elbow, wrist), aPaw, hang: lerp(a.hang, b.hang, k), short: 0 };
}
/** From the front, the paw's angle on a forearm at angle a2 whose projection is `len` of its length: it hangs by `hang`,
 * and on a forearm pointing at us (under 0.3 of its length on screen, where its direction swings and means nothing;
 * every pose held is over 0.4) it hangs straight down, both short of the vertical (hangRoom). */
const pawFront = (a2: number, hang: number, len: number, open: number, quarter: number) => {
  // Keep the tucked paws of the resting pose. In a broad gesture
  // gravity acts across the paw in proportion to its horizontal
  // projection. This carries the same hand smoothly through vertical.
  const rest = lerpAng(a2, Math.PI / 2, (hang - .067 * (1 - quarter)) * hangRoom(a2));
  const h = lerp(a2 + 1.12 * hang * Math.cos(a2), rest, smootherstep(.55, .7, hang));
  const q = lerpAng(h, Math.PI / 2, (1 - smootherstep(0.1, 0.3, len)) * hangRoom(h));
  return lerpAng(a2, q, 1 - open);
};
/** In profile, how far a resting paw droops from its forearm at angle a2 (rad, toward straight down, half a radian
 * at most): all of it on a forearm level or lower, none on a raised one (reference 02: the paws hang from the wrists). */
const pawDroop = (a2: number) => clamp(lerpAng(a2, Math.PI / 2, 1) - a2, -0.5, 0.5) * smootherstep(-.57, .31, Math.sin(a2));
const rotP = (p: Pt, a: number): Pt => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const addP = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const lerpP = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const dirA = (a: number): Pt => [Math.sin(a), Math.cos(a)]; // 0 down, + forward (toward +x)
const fingerOut = (v = 0) => smootherstep(.1, .9, v);
const PAD = 24; // tangent and normal offsets of the middle finger
/** Where the finger ends, from the wrist: the drawing and every contact share it. */
const POINT_TIP = 60;
const tipLength = (v = 0, touch?: Touch) => lerp(lerp(38, POINT_TIP, fingerOut(v)), Math.SQRT2 * PAD, clamp(Math.abs(touch?.pad ?? 0)));

// As a free reach straightens, ease into the arm's length limit.
// The remaining distance goes to zero as a fourth power. The angle
// varies with its square root, so even its speed meets zero there.
// A locked touch has no easing band and uses the whole reach.
function reachDistance(d: number, max: number, band: number) {
  if (d <= max - band) return d;
  if (d >= max + 3 * band) return max;
  const t = (max + 3 * band - d) / (4 * band);
  return max - band * t * t * t * t;
}

/** Two-bone reach: the shoulder angles that put the wrist at `to` (from the shoulder), the elbow bending down/out. */
function reach2(to: Pt, l1: number, l2: number, band = 0): { sh: number; el: number; d: number } {
  const dd = Math.hypot(to[0], to[1]), d = Math.max(1e-3, reachDistance(dd, l1 + l2 - 0.5, band)), base = Math.atan2(to[0], to[1]); // angle from down, + toward +x
  const cosE = clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1), el = Math.PI - Math.acos(cosE);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  return { sh: base - Math.acos(cosA), el, d: dd };
}
/** An arm solved (rig units): its joints, the upper arm's and forearm's angles, the paw's, and what a reach misses by. */
// Cross the lower hand behind the other arm, then lay the free
// paw on that sleeve. A pin or reach takes priority on both sides.
function foldWeight(p: SqPose) {
  if (!p.foldArms) return 0;
  const busy = Math.max(p.reachN ? clamp(p.reachNw ?? 1) : 0, p.reachF ? clamp(p.reachFw ?? 1) : 0);
  return clamp(p.foldArms) * (1 - busy);
}

function foldArms(
  near: ArmSolved, far: ArmSolved, turn: number, slim: number, t: number, lean: number, at: (p: Pt) => Pt
) {
  // The shoulders roll with the chest. First open both elbows
  // slightly. This lets the fingers pass even on a narrow chest.
  const centre = turn * 23, span = 54 / Math.sqrt(slim), top = -198 - 9 * turn;
  const open = smootherstep(0, .26, t) * (1 - smootherstep(.39, .62, t));
  const tuck = smootherstep(.17, .46, t) * (1 - smootherstep(.646, .89, t));
  const k = smootherstep(0, 1, t), lift = smootherstep(0, .52, t);
  function wrap(a: ArmSolved, side: 1 | -1) {
    const up = side > 0;
    const cross = smootherstep(up ? .32 : .18, up ? 1 : .85, t);
    const sweep = lift * (1 - cross);
    const sh = lerpP(a.sh, at([centre + side * span, top]), k);
    const el = at([centre + side * (span + 1), top + (up ? 74 : 81)]);
    const wr = at([centre - side * .404 * span, top + (up ? 48 : 73)]);

    // A raised hand can turn more than halfway round to reach the
    // other sleeve. Follow the angle relative to the upper arm,
    // or the paw will take a shortcut back over the shoulder.
    const shoulder = lerpAng(Math.PI / 2 - side * .75, a.a1, 1);
    const begin = lerpAng(shoulder, a.a2, 1);
    const end = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
    const goal = lerpAng(up ? Math.PI : 0, end, 1);
    const angle = lerp(begin, goal, lerp(k, lift, .47));
    const arc = angle + (up ? .35 * sweep : .16 * sweep + .37 * tuck);
    const wrist = lerpAng(a.a2, a.aPaw, 1) - a.a2;
    const length = lerp(Math.hypot(a.wrist[0] - a.elbow[0], a.wrist[1] - a.elbow[1]),
      Math.hypot(wr[0] - el[0], wr[1] - el[1]), cross);
    const raise = up ? -6 * sweep : 11 * sweep + 7 * tuck;
    a.sh = sh;
    a.elbow = addP(lerpP(a.elbow, el, k), rotP([side * (8 * sweep + 14 * open), raise], lean));
    a.wrist = addP(a.elbow, [length * Math.cos(arc), length * Math.sin(arc)]);
    a.a1 = Math.atan2(a.elbow[1] - sh[1], a.elbow[0] - sh[0]);
    a.a2 = arc;
    a.aPaw = arc + lerp(wrist, up ? -.143 : -.19, lift);
    a.hang *= 1 - k;
  }
  wrap(near, 1);
  wrap(far, -1);
}

type ArmSolved = { sh: Pt; elbow: Pt; wrist: Pt; a1: number; a2: number; aPaw: number; hang: number; short: number; arrival?: number; swing?: number };
/** The palm sits along the forearm unless a contact has turned the wrist. */
const GRIP = SK.paw * 0.6;
/** What of a hand a reach brings to its mark unless its arm says (ArmAngles.lands). */
const MID_PAW: NonNullable<ArmAngles['lands']> = { past: SK.paw, by: [0, 0], len: SK.paw };
/** A rig's shoulder for an arm of the pose. */
type ShoulderOf = (near: boolean, a: ArmAngles) => Pt;
/** The one it reaches for a point from with bones that long, and how much its own still counts. */
type ReachFrom = (near: boolean, a: ArmAngles, to: Pt, upper: number, fore: number) => [from: Pt, own: number];

// The mark stays in the palm when the wrist starts (or stops)
// turning towards a target. The forearm can point elsewhere.
function fromWrist({ wrist, aPaw }: Pick<ArmSolved, 'wrist' | 'aPaw'>, distance: number): Pt {
  return [wrist[0] + Math.cos(aPaw) * distance, wrist[1] + Math.sin(aPaw) * distance];
}

/** Take an arm some of the way to another that has the same point of the hand, `past` the wrist, on the same mark. */
function amid(a: ArmSolved, b: ArmSolved, k: number, past: number) {
  const [x, y] = lerpP(fromWrist(a, past), fromWrist(b, past), k), aPaw = passAng(a.aPaw, b.aPaw, k);
  const sh = lerpP(a.sh, b.sh, k), elbow = lerpP(a.elbow, b.elbow, k), wrist: Pt = [x - past * Math.cos(aPaw), y - past * Math.sin(aPaw)];
  Object.assign(a, { sh, elbow, wrist, aPaw, a1: Math.atan2(elbow[1] - sh[1], elbow[0] - sh[0]), a2: Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]), short: lerp(a.short, b.short, k) });
  if (a.arrival !== undefined && b.arrival !== undefined) a.arrival = passAng(a.arrival, b.arrival, k);
}

// Turn the wrist relative to the forearm that will arrive on the
// handle. Aiming at an absolute angle during the swing can reverse
// the paw halfway through. Its resting bend already fades with the
// reach, leaving just the bend at contact to bring in. Fingers that
// point the other way have no nearer side to turn to: they wait for
// the arm to bring them round.
function turnPaw(arm: ArmSolved, touch: Touch) {
  const w = touch.weight, turn = lerpAng(0, touch.angle - (touch.follow && arm.arrival !== undefined ? arm.arrival : arm.aPaw), 1);
  return passAng(arm.aPaw, arm.aPaw + turn, w * lerp(w ** 3, 1, smootherstep(3.1, 2.2, Math.abs(turn))));
}

// Turn a front elbow about the line from shoulder to contact. In a
// drawing only the cosine of that turn is visible. At a quarter turn
// share the projected span between both bones in proportion to their
// lengths. A perpendicular projection alone can hide the shorter bone
// completely. Blend back to the original span at either extreme.
function swivelArm(arm: ArmSolved, touch: Touch | undefined, k: number, amount: number, goal?: Pt, weight = 1) {
  const grip = !!goal;
  const [x, y] = arm.sh,
    [ex, ey] = arm.elbow,
    [wx, wy] = arm.wrist;
  const length = grip ? GRIP : 0,
    angle = touch ? arm.aPaw : arm.a2;
  const tx = wx + length * Math.cos(angle),
    ty = wy + length * Math.sin(angle);
  const dx = tx - x,
    dy = ty - y,
    span = Math.hypot(dx, dy);
  if (span < 1) return;
  const base = ((ex - x) * dx + (ey - y) * dy) / span;
  const upper = Math.hypot(ex - x, ey - y),
    lower = Math.hypot(tx - ex, ty - ey);
  const keep = Math.min(0.444 * (span - length), 14 * k);
  const mid = clamp((span * upper) / (upper + lower), Math.max(span - lower, keep), Math.min(upper, span - keep - length));
  const total = (SK.upper + SK.fore) * k;
  // Close to the shoulder there isn't room to turn the hand
  // without collapsing the forearm. Fade the turn out first.
  const dest = grip ? Math.hypot(goal[0] - x, goal[1] - y) - length : span - Math.abs(upper - lower);
  const room = smoothstep(0.105, 0.351, dest / total) * smoothstep(0.01, 0.205, (span - length) / total);
  let turn = 1 - Math.cos(amount * smoothstep(0, 0.545, weight) * room * Math.PI);
  if (!turn) return;
  if (!grip) {
    // A planted palm stays still. Keep the forearm on its side of
    // the wrist and the elbow on its side of a supporting plane.
    // The projected offset from the original elbow has a linear term
    // plus turn*(2-turn)*(mid-base) along the shoulder axis. Bound the
    // whole path with the largest slope from zero, even past halfway.
    const ax = x - ex,
      ay = y - ey;
    const limit = (a: number, b: number, clear: number) => {
      const axis = (a * dx + b * dy) / span;
      const n = a * ax + b * ay + axis * base;
      const rate = n + Math.max(0, 2 * axis * (mid - base));
      if (rate > 0) turn = softLimit(turn, Math.max(0, clear) / rate, 0.78);
    };
    const c = Math.cos(arm.aPaw),
      s = Math.sin(arm.aPaw);
    limit(c, s, c * (wx - ex) + s * (wy - ey));
    for (const [{ guard }, share] of surfaces(touch)) {
      const { nx, ny, offset } = guard!;
      limit(-nx, -ny, (nx * ex + ny * ey - offset - frontElbow * 0.98 * Math.sqrt(k)) / Math.max(1e-6, share));
    }
  }
  const center = lerp(base, mid, 2 - turn) / span;
  const bx = lerp(ex, x + dx * center, turn),
    by = lerp(ey, y + dy * center, turn);
  arm.elbow = [bx, by];
  if (grip) {
    // Keep the angle at the wrist while the hand turns about its
    // handle. Solve the little triangle from elbow to grip to wrist.
    // On the way the paw still hangs from the wrist. It stays where
    // it was drawn, so a turn can't bring it nearer to a surface.
    const delta = angle - arm.a2,
      d = Math.hypot(tx - bx, ty - by),
      at = fromWrist(arm, length);
    const fore = Math.atan2(ty - by, tx - bx) - Math.asin(clamp((length * Math.sin(delta)) / Math.max(0.001, d), -1, 1));
    arm.aPaw += fore - arm.a2;
    arm.wrist = [at[0] - length * Math.cos(arm.aPaw), at[1] - length * Math.sin(arm.aPaw)];
  }
  arm.a1 = Math.atan2(by - y, bx - x);
  arm.a2 = Math.atan2(arm.wrist[1] - by, arm.wrist[0] - bx);
}

const frontElbow = 27.8;
// An angled desk can hit the outside fingers before the middle one.
// Project a small envelope of the hanging paw relative to its tip.
// As the fingers turn flat, the pad and its swing take over instead.
function handRoom(align: number, across: number, tip: number, size: number, pad: number) {
  const finger = Math.max(6 * across, 16 * across - 4 * align, 23 * across - 10 * align, 26 * across - 18 * align);
  return (1 - Math.abs(pad)) * Math.max(finger, 29 * size - tip);
}

// Keep the elbow open on the chosen side of the arm. In the frame
// of the supporting edge, y is up. Given the two heights, solve for
// the nearest forearm run that leaves a little air inside the bend.
function elbowRoom(x: number, y: number, run: number, drop: number, pressure: number) {
  const angle = Math.min(Math.PI - .4 - Math.atan2(y, Math.max(x, 1)), 3.02);
  const low = drop * Math.cos(angle) / Math.max(.28, Math.sin(angle));
  return lerp(run, roundedFloor(run, low, 8), pressure);
}

// A drawn forearm shortens as it swings toward us. Solving again
// at full length to enforce clearance can flip the elbow. Move the
// projected wrist along the plane and keep the free hand angle.
function guardArm(arm: ArmSolved, touch: Touch, k: number, point = 0, sideView = false, out: 1 | -1 = 1) {
  const { nx, ny, offset, clearance, along, tangent } = touch.guard!;
  const { sh, elbow, wrist, aPaw } = arm;
  const gap = (p: Pt) => nx * p[0] + ny * p[1] - offset;
  const d0 = gap(sh), e = gap(elbow), free = gap(wrist);
  const size = Math.sqrt(k), c = Math.cos(aPaw), s = Math.sin(aPaw);
  const align = -(nx * c + ny * s), cross = nx * s - ny * c;
  const tip = tipLength(point, touch) * align, pad = touch.pad ?? 0;
  const rest = touch.pad !== undefined, desk = !sideView && rest;
  const release = 1 - touch.weight;
  // A finger square to a wall needs much less room than the side
  // of a turning hand. Pick it up and ease it into contact.
  const margin = rest ? clamp(.23 * d0, 7, 35) : lerp(35, 6.5, smoothstep(0, .9, align));
  const room = clearance ?? (sideView && rest ? PAD : margin * smoothstep(0, rest ? .32 : .19, touch.weight));
  let stop = release * room;
  if (desk || !rest) {
    const loose = handRoom(align, Math.abs(cross) * (!sideView && out < 0 ? 1.13 : 1), tip, size, pad);
    stop = roundedFloor(stop, loose, Math.min(4, loose * .3));
  }
  if (pad) stop += 28 * Math.abs(pad * Math.sin(aPaw - touch.angle));
  const move = roundedFloor(stop - free + tip, 0, stop * .5);
  const d1 = free + move;
  // Keep the elbow between shoulder and wrist for a long correction.
  // Include the thick return on the sleeve when the wrist hangs.
  const tuck = desk ? 6 * smootherstep(.55, .7, arm.hang) : 0;
  const radius = (sideView ? SK.rEl + .44 : frontElbow * .98) * size + tuck;
  let follow = lerp(move * .53, (d0 + d1) * .5 - e, smoothstep(3, 56, move));
  // At a wall, a low elbow can already be behind the shoulder.
  // Following the hand any further would stretch the upper arm.
  if (sideView && !rest) follow *= smoothstep(0, .4 * radius, d0 - e);
  // A plane cutting the shoulder leaves no bend that can clear it.
  // Ease out here so rehearsal shows the collision without a flip.
  const roomBelow = sideView ? smoothstep(radius - 4, radius + 3.25, d0) : 1;
  let lift = roundedFloor(follow, radius - e, 2) * roomBelow;
  if (!(move || lift)) return;
  let slide = 0, lead = 0;
  if (desk) {
    const upper = SK.upper * k, fore = SK.fore * k;
    const rise = e - free, height = d1 + .23 * fore + .5 * rise - e;
    lift = lerp(lift, roundedFloor(lift, height, 6), smoothstep(0, .49 * fore, move));

    // Work along the edge, positive back towards the heel of the
    // palm. Choose the elbow's side from the mark, even at rest.
    const dir = tangent || -out, tx = ny * dir, ty = -nx * dir;
    const u = (elbow[0] - sh[0]) * tx + (elbow[1] - sh[1]) * ty;
    const w = (wrist[0] - sh[0]) * tx + (wrist[1] - sh[1]) * ty;
    const ahead = -dir * ((along ?? 0) - ny * sh[0] + nx * sh[1]) - PAD;
    const far = dir === out ? smoothstep(.27, 1.12, ahead / upper) : 0;
    // As the hand opens out, make space for the elbow to swing
    // under the shoulder, then let the shoulder settle again.
    const swing = dir === out ? lerp(1, 4 * far * (1 - far), smoothstep(.17, .56, touch.weight)) : 0;
    const high = roundedFloor(d1 + (.25 + .4 * swing) * upper, 1.42 * radius, 6);
    const raise = softLimit(roundedFloor(high - d0, 0, 4), (.7 + .84 * swing) * radius, .7);
    const shrug = raise * smoothstep(0, radius, move + Math.abs(lift));
    sh[0] += nx * shrug;
    sh[1] += ny * shrug;
    const under = Math.max(radius, d0 + shrug - .25 * upper, e);
    lift = lerp(lift, Math.min(lift, under - e), swing);

    // Bound the remaining run by the unprojected lengths or the
    // original pose if it already allows a little stretch.
    const y = e + lift - d0 - shrug, drop = e + lift - d1;
    const reach = Math.max(upper, Math.hypot(u, e - d0));
    const cap = Math.sqrt(Math.max(.0001, reach * reach - y * y));
    const span = Math.sqrt(Math.max(.0001, fore * fore - drop * drop, (w - u) ** 2 + rise * rise - drop * drop));
    const avoid = smoothstep(0, .45 * reach, move + Math.min(.5 * lift, release * reach));
    const turn = avoid * smoothstep(-.6 * reach, .08 * reach, y);
    const low = .32 * reach;
    const nearX = clamp(lerp(u, roundedFloor(u, low, 7), turn), -cap, cap);
    const ex = far ? lerp(nearX, clamp(-lerp(-u, roundedFloor(-u, low, 7), turn), -cap, cap), far) : nearX;
    const hinge = turn * smoothstep(0, 16, drop);
    let run = elbowRoom(ex, y, w - ex, drop, hinge);
    if (far) run = lerp(run, -elbowRoom(-ex, y, ex - w, drop, hinge), far);

    // As the pad rolls onto the surface, the hand and forearm
    // briefly meet at a right angle. Slide the wrist instead of
    // letting it fold back further. Release both limits at the mark.
    const forward = dir * cross;
    if (forward > .12 && align > 0 && drop > 0) {
      const press = smoothstep(0, 5, move) * smoothstep(.12, .39, forward) * smoothstep(0, .42, align) * smoothstep(0, 14, drop);
      run = lerp(run, -roundedFloor(-run, -drop * align / forward, 6), press);
    }
    const fx = lerp(run, clamp(run, -span, span), smoothstep(0, .06, release));
    slide = -dir * (ex - u);
    lead = -dir * (ex + fx - w);
  } else if (sideView) {
    // In a close reach the elbow swings towards us. Keep a bend
    // by sharing the foreshortening between both halves of the arm.
    const dx = (sh[0] + wrist[0]) * .5 - elbow[0], dy = (sh[1] + wrist[1]) * .5 - elbow[1];
    slide = (nx * dy - ny * dx) * smoothstep(0, 26 * k, lift);
    if (!rest) {
      // With a raised finger, pass the wrist in front of the
      // shoulder before the elbow follows. Give a little at the
      // shoulder if the elbow would come right through it.
      const upper = SK.upper * k;
      const high = (wrist[1] - sh[1]) * nx - (wrist[0] - sh[0]) * ny;
      slide *= smoothstep(-.91, .91, high / upper);
      const run = (elbow[1] - sh[1]) * nx - (elbow[0] - sh[0]) * ny;
      const near = 1 - smoothstep(.17 * upper, .64 * upper, Math.abs(run + slide));
      const shoulder = roundedFloor(.36 * upper + e + lift - d0, 0, 4);
      const back = softLimit(shoulder * near, .6 * radius, .66) * smoothstep(0, radius, move);
      sh[0] += back * nx;
      sh[1] += back * ny;
      const h = e + lift - d0 - back;
      const span = Math.sqrt(Math.max(0, upper * upper - h * h));
      slide = clamp(run + slide, -span, span) - run;
    }
    // A last nudge towards the wrist if clearing the lip would
    // stretch the forearm. This keeps its projected length bounded.
    const h = d1 - e - lift, length = SK.fore * k;
    const span = (wrist[1] - elbow[1]) * nx - (wrist[0] - elbow[0]) * ny;
    const width = Math.sqrt(Math.max(0, length * length - h * h));
    slide = roundedFloor(slide, span - width, Math.min(.35, move + Math.abs(lift)));
  }
  arm.elbow = [elbow[0] + lift * nx - slide * ny, elbow[1] + lift * ny + slide * nx];
  arm.wrist = [wrist[0] + move * nx - lead * ny, wrist[1] + move * ny + lead * nx];
  arm.a1 = Math.atan2(arm.elbow[1] - sh[1], arm.elbow[0] - sh[0]);
  arm.a2 = Math.atan2(arm.wrist[1] - arm.elbow[1], arm.wrist[0] - arm.elbow[0]);
}
// The same for a grip. Its elbow isn't kept off the surface: a
// lever can be held from below. In profile neither half of the arm
// can come toward us, so it bends to where the hand is lifted.
function liftGrip(arm: ArmSolved, { nx, ny, offset, room, k }: NonNullable<ArmAngles['clear']>, sideView: boolean) {
  const { sh, elbow, wrist } = arm;
  const gap = (p: Pt) => nx * p[0] + ny * p[1] - offset;
  const move = k * roundedFloor(room - gap(fromWrist(arm, GRIP)), 0, room * .5);
  if (!move) return;
  if (sideView) {
    const e: Pt = [elbow[0] - sh[0], elbow[1] - sh[1]], p: Pt = [wrist[0] - sh[0], wrist[1] - sh[1]], q: Pt = [p[0] + move * nx, p[1] + move * ny];
    const l1 = Math.hypot(...e), l2 = Math.hypot(p[0] - e[0], p[1] - e[1]), d = Math.hypot(...p), far = Math.hypot(...q) - d;
    const bend = clamp((p[0] * e[1] - p[1] * e[0]) / Math.max(1e-6, .12 * l1 * d), -1, 1);
    const reach = far > 0 ? (d + softLimit(far, Math.max(0, l1 + l2 - .5 - d), .6)) / (d + far) : 1, to: Pt = [q[0] * reach, q[1] * reach];
    const was = elbowOf(l1, l2, p, bend), now = elbowOf(l1, l2, to, bend);
    arm.elbow = [elbow[0] + now[0] - was[0], elbow[1] + now[1] - was[1]];
    arm.wrist = addP(sh, to);
  } else {
    const lift = lerp(move * .53, (gap(sh) + gap(wrist) + move) * .5 - gap(elbow), smoothstep(3, 56, move));
    arm.elbow = [elbow[0] + lift * nx, elbow[1] + lift * ny];
    arm.wrist = [wrist[0] + move * nx, wrist[1] + move * ny];
  }
  arm.a1 = Math.atan2(arm.elbow[1] - sh[1], arm.elbow[0] - sh[0]);
  arm.a2 = Math.atan2(arm.wrist[1] - arm.elbow[1], arm.wrist[0] - arm.elbow[0]);
}
/** The front view's arm (reference 01), from the same angles: a small 3D arm (out, down, toward us) projected on the picture.
 * The upper arm swings forward by sh and opens out by ab; the elbow bends by el about a hinge that `rot` turns: −
 * brings the forearm in across the chest, + out to the side (a shrug). `out` is +1 for the arm on the +x side. */
function armFront(a: ArmAngles, out: 1 | -1, resting = false): { d1: Pt; d2: Pt } {
  const ab = a.ab ?? .16, rot = a.rot ?? -1.05;
  const sh = Math.sin(a.sh), ch = Math.cos(a.sh), sr = Math.sin(rot), inward = Math.max(0, -sr);
  // Open the elbow out from the ribs as the upper arm points into
  // the lens. Apply the correction to both bones in the same frame.
  const room = (.44 + .17 * inward) * sh * sh - .4 * ch ** 4;
  const spread = resting ? ab : roundedFloor(ab, room, .081);
  // Turn a unit perpendicular about the upper arm, then bend the
  // elbow. Only x and y reach the drawing.
  const x = Math.sin(spread), ca = Math.cos(spread), y = ca * ch;
  const ce = Math.cos(a.el), se = Math.sin(a.el);
  const fx = ce * x + se * sr * ca;
  const fy = ce * y - se * (Math.cos(rot) * sh + sr * x * ch);
  if (resting) return { d1: [out * x, y], d2: [out * fx, fy] };
  const upper = Math.hypot(x, y);
  const ux = x / upper, uy = y / upper;
  const along = ux * fx + uy * fy, across = uy * fx - ux * fy;
  // A half angle in the upper arm's frame. Its denominator tends to
  // zero both at the lens and in a fold straight back over the shoulder.
  // Round it off there. Keep some length even at full foreshortening.
  const d = Math.hypot(fx, fy), h = roundedFloor(d + along, .42 + .56 * inward, .091);
  const length = roundedFloor(d, .314, .14);
  const s = 2 * across * h, c = h * h - across * across;
  const k = length / (h * h + across * across);
  return { d1: [out * x, y], d2: [out * k * (ux * c + uy * s), k * (uy * c - ux * s)] };
}

/** From 0 at a to 1 at b in a straight line, its corners rounded h to
 * either side. For the parts of a move whose weight is already eased:
 * easing it again squeezes the whole arc into a few frames. */
const slope = (a: number, b: number, h: number, x: number) => (roundedFloor(x - a, 0, h) - roundedFloor(x - b, 0, h)) / (b - a);
function roundedFloor(v: number, floor: number, half: number) {
  if (v >= floor + half) return v;
  if (v <= floor - half) return floor;
  return floor + (v - floor + half) ** 2 / (4 * half);
}

// ------------------------------------------------------------------------------------------------------------
// The face model: the turned heads (head units, origin the neck, facing +x). A feature at longitude φ (deg; 0 the
// face's centre line, − the near side, toward us in profile) on a radius r about the head's vertical axis sits, at a
// yaw ψ (90 the profile … 0 the full front), at x = cx + r·sin(φ + ψ), visible while cos(φ + ψ) > 0. Set from the
// references: 01's full front (the eyes ±63, the ears ±70, the nose on the centre line), 02's three-quarter (the near
// eye near the head's middle, the far eye on the contour, the nose and mouth 8 lower than at the front and past the
// skull's contour); the profile's own anchors are SK's (the eye 52, the nose 114, the mouth 102, the near ear −22).
// ------------------------------------------------------------------------------------------------------------
const D2R = Math.PI / 180;
/** The side view's face, a little short of a true profile: the brow and the muzzle keep some of their far side, the
 * skull less of its back (03, 05). A pose's own `yaw` still takes it to 90. */
const PROFILE = 74;
/** Profile, three-quarter (02), full front (01). */
const YAWS = [PROFILE, 42, 0] as const;
// (references 01, 02, 08: a head wider than tall, its top at −180 and its widest point low, at the cheeks; the eyes an
// egg a little taller than wide, about a third of the head's height, a little more than an eye's width apart; each in
// a cream patch that hugs it; the nose at the top of a cream muzzle; an ear over each eye)
const FM = {
  eye: { phi: 48.6, r: 84, y: -94, rx: 29, ry: 31.4 },
  // the cream patch round an eye (reference 01, 02): not a ring of one width (two of those and a separate muzzle read
  // as goggles) but a lobe that rises over the eye like a pale brow, the eye low in it: how far it reaches past the
  // eye above and below, and at its sides toward the nose (`in`) and away from it (`out`), each [on the full front, in
  // profile] (the side of the skull that faces us shows more of it: the inner side from the front, the temple on a
  // turned head); `lean`: how far its top leans toward the nose on the full front
  patch: { up: 21.3, down: -3.81, in: [5.5, 18], out: [2.1, 12], lean: 6.5 },
  nose: { r: 100, y: -65, w: 32.5, low: 7.8 },
  mouth: { r: 96, y: -45 },
  ear: { phi: 100, r: 70, y: -146 },
  tuft: { r: 24 },
  // (on the cheek under the eye's patch and outside it: half on the patch's edge it read as a smudge of the lid)
  blush: { phi: 68, r: 84, y: -42 },
};
/** A feature on the turned head: where it is, its squash across (`sx`) and, for an eye turning away, in height (`sy`),
 * how much of it shows, and which way the nose lies from it. */
interface FeatT { x: number; y: number; sx: number; sy: number; vis: number; inner: 1 | -1 }
interface FaceGeo {
  yaw: number; ps: number; pc: number; cx: number; drop: number;
  away?: number;
  /** how far the muzzle and what is on it (the nose, the mouth) stand forward of their place at the full front and in profile */
  fwd: number;
  /** [near, far] */
  eyes: FeatT[]; blush: FeatT[];
  nose: { x: number; y: number; w: number };
  mouth: { x: number; y: number; sx: number };
  ears: { x: number; y: number; rot: number; sx: number }[];
}
function faceGeo(yawDeg: number, nod = 0): FaceGeo {
  const psi = yawDeg * D2R, ps = Math.sin(psi), pc = Math.cos(psi), cx = 4 * ps;
  // On a nod the sockets move over the skull, the mouth a little
  // less, the ears in the other direction. The effect falls away
  // toward profile, where the head itself tips in the picture plane.
  const drop = 84 * Math.sin(clamp(nod,-.21,.21)) * smootherstep(.07,.59,pc);
  const at = (phi: number, r: number) => cx + r * Math.sin(phi * D2R + psi);
  const vis = (phi: number) => smootherstep(-0.04, 0.16, Math.cos(phi * D2R + psi));
  // eyes and blush face half their longitude's way (a face looks forward, not out to the sides)
  const fs = (phi: number) => Math.max(0.04, Math.cos(0.4 * phi * D2R + psi));
  // the muzzle is a wide, shallow bun: seen three-quarter it stands past the skull's contour (reference 02), seen
  // side-on it is a short snub (reference 05). One depth can't give both, so it stands forward at three-quarter
  // (by the step toward the profile it is nearly back) and, less, in the profile itself: a snub still leaves the
  // forehead's line there, with a small step under the eye
  const fwd = 12.9 * Math.exp(-(((yawDeg - 42) / 16.5) ** 2)) + 10 * smootherstep(62, 90, yawDeg);
  const noseX = at(0, FM.nose.r + fwd);
  const farTurn = smootherstep(.14, .62, ps) * (1 - smootherstep(.71, .97, ps));
  // The tip lifts with the projecting muzzle at three-quarter (02)
  // before sitting a little lower in profile. The far eye moves with it.
  const low = FM.nose.low * smootherstep(0, 0.5, ps) - 1.17 * fwd * pc;
  // An eye turning away gets a little shorter as well as narrower.
  // Keep a readable sliver of the far iris until the bridge covers it.
  const feat = (phi: number, r: number, y: number, eye = false): FeatT => {
    // (three-quarter, the far eye sits a few units in from where its longitude puts it: there it lay on the skull's
    // contour with its lid line over the edge; now a hair of its patch's cream shows between it and the contour)
    const profile = eye && phi < 0 ? smootherstep(48, 90, yawDeg) : 0;
    const reveal = eye && phi > 0 ? 1 - smootherstep(47, 73, yawDeg) : 1;
    const x = eye && phi < 0 ? at(phi, r) - 7.5 * profile
      : lerp(102, at(phi, r) - (eye ? 8 * ps * pc : 0), reveal);
    const far = eye && phi > 0 ? smootherstep(12, 45, yawDeg) : 0;
    // Let the contour hide the far socket. Keep its ink opaque
    // until only a sliver reaches around the bridge.
    const sx = lerp(eye && phi > 0 ? Math.max(.213, fs(phi) - .249 * far) : fs(phi), .9, profile) * reveal;
    const rise = eye ? (phi < 0 ? .86 : .61) * fwd * pc : 0;
    const big = eye ? 1 + .06 * smootherstep(.1, .62, ps) : 1;
    return {
      x: x + 8.68 * far, y: y + drop * (1 - .18 * far) + 6.77 * far - rise,
      sx: sx * big, sy: (.84 - .07 * far + .16 * smootherstep(.4, .68, sx) + .08 * profile) * big,
      vis: eye ? smootherstep(.06, .48, reveal) : vis(phi), inner: eye ? (phi < 0 ? 1 : -1) : noseX >= x ? 1 : -1,
    };
  };
  return {
    yaw: yawDeg, ps, pc, cx, fwd, drop,
    eyes: [feat(-FM.eye.phi, FM.eye.r, FM.eye.y, true), feat(FM.eye.phi, FM.eye.r, FM.eye.y, true)],
    blush: [feat(-FM.blush.phi, FM.blush.r, FM.blush.y), feat(FM.blush.phi, FM.blush.r, FM.blush.y)],
    nose: { x: noseX, y: FM.nose.y + low + drop, w: FM.nose.w * (1 - .079 * ps + .11 * farTurn) },
    mouth: { x: lerp(at(0, FM.mouth.r + fwd), SK.mouth[0], smootherstep(62, 90, yawDeg)), y: FM.mouth.y + low + .86 * drop, sx: 0.58 + 0.42 * pc },
    ears: [-1, 1].map((sd) => {
      const th = sd * FM.ear.phi * D2R + psi;
      const back = smootherstep(52, 90, yawDeg), p = sd < 0 ? SK.earN : SK.earF;
      return { x: lerp(cx + FM.ear.r * Math.sin(th), p[0], back), y: lerp(FM.ear.y - 7 * ps, p[1], back) - 9 * smootherstep(.1, .62, ps) - .3 * drop,
        rot: lerp(.078 * Math.sin(th) - (sd < 0 ? .401 : .545) * ps, sd < 0 ? -0.22 : 0.045, back), sx: lerp(.972 + (sd < 0 ? .136 : -.006) * ps, 1, back) };
    }),
  };
}
const GEO = YAWS.map((y) => faceGeo(y));
/** The head's masses (head units; X across the face from its centre line, Z forward from its axis): the skull, a cheek
 * each side set low and back, the jaw under the face, the muzzle. Seen at a yaw each is an ellipse (lobeT); the head's
 * outline is their smooth union (hullPts), so the muzzle leaves the skull's contour as the head turns and the near
 * cheek swells behind it (reference 02). */
const HM = {
  skull: { X: 0, y: -94, Z: -3, rX: 106, ry: 86, rZ: 101 },
  cheek: { X: 77, y: -52, Z: -14, rX: 47, ry: 40, rZ: 49 },
  jaw: { X: 0, y: -43, Z: 35, rX: 108, ry: 46, rZ: 66 },
  muzzle: { X: 0, y: -48, Z: 68, rX: 70, ry: 28, rZ: 36 },
};
/** An ellipse: centre, radii, turn. */
type Lobe = [number, number, number, number, number?];
/** A mass seen at G's yaw (`side` −1 the near one of a pair, 1 the far one). */
const lobeT = (G: FaceGeo, m: { X: number; y: number; Z: number; rX: number; ry: number; rZ: number }, side = 0): Lobe =>
  [G.cx + side * m.X * G.pc + m.Z * G.ps, m.y, Math.hypot(m.rX * G.pc, m.rZ * G.ps), m.ry];
/** The head's masses at G's yaw. (Three-quarter, the skull sits a little back from the face: the far eye lies on its
 * contour, reference 02.) */
function headLobes(G: FaceGeo) {
  const skull = lobeT(G, HM.skull);
  skull[0] -= 7 * G.ps * G.pc;
  // Head-on, the cheeks turn out from narrower temples. Their
  // widest part sits just below the eyes and runs into a long,
  // shallow jaw (01). As the muzzle projects, ease the near one
  // down and back into the rounder profile.
  const front = 1 - smootherstep(.025, .645, G.ps);
  skull[2] -= 4 * front;
  // The cheek rounds into a shorter chin as we see the jaw in profile.
  const jaw = lobeT(G, HM.jaw);
  jaw[1] += 2 * front + .16 * G.drop - 5.4 - 1.8 * smootherstep(.1, .7, G.ps);
  const cheekN = lobeT(G, HM.cheek, -1), cheekF = lobeT(G, HM.cheek, 1);
  const turn = smootherstep(.28,.77,G.ps)*(1 - smootherstep(.86,.99,G.ps));
  jaw[2] += 9 * front - 4.4 * turn;
  cheekN[0] += 6 * front - 2.71 * turn;
  cheekF[0] -= 6 * front;
  for (const cheek of [cheekN, cheekF]) {
    cheek[1] += .25 * G.drop - 8 * front;
    cheek[2] += 8.2 * front;
    cheek[3] -= 4 * front;
  }
  const muzzle = lobeT(G, { ...HM.muzzle, Z: HM.muzzle.Z + G.fwd });
  muzzle[2] -= 4.9 * turn;
  muzzle[1] += .52 * G.drop;
  return { skull, cheekN, cheekF, jaw, muzzle };
}
/** The bridge of the nose on a turned head, at height y: the far eye's patch lies beyond it (a gentle bow toward that
 * eye, so the patch shows as a rim round the eye's inner side, never as a patch cut by a straight line). */
const ridgeX = (G: FaceGeo, y: number) => G.cx + G.ps * (103 - 0.0075 * (y + 90) ** 2) - 12 * G.ps * G.pc;
// One smooth outline from overlapping ellipses. Its 144 rays never
// change directions. Rotate the frame once per lobe, then reuse the
// same squared axes and offset for every intersection in that frame.
const RAYS = Array.from({ length: 144 }, (_, i): Pt => {
  const a = (i / 144) * TAU;
  return [Math.cos(a), Math.sin(a)];
});
function hullPts(ox: number, oy: number, lobes: Lobe[], k: number): Pt[] {
  const radius = new Float64Array(RAYS.length);
  for (const [ex, ey, a, b, rot = 0] of lobes) {
    const c = Math.cos(rot), s = Math.sin(rot), aa = a * a, bb = b * b;
    const px = (ox - ex) * c + (oy - ey) * s, py = -(ox - ex) * s + (oy - ey) * c;
    const C = px * px / aa + py * py / bb - 1;
    for (let i = 0; i < RAYS.length; i++) {
      const ray = RAYS[i]!;
      const dx = ray[0] * c + ray[1] * s, dy = -ray[0] * s + ray[1] * c;
      const A = dx * dx / aa + dy * dy / bb, B = 2 * (px * dx / aa + py * dy / bb);
      const D = B * B - 4 * A * C;
      if (D < 0) continue;
      const t = (-B + Math.sqrt(D)) / (2 * A);
      if (t <= 0) continue;
      // Merge cheek and chin over k units, without a notch.
      const r = radius[i]!, h = r > 0 ? Math.max(0, k - Math.abs(t - r)) : 0;
      radius[i] = Math.max(r, t) + (h * h) / (4 * k);
    }
  }
  return RAYS.map(([x, y], i) => [ox + x * radius[i]!, oy + y * radius[i]!]);
}

// ------------------------------------------------------------------------------------------------------------
// Painting the parts (Canvas2D, once). (references 01-08: the same squirrels rendered richer): large clean
// colour shapes still carry the figure (no outlines), and inside them SOFT INTERNAL GRADIENTS (the forehead curving
// through several warm tones), BROAD SHADOW PLANES with soft edges and a few short fur strokes; dark lines only as
// accents (the eyes' thick upper lids and lashes, the brows, the mouth, the fingers and toes, the ears' folds).
// ------------------------------------------------------------------------------------------------------------
type C2 = CanvasRenderingContext2D;
const ell = (x: number, y: number, rx: number, ry: number, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); return p; };
const union = (...ps: Path2D[]) => { const p = new Path2D(); for (const q of ps) p.addPath(q); return p; };
/** Fill `shape` with c1, then (inside it) its shadow: what `lit` doesn't cover, in c2 — a hard-edged form shadow
 * (the gear's flat cel: hard hats, vests, the suit, the toolbox). */
function cel(c: C2, shape: Path2D, base: string, shade: string, lit: Path2D) {
  c.fillStyle = shade; c.fill(shape);
  c.save(); c.clip(shape); c.fillStyle = base; c.fill(lit); c.restore();
}
// These command strings are fixed. Parse them once, lazily, since
// the pose and contact checks can run without a browser.
const FIXED = new Map<string, Path2D>();
function fixedPath(d: string) {
  let p = FIXED.get(d);
  if (!p) {
    p = new Path2D(d);
    FIXED.set(d, p);
  }
  return p;
}
type Stops = [number, string][];
/** Fill with a gradient. While a part fades, the fade goes into the colours and not into globalAlpha: the browser builds
 * another raster pass the first time it paints a gradient under a globalAlpha, and the first turn of a head used to
 * stop for it in the preview. */
function wash(c: C2, g: CanvasGradient, stops: Stops, fill: () => void) {
  const fade = c.globalAlpha;
  for (const [k, col] of stops) {
    const cut = fade < 1 && col[0] !== '#' ? col.lastIndexOf(',') + 1 : 0;
    g.addColorStop(clamp(k), fade === 1 ? col : cut ? col.slice(0, cut) + Number(col.slice(cut, -1)) * fade + ')' : css(col, fade));
  }
  c.globalAlpha = 1; c.fillStyle = g; fill(); c.globalAlpha = fade;
}
/** Fill the current clip with an elliptical radial gradient about (x, y), radii rx × ry, turned by rot. */
function gradE(c: C2, x: number, y: number, rx: number, ry: number, stops: Stops, rot = 0, extend = false) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  // Outside the ellipse the last stop is transparent, except where
  // the suit's base colour fills the rest of the clipped panel.
  const R = extend ? 900 * Math.max(1, rx / ry) : rx + 2;
  wash(c, c.createRadialGradient(0, 0, 0, 0, 0, rx), stops, () => c.fillRect(-R, -R, 2 * R, 2 * R));
  c.restore();
}
/** Fill the current clip with a linear gradient from (x0, y0) to (x1, y1). */
function gradL(c: C2, x0: number, y0: number, x1: number, y1: number, stops: Stops) {
  wash(c, c.createLinearGradient(x0, y0, x1, y1), stops, () => c.fillRect(-900, -900, 1800, 1800));
}
/** The fur's tones, one recipe for every mass (the skull, the body, the limbs, the tail), so the parts agree wherever
 * they meet (reference 01, 02, 08: flat fills told apart by a few crisp shapes, each a step of the same ladder):
 * `mid` the fur itself; `plane` its shadow plane, a step down and a little redder; `crease` the deepest accent (an
 * armpit, under a resting paw, the tail's edge against the back); `lit` its light plane (the top of a mass, a leading
 * edge); `rim` the pale band on the edge that faces the key. The cream the same way: `cream`, the lighter lobe inside
 * it `creamLit`, its shadow `creamPlane`. */
export interface FurTones { mid: string; plane: string; crease: string; lit: string; rim: string; cream: string; creamLit: string; creamPlane: string }
export function furTones(f: FurPalette): FurTones {
  return {
    mid: f.base, plane: mixs(f.shade, f.deep, 0.15), crease: mixs(f.shade, f.deep, 0.7), lit: mixs(f.base, f.light, 0.62), rim: mixs(f.light, f.tailStrand, 0.45),
    cream: f.cream, creamLit: mixs(f.cream, f.glint, 0.25), creamPlane: f.creamShade,
  };
}
// Reuse the same ramp for the face, chest, feet and both arms.
const RAMPS = new WeakMap<FurPalette, { src: FurPalette; ink: FurTones }>();
function ramp(f: FurPalette) {
  const state = RAMPS.get(f);
  if (state) {
    const s = state.src;
    if (f.base === s.base && f.deep === s.deep && f.light === s.light && f.shade === s.shade &&
      f.tailStrand === s.tailStrand && f.glint === s.glint && f.cream === s.cream && f.creamShade === s.creamShade)
      return state.ink;
  }
  const ink = furTones(f);
  RAMPS.set(f, { src: { ...f }, ink });
  return ink;
}
const FUR_LIGHT = { alpha: .58, fade: .45 };
/** The light plane over the shoulders in the back view, which the root of the arm has to match. */
const BACK_LIT = { alpha: .75, mix: .6 };
/** The colour the arm grows from, and with `key` the top light on it at that height. */
function shoulderTone(f: FurPalette, back: boolean, key = false) {
  const T = ramp(f), tone = back ? mixs(T.mid, T.lit, BACK_LIT.mix * BACK_LIT.alpha) : T.mid;
  if (!key) return tone;
  const [top, bottom] = back ? BACK_Y : BODY_Y;
  const fall = ((back ? SK.shoulderBack : SK.shoulderN)[1] - top) / (bottom - top) / FUR_LIGHT.fade;
  return mixs(tone, f.light, FUR_LIGHT.alpha * (back ? 1 - BACK_LIT.alpha : 1) * clamp(1 - fall));
}
/** A fur mass shaded the way the references shade one: `shape` filled with the mid tone under a gentle drift (a hair
 * lighter at y0, a hair darker at y1; `drift` scales it, and it is never a glow), then its planes as crisp shapes
 * clipped to it: `planes` in the shadow tone, `lits` in the light tone, `creases` in the deep tone, in that order. */
export function furMass(c: C2, f: FurPalette, shape: Path2D, y0: number, y1: number, o: { planes?: Path2D[]; lits?: Path2D[]; creases?: Path2D[]; drift?: number } = {}) {
  const T = ramp(f), k = o.drift ?? 1;
  c.save();
  c.fillStyle = T.mid; c.fill(shape); c.clip(shape);
  gradL(c, 0, y0, 0, y1, [[0, css(f.light, FUR_LIGHT.alpha * k)], [FUR_LIGHT.fade, css(f.light, 0)], [0.5, css(f.shade, 0)], [1, css(f.shade, 0.78 * k)]]);
  for (const p of o.planes ?? []) { c.fillStyle = T.plane; c.fill(p); }
  for (const p of o.lits ?? []) { c.fillStyle = T.lit; c.fill(p); }
  for (const p of o.creases ?? []) { c.fillStyle = T.crease; c.fill(p); }
  c.restore();
}
/** A blade of fur: a tapered wedge from its root (a to b) to its tip, bowed sideways by `bow` of its length. The
 * references' tufts are two or three such filled shapes (a forelock, a point on the cheek), never hair strokes. */
function blade(a: Pt, b: Pt, tip: Pt, bow = 0.18): Path2D {
  if ((tip[0] - a[0]) * (b[1] - a[1]) - (tip[1] - a[1]) * (b[0] - a[0]) < 0) [a, b] = [b, a];
  const p = new Path2D(), dx = tip[0] - (a[0] + b[0]) / 2, dy = tip[1] - (a[1] + b[1]) / 2;
  const cq = (q: Pt): Pt => [(q[0] + tip[0]) / 2 - dy * bow, (q[1] + tip[1]) / 2 + dx * bow];
  const c0 = cq(a), c1 = cq(b);
  p.moveTo(a[0], a[1]); p.quadraticCurveTo(c0[0], c0[1], tip[0], tip[1]); p.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); p.closePath();
  return p;
}
/** The forelock (reference 01: one small lock on the top of the skull, three blades combed forward and a point down the
 * brow), as points [across, down, forward] from its root on the middle of the crown. It turns with the head as
 * everything on it does: the blades fan over the parting from the front and sweep ahead from the side. On a character
 * with a `tuft` it is a 'long' one, whose blades stand twice as high. */
type V3 = readonly [number, number, number];
type Crown = boolean | 'long';
const LOCK_FROM: V3 = [-25, 4.5, -12];
const LOCK: readonly (readonly [V3, V3])[] = [
  [[-17, 1.5, -5], [-12, -8.5, 4]], [[-10.5, -3.5, 4], [-5, -1.5, 4]],
  [[-4.5, -12, 7], [9, -19, 21]], [[3.5, -12, 13], [4.5, -5.5, 13]],
  [[11, -10, 18], [23, -12, 33]], [[17, -6, 21], [21, 1.5, 15]],
  [[24, 9, 18], [17, 16, 30]], [[10, 24, 46], [3, 36, 60]],
  [[-5, 24, 44], [-11, 14, 22]], [[-18, 8, 2], LOCK_FROM],
];
/** The same three blades for the contact guides: half the breadth of each at its root, the root, its tip. */
const LOCK_GUIDES: readonly (readonly [number, V3, V3])[] = [
  [5, [-13, 1, -1], [-12, -8.5, 4]], [6.5, [1, -4, 9], [9, -19, 21]], [6.5, [10, -2, 16], [23, -12, 33]],
];
/** How far round the head has gone: nothing facing us, then the side, then on to its back. */
const turnOf = (G: FaceGeo) => (G.away ? lerp(PROFILE, 180, G.away) : G.yaw) * D2R;
function lockRoot(G: FaceGeo, [u, v, a, b]: Lobe): Pt {
  const x = G.cx + FM.tuft.r * Math.sin(turnOf(G));
  return [x, v - b * Math.sqrt(Math.max(0, 1 - ((x-u)/a) ** 2)) + 4];
}
/** A point of the lock on the turned head. Past the profile the blades keep their order: turned over like a card, the
 * lock closed to a line on the way to the nape. */
function onLock(G: FaceGeo, skull: Lobe, crown: Crown) {
  const [x, y] = lockRoot(G, skull), a = turnOf(G), c = Math.abs(Math.cos(a)), s = Math.sin(a), k = crown === 'long' ? 1 : 0;
  return ([across, down, forward]: V3): Pt => [x + (across * c + forward * s) * (1 + .14 * k), y + down * (down < 0 ? 1 + .96 * k : 1)];
}
/** The lock's outline, wound the way the skull's is from behind too: wound against it, it cut itself out of the crown. */
function forelock(G: FaceGeo, skull: Lobe, crown: Crown): Path2D {
  const p = new Path2D(), at = onLock(G, skull, crown), start = at(LOCK_FROM), to = LOCK.map(([, q]) => at(q));
  let around = 0, last = start;
  for (const q of to) { around += last[0] * q[1] - q[0] * last[1]; last = q; }
  p.moveTo(...start);
  if (around > 0) LOCK.forEach(([by], i) => p.quadraticCurveTo(...at(by), ...to[i]!));
  else for (let i = LOCK.length - 1; i >= 0; i--) p.quadraticCurveTo(...at(LOCK[i]![0]), ...(i ? to[i - 1]! : start));
  p.closePath();
  return p;
}
// The near tips can pass the temple on a turn. Keep their ends in
// one place for the painter, the line clearance and the body guides.
const CHEEK_TIPS = ([[-.16, 5.5], [.058, 3.4]] as const).map(([angle, length]) => ({
  co: Math.cos(angle), si: Math.sin(angle), length,
}));
type Tip = (x: number, y: number, co: number, si: number) => void;
function cheekTips([cx,cy,rx,ry]: Lobe, side: 1 | -1, ps: number, visit: Tip) {
  const amount = side < 0 ? .75 + .25 * ps : .75 * (1 - smootherstep(0, .38, ps));
  if (amount > 0) for (const { co, si, length } of CHEEK_TIPS) {
    const reach = (length + 4) * amount - 4;
    visit(cx + side * (rx + reach) * co, cy + (ry + reach) * si, co, si);
  }
}
/** Short tips at the widest part of each cheek. Each arc returns
 * inside its own bow when it disappears into the turning face.
 * Reverse the winding too when reflecting the other cheek. */
function cheekBlades(lobe: Lobe, side: 1 | -1, ps: number): Path2D[] {
  if (side > 0 && ps >= .38) return [];
  const curve = new Path2D();
  cheekTips(lobe, side, ps, (x, y, co, si) => {
    const at = (u: number, v: number): Pt =>
      [x + side * (u * co - v * si), y + u * si + v * co];
    const hi = at(-20,-22), low = at(-20,-5);
    const back = at(-1.4,-15), cut = at(-4.3,-8.2);
    curve.moveTo(x, y);
    if (side === 1) {
      curve.quadraticCurveTo(...cut, ...low);
      curve.lineTo(...hi);
      curve.quadraticCurveTo(...back, x, y);
    } else {
      curve.quadraticCurveTo(...back, ...hi);
      curve.lineTo(...low);
      curve.quadraticCurveTo(...cut, x, y);
    }
    curve.closePath();
  });
  return [curve];
}
// An even-odd fill outside this path is a crescent within the same
// silhouette. Copy the path once and translate the brush for each rim.
function outside(contour: Path2D) {
  const p = new Path2D(contour);
  p.rect(-300, -300, 600, 600);
  return p;
}
function crescent(c: C2, exterior: Path2D, col: string, x = 0, y = 0) {
  c.translate(x, y);
  c.fillStyle = col;
  c.fill(exterior, 'evenodd');
  c.translate(-x, -y);
}
/** The head's silhouette at G's yaw, its origin the neck: the skull, the cheeks low at the sides (the head's widest
 * place), the jaw's shallow curve, the muzzle (it leaves the skull's contour as the head turns), one smooth outline;
 * the cheeks' small points of fur, the forelock. */
const headHull = (G: FaceGeo, L: ReturnType<typeof headLobes>) =>
  hullPts(L.skull[0], -70, [L.skull, L.cheekN, L.cheekF, L.jaw, L.muzzle], lerp(22, 16, G.ps));
function headOutline(G: FaceGeo, crown: Crown = true, L = headLobes(G), hull = headHull(G, L)): Path2D[] {
  return [smooth(hull, true, 0.5), ...cheekBlades(L.cheekN, -1, G.ps), ...cheekBlades(L.cheekF, 1, G.ps), ...(crown ? [forelock(G, L.skull, crown)] : [])];
}
/** Where a marking of the head shows. The head turns as one drawing: a mark keeps its longitude (degrees round from the
 * middle of the face, − on the near side) and its height, and this alone carries it across the picture. Past the
 * contour it waits on the contour. So a squirrel is the same squirrel from every side. */
function markOf(G: FaceGeo, hull: readonly Pt[]) {
  const turn = turnOf(G);
  let top = Infinity, low = -Infinity;
  for (const [, y] of hull) { top = Math.min(top, y); low = Math.max(low, y); }
  // The contour's two sides, a unit apart down the head: a face has some fifty marks, and each asks for them.
  const first = Math.ceil(top + 1), left = new Float64Array(Math.floor(low - 1) - first + 1).fill(Infinity), right = new Float64Array(left.length).fill(-Infinity);
  let [ax, ay] = hull[hull.length - 1]!;
  for (const [bx, by] of hull) {
    for (let i = Math.max(0, Math.floor(Math.min(ay, by) - first) + 1), end = Math.min(left.length - 1, Math.max(ay, by) - first); i <= end; i++) {
      const x = lerp(ax, bx, (first + i - ay) / (by - ay));
      if (x < left[i]!) left[i] = x;
      if (x > right[i]!) right[i] = x;
    }
    [ax, ay] = [bx, by];
  }
  return (phi: number, y: number): Pt => {
    const v = clamp(y, top + 2, low - 2) - first, i = Math.min(Math.floor(v), left.length - 2);
    const s = Math.sin(clamp(phi * D2R + turn, -Math.PI / 2, Math.PI / 2)), side = s < 0 ? left : right;
    return [G.cx + Math.abs(s) * (lerp(side[i]!, side[i + 1]!, v - i) - G.cx), y];
  };
}
/** What the head's painter needs of an eye: its place, its half-size as drawn there, how much of it shows. */
interface EyeSpot { x: number; y: number; rx: number; ry: number; vis: number }
const eyeWidth = (p: SqPose, ex: Expr) => 1 + .1 * clamp(ex.wide) + .6 * Math.max(0, p.eye - 1);
// Enlarge the original markings as the eye opens. Painting a second
// flat patch over the shaded one flashed at the first hint of surprise.
const eyeSpots = (G: FaceGeo, wide: number): EyeSpot[] => G.eyes.map(e => ({
  x: e.x, y: e.y, rx: FM.eye.rx * e.sx * wide, ry: FM.eye.ry * e.sy * wide, vis: e.vis,
}));
/** An eye from its lid to its lower edge, as shares of the face's drawing. The fur beside it keeps its light. */
function eyeBox(face: Art, e: EyeSpot): Part {
  const w = face.w + 2 * face.pad, h = face.h + 2 * face.pad;
  const x = face.ax * face.w + face.pad + e.x, y = face.ay * face.h + face.pad + e.y;
  return [(x - 1.06 * e.rx) / w, (y - .98 * e.ry) / h, (x + .97 * e.rx) / w, (y + .86 * e.ry) / h];
}
/** An eye's patch at a height `dy` from the eye's centre: how far its two edges lie from that centre, [toward the
 * nose, away from it] (head units; an eye of half-size rx × ry on a head whose yaw's sine is `ps`; a narrow far eye's
 * margins scaled by `k`). The painter draws the patch from this and the rig asks it, so the lids stay on the cream. */
function patchSpan(dy: number, rx: number, ry: number, ps: number, k = 1): [number, number] {
  const P = FM.patch, pIn = lerp(P.in[0]!, P.in[1]!, ps) * k, pOut = lerp(P.out[0]!, P.out[1]!, ps) * k;
  const s = clamp(dy / (ry + (dy < 0 ? P.up : P.down)), -1, 1), up = Math.max(0, -s) ** 2;
  // (the top a little narrower, and leaning toward the nose on the full front)
  const w = (rx + 0.5 * (pIn + pOut)) * Math.sqrt(1 - s * s) * (1 - 0.1 * up), mid = 0.5 * (pIn - pOut) + P.lean * (1 - ps) * k * up;
  return [mid + w, w - mid];
}
/** The cream patch round an eye (reference 01, 02: a lobe taller above the eye than below, the eye low in it);
 * `inner`: which way the nose lies. The lids are laid over the eye in this cream, so it reaches past the eye all round.
 * (Wound the way the lower face is: joined into one clip, two opposite outlines leave a hole where they overlap.) */
function patchPts(e: EyeSpot, inner: 1 | -1, ps: number): Pt[] {
  const P = FM.patch, k = clamp(e.rx / FM.eye.rx, .13, 1), top = e.ry + P.up, bot = e.ry + P.down, pts: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const a = -inner * (i / 48) * TAU, s = Math.sin(a), dy = (s < 0 ? top : bot) * s, [uIn, uOut] = patchSpan(dy, e.rx, e.ry, ps, k);
    pts.push([e.x + inner * (Math.cos(a) >= 0 ? uIn : -uOut), e.y + dy]);
  }
  return pts;
}

/** The nose at G's yaw (reference 01: a rounded heart, deeper than a flat triangle, its point running into the
 * philtrum): turned, its near side stays whole and its far side shortens, never sheared (reference 02). */
function noseSize(G: FaceGeo) {
  const profile = smootherstep(54, 90, G.yaw);
  const k = G.nose.w / 31 * (1 - .09 * profile);
  return { profile, k, far: lerp(1, .42, G.ps ** 1.5) };
}
function nosePath(G: FaceGeo) {
  const N = G.nose, { profile, k, far } = noseSize(G);
  const visible = G.away ? 1 - smootherstep(.11, .37, G.away) : 1;
  const P = (x: number, y: number): Pt => [
    N.x + (x < 0 ? x : x * far) * k + (y > 8 ? 3 * G.ps * (1 - .8 * profile) * visible : 0),
    N.y + y * (1 - .19 * profile) * visible,
  ];
  return smooth([P(-15.5, -3.5), P(-9.5, -8), P(0, -8.9), P(9.5, -8), P(15.5, -3.5), P(10.4, 4.3), P(0, 9.5), P(-10.4, 4.3)], true, 0.62);
}
/** One contour from cheek to chin. The pad widens under the near eye
 * through a turn. Its far side wraps under the short, projecting snout.
 * A union of a chin and three separate ovals left little corners here. */
function lowerFace(G: FaceGeo) {
  const p = G.ps, e = G.eyes[0]!, turn = smootherstep(.02, .78, p);
  const left = lerp(-71, e.x - 16, turn), right = 71 + p * (46 + G.fwd);
  const x = G.nose.x - 11 * p, y = G.nose.y - 9.5 + 7.4 * turn;
  // At the side the gaze moves past the jaw. Turn the cream back
  // under the cheek before the eye can drag it into a vertical seam.
  const side = smootherstep(.68, .995, p);
  const u = lerp(left, 21, side), v = -33 + 3 * turn + .51 * G.drop + 4 * side;
  return profile([
    [x, y],
    [lerp(lerp(x, left, .27 + .31 * turn), x - 31, side), y - 9 + 11 * turn - side,
      u + 5 * side, -56 + 4 * turn + .83 * G.drop + 2 * side, u, v],
    [u - 4 * side, -12 + 3 * side, lerp(lerp(left, 28 * p, .47), 10, side), 1.7, 28 * p, 1.7 + 1.5 * turn],
    [right - 24, 1.7 + 1.5 * turn, right, -15, right, -33],
    [right, -56 + 2 * turn + .68 * G.drop, lerp(x, right, .27 + .30 * turn), y - 9 + 6 * turn, x, y],
  ], 16);
}
/** Carry a path on through these points, in one smooth curve. */
const flow = (p: Path2D, pts: readonly Pt[]) => through({ moveTo() {}, bezierCurveTo: (...a) => p.bezierCurveTo(...a) }, pts, false, .5);
/** The golden cheeks (01), one band of fur round the lower face from one side to the other. Its top rises from the points
 * of fur behind each cheek, dips under the eye and runs to the nose. The points themselves lie on the contour of a head
 * that faces us. As it turns they come round into the picture, a jagged edge on the darker fur behind (`inset` 0 the
 * whole band, 1 the round of the cheek inside it). */
function cheekPath(G: FaceGeo, eyes: readonly EyeSpot[], at: ReturnType<typeof markOf>, inset: 0 | 1): Path2D {
  const N = G.nose, low = .25 * G.drop, half = (side: -1 | 1): Pt[] => {
    const e = eyes[side < 0 ? 0 : 1]!, m = (phi: number, y: number) => at(side * phi, y + low), d = -side;
    // under the eye, a little below where it ends, and up to the side of the nose
    const under = (u: number, v: number): Pt => [e.x + d * u * e.rx, e.y + v * e.ry];
    return inset
      ? [m(86, -44), m(79, -57), m(64, -66), under(-.62, 1.08), under(.1, 1.27), under(.8, 1.2), [N.x + side * 16, N.y + 1]]
      : [m(104, -69), m(91, -79), m(74, -84.5), under(-.74, .68), under(-.06, .86), under(.8, .88), [N.x + side * 13, N.y - 7]];
  };
  const p = new Path2D(), near = half(-1), far = half(1).reverse();
  p.moveTo(...near[0]!);
  flow(p, [...near, ...far]);
  // down behind each cheek: two more points of fur, then round under it to the jaw
  const back = (side: -1 | 1): readonly (readonly [Pt, Pt])[] => {
    const m = (phi: number, y: number) => at(side * phi, y + low);
    return inset
      ? [[m(92, -30), m(87, -17)], [m(80, -4), m(56, 0)]]
      : [[m(99, -66), m(96, -61.5)], [m(101, -59.5), m(105.5, -54)], [m(100, -52), m(97.5, -48)], [m(101, -45), m(103.5, -39)], [m(102.5, -12), m(80, 2)]];
  };
  for (const [by, to] of back(1)) p.quadraticCurveTo(...by, ...to);
  p.quadraticCurveTo(...at(0, 12), ...back(-1).at(-1)![1]);
  // (the near side the other way, from the jaw up to its first point)
  const near2 = back(-1);
  for (let i = near2.length - 1; i >= 0; i--) p.quadraticCurveTo(...near2[i]![0], ...(i ? near2[i - 1]![1] : near[0]!));
  p.closePath();
  return p;
}
/** How much of the cream the cheeks take when a character doesn't say. */
const CHEEK_CREAM = .06;
/**
 * The head at G's yaw, its origin the neck. One face for every angle, reference 01's, turned: a cream patch round each
 * eye, golden cheeks that run back to their points of fur, a small cream muzzle, the fur coming down between the eyes
 * to the nose. Nothing appears, fades or changes colour on the way round. What the front doesn't show is the darker
 * coat behind the cheeks, which comes round the contour with them. The eyes, brows and mouth are drawn on top.
 */
function paintHeadAt(c: C2, f: FurPalette, G: FaceGeo, eyes: EyeSpot[], crown: Crown = true, creamCheeks = CHEEK_CREAM) {
  const T = ramp(f), ps = G.ps, L = headLobes(G), hull = headHull(G, L), parts = headOutline(G, crown, L, hull), head = union(...parts);
  // The fur tips belong to the silhouette. Repeating each of them on the
  // inside left a row of little moving triangles in the cheek shadow.
  const edge = outside(parts[0]!), at = markOf(G, hull), N = G.nose, away = G.away ?? 0, front = 1 - smootherstep(0, .3, away);
  const lock = crown ? parts[parts.length - 1]! : undefined;
  furMass(c, f, head, -196, 4);
  c.save(); c.clip(head);
  // The coat: light over the crown, a deeper brow under the lock, shade under the jaw.
  crescent(c, edge, T.lit, -5 * ps, 12);
  const [bx, by] = at(0, -164);
  gradE(c, bx, by - 6, 107, 122, [[0, css(T.plane, .3 * front)], [1, css(T.plane, 0)]]);
  crescent(c, edge, mixs(T.mid, T.plane, .9), 2 * ps, -5.5);
  if (ps > .2 || away) {
    // The back of the skull, a step deeper. Its edge runs from behind the ear to the jaw.
    const nape = new Path2D();
    nape.moveTo(...at(-132, -180));
    flow(nape, [at(-132, -180), at(-130, -152), at(-126, -116), at(-121, -80), at(-113, -48), at(-97, -20), at(-70, 2)]);
    nape.lineTo(-20, 40); nape.lineTo(-190, 40); nape.lineTo(-190, -220); nape.closePath();
    c.save(); c.clip(nape); c.globalAlpha *= smootherstep(.2, .42, ps + away);
    gradL(c, -40, -168, -84, -20, [[0, css(T.plane, .3)], [.5, css(T.plane, .8)], [1, mixs(T.plane, T.crease, .62)]]);
    c.restore();
    const [nx, ny] = at(-116, -36);
    c.save(); c.globalAlpha *= smootherstep(.2, .55, ps + away);
    gradE(c, nx, ny, 88, 84, [[0, css(T.crease, .5)], [.5, css(T.plane, .34)], [1, css(T.plane, 0)]]);
    c.restore();
  }
  if (lock && away) {
    // From behind, the tips stand in the light of the crown.
    c.save(); c.clip(edge, 'evenodd');
    c.fillStyle = mixs(T.lit, T.rim, .3); c.fill(lock);
    c.restore();
  }
  if (crown) {
    const on = onLock(G, L.skull, crown), P = (d: readonly (readonly V3[])[]) => {
      const p = new Path2D();
      for (const [a, ...rest] of d) {
        p.moveTo(...on(a!));
        for (let i = 0; i < rest.length; i += 2) p.quadraticCurveTo(...on(rest[i]!), ...on(rest[i + 1]!));
        p.closePath();
      }
      return p;
    };
    const [x, y] = on([0, 0, 0]), [u, v] = on([3, 36, 60]);
    c.save(); c.globalAlpha *= front;
    // What the lock throws on the brow, then the lock itself: the coat's own light where it leaves the skull, so nothing
    // shows of its root, brighter toward the tips and in shade down to its point.
    c.fillStyle = css(T.plane, .5 - .2 * ps);
    c.fill(P([[[-19, 12, 2], [-12, 22, 26], [-5, 27, 44], [0, 36, 56], [4, 46, 70], [9, 32, 56], [25, 17, 28], [12, 14, 20], [-19, 12, 2]]]));
    c.clip(lock!);
    const tip = on([9, -19, 21])[1], down = v - 4 - tip, stop = (at: number) => clamp((at - tip) / down);
    gradL(c, x, tip, lerp(x, u, .8), v - 4, [[0, mixs(T.lit, T.rim, .6)], [stop(y - 3), T.lit], [stop(y + 9), mixs(T.lit, T.mid, .45)], [stop(y + 20), T.mid], [1, mixs(T.mid, T.plane, .75)]]);
    // the partings run down from between the blades, thin and tapering
    c.fillStyle = css(T.plane, .6);
    c.fill(P([[[-5, -1.5, 4], [-2.5, 9, 20], [-4, 25, 44], [0, 10, 22], [-5, -1.5, 4]], [[4.5, -5.5, 13], [9, 8, 28], [6, 28, 52], [12.5, 9, 30], [4.5, -5.5, 13]]]));
    c.fillStyle = mixs(T.rim, f.tailStrand, .3);
    c.fill(P([[[-5, -1.5, 4], [-4.5, -12, 7], [9, -19, 21], [-.5, -11, 11], [-5, -1.5, 4]], [[4.5, -5.5, 13], [11, -10, 18], [23, -12, 33], [12, -7, 21], [4.5, -5.5, 13]]]));
    c.restore();
  }
  if (away) {
    const w = smootherstep(.03, .66, away), u = ps * 28;
    // One round of fur from behind: the light over the crown and the shade along the jaw.
    c.save(); c.globalAlpha *= w;
    c.translate(u, 0);
    c.fillStyle = css(mixs(T.mid, T.lit, .7), .6);
    c.fill(fixedPath('M-150 -98 C-98 -76 -62 -66 -28 -64 Q-40 -74 -45 -87 Q-22 -67 8 -65 C58 -66 104 -88 150 -128 V-240 H-150Z'));
    c.fillStyle = css(mixs(T.mid, T.plane, .86), .82);
    c.fill(fixedPath('M-150 -62 C-112 -28 -66 -15 -8 -13 C46 -13 98 -28 150 -70 V40 H-150Z'));
    c.restore();
    if (away >= .63) { c.restore(); return head; }
    c.clip(temple(away));
  }
  // Each socket, near and far: a fringe of gold on the side of the nose, then the patch, cream and a little deeper up
  // under the brow. The far one lies beyond the bridge of the nose.
  const k = clamp(creamCheeks), gold = mixs(T.lit, T.rim, .62);
  for (const i of [1, 0]) {
    const e = eyes[i]!, d = i ? -1 : 1;
    if (e.vis < .02) continue;
    c.save(); c.globalAlpha *= e.vis;
    if (i) {
      const beyond = new Path2D();
      beyond.moveTo(ridgeX(G, -200), -200);
      for (let y = -190; y <= 0; y += 10) beyond.lineTo(ridgeX(G, y), y);
      beyond.lineTo(400, 0); beyond.lineTo(400, -200); beyond.closePath();
      c.clip(beyond);
    }
    const x = N.x - d * 15, side = e.x + d * (e.rx + lerp(13, 21, i ? 0 : ps)), light = new Path2D();
    light.moveTo(e.x + d * e.rx * .5, e.y - e.ry - 14);
    light.bezierCurveTo(side - 2 * d, e.y - 26, side + d, N.y - 26 - 4 * ps, x, N.y - 8);
    light.lineTo(x, N.y + 10); light.lineTo(e.x, N.y + 10); light.closePath();
    c.fillStyle = gold; c.fill(light);
    c.clip(smooth(patchPts(e, i ? -1 : 1, i ? 0 : ps)));
    gradL(c, 0, e.y - e.ry - 22, 0, e.y + .7 * e.ry, [[0, mixs(T.cream, T.creamPlane, .1)], [.42, T.cream], [1, mixs(T.cream, T.creamLit, .5)]]);
    c.restore();
  }
  // The cheeks: a bright band along the top, the round of the cheek under it.
  c.save(); c.clip(cheekPath(G, eyes, at, 0));
  const honey = mixs(mixs(T.lit, T.mid, .12), T.cream, .94 * k), band = mixs(mixs(T.lit, T.rim, .74), T.creamLit, .9 * k);
  gradL(c, 0, -88 + .5 * G.drop, 0, -4, [[0, mixs(band, T.rim, .6)], [.4, band], [1, honey]]);
  c.save(); c.clip(cheekPath(G, eyes, at, 1));
  gradL(c, 0, -66 + .5 * G.drop, 0, 0, [[0, mixs(honey, band, .16)], [.45, honey], [1, mixs(honey, mixs(T.creamPlane, T.plane, .7 - .7 * k), .4)]]);
  c.restore();
  c.restore();
  // The tip of the snout catches the light above the nose, and it fades into the cheeks whatever their tone.
  gradE(c, N.x - 3 * ps, N.y + 1, 29, 20.5, [[0, mixs(gold, T.rim, .5)], [.36, mixs(gold, T.rim, .4)], [.7, css(gold, .8)], [1, css(gold, 0)]]);
  const lower = lowerFace(G).path();
  c.save(); c.clip(lower);
  gradL(c, N.x, -74, lerp(N.x, 0, .5), 2, [[0, mixs(T.cream, T.creamLit, .7)], [.5, T.cream], [1, mixs(T.cream, T.creamPlane, .3)]]);
  gradE(c, N.x - 20 * ps, -46, 74, 40, [[0, css(T.creamLit, .5)], [1, css(T.creamLit, 0)]]);
  // Its underside turns away along the jaw.
  crescent(c, outside(lower), mixs(T.cream, T.creamPlane, .62), 1.3 * ps, -6);
  c.restore();
  // The light comes round the contour, tapering out at the chin. It passes behind the lock.
  c.clip(ell(L.skull[0], -92, 190, 98));
  if (lock) c.clip(outside(lock), 'evenodd');
  crescent(c, edge, mixs(T.lit, T.rim, .8), -3.4 + ps, 1.4);
  crescent(c, edge, css(mixs(T.mid, T.rim, .72), 1 - .55 * ps), 3.4 - 1.4 * ps, 1.4);
  c.restore();
  return head;
}
/** Eye whites stay in their sockets. Only the irises track a target. The top and bottom
 * edges meet at the same curve when shut, so a blink works even over a raised cheek. */
function paintEyesAt(c: C2, f: FurPalette, G: FaceGeo, ex: Expr, p: SqPose, glasses: boolean, lights?: EyeLight, cell = 0) {
  const lift = clamp(ex.lidL + LIDS.cheek * ex.cheek);
  const blink = clamp((1 - p.eye) / LIDS.shut);
  const wide = eyeWidth(p, ex);
  const turnEye = smootherstep(0, 49, G.yaw);
  // A downward glance (08) brings the brow down onto the patch and
  // tucks the light under the lid. Keep an acted furrow in charge.
  const down = smootherstep(-.02, .596, ex.lookY) * (1 - clamp(Math.abs(ex.slant) + .78 * Math.abs(ex.asym)));
  for (const [j, e] of G.eyes.entries()) {
    if (e.sx < 0.015 || !e.vis) continue;
    const inner = e.inner, asym = inner * ex.asym;
    const heavy = clamp(ex.lidU + 0.29 * asym);
    const rx = FM.eye.rx * e.sx * wide * .97, ry = FM.eye.ry * e.sy * wide;
    const shut = Math.max(blink, smootherstep(0.45, 0.67, lift));
    const smile = smootherstep(0.12, 0.8, lift);
    // Foreshorten the whole eye as it comes around the turn, including its lash.
    c.save(); c.translate(e.x, e.y); c.globalAlpha *= e.vis;
    c.scale(rx / 29, ry / 32);
    const slant = inner * ex.slant * 9 * (1 - shut);
    const pleased = smoothstep(.05, .6, ex.smile) * (1 - down);
    const y = lerp(11, -2, smile);
    const apex = lerp(5, -11, smile);
    const top = lerp(-28.9 + 2 * down + 38 * heavy, y + apex, shut);
    const bottom = lerp(26.8 - 23 * lift - 17 * smootherstep(.24, .64, lift), y + apex, shut);
    const corner = lerp(6 + 7 * lift + 8 * heavy, y, shut);
    const w = lerp(29.6, 23, shut);
    // Cubics meet at the corners. A narrow highlight in the brown iris rolls
    // out of sight under the lid, without moving the whole eye across the face.
    const upper = (path: Path2D, rise: number) => {
      const h = (4 * top - corner) / 3 - rise;
      path.bezierCurveTo(-w, h + .9 * slant, w, h - .9 * slant, w, corner - slant);
    };
    const socket = new Path2D();
    socket.moveTo(-w, corner + slant); upper(socket, 0);
    // The lower lid lies against the cheek, which rises toward the nose.
    const low = (4 * bottom - corner) / 3, tilt = inner * (1 - shut) * 3.8;
    socket.bezierCurveTo(w, low - tilt, -w, low + tilt, -w, corner + slant);
    if (shut < 0.998 && top < bottom) {
      c.save(); c.clip(socket);
      gradL(c, 0, top, 0, bottom, [[0, mixs(f.scleraShade, f.iris, .18)], [.251, mixs(f.sclera, f.scleraShade, .15 + .57 * down)], [.44, mixs(f.sclera, f.scleraShade, .47 * down)], [1, f.sclera]]);
      // Both eyes turn towards the same destination. On the full front
      // they meet just inside centre. At 42 degrees the white shows at
      // the temple, with the far iris still clear of the bridge.
      const forward = lerp(9.12 * inner, j ? -.68 : 9.74, turnEye);
      const gaze = clamp(ex.lookX, -1, 1);
      // Head-on, the resting pupils sit either side of the nose.
      // As they look across the face the far eye catches up with
      // the leading one. Keep convergence for a close mark.
      const drift = (.42 + .51 * (1 - turnEye) * (2 - Math.abs(gaze))) * gaze * gaze;
      const raw = lerp(forward * (1 - drift) + 16 * gaze, inner * 14, clamp(ex.converge ?? 0));
      const dy = 2.4 + (13 - 1.6 * down) * clamp(ex.lookY, -1, 1);
      const dx = softLimit(raw, 19.73 - .0126 * (dy - 1.6) ** 2, .714);
      // Keep the far iris legible as the socket narrows.
      const near = j ? turnEye : 0, irisX = 24 + 6.2 * near, irisY = 25.4 + 1.6 * near;
      c.save(); c.clip(ell(dx, dy, irisX, irisY));
      // Centre the reflected colour above the iris. The lower
      // crescent travels with the gaze and narrows at the lid.
      wash(c, c.createRadialGradient(dx, dy - 7, 6, dx, dy - 7, irisY + 7), [
        [0, f.eye], [.58, f.iris], [.83, f.irisRing], [.91, mixs(f.irisRing, f.shade, .19)], [1, mixs(f.eye, f.iris, .41)],
      ], () => c.fillRect(-32, -40, 64, 80));
      c.fillStyle = mixs(f.eye, '#000000', .6);
      c.fill(ell(dx + 2 * inner, dy - 2.7 + 2.01 * down, 17 + 7.9 * near, 18 + 2.5 * near));
      // (the iris clips the full gradient)
      for (const [at, edge, mid, out] of lights?.[j] ?? []) gradE(c, dx + 16 * Math.cos(at), dy + 16 * Math.sin(at), 8, 14, [[0, edge], [.48, mid], [1, out]], at, true);
      // The cornea turns less than the iris. Let the light roll
      // in from the corner without pulling it along with a blink.
      const gy = dy - 16.31 + 7.01 * smootherstep(5, -10, dy);
      const gleam = j ? 0 : down * smootherstep(-4, 16, dx);
      const gx = dx + 7.4 - turnEye * (j ? 1 + .097 * dx : 2.4 + .12 * dx) - 9.19 * gleam;
      // The far socket meets the skull's edge. Stop its light sooner.
      const glint = softLimit(gx, (j ? 21.5 - 6 * turnEye : 22.5) - .0215 * (gy + 1) ** 2, .8);
      // A glint at the corner of four blocks can lose all four votes.
      // Keep the light inside the iris as the lids close over it.
      const bead = Math.min(11, .94 * cell), inset = .34 * smootherstep(4, 12, cell);
      c.fillStyle = f.glint;
      c.fill(ell(lerp(glint, dx, inset), lerp(gy, dy, inset), Math.max(bead, 5.4 + 2 * near - 1.36 * down + 1.63 * gleam),
        Math.max(bead, 5.5 - 1.47 * down - .64 * gleam), .61 - .13 * gleam));
      // The room behind us, faint on the other side of the iris.
      c.fillStyle = css(f.glint, .34 * (1 - down));
      c.fill(ell(dx - 10.5, dy + 11.5, 3.6 + near, 2.1, -.7));
      c.restore(); c.restore();
    }
    // A single tapered stroke along the upper lid.
    const lid = new Path2D();
    const rise = lerp(7, Math.max(5.2, Math.min(12, cell)), shut);
    lid.moveTo(-w, corner + slant); upper(lid, rise);
    const h = (4 * top - corner) / 3;
    lid.bezierCurveTo(w - 3.2, h - 0.9 * slant + 0.4, -w + 3.2, h + 0.9 * slant + 0.4, -w, corner + slant);
    c.fillStyle = mixs(f.lid, f.eye, .86); c.fill(lid);
    // One lash at the outer corner, the same from every side.
    const flick = (.62 - .16 * pleased - .36 * down) * (1 - shut);
    if (flick > 0) {
      // Ride the upper lid. Take the same point on both outer
      // corners, accounting for the cheek and the slope of a frown.
      const t = j ? .807 : .174, u = 1 - t, mid = 3 * t * u;
      const x = w * (t - u) * (1 + 2 * t * u);
      const y = corner * (1 - mid) + (h - .55 * rise) * mid + slant * (u - t) * (1 + 1.7 * t * u);
      c.save(); c.translate(x, y); c.scale(inner * flick, flick);
      c.fill(blade([-1, 4], [3, -3], [j ? -10 - 10 * turnEye : -9, -6], .19));
      c.restore();
    }
    // The brow (01, 08): a slim warm arch along the top of the patch under a ridge of pale fur, the same from every side.
    // Pressed (a firm look, a narrowed eye, a doubt) it lies straight and low along the lid, as thick as it was. An arch
    // that only tilted looked mild whatever the rest of the face did.
    {
      const acts = clamp(Math.abs(ex.slant) + Math.abs(ex.asym)), stern = .8 * clamp(-1.25 * ex.slant);
      const press = clamp(-1.1 * ex.slant + (1.2 * heavy * clamp(1 - 2 * ex.slant) + .4 * Math.max(0, asym)) * clamp(1 + 1.5 * ex.lookY));
      c.save();
      const high = -52.6 - .45 * Math.min(0, G.drop) + (glasses ? -4 : 15 * heavy) + 6 * asym - 3 * ex.wide + 9 * stern + 5 * down;
      let along = 0, broad = 1.06 - .16 * down - .08 * pleased;
      if (j) {
        // The far one comes to the edge of the head on a turn, and stays on the skull there: short, but whole enough
        // to read (02). Left where the eye is, all but a hair of it went round the edge.
        const [u, v, a, b] = headLobes(G).skull, edge = u + a * Math.sqrt(Math.max(0, 1 - ((e.y + (high - 4) * ry / 32 - v) / b) ** 2));
        broad = Math.max(broad + .36 * turnEye, 9.5 * 29 / (25 * rx));
        along = Math.min(-14 * G.ps, ((edge - e.x) * 29) / rx - 25 * broad * .34);
      }
      c.translate(along, high);
      c.rotate(-0.33 * inner * ex.slant);
      c.scale(inner, 1);
      c.scale(broad, .88 - .16 * pleased - .24 * (1 - press) * acts * clamp(-ex.slant) + .12 * acts - .2 * down);
      const bend = (y: number) => lerp(y, -3, .62 * press);
      const left = bend(15), right = bend(8), a = bend(-13), b = bend(-24);
      const under = -14 + .75 * (a + b + 37) - (left + right - 23) / 4;
      const arch = (to: Path2D, up: number) => { to.moveTo(-25, left - up); to.bezierCurveTo(-18, a - up, 5, b - up, 24, right - up); };
      const ridge = new Path2D(); arch(ridge, 4.5);
      ridge.quadraticCurveTo(-4, under - 1, -25, left - 4.5);
      c.fillStyle = mixs(f.light, f.tailStrand, .42); c.fill(ridge);
      const hairs = new Path2D(), thick = (from: number, to: number) => lerp(from, to, .56);
      arch(hairs, 0);
      hairs.bezierCurveTo(5, thick(b, lerp(right, under, 2 / 3)), thick(-18, -32 / 3), thick(a, lerp(left, under, 2 / 3)), -25, left);
      c.fillStyle = mixs(f.earFold, f.lid, .18); c.fill(hairs);
      c.restore();
    }
    c.restore();
    if (ex.cheek > 0) {
      c.save(); c.globalAlpha *= 0.25 * ex.cheek;
      gradE(c, e.x - inner * 7, e.y + 34, 21 * e.sx, 11, [[0, f.blush], [1, css(f.blush, 0)]]);
      c.restore();
    }
  }
}
function paintMouthAt(c: C2, f: FurPalette, G: FaceGeo, ex: Expr, p: SqPose, link: boolean, cell = 0) {
  const turnEye = smootherstep(0, 49, G.yaw);
  const side = smootherstep(34, 80, G.yaw);
  // The centre stays under the nose as the far corner rounds the muzzle.
  // Change the curvature and separation of the lips on the same path for the
  // whole word or smile. Its tongue is cut to that opening.
  const open = clamp(Math.max(p.mouth, ex.open)), round = clamp(Math.max(ex.round, p.mouth * smootherstep(1, 1.2, p.eye)));
  const smile = clamp(ex.smile, -1, 1), flat = clamp(ex.flat);
  const M = G.mouth, N = G.nose;
  const x = M.x - 1.69 * G.ps + 3 * ex.asym - (8 * round + 4 * open + 4 * side * open) * G.ps;
  const level = M.y - 2.2 * G.ps - 5.2 * side + 2 * round - 2 * open;
  const span = lerp(lerp(29.1 + 3 * smile - 1.3 * turnEye, 15, flat), 9.5, round);
  const near = span * M.sx * (1 + 0.86 * G.ps), far = span * M.sx * (1 - .95 * G.ps);
  const turn = smootherstep(0, 72, G.yaw);
  // At six to eight blocks across, the cheeks of a front smile
  // need an extra half step to read as two separate curves.
  const bow = Math.min(7, .65 * cell) * (1 - turnEye) * (1 - open) * (1 - flat) * (1 - round)
    * (1 - ex.wavy) * smootherstep(-.48, 0, smile);
  const rise = (4.39 + 4 * smile - 4 * flat - 6 * Math.max(0, -smile) - 10 * ex.wavy) * (1 - round) + .48 * bow;
  const centre = lerp(0, 8.55, turn) * (1 - round) - round * (1 + 12 * open);
  const arc = (6.01 + .63 * turn - 12 * Math.max(0, -smile)) * (1 - flat) * (1 - ex.wavy) * (1 - round) * (1 - open) + bow;
  const cornerLift = turnEye * (1 - flat) * (1 - round) * (1 - ex.wavy) * (1 + Math.min(0, smile));
  // Turned, the middle of the lips hangs under the nose. The corner on the cheek goes down with it unless the mouth
  // smiles. Left up there, every flat or unhappy mouth ran uphill, and that is a smile.
  const down = clamp(Math.max(1.7 * flat, ex.wavy, -1.4 * smile) - Math.max(0, smile)) * (1 - round) * (1 - open);
  const firm = turnEye * down, lifted = (y: number) => Math.min(y, y * (1 - firm));
  const endN = -lifted(rise) - (3.64 + 3.01 * open) * cornerLift * (1 - firm) + (centre + 4.6 * turnEye * clamp(-smile)) * down + 1.5 * firm * flat + 1.8 * ex.asym;
  const endF = lerp(-rise * (1 - turn), centre + .31 - rise * .32, turnEye * (1 - open) * (1 - round)) - 1.8 * ex.asym;
  const short = far * (1 - .31 * cornerLift * (1 - open));
  const rx = (lerp(short, near, round) + 2 * side * (1 - round)) * (1 - .82 * side * (1 - round) * (1 - open));
  // Open the lips inside the available cheek. The muzzle
  // foreshortens as it turns away and the nose leads a nod.
  // Keep the top of a round vowel a little below its tip.
  const sy = (1 - G.drop * (.007 + .011 * open)) * (1 - .285 * side * open);
  const y = Math.max(level + 2.47 * (1 - side) * (1 - round) * (1 - open), N.y + 13.33 - sy * centre);
  // The closed smile can be a quarter of one block on the cast
  // sheet. Widen the same curve in local space as the grid gets
  // coarser. The fill takes over when the lips part.
  const line = Math.min(10, .82 * cell) * (1 - smootherstep(.04, .62, open));
  if (link && !G.away && round < 1 && side < 1 && open < 1) {
    const stem = new Path2D();
    stem.moveTo(N.x + 2 * G.ps, N.y + 5);
    stem.quadraticCurveTo(N.x + 2 * G.ps, y - 2, x, y + sy * centre);
    c.save(); c.lineCap = 'round'; c.lineWidth = Math.max(1.8, .8 * line); c.strokeStyle = f.nose;
    c.globalAlpha *= (1 - round) * (1 - side) * (1 - open); c.stroke(stem); c.restore();
  }

  c.save(); c.translate(x, y);
  c.scale(1, sy);
  const lip = new Path2D();
  lip.moveTo(-near, endN);
  const h1 = lifted(arc) + 6 * ex.wavy + centre - .7 * firm * flat, h2 = lifted(arc) - 6 * ex.wavy + centre;
  lip.bezierCurveTo(-near * lerp(.85, 1, round), lerp(h1, .6 * centre, round), -near * lerp(.28, .55, round), h2 + 4 * cornerLift * (1 - open) * (1 - firm), 0, centre);
  const farArc = arc * (1 - .51 * cornerLift) + centre;
  lip.bezierCurveTo(rx * lerp(.32, .55, round), farArc, rx * lerp(.78, 1, round), lerp(farArc, .6 * centre, round), rx, endF);
  c.strokeStyle = f.nose; c.lineCap = 'round'; c.lineWidth = Math.max(lerp(2.2, 1, open), line);
  c.stroke(lip);
  if (cornerLift > 0) {
    c.fillStyle = f.nose;
    c.fill(ell(-near, endN, 3.1 * cornerLift, 1.3, -.54));
    c.fillStyle = css(f.creamShade,.137 * cornerLift * (1 - smootherstep(0, .34, open)));
    c.fill(wedge([-near * .58, 15], [-near * .38, 21], [-near * .19, 17], 1.6));
  }
  if (open > .001) {
    const depth = open * (29 - 5 * round) + centre + round * (2 + 9 * open);
    const base = Math.max((endN + endF) / 2 + 3, depth);
    const bottom = new Path2D(lip);
    const spread = lerp(.66, 1, round);
    bottom.bezierCurveTo(rx * spread, base * 1.24, -near * spread, base * 1.24, -near, endN);
    c.save(); c.globalAlpha *= smootherstep(0, .14, open);
    c.clip(bottom);
    c.fillStyle = f.mouthIn; c.fill(bottom);
    c.fillStyle = mixs(f.inner, f.mouthIn, .2);
    c.fill(ell((rx - near) / 2, base * .85, (near + rx) * .32, Math.max(.5, (base - centre) * .38)));
    c.restore();
  }
  c.restore();
}
/** An ear is a warm shell with the cup of its inside in it, two parts, one colour from every side. The near one shows
 * its cup all the way round to the profile. On the far one the cup narrows toward the outer edge as it turns from us
 * (01, 07), so there is never a second drawing to fade into. */
const EAR_LENGTH = 103;
const EAR = 'M-24 6 C-41 -26 -30 -62 -9 -90 L-9.4 -94.5 Q-6 -91 -4 -98 L-3.3 -101.6 Q-2.4 -104.6 1.8 -101 C25 -80 46 -36 24 6 Q0 14 -24 6Z';
function paintEar(c: C2, f: FurPalette) {
  const T = ramp(f), outer = new Path2D(EAR);
  c.save();
  c.clip(outer);
  gradL(c, -23, -112, 26, -6, [[0, mixs(T.lit, T.rim, .47)], [.31, mixs(T.mid, T.lit, .3)], [.72, T.mid], [1, mixs(T.mid, T.plane, .8)]]);
  c.fillStyle = css(T.rim, .86);
  c.fill(new Path2D('M-4 -104 C19 -83 22 -70 27 -55 L22 -61 Q28 -49 33 -31 L41 -66 Z'));
  crescent(c, outside(outer), T.rim, 1.7, 2.1);
  c.restore();
}
/** The line from the foot of the cup to its tip, which its drawing stands on: the cup narrows square to it. */
const CUP = { foot: [-14, 5] as Pt, lean: Math.atan2(11, 96) };
function paintEarCup(c: C2, f: FurPalette) {
  c.save();
  c.rotate(-CUP.lean); c.translate(-CUP.foot[0], -CUP.foot[1]);
  c.clip(new Path2D('M-14 5 C-37 -20 -27 -60 -3 -91 C10 -71 16 -45 12 -20 C10 -7 1 4 -14 5Z'));
  // The crease starts at a point and widens into a small
  // return at the bottom, leaving the warm inside exposed.
  gradL(c, -12, -72, 17, -16, [
    [0, mixs(f.ear, f.inner, .52)], [.6, mixs(f.ear, f.inner, .36)], [1, mixs(f.ear, f.inner, .1)],
  ]);
  c.fillStyle = mixs(f.earFold, f.ear, .085);
  c.fill(new Path2D('M-3 -91 C4 -72 7 -49 4 -29 C-1 -39 -12 -39 -16 -28 C-20 -17 -18 -4 -11 7 L22 9 L18 -95Z'));
  c.restore();
}
/** How much of an ear's cup shows, and how far toward the ear's edge it moves as it closes. */
function cupOf(G: FaceGeo, far: boolean): [number, number] {
  const from = (far ? 6 : -30) * D2R, open = roundedFloor(Math.cos(from + turnOf(G)) / Math.cos(far ? from : from + PROFILE * D2R), 0, .08);
  return far ? [open, -7] : [G.away ? open : 1, 9];
}
/** Points scaled across by the body's width. */
const slimX = (pts: Pt[], slim: number): Pt[] => pts.map(([x, y]) => [x * slim, y] as Pt);
/** The hind paws' tone: a step darker than the lit fur (reference 01, 02: they read as their own shapes against the
 * haunch). A forepaw grades to nearly this at its fingers from the arm's own tone at its wrist (paintPaw). */
const pawTone = (f: FurPalette) => { const T = ramp(f); return mixs(T.mid, T.plane, 0.62); };
/** The dark lines between fingers and toes. */
const digitTone = (f: FurPalette) => mixs(f.deep, f.lid, 0.3);
const WEDGE_STEPS = 10;
const wedgeBack = new Float64Array(2 * (WEDGE_STEPS + 1));
/** A tapered line (a filled wedge, thickest at `k` of the way, to a point at both ends) through three points: a
 * crease, the line between two fingers. */
function wedge(a: Pt, m: Pt, b: Pt, w: number, k = 0.45): Path2D {
  // Walk the quadratic once. Its tangent gives the normal directly.
  // Emit one side as we go and read back the other in reverse.
  const p = new Path2D();
  for (let i = 0; i <= WEDGE_STEPS; i++) {
    const u = i / WEDGE_STEPS, v = 1 - u;
    const x = v * v * a[0] + 2 * u * v * m[0] + u * u * b[0];
    const y = v * v * a[1] + 2 * u * v * m[1] + u * u * b[1];
    const dx = v * (m[0] - a[0]) + u * (b[0] - m[0]);
    const dy = v * (m[1] - a[1]) + u * (b[1] - m[1]);
    const half = .5 * w * (u < k ? Math.sin(Math.PI / 2 * (u / k)) : Math.cos(Math.PI / 2 * ((u - k) / (1 - k))));
    const h = half / (Math.sqrt(dx * dx + dy * dy) || 1);
    if (i) p.lineTo(x - dy * h, y + dx * h);
    else p.moveTo(x, y);
    wedgeBack[i * 2] = x + dy * h;
    wedgeBack[i * 2 + 1] = y - dx * h;
  }
  for (let i = WEDGE_STEPS; i >= 0; i--) p.lineTo(wedgeBack[i * 2]!, wedgeBack[i * 2 + 1]!);
  p.closePath();
  return p;
}
/** The body's drift, top to bottom (rig units from the seat point): every fur mass that lies on the body at rest takes
 * the same one, so a haunch drawn over the torso shows no seam where their edges meet. */
const BODY_Y: [number, number] = [-236, 14], BACK_Y: [number, number] = [-248, 14];
const BODY_DRIFT = 1;

/** The body from the side (facing right), its origin the seat point (the floor 16 under it): ONE pear, torso and
 * haunch in a single curve: narrow rounded shoulders under the head, the back swelling to the rump and the belly
 * forward to their widest two thirds of the way down, a slight tuck to a flat base. Behind the neck the back runs on
 * up under the head, a full nape that stays behind the tail's edge all the way: when the head nods or the body leans,
 * what shows between the head and the tail is the back, never a chink of the backdrop. */
const SIDE_BODY: Pt[] = [
  [12, -243], [54, -229], [76, -197], [86, -150], [97, -100], [101, -56], [91, -17], [64, 6], [22, 13], [-40, 14],
  [-78, 6], [-96, -22], [-99, -60], [-92, -104], [-77, -150], [-59, -194], [-42, -228], [-18, -243],
];
const SIDE_EDGE = smoothOutline(SIDE_BODY);
function bodyShape(slim: number): Path2D {
  return smooth(slimX(SIDE_BODY, slim));
}
/** The shade down the side body's back: a crescent inside the contour from the nape to the rump, which leaves the edge
 * itself a strip of lit fur against the tail. Below the rump's widest part it runs out to the contour, behind and under
 * the haunch. */
const bodyBackCore = (slim: number) => smooth(slimX([[-6, -250], [-26, -214], [-44, -172], [-52, -140], [-52, -119], [-46, -104], [-30, -94], [-14, -80], [-6, -56], [-6, -20], [-10, 10], [-10, 40], [-130, 40], [-130, -6], [-92, -40], [-88, -78], [-81, -112], [-69, -150], [-53, -191], [-37, -225], [-18, -244]], slim), true, 0.5);
/** The rear edge of the side body's cream, from the throat to the floor. */
const SIDE_CREAM: Pt[] = [
  [61, -250], [64, -214], [66, -202], [58, -186], [64, -191], [56, -167], [59, -172], [41, -128], [22, -98], [15, -66], [11, -36], [12, -8], [28, 16], [60, 34],
];
const SIDE_CREAM_LOOP: Pt[] = [...SIDE_CREAM, [140, 34], [140, -250]];
/** What a drawing fills instead of its own outline, and of its own cream, while he turns from one view into the next. */
interface Inside { shape: Path2D; cream?: Path2D }
/** One sweep from the nape over the rump to the foot. The haunch is told from the torso by the shade behind it and the
 * light along its own top, never by a line. */
function paintBody(c: C2, f: FurPalette, slim: number, as?: Inside) {
  const T = ramp(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const body = as?.shape ?? bodyShape(slim);
  furMass(c, f, body, BODY_Y[0], BODY_Y[1], { drift: BODY_DRIFT });
  c.save(); c.clip(body);
  // The flank falls away from the light down to the haunch. (No patch of light over the shoulder: the arm grows out of
  // the fur there and has to meet its tone.)
  gradE(c, 0, -94, 78 * slim, 44, [[0, css(T.plane, .56)], [.6, css(T.plane, .24)], [1, css(T.plane, 0)]]);
  c.save(); c.clip(bodyBackCore(slim));
  gradL(c, -20, -240, -62, -84, [[0, css(T.plane, .82)], [.45, T.plane], [1, mixs(T.plane, T.crease, .3)]]);
  c.restore();
  // The cream: the body's front from the throat to the floor, itself the front contour. Its rear edge is an S, two soft
  // points of fur on the chest and then back over the belly to the haunch, so it still shows past a resting arm.
  const belly = as?.cream ?? S(SIDE_CREAM_LOOP);
  c.fillStyle = T.cream; c.fill(belly);
  c.save(); c.clip(belly);
  gradL(c, 18 * slim, -90, 62 * slim, -78, [[0, css(T.creamPlane, .62)], [1, css(T.creamPlane, 0)]]);
  // its lit lobe toward the front, its underside a crisp step down where it turns under to the floor
  c.fillStyle = T.creamLit; c.fill(S([[62, -214], [90, -176], [101, -120], [105, -70], [98, -30], [76, -18], [52, -28], [40, -60], [42, -104], [50, -150], [54, -190]]));
  c.fillStyle = mixs(T.creamPlane, T.cream, .25); c.fill(S([[6, 4], [36, -6], [66, -13], [96, -28], [140, -40], [140, 40], [0, 40]]));
  c.restore();
  c.restore();
}
/** The body from behind, three-quarter (facing right: the head turns right), its origin the seat point: the round
 * back narrowing to the shoulders, the wide rump on the seat, the near haunch a lobe low on the front side. */
const BACK_BODY: Pt[] = [
  [-108, -58], [-107, -116], [-93, -172], [-62, -219], [-14, -246], [36, -249], [76, -232], [102, -200], [116, -164], [114, -124],
  [115, -66], [102, -8], [40, 13], [-40, 14], [-80, 6], [-101, -20],
];
const BACK_EDGE = smoothOutline(BACK_BODY);
function backShape(slim: number): Path2D {
  return union(smooth(slimX(BACK_BODY, slim)), ell(2 * slim, -28, 102 * slim, 32));
}
const LAP = profile([
  [7,-22], [7,-70,44,-95,90,-95], [136,-95,153,-62,138,-23],
  [155,-29,166,-21,166,-10], [166,5,149,12,134,12], [51,12], [7,12,7,-22],
], 12);
const SUIT_LAP = profile([
  [7,-20], [7,-43,39,-54,87,-63], [136,-72,188,-67,188,-22], [188,8,144,12], [51,12], [7,12,7,-20],
], 12);

/** Seen from a chair. The thigh lies along the seat while its owner
 * leans over the desk. Its knee continues beyond the pear. */
function paintLap(c: C2, f: FurPalette, suit = false) {
  const T = ramp(f), g = GEAR;
  const thigh = (suit ? SUIT_LAP : LAP).path();
  c.save();
  c.fillStyle = suit ? g.suit : T.crease; c.fill(thigh);
  c.clip(thigh);
  if (suit) {
    gradL(c, 4,-1,161,-61, [[0, g.suit],[.58, mixs(g.suitLit,g.suit,.66)],[1, g.suitLit]]);
    c.fillStyle = g.suit;
    c.fill(new Path2D('M6 -4 C5 -37 99 -58 123 -54 C169 -47 94 -35 93 -31 Q83 -28 98 -27 Q166 -33 202 -19 L196 24H-4Z'));
    c.fillStyle = mixs(g.suitLit, g.stripe, .09);
    c.fill(new Path2D('M56 -56 Q101 -69 130 -68 Q186 -62 187 -22 C169 -71 102 -61 91 -57 Q76 -55 58 -49Z'));
    c.strokeStyle = css(g.suit, .75); c.lineWidth = 2.8; c.stroke(thigh);
  } else {
    gradL(c, 96,-92,58,16, [[0,mixs(T.mid,T.lit,.7)],[.3,T.mid],[.7,mixs(T.mid,T.plane,.5)],[1,T.plane]]);
    c.save(); c.clip(new Path2D('M64 -110 C52 -76 56 -34 88 -8 Q118 6 152 -18 L170 -110Z'));
    gradL(c, 112,-94,96,0, [[0,css(T.lit,.92)],[.6,css(mixs(T.mid,T.lit,.5),.7)],[1,css(T.mid,.4)]]);
    c.restore();
    c.fillStyle = css(T.plane,.62);
    c.fill(new Path2D('M2 -40 Q22 -4 82 -2 Q132 -2 166 -32 V26 H-1Z'));
    c.fillStyle = css(digitTone(f),.5); c.fill(wedge([10,-52], [22,-94], [84,-97],3.4,.5));
    // The far end of the foot peeks out from under the knee.
    c.fillStyle = T.rim; c.fill(wedge([91,-95],[160,-97],[137,-19],5,.51));
    c.fillStyle = T.plane; c.fill(wedge([140,-26],[121,8],[76,11],9,.38));
    c.fillStyle = T.mid; c.fill(new Path2D('M117 0 Q128 -8 139 -24 Q157 -34 172 -12 Q150 13 117 0Z'));
    c.fillStyle = T.lit; c.fill(wedge([138,-22],[156,-31],[163,-11],4,.48));
    c.fillStyle = T.crease;
    c.fill(wedge([134,-12],[144,-9],[141,8],2.3,.58));
    c.fill(wedge([145,-14],[157,-9],[153,6],2.4,.61));
  }
  c.restore();
}
function paintBack(c: C2, f: FurPalette, slim: number) {
  const T = ramp(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const body = backShape(slim);
  furMass(c, f, body, BACK_Y[0], BACK_Y[1], { drift: BODY_DRIFT });
  c.save(); c.clip(body);
  c.fillStyle = css(mixs(T.mid, T.lit, BACK_LIT.mix), BACK_LIT.alpha);
  c.fill(S([[-16, -262], [2, -230], [-2, -190], [-10, -140], [2, -96], [30, -60], [80, -46], [140, -60], [140, -262]]));
  // The shade gathers low on the far side and under the ribs, where
  // the haunch comes forward (03). It fades before the shoulders.
  c.clip(S([[-20, -250], [-44, -212], [-58, -168], [-62, -122], [-50, -78], [-18, -44], [30, -30], [84, -34], [84, 40], [-150, 40], [-150, -250]]));
  gradL(c, 4, -236, -34, -20, [[0, css(T.plane, .12)], [.42, css(T.plane, .5)], [1, css(T.plane, .92)]]);
  c.restore();
  c.save(); c.clip(body);
  crescent(c, outside(smooth(slimX(BACK_BODY, slim))), css(T.rim, .34), 2.2, 1.8);
  // the top of the shoulder the arm grows from, catching the light
  c.fillStyle = T.lit; c.fill(S([[60, -246], [84, -230], [104, -200], [117, -166], [108, -168], [96, -196], [78, -220], [58, -234]]));
  // a sliver of the cream chest along the front, from under the chin down to the lap: what shows of it between the
  // chin and the arm (wider under the chin, where the arm leaves it open)
  c.fillStyle = T.cream; c.fill(S([[66, -244], [82, -214], [93, -184], [99, -152], [103, -120], [106, -92], [126, -86], [140, -160], [120, -248]]));
  c.restore();
}
/** The back turned to us: the light lies on the shoulder and runs down the flank, the rump rolls under, and the head
 * and the plume each throw their own outline on it (`cast` fills them in the body's space). */
function paintRear(c: C2, f: FurPalette, slim: number, cast: () => void) {
  const T = ramp(f), body = backShape(slim);
  furMass(c, f, body, BACK_Y[0], BACK_Y[1], { drift: BODY_DRIFT });
  c.save(); c.clip(body);
  c.save(); c.scale(slim, 1);
  c.fillStyle = css(mixs(T.mid, T.lit, .8), .8);
  c.fill(fixedPath('M36 -260 C46 -214 70 -190 69 -150 C68 -120 72 -96 98 -78 Q120 -72 140 -84 V-260Z'));
  c.fillStyle = css(T.plane, .62);
  c.fill(fixedPath('M-130 -44 C-70 -14 40 -10 130 -66 V40 H-130Z'));
  c.restore();
  c.fillStyle = rearShade(f);
  cast();
  crescent(c, outside(smooth(slimX(BACK_BODY, slim))), css(T.rim, .34), 2.2, 1.8);
  c.restore();
}
/** The body from the front (reference 01), its origin the seat point: ONE pear, the shoulders about half as wide as
 * the haunches and starting under the cheeks, widest two thirds of the way down, a tuck to a flat base. The haunches
 * are shapes inside it (paintThighFront), their outer edge this outline. */
const FRONT_R: Pt[] = [[33, -244], [62, -224], [76, -196], [87, -170], [99, -146], [113, -122], [124, -100], [129, -80], [130, -62], [126, -40], [116, -19], [97, -4], [76, 2], [54, 5]];
// The knees travel separately. Stop the torso inside their arcs,
// so a diagonal band of the flank can't bridge a bent elbow to a knee.
const BREAST_R: Pt[] = FRONT_R.map(([x,y]) => [x - 22 * smootherstep(-194,-138,y) * (1-smootherstep(-104,-20,y)),y]);
/** The same breast at three-quarter (02, 07, 08), one x for each height in FRONT_R. The belly rounds forward. On our
 * side the back runs from the nape over the flank into the rump, one mass of fur with the haunch in front of it. */
const TURN_FAR = [31, 55, 67, 75, 84, 93, 98, 98, 94, 83, 67, 50, 36, 24];
/** ...and on a step, when the far haunch swings clear and no longer closes the space beside it. */
const STEP_FAR = [31, 55, 67, 75, 84, 95, 103, 107, 108, 103, 92, 77, 59, 41];
const TURN_NEAR = [36, 69, 88, 101, 113, 124, 133, 139, 141, 137, 126, 106, 82, 55];
const stepIn = (walk: number, y: number) => 1 - .31 * walk * smootherstep(-159,-48,y);
function frontPoints(walk: number, tuck: number, turn = 0): Pt[] {
  // At rest the two haunches fill the pear. On a step they travel
  // separately. Tuck the lower flanks in behind the moving knees.
  const side = (to: number[]) => FRONT_R.map(([x, y], i): Pt => [
    lerp(lerp(x, BREAST_R[i]![0], tuck), to[i]!, turn) * stepIn(walk, y), y,
  ]);
  const far = side(TURN_FAR.map((x, i) => lerp(x, STEP_FAR[i]!, walk))), near = side(TURN_NEAR);
  return [[-3 * turn, -247], ...far, [0, 11 - 6 * walk], ...near.map(([x, y]) => [-x, y] as Pt).reverse()];
}
/** What a vest hangs from: his back on our side, and beyond the far shoulder as wide as from the front. */
const coatPoints = (walk: number, turn: number): Pt[] => [
  [0, -247], ...FRONT_R, [0, 11],
  ...FRONT_R.map(([x, y], i): Pt => [-lerp(x, TURN_NEAR[i]! * stepIn(walk, y), turn), y]).reverse(),
];
// The lower tangents of the two breast drawings blend linearly.
const SEAT_FRONT = smoothOutline(frontPoints(0, 0)), SEAT_TUCK = smoothOutline(frontPoints(0, 1)),
  SEAT_TURN = smoothOutline(frontPoints(0, 0, 1));
function frontShape(slim: number, walk = 0, tuck = 0, turn = 0, bend: Bend = still): Path2D {
  return smooth(slimX(frontPoints(walk, tuck, turn), slim).map(bend));
}
const RUFF_NEAR = [35, 33.4, 32.6, 32.3, 32.2, 31.6, 31.4, 33, 37, 44, 53, 56, 49, 41, 36];
/** The ruff's hair tips over each shoulder (reference 02): where each leaves the edge, its length down it, and how far
 * its point stands out and hangs. Uneven, the longest in the middle. */
const RUFF_TIPS = { near: [[-209, 9, 4.2, 3], [-196, 13, 8.2, 5], [-178, 10, 5, 4]], far: [[-206, 11, 6.4, 4], [-190, 12, 8, 6], [-173, 8, 4, 3]] } as const;
function creamEdges(quarter: number, vest: boolean): [far: Pt[], near: Pt[]] {
  // the cream: a teardrop from the throat, about 0.6 of the shoulders at the chest and near half the haunches at the
  // belly, down to the floor between the hind paws. Keep the side smooth where a lifted shoulder reveals it.
  const edge: Pt[] = [
    [42, -242], [41, -219], [45, -208], [51, -196], [52.6, -181], [53.1, -167],
    [59, -155], [65, -136], [68, -119], [70, -100], [70, -72],
    [63, -37], [54, -12], [48, 9], [49, 30],
  ];
  // The belly rolls across the hidden leg to the far contour. On our side
  // the ruff, then a line down into the haunch.
  const vested = (y: number) => vest ? 1 - .48 * (1 - smootherstep(-162, -114, y)) : 1;
  const far = edge.map(([x, y]): Pt => {
    const k = smootherstep(-146,-77,y), r = smootherstep(-85,19,y);
    const q = -8 + 25 * smootherstep(-207, -137, y) + 4 * k - 14 * r;
    const top = quarter * 7 * smootherstep(-252, -209, y) * (1 - smootherstep(-183, -142, y));
    return [(x + q * quarter + top) * vested(y), y];
  });
  return [far, edge.map(([x, y], i): Pt => [-lerp(x, RUFF_NEAR[i]! + 29, quarter) * vested(y), y])];
}
function frontCream(slim: number, quarter: number, vest = false, bend: Bend = still) {
  const [far, near] = creamEdges(quarter, vest);
  const cream = smooth(slimX([...far, ...[...near].reverse()], slim).map(bend), true, .5);
  if (quarter >= .05 && !vest) ruff(cream, slim, far, near, quarter, bend);
  return cream;
}
/** The cream on the way from three quarters to profile, in the body's own space: its far edge slides out of sight, the
 * near one comes round to the front and its tips give way to the profile's. */
function turnedCream(slim: number, quarter: number, vest: boolean, v: number) {
  const [a, b] = creamEdges(quarter, vest), n = a.length, shift = 29 * quarter, edge = (loop: Pt[], i: number, j: number) => loop.slice(6 * i, 6 * j + 1);
  const front = closedLine([...a, ...[...b].reverse()]), side = SIDE_CREAM_LINE ??= evenly(edge(closedLine(SIDE_CREAM_LOOP), 0, SIDE_CREAM.length - 1), 72);
  const far = evenly(edge(front, 0, n - 1), 72).map(([x, y]): Pt => [lerp(x + shift, 150, v), y]);
  const near = evenly(edge(front, n, 2 * n - 1).reverse(), 72).map(([x, y], i): Pt => [lerp(x + shift, side[i]![0], v), lerp(y, side[i]![1], v)]);
  const top = edge(front, 2 * n - 1, 2 * n).map(([x, y], i): Pt => [lerp(x + shift, lerp(side[0]![0], 150, i / 6), v), lerp(y, side[0]![1], v)]);
  const cream = polyPath(slimX([...far, ...[...near].reverse(), ...top], slim));
  if (!vest) ruff(cream, slim, far, near, quarter * (1 - v), still);
  return cream;
}
let SIDE_CREAM_LINE: Pt[] | undefined;
/** A closed curve through the points, in six straight pieces from each to the next. */
function closedLine(pts: Pt[]) { const l: Pt[] = []; through(traceInto(l, 6), pts, true, .5); return l; }
/** `n` points along a line, evenly spaced. */
function evenly(line: readonly Pt[], n: number): Pt[] {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  let i = 1;
  return Array.from({ length: n }, (_, k) => {
    const d = (at[at.length - 1]! * k) / (n - 1);
    while (i < line.length - 1 && at[i]! < d) i++;
    return lerpP(line[i - 1]!, line[i]!, clamp((d - at[i - 1]!) / Math.max(1e-6, at[i]! - at[i - 1]!)));
  });
}
function ruff(cream: Path2D, slim: number, far: Pt[], near: Pt[], quarter: number, bend: Bend) {
  // (each tip a leaf: over its back in one curve to the point, and hollow underneath; wound as the outline is)
  const at = (side: Pt[], y: number) => {
    const i = Math.max(1, side.findIndex(p => p[1] >= y)), a = side[i - 1]!, b = side[i]!;
    return slim * lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1]));
  };
  for (const [side, tips, out] of [[far, RUFF_TIPS.far, 1], [near, RUFF_TIPS.near, -1]] as const)
    for (const [y, len, reach, hang] of tips) {
      const k = quarter * out * reach, x = at(side, y) - 3 * out, u = at(side, y + len) - 3 * out, px = at(side, y + len) + k, py = y + len + hang;
      const over = bend([at(side, y + .5 * len) + .72 * k, y + .55 * len]), under = bend([at(side, y + len) + .3 * k, y + .84 * len]);
      const from = bend([x, y]), tip = bend([px, py]), foot = bend([u, y + len]);
      cream.moveTo(...from);
      if (out > 0) { cream.quadraticCurveTo(...over, ...tip); cream.quadraticCurveTo(...under, ...foot); }
      else { cream.lineTo(...foot); cream.quadraticCurveTo(...under, ...tip); cream.quadraticCurveTo(...over, ...from); }
      cream.closePath();
    }
}
// Supporting lines on the inside of a bent arm. The same few
// slopes suffice in both directions. The offsets are scratch space
// for one stroke, consumed before the other arm is painted.
const SLOPES = [3.73, 1.73, 1, .67, .414, .199, 0, -.199, -.414, -.67, -1, -1.73, -3.73];
const NORMALS = SLOPES.map(x => Math.hypot(1, x));
const ELBOW = new Float64Array(SLOPES.length);
/** Where a point of the straight torso goes once the spine bends. */
type Bend = (q: Pt) => Pt;
const still: Bend = (q) => q;
type Chest = { root: Pt; lean: number; sy: number; quarter: number; bend?: Bend };

// Slide the edge of the cream or vest under the forearm, leaving
// room for the palm over an object. In torso coordinates the bib is
// wider across the belly, the panel widens below its armhole. A single
// bound for the widest point left a round cap on every raised arm.
function shoulderShift(
  knots: Knot[], joint: number, out: number, slim: number,
  body: Chest, vest: boolean, edge?: Float64Array
) {
  const c = Math.cos(body.lean), s = Math.sin(body.lean), q = body.quarter;
  let shift = 0;
  // Start inside the elbow. Interpolate the first centre so that
  // shortening the arm by one sample doesn't make the mask jump.
  const first = lerp(joint, knots.length - 1, .22);
  for (let i = Math.floor(first); i < knots.length; i++) {
    const n = knots[i]!, next = knots[Math.min(knots.length - 1, i+1)]!;
    const t = Math.max(0, first-i);
    const dx = lerp(n.x, next.x, t) - body.root[0], dy = lerp(n.y, next.y, t) - body.root[1];
    const reach = (i + t - first) / Math.max(1, knots.length - 1 - first);
    const y = c * dy - s * dx, r = lerp(n.r, next.r, t);
    // A full forearm crosses in front of the cream on the way out
    // of a shrug. Reserving a wrist width here cut a hole in the arm.
    const radius = lerp(vest ? 14 : r, Math.max(r, 21), smootherstep(0, .815, reach));
    const u = out * (c * dx + s * dy), v = (y + radius) / body.sy;
    const belly = smootherstep(-157, -85, v);
    const width = vest ? 56 + 23 * out * q + 86 * smootherstep(-177, -71, v)
      : out > 0
        ? 69 + 5 * q + (8 + 43 * q) * belly + 37 * q * smootherstep(-200, -149, v) * (1 - belly)
        : 70 - 9 * q + (5 + 16 * q) * belly;
    shift = Math.min(shift, u - radius - width * slim);

    // At each slope take the highest tangent across the whole
    // return stroke, a hair inside: the drawn sleeve runs a little
    // flatter than its circles, and past the cream its own line goes on.
    if (edge) for (let j = 0; j < edge.length; j++) {
      edge[j] = Math.min(edge[j]!, y + SLOPES[j]! * u - NORMALS[j]! * (r - .8));
    }
  }
  return shift;
}

// The bib overlaps the inside of a resting shoulder. A rectangular
// cut at its foot left a step and a second line above the knuckles.
// Use the same curve to cut the arm away and to finish its rim.
const OVERLAP = 1.8;
function revealChest(
  c: C2, f: FurPalette, slim: number, vest: boolean, R: Chest,
  A: ArmSolved, K: Knot[], joint: number, out: number, clear = 0
) {
  const roll = !vest && A.hang > .65 ? 1 - smootherstep(0, 18, out * (A.wrist[0] - A.sh[0])) : 0;
  const fold = roll && smootherstep(.51, 1.08, -out * Math.cos(A.a2)) * smootherstep(.65, .7, A.hang) * roll;
  const edge = fold ? ELBOW.fill(Infinity) : undefined;
  const shift = shoulderShift(K, joint, out, slim, R, vest, edge) - clear;
  if (shift <= -185 * slim) return;

  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.translate(...R.root);
  c.rotate(R.lean);
  c.scale(1, R.sy);
  // The torso curves with the spine, and the cut follows it. Along the far contour the arm keeps a hair over the body.
  // Two soft edges that only met there let the set through between them.
  const body = frontShape(slim, 0, 0, vest ? 0 : R.quarter, R.bend);
  c.clip(body); c.translate(-OVERLAP, 0); c.clip(body); c.translate(OVERLAP, 0);
  const centre = R.quarter * (vest ? 23 : 29) * slim, dx = centre + out * shift;
  c.translate(dx, 0);
  c.fillStyle = '#000';
  const curve: Bend | undefined = R.bend && ((q) => { const [x, y] = R.bend!([q[0] + dx, q[1]]); return [x - dx, y]; });
  const mask = vest ? vestPanels(slim, curve) : frontCream(slim, R.quarter, false, curve);
  if (edge) {
    // The forearm reveals more of the shoulder as it lowers.
    const top = edge[edge.length >> 1]! / R.sy;
    const inset = R.quarter * lerp(5, 10.5, smootherstep(-195, -169, top));
    const low = R.quarter * smootherstep(-193, -169, top);
    const seam = lerp(shift, -inset, fold * (1 - .35 * low));
    if (seam > shift) {
      c.save();
      c.translate(out * (seam - shift), 0);
      c.clip(mask);
      c.translate(-centre - out * seam, 0);
      c.scale(out, 1 / R.sy);
      c.beginPath();
      c.moveTo(-256, -330);
      c.lineTo(-256, edge[0]! + 256 * SLOPES[0]!);
      // Consecutive tangents meet in order from wrist to shoulder.
      for (let i = 1; i < edge.length; i++) {
        const x = (edge[i - 1]! - edge[i]!) / (SLOPES[i - 1]! - SLOPES[i]!);
        c.lineTo(x, edge[i]! - x * SLOPES[i]!);
      }
      const last = edge.length - 1;
      c.lineTo(256, edge[last]! - 256 * SLOPES[last]!);
      c.lineTo(256, -330);
      if (R.quarter > 0) {
        // Confine the light and ink to the arm before trimming it.
        c.globalCompositeOperation = 'source-atop';
        const a = R.quarter * fold;
        if (out > 0) {
          c.strokeStyle = css(ramp(f).rim, a * .29);
          c.lineWidth = 5.7;
          c.stroke();
        }
        c.strokeStyle = css(digitTone(f), a * (out > 0 ? .68 : .38));
        c.lineWidth = out > 0 ? 2.84 : 1.42;
        c.stroke();
        c.globalCompositeOperation = 'destination-out';
      }
      c.fill();
      c.restore();
    }
  }
  c.fill(mask);
  c.restore();
}
function paintFront(c: C2, f: FurPalette, slim: number, quarter = 0, walk = 0, vest = false, as?: Inside) {
  const T = ramp(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const mir = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [-x, y] as Pt);
  const q = quarter, face = 1 - q, body = as?.shape ?? frontShape(slim, walk, 1 - q, q);
  furMass(c, f, body, BODY_Y[0], BODY_Y[1], { drift: BODY_DRIFT });
  c.save(); c.clip(body);
  if (face) {
    // the form shadow: each flank where it turns under between the elbow and the haunch's top
    const flank: Pt[] = [[94, -189], [74, -146], [77, -123], [91, -105], [110, -88], [140, -66], [144, -158]];
    c.fillStyle = css(T.plane, face); c.fill(S(flank)); c.fill(S(mir(flank)));
  }
  gradL(c, 0, -233, 0, -96, [[0, css(T.crease, .42)], [.19, css(T.crease, .35)], [.61, css(T.crease, .115)], [1, css(T.crease, .31 * face)]]);
  if (q) {
    // One long plane of fur from the shoulder over the flank. It turns
    // into shade where the haunch comes forward, and its back edge
    // catches the light so the figure parts from the tail.
    c.save(); c.globalAlpha *= q; c.scale(slim, 1);
    gradL(c, -92, -176, -70, -92, [[0, css(T.plane, 0)], [.52, css(T.plane, .5)], [1, css(T.crease, .62)]]);
    c.fillStyle = css(mixs(T.mid, T.lit, .62), .78);
    c.fill(smooth([[-52, -240], [-78, -222], [-104, -176], [-124, -132], [-143, -78], [-160, -80], [-150, -240]], true, .5));
    c.fillStyle = css(T.plane, .5);
    c.fill(smooth([[-28, -196], [-40, -168], [-43, -140], [-52, -112], [-66, -92], [-20, -80], [-10, -190]], true, .5));
    c.restore();
  }
  c.translate(q * 29 * slim, 0);
  let belly: Path2D;
  if (as?.cream) (belly = new Path2D()).addPath(as.cream, new DOMMatrix([1, 0, 0, 1, -q * 29 * slim, 0]));
  else belly = frontCream(slim, q, vest);
  c.fillStyle = T.cream; c.fill(belly);
  c.save(); c.clip(belly);
  // its lit lobe (the middle, toward the light), its underside a crisp step down where it turns under to the floor
  gradL(c, -8 - 34 * q, -184 + 20 * q, 26 * q, 11, [
    [0, T.creamLit], [.22, mixs(T.cream, T.creamPlane, .068)],
    [.51, mixs(T.cream, T.creamPlane, .17 - .06 * q)],
    [.75, mixs(T.cream, T.creamPlane, .318 - .13 * q)],
    [1, mixs(T.creamPlane, T.cream, .17 + .22 * q)],
  ]);
  c.save();
  c.scale(slim, 1);
  // Follow the chin round. The far side of the ruff takes the
  // reflected colour of the shoulder. A curl catches light at the edge.
  c.fillStyle = css(T.creamLit, .15 + .12 * q);
  c.fill(fixedPath('M-28 -218 Q-59 -182 -45 -135 Q-44 -159 -37 -169 Q-40 -160 -34 -141 Q-27 -167 -18 -179 Q-23 -183 -28 -218'));
  if (q) {
    c.save(); c.globalAlpha *= q; c.translate(-29, 0);
    // The side of the belly rolls away under our haunch (02).
    gradL(c, -52, -92, 8, -78, [[0, css(T.creamPlane, .62)], [1, css(T.creamPlane, 0)]]);
    // Two short locks of the ruff, lit from the front.
    c.fillStyle = css(f.glint, .3);
    c.fill(fixedPath('M58 -196 Q66 -170 52 -138 Q54 -156 48 -168 Q46 -146 34 -130 Q40 -158 36 -178 Q50 -176 58 -196Z'));
    c.fillStyle = css(T.creamPlane, .3);
    c.fill(fixedPath('M-32 -206 Q-18 -186 -16 -160 L-24 -172 Q-22 -156 -26 -142 Q-32 -158 -40 -166Z'));
    c.restore();
  }
  c.translate(6 * q, -10 * q);
  // The jaw turns across the ruff, casting a shallow point.
  const shade = new Path2D('M-95 -259 H100 V-220');
  shade.bezierCurveTo(53, -209, 29, -197 + q * 12, 3, -181 + q * 4);
  shade.quadraticCurveTo(0, -179 + q * 4, -3, -181 + q * 4);
  shade.bezierCurveTo(-17, -190 + 18 * q, -42, -198 + 9 * q, -58, -202);
  shade.quadraticCurveTo(-41, -196, -33, -190);
  shade.lineTo(-95, -210); shade.closePath();
  c.clip(shade);
  gradL(c, 0, -231, 0, -178, [[0, mixs(T.creamPlane, T.cream, .2)], [.58, mixs(T.creamPlane, T.cream, .55 + .05 * q)], [1, mixs(T.creamPlane, T.cream, .68 - .04 * q)]]);
  c.restore();
  c.save(); c.translate(12 * q, 4 * q); c.scale(1 + .06 * q, 1);
  c.fillStyle = css(T.creamPlane, .42);
  c.fill(fixedPath('M-111 -150 C-57 -95 -84 -27 0 -27 C84 -27 57 -95 111 -150 V48 H-111Z'));
  c.restore();
  c.fillStyle = css(T.creamLit, .45 * face);
  c.fill(S([[52, -213], [39, -155], [42, -165], [36, -133], [49, -151], [49, -141], [64, -177], [70, -215]], .35));
  gradL(c, -57, -86, 8, -55, [[0, css(T.creamPlane,.29 * face)], [1, css(T.creamPlane,0)]]);
  c.restore();
  c.restore();
}
/** The shadow an arm throws on the body: how far under the arm it falls (× the arm's radius there: back, down), where
 * along the arm it comes in (none at the shoulder), the paw's rounds (along the paw, radius) and how much darker what
 * the character wears is in it (a multiply, a plain darker step: the fur's own warm one turned a white stripe pink);
 * `tail`: how much further down it falls on the tail, which is further behind the arm than the body is. */
const ARM_CAST = { dx: -0.1, dy: 0.295, from: [0.12, 0.55] as const, paw: [[12, 18], [25, 17.5], [34, 11]] as const, gear: [0.7, 0.62, 0.64] as [number, number, number], tail: 1.5 };
/** How much darker the body is in an arm's shadow (a multiply on its baked art, per channel): between the fur's step
 * down to its shadow plane and the cream's to its own, nearer the cream's with a little bounce, so the one shadow sits right on
 * both, in every fur (a warm step on amber, a cool one on grey): on the pale cream the shadow's hue is what shows, and
 * halfway to the fur's redder step it was a pink smear beside the cream's own shadow; on the fur it is a little lighter
 * than the plane. Worked out once per fur. */
const ARM_CAST_TINTS = new WeakMap<FurPalette, { chest: RGB; knee: RGB }>();
function armCastTint(f: FurPalette) {
  let t = ARM_CAST_TINTS.get(f);
  if (!t) {
    const T = ramp(f), a = lin(T.mid), b = lin(T.plane), c = lin(T.cream), d = lin(T.creamPlane);
    const crease = lin(T.crease);
    // The knees carry no cream. Use the same step as the inside
    // of this character's elbow, including on cool or dark fur.
    const chest: RGB = [0, 0, 0], knee: RGB = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const mid = Math.max(.01, a[i]!);
      chest[i] = clamp(.31 + .076 * b[i]! / mid + .614 * d[i]! / Math.max(.01, c[i]!), .35, .91);
      knee[i] = clamp(.975 * crease[i]! / mid + .01, .21, 1);
    }
    t = { chest, knee };
    ARM_CAST_TINTS.set(f, t);
  }
  return t;
}
/** The contact shadow's core (rig units): its half height, its soft edge, its strength, how much darker than the look's shadow. */
const CONTACT_CORE = { ry: 7.5, feather: 5, alpha: 1, dark: 0.3 };
// Same eight curves as the hanging paw. In the support's frame the
// middle finger meets the plane at [PAD, PAD]. In the wrist frame
// that's straight along +X. Reverse the order on the other hand to
// keep the contour winding the same all the way into the pose.
function padShape(fingers: Pt[]) {
  const outline: Pt[] = [
    [-13, -9], [-9, -18.15], [-2, -19.93], ...fingers,
    [-8, 14], [-11, 8], [-13, 5], [-17, 1], [-17, -5], [-13, -9],
  ];
  const forward = outline.map(([x, y]): Pt => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2]);
  return { forward, reverse: forward.map(([x, y]): Pt => [x, -y]).reverse() };
}
const ARCHED_PAD = padShape([
  [11, -19.34],
  [31, -18.58], [47, -4], [46, 12],
  [45, 18], [41, 10], [32, 3],
  [41, 13], [38, PAD], [PAD, PAD],
  [20, PAD], [25, 4], [8, 10],
  [14, 22], [1, 22], [-3, 19],
]);
// Curled over a rim, the outer fingers come down on either
// side of the middle one. Its contact and tangent stay put.
const CLOSED_PAD = padShape([
  [11, -19.34],
  [31, -18.58], [47, -3], [46, 14],
  [45, 21], [39, 22], [35, 19],
  [34, 23], [29, PAD], [PAD, PAD],
  [21, PAD], [20, 22], [20, 20],
  [12, 30], [10, 14], [-3, 17],
]);

// Use the palm's own coordinates so the contact stays put as the
// elbow rises. The radius is the last circle in the sleeve drawing.
function wristRadius(k: number, front: boolean) {
  return SK.rWr * Math.sqrt(Math.sqrt(k) * (front ? .98 : 1));
}
/** A sleeve's radii at the shoulder, the elbow and the wrist. A reaching arm is broadest where it leaves the ribs (06, 08). */
function armRadii(k: number, hang: number, front: boolean): [number, number, number] {
  const th = Math.sqrt(k) * (front ? .98 : 1);
  return [(front ? lerp(30, 21.4, smootherstep(.12, .6, hang)) : SK.rSh) * th, (front ? frontElbow : SK.rEl) * th, wristRadius(k, front)];
}
/** How far a pose has its paw on something, through a change from one hold to the next. */
const holds = ({ arm: { over }, reach, weight }: Held): number =>
  over ? lerp(holds(over.was), holds(over.now), clamp(over.k)) : reach ? clamp(weight ?? 1) : 0;
/** How far past the wrist what a hand has on its mark is, the middle of the paw while it is free. */
const pastWrist = (h: Held): number => {
  const { over, lands = MID_PAW } = h.arm;
  return over ? lerp(pastWrist(over.was), pastWrist(over.now), clamp(over.k)) : lerp(SK.paw, lands.len, holds(h));
};
/** What of a touch keeps the hand out of a surface, and how much. Through a mix that can be two of them. */
const surfaces = (touch?: Touch, k = 1): [Touch, number][] => touch?.guards?.map(([t, n]) => [t, n * k]) ?? (touch?.guard ? [[touch, k]] : []);
/** The same of a hand, also through a change of hold. */
const guards = ({ arm: { over }, touch }: Held, k = 1): [Touch, number][] =>
  over ? [...guards(over.was, k * (1 - clamp(over.k))), ...guards(over.now, k * clamp(over.k))] : surfaces(touch, k);
/** How far a point drawn between two, `a` and `b`, comes back from the surface that they stay `room` clear of. */
const backFrom = ({ nx, ny, offset }: NonNullable<Touch['guard']>, q: Pt, a: Pt, b: Pt, v: number, room = 0): Pt => {
  const gap = ([x, y]: Pt) => nx * x + ny * y - offset - room;
  const at = gap(q), theirs = lerp(gap(a), gap(b), v), half = .5 * clamp(theirs, 0, 12), back = roundedFloor(at, Math.min(theirs, half), half) - at;
  return [back * nx, back * ny];
};
/** An outline's edge on the side he turns to, at a height. Asked for a point at a time all along a part, so which
 * stretches of the outline lie in each band of heights is listed once. */
function edgeAt(line: Pt[], y: number) {
  let bands = edgeBands.get(line);
  if (!bands) {
    edgeBands.set(line, bands = new Map());
    for (let i = 0; i < line.length; i++) {
      const a = Math.floor(line[i]![1] / 4), b = Math.floor(line[(i + 1) % line.length]![1] / 4);
      for (let k = Math.min(a, b); k <= Math.max(a, b); k++) { const at = bands.get(k); if (at) at.push(i); else bands.set(k, [i]); }
    }
  }
  let x = -Infinity;
  for (const i of bands.get(Math.floor(y / 4)) ?? []) {
    const a = line[i]!, b = line[(i + 1) % line.length]!;
    if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) x = Math.max(x, lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])));
  }
  return x;
}
const edgeBands = new WeakMap<Pt[], Map<number, number[]>>();
/** Where a point of the far arm lies as he goes on round, `r` the arm's thickness there: what is inside the edge of his
 * chest draws in to it, so that the arm lies along that edge at its full thickness. `k` is how much of the way is left
 * and `out` how far the arm shows past the edge. */
interface FarSide { edge: (y: number) => number; k: number; out: number }
function drawnIn({ edge, k, out }: FarSide, [u, v]: Pt, r: number): Pt {
  return k < 1 ? [u + (1 - k) * roundedFloor(edge(v) + out - r - u, 0, 12), v] : [u, v];
}
/** How far back to start an outline so that its edge comes over a part from the part's near side. */
function before(part: readonly Pt[], cover: Pt[]) {
  let back = 0;
  for (const [x, y] of part) { const d = x - edgeAt(cover, y); if (d < back) back = d; }
  return back;
}
/** On the way into profile, `v` of it: how much shows of each view's drawings. The side's come over the front's, and
 * the front's go once they are covered. What his edge sweeps over is gone by `SWEPT`. */
const turnShows = (v: number) => ({ side: smootherstep(.1, .78, v), front: 1 - smootherstep(.78, .86, v) });
const SWEPT = .62;

function padTurn(arm: ArmSolved, pad = 0) {
  // The far palm can be mirrored again in the drawing. Use the
  // original pad sign in the skeleton's frame.
  return Math.PI / 4 + Math.sign(pad) * lerpAng(0, arm.a2 - arm.aPaw, 1);
}

// The inside edges of forearm and hand intersect at r*tan(a/2).
// Round that corner along the two tangents. Start just inside
// the tapered sleeve. At a shallow angle the resting outline
// already rounds the wrist. A folded-back palm covers the join.
function wristCurve(turn: number, radius: number) {
  const a = clamp(turn + .02, 0, 1.36);
  const sin = Math.sin(a), cos = Math.cos(a);
  const r = clamp(radius, 15.4, 20.1);
  const x = r * Math.tan(a / 2), d = 7.25 + 9.25 * (1 - cos);
  return [
    [x - d * cos - sin * .16, -r - d * sin + cos * .16],
    [x - d * cos * .27, -r - d * sin * .27],
    [x + d * .36, -r],
    [x + d, -r + .03],
    [31 + 4 * sin, -r + .23],
  ] as const;
}

/** The exposed edge always goes through (tipLength, 0). The same three
 * fingers can hang loose, reach for a switch or curl onto keys like 03. */
function pawOutline(paw: Pick<Path2D, 'moveTo' | 'bezierCurveTo'>, point: number, curl = 0, pad = 0, wrap = 0, turn = 0, radius = 18, even = 0) {
  const d = clamp(point), k = clamp(curl) * (1 - d);
  const v = (rest: number, tap: number, keys = rest) => lerp(rest, tap, d) + (keys - rest) * k;
  const flat = clamp(Math.abs(pad)),
    curve = pad < 0 ? ARCHED_PAD.reverse : ARCHED_PAD.forward,
    closed = pad < 0 ? CLOSED_PAD.reverse : CLOSED_PAD.forward;
  const lift = flat && smootherstep(-.21, .35, turn) * (1 - smootherstep(1.36, 1.96, turn));
  const bend = lift ? wristCurve(turn, radius) : undefined;
  const blend = (x: number, y: number, j: number): Pt => {
    let q = curve[j]!, b = closed[j]!;
    // The first point closes the last cubic too. Change only the
    // heel and upper edge. Both poses share these control points.
    const i = pad < 0 ? 24 - j : j;
    const p = bend?.[i === 24 ? 0 : i];
    if (p) {
      const [u, v] = p;
      q = b = [
        lerp(q[0], (u + v) * Math.SQRT1_2, lift),
        lerp(q[1], (v - u) * Math.SQRT1_2 * Math.sign(pad), lift),
      ];
    }
    return [lerp(x, lerp(q[0], b[0], k), flat), lerp(y, lerp(q[1], b[1], k), flat)];
  };
  // Half way over, a palm is the same on both sides.
  const rest: Pt[] = [];
  const at = (j: number) => {
    const [x, y] = rest[j]!, [u, w] = rest[24 - j]!;
    return blend(lerp(x, (x + u) / 2, even), lerp(y, (y - w) / 2, even), j);
  };
  const shape = !flat && !even
    ? paw
    : {
        moveTo: (x: number, y: number) => void rest.push([x, y]),
        bezierCurveTo: (x: number, y: number, a: number, b: number, u: number, v: number) => void rest.push([x, y], [a, b], [u, v]),
      };
  const cover = Math.max(wrap, flat);
  const heel = -16 - 6 * cover;
  shape.moveTo(heel, 0);
  shape.bezierCurveTo(heel, -11 - 4 * wrap, -6 - 3 * wrap, v(-18, -16, -21), 5, v(-18.8, -18, -21));
  shape.bezierCurveTo(v(16, 16, 21), v(-19.6, -20, -24), v(28, 23, 30), v(-17.8, -18, -16), v(33, 30, 34), v(-12, -13.6));
  shape.bezierCurveTo(v(35, 34, 37), v(-10, -12.6, -9), v(35.3, 39), v(-8, -12.8), v(34.5, 44, 35), v(-6, -12.4));
  shape.bezierCurveTo(v(36.2, 53, 37), v(-5, -10.6, -5), v(38, POINT_TIP), v(-2.7, -6.6), v(38, POINT_TIP), 0);
  shape.bezierCurveTo(v(38, POINT_TIP), v(4.5, 5.4, 4), v(35, 49, 35), v(7, 5.6, 8), v(33.4, 37, 31), v(6.8, 4.4, 5));
  shape.bezierCurveTo(v(33.5, 42, 33), v(10.5, 9, 15), v(30, 38, 26), v(14, 15, 18), v(27, 31, 22), v(15, 14, 12));
  shape.bezierCurveTo(v(24, 33, 17), v(18, 20.5, 7), v(18, 25, 12), v(21, 23.5, 7), v(12, 17, 9), v(21.2, 22.5, 11));
  shape.bezierCurveTo(-6 * wrap, v(20.5, 22, 19), heel, 13 + 4 * wrap, heel, 0);
  if (rest.length) {
    paw.moveTo(...at(0));
    for (let j = 1; j < 25; j += 3) paw.bezierCurveTo(...at(j), ...at(j + 1), ...at(j + 2));
  }
  return { d, k, v, flat, heel, fade: 10 * (1 - cover), alpha: .62 + .38 * cover };
}

function overChin(front: boolean, o: SqDrawOpts, neck: Pt, arm: ArmSolved) {
  return front && !o.hold ? smootherstep(neck[1] + 44, neck[1] + 24, arm.wrist[1]) : 0;
}

const GRIP_TONE = .212;

// Withdraw the grip as a finger straightens. The silhouette, shade
// and clearance guide share the same end of this transition.
function palmWrap(o: SqDrawOpts, near: boolean, point: number, pad = 0) {
  if (!o.hold || (!near && !o.holdBoth)) return 0;
  return smootherstep(0, .87, (o.holdWeight ?? 1) * (1 - point)) * (1 - clamp(Math.abs(pad)));
}

// From the front the far paw is the near one's mirror image, until
// its palm turns over for a reach across the chest.
const farSide = (front: boolean, p: SqPose) => (front && palmOf(p.armF) < .5 ? -1 : 1);
const farEven = (front: boolean, p: SqPose) => (front ? 1 - Math.abs(1 - 2 * smootherstep(0, 1, palmOf(p.armF))) : 0);

function farPalm(front: boolean, p: SqPose, quarter: number) {
  return farSide(front, p) * (1 + 0.13 * quarter * (1 - Math.abs(p.touchF?.pad ?? 0)));
}

function farPad(p: SqPose, front: boolean) {
  return (p.touchF?.pad ?? 0) * farSide(front, p);
}

function traceInto(points: Pt[], steps: number): Pick<Path2D, 'moveTo' | 'bezierCurveTo'> {
  return {
    moveTo: (u, v) => points.push([u, v]),
    bezierCurveTo: (a, b, c, d, u, v) => traceCubic(points, a, b, c, d, u, v, steps),
  };
}

function pawGuides(id: 'N' | 'F', wrist: Pt, arm: ArmSolved, quarter: number, neck: Pt, p: SqPose, o: SqDrawOpts) {
  // Split the same eight cubics that the painter used into the
  // palm, the outside fingers and the pad at the mark. Halfway
  // through a curl neither a line nor a round cap fits that pad.
  const near = id === 'N',
    front = endOn(o.view);
  const pad = near ? p.touchN?.pad : farPad(p, front);
  const d = fingerOut(near ? p.pointN : p.pointF);
  const grip = palmWrap(o, near, d, pad);
  const steps = 5,
    points: Pt[] = [];
  const { heel, fade, alpha } = pawOutline(
    traceInto(points, steps),
    d,
    (near ? p.armN : p.armF).curl,
    pad,
    grip,
    pad ? padTurn(arm, (near ? p.touchN : p.touchF)?.pad) : 0,
    wristRadius(armK(p, id), front),
    near ? 0 : farEven(front, p)
  );
  const sy = near ? 1 : farPalm(front, p, quarter);
  const sx = o.face ?? 1;
  const angle = arm.aPaw,
    size = o.scale ?? 1;
  const c = size * Math.cos(angle),
    s = size * Math.sin(angle);
  const map = {
    point([u, v]: Pt): Pt {
      return [wrist[0] + sx * (u * c - v * sy * s), wrist[1] + u * s + v * sy * c];
    },
  };
  const arc = (a: number, b: number) => points.slice(a * steps, b * steps + 1);
  // The wrist is already covered by the end of the sleeve. Stop
  // the palm where its own wash drops below half coverage.
  // On a partial pass over the chin, alpha is a + (1-a)*a*pass.
  const over = overChin(front, o, neck, arm);
  const pass = over < 1 ? over : 0;
  const cut = heel + fade / (alpha * (1 + pass + Math.sqrt(1 + pass * pass)));
  const palm: Pt[] = [];
  let last = points[7 * steps]!;
  for (let i = 7 * steps; i <= 9 * steps; i++) {
    const q = points[i % (8 * steps)]!;
    if (q[0] < cut !== last[0] < cut) {
      const u = (cut - last[0]) / (q[0] - last[0]);
      palm.push([cut, lerp(last[1], q[1], u)]);
    }
    if (q[0] >= cut) palm.push(q);
    last = q;
  }
  return [
    outlinePart('paw' + id, palm, map),
    outlinePart('finger' + id, [...arc(1, 3), ...arc(5, 7)], map),
    outlinePart('tip' + id, arc(3, 5), map),
  ];
}

function paintPaw(c: C2, f: FurPalette, point: number, curl = 0, pad = 0, wrap = 0, turn = 0, radius = 18, mouth?: number, cuff = 0, even = 0) {
  const T = ramp(f), paw = new Path2D();
  const { d, k, v, flat, fade, alpha, heel } = mouth === undefined
    ? pawOutline(paw, point, curl, pad, wrap, turn, radius, even)
    : pawOutline(intoSleeve(paw, mouth), point, curl, pad, wrap, -1, 18, even);
  // What only one side of the paw has fades as the palm turns over.
  const odd = 1 - even;
  // The open hand takes its light from the top of the forearm.
  // As it folds down, the knuckles turn away from the light.
  // Feather the hidden overlap inside the wrist, where the palm
  // takes over from the sleeve. Keep the full grip and all three
  // fingers solid even over the nearer edge of a carried object.
  const end = v(39, POINT_TIP);
  const tone = c.createLinearGradient(heel, 0, end, 0);
  tone.addColorStop(0, css(T.mid, 0));
  // A bright handle or button can sit behind the hand. At full
  // contact the heel goes opaque up to its curved edge.
  // A sleeve needs none of that.
  const solid = mouth !== undefined;
  tone.addColorStop(solid ? 0 : fade / (end - heel), css(mixs(T.mid, T.plane, lerp(.46, GRIP_TONE, wrap) * (1 - flat)), solid ? 1 : alpha));
  tone.addColorStop(-heel / (end - heel), mixs(T.mid, T.plane, lerp(.48, .314, wrap) * (1 - flat)));
  tone.addColorStop(.61, mixs(T.mid, T.plane, lerp(.968, .72, wrap) * (1 - flat)));
  tone.addColorStop(1, mixs(T.plane, T.crease, .96 * (1 - flat)));
  c.save();
  c.fillStyle = tone;
  c.fill(paw);
  c.clip(paw);
  // The return of the fingers continues the shaded side of the arm.
  c.fillStyle = css(T.crease, .69 * odd * (1 - Math.max(flat, d, k)));
  c.fill(fixedPath('M13 22 C24 18 31 8 34 -6 Q34 -3 34 -2 Q38 -10 32 -15 L45 -20 L43 23 H5Z'));
  c.fillStyle = css(T.crease, 0.38 * d * odd * (1 - flat));
  c.fill(fixedPath('M12 5 Q22 2 39 5 L38 21 L11 21 Q21 16 12 5Z'));
  const line = digitTone(f);
  // Taper the contour out at the wrist where the sleeve meets it.
  const edge = c.createLinearGradient(-1, -1, 32, 1);
  edge.addColorStop(0, css(line, 0));
  edge.addColorStop(.23, css(line, .19));
  edge.addColorStop(.62, css(line, .5));
  edge.addColorStop(1, css(line, .64));
  c.lineWidth = 2.51;
  c.strokeStyle = edge;
  c.stroke(paw);
  if (d > 0 && flat < 1) {
    const shine = c.createLinearGradient(-9, 0, 38, 0);
    shine.addColorStop(0, css(T.rim, 0));
    shine.addColorStop(0.37, css(T.rim, 0.51 * d));
    shine.addColorStop(1, css(T.rim, 0));
    c.save();
    c.globalAlpha *= odd * (1 - flat);
    c.strokeStyle = shine;
    c.lineWidth = 5;
    c.clip(fixedPath('M-8 -23H42V-8H-8Z'));
    c.stroke(paw);
    c.restore();
  }
  c.fillStyle = line;
  const outer: [Pt, Pt, Pt] = [
    [v(17.1, 14, 10), v(-4.88, 6.5, -17)],
    [v(27.2, 23, 26), v(-1.64, 1.6, -17)],
    [v(35.5, 39, 37), v(-6, 3.4, -5)],
  ];
  const inner: [Pt, Pt, Pt] = [
    [v(15.8, 16, 12), v(7.22, 12, -10)],
    [v(27, 24, 26), v(10.53, 15.4, -9)],
    [v(35, 32, 32), v(6.8, 13.8, 7)],
  ];
  if (even) {
    for (let i = 0; i < 3; i++) {
      const [x, y] = outer[i]!, [u, w] = inner[i]!;
      outer[i] = [lerp(x, (x + u) / 2, even), lerp(y, (y - w) / 2, even)];
      inner[i] = [lerp(u, (x + u) / 2, even), lerp(w, (w - y) / 2, even)];
    }
  }
  if (flat) {
    // Turn the two creases over with their fingers as the hand
    // settles. Crossfading two drawings would leave four lines.
    const turn = (p: Pt, x: number, y: number) => {
      p[0] = lerp(p[0], (x + y) * Math.SQRT1_2, flat);
      p[1] = lerp(p[1], (pad < 0 ? x - y : y - x) * Math.SQRT1_2, flat);
    };
    const far = pad < 0 ? inner : outer, near = pad < 0 ? outer : inner;
    turn(far[0], 20 + 3 * k, -6 + 4 * k);
    turn(far[1], 27 + 9 * k, -5 + 7 * k);
    turn(far[2], 33 + 2 * k, 5 + 16 * k);
    turn(near[0], 11 - k, 2 + 3 * k);
    turn(near[1], 26 - 6 * k, 1 + 5 * k);
    turn(near[2], 32 - 12 * k, 25 - 2 * k);
  }
  c.fill(wedge(...outer, 2.32, .71));
  c.fill(wedge(...inner, lerp(2.55, 2.2, flat), lerp(.63, .81, flat)));
  if (k && flat < 1) {
    c.fillStyle = css(line, k * odd * (1 - flat));
    c.fill(wedge([10, -2], [21, -1], [24, 15], 1.8, 0.77));
    c.fillStyle = css(T.lit, .74 * k * odd * (1 - flat));
    c.fill(wedge([-7, -17], [15, -28], [31, -13], 3.4));
  }
  if (flat > 0) {
    c.save();
    c.globalAlpha *= flat;
    if (pad < 0) c.scale(1, -1);
    c.rotate(-Math.PI / 4);
    const fold = new Path2D('M-13 17 Q1 20 8 10');
    fold.bezierCurveTo(17, 4 + 5 * k, 24 - 10 * k, 8 + 8 * k, 32 - 17 * k, 25);
    fold.lineTo(-4, 26); fold.closePath();
    c.fillStyle = css(T.crease, .84 - .57 * k);
    c.fill(fold);
    c.fillStyle = css(T.rim, .71 - .5 * k);
    // End the glint before the palm fades into the wrist.
    c.fill(wedge([1, -11], [24, -23], [42, -4], 4.45));
    c.restore();
  }
  c.restore();
  if (mouth !== undefined) {
    // One clean edge, with the shade it casts on the hand (04).
    const edge = cuffEdge(mouth);
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = css(T.crease, .5); c.lineWidth = 8; c.stroke(edge);
    c.strokeStyle = GEAR.suit; c.lineWidth = 2.4; c.stroke(edge);
    c.globalCompositeOperation = 'destination-out';
    c.fill(edge);
    if (cuff) {
      // Over a prop that hides the sleeve, its end comes with the hand.
      // It grows back from the edge as the hand closes on the prop.
      const cloth = new Path2D(), band = cuffEdge(mouth, 5);
      band.addPath(cuffEdge(mouth, 5 - 28 * cuff));
      pawOutline(cloth, point, curl, pad, wrap, -1, 18, even);
      c.globalCompositeOperation = 'destination-over';
      c.fillStyle = mixs(GEAR.suitLit, GEAR.suit, .76);
      c.clip(band, 'evenodd'); c.fill(cloth);
    }
    c.restore();
  }
}
/** A drawn hand's outline, from what `paintPaw` takes. */
function pawShape([point, curl, pad, wrap, turn, radius, mouth, , even]: readonly [number, number, number, number, number, number, number | undefined, number, number]) {
  const paw = new Path2D();
  if (mouth === undefined) pawOutline(paw, point, curl, pad, wrap, turn, radius, even);
  else pawOutline(intoSleeve(paw, mouth), point, curl, pad, wrap, -1, 18, even);
  return paw;
}
/** Where a suit's sleeve ends across the hand, `x` along it from the wrist: a wide curve, the sleeve on its inside. */
const cuffEdge = (mouth: number, x = 1.5, r = 40) => ell((x - r) * Math.cos(mouth), (x - r) * Math.sin(mouth), r, r);
/** The hand of a suit comes out of its sleeve a little narrower than the cloth. `mouth` is the way the sleeve's end
 * faces. Past the wrist nothing moves, so every fingertip stays on its mark. */
function intoSleeve(paw: Path2D, mouth: number): Pick<Path2D, 'moveTo' | 'bezierCurveTo'> {
  const c = Math.cos(mouth), s = Math.sin(mouth);
  const slip = (x: number, y: number): Pt => {
    const u = x * c + y * s, v = (y * c - x * s) * (1 - .15 * Math.max(0, 1 - u / 16));
    return [u * c - v * s, u * s + v * c];
  };
  return {
    moveTo: (x, y) => paw.moveTo(...slip(x, y)),
    bezierCurveTo: (a, b, x, y, u, v) => paw.bezierCurveTo(...slip(a, b), ...slip(x, y), ...slip(u, v)),
  };
}
const SHIN = profile([[-9,-1],[-21,-19,-36,-47,-20,-65],[4,-84,32,-67,27,-43],[19,-21,20,-2],[3,13,-9,-1]], 6);
/** The haunch from the side: a tall egg at the rear of the pear (rig units on the body at rest, before its width),
 * its back edge the body's back, its base on the floor, its front one convex curve over the belly's cream, low over
 * the heel: the foot, drawn before it, comes out from under it at every angle of the leg. */
const THIGH_PTS: Pt[] = [[-46, -113], [-17, -105], [5, -85], [17, -59], [22, -35], [21, -14], [11, 2], [-7, 11.5], [-32, 15.5], [-66, 13], [-88, -1], [-100, -30], [-100.5, -62], [-90, -94], [-70, -109]];
/** the hip and the thigh's angle the haunch's art is drawn for: the near leg at rest */
const THIGH_REST = { hip: [-4, -58] as Pt, a: -0.09 };
/** how much of its leg's swing from rest the haunch's art turns by (the rest shows as the foot's own travel): with a
 * leg that reaches forward, where more would take its rear down through the ground, and with one that trails, where
 * the haunch is seen to open behind the body: a leg that works */
const THIGH_TURN = [0.4, 0.65] as const;
/** a point of the body at rest (before its width) in the haunch's own frame: origin the hip, turned back by its rest angle */
const onThigh = (slim: number) => (p: Pt): Pt => rotP([(p[0] - THIGH_REST.hip[0]) * slim, p[1] - THIGH_REST.hip[1]], -THIGH_REST.a);
function thighShape(slim: number): Path2D { return smooth(THIGH_PTS.map(onThigh(slim)), true, 0.5); }
/** The haunch's shapes from the side, in its own frame (origin the hip joint): its outline, its shade (one crescent low
 * and behind, running out under the knee) and the light along its top, a thin crescent that ends where the cream begins.
 * No line where it meets the belly: there fur lies on cream, and the colours part them. */
function thighParts(slim: number, as?: Path2D) {
  const M = onThigh(slim), S = (pts: Pt[]) => smooth(pts.map(M), true, 0.5);
  return {
    shape: as ?? thighShape(slim),
    plane: S([[-116, -72], [-97, -62], [-86, -36], [-68, -13], [-42, -1], [-16, 5], [6, 7], [20, 12], [30, 40], [-130, 40]]),
    lit: S([[-70, -112], [-46, -120], [-14, -112], [10, -90], [20, -66], [12, -70], [2, -84], [-10, -94], [-26, -102.5], [-44, -107], [-60, -107]]),
  };
}
/** The haunch from the side: the pear's own tone, so at rest it reads as part of the body. */
function paintThigh(c: C2, f: FurPalette, slim: number, as?: Path2D) {
  const H = thighParts(slim, as), T = ramp(f), M = onThigh(slim);
  furMass(c, f, H.shape, BODY_Y[0] - THIGH_REST.hip[1], BODY_Y[1] - THIGH_REST.hip[1], { drift: BODY_DRIFT });
  c.save(); c.clip(H.shape);
  // round toward us: brightest a little below the light along its top, deeper toward the foot
  const [x, y] = M([-26, -74]);
  gradE(c, x, y, 66, 52, [[0, css(T.lit, .46)], [.5, css(T.lit, .24)], [1, css(T.lit, 0)]]);
  c.save(); c.clip(H.plane);
  gradL(c, ...M([-60, -60]), ...M([-10, 16]), [[0, T.plane], [1, mixs(T.plane, T.crease, .26)]]);
  c.restore();
  c.fillStyle = mixs(T.lit, T.rim, .5); c.fill(H.lit);
  c.restore();
}
/** The suit's haunch from the side: the same shapes in the suit's two tones. */
function paintSuitThigh(c: C2, slim: number, as?: Path2D) {
  const H = thighParts(slim, as);
  c.fillStyle = GEAR.suitLit; c.fill(H.shape);
  // (the suit is one colour all over, so here the haunch's front is told from the belly by a fold: a tapered wedge)
  const M = onThigh(slim);
  c.save(); c.clip(H.shape);
  gradL(c, ...M([0, -85]), ...M([6, 26]), [[0,mixs(GEAR.suitLit,GEAR.suitTrim,.14)], [.51,GEAR.suitLit], [1,GEAR.suit]]);
  c.fillStyle = GEAR.suit; c.fill(H.plane); c.fill(wedge(M([10, -74]), M([24, -34]), M([21, 5]), 6, 0.6)); c.restore();
}
/** A haunch in the front view (01). The far side wraps behind the
 * belly at the top first. The ankle tucks into the same foot on a turn. */
const THIGH_FRONT_HIP: Pt = [78, -46];
// Share the turn of the haunch and widening toe with collision guides.
const haunchX = (far: boolean, q: number) => far ? -(1.152 + q * .145) : 1.152 - .177 * q;
const haunchShift = (far: boolean, q: number, slim: number) => (far ? 3.8 : 10) * slim * q;
const FAR_TURN = .32;
/** The haunch across the body goes behind the belly as the body turns (02), and where the two meet depends on the lean.
 * So a copy eases in behind the belly while the one in front still hides it. At FAR_SET of the way round the one in
 * front has its final form, the copy's: from there only its edge moves, out over the copy. */
const FAR_SET = .6;
const farSet = (turn: number) => Math.min(1, turn / FAR_SET);
const farSlide = (turn: number) => 45 * (Math.max(0, turn - FAR_SET) / (1 - FAR_SET)) ** 1.5;
const toeX = (far: boolean, q: number) => far ? -(1 - .025 * q) : 1 + .125 * q;
/** Its last two curves are the side toward the belly: `lap` carries them in behind it, `open` leaves them out. */
function thighOutline(p: Pick<Path2D, 'moveTo' | 'bezierCurveTo'>, turn: number, lap = 0, open = false) {
  const away = Math.max(0, turn),
    roll = Math.max(0, -turn);
  const x = 85 + 1.5 * away + 2 * roll,
    y = -123 + 13 * away + 11 * roll;
  p.moveTo(x, y);
  p.bezierCurveTo(110 - 4 * roll - 2 * away, y, 130, -95, 130, -62);
  p.bezierCurveTo(130, -18, 108, 3, 84 - 55 * away, 3 - 5 * away);
  if (open) return;
  // At the far heel the same line turns under the belly.
  // On our side the rounded knee rolls in front of it.
  p.bezierCurveTo(
    48 - 26 * away + 16 * roll,
    3 - 6 * away,
    49 - 7 * away + 8 * roll - 16 * lap,
    -14 - away,
    53 + 3 * away - 2 * roll - 22 * lap,
    -25
  );
  p.bezierCurveTo(76 + 18 * away - 42 * roll - 58 * lap, -61 + 5 * away - 3 * roll, 60 + 25 * away - 3 * roll - 40 * lap, y, x, y);
}
/** What the haunch in front keeps once that side has moved out by `slide`. */
function pastBelly(slide: number) {
  const p = new Path2D(), s = slide;
  p.moveTo(29 + s, -2);
  p.bezierCurveTo(22 + s, -3, 42 + s, -15, 56 + s, -25);
  p.bezierCurveTo(94 + s, -56, 85 + s, -110, 86.5 + s, -110);
  p.lineTo(86.5 + s, -200); p.lineTo(400, -200); p.lineTo(400, 100); p.lineTo(29 + s, 100);
  p.closePath();
  return p;
}

function frontThigh(slim: number, c: C2, turn: number, paint: (shape: Path2D) => void, lap = 0, as?: Path2D) {
  c.save();
  c.translate(-THIGH_FRONT_HIP[0] * slim, -THIGH_FRONT_HIP[1]);
  c.scale(slim, 1);
  const p = new Path2D();
  if (as) p.addPath(as, new DOMMatrix([1 / slim, 0, 0, 1, THIGH_FRONT_HIP[0], THIGH_FRONT_HIP[1]]));
  else { thighOutline(p, turn, lap); p.closePath(); }
  paint(p);
  c.restore();
}
function paintThighFront(c: C2, f: FurPalette, slim: number, turn = 0, lap = 0, slide = 0, as?: Path2D) {
  const T = ramp(f),
    away = Math.max(0, turn),
    roll = Math.max(0, -turn);
  frontThigh(slim, c, turn, (shape) => {
    c.clip(shape);
    if (slide) c.clip(pastBelly(slide));
    gradL(c, 83 - 18 * roll, -122, 94 + 12 * roll, -1, [
      [0, mixs(T.mid, T.lit, 0.12 + 0.44 * roll)],
      [0.28, mixs(T.mid, T.plane, 0.45 * (1 - roll))],
      [0.51, mixs(T.plane, T.mid, 0.66 + 0.32 * roll)],
      [0.76, mixs(T.plane, T.crease, 0.32 - 0.32 * roll)],
      [1, mixs(T.crease, T.plane, 0.16 + .5 * roll)],
    ]);
    const dark = new Path2D();
    dark.moveTo(68 + 10 * roll, -21 + 22 * roll);
    dark.bezierCurveTo(85 - 27 * roll, -43, 100 - 18 * roll, -73 - 25 * roll, 111 - 9 * roll, -75 - 17 * roll);
    dark.bezierCurveTo(136 - 14 * roll, -62 - 31 * roll, 125 + 34 * roll, -13, 112 + 9 * roll, -13 + 23 * roll);
    dark.closePath();
    c.save();
    c.clip(dark);
    gradL(c, 101, -94, 95, -7, [
      [0, css(T.crease, 0.23 + 0.03 * roll)],
      [0.47, css(T.crease, 0.42 + 0.04 * roll)],
      [1, css(T.crease, 0.61 + 0.1 * roll)],
    ]);
    c.restore();
    if (away) {
      gradL(c, 62, -19, 116, -44, [
        [0, css(mixs(T.crease, digitTone(f), .77), .98 * away)],
        [.39, css(T.crease, .91 * away)],
        [1, css(T.mid, .84 * away)],
      ]);
      c.fillStyle = css(T.mid, .64 * away);
      c.fill(fixedPath('M62 -108 C78 -91 104 -67 106 -19 C111 -28 117 -43 129 -51 L150 -130 H62Z'));
      crescent(c, outside(shape), css(T.rim, 0.84 * away), -6.2, 1.8);
    }
    const rim = 1 - smootherstep(0.04, 0.74, Math.abs(turn));
    if (rim) {
      // Fade each colour here. Combining a gradient, curved clip
      // and globalAlpha can compile a new GPU raster pass on the
      // first stride with both knees turning.
      c.fillStyle = css(mixs(f.deep, f.blush, .15), .59 * rim);
      c.fill(fixedPath('M38 -27 Q86 -21 109 -40 Q124 -53 122 -70 Q132 -54 118 -36 Q126 -41 133 -59 L138 -76 V19 H38Z'));
      gradE(c, 130, -121, 34, 66, [
        [0, css(T.rim, 0.89 * rim)],
        [1, css(T.rim, 0)],
      ]);
      c.fillStyle = css(mixs(f.shade, f.blush, .23), .72 * rim);
      c.fill(fixedPath('M96 -2 C119 -16 128 -51 121 -71 Q128 -61 121 -42 Q128 -53 135 -76 L144 12 H85 Z'));
      c.fillStyle = css(T.lit, 0.67 * rim);
      c.fill(fixedPath('M70 -122 C82 -92 88 -85 89 -66 C90 -48 80 -27 55 -3 L35 12 L39 -129Z'));
      c.fillStyle = css(mixs(f.light, f.tailStrand, 0.24), rim);
      c.fill(fixedPath('M130 -46 C131 -80 108 -102 96 -112 Q106 -110 114 -104 L97 -115 L81 -129 H148 V-40Z'));
      c.fillStyle = css(T.rim, 0.61 * rim);
      c.fill(fixedPath('M132 -68 Q127 -101 98 -119 Q125 -116 131 -91Z'));
    }
    c.fillStyle = css(f.light, 0.95 * (1 - Math.abs(turn)));
    c.fill(fixedPath('M130 -76 Q130 -52 120 -45 Q128 -56 128 -80Z'));
    if (roll) {
      c.fillStyle = css(T.lit, .432 * roll);
      c.fill(fixedPath('M83 -122 C45 -99 45 -65 58 -41 Q48 -67 66 -93 Q55 -77 62 -51 Q59 -75 69 -89 Q64 -77 66 -69 C70 -88 72 -95 96 -104Z'));
      c.fillStyle = css(T.plane, .194 * roll);
      c.fill(fixedPath('M83 -97 C113 -91 134 -41 114 -3 Q144 -29 147 -88Z'));
      crescent(c, outside(shape), css(T.crease, 0.41 * roll), 3.7, -5.4);
      crescent(c, outside(shape), css(T.rim, 0.42 * roll), 1.4, 1.9);
    }
    const ink = digitTone(f);
    // The line on the belly's side goes as that side turns out of sight.
    const line = (path: Path2D, k: number) => {
      const g = c.createLinearGradient(0, -112, 0, -23);
      g.addColorStop(0, css(ink, k * (.12 + .146 * roll)));
      g.addColorStop(0.46, css(ink, k * (0.14 + 0.34 * away + 0.22 * roll)));
      g.addColorStop(1, css(ink, k * (0.16 + 0.51 * away + 0.57 * roll)));
      c.strokeStyle = g; c.stroke(path);
    };
    c.lineWidth = 1.2 + .98 * Math.abs(turn);
    if (away < 1) line(shape, 1 - away);
    if (away) { const open = new Path2D(); thighOutline(open, turn, lap, true); line(open, away); }
  }, lap, as);
}
/** The same haunch from behind: a round of the back's own fur, the light along its outside, a fold where it leaves the
 * rump and the shade where it sits on the heel. */
function paintThighRear(c: C2, f: FurPalette, slim: number, turn = 0) {
  const T = ramp(f), ink = digitTone(f);
  frontThigh(slim, c, turn, (shape) => {
    c.clip(shape);
    gradL(c, 84, -122, 92, -2, [[0, mixs(T.mid, T.lit, .5)], [.5, T.mid], [1, mixs(T.mid, T.plane, .55)]]);
    c.fillStyle = css(T.plane, .66);
    c.fill(fixedPath('M30 -34 C62 -10 104 -18 140 -58 V20 H30Z'));
    c.fillStyle = css(T.lit, .8);
    c.fill(fixedPath('M70 -130 C98 -112 116 -88 117 -52 Q121 -46 121 -36 Q134 -52 140 -84 V-134Z'));
    crescent(c, outside(shape), css(T.rim, .7), -3.4, 2);
    // (pushed sideways, the outline leaves a fold that dies out where the haunch rounds over at the top)
    crescent(c, outside(shape), css(T.crease, .36), 8, -3);
    crescent(c, outside(shape), css(ink, .6), 2.6, 0);
  });
}
function paintSuitThighFront(c: C2, slim: number, as?: Path2D) {
  const g = GEAR;
  frontThigh(slim,c,0,shape=>{
    c.clip(shape);
    // The outer edge turns into the shin. Only the fold inside the
    // knee breaks the trouser's colour, well below the waist seam.
    gradL(c, 72,-109,126,-12,[
      [0, mixs(g.suitLit,g.suit,.48)],[.47,mixs(g.suitLit,g.suit,.26)],[1, g.suit],
    ]);
    c.fillStyle = css(g.suit,.66);
    c.fill(fixedPath('M43 -127 C47 -94 67 -25 105 -4 Q126 8 139 -21 L144 40 H42Z'));
    c.fillStyle = css(g.suit, .89);
    c.fill(wedge([96,-119],[44,-98],[68,-29],2.3,.47));
  }, 0, as);
}
/** A hind foot from the side (origin the heel; the foot along +x, its sole at y = +18): a short rounded wedge, higher
 * at the ankle, flat on its sole, a step darker than the lit fur; three toes, told by two curved lines from its top
 * to notches in the sole's front. Its heel end is a round about the heel, which the haunch (drawn after it, its
 * lower front low over the heel) covers at every angle of the two; ahead of the haunch's edge a thin deep wedge, the
 * shadow where the foot tucks under it. */
function paintBoot(c: C2, foot: Path2D, bottom: number) {
  const g = GEAR;
  c.save(); c.clip(foot);
  gradL(c, -18, bottom - 15, 50, bottom - 23, [[0,g.suit],[.45,g.suitLit],[.9,g.suit]]);
  c.fillStyle = g.suit; c.fillRect(-60, bottom - 8, 136, 14);
  c.fillStyle = css(g.suitTrim, .47); c.fillRect(-60, bottom - 8, 136, 1.6);
  c.restore();
}
const FOOT_PTS: Pt[] = [[-9, 8], [-7, -6], [6, -14.5], [26, -14], [44, -9], [57, -2], [65, 8], [64, 15], [58, 18], [52.6, 16.5], [48, 18], [40.6, 16.5], [35.5, 18], [12, 18], [-5, 17.38]];
function paintFoot(c: C2, f: FurPalette, suit = false, as?: Path2D) {
  const T = ramp(f);
  const foot = as ?? smooth(FOOT_PTS, true, 0.5);
  if (suit) return paintBoot(c, foot, 18);
  c.fillStyle = pawTone(f); c.fill(foot);
  c.save(); c.clip(foot);
  c.fillStyle = T.plane; c.fill(smooth([[-20, 12], [10, 11], [40, 12], [70, 10], [74, 30], [-22, 30]], true, 0.5));
  gradL(c, 0, -18, 4, 3, [[0, css(T.crease, .52)], [1, css(T.crease, 0)]]);
  c.fillStyle = digitTone(f);
  c.fill(wedge([33, -7], [42, 3], [40.6, 17.3], 2.6, 0.6));
  c.fill(wedge([46, -2], [54, 6], [52.6, 17.3], 2.6, 0.6));
  c.restore();
}
/** A hind foot from the front (reference 01), origin the middle of its sole: a broad flat-soled paw toward us, a
 * step darker than the lit fur, three toes told by two curved lines from its top to notches in the sole, a thin deep
 * wedge along its top where it tucks under the haunch. */
function frontFoot(p: Pick<Path2D, 'moveTo' | 'bezierCurveTo'>, turn: number, heel = 0, away = false) {
  // Tangents along the sole stay flat. Smoothing a polygon through
  // the toe notches put the pads below the floor in a close-up.
  const a = 12 * turn, b = 6 * turn;
  const x = -39 + .45 * a - 30 * heel;
  p.moveTo(a - 11, 0);
  p.bezierCurveTo(-18 + a, 0, x + 14, -.13, x + 6, -.48 - 1.6 * heel);
  p.bezierCurveTo(x + 1, -.7 - 1.6 * heel, x, -2 - 3 * heel, x, -8 - 6 * heel);
  p.bezierCurveTo(x, -21 - 5 * heel, -20 + a - 14 * heel, -31, 8 + b, -31);
  p.bezierCurveTo(27 + b, -31, 40 + .55 * b, -23, 40 + .55 * b, -9);
  p.bezierCurveTo(40 + .55 * b, -1, 39 + .55 * b, 0, b + 18, 0);
  if (away) { p.bezierCurveTo(b + 11, 0, a + 7, 0, a - 11, 0); return; }
  p.bezierCurveTo(b + 16, 0, b + 15, -.6, b + 15, -1.7);
  p.bezierCurveTo(b + 15, 0, b + 13, 0, b + 7, 0);
  p.bezierCurveTo(a - 4, 0, a - 9, 0, a - 9, -1.7);
  p.bezierCurveTo(a - 9, -.6, a - 9.5, 0, a - 11, 0);
}
function paintFootFront(c: C2, f: FurPalette, turn = 0, suit = false, heel = 0, away = false, as?: Path2D) {
  const T = ramp(f);
  // The heel rounds into the first toe. Carry the curve with the
  // paw as it rises so a step cannot expose a straight cut edge.
  const a = 12 * turn,
    b = 6 * turn;
  const foot = as ?? new Path2D();
  if (!as) { frontFoot(foot, turn, heel, away); foot.closePath(); }
  if (suit) {
    paintBoot(c, foot, 0);
    return;
  }
  c.save();
  c.clip(foot);
  gradL(c, -10, -33, 5, 1, [
    [0, mixs(T.mid, T.lit, 0.62 + .33 * turn)],
    [0.57, mixs(pawTone(f), T.mid, .19)],
    [1, mixs(T.crease, T.plane, 0.28)],
  ]);
  gradL(c, -31, -21, 26, -4, [
    [0, css(T.crease, 0.28 + 0.33 * turn)],
    [0.53, css(T.mid, 0.18)],
    [1, css(T.lit, 0.34)],
  ]);
  if (away) {
    // The heel turns a single plane towards us. The digits are on the far side.
    const edge = outside(foot);
    crescent(c, edge, css(T.rim, .71), -3.6, 2);
    crescent(c, edge, css(mixs(digitTone(f), f.nose, .44), .84), 0, -1.7);
    c.restore();
    return;
  }
  // Both feet turn toward the action. The opposing foot is mirrored,
  // so its toe creases sweep back the other way as the knee rolls.
  const roll = Math.max(0, -turn / FAR_TURN);
  c.fillStyle = css(T.crease, 0.17 - .03 * roll);
  for (const x of [-24, 2, 26]) c.fill(ell(x + b, -5, 11, 17, .41 - .63 * roll));
  gradE(c, 23 + 0.44 * b, -27, 24, 27, [
    [0, css(T.lit, 0.76)],
    [1, css(T.lit, 0)],
  ]);
  const edge = outside(foot), ink = mixs(digitTone(f), f.nose, .44);
  crescent(c, edge, css(mixs(T.rim, T.lit, .14), 1 - .78 * roll), -3.76, 1.97);
  crescent(c, edge, css(ink, .84), .3 - 1.4 * roll, -1.54);
  const crease = (x: number, y: number, reach: number) => {
    const start = x - reach + 20 * roll, mid = x + 6 - 9 * (heel + roll);
    y += 3.5 * roll;
    c.fillStyle = css(ink, .31 * (heel + roll));
    c.fill(wedge([start + 1, y + 1], [mid - 1, -17], [x - 2, -1], 4.02, .78));
    c.fillStyle = css(T.rim, .25 + .31 * heel);
    c.fill(wedge([start + 1, y - 1], [mid + 1, -22], [x + 3, -6], 2.84));
    c.fillStyle = ink;
    c.fill(wedge([start - 2, y], [mid, -22], [x, .4], 2.98 - .38 * heel - .05 * roll, .8));
  };
  if (heel) {
    // The toe planted in front stays light. Its heel rolls into
    // the darker ankle behind the belly.
    gradL(c, -53, -13, -1, -5, [
      [0, css(ink, .79 * heel)],
      [.54, css(T.crease, .94 * heel)],
      [1, css(T.crease, 0)],
    ]);
    c.fillStyle = css(ink, .8 * heel);
    c.fill(fixedPath('M-32 -23 Q-17 -31 15 -30 Q-14 -28 -32 -23Z'));
    c.fillStyle = css(T.mid, .49 * heel);
    c.fill(fixedPath('M4 0 Q5 -21 -5 -24 Q-17 -25 -25 -17 Q-9 -16 -10 1Z'));
    c.fillStyle = css(T.rim, .44 * heel);
    c.fill(fixedPath('M4 -6 Q3 -20 -9 -23 Q2 -16 4 -6Z'));
  }
  crease(-9 + a, -24 + 2 * heel, 8 + 6 * heel);
  crease(15 + b, -28 + 2 * heel, 7 + 7 * heel);
  const line = c.createLinearGradient(-24, -30, 18, -12);
  line.addColorStop(0, css(ink, .88 - .2 * heel));
  line.addColorStop(.48, css(ink, .7 + .25 * heel));
  line.addColorStop(1, css(ink, .14 + .57 * roll));
  c.strokeStyle = line;
  c.lineWidth = 2.29;
  c.stroke(foot);
  c.restore();
}

// One silhouette across the cast. The opening under the hook is cut by the S of the
// trunk itself. The dark centre turns into that same curve (references 01, 02, 07).
const PLUME_CENTER: Pt = [-152, -262];
const PLUME_TOP: Pt = [-150, -438];
// (room above and behind for the curl's own turn)
const TAIL_BOX = { x0: -346, x1: 56, y0: -468, y1: 18 };
const PART_PAD = 5;
const TAIL_W = TAIL_BOX.x1 - TAIL_BOX.x0, TAIL_H = TAIL_BOX.y1 - TAIL_BOX.y0;
const TAIL_RIM = .7;
const TAIL_ART = { w: TAIL_W, h: TAIL_H, ax: -TAIL_BOX.x0 / TAIL_W, ay: -TAIL_BOX.y0 / TAIL_H, pad: PART_PAD };
/** The plume is a little taller from the front, smaller behind a chair. */
const TAIL_BACK_K = 0.9, TAIL_FRONT_K = 1.026;
const tailK = (v: SqView, scale = 1) => scale * (v === 'back' ? TAIL_BACK_K : v === 'front' ? TAIL_FRONT_K : v === 'away' ? .842 : 1);
/** The seated tail's own turn toward the body (radians), over what it follows of the body's lean: its dome tucks behind
 * the head as it does on the standing figure (the head over the upper end of the body's shadow), and the tail reaches less far
 * behind the seat. */
const TAIL_BACK_TURN = 0.14;
/** Exclude counter light where the head overlaps the plume. */
const PLUME_R = 197;
/** how much further out than that circle the head's and the ears' counter rim stops (rig units): under the nape the
 * tail's trunk runs on down past the circle, and the last of the head's back edge there, on its own shoulders, kept a
 * tick of rim */
const PLUME_NAPE = 12;
/** The curl turns about the inside of the crown. The turn grows from nothing over the trunk to all of it at the far
 * side of the roll and runs out again down the outer edge of the stem, so the plume bends as one soft form. */
const CURL = { at: [-112, -320] as Pt, across: [-52, -246] as Pt, down: [-222, -22] as Pt, max: .34 };
const tipOf = (p: SqPose) => p.tailTip ? softLimit(p.tailTip, CURL.max, .6) : 0;
/** Position on the bent tail. Same arc and normal as the Stage sprite shader.
 * The anchor is at the root, with five units of atlas padding beyond the top. */
function onTail(at: Pt, scale: number, p: SqPose, out: Pt = [0, 0]): Pt {
  const [x, y] = curled(CURL, at, tipOf(p));
  const u = x * scale / Math.sqrt(p.tailCurl);
  const rise = -y * scale * p.tailCurl, a = -(p.tailBend ?? 0) * Math.min(0, y) / (PART_PAD - TAIL_BOX.y0);
  if (Math.abs(a) < 1e-5) {
    out[0] = u; out[1] = -rise;
  } else {
    const c = Math.cos(a), s = Math.sin(a);
    out[0] = u * c + rise * (1 - c) / a;
    out[1] = u * s - rise * s / a;
  }
  return out;
}

// Lower tangents of the two silhouettes below. The inner edge
// sits almost at the pivot. Farther out the bend changes where
// the stroke rests, especially on the broad coil.
const HEM: Pt[] = [[-143, -7], [-166, -22], [-186, -42], [-203, -68]];
const COIL_HEM: Pt[] = [[-149, -7], [-177, -20], [-204, -41], [-224, -63], [-239, -91]];
function tailFloor(p: SqPose, turn: number, k: number, coil: boolean) {
  const grade = p.grade ?? 0, sn = Math.sin(turn), cs = Math.cos(turn);
  const x = sn - grade * cs, y = cs + grade * sn;
  const dx = x * k / Math.sqrt(p.tailCurl), dy = y * k * p.tailCurl;
  let low = Math.max(-61 * dx + 4 * dy, -92 * dx + 6 * dy, -122 * dx + dy);
  if (x > 0) return Math.max(low, -36 * dx - 2 * dy, -12 * dx - 18 * dy, 5 * dx - 37 * dy);
  if (x > -.12) return low;
  const q: Pt = [0, 0];
  for (const point of coil ? COIL_HEM : HEM) {
    onTail(point, k, p, q);
    low = Math.max(low, q[0] * x + q[1] * y);
  }
  return low;
}

// The roll and the stem meet at the notch. Paint one unbroken
// curve. Only the rehearsal guides need to tell its two parts apart.
const ROUND_PLUME: Parameters<typeof profile>[0] = [
  [-35,185], [-35,70,48,5,128,3], [117,8], [133,1,161,0], [254,-1,308,72,308,145], [308,216,238,267,197,227],
  [210,255,219,282,215,305], [221,291], [221,320,214,338,206,355], [215,343], [192,408,142,452,62,442],
  [-33,430,-48,300,-35,185],
];
const COIL_PLUME: Parameters<typeof profile>[0] = [
  [-35,188], [-35,86,33,0,165,0], [264,0,308,78,308,145], [308,234,206,238,192,174],
  [189,231,295,302,212,387], [178,425,140,441,75,442], [-28,445,-49,302,-35,188],
];
function plumeProfile(coil: boolean) {
  const shape = profile(coil ? COIL_PLUME : ROUND_PLUME, 12);
  const notch = shape.corners[coil ? 3 : 5]!;
  const points = shape.points.map(([x, y]): Pt => [-x, y + PLUME_TOP[1]]);
  return { path: shape.path, roll: points.slice(0, notch + 1), stem: points.slice(notch) };
}
const roundPlume = plumeProfile(false), coiledPlume = plumeProfile(true);
const plumeOf = (coil: boolean) => coil ? coiledPlume : roundPlume;

/** How far the head and the plume stand off the back: where each one's shadow lies from it (rig units). */
const REAR_CAST = { head: [5, 21], plume: [17, 9] } as const;
const rearShade = (f: FurPalette) => css(mixs(ramp(f).plane, ramp(f).crease, .34), .84);
/** The head's outline as it falls on the shoulders and the arms. */
function headCast(p: SqPose, R: { neck: Pt; headA: number }, k: number): Path2D {
  const path = new Path2D(), cs = k * Math.cos(R.headA), sn = k * Math.sin(R.headA);
  const at = new DOMMatrix([cs, sn, -sn, cs, R.neck[0] + REAR_CAST.head[0], R.neck[1] + REAR_CAST.head[1]]);
  for (const part of headOutline(faceAt(p, 'away'), false)) path.addPath(part, at);
  return path;
}
/** The plume's outline as it falls on the back, following its sway, bend and curl. (Wound the way the head's is, so the
 * two fill as one shadow.) */
function plumeCast(p: SqPose, R: { tailBase: Pt; tailAngle: number }, k: number, coil: boolean): Path2D {
  const { roll, stem } = plumeOf(coil), cs = Math.cos(R.tailAngle), sn = Math.sin(R.tailAngle);
  return smooth([...roll, ...stem.slice(1)].map((point): Pt => {
    const q = onTail(point, k, p);
    return [R.tailBase[0] + q[0] * cs - q[1] * sn + REAR_CAST.plume[0], R.tailBase[1] + q[0] * sn + q[1] * cs + REAR_CAST.plume[1]];
  }).reverse());
}

function paintTail(c: C2, f: FurPalette, darkTip: SquirrelSpec['darkTip'] = false) {
  const { tailOuter: sun, tailAmber: gold, tailOrange: mid, tailCore: dark } = f;
  const rim = mixs(sun, f.tailStrand, .61), deep = f.tailDeep ?? mixs(dark, f.lid, 0.3);
  // Coordinates here run out from the body and down from the crown.
  // One roll of fur. The underside turns back into the lock before
  // the latter sweeps down to the ground. Keep their last tangent
  // inside the shape so no ray of sky cuts the roll in two in a bend.
  const shape = plumeOf(darkTip === 'coil').path();
  const band = (path: string, top: string, low: string, y0 = 0, y1 = 437) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, top); g.addColorStop(1, low);
    c.fillStyle = g; c.fill(fixedPath(path));
  };
  c.save(); c.scale(-1, 1); c.translate(0, PLUME_TOP[1]);
  c.fillStyle = dark; c.fill(shape); c.clip(shape);
  gradL(c, 0, 52, 50, 424, [[0, mid], [.38, dark], [.84, deep], [1, dark]]);
  if (darkTip === 'coil') {
    // Concentric ribbons follow the return stroke. The end curls back
    // into its own shadow. The last dark line disappears under the roll.
    band('M-62 -11H336V464H-62Z', mixs(sun,gold,.22), mixs(gold,mid,.6), 7,276);
    band('M209 0 C77 1 -24 105 13 243 L-21 201 H-64 V468 H337V-8Z',
      mixs(gold,mid,.31), mixs(gold,dark,.43), 2,293);
    band('M267 51 C153 24 4 100 52 252 C75 316 147 359 106 407 L6 467H353Z',
      mixs(gold,dark,.44), mixs(gold,dark,.713), 48,323);
    band('M333 150 C312 -1 99 -6 108 133 C111 215 205 258 112 420 L58 454 H347Z',
      mixs(gold,dark,.653), mixs(gold,deep,.731), 92,351);
    band('M309 200 C326 61 160 53 158 164 C157 247 235 286 113 424 L137 463 H343 V260Z',
      mixs(dark,deep,.251), mixs(deep,mid,.238), 113,333);
    band('M9 322 C53 156 209 194 204 324 Q202 347 196 352 L145 409 L110 433 H-40Z',
      mixs(gold,mid,.741), mixs(dark,mid,.234), 212,405);
    band('M-19 344 C72 161 201 217 196 352 C190 429 128 453 66 455 H-40Z',
      mixs(deep,mid,.394), mixs(mid,dark,.531), 212,405);
    band('M192 170 C197 95 283 101 283 173 C283 207 261 229 235 232 Q186 211 192 170Z',
      mixs(dark,deep,.83), mixs(deep,mid,.117), 131,232);
    band('M201 135 C169 185 222 224 228 254 C224 221 185 177 201 135Z',
      mixs(f.lid,deep,.312), dark, 149,215);
    band('M89 10 Q130 -4 245 9 Q195 4 154 5 Q91 10 55 39Z', rim, gold, 0, 35);
    c.restore();
    return;
  }
  if (darkTip === true) {
    // The other face of the same plume. Light breaks across the crown
    // and falls away at the curl. Run its shadow back down to the root.
    const chestnut = mixs(dark, deep, .57);
    // (by way of the gold and the orange: straight from the palest fur to the darkest is tan on the way)
    gradL(c, 0, 6, 0, 354, [[0, sun], [.34, mixs(gold, mid, .35)], [.62, mixs(mid, dark, .35)], [1, dark]]);
    band('M191 -8 C110 -3 16 26 39 145 Q23 127 23 97 C-3 197 71 207 -51 352 L-53 451 H341 V-16Z',
      mixs(gold,sun,.24), mixs(mid,deep,.299), 78,314);
    band('M245 -8 C126 11 82 66 63 105 Q49 88 56 65 C19 106 33 164 38 191 L29 171 Q53 268 -41 362 L-39 454 H340 V-16Z',
      mixs(mid,gold,.534), mixs(dark,deep,.38), 61,292);
    band('M328 166 C276 47 190 -13 112 52 Q136 45 171 56 C103 51 73 131 83 206 Q65 171 67 136 C42 174 119 209 1 326 L28 270 Q39 204 -34 383 V472 H356Z',
      mixs(mid,dark,.572), mixs(dark,deep,.41), 54,362);
    band('M335 207 C310 44 97 14 96 153 C94 207 106 268 39 306 Q66 254 62 216 C33 305 -34 308 -39 394 L-49 451 H358Z',
      mixs(mixs(dark,f.cream,.071),mid,.148), mixs(deep,dark,.53), 105,344);
    band('M197 221 C244 270 306 171 239 118 C166 60 103 136 135 219 C158 278 149 353 53 369 Q173 381 196 296 Q205 269 197 221Z',
      mixs(deep,mixs(dark,f.cream,.107),.418), mixs(deep,dark,.144), 138,316);
    band('M218 142 C190 186 196 229 240 244 C187 240 173 177 218 142Z',
      mixs(chestnut,f.nose,.287), mixs(deep,f.nose,.23), 155,232);
    band('M-47 238 Q24 149 24 79 L16 101 C25 50 64 13 130 6 L87 15 Q138 -3 203 3 Q93 -24 -61 3Z', rim, gold, 8,161);
    band('M0 291 C107 418 183 372 201 280 C213 376 143 468 24 423 Q-2 390 0 291Z',
      mixs(mid,deep,.6), mixs(dark,deep,.69), 279,429);
    band('M205 246 C186 270 244 369 101 444 C188 410 248 348 205 246Z',
      mixs(dark,mid,.21), mixs(mid,dark,.89), 261,432);
    band('M-48 102 C-40 187 99 274 79 449 H-62Z',
      css(dark,0), css(mixs(deep,f.nose,.5),.94), 166,336);
    c.restore();
    return;
  }
  // Light runs round the curl (01), or grazes the back of the roll
  // (02). Paint every return stroke through the stem to the root.
  const roll = darkTip === 'roll', warm = mixs(mid, gold, .42);
  const umber = mixs(dark, deep, .68), inner = mixs(deep, f.nose, .48);
  const honey = mixs(gold, f.cream, .38), russet = mixs(dark, honey, .25);
  band('M158 -12 C33 -3 4 109 42 192 C93 303 126 337 13 464 H341V-14Z',
    roll ? mixs(honey, warm, .52) : mixs(mid, gold, .5), roll ? mixs(deep, f.nose, .21) : mixs(dark, deep, .83), 32, 309);
  const glow = mixs(sun, f.cream, .51);
  if (roll) {
    // The return stroke takes a little reflected light from the sunlit
    // edge. Take the leading ribbon right into it, past the dark hollow.
    band('M289 81 C187 -51 55 14 67 160 C74 243 211 337 27 449 L348 464 L334 -14Z',
      mixs(honey, warm, .68), mixs(inner, russet, .083), 47, 351);
    band('M293 121 C253 42 129 56 130 152 C131 233 247 344 42 450 H354V-20Z',
      mixs(honey, russet, .42), mixs(russet, inner, .75), 113, 431);
    band('M260 86 C196 39 112 93 133 181 C112.7 94 196 40 260 86Z',
      mixs(russet, umber, .55), mixs(russet, deep, .41), 67, 176);
    band('M147 212 C119 76 274 69 274 177 C274 239 215 273 191 233 L231 343 L202 463 H62 C242 373 161 277 147 212Z',
      mixs(honey, dark, .7), mixs(deep, russet, .32), 129, 403);
    band('M182 204 C204 318 170 394 53 448 H238 L247 314Z',
      mixs(honey, dark, .58), mixs(umber, russet, .19), 238, 431);
    band('M179 205 C163 123 260 121 240 200 C232 231 206 247 189 231Z',
      mixs(inner, f.nose, .23), mixs(umber, russet, .49), 142, 226);
    band('M181 209 C158 139 227 121 238 174 C199 154 181 188 190 218Z',
      mixs(inner, f.nose, .18), mixs(inner, russet, .36), 156, 228);
    band('M178 196 C202 265 214 363 95 439 Q206 433 237 316 Q220 272 197 227 Q183 211 178 196Z',
      mixs(honey, f.cream, .56), mixs(dark, russet, .94), 224, 439);
    band('M205 241 Q224 296 201 330 Q209 321 213 304 Q199 396 108 445 C189 466 250 313 205 241Z',
      mixs(gold, honey, .64), mixs(honey, umber, .53), 267, 420);
    band('M-57 -9 H332 V274 H211 C306 235 321 23 176 43 Q195 28 212 29 C144 1 72 65 66 115 Q60 63 115 22 C72 43 13 119 9 176 Q3 129 20 97 Q-9 136 -21 194 Q-26 136 0 85 Q-38 116 -57 196Z',
      mixs(sun, gold, .62), mixs(honey, warm, .47), 12, 203);
    band('M218 240 C301 233 337 66 201 11 C338 28 365 261 218 240Z',
      mixs(sun, f.cream, .38), mixs(honey, russet, .43), 38, 220);
    band('M-61 216 C-54 47 56 -39 237 3 L271 32 Q205 1 143 14 Q60 33 20 102 Q47 53 76 36 Q-9 87 -22 171 Q-27 116 -10 96 Q-38 148 -33 217Z',
      glow, mixs(sun, gold, .58), 2, 119);
    band('M205 253 Q227 297 202 335 Q215 322 218 301 Q209 399 108 438 C217 424 249 304 205 253Z',
      mixs(honey, f.cream, .56), mixs(honey, russet, .44), 273, 408);
    c.restore();
    return;
  }
  band('M321 114 C207 -14 60 24 74 173 C84 276 208 356 22 446 H353V-14Z',
     mixs(warm, gold, .2), mixs(dark, deep, .62), 44, 302);
  band('M310 156 C287 26 112 29 119 177 C123 249 190 360 37 443 H353V-20Z',
     mixs(warm, gold, .62), mixs(mid, dark, .82), 114, 356);
  band('M134 220 C126 153 158 109 211 112 C293 117 284 220 218 240 L245 337 L209 462 H55 C196 377 142 291 134 220Z',
     mixs(warm, mid, .46), mixs(dark, mid, .55), 127, 322);
  band('M195 219 C185 196 197 158 228 158 C267 155 256 231 202 225Z',
     mixs(dark, deep, .32), mixs(dark, mid, .35), 161, 224);
  band('M196 222 C177 168 242 137 244 174 Q232 159 213 165 C237 183 225 211 196 222Z',
     umber, dark, 157, 210);
  band('M210 167 C121 239 247 319 56 408 C152 446 251 370 214 270 C198 231 182 203 210 167Z',
     mixs(warm, gold, .48), mixs(mid, dark, .72), 186, 406);
  band('M210 167 C179 199 228 254 171 309 C176 258 141 201 210 167Z',
     mixs(gold, sun, .12), mixs(mid, gold, .7), 187, 276);
  band('M193 215 Q210 311 167 352 Q184 344 202 325 Q181 394 125 406 Q145 404 163 392 Q128 422 75 444 Q212 449 233 315Z',
     mixs(sun, gold, .29), mixs(gold, mid, .54), 308, 434);
  band('M205 256 Q231 294 201 361 Q206 355 212 343 Q179 421 83 448 Q209 446 233 345Z',
     mixs(glow, gold, .24), mixs(sun, mid, .43), 305, 422);
  band('M125 135 Q139 82 222 57 Q193 63 164 89 Q212 60 252 104 Q238 97 225 99 Q261 121 264 167 C254 99 194 52 125 135Z',
     mixs(sun, gold, .53), mixs(gold, mid, .12), 65, 131);
  band('M-28 193 Q46 7 142 3 Q94 36 91 115 Q133 40 228 57 Q194 46 164 46 C276 17 358 184 220 243 L290 248 H346V-19 H-28Z',
     mixs(sun, gold, .41), mixs(sun, gold, .57), 24, 162);
  band('M-27 131 Q46 7 141 4 L118 16 Q170 -3 247 35 Q176 7 118 65 C200 -18 301 64 327 153 L339 -12 H-27Z',
     glow, sun, 14, 84);
  band('M293 176 Q301 160 296 140 Q304 195 256 232 C302 216 317 183 323 157 L312 94 Q316 127 293 176Z',
     glow, rim, 142, 221);
  c.restore();
}

// ---- gear ----
/** how far the hard hat and the cap, drawn for a crown at −198, sit down onto the skull's top */
const GEAR_DY = 12;
// The visor leads the face through a turn. Take its clearance
// from the same arcs as its paint, including the overhang at full yaw.
type HatArc = [x: number, y: number, w: number, h: number, angle?: number, from?: number, to?: number];
function hatArcs({ ps, cx, pc, away }: FaceGeo, hard: boolean) {
  const dome: HatArc = hard
    ? [cx + 4 * ps, -160, 102, 80, -0.035 * ps, Math.PI, Math.PI * 2.02]
    : [cx + 4 * ps, -147, 102, 86, -0.045 * ps, Math.PI, Math.PI * 2.024];
  const band: HatArc = hard ? [cx + 8 * ps, -159, 118 + 4 * ps, 9.5] : [cx + 4 * ps, -147, 103, 6];
  const visor: HatArc = hard
    ? [cx + 72 * ps, -156, 58 + 6 * ps, 9]
    : [cx + 70 * ps, -145, 96 - 22 * ps, 20 + 8 * (1 - ps), 0, 0, Math.PI];
  if (away) {
    const show = 1 - smootherstep(.005, hard ? .42 : .6, away);
    const end = Math.min(band[0] + band[2] - 3, visor[0] + visor[2]);
    visor[0] = lerp(end, visor[0], show);
    visor[2] = lerp(1, visor[2], show);
    visor[3] = lerp(1, visor[3], show);
  }
  const button: HatArc = [cx + 6 * ps, -232, 10, 10];
  return { dx: -8 * ps * pc, dome, band, visor, button };
}
function hatPath([x, y, w, h, a = 0, from = 0, to = TAU]: HatArc) {
  const p = new Path2D();
  p.ellipse(x, y, w, h, a, from, to);
  p.closePath();
  return p;
}
function hatEdge(dx: number, [x, y, w, h, a = 0, from = 0, to = TAU]: HatArc) {
  const n = Math.ceil((to - from) * Math.sqrt(w / 2));
  const loop: Pt[] = [];
  for (let j = 0; j < n + (to - from < TAU ? 1 : 0); j++) {
    const t = from + (j * (to - from)) / n;
    const [u, v] = rotP([w * Math.cos(t), h * Math.sin(t)], a);
    loop.push([dx + x + u, GEAR_DY + y + v]);
  }
  return loop;
}
/** The hard hat on a turned head (origin the neck): the dome over the skull, the brim round it (its visor toward the
 * way the head faces), the ridge along the crown's middle. */
function paintHatT(c: C2, G: FaceGeo) {
  const g = GEAR, ps = G.ps, cx = G.cx;
  const arcs = hatArcs(G, true);
  c.translate(arcs.dx, GEAR_DY);
  const dome = hatPath(arcs.dome);
  cel(c, dome, g.hardhat, g.hardhatShade, ell(cx + 14 + 16 * ps, -236, 110, 76, -0.08 * ps));
  c.save(); c.clip(dome);
  gradE(c, cx + 36, -216, 114, 76, [[0, css(g.stripe,.42)],[1,css(g.hardhat,0)]]);
  c.fillStyle = mixs(g.hardhat, g.hardhatShade, .9);
  const rx = cx + 58 * ps * Math.sin(G.yaw * D2R), rw = 8 + 6 * Math.cos(G.yaw * D2R);
  c.fill(smooth([[rx - rw, -170], [rx - rw * 0.8, -236], [rx + rw * 0.8, -236], [rx + rw, -170]], true, 0.2));
  c.lineWidth = 3; c.strokeStyle = css(g.stripe,.6);
  c.beginPath(); c.moveTo(rx + rw * .65, -235); c.quadraticCurveTo(rx + rw, -224, rx + rw, -180); c.stroke();
  c.fillStyle = css(g.stripe,.4); c.fill(ell(cx - 38 + rx * .08, -220, 19, 4, -.4));
  for (let i = 0; i < 3; i++) {
    const x = cx - 78 + i * 13;
    c.fillStyle = mixs(g.hardhatShade, g.strap, .55); c.fill(ell(x, -182 - i, 3.7, 7, .25));
    c.fillStyle = g.hardhat; c.fill(ell(x, -177 - i, 4, 3));
  }
  c.restore();
  const lip = union(hatPath(arcs.band), hatPath(arcs.visor));
  c.save(); c.clip(lip);
  gradL(c, cx, -170, cx, -149, [[0,mixs(g.stripe,g.hardhat,.5)], [.45,g.hardhat], [.53,g.hardhatShade], [1,mixs(g.hardhatShade,g.vestShade,.6)]]);
  c.restore();
}
/** The cap's shade and its visor's underside (from the cast's own reds). */
const capShade = () => mixs(FUR.coral.deep, GEAR.toolbox, 0.3), capUnder = () => mixs(FUR.coral.deep, FUR.coral.nose, 0.4);
/** The cap on a turned head (origin the neck): the dome over the skull, the visor in front of its rim toward the way the
 * head faces (a flattened half-disc whose top catches the light, its lower edge a step darker), the button on top. */
function paintCapT(c: C2, G: FaceGeo) {
  const g = GEAR, ps = G.ps, cx = G.cx, sh = capShade();
  const arcs = hatArcs(G, false);
  c.translate(arcs.dx, GEAR_DY);
  const dome = hatPath(arcs.dome);
  cel(c, dome, g.toolbox, sh, ell(cx + 34 + 14 * ps, -172, 116, 92, -0.1 * ps));
  c.save(); c.clip(dome);
  gradE(c, cx + 23, -212, 92, 66, [[0,css(g.toolboxLit,.98)], [1,css(g.toolboxLit,0)]]);
  c.fillStyle = css(g.toolboxLit,.65); c.fill(ell(cx + 27 + 12 * ps, -234, 61, 14, .11 * ps));
  const seam = cx + ps * 72;
  c.beginPath(); c.moveTo(cx + 6 * ps,-233); c.quadraticCurveTo(seam, -219, seam, -146);
  c.lineWidth = 2.3; c.strokeStyle = css(sh, .64); c.stroke();
  c.translate(2, 0); c.strokeStyle = css(g.toolboxLit, .8); c.lineWidth = .96; c.stroke();
  c.fillStyle = sh; c.fill(ell(cx - 48 + 21 * ps, -194, 4.4, 5.4));
  c.fillStyle = css(g.toolboxLit, .9); c.fill(ell(cx - 48 + 21 * ps, -191, 3.85, 2.7));
  c.restore();
  c.fillStyle = sh; c.fill(hatPath(arcs.band));
  // the visor: centred on the face's longitude, wider toward the full front
  const [vx, vy, vw, vh] = arcs.visor;
  const lower = (dy: number, w: number, h: number) => { const p = new Path2D(); p.ellipse(vx, vy - 2 + dy, w, h, 0, 0, Math.PI); p.closePath(); return p; };
  if (G.away) {
    const x = -99 * G.ps, open = smootherstep(.36, .8, G.away);
    c.save(); c.clip(union(dome, hatPath(arcs.band))); c.globalAlpha *= open;
    c.fillStyle = sh; c.fill(ell(x, -155, 23, 18));
    c.fillStyle = mixs(sh, g.toolbox, .55); c.fillRect(x - 27, -154, 54, 10);
    c.fillStyle = capUnder(); for (let i = -2; i < 3; i++) c.fill(ell(x + 6 * i, -149, 1.6, 1.6));
    c.restore();
  }
  c.fillStyle = g.toolboxLit; c.fill(hatPath(arcs.button));
  if (vh <= 4) return;
  c.fillStyle = capUnder(); c.fill(hatPath(arcs.visor));
  c.save(); c.clip(lower(0, Math.max(.01, vw - 3), Math.max(.01, vh - 5)));
  gradL(c, vx - vw, 0, vx + vw, 0, [[0, sh], [.6,g.toolbox], [1,g.toolboxLit]]);
  c.strokeStyle = css(g.toolboxLit,.82); c.lineWidth = 1.6; c.stroke(lower(2, Math.max(.01, vw - 10), Math.max(.01, vh - 12)));
  c.restore();
}
function vestTape(c: C2, y: number) {
  const g = GEAR, path = new Path2D();
  path.moveTo(-190, y - 26); path.quadraticCurveTo(10, y + 26, 190, y - 26);
  c.strokeStyle = g.vestShade; c.lineWidth = 22; c.stroke(path);
  const tape = c.createLinearGradient(-91, 0, 102, 0);
  tape.addColorStop(0, mixs(g.stripe, g.vestShade, .53)); tape.addColorStop(.59, g.stripe);
  tape.addColorStop(1, mixs(g.stripe, g.hardhat, .36));
  c.strokeStyle = tape; c.lineWidth = 16; c.stroke(path);
}
function paintVestBack(c: C2, slim: number) {
  const g = GEAR, vest = new Path2D();
  c.save(); c.clip(backShape(slim));
  vest.rect(-140, -230, 280, 168);
  cel(c, vest, g.vest, g.vestShade, ell(30 * slim, -150, 96 * slim, 110));
  c.save(); c.clip(vest);
  gradE(c, 13, -154, 76, 132, [[0,css(g.hardhat,.53)], [1,css(g.hardhat,0)]]);
  vestTape(c, -138); vestTape(c, -91);
  c.restore();
  c.fillStyle = g.stripe;
  c.translate(0, -175); c.rotate(0.6); c.fillRect(-120, -6, 240, 12); c.rotate(-1.2); c.fillRect(-120, -6, 240, 12);
  c.restore();
}
function vestPanels(slim: number, bend: Bend = still) {
  return smooth(slimX([
    [-59,-223], [-30,-228], [0,-166], [30,-228], [59,-223],
    [44,-206], [48,-177], [83,-143], [132,-66],
    [-139,-66], [-83,-143], [-48,-177], [-44,-206],
  ], slim).map(bend), true, .22);
}
/** The edge of a vest, facing us and in profile: from the shoulder down the V to the zip and up the other side, round
 * the far armhole to the hem, and along that and up our own armhole. In profile only the near side of the V is in sight. */
const VEST_EDGE: [front: Pt, side: Pt][] = [
  [[-59, -223], [-60, -262]], [[-30, -228], [22, -240]], [[-20, -207], [55, -200]], [[-10, -187], [86, -163]], [[0, -166], [110, -130]],
  [[30, -228], [170, -228]], [[59, -223], [200, -223]], [[44, -206], [200, -206]], [[48, -177], [200, -177]], [[83, -143], [200, -143]], [[132, -66], [200, -62]],
  [[-139, -66], [-190, -62]], [[-83, -143], [-190, -143]], [[-48, -177], [-180, -177]], [[-44, -206], [-150, -206]],
];
/** Where its shade starts down the back in profile, by height. */
const VEST_BACK: Pt[] = [
  [-2, -262], [-16, -240], [-27, -222], [-39, -204], [-47, -186], [-54, -170], [-59, -155], [-62, -140], [-61, -125], [-53, -110], [-34, -96], [-18, -84], [-10, -72], [-6, -58], [-5, -44], [-5, -34],
];
/** The hi-vis vest from the front by three quarters (`turn` 1) into profile (`v` 1). One drawing goes all the way: its
 * back comes round behind the arm once there is any of it to see, and its opening goes on to the side he turns to. */
function paintVest(c: C2, slim: number, turn = 0, v = 0, inside = smooth(slimX(v ? SIDE_BODY : coatPoints(0, turn), slim))) {
  const g = GEAR, dx = 23 * turn, wrap = smootherstep(0, .56, turn), S = (pts: Pt[], closed = true, t = .3) => smooth(slimX(pts, slim), closed, t);
  // (wider than the pear all the way down: the outline cuts it, so it wraps the flanks; its hem between the haunches)
  const edge: Pt[] = [];
  through(traceInto(edge, 6), VEST_EDGE.map(([[x, y], side], i): Pt => lerpP([x + dx - (i === 11 ? 51 : i === 12 ? 67 : 0) * wrap, y - (i === 12 ? 7 * wrap : 0)], side, v)), true, lerp(.22, .3, v));
  const front = polyPath(slimX(edge, slim)), part = (i: number, j: number) => { const p = new Path2D(); slimX(edge.slice(6 * i, 6 * j + 1), slim).forEach(q => p.lineTo(...q)); return p; };
  // (dressed shoulders come round by .58: the back is whole by then)
  const x = lerp(-176, -52, smootherstep(.06, .56, turn));
  const back = S([[-230, -262], [x + 16, -262], [x + 8, -225], [x - 4, -190], [x - 3, -165], [x + 12, -140], [x + 34, -112], [-230, -112]]), whole = union(front, back);
  const wide = (y: number) => 84 * Math.sqrt(1 - ((y + 150) / 120) ** 2);
  c.save(); c.clip(inside);
  cel(c, whole, g.vest, g.vestShade, S([
    ...VEST_BACK.map(([to, y]): Pt => [lerp(dx - wide(y), to, v), y]), ...VEST_BACK.map(([, y]): Pt => [lerp(dx + wide(y), 170, v), y]).reverse(),
  ], true, .5));
  c.clip(whole);
  c.save(); c.globalAlpha *= 1 - v;
  gradL(c, 0, -207, 0, -68, [[0,css(g.hardhat,.48)], [1,css(g.hardhat,0)]]); c.restore();
  c.save(); c.globalAlpha *= v;
  gradE(c, 13, -154, 76, 132, [[0,css(g.hardhat,.53)], [1,css(g.hardhat,0)]]); c.restore();
  c.save(); c.translate(dx * (1 - v) * slim, 4 * v); vestTape(c, -142); vestTape(c, -95); c.restore();
  const trim = (line: Path2D) => {
    c.lineWidth = 7; c.strokeStyle = g.vestShade; c.stroke(line);
    c.lineWidth = 3.5; c.strokeStyle = g.hardhat; c.stroke(line);
  };
  // (our armhole is under the arm by the time it closes)
  const open = 1 - smootherstep(0, .2, v);
  if (open) {
    c.save(); c.globalAlpha *= open;
    c.save(); c.clip(front); c.clip(outside(back), 'evenodd'); trim(part(11, 15)); c.restore();
    c.clip(back); c.clip(outside(front), 'evenodd'); trim(S([[x + 16, -262], [x + 8, -225], [x - 4, -190], [x - 3, -165], [x + 12, -140]], false)); c.restore();
  }
  c.clip(front); trim(part(0, 11));
  c.translate(lerp(dx, 110, v) * slim, 26 * v);
  c.fillStyle = g.vestShade; c.fillRect(-3, -194, 7, 129);
  c.fillStyle = g.hardhat; c.fillRect(2, -194, 2, 129);
  c.fillStyle = g.strap; c.fillRect(-5, -163, 10, 11);
  c.restore();
}
/** the lenses' radii (head units: the profile's, the turned head's), round the eyes as draws them */
const LENS_T = 36.5;
function paintLensT(c: C2) {
  c.save(); c.clip(ell(0, 0, LENS_T, LENS_T));
  gradL(c, -3, -37, 0, 36, [[0,css(GEAR.lens,.14)],[.48,css(GEAR.lens,.01)],[1,css(GEAR.lens,.045)]]);
  c.fillStyle = css(GEAR.stripe, .2);
  c.fill(fixedPath('M-53 20L-11 -41H-1L-43 20Z'));
  c.restore();
  c.strokeStyle = GEAR.glasses; c.lineWidth = 6.5;
  c.beginPath(); c.arc(0, 0, LENS_T, 0, TAU); c.stroke();
  c.strokeStyle = css(GEAR.lens, 0.7); c.lineWidth = 3.2;
  c.beginPath(); c.arc(0, 0, LENS_T - 8, -2.4, -1.6); c.stroke();
}
/** The bridge and the two temples follow the sockets through a nod.
 * Paint in the face's own clip so a bow cannot stick out past the fur.
 * The projecting nose covers the inside rim of the far lens on a turn. */
function paintFrames(c: C2, G: FaceGeo) {
  const [near, far] = G.eyes as [FeatT, FeatT];
  const nr = LENS_T * near.sx, fr = LENS_T * far.sx;
  c.save();
  c.lineCap = 'round';
  c.lineWidth = 5.6;
  c.strokeStyle = GEAR.glasses;
  const temple = (e: FeatT, r: number, length: number) => {
    const u = e.x - e.inner * r;
    c.beginPath();
    c.moveTo(u, e.y - 5);
    c.lineTo(u - e.inner * length, e.y - 10 - .42 * G.drop);
    c.stroke();
  };
  temple(near, nr, 28 + 128 * G.ps);
  const lens = (e: FeatT) => {
    c.save();
    c.translate(e.x, e.y); c.scale(e.sx, e.sy);
    paintLensT(c); c.restore();
  };
  if (far.vis > .02) {
    c.save();
    c.globalAlpha *= far.vis;
    const beside = new Path2D();
    beside.rect(-200,-220,400,300);
    beside.addPath(nosePath(G));
    c.clip(beside, 'evenodd');
    const start = near.x+nr, end = far.x-fr;
    c.beginPath();
    c.moveTo(start, near.y-1);
    c.quadraticCurveTo(lerp(start,end,.56), (near.y+far.y)*.5 - 13, end, far.y-1);
    c.stroke();
    const length = 26 * smootherstep(.41,0,G.ps);
    if (length>0) temple(far,fr,length);
    lens(far);
    c.restore();
  }
  lens(near);
  c.restore();
}
const PACK_ART = { w: 110, h: 170, ax: 140 / 110, ay: 222 / 170, pad: PART_PAD };
const PACK_SHIFT = 6;
const PACK_BODY: Pt[] = [
  [-58, -204],
  [-84, -214],
  [-110, -206],
  [-128, -182],
  [-134, -140],
  [-132, -96],
  [-122, -66],
  [-100, -57],
  [-68, -59],
  [-54, -74],
  [-51, -140],
  [-53, -188],
];
const PACK_FLAP: Pt[] = [
  [-56, -198],
  [-70, -213],
  [-96, -215],
  [-118, -203],
  [-132, -179],
  [-135, -152],
  [-127, -146],
  [-115, -157],
  [-98, -170],
  [-77, -177],
  [-57, -181],
];
const PACK_POCKET: Pt[] = [
  [-125, -120],
  [-134, -112],
  [-138, -90],
  [-133, -72],
  [-119, -66],
  [-113, -80],
  [-115, -104],
];
const PACK_EDGES = [
  ...[PACK_BODY, PACK_FLAP, PACK_POCKET].map((edge) => smoothOutline(edge, 0.42)),
  smoothOutline(
    [
      [-103, -207],
      [-95, -220],
      [-85, -219],
      [-77, -208],
    ],
    0.4
  ),
  smoothOutline(
    [
      [-139, -146],
      [-127, -146],
      [-127, -133],
      [-139, -133],
    ],
    0.3
  ),
].map((edge) => edge.map(([x, y]): Pt => [x + PACK_SHIFT, y]));
/** The backpack in side view, on its wearer's back (origin: the seat point; inside its bake box, x −140..−30, y
 * −222..−52): a school bag seen from the side — a domed padded body, a rounded flap over its top closed by a strap and buckle on its outer face, a puffy
 * front pocket, a side pocket, a small grab handle, a padded back panel, soft
 * shading (lit top and outer face, a broad shade toward the wearer's back and its base), no outlines, seams as fine lines. */
function paintBackpack(c: C2) {
  const g = GEAR, B = g.backpack, lit = g.backpackLit, shade = mixs(B, g.strap, 0.38), deep = mixs(B, g.strap, 0.62), hi = mixs(lit, g.stripe, 0.35);
  const metal = mixs(g.stripe, lit, 0.3);
  const lg = (x0: number, y0: number, x1: number, y1: number, st: Stops) => { const gr = c.createLinearGradient(x0, y0, x1, y1); for (const [k, col] of st) gr.addColorStop(k, col); return gr; };
  const rg = (x: number, y: number, r: number, st: Stops) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); for (const [k, col] of st) gr.addColorStop(k, col); return gr; };
  c.translate(PACK_SHIFT, 0); // (in against the body's back, which is narrower toward the shoulders)
  // the grab handle on top (behind the dome)
  c.lineCap = 'round';
  c.strokeStyle = g.strap; c.lineWidth = 5; c.beginPath(); c.moveTo(-100, -206); c.bezierCurveTo(-98, -222, -82, -222, -80, -208); c.stroke();
  // the body: a padded dome in profile, its back flat against the wearer's back, its outer face bulging a little; lit, as the
  // other gear, on the side toward the wearer's front (the light falls past the shoulder), its outer face and base in shade
  const body = smooth(PACK_BODY, true, .42);
  c.fillStyle = rg(-76, -158, 96, [[0, mixs(B, lit, 0.62)], [0.5, mixs(B, lit, 0.2)], [1, shade]]); c.fill(body);
  c.save(); c.clip(body);
  // its outer face: a narrow panel along the front, a step darker, the rim light on its edge
  c.fillStyle = css(shade, 0.75); c.fill(smooth([[-112, -204], [-128, -184], [-134, -140], [-132, -98], [-122, -68], [-112, -66], [-116, -100], [-118, -150]], true, 0.4));
  c.strokeStyle = css(hi, 0.5); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-131, -172); c.bezierCurveTo(-136, -140, -134, -100, -126, -72); c.stroke();
  // the base a step darker, a thin shade where it touches the wearer's back
  c.fillStyle = lg(0, -86, 0, -56, [[0, css(deep, 0)], [1, css(deep, 0.6)]]); c.fillRect(-140, -88, 92, 34);
  c.fillStyle = lg(-60, 0, -50, 0, [[0, css(deep, 0)], [1, css(deep, 0.4)]]); c.fillRect(-60, -220, 12, 170);
  // the side pocket, puffy, low on the side panel
  c.fillStyle = lg(0, -112, 0, -64, [[0, mixs(B, lit, 0.4)], [1, shade]]); c.fill(smooth([[-106, -110], [-66, -112], [-60, -90], [-66, -66], [-104, -64], [-110, -88]], true, 0.4));
  c.strokeStyle = css(deep, 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-104, -104); c.quadraticCurveTo(-86, -108, -64, -106); c.stroke();
  c.restore();
  // the flap over the top, down the outer face to the buckle; its stitched hem; the shade it casts
  const flap = smooth(PACK_FLAP, true, .42);
  c.save(); c.clip(body); c.fillStyle = css(deep, 0.42); c.fill(smooth([[-58, -178], [-80, -172], [-104, -162], [-122, -144], [-112, -140], [-96, -156], [-76, -166], [-58, -170]], true, 0.4)); c.restore();
  c.fillStyle = lg(-70, -215, -120, -150, [[0, mixs(B, lit, 0.7)], [0.6, mixs(B, lit, 0.3)], [1, mixs(B, g.strap, 0.1)]]); c.fill(flap);
  c.save(); c.clip(flap);
  c.strokeStyle = css(hi, 0.55); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-118, -198); c.bezierCurveTo(-104, -210, -84, -214, -62, -206); c.stroke();
  c.strokeStyle = css(deep, 0.55); c.lineWidth = 1.3; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(-126, -156); c.bezierCurveTo(-110, -168, -84, -177, -60, -177); c.stroke(); c.setLineDash([]);
  c.restore();
  // the strap down the outer face to the buckle
  c.fillStyle = g.strap; c.fill(smooth([[-136, -154], [-128, -154], [-128, -124], [-136, -124]], true, 0.2));
  c.fillStyle = css(deep, 0.5); c.fill(smooth([[-139, -144], [-126, -144], [-126, -130], [-139, -130]], true, 0.3));
  c.fillStyle = metal; c.fill(smooth([[-139, -146], [-127, -146], [-127, -133], [-139, -133]], true, 0.3));
  c.fillStyle = mixs(g.strap, deep, 0.4); c.fill(smooth([[-136, -142], [-130, -142], [-130, -137], [-136, -137]], true, 0.2));
  // the front pocket bulging from the outer face, its zip
  const pocket = smooth(PACK_POCKET, true, .42);
  c.fillStyle = lg(-114, -120, -138, -66, [[0, mixs(B, lit, 0.35)], [0.6, B], [1, shade]]); c.fill(pocket);
  c.strokeStyle = css(deep, 0.65); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-126, -116); c.quadraticCurveTo(-134, -100, -132, -80); c.stroke();
}

// In profile the loop belongs to the same drawing as the torso.
// Bring the two ends under the bag. A short stroke painted onto
// the bag alone stopped on the neck when the wearer looked up.
function packStrap(c: C2, p: Path2D) {
  const g = GEAR;
  c.save();
  c.translate(0, 3);
  c.lineWidth = 16;
  c.strokeStyle = css(g.strap, 0.17);
  c.stroke(p);
  c.restore();
  c.lineWidth = 14;
  c.strokeStyle = g.strap;
  c.stroke(p);
  const sheen = c.createLinearGradient(0, -229, 0, -90);
  sheen.addColorStop(0, g.backpackLit);
  sheen.addColorStop(0.38, mixs(g.backpack, g.strap, 0.32));
  sheen.addColorStop(1, mixs(g.backpack, g.strap, 0.79));
  c.lineWidth = 10;
  c.strokeStyle = sheen;
  c.stroke(p);
  c.save();
  c.translate(0, -4);
  c.lineWidth = 1.55;
  c.strokeStyle = css(g.backpackLit, 0.73);
  c.stroke(p);
  c.restore();
}

function packOver(c: C2, slim: number, back: boolean, offset = 0, as?: Path2D) {
  c.save();
  c.clip(as ?? (back ? backShape(slim) : bodyShape(slim)));
  c.scale(slim, 1);
  if (back) { c.translate(offset, 0); packRear(c); }
  else {
    packStrap(c, new Path2D('M-89 -144 C-42 -172 -43 -229 9 -225 C67 -221 79 -123 19 -110 Q-17 -101 -94 -83'));
    c.translate(-17, -101); c.rotate(-0.235); strapBuckle(c);
  }
  c.restore();
}
function strapBuckle(c: C2) {
  for (const [tone, x, y, w, h] of [[GEAR.strap, -9, -10, 18, 20], [mixs(GEAR.stripe, GEAR.backpack, .35), -6, -9, 12, 18], [GEAR.strap, -4, -6, 8, 12], [GEAR.backpack, -5, -4, 16, 8]] as const) {
    c.fillStyle = tone; c.fillRect(x, y, w, h);
  }
}

// The chair angle shows the outside flap and the two buckles.
const PACK_REAR: Pt[] = [[-96, -67], [-95, -139], [-55, -199], [-31, -208], [3, -203], [24, -177], [25, -66], [-8, -54], [-72, -54]];
function packRear(c: C2) {
  const g = GEAR,
    base = g.backpack,
    edge = g.strap;
  const dark = mixs(base, edge, 0.56),
    light = mixs(g.stripe, g.backpackLit, 0.25);
  packStrap(c, new Path2D('M-57 -159 Q30 -268 69 -194 C89 -136 45 -76 -28 -88'));
  const body = smooth(PACK_REAR, true, 0.45);
  c.save();
  c.translate(8, 5);
  c.fillStyle = css(edge, 0.27);
  c.fill(body);
  c.restore();
  c.fillStyle = dark;
  c.fill(body);
  c.save();
  c.clip(body);
  gradE(c, -63, -160, 114, 137, [
    [0, g.backpackLit],
    [0.78, base],
    [1, dark],
  ]);
  c.fillStyle = dark;
  c.fill(new Path2D('M-21 -225 Q10 -180 -8 -43 H57 V-215Z'));
  const pocket = smooth(
    [
      [-91, -125],
      [-14, -120],
      [-17, -69],
      [-91, -67],
    ],
    true,
    0.18
  );
  c.fillStyle = mixs(base, edge, 0.32);
  c.fill(pocket);
  c.lineWidth = 1.8;
  c.strokeStyle = base;
  c.stroke(pocket);
  c.strokeStyle = css(light, 0.38);
  c.lineWidth = 1.3;
  c.stroke(new Path2D('M-78 -71 Q-48 -67 -22 -73'));
  c.fillStyle = mixs(edge, base, 0.38);
  c.fillRect(-49, -100, 24, 13);
  c.fillStyle = light;
  c.fillRect(-46, -97, 18, 7);
  const flap = new Path2D('M-112 -222 L-32 -234 Q0 -200 -12 -147 Q-34 -123 -108 -143Z');
  c.save();
  c.translate(0, 6);
  c.fillStyle = css(edge, 0.59);
  c.fill(flap);
  c.restore();
  c.save();
  c.clip(flap);
  gradL(c, 0, -211, 0, -134, [
    [0, g.backpackLit],
    [0.72, base],
    [1, dark],
  ]);
  c.save();
  c.translate(0, -6);
  c.lineWidth = 1.6;
  c.strokeStyle = css(light, 0.55);
  c.setLineDash([3, 4]);
  c.stroke(flap);
  c.restore();
  c.restore();
  for (const x of [-76, -34]) {
    c.fillStyle = edge;
    c.fillRect(x - 6, -154, 12, 48);
    c.fillStyle = light;
    c.fillRect(x - 9, -133, 18, 15);
    c.fillStyle = edge;
    c.fillRect(x - 6, -130, 12, 9);
    c.fillStyle = base;
    c.fillRect(x - 4, -126, 8, 14);
  }
  c.restore();
}

/** The backpack from the front: each strap curves under its arm. */
function paintStrapsFront(c: C2, slim: number, turn = 0, bare = false, as?: Path2D) {
  // Over bare fur they end at its contour, over a jacket at the jacket's.
  c.save(); c.clip(as ? as : bare ? frontShape(slim, 0, 1 - turn, turn) : frontShape(slim));
  c.translate(19 * turn * slim, 0);
  c.scale(slim, 1);
  packStrap(c, new Path2D('M-61 -245 C-20 -220 -18 -122 -69 -106 Q-100 -95 -146 -98 M61 -245 C20 -220 18 -122 69 -106 Q100 -95 146 -98'));
  c.restore();
}
/** The same straps on their way into profile, each point straight across from where `front` has it to where `side` does.
 * The near one opens into the loop round his shoulder and brings its buckle forward. The far one goes round the chest. */
function paintStrapsTurned(c: C2, slim: number, turn: number, v: number, front: DOMMatrix, side: DOMMatrix, inside: Path2D) {
  const at = (m: DOMMatrix, x: number, y: number): Pt => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
  const go = (a: Pt, b: Pt, k = v): Pt => {
    const [x, y] = lerpP(at(front, (a[0] + 19 * turn) * slim, a[1]), at(side, b[0] * slim, b[1]), k);
    return [x / slim, y];
  };
  const near = ([[[-132, -150], [-89, -144]], [[-120, -196], [-42, -172]], [[-96, -240], [-43, -229]], [[-61, -245], [9, -225]],
    [[-20, -220], [67, -221]], [[-18, -122], [79, -123]], [[-69, -106], [19, -110]], [[-100, -95], [-17, -101]], [[-146, -98], [-94, -83]]] as [Pt, Pt][]).map(([a, b]) => go(a, b));
  const round = clamp(v / .66), far = ([[61, -245, 96], [20, -220, 100], [18, -122, 104], [69, -106, 122], [100, -95, 146], [146, -98, 170]] as const)
    .map(([x, y, to]) => go([x, y], [to, y], round));
  c.save(); c.clip(inside); c.scale(slim, 1);
  for (const strap of round < 1 ? [near, far] : [near]) {
    const p = new Path2D(), n = strap.length;
    p.moveTo(...strap[0]!);
    for (let i = 1; i < n - 2; i += 3) p.bezierCurveTo(...strap[i]!, ...strap[i + 1]!, ...strap[i + 2]!);
    p.quadraticCurveTo(...strap[n - 2]!, ...strap[n - 1]!);
    packStrap(c, p);
  }
  c.translate(...go([-136, -97], [-17, -101])); c.rotate(-.235 * v); strapBuckle(c);
  c.restore();
}
/** A lamplit seam wrapped round a pressure suit. The belt and the neck
 * seal each have a dark welt, blue piping and a narrow reflected edge. */
function suitBand(c: C2, y: number, dip: number, width: number, mid: number) {
  const g = GEAR, line = new Path2D();
  line.moveTo(-156, y - dip); line.quadraticCurveTo(mid, y + dip, 156, y - dip);
  c.strokeStyle = g.suit; c.lineWidth = width + 8; c.stroke(line);
  const light = c.createLinearGradient(-115, 0, 115, 0);
  for (const [u, col] of [[0, g.suitLit], [.21, g.suitTrim], [.4, mixs(g.suitTrim, g.stripe, .72)],
    [.55, g.suitTrim], [.84, mixs(g.suitTrim, g.suitLit, .3)], [1, g.suitLit]] as const) light.addColorStop(u, col);
  c.strokeStyle = light; c.lineWidth = width; c.stroke(line);
  c.save(); c.translate(0, -width * .33); c.lineWidth = 1.2; c.strokeStyle = css(g.stripe, .65); c.stroke(line); c.restore();
}
function suitFabric(c: C2, panel: Path2D) {
  const g = GEAR;
  gradL(c, 0, -220, 40, 0, [[0, g.suit], [.61, mixs(g.suitLit, g.suit, .55)], [1, g.suit]]);
  c.save(); c.clip(panel);
  gradE(c, 38, -135, 142, 158, [[0, mixs(g.suitLit, g.suitTrim, .052)], [.51, g.suitLit], [1, g.suit]], 0, true);
  c.restore();
  c.lineWidth = 2.4; c.strokeStyle = css(g.suit, .6); c.stroke(panel);
}
/** A small patch sewn to the shoulder, a planet crossing its orbit. */
function suitPatch(c: C2, x: number, y: number, r: number, tilt: number, along = 1) {
  const g = GEAR;
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(r / 18, along * r / 18);
  c.fillStyle = g.suit; c.fill(ell(0, 0, 20, 22));
  c.strokeStyle = g.suitTrim; c.lineWidth = 2.7; c.stroke(ell(0, 0, 16, 18));
  c.fillStyle = g.suitLit; c.fill(ell(0, 0, 12, 14));
  c.fillStyle = mixs(g.toolboxLit, g.hardhat, .58); c.fill(ell(-.5, -1, 5.6, 6.1));
  c.strokeStyle = g.stripe; c.lineWidth = 1.5; c.stroke(ell(-.5, -.7, 10, 2.3, -.42));
  c.restore();
}
/** Where the jacket closes: a curve (its ends and the point it leans on) from under the collar to the belt, `x` along
 * and leaning `tilt` to the front. */
const zipLine = (x: number, tilt: number): Pt[] => [[x, -220], [x + tilt, -155], [x + tilt, -80]];
/** Where it is in the side view. */
const SUIT_ZIP = 61, SIDE_ZIP = zipLine(SUIT_ZIP, 20);
function suitZip(c: C2, [top, lean, foot]: readonly Pt[]) {
  const g = GEAR, seam = new Path2D(`M${top} Q${lean} ${foot}`), pull = lerpP(lerpP(top!, lean!, .323), lerpP(lean!, foot!, .323), .323);
  c.save();
  c.lineWidth = 6; c.strokeStyle = g.suit; c.stroke(seam);
  c.translate(-2, 0); c.lineWidth = 1.2; c.strokeStyle = css(g.suitTrim, .65); c.stroke(seam);
  c.fillStyle = g.suitTrim; c.fill(ell(pull[0] + 1, pull[1], 4, 6));
  c.restore();
}
function paintSuitBody(c: C2, slim: number, back: boolean, as?: Path2D, zip: readonly Pt[] = SIDE_ZIP) {
  const g = GEAR, sh = as ?? (back ? backShape(slim) : bodyShape(slim));
  c.save(); c.clip(sh); c.scale(slim, 1);
  suitFabric(c, back ? ell(56, -139, 104, 119, -.22) :
    smooth([[21,-230],[32,-172],[15,-107],[28,-39],[96,25],[127,-215]], true, .5));
  if (back) {
    // A harness wraps the scapula instead of lying flat against the back.
    const seam = new Path2D('M76 -241 Q-2 -229 -32 -165 T-86 -10');
    c.lineWidth = 23; c.strokeStyle = g.suit; c.stroke(seam);
    c.lineWidth = 15; c.strokeStyle = mixs(g.suit,g.suitLit,.56); c.stroke(seam);
    const light = c.createLinearGradient(-54, -127, 51, -208);
    light.addColorStop(0, g.suitLit); light.addColorStop(.45, g.suitTrim); light.addColorStop(1, g.suitLit);
    c.lineWidth = 8; c.strokeStyle = light; c.stroke(seam);
    c.setLineDash([24, 6]); c.lineWidth = 10; c.strokeStyle = mixs(g.suitTrim,g.suitLit,.46); c.stroke(seam);
    c.setLineDash([]);
    c.fillStyle = g.suit;
    c.fill(wedge([76,-226], [4,-171], [27,4], 4.5, .5));
    c.fillStyle = g.suitTrim; c.fill(ell(-48, -133, 6, 13, .41));
  } else suitZip(c, zip);
  suitBand(c, -198, 42, 14, 34);
  suitBand(c, -82, 26, 9, 47);
  c.restore();
}
function paintSuitFront(c: C2, slim: number, turn = 0, as?: Path2D, zip: readonly Pt[] = zipLine(28 * turn, 5 * turn)) {
  const g = GEAR, sh = as ?? frontShape(slim), mid = 28 * turn, buckle = zip[2]![0];
  c.save(); c.clip(sh); c.scale(slim, 1);
  const edge: Pt[] = [[32,-248],[45,-205],[39,-176],[30,-151],[48,-119],[72,-79],[74,-56],[61,-12],[32,30]];
  suitFabric(c, smooth([...edge, ...edge.map(([x, y]): Pt => [-x, y]).reverse()].map(([x, y]) => [x + mid, y]), true, .5));
  suitZip(c, zip);
  suitBand(c, -197, 54, 15, mid);
  // (past three quarters the patch narrows toward the far edge, and is gone before the side view)
  const gone = clamp((turn - 1) / .9);
  if (gone < 1) { c.save(); c.translate(mid + 28 + 9 * gone, -146); c.scale(1 - gone, 1); suitPatch(c, 0, 0, 13.5, -.146); c.restore(); }
  suitBand(c, -79, 30, 9, mid);
  c.fillStyle = g.suit; c.fillRect(buckle - 9, -86, 18, 14);
  c.fillStyle = g.suitTrim; c.fillRect(buckle - 6, -83, 12, 7);
  c.restore();
}
/** A stripe wrapping the forearm. It lives inside the contour even
 * at full flexion and follows the drawing when a prop hides the elbow. */
// Stop at the actual bend. Rounding the index can make the
// hidden edge jump from one side of a cuff to the other.
function upperArm(knots: Knot[], end: number, inset = 0) {
  const i = Math.floor(end), u = end - i;
  if (!u) return limbShape(knots, 0, i, inset);
  const line = knots.slice(0, i + 1);
  line.push(between(knots[i]!, knots[i + 1]!, u));
  return limbShape(line, 0, line.length - 1, inset);
}
function foreArm(knots: Knot[], start: number) {
  const i = Math.floor(start), u = start - i;
  if (!u) return limbShape(knots, i);
  return limbShape([between(knots[i]!, knots[i + 1]!, u), ...knots.slice(i + 1)]);
}
const between = (a: Knot, b: Knot, u: number): Knot => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), r: lerp(a.r, b.r, u) });

function paintCuff(c: C2, knots: Knot[], fore: number, angle: number) {
  const g = GEAR;
  const end = knots[knots.length - 1]!;
  const d = Math.min(.481 * fore, 1.94 * end.r);
  const width = Math.min(end.r * .509, .212 * fore);
  if (width < .15) return;
  c.save();
  c.translate(end.x - d * Math.cos(angle), end.y - d * Math.sin(angle));
  c.rotate(angle);
  const h = end.r * 1.56;
  const line = new Path2D();
  line.moveTo(-width * .68, -h);
  line.quadraticCurveTo(width * .96, 0, -width * .68, h);
  c.lineWidth = width * 1.39;
  c.strokeStyle = css(g.suit, .82);
  c.stroke(line);
  const film = c.createLinearGradient(0, -h, 0, h);
  for (const [t, col] of [
    [0, g.suitLit], [.16, g.suitTrim], [.25, mixs(g.stripe,g.suitTrim,.65)],
    [.31, g.suitTrim], [.76, mixs(g.suitTrim,g.suitLit,.19)], [.79, g.suitLit], [1, g.suit],
  ] as const) film.addColorStop(t, col);
  c.lineWidth = width;
  c.strokeStyle = film;
  c.stroke(line);
  c.restore();
}
function paintToolbox(c: C2) {
  const g = GEAR;
  const box = smooth([[-56, -18], [56, -18], [58, 40], [-58, 40]], true, 0.12);
  const deep = mixs(g.toolbox, g.suit, .48);
  c.save(); c.clip(box);
  gradL(c, -58, -18, 56, 40, [[0,deep], [.38,g.toolbox], [.73,g.toolboxLit], [1,g.toolbox]]);
  c.strokeStyle = css(deep,.77); c.lineWidth = 5; c.stroke(box);
  c.fillStyle = deep; c.fillRect(-59, 3, 118, 4);
  c.fillStyle = css(g.stripe,.54); c.fillRect(-59, 1, 118, 2);
  for (const x of [-34,34]) {
    c.fillStyle = deep; c.fillRect(x-7, -4, 14, 19);
    c.fillStyle = g.stripe; c.fillRect(x-5, -4, 10, 14);
    c.fillStyle = g.strap; c.fillRect(x-3, 2, 6, 3);
  }
  c.restore();
  c.strokeStyle = deep; c.lineWidth = 8; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-24, -18); c.lineTo(-20, -39); c.lineTo(20, -39); c.lineTo(24, -18); c.stroke();
  c.fillStyle = g.toolboxLit; c.fillRect(-18,-42,36,2);
  c.fillStyle = deep; c.fillRect(-14, 18, 28, 12);
  c.fillStyle = g.hardhat; c.fillRect(-11, 21, 22, 5);
}

// ------------------------------------------------------------------------------------------------------------
/** Draw the same tapered limb on a custom character. The three points
 * are the root, joint and end. Supply their radii in drawing units.
 * For an illustration crossing an object, draw the upper part first,
 * then the object, then the lower part using the same points. */
export function paintLimb(
  c: C2,
  f: FurPalette,
  root: Pt,
  joint: Pt,
  end: Pt,
  radii: readonly [number, number, number],
  o: { part?: 'upper' | 'lower'; side?: 1 | -1; suit?: boolean } = {}
) {
  const arm = { sh: root, elbow: joint, wrist: end, a2: Math.atan2(end[1] - joint[1], end[0] - joint[0]) };
  paintSleeve(
    c,
    f,
    !!o.suit,
    arm,
    limbKnots(root, joint, end, ...radii),
    o.side !== undefined,
    o.side ?? 1,
    o.part === 'upper' ? 1 : o.part === 'lower' ? 2 : 0
  );
}

// Reuse the displaced contour. limbShape copies it to a path
// immediately, before any other drawing can use this scratch space.
const litEdge: Knot[] = [];

// A single drawing even when a desk hides the elbow. Select only the
// visible part as a mask. Light and shadows follow the whole curve.
function paintSleeve(
  c: C2,
  f: FurPalette,
  suit: boolean,
  arm: Pick<ArmSolved, 'sh' | 'elbow' | 'wrist' | 'a2'> & { hang?: number },
  knots: Knot[],
  front: boolean,
  out: number,
  part: number,
  shoulder?: SqView,
  quarter = 0,
  torso?: { hipRoll: number; bow: number; sy: number },
  grip = 0,
  flatPaw = 0,
  away = false,
  gleam?: { dx: number; dy: number; tone: string }
) {
  const T = ramp(f),
    mid = suit ? GEAR.suitLit : T.mid;
  const [x, y] = arm.sh,
    [ex, ey] = arm.elbow,
    [wx, wy] = arm.wrist;
  const l1 = Math.hypot(ex - x, ey - y),
    l2 = Math.hypot(wx - ex, wy - ey);
  const m = knots.length - 1,
    pivot = (m * l1) / Math.max(1e-6, l1 + l2), joint = Math.round(pivot);
  // Both parts include the disc at the joint. Extending the lower
  // mask up the arm would cut the badge even in a straight sleeve.
  const start = part === 2 ? joint : 0,
    end = part === 1 ? joint : m;
  const hull = limbShape(knots, start, end);
  const across = front ? smootherstep(30, 107, -out * (wx - x)) : 0;
  const tucked = front && !suit ? smootherstep(.55, .7, arm.hang ?? 0) : 0;
  // On the turn the light catches the far elbow. Under the
  // shoulder nearest us the inner fold goes into shade instead.
  const profile = tucked * quarter;
  const shadeSide = out < 0 ? profile : 0;
  const full = part ? limbShape(knots) : hull;
  const lx = front ? lerp(0.251 * out, -0.38 * out, across) + (0.036 * tucked - .24 * shadeSide) * out : 0.16;
  const ly = -.411 - .11 * across + .17 * profile;
  let pad = 0;
  // Cover the shifted highlight clip as well as the original contour.
  // A gradient stopping within a pixel of that clip can cause a new GPU
  // raster pass to compile on the first fold. Only the clip gets painted.
  for (const k of knots) pad = Math.max(pad, 1.75 * k.r + 8);
  const left = Math.min(x, ex, wx, knots[0]!.x) - pad,
    top = Math.min(y, ey, wy, knots[0]!.y) - pad,
    width = Math.max(x, ex, wx, knots[0]!.x) + pad - left,
    height = Math.max(y, ey, wy, knots[0]!.y) + pad - top;
  const flood = (tone: string | CanvasGradient) => {
    c.fillStyle = tone;
    c.fillRect(left, top, width, height);
  };
  const r = knots[joint]!.r;
  // On a reach toward the viewer the projected forearm can be
  // shorter than its width. Fade the returning tuft and its glint
  // together, before they can draw a circle around the elbow.
  const folded = -((ex - x) * (wx - ex) + (ey - y) * (wy - ey)) / Math.max(1, l1 * l2);
  const cross = ((ex - x) * (wy - ey) - (ey - y) * (wx - ex)) / Math.max(1, l1 * l2);
  const rest = 1 - smootherstep(0, .8 * r, out * (wx - x));
  const roll = front ? lerp(.17 + .83 * rest, 1, smootherstep(.85 * r, 1.46 * r, l2)) : 1;
  c.save();
  if (!suit) {
    // A single plane under the limb, and one uninterrupted lighter
    // mass above it. Let the tones meet at the wrist and at the root.
    // A fine dark return under the fur. Narrow the entire union
    // before painting the light. Stroking the individual tangent
    // arcs would leave a line at every bend, and on a split sleeve.
    const litSide = profile - shadeSide;
    const border = c.createLinearGradient(lerp(x, ex + .84 * r, litSide), lerp(y, ey, litSide), wx, wy);
    const ink = digitTone(f);
    // At the shoulder it starts in the body's own tone. A dark base
    // leaves a ring round the join, even under an opaque patch.
    const root = !front && shoulder && torso;
    border.addColorStop(0, root ? shoulderTone(f, shoulder === 'back', true) : mixs(mixs(T.mid, T.crease, .42), T.rim, litSide));
    if (root) border.addColorStop(.2, mixs(T.mid, T.crease, .24));
    border.addColorStop(.39, mixs(T.plane, out < 0 ? ink : T.rim, .72 * profile));
    border.addColorStop(.61, mixs(T.crease, ink, front ? .74 - .66 * tucked + .55 * profile - .57 * shadeSide : .38));
    border.addColorStop(.84, mixs(T.crease, ink, .27 - .25 * tucked + .7 * profile - .53 * shadeSide));
    border.addColorStop(.97, mixs(T.plane, ink, .69 * profile));
    border.addColorStop(1, mixs(T.mid, ink, .61 * profile - .12 * shadeSide));
    // Paint the opaque base directly. Filling a gradient rectangle
    // through this clip can compile a new GPU pipeline mid-gesture
    // when the outline starts folding back over itself.
    c.fillStyle = border;
    c.fill(hull);
    c.clip(hull);
    if (gleam) {
      // Move the inner contour away from the light. Taper the
      // shift at both ends so the edge stays clear of the
      // joins with the hand and torso.
      for (let i = 0; i <= m; i++) {
        const p = knots[i]!, q = litEdge[i] ??= { x: 0, y: 0, r: 0 };
        const a = smootherstep(16, 54, Math.hypot(p.x - wx, p.y - wy)) *
          smootherstep(16, 56, Math.hypot(p.x - x, p.y - y));
        q.x = p.x - a * gleam.dx;
        q.y = p.y - a * gleam.dy;
        q.r = p.r;
      }
      // Fade the light itself before the wrist as well. Two clips
      // that share an edge let a hair of it through.
      const reach = l1 + l2 + 40, glow = c.createRadialGradient(wx, wy, 0, wx, wy, reach);
      glow.addColorStop(26 / reach, css(gleam.tone, 0));
      glow.addColorStop(44 / reach, gleam.tone);
      flood(glow);
      c.clip(limbShape(litEdge, 0, m));
      flood(border);
    }
    c.save();
    c.clip(limbShape(knots, 0, m, front ? 1.43 - 1.05 * tucked + .61 * litSide + .69 * shadeSide : 1.14));
    // Start at the centre and hold the colour for six units. A
    // nonzero inner radius can stall the browser's GPU rasterizer
    // the first time this gradient meets a tightly folded clip.
    const radius = 1.73 * r;
    const shade = c.createRadialGradient(wx, wy, 0, wx, wy, radius);
    shade.addColorStop(Math.min(.95, 6 / radius), mixs(T.mid, T.plane, .57 * shadeSide));
    shade.addColorStop(1, mixs(T.plane, T.mid, front ? .04 : .18));
    flood(shade);
    c.save();
    c.translate(lx * r, ly * r);
    c.clip(full);
    c.translate(-lx * r, -ly * r);
    const q = Math.hypot(wx - x, wy - y);
    const band = c.createLinearGradient(x, y, wx, wy);
    band.addColorStop(0, mixs(T.mid, T.crease, .43 + .071 * across - .24 * tucked));
    band.addColorStop(0.4, mixs(T.mid, T.plane, 0.114 * across + .43 * shadeSide));
    band.addColorStop(0.62, mixs(mixs(T.mid, T.lit, .17 * (1 - tucked)), T.plane, .352 * shadeSide + .059 * tucked));
    band.addColorStop(0.81, mixs(T.mid, T.plane, .238 + .36 * shadeSide));
    band.addColorStop(1, mixs(T.mid, T.plane, .12 + .55 * shadeSide));
    flood(band);
    const turn = smootherstep(0.46, 1.12, q / Math.max(1e-6, l1 + l2));
    // The bright edge rides along the outside of the same outline.
    c.save();
    // When the forearm turns up inside the elbow, the upper
    // arm blocks the rim light. Keep the dark return continuous.
    const edge = roll * (1 - smootherstep(.27, .8, folded) * smootherstep(.06, .47, (ey - wy) / Math.max(1, l2)));
    // The inside edge peeks out of the ruff. Move the glint along
    // that fold, away from the corner where the upper arm turns.
    const along = (wx - ex) / Math.max(1, l2);
    const fold = shadeSide * rest * smootherstep(.54, .88, along);
    const startLight = lerp(.407, .666, smootherstep(.857, .999, along));
    const rim = c.createLinearGradient(lerp(x, lerp(ex, wx, startLight), fold),
      lerp(y, lerp(ey, wy, startLight), fold), wx, wy);
    rim.addColorStop(0, css(T.rim, 0));
    rim.addColorStop(0.39, css(T.rim, edge * Math.min(.95, (front ? .55 : .57) + 0.26 * turn + .22 * tucked - .27 * shadeSide)));
    rim.addColorStop(0.65, css(T.rim, edge * ((front ? .27 : .21) + 0.42 * turn + .098 * (tucked - profile) + .38 * shadeSide)));
    rim.addColorStop(0.893, css(T.rim, 0));
    rim.addColorStop(1, css(T.rim, 0));
    flood(rim);
    c.translate(-lx * r * (1.52 - 0.88 * across), 6.3 + 1.4 * turn - 3.3 * profile + 2.83 * shadeSide);
    c.fillStyle = band;
    c.fill(full);
    c.restore();
    const press = smootherstep(-0.25, 0.81, folded);
    if (press > 0) {
      // A soft pool of occlusion where the forearm turns over the
      // upper arm. No line through the elbow.
      const u = (x - ex) / Math.max(1, l1),
        v = (y - ey) / Math.max(1, l1);
      const a = (wx - ex) / Math.max(1, l2),
        b = (wy - ey) / Math.max(1, l2);
      const dx = ex + r * (u * 0.89 + a * 0.63),
        dy = ey + r * (v * 0.89 + b * 0.63);
      gradE(
        c,
        dx,
        dy,
        r * 1.45,
        r * (0.64 + .11 * profile),
        [
          [0, css(T.crease, (0.48 - .38 * profile) * press)],
          [1, css(T.crease, 0)],
        ],
        arm.a2,
        true
      );
    }
    gradE(
      c,
      ex,
      ey - 0.22 * r,
      1.4 * r,
      0.82 * r,
      [
        [0, css(T.lit, .19 * (1 - across) * (1 - tucked))],
        [1, css(T.lit, 0)],
      ],
      arm.a2,
      true
    );
    // Where a paw folds over the breast, the light catches the tuft
    // on the inside turn. Taper it along the forearm and let it die
    // away as the arm opens, without a line across the hinge.
    const crest = smootherstep(-.58, 0.19, folded) * smootherstep(0.14, 0.68, Math.abs(cross))
      * (front ? (.67 + .18 * tucked) * roll : 1);
    if (crest > 0) {
      c.save();
      c.translate(ex, ey);
      c.rotate(arm.a2);
      c.scale(r, cross > 0 ? -r : r);
      c.globalAlpha *= crest * (1 - .97 * smootherstep(.02, .71, profile));
      const n = Math.min(1.33, l2 / r);
      const curl = new Path2D();
      curl.moveTo(-.51, -.45);
      curl.bezierCurveTo(-.28, -1.03, .22, -1.15, n * .76, -.73);
      curl.bezierCurveTo(.28, -.868, -.194, -.82, -.51, -.45);
      c.fillStyle = css(T.rim, .73 + .06 * tucked);
      c.fill(curl);
      c.fillStyle = css(T.rim, .4 - .22 * tucked);
      c.fill(wedge([-.47, -.67], [-.17, -1.16], [.32, -.92], .095));
      if (tucked) {
        c.globalAlpha *= tucked;
        c.fillStyle = css(T.plane, .57);
        c.fill(fixedPath('M-.85 -.08 Q-.51 .52 .5 .29 Q1.04 .17 1.31 .6 L1.38 .74 L.46 1.15 Q-.86 1.16 -.85 -.08Z'));
      }
      c.restore();
    }
    c.restore();
    if (grip || flatPaw) {
      // The closed grip turns into its own shade. An open palm
      // pressed down stays in the light. Meet either at the wrist.
      const palm = c.createRadialGradient(wx, wy, 0, wx, wy, 39);
      const tone = flatPaw ? T.mid : mixs(T.mid, T.plane, GRIP_TONE);
      palm.addColorStop(.52, css(tone, flatPaw || grip));
      palm.addColorStop(1, css(tone, 0));
      flood(palm);
    }
    c.restore();
    // At rest the knuckles turn towards us. The dark fold grows
    // out of the lower edge and ends well short of the wrist joint.
    if (tucked && l2 > 0) {
      c.save();
      c.translate(wx, wy); c.rotate(arm.a2); c.scale(1, cross > 0 ? -1 : 1);
      c.globalAlpha *= tucked * smootherstep(23, 39, l2) * smootherstep(.15, .64, Math.abs(cross));
      c.fillStyle = css(T.crease, .27 + .3 * profile);
      c.fill(fixedPath('M-38 7 C-17 19 -11 5 4 26 L-7 28 Q-19 18 -38 7Z'));
      c.fillStyle = css(ink, .764 + .127 * profile);
      c.fill(wedge([-21 - 6 * shadeSide, 11 + .9 * profile], [-13 - 6 * shadeSide, 14], [-5 - 4 * shadeSide, 23], 3.16 - .69 * profile, .56));
      c.restore();
    }
  } else {
    c.clip(hull);
    // Reflected light travels along the outer sleeve. The patch
    // stays behind a folded forearm.
    const g = c.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, mixs(mid, GEAR.suit, .42));
    g.addColorStop(.54, mid);
    g.addColorStop(1, mixs(mid, GEAR.suit, .76));
    // The forearm lies in front of the upper arm. Its light stays
    // inside its own outline. Spilt over, it left steps in the fold.
    const cloth = (shape: Path2D) => {
      flood(GEAR.suit);
      c.save();
      c.translate(lx * r, ly * r);
      c.fillStyle = g;
      c.fill(shape);
      c.restore();
      gradE(
        c,
        ex,
        ey,
        l2 + 13,
        r,
        [
          [0, css(GEAR.suitTrim, 0.1)],
          [1, css(GEAR.suitTrim, 0)],
        ],
        arm.a2
      );
    };
    if (part !== 2) cloth(upperArm(knots, pivot));
    if (part !== 2 && (front ? out < 0 : out > 0)) {
      const radius = knots[0]!.r * .748;
      const px = lerp(x, ex, .049), py = lerp(y, ey, .049);
      // Foreshorten the round patch along the upper arm. Leave room
      // for the elbow to roll towards us before hiding the bottom edge.
      // It lies between two knots: at the nearest one the patch would jump.
      const i = Math.min(m - 1, Math.floor(pivot)), a = knots[i]!, b = knots[i + 1]!;
      const hinge = (key: keyof Knot) => lerp(a[key], b[key], pivot - i);
      const room = Math.hypot(hinge('x') - px, hinge('y') - py) - hinge('r');
      suitPatch(c, px, py, radius, Math.atan2(x - ex, ey - y), clamp(room / (1.185 * radius), .69, 1));
    }
    if (part !== 1) {
      if (!part) c.clip(foreArm(knots, pivot));
      if (away && !part) {
        const around = upperArm(knots, pivot);
        around.rect(left, top, width, height);
        c.clip(around, 'evenodd');
      }
      cloth(full);
      paintCuff(c, knots, l2, arm.a2);
    }
  }
  if (shoulder && front) {
    // Keep the colour opaque over the cream. The top of the
    // shoulder sits in the same length of shade as the flank.
    const fur = mixs(T.mid,T.crease,.141);
    gradE(c,x,y-26,78,88-22*tucked,[
      [0, mixs(T.mid,T.crease,.294)],
      [.43,fur], [.64,css(T.mid,.92)], [1,css(T.mid,0)],
    ]);
    // The dark corner sits above the returning forearm. On the
    // turn the near paw folds high, the far one rolls forward.
    // Anchor to the same curve as the glint and fade on extension.
    if (tucked && l2 > 0 && !away) {
      const spread = out * (ex - x);
      const extra = spread - 14 - 10 * profile - 14 * shadeSide;
      const fold = smootherstep(.42, .73, Math.abs(cross)) * smootherstep(.76, .94, -out * Math.cos(arm.a2));
      const place = lerp(pivot, m, .481 - .15 * profile + .24 * shadeSide);
      const i = Math.min(m - 1, Math.floor(place)), t = place - i;
      const a = knots[i]!, b = knots[i + 1]!;
      c.save();
      c.globalAlpha *= tucked * fold * smootherstep(.842, .971, -out * Math.cos(arm.a2))
          * smootherstep(1, 14, spread) * (1 - smootherstep(1, 13, extra));
      c.translate(lerp(a.x, b.x, t), lerp(a.y - a.r, b.y - b.r, t) + .6 - 1.6 * profile);
      c.scale(out, .847 - .13 * profile);
      c.fillStyle = css(T.crease, .16 + .12 * profile - .16 * shadeSide);
      c.fill(fixedPath('M8 -26 Q7 -11 -8 0 L4 2 Q11 -9 8 -26Z'));
      c.fillStyle = css(digitTone(f), .62 - .1 * profile);
      c.fill(fixedPath('M8 -26 Q5.6 -11 -5 1 L-1 2 Q7.4 -9 8 -26Z'));
      c.restore();
    }
    // The chin casts a narrow wedge on the resting shoulder. As the
    // torso turns the elbow rolls out into the light.
    if (tucked && !away) {
      c.save();
      c.translate(x, y); c.scale(out, 1);
      c.fillStyle = css(T.crease, .49 * tucked - .3 * profile);
      c.fill(fixedPath('M-63 23 C-30 11 24 -5 42 -22 Q58 -36 58 -68 H-63Z'));
      c.restore();
    }
  } else if (shoulder && torso) {
    // Pick up the same top light as furMass. Its falloff across
    // the root turns with the ribcage. Keep the cream underneath
    // covered as the upper arm leaves the shoulder.
    const back = shoulder === 'back';
    // Near this row, bending the front of the torso shortens
    // its surface and turns the key with the local tangent.
    const rise = Math.max(.76, torso.sy - torso.bow * (back ? .22 : .13));
    c.save();
    c.translate(x, y);
    c.rotate(torso.hipRoll + torso.bow * .58);
    const tone = shoulderTone(f, back);
    gradE(c, -12, -4, 65, 61, [
      [0, tone], [.57, tone], [.8,css(tone,.4)], [1,css(tone,0)],
    ]);
    const [top, bottom] = back ? BACK_Y : BODY_Y;
    const depth = (bottom - top) * FUR_LIGHT.fade;
    const root = (back ? SK.shoulderBack : SK.shoulderN)[1] - top;
    const h = 31 + rise * (depth - root), key = FUR_LIGHT.alpha * (back ? 1 - BACK_LIT.alpha : 1);
    gradE(c, -13, -31, 81, h, [
      [0, css(f.light, key * h / (rise * depth))], [1,css(f.light,0)],
    ]);
    c.restore();
  }
  if (away && !suit && !part && tucked) {
    // The folded forearm lies on the other side of the body, so the upper arm covers it: lit down the outside, a fold
    // against the ribs, and the shade under the elbow.
    c.save(); c.globalAlpha *= tucked;
    const over = upperArm(knots, pivot), ink = digitTone(f);
    c.clip(over);
    gradL(c, x, y - 20, ex, ey + r, [[0, mixs(T.mid, T.lit, .64)], [.55, mixs(T.mid, T.lit, .3)], [1, mixs(T.mid, T.plane, .4)]]);
    // (pushed up and out, the outline leaves a fold under the elbow that dies out toward the shoulder)
    wash(c, c.createLinearGradient(0, lerp(y, ey, .1), 0, lerp(y, ey, .9)), [[0, css(ink, 0)], [1, css(ink, .62)]], () => {
      c.translate(2.3 * out, -1.7); c.fill(outside(over), 'evenodd'); c.translate(-2.3 * out, 1.7);
    });
    c.translate(ex, ey); c.rotate(Math.atan2(ey - y, ex - x) - Math.PI / 2); c.scale(out, 1);
    const len = l1 + r;
    c.fillStyle = css(T.plane, .7);
    c.fill(new Path2D(`M${-1.4 * r} ${.1 * r} Q${-.2 * r} ${.75 * r} ${1.4 * r} ${.2 * r} V${1.4 * r} H${-1.4 * r}Z`));
    c.fillStyle = css(T.rim, .62);
    c.fill(new Path2D(`M${.72 * r} ${-.8 * len} Q${.92 * r} ${-.3 * len} ${.5 * r} ${.62 * r} Q${1.2 * r} ${.1 * r} ${1.5 * r} ${-.8 * len}Z`));
    c.restore();
  }
  // On a tight return the forearm overlaps the upper arm.
  // Taper its shadow short of both joints, still inside the
  // continuous hull. It fades before the bend changes sides.
  if (shoulder && !front && l2) {
    const fold = smootherstep(.073, .63, folded) * smootherstep(.01, .42, Math.abs(cross));
    if (fold) {
      c.translate(wx, wy);
      c.rotate(arm.a2);
      c.scale(1, Math.sign(cross));
      c.globalAlpha *= fold;
      const u = knots[m]!.r, shade = new Path2D();
      shade.moveTo(.65*u, .596*u);
      shade.bezierCurveTo(-.36*l2, 1.01*u, -.53*l2, .77*r, -.797*l2, .23*r);
      shade.bezierCurveTo(-.64*l2, .839*r, -.17*l2, 1.6*u, .65*u, .596*u);
      c.fillStyle = css(T.crease, .374);
      c.fill(shade);
    }
  }
  c.restore();
  return pivot;
}

export type SqView = 'side' | 'back' | 'front' | 'away';

/** Both end views use paired shoulders and projected foot plants. */
export function endOn(view?: SqView): view is 'front' | 'away' {
  return view === 'front' || view === 'away';
}
export interface SqDrawOpts extends DrawOpts {
  /** world px per rig unit (default 1) */
  scale?: number;
  /** 1 facing right (default), −1 facing left (from the front: the tail on the left for 1, on the right for −1) */
  face?: 1 | -1;
  /** 'side' (profile; default), 'back' (three-quarter from behind, seated at a desk: the references) or 'front' (the
   * whole body toward us, reference 01: paws at the chest, the cream belly, haunches and feet, the tail rising behind one
   * side; `turn` takes him from there into profile). 'away' shows the same stance from behind. Both read rot and ab to
   * open the arms. */
  view?: SqView;
  /** rim light multiplier on the outer masses (tail, head, ears, body; never the limbs) and its colour */
  rim?: number; rimColor?: Col;
  /** a multiply tint over every part (night dimming) */
  tint?: Col; flat?: number;
  /** a background character: a dark silhouette under the local light (the references' pod) — the body `color`, a rim in
   * `rim` and a warmer one on the tail (`tailRim`), `k` how dark (default 0.9) */
  silhouette?: { color: Col; rim?: Col; tailRim?: Col; k?: number } | null;
  /** something held at the near paw (drawn at the paw, its anchor there), its rotation and scale */
  hold?: Art | null; holdRot?: number; holdScale?: number;
  /** the point of the held art that sits in the paw (0..1 of the art, never mirrored; default its own anchor): facing
   * left, [1, 0.8] holds a sheet by its right edge so it reaches ahead of the character */
  holdAnchor?: readonly [number, number];
  /** Keep the handle here (rig coordinates) while grasp() brings the
   * fingers towards it or lets go. Absent follows the moving paw. */
  holdAt?: Pt;
  /** Draw both sets of fingers in front of a shared prop. */
  holdBoth?: boolean;
  /** In profile, the prop goes against the belly: over the far arm, under the body, the chin and the near arm. Set by carry(). */
  holdBetween?: boolean;
  /** Seal the palm over the prop as it closes. Set by grasp(). */
  holdWeight?: number;
  /** From the front, how far both paws have come round a load from its sides, 0 (still behind it) to 1, where between
   * them they meet, across the art from its anchor, and whether their arms lie over it. Set by carry(). */
  holdRound?: readonly [number, number, boolean];
  /** what to skip (a chair hides the legs) */
  noLegs?: boolean;
  /** the scene's light on the character, from the stage's look (default on): the key light's colour on the fur, a thin
   * rim toward a low sun or away from the key indoors, a soft contact shadow (profile and front; none seated from behind, with
   * noLegs or as a silhouette). false: the flat cel character alone; or each one's strength (1 the default, 0 off):
   * contact 0 where the scene draws its own shadow or nothing is under the character (a jump off a ledge, a flight) */
  light?: false | { tint?: number; rim?: number; contact?: number };
  /** lights in the scene that reach the character (stage.ts's Source: a key it presses, the screen it faces, a lamp
   * over it; up to two reach each part, see lightBank for nearby lights): the fur within about a paw's length of one turned to its colour, a rim on
   * the head and body facing it (and a little on the dark suit's sleeves and legs), the eyes catching each,
   * the counter rim giving way to them. None on a
   * silhouette or with `light: false`; a flat fill takes them in proportion. */
  sources?: readonly Source[] | null;
}
/** A named stroke for a clearance check. Omit b for a disc,
 * endRadius for a constant width. Tangency is contact. */
export interface BodyPart {
  name: string; a: Pt; b?: Pt; r: number; endRadius?: number;
  /** For an outlinePart, a and r just bound the whole shape for fast rejection. */
  outline?: readonly Pt[];
}
export interface Joints {
  /** World points. The eye is the near eye, the mouth the middle of the lips. tip is near, tipF far. */
  head: Pt; eye: Pt; nose: Pt; mouth: Pt; pawN: Pt; pawF: Pt; tip: Pt; tipF: Pt; neck: Pt; chest: Pt; tailTop: Pt;
  shoulderN: Pt; shoulderF: Pt; elbowN: Pt; elbowF: Pt; wristN: Pt; wristF: Pt;
  heelN: Pt; heelF: Pt;
  /** Bottom of each foot. Profile and back heels are inside the leg. */
  soleN: Pt; soleF: Pt;
  grip: Pt; gripF: Pt;
  /** the scale in use */
  s: number;
}
/** A reach solved: the point for pose.reachN / reachF (rig units), whether the paw gets there, and by how much it
 * misses (world px; 0 when it reaches): beyond the whole arm, or nearer the shoulder than the folded arm's paw. */
export interface Reach {
  pt: Pt; ok: boolean; short: number;
  /** Projected upper arm when a resting wrist needed room. */
  upper?: number;
  /** Wrist direction in rig radians when the grip needed to turn. */
  angle?: number;
  /** From the front, for pin: the arm's own `lands`. */
  lands?: ArmAngles['lands'];
}
/** The baked parts. A scene's second pass over a prop can keep just
 * upper, fore and pawPoint for an arm. The arm itself is drawn in motion. */
interface Parts {
  ear: Art; earCup?: Art; body: Art; back: Art; lap: Art; thigh: Art; foot: Art; ankle: Art;
  upper: Art; fore: Art; paw: Art; pawPoint: Art; tail: Art;
  front: Art; quarter: Art; thighFront: Art; thighFar: Art; footFront: Art;
  vest?: Art; vestBack?: Art; vestFront?: Art; backpack?: Art; straps?: Art;
  suit?: Art; suitBack?: Art; suitFront?: Art; suitThigh?: Art; suitThighFront?: Art;
}
const FAR_TINT: [number, number, number] = [0.74, 0.68, 0.7];
/** The back of the neck in profile: one round of the fur's shadow tone in the corner between the back of the head and
 * the shoulders (its centre on the body, its radius, rig units), drawn behind the tail. The upright head hides all of
 * it; when the head nods, the corner opens into a chink between the head, the shoulders and the tail's edge, and the
 * round is what shows there, never the backdrop. Behind the tail, it shows only in that chink: over the tail it was a
 * knob on the nape. When the tail's edge has left the nape (a sway, the body leaning away from it: by `open` rig
 * units at `h` above the tail's root, where `edge` is the tail's half-width) there is no chink to fill, only the
 * head on its shoulders against the backdrop, and the round shrinks to nothing as the gap opens. */
const NAPE = { at: [-26, -245] as Pt, r: 15, h: 240, edge: 44, open: [2, 12] as const };
/** the references' proportions: a chunky body (×1.04 the skeleton's width) and a BIG head, about as wide as the body */
const BODY_W = 1.04, HEAD_K = 1.02;
/** The torso's length, as a switch (1: the body as painted, hardly taller from chin to floor than the head; the
 * references' squirrel has a body of one and a half heads or more, a chest the paws have room on): the body and what
 * it wears are drawn this much taller from the seat point up, and the neck and the shoulders ride up with it; the
 * hips, the feet and the tail's root stay where they are, so the figure stands and sits as before and only what is
 * above the haunch moves (at 1.12 the neck and the head with it 26 rig units, the shoulders 24, joints().chest 20). The tail's
 * dome still stands well above the skull (548 against 444), as in the references. */
const TORSO: number = 1.12;

// A standing pear rocks onto a different part of bodyShape as it
// leans. Support it at sampled tangents, blending into a seated pose.
function floorRise(p: SqPose, slim: number, lean: number) {
  const g = p.grade ?? 0, co = Math.cos(lean), si = Math.sin(lean);
  const sn = (si-g*co)*slim, cs = (co+g*si)*p.sy;
  const bottom = Math.max(-78*sn+6*cs*TORSO, -61.75*sn+11.82*cs*TORSO, -40*sn+14*cs*TORSO,
    22*sn+13*cs*TORSO, 45.19*sn+10.88*cs*TORSO, 64*sn+6*cs*TORSO, 83*sn-6*cs*TORSO) + SKF.footN[1]*(1-TORSO)*cs;
  // (sitting, its base keeps to the level it has upright)
  const stands = smootherstep(6,14,p.lift);
  return stands * roundedFloor(bottom+1.5-p.lift,0,1.1) + (1-stands) * roundedFloor(bottom-SIT_BASE,0,1.1);
}
/** The side turn meets the front turn at 42 degrees with the same speed
 * on either side. The three common views can reuse the projected anchors. */
function faceAt({ turn, yaw: extra = 0, nod = 0 }: SqPose, view: SqView) {
  if (view === 'away') return awayFace(turn, extra, nod);
  // (how far round toward us: 0 in profile, 1 at three quarters, 2 facing us)
  const t = clamp(view === 'front' ? 2 - turn : turn, 0, 2);
  const base = t < 1 ? PROFILE - t * (2 * PROFILE - 120 - t * (PROFILE - 72 - 6 * t)) : 42 * (2 - t);
  const yaw = clamp(base + extra / D2R, 0, 90);
  const i = yaw === PROFILE ? 0 : yaw === 42 ? 1 : yaw === 0 ? 2 : -1;
  return nod ? faceGeo(yaw, nod) : GEO[i] ?? faceGeo(yaw);
}

/** From three quarters (0) to profile (1) in front view: how far the body has come. */
const bodyPast = (view: SqView, turn: number) => {
  const u = view === 'front' ? clamp(turn - 1) : 0;
  return u - .1 * Math.sin(Math.PI * u) ** 2;
};
/** A pose of the side view for the front view, where it is `turn: 2` and draws the very same profile. From there he can
 * turn to us (`turnTo`), so a walk or a climb can end facing the viewer without a change of view: draw all of it with
 * `view: 'front'`. The two views name the limbs from their own side: the near arm of a walk is `armF` here. */
export function fromSide(p: SqPose): SqPose {
  return { ...inProfile(p), turn: 2, onBank: !!p.grade, yaw: (p.yaw ?? 0) + (faceAt({ ...p, yaw: 0, nod: 0 }, 'side').yaw - PROFILE) * D2R };
}
/** The pose as the side view reads it once a front view has turned all the way. The arm and the leg on the side he turns
 * to (`armN` from the front) are the far ones in profile. Each keeps the rest of the side it is now on. */
function inProfile(p: SqPose): SqPose {
  const B = BASE_POSE, arm = (near: boolean, was: ArmAngles, now: ArmAngles) => eachArm(heldBy(p, near), (a) => ({ ...a, sh: a.sh + now.sh - was.sh, el: a.el + now.el - was.el }));
  return {
    ...p, turn: 0, armN: arm(false, B.armF, B.armN), armF: arm(true, B.armN, B.armF),
    reachN: p.reachF, reachF: p.reachN, reachNw: p.reachFw, reachFw: p.reachNw, reachK: armK(p, 'F'), reachKF: armK(p, 'N'),
    touchN: p.touchF, touchF: p.touchN, pointN: p.pointF ?? 0, pointF: p.pointN,
    thighN: p.thighF + B.thighN - B.thighF, thighF: p.thighN + B.thighF - B.thighN,
    footN: p.footF, footF: p.footN, stepN: p.stepF, stepF: p.stepN, plantN: p.plantF, plantF: p.plantN,
    treads: p.treads && [p.treads[1], p.treads[0]],
  };
}

// In the reverse view the same head turns from the nape to the
// profile. The near temple travels towards the outline, taking
// the eyelid and the cheek with it. Once hidden they stay on the
// other side. Keep the skull and the ear roots turning throughout.
function awayFace(turn: number, yaw: number, nod: number) {
  const t = clamp(turn + yaw * 2 / Math.PI);
  if (t >= 1 && !nod) return GEO[0]!;
  const u = 1 - t, q = faceGeo(-roundedFloor(-90 * t, -PROFILE, 90 - PROFILE), nod);
  const side = GEO[0]!, eye = side.eyes[0]!;
  const reach = Math.sin(u * Math.PI / 2);
  // Hidden anchors round the far side too. An attachment on the
  // muzzle should never sit a face-width past its contour.
  const far = smootherstep(.42, 1, u);
  const travel = 74 * reach - 62 * far;
  q.away = u;
  q.fwd = side.fwd * (1 - smootherstep(.01, .54, u));
  q.nose = {
    x: side.nose.x * q.ps / side.ps + 42 * u * Math.min(1, .45 + 1.25 * u) * (1 - far),
    y: side.nose.y + q.drop, w: side.nose.w * (1 - smootherstep(.03, .37, u)),
  };
  q.mouth = {
    x: (side.mouth.x + 67 * reach) * (1 - far),
    y: side.mouth.y + q.drop, sx: side.mouth.sx * (1 - smootherstep(.085, .41, u)),
  };
  q.eyes = [
    { ...eye, x: eye.x + travel, sx: eye.sx * Math.max(.24, 1 - .92 * reach) },
    side.eyes[1]!,
  ];
  q.ears = side.ears.map((ear, i) => {
    const rest = GEO[2]!.ears[i]!;
    return {
      x: lerp(ear.x, rest.x, reach) - 17 * t * u,
      y: lerp(ear.y, rest.y, reach) - .3 * q.drop,
      rot: lerp(ear.rot, rest.rot, reach) - .65 * t * u,
      sx: lerp(ear.sx, rest.sx, reach) - .39 * t * u,
    };
  });
  return q;
}

// A bowed edge passing over the cheek and brow. The opening
// disappears beyond the contour, with no fade through the fur.
function temple(u: number) {
  const x = lerp(-102, 178, 1 - (1 - clamp(u / .883)) ** 2);
  const edge = new Path2D();
  edge.moveTo(x + 36, -203);
  edge.bezierCurveTo(x - 28, -114, x - 16, -106, x, -72);
  edge.bezierCurveTo(x - 33, -48, x - 15, -27, x + 21, 11);
  edge.lineTo(170, 11);
  edge.lineTo(170, -203);
  edge.closePath();
  return edge;
}

/** Give a new character one coat colour. Derive the turned planes,
 * pale underside and banded highlights together. Override any role,
 * or take the eyes and soft features of another member of the cast. */
export function coat(base: string, patch: Partial<FurPalette> = {}, cast: FurPalette = FUR.amber): FurPalette {
  const light = patch.light ?? mixs(base, cast.cream, .38);
  const cream = patch.cream ?? mixs(cast.cream, base, .14);
  const shade = patch.shade ?? mixs(base, cast.lid, .23);
  const deep = patch.deep ?? mixs(shade, cast.lid, .39);
  const inner = patch.inner ?? mixs(cast.inner, base, .19);
  return { ...cast, base, light, cream, shade, deep, inner,
    creamShade: mixs(cream,shade,.34), ear: mixs(shade,deep,.53), earFold: mixs(deep,cast.lid,.22),
    blush: mixs(inner,cream,.21), tailBand: mixs(base,light,.54), tailOuter: mixs(light,cream,.31),
    tailAmber: mixs(base,light,.39), tailOrange: mixs(base,shade,.46), tailCore: deep,
    tailStrand: mixs(light,cast.glint,.47), tailDeep: mixs(deep,cast.lid,.4), ...patch };
}

// One painter for the ordinary rig and a face on a new character.
// Draw accessories (ears, hats) outside it. The caller saves the clip.
function paintFace(c: C2, f: FurPalette, G: FaceGeo, p: SqPose, ex: Expr, crown: Crown, creamCheeks?: number, glasses = false, lights?: EyeLight, cell = 0) {
  const head = paintHeadAt(c, f, G, eyeSpots(G, eyeWidth(p, ex)), crown, creamCheeks);
  if (G.away) {
    if (G.away >= .63) return;
    c.clip(temple(G.away));
  }
  c.save(); c.clip(head);
  paintEyesAt(c, f, G, ex, p, glasses, lights, cell);
  if (G.mouth.sx) paintMouthAt(c, f, G, ex, p, true, cell);
  c.restore();
  // The far eye tucks behind the bridge, especially on a nod.
  const { nose: N, ps } = G, k = N.w / 31;
  if (k < .001) {
    if (glasses) { c.clip(head); paintFrames(c, G); }
    return;
  }
  c.save(); c.clip(nosePath(G));
  gradL(c, 0, N.y - 9, 0, N.y + 9, [[0, mixs(f.nose, f.deep, .14)], [.34, f.nose], [1, mixs(f.nose, f.eye, .41)]]);
  c.fillStyle = mixs(f.nose, f.deep, .418); c.fill(ell(N.x - 1, N.y - 8.6, 13 * k, 5.42));
  if (ps) {
    c.fillStyle = css(f.eye, .49 * ps);
    c.fill(ell(N.x - 10 * k, N.y + .2, 2.2 * k, .84, -.49));
    c.fill(ell(N.x + (10 - 6 * ps) * k, N.y + .2, 1.7 * k, .81, .54));
  }
  c.fillStyle = mixs(f.glint, f.light, .82 * ps);
  c.fill(ell(N.x + lerp(-6.8, 5.8, smootherstep(.18,.62,ps)) * k, N.y - 5.1, 3.33 * k, 1.38 + .34 * ps, .28 - .81 * ps));
  c.restore();
  if (glasses) { c.clip(head); paintFrames(c, G); }
}

/** Borrow the cast's acting for a different drawing. The eye centres,
 * nose path and optional head outline share one local frame, origin at
 * the neck, eyes about 94 units above it. To move the features separately,
 * translate by the desired centre minus the returned anchor. */
export function faceInk(f: FurPalette, p: SqPose, view: 'front' | 'side' = 'front', cell = 0) {
  const G = faceAt(p, view), ex = exprOf(p);
  const [near, far] = G.eyes as [FeatT, FeatT];
  return {
    near: [near.x, near.y] as Pt,
    far: [far.x, far.y] as Pt,
    lips: [G.mouth.x, G.mouth.y] as Pt,
    /** Draw the whole face with its fur. Add ears or other features
     * behind it, or leave off the forelock for a smooth crown. */
    head(c: C2, o: { forelock?: boolean; creamCheeks?: number; glasses?: boolean } = {}) {
      c.save();
      paintFace(c, f, G, p, ex, o.forelock ?? true, o.creamCheeks, o.glasses, undefined, cell);
      c.restore();
    },
    get outline() { return headOutline(G, false)[0]!; },
    get nose() { return nosePath(G); },
    eyes(c: C2, glasses = false) {
      c.save();
      paintEyesAt(c, f, G, ex, p, glasses, undefined, cell);
      if (glasses) paintFrames(c, G);
      c.restore();
    },
    /** Link to the nose only if the drawing has the same muzzle. */
    mouth(c: C2, link = false) { paintMouthAt(c, f, G, ex, p, link, cell); },
  };
}

// The parts painted anew as they move, once, for the browser's brush (stage.ts's early).
early.push((renderer) => warmBrush(renderer, 860, 440, (c) => {
  const f = FUR.amber, p = POSE.stand, at = (x: number, y: number, paint: () => void) => { c.save(); c.translate(x, y); paint(); c.restore(); };
  at(150, 240, () => faceInk(f, p).head(c));
  at(420, 300, () => paintFront(c, f, 1));
  at(640, 120, () => paintPaw(c, f, 0));
  // (on a page of parts each one's cell can end inside a pixel, and cut through it)
  at(740, 120, () => { c.beginPath(); c.rect(-90.5, -90.5, 96, 200); c.clip(); paintFootFront(c, f); });
  at(640, 280, () => paintSleeve(c, f, false, { sh: [0, 0], elbow: [18, 58], wrist: [66, 40], a2: -.36, hang: .6 }, limbKnots([0, 0], [18, 58], [66, 40], 24, 22, 17), true, 1, 0, 'front'));
  at(760, 330, () => paintThighFront(c, f, 1));
}));

export class Squirrel {
  readonly atlas: Atlas;
  private readonly res: number;
  private readonly faceRes: number;
  readonly parts: Parts;
  readonly spec: SquirrelSpec;
  readonly slim: number;
  readonly headK: number;
  /** a toolbox: pass it as `hold` */
  toolbox: Art;
  private warned = false;
  /** the fur's pale crest tone as light (linear, its brightest channel 1): the counter rim's own colour on this fur */
  private readonly rimFur: RGB;
  /**
   * Bake the character (call it as a scene field, after the scene's Stage, so the Stage owns the textures).
   * height: largest standing size in logical screen pixels, including
   * camera moves. Small figures need a smaller sheet. Keep a finer
   * grid on the face. res sets both densities explicitly.
   */
  constructor(spec: SquirrelSpec, o: { res?: number; height?: number } = {}) {
    this.spec = spec;
    const f = spec.fur, slim = (this.slim = (spec.slim ?? 1) * BODY_W), g = spec.gear ?? {};
    this.headK = (spec.head ?? 1) * HEAD_K;
    const rl = lin(ramp(f).rim), rm = Math.max(1e-3, rl[0], rl[1], rl[2]);
    this.rimFur = [rl[0] / rm, rl[1] / rm, rl[2] / rm];
    const TB = TAIL_BOX;
    const BW = Math.ceil(206 * slim) + 10, BX = Math.ceil(100 * slim) + 5, KW = Math.ceil(252 * slim) + 10, KX = Math.ceil(130 * slim) + 5;
    // The breast and each haunch turn independently.
    const FW = Math.ceil(262 * slim) + 12, FX = Math.ceil(131 * slim) + 6;
    const FXT = Math.ceil(58 * slim) + 6;
    // (the haunch from the side: an egg behind and under its hip)
    const TW = Math.ceil(140 * slim) + 8, TX = Math.ceil(102 * slim) + 4;
    // every part: [key, w, h, px, py, paint, rim]
    type Spec = [string, number, number, number, number, (c: C2) => void, number?];
    const L: Spec[] = [
      ['tail', TAIL_W, TAIL_H, -TB.x0, -TB.y0, (c) => paintTail(c, f, spec.darkTip), TAIL_RIM],
      ['body', BW, 262, BX, 250, (c) => paintBody(c, f, slim), 0.45],
      ['back', KW, 280, KX, 262, (c) => paintBack(c, f, slim), 0.45],
      ['lap', 196, 122, 2, 105, (c) => paintLap(c, f, spec.gear?.suit), .35],
      ['quarter', FW, 262, FX, 250, (c) => paintFront(c, f, slim, 1, 0, g.vest), 0.45],
      ['front', FW, 262, FX, 250, (c) => paintFront(c, f, slim, 0, 0, g.vest), 0.45],
      ['thigh', TW, 156, TX, 78, (c) => paintThigh(c, f, slim)],
      ['thighFront', 2 * FXT, 153, FXT, 80, (c) => paintThighFront(c, f, slim)],
      ['thighFar', Math.ceil(103 * slim) + 4, 114, Math.ceil(51 * slim) + 2, 66, (c) => paintThighFront(c, f, slim, 1, 1)],
      ['ear', 90, 136, 45, 126, (c) => paintEar(c, f), 0.45],
      ['earCup', 60, 113, 26, 104, (c) => paintEarCup(c, f), 0],
      ['ankle', 66, 90, 33, 74, c => {
        const T = ramp(f);
        const shin = SHIN.path();
        c.save(); c.clip(shin);
        gradL(c, -12, -52, 0, 6, g.suit
          ? [[0, GEAR.suitLit], [1, GEAR.suit]]
          : [[0, T.crease], [.55, T.plane], [.85, pawTone(f)], [1, pawTone(f)]]);
        c.restore();
      }],
      ['foot', 92, 42, 20, 21, (c) => paintFoot(c, f, g.suit)],
      ['footFront', 119, 40, 73, 38, (c) => paintFootFront(c, f, 0, g.suit)],
      ['upper', 36, 36, 18, 18, c => { c.fillStyle = ramp(f).plane; c.fill(ell(0, 0, 16, 16)); }],
      ['fore', 36, 36, 18, 18, c => { c.fillStyle = f.base; c.fill(ell(0, 0, 16, 16)); }],
      ['paw', 84, 48, 24, 24, (c) => paintPaw(c, f, 0, 0, 0, 0, 0, 18, g.suit ? 0 : undefined)],
      ['pawPoint', 84, 48, 24, 24, (c) => paintPaw(c, f, 1, 0, 0, 0, 0, 18, g.suit ? 0 : undefined)],
    ];
    if (g.vest) { L.push(['vest', BW, 262, BX, 250, (c) => paintVest(c, slim, 1, 1)], ['vestBack', KW, 280, KX, 262, (c) => paintVestBack(c, slim)], ['vestFront', FW, 262, FX, 250, (c) => paintVest(c, slim)]); }
    if (g.backpack) L.push(['backpack', 110, 170, 140, 222, (c) => paintBackpack(c), 0.3], ['straps', FW, 262, FX, 250, (c) => paintStrapsFront(c, slim, 0, !g.vest && !g.suit)]);
    if (g.suit) {
      L.push(
        ['suit', BW, 262, BX, 250, (c) => paintSuitBody(c, slim, false), 0.45],
        ['suitBack', KW, 280, KX, 262, (c) => paintSuitBody(c, slim, true), 0.45],
        ['suitFront', FW, 262, FX, 250, (c) => paintSuitFront(c, slim), 0.45],
        ['suitThigh', TW, 156, TX, 78, (c) => paintSuitThigh(c, slim)],
        ['suitThighFront', 2 * FXT, 153, FXT, 80, (c) => paintSuitThighFront(c, slim)],
      );
    }
    L.push(['toolbox', 124, 88, 62, 44, (c) => paintToolbox(c), 0.3]);
    if (g.backpack) {
      // A back or a chest wears the straps under the arms, over
      // whichever layer is on top. No extra textures or poses.
      const layer = g.vest ? 'vest' : g.suit ? 'suit' : '';
      for (const item of L) {
        const rear = item[0] === (layer ? layer + 'Back' : 'back');
        if (!rear && item[0] !== (layer || 'body')) continue;
        const under = item[5];
        item[5] = c => { c.save(); under(c); c.restore(); packOver(c, slim, rear); };
      }
    }
    // Tallest first so a late item of gear can't stretch a row of small parts.
    L.sort((a, b) => b[2] - a[2]);
    // Sample a held pose and its first movement at the same texel centres.
    // A shelf can start a fraction of a pixel away from the origin of redraw()
    // and has a different mip chain. Bake those endpoints on their own.
    const separate = new Set(['tail', 'front', 'quarter', 'vestFront', 'suitFront', 'straps', 'thighFar', 'footFront', 'paw', 'pawPoint']);
    const shelves = L.filter(([name]) => !separate.has(name));
    // A high row containing only the tail wastes space beside it.
    // Measure the short list of parts at setup, before allocating any
    // pixels. Keep the same order and padding between mipmapped pieces.
    const PAD = PART_PAD, sizes = shelves.map(([,w,h]) => cell(w,h,PAD));
    const layout=sheet(sizes,1280,2048,{min:464,step:16});
    if (layout.count !== sizes.length) throw Error('Costume exceeds the cast sheet');
    const density = Math.max(.44, (o.height ?? 900) / 520);
    this.res = o.res ?? Math.min(1.2, 1.08 * density);
    this.faceRes = o.res ?? Math.min(1.8, 1.42 * density);
    const A = (this.atlas = new Atlas(layout.w, layout.h, this.res));
    const arts: Record<string, Art> = {};
    const hidden: Record<string, () => Art> = {};
    for (const [key, w, h, px, py, paint, rim = 0] of L) {
      const draw = (c: C2) => { c.save(); c.translate(px, py); paint(c); c.restore(); };
      const anchor: Pt = [px / w, py / h];
      // Dressed shoulders stop short of a full turn. A suit
      // also replaces the bare chest in a straight-on view.
      if (separate.has(key)) {
        const make = () => bake(w, h, draw, { anchor, res: this.res, rim, live: true });
        // The haunch that goes behind the belly waits for a body that turns.
        if (key === 'thighFar' || (key === 'quarter' && (g.vest || g.suit)) || (key === 'front' && g.suit)) hidden[key] = make;
        else arts[key] = make();
      } else arts[key] = A.add(w, h, draw, { anchor, pad: PAD, rim });
    }
    arts.tail!.curl = CURL;
    const opt = (k: string) => arts[k];
    this.parts = {
      ear: arts.ear!, earCup: opt('earCup'),
      body: arts.body!, back: arts.back!, lap: arts.lap!, thigh: arts.thigh!, foot: arts.foot!, ankle: arts.ankle!,
      upper: arts.upper!, fore: arts.fore!, paw: arts.paw!, pawPoint: arts.pawPoint!, tail: arts.tail!,
      front: arts.front!, quarter: arts.quarter!, thighFront: arts.thighFront!, thighFar: arts.thighFar!, footFront: arts.footFront!,
      vest: opt('vest'), vestBack: opt('vestBack'), vestFront: opt('vestFront'),
      backpack: opt('backpack'), straps: opt('straps'),
      suit: opt('suit'), suitBack: opt('suitBack'), suitFront: opt('suitFront'),
      suitThigh: opt('suitThigh'), suitThighFront: opt('suitThighFront'),
    };
    for (const [name, paint] of Object.entries(hidden)) spare(this.parts, name, paint);
    this.toolbox = arts.toolbox!;
    this.toolbox.ay = 5 / 88; // The handle sits 39 above the centre of the bake.
  }

  /** The rig solved: every part's pivot (rig units, facing right) and angle. */
  private solve(p: SqPose, view: SqView): Rig {
    const v = bodyPast(view, p.turn);
    return v ? this.turning(p, v) : this.rigOf(p, view);
  }
  /** The pose on the grid, its rig and its two sleeves: what his arms are painted from. The same ones for as long as he
   * holds still. */
  private ink(p: SqPose, view: SqView) {
    const all: unknown[] = [view], q: SqPose = { ...BASE_POSE }, was = this.inked;
    for (const key of view === 'away' ? [...ARM_KEYS, ...REAR_KEYS] : ARM_KEYS) Object.assign(q, { [key]: onGrid(p[key], all, LENGTHS.includes(key) ? 256 : undefined) });
    if (was && was.all.length === all.length && all.every((v, i) => v === was.all[i])) return was;
    const R = this.solve(q, view), front = endOn(view);
    return this.inked = { all, p: q, R, near: this.sleeveKnots(R, R.armN, armK(q, 'N'), front), far: this.sleeveKnots(R, R.armF, armK(q, 'F'), front) };
  }
  private inked?: { all: unknown[]; p: SqPose; R: Rig; near: Knot[]; far: Knot[] };
  /** A front view's pose for the side view at the end of the turn, on the same slope. */
  private profileOf(p: SqPose) {
    return p.onBank ? inProfile(p) : this.onSlope(inProfile({ ...p, grade: 0 }), p.grade ?? 0);
  }
  /** Between three quarters and profile. Both rigs answer the same pose, each joint on its way from one to the other. A
   * body turning on the spot carries its joints straight across the picture, so an arm toward us shortens on the way
   * instead of swinging down. What both have a paw on stays under it: both reach from the shoulder he has there, between
   * theirs. What is so near to that one that no arm could bend to it they reach from their own. */
  private turning(p: SqPose, v: number): Rig {
    let S!: Rig;
    const F = this.rigOf({ ...p, turn: 1 }, 'front', (front) => {
      let from!: (own: 0 | 1) => ReachFrom;
      S = this.rigOf(this.profileOf(p), 'side', (side) => {
        from = (own) => (near, a, to, upper, fore) => {
          const both = [front(near, a), side(!near, a)] as const, there = lerpP(...both, v);
          // (how much further from it an arm would still bend to it, less than nothing where none does)
          const [d, e] = [there, both[own]].map(([x, y]) => Math.hypot(to[0] - x, to[1] - y) - Math.abs(upper - fore)) as Pt, able = Math.min(e, 2 * Math.min(upper, fore) - e);
          const mine = Math.max(0, able) * smootherstep(24, 0, d) + Math.max(0, -d);
          return [there, mine && mine / (mine + Math.max(0, d) + Math.max(0, -able))];
        };
        return (near, ...arm) => from(1)(!near, ...arm);
      });
      return from(0);
    });
    const at = (a: Pt, b: Pt) => lerpP(a, b, v), mix = (a: number, b: number) => lerp(a, b, v), aim = (a: number, b: number) => lerpAng(a, b, v);
    const arm = (a: ArmSolved, b: ArmSolved, near: boolean): ArmSolved => {
      const hand = heldBy(p, near), held = holds(hand), past = pastWrist(hand), sh = at(a.sh, b.sh);
      // (an arm held out swings over at its own length. A forearm across the chest points the other way in profile)
      const apart = (x: number, y: number) => Math.abs(lerpAng(0, y - x, 1)), open = Math.max(apart(a.a1, b.a1), apart(a.a2, b.a2));
      const swing = (1 - held) * (1 - smootherstep(1.75, 2.6, open));
      const bone = (from: Pt, to: Pt, p: Pt, q: Pt): Pt => {
        const s: Pt = [to[0] - from[0], to[1] - from[1]], t: Pt = [q[0] - p[0], q[1] - p[1]];
        const r = mix(Math.hypot(...s), Math.hypot(...t)), w = aim(Math.atan2(s[1], s[0]), Math.atan2(t[1], t[0]));
        return lerpP(at(s, t), [r * Math.cos(w), r * Math.sin(w)], swing);
      };
      const elbow = addP(sh, bone(a.sh, a.elbow, b.sh, b.elbow)), wrist = addP(elbow, bone(a.elbow, a.wrist, b.elbow, b.wrist));
      const a2 = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]), bent = (q: ArmSolved) => lerpAng(0, q.aPaw - q.a2, 1);
      const aPaw = passAng(passAng(a.aPaw, b.aPaw, v), a2 + passAng(bent(a), bent(b), v), swing);
      const to = at(fromWrist(a, past), fromWrist(b, past)), is: Pt = [wrist[0] + past * Math.cos(aPaw), wrist[1] + past * Math.sin(aPaw)];
      wrist[0] += (1 - swing) * (to[0] - is[0]); wrist[1] += (1 - swing) * (to[1] - is[1]);
      // (nor does it swing into the surface it comes to, which both of them stay out of)
      for (const [touch, k] of guards(hand)) {
        const tip = tipLength(near ? p.pointN : p.pointF, touch), move = (q: Pt, d: Pt) => { q[0] += k * d[0]; q[1] += k * d[1]; };
        move(elbow, backFrom(touch.guard!, elbow, a.elbow, b.elbow, v, SK.rEl));
        move(wrist, backFrom(touch.guard!, fromWrist({ wrist, aPaw }, tip), fromWrist(a, tip), fromWrist(b, tip), v));
      }
      return {
        sh, elbow, wrist, a1: Math.atan2(elbow[1] - sh[1], elbow[0] - sh[0]), a2: Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]),
        aPaw, hang: mix(a.hang, b.hang), short: mix(a.short, b.short), swing,
      };
    };
    const leg = (a: Rig['legN'], b: Rig['legN']) => ({
      hip: at(a.hip, b.hip), a: aim(a.a, b.a), k: mix(a.k, b.k), heel: at(a.heel, b.heel), sole: at(a.sole, b.sole), footA: aim(a.footA, b.footA),
    });
    const root = at(F.root, S.root), hipRoll = mix(F.hipRoll, S.hipRoll), sy = mix(F.sy, S.sy), bow = mix(F.bow, S.bow);
    const neck = at(F.neck, S.neck), headA = mix(F.headA, S.headA), hk = this.headK, body = this.parts?.suitFront ?? this.parts?.front;
    const spine = bow && body && body.h ? spriteSpace(body, 0, 0, { rot: hipRoll, sy, bend: bow }) : undefined;
    return {
      root, lap: root, lean: mix(F.lean, S.lean), bow, hipRoll, spine, sy, quarter: F.quarter, neck, headA,
      chest: {
        root: at(F.chest.root, S.chest.root), lean: mix(F.chest.lean, S.chest.lean), sy, quarter: F.quarter,
        bend: F.chest.bend || S.chest.bend ? (q: Pt) => at(F.chest.bend?.(q) ?? q, S.chest.bend?.(q) ?? q) : undefined,
      },
      onHead: (q: Pt): Pt => addP(neck, rotP([q[0] * hk, q[1] * hk], headA)),
      armN: arm(F.armN, S.armF, true), armF: arm(F.armF, S.armN, false), legN: leg(F.legN, S.legF), legF: leg(F.legF, S.legN),
      tailBase: at(F.tailBase, S.tailBase), tailAngle: mix(F.tailAngle, S.tailAngle), past: { v, F, S },
    };
  }
  private rigOf(p: SqPose, view: SqView, meet?: (own: ShoulderOf) => ReachFrom) {
    const back = view === 'back', front = endOn(view), away = view === 'away';
    // In the front view the breast and shoulders follow a little way round
    // after the face. The feet stay planted as the weight moves across them.
    const clothed = this.spec.gear?.suit || this.spec.gear?.vest;
    // It sets off after the head, never passes it, and is still coming round at three quarters: a turn that goes on to
    // the profile does not halt there, and one that ends there is eased by whoever turns him.
    const round = front ? clamp((p.turn - .08) / (1 - .08)) : 0, chestTurn = round * round * (1 + 1.08 * (1 - round));
    const quarter = chestTurn * (away ? .51 : clothed ? .58 : 1);
    // From the front the rise is a smaller weight shift. On a walk
    // in depth the shin shows as the planted step comes towards us.
    const lift = p.lift - (front ? .69 * clamp(p.gait ?? 0) * Math.max(0, p.lift - BASE_POSE.lift) : 0);
    const root: Pt = [p.dx + (front ? 95 * clamp(p.gait ?? 0) * (p.tilt ?? 0) : 0), p.dy - lift];
    const lean = front ? clamp(.74 * p.lean * quarter, -.22, .22) + softLimit(p.tilt ?? 0, .18, .7) : p.lean, sy0 = p.sy * (front ? 1 - 0.06 * Math.max(0, p.lean) : 1), sy = sy0 * TORSO;
    // (the torso's length stretches the body from the line of the feet up, so its base stays on the ground: the body's
    // art and every point on it are placed from `rootT`, the seat point moved by what that takes)
    const hipRoll = !front ? hipLean(p, lean) : away ? lean : FRONT_HIPS * lean;
    const rootT = addP(root, rotP([0, SKF.footN[1] * sy0 * (1 - TORSO)], hipRoll));
    // Tip the weight onto the planted foot. Rolling the pear about its
    // centre alone would put the downhill edge of the belly below the sole.
    const grade = p.grade ?? 0;
    // Rock about the hips. A rigid lean sent the rump up behind the
    // chair. Measure the bend of the actual strip mesh so the shoulder,
    // neck, shadows and painted silhouette travel on the same curve.
    const bow = !front ? spineBend(p, lean) : away ? 0 : 2.48 * (lean - hipRoll);
    const body = bow && (front ? this.parts?.suitFront ?? this.parts?.front : back ? this.parts?.back : this.parts?.body);
    const spine = body && body.h ? spriteSpace(body, 0, 0, { rot: hipRoll, sy, bend: bow }) : undefined;
    if (p.seat) {
      const edge = back || away ? BACK_EDGE : front ? SEAT_FRONT : SIDE_EDGE;
      const bare = view === 'front' && !this.spec.gear?.suit, tuck = bare ? 1 - quarter : 0;
      const vx = Math.sin(lean) * this.slim, vy = Math.cos(lean) * sy;
      let bottom = -Infinity;
      for (let i = 0; i < edge.length; i++) {
        const [u, v] = edge[i]!;
        if (v < -94) continue;
        const x = bare ? lerp(SEAT_TURN[i]![0], SEAT_TUCK[i]![0], tuck) : u;
        bottom = Math.max(bottom, spine ? spine.point([x * this.slim, v])[1] : vx * x + vy * v);
      }
      const raise = back || away ? rootT[1] + bottom + .31 : roundedFloor(rootT[1] + bottom + .31, 0, .62);
      rootT[1] -= raise;
      root[1] -= raise;
    } else if (front) rootT[1] += grade * rootT[0] - 130 * (this.slim * (Math.sin(hipRoll) - grade * Math.cos(hipRoll))) ** 2 - (away ? 13 * sy : 0);
    else if (!back) rootT[1] += grade * root[0] - floorRise(p,this.slim,hipRoll);
    const onBody = (q: Pt): Pt => {
      const r = spine ? spine.point([q[0] * this.slim, q[1]]) : rotP([q[0] * this.slim, q[1] * sy], lean);
      return addP(rootT, r);
    };
    // The ribcage as one stiff piece riding on that spine: the frame
    // for the shoulders' roots and whatever lies across the chest.
    const chest: Chest = { root: rootT, lean, sy, quarter };
    if (spine) {
      const a = onBody([0, -210]), b = onBody([0, -160]);
      chest.lean = Math.atan2(a[0] - b[0], b[1] - a[1]);
      chest.root = addP(a, rotP([0, 210 * sy], chest.lean));
      const c = Math.cos(chest.lean), s = Math.sin(chest.lean), ox = rootT[0] - chest.root[0], oy = rootT[1] - chest.root[1];
      chest.bend = (q) => {
        const r = spine.point(q), dx = r[0] + ox, dy = r[1] + oy;
        return [c * dx + s * dy, (c * dy - s * dx) / sy];
      };
    }
    // (the hips and the tail's root: where they are at any length of the torso)
    const onSeat = (q: Pt): Pt => addP(root, rotP([q[0] * this.slim, q[1] * sy0], front ? 0 : hipRoll));
    const neck = onBody(front ? [32 * quarter, SKF.neck[1] - 6 - 8 * quarter] : back ? SK.neckBack : SK.neck);
    const headA = front ? lerp(.35, .8, quarter) * p.head + (p.headTilt ?? 0) : lean + p.head;
    const hk = this.headK;
    const onHead = (q: Pt): Pt => addP(neck, rotP([q[0] * hk, q[1] * hk], headA));
    // (from the front a posed arm leaves from the shoulder's outer corner, so a raised paw comes up beside the cheek;
    // one read as the idle hangs from further in, under the cheek, inside the pear's outline; between while mixPose
    // turns one into the other)
    // As the breast turns out of view the resting shoulder rolls
    // behind it. Keep the forearm in front through the whole turn.
    const chestRoll = 11.5 * (1 - quarter);
    const shFront = (q: Pt, a: ArmAngles, out: 1 | -1): Pt => {
      const at = onBody([
        q[0] + (out > 0 ? lerp(2, 21, idleOf(a)) : 13) * quarter + out * lerp(SKF.shoulderOut, 2 + chestRoll + (away ? 14 : 0), idleOf(a)),
        q[1] - (32 + (10 + 4 * out) * quarter) * idleOf(a),
      ]);
      return a.slide ? addP(at, a.slide) : at;
    };
    const shoulder = (near: boolean, a: ArmAngles): Pt => (front ? shFront(near ? SKF.shoulderN : SKF.shoulderF, a, near ? 1 : -1)
      : onBody(near ? (back ? SK.shoulderBack : SK.shoulderN) : back ? SK.shoulderBackF : SK.shoulderF));
    const rk = armK(p, 'N'), rkF = armK(p, 'F');
    // In a lean the elbows rise by different amounts. Let the
    // wrists settle together only while both hands are resting.
    // A hand pointing across the chest needs the space above its mate.
    const settle = front && p.armN.relax && p.armF.relax
      ? clamp(p.armN.relax) * clamp(p.armF.relax) * idleOf(p.armN) * idleOf(p.armF)
        * (p.reachN ? 1 - clamp(p.reachNw ?? 1) : 1) * (p.reachF ? 1 - clamp(p.reachFw ?? 1) : 1)
        * quarter * smootherstep(0, .246, lean)
      : 0;
    // (`root`: the shoulder a reach is solved from)
    const arm = (sh: Pt, a: ArmAngles, reach: Pt | null | undefined, k: number, out: 1 | -1, rw = 1, pk = 0, root = sh): ArmSolved => {
      const L1 = upperOf(a) * k, L2 = SK.fore * k;
      const m = bendSide(front, a, out);
      let elbow: Pt, wrist: Pt, short = 0, hang = 0.55;
      // the reach: the paw (not the wrist) lands on the target and continues the forearm, so the forearm and the paw
      // are one bone from the elbow to the target; the wrist sits a forearm's length along it
      const reached = (to: Pt) => {
        const { past, by } = a.lands ?? MID_PAW;
        const dx = to[0] + by[0] - root[0], dy = to[1] + by[1] - root[1], dd = Math.hypot(dx, dy), L2p = L2 + past;
        // (from the front the elbow bends out to its own side: solve the arm on the −x side mirrored)
        const r = reach2([m * dx, dy], L1, L2p);
        const d1 = dirA(r.sh), d2 = dirA(r.sh + r.el), e = addP(sh, [m * d1[0] * L1, d1[1] * L1]), L2m = L2 + SK.paw;
        // (what the paw misses by: past the whole arm, or nearer than the folded arm's paw; and the joints, with the
        // direction of the middle of the paw, for a blend: the upper arm's is that less the elbow's offset, 0..π)
        const base = Math.atan2(d1[0] * L1 + d2[0] * L2m, d1[1] * L1 + d2[1] * L2m), off = base - r.sh;
        return { elbow: e, wrist: addP(e, [m * d2[0] * L2, d2[1] * L2]), short: Math.max(0, dd - (L1 + L2p), Math.abs(L2p - L1) - dd), u: base - off + TAU * Math.floor((off + Math.PI / 2) / TAU), bend: r.el, base, far: Math.hypot(d1[0] * L1 + d2[0] * L2m, d1[1] * L1 + d2[1] * L2m) };
      };
      const w = reach ? clamp(rw) : 0;
      if (w > 0 && w < 1) {
        // a blend into or out of a reach (mixPose): the arm goes from where the pose puts it to the reach as an arm
        // moves, never folding to nothing between two opposed forearms. Angles from hanging down, + forward, as reached()
        // solves them. An angle has to be cut somewhere on its circle to be blended, so each is read from a fixed
        // direction no arm takes, not from the other end, which moves during the blend. The reach's upper arm is taken
        // through its target's direction (the elbow's offset from it, 0..π, needs no cut), cut straight into the torso
        // in profile and from behind (−0.65, in the rig's frame: a cut turning with the lean would sweep across targets
        // as a pose change leans), over the head to the other side from the front (−2.36; with the elbow bent across the
        // chest that same direction is read mirrored). In profile and from behind the pose's own joints blend with the
        // reach's (they need no cut); from the front, armBetween.
        const A = arm(sh, a, null, k, out, 1, pk), B = reached(reach!);
        const cut = !front ? -.65 : m === out ? -2.36 : 2.36 - TAU, turnOf = (x: number) => cut + ((((x - cut) % TAU) + TAU) % TAU);
        // Choose the route to the actual handle. The virtual wrist
        // can drift across the cut as the fingers turn inwards, and so
        // can the shoulder as the body leans over with the hand.
        const mark = front && (a.handle ?? (a.from && reach!)), at = a.from ?? root;
        const base = mark ? Math.atan2(m * (mark[0] - at[0]), mark[1] - at[1]) : B.base;
        const route = turnOf(base), round = eitherWay(route - cut, mark ? Math.hypot(mark[0] - at[0], mark[1] - at[1]) : B.far);
        const uB = B.u + (mark ? lerpAng(route, B.base, 1) : route) - B.base;
        let el: Pt, wr: Pt;
        if (front) [el, wr] = armBetween(sh, [A.elbow, A.wrist], [B.elbow, B.wrist], w, m, uB, B.bend, false, cut, round);
        else {
          const uA = a.sh + lean, u = passAng(lerp(uA, uB, w), lerp(uA, uB + Math.sign(round) * TAU, w), Math.abs(round)), v = u + lerp(a.el, B.bend, w);
          el = addP(sh, [Math.sin(u) * L1, Math.cos(u) * L1]); wr = addP(el, [Math.sin(v) * L2, Math.cos(v) * L2]);
        }
        const a1 = Math.atan2(el[1] - sh[1], el[0] - sh[0]), a2 = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
        const hw = lerp(A.hang, 0, w);
        // Carry the resting paw's angle relative to the forearm. Recomputing
        // its drop in the middle of the turn made it swivel twice near vertical.
        const rest = lerpAng(A.a2, A.aPaw, 1) - A.a2;
        const aPaw = a2 + (front ? (1 - w) * rest : pawDroop(a2) * (hw / .55) * (1 - pk));
        const arrival = Math.PI / 2 - m * (B.u + B.bend);
        return { sh, elbow: el, wrist: wr, a1, a2, aPaw, hang: hw, short: B.short, arrival };
      }
      if (reach && w >= 1) {
        ({ elbow, wrist, short } = reached(reach));
        hang = 0; // a reaching paw continues the forearm, from the front too
      } else if (front && a.swing) {
        // A straight interpolation of shoulder roll can take the wrist
        // through the viewing axis, reverse the forearm and kick back.
        // Solve both end poses on today's shoulder, then interpolate
        // their directions and relative bend on the same side of it.
        const [from, to, u, base = a] = a.swing;
        const A = arm(sh, swingEnd(from, a, base), null, k, out);
        const B = arm(sh, swingEnd(to, a, base), null, k, out);
        [elbow,wrist]=armBetween(sh,[A.elbow,A.wrist],[B.elbow,B.wrist],u,out);
        hang=lerp(A.hang,B.hang,u);
      } else if (front) {
        // a pose made for the side (no `rot`) reads from the front as reference 01's idle: the upper arm down the body's side,
        // the elbow out at the flank, the forearm coming in across the chest and a little down, so the paws rest APART
        // under the chest and hang from the wrists; short and plump (foreshortened toward us: about 0.8 of the arm's
        // length, its thickness kept), never folded into a W. A side pose with the elbow bent further (a sit, holding
        // something) folds the forearm up instead, the paws higher on the chest. Give rot (even the default −1.05) to
        // have the angles taken as they are
        // (idleOf: 1 for a side pose, 0 for a posed arm, between while mixPose turns one into the other)
        const w = idleOf(a);
        const place = (F: { d1: Pt; d2: Pt }, kU: number, kF: number): [Pt, Pt] => {
          const e = addP(sh, [F.d1[0] * L1 * kU, F.d1[1] * L1 * kU]);
          return [e, addP(e, [F.d2[0] * L2 * kF, F.d2[1] * L2 * kF])];
        };
        // (the profile's resting arm is bent back at the elbow: from the front it is the same idle as an arm hanging a
        // little forward, so its angles are read as that arm's, the more the nearer the arm is to the resting one)
        // (how near: 1 up to the resting arm, 0 from a shoulder 0.35 forward on, which every named pose's is, and no
        // corner at either end)
        const rest = out < 0 ? BASE_POSE.armF : A0;
        const k0 = 1 - smootherstep(rest.sh, .35, a.sh), shI = a.sh + (.2 - rest.sh) * k0;
        // (fold: 0 the resting arm, 1 a side pose's elbow bent 0.45 further; an elbow more open than the resting one
        // opens the idle a little too, so an arm that sways through rest does not stop dead there. It is read both
        // ways, as the resting arm's elbow and as a forward arm's, and the two are mixed by the shoulder, each within
        // its limits first: the fold then changes over the shoulder's whole way between them, at most by its range
        // over a radian and a half. Taken from the elbow shifted by the shoulder instead, the whole fold went by in a
        // sixth of a radian: an arm swinging through there, a walk's or a hop's, shot its paw up the chest, 19 u in a
        // frame. The elbow out from the side a little more than the arm's own opening, which a blend toward a posed arm
        // changes from its first frame: added to it, so the idle never jumps there)
        const foldOf = (el0: number) => {
          // Ease into a full fold too. A held hand still breathes
          // through this limit, especially just after a reach.
          const x = (a.el - el0) / .45;
          return x >= 0 ? 1 - roundedFloor(1 - x, 0, .134) : softLimit(x, .1, 0);
        };
        // In profile the far arm rests a little further back. Turn both
        // arms from their own rest angles so the cuffs meet the same line.
        const fold = lerp(foldOf(.55), foldOf(rest.el - (out < 0 ? .086 * quarter : 0)), k0);
        // A narrow chest turns the resting forearms a little more toward
        // us. Otherwise the fingers of a slimmer actor cross in a lean.
        const fore = 1.16 + 1.36 * clamp(this.slim - 1.04, -.24, .22);
        // A relaxed paw lowers from the elbow. Dropping the whole
        // sleeve instead would expose its cap halfway down the chest.
        const relax = clamp(a.relax ?? 0);
        const snug = smootherstep(.18, 1, fold);
        const I = w > 0 ? place(armFront({
          sh: .06 + .25 * shI, el: lerp(1.485, 2.14, fold) - .174 * snug - .405 * relax, rot: lerp(-.86, -.68, fold) - .148 * relax,
          ab: (a.ab ?? .1) + (away ? .495 : .17) - .04 * quarter,
        }, out, true), lerp(1.21, .99, fold), fore * (1 - .243 * out * quarter)) : null;
        if (I) {
          // Wrap the near elbow around the ribs while the far one
          // moves behind the chest. The two wrists travel together.
          const wrap = quarter * (1 - .7 * fold);
          // The elbow nearest the lens comes up as the chest
          // turns. Give that height back as the paw folds toward the chin.
          const rise = out < 0 ? wrap * (1 - smootherstep(.19, .68, fold)) : 0;
          const roll = chestRoll * this.slim;
          // The two paws can relax at different times. Leave a
          // finger's edge between them even on a narrow chest.
          const drop = 8.5 - 2.7 * quarter * (1 - smootherstep(.81, 1.01, this.slim));
          const spread = 12.2 * snug + Math.max(0, k - 1) * 37 + 52 * (1 - Math.cos(chest.lean));
          I[0][0] += out * (.51 * spread + 4 + 7 * this.slim + (out < 0 ? 11 : -5) * wrap - roll - 5.8 * (1 - quarter));
          I[0][1] -= 9 - 1.5 * fold + 7 * wrap + 5 * rise - 6.5 * relax - 4.86 * (1 - quarter);
          const close = 1.47 + 1.24 * smootherstep(1.03, 1.245, this.slim) + 39 * Math.max(0, this.slim - 1.26);
          I[1][0] += out * (spread + (5.9 + 1.9 * quarter) * this.slim - drop * relax - roll + 1.68 + 2.53 * (1 - quarter));
          I[1][0] -= out * settle * close;
          I[1][1] -= 10.5 - 4.5 * fold + 8 * wrap + 10.8 * rise - 6.5 * relax - 6.52 * (1 - quarter);
          I[1][1] -= out * settle * 4.3;
        }
        const Q = w < 1 ? place(armFront(a, out), 1, 1) : null;
        [elbow, wrist] = I && Q ? armBetween(sh, Q, I, w, out) : (I ?? Q)!;
        hang = lerp(0.55, 0.7, w);
      } else {
        const d1 = dirA(a.sh + lean), d2 = dirA(a.sh + lean + a.el);
        elbow = addP(sh, [d1[0] * L1, d1[1] * L1]); wrist = addP(elbow, [d2[0] * L2, d2[1] * L2]);
      }
      const a1 = Math.atan2(elbow[1] - sh[1], elbow[0] - sh[0]);
      const a2 = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) > 4 * k ? Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) : a1;
      // from the front a resting paw hangs from the wrist toward the ground (reference 01's paws at the chest): its angle
      // (a pointing paw, pk, continues the forearm: it rolls into place as the finger uncurls)
      // in profile a resting paw droops from the wrist (pawDroop); a reaching or a pointing one continues the forearm
      const aPaw = front ? pawFront(a2, hang, Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) / L2, pk, quarter) : a2 + pawDroop(a2) * (hang / 0.55) * (1 - pk);
      return { sh, elbow, wrist, a1, a2, aPaw, hang, short };
    };
    // An arm, its paw as it hangs or reaches. Then what its touch asks of the wrist and the elbow.
    const from = meet?.(shoulder);
    const raise = (near: boolean, { arm: a, reach, weight }: Held) => {
      const k = near ? rk : rkF, own = shoulder(near, a), { past, by } = a.lands ?? MID_PAW;
      const at = (root: Pt) => arm(lerpP(own, root, clamp(weight ?? 1)), a, reach, k, near ? 1 : -1, weight, smootherstep(.25, .75, (near ? p.pointN : p.pointF) ?? 0), root);
      const [root, still] = reach && from ? from(near, a, addP(reach, by), upperOf(a) * k, SK.fore * k + past) : [own, 0];
      const s = still < 1 ? at(root) : at(own);
      if (still > 0 && still < 1) amid(s, at(own), still, past);
      if (a.flex) s.aPaw += (front && !near ? 1 : -1) * a.flex * (reach ? 1 - clamp(weight ?? 1) : 1);
      return s;
    };
    const settleOn = (s: ArmSolved, near: boolean, { arm: a, weight, touch }: Held) => {
      const k = near ? rk : rkF;
      if (touch) s.aPaw = turnPaw(s, touch);
      for (const [by, share] of surfaces(touch)) {
        const free: ArmSolved = { ...s, sh: [...s.sh] };
        guardArm(s, by, k, near ? p.pointN : p.pointF, !front, near ? 1 : -1);
        if (share < 1) amid(s, free, 1 - share, 0);
      }
      if (a.clear) liftGrip(s, a.clear, !front);
      if (front && a.swivel) swivelArm(s, touch, k, a.swivel, a.handle, weight);
      return s;
    };
    const between = (near: boolean, { was, now, k }: NonNullable<ArmAngles['over']>): ArmSolved => {
      const [a, b] = [was, now].map((h) => (h.arm.over ? between(near, h.arm.over) : settleOn(raise(near, h), near, h))) as [ArmSolved, ArmSolved];
      return armOver(a, b, k, !front, front && !near ? -1 : 1, pastWrist(was), pastWrist(now));
    };
    const handN = heldBy(p, true), handF = heldBy(p, false);
    const armN = p.armN.over ? between(true, p.armN.over) : raise(true, handN), armF = p.armF.over ? between(false, p.armF.over) : raise(false, handF);
    const fold = front ? foldWeight(p) : 0;
    if (fold) foldArms(armN, armF, quarter, this.slim, fold, lean, onBody);
    if (!p.armN.over) settleOn(armN, true, handN);
    if (!p.armF.over) settleOn(armF, false, handF);
    const hipN = onSeat(front ? SKF.hipN : SK.hipN), hipF = onSeat(front ? SKF.hipF : SK.hipF);
    const leg = (hip: Pt, th: number, foot: number, step: number, near: boolean, plant?: Pt | null) => {
      // (a planted foot, the pose's plantN / plantF: the leg turns to it and gives along its length, k)
      const to = plant && !front ? legTo(near, this.slim, plant, hip, clamp(p.gait ?? 0), grade) : null;
      let a = to ? to[0] : (front || p.seat ? lean : hipRoll) - th * 0.6, k = to ? to[1] : 1;
      if (!to && !front) {
        // (a leg that hangs from its thigh's angle, near the ground: it stands on it, standOn(), giving as a planted
        // one does)
        const own = addP(hip, heelFrom(a)), r0 = restHeel(near, this.slim), d = own[1] - r0[1] - p.dy, on = standOn(d, p.lift);
        const x = own[0] - r0[0], u = supportX(p, near, x, d), sits = p.seat ? 0 : sitting(p), at: Pt = [u, on + p.dy - step];
        if (sits || step || on !== d || u !== x) [a, k] = legTo(near, this.slim, sits ? lerpP(at, seatPlant(p, near), sits) : at, hip);
      }
      const heel = addP(hip, heelFrom(a, k));
      if (front) heel[1] -= step;
      const sole: Pt = [heel[0], heel[1] - restHeel(near,this.slim)[1]];
      return { hip, a, k, heel, sole, footA: foot };
    };
    const legN = leg(hipN, p.thighN, p.footN, p.stepN, true, p.plantN), legF = leg(hipF, p.thighF, p.footF, p.stepF, false, p.plantF);
    if (front) {
      // (from the front the feet keep to the ground while the hips ride up and down over them, a walk's rise and fall,
      // a pose that stretches up or sinks: from about standing height the hips' height is the body's alone, as far as
      // the legs give, and the feet lift only by the step. Under that the feet come down with the seat, as a sitting
      // pose has them)
      const up = lift - BASE_POSE.lift, fl = up >= 0 ? lift - softLimit(up, (LEG_GIVE[1] - 1) * SK.heel[1], 0.8) : BASE_POSE.lift * smootherstep(0, 0.75 * BASE_POSE.lift, p.lift);
      const ground: Pt = [p.seat ? 0 : root[0], p.dy - fl];
      const feet = !p.seat && (this.spec.stanceTurn ?? 0) > 0 ? this.stance(view) : null;
      const sole = (i: 0 | 1, leg: typeof legN, off: Pt, step: number) => {
        const base = ground[0] + off[0] * this.slim;
        const u = feet ? ground[0] + feet[i] : base;
        const v = p.seat ? 0 : ground[1] + off[1] - step + grade * u;
        leg.hip[1] += grade * leg.hip[0];
        const q = p.frontSoles?.[i], w = p.frontSolesWeight ?? 1;
        leg.heel = q ? [lerp(u, q[0], w), lerp(v, q[1], w)] : [u,v];
        leg.sole = leg.heel;
        if (q || feet) {
          // A projected footprint may be several toes further down
          // the picture than the standing one, especially on a dolly.
          // Roll the haunch after it without dragging the breast.
          const du = leg.heel[0] - base, dv = leg.heel[1] - v + grade * (u - base);
          leg.hip[0] += .59 * du;
          leg.hip[1] += .74 * dv - .15 * grade * du - (q ? .41 * step * w : 0);
        }
        leg.footA = Math.atan(grade);
      };
      sole(0, legN, SKF.footN, p.stepN);
      sole(1, legF, SKF.footF, p.stepF);
    }
    const tailBase = onSeat(away ? [7, -59] : front ? SKF.tailBase : back ? SK.tailBaseBack : SK.tailBase);
    tailBase[1] -= clamp(p.tailLift ?? 0, 0, 52);
    // A pack pushes the stem a little further out at the hip.
    const spread = away ? (this.spec.gear?.backpack ? .365 : .257) : 0;
    const tailAngle = this.tailRot(p, hipRoll, back) - spread;
    if (!back || p.seat) {
      const low = tailFloor(p, tailAngle, tailK(view, this.spec.plume), this.spec.darkTip === 'coil');
      const d = tailBase[1] - grade * tailBase[0] + low - p.dy + 6;
      tailBase[1] -= (d + Math.hypot(d, 5)) * .5;
    }
    const lap: Pt = back && p.seat ? [0, -12.22] : rootT;
    return { root: rootT, lap, lean, bow, hipRoll, spine, chest, sy, quarter, neck, headA, onHead, armN, armF, legN, legF, tailBase, tailAngle };
  }

  /** A world point as rig units from the character's (x, y), for `reachN` / `reachF` (facing and scale undone). */
  local(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}): Pt { const s = o.scale ?? 1, face = o.face ?? 1; return [(face * (wx - x)) / s, (wy - y) / s]; }
  /**
   * Reach a world point with the middle of a paw (arm 'N' near, 'F' far). Allow for the pad against a surface.
   * For the character drawn at (x, y) in pose p: the point
   * for reachN / reachF, and whether the paw gets there (short: world px it misses by, too far or too near the
   * shoulder). When it doesn't, move the character (standFor) or the target: a reach that misses is a broken cause
   * and effect.
   */
  reach(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, arm: 'N' | 'F' = 'N', p: SqPose = POSE.stand): Reach {
    const pt = this.local(x, y, wx, wy, o), R = this.solve(p, o.view ?? 'side'), sh = arm === 'N' ? R.armN.sh : R.armF.sh;
    const k = armK(p, arm), d = Math.hypot(pt[0] - sh[0], pt[1] - sh[1]), L1 = upperOf(arm === 'N' ? p.armN : p.armF) * k, L2p = SK.fore * k + SK.paw;
    const short = Math.max(0, d - (L1 + L2p), Math.abs(L2p - L1) - d) * (o.scale ?? 1);
    return { pt, ok: short <= 0.5, short };
  }
  /** End views. Shift the weight over the feet toward marks near the
   * end of the arms, so the elbows keep a bend. Solve the hands after
   * it, all of them at once: two that pull apart leave the body still. */
  sway(x: number, y: number, marks: readonly { at: Pt; arm: 'N' | 'F'; toward?: Pt }[], o: SqDrawOpts, p: SqPose, weight = 1): SqPose {
    if (!endOn(o.view) || weight <= 0) return p;
    const rig = this.solve(p, o.view);
    let pull = 0;
    const q = { ...p };
    for (const { at, arm, toward } of marks) {
      const [a, sh] = arm === 'N' ? [p.armN, rig.armN.sh] : [p.armF, rig.armF.sh], k = armK(p, arm);
      // With the fingers turned the wrist is what has to get there.
      const [u, v] = this.local(x, y, at[0], at[1], o), l = toward ? GRIP / Math.max(1e-6, Math.hypot(...toward)) : 0;
      const dx = u - sh[0] - (toward ? l * toward[0] * (o.face ?? 1) : 0), dy = v - sh[1] - (toward ? l * toward[1] : 0);
      const d = Math.max(1, Math.hypot(dx, dy)), span = k * (upperOf(a.own ?? a) + SK.fore) + (toward ? 0 : GRIP);
      pull += roundedFloor(d - .84 * span, 0, 16) * dx / d;
      if (arm === 'N') q.armN = dress(a, { from: sh });
      else q.armF = dress(a, { from: sh });
    }
    if (!pull) return p;
    const tilt = softLimit(pull / Math.max(60, rig.root[1] - rig.armN.sh[1]), .13, .6);
    q.tilt = (p.tilt ?? 0) + clamp(weight) * tilt;
    return q;
  }
  /** Make room for a reach before pinning the hand. In profile, keep
   * the heels and counter a lean at the neck. From the front the two
   * shoulders can follow separate hands. Use the same weight and mark
   * throughout the touch. A second hand can pin to this pose. */
  brace(
    x: number,
    y: number,
    wx: number,
    wy: number,
    o: SqDrawOpts,
    p: SqPose,
    arm: 'N' | 'F' = 'N',
    weight = 1,
    grip = false
  ): SqPose {
    if (o.view === 'back' || weight <= 0) return p;
    const near = arm === 'N',
      a = near ? p.armN : p.armF;
    const touch = near ? p.touchN : p.touchF;
    const goal = this.local(x, y, wx, wy, o);
    const hand = grip ? GRIP : tipLength(near ? p.pointN : p.pointF,touch);
    if (touch && !(endOn(o.view) && grip)) {
      goal[0] -= hand * Math.cos(touch.angle);
      goal[1] -= hand * Math.sin(touch.angle);
    }
    const k = armK(p, arm), upper = k * upperOf(a);
    if (endOn(o.view)) {
      if (a.slide) return p;
      // Let the shoulder blade travel a little before the elbow locks.
      // Leave room for the fingers to roll over the handle. Neither
      // bone grows, and an unreachable target still reports its miss.
      const span = upper + k * SK.fore + (grip || !touch ? hand : 0);
      const rig = this.solve(p, o.view);
      const sh = (near ? rig.armN : rig.armF).sh;
      const dx = goal[0] - sh[0], dy = goal[1] - sh[1];
      // For a close contact leave space for the palm and the bend.
      // Draw the shoulder back into the chest along the palm normal.
      const c = touch && touch.pad === undefined && !grip ? Math.cos(touch.angle) : 0;
      const v = c && touch ? Math.sin(touch.angle) : 0;
      const room = smoothstep(.22, .9, c * bendSide(true, a, near ? 1 : -1));
      const back = room ? room * softLimit(roundedFloor(.52 * SK.fore * k - dx * c - dy * v, 0, 7), SK.upper * .5, .75) : 0;
      const u = dx + c * back, w = dy + v * back, dist = Math.hypot(u, w);
      const lead = softLimit(roundedFloor(dist - .953 * span, 0, 6), SK.rSh * .5, .68);
      if (lead <= 0 && !back) return p;
      const l = lead / Math.max(dist, .01), s = clamp(weight);
      const slide: Pt = [s * (l * u - c * back), s * (l * w - v * back)];
      return near ? { ...p, armN: { ...a, slide } } : { ...p, armF: { ...a, slide } };
    }
    const span = upper + k * SK.fore + (touch ? 0 : hand);
    const pivot: Pt = [p.dx, p.dy - p.lift];
    // The spine bends above the hips. Measure the moment arm there
    // before asking the shoulder to lead a low touch.
    const rig = this.solve(p, 'side'), sh = (near ? rig.armN : rig.armF).sh;
    const rise = floorRise(p, this.slim, hipLean(p, p.lean));
    const offset = rotP([sh[0] - pivot[0], sh[1] - pivot[1] + rise], -p.lean);
    const radius = Math.hypot(...offset),
      rest = Math.atan2(offset[0], -offset[1]);
    // The shoulder travels on an arc above the seat. Leave a little
    // bend at full extension, and space for the forearm when the mark
    // comes close or rises above the shoulder. Re-evaluate the height
    // at that tilt, always from the authored pose, never the last tick.
    let delta = 0;
    for (let pass = 0; pass < 3; pass++) {
      const dy = goal[1] - pivot[1] + floorRise(p, this.slim, hipLean(p, p.lean + delta)) + radius * Math.cos(rest + p.lean + delta);
      const max = Math.sqrt(roundedFloor((span * 0.941) ** 2 - dy * dy, (span * 0.26) ** 2, (span * 0.23) ** 2));
      const room = .513 * span + .55 * softLimit(roundedFloor(-dy, 0, 12), span * 0.44);
      const min = Math.min(room, max);
      const dx = goal[0] - pivot[0] - radius * Math.sin(rest + p.lean);
      const margin = Math.min(13, (max - min) * 0.5);
      const aim = -roundedFloor(-roundedFloor(dx, min, margin), -max, margin);
      const tilt = Math.asin(clamp((goal[0] - pivot[0] - aim) / radius, -0.98, 0.98)) - rest;
      delta = softLimit(tilt - p.lean, tilt < p.lean && touch?.pad ? .464 : .33, .75);
    }
    return leanBy(p, delta * clamp(weight));
  }
  /** Put joints().tip (or tipF) on a world point with a pointing pose.
   * Solve to the tip, then return the middle of that paw for reachN or
   * reachF. The forearm turns as the elbow bends, so a fixed offset misses.
   * `pinned` is for pin, which puts `lands` in the arm as well. */
  reachTip(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.tap, arm: 'N' | 'F' = 'N', wristLimit = Math.PI, weight = 1, pinned = false): Reach {
    return this.reachAlong(x, y, wx, wy, o, p, arm, false, wristLimit, weight, pinned);
  }
  /** Land the same anchor that draw(..., { hold }) uses on a handle.
   * The second grip can hold the far edge of the same moving object. */
  reachGrip(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.stand, arm: 'N' | 'F' = 'N', wristLimit = Math.PI, weight = 1, pinned = false): Reach {
    return this.reachAlong(x, y, wx, wy, o, p, arm, true, wristLimit, weight, pinned);
  }
  private reachAlong(x: number, y: number, wx: number, wy: number, o: SqDrawOpts, p: SqPose, arm: 'N' | 'F', held: boolean, wristLimit: number, weight: number, pinned: boolean): Reach {
    const target = this.local(x, y, wx, wy, o), rig = this.solve(p, o.view ?? 'side');
    const near = arm === 'N', sh = near ? rig.armN.sh : rig.armF.sh;
    const k = armK(p, arm), angles = near ? p.armN : p.armF, fore = SK.fore * k;
    let upper = upperOf(angles) * k, projected: number | undefined;
    const sign = bendSide(endOn(o.view), near ? p.armN : p.armF, near ? 1 : -1);
    const band = 12 * k * (1 - clamp(weight));
    const len = held ? GRIP : tipLength(near ? p.pointN : p.pointF,near?p.touchN:p.touchF);
    // For a surface touch, first locate the wrist one finger back
    // along the normal. Solve to that joint, then keep the same
    // forearm bearing when converting to the rig's reach target.
    let touch = near ? p.touchN : p.touchF;
    if (held && touch && wristLimit < Math.PI) {
      // At either extreme of the wrist's turn the forearm and palm
      // form the same triangle, mirrored. Solve to the handle using
      // its long side, then unfold that triangle to find the whole
      // interval of finger directions. No angle search or history.
      const dx = target[0] - sh[0], dy = target[1] - sh[1];
      const d = reachDistance(Math.max(0, Math.hypot(dx, dy) - upper + .5), fore + len, band);
      const available = Math.acos(clamp((d*d - fore*fore - len*len) / (2*fore*len), -1, 1));
      const limit = softLimit(Math.max(0, wristLimit), available, 1 - .28 * (1 - clamp(weight)));
      const ax = fore + len * Math.cos(limit), ay = len * Math.sin(limit);
      const q = reach2([sign * dx, dy], upper, Math.hypot(ax, ay), band);
      const middle = Math.PI/2 - sign * (q.sh + q.el);
      const half = limit - Math.atan2(ay, ax);
      const turn = lerpAng(middle,touch.angle,1) - middle;
      // An inward grip can aim almost straight back along the
      // forearm. On opposite sides of pi the nearest ends of the
      // interval are different. Curl with the elbow through that
      // ambiguity, or a slight change of bearing flips the wrist.
      const inward = smootherstep(Math.max(1.82, half), Math.PI, Math.abs(turn));
      const bearing = middle + lerp(softLimit(turn, half, .87), -sign * half, inward);
      // The wrist is on the arm too, and that is never drawn quite
      // straight. Turn the palm no further than leaves it there.
      const most = upper + fore - .5;
      let angle = bearing;
      const within = (sx: number, sy: number) => {
        const dx = target[0] - sx, dy = target[1] - sy, line = Math.atan2(dy, dx), away = Math.max(.01, Math.hypot(dx, dy));
        const free = Math.acos(clamp((away*away + len*len - most*most) / (2*away*len), -1, 1));
        angle = line + clamp(lerpAng(line, angle, 1) - line, -free, free);
      };
      within(...sh);
      touch = { ...touch, angle };
      p = near ? { ...p, touchN:touch } : { ...p, touchF:touch };
    }
    if (touch) {
      target[0] -= len * Math.cos(touch.angle);
      target[1] -= len * Math.sin(touch.angle);
    }
    if (!held && touch && (touch.pad || endOn(o.view)) && wristLimit < Math.PI && angles.upper === undefined) {
      // Keep the hand square. At the limit of wrist flexion we know
      // the forearm direction and length, hence the elbow. If that
      // brings it nearer the shoulder, project the upper arm toward
      // the viewer to shorten its drawing. Fade out for a target
      // behind the arm where shortening can't untwist the wrist.
      const dx = target[0] - sh[0], dy = target[1] - sh[1];
      const d = Math.hypot(dx, dy), c = Math.cos(touch.angle), s = Math.sin(touch.angle);
      const along = dx * c + dy * s;
      const angle = Math.atan2(sign * (dy * c - dx * s), along);
      const bend = clamp(angle + wristLimit, .12, Math.PI);
      const size = Math.sqrt((d - fore) ** 2 + 2 * d * fore * (1 - Math.cos(bend)));
      const min = Math.max(.45 * upper, Math.abs(d - fore) + .75);
      const fit = roundedFloor(size, min, .048 * upper);
      const amount = Math.abs(touch.pad ?? weight) * smoothstep(-.21, .11, along / Math.max(1, d));
      const shorter = roundedFloor(upper - fit, 0, .047 * upper);
      if (shorter > 0 && amount > 0) {
        projected = 1 - amount * shorter / upper;
        upper *= projected;
        const a = { ...angles, upper: projected };
        p = near ? { ...p, armN: a } : { ...p, armF: a };
      }
    }
    const r = reach2([sign * (target[0] - sh[0]), target[1] - sh[1]], upper, fore + (touch ? 0 : len), band);
    const u = dirA(r.sh), v = dirA(r.sh + r.el);
    const pt: Pt = [sh[0] + sign * (upper * u[0] + (fore + SK.paw) * v[0]), sh[1] + upper * u[1] + (fore + SK.paw) * v[1]];
    // A pin says what of the hand goes where, as far as an arm from this shoulder gets.
    let lands: ArmAngles['lands'];
    if (pinned && endOn(o.view)) {
      const past = touch ? 0 : len, d = Math.hypot(target[0] - sh[0], target[1] - sh[1]);
      const at = lerpP(sh, target, reachDistance(d, upper + fore + past - .5, band) / Math.max(1e-6, d));
      lands = { past, by: [at[0] - pt[0], at[1] - pt[1]], len };
      p = near ? { ...p, armN: { ...p.armN, lands } } : { ...p, armF: { ...p.armF, lands } };
    }
    // Measure the full reach as drawn, including the slight bend at full extension.
    const hand = () => {
      const j = this.joints(x, y, near ? { ...p, reachN: pt, reachNw: 1 } : { ...p, reachF: pt, reachFw: 1 }, o);
      return held ? (near ? j.grip : j.gripF) : near ? j.tip : j.tipF;
    };
    let tip = hand();
    // Past three quarters a point for reachN alone is for the middle of the paw of both the arms he is drawn between, and
    // their fingers lie a little off where this one's do. Measure by how much and reach that much further.
    if (rig.past && !pinned) for (let i = 0; i < 8 && Math.hypot(tip[0] - wx, tip[1] - wy) > 1e-3; i++) {
      const goal = this.local(x, y, wx, wy, o), is = this.local(x, y, tip[0], tip[1], o);
      pt[0] += goal[0] - is[0]; pt[1] += goal[1] - is[1];
      tip = hand();
    }
    const short = Math.hypot(tip[0] - wx, tip[1] - wy);
    return { pt, short, ok: short <= 0.5, ...(projected ? { upper: projected } : {}), ...(touch && held && wristLimit < Math.PI ? { angle: touch.angle } : {}), ...(lands && { lands }) };
  }
  /**
   * Point AT a world point from where the character stands (a gesture, not a touch): the point for reachN. The paw
   * goes out from the shoulder toward the target, `ext` of the arm's length (0.9: the elbow bent, the arm one curve),
   * its rise held between level and `maxRise` (rad above horizontal, 0.62): a target high above still gets a paw at
   * eye level in front of the face, as the pointing squirrel in reference 03 does, never a rod past the crown or across the
   * muzzle. Use reach() when the paw must land on the thing.
   */
  pointAt(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.point, ext = 0.9, arm: 'N' | 'F' = 'N', maxRise = 0.62, maxDrop = .1, gap = 0): Pt {
    const pt = this.local(x, y, wx, wy, o), R = this.solve(p, o.view ?? 'side'), sh = arm === 'N' ? R.armN.sh : R.armF.sh;
    return this.pointFrom(sh, pt, p, ext, arm, maxRise, maxDrop, gap, endOn(o.view));
  }
  private pointFrom(sh: Pt, pt: Pt, p: SqPose, ext: number, arm:'N'|'F',
      maxRise:number, maxDrop:number, gap:number, front:boolean):Pt {
    // In profile the drawing always points forward.
    const side = front && pt[0] < sh[0] ? -1 : 1;
    const rise = clamp(Math.atan2(sh[1] - pt[1], Math.max(1, side * (pt[0] - sh[0]))), -maxDrop, maxRise);
    const L = ((upperOf(arm === 'N' ? p.armN : p.armF) + SK.fore) * armK(p, arm) + SK.paw) * ext, d = Math.min(L, Math.max(0, Math.hypot(pt[0] - sh[0], pt[1] - sh[1]) - gap));
    return [sh[0] + side * Math.cos(rise) * d, sh[1] - Math.sin(rise) * d];
  }
  /** Look at a mark: the eyes first, then the head turns and tips a
   * little after them. Supply a drawing point (card.project for a
   * distant object) and a weight for a glance. The body and the hands
   * stay as they are, so this can follow a pin or a grasp. A pose that
   * gives its own yaw keeps it. One that gives its nod, even 0, keeps
   * the whole head, and just the eyes move. */
  watch(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.stand, weight = 1): SqPose {
    if (weight <= 0) return p;
    const view = o.view ?? 'side', front = endOn(view), was = gazeOf(p), [, , , turns, nods, tips] = was;
    // The pose under an earlier watch. Its turn hands over to this one.
    const rest = p.gaze ? { ...p, yaw: p.yaw && p.yaw - was[0], nod: p.nod && p.nod - was[1], head: p.head - was[2] } : p;
    const target = this.local(x, y, wx, wy, o);
    const see = (q: SqPose) => {
      const R = this.solve(q, view), G = faceAt(q, view);
      const eye = R.onHead([lerp(G.eyes[0]!.x,G.eyes[1]!.x,.5 * G.eyes[1]!.vis), G.eyes[0]!.y]);
      const [a,b] = rotP([target[0] - eye[0], target[1] - eye[1]], -R.headA);
      return { G, past: R.past?.v ?? 0, quarter: R.quarter, a, b, d: Math.hypot(a,b,72 * this.headK) };
    };
    const w = clamp(weight), turn = slope(.1, .94, .06, w), first = see(rest);
    const u = first.a / first.d, v = first.b / first.d, ps = first.G.ps;
    // Hands already on something keep the chin where they left it.
    const free = 1 - locked(p);
    const yaw = lerp(was[0], turns * (view === 'away' ? .19 : .31) * softLimit(u - .82 * ps, 1, .5), turn);
    const nod = lerp(was[1], front ? nods * .21 * v * (1 - first.past) : 0, turn);
    const tip = lerp(was[2], tips * .25 * ps * (v > 0 ? v * free : v) / (front ? lerp(lerp(.35, .8, first.quarter), 1, first.past) : 1), turn);
    const pose: SqPose = { ...rest, head: rest.head + tip };
    if (yaw || rest.yaw !== undefined) pose.yaw = (rest.yaw ?? 0) + yaw;
    if (nod || rest.nod !== undefined) pose.nod = (rest.nod ?? 0) + nod;
    pose.gaze = [yaw, nod, tip, turns, nods, tips, pose.yaw, pose.nod];
    const { G, a, b, d } = see(pose);
    // At three-quarter the nose has already turned part of the way.
    // Leave the round iris visible at the inner corner.
    const side = smootherstep(9, 44, G.yaw) * (1 - smootherstep(51, 83, G.yaw));
    const forward = .74 * G.ps + .42 * side * smoothstep(0, .86, a / d) * (1 - .534 * smoothstep(.22, .75, b / d));
    return express(pose, { ...p.expr, lookX: clamp(1.08 * a / d - forward, -1, 1),
      lookY: clamp(1.08 * b / d, -1, 1), converge: .36 * smootherstep(345, 57, d / this.headK), wander: 0 }, slope(.03, .74, .03, w));
  }

  /** Point with the whole body. Feed 0..1 out and back. The weight goes
   * toward the mark ahead of the hand and comes home after it, the
   * shoulder rises to a high one, and the tail balances. A hand that
   * is already holding something keeps the body where it is. Clear the
   * cheek before raising the finger. In front view the free hand
   * on the target's side takes over as it crosses the chest.
   * Pick a hand explicitly to override, including a held prop.
   * For an actual touch use pin, which also measures the miss. */
  indicate(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.stand,
      weight = 1, { arm = 'auto', stretch = 1.48, extent = .91, maxRise, maxDrop }: {
        arm?: 'N'|'F'|'auto'; stretch?: number; extent?: number; maxRise?: number; maxDrop?: number
      } = {}): SqPose {
    if (weight <= 0) return p;
    const view = o.view ?? 'side', front = endOn(view);
    const goal = this.local(x,y,wx,wy,o);
    let restPose = this.solve(p, view);
    // Ease the arm down before the target passes its shoulder.
    // The automatic hand-off takes place with both hands at rest, also
    // in a walk, whose shoulders swing past each other.
    // One on its way to a mark of its own is down halfway there, and
    // the other one takes over.
    let amount = clamp(weight), aside = Infinity;
    if (arm === 'auto') {
      const off = goal[0] - .5 * (restPose.armN.sh[0] + restPose.armF.sh[0]);
      const crossed = (a: 'N' | 'F') => (a === 'N' ? p.armN.own ?? p.armN : p.armF.own ?? p.armF).across;
      if (!front || crossed('N')) arm = 'N';
      else if (crossed('F')) arm = 'F';
      else [arm, aside] = [off < 0 ? 'F' : 'N', Math.abs(off)];
      const busy = (a: 'N' | 'F') => (o.hold && (a === 'N' || o.holdBoth) ? 1 : reachOf(p, a)), passed = 2 * busy(arm) - 1;
      if (passed > 0) amount *= passed * (1 - busy(arm = arm === 'N' ? 'F' : 'N'));
      else amount *= -passed;
      if (!amount) return p;
    }
    const near = arm === 'N', was = p;
    if (marked(p, arm)) restPose = this.solve((p = release(p, arm)), view);
    let sh = near ? restPose.armN.sh : restPose.armF.sh;
    const a = near ? p.armN : p.armF, across = front && a.across;
    const lane = Math.min(2 * aside, bendSide(front, a, near ? 1 : -1) * (goal[0] - sh[0]));
    const distance = Math.hypot(goal[0] - sh[0], goal[1] - sh[1]);
    const zone = Math.min(smoothstep(4, 215, lane), smoothstep(76, 187, distance));
    const k = amount * zone;
    if (!k) return was;
    // From the hips up. A low mark takes more of the lean, a high one
    // lifts the chest. The weight settles before the finger opens.
    const high = clamp((sh[1] - goal[1]) / Math.max(1, distance), -1, 1);
    const body = slope(.03, .74, .03, k) * (1 - locked(p));
    if (body) {
      const way = Math.sign(goal[0] - sh[0]) * Math.sqrt(1 - high * high);
      // A chest already over that way has no more weight to give, and
      // the chin above it would come down onto the hand.
      const lean = front ? (across ? .052 * smoothstep(.22, .1, Math.abs(p.lean)) : .092) * way : .084 - .088 * high;
      p = front ? { ...p, tilt: (p.tilt ?? 0) + body * lean } : leanBy(p, body * lean);
      p = {
        ...p, sy: p.sy * (1 + .018 * high * body),
        tail: p.tail - .62 * body * lean, tailBend: (p.tailBend ?? 0) - .9 * body * lean, tailTip: (p.tailTip ?? 0) - 1.3 * body * lean,
      };
      restPose = this.solve(p, view);
      sh = near ? restPose.armN.sh : restPose.armF.sh;
    }
    const length = lerp(armK(p,arm), stretch, k);
    const q = near ? { ...p, reachK:length } : { ...p, reachKF:length };
    // The moving elbow projects toward us before the forearm
    // crosses the chest. Fold up and let a resting hand drop to
    // make room. Leaning forward brings the chin down into the arc.
    const close = across ? 1 - smootherstep(158, 235, distance) : 0;
    if (across) {
      const axis = near ? 'armN' : 'armF', rest = near ? 'armF' : 'armN';
      const quarter = smootherstep(.23, 1, p.turn), tuck = smoothstep(0, .273, k);
      // A small gesture toward a label close to the chest needs
      // less fold. Otherwise the hand can brush the chin just
      // before the forefinger opens.
      const fold = .349 - quarter * (.105 * smoothstep(.045, .228, p.lean) + .067 * close);
      if (a.upper === undefined) {
        q[axis] = { ...a, el: a.el + fold * tuck * idleOf(a), upper: 1 - .43 * quarter * (2 - k) * k };
      }
      // Leave room for the pointing finger to clear the chin.
      const ease = tuck * (1 - reachOf(p, near ? 'F' : 'N')) * idleOf(p[rest]);
      if (ease) q[rest] = eachArm(heldBy(p, !near), (hand) => makeRoom(hand, ease, .123, 24));
    }
    const raise = slope(.17, .95, .05, k), open = smoothstep(.16, .82, k);
    // Stay above the other wrist, below the muzzle. The pointing
    // finger can finish higher or lower once the hand is clear.
    // The far shoulder rides higher in a lean. A high mark also
    // brings the fingertip back up as the wrist turns toward it.
    let below = 0;
    if (across) {
      const tilt = (near ? -1 : 1) * restPose.headA;
      const high = smoothstep(0, 182, sh[1] - goal[1]);
      below = .22 + .06 * restPose.quarter + (near ? -.54 : .84) * restPose.chest.lean + (near ? 0 : 2.4 * roundedFloor(restPose.chest.lean - .18, 0, .04))
        + high * (.098 + .75 * Math.max(0, tilt) + .13 * (this.slim - 1))
        + .154 * restPose.quarter * close;
    }
    const dip = maxDrop ?? (across ? below + .011 : .43);
    const sweep = across ? slope(.17, .95, .05, k) : raise;
    const drop = across ? lerp(Math.min(.082, dip), dip, sweep) : dip;
    const lift = maxRise ?? (across ? -below : .62);
    let origin = sh;
    if (front && !across && !a.slide) {
      const axis = near ? 'armN' : 'armF';
      const slide: Pt = [(near ? 18 : -18) * k * idleOf(a), (3 - 11 * Math.max(0, high)) * k];
      q[axis] = { ...q[axis], slide };
      origin = addP(sh, slide);
      // The other hand lets go of the chest as the weight leaves it.
      const other = near ? 'armF' : 'armN', ease = .55 * body * (1 - reachOf(p, near ? 'F' : 'N')) * idleOf(p[other]);
      if (ease) q[other] = eachArm(heldBy(p, !near), (hand) => makeRoom(hand, ease, .09));
    }
    const point = this.pointFrom(origin,goal,q,extent,arm,Math.max(-drop,lift*sweep),drop,48,front);
    const w = across ? slope(.05, .95, .05, k) : slope(.05, .91, .05, amount) * zone, hold = w + reachOf(was, arm) * (1 - w);
    const aimed = near ? { ...q, armN: { ...q.armN, own: a }, reachN:point, reachNw:hold, pointN:lerp(p.pointN,1,open) }
      : { ...q, armF: { ...q.armF, own: a }, reachF:point, reachFw:hold, pointF:lerp(p.pointF ?? 0,1,open) };
    // The elbow bends below a nearby target. Continuing the forearm
    // through the paw pointed well above a low instrument. Turn only
    // the fingers as they open, along the ray from wrist to target.
    if (!raise) return handOver(was, aimed, arm, w);
    const r = this.solve(aimed, o.view ?? 'side');
    const { wrist:[u,v], a2 } = near ? r.armN : r.armF;
    const dx = goal[0]-u, dy = goal[1]-v;
    // (a forearm still coming round from behind has no nearer side to
    // turn to: the hand follows it until it has)
    const turn = lerpAng(a2,Math.atan2(dy,dx),1)-a2, round = 1 - smootherstep(1.9, 3.1, Math.abs(turn));
    const direction = { angle: a2 + round * softLimit(turn,1.24,.84), weight: raise * smootherstep(12,42,Math.hypot(dx,dy)) };
    return handOver(was, near ? { ...aimed, touchN: direction } : { ...aimed, touchF: direction }, arm, w);
  }

  /** Where to stand (the x of the ground point, facing `o.face`) so the near paw reaches (wx, wy) with the arm
   * `ext` of its full length (0.8: a comfortable reach, the elbow bent), in pose p. */
  standFor(wx: number, wy: number, groundY: number, o: SqDrawOpts = {}, p: SqPose = POSE.tap, ext = 0.8): number {
    const s = o.scale ?? 1, face = o.face ?? 1, R = this.solve(p, o.view ?? 'side');
    const sh = R.armN.sh, L = ((upperOf(p.armN) + SK.fore) * (p.reachK ?? 1) + SK.paw) * ext * s;
    const dy = wy - (groundY + sh[1] * s), dx = Math.sqrt(Math.max(0, L * L - dy * dy));
    return wx - face * (sh[0] * s + dx);
  }

  /** The face's points for the head showing (rig units): the near eye, the nose, the lips. */
  private facePts(p: SqPose, view: SqView, R: Rig): { eye: Pt; nose: Pt; mouth: Pt } {
    const G = faceAt(p, view);
    // Project hidden landmarks onto the turning cheek. The painter
    // still takes the corners of the smile past the edge of its clip.
    const E = G.eyes[0]!, M = G.mouth;
    return {
      eye: R.onHead([G.away ? -roundedFloor(-E.x, -99, 3) : E.x, E.y]),
      nose: R.onHead([G.nose.x, G.nose.y]),
      mouth: R.onHead([G.away ? -roundedFloor(-M.x, -111, 3) : M.x, M.y]),
    };
  }
  /** The two sole offsets along the ground at rest. In rig units
   * before mirroring. A path can place the feet without posing the body. */
  stance(view: SqView = 'side'): Pt {
    if (!endOn(view)) return [restHeel(true, this.slim)[0], restHeel(false, this.slim)[0]];
    const k = clamp(this.spec.stanceTurn ?? 0), near = (SKF.footN[0] + 15 * k) * this.slim;
    // The turned foot extends 72 units inwards and the other 40.
    // Leave daylight between their silhouettes on a slim character.
    const far = (SKF.footF[0] + 66 * k) * this.slim;
    return [near, k ? Math.min(near - 118, far) : far];
  }
  /** Rehearsal. Compare the requested footholds with the reach
   * of the two legs. Allow one rig unit for easing near a limit.
   * This tests reach. Compare the ink with obstacles separately. */
  checkFeet(x: number, y: number, p: SqPose, o: SqDrawOpts = {}, j = this.joints(x, y, p, o), tolerance = 1) {
    const past = bodyPast(o.view ?? 'side', p.turn);
    let [n, f] = past ? [0, 0] : this.missed(x, y, p, o, j);
    if (past && (p.plantN || p.plantF)) {
      // (past three quarters his feet are on the way to the profile's, whose misses show by as much as he is round)
      const q = this.profileOf(p), side = { ...o, view: 'side' as const };
      [f, n] = this.missed(x, y, q, side, this.joints(x, y, q, side)).map((miss) => past * miss) as Pt;
    }
    const issues: string[] = [];
    if (!(n <= tolerance)) issues.push('soleN out of reach');
    if (!(f <= tolerance)) issues.push('soleF out of reach');
    return issues;
  }
  /** How far each foot (N, F) is drawn from its foothold, in rig units. 0 without one. */
  private missed(x: number, y: number, p: SqPose, o: SqDrawOpts, j: Joints): Pt {
    const front = endOn(o.view), rest = this.stance(o.view);
    const miss = (sole: Pt, plant: Pt | null | undefined, home: number) => !plant || (front && (p.frontSolesWeight ?? 1) < 1) ? 0
      : Math.hypot((sole[0] - x) * (o.face ?? 1) / j.s - (front ? 0 : home) - plant[0], (sole[1] - y) / j.s - plant[1]);
    return [miss(j.soleN, front ? p.frontSoles?.[0] : p.plantN, rest[0]), miss(j.soleF, front ? p.frontSoles?.[1] : p.plantF, rest[1])];
  }
  /** Anchor the seated drawing on a level cushion. Apply after
   * posing and breathing, before aiming a paw at the desk. */
  onSeat(p: SqPose): SqPose {
    return {
      ...p, seat: true, footN: 0, footF: 0, plantN: [0,0], plantF: [0,0],
      frontSoles: undefined, frontSolesWeight: undefined, treads: undefined,
      stepN: 0, stepF: 0, grade: 0, dy: 0, gait: 0,
    };
  }
  /** Adapt a level pose or walkTo step to a straight bank. Pass
   * world rise in drawing y per unit right and the drawing options.
   * Draw at floor(x). A Cutout.walk already supplies projected soles. */
  onSlope(p: SqPose, slope: number, o: Pick<SqDrawOpts, 'view'|'face'> = {}): SqPose {
    const grade = slope * (o.face ?? 1);
    if (endOn(o.view)) return { ...p, grade };
    if (!grade || o.view === 'back') return p;
    const tilt = Math.atan(grade), c = Math.cos(tilt), s = Math.sin(tilt);
    const [a,b] = this.stance();
    // Keep the horizontal distance the walk has covered. Only
    // rotate the roll over the toe and the height of the step.
    const fit = (rest: number, [u, v]: Pt, angle: number): Pt => {
      const x = u + (c - 1) * GAIT.toe * (1 - Math.cos(Math.max(0, angle))) - s * v;
      return [x, grade*(rest + x) + v/c];
    };
    return { ...p, grade, footN: p.footN + tilt, footF: p.footF + tilt,
      plantN: fit(a, p.plantN ?? heelOff(p, true), p.footN), plantF: fit(b, p.plantF ?? heelOff(p, false), p.footF) };
  }
  /** Where things are, in world px (for props, taps, threads). */
  joints(x: number, y: number, p: SqPose, o: SqDrawOpts = {}): Joints {
    return this.jointsOf(x, y, p, o, this.solve(p, o.view ?? 'side'));
  }

  /** Where each sole (N, F) is drawn from the foot's origin, with its slope, and how far he is round into profile (0-1). */
  footing(p: SqPose, o: SqDrawOpts = {}) {
    const R = this.solve(p, o.view ?? 'side'), face = o.face ?? 1;
    const soles = [R.legN, R.legF].map((l): [x: number, y: number, slope: number] => [face * l.sole[0], l.sole[1], face * Math.tan(l.footA)]);
    return { soles, side: endOn(o.view) ? R.past?.v ?? 0 : 1 };
  }

  /** Both sets of rehearsal guides from a single pose solution. `reach` has the arms, the paws and the face alone; the
   * outlines of the rest are worked out when `parts`, which has them all, is first read. */
  guides(x: number, y: number, p: SqPose, o: SqDrawOpts = {}) {
    const r = this.solve(p, o.view ?? 'side'), reach = this.boundsOf(x, y, p, o, r, 'reach');
    let all: BodyPart[] | undefined;
    const rest = () => this.boundsOf(x, y, p, o, r, 'rest');
    return { joints: this.jointsOf(x, y, p, o, r), reach, get parts() { return (all ??= [...reach, ...rest()]); } };
  }

  private jointsOf(x: number, y: number, p: SqPose, o: SqDrawOpts, R: Rig): Joints {
    const s = o.scale ?? 1, face = o.face ?? 1, view = o.view ?? 'side', side = endOn(view) ? R.past?.v ?? 0 : 1;
    const W2 = (q: Pt): Pt => [x + face * q[0] * s, y + q[1] * s];
    const { armN, armF } = R;
    const F = this.facePts(p, view, R);
    return {
      head: W2(R.onHead([20 * side, -100])), eye: W2(F.eye), nose: W2(F.nose), mouth: W2(F.mouth), neck: W2(R.neck),
      pawN: W2(fromWrist(armN, SK.paw)), pawF: W2(fromWrist(armF, SK.paw)),
      tip: W2(fromWrist(armN, tipLength(p.pointN, p.touchN))),
      tipF: W2(fromWrist(armF, tipLength(p.pointF, p.touchF))),
      chest: W2(addP(R.root, R.spine ? R.spine.point([40 * side * this.slim, -150 * TORSO / R.sy]) : rotP([40 * side * this.slim, -150 * TORSO], R.lean))), tailTop: W2(addP(R.tailBase, rotP(onTail(PLUME_TOP, this.plumeK(view, R), p), R.tailAngle))),
      shoulderN: W2(R.armN.sh), shoulderF: W2(R.armF.sh), elbowN: W2(R.armN.elbow), elbowF: W2(R.armF.elbow),
      wristN: W2(R.armN.wrist), wristF: W2(R.armF.wrist),
      grip: W2(fromWrist(armN, GRIP)), gripF: W2(fromWrist(armF, GRIP)),
      soleN: W2(R.legN.sole), soleF: W2(R.legF.sole),
      heelN: W2(R.legN.heel), heelF: W2(R.legF.heel), s,
    };
  }

  /** The plume's size in a view, and on the way from one to the next. */
  private plumeK(view: SqView, R: Rig) { return lerp(tailK(view, this.spec.plume), tailK('side', this.spec.plume), R.past?.v ?? 0); }

  /** Clearance on the open side of a straight edge, in drawing
   * units. For a tray under a chin, point the normal upwards. Uses
   * the face's masses including its moving jaw. A conservative test
   * of the whole line, excluding the ears, hair and accessories. */
  faceGap(x: number, y: number, p: SqPose, { point, normal }: Edge, o: SqDrawOpts = {}): number {
    const s = o.scale ?? 1, face = o.face ?? 1, view = o.view ?? 'side';
    if (view === 'back') throw Error('Check the back of the head with bounds');
    const R = this.solve(p, view), G = faceAt(p, view);
    const d = Math.hypot(...normal);
    if (!(d > 0 && s > 0)) throw Error('Use a nonzero normal and a positive scale');
    const nx = normal[0] / d, ny = normal[1] / d;
    const [u,v] = rotP([-face * nx, -ny], -R.headA);
    // Project each ellipse towards the line and allow for the same
    // soft joins as headOutline. No path construction or pixel reads.
    const L = headLobes(G), k = lerp(22,16,G.ps);
    let extent = -Infinity;
    for (const [cx,cy,a,b] of [L.skull, L.cheekN, L.cheekF, L.jaw, L.muzzle]) {
      const r = u * cx + v * cy + Math.hypot(a * u, b * v);
      const h = Math.max(0, k - Math.abs(r - extent));
      extent = Math.max(extent, r) + h * h / (4 * k);
    }
    // The short fur tips and the nose can stand proud of the
    // smoothed face. No need to inflate the whole skull for them.
    const tip = (x: number, y: number) => { extent = Math.max(extent, x * u + y * v); };
    if (u < 0) cheekTips(L.cheekN, -1, G.ps, tip);
    else {
      cheekTips(L.cheekF, 1, G.ps, tip);
      const { k, far } = noseSize(G);
      tip(G.nose.x + 15.5 * k * far, G.nose.y - 3.5);
    }
    return nx * (x + s * face * R.neck[0] - point[0]) + ny * (y + s * R.neck[1] - point[1]) - s * this.headK * extent;
  }

  // Use exactly the same spine, foreshortening and widths to draw
  // and to rehearse, including the rounded return to the knuckles.
  private sleeveKnots(R: Rig, A: ArmSolved, k: number, front: boolean): Knot[] {
    if (R.past) {
      const { v, F, S } = R.past, far = A === R.armN, [a, b] = far ? [F.armN, S.armF] : [F.armF, S.armN];
      const front = this.sleeveKnots(F, a, k, true), side = this.sleeveKnots(S, b, k, false), swing = A.swing ?? 0;
      const dx = A.wrist[0] - lerp(a.wrist[0], b.wrist[0], v), dy = A.wrist[1] - lerp(a.wrist[1], b.wrist[1], v);
      const across = front.map((n, i, { length }) => {
        const u = (i / (length - 1)) ** 2, q = between(n, side[i]!, v);
        return { x: q.x + u * dx, y: q.y + u * dy, r: q.r };
      });
      if (!swing) return across;
      // (a swinging arm is a limb on its own joints, with what each view's sleeve adds to that)
      const ra = armRadii(k, a.hang, true), rb = armRadii(k, b.hang, false);
      const plain = limbKnots(a.sh, a.elbow, a.wrist, ...ra), plainS = limbKnots(b.sh, b.elbow, b.wrist, ...rb);
      return limbKnots(A.sh, A.elbow, A.wrist, lerp(ra[0], rb[0], v), lerp(ra[1], rb[1], v), lerp(ra[2], rb[2], v)).map((n, i) => {
        const own = (key: 'x' | 'y' | 'r') => lerp(across[i]![key], n[key] + lerp(front[i]![key] - plain[i]![key], side[i]![key] - plainS[i]![key], v), swing);
        return { x: own('x'), y: own('y'), r: own('r') };
      });
    }
    const knots = limbKnots(A.sh, A.elbow, A.wrist, ...armRadii(k, A.hang, front));
    if (front && A.hang > .55) {
      // In a resting pose the forearm turns toward us. The
      // curved top edge carries into the knuckles.
      const tuck = smootherstep(.55, .7, A.hang);
      for (let i = 0; i < knots.length; i++) {
        const K = knots[i]!;
        const u = i / (knots.length - 1);
        // The fullness is on the return to the wrist.
        // Blend two lobes peaking at 3/4 and 5/6 of the bend.
        const weight = tuck * u * u * u * (1 - u) * (3.3 + 10.2 * u * u);
        const high = tuck * (1 - smootherstep(.13, .605, u)) * (1 - R.quarter);
        const turnOut = tuck * (1 - R.quarter) * smootherstep(.17, .56, u) * (1 - smootherstep(.59, .925, u));
        K.x += (A === R.armF ? -1 : 1) * (high * (3.95 * smootherstep(0, .485, u) - .09) + 6.77 * turnOut);
        K.y -= (5 + R.quarter) * weight + 6.8 * high - 1.95 * turnOut;
        if (A === R.armF) K.y += tuck * R.quarter * 3.2 * smootherstep(.3, .63, u) * (1 - smootherstep(.66, .92, u));
        const palm = tuck * (1 - .12 * R.quarter) * smootherstep(.654, .99, u);
        const back = A === R.armF ? R.quarter : 0;
        K.r += (7 - R.quarter * 2.6) * weight - 5.61 * high + .3 * turnOut + (2 + .68 * back) * palm;
        // As the body turns, the far elbow draws in under the chin.
        const away = back * tuck * smootherstep(.14, .44, u) * (1 - smootherstep(.57, .94, u));
        K.r -= 1.1 * away;
        K.x += 2.1 * away;
        const round = tuck * R.quarter * smootherstep(.134, .43, u) * (1 - smootherstep(.604, .9, u));
        K.r += 2.86 * round;
        K.y += 1.3 * round;
        // Let the sleeve run a short way into the base of
        // the palm. The fingers still turn about A.wrist.
        K.x -= (A === R.armF ? -1 : 1) * (3.14 + 1.26 * R.quarter) * palm;
        K.y -= 1.95 * palm * (1 - u) / .22 - 1.63 * R.quarter * palm;
      }
    }
    // The visible deltoid rolls out from under the neck. Extend
    // just that end of the contour, leaving every solved target,
    // the elbow mask and the forearm on their original marks.
    if (front && !this.spec.gear?.suit && this.parts?.body) {
      const out = A === R.armF ? -1 : 1;
      const root = addP(R.chest.root, rotP([(53.5 * out + 6 * R.quarter) * this.slim, -225 * R.sy], R.chest.lean));
      const [sx, sy] = A.sh, [ex, ey] = A.elbow;
      const u = smootherstep(7, 40, sy - root[1]) * smootherstep(-12, 31, ey - sy);
      const upper = Math.hypot(ex - sx, ey - sy);
      const joint = upper / Math.max(1, upper + Math.hypot(A.wrist[0] - ex, A.wrist[1] - ey));
      if (u > 0 && joint > 0) {
        const span = (knots.length - 1) * joint;
        for (let i = 0; i < span; i++) {
          const w = u * (1 - i / span) ** 2;
          knots[i]!.x += w * clamp(root[0] - sx, -29, 29);
          knots[i]!.y += w * clamp(root[1] - sy, -47, 0);
          knots[i]!.r -= 4.25 * w;
        }
      }
    }
    return knots;
  }

  /** A leg as its view draws it, for its painter and for the clearance check: each part's outline in the painter's own
   * space, and how that is laid on the rig. `far`: the one the pose calls F. `lap`: the haunch as it goes on behind the
   * belly. */
  private legShape(R: Rig, far: boolean, p: SqPose, view: SqView, lap = 0): { thigh: Laid; foot: Laid } {
    const L = far ? R.legF : R.legN, gait = clamp(p.gait ?? 0), suit = this.spec.gear?.suit, q = R.quarter;
    if (!endOn(view)) {
      const { hip, th, sx, sy } = this.sideHaunch(L, !far, R.hipRoll, gait, p);
      return {
        thigh: { line: THIGH_PTS.map(onThigh(this.slim)), at: hip, turn: th, sx, sy },
        foot: { line: FOOT_PTS, at: addP(L.sole, rotP([0, -18.45], L.footA)), turn: L.footA, sx: 1, sy: 1 },
      };
    }
    const { pivot, sx, sy } = this.frontHaunch(L, far, q, p), thigh: Pt[] = [], foot: Pt[] = [];
    const turn = suit ? 0 : (far ? -1 : 1) * q * (1 - .8 * gait);
    thighOutline(traceInto(thigh, 9), turn > 0 && view === 'front' ? farSet(turn) : turn, lap);
    thigh.pop();
    frontFoot(traceInto(foot, 6), far ? -FAR_TURN * q : q, far || suit ? 0 : q * (1 - gait), view === 'away');
    foot.pop();
    return {
      thigh: { line: thigh.map(([u, v]): Pt => [(u - THIGH_FRONT_HIP[0]) * this.slim, v - THIGH_FRONT_HIP[1]]), at: pivot, turn: L.footA, sx, sy },
      foot: { line: foot, at: L.heel, turn: L.footA, sx: toeX(far, q), sy: 1 + q * (far ? .15 : .11) },
    };
  }
  /** The body and both legs between three quarters and profile: the outline of each, and where the drawings of the two
   * views lie in it. The body in its own space, the legs on the rig. */
  private turningShapes(R: Rig, p: SqPose) {
    const { v, F, S } = R.past!, q = this.profileOf(p), suit = this.spec.gear?.suit;
    const laid = ({ line, at, turn, sx, sy }: Laid, round: boolean) => {
      const c = Math.cos(turn), s = Math.sin(turn);
      return {
        rays: rays((round ? smoothOutline(line) : line).map(([u, v]): Pt => [at[0] + u * sx * c - v * sy * s, at[1] + u * sx * s + v * sy * c])),
        frame: new DOMMatrix([sx * c, sx * s, -sy * s, sy * c, ...at]),
      };
    };
    const both = (a: Laid, b: Laid) => {
      const [A, B] = [laid(a, false), laid(b, true)], m = turned(A.rays, B.rays, v);
      return { line: m.line, front: m.a.multiply(A.frame), side: m.b.multiply(B.frame), x: lerp(A.rays.x, B.rays.x, v), y: lerp(A.rays.y, B.rays.y, v) };
    };
    const lap = !suit && R.quarter * (1 - .8 * clamp(p.gait ?? 0)) > FAR_SET ? 1 : 0;
    const leg = (far: boolean) => {
      const a = this.legShape(F, far, p, 'front', far || suit ? 0 : 1), b = this.legShape(S, !far, q, 'side'), thigh = both(a.thigh, b.thigh);
      // (`over`: the far haunch as it lies on the belly)
      const over = far || suit || lap || v >= SWEPT ? thigh : both(this.legShape(F, far, p, 'front').thigh, b.thigh);
      return { thigh, over, foot: both(a.foot, b.foot), hip: lerpP(a.thigh.at, b.thigh.at, v) };
    };
    const side = (this.profileRays ??= rays(smoothOutline(slimX(SIDE_BODY, this.slim))));
    const body = (walk: number, tuck: number, turn: number) => turned(rays(smoothOutline(slimX(frontPoints(walk, tuck, turn), this.slim))), side, v);
    const torso = suit ? body(0, 0, 0) : body(clamp(p.gait ?? 0), 1 - R.quarter, R.quarter);
    // (a vest hangs wider than the fur at three quarters, and closes on him as he goes on)
    const wide = () => rays(smoothOutline(slimX(coatPoints(clamp(p.gait ?? 0), R.quarter), this.slim)));
    const coat = suit || !this.spec.gear?.vest || v >= .28 ? torso : { ...torso, line: turned(wide(), rays(torso.line), smootherstep(0, .28, v)).line };
    // (the torso again, on the rig)
    const c = Math.cos(R.hipRoll), s = Math.sin(R.hipRoll);
    const flank = (R.spine?.outline?.(torso.line) ?? torso.line.map(([x, y]): Pt => [c * x - s * y * R.sy, s * x + c * y * R.sy])).map(q => addP(R.root, q));
    return { legN: leg(false), legF: leg(true), coat, body: torso, flank };
  }
  private profileRays?: Rays;

  // Share the placement of each rolling haunch with the clearance
  // check. In a long stride the ink travels well past its pivot.
  private sideHaunch(L: Rig['legN'], near: boolean, lean: number, gait: number, p: SqPose) {
    const sw = L.a - lean - THIGH_REST.a;
    const angle = lean + THIGH_REST.a + lerp(THIGH_TURN[0], THIGH_TURN[1], smootherstep(-.2, .2, sw)) * sw;
    // The broad rear of the leg settles on the same floor as the
    // sole. Let it roll through on a step or a hanging leg.
    const plant = p.seat ? 1 : Math.max(sitting(p), smootherstep(6,14,p.lift) * smootherstep(-42,-18,L.heel[1]-p.dy));
    const grade = p.grade ?? 0;
    const th = lerp(angle, roundedFloor(angle, THIGH_REST.a + Math.atan(grade), .035), plant);
    const q = rotP(SK.heel, th);
    const rest: Pt = [L.heel[0] - q[0], L.heel[1] - q[1]];
    const high: Pt = [lerp(L.hip[0], rest[0], .74) + 6, lerp(L.hip[1], rest[1], .32) - 1];
    const hip = lerpP(rest, high, gait), sx = (near ? 1 : .82) * (1 - .16 * gait), sy = 1 - .15 * gait;
    if (grade) {
      // Follow the lower tangents of the painted egg as it rolls.
      // Even a planted sole can leave the broad rear below a ramp.
      const u = (Math.sin(th) - grade * Math.cos(th)) * sx;
      const v = (Math.cos(th) + grade * Math.sin(th)) * sy;
      const a = (u * Math.cos(THIGH_REST.a) - v * Math.sin(THIGH_REST.a)) * this.slim;
      const b = u * Math.sin(THIGH_REST.a) + v * Math.cos(THIGH_REST.a);
      const bottom = Math.max(-84*a+57*b,-62*a+71*b,-24*a+73.5*b,15*a+72*b,25*a+64*b);
      hip[1] -= smootherstep(6,14,p.lift) * roundedFloor(hip[1] - grade*hip[0] + bottom + 1.5 - p.dy,0,1);
    }
    return { hip, th, sx, sy };
  }

  private frontHaunch({ hip, heel }: { hip: Pt; heel: Pt }, other: boolean, q: number, p: SqPose) {
    const shift = haunchShift(other, q, this.slim), grade = p.grade ?? 0;
    const pivot = addP(hip, [shift, -5.6 - 5 * q + grade * shift]);
    // Compress the thigh just before it overtakes its own sole.
    // Measure perpendicular to the tread, including projected steps.
    const room = (heel[1] - pivot[1] + grade * (pivot[0] - heel[0])) / Math.hypot(1, grade);
    const stretch = 1.145 + q * (other ? .206 : .096);
    const cap = roundedFloor((room - 1) / (3 - THIGH_FRONT_HIP[1]), .64, .06);
    return { pivot, sx: haunchX(other, q), sy: -roundedFloor(-stretch, -cap, .04) };
  }

  /** Named clearance guides for Solid.crossings and overlaps. Use
   * the taper of each sleeve by default, including its hidden root.
   * sleeves:false uses just two thick lines per arm. The face follows
   * the projected cheeks and muzzle. The plume follows its bent
   * outline and the finger ends at its tip. Allow
   * for fine wisps and add guides for custom costumes or a held prop.
   * Includes the visible brim, crown and outside pockets of the built-in gear. */
  bounds(x: number, y: number, p: SqPose, o: SqDrawOpts & { sleeves?: boolean } = {}): BodyPart[] {
    return this.boundsOf(x, y, p, o, this.solve(p, o.view ?? 'side'));
  }

  /** `half`: the arms and the face, or everything else. */
  private boundsOf(
    x: number, y: number, p: SqPose, o: SqDrawOpts & { sleeves?: boolean }, R: Rig, half?: 'reach' | 'rest'
  ): BodyPart[] {
    const view = o.view ?? 'side', scale = o.scale ?? 1;
    const size = Math.abs(scale), out: BodyPart[] = [];
    const add = (name: string, r: number, a: Pt, b?: Pt) => out.push({ name, a, b, r: r * size });
    const world = (v: Pt): Pt => [x + (o.face ?? 1) * v[0] * scale, y + v[1] * scale];
    const arm = (id: 'N' | 'F', A: ArmSolved) => {
      const shoulder = A.sh, elbow = A.elbow, wrist = world(A.wrist);
      if (o.sleeves === false) {
        const pivot = world(elbow);
        add('arm' + id, SK.rEl, world(shoulder), pivot);
        add('forearm' + id, SK.rWr, pivot, wrist);
      } else {
        const line = this.sleeveKnots(R, A, armK(p, id), endOn(view));
        const a = Math.hypot(elbow[0]-shoulder[0], elbow[1]-shoulder[1]);
        const b = Math.hypot(A.wrist[0]-elbow[0], A.wrist[1]-elbow[1]);
        const split = Math.round((line.length - 1) * a / Math.max(.0001, a+b));
        const upper = 'arm' + id, fore = 'forearm' + id;
        out.push(...limbBounds(line, i => i < split ? upper : fore, { scale: size, point: world }));
      }
      out.push(...pawGuides(id, wrist, A, R.quarter, R.neck, p, o));
    };
    const G = faceAt(p, view), gear = this.spec.gear;
    if (half !== 'rest') {
      arm('N', R.armN);
      arm('F', R.armF);
      // Use the same projected volumes as the painted face. The fixed
      // joint is a poor centre for both the front and a turned cheek.
      const L = headLobes(G);
      const head = { scale: size * this.headK, point: (v: Pt) => world(R.onHead(v)) };
      const lobe = ([u,v,a,b]: Lobe, name = 'head') => out.push(...limbBounds(ovalKnots([u,v],a+1,b+1), name, head));
      lobe(L.skull);
      lobe(L.cheekN);
      lobe(L.cheekF);
      lobe(L.jaw);
      lobe(L.muzzle, 'muzzle');
      const tip = (x: number, y: number) => add('head', this.headK, head.point([x,y]));
      cheekTips(L.cheekN, -1, G.ps, tip);
      cheekTips(L.cheekF, 1, G.ps, tip);
      const nose = noseSize(G);
      add('muzzle', 4 * this.headK, head.point([G.nose.x + 15.5 * nose.k * nose.far - 4, G.nose.y - 3.5]));
      if (gear?.hat || gear?.cap) {
        const name = gear.hat ? 'hat' : 'cap';
        const { dx, dome, band, visor, button } = hatArcs(G, !!gear.hat);
        for (const arc of gear.hat ? [dome, band, visor] : [dome, band, visor, button])
          out.push(outlinePart(name, hatEdge(dx, arc), head));
      }
      if (this.crown) {
        // Each blade of the lock, from the breadth of its root to its point.
        const on = onLock(G, L.skull, this.crown), k = size * this.headK;
        for (const [r, root, tip] of LOCK_GUIDES)
          out.push({ name: 'head', a: head.point(on(root)), b: head.point(on(tip)), r: r * k, endRadius: .8 * k });
      }
    }
    if (half === 'reach') return out;
    const ex = exprOf(p);
    for (const i of [0, 1]) {
      const { base, angle, sx, sy } = this.earPose(G, p, ex, i);
      const root = R.onHead(base);
      const point = (x: number,y: number) => world(addP(root,rotP([x*sx,y*sy],angle+R.headA)));
      const name = i ? 'earF' : 'earN';
      // The base is broad even as a hard hat shortens the tip.
      const w = Math.abs(sx), r = Math.min(32.8*w,41*sy);
      const high = point(1, -53), mid = point(1, -30);
      const taper = Math.min(27*w,34*sy);
      out.push({name,a:high,b:point(-2,-EAR_LENGTH+3),r:taper*size,endRadius:3*size*sy});
      out.push({name,a:high,b:mid,r:taper*size,endRadius:r*size});
      add(name,Math.min(10*w,10*sy),point(-19,-2),point(19,-2));
      add(name,Math.min(18*w,17*sy),point(-13,-14),point(13,-14));
    }
    // A round chest guide shrank the height as well as the width
    // of a slim actor. Check the actual pear including the tuck
    // behind the knees as the body turns and strides.
    const suit = this.spec.gear?.suit;
    const shapes = R.past && this.turningShapes(R, p), past = R.past?.v ?? 0;
    const torso = shapes ? slimX(shapes.body.line, 1 / this.slim) : view === 'side' ? SIDE_EDGE : view === 'back' || view === 'away' ? BACK_EDGE
      : smoothOutline(frontPoints(suit ? 0 : clamp(p.gait ?? 0), suit ? 0 : 1 - R.quarter, suit ? 0 : R.quarter));
    const c = Math.cos(R.lean), s = Math.sin(R.lean);
    if (R.spine?.outline) {
      const edge = R.spine.outline(torso.map(([u,v]) => [u * this.slim, v]));
      out.push(outlinePart('body', edge, { point: q => world(addP(R.root, q)) }));
    } else out.push(outlinePart('body', torso, {
      point: ([u, v]) => world([R.root[0] + u*this.slim*c - v*R.sy*s, R.root[1] + u*this.slim*s + v*R.sy*c]),
    }));
    if (!o.noLegs && view === 'back') {
      out.push(outlinePart('legN', (suit ? SUIT_LAP : LAP).points, {
        point: ([u,v]) => world([R.lap[0] + u * this.slim, R.lap[1] + v]),
      }));
    } else if (!o.noLegs) for (const [name, leg, turning] of [['N', R.legN, shapes?.legN], ['F', R.legF, shapes?.legF]] as const) {
      const far = name === 'F', gait = clamp(p.gait ?? 0);
      const lay = (part: string, { line, at, turn, sx, sy }: Laid) => guide(part, line, at, turn, sx, sy);
      const guide = (part: string, points: Pt[], origin: Pt, angle: number, sx = 1, sy = 1) => {
        const c = Math.cos(angle), s = Math.sin(angle);
        out.push(outlinePart(part + name, points, {
          point: ([u,v]) => world([origin[0] + u*sx*c - v*sy*s, origin[1] + u*sx*s + v*sy*c]),
        }));
      };
      const shin = (a: Pt, b: Pt, sx: number, length: number) => {
        const dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx,dy);
        if (sx && d) guide('leg', SHIN.points, b, -Math.atan2(dx,dy), sx, d/length);
      };
      const { thigh, foot } = this.legShape(R, far, p, view), side = endOn(view) ? past : 1;
      if (turning) out.push(outlinePart('leg' + name, turning.thigh.line, { point: world }));
      else lay('leg', thigh);
      const show = (1 - side) * Math.max(smoothstep(17,29,p.lift),p.frontSoles ? (p.frontSolesWeight ?? 1) : 0);
      const end = addP(leg.heel,rotP([0,-15 * (1 - side)],leg.footA));
      if (show) shin(leg.hip,end,(far?-1:1)*1.11*show,68);
      if (gait * side) shin(turning ? turning.hip : thigh.at,end,.95*gait*side,70);
      if (turning) out.push(outlinePart('foot' + name, turning.foot.line, { point: world }));
      else lay('foot', foot);
    }
    const shape = plumeOf(this.spec.darkTip === 'coil'), curl = (line: Pt[]) => line.map(q => curled(CURL, q, tipOf(p)));
    const face = o.face ?? 1, k = this.plumeK(view, R);
    const tail = spriteSpace(TAIL_ART, ...world(R.tailBase), {
      sx: face * k / Math.sqrt(p.tailCurl), sy: k * p.tailCurl, scale,
      rot: face * R.tailAngle, bend: face * (p.tailBend ?? 0),
    });
    out.push(outlinePart('plume', curl(shape.roll), tail), outlinePart('tail', curl(shape.stem), tail));
    // The rear pack and straps are clipped inside their torso.
    // At three-quarter the side pouch narrows as it turns out of sight.
    if (gear?.backpack && (view === 'side' || view === 'front' && R.quarter)) {
      const side = endOn(view) ? past : 1;
      const pack = spriteSpace(this.parts?.backpack ?? PACK_ART, ...world(lerpP(R.chest.root, R.root, side)), {
        scale, sy: R.sy, sx: face * lerp(this.slim * R.quarter, 1, side),
        rot: face * lerp(R.chest.lean, R.hipRoll, side), bend: face * side * R.bow,
      });
      for (const loop of PACK_EDGES) out.push(outlinePart('backpack', loop, pack));
    }
    return out;
  }

  /** The tail rolls on the ground as the body shifts. Stop the
   * root swinging down through the floor before the whole tail
   * would need to detach from the hip. A loose curl reaches farther
   * behind the heel and a gust can carry the tip still lower. */
  private tailRot(p: SqPose, lean: number, back: boolean) {
    if (back) return lean * .75 + TAIL_BACK_TURN + p.tail;
    const slope = Math.atan(p.grade ?? 0), a = lean * .3 + p.tail - slope;
    if (a >= 0) return slope + softLimit(a, .92, .74);
    const loose = Math.min(1, p.tailCurl * Math.sqrt(p.tailCurl));
    const trail = Math.max(0, -(p.tailBend ?? 0) - .31);
    return slope + softLimit(a, Math.max(.19, .61 * loose - .39 * trail), .67);
  }
  /** Prepare one free gesture. At draw time call the result with
   * eased progress from 0 to 1. Other acting can continue around it. */
  gesture(arm: 'N'|'F', a: ArmAngles, b: ArmAngles, view: SqView = 'front', pose: SqPose = POSE.stand) {
    const key = arm === 'N' ? 'armN' : 'armF';
    const p = { ...pose, reachN: null, reachF: null, touchN: undefined, touchF: undefined };
    const path = (u: number) => {
      if (u <= 0) return a;
      if (u >= 1) return b;
      const q = lerpArm(a, b, u);
      return endOn(view) ? swingArm(a, b, u, q) : q;
    };
    const pace = paceGesture(u => this.joints(0, 0, { ...p, [key]: path(u) }, { view }), arm);
    return (u: number) => path(pace(u));
  }

  /** Draw the squirrel at (x, y) (the ground point under the hip, or the seat point) in pose p. */
  draw(st: Stage, x: number, y: number, p: SqPose, o: SqDrawOpts = {}) {
    this.paint(st, x, y, p, o);
  }

  /** Put a table between a character and its forearms, or a tablet between
   * its wrists and paws. Draw the prop after drawBehind, then call the
   * returned function once in the same frame, with the same camera. Leave
   * arm out for both. With 'grip', bring forward only the fingers
   * closed on the handles by grasp. The scene draws the prop once
   * even when several characters have their hands on it. */
  drawBehind(st: Stage, x: number, y: number, p: SqPose, o: SqDrawOpts,
      from: 'elbow' | 'wrist' | 'grip', arm?: 'N' | 'F') {
    const after: (() => void)[] = [];
    if (from === 'grip') {
      if (!o.hold || arm) throw Error("Use the grasp options and omit the arm for 'grip'");
      this.paint(st, x, y, p, o, { after, from: 'wrist', arm: o.holdBoth ? undefined : 'N' });
    } else this.paint(st, x, y, p, { ...o, hold: null }, { after, from, arm });
    return () => { for (const draw of after) draw(); };
  }

  // The costume, chest and legs change with the same two controls.
  // Submit one sheet for a changing pose. Each piece still turns,
  // receives shadows and sorts independently. Keep a held chest
  // on the baked sheet and leave out anything hidden by a desk.
  private turnSheet(st: Stage, turn: number, stride: number, noLegs: boolean,
      rear?: { rig: Rig; sleeve?: Knot[]; reach: number; pose: SqPose }) {
    const away = !!rear;
    const P = this.parts, { fur, gear: g } = this.spec;
    if (!away && !turn && (!stride || g?.suit)) return;
    const live: Record<string, LiveCell> = {};
    const add = (name: string, art: Art | undefined, paint: (c: C2) => void, beside = false) => {
      // A hole through the torso exposes the shoulder. Its edge is
      // inside the drawing. Only the outside of the sleeve catches light.
      const rim = name === 'rear' && rear?.sleeve ? 0 : art?.rim;
      if (art) live[name] = [art.w, art.h, art.w * art.ax, art.h * art.ay, paint, rim, beside];
    };
    if (rear) {
      // The shoulder turns away from the viewer. Bring the pocket
      // from the side to the middle of the back, under the plume.
      add('rear', P.back, c => {
        const { rig, sleeve, pose } = rear;
        // from the rig's space into the body's
        const seen = () => { c.scale(1, 1 / rig.sy); c.rotate(-rig.lean); c.translate(-rig.root[0], -rig.root[1]); };
        const shadow = plumeCast(pose, rig, tailK('away', this.spec.plume), this.spec.darkTip === 'coil');
        shadow.addPath(headCast(pose, rig, this.headK));
        const cast = () => { c.save(); seen(); c.fill(shadow); c.restore(); };
        if (g?.suit) paintSuitBody(c, this.slim, true);
        else paintRear(c, fur, this.slim, cast);
        if (g?.vest) paintVestBack(c, this.slim);
        // The visible shoulder follows the same stroke as the arm
        // behind this layer. Reveal its outside edge through the ribcage.
        if (sleeve) {
          c.save(); seen();
          const { sh, elbow, wrist } = rig.armN;
          const fore = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
          const upper = Math.hypot(elbow[0] - sh[0], elbow[1] - sh[1]);
          // Restrict it to the upper arm. A returning cuff and
          // knuckles pass out of sight behind the flank.
          const edge = rig.root[0] + this.slim * (g?.suit ? 101 : 88) + 11 * turn;
          // A hanging arm lies on the ribs. Let it come out of the shoulder on the way down instead of from the side.
          const hangs = g?.suit ? 0 : smootherstep(.55, .7, rig.armN.hang);
          const mask = c.createLinearGradient(lerp(edge - 17, sh[0], hangs), sh[1] - 6, lerp(edge + 12, sh[0] + 6, hangs), sh[1] - 6 + 40 * hangs);
          mask.addColorStop(0, 'transparent'); mask.addColorStop(1, '#000');
          c.globalCompositeOperation = 'destination-out';
          c.fillStyle = mask;
          const end = (sleeve.length - 1) * upper / Math.max(1e-6, upper + fore);
          c.fill(upperArm(sleeve, end, 1));
          c.restore();
        }
        const pack = 55 - 49 * turn;
        if (g?.backpack) packOver(c, this.slim, true, pack);
        // What it wears takes the same shadow, in a tone of its own.
        if (g?.suit || g?.vest || g?.backpack) {
          const worn = new Path2D();
          if (g.suit) worn.rect(-300, -300, 600, 600);
          else {
            if (g.vest) worn.rect(-140, -230, 280, 168);
            if (g.backpack) worn.addPath(smooth(PACK_REAR, true, .45), new DOMMatrix([this.slim, 0, 0, 1, pack * this.slim, 0]));
          }
          c.save(); c.clip(worn); c.globalCompositeOperation = 'source-atop';
          c.fillStyle = css(mixs(GEAR.suit, fur.lid, .6), .44); cast(); c.restore();
        }
      });
    }
    if (!away && !g?.suit && (stride || turn && turn < 1)) {
      add('chest', P.front, c => paintFront(c, fur, this.slim, turn, stride, g?.vest));
    }
    if (turn && !away) {
      add('suit', P.suitFront, c => paintSuitFront(c, this.slim, turn));
      add('vest', P.vestFront, c => paintVest(c, this.slim, turn, 0, smooth(slimX(coatPoints(stride, turn), this.slim))));
      add('straps', P.straps, c => paintStrapsFront(c, this.slim, turn, !g?.vest && !g?.suit));
    }
    if ((turn || away) && !noLegs) {
      if ((turn || away) && P.thighFront && P.footFront && !g?.suit) {
        const angle = turn * (1 - .8 * stride), thigh = away ? paintThighRear : paintThighFront;
        add('inner', P.thighFront, c => thigh(c, fur, this.slim, -angle));
        add('outer', P.thighFront, c => away ? paintThighRear(c, fur, this.slim, angle)
          : paintThighFront(c, fur, this.slim, farSet(angle), angle > FAR_SET ? 1 : 0, farSlide(angle)), true);
      }
      const heel = g?.suit ? 0 : turn * (1 - stride);
      add('far', P.footFront, c => paintFootFront(c, fur, -FAR_TURN * turn, g?.suit, 0, away));
      add('near', P.footFront, c => paintFootFront(c, fur, turn, g?.suit, heel, away), true);
    }
    const key: unknown[] = [this, turn, stride, away];
    if (rear) {
      const { rig: R, sleeve } = rear;
      const a = R.armN;
      key.push(...R.root, R.lean, R.sy, !!sleeve, ...a.sh, ...a.elbow, ...a.wrist, a.hang, rear.reach);
      const p = rear.pose;
      key.push(...R.neck, R.headA, p.turn, p.yaw, p.nod, ...R.tailBase, R.tailAngle, p.tailCurl, p.tailBend, p.tailTip);
    }
    return Object.keys(live).length ? st.redrawRows(live, this.res, key, 'visible') : undefined;
  }

  // The same sheet between three quarters and profile. Every part has both views' drawings, each filling the outline
  // between the two, so that one can give way to the other without its edge showing double. A drawing that doesn't show
  // yet, or no longer does, keeps its place on the sheet and is left empty.
  private turningSheet(st: Stage, R: Rig, shapes: ReturnType<Squirrel['turningShapes']>, stride: number, noLegs: boolean) {
    const P = this.parts, { fur, gear: g } = this.spec, slim = this.slim, { v } = R.past!, q = R.quarter;
    // The middle of the chest, with a zip and all that is sewn beside it, goes round to the side he turns to.
    const round = smootherstep(0, .8, v);
    const live: Record<string, LiveCell> = {}, key: unknown[] = [this, 'turning', v, q, stride];
    const shows = turnShows(v), seen = (side: boolean) => (side ? shows.side : shows.front) > .002, nothing = () => {};
    const within = (line: Pt[], frame: DOMMatrix) => { const s = new Path2D(); s.addPath(polyPath(line), frame.inverse()); return s; };
    const box = P.front;
    const worn = (name: string, m: typeof shapes.body, side: boolean, paint: (c: C2, shape: Path2D, frame: DOMMatrix) => void) => {
      const frame = side ? m.b : m.a;
      live[name] = [box.w, box.h, box.w * box.ax, box.h * box.ay, seen(side) ? c => { c.transform(...six(frame)); paint(c, within(m.line, frame), frame); } : nothing, box.rim, side];
    };
    const cream = (frame: DOMMatrix) => { const s = new Path2D(); s.addPath(turnedCream(slim, q, !!g?.vest, v), frame.inverse()); return s; };
    if (g?.suit) {
      // (one zip in both drawings, on its way from where the one has it to where the other does)
      const at = (m: DOMMatrix, x: number, y: number): Pt => { const p = m.transformPoint({ x, y }); return [p.x, p.y]; };
      const to = zipLine(28 * q, 5 * q).map(([x, y], i) => lerpP(at(shapes.body.a, x * slim, y), at(shapes.body.b, SIDE_ZIP[i]![0] * slim, SIDE_ZIP[i]![1]), round));
      const zip = (frame: DOMMatrix) => to.map(p => { const [x, y] = at(frame.inverse(), ...p); return [x / slim, y] as Pt; });
      worn('front', shapes.body, false, (c, s, f) => paintSuitFront(c, slim, lerp(q, SUIT_ZIP / 28, round), s, zip(f)));
      worn('side', shapes.body, true, (c, s, f) => paintSuitBody(c, slim, false, s, zip(f)));
    } else {
      worn('front', shapes.body, false, (c, s, f) => paintFront(c, fur, slim, q, stride, g?.vest, { shape: s, cream: cream(f) }));
      worn('side', shapes.body, true, (c, s, f) => paintBody(c, fur, slim, { shape: s, cream: cream(f) }));
    }
    if (g?.vest) live.vest = [box.w, box.h, box.w * box.ax, box.h * box.ay, c => paintVest(c, slim, q, v, polyPath(shapes.coat.line)), box.rim, false];
    if (g?.backpack) {
      const over = g.vest || g.suit ? shapes.coat : shapes.body;
      live.straps = [box.w, box.h, box.w * box.ax, box.h * box.ay, c => paintStrapsTurned(c, slim, q, v, over.a, over.b, polyPath(over.line)), box.rim, false];
      const pack = P.backpack ?? PACK_ART, k = lerp(slim * q, 1, v);
      live.pack = [pack.w * 1.2, pack.h, pack.w * 1.2 * .95 + 30, pack.h * pack.ay, c => {
        c.save(); c.scale(k, 1); paintBackpack(c); c.restore();
        c.translate(lerp(0, 190 * slim, smootherstep(.12, .85, v)), 0); c.globalCompositeOperation = 'destination-out'; c.fill(polyPath(shapes.body.line));
      }, 0, true];
    }
    if (!noLegs) {
      const part = (name: string, m: typeof shapes.legN.thigh, w: number, h: number, side: boolean, beside: boolean, paint: (c: C2, shape: Path2D) => void, cover?: Pt[], gone = SWEPT, lies = true) => {
        const frame = side ? m.side : m.front, drawn = seen(side) && lies && (!cover || v < SWEPT);
        const dx = cover && drawn ? before(m.line, cover) * (1 - smootherstep(0, gone, v)) : 0;
        key.push(m.x, m.y, frame.a, frame.b, frame.c, frame.d, frame.e, frame.f);
        live[name] = [w, h, w / 2, h / 2, !drawn ? nothing : c => {
          c.translate(-m.x, -m.y);
          c.save(); c.transform(...six(frame)); paint(c, within(m.line, frame)); c.restore();
          if (cover) { c.translate(dx, 0); c.globalCompositeOperation = 'destination-out'; c.fill(polyPath(cover)); }
        }, 0, beside];
      };
      const angle = q * (1 - .8 * stride), hw = Math.ceil(190 * slim), suit = g?.suit;
      for (const x of shapes.flank) key.push(...x);
      for (const [id, m, far] of [['N', shapes.legN, false], ['F', shapes.legF, true]] as const) {
        const haunch = (slide: number) => (c: C2, s: Path2D) => suit ? paintSuitThighFront(c, slim, s)
          : far ? paintThighFront(c, fur, slim, -angle, 0, 0, s) : paintThighFront(c, fur, slim, farSet(angle), 1, slide, s);
        part('thigh' + id, m.thigh, hw, 190, false, far, haunch(0));
        part('thighSide' + id, m.thigh, hw, 190, true, true, (c, s) => suit ? paintSuitThigh(c, slim, s) : paintThigh(c, fur, slim, s));
        // (the far leg goes behind the belly, where a standing one already is, and the near haunch comes down over its own foot)
        if (!far) part('thighOver' + id, m.over, hw, 190, false, true, haunch(farSlide(angle)), shapes.flank, .5, !!suit || angle < 1);
      }
      for (const [id, m, far] of [['N', shapes.legN, false], ['F', shapes.legF, true]] as const) {
        const foot = (c: C2, s: Path2D) => paintFootFront(c, fur, far ? -FAR_TURN * q : q, suit, far || suit ? 0 : q * (1 - stride), false, s);
        part('foot' + id, m.foot, 150, 110, false, far, foot);
        part('footSide' + id, m.foot, 150, 110, true, true, (c, s) => paintFoot(c, fur, suit, s));
        part('footOver' + id, m.foot, 150, 110, false, true, foot, far ? m.thigh.line : shapes.flank);
      }
    }
    return st.redrawRows(live, this.res, key, 'visible');
  }

  private paint(st: Stage, x: number, y: number, p: SqPose, o: SqDrawOpts,
      split?: { after: (() => void)[]; from: 'elbow' | 'wrist'; arm?: 'N' | 'F' }): void {
    const s = o.scale ?? 1, face = o.face ?? 1, view = o.view ?? 'side', back = view === 'back', front = endOn(view), P2 = this.parts;
    const away = view === 'away';
    if (view === 'front' && p.turn >= 2 && (!o.hold || o.holdBoth)) {
      // All the way round he is the side view's own drawing.
      const other = { N: 'F', F: 'N' } as const;
      const at = o.hold ? { holdAt: o.holdAt ?? fromWrist(this.solve(p, view).armN, GRIP), holdBetween: o.holdBetween || !!o.holdRound } : {};
      return this.paint(st, x, y, this.profileOf(p), { ...o, view: 'side', ...at }, split && { ...split, arm: split.arm && other[split.arm] });
    }
    const R = this.solve(p, view), rk = armK(p, 'N'), rkF = armK(p, 'F');
    // (on the way from three quarters to profile, and what is left of the front view's own ways)
    const past = R.past?.v ?? 0, ahead = front ? 1 - past : 0;
    // (only a reach the pose has taken whole: while a pose blends into or out of one, reachNw / reachFw under 1, the
    // arm is part-way there at a part-way stretch, and a target placed for its full stretch reads short of it; the paw
    // lands when the blend ends. Read then, the one warning a character gets went to a reach that arrives)
    const missN = (p.reachNw ?? 1) >= 1 ? R.armN.short : 0, missF = (p.reachFw ?? 1) >= 1 ? R.armF.short : 0;
    if (!this.warned && (missN > 12 || missF > 12)) {
      this.warned = true;
      console.warn(`[squirrel] ${this.spec.name}: a reach misses by ${Math.round(Math.max(missN, missF) * s)} px — place the character with standFor() or move the target`);
    }
    const sil = o.silhouette;
    // under the scene's light the character's rim is the counter rim alone (charLight: from the side away
    // from the key and above), so it never circles the silhouette as a pale outline with the stage's own key-side rim;
    // a scene's own `rim` still sets that key-side one, and a silhouette or `light: false` keeps it as before
    const charLit = !o.silhouette && o.light !== false;
    const rimK = o.rim ?? (charLit ? 0 : 1), rimW = clamp(4 * s, 1.1, 3);
    const flat = sil ? sil.k ?? 0.9 : o.flat;
    // the scene's light (st.look: the rig its Stage has, or a mix): none on a silhouette or with light: false
    const lo = o.light === false || sil ? null : o.light ?? {}, lt = lo ? charLight(st.look) : null;
    const unflat = 1 - clamp(flat ?? 0);
    const kT = lt ? CHAR_LIGHT.tint * (lo!.tint ?? 1) * unflat : 0;
    const keyT: RGB | null = lt && kT > 0 ? [lerp(1, lt.tint[0], kT), lerp(1, lt.tint[1], kT), lerp(1, lt.tint[2], kT)] : null;
    const tint0 = sil ? sil.color : o.tint;
    const tint: Col | undefined = keyT ? (tint0 ? mulCol(tint0, keyT) : keyT) : tint0;
    // the counter rim: an added pass of the tail, the head and the ears under the counter light's look, right after
    // each (so what is drawn over it covers it too); it dims with a darkening tint, a flat fill, the depth's haze and
    // by day (half: a back light reads against the night, against a bright room it would read as an outline)
    const d0 = o.depth ?? 1, hz = o.haze ?? (d0 > 1 && d0 !== Infinity ? Math.min(0.92, st.look.hazeK * (d0 - 1)) : 0);
    const tl = tint0 ? lin(tint0) : null, dimK = tl ? Math.min(1, 0.2126 * tl[0] + 0.7152 * tl[1] + 0.0722 * tl[2]) : 1;
    const kR = lt ? CHAR_LIGHT.rim * st.look.rimK * (0.5 + 0.5 * st.look.night) * (lo!.rim ?? 1) * unflat * dimK * (1 - hz) : 0;
    const rimC = clamp(CHAR_LIGHT.rimPx * Math.min(1, 1.6 * s), 1, CHAR_LIGHT.rimPx);
    // its colour: the fur's own crest tone at the counter light's strength, carrying a share of that light's colour
    const cM = lt ? Math.max(lt.counter[0], lt.counter[1], lt.counter[2]) : 0, rf = this.rimFur, kF = CHAR_LIGHT.rimFur;
    const rimCol: RGB | null = lt ? [lerp(lt.counter[0], rf[0] * cM, kF), lerp(lt.counter[1], rf[1] * cM, kF), lerp(lt.counter[2], rf[2] * cM, kF)] : null;
    // the scene's sources (none on a silhouette): the rim about a thirtieth of the head's width on screen, so it tapers
    // where the edge turns away instead of tracing it at one width
    const d1 = o.depth ?? 1, P = (X: number, Y: number, dd: number) => (o.screen ? { x: X, y: Y, s: 1 } : st.project(X, Y, dd));
    // the scene's sources, decided once: none on a silhouette or with light: false (the flat cel character alone); the
    // rim about a thirtieth of the head's width on screen, so it tapers where the edge turns away
    const sp = P(x, y, d1).s;
    // (the surface's turn to its colour within about a paw's length of it on screen, whatever the reach or the depths:
    // a small squirrel's paw turns, its body stays warm; a source that draws nothing is no source)
    const sources = !sil && lo && o.sources && o.sources.length ? o.sources.filter((S) => S.r > 0 && ((S.wash ?? SOURCE.wash) > 0 || ((S.rim ?? SOURCE.rim) > 0 && (S.width ?? 1) > 0))).map((S) => {
      const ls = P(S.x, S.y, S.depth ?? d1).s;
      return { ...S, width: S.width ?? clamp(7 * s * sp, 2, 14), near: S.near ?? Math.min(SOURCE.near, (55 * s * sp) / Math.max(1e-6, S.r * ls)) };
    }) : null;
    const unflat1 = 1 - clamp(flat ?? 0);
    /** the two sources that reach a world point most, as the Stage finds them (both projected at their depths, a flat
     * fill taking them in proportion): each one's weight 0..1 (× its k) and its direction on screen */
    const srcNear = (X: number, Y: number) => {
      const out: { w: number; ux: number; uy: number; S: Source }[] = [];
      if (sources && unflat1 > 0) {
        const q = P(X, Y, d1);
        for (const S of sources) {
          const l = P(S.x, S.y, S.depth ?? d1), dx = l.x - q.x, dy = l.y - q.y, dd = Math.hypot(dx, dy);
          const w = Math.min(1, Math.max(0, S.k ?? 1) * (1 - smootherstep(0, S.r * l.s, dd)) * unflat1);
          if (w > 0.002) out.push({ w, ux: dd > 1e-6 ? dx / dd : 0, uy: dd > 1e-6 ? dy / dd : 1, S });
        }
        // (the two strongest, a tie going to the earlier source, in the sources' own order so their glints never swap)
        const at = (n: { S: Source }) => (sources as readonly Source[]).indexOf(n.S);
        out.sort((p, q) => q.w - p.w || at(p) - at(q));
        return out.slice(0, 2).sort((p, q) => at(p) - at(q));
      }
      return out;
    };
    /** how strongly the sources reach a world point (0..1): the counter rim gives way to them there */
    const srcAt = (X: number, Y: number) => Math.max(0, ...srcNear(X, Y).map((n) => n.w));
    const base = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip, flat, rimWidth: rimW, sources, matte: true };
    const mul = (t: RGB): RGB => tint ? mulCol(tint, t) : t;
    // where a back light can't reach the head and the ears: where they lie over the tail's plume (a circle: its centre
    // and radius under the tail's sway and curl, on screen), so their counter rim is kept outside it. A scene's own
    // clip wins: then only the tail takes the counter rim.
    const sceneClip = o.clip === undefined ? st.clip : o.clip;
    let plume: Clip | null | undefined;
    const plumeClip = (): Clip | null => {
      if (plume !== undefined) return plume;
      const k = this.plumeK(view, R), cu = p.tailCurl, sxT = 1 / Math.sqrt(cu);
      const pc = addP(R.tailBase, rotP(onTail(PLUME_CENTER, k, p), R.tailAngle));
      const q = st.project(x + face * pc[0] * s, y + pc[1] * s, o.depth ?? 1);
      plume = { x: q.x, y: q.y, r: (PLUME_R + PLUME_NAPE) * k * 0.5 * (sxT + cu) * s * q.s, feather: 4, outside: true };
      return plume;
    };
    const put = (a: Art | undefined, q: Pt, rot: number, o2: { sx?: number; sy?: number; tint?: Col; scale?: number; alpha?: number; rimColor?: Col; anchor?: readonly [number, number]; counter?: boolean | 'outer'; srcRim?: number; bend?: number; curl?: number; unlit?: Part; slice?: SpriteOpts['slice'] } = {}) => {
      if (!a) return;
      // (a part drawn again without its edge light goes over a solid figure only: twice in a fade, it would show as a box,
      // and a silhouette is all edge)
      const again = !!o2.unlit;
      if (again && sil) return;
      const al = (again ? smootherstep(.9, 1, o.alpha ?? 1) : o.alpha ?? 1) * (o2.alpha ?? 1);
      if (al <= 0.002) return;
      const X = x + face * q[0] * s, Y = y + q[1] * s;
      const geo = { rot: face * rot, sx: face * (o2.sx ?? 1) * s * (o2.scale ?? 1), sy: (o2.sy ?? 1) * s * (o2.scale ?? 1), anchor: o2.anchor, bend: o2.bend ? face * o2.bend : undefined, curl: o2.curl };
      st.sprite(a, X, Y, {
        ...base, ...geo,
        tint: o2.tint ?? tint, alpha: al, rim: again ? 0 : rimK * (a.rim ?? 0) * (sil ? 3 : 1), rimColor: o2.rimColor ?? (sil ? sil.rim : undefined) ?? o.rimColor,
        sourceRim: again ? 0 : o2.srcRim ?? a.rim ?? 0, crop: o2.unlit, slice: o2.slice,
        backRim: a === P2.tail ? 1 : a === P2.ear ? .9 : undefined,
      });
      if (again) return;
      const outer = o2.counter === 'outer'; // the tail: its rim is a silhouette edge, unclipped
      if (lt && kR > 0 && (a.rim ?? 0) > 0 && o2.counter !== false && (outer || !sceneClip)) {
        const clip = outer || o.screen ? o.clip : plumeClip();
        // the stage puts a sprite's rim on the edge facing its look's light: for this pass, the counter light's look
        const old = st.look;
        st.look = lt.look; st.project(0, 0); // project() re-reads the look's light
        try {
          st.sprite(a, X, Y, { depth: o.depth, screen: o.screen, clip, ...geo, haze: 0, flat: 0, add: 1, tint: BLACK, alpha: al, rim: (a.rim ?? 0) * kR * (1 - 0.85 * srcAt(X, Y)), rimWidth: rimC, rimColor: rimCol! });
        } finally { st.look = old; st.project(0, 0); }
      }
    };
    const g = this.spec.gear ?? {};
    // The arm, the shadow on the chest and the shadow on the tail use the
    // same outline. Each spine only needs solving once in a sample.
    const pointN = fingerOut(p.pointN), pointF = fingerOut(p.pointF);
    // The drawing behind a shared prop retains the closed palm,
    // finger tone and wrist angle. Only the prop itself waits.
    const held = split ? null : o.hold;
    // A prop in the hands is between them and their sleeves.
    const parted = !!held && !away && (front ? !o.holdRound?.[2] : !o.holdBetween);
    // Keep the illustration readable when the actor faces left.
    const placeHeld = (art: Art, slice?: SpriteOpts['slice']) =>
      put(art, o.holdAt ?? fromWrist(R.armN, GRIP), o.holdRot ?? 0, {
        scale: o.holdScale ?? 1, sx: face, anchor: o.holdAnchor, counter: false, slice,
      });
    const wrapN = palmWrap(o, true, pointN, p.touchN?.pad), wrapF = palmWrap(o, false, pointF, p.touchF?.pad);
    // On the way into profile an arm across the chest draws in to the far side of it. There the chest comes round over it,
    // and it is gone two thirds of the way. With its paw on something it stays, and the chest comes over it where it is.
    const shapes = R.past && this.turningShapes(R, p), kept = !!o.hold || (!!split && split.arm !== 'F');
    const farther: FarSide | 0 | undefined = shapes && {
      edge: y => edgeAt(shapes.flank, clamp(y, R.root[1] - 205 * R.sy, R.root[1] - 60 * R.sy)),
      k: kept ? 1 : lerp(1 - smootherstep(0, .48, past), 1, holds(heldBy(p, true))), out: lerp(3, -1, smootherstep(.4, .62, past)),
    };
    const nearLine = this.sleeveKnots(R, R.armN, rk, front), farLine = this.sleeveKnots(R, R.armF, rkF, front);
    const ink = (P2.upper && P2.fore) || away ? this.ink(p, view) : undefined;
    const spine = (A: ArmSolved) => A === R.armF ? farLine : nearLine;
    let pawSide: Art | undefined;
    // Keep the upper arm behind the face. A raised forearm can then come
    // forward over the cheek, driven by the very same elbow and wrist.
    const reach = R.armN.wrist[0] - R.armN.sh[0];
    const hanging = smootherstep(33, 80, R.armN.wrist[1] - R.armN.sh[1]) * smootherstep(-15, 12, reach);
    // The back shoulder can disappear behind the chest. As the elbow
    // wraps around a prop the forearm comes in front of the chest again.
    // Cutting that wrist away left the fingers floating on the glass.
    const wrap = p.reachN ? smootherstep(0, .72, p.reachNw ?? 1) : 0;
    const tuck = R.quarter * Math.max(hanging, smootherstep(6, 88, reach)) * (1 - wrap);
    // How much of the side view's drawing shows over the front one, and of that one.
    const { side: inSide, front: under } = turnShows(past);
    // (the ruff or the vest slides off an arm as the arm comes round)
    const clear = 90 * smootherstep(0, .22, past);
    // (from the front an arm folded over the other lies on it, from the side the one nearest us does)
    const first = 1 - smootherstep(0, .16, past);
    const fingers = (A: ArmSolved, paw: Art | null, tint?: Col, alpha = 1) => {
      if (!paw) return;
      const turns = past > 0 && A === R.armF;
      put(paw, A.wrist, A.aPaw, { tint, alpha: turns ? alpha * under : alpha, sy: A === R.armF ? farPalm(front, p, R.quarter) : 1 });
      // (the paw nearest us turns over with the arm)
      if (turns) put(pawSide, A.wrist, A.aPaw, { tint, alpha: alpha * inSide });
    };
    const rearLight = (a: ArmSolved) => {
      if (!away || g.suit || !sources) return;
      const [ex, ey] = a.elbow;
      const cr = o.screen ? 1 : Math.cos(st.cam.rot), sr = o.screen ? 0 : Math.sin(st.cam.rot);
      let dx = 0, dy = 0, tone = this.spec.fur.cream, weight = 0;
      for (const { S, w, ux, uy } of srcNear(x + face * ex * s, y + ey * s)) {
        if (!S.backlight) continue;
        const k = clamp(.35 * w * (S.rim ?? SOURCE.rim));
        if (!k || !((S.width ?? SOURCE.width) > 0)) continue;
        const d = Math.min(7, (S.width ?? SOURCE.width) / Math.max(1e-6, sp * s)) * k;
        dx += face * d * (ux * cr + uy * sr);
        dy += d * (uy * cr - ux * sr);
        tone = mixs(tone, S.color, .44 * k / (weight + k));
        weight += k;
      }
      if (weight) return { dx: fine(dx, 256), dy: fine(dy, 256), tone };
    };
    const paintArmFront = (c: C2, R: Rig, A: ArmSolved, K: Knot[], out: 1 | -1, part: number, grip: number, flatPaw: number, clear: number, gleam?: ReturnType<typeof rearLight>) => {
      const joint = paintSleeve(c, this.spec.fur, !!g.suit, A, K, front, out, part,
        (front || out > 0) && !g.suit && !g.vest && (back ? P2.back : P2.body) ? view : undefined, R.quarter, R, grip, flatPaw, away, gleam);
      if (!away && front && !g.suit && part !== 2 && P2.front && P2.body) revealChest(c, this.spec.fur, this.slim, !!g.vest, R.chest, A, K, joint, out, clear);
    };
    const sleeve = (A: ArmSolved, k: number, out: 1 | -1, part: 0 | 1 | 2) => {
      if (!ink || !P2.upper || !P2.fore) return null;
      // (painted from the pose on the grid, put where the arm itself is)
      const { p: q, R: I } = ink, near = A === R.armN, a = near ? I.armN : I.armF, K = near ? ink.near : ink.far;
      const th = Math.sqrt(armK(q, near ? 'N' : 'F')) * (front ? .98 : 1), v = I.past?.v ?? 0, slid = 90 * smootherstep(0, .22, v);
      const grip = fine(near ? wrapN : wrapF), flatPaw = clamp(Math.abs((near ? q.touchN : q.touchF)?.pad ?? 0));
      const span = (K: Knot[], A: ArmSolved) => {
        const xs = [K[0]!.x, A.sh[0], A.elbow[0], A.wrist[0]], ys = [K[0]!.y, A.sh[1], A.elbow[1], A.wrist[1]];
        const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), foot = Math.max(...ys);
        return { x: (left + right) / 2, y: (top + foot) / 2, size: Math.max(right - left, foot - top) };
      };
      const { x: u, y: w, size } = span(K, a), { x, y } = span(spine(A), A);
      const scale = Math.max(188, size + th * 58) / 208, gleam = rearLight(A);
      // (in profile the arm grows out of the flank, and the cream no longer cuts across it)
      const side = past && inSide > .002 ? st.redraw(208, 208, 104, 104, this.res, c => {
        c.scale(1 / scale, 1 / scale); c.translate(-u, -w);
        paintSleeve(c, this.spec.fur, !!g.suit, a, K, false, -out, part, out < 0 && !g.suit && !g.vest && P2.body ? 'side' : undefined, 0, I, grip, flatPaw);
      }, undefined, [this, 'side', out, part, th, ...a.sh, ...a.elbow, ...a.wrist, a.aPaw, v, I.hipRoll, I.sy, I.bow, grip, flatPaw], part === 2 ? 'visible' : true) : undefined;
      const arm = past && under <= .002 ? undefined : st.redraw(208, 208, 104, 104, this.res, c => {
        c.scale(1 / scale, 1 / scale); c.translate(-u, -w);
        paintArmFront(c, I, a, K, out, part, grip, flatPaw, slid, gleam);
        if (away && !g.suit) {
          c.save(); c.globalCompositeOperation = 'source-atop';
          c.fillStyle = rearShade(this.spec.fur); c.fill(headCast(q, I, this.headK));
          c.restore();
        }
      }, undefined, [this, front, out, part, th, ...a.sh, ...a.elbow, ...a.wrist, a.aPaw, a.hang, slid,
        I.quarter, ...I.root, I.lean, I.hipRoll, I.sy, I.bow, !!(front && !g.suit && P2.front), !!P2.body, back, away, grip, flatPaw, gleam?.dx, gleam?.dy, gleam?.tone,
        ...(away && !g.suit ? [...I.neck, I.headA, q.turn, q.yaw, q.nod] : [])], part === 2 ? 'visible' : true);
      return { arm, side, x, y, scale };
    };
    // A raised forearm crosses the face only after its wrist rises past
    // the chin. A prop can split the drawing at the same elbow instead.
    const ovF = away ? 0 : overChin(front, o, R.neck, R.armF), ovN = away ? 0 : overChin(front, o, R.neck, R.armN);
    const across = p.armF.across && !p.armN.across;
    const cut = (id: 'F' | 'N') => split?.from === 'elbow' && (!split.arm || split.arm === id);
    // Fill both cells before submitting either. Drawing the first sleeve
    // early would flush the page, uploading the whole pair twice.
    const far = sleeve(R.armF, rkF, -1, cut('F') || (!past && ovF >= 1) ? 1 : 0);
    const near = sleeve(R.armN, rk, 1, cut('N') || (!past && ovN >= 1) ? 1 : 0);
    const paintArm = (A: ArmSolved, k: number, tn: Col | undefined, paw: Art | null, out: 1 | -1, part: 0 | 1 | 2, alpha: number) => {
      const page = part === 2 ? sleeve(A, k, out, part) : A === R.armF ? far : near;
      // Seen from the back, a folded hand passes behind the returning sleeve.
      const tucked = away && !part;
      if (tucked) fingers(A, paw, tn, alpha);
      if (page) for (const [a, k] of [[page.arm, past ? under : 1], [page.side, inSide]] as const)
        put(a, [page.x, page.y], 0, { scale: page.scale, tint: tn, alpha: alpha * k, srcRim: g.suit ? .46 : 0 });
      if (part === 1) return;
      // Where the upper paw rests on the other sleeve, reuse its
      // cast on the chest. Leave fingers above their own wrist.
      if (page?.arm && front && !part && p.foldArms && A === R.armF && nearCast && !across) {
        const settle = first * smootherstep(.41, .8, foldWeight(p));
        const shade = g.suit ? ARM_CAST.gear : armCastTint(this.spec.fur).knee;
        if (settle) castOn(page.arm, [page.x, page.y], 0, page.scale, page.scale,
          nearCast.circles, mul(shade), nearCast.alpha * settle * .62, 2.53 * sp * s);
      }
      if (!tucked) fingers(A, paw, tn, alpha);
    };
    const tube = (A: ArmSolved, k: number, tn: Col | undefined, paw: Art | null, out: 1 | -1 = 1, part: 0 | 1 | 2 = 0, alpha = 1) => {
      if (split && (!split.arm || split.arm === (A === R.armN ? 'N' : 'F'))) {
        // A raised arm can have a second pass over the face. Queue its hand
        // only once, and leave it out of both passes behind the object.
        if (split.from === 'elbow') {
          if (part === 2) return;
          split.after.push(() => paintArm(A, k, tn, paw, out, 2, 1));
          return paintArm(A, k, tn, paw, out, 1, 1);
        }
        if (part !== 2) split.after.push(() => fingers(A, paw, tn));
        return paintArm(A, k, tn, null, out, part, alpha);
      }
      paintArm(A, k, tn, paw, out, part, alpha);
    };
    // The forearm casts a crisp crescent of the same drawing, a
    // shade darker, across the chest, coat and legs. Carry it from
    // the elbow to the fingers in one tapered path. The shoulder
    // grows out of the body, so the shadow starts inside the sleeve.
    // Skip silhouettes and scene clips (one clip per sprite). Fade
    // with flatness and opacity so the cast can't pop on a dissolve.
    const castRounds = (A: ArmSolved, far = 1) => {
      const K = spine(A), m = K.length - 1;
      const tucked = ahead * smootherstep(.55, .7, A.hang), fold = tucked * (1 - R.quarter);
      // Project each point once. The cast falls farther on the tail.
      const cs: { x: number; y: number; r: number }[] = [];
      const add = (u: number, v: number, r: number) => {
        if (farther && A === R.armN) u = drawnIn(farther, [u, v], r)[0];
        const q = P(x + face * u * s, y + v * s, d1);
        cs.push({ x: q.x, y: q.y, r: Math.max(.5, r * s * q.s) });
      };
      // Start a third of the way along the sleeve and keep
      // this link as its radius shrinks through a tuck.
      for (let i = 8; i <= m; i += 4) {
        const n = K[i]!, e = smootherstep(ARM_CAST.from[0] + .214 * tucked, ARM_CAST.from[1] + .11 * tucked, i / m);
        // The elbow is high above the knee. As the forearm rolls over
        // the belly the fingers are closer to it, shortening the cast.
        const over = fold * (1 - smootherstep(.42, .755, i / m));
        add(
          n.x + ((A === R.armF ? 1 : -1) * .176 * over * ahead + ARM_CAST.dx * (1 - ahead)) * e * n.r,
          n.y + (ARM_CAST.dy + .26 * over + .15 * fold * smootherstep(.46, .94, i / m)) * far * e * n.r,
          n.r * smootherstep(0, .114, e) * (1 - tucked * (1 - smootherstep(.34, .58, i / m)))
        );
      }
      const aP = A.aPaw;
      const dx = Math.cos(aP), dy = Math.sin(aP), rw = K[m]!.r;
      const u = A.wrist[0] + ARM_CAST.dx * (1 - ahead) * rw, v = A.wrist[1] + (ARM_CAST.dy + .112 * fold) * far * rw;
      // Close to the breast the knuckles and wrist cast one
      // rounded shadow, widening towards the hand.
      for (const [t, r] of ARM_CAST.paw) {
        const tail = fold * smootherstep(12, 26, t);
        add(u + dx * (t - 11 * tail) + (A === R.armF ? -1 : 1) * (16 * fold - 10 * tail), v + dy * (t - 11 * tail), r + (3.6 + .096 * t) * fold);
      }
      return cs;
    };
    let breast: Art | undefined, flankFur: Art | undefined;
    // The vertex shader crops to the window without changing a
    // bent tail's UVs. Use the same receiver for fur and costume.
    const castOn = (
      a: Art, at: Pt, rot: number, sx: number, sy: number,
      circles: ReturnType<typeof castRounds>, color: Col, alpha: number, inset = 0, bend = 0,
      skirt?: { x: number; y: number; r: number }, anchor?: readonly [number, number], slice?: SpriteOpts['slice'], curl?: number
    ) => {
      const X = x + face * at[0] * s, Y = y + at[1] * s;
      const draw = {
        ...base, rot: face * rot, sx: face * sx * s, sy: sy * s, bend: face * bend, curl, anchor, slice,
        tint: color, alpha, rim: 0, sourceRim: 0,
      };
      const shadowPath = inset
        ? circles.map(p => ({ x: p.x, y: p.y, r: Math.max(.5, p.r - inset) }))
        : circles;
      st.sprite(a, X, Y, { ...draw, shadowPath });
      if (skirt) st.sprite(a, X, Y, { ...draw, clip: skirt });
    };
    const contact = (A: ArmSolved) => {
      const shade = unflat * smootherstep(.6, 1, o.alpha ?? 1) * (A === R.armN ? 1 - smootherstep(0, .4, tuck) : 1);
      if (sceneClip || sil || shade <= .01) return;
      // A tucked elbow is higher above its own knee than the
      // wrist is above the belly. Its shadow widens down that flank.
      const fold = front ? smootherstep(.55, .7, A.hang) * (1 - R.quarter) : 0;
      const circles = castRounds(A);
      let skirt;
      if (fold > 0) {
        const K = spine(A), n = K[Math.round(.54 * (K.length - 1))]!;
        const side = A === R.armF ? -1 : 1;
        const q = P(x + face * (n.x - side * 1.97 * n.r) * s, y + (n.y + .29 * n.r) * s, d1);
        skirt = { x: q.x, y: q.y, r: Math.max(.5, fold * 2.68 * n.r * s * q.s) };
      }
      return { circles, skirt, alpha: shade * (o.alpha ?? 1) };
    };
    const nearCast = away ? undefined : contact(R.armN);
    const farCast = front && !away ? contact(R.armF) : undefined;
    // (each layer takes the arms' shadow before the next goes on: the shaded fur never shows through what covers it)
    const armCast = (a: Art | undefined, shadow: typeof nearCast, k = 1) => {
      if (!a || !shadow || k <= .01) return;
      const fur = a === P2.body || a === P2.back || a === breast || a === flankFur;
      castOn(a, R.root, R.hipRoll, 1, R.sy, shadow.circles, mul(fur ? armCastTint(this.spec.fur).chest : ARM_CAST.gear), shadow.alpha * k, 0, R.bow);
    };
    // The arms on what he holds: black, as dense as the thing itself, so glass takes less of it than paper and keeps its
    // clearness. (`from`: -3 is the paw alone, where the arm is behind it)
    const heldCast = (a: Art, casts: (typeof nearCast)[], from = 0, k = 1, slice?: SpriteOpts['slice']) => {
      const q = o.holdAt ?? fromWrist(R.armN, GRIP), size = o.holdScale ?? 1;
      for (const shadow of casts) if (shadow && k > .01)
        castOn(a, q, o.holdRot ?? 0, face * size, size, shadow.circles.slice(from), BLACK, .28 * shadow.alpha * k, 0, 0, undefined, o.holdAnchor, slice);
    };
    const armCastTail = (A: ArmSolved, rot: number, sx: number, sy: number) => {
      const kS = ahead * unflat * smootherstep(0.6, 1, o.alpha ?? 1), a = P2.tail;
      if (!a || sceneClip || sil || kS <= 0.01) return;
      castOn(a, R.tailBase, rot, sx, sy, castRounds(A, ARM_CAST.tail),
        // (as deep as on a knee: the arm and the tail are one colour, and it is what sets them apart)
        mul(armCastTint(this.spec.fur).knee), kS * (o.alpha ?? 1), 0, p.tailBend, undefined, undefined, undefined, tipOf(p));
    };
    // 0 the contact shadow, under it all (profile and front, on the ground or a seat)
    // (and none for a bake whose body was dropped: a second pass that draws only an arm over a prop)
    const kC = lt && !o.noLegs && P2.body && P2.thigh ? CHAR_LIGHT.contact * (lo!.contact ?? 1) * unflat * (o.alpha ?? 1) : 0;
    if (kC > 0.002) {
      // off the ground (a hop, a stride's lift) it shrinks and fades
      const air = clamp(1 - Math.max(0, -p.dy) / 90 - Math.max(0, p.lift - 16) / 70), w = 0.7 + 0.3 * air, cx = x + face * (p.dx + lerp(4, -18, ahead) * this.slim) * s;
      const slope = (p.grade ?? 0) * face;
      const co = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip, rot: Math.atan(slope) };
      if (air > 0.01) {
        const ground = y + (p.seat ? 0 : back ? 13 * R.sy + R.root[1] : (1 - ahead) * SIT_BASE * sitting(p)) * s;
        if (!p.treads) st.contact(cx - face * 6 * s, ground + (cx - face * 6 * s - x) * slope + 3 * s, lerp(250, 290, ahead) * s * this.slim * w, 30 * s * w, { ...co, alpha: 0.6 * kC * air });
        if (!p.treads) st.contact(cx + face * 8 * s, ground + (cx + face * 8 * s - x) * slope + 2 * s, lerp(160, 200, ahead) * s * this.slim * w, 13 * s * w, { ...co, alpha: 0.75 * kC * air });
        // and its core: tight and dark under the soles and the haunch (its upper edge the figure's own base, its lower
        // edge soft), darker than the look's shadow so it still reads on a dark floor
        const sh = lin(st.look.shadow), core: RGB = [sh[0] * CONTACT_CORE.dark, sh[1] * CONTACT_CORE.dark, sh[2] * CONTACT_CORE.dark];
        // A lifted haunch no longer casts one continuous dark line.
        // Keep a separate tight shadow at each planted footprint.
        const planted = p.seat ? 0 : ahead * clamp(this.spec.stanceTurn ?? 0);
        const separate = back ? 0 : p.treads ? 1 : Math.max(smoothstep(16, 27, p.lift), p.gait ?? 0,
          p.frontSoles ? ahead * (p.frontSolesWeight ?? 1) : planted);
        if (separate < 1) st.disc(x + face * (p.dx - 2 * (1 - ahead) * this.slim) * s, ground + (1.5 + face * p.dx * slope) * s, lerp(98, 118, ahead) * s * this.slim * w, core, { ...co, ry: CONTACT_CORE.ry * s * w, feather: CONTACT_CORE.feather * s, alpha: CONTACT_CORE.alpha * kC * air * (1 - separate) });
        if (separate > 0) for (const L of [R.legF, R.legN]) {
          // A rolling foot leaves the heel first. Keep its shadow
          // on the floor, narrowing towards the last toe in contact.
          const [u,v] = L.sole, grade = p.grade ?? 0;
          const floor = p.treads?.[Number(L === R.legF)] ?? 0;
          const heel = floor + grade * u - v;
          const toe = (1 - ahead) * GAIT.toe * Math.cos(L.footA);
          const rise = (1 - ahead) * Math.max(0, GAIT.toe * Math.sin(L.footA) - grade * toe);
          const amount = separate * kC * smootherstep(14, 0, heel - rise);
          if (amount <= .002) continue;
          const roll = smoothstep(0, 14, rise);
          const at = u + (1 - ahead) * lerp(25, .92 * toe, roll);
          st.disc(x + face * at * s, y + (floor + 1 + grade * at) * s, lerp(41 - 24 * roll, 43, ahead) * s, core,
            { ...co, ry: 5.4 * s, feather: 4 * s, alpha: amount });
        }
      }
    }
    // The tail, behind the figure except in the walking-away view: it sways about its root and flexes along its length (the pose's tailBend)
    const curl = p.tailCurl, tk = this.plumeK(view, R);
    // (and behind it, in profile, the back of the neck: NAPE. How far the tail's edge has left the nape: its turn
    // against the body's lean at the nape's height, and what a tighter curl narrows it by. The round goes with a
    // fading figure too, all of it from 0.6 of its alpha down, where it would show through the head)
    if (!back && ahead < 1 && P2.body && P2.ear) {
      const gap = Math.max(0, R.lean - R.tailAngle - .35 * (p.tailBend ?? 0)) * NAPE.h + NAPE.edge * Math.max(0, 1 - 1 / Math.sqrt(curl));
      const kN = (1 - ahead) * (1 - smootherstep(NAPE.open[0], NAPE.open[1], gap)) * smootherstep(0.6, 1, o.alpha ?? 1);
      if (kN > 0.02) put(P2.upper, addP(R.chest.root, rotP([NAPE.at[0] * this.slim, NAPE.at[1] * R.sy], R.chest.lean)), 0, { scale: (NAPE.r * kN) / 16, counter: false });
    }
    const drawTail = () => put(P2.tail, R.tailBase, R.tailAngle, { sx: tk / Math.sqrt(curl), sy: tk * curl, rimColor: sil?.tailRim, counter: 'outer', srcRim: 0, bend: p.tailBend, curl: tipOf(p) }); // The body hides local lights. A backlight sees the plume.
    if (!away) drawTail();
    if (!away && front) for (const A of [R.armF, R.armN]) armCastTail(A, R.tailAngle, tk / Math.sqrt(curl), tk * curl);
    const ex = exprOf(p);
    const pawInk = (arm: ArmSolved, finger: number, curl = 0, pad = 0, hold = 0, near = arm === R.armN) => {
      // A suit's sleeve ends across the hand, turned a third of the way
      // to the forearm. Pressed flat, a hand leaves its wrist at 45°.
      const flip = near ? 1 : farSide(front, p), even = near ? 0 : farEven(front, p), first = arm === R.armN;
      const mouth = g.suit ? .4 * flip * Math.sin(arm.a2 - arm.aPaw) - .51 * clamp(pad, -1, 1) : undefined;
      const apart = split ? split.from === 'wrist' && split.arm !== (first ? 'F' : 'N') : parted && (first || o.holdBoth);
      const cuff = !g.suit || !apart ? 0 : split ? 1 : smootherstep(0, 1, o.holdWeight ?? 1);
      const turn = pad ? padTurn(arm, (first ? p.touchN : p.touchF)?.pad) : 0;
      const radius = pad ? wristRadius(first ? rk : rkF, front && !(near && !first)) : 18;
      const how = [fine(finger), fine(curl), fine(pad), fine(hold), fine(turn), fine(radius), mouth === undefined ? mouth : fine(mouth), fine(cuff), fine(even)] as const;
      return { how, baked: !pad && !hold && mouth === undefined && !even, ink: (c: C2) => paintPaw(c, this.spec.fur, ...how) };
    };
    const hand = (arm: ArmSolved, finger: number, curl = 0, pad = 0, hold = 0, near = arm === R.armN) => {
      if (!P2.paw) return P2.pawPoint;
      const { how, baked, ink } = pawInk(arm, finger, curl, pad, hold, near);
      if (baked) {
        if (!how[0] && !how[1]) return P2.paw;
        if (how[0] === 1) return P2.pawPoint;
      }
      const [w, h, y] = pad ? [92, 88, 44] : [84, 48, 24];
      return st.redraw(w!, h!, 24, y!, this.res, ink, 0, [this, ...how], 'visible');
    };
    if (past) pawSide = hand(R.armF, pointF, p.armF.curl, p.touchF?.pad, wrapF, true);
    const pawN = hand(R.armN, pointN, p.armN.curl, p.touchN?.pad, wrapN);
    const padF = farPad(p, front);
    const pawF = hand(R.armF, pointF, p.armF.curl, padF, wrapF);
    // Reflections ride the iris. They are painted inside its clip and the socket, so both the glance and the closing
    // lid carry them out of sight.
    const catchlight = !sources ? undefined : (G: FaceGeo): EyeLight => G.eyes.map(e => {
      const q = R.onHead([e.x, e.y]), cr = Math.cos(st.cam.rot), sr = Math.sin(st.cam.rot);
      return srcNear(x + face * q[0] * s, y + q[1] * s).map(({ w, ux, uy, S }) => {
        const wx = o.screen ? ux : ux * cr + uy * sr, wy = o.screen ? uy : -ux * sr + uy * cr, k = fine(w, 256);
        return [fine(Math.atan2(wy, face * wx) - R.headA, 512), css(S.color, clamp(.58 * k)), css(S.color, clamp(.24 * k)), css(S.color, 0)];
      });
    });
    if (shapes && farther) {
      // From three quarters into profile. The arm and the leg on the side he turns to go behind him: they are there
      // from the start, and what still shows of them in front of the body goes round with the chest or is swept over.
      const stride = clamp(p.gait ?? 0), art = this.turningSheet(st, R, shapes!, stride, !!o.noLegs);
      const over = 1 - smootherstep(.12, .62, past), shade = mul(FAR_TINT.map(k => lerp(1, k, past)) as RGB), sweeps = past < SWEPT;
      const side = inSide;
      // (once swept, a copy in front of him gives way to the same part behind him)
      const swept = 1 - smootherstep(.46, SWEPT, past);
      const slung = (alpha: number) => put(P2.backpack, lerpP(R.chest.root, R.root, past), lerp(R.chest.lean, R.hipRoll, past),
        { sx: lerp(this.slim * R.quarter, 1, past), sy: R.sy, bend: past * R.bow, counter: false, alpha });
      const part = (name: string, m: { x: number; y: number }, alpha = 1, mix = 1, tint?: Col) => {
        put(art[name], [m.x, m.y], 0, { alpha: alpha * under, tint, srcRim: g.suit ? .28 : undefined });
        if (mix) put(art[name.replace(/(N|F)$/, 'Side$1')], [m.x, m.y], 0, { alpha: alpha * side * mix, tint, srcRim: g.suit ? .28 : undefined });
      };
      // (the arms' shadow on a leg, on its front drawing while that still shows)
      const shaded = (name: string, m: { x: number; y: number }, alpha: number) => {
        for (const cast of [farCast, nearCast]) if (cast && art[name]) castOn(art[name]!, [m.x, m.y], 0, 1, 1, cast.circles,
          mul(g.suit ? ARM_CAST.gear : armCastTint(this.spec.fur).knee), cast.alpha * alpha * (cast === nearCast ? over : 1));
      };
      const show = ahead * Math.max(smoothstep(17, 29, p.lift), p.frontSoles ? (p.frontSolesWeight ?? 1) : 0);
      const shin = (L: Rig['legN'], hip: Pt, far: boolean) => {
        if (show) {
          const end = addP(L.heel, rotP([0, -15], L.footA)), dx = end[0] - L.hip[0], dy = end[1] - L.hip[1];
          put(P2.ankle, end, -Math.atan2(dx, dy), { sx: (far ? 1 : -1) * 1.11 * show, sy: Math.hypot(dx, dy) / 68, counter: false });
        }
        if (stride) {
          const end = addP(L.heel, rotP([0, -15 * ahead], L.footA)), dx = end[0] - hip[0], dy = end[1] - hip[1];
          put(P2.ankle, end, -Math.atan2(dx, dy), { tint: far ? shade : undefined, sx: .95 * stride * past, sy: Math.hypot(dx, dy) / 70 });
        }
      };
      // An arm can be drawn in several passes. What a desk or a prop splits off follows once.
      const queued = new Set<ArmSolved>();
      const arm = (far: boolean, alpha: number, section: 0 | 2 = 0) => {
        const A = far ? R.armN : R.armF, k = far ? rk : rkF, tn = far ? shade : undefined, out = far ? 1 : -1;
        const paw = held && !o.holdRound && (far || o.holdBoth) ? null : far ? pawN : pawF;
        if (alpha <= .002) return;
        if (!split || !queued.has(A)) { queued.add(A); return tube(A, k, tn, paw ?? null, out, section, alpha); }
        if (!split.arm || split.arm === (far ? 'N' : 'F')) { if (section !== 2) paintArm(A, k, tn, null, out, split.from === 'elbow' ? 1 : 0, alpha); }
        else paintArm(A, k, tn, paw ?? null, out, section, alpha);
      };
      const crossing = (section: 0 | 1 | 2) => {
        const at = R.armN, th = Math.sqrt(rk), [a, b, w] = armRadii(rk, at.hang, front);
        const A: ArmSolved = { ...at, sh: drawnIn(farther, at.sh, a), elbow: drawnIn(farther, at.elbow, b), wrist: drawnIn(farther, at.wrist, w) };
        const K = nearLine.map(n => ({ ...n, x: drawnIn(farther, [n.x, n.y], n.r)[0] }));
        const pts = [[K[0]!.x, K[0]!.y], A.sh, A.elbow, A.wrist, fromWrist(A, 44)] as Pt[], xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
        const scale = Math.max(188, Math.max(...xs) - Math.min(...xs) + th * 58, Math.max(...ys) - Math.min(...ys) + th * 58) / 208;
        const grip = wrapN, flatPaw = clamp(Math.abs(p.touchN?.pad ?? 0));
        const paw = section === 1 || kept || !P2.paw ? undefined : pawInk(at, pointN, p.armN.curl, p.touchN?.pad, grip);
        // The body's own edge comes over it from its near side, once it lies there.
        const inner = K.map((n): Pt => [n.x - n.r, n.y]);
        for (const l of [14, 28, 44]) { const [u, v] = fromWrist(A, l); inner.push([u - 16, v]); }
        const from = (before(inner, shapes.flank) - 6) * (1 - smootherstep(.16, .62, past));
        const page = st.redraw(208, 208, 104, 104, this.res, c => {
          c.scale(1 / scale, 1 / scale); c.translate(-x, -y);
          paintArmFront(c, R, A, K, 1, section, grip, flatPaw, clear);
          if (paw) {
            // (inside its own outline, or the edge of a suit's cuff would run on over the sleeve)
            const mouth = paw.how[6];
            c.save(); c.translate(...A.wrist); c.rotate(A.aPaw);
            if (mouth !== undefined) { c.clip(pawShape(paw.how)); c.clip(outside(cuffEdge(mouth)), 'evenodd'); }
            paw.ink(c); c.restore();
          }
          c.translate(from, 0); c.globalCompositeOperation = 'destination-out'; c.fill(polyPath(shapes.flank));
        }, undefined, [this, 'crossing', section, grip, flatPaw, ...K.flatMap(n => [n.x, n.y, n.r]), ...A.wrist, A.aPaw, A.hang,
          ...(paw?.how ?? []), from, ...R.root, R.hipRoll, R.sy, R.bow, R.quarter, past], 'visible');
        return (alpha = 1) => { if (alpha > .002) put(page, [x, y], 0, { scale, tint: shade, alpha, srcRim: g.suit ? .46 : 0 }); };
      };
      const load = (alpha: number, both: boolean) => {
        if (!held || alpha <= .002) return;
        put(held, o.holdAt ?? fromWrist(R.armN, GRIP), o.holdRot ?? 0, { scale: o.holdScale ?? 1, sx: face, anchor: o.holdAnchor, counter: false, alpha });
        heldCast(held, both ? [farCast, nearCast] : [nearCast], -3, alpha);
        if (both) fingers(R.armF, pawF, undefined, alpha);
        fingers(R.armN, pawN, both ? undefined : shade, alpha);
      };
      // What he carries goes round with him, from in front of him to between his chest and the far arm. The near arm comes
      // over it first, while they hardly meet, and then the chest, each from the side it is on and as far as it lies there.
      const carried = held && o.holdRound ? (() => {
        const q = o.holdAt ?? fromWrist(R.armN, GRIP), size = o.holdScale ?? 1, w = held.w * size, ax = o.holdAnchor?.[0] ?? held.ax, [, , over] = o.holdRound;
        const near = q[0] - (face > 0 ? ax : 1 - ax) * w, left = -ax * held.w, tall = held.h * size, top = q[1] - (o.holdAnchor?.[1] ?? held.ay) * tall;
        const reach = (x: number) => clamp(x + 6 - near, 0, w);
        const armTo = reach(Math.max(...farLine.map(n => n.x + n.r), ...[26, 44].map(l => fromWrist(R.armF, l)[0] + 14)));
        const chestTo = reach(Math.max(...[0, .25, .5, .75, 1].map(k => edgeAt(shapes.flank, clamp(top + k * tall, R.root[1] - 205 * R.sy, R.root[1] - 4)))));
        const from = (to: number, k: number): SpriteOpts['slice'] => {
          const u = (to * k) / size;
          return !u ? undefined : face > 0 ? { from: left + u, to: left + held.w } : { from: left, to: left + held.w - u };
        };
        const arms = over ? 1 : smootherstep(.12, .5, past), chest = smootherstep(.5, .96, past), far = 1 - smootherstep(.4, .8, past);
        return {
          under: () => { if (chest) { placeHeld(held); heldCast(held, [farCast]); } },
          onChest: () => { if (arms) { placeHeld(held, from(chestTo, chest)); heldCast(held, [farCast], 0, arms, from(chestTo, chest)); } },
          onArm: () => {
            const slice = from(armTo, arms);
            if (!over) {
              placeHeld(held, slice);
              heldCast(held, [farCast], -3, 1, slice);
              heldCast(held, [nearCast], -3, far, slice);
            } else if (far) tube(R.armN, rk, undefined, null, 1, 0, far);
            fingers(R.armN, pawN, undefined, far);
            fingers(R.armF, pawF);
          },
        };
      })() : undefined;
      // behind him
      if (g.backpack) slung(1);
      if (!o.noLegs) {
        shin(R.legN, shapes.legN.hip, true);
        part('footN', shapes.legN.foot, 1, 1, shade);
        part('thighN', shapes.legN.thigh, 1, 1, shade);
        shaded('thighN', shapes.legN.thigh, 1 - side);
      }
      arm(true, 1);
      if (!o.holdBoth) load(1, false);
      carried?.under();
      // the body and what it wears
      if (!g.suit) { breast = art.front; flankFur = art.side; }
      // (one shadow for the two drawings of the body, or it comes out twice as dark)
      for (const layer of [[[art.front, under, 1 - side], [art.side, side, side]], [[art.vest, 1, 1]], [[art.straps, 1, 1]]] as [Art | undefined, number, number][][]) {
        for (const [a, alpha] of layer) put(a, R.root, R.hipRoll, { sy: R.sy, bend: R.bow, counter: false, alpha });
        for (const [cast, k] of [[farCast, 1], [nearCast, over]] as const) for (const [a, , w] of layer) armCast(a, cast, w * k);
      }
      if (g.backpack) put(art.pack, lerpP(R.chest.root, R.root, past), lerp(R.chest.lean, R.hipRoll, past), { sy: R.sy, bend: past * R.bow, counter: false });
      if (!o.noLegs) {
        const passing = g.suit ? 0 : R.quarter * (1 - .8 * stride);
        if (sweeps) {
          const lies = swept * (1 - smoothstep(.85, 1, passing));
          part('thighOverN', shapes.legN.over, lies, 0, shade);
          shaded('thighOverN', shapes.legN.over, lies);
          part('footOverN', shapes.legN.foot, swept, 0, shade);
        }
        shin(R.legF, shapes.legF.hip, false);
        part('footF', shapes.legF.foot);
        part('thighF', shapes.legF.thigh);
        shaded('thighF', shapes.legF.thigh, 1 - side);
        // (from the front the foot lies over the haunch, in profile it comes out from under it)
        if (sweeps) part('footOverF', shapes.legF.foot, swept * (1 - side), 0);
      }
      const across = sweeps ? crossing(kept && split?.from === 'elbow' ? 1 : 0) : undefined;
      // (what is left of it by then is a unit wide, and the arm behind him where he holds it out)
      across?.(1 - smootherstep(.54, SWEPT, past));
      if (!o.holdBoth) load(over, false);
      carried?.onChest();
      arm(false, 1);
      across?.(first);
      if (carried) carried.onArm();
      else if (o.holdBoth) load(1, true);
      // (all but solid at once, or the arm just laid over it would show through)
      else load(1 - (1 - first) ** 5, false);
      this.drawHead(st, put, R, p, ex, view, s, catchlight);
      const raised = R.armN.wrist[1] < R.neck[1] - 10 && R.armN.wrist[0] < R.neck[0] ? side : 0;
      if (!sweeps || kept) arm(true, ovN * over, 2);
      else if (ovN) crossing(2)(ovN * over);
      arm(true, raised);
      const forward = smootherstep(.25, .8, past);
      arm(false, ovF, 2);
      arm(false, forward);
      // (whole at once, as it lies under his chin, or the arm would show through it)
      if (carried) { if (forward > 0) carried.onArm(); }
      else if (o.holdBoth) load(1 - (1 - forward) ** 5, true);
      return;
    }
    if (front) {
      // End views share the step and the reach. A turn away takes
      // the hands behind the body and brings the plume to the front.
      const turn = fine(R.quarter), stride = fine(clamp(p.gait ?? 0));
      const page = this.turnSheet(st, turn, stride, !!o.noLegs,
        away && ink ? { rig: ink.R, sleeve: near && !cut('N') ? ink.near : undefined, reach: armK(ink.p, 'N'), pose: ink.p } : undefined);
      if (!away && !g.suit && P2.front) breast = page?.chest ?? (turn === 1 ? P2.quarter : P2.front);
      const torso = away ? page?.rear ?? P2.suitBack ?? P2.back : page?.suit ?? P2.suitFront ?? breast;
      const vest = away ? undefined : page?.vest ?? P2.vestFront, straps = away ? undefined : page?.straps ?? P2.straps;
      if (!away && g.backpack && R.quarter) put(P2.backpack, R.chest.root, R.chest.lean, { sx: this.slim * R.quarter, sy: R.sy, counter: false });
      // A long step towards the lens or rising high on the toes
      // uncovers the tapered shin between the haunch and the heel.
      const show = Math.max(smoothstep(17, 29, p.lift), p.frontSoles ? (p.frontSolesWeight ?? 1) : 0);
      if (show && P2.thighFront && !o.noLegs) for (const L of [R.legF, R.legN]) {
        const end = addP(L.heel, rotP([0, -15], L.footA));
        const dx = end[0] - L.hip[0], dy = end[1] - L.hip[1];
        put(P2.ankle, end, -Math.atan2(dx, dy), {
          sx: (L === R.legF ? -1 : 1) * 1.11 * show, sy: Math.hypot(dx, dy) / 68, counter: false,
        });
      }
      const arms = () => {
        // A far arm marked across reaches in front of the resting one.
        // Keep that order throughout the gesture, including below the
        // chin where the forearm no longer needs an extra pass.
        const both = (n: Art | null, f: Art | null) => {
          if (across) tube(R.armN, rk, undefined, n, 1, ovN >= 1 ? 1 : 0);
          tube(R.armF, rkF, undefined, f, -1, ovF >= 1 ? 1 : 0);
          if (!across) tube(R.armN, rk, undefined, n, 1, ovN >= 1 ? 1 : 0);
        };
        if (away && held) placeHeld(held);
        if (away || !held) return both(pawN, pawF);
        // What he holds is in front of his arms, and his paws come round its edges. Where a paw belongs well inside them,
        // the whole arm lies over it.
        const [round, meet, over] = o.holdRound ?? [1, 0, false], pair = !!o.holdBoth;
        if (!over) both(null, pair ? null : pawF);
        // On the way there, what the paws have passed of it is behind them. The slice still in front of them narrows to a
        // line between them. Cut the load, never an arm: drawn twice, it shows through itself in a fade.
        const left = -(o.holdAnchor?.[0] ?? held.ax) * held.w;
        const slice = round < 1 ? { from: lerp(left, meet, round), to: lerp(left + held.w, meet, round) } : undefined;
        placeHeld(held, slice && { ...slice, rest: true });
        heldCast(held, pair ? [farCast, nearCast] : [nearCast], over ? 0 : -3, smootherstep(0, .8, round));
        if (over) both(pawN, pawF);
        else {
          if (pair) fingers(R.armF, pawF);
          fingers(R.armN, pawN);
        }
        if (slice) placeHeld(held, slice);
      };
      if (away) arms();
      const haunch = (L: typeof R.legN, thigh: Art | undefined, alpha = 1) => {
        if (!thigh || !alpha) return;
        const other = L === R.legF, { pivot, sx, sy } = this.frontHaunch(L, other, R.quarter, p);
        put(thigh, pivot, L.footA, { sx, sy, alpha, srcRim: g.suit ? .28 : undefined });
        for (const shade of [farCast, nearCast]) {
          if (!shade) continue;
          const skirt = other === (shade === farCast) ? shade.skirt : undefined;
          castOn(thigh, pivot, L.footA, sx, sy, shade.circles, mul(g.suit ? ARM_CAST.gear : armCastTint(this.spec.fur).knee), shade.alpha * alpha, 0, 0, skirt);
        }
      };
      const passing = away || g.suit || o.noLegs ? 0 : turn * (1 - .8 * stride);
      if (P2.thighFront) haunch(R.legN, P2.thighFar, smoothstep(.2, .5, passing));
      for (const a of [torso, vest, straps]) {
        put(a, R.root, R.hipRoll, { sy: R.sy, bend: R.bow, counter: false });
        armCast(a, farCast);
        armCast(a, nearCast);
      }
      if (!o.noLegs) {
        const stock = g.suit ? P2.suitThighFront ?? P2.thighFront : P2.thighFront;
        const otherFoot = page?.far ?? P2.footFront, feet = page?.near ?? P2.footFront;
        haunch(R.legF, page?.inner ?? stock);
        haunch(R.legN, page?.outer ?? stock, 1 - smoothstep(.85, 1, passing));
        put(otherFoot, R.legF.heel, R.legF.footA, { sx: toeX(true,turn), sy: 1 + .15 * turn });
        put(feet, R.legN.heel, R.legN.footA, { sx: toeX(false,turn), sy: 1 + .11 * turn });
      }
      if (!away) arms();
      this.drawHead(st, put, R, p, ex, view, s, catchlight);
      if (away) drawTail();
      if (across && ovN > 0) tube(R.armN, rk, undefined, pawN, 1, 2, ovN);
      if (ovF > 0) tube(R.armF, rkF, undefined, pawF, -1, 2, ovF);
      if (!across && ovN > 0) tube(R.armN, rk, undefined, pawN, 1, 2, ovN);
      return;
    }
    // In a stride the haunch rolls over the planted foot. The ankle spans
    // what opens up between them, so its sole stays on the same ground mark.
    const gait = clamp(p.gait ?? 0);
    const leg = (L: typeof R.legN, near: boolean) => {
      const tint = near ? undefined : mul(FAR_TINT);
      const { hip, th, sx, sy } = this.sideHaunch(L, near, R.hipRoll, gait, p);
      const dx = L.heel[0] - hip[0], dy = L.heel[1] - hip[1];
      if (gait > 0 && P2.thigh) put(P2.ankle, L.heel, -Math.atan2(dx, dy), {
        tint, sx: .95 * gait, sy: Math.hypot(dx, dy) / 70,
      });
      // The sole is level even though the far hip sits higher. Rotate
      // the drawing about the plant, allowing for the curve under the pad.
      put(P2.foot, addP(L.sole, rotP([0, -18.45], L.footA)), L.footA, { tint });
      put(g.suit ? P2.suitThigh : P2.thigh, hip, th, {
        tint, sx, sy,
      });
    };
    const farUp = !back && R.armF.wrist[1] < R.neck[1] - 10 && R.armF.wrist[0] < R.neck[0]; // a far paw raised behind the crown (cheer)
    const farArm = () => tube(R.armF, rkF, mul(FAR_TINT), parted && o.holdBoth ? null : pawF, -1);
    if (!back) {
      if (!o.noLegs) leg(R.legF, false);
      if (!farUp) farArm();
    } else farArm();
    if (held && o.holdBetween) { placeHeld(held); heldCast(held, [nearCast]); }
    // 3 the body (and what it wears)
    // (no counter rim on the body: its back edge lies over the tail, where a back light can't reach)
    const torso = (back ? P2.suitBack : P2.suit) ?? (back ? P2.back : P2.body);
    const vest = back ? P2.vestBack : P2.vest;
    for (const a of [torso, vest, g.backpack && !back ? P2.backpack : undefined]) {
      put(a, R.root, R.hipRoll, { sy: R.sy, bend: R.bow, counter: false });
      armCast(a, nearCast);
    }
    // 4 near leg
    if (!o.noLegs) {
      if (!back) leg(R.legN, true);
      else if (P2.back || P2.suitBack) put(P2.lap, R.lap, 0, { sx: this.slim, counter: false });
    }
    // 5 the head: profile or turned, eyes, lids, mouth, ears, gear
    this.drawHead(st, put, R, p, ex, view, s, catchlight);
    // a far paw raised up behind the crown (cheer) shows over the back of the head
    if (farUp) farArm();
    // 6 the near arm (in front of the body) and what it holds
    if (parted) {
      tube(R.armN, rk, undefined, null);
      placeHeld(held);
      heldCast(held, [nearCast], -3);
      if (o.holdBoth) fingers(R.armF, pawF, mul(FAR_TINT));
      put(pawN, R.armN.wrist, R.armN.aPaw);
    } else tube(R.armN, rk, undefined, pawN);
  }

  // Both the drawing and the rehearsal guides use the actual bend of
  // the ear. A hard hat shortens it and softens its droop.
  private earPose(G: ReturnType<typeof faceAt>, p: SqPose, ex: Expr, j: number) {
    const e = G.ears[j]!, sd = j === 0 ? -1 : 1;
    const g = this.spec.gear, hat = g?.hat || g?.cap;
    const up = p.ears + ex.ears, droop = ex.droop * (hat ? 0.4 : 1);
    const far = j * smootherstep(0, 42, G.yaw), k = 1 - .08 * far;
    const angle = e.rot + sd * .16 * up * (1 - G.ps) - .18 * up * G.ps
      + (j === 0 ? .25 * p.earTwitch : 0) + droop * (.6 * G.ps - sd * .45 * (1 - G.ps));
    return {
      base: [e.x, e.y] as Pt, angle,
      sy: (1 + .1 * up) * this.headK * (hat ? .74 : 1 - .083 * G.ps) * k * (hat ? 1 - .22 * far : 1) * (1 - .22 * droop),
      sx: -sd * this.headK * e.sx * k * (.977 + .111 * G.ps - .115 * far),
    };
  }

  /** The lock on the crown. A hat or a cap leaves no room for a long one. */
  private get crown(): Crown { return !this.spec.tuft || (this.spec.gear?.hat || this.spec.gear?.cap ? false : 'long'); }
  /** The head showing at the pose's turn, with its face and headgear projected together. */
  private drawHead(st: Stage, put: PutFn, R: Rig, p: SqPose, ex: Expr, view: SqView, scale: number, catchlight?: (G: FaceGeo) => EyeLight) {
    // (a bake whose head parts were dropped, a scene's arm-only second pass, draws no head)
    if (!this.parts.ear) return;
    const G = faceAt(p, view), hk = this.headK;
    const cell = st.pixelSpan ? st.pixelSpan / Math.max(.01, Math.abs(scale * hk)) : 0;
    const P2 = this.parts, g = this.spec.gear ?? {};
    for (const j of [1, 0]) {
      const { base, angle, sx, sy } = this.earPose(G, p, ex, j), rot = R.headA + angle, root = R.onHead(base);
      // On a turn the far ear drops back into shade, behind the skull.
      const shade = j * .5 * smootherstep(18, 80, G.yaw) * (1 - smootherstep(0, .4, G.away ?? 0));
      const tint = shade ? FAR_TINT.map(k => lerp(1, k, shade)) as RGB : undefined;
      put(P2.ear, root, rot, { sy, sx, srcRim: 0, tint });
      const [open, edge] = cupOf(G, !!j), [u, v] = CUP.foot;
      if (P2.earCup && open > .01) {
        // Lit from the front (01), it falls into its own shade as the head turns (02), the far one more.
        const deep = smootherstep(12, 56, G.yaw), dim = (j ? [.6, .46, .44] : [.84, .7, .66]).map((k, i) => lerp(1, k, deep) * (tint?.[i] ?? 1)) as RGB;
        put(P2.earCup, addP(root, rotP([(u + edge * (1 - open)) * sx, v * sy], rot)), rot + Math.sign(sx) * CUP.lean, { sy, sx: sx * open, srcRim: 0, tint: dim });
      }
    }
    const f = this.spec.fur;
    // Use the same raster and lighting at every angle. A separate eye layer on
    // a held head leaves a visible seam the moment the turn starts or ends.
    // (nothing in it moves further than the head turns, so its grid can be wider than an arm's)
    const at = (v = 0) => fine(v, 4096), look = { ...ex };
    const q: SqPose = { ...p, turn: at(p.turn), yaw: at(p.yaw), nod: at(p.nod), eye: at(p.eye), mouth: at(p.mouth) };
    const F = faceAt(q, view), lights = catchlight?.(F);
    for (const key of EXPR_KEYS) look[key] = at(ex[key]);
    const face = st.redraw(292, 244, 140, 222, this.faceRes, c => {
      paintFace(c, f, F, q, look, this.crown, this.spec.creamCheeks, g.glasses, lights, cell);
    }, .45, [this, cell, F.yaw, F.drop, F.away, q.eye, q.mouth, ...EXPR_KEYS.map(key => look[key]), ...(lights?.flat(2) ?? [])], 'visible');
    put(face, R.neck, R.headA, { scale: hk });
    // The light along the head's edge is for the fur. As a turn brings the far eye up to that edge its white took the
    // light's colour and looked sore. The same drawing goes over the eye once more there, without the light.
    const far = eyeSpots(F, eyeWidth(q, look))[1]!, k = far.vis * smootherstep(24, 40, F.yaw);
    if (k > .002) put(face, R.neck, R.headA, { scale: hk, alpha: k, unlit: eyeBox(face, far) });
    if (g.hat || g.cap) {
      const hat = st.redraw(314, 152, 140, 248, this.res, c => g.hat ? paintHatT(c, F) : paintCapT(c, F), 0.4, [this, F.yaw, F.away, g.hat], 'visible');
      put(hat, R.neck, R.headA, { scale: hk });
    }
  }
}
type Rig = ReturnType<Squirrel['rigOf']> & {
  /** On the way from three quarters to profile: how far, and the rig of either end. */
  past?: { v: number; F: ReturnType<Squirrel['rigOf']>; S: ReturnType<Squirrel['rigOf']> };
};
const six = (m: DOMMatrix) => [m.a, m.b, m.c, m.d, m.e, m.f] as const;
/** An outline in its painter's space, and how that space is laid on the rig. */
interface Laid { line: Pt[]; at: Pt; turn: number; sx: number; sy: number }
type PutFn = (a: Art | undefined, q: Pt, rot: number, o2?: { sx?: number; sy?: number; tint?: Col; scale?: number; alpha?: number; rimColor?: Col; anchor?: readonly [number, number]; counter?: boolean | 'outer'; srcRim?: number; unlit?: Part }) => void;
/** a part of a drawing, as shares of it: left, top, right, bottom */
type Part = readonly [number, number, number, number];
/** The lights in each of his eyes: which way each one is, in the head's own frame, and its colour from the edge of the
 * iris inward. */
type EyeLight = (readonly [at: number, edge: string, mid: string, out: string])[][];
const BLACK: RGB = [0, 0, 0];
/** a colour (hex or linear) times a linear multiply */
function mulCol(c: Col, t: RGB): RGB {
  const v = lin(c);
  return [v[0] * t[0], v[1] * t[1], v[2] * t[2]];
}
