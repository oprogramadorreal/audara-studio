// The squirrels (part of the Nutlight kit: scenes import from './index'). One design for every character, drawn after
// the style's references (assets/references in the nutlight-style skill; in a project, docs/style/nutlight/): 01 the
// full front, 02 the head turned three-quarter, 03-08 the cast at work and at rest. Each video casts its own
// characters from it: a name, a fur (FUR), a few proportions and gear (SquirrelSpec); the design itself stays.
//
// THE DESIGN
//   A big head wider than tall, widest low at the cheeks, about as wide as the body and sitting low into the
//   shoulders; a short snub muzzle; big eyes: white eyeballs with a near-black iris toward the nose, a brown crescent
//   along its bottom, a large glint up on the light's side and a small one low, a thick dark upper lid line, a lash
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
//   Every feature sits at a longitude on the head (the face model FM), so the profile, the 62° in-between, the
//   three-quarter (42°) and the front are one head turned, never a profile's mask pasted on a turned skull.
//
// LIT BY THE SCENE (by itself, from st.look, the rig the scene's Stage already has; light.ts's charLight): the fur
// takes the key light's colour (a multiply that keeps its values: warm under a lamp, cooler under screens), a thin rim
// from the location's other source runs along the outer masses on the side away from the key, and a soft contact
// shadow lies under the feet, the haunch and the tail's root. Opt out per draw with `light: false`, or scale a part:
// `light: { contact: 0 }` where the scene draws its own shadow or there is no ground under the character.
//
// HOW IT WORKS: cut-out animation. Each character is baked ONCE into an atlas of parts (the head in profile and turned
// 62°, 42° (three-quarter) and 0° (front), eyes, lids, mouths, ears, the body from the side, from behind and from the
// front, haunches, feet, the arm's two discs, paws, tail, gear) at its scene's start; every frame the rig places the
// parts from a pose, a pure function of t, as GPU sprites (one draw call per character). Nothing is drawn with
// Canvas2D in render(). An ARM is a chain of discs along a spine (shoulder, a rounded elbow, wrist) placed per frame:
// first the shade discs, then the lit discs shifted toward the lit side, so the arm is one tube whose shadow runs
// unbroken through the elbow at any bend.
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
import { Atlas, smooth, type Art, type Pt } from './art';
import { css, lin, mixs, type Col, type RGB } from './color';
import { SOURCE, type Stage, type DrawOpts, type Clip, type Source } from './stage';
import { charLight, CHAR_LIGHT } from './light';
import { FUR, GEAR, type FurPalette } from './palette';
import { clamp, frameTime, hash, lerp, smootherstep, TAU } from '../engine/util';
import { drift1, lead, softLimit, springRest } from './motion';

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
  /** the flame-shaped tuft on the crown */
  tuft?: boolean;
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
  lidU: number; lidL: number; slant: number; wide: number; lookX: number; lookY: number;
  smile: number; flat: number; wavy: number; open: number; round: number; cheek: number; asym: number; ears: number;
  droop: number;
}
const EXPR0: Expr = { lidU: 0, lidL: 0, slant: 0, wide: 0, lookX: 0, lookY: 0, smile: 0, flat: 0, wavy: 0, open: 0, round: 0, cheek: 0, asym: 0, ears: 0, droop: 0 };
const EXPR_KEYS = Object.keys(EXPR0) as (keyof Expr)[];
/** Named expressions (use them at an amount: express(p, 'worried', 0.7)). Restrained by design: none is a take. */
export const EXPR = {
  neutral: {},
  /** a pleased smile: the bigger 'w', the cheeks up, the lower lids a little */
  smile: { smile: 0.8, lidL: 0.24, cheek: 0.4, ears: 0.1 },
  /** joy: the mouth open in a grin, the eyes squeezed into crescents, the cheeks up, ears up */
  delighted: { smile: 1, open: 0.7, round: 0, lidL: 0.52, cheek: 0.9, ears: 0.55 },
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
} as const satisfies Record<string, Partial<Expr>>;
export type ExprKey = keyof typeof EXPR;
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
  return o;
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
  return {
    ...p, lean: p.lean - AIM_BACK * k, head: p.head + 0.7 * AIM_BACK * k, sy: p.sy * (1 + 0.02 * k),
    plantN: p.plantN ?? (p.stepN ? null : heelOff(p, true)), plantF: p.plantF ?? (p.stepF ? null : heelOff(p, false)),
    expr: { ...e, lidU: (e.lidU ?? 0) + 0.12 * k, lidL: (e.lidL ?? 0) + 0.2 * k, asym: (e.asym ?? 0) + 0.2 * k },
  };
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
    if (x !== 0 || y !== 0) o[key] = lerp(x, y, key === 'lookX' || key === 'lookY' ? kG : MOUTH_E.has(key) ? kM : kE);
  }
  return o;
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
const exprOf = (p: SqPose): Expr => (p.expr ? { ...EXPR0, ...p.expr } : EXPR0);

// ------------------------------------------------------------------------------------------------------------
// The pose
// ------------------------------------------------------------------------------------------------------------
/** An arm's angles: `sh` the shoulder (0 hanging, + forward), `el` the elbow's bend from the upper arm (+ forward and
 * up). The front view (draw's view: 'front') reads two more that the side views ignore: `rot` swings the forearm out
 * to the side (+: a shrug's open palms, a cheer) or in across the chest (−), `ab` opens the upper arm out from the body
 * (default 0.16). An arm without `rot` rests there as reference 01's do: the elbow tucked at the body's side, the paws apart
 * under the chest. */
export interface ArmAngles {
  sh: number; el: number; rot?: number; ab?: number;
  /** from the front, how much of the side pose's idle (no `rot`) is left while a blend turns it into a posed arm:
   * set by mixPose, 0..1 (absent: 1 without `rot`, 0 with it) */
  idle?: number;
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
  /** body squash-stretch (1 none; breathing, a hop) */
  sy: number;
  head: number;          // head tilt relative to the body (+ nods down/forward, − looks up)
  /** the head turned toward us: 0 profile (up to 0.46: squashed a little) … the swap at 0.46-0.54 (through a 62° head)
   * … 1 three-quarter (reference 02: both eyes; looking out at the city, a shrug; anything from 0.54 to 1.5) … 2 full front
   * (reference 01). In view 'front' (the body toward us) it turns the head AWAY from us instead: 0 the face toward us, 1
   * three-quarter toward the way the squirrel faces. */
  turn: number;
  ears: number;          // 0 relaxed … 1 pricked up (startled); −1 drooped (a shrug)
  earTwitch: number;     // −1..1 a quick flick of the near ear
  eye: number;           // 0 closed … 1 open (blinks), >1 wide (startled)
  mouth: number;         // 0 closed … 1 open (cheer, startled, "oh")
  armN: ArmAngles; armF: ArmAngles;
  reachN?: Pt | null; reachF?: Pt | null;
  /** how much of each arm its reach takes, 0..1 (absent: all of it). mixPose sets it when only one of two poses
   * reaches, so the paw travels from where the arm's angles put it to the target, instead of jumping halfway */
  reachNw?: number; reachFw?: number;
  /** paws: 0 relaxed, 1 a pointing paw (index out) */
  pointN: number;
  thighN: number; thighF: number;   // thigh swing (+ forward)
  footN: number; footF: number;     // foot pitch (absolute; 0 flat)
  /** foot lift off the ground (u), walking */
  stepN: number; stepF: number;
  /** a foot held where it stands while the body moves over it (absent or null: the leg hangs from its thigh's angle,
   * as above): where its heel is, in rig units from where it rests in POSE.stand ([0, 0] is the standing foot; + x
   * forward, + y down, so a lifted foot is − y). From the side the leg turns to that point and its haunch gives along
   * its length (the knee nobody sees: 0.6 to 1.6 of its length; past that the foot follows the leg), and the thigh's
   * angle and the step are not read; from the front the step still is. walk(), walkTo() and hop() set it, and aimed()
   * and alive() plant a foot that has none where the pose's own leg puts it: a change to dx, dy, lift, lean or a step
   * made after them leaves that foot where it was (the leg gives toward it), so aimed() comes after the pose is made
   * and before hop(), and alive() is the last thing done to a pose. */
  plantN?: Pt | null; plantF?: Pt | null;
  tail: number;          // tail sway (rad; + toward the head, − back)
  tailCurl: number;      // 1 normal; >1 curls tighter (a happy squirrel), <1 relaxes
  /** the tail's flex (rad; absent: 0): its plume turned this much further than its root, the way `tail` swings it, along
   * a soft arc, so the tail trails a move and settles after it instead of turning as a board. alive(), walk(), hop() and
   * poseKeys() set it; a scene adds its own for a gust or a flick */
  tailBend?: number;
  /** the near arm's length (1 rest; a raised, pointing or reaching arm stretches, cartoon-style: the references' raised
   * arms are half again as long as their resting ones) */
  reachK: number;
  /** the far arm's stretch (1 at rest), independent of the near arm */
  reachKF?: number;
  /** sideways body shift (u), a hop or a step */
  dx: number; dy: number;
  /** the face's expression (EXPR.*, or controls of your own; missing = the neutral face). express() blends one in. */
  expr?: Partial<Expr>;
  /** set by poseKeys() around a blink of its own: how long until its lids are shut (s; negative once they have been).
   * alive() then leaves out a blink of its schedule that would fall beside it (two blinks side by side read as a tic).
   * `blinkAlso`: the same for a second blink of its own, when two are within a second of now (a look over and back).
   * A scene that leaves poseKeys() for another pose within a second of such a blink passes both fields on to that pose
   * (withPose(next, { blinkIn, blinkAlso }) from poseKeys' pose at that time): without them the schedule's blink
   * comes back from that frame on, part-way through if it is under way. */
  blinkIn?: number;
  blinkAlso?: number;
}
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
  point: P({ lean: 0.14, sy: 1.03, lift: 17, head: -0.2, armN: { sh: 1.7, el: 0.8, rot: 1.25, ab: 0.5 }, armF: { sh: 0.7, el: 1.5 }, pointN: 1, tail: -0.12, tailBend: -0.14, ears: 0.5, reachK: 1.75, reachKF: 1 }),
  /** a tap forward at chest height */
  tap: P({ lean: 0.15, sy: 0.985, lift: 17, head: 0.06, armN: { sh: 1.5, el: 0.1, rot: 0.6, ab: 0.4 }, armF: { sh: 0.7, el: 1.5 }, pointN: 1, tail: -0.07, tailBend: -0.06, ears: 0.25, reachK: 1.3, reachKF: 1 }),
  /** joy: both paws up in front (the near one at the chin, the far one at the chest: both read), mouth open, ears
   * up, tail curled tight (add hop() for a jump); from the front, both paws up and out */
  cheer: P({ lean: -0.12, sy: 1.06, lift: 20.5, head: -0.2, armN: { sh: 1.55, el: 1.12, rot: 0.55, ab: 0.45 }, armF: { sh: 1.14, el: 0.94, rot: 0.55, ab: 0.45 }, mouth: 1, ears: 0.8, tail: -0.06, tailBend: 0.02, tailCurl: 1.12, eye: 1.05, reachK: 1.25, reachKF: 1.25 }),
  /** forearms out, palms up, head tilted toward us, ears drooped */
  shrug: P({ lean: -0.04, sy: 0.96, lift: 17, head: 0.16, turn: 1, armN: { sh: 0.5, el: 1.55, rot: 1.25, ab: 0.3 }, armF: { sh: 0.4, el: 1.65, rot: 1.25, ab: 0.3 }, ears: -0.8, tail: -0.1, tailBend: -0.14, tailCurl: 0.94 }),
  /** looking up (the question, the stars) */
  lookUp: P({ lean: -0.15, sy: 1.03, lift: 21.5, head: -0.5, armN: { sh: 0.4, el: 0.95 }, armF: { sh: 0.35, el: 0.95 }, ears: -0.15, tail: -0.16, tailBend: -0.1 }),
  /** holding something in both paws at the chest (pass the thing as draw's `hold`) */
  hold: P({ lean: 0.06, lift: 16.5, head: 0.08, armN: { sh: 1.05, el: 1.0 }, armF: { sh: 0.95, el: 1.1 }, tail: -0.03 }),
  /** drawn back and low, the ears pinned, eyes wide, paws up: something went wrong */
  startled: P({ lean: -0.2, sy: 0.94, lift: 22, head: -0.06, ears: -0.9, eye: 1.18, mouth: 0.7, armN: { sh: 1.3, el: 1.35, rot: 0.15 }, armF: { sh: 1.2, el: 1.45, rot: 0.15 }, tail: 0.05, tailBend: -0.16, tailCurl: 0.85 }),
} as const;
export type PoseKey = keyof typeof POSE;

// ---- a planted foot (the pose's plantN / plantF): the leg that reaches it ------------------------------------------
/** how far a planted leg's haunch gives along its length (the knee nobody sees): exactly what its plant asks from 0.68
 * to 1.48, which is all a walk's and a run's steps ask of it (a run folds its leg as the heel comes up behind, and
 * its body rides high over the foot that pushes it off: the haunch stays down on that foot and the body is seen to
 * lift off it, which is the leg at work), and softly from there toward these limits */
const LEG_GIVE = [0.6, 1.6] as const;
/** a heel from its hip, for a leg at angle a (the lean less 0.6 of the thigh) whose haunch is k of its length */
const heelFrom = (a: number, k = 1): Pt => { const c = Math.cos(a), s = Math.sin(a), y = SK.heel[1] * k; return [SK.heel[0] * c - y * s, SK.heel[0] * s + y * c]; };
/** where a standing squirrel's heel is from its origin (`slim`: the body's width, which the hips' x takes) */
const restHeel = (near: boolean, slim: number): Pt => {
  const h = near ? SK.hipN : SK.hipF, r = heelFrom(-0.6 * (near ? BASE_POSE.thighN : BASE_POSE.thighF));
  return [h[0] * slim + r[0], h[1] - BASE_POSE.lift + r[1]];
};
/** the leg from `hip` whose heel is at `plant` (from the standing heel), as near as its give allows: its angle, its give */
const legTo = (near: boolean, slim: number, plant: Pt, hip: Pt): [number, number] => {
  const r = restHeel(near, slim), hx = r[0] + plant[0] - hip[0], hy = r[1] + plant[1] - hip[1];
  // (a leg asked for more than its give comes up to the limit without a jolt, and its foot leaves the plant by the rest)
  const need = Math.sqrt(Math.max(0, hx * hx + hy * hy - SK.heel[0] * SK.heel[0])) / SK.heel[1];
  const k = need >= 1 ? 1 + softLimit(need - 1, LEG_GIVE[1] - 1, 0.8) : 1 - softLimit(1 - need, 1 - LEG_GIVE[0], 0.8);
  return [Math.atan2(hy, hx) - Math.atan2(SK.heel[1] * k, SK.heel[0]), k];
};
/** how near the ground (u, above or under it) a standing leg's own heel is put on it; from twice that it is left where
 * the leg's angle has it */
const STAND_ON = 10;
/**
 * A standing foot stands on the ground: where a leg that hangs from its thigh's angle would leave its heel `d` u
 * under the ground (above it: −), the height it is given instead. A pose leans, stretches, sinks or rides a little
 * higher than POSE.stand by its body, and its legs take that up, as a planted leg's haunch does (LEG_GIVE): without
 * this each such pose had to choose between feet in the air or in the floor and a body sunk into it. Not for a
 * sitting pose (by its `lift`: none under 6 u, all from 12), whose feet hang where its legs put them, nor for a leg
 * swung well off the ground; the ground is where the pose's dy has it, so a jump made with dy takes the feet along.
 */
const standOn = (d: number, lift: number) => lerp(d, d * smootherstep(STAND_ON, 2 * STAND_ON, Math.abs(d)), smootherstep(6, 12, lift));
/** where pose p's own leg leaves its heel, as a plant (from the standing heel): a foot planted there has not moved */
const heelOff = (p: SqPose, near: boolean): Pt => {
  const h = near ? SK.hipN : SK.hipF, x = h[0] * BODY_W, y = h[1] * p.sy, c = Math.cos(p.lean), s = Math.sin(p.lean);
  const r = heelFrom(p.lean - 0.6 * (near ? p.thighN : p.thighF)), r0 = restHeel(near, BODY_W);
  return [p.dx + x * c - y * s + r[0] - r0[0], p.dy + standOn(-p.lift + x * s + y * c + r[1] - r0[1], p.lift) - (near ? p.stepN : p.stepF)];
};
const lerpU = (a: number | undefined, b: number | undefined, k: number) => (a === undefined && b === undefined ? undefined : lerp(a ?? (b as number), b ?? (a as number), k));
const idleOf = (a: ArmAngles) => (a.rot === undefined ? 1 : a.idle ?? 0);
const lerpArm = (a: ArmAngles, b: ArmAngles, k: number): ArmAngles => {
  const o: ArmAngles = { sh: lerp(a.sh, b.sh, k), el: lerp(a.el, b.el, k) };
  const ia = idleOf(a), ib = idleOf(b);
  // (each side's effective opening: the front view's idle takes 0.1, a posed arm armFront's 0.16)
  const abOf = (x: ArmAngles) => x.ab ?? (x.rot === undefined ? 0.1 : 0.16);
  const r = lerpU(a.rot, b.rot, k), ab = a.ab === undefined && b.ab === undefined && ia === ib ? undefined : lerp(abOf(a), abOf(b), k);
  if (r !== undefined) o.rot = r;
  if (ab !== undefined) o.ab = ab;
  // (a blend between an idle arm and a posed one fades the front view's idle out, instead of jumping at k > 0)
  if (r !== undefined && (ia > 0 || ib > 0)) o.idle = lerp(ia, ib, k);
  return o;
};
/** An arm's stretch in pose p: the near arm's reachK, the far arm's reachKF (each defaults to 1). */
const armK = (p: SqPose, arm: 'N' | 'F') => (arm === 'N' ? p.reachK : p.reachKF) ?? 1;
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
/** The swap band of `turn`: the profile up to its low end, the three-quarter from its high end, the 62° head between
 * (headsAt). No scene holds a value inside it. */
export const TURN_BAND = [0.46, 0.54] as const;
/** The turns where the head's drawing changes: the profile gives way to the 62° head, that to the three-quarter, the
 * three-quarter to the full front; and, the body toward us, the face toward us to the three-quarter (the second). */
const HEAD_CUTS = [0.47, 0.5, 0.53, 1.5] as const;
/**
 * A turn kept on ONE drawing of the head for a whole output frame: `turn` as it is at a moment, `atFrame` as it is at
 * that moment's frame's own time (frameTime(t), from the engine's util: the same for every motion-blur sample of a
 * frame; t the video's time, a scene's `f.t`: on a scene's own clock that moment is frameTime(f.t) - f.start, not
 * frameTime(f.lt), which is another moment when the scene starts between two frames). Where the two lie either side
 * of a change of drawing, the turn stops just short of it, on the frame's side:
 * the samples of a frame then all draw the head the frame's own time shows, and the change falls between two frames
 * at any frame rate, instead of inside one, where the blur showed both heads at once. poseKeys() does it by itself;
 * mixPose() and headTurn() take the frame's own progress as their last argument; a turn made any other way goes through
 * this: withPose(p, { turn: heldTurn(myTurn(t), myTurn(frameTime(t))) }).
 */
export function heldTurn(turn: number, atFrame: number): number {
  let lo = -Infinity, hi = Infinity;
  for (const c of HEAD_CUTS) { if (atFrame >= c) lo = c; else { hi = c; break; } }
  return Math.max(lo, Math.min(hi - 1e-6, turn));
}
/** a smooth curve through points whose x and y both rise or both fall: it passes each point, never turns back between
 * two of them, and has no corner (a cubic per span, the slope at a point the harmonic mean of its two sides') */
function through(xs: readonly number[], ys: readonly number[], x: number): number {
  const n = xs.length;
  if (x <= xs[0]!) return ys[0]!;
  if (x >= xs[n - 1]!) return ys[n - 1]!;
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]!) i++;
  const d = (j: number) => (ys[j + 1]! - ys[j]!) / (xs[j + 1]! - xs[j]!);
  const m = (j: number) => { if (j <= 0) return d(0); if (j >= n - 1) return d(n - 2); const p = d(j - 1), q = d(j); return p * q <= 0 ? 0 : (2 * p * q) / (p + q); };
  const h = xs[i + 1]! - xs[i]!, s = (x - xs[i]!) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ys[i]! + (s3 - 2 * s2 + s) * h * m(i) + (3 * s2 - 2 * s3) * ys[i + 1]! + (s3 - s2) * h * m(i + 1);
}
/**
 * A head turn on its way from `from` to `to` at progress k (0..1, eased or not), LINGERING through the swap band so the
 * 62° head shows for a few frames and the face's volume turns instead of jumping profile → three-quarter (* reference 00-motion: "a head turn reveals the established facial volume"). When the two values lie on either side
 * of the band, the share `dwell` of the progress around where a plain lerp crosses the band's middle is spent crossing
 * the band (narrowed symmetrically when that crossing is near an end, so the middle is crossed at the same k as
 * before); otherwise it is the plain lerp. It is one smooth curve: the turn slows into the band and leaves it without
 * a corner, and never turns back. The ends are exact
 * (k 0 → from, 1 → to), so a held turn never changes. dwell 0.85 (the default) suits a ~0.25 s smootherstep ramp:
 * about three frames of the 62° head. A scene that ramps `turn` itself goes through it:
 *   turn: headTurn(smootherstep(t0, t0 + 0.25, t))          (0 → 1; a glance back: headTurn(pulse) on the way out too)
 * mixPose() and poseKeys() already do (poseKeys sets the dwell from its blend time). `kFrame`: the same progress at
 * the frame's own time (the ramp at frameTime(t)); with it the head's drawing changes between two frames, never inside
 * one (heldTurn):
 *   turn: headTurn(smootherstep(t0, t0 + 0.25, t), 1, 0, 0.85, smootherstep(t0, t0 + 0.25, frameTime(t)))
 */
export function headTurn(k: number, to = 1, from = 0, dwell = 0.85, kFrame?: number): number {
  const v = turnBy(k, to, from, dwell, false);
  return kFrame === undefined ? v : heldTurn(v, turnBy(kFrame, to, from, dwell, false));
}
/** headTurn(), or with `straight` the turn as the kit made it at first: three straight spans (to the band, across it,
 * on from it), with a corner at each end of the band */
function turnBy(k: number, to: number, from: number, dwell: number, straight: boolean): number {
  const u = clamp(k), [lo, hi] = TURN_BAND;
  if (!((from <= lo && to >= hi) || (from >= hi && to <= lo))) return lerp(from, to, u);
  const up = to > from, e0 = up ? lo : hi, e1 = up ? hi : lo, kc = (0.5 - from) / (to - from), m = 0.04;
  const h = Math.max(0, Math.min(dwell / 2, kc - m, 1 - m - kc)), k0 = kc - h, k1 = kc + h;
  if (h <= 0) return lerp(from, to, u);
  if (!straight) return through([0, k0, kc, k1, 1], [from, e0, 0.5, e1, to], u);
  if (u <= k0) return lerp(from, e0, u / k0);
  if (u >= k1) return lerp(e1, to, (u - k1) / (1 - k1));
  return lerp(e0, e1, (u - k0) / (k1 - k0));
}
/** Between two poses (k 0 → a, 1 → b). Ease k yourself (smootherstep) so a change of pose starts and ends at rest. The
 * head's turn goes through headTurn() (`turnDwell` its dwell), so a change that turns the head shows the 62° head.
 * `kFrame`: the same progress at the frame's own time (your ease at frameTime(t)): with it a change that turns the head
 * changes its drawing between two frames, never inside one (heldTurn). */
export function mixPose(a: SqPose, b: SqPose, k: number, turnDwell = 0.6, kFrame?: number): SqPose {
  const m = mixBy(a, b, k, turnDwell, false);
  if (kFrame === undefined || a.turn === b.turn) return m;
  const turn = heldTurn(m.turn, turnBy(kFrame, b.turn, a.turn, turnDwell, false));
  return turn === m.turn ? m : { ...m, turn };
}
/** mixPose(), or with `plain` the blend as the kit made it at first (poseKeys' `plain`): a paw between two reach
 * targets on a straight line, the head's turn in straight spans */
function mixBy(a: SqPose, b: SqPose, k: number, turnDwell: number, plain: boolean): SqPose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = { ...a } as SqPose;
  for (const key of Object.keys(a) as (keyof SqPose)[]) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') (o as unknown as Record<string, number>)[key] = lerp(x, y, k);
  }
  o.armN = lerpArm(a.armN, b.armN, k); o.armF = lerpArm(a.armF, b.armF, k);
  o.reachKF = lerp(armK(a, 'F'), armK(b, 'F'), k);
  if (a.tailBend !== undefined || b.tailBend !== undefined) o.tailBend = lerp(a.tailBend ?? 0, b.tailBend ?? 0, k);
  [o.reachN, o.reachNw] = mixReach(a.reachN, b.reachN, a.reachNw, b.reachNw, k, plain);
  [o.reachF, o.reachFw] = mixReach(a.reachF, b.reachF, a.reachFw, b.reachFw, k, plain);
  // (a planted foot blends from or to where the other pose's own leg leaves its heel)
  if (a.plantN || b.plantN) { const x = a.plantN ?? heelOff(a, true), y = b.plantN ?? heelOff(b, true); o.plantN = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; }
  if (a.plantF || b.plantF) { const x = a.plantF ?? heelOff(a, false), y = b.plantF ?? heelOff(b, false); o.plantF = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)]; }
  o.turn = turnBy(k, b.turn, a.turn, turnDwell, plain);
  const ex = mixExpr(a.expr, b.expr, k);
  if (ex) o.expr = ex; else delete o.expr;
  return o;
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
 * reach never passes its target, a turn never flickers across its swap band). Then the tail and the ears follow
 * through: they trail the body's lean and the head's tilt and swing past them once before settling (a damped spring
 * that starts from rest: `tail`, `ears` how much of the change; `lag` s after the body; the tail never more than `max`
 * rad, the ears never more than 0.35, both limits soft). The tail's plume trails its root (`flex` times the root's
 * share as a bend, `flexLag` s later, never more than `flexMax` rad), so the change runs up the tail.
 */
export const ACT = { gaze: 0.3, head: 0.13, body: 0.04, far: 0.07, dip: 0.06, over: 0.05, arm: 0.04, tail: 0.85, ears: 2.2, lag: 0.14, max: 0.2, flex: 1.7, flexLag: 0.08, flexMax: 0.32 } as const;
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
 * and the ears following through), and where it turns the head across its swap band, or moves the gaze far (half its
 * range or more), the eyes blink once on the way, as eyes do (not when the pose before arrived under half a second
 * earlier: a key that repeats the pose before it, the same object, is a hold, and counts from when that pose arrived;
 * and a far look not within 1.3 s of the blink before it: a face that blinks at every change is restless. A turn's
 * blink, which is over the head's swap, is left out only within half a second of the blink before it, so a look
 * over and back blinks both ways; the pose says when in blinkIn and blinkAlso, which a scene that switches to
 * another pose within a second of such a blink passes on: see SqPose);
 * eyes that open wide lower their lids a hair first. `{ plain: true }` moves every part together on one smootherstep,
 * as the kit did at first (a paw between two reaches on a straight line, the turn in straight spans).
 * `t` and the keys' times are the video's (a scene's `f.t`), which is the clock the output's frames lie on: a turn's
 * change of drawing is placed between two of them. Keys on a scene's own clock (`f.lt`) say where that clock starts:
 * poseKeys(f.lt, keys, blend, { start: f.start }). Without it a scene that starts between two frames (a cut on a
 * beat, a word's time) had a turn's two drawings in one frame's blur, for the frames of each change.
 */
export function poseKeys(t: number, ks: [number, SqPose][], blend = 0.45, o: { plain?: boolean; start?: number } = {}): SqPose {
  // the head's drawing changes between two frames, never inside one: the turn is kept on the drawing the frame's own
  // time shows (heldTurn), for every motion-blur sample of that frame
  const p = keysAt(t, ks, blend, o), s = o.start ?? 0, tf = frameTime(t + s) - s;
  if (tf === t) return p;
  const turn = heldTurn(p.turn, keysAt(tf, ks, blend, o).turn);
  return turn === p.turn ? p : { ...p, turn };
}
/** poseKeys() at t, the head's turn as the keys give it at that very moment */
function keysAt(t: number, ks: [number, SqPose][], blend: number, o: { plain?: boolean }): SqPose {
  if (!ks.length) return BASE_POSE;
  let p = ks[0]![1];
  if (o.plain) {
    for (let i = 1; i < ks.length; i++) {
      const [ti, pi] = ks[i]!, b = Math.min(blend, Math.max(0.05, ti - ks[i - 1]![0]));
      if (t <= ti - b) break;
      // (the turn's dwell from the blend's length: about 0.1 s of the 62° head)
      p = mixBy(p, pi, smootherstep(ti - b, ti, t), clamp(0.32 / b, 0.2, 0.85), true);
    }
    return p;
  }
  let tail = 0, ears = 0, flex = 0, mark = NaN, mark2 = NaN, last = -Infinity, ahead = false;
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
    // a blink on the way: shut as the head crosses its swap band, or a moment after the gaze has left. When it is shut
    // follows from the keys alone (the pose before is the key before's by the time this change begins), so the pose
    // can say a blink is coming before the change has begun
    let held = i - 1, shut = NaN, len: number = BLINK;
    const dwell = clamp(0.32 / b, 0.2, 0.85);
    while (held > 0 && ks[held - 1]![1] === ks[held]![1]) held--;
    if (ti - ks[held]![0] >= 0.5) {
      const q = ks[i - 1]![1], [lo, hi] = TURN_BAND, cross = (q.turn <= lo && pi.turn >= hi) || (q.turn >= hi && pi.turn <= lo);
      const far = Math.abs((pi.expr?.lookX ?? 0) - (q.expr?.lookX ?? 0)) + Math.abs((pi.expr?.lookY ?? 0) - (q.expr?.lookY ?? 0)) >= 0.5;
      // a turn's blink is shut as the head's drawing first changes (the profile gives way to the 62° head, or the
      // three-quarter to it), so the lids close on the old face, the change passes under them, and they open over the
      // in-between head: the face the turn arrives on is met with open eyes (shut at the middle of the swap, that
      // face came with its lids half down for five frames: a smug look nobody asked for). On a quick turn it is a
      // brisk blink
      let cut = NaN;
      if (cross) {
        len = clamp(0.8 * bh, 0.17, BLINK);
        const c = pi.turn > q.turn ? HEAD_CUTS[0] : HEAD_CUTS[2], up = pi.turn > q.turn;
        let u0 = 0, u1 = 1;
        for (let j = 0; j < 20; j++) { const u = (u0 + u1) / 2; if ((headTurn(smootherstep(0, 1, u), pi.turn, q.turn, dwell) >= c) === up) u1 = u; else u0 = u; }
        cut = th - bh + bh * u1;
      }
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
      m = { ...mixPose(a, pi, kA, dwell) };
      for (const f of BODY_F) m[f] = lerp(a[f], pi[f], kB);
      if (a.tailBend !== undefined || pi.tailBend !== undefined) m.tailBend = lerp(a.tailBend ?? 0, pi.tailBend ?? 0, kB);
      m.ears = lerp(a.ears, pi.ears, kH); m.earTwitch = lerp(a.earTwitch, pi.earTwitch, kH); m.mouth = lerp(a.mouth, pi.mouth, kM);
      m.lean = lerp(a.lean, pi.lean, wB);
      m.head = lerp(a.head, pi.head, wH);
      m.turn = headTurn(kH, pi.turn, a.turn, dwell);
      // an arm that makes a gesture: fast out and slow in, the upper arm ahead of the forearm, once past its mark.
      // An arm let down a long way makes none: it is let go, slow to leave and soft to arrive, all through its window
      // (fast out, a raised arm was down in six frames, a snap, and the rest of the change stood still)
      const gesture = (x: ArmAngles, y: ArmAngles, te: number, bw: number): [ArmAngles, number] => {
        if (bw <= 1e-6) return t >= te ? [y, 1] : [x, 0];
        const e = Math.min(0.05 * lk, 0.25 * bw), past = ACT.arm * smootherstep(te - 0.2 * bw, te + 0.05, t) * (1 - smootherstep(te + 0.05, te + 0.3, t));
        const down = smootherstep(0.3, 1, x.sh - y.sh), ease = (u: number) => { const c = clamp(u); return down > 0 ? lerp(lead(u), c * c * (3 - 2 * c), down) : lead(u); };
        const kS = ease((t - (te - bw)) / (bw - e)), kE = ease((t - (te - bw) - e) / (bw - e));
        return [{ ...lerpArm(x, y, kS), sh: lerp(x.sh, y.sh, kS + 0.4 * past), el: lerp(x.el, y.el, kE + past) }, kE];
      };
      if (!a.reachN && !pi.reachN) { let kE: number; [m.armN, kE] = gesture(a.armN, pi.armN, ti, b); m.pointN = lerp(a.pointN, pi.pointN, kE); m.reachK = lerp(a.reachK, pi.reachK, kE); }
      if (!a.reachF && !pi.reachF) { let kE: number; [m.armF, kE] = gesture(a.armF, pi.armF, tf, bf); m.reachKF = lerp(armK(a, 'F'), armK(pi, 'F'), kE); }
      // the face: the gaze on its own clock (even when one end has no expression at all), the eyes on the head's, the
      // mouth after them; eyes that open wide lower their lids a hair first and then open fast
      const wide = Math.max(smootherstep(0.06, 0.12, pi.eye - a.eye), smootherstep(0.25, 0.5, (pi.expr?.wide ?? 0) - (a.expr?.wide ?? 0)));
      const kE = wide > 0 ? lerp(kH, lead(uH), wide) : kH;
      const e: Partial<Expr> = { ...(mixExprBy(a.expr, pi.expr, kG, kE, kM) ?? {}) };
      if (gX) e.lookX = lerp(a.expr?.lookX ?? 0, pi.expr?.lookX ?? 0, kG);
      if (gY) e.lookY = lerp(a.expr?.lookY ?? 0, pi.expr?.lookY ?? 0, kG);
      if (Object.keys(e).length) m.expr = e; else delete m.expr;
      m.eye = lerp(a.eye, pi.eye, kE) * (1 - 0.15 * wide * bump(uH / 0.3));
      if (shut === shut) m.eye *= 1 - blinkDepth(m.expr) * lid((t - shut) / len + LID_SHUT);
    }
    // follow-through: a damped spring let go from rest half-way through the body's move, less where the body already is
    const sB = follow(t - (tb - bb / 2) - ACT.lag, 1.7, 0.55) - kB, sH = follow(t - (th - bh / 2) - ACT.lag, 2.1, 0.55) - kH;
    // (the tail trails toward the back as the body leans forward; the ears lag back, drooping, as the head nods down)
    tail += -ACT.tail * (pi.lean - a.lean + 0.004 * (pi.dx - a.dx)) * sB;
    // (the plume a beat behind its root, and further: the tail arrives as a soft thing, root first)
    flex += -ACT.tail * ACT.flex * (pi.lean - a.lean + 0.004 * (pi.dx - a.dx) + 0.0025 * (pi.lift - a.lift)) * (follow(t - (tb - bb / 2) - ACT.lag - ACT.flexLag, 1.6, 0.5) - kB);
    ears += ACT.ears * (pi.head - a.head + 0.5 * (pi.lean - a.lean)) * sH;
    p = m;
  }
  if (mark === mark) p = mark2 === mark2 ? { ...p, blinkIn: mark, blinkAlso: mark2 } : { ...p, blinkIn: mark };
  if (tail === 0 && ears === 0 && flex === 0) return p;
  return { ...p, tail: p.tail + softLimit(tail, ACT.max, 0.6), tailBend: (p.tailBend ?? 0) + softLimit(flex, ACT.flexMax, 0.6), ears: p.ears + softLimit(ears, 0.35, 0.6) };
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
const LIDS = { shut: 0.94, rise: 0, from: 0.1, cheek: 0.35, none: [0.43, 0.5] } as const;
/** How near a blink of the pose's own (SqPose.blinkIn, blinkAlso) a blink of the schedule is left out (s between
 * their shuts: nearer, the two run into one long blink or a flutter; further apart they read as the double that eyes
 * do now and then), which is also the least time between a turn's blink and the pose's own blink before it. And the
 * least time before a far look's blink: twice that and a blink's length. The pose names the nearest two of its own,
 * so a blink of the schedule is left out whole or not at all, whichever of them is nearer at the moment. */
const BLINK_APART = 0.5, BLINK_GAP = 2 * BLINK_APART + BLINK;
/** the blink schedule's lids at t (0 open … 1 shut); `own`, `also`: when a blink of the pose's own is shut (none: NaN) */
function blinkLids(t: number, seed: number, len: number, own = NaN, also = NaN): number {
  let tb = -1.3 + 2.0 * hash(seed, 1), i = 0;
  // (a blink stays the one read until its double, shut 0.72 of a length after it, has opened again)
  const keep = Math.max(0.6, 0.08 + 1.22 * len);
  while (tb < t - keep && i < 400) { tb += 2.6 + 2.6 * hash(seed, i, 2); i++; }
  // (a blink is shut 0.08 s after its time on the schedule, whatever its length)
  const near = (tc: number) => (Math.abs(tc + 0.08 - own) < BLINK_APART || Math.abs(tc + 0.08 - also) < BLINK_APART ? 0 : lid((t - tc - 0.08) / len + LID_SHUT));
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
 */
export function alive(p: SqPose, t: number, seed = 0, k = 1): SqPose {
  if (!(k > 0)) return p;
  const b = breathe(t, seed, k), bA = breathe(t - 0.22, seed, k), bH = breathe(t - 0.38, seed, k), bT = breathe(t - 0.6, seed, k);
  const free = p.expr?.lookX === undefined && p.expr?.lookY === undefined, G = free ? glanceAt(t, seed) : null, g = G ? G.g : [0, 0];
  // (the lids: the schedule's blinks and the one that hides a glance's way back. `k` leaves them alone: a blink is
  // whole at any k, since half a blink is a squint)
  // (a blink of the pose's own, poseKeys' on a turn or a far look, stands alone: the schedule's beside it is left out)
  const own = p.blinkIn === undefined ? NaN : t + p.blinkIn, also = p.blinkAlso === undefined ? NaN : t + p.blinkAlso;
  const shut = Math.max(blinkLids(t, seed, BLINK, own, also), G && G.hid && !(Math.abs(G.back - own) < BLINK_APART || Math.abs(G.back - also) < BLINK_APART) ? lid((t - G.back) / BLINK + LID_SHUT) : 0);
  const shift = (at: number) => 0.007 * k * drift1(at * 0.13, seed + 29);
  // (`free`: how much of the arm its angles still hold, 1 less its reach's weight: the drift fades as a reach takes the
  // arm over and comes back as it lets go, instead of stopping and starting on one frame)
  const arm = (a: ArmAngles, free: number, s: number): ArmAngles => (free <= 0 ? a : { ...a, sh: a.sh + free * (k * 0.012 * drift1(t * 0.3, seed + s) + 0.012 * bA), el: a.el + free * (k * 0.02 * drift1(t * 0.27, seed + s + 4) + 0.014 * bA) });
  const out: SqPose = {
    ...p,
    sy: p.sy * (1 + 0.02 * b),
    lean: p.lean + shift(t),
    head: p.head + 0.016 * bH + k * 0.02 * drift1(t * 0.35, seed + 5) - 0.6 * shift(t - 0.15) + (free ? 0.02 * k * glanceAt(t - 0.2, seed).g[1] : 0),
    armN: arm(p.armN, p.reachN ? 1 - clamp(p.reachNw ?? 1) : 1, 13), armF: arm(p.armF, p.reachF ? 1 - clamp(p.reachFw ?? 1) : 1, 15),
    eye: p.eye * (1 - blinkDepth(p.expr) * shut),
    ears: p.ears + 0.03 * k * drift1(t * 0.23, seed + 31),
    earTwitch: p.earTwitch + k * earTwitch(t, seed),
    tail: p.tail + tailSway(t, seed, k) - 0.7 * shift(t - 0.5),
    // the plume answers the root's sway a beat later and rises a hair with each breath
    tailBend: (p.tailBend ?? 0) + 1.5 * tailSway(t - 0.45, seed, k) + 0.02 * bT,
    tailCurl: p.tailCurl * (1 + k * (0.014 * Math.sin(TAU * (t / 5.1 + hash(seed, 11))) + 0.006 * drift1(t * 0.21, seed + 37))),
    // the feet stay where the pose puts them while the body breathes and shifts over them (a foot that breathed with
    // the body slid on the ground, and jumped by that much when a walk or a hop took it over or let it go)
    // (a foot the pose lifts with a step is in the air: it is left to its thigh, as the pose draws it)
    plantN: p.plantN ?? (p.stepN ? null : heelOff(p, true)), plantF: p.plantF ?? (p.stepF ? null : heelOff(p, false)),
  };
  if (g[0] !== 0 || g[1] !== 0) out.expr = { ...(p.expr ?? {}), lookX: k * g[0]!, lookY: k * g[1]! };
  return out;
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
  const rN = p.reachN ? [p.reachN[0] + k * xN, p.reachN[1] - 8 * sN] as Pt : p.reachN;
  const rF = p.reachF ? [p.reachF[0] + k * xF, p.reachF[1] - 8 * sF] as Pt : p.reachF;
  // (an arm the pose gives no reach types with its angles: the forearm comes up at the elbow, the shoulder a hair with
  // it, which lifts the paw about as far as a reaching one, 8 u. Opening the elbow instead took the paw down as it
  // should come up, by 3 u: it tapped upward)
  return {
    ...p, reachN: rN, reachF: rF,
    armN: { ...p.armN, sh: p.armN.sh + 0.02 * sN, el: p.armN.el + 0.07 * sN }, armF: { ...p.armF, sh: p.armF.sh + 0.02 * sF, el: p.armF.el + 0.07 * sF },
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
 * (from the heel). A step shows in the air, where the haunch may leave the ground with its foot: how high the heel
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
  stance: [56, 66], duty: 0.56, peel: 0.38, ahead: [14, 26], aheadK: 0.27, toe: [75, 18] as Pt, pitch: [0.2, 0.34], clear: [10, 17], toes: [0.24, 0.34], trail: [0.2, 1],
  lean: [0.15, 0.4], rock: [0.02, 0.07], ride: [6, 21], bob: [5.5, 8.5], squash: [0.016, 0.05],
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
const peelAt = (f: number): Pt => { const c = Math.cos(f), s = Math.sin(f); return [GAIT.toe[0] * (1 - c) + GAIT.toe[1] * s, GAIT.toe[1] * (1 - c) - GAIT.toe[0] * s]; };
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
    lean: G(GAIT.lean) * w + G(GAIT.rock) * mq * Math.cos(2 * A - at - 2.5),
    lift: s.lift + w * (G(GAIT.ride) - G(GAIT.bob) * m * Math.pow(q, 1.5) * Math.cos(2 * A - at) - 0.5 * mq * Math.cos(A - 0.3)),
    sy: 1 - G(GAIT.squash) * mq * Math.cos(2 * A - at - 0.55),
    armN: arm(s.armN, 0.3 - 0.75 * run, 0.75 + 0.95 * run, 0.34 + 0.26 * run, 0.35), armF: arm(s.armF, 0.24 - 0.7 * run, 0.8 + 0.9 * run, -0.3 - 0.24 * run, 0.5),
    head: -(0.03 + 0.25 * run) * w + (0.014 + 0.026 * run) * mq * Math.cos(2 * A - at - 1.1) + 0.008 * m * Math.cos(A - 1.3),
    ears: -(0.12 + 0.3 * run) * w + (0.07 + 0.11 * run) * mq * Math.cos(2 * A - at - 1.3),
    tail: (0.2 * run - 0.03) * w + 0.045 * m * Math.cos(A - 0.9) + (0.012 + 0.03 * run) * mq * Math.cos(2 * A - at - 1.2),
    tailBend: -(0.06 + 0.26 * run) * w + 0.085 * m * Math.cos(A - 1.9) + (0.04 + 0.07 * run) * mq * Math.cos(2 * A - at - 2.2),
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
  const Gd = G(T - 0.035), arm = (a: ArmAngles): ArmAngles => ({ ...a, sh: a.sh + hs * (-0.28 * Q + 0.26 * up - 0.1 * Gd), el: a.el + hs * (0.08 * up + 0.08 * Gd) });
  return {
    ...p,
    dy: p.dy - Yr, dx: p.dx - 5 * hs * Q,
    // (a small hop stretches as little as it gathers: stretched as a full one is, its head was highest a tenth of a
    // second after take-off, well before the top)
    sy: p.sy * (1 - 0.08 * hs * Q + 0.07 * hs * small * E - 0.1 * hs * G(T)) * (1 - press),
    lean: p.lean + hs * (0.07 * Q - 0.04 * small * E + 0.05 * G(T)),
    head: p.head + hs * (0.06 * Qh - 0.07 * ss(-H.tp + 0.03, 0.08, T) * (1 - ss(0.25 * dur, 0.6 * dur, T)) + 0.08 * G(T - 0.05)),
    armN: arm(p.armN), armF: arm(p.armF),
    plantN: [baseN[0] + fx, baseN[1] - footUp], plantF: [baseF[0] + fx, baseF[1] - footUp],
    stepN: p.stepN + step, stepF: p.stepF + step, footN: p.footN + pitch, footF: p.footF + pitch,
    ears: p.ears - 0.34 * hs * Qh + 0.52 * hk * trail(0.07),
    tail: p.tail - 0.06 * hs * Q + 0.14 * hk * tailTrail(0.07) - 0.05 * hs * G(T - 0.03),
    tailBend: (p.tailBend ?? 0) + 0.07 * hs * Q + 0.34 * hk * tailTrail(0.13) - 0.08 * hs * G(T - 0.08),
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
 * them, carries its tail in with it, the plume bent back, and is off the ground between two steps.
 */
export function walkTo(t: number, t0: number, t1: number, x0: number, x1: number, scale = 1, stride = 140): { x: number; face: 1 | -1; k: number; pose: SqPose } {
  const face: 1 | -1 = x1 >= x0 ? 1 : -1, T = t1 - t0, D = Math.abs(x1 - x0) / Math.max(1e-6, Math.abs(scale));
  if (!(t > t0)) return { x: x0, face, k: 0, pose: POSE.stand };
  if (!(t < t1)) return { x: x1, face, k: 1, pose: POSE.stand };
  const ra = Math.min(0.25, 0.5 / T), rd = Math.min(0.35, 0.7 / T), vc = 1 / (1 - (ra + rd) / 2);
  const at = (time: number) => cruise((time - t0) / T, ra, rd), [k, v] = at(t), X = k * D;
  if (D < 0.5) return { x: lerp(x0, x1, k), face, k, pose: POSE.stand };
  // whole steps of about half a stride; fewer and longer ones (to GAIT.long) where those would come faster than
  // GAIT.cad a second
  const pace = (vc * D) / T, run = smootherstep(GAIT.pace[0], GAIT.pace[1], pace);
  const n = Math.max(1, Math.min(Math.round(D / Math.max(1, stride / 2)), Math.max(Math.round((GAIT.cad * D) / pace), Math.ceil(D / GAIT.long - 1e-6)))), h = D / n, a = aheadOf(h, run);
  const duty = dutyOf(h, run), air = 2 * h * (1 - duty), pl = 2 * h * GAIT.peel * duty, clear = stepAir(run, h);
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
  tailBase: [-72, -16] as Pt, tailBaseBack: [-88, -24] as Pt,
  upper: 64, fore: 58, paw: 20,
  // the arm's tube: its radius at the shoulder, the elbow and the wrist (× √reachK), the elbow's rounding
  rSh: 31, rEl: 24, rWr: 16.5,
  // on the head (origin: the neck), profile
  head: [4, -94] as Pt, eye: [52, -94] as Pt, nose: [114, -54] as Pt, mouth: [102, -30] as Pt, lip: [110, -42] as Pt,
  earN: [-22, -162] as Pt, earF: [-52, -150] as Pt, tuft: [34, -176] as Pt,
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
  footN: [72, 13] as Pt, footF: [-72, 13] as Pt,
  tailBase: [-64, -40] as Pt,
};
/** between two angles the short way round */
const lerpAng = (a: number, b: number, k: number) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
/** From the front, how much a paw can hang from a forearm at angle a2: none with the forearm straight up, all of it
 * from about 34° off the vertical. (Up is where hanging toward the ground switches sides, so a paw fading into the
 * forearm's line there never flips from one side to the other as the forearm passes it.) */
const hangRoom = (a2: number) => smootherstep(0, 0.6, Math.abs(lerpAng(0, a2 + Math.PI / 2, 1)));
/**
 * From the front, an arm between two placements of it (elbow, wrist) at t (0 → p0, 1 → p1): the upper arm turns and
 * changes length, the forearm bends at the elbow and changes length, so the forearm never shrinks to a point between
 * two opposed ones (lerping the joints' positions did, and its direction then spun). Angles from hanging down, + to the
 * arm's own side (m mirrors the −x arm), each cut on its circle where no arm goes, so it never wraps mid-blend: the
 * upper arm over the head to the other side (−2.36; arms from the front stay within 0..120°), the bend at −30° (no
 * pose bends between −60° and 0°: forearms change sides through the fold instead). `u1` replaces p1's upper arm (a
 * reach's, taken through its target's direction).
 */
function armBetween(sh: Pt, p0: [Pt, Pt], p1: [Pt, Pt], t: number, m: number, u1?: number): [Pt, Pt] {
  const ang = (p: Pt, q: Pt) => Math.atan2(m * (q[0] - p[0]), q[1] - p[1]);
  const from = (x: number, lo: number) => lo + ((((x - lo) % TAU) + TAU) % TAU);
  const len = (p: Pt, q: Pt) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const ua = from(ang(sh, p0[0]), -2.36), ub = u1 ?? from(ang(sh, p1[0]), -2.36);
  const ba = from(ang(p0[0], p0[1]) - ua, -0.52), bb = from(ang(p1[0], p1[1]) - ub, -0.52);
  const u = lerp(ua, ub, t), v = u + lerp(ba, bb, t), l1 = lerp(len(sh, p0[0]), len(sh, p1[0]), t), l2 = lerp(len(p0[0], p0[1]), len(p1[0], p1[1]), t);
  const e = addP(sh, [m * Math.sin(u) * l1, Math.cos(u) * l1]);
  return [e, addP(e, [m * Math.sin(v) * l2, Math.cos(v) * l2])];
}
/** From the front, the paw's angle on a forearm at angle a2 whose projection is `len` of its length: it hangs by `hang`,
 * and on a forearm pointing at us (under 0.3 of its length on screen, where its direction swings and means nothing;
 * every pose held is over 0.4) it hangs straight down, both short of the vertical (hangRoom). */
const pawFront = (a2: number, hang: number, len: number) => {
  const h = lerpAng(a2, Math.PI / 2, hang * hangRoom(a2));
  return lerpAng(h, Math.PI / 2, (1 - smootherstep(0.1, 0.3, len)) * hangRoom(h));
};
/** In profile, how far a resting paw droops from its forearm at angle a2 (rad, toward straight down, half a radian
 * at most): all of it on a forearm level or lower, none on a raised one (reference 02: the paws hang from the wrists). */
const pawDroop = (a2: number) => clamp(lerpAng(a2, Math.PI / 2, 1) - a2, -0.5, 0.5) * smootherstep(-0.35, 0.1, Math.sin(a2));
const rotP = (p: Pt, a: number): Pt => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const addP = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const lerpP = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const dirA = (a: number): Pt => [Math.sin(a), Math.cos(a)]; // 0 down, + forward (toward +x)
const tipLength = (p: SqPose) => p.pointN > 0.5 ? 56 : 38;
const angOf = (d: Pt) => Math.atan2(d[1], d[0]);

/** Two-bone reach: the shoulder angles that put the wrist at `to` (from the shoulder), the elbow bending down/out. */
function reach2(to: Pt, l1: number, l2: number): { sh: number; el: number; d: number } {
  const dd = Math.hypot(to[0], to[1]), d = clamp(dd, 1e-3, l1 + l2 - 0.5), base = Math.atan2(to[0], to[1]); // angle from down, + toward +x
  const cosE = clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1), el = Math.PI - Math.acos(cosE);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  return { sh: base - Math.acos(cosA), el, d: dd };
}
/** An arm solved (rig units): its joints, the upper arm's and forearm's angles, the paw's, and what a reach misses by. */
type ArmSolved = { sh: Pt; elbow: Pt; wrist: Pt; a1: number; a2: number; aPaw: number; hang: number; short: number };
/** Where draw() places a held prop's anchor, along the forearm even when the paw hangs. */
const grip = (a: ArmSolved): Pt => addP(a.wrist, [Math.cos(a.a2) * SK.paw * 0.6, Math.sin(a.a2) * SK.paw * 0.6]);
/** The front view's arm (reference 01), from the same angles: a small 3D arm (out, down, toward us) projected on the picture.
 * The upper arm swings forward by sh and opens out by ab; the elbow bends by el about a hinge that `rot` turns: −
 * brings the forearm in across the chest, + out to the side (a shrug). `out` is +1 for the arm on the +x side. */
function armFront(a: ArmAngles, out: 1 | -1): { d1: Pt; d2: Pt } {
  const ab = a.ab ?? 0.16, rot = a.rot ?? -1.05;
  const u = [Math.sin(ab), Math.cos(ab) * Math.cos(a.sh), Math.cos(ab) * Math.sin(a.sh)];
  // the bend's direction with no rotation (the profile's: forward and up, square to the upper arm)
  let b0 = [0, -Math.sin(a.sh), Math.cos(a.sh)];
  const du = b0[0]! * u[0]! + b0[1]! * u[1]! + b0[2]! * u[2]!;
  b0 = [b0[0]! - du * u[0]!, b0[1]! - du * u[1]!, b0[2]! - du * u[2]!];
  const m0 = Math.hypot(b0[0]!, b0[1]!, b0[2]!) || 1; b0 = b0.map((v) => v / m0);
  // the outward direction square to both (the hinge turns toward it)
  let l = [u[1]! * b0[2]! - u[2]! * b0[1]!, u[2]! * b0[0]! - u[0]! * b0[2]!, u[0]! * b0[1]! - u[1]! * b0[0]!];
  if (l[0]! < 0) l = l.map((v) => -v);
  const b = [0, 1, 2].map((i) => Math.cos(rot) * b0[i]! + Math.sin(rot) * l[i]!);
  const f = [0, 1, 2].map((i) => Math.cos(a.el) * u[i]! + Math.sin(a.el) * b[i]!);
  return { d1: [out * u[0]!, u[1]!], d2: [out * f[0]!, f[1]!] };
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
/** the turned heads baked per character (yaw, deg): a step toward us, three-quarter (reference 02: the far eye on the
 * face's contour, the muzzle past the brow line), full front (reference 01) */
const YAWS = [62, 42, 0] as const;
// (references 01, 02, 08: a head wider than tall, its top at −180 and its widest point low, at the cheeks; the eyes an
// egg a little taller than wide, about a third of the head's height, a little more than an eye's width apart; each in
// a cream patch that hugs it; the nose at the top of a cream muzzle; an ear over each eye)
const FM = {
  eye: { phi: 48.6, r: 84, y: -94, rx: 29, ry: 32 },
  // the cream patch round an eye (reference 01, 02): not a ring of one width (two of those and a separate muzzle read
  // as goggles) but a lobe that rises over the eye like a pale brow, the eye low in it: how far it reaches past the
  // eye above and below, and at its sides toward the nose (`in`) and away from it (`out`), each [on the full front, in
  // profile] (the side of the skull that faces us shows more of it: the inner side from the front, the temple on a
  // turned head); `lean`: how far its top leans toward the nose on the full front
  patch: { up: 18, down: 3.5, in: [9, 4.5], out: [4, 12], lean: 6 },
  nose: { r: 100, y: -62, w: 28, low: 8 },
  mouth: { r: 96, y: -40 },
  ear: { phi: 100, r: 74, y: -151 },
  tuft: { r: 24, y: -176 },
  // (on the cheek under the eye's patch and outside it: half on the patch's edge it read as a smudge of the lid)
  blush: { phi: 68, r: 84, y: -42 },
};
/** A feature on the turned head: where it is, its squash across (`sx`) and, for an eye turning away, in height (`sy`),
 * how much of it shows, and which way the nose lies from it. */
interface FeatT { x: number; y: number; sx: number; sy: number; vis: number; inner: 1 | -1 }
interface FaceGeo {
  yaw: number; ps: number; pc: number; cx: number;
  /** how far the muzzle and what is on it (the nose, the mouth) stand forward of their place at the full front and in profile */
  fwd: number;
  /** [near, far] */
  eyes: FeatT[]; blush: FeatT[];
  nose: { x: number; y: number; w: number };
  mouth: { x: number; y: number; sx: number };
  ears: { x: number; y: number; rot: number; sx: number }[];
  tuft: Pt;
}
function faceGeo(yawDeg: number): FaceGeo {
  const psi = yawDeg * D2R, ps = Math.sin(psi), pc = Math.cos(psi), cx = 4 * ps;
  const at = (phi: number, r: number) => cx + r * Math.sin(phi * D2R + psi);
  const vis = (phi: number) => smootherstep(-0.04, 0.16, Math.cos(phi * D2R + psi));
  // eyes and blush face half their longitude's way (a face looks forward, not out to the sides)
  const fs = (phi: number) => Math.max(0.04, Math.cos(0.4 * phi * D2R + psi));
  // the muzzle is a wide, shallow bun: seen three-quarter it stands past the skull's contour (reference 02), seen
  // side-on it is a short snub (reference 05). One depth can't give both, so it stands forward at three-quarter
  // (by the step toward the profile it is nearly back) and, less, in the profile itself: a snub still leaves the
  // forehead's line there, with a small step under the eye
  const fwd = 14 * Math.exp(-(((yawDeg - 42) / 14) ** 2)) + 10 * smootherstep(62, 90, yawDeg);
  const noseX = at(0, FM.nose.r + fwd);
  // turned away from the full front, the snout's tip (the nose, the mouth under it) sits a little lower: at
  // three-quarter it clears the far eye (reference 02)
  const low = FM.nose.low * smootherstep(0, 0.5, ps);
  // (an eye turning away gets a little shorter as well as narrower: reference 02, 07, 08's far eyes)
  const feat = (phi: number, r: number, y: number, eye = false): FeatT => {
    // (three-quarter, the far eye sits a few units in from where its longitude puts it: there it lay on the skull's
    // contour with its lid line over the edge; now a hair of its patch's cream shows between it and the contour)
    const x = at(phi, r) - (eye && phi > 0 ? 8 * ps * pc : 0), sx = fs(phi);
    return { x, y, sx, sy: 0.84 + 0.16 * smootherstep(0.4, 0.68, sx), vis: eye ? smootherstep(-0.36, -0.12, Math.cos(phi * D2R + psi)) : vis(phi), inner: eye ? (phi < 0 ? 1 : -1) : noseX >= x ? 1 : -1 };
  };
  return {
    yaw: yawDeg, ps, pc, cx, fwd,
    eyes: [feat(-FM.eye.phi, FM.eye.r, FM.eye.y, true), feat(FM.eye.phi, FM.eye.r, FM.eye.y, true)],
    blush: [feat(-FM.blush.phi, FM.blush.r, FM.blush.y), feat(FM.blush.phi, FM.blush.r, FM.blush.y)],
    nose: { x: noseX, y: FM.nose.y + low, w: FM.nose.w },
    mouth: { x: at(0, FM.mouth.r + fwd), y: FM.mouth.y + low, sx: Math.pow(pc, 0.6) },
    ears: [-1, 1].map((sd) => {
      const th = sd * FM.ear.phi * D2R + psi;
      return { x: cx + FM.ear.r * Math.sin(th), y: FM.ear.y + 4 * ps, rot: 0.14 * Math.sin(th) - 0.3 * ps, sx: lerp(0.7, 1, pc) };
    }),
    tuft: [at(0, FM.tuft.r), FM.tuft.y],
  };
}
const GEO = YAWS.map((y) => faceGeo(y));
/** The profile as the same model sees it (yaw 90): where the silhouette's masses and the cream lie. Its eye is the
 * profile's own (a taller oval, SK.eye, EYE_P). */
const GEO_P = faceGeo(90);
/** The head's masses (head units; X across the face from its centre line, Z forward from its axis): the skull, a cheek
 * each side set low and back, the jaw under the face, the muzzle. Seen at a yaw each is an ellipse (lobeT); the head's
 * outline is their smooth union (hullPts), so the muzzle leaves the skull's contour as the head turns and the near
 * cheek swells behind it (reference 02). */
const HM = {
  skull: { X: 0, y: -94, Z: -3, rX: 106, ry: 86, rZ: 101 },
  cheek: { X: 80, y: -52, Z: -14, rX: 48, ry: 54, rZ: 52 },
  jaw: { X: 0, y: -36, Z: 40, rX: 84, ry: 40, rZ: 58 },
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
  return { skull, cheekN: lobeT(G, HM.cheek, -1), cheekF: lobeT(G, HM.cheek, 1), jaw: lobeT(G, HM.jaw), muzzle: lobeT(G, { ...HM.muzzle, Z: HM.muzzle.Z + G.fwd }) };
}
/** The bridge of the nose on a turned head, at height y: the far eye's patch lies beyond it (a gentle bow toward that
 * eye, so the patch shows as a rim round the eye's inner side, never as a patch cut by a straight line). */
const ridgeX = (G: FaceGeo, y: number) => G.cx + G.ps * (103 - 0.0075 * (y + 90) ** 2) - 12 * G.ps * G.pc;
/** The skull's edge at G's yaw: its top over x, its far side at height y. */
const skullTop = ([kx, ky, krx, kry]: Lobe, x: number) => ky - kry * Math.sqrt(Math.max(0, 1 - ((x - kx) / krx) ** 2));
const skullSide = ([kx, ky, krx, kry]: Lobe, y: number) => kx + krx * Math.sqrt(Math.max(0, 1 - ((y - ky) / kry) ** 2));
/** The head's far edge at height y: the outermost of its masses there (under the skull's middle its cheek, jaw and
 * muzzle stand out past the skull). */
const headSide = (L: ReturnType<typeof headLobes>, y: number) =>
  Math.max(...[L.skull, L.cheekF, L.jaw, L.muzzle].map((l) => (Math.abs(y - l[1]) < l[3] ? skullSide(l, y) : -Infinity)));
/** How far along a ray from (ox, oy) it leaves an ellipse (0 when it misses it). */
function rayEll(ox: number, oy: number, dx: number, dy: number, [ex, ey, a, b, rot = 0]: Lobe): number {
  const c = Math.cos(rot), s = Math.sin(rot);
  const px = (ox - ex) * c + (oy - ey) * s, py = -(ox - ex) * s + (oy - ey) * c, qx = dx * c + dy * s, qy = -dx * s + dy * c;
  const A = (qx * qx) / (a * a) + (qy * qy) / (b * b), B = 2 * ((px * qx) / (a * a) + (py * qy) / (b * b)), C = (px * px) / (a * a) + (py * py) / (b * b) - 1;
  const D = B * B - 4 * A * C;
  if (D < 0) return 0;
  const t = (-B + Math.sqrt(D)) / (2 * A);
  return t > 0 ? t : 0;
}
/** The outline of overlapping ellipses as one closed curve round (ox, oy), a point inside them: where two meet, the
 * crease between them is filled over about `k` units (a smooth maximum), so masses run into each other the way the
 * references' do (a brow dipping into the muzzle), never at a notch. */
function hullPts(ox: number, oy: number, lobes: Lobe[], k = 10, n = 144): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, dx = Math.cos(a), dy = Math.sin(a);
    let r = 0;
    for (const L of lobes) {
      const t = rayEll(ox, oy, dx, dy, L);
      if (t <= 0) continue;
      const h = r > 0 ? Math.max(0, k - Math.abs(t - r)) : 0;
      r = Math.max(r, t) + (h * h) / (4 * k);
    }
    out.push([ox + dx * r, oy + dy * r]);
  }
  return out;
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
type Stops = [number, string][];
/** Fill the current clip with an elliptical radial gradient about (x, y), radii rx × ry, turned by rot. */
function gradE(c: C2, x: number, y: number, rx: number, ry: number, stops: Stops, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [k, col] of stops) g.addColorStop(clamp(k), col);
  const R = 900 * Math.max(1, rx / ry);
  c.fillStyle = g; c.fillRect(-900, -R, 1800, 2 * R);
  c.restore();
}
/** Fill the current clip with a linear gradient from (x0, y0) to (x1, y1). */
function gradL(c: C2, x0: number, y0: number, x1: number, y1: number, stops: Stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [k, col] of stops) g.addColorStop(clamp(k), col);
  c.fillStyle = g; c.fillRect(-900, -900, 1800, 1800);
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
/** A fur mass shaded the way the references shade one: `shape` filled with the mid tone under a gentle drift (a hair
 * lighter at y0, a hair darker at y1; `drift` scales it, and it is never a glow), then its planes as crisp shapes
 * clipped to it: `planes` in the shadow tone, `lits` in the light tone, `creases` in the deep tone, in that order. */
export function furMass(c: C2, f: FurPalette, shape: Path2D, y0: number, y1: number, o: { planes?: Path2D[]; lits?: Path2D[]; creases?: Path2D[]; drift?: number } = {}) {
  const T = furTones(f), k = o.drift ?? 1;
  c.save();
  c.fillStyle = T.mid; c.fill(shape); c.clip(shape);
  gradL(c, 0, y0, 0, y1, [[0, css(f.light, 0.16 * k)], [0.45, css(f.light, 0)], [0.6, css(f.shade, 0)], [1, css(f.shade, 0.3 * k)]]);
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
/** The forelock (reference 01: one small tuft of leaf blades on the top of the skull, leaning forward), its root at
 * (x, y), `w` its squash across (a turned head): [the back blade, the middle one (the tallest), the front one], broad
 * and low, their roots overlapping so they read as one lock and never as three spikes. Not on a character with its
 * own crown tuft part (a spec with `tuft`). */
function crownBlades(x: number, y: number, w = 1): Path2D[] {
  const P = (u: number, v: number): Pt => [x + u * w, y + v];
  return [blade(P(-19, 8), P(0, 8), P(-10, -4), -0.2), blade(P(-11, 8), P(10, 8), P(7, -12), 0.24), blade(P(1, 8), P(19, 8), P(20, -4), 0.26)];
}
/** The soft points of fur at a cheek's widest place (reference 01, 02: two or three small blades of unequal size at
 * one place, pointing back and down), on the cheek's ellipse; `side` −1 its −x edge, 1 its +x edge; `n` how many (a
 * turned head's near cheek shows two). */
function cheekBlades(L: Lobe, side: 1 | -1, n = 3): Path2D[] {
  const [cx, cy, rx, ry] = L;
  const at = (a: number, k: number, out = 0): Pt => [cx + side * (rx * k + out) * Math.cos(a), cy + (ry * k + out) * Math.sin(a)];
  return ([[0.1, 9], [0.4, 7.5], [0.68, 5]] as const).slice(0, n).map(([a, len]) => blade(at(a - 0.17, 0.96), at(a + 0.15, 0.96), at(a + 0.2, 1, len), side * 0.22));
}
/** A copy of a path moved by (dx, dy). */
const moved = (p: Path2D, dx: number, dy: number) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); return q; };
/** Fill, in `col`, what of shape `a` shape `b` leaves uncovered, inside the current clip: with `b` a copy of `a`
 * shifted to one side, a crisp crescent along the other (a shadow plane, a light band). */
function fillLeft(c: C2, a: Path2D, b: Path2D | Path2D[], col: string) {
  c.save(); c.clip(a);
  // (one simple shape at a time: several in one path would uncover each other where they overlap)
  for (const s of Array.isArray(b) ? b : [b]) { const not = new Path2D(); not.rect(-900, -900, 1800, 1800); not.addPath(s); c.clip(not, 'evenodd'); }
  c.fillStyle = col; c.fillRect(-900, -900, 1800, 1800);
  c.restore();
}
/** The head's silhouette at G's yaw, its origin the neck: the skull, the cheeks low at the sides (the head's widest
 * place), the jaw's shallow curve, the muzzle (it leaves the skull's contour as the head turns), one smooth outline;
 * the cheeks' small points of fur, the forelock. */
function headOutline(G: FaceGeo, crown = true): Path2D[] {
  const L = headLobes(G), sk = L.skull;
  const pts = hullPts(sk[0], -70, [sk, L.cheekN, L.cheekF, L.jaw, L.muzzle], lerp(16, 10, G.ps));
  const tx = G.cx + FM.tuft.r * G.ps, ty = sk[1] - sk[3] * Math.sqrt(Math.max(0, 1 - ((tx - sk[0]) / sk[2]) ** 2)) + 4;
  return [smooth(pts, true, 0.5), ...cheekBlades(L.cheekN, -1, G.ps < 0.3 ? 3 : 2), ...(G.ps < 0.3 ? cheekBlades(L.cheekF, 1) : []), ...(crown ? crownBlades(tx, ty, lerp(1, 0.8, G.ps)) : [])];
}
/** What the head's painter needs of an eye: its place, its half-size as drawn there, how much of it shows. */
interface EyeSpot { x: number; y: number; rx: number; ry: number; vis: number }
const eyeSpots = (G: FaceGeo): EyeSpot[] => G.eyes.map((e) => ({ x: e.x, y: e.y, rx: FM.eye.rx * e.sx, ry: FM.eye.ry * e.sy, vis: e.vis }));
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
 * `inner`: which way the nose lies. The lids are laid over the eye in this cream, so it reaches past the eye all round. */
function patchPath(e: EyeSpot, inner: 1 | -1, ps: number): Path2D {
  const P = FM.patch, k = clamp(e.rx / FM.eye.rx, 0.5, 1), top = e.ry + P.up, bot = e.ry + P.down, pts: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU, s = Math.sin(a), dy = (s < 0 ? top : bot) * s, [uIn, uOut] = patchSpan(dy, e.rx, e.ry, ps, k);
    pts.push([e.x + inner * (Math.cos(a) >= 0 ? uIn : -uOut), e.y + dy]);
  }
  return smooth(pts, true, 0.5);
}
/** The top of the cheek under an eye and outside it, in the fur's light tone: an oval that wraps the eye's lower outer
 * side (the cream is painted over its inner part). */
const cheekLit = (e: EyeSpot, inner: 1 | -1) => ell(e.x - inner * 5, e.y + 0.62 * e.ry, e.rx + 9, e.ry + 3);
/** An eye's patch as a part of its own, origin the eye's centre, the nose toward +x (an eye of half-size rx × ry on a
 * head whose yaw's sine is `ps`): the rig lays it under an eye that has grown (wide, startled), so the lids, which are
 * cut for the eye as it is then, stay on cream. */
function paintPatch(c: C2, f: FurPalette, ps: number, rx = FM.eye.rx, ry = FM.eye.ry) {
  c.fillStyle = furTones(f).cream; c.fill(patchPath({ x: 0, y: 0, rx, ry, vis: 1 }, 1, ps));
}
/** The nose at G's yaw (reference 01: a rounded heart, deeper than a flat triangle, its point running into the
 * philtrum): turned, its near side stays whole and its far side shortens, never sheared (reference 02). */
function nosePath(G: FaceGeo): Path2D {
  const N = G.nose, k = N.w / 31, far = lerp(1, 0.42, Math.pow(G.ps, 1.5));
  const P = (x: number, y: number): Pt => [N.x + (x < 0 ? x : x * far) * k + (y > 8 ? 3 * G.ps : 0), N.y + y];
  return smooth([P(-15.5, -4.5), P(-8.5, -9), P(0, -8), P(8.5, -9), P(15.5, -4.5), P(10.5, 3.5), P(0, 9.5), P(-10.5, 3.5)], true, 0.62);
}
/** The lower face's cream at G's yaw, `near` its near eye: the muzzle's bun, and the points of the outline of the bun,
 * the chin and, turned, the lobe that joins the near eye's patch to them (paintHeadAt fills it; the lids ask where it
 * meets the cheek under the eye: LID_SEAM). */
function lowerFace(G: FaceGeo, near: EyeSpot) {
  const ps = G.ps, pc = G.pc, kF = smootherstep(0.75, 1, pc);
  const bun: Lobe = [G.cx + (HM.muzzle.Z + G.fwd - 12) * ps, lerp(-34, -31, kF), Math.hypot(lerp(66, 75, kF) * pc, 58 * ps), lerp(29, 39, kF)];
  const chin: Lobe = [G.cx + 34 * ps, -14, Math.hypot(58 * pc, 44 * ps), 24];
  // turned, the near eye's patch runs into the lower face too: at the eye's inner lower corner, the cheek under the
  // rest of the eye fur (reference 02); in profile along the patch's whole width (reference 05)
  const join: Lobe = ps > 0.95 ? [near.x + 4 * ps, -42, near.rx + 4, 22] : [near.x + 0.9 * near.rx, near.y + 0.85 * near.ry, 0.5 * near.rx, 15];
  return { kF, bun, pts: hullPts((bun[0] + chin[0]) / 2, -22, ps > 0.3 ? [bun, chin, join] : [bun, chin], 16) };
}
/** how far the shadow plane reaches in from the back of a profile's skull (head units; none on the full front), and
 * how much further up it reaches from under a turned head than the 7 units under the full front's cheeks: the two make
 * it a crescent that is widest low at the back of the head, in the nape, and runs out toward the crown and toward the
 * chin (a band of one width all round the back of the skull reads as a hood) */
const SHADE_BACK = 22, SHADE_NAPE = 9;
/**
 * The head at G's yaw, its origin the neck (reference 01 at the full front, 02 at three-quarter; the profile is the
 * same head at 90). Its eyes, lids, brows, mouth and ears are parts of their own, placed by the rig; the fur, the
 * cream and the nose are painted here. Shaded the references' way: the fur one tone, a light band over the top of the
 * skull and on the cheeks, a shadow plane round the back of the skull and thin under the cheeks, all crisp; the cream a
 * patch round each eye and the lower face (the muzzle's bun over the chin), the fur running down between the eyes to
 * the nose; a darker crescent of cream under the bun and along the chin's underside.
 */
function paintHeadAt(c: C2, f: FurPalette, G: FaceGeo, eyes: EyeSpot[], crown = true) {
  const T = furTones(f), ps = G.ps, pc = G.pc, L = headLobes(G), parts = headOutline(G, crown), head = union(...parts);
  const headAt = (dx: number, dy: number) => parts.map((p) => moved(p, dx, dy));
  const [kx, ky, krx, kry] = L.skull;
  const E = (l: Lobe, dx = 0, dy = 0, drx = 0, dry = 0) => ell(l[0] + dx, l[1] + dy, l[2] + drx, l[3] + dry);
  furMass(c, f, head, -180, 4);
  c.save(); c.clip(head);
  // light: a band over the top of the skull, thicker toward the way the face looks; the cheeks
  fillLeft(c, head, headAt(-7 * ps, 12), T.lit);
  c.fillStyle = T.lit;
  if (ps < 0.3) { c.fill(E(L.cheekN, 4, 0, -9, -12)); c.fill(E(L.cheekF, -4, 0, -9, -12)); }
  // (and on the full front the top of each cheek, under and outside its eye: reference 01. A raised lower lid is the
  // cheek come up over the eye, in the cheek's own tone: this light on the full front, the fur's mid tone on a turned
  // head, whose cheek under the eye has no light plane: a lit oval there was a ball on the cheek)
  if (ps < 0.3) eyes.forEach((e, j) => c.fill(cheekLit(e, j === 0 ? 1 : -1)));
  if (crown) {
    const tx = G.cx + FM.tuft.r * ps, ty = ky - kry * Math.sqrt(Math.max(0, 1 - ((tx - kx) / krx) ** 2)) + 4, B = crownBlades(tx, ty, lerp(1, 0.8, ps));
    c.fillStyle = T.plane; c.fill(B[0]!); c.fill(B[2]!);
    c.fillStyle = T.mid; c.fill(B[1]!);
  }
  // shadow: one broad plane round the back of the skull (a turned head's side away from the light), running thin
  // along the underside of the cheeks and the jaw
  const shade = headAt(SHADE_BACK * ps, -7 - SHADE_NAPE * ps);
  fillLeft(c, head, shade, T.plane);
  // the cream. The far eye's patch lies beyond the bridge of the nose: cut along it
  const [near, far] = eyes as [EyeSpot, EyeSpot | undefined];
  if (far && far.vis > 0.02) {
    const beyond = new Path2D();
    beyond.moveTo(ridgeX(G, -200), -200);
    for (let y = -190; y <= 0; y += 10) beyond.lineTo(ridgeX(G, y), y);
    beyond.lineTo(400, 0); beyond.lineTo(400, -200); beyond.closePath();
    c.save(); c.clip(beyond);
    c.fillStyle = T.cream; c.fill(patchPath(far, -1, 0));
    c.restore();
  }
  c.fillStyle = T.cream;
  c.fill(patchPath(near, 1, ps));
  // the lower face is one cream shape: the muzzle's bun (the nose at its top, the mouth on it) and under it the chin,
  // down to the head's lower edge, where it meets the chest's cream (reference 01: no band of fur under the muzzle).
  // On the full front (`kF`) the bun is reference 01's wide dome: it comes up to the nose's top and out under the
  // eyes' inner halves, where the patches run into it, the cheeks outside it fur
  const { kF, bun, pts: lowerPts } = lowerFace(G, near);
  const lower = smooth(lowerPts, true, 0.5), bunP = E(bun);
  c.save();
  if (kF > 0.5) {
    // the full front: the cream rises beside the nose to the eyes' inner corners, and the fur comes down between the
    // patches in a V to the nose (reference 01). The V is cut out of the lower face only: the patches stay whole
    const V = smooth([[-36, -160], [-27, -103], [-11.5, -70], [0, -60], [11.5, -70], [27, -103], [36, -160]].map(([x, y]) => [G.cx + x!, y!] as Pt), true, 0.25);
    const notV = new Path2D(); notV.rect(-900, -900, 1800, 1800); notV.addPath(V);
    c.clip(notV, 'evenodd');
    // (the cream beside the nose, wide enough to fill the corner between each patch's lower end and the bun's top and
    // tall enough to meet the patch where the V's edge leaves it: narrower, it left a small triangle of fur in that
    // corner and a ledge in the V's edge, both plain once a raised lid had taken the eye away from beside them)
    c.fill(ell(G.cx, -80, 60, 24));
  }
  c.fill(lower);
  if (ps > 0.3 && ps <= 0.95) {
    // part turned, the cream that runs down from the near eye's patch into the muzzle has one edge toward the nose:
    // the corner between the patch's edge and the lobe that joins it to the lower face is filled (it was a step
    // half-way down that cream, plain once a raised lid had taken the eye from beside it)
    const A: Pt = [near.x + patchSpan(0, near.rx, near.ry, ps, clamp(near.rx / FM.eye.rx, 0.5, 1))[0] - 0.4, near.y];
    let B: Pt | null = null, best = -Infinity;
    for (const q of lowerPts) {
      // (the lobe's own side toward the nose, not the muzzle's top beyond it)
      if (q[0] < near.x || q[0] > near.x + 1.4 * near.rx + 5 || q[1] < near.y + 0.4 * near.ry || q[1] > near.y + 1.3 * near.ry) continue;
      const k = (q[0] - A[0]) / (q[1] - A[1]);
      if (k > best) { best = k; B = q; }
    }
    if (B) {
      // (run on two units past the point it touches the lobe at, into the cream: ended on it, a nick was left there)
      const fillIn = new Path2D(), x = near.x + 0.6 * near.rx, k = 1 + 2 / Math.hypot(B[0] - A[0], B[1] - A[1]);
      const bx = A[0] + (B[0] - A[0]) * k, by = A[1] + (B[1] - A[1]) * k;
      fillIn.moveTo(A[0], A[1]); fillIn.lineTo(bx, by); fillIn.lineTo(x, by); fillIn.lineTo(x, A[1]); fillIn.closePath();
      c.fill(fillIn);
    }
  }
  // the planes, crisp: the chin's underside (the fur's shadow plane carried across the cream, thinner), a light band
  // along the top of the bun about the nose (not out along the cheek: there the cream is one field). The band thins
  // to a point at each end (cut by a round a little taller than the bun and narrower): cut square, its ends stood
  // out in the cream beside the nose once a raised cheek's lid had taken the fur away from them
  fillLeft(c, lower, headAt(SHADE_BACK * ps, -5), T.creamPlane);
  c.save(); c.clip(lower); c.clip(ell(G.nose.x - 6 * ps, bun[1], bun[2] * 0.72, bun[3] + 1.5));
  fillLeft(c, bunP, E(bun, -4 * ps, 6), T.creamLit);
  c.restore();
  c.restore();
  c.restore();
  // the nose, its small highlight on the upper side toward the light
  const nose = nosePath(G), N = G.nose, kN = N.w / 31;
  c.fillStyle = f.nose; c.fill(nose);
  c.save(); c.clip(nose); c.fillStyle = mixs(f.nose, f.deep, 0.4); c.fill(ell(N.x + 1, N.y - 9, 13 * kN, 5)); c.restore();
  c.save(); c.clip(nose); c.fillStyle = css(f.glint, 0.9); c.fill(ell(N.x + (1 + 4 * pc) * kN, N.y - 4.8, 3.4 * kN, 1.9, -0.2)); c.restore();
}
/** The turned heads (GEO) and the profile. */
function paintHeadT(c: C2, f: FurPalette, G: FaceGeo, crown = true) { paintHeadAt(c, f, G, eyeSpots(G), crown); }
function paintHead(c: C2, f: FurPalette, crown = true) {
  paintHeadAt(c, f, GEO_P, [{ x: SK.eye[0], y: SK.eye[1], rx: EYE_P.rx, ry: EYE_P.ry, vis: 1 }], crown);
}
/** The cream the lids are painted in: the eye patch's own, no darker (how far toward the cream's shadow plane each
 * would go; both 0). An upper lid in a tone of its own was a muddy tan patch over the eye, a lower one a disc inside
 * the patch. A lowered upper lid is the patch itself come down over the eye, under the eye's firm dark lid line
 * (reference 02); what tells it from a blank patch is that line and the patch's shape, a lobe and never a disc. A
 * raised lower lid is the cheek come up: the patch's cream where the cheek under the eye is cream (the profile), the
 * fur where it is fur (the turned heads and the full front: paintLidL, paintLidSeam). */
const LID_TONE = { upper: 0, lower: 0 };
/** A turned eye shut by its lid (a blink, a held shut eye): the lid's edge bows down as the eye flattens under it, by
 * this much of the eye's half-height at its middle (the lower half of a flat ellipse, the eye's own lower outline
 * come up to meet the lid), so the shut eye is a round lid over a curved lash line, never a straight bar. */
const LID_BOWL = 0.36;
const ringCream = (f: FurPalette, k: number = LID_TONE.upper) => { const T = furTones(f); return mixs(T.cream, T.creamPlane, k); };
/** The eye (reference 01, 02): a white eyeball, a big NEAR-BLACK iris toward the nose (+x) with a BROWN CRESCENT along
 * its bottom in two steps (no ring), the white a step greyer under the upper lid, a THICK DARK UPPER LID LINE
 * (thickest at the top) and a thin line round the rest. Origin its centre; `I` the iris. */
function paintEyeBall(c: C2, f: FurPalette, rx: number, ry: number, I: { dx: number; dy: number; rx: number; ry: number }) {
  const eye = ell(0, 0, rx, ry);
  c.fillStyle = f.sclera; c.fill(eye);
  c.save(); c.clip(eye);
  // the white a step greyer under the upper lid: a crisp crescent
  fillLeft(c, eye, ell(0, 0.2 * ry, rx * 1.1, ry), f.scleraShade);
  // the iris near-black, a brown crescent along its bottom in two steps (the references' eyes: no ring)
  const ir = ell(I.dx, I.dy, I.rx, I.ry);
  c.fillStyle = f.eye; c.fill(ir);
  fillLeft(c, ir, ell(I.dx, I.dy - 0.3 * I.ry, I.rx * 1.05, I.ry * 0.92), f.iris);
  fillLeft(c, ir, ell(I.dx, I.dy - 0.13 * I.ry, I.rx * 1.01, I.ry * 0.97), f.irisRing);
  c.restore();
  // a thin dark contour all round that swells into the upper lid: thickest at the top (about a ninth of the eye's
  // height), still heavy down the eye's outer side (−x), run out at the bottom and toward the nose (reference 01, 02)
  c.strokeStyle = f.lid; c.lineWidth = 1.5; c.stroke(eye);
  fillLeft(c, ell(0, 0, rx + 0.9, ry + 0.9), ell(1.5, 0.1 * ry, rx - 0.9, 0.92 * ry - 0.2), f.lid);
}
/** The eye's glints, about the iris's centre: one main highlight up on the light's side (about a sixth of the eye's
 * height), a small second one low on the other side (reference 01, 02). `k` their size. */
function paintGlints(c: C2, f: FurPalette, x: number, y: number, k = 1) {
  c.fillStyle = f.glint; c.fill(ell(x + 6.6 * k, y - 9.6 * k, 5.1 * k, 5.6 * k, 0.2));
  c.fill(ell(x - 7.2 * k, y + 10 * k, 2.3 * k, 2.3 * k));
}
/** the profile eye's size (head units: a taller oval, reference 05) and its iris, forward toward the nose */
const EYE_P = { rx: 26, ry: 35.5 }, IRIS_P = { dx: 3.8, dy: 1.6, rx: 21, ry: 30.2 };
/** the turned views' iris (toward the nose, a little low: the white shows as a crescent on the eye's outer side) */
const IRIS_T = { dx: 5.2, dy: 3.4, rx: 23.4, ry: 27.6 };
/** Three-quarter, the near eye's iris stays on its outer side (the eyes meet the viewer) until a look the way the face
 * points (Expr.lookX) passes this; from there it is on the nose's side. */
const MEET_LOOK = 0.24;
function paintEye(c: C2, f: FurPalette) {
  // origin: the eye's centre (facing right): the eyeball, its glints up and ahead (the profile has one eye: baked in)
  paintEyeBall(c, f, EYE_P.rx, EYE_P.ry, IRIS_P);
  paintGlints(c, f, IRIS_P.dx, IRIS_P.dy - 2, 1.08);
}
/** The turned views' eye: the eyeball with its iris toward +x (the rig turns each eye's iris toward the nose). */
function paintEyeT(c: C2, f: FurPalette) { paintEyeBall(c, f, FM.eye.rx, FM.eye.ry, IRIS_T); }
/** The turned views' glints, origin the iris's centre (a part of their own: the rig mirrors the far eye, and the
 * highlight stays on the same side in both). */
function paintGlintT(c: C2, f: FurPalette) { paintGlints(c, f, 0, 0); }
/** The lash (reference 02, 07, 08: a small flick at the eye's outer corner), origin where the upper lid's line ends,
 * pointing out (+x) and up. */
function paintLash(c: C2, f: FurPalette) {
  const p = new Path2D();
  p.moveTo(-3.5, -1.9); p.quadraticCurveTo(4.5, -2.4, 9.6, -8.4); p.quadraticCurveTo(6.8, -1.2, -2.5, 2.2); p.closePath();
  c.fillStyle = f.lid; c.fill(p);
}
/** A brow (reference 02, 05, 07, 08: a short dark stroke above the eye's cream patch), origin its middle, ±15 long: round
 * and thickest at its inner end (−x, toward the nose), arching and tapering to the outer end. (A thin even crescent
 * echoed the eye's own top, so over a lowered lid it read as the eye's outline showing through.) */
function paintBrow(c: C2, f: FurPalette) {
  const p = new Path2D();
  p.moveTo(-12.5, 3.4); p.quadraticCurveTo(-16.5, 1.2, -14.2, -2.2); p.quadraticCurveTo(-2, -9.6, 15, 0.6);
  p.quadraticCurveTo(-1, -2.6, -12.5, 3.4); p.closePath();
  c.fillStyle = mixs(f.lid, f.deep, 0.3); c.fill(p);
}
/** An upper lid, its origin the middle of its lower edge: the top half of a disc (radius 30) in the patch's cream; the
 * rig scales it to span the eye's top down to the lid's edge. */
function paintLidU(c: C2, col: string) {
  const p = new Path2D(); p.ellipse(0, 0, 30, 30, 0, Math.PI, TAU); p.closePath();
  c.fillStyle = col; c.fill(p);
}
/** The profile's upper lid for a worried or sad look (the lids' inner corners up) ARCHES: its edge rises toward the
 * brow in the middle, so the eye keeps a round top that droops toward the back, a lifted brow, never the wedge a
 * straight slanted edge cuts (side-on that reads as a glare). The rig builds it from the straight lid, its edge raised
 * to the arch's top, and these HORNS under it (origin the middle of the chord between the arch's ends, ±30 wide): the
 * region between that chord's level raised by ARCH_HB and an arc from end to end peaking there, scaled to the arch's
 * height (the arch stays the same height however deep the lid is). */
const ARCH_HB = 10;
function paintLidHorns(c: C2, col: string) {
  const p = new Path2D(); p.moveTo(-30, 0); p.quadraticCurveTo(0, -2 * ARCH_HB, 30, 0); p.lineTo(30, -ARCH_HB - 1.5); p.lineTo(-30, -ARCH_HB - 1.5); p.closePath();
  c.fillStyle = col; c.fill(p);
}
/** the arch's height (head units) at full weight */
const ARCH_H = 11;
/** A raised lower lid's upper edge is an arch about the eye's middle. Raised all the way, its top is this far up the
 * eye (in the eye's half-heights from its centre) and it falls LID_DROP of the eye's half-height over the eye's
 * half-width and 3.5: it runs just inside the eye's thick upper lid line (paintEyeBall), which is then all that shows
 * of the eye, a dark arc that thins to its ends. */
const LID_ARC = -0.845, LID_DROP = 0.554;
/** A lower lid, its origin the ends of its upper edge: the edge an arch rising 12 (so the raised lid leaves a crescent
 * eye), the bottom half of a disc below. */
function paintLidL(c: C2, col: string) {
  const p = new Path2D(); p.moveTo(-30, 0); p.quadraticCurveTo(0, -24, 30, 0); p.ellipse(0, 0, 30, 30, 0, 0, Math.PI); p.closePath();
  c.fillStyle = col; c.fill(p);
}
/** The cream beside a cheek's raised lid, toward the nose: the corner of a 30 x 30 square (the corner at the origin,
 * the square up and toward the cheek, -x) left outside the quarter round that joins the square's two far ends. The
 * rig stretches it from the point where the lower face's cream meets the cheek under the eye's patch (LID_SEAM) up to
 * the end of the lid's dark arc: the lid's fur ends in that round, as a cheek does, and runs into the muzzle's
 * outline. (Painted into the lid's own drawing, that edge stretched with the lid: a step half-way up a lid part of the
 * way up. A straight edge from the eye's inner corner made the risen cheek a pad with a hard side.) */
function paintLidSeam(c: C2, col: string) {
  c.fillStyle = col;
  c.beginPath(); c.moveTo(-30, 0); c.ellipse(-30, -30, 30, 30, 0, Math.PI / 2, 0, true); c.lineTo(1, -30); c.lineTo(1, 1); c.lineTo(-30, 1); c.closePath(); c.fill();
}
/** Where the lower face's cream meets the cheek's fur just under the near eye's patch, on each turned head (GEO's
 * order): `x`, how far toward the nose from the eye's centre (head units). The same on the full front's other eye.
 * Where that meeting is on the steep side of the lobe that joins the patch to the lower face (three-quarter), the
 * point is the corner at that side's foot, `below` the level under the patch: a raised lid's edge runs into the
 * muzzle's outline there (ended higher, on the lobe's side, it left that side as a step under it). */
const LID_SEAM = GEO.map((G) => {
  const near = eyeSpots(G)[0]!, y = near.y + near.ry + FM.patch.down + 1.5, pts = lowerFace(G, near).pts;
  let x = Infinity, below = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    if (a[1] === b[1] || (a[1] - y) * (b[1] - y) > 0) continue;
    const xi = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
    if (xi >= x) continue;
    const foot = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? (a[1] > b[1] ? a : b) : null;
    x = foot ? foot[0] : xi; below = foot ? foot[1] - y : 0;
  }
  return { x: x - near.x, below };
});
/** A lid's edge line (a bar, origin its centre, ±29): the eye's THICK DARK upper lid line carried down with the lid. */
function paintLidLine(c: C2, f: FurPalette) {
  c.strokeStyle = f.lid; c.lineWidth = 3.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-29, 0); c.lineTo(29, 0); c.stroke();
}
function paintMouth(c: C2, f: FurPalette) {
  c.fillStyle = f.mouthIn;
  c.fill(smooth([[-14, -6], [4, -8], [14, -2], [8, 10], [-6, 12], [-14, 4]], true, 0.6));
  c.fillStyle = css(f.inner, 0.95);
  c.fill(ell(0, 6, 7, 4, 0));
}
/** The closed mouth is ONE line (reference 01, 02: opaque, in the nose's dark brown, round ends, a little thinner
 * toward them), drawn by the rig from short pieces (paintMouthSeg) along a curve. Every mouth is a curve of the same
 * kind (a cubic's four points), so a face between two expressions has one line between their two shapes, never two
 * faint ones. The turned views, origin the middle of the lips: half the mouth (the other half mirrors it) for the
 * neutral face (a shallow curve, its end barely up), a smile, a flat line, the worried wave, a frown. */
type MouthKey = 'w' | 'smile' | 'flat' | 'wavy' | 'frown';
type Lip = Record<MouthKey, [Pt, Pt, Pt, Pt]>;
const LIP_T: Lip = {
  w: [[0, 0], [3, 6.5], [13.5, 7.5], [19.5, 0.5]],
  smile: [[0, 0], [4, 10], [20, 12], [27, -4.5]],
  flat: [[0, 2], [5, 2.4], [10, 2.2], [14.5, 1.5]],
  wavy: [[0, 5.6], [5, 5.6], [8.5, -5], [17, 3]],
  frown: [[0, 2.5], [5, 2.5], [11, 4.5], [16, 9]],
};
/** The profile's, origin the nose's lower front (SK.lip): down from the nose, then back along the cheek (−x), its end a
 * little upturned (reference 05). (Side-on a wavy line doesn't read: the worried mouth is the lips just parted, a part
 * of its own, paintMouthWavyP, and the line under it only the step down from the nose.) */
const LIP_P: Lip = {
  w: [[0, 0], [-1.5, 10.5], [-10, 13.5], [-17, 11.5]],
  smile: [[0, 0], [-2, 13], [-20, 19], [-32, 6]],
  flat: [[0, 0], [-1, 10.5], [-6, 12], [-23, 12]],
  wavy: [[0, 0], [-0.5, 4], [-1.5, 8], [-2.5, 10]],
  frown: [[0, 0], [-2, 11.5], [-13, 10.5], [-24, 20]],
};
/** how many pieces a lip's line is drawn in; a piece's length between its round ends (paintMouthSeg); the line's
 * thickness (head units: about a hundredth of the head's width) */
const LIP_N = 8, LIP_SEG = 4, LIP_W = 2.9;
/** A lip's curve between expressions: the mouths' cubics mixed by weight, as LIP_N + 1 points. */
function lipPts(lip: Lip, mw: [MouthKey, number][]): Pt[] {
  const P = [[0, 0], [0, 0], [0, 0], [0, 0]] as [Pt, Pt, Pt, Pt];
  let sum = 0;
  for (const [k, w] of mw) { sum += w; lip[k].forEach((q, i) => { P[i]![0] += w * q[0]; P[i]![1] += w * q[1]; }); }
  const s = 1 / (sum || 1), out: Pt[] = [];
  for (let i = 0; i <= LIP_N; i++) {
    const t = i / LIP_N, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    out.push([(a * P[0][0] + b * P[1][0] + d * P[2][0] + e * P[3][0]) * s, (a * P[0][1] + b * P[1][1] + d * P[2][1] + e * P[3][1]) * s]);
  }
  return out;
}
/** A piece of the mouth's line, origin its middle: a short bar with round ends. */
function paintMouthSeg(c: C2, f: FurPalette) {
  c.strokeStyle = f.nose; c.lineWidth = LIP_W; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-LIP_SEG / 2, 0); c.lineTo(LIP_SEG / 2, 0); c.stroke();
}
/** The profile's worried mouth, origin SK.lip: the lips just parted, the corner pulled down and back. */
function paintMouthWavyP(c: C2, f: FurPalette) {
  c.strokeStyle = f.nose; c.lineCap = 'round'; c.lineJoin = 'round';
  const m = new Path2D(); m.moveTo(-1.5, 9.5); m.bezierCurveTo(-7, 8.5, -12.5, 10.5, -17, 15.5); m.quadraticCurveTo(-19.5, 19.5, -15.5, 18.5);
  m.bezierCurveTo(-11.5, 16.5, -7, 15.5, -2.5, 14.5); m.closePath();
  c.fillStyle = f.mouthIn; c.fill(m);
  c.save(); c.clip(m); c.fillStyle = css(f.inner, 0.9); c.fill(ell(-7, 15.5, 5, 2.6, -0.25)); c.restore();
  c.lineWidth = 2.2; c.stroke(m);
}
/** The turned views' open mouths, origin the middle of the lips: a grin (a D under the philtrum, its inside dark with
 * the tongue: reference 08's coral squirrel) and a round 'o'. */
function paintOpenT(c: C2, f: FurPalette, round: boolean) {
  c.strokeStyle = f.nose; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -2); c.stroke();
  const m = round ? ell(0, 7, 9, 11) : (() => { const p = new Path2D(); p.moveTo(-22, -3); p.quadraticCurveTo(0, 3, 22, -3); p.bezierCurveTo(20, 20, -20, 20, -22, -3); p.closePath(); return p; })();
  c.fillStyle = f.mouthIn; c.fill(m);
  c.save(); c.clip(m); c.fillStyle = f.inner; c.fill(round ? ell(0, 15, 7, 5) : ell(0, 16, 12, 6)); c.restore();
}
/** The cheek's blush (reference 07, 08): a soft rosy oval. */
function paintBlush(c: C2, f: FurPalette) { gradE(c, 0, 0, 16, 9.5, [[0, f.blush], [0.6, css(f.blush, 0.85)], [1, css(f.blush, 0)]]); }
/** A leaf pointing up, its base at (dx, dy) (half-width b, rounded under), widest (half-width w) at height h, its
 * edges running nearly straight from there to a pointed tip at height len (tx across). */
function leaf(b: number, w: number, h: number, len: number, tx = 0, dx = 0, dy = 0): Path2D {
  const p = new Path2D(), ys = -h - 0.16 * (len - h) + dy, ym = -h - 0.5 * (len - h) + dy, yt = -len + 0.07 * (len - h) + dy, x = tx + dx;
  p.moveTo(dx - b, 6 + dy);
  p.bezierCurveTo(dx - w - 3, -0.3 * h + dy, dx - w - 2.5, -0.74 * h + dy, dx - w + 2, ys);
  p.bezierCurveTo(dx - w + 6.5, ym, x - 0.27 * w, yt, x, -len + dy);
  p.bezierCurveTo(x + 0.27 * w, yt, dx + w - 6.5, ym, dx + w - 2, ys);
  p.bezierCurveTo(dx + w + 2.5, -0.74 * h + dy, dx + w + 3, -0.3 * h + dy, dx + b, 6 + dy);
  p.quadraticCurveTo(dx, 13 + dy, dx - b, 6 + dy);
  p.closePath();
  return p;
}
/** An ear, its origin the base, pointing up (references 01, 02, 08): a tall LEAF, more than half the head's height,
 * wide at its base and widest low down, its edges nearly straight to a pointed tip that carries a small tuft (two short
 * blades of the ear's own fur). Seen from the front (`far` false): its back in the fur with a light band along the back
 * edge (−x); the hollow a darker warm rust; the front edge folded over the hollow, in the fur (+x), a dark crescent
 * under the fold and low in the hollow; flat tones, crisp edges. Seen from behind (`far`: the far ear in profile): the
 * fur and one shadow plane, no hollow. */
const EAR = { b: 30, w: 39, h: 34, len: 112, tip: -8 };
/** How far the ear's hollow goes from the palette's `ear` toward its `inner` (reference 01, 02: a warm hollow lighter
 * than the fold's shadow in it, where the rust alone made the hollow and its fold one dark field at a viewer's size). */
const EAR_HOLLOW = 0.3;
function paintEar(c: C2, f: FurPalette, far: boolean) {
  const T = furTones(f), L = EAR.len, tx = EAR.tip, outer = leaf(EAR.b, EAR.w, EAR.h, L, tx);
  c.fillStyle = T.mid; c.fill(outer);
  c.fill(blade([tx - 7, -L + 16], [tx + 1, -L + 8], [tx - 7.5, -L - 11], 0.16)); c.fill(blade([tx - 1, -L + 9], [tx + 6, -L + 17], [tx + 5, -L - 6], -0.12));
  if (far) { fillLeft(c, outer, leaf(EAR.b, EAR.w, EAR.h, L, tx, 9, -9), T.plane); return; }
  fillLeft(c, outer, leaf(EAR.b, EAR.w, EAR.h, L, tx, 4.5, 3), T.lit);
  const inner = leaf(18, 28.5, 30, L - 15, tx, -2.5, -1);
  const fold = (dx: number) => { const p = new Path2D(); p.moveTo(dx + tx - 1, -L + 6); p.bezierCurveTo(dx + 11, -0.65 * L, dx + 13, -0.3 * L, dx + 3, 12); p.lineTo(60, 12); p.lineTo(60, -L + 6); p.closePath(); return p; };
  // the hollow, painted only where it shows (the fold over it is the ear's own fur, already there: painted over a
  // whole hollow, the hollow's edge showed through as a dark hairline along the fold's far edge)
  const open = new Path2D(); open.rect(-900, -900, 1800, 1800); open.addPath(fold(0));
  c.save(); c.clip(inner); c.clip(open, 'evenodd');
  c.fillStyle = mixs(f.ear, f.inner, EAR_HOLLOW); c.fillRect(-900, -900, 1800, 1800);
  c.fillStyle = f.earFold; c.fill(fold(-7)); c.fill(ell(-5, 6, 19, 15));
  c.restore();
}
/** The crown tuft (a character's own mark: a spec with `tuft`): three filled blades on the crown, origin their root,
 * pointing up, the back one in the shadow tone, the front one in the light. */
function paintTuft(c: C2, f: FurPalette) {
  const T = furTones(f);
  c.fillStyle = T.plane; c.fill(blade([-18, 6], [-3, 6], [-16, -34], -0.16));
  c.fillStyle = T.lit; c.fill(blade([3, 6], [18, 6], [18, -38], 0.2));
  c.fillStyle = T.mid; c.fill(blade([-9, 6], [9, 6], [1, -54], 0.1));
}
/** Points scaled across by the body's width. */
const slimX = (pts: Pt[], slim: number): Pt[] => pts.map(([x, y]) => [x * slim, y] as Pt);
/** The hind paws' tone: a step darker than the lit fur (reference 01, 02: they read as their own shapes against the
 * haunch). A forepaw grades to nearly this at its fingers from the arm's own tone at its wrist (paintPaw). */
const pawTone = (f: FurPalette) => { const T = furTones(f); return mixs(T.mid, T.plane, 0.62); };
/** The dark lines between fingers and toes. */
const digitTone = (f: FurPalette) => mixs(f.deep, f.lid, 0.3);
/** A tapered line (a filled wedge, thickest at `k` of the way, to a point at both ends) through three points: a
 * crease, the line between two fingers. */
function wedge(a: Pt, m: Pt, b: Pt, w: number, k = 0.45): Path2D {
  const at = (u: number): Pt => { const v = 1 - u; return [v * v * a[0] + 2 * u * v * m[0] + u * u * b[0], v * v * a[1] + 2 * u * v * m[1] + u * u * b[1]]; };
  const L: Pt[] = [], R: Pt[] = [], n = 10;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = at(u), q = at(Math.min(1, u + 0.01)), q0 = at(Math.max(0, u - 0.01));
    const tx = q[0] - q0[0], ty = q[1] - q0[1], m2 = Math.hypot(tx, ty) || 1;
    const h = 0.5 * w * (u < k ? Math.sin((Math.PI / 2) * (u / k)) : Math.cos((Math.PI / 2) * ((u - k) / (1 - k))));
    L.push([p[0] - (ty / m2) * h, p[1] + (tx / m2) * h]); R.push([p[0] + (ty / m2) * h, p[1] - (tx / m2) * h]);
  }
  const p = new Path2D();
  L.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  for (let i = n; i >= 0; i--) p.lineTo(R[i]![0], R[i]![1]);
  p.closePath();
  return p;
}
/** The body's drift, top to bottom (rig units from the seat point): every fur mass that lies on the body at rest takes
 * the same one, so a haunch drawn over the torso shows no seam where their edges meet. */
const BODY_Y: [number, number] = [-236, 14];
const BODY_DRIFT = 0.7;

/** The body from the side (facing right), its origin the seat point (the floor 16 under it): ONE pear, torso and
 * haunch in a single curve: narrow rounded shoulders under the head, the back swelling to the rump and the belly
 * forward to their widest two thirds of the way down, a slight tuck to a flat base. Behind the neck the back runs on
 * up under the head, a full nape that stays behind the tail's edge all the way: when the head nods or the body leans,
 * what shows between the head and the tail is the back, never a chink of the backdrop. */
function bodyShape(slim: number): Path2D {
  return smooth(slimX([
    [12, -243], [54, -229], [76, -197], [86, -150], [97, -100], [101, -56], [91, -17], [64, 6], [22, 13], [-40, 14],
    [-78, 6], [-96, -22], [-99, -60], [-92, -104], [-77, -150], [-59, -194], [-42, -228], [-18, -243],
  ], slim), true, 0.5);
}
/** The side body's form shadow: one crescent down the back from the nape, which runs out where it meets the top of
 * the haunch (drawn over it at rest: the haunch is told from the torso by this shadow behind it, and its own light
 * above), and the body under the haunch, well inside the haunch's edge: what a stride's swing of the haunch
 * uncovers behind it is shadow, and ahead of it the fur's own tone. */
const bodyBackPlane = (slim: number) => smooth(slimX([[-8, -252], [-34, -212], [-54, -170], [-62, -140], [-59, -119], [-48, -104], [-30, -94], [-14, -80], [-6, -56], [-6, -20], [-10, 10], [-10, 40], [-130, 40], [-130, -252]], slim), true, 0.5);
/** The same shadow as the back's fur takes it: a crescent INSIDE the back from the nape to the rump, a little further
 * into the body, the back's own edge left in the fur's tone for a strip (the light that comes round a form's far
 * side). With the shadow run out to the edge, the back and the tail behind it were two dark fields either side of
 * the contour, and at a viewer's size the figure and its tail were one mass with a groove in it; the edge strip is
 * the figure's lit contour against the tail's shadow. Below the rump's widest part it runs out to the contour, as it
 * did (the body under and behind the haunch). */
const bodyBackCore = (slim: number) => smooth(slimX([[-6, -250], [-26, -214], [-44, -172], [-52, -140], [-52, -119], [-46, -104], [-30, -94], [-14, -80], [-6, -56], [-6, -20], [-10, 10], [-10, 40], [-130, 40], [-130, -6], [-92, -40], [-88, -78], [-81, -112], [-69, -150], [-53, -191], [-37, -225], [-18, -244]], slim), true, 0.5);
function paintBody(c: C2, f: FurPalette, slim: number) {
  const T = furTones(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const body = bodyShape(slim);
  furMass(c, f, body, BODY_Y[0], BODY_Y[1], { planes: [bodyBackCore(slim)], drift: BODY_DRIFT });
  c.save(); c.clip(body);
  // the cream: the body's front from the throat to the floor, itself the front contour; its rear edge an S (two soft
  // points of fur on the chest, then back over the belly to the front of the haunch), so it still shows past a resting arm
  const belly = S([
    [48, -250], [44, -214], [43, -202], [33, -189], [40, -182], [30, -167], [36, -160], [31, -130], [22, -98], [15, -66], [11, -36], [12, -8], [28, 16],
    [60, 34], [140, 34], [140, -250],
  ]);
  c.fillStyle = T.cream; c.fill(belly);
  c.save(); c.clip(belly);
  // its lit lobe toward the front, its underside a crisp step down where it turns under to the floor
  c.fillStyle = T.creamLit; c.fill(S([[62, -214], [90, -176], [101, -120], [105, -70], [98, -30], [76, -18], [52, -28], [40, -60], [42, -104], [50, -150], [54, -190]]));
  c.fillStyle = T.creamPlane; c.fill(S([[6, 4], [36, -6], [66, -13], [96, -28], [140, -40], [140, 40], [0, 40]]));
  c.restore();
  c.restore();
}
/** The body from behind, three-quarter (facing right: the head turns right), its origin the seat point: the round
 * back narrowing to the shoulders, the wide rump on the seat, the near haunch a lobe low on the front side. */
function backShape(slim: number): Path2D {
  return union(smooth(slimX([
    [-104, -40], [-108, -112], [-94, -170], [-62, -218], [-14, -246], [36, -249], [76, -232], [102, -200], [116, -164], [114, -124],
    [115, -66], [102, -8], [40, 13], [-44, 13], [-94, 0],
  ], slim), true, 0.5), ell(-6 * slim, -22, 112 * slim, 28));
}
function paintBack(c: C2, f: FurPalette, slim: number) {
  const T = furTones(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const body = backShape(slim);
  // lit from the front-right (the screen, the lamp): the form shadow one crescent down the far side of the back and
  // under the rump
  // (a crescent inside the back's far side, the far edge itself left in the fur's tone: bodyBackCore)
  const far = S([[-30, -252], [-48, -214], [-66, -160], [-72, -100], [-66, -50], [-44, -18], [-10, -4], [30, 2], [30, 30], [-150, 30], [-150, -14], [-97, -44], [-99, -84], [-98, -116], [-87, -164], [-60, -206], [-36, -234]]);
  furMass(c, f, body, -248, 14, { planes: [far], drift: BODY_DRIFT });
  c.save(); c.clip(body);
  // the near haunch: a big lobe on the lower front third, the body's own tone, told by a light crescent along its
  // top, the shadow tone under it and a crease where it tucks into the body behind
  const haunch = S([[4, -34], [10, -66], [32, -92], [68, -103], [102, -92], [132, -66], [132, -18], [104, 2], [64, 9], [24, -2]]);
  c.fillStyle = T.mid; c.fill(haunch);
  c.save(); c.clip(haunch);
  c.fillStyle = T.lit; c.fill(S([[18, -76], [34, -94], [68, -104.5], [102, -93.5], [126, -72], [106, -82], [70, -93], [40, -84], [24, -68]]));
  c.fillStyle = T.plane; c.fill(S([[0, -20], [26, -6], [62, 0], [100, -8], [126, -26], [140, -10], [130, 24], [0, 24]]));
  c.restore();
  c.fillStyle = T.crease; c.fill(wedge(slimX([[26, -88]], slim)[0]!, slimX([[5, -70]], slim)[0]!, slimX([[5, -30]], slim)[0]!, 5, 0.5));
  // the top of the shoulder the arm grows from, catching the light
  c.fillStyle = T.lit; c.fill(S([[60, -246], [84, -230], [104, -200], [117, -166], [108, -168], [96, -196], [78, -220], [58, -234]]));
  // a sliver of the cream chest along the front, from under the chin down to the lap: what shows of it between the
  // chin and the arm (wider under the chin, where the arm leaves it open)
  c.fillStyle = T.cream; c.fill(S([[66, -244], [82, -214], [93, -184], [99, -152], [103, -120], [106, -92], [126, -86], [140, -160], [120, -248]]));
  c.restore();
}
/** The body from the front (reference 01), its origin the seat point: ONE pear, the shoulders about half as wide as
 * the haunches and starting under the cheeks, widest two thirds of the way down, a tuck to a flat base. The haunches
 * are shapes inside it (paintThighFront), their outer edge this outline. */
const FRONT_R: Pt[] = [[34, -236], [57, -219], [67, -196], [73, -170], [82, -146], [97, -122], [113, -100], [123, -80], [125.5, -62], [122, -40], [113, -19], [97, -2], [76, 9], [54, 13]];
function frontShape(slim: number): Path2D {
  return smooth(slimX([[0, -238], ...FRONT_R, [0, 13], ...FRONT_R.map(([x, y]) => [-x, y] as Pt).reverse()], slim), true, 0.5);
}
function paintFront(c: C2, f: FurPalette, slim: number) {
  const T = furTones(f), S = (pts: Pt[], t = 0.5) => smooth(slimX(pts, slim), true, t);
  const mir = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [-x, y] as Pt);
  const body = frontShape(slim);
  // the form shadow: each flank where it turns under between the elbow and the haunch's top
  const flank: Pt[] = [[66, -150], [76, -124], [92, -104], [112, -88], [140, -80], [140, -150]];
  furMass(c, f, body, BODY_Y[0], BODY_Y[1], { planes: [S(flank), S(mir(flank))], drift: BODY_DRIFT });
  c.save(); c.clip(body);
  // the cream: a teardrop from the throat, about 0.6 of the shoulders at the chest and near half the haunches at the
  // belly, down to the floor between the hind paws; two soft points of fur on each side of the chest
  const edge: Pt[] = [[30, -240], [36, -214], [38, -202], [46, -190], [40, -183], [48, -169], [42, -161], [45, -132], [53, -100], [58, -68], [58, -36], [52, -10], [44, 8], [40, 30]];
  const belly = S([...edge, ...mir(edge).reverse()]);
  c.fillStyle = T.cream; c.fill(belly);
  c.save(); c.clip(belly);
  // its lit lobe (the middle, toward the light), its underside a crisp step down where it turns under to the floor
  c.fillStyle = T.creamLit; c.fill(S([[0, -200], [20, -194], [31, -160], [40, -116], [44, -76], [38, -42], [22, -24], [0, -20], [-22, -24], [-38, -42], [-44, -76], [-40, -116], [-31, -160], [-20, -194]]));
  c.fillStyle = T.creamPlane; c.fill(S([[-66, -8], [-36, -2], [0, 2], [36, -2], [66, -8], [90, 40], [-90, 40]]));
  c.restore();
  c.restore();
}
/** The shadow an arm throws on the body: how far under the arm it falls (× the arm's radius there: back, down), where
 * along the arm it comes in (none at the shoulder), the paw's rounds (along the paw, radius) and how much darker what
 * the character wears is in it (a multiply, a plain darker step: the fur's own warm one turned a white stripe pink);
 * `tail`: how much further down it falls on the tail, which is further behind the arm than the body is. */
const ARM_CAST = { dx: -0.1, dy: 0.42, from: [0.12, 0.55] as const, paw: [[12, 18], [25, 17.5], [34, 11]] as const, gear: [0.7, 0.62, 0.64] as [number, number, number], tail: 1.5 };
/** How much darker the body is in an arm's shadow (a multiply on its baked art, per channel): between the fur's step
 * down to its shadow plane and the cream's to its own, nearer the cream's (0.7 of it), so the one shadow sits right on
 * both, in every fur (a warm step on amber, a cool one on grey): on the pale cream the shadow's hue is what shows, and
 * halfway to the fur's redder step it was a pink smear beside the cream's own shadow; on the fur it is a little lighter
 * than the plane. Worked out once per fur. */
const ARM_CAST_TINTS = new WeakMap<object, [number, number, number]>();
function armCastTint(f: FurPalette): [number, number, number] {
  let t = ARM_CAST_TINTS.get(f);
  if (!t) {
    const T = furTones(f), a = lin(T.mid), b = lin(T.plane), c = lin(T.cream), d = lin(T.creamPlane);
    t = [0, 1, 2].map((i) => clamp(0.3 * (b[i]! / Math.max(0.01, a[i]!)) + 0.7 * (d[i]! / Math.max(0.01, c[i]!)), 0.35, 1)) as [number, number, number];
    ARM_CAST_TINTS.set(f, t);
  }
  return t;
}
/** The contact shadow's core (rig units): its half height, its soft edge, its strength, how much darker than the look's shadow. */
const CONTACT_CORE = { ry: 7.5, feather: 5, alpha: 1, dark: 0.3 };
/** A disc of the arm's tube (radius 34, scaled per frame): the shadow tone's and the fur's own. As large as the arm
 * is ever drawn (the shoulder's radius on a stretched reach) and no larger: the front body's box is as wide as the
 * haunches, and with larger discs a character's parts take a row more of its atlas. */
const DISC_R = 34;
/** how much of the arm's width its shadow band takes at most (the side turned from the light) */
const ARM_SHADE = 0.34;
/** where along the arm (0 the shoulder, 1 the wrist) the band comes in (from, to) and tapers out (from, to), in
 * profile and from the front */
const ARM_BAND = { side: [0.04, 0.34, 0.72, 0.98], front: [0.06, 0.3, 0.86, 1] } as const;
function paintDisc(c: C2, col: string) { c.fillStyle = col; c.fill(ell(0, 0, DISC_R, DISC_R)); }
/** A forepaw (origin the wrist, along +x): the arm's own tone at its heel, so the limb runs into it with no seam, a
 * step darker toward the fingers; its heel a round of the wrist's own radius about the wrist (so it turns there,
 * drooping, with no notch). At rest a rounded mitten: three finger lobes at its
 * end, told apart by two short curved dark lines that run back from the notches between them (reference 01, 02).
 * Pointing, a fist with the index out as one rounded taper (its end where joints().tip is) and two curled fingers
 * under it in the shadow tone. */
function paintPaw(c: C2, f: FurPalette, pointing: boolean) {
  const T = furTones(f), line = digitTone(f);
  const tone = c.createLinearGradient(-2, 0, 30, 0); tone.addColorStop(0, T.mid); tone.addColorStop(1, mixs(T.mid, T.plane, 0.55));
  if (!pointing) {
    // (the same above and below its axis: the rig turns it any way round, hanging from either arm)
    const half: Pt[] = [[-11.7, -11.7], [0, -16.6], [12, -18.6], [24, -19], [33, -18], [38.6, -15.6], [40.6, -12], [39.4, -8.4], [36.2, -6.7], [39.8, -5.2], [42.6, -2.7]];
    const paw = smooth([[-16.5, 0], ...half, [43, 0], ...half.map(([x, y]) => [x, -y] as Pt).reverse()], true, 0.5);
    c.fillStyle = tone; c.fill(paw);
    c.fillStyle = line;
    for (const k of [-1, 1]) c.fill(wedge([24.5, 7.2 * k], [31, 7.9 * k], [36.8, 6.7 * k], 2.1, 0.7));
    return;
  }
  const fist = smooth([[-16.5, 0], [-11.7, -11.7], [0, -16.6], [10, -17.6], [20, -15.5], [27, -10], [30, -2], [32.5, 5], [31, 11], [27.5, 13.5], [28.5, 17.5], [22.5, 20.5], [10, 19.6], [0, 16.6], [-11.7, 11.7]], true, 0.5);
  const finger = smooth([[14, -11.5], [30, -10.6], [44, -8], [52.6, -4.6], [56.4, 0], [53.4, 4], [45, 5.6], [32, 5.8], [18, 6.6]], true, 0.5);
  c.fillStyle = tone; c.fill(union(fist, finger));
  c.save(); c.clip(fist);
  // the curled fingers under the index: the shadow tone, a line between them
  c.fillStyle = T.plane; c.fill(smooth([[8, 8.4], [22, 6.6], [36, 6], [36, 26], [4, 26]], true, 0.4));
  c.fillStyle = line;
  c.fill(wedge([17, 13.6], [24, 14.2], [30, 12], 2.5, 0.6));
  c.restore();
  c.fillStyle = line; c.fill(wedge([15, 7], [26, 6.6], [35, 6], 2.3, 0.4));
}
/** The haunch from the side: a tall egg at the rear of the pear (rig units on the body at rest, before its width),
 * its back edge the body's back, its base on the floor, its front one convex curve over the belly's cream, low over
 * the heel: the foot, drawn before it, comes out from under it at every angle of the leg. */
const THIGH_PTS: Pt[] = [[-46, -113], [-17, -105], [5, -85], [17, -57], [22, -29], [24, -7], [21, 6], [11, 14], [-28, 15.5], [-66, 13], [-88, -1], [-100, -30], [-100.5, -62], [-90, -94], [-70, -109]];
/** the hip and the thigh's angle the haunch's art is drawn for: the near leg at rest */
const THIGH_REST = { hip: [-4, -58] as Pt, a: -0.09 };
/** how much of its leg's swing from rest the haunch's art turns by (the rest shows as the foot's own travel): with a
 * leg that reaches forward, where more would take its rear down through the ground, and with one that trails, where
 * the haunch is seen to open behind the body: a leg that works */
const THIGH_TURN = [0.4, 0.65] as const;
/** a point of the body at rest (before its width) in the haunch's own frame: origin the hip, turned back by its rest angle */
const onThigh = (slim: number) => (p: Pt): Pt => rotP([(p[0] - THIGH_REST.hip[0]) * slim, p[1] - THIGH_REST.hip[1]], -THIGH_REST.a);
function thighShape(slim: number): Path2D { return smooth(THIGH_PTS.map(onThigh(slim)), true, 0.5); }
/** The haunch's shapes from the side, in its own frame (origin the hip joint): its outline, its shadow (one crescent
 * low and behind, running out under the knee), the light along its top (a thin crescent that runs out where the
 * cream begins). No line where it meets the belly: there fur lies on cream, and the colours part them. */
function thighParts(slim: number) {
  const M = onThigh(slim), S = (pts: Pt[]) => smooth(pts.map(M), true, 0.5);
  return {
    shape: thighShape(slim),
    plane: S([[-116, -72], [-97, -62], [-86, -36], [-68, -13], [-42, -1], [-16, 5], [6, 7], [20, 12], [30, 40], [-130, 40]]),
    lit: S([[-70, -112], [-46, -120], [-14, -112], [10, -90], [20, -66], [12, -70], [2, -84], [-10, -94], [-26, -102.5], [-44, -107], [-60, -107]]),
  };
}
/** The haunch from the side: the pear's own tone, so at rest it reads as part of the body. */
function paintThigh(c: C2, f: FurPalette, slim: number) {
  const H = thighParts(slim);
  furMass(c, f, H.shape, BODY_Y[0] - THIGH_REST.hip[1], BODY_Y[1] - THIGH_REST.hip[1], { drift: BODY_DRIFT, planes: [H.plane], lits: [H.lit] });
}
/** The suit's haunch from the side: the same shapes in the suit's two tones. */
function paintSuitThigh(c: C2, slim: number) {
  const H = thighParts(slim);
  c.fillStyle = GEAR.suitLit; c.fill(H.shape);
  // (the suit is one colour all over, so here the haunch's front is told from the belly by a fold: a tapered wedge)
  const M = onThigh(slim);
  c.save(); c.clip(H.shape); c.fillStyle = GEAR.suit; c.fill(H.plane); c.fill(wedge(M([10, -74]), M([24, -34]), M([21, 5]), 6, 0.6)); c.restore();
}
/** A haunch from the front (reference 01): an egg inside the body's outline (rig units on the body, the +x side,
 * before its width): drawn a little past the outline and cut by it, so its outer edge is the outline itself; its
 * inner edge runs beside the belly's cream, never over it. */
const THIGH_FRONT_PTS: Pt[] = [[84, -108], [108, -100], [128, -80], [136, -50], [132, -18], [116, 8], [92, 19], [66, 19], [60, 2], [61, -36], [60, -70], [68, -95]];
const THIGH_FRONT_HIP: Pt = [78, -46];
/** A front haunch's shapes in the body's frame: its outline; its shadow, ONE crescent where it turns under (reference
 * 01): from nothing halfway down its outer side, widest at its outer foot (a quarter of its width), on over the hind
 * paw and thin up its inner side beside the cream; its light, a cap on its top (the flank above it is in shadow, so
 * the top's edge reads). */
function thighFrontParts(slim: number) {
  const S = (pts: Pt[]) => smooth(slimX(pts, slim), true, 0.5);
  return {
    shape: S(THIGH_FRONT_PTS),
    plane: S([[150, -58], [127, -56], [113, -44], [101, -31], [86, -25], [72, -27], [65, -36], [63.5, -54], [60, -66], [48, -66], [48, 40], [150, 40]]),
    lit: S([[58, -84], [66, -102], [84, -116], [110, -106], [128, -86], [134, -70], [122, -80], [107, -93], [89, -100], [76, -95], [67, -84]]),
  };
}
/** Paint a front haunch (origin the hip; the one on +x, the other its mirror) in the body's own frame, cut by the
 * body's outline. */
function inFrontThigh(c: C2, slim: number, paint: (H: ReturnType<typeof thighFrontParts>) => void) {
  c.save();
  c.translate(-THIGH_FRONT_HIP[0] * slim, -THIGH_FRONT_HIP[1]);
  c.clip(frontShape(slim));
  paint(thighFrontParts(slim));
  c.restore();
}
/** A haunch from the front: the body's own tone, told from the torso by its shadow crescent and the light on its top. */
function paintThighFront(c: C2, f: FurPalette, slim: number) {
  inFrontThigh(c, slim, (H) => furMass(c, f, H.shape, BODY_Y[0], BODY_Y[1], { drift: BODY_DRIFT, planes: [H.plane], lits: [H.lit] }));
}
/** The suit's haunch from the front: the same shapes in the suit's two tones. */
function paintSuitThighFront(c: C2, slim: number) {
  inFrontThigh(c, slim, (H) => { c.fillStyle = GEAR.suitLit; c.fill(H.shape); c.save(); c.clip(H.shape); c.fillStyle = GEAR.suit; c.fill(H.plane); c.restore(); });
}
/** A hind foot from the side (origin the heel; the foot along +x, its sole at y = +18): a short rounded wedge, higher
 * at the ankle, flat on its sole, a step darker than the lit fur; three toes, told by two curved lines from its top
 * to notches in the sole's front. Its heel end is a round about the heel, which the haunch (drawn after it, its
 * lower front low over the heel) covers at every angle of the two; ahead of the haunch's edge a thin deep wedge, the
 * shadow where the foot tucks under it. */
function paintFoot(c: C2, f: FurPalette) {
  const T = furTones(f);
  const foot = smooth([[-9, 8], [-7, -6], [6, -14.5], [26, -14], [44, -9], [57, -2], [65, 8], [64, 15], [58, 18], [52.6, 16.5], [48, 18], [40.6, 16.5], [35.5, 18], [12, 18], [-5, 18]], true, 0.5);
  c.fillStyle = pawTone(f); c.fill(foot);
  c.save(); c.clip(foot);
  c.fillStyle = T.plane; c.fill(smooth([[-20, 12], [10, 11], [40, 12], [70, 10], [74, 30], [-22, 30]], true, 0.5));
  c.fillStyle = T.crease; c.fill(smooth([[11, -24], [12.5, -6], [10, 5], [4, 12], [-3, 16.5], [-12, 26], [-26, 26], [-26, -24]], true, 0.5));
  c.fillStyle = digitTone(f);
  c.fill(wedge([33, -7], [42, 3], [40.6, 17.3], 2.6, 0.6));
  c.fill(wedge([46, -2], [54, 6], [52.6, 17.3], 2.6, 0.6));
  c.restore();
}
/** A hind foot from the front (reference 01), origin the middle of its sole: a broad flat-soled paw toward us, a
 * step darker than the lit fur, three toes told by two curved lines from its top to notches in the sole, a thin deep
 * wedge along its top where it tucks under the haunch. */
function paintFootFront(c: C2, f: FurPalette) {
  const T = furTones(f);
  const foot = smooth([[-37, -1], [-40, -12], [-31.5, -24], [-13, -29], [13, -29], [31.5, -24], [40, -12], [37, -1], [28, 0], [14.6, 0], [12.4, -1.5], [10.2, 0], [-10.2, 0], [-12.4, -1.5], [-14.6, 0], [-28, 0]], true, 0.45);
  c.fillStyle = T.crease; c.fill(smooth([[-33.5, -19], [-19.5, -31], [0, -34.5], [19.5, -31], [33.5, -19], [17, -24], [0, -26], [-17, -24]], true, 0.5));
  c.fillStyle = pawTone(f); c.fill(foot);
  c.save(); c.clip(foot);
  c.fillStyle = T.plane; c.fill(smooth([[-42, -4], [-18, -6.5], [0, -7], [18, -6.5], [42, -4], [44, 10], [-44, 10]], true, 0.5));
  c.fillStyle = digitTone(f);
  c.fill(wedge([-11.4, -19], [-14.6, -10], [-12.4, -0.6], 2.6, 0.6));
  c.fill(wedge([11.4, -19], [14.6, -10], [12.4, -0.6], 2.6, 0.6));
  c.restore();
}

// The tail (reference 01, 02, 07, 08): ENORMOUS, ONE thick rounded form shaped like a question mark, wider than the
// torso. A fat tube along a spine (the union of discs, each knot its own radius: one smooth outline, no fur flicks on
// its edge, and the one inside corner, under the hook, rounded): a lower lobe that swells beside the haunch (the root,
// the sprite's anchor, is tucked behind the haunch, and the lobe rounds in above the floor, so the tail never stands
// on it like another foot), a trunk whose side against the body runs up behind the haunch, the back and the head (the
// back of the head and the ears overlap it), a dome much wider than the trunk whose top stands a little above the
// skull, and ONE hook: past the dome's outermost point the tube narrows, comes down and back in, and ends in a round
// tip lobe that hangs clear of the trunk's far edge. Under the hook the backdrop shows: its underside runs in nearly
// level for a third of the dome's width before the corner, and the trunk is at its narrowest there, a waist, before
// the lower lobe swells out again (without that notch and waist the outline is a bean, not a question mark). Inside
// the hook lies the hollow, in the tail's deepest tone: the tip lobe covers its lower outer part, so what shows is a
// crescent over the lobe whose lower end runs down between the lobe and the trunk into the dark band (never a dark
// disc of its own, which reads as a hole or an eye). It moves as ONE rounded form (the sway turns it about the root,
// the curl breathes it, the bend flexes it along its height).
//   back (seated, three-quarter from behind) and front: the same art. Seated it is drawn a step smaller
//     (TAIL_BACK_K), its trunk rising behind the back (a chair back overlaps it), the dome up and away from the
//     head; from the front (TAIL_FRONT_K) its root is behind the far haunch, the dome rising beside the head.
// Painted as FEW NESTED FLAT BANDS (TAIL_BANDS), each one closed shape with pointed ends, filled flat, every edge a
// curve that runs with the tail (a straight edge reads as a seam): a pale crest and a light band on the outer and top
// contour, rings of shade and dark round the hollow that leave it together and sweep down the trunk to a point behind
// the haunch, and on the side against the body the body's shadow: a plane in the shade tone with a crescent of the dark
// tone inside it, both from a point behind the haunch up behind the back and the head to a point behind the far ear,
// both steps of the tail's own ladder (a band darker than anything else on the animal there read as another material,
// and showed or hid with a few degrees of the tail's turn; with no shadow there, or one that ended in the nape, the
// figure ran into its tail). The figure covers part of them; a lean or a swing slides their inner edge along the back
// and the head, and nothing appears or goes: from the haunch to the ear the figure stands against one darker field.
/** The tail: its spine's knots and their radii (rig units, origin the root), `c` the centre of the plume's circle (the
 * circle, PLUME_R wide, that the head's counter rim stays out of), `h` the hollow's centre and `hub` the radius of the
 * disc that fills it, `tip` the knot where the hook's end begins (the part that lies over the hollow). */
interface TailDef { spine: Pt[]; r: number[]; c: Pt; h: Pt; hub: number; tip: number }
// knot 0 the lower lobe, 1 the waist, 2-8 round the dome, from the body's side over the top to the far side (their
// inner edge keeps the hollow's round), 9-12 the hook, coming in under the dome to its tip lobe (the lobe stays a few
// units clear of the trunk's far edge: moved in against it, the notch under the hook closes and the outline is a bean
// again). Knots 1-2 reach to the standing figure's nape on the body's side, so the tail fills the gap between the head
// and the back. (The whole stays at most 376 units wide, its box included: it is the atlas's tallest part and opens its
// first row, and a wider tail leaves that row less room for the tall parts packed beside it.)
const TAIL_DEF: TailDef = {
  spine: [[-108, -102], [-70, -178], [-58, -256], [-72, -318], [-112, -346], [-166, -352], [-214, -342], [-250, -318], [-267, -286], [-266, -254], [-250, -230], [-224, -228], [-208, -240]],
  r: [112, 110, 102, 98, 84, 70, 61, 51, 41, 37, 36, 38, 37],
  c: [-152, -262], h: [-196, -282], hub: 36, tip: 10,
};
/** The one art's size in each view against the profile's: seated (the view from behind) a step smaller; from the
 * front a touch smaller, where its root sits higher on the body, so its top stays about 0.86 of the figure's height. */
const TAIL_BACK_K = 0.9, TAIL_FRONT_K = 0.98;
const tailK = (v: SqView) => (v === 'back' ? TAIL_BACK_K : v === 'front' ? TAIL_FRONT_K : 1);
/** The seated tail's own turn toward the body (radians), over what it follows of the body's lean: its dome tucks behind
 * the head as it does on the standing figure (the head over the upper end of the body's shadow), and the tail reaches less far
 * behind the seat. */
const TAIL_BACK_TURN = 0.14;
/** A point of the tail's spine: its place, the tube's radius there, and u, its place along the spine in knots (2.5:
 * halfway from knot 2 to knot 3). */
interface TailSample { x: number; y: number; r: number; u: number }
function tailSamples(d: TailDef, n = 240): TailSample[] {
  // Catmull-Rom through the spine and through its radii, resampled by arc length
  const N = d.spine.length, Q = (i: number) => d.spine[clamp(i, 0, N - 1)]!, RQ = (i: number) => d.r[clamp(i, 0, N - 1)]!;
  const cr = (a: number, b: number, c2: number, e: number, u: number) => 0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - e) * u * u + (-a + 3 * b - 3 * c2 + e) * u * u * u);
  const pts: { p: Pt; r: number; kp: number }[] = [];
  for (let s = 0; s < N - 1; s++) for (let j = 0; j < 16; j++) {
    const u = j / 16, p0 = Q(s - 1), p1 = Q(s), p2 = Q(s + 1), p3 = Q(s + 2);
    pts.push({ p: [cr(p0[0], p1[0], p2[0], p3[0], u), cr(p0[1], p1[1], p2[1], p3[1], u)], r: Math.max(1, cr(RQ(s - 1), RQ(s), RQ(s + 1), RQ(s + 2), u)), kp: s + u });
  }
  pts.push({ p: d.spine[N - 1]!, r: d.r[N - 1]!, kp: N - 1 });
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1]! + Math.hypot(pts[i]!.p[0] - pts[i - 1]!.p[0], pts[i]!.p[1] - pts[i - 1]!.p[1]));
  const total = L[L.length - 1]!, out: TailSample[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = (total * i) / n;
    while (j < L.length - 2 && L[j + 1]! < s) j++;
    const k = clamp((s - L[j]!) / Math.max(1e-6, L[j + 1]! - L[j]!), 0, 1), a = pts[j]!, b = pts[j + 1]!;
    out.push({ x: lerp(a.p[0], b.p[0], k), y: lerp(a.p[1], b.p[1], k), r: lerp(a.r, b.r, k), u: lerp(a.kp, b.kp, k) });
  }
  return out;
}
const TAIL = tailSamples(TAIL_DEF);
/** The corner under the hook, rounded (reference 07, 08), found from the spine so it follows any change to it: the
 * circle of radius `r` that touches the hook's underside and the trunk's far edge from outside. `c` its centre, `a`
 * and `b` where it touches the two, `A` and `B` the centres of the discs it touches (inside the hook, inside the
 * trunk). */
const TAIL_ARMPIT = (() => {
  const r = 24, D = TAIL_DEF, hook = TAIL.filter((s) => s.u >= D.tip - 0.8), trunk = TAIL.filter((s) => s.u <= 2);
  /** of a stretch of the tube, the disc whose edge is nearest a point */
  const near = (g: TailSample[], q: Pt) => g.reduce((m, s) => (Math.hypot(q[0] - s.x, q[1] - s.y) - s.r < Math.hypot(q[0] - m.x, q[1] - m.y) - m.r ? s : m));
  let c: Pt = [D.spine[D.tip]![0], D.spine[D.tip]![1] + 60], A = hook[0]!, B = trunk[0]!;
  for (let i = 0; i < 8; i++) {
    A = near(hook, c); B = near(trunk, c);
    // the circles about those two discs, each grown by r, cross at two points: the centre is the one away from the hollow
    const ra = A.r + r, rb = B.r + r, dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), k = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - k * k));
    const m: Pt = [A.x + (dx * k) / d, A.y + (dy * k) / d], p1: Pt = [m[0] - (dy * h) / d, m[1] + (dx * h) / d], p2: Pt = [m[0] + (dy * h) / d, m[1] - (dx * h) / d];
    c = Math.hypot(p1[0] - D.h[0], p1[1] - D.h[1]) > Math.hypot(p2[0] - D.h[0], p2[1] - D.h[1]) ? p1 : p2;
  }
  const touch = (s: TailSample): Pt => { const d = Math.hypot(c[0] - s.x, c[1] - s.y); return [s.x + ((c[0] - s.x) * s.r) / d, s.y + ((c[1] - s.y) * s.r) / d]; };
  return { c, r, a: touch(A), b: touch(B), A: [A.x, A.y] as Pt, B: [B.x, B.y] as Pt };
})();
/** the plume's radius about TAIL_DEF.c (rig units): the circle that follows the tail's contour where the head and the
 * far ear cross it (the dome's body side, from its top down to the nape), never inside the tail there: an ear's counter
 * rim drawn a few units short of the tail is not seen, one drawn across the tail is a pale line on it */
const PLUME_R = 197;
/** how much further out than that circle the head's and the ears' counter rim stops (rig units): under the nape the
 * tail's trunk runs on down past the circle, and the last of the head's back edge there, on its own shoulders, kept a
 * tick of rim */
const PLUME_NAPE = 12;
/** The tail's bounds (rig units, origin its root). */
function tailBox(T: TailSample[]) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of T) { x0 = Math.min(x0, s.x - s.r); x1 = Math.max(x1, s.x + s.r); y0 = Math.min(y0, s.y - s.r); y1 = Math.max(y1, s.y + s.r); }
  return { x0: Math.floor(x0) - 6, x1: Math.ceil(x1) + 6, y0: Math.floor(y0) - 6, y1: Math.ceil(y1) + 6 };
}
/** the tail's top (rig units from its root), for joints().tailTop */
const tailTop = (v: 'side' | 'back'): Pt => { const s = TAIL.reduce((m, q) => (q.y - q.r < m.y - m.r ? q : m)); return [s.x * tailK(v), (s.y - s.r) * tailK(v)]; };
/** The tail's ladder of tones, light to dark (reference 01, 02, 08: flat fills, the volume in the ladder itself): `rim`
 * the pale band on the crest (the fur's own rim tone), `light` the outer and top contour, `ridge` half a step under it,
 * the band over the dome's top and down the middle of the trunk (the tube's lit ridge), `base` the tail's own
 * colour, `shade` the outer ring round the hollow and the body's shadow on the side against it, `dark` the inner
 * ring, the band that runs down the trunk from the hollow and the crescent in the gap between the figure and its tail,
 * `hollow` the inside of the hook, the tail's darkest and the only place its deepest tone goes (`deep`, the same
 * tone, is on no band: against the body it read as another material). */
interface TailTones { rim: string; light: string; ridge: string; base: string; shade: string; dark: string; deep: string; hollow: string }
/** the tail's deepest tone: the fur's own `tailDeep`, or (a palette written without one) a step under its core */
const tailDeep = (f: FurPalette) => f.tailDeep ?? mixs(f.tailCore, f.lid, 0.3);
const tailTones = (f: FurPalette): TailTones => ({
  rim: furTones(f).rim, light: f.tailAmber, ridge: mixs(f.tailOrange, f.tailAmber, 0.34), base: f.tailOrange, shade: mixs(f.tailOrange, f.tailCore, 0.5), dark: f.tailCore, deep: tailDeep(f), hollow: tailDeep(f),
});
/** A band of the tail (reference 01, 02, 07, 08): ONE closed shape, filled flat in one tone of the ladder, between two
 * edges that run the same way along the tail, each a smooth curve through its points (rig units, origin the root).
 * Where both edges start at one point, or end at one, the band ends there in a point. An edge may run outside the
 * tail (a band is painted only where the tail is). `on`: the band lies on the tube up to the hook's end (when left
 * out), on the hook's end, or on both. */
interface TailBand { tone: keyof TailTones; a: Pt[]; b: Pt[]; on?: 'tip' | 'both' }
/** The bands over the tail's base tone, in painting order (a later one lies over an earlier one; the hollow's go on
 * with its disc, under the hook's end). */
const TAIL_BANDS: TailBand[] = [
  // the light of the outer contour: from a point on the dome's top (left of the far ear) over the top, down the far
  // side, round under the hook and along the underside of its end to a point there, widest at the dome's outermost part
  { tone: 'light', on: 'both', a: [[-45, -415], [-88, -408], [-130, -398], [-164, -385], [-194, -372], [-220, -358], [-241, -343], [-257, -326], [-268, -308], [-274, -291], [-278, -275], [-279, -257], [-278, -238], [-273, -221], [-262, -208], [-248, -201], [-234, -198.5], [-220, -197.5], [-208, -200], [-199, -204.5]], b: [[-45, -415], [-5, -484], [-172, -502], [-345, -408], [-378, -220], [-300, -150], [-250, -176], [-222, -182], [-199, -204.5]] },
  // the pale crest inside it, along the top and the outer third of the contour, a point at each end
  { tone: 'rim', on: 'both', a: [[-72, -421], [-119, -419], [-158, -411], [-191, -401], [-222, -388], [-249, -371], [-270, -350], [-286, -326], [-294, -302], [-298, -278], [-298, -254], [-295, -229]], b: [[-72, -421], [-42, -497], [-221, -491], [-345, -408], [-367, -194], [-295, -229]] },
  // the hook's end, a ball that turns into the hollow: a crescent of shade on its side toward the hollow, a point at
  // each end
  { tone: 'shade', on: 'tip', a: [[-236, -270], [-220, -266], [-204, -264], [-192, -255], [-185, -240], [-186, -222], [-189, -205]], b: [[-236, -270], [-215, -300], [-160, -290], [-150, -230], [-189, -205]] },
  // the light of the lobe's far edge: from a point low on the lobe up to a point under the notch
  { tone: 'light', a: [[-176, -12], [-192, -38], [-201, -68], [-204, -98], [-204, -125], [-206, -142], [-208, -153]], b: [[-176, -12], [-230, -30], [-245, -100], [-225, -150], [-208, -153]] },
  // the ridge: from a point over the hollow (it comes out from under the shade ring there, the ring's edge its lower
  // edge over the dome's top), over the dome's shoulder on the body's side and down the middle of the trunk to a point
  // above the lobe, the base tone on both its sides. The dome's upper half is a band of light, a band of the base
  // tone and this one, each running into the hook as the reference tails' do; with the ridge on the trunk alone the
  // upper half was one flat field
  { tone: 'ridge', a: [[-214, -356], [-198, -367], [-176, -377], [-150, -386], [-110, -382], [-78, -362], [-58, -330], [-52, -295], [-56, -255], [-66, -215], [-80, -175], [-96, -135], [-112, -95]], b: [[-214, -356], [-184, -354], [-160, -346], [-140, -340], [-120, -322], [-104, -300], [-94, -275], [-93, -245], [-100, -210], [-106, -170], [-110, -130], [-112, -95]] },
  // the shade: a ring round the hollow, from a point inside the curl over the hollow's top and down its trunk side,
  // then down the trunk and across the lobe to a point behind the haunch (its inner edge runs under the dark band)
  { tone: 'shade', a: [[-56, -12], [-80, -36], [-104, -56], [-126, -78], [-142, -104], [-151, -136], [-149, -168], [-141, -200], [-128, -230], [-115, -258], [-108, -282], [-116, -319], [-141, -348], [-174, -363], [-210, -362], [-240, -344], [-254, -318], [-253, -294], [-243, -279], [-232, -272]], b: [[-56, -12], [-120, -40], [-170, -110], [-175, -190], [-160, -250], [-196, -282], [-232, -272]] },
  // the dark band inside it, the hollow's own: round the hollow, down the trunk's far side past the notch, and across
  // the lobe to a point beside the shade's (both its edges pass under the hollow's disc: the hollow is joined to it)
  { tone: 'dark', a: [[-66, -10], [-90, -30], [-118, -48], [-144, -70], [-162, -98], [-172, -130], [-170, -165], [-162, -196], [-149, -227], [-139, -256], [-137, -282], [-156, -322], [-196, -336], [-225, -323], [-237, -301], [-236, -283], [-232, -272]], b: [[-66, -10], [-100, -18], [-135, -34], [-166, -58], [-188, -88], [-200, -120], [-214, -150], [-234, -172], [-216, -200], [-190, -222], [-170, -250], [-196, -282], [-232, -272]] },
  // the side against the body: the body's shadow on the tail, a plane in the shade tone from a point behind the haunch
  // up behind the back and the head to a point behind the far ear, out to the tail's own edge. On the standing figure
  // it shows 45 units wide and more beside the back and the head: the figure in front is lighter than the tail behind
  // it all the way up, at the size a viewer sees the figure too (30 wide, the back and the tail ran together there).
  // (Stopped at the nape, the plane's end was a corner beside the neck that a nod uncovered, and
  // the head stood against a tail of its own tone)
  { tone: 'shade', a: [[-30, -10], [-56, -34], [-66, -62], [-68, -92], [-67, -124], [-63, -154], [-58, -182], [-54, -210], [-53, -240], [-54, -270], [-55, -300], [-52, -328], [-43, -354], [-27, -378], [-8, -396]], b: [[-30, -10], [60, -40], [95, -140], [95, -260], [60, -360], [-8, -396]] },
  // and the dark of the gap between the figure and its tail, inside it: a crescent from the same point behind the
  // haunch up behind the head to a point beside the plane's. The figure covers all but a strip of it (20 units beside
  // the back and more, wider behind the head); a lean or a swing of the tail shows more of the same band or less (its
  // inner edge slides along the back, nothing appears). Below the nape its edge on the body's side stops a dozen units
  // inside the tail's own: the standing figure covers that strip of the plane, and when the body leans well away from
  // its tail the dark is a band with the shade tone on both its sides (run out to the tail's edge, it was a slab)
  { tone: 'dark', a: [[-30, -10], [-39, -34], [-43, -62], [-42, -92], [-40, -124], [-35, -154], [-30, -182], [-26, -210], [-25, -240], [-27, -270], [-30, -300], [-30, -328], [-25, -354], [-15, -376], [-3, -394]], b: [[-30, -10], [-24, -34], [-16, -60], [-8, -97], [10, -120], [22, -147], [28, -178], [34, -205], [46, -228], [60, -255], [60, -300], [45, -350], [-3, -394]] },
  // the hollow's lower end: from its disc down between the tip lobe and the trunk, to a point in the dark band
  { tone: 'hollow', a: [[-170, -306], [-159, -287], [-152, -266], [-152, -244], [-160, -224], [-180, -206]], b: [[-200, -300], [-198, -250], [-180, -206]] },
];
/** a band's shape: along the smooth curve through `a`, then back along the one through `b` */
function tailBandPath(a: Pt[], b: Pt[]): Path2D {
  const p = new Path2D();
  const run = (pts: Pt[], first: boolean) => {
    const n = pts.length, P = (i: number) => pts[clamp(i, 0, n - 1)]!;
    if (first) p.moveTo(pts[0]![0], pts[0]![1]); else p.lineTo(pts[0]![0], pts[0]![1]);
    for (let i = 0; i < n - 1; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = 1 / 6;
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
    }
  };
  run(a, true); run([...b].reverse(), false);
  p.closePath();
  return p;
}
function paintTail(c: C2, f: FurPalette) {
  const D = TAIL_DEF, tn = tailTones(f);
  /** the discs of the samples from u0 to u1 (the tube's silhouette there), each grown by `grow` rig units */
  const discs = (u0: number, u1: number, grow = 0) => {
    const p = new Path2D();
    for (const s of TAIL) if (s.u >= u0 && s.u <= u1) { const r = s.r + grow; p.moveTo(s.x + r, s.y); p.arc(s.x, s.y, r, 0, TAU); }
    return p;
  };
  /** one stretch of the tube, u0 to u1: its discs in the base tone (with the first, the rounded corner under the
   * hook), then the bands, each one flat fill, painted only where the art already is (so the outline stays one smooth
   * edge, whatever tone runs along it) and, for the hook's end, only on that stretch */
  const pass = (u0: number, u1: number, tip: boolean) => {
    c.fillStyle = tn.base; c.fill(discs(u0, u1), 'nonzero');
    if (!tip) {
      // the rounded corner: the arc from the hook's underside round to the trunk's edge, closed through the centres of
      // the two discs it touches and the hollow's (all of it under the tail's own paint, or the corner itself)
      const F = TAIL_ARMPIT, p = new Path2D(), ang = (q: Pt) => Math.atan2(q[1] - F.c[1], q[0] - F.c[0]);
      p.arc(F.c[0], F.c[1], F.r, ang(F.a), ang(F.b));
      for (const q of [F.B, D.h, F.A]) p.lineTo(q[0], q[1]);
      p.closePath(); c.fill(p);
    }
    c.save();
    if (tip) c.clip(discs(u0, u1, 1.2), 'nonzero');
    c.globalCompositeOperation = 'source-atop';
    for (const b of TAIL_BANDS) if (b.tone !== 'hollow' && (b.on === 'both' || (b.on === 'tip') === tip)) { c.fillStyle = tn[b.tone]; c.fill(tailBandPath(b.a, b.b), 'nonzero'); }
    c.restore();
  };
  // 1 the lobe, the trunk and the dome, down the far side to where the hook's end begins; 2 the hollow: a disc over the
  // hole the hook leaves at its centre and a little of the tube round it, and its lower end; 3 the hook's end over
  // both: its tip lobe covers the hollow's lower outer part, so what shows of the hollow is a crescent that narrows
  // down to where the hook meets the trunk
  pass(0, D.tip + 0.2, false);
  c.fillStyle = tn.hollow; c.fill(ell(D.h[0], D.h[1], D.hub, D.hub));
  for (const b of TAIL_BANDS) if (b.tone === 'hollow') c.fill(tailBandPath(b.a, b.b), 'nonzero');
  pass(D.tip, D.spine.length - 1, true);
}

// ---- gear ----
/** how far the hard hat and the cap, drawn for a crown at −198, sit down onto the skull's top */
const GEAR_DY = 12;
function paintHat(c: C2) {
  // on the head (origin: the neck), over the skull (GEAR_DY: set down onto the crown)
  const g = GEAR;
  c.translate(0, GEAR_DY);
  const dome = new Path2D(); dome.ellipse(8, -160, 102, 80, -0.08, Math.PI * 1.02, Math.PI * 1.98); dome.closePath();
  cel(c, dome, g.hardhat, g.hardhatShade, ell(30, -236, 110, 76, -0.08));
  c.fillStyle = g.hardhatShade;
  c.fill(smooth([[-112, -160], [-60, -170], [40, -176], [130, -166], [132, -152], [40, -158], [-60, -152], [-110, -146]], true, 0.4));
  c.fillStyle = css(g.hardhatShade, 0.9);
  c.fillRect(-4, -236, 14, 66); // the ridge
}
/** The hard hat on a turned head (origin the neck): the dome over the skull, the brim round it (its visor toward the
 * way the head faces), the ridge along the crown's middle. */
function paintHatT(c: C2, G: FaceGeo) {
  const g = GEAR, ps = G.ps, cx = G.cx;
  c.translate(-8 * ps * G.pc, GEAR_DY);
  const dome = new Path2D(); dome.ellipse(cx + 4 * ps, -160, 102, 80, -0.08 * ps, Math.PI * 1.02, Math.PI * 1.98); dome.closePath();
  cel(c, dome, g.hardhat, g.hardhatShade, ell(cx + 14 + 16 * ps, -236, 110, 76, -0.08 * ps));
  c.save(); c.clip(dome);
  c.fillStyle = css(g.hardhatShade, 0.9);
  const rx = cx + 58 * ps * Math.sin(G.yaw * D2R), rw = 8 + 6 * Math.cos(G.yaw * D2R);
  c.fill(smooth([[rx - rw, -170], [rx - rw * 0.8, -236], [rx + rw * 0.8, -236], [rx + rw, -170]], true, 0.2));
  c.restore();
  c.fillStyle = g.hardhatShade;
  c.fill(union(ell(cx + 8 * ps, -159, 118 + 4 * ps, 9.5), ell(cx + 72 * ps, -156, 58 + 6 * ps, 9)));
}
/** The cap's shade and its visor's underside (from the cast's own reds). */
const capShade = () => mixs(FUR.coral.deep, GEAR.toolbox, 0.3), capUnder = () => mixs(FUR.coral.deep, FUR.coral.nose, 0.4);
/** The red cap in profile (origin the neck, facing right; gear.cap): the visor forward over the brow (its underside a
 * step darker), the dome snug over the crown in flat cel (its back in shadow, a lit top), a band at its rim, a seam, a
 * button on top. Plain: no letter, no emblem. */
function paintCap(c: C2) {
  const g = GEAR, sh = capShade();
  c.translate(0, GEAR_DY);
  c.fillStyle = capUnder();
  c.beginPath(); c.moveTo(44, -150); c.quadraticCurveTo(120, -160, 160, -141); c.quadraticCurveTo(152, -131, 110, -133); c.quadraticCurveTo(70, -135, 38, -133); c.closePath(); c.fill();
  c.fillStyle = g.toolbox;
  c.beginPath(); c.moveTo(44, -155); c.quadraticCurveTo(120, -167, 162, -145); c.quadraticCurveTo(122, -148, 44, -142); c.closePath(); c.fill();
  const dome = new Path2D(); dome.ellipse(6, -146, 100, 86, -0.06, Math.PI, Math.PI * 2); dome.closePath();
  cel(c, dome, g.toolbox, sh, ell(44, -170, 118, 92, -0.1));
  c.save(); c.clip(dome);
  c.fillStyle = g.toolboxLit; c.fill(ell(40, -234, 66, 18, -0.1));
  c.strokeStyle = sh; c.lineWidth = 5; c.beginPath(); c.moveTo(10, -230); c.quadraticCurveTo(40, -200, 50, -150); c.stroke();
  c.restore();
  c.fillStyle = sh; c.fillRect(-94, -152, 196, 9);
  c.fillStyle = g.toolboxLit; c.beginPath(); c.arc(8, -232, 10, 0, TAU); c.fill();
}
/** The cap on a turned head (origin the neck): the dome over the skull, the visor in front of its rim toward the way the
 * head faces (a flattened half-disc whose top catches the light, its lower edge a step darker), the button on top. */
function paintCapT(c: C2, G: FaceGeo) {
  const g = GEAR, ps = G.ps, cx = G.cx, sh = capShade();
  c.translate(-8 * ps * G.pc, GEAR_DY);
  const dome = new Path2D(); dome.ellipse(cx + 4 * ps, -147, 102, 86, -0.06 * ps, Math.PI, Math.PI * 2); dome.closePath();
  cel(c, dome, g.toolbox, sh, ell(cx + 34 + 14 * ps, -172, 116, 92, -0.1 * ps));
  c.save(); c.clip(dome);
  c.fillStyle = g.toolboxLit; c.fill(ell(cx + 30 + 12 * ps, -234, 62, 17, -0.1 * ps));
  c.restore();
  c.fillStyle = sh; c.fill(ell(cx + 4 * ps, -147, 103, 6));
  // the visor: centred on the face's longitude, wider toward the full front
  const vx = cx + 70 * ps, vw = 96 - 22 * ps, vh = 20 + 8 * (1 - ps);
  const lower = (dy: number, w: number, h: number) => { const p = new Path2D(); p.ellipse(vx, -147 + dy, w, h, 0, 0, Math.PI); p.closePath(); return p; };
  c.fillStyle = capUnder(); c.fill(lower(2, vw, vh));
  c.fillStyle = g.toolbox; c.fill(lower(0, vw - 3, vh - 5));
  c.fillStyle = g.toolboxLit; c.beginPath(); c.arc(cx + 6 * ps, -232, 10, 0, TAU); c.fill();
}
function paintVest(c: C2, slim: number, back: boolean) {
  const g = GEAR, sh = back ? backShape(slim) : bodyShape(slim);
  c.save(); c.clip(sh);
  const vest = new Path2D();
  if (back) vest.rect(-140, -230, 280, 168);
  else vest.addPath(smooth(([[-90, -200], [-40, -240], [20, -240], [42, -204], [36, -160], [44, -122], [110, -112], [112, -62], [-110, -62]] as Pt[]).map(([x, y]) => [x * slim, y] as Pt), true, 0.3));
  if (back) cel(c, vest, g.vest, g.vestShade, ell(30 * slim, -150, 96 * slim, 110));
  else { c.fillStyle = g.vest; c.fill(vest); c.save(); c.clip(vest); c.fillStyle = g.vestShade; c.fill(bodyBackPlane(slim)); c.restore(); }
  c.fillStyle = g.stripe;
  c.fillRect(-140, -150, 280, 13); c.fillRect(-140, -104, 280, 13);
  if (back) { c.save(); c.translate(0, -175); c.rotate(0.6); c.fillRect(-120, -6, 240, 12); c.rotate(-1.2); c.fillRect(-120, -6, 240, 12); c.restore(); }
  c.restore();
}
/** The hi-vis vest from the front: two panels over the chest with a V between them, the reflective stripes. */
function paintVestFront(c: C2, slim: number) {
  const g = GEAR, sh = frontShape(slim);
  c.save(); c.clip(sh);
  // (wider than the pear all the way down: the outline cuts it, so it wraps the flanks; its hem between the haunches)
  const vest = smooth(([[-110, -214], [-30, -228], [0, -166], [30, -228], [110, -214], [140, -66], [-140, -66]] as Pt[]).map(([x, y]) => [x * slim, y] as Pt), true, 0.15);
  cel(c, vest, g.vest, g.vestShade, ell(0, -150, 84 * slim, 120));
  c.save(); c.clip(vest); c.fillStyle = g.stripe; c.fillRect(-150, -156, 300, 12); c.fillRect(-150, -112, 300, 12); c.restore();
  c.restore();
}
/** the lenses' radii (head units: the profile's, the turned head's), round the eyes as draws them */
const LENS_P = 42, LENS_T = 36.5;
function paintGlasses(c: C2) {
  // origin: the eye's centre
  // (a lens round the bigger eye)
  c.fillStyle = css(GEAR.lens, 0.16); c.fill(ell(0, 0, LENS_P, LENS_P, 0));
  c.strokeStyle = GEAR.glasses; c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, LENS_P, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(-LENS_P + 1, -6); c.lineTo(-100, -18); c.stroke(); // the temple, back to the ear
  c.strokeStyle = css(GEAR.lens, 0.7); c.lineWidth = 3.5;
  c.beginPath(); c.arc(0, 0, LENS_P - 9, -2.4, -1.6); c.stroke();
}
/** A lens on a turned head (origin the eye's centre; the rig squashes it with the eye): the round frame, the glass, a glint. */
function paintLensT(c: C2) {
  c.fillStyle = css(GEAR.lens, 0.16); c.fill(ell(0, 0, LENS_T, LENS_T, 0));
  c.strokeStyle = GEAR.glasses; c.lineWidth = 6.5;
  c.beginPath(); c.arc(0, 0, LENS_T, 0, TAU); c.stroke();
  c.strokeStyle = css(GEAR.lens, 0.7); c.lineWidth = 3.2;
  c.beginPath(); c.arc(0, 0, LENS_T - 8, -2.4, -1.6); c.stroke();
}
/** The frames' inner edges (head units about the eye's centre): the profile's lens (radius 40, a 7-wide rim) and the
 * turned head's (33, 6.5): a lid's edge line drawn over the glass stays inside them. */
const LENS_P_IN = LENS_P - 3.5, LENS_T_IN = LENS_T - 3.25;
/** The edge line over the glass: a little thicker and fully opaque (the glass has lifted the eye under it toward the
 * lid's value, so the line carries the edge alone). */
const OVER_LENS = { w: 1.5, a: 1 };
/** Inside a lens of radius r squashed to r·sx across (a point about the eye's centre, head units)? */
const inLens = (p: Pt, r: number, sx: number) => (p[0] / (r * sx)) ** 2 + (p[1] / r) ** 2 <= 1;
/** The half-length (at most h0) of a line centred at (0, dy) about the eye's centre, at angle rot, kept inside that
 * lens (symmetric about its centre); 0 when its centre is outside. */
/** The half-length of a line centred at (0, dy) about an ellipse's centre (half-axes a across, b up), at angle rot,
 * kept inside it (symmetric about its centre); 0 when its centre is outside. */
function chordE(dy: number, rot: number, a: number, b: number) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const A = (c * c) / (a * a) + (s * s) / (b * b), B = (2 * dy * s) / (b * b), C = (dy * dy) / (b * b) - 1;
  if (C >= 0) return 0;
  const D = Math.sqrt(B * B - 4 * A * C);
  return Math.max(0, Math.min((B + D) / (2 * A), (-B + D) / (2 * A)));
}
/** The half-width a straight upper lid's patch needs (a half-ellipse standing `H` tall on its edge line, which runs
 * through (0, dy) from the socket at angle `rot`) to cover the part of the eye above that line: the eye an ellipse of
 * half-axes a, b centred at `o` from the socket (the gaze moves the eye, not the lid). It samples that arc from one
 * crossing of the edge to the other, both included, so the width moves smoothly as the lid does (samples spaced round
 * the whole eye entered the arc one by one, and the width jumped). As the patch gets too short to cover it, the width
 * grows until the caller's cap takes over. */
function lidCoverW(dy: number, rot: number, a: number, b: number, o: Pt, H: number) {
  const c = Math.cos(rot), s = Math.sin(rot);
  // the outline's height above the edge, in the lid's frame: y(t) = A cos t + B sin t + C (−y is up)
  const A = -s * a, B = c * b, C = -s * o[0] + c * (o[1] - dy), Rr = Math.hypot(A, B), phi = Math.atan2(B, A);
  if (C >= Rr) return 0; // the eye is all below the edge
  const al = C <= -Rr ? 0 : Math.acos(-C / Rr), n = 32;
  let w = 0;
  for (let i = 0; i <= n; i++) {
    const t = phi + al + ((TAU - 2 * al) * i) / n, px = o[0] + a * Math.cos(t), py = o[1] + b * Math.sin(t) - dy;
    const x = c * px + s * py, y = -s * px + c * py;
    w = Math.max(w, Math.abs(x) / Math.sqrt(Math.max(1e-4, 1 - (y / H) ** 2)));
  }
  return w;
}
function chordInLens(dy: number, rot: number, h0: number, r: number, sx: number) {
  const c = Math.cos(rot), s = Math.sin(rot), rx = r * sx;
  const A = (c * c) / (rx * rx) + (s * s) / (r * r), B = (2 * dy * s) / (r * r), C = (dy * dy) / (r * r) - 1;
  if (C >= 0) return 0;
  const D = Math.sqrt(B * B - 4 * A * C);
  return Math.max(0, Math.min(h0, (B + D) / (2 * A), (-B + D) / (2 * A)));
}
/** A short bar of the frame (the bridge, a temple), origin its left end, 40 long. */
function paintBar(c: C2) { c.fillStyle = GEAR.glasses; c.fill(smooth([[0, -3.2], [40, -3.2], [40, 3.2], [0, 3.2]], true, 0.2)); }
/** The backpack in side view, on its wearer's back (origin: the seat point; inside its bake box, x −140..−30, y
 * −222..−52): a school bag seen from the side — a domed padded body, a rounded flap over its top closed by a strap and buckle on its outer face, a puffy
 * front pocket, a side pocket, a small grab handle, the shoulder strap rising from its top over the wearer's shoulder; soft
 * shading (lit top and outer face, a broad shade toward the wearer's back and its base), no outlines, seams as fine lines. */
function paintBackpack(c: C2) {
  const g = GEAR, B = g.backpack, lit = g.backpackLit, shade = mixs(B, g.strap, 0.38), deep = mixs(B, g.strap, 0.62), hi = mixs(lit, g.stripe, 0.35);
  const strapLit = mixs(g.strap, lit, 0.35), metal = mixs(g.stripe, lit, 0.3);
  const lg = (x0: number, y0: number, x1: number, y1: number, st: Stops) => { const gr = c.createLinearGradient(x0, y0, x1, y1); for (const [k, col] of st) gr.addColorStop(k, col); return gr; };
  const rg = (x: number, y: number, r: number, st: Stops) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); for (const [k, col] of st) gr.addColorStop(k, col); return gr; };
  c.translate(6, 0); // (in against the body's back, which is narrower toward the shoulders)
  // the grab handle on top (behind the dome)
  c.lineCap = 'round';
  c.strokeStyle = g.strap; c.lineWidth = 5; c.beginPath(); c.moveTo(-100, -206); c.bezierCurveTo(-98, -222, -82, -222, -80, -208); c.stroke();
  // the body: a padded dome in profile, its back flat against the wearer's back, its outer face bulging a little; lit, as the
  // other gear, on the side toward the wearer's front (the light falls past the shoulder), its outer face and base in shade
  const body = smooth([[-58, -204], [-84, -214], [-110, -206], [-128, -182], [-134, -140], [-132, -96], [-122, -66], [-100, -57], [-68, -59], [-54, -74], [-51, -140], [-53, -188]], true, 0.42);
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
  const flap = smooth([[-56, -198], [-70, -213], [-96, -215], [-118, -203], [-132, -179], [-135, -152], [-127, -146], [-115, -157], [-98, -170], [-77, -177], [-57, -181]], true, 0.42);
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
  const pocket = smooth([[-125, -120], [-134, -112], [-138, -90], [-133, -72], [-119, -66], [-113, -80], [-115, -104]], true, 0.42);
  c.fillStyle = lg(-114, -120, -138, -66, [[0, mixs(B, lit, 0.35)], [0.6, B], [1, shade]]); c.fill(pocket);
  c.strokeStyle = css(deep, 0.65); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-126, -116); c.quadraticCurveTo(-134, -100, -132, -80); c.stroke();
  // the shoulder strap: padded, from the top of the back panel up over the shoulder (it goes on under the head: it
  // never ends in the air), its lit edge
  c.strokeStyle = g.strap; c.lineWidth = 13;
  c.beginPath(); c.moveTo(-66, -164); c.bezierCurveTo(-60, -182, -50, -198, -37, -212); c.stroke();
  c.strokeStyle = css(strapLit, 0.7); c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-62, -168); c.bezierCurveTo(-56, -184, -46, -199, -34, -211); c.stroke();
}
/** The backpack from the front: its straps over the shoulders. */
function paintStrapsFront(c: C2, slim: number) {
  c.save(); c.clip(frontShape(slim));
  c.fillStyle = GEAR.strap;
  // (from under the cheeks out over each shoulder's top, where a sliver shows between the cheek and the arm's root,
  // then down the chest beside the arm's inner edge and out under the arm: all of it shows when the arm is raised)
  for (const s of [-1, 1]) c.fill(smooth(([[28, -242], [52, -240], [72, -206], [78, -184], [66, -180], [58, -200], [44, -214], [36, -178], [48, -132], [37, -128], [23, -176], [22, -214]] as Pt[]).map(([x, y]) => [s * x * slim, y] as Pt), true, 0.3));
  c.restore();
}
function paintSuitBody(c: C2, slim: number, back: boolean) {
  const g = GEAR, sh = back ? backShape(slim) : bodyShape(slim);
  c.save(); c.clip(sh);
  const all = new Path2D(); all.rect(-150, -256, 300, 290);
  // (from the side its shade is the fur's own: the crescent down the back and over the haunch)
  if (back) cel(c, all, g.suitLit, g.suit, ell(40 * slim, -150, 92 * slim, 116, -0.2));
  else { c.fillStyle = g.suitLit; c.fill(all); c.fillStyle = g.suit; c.fill(bodyBackPlane(slim)); }
  c.strokeStyle = g.suitTrim; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-140, -70); c.lineTo(140, -70); c.stroke(); // the belt line
  c.lineWidth = 5;
  if (!back) {
    // the badge, on the flank behind the arm's root (the chest's is under the arm in profile); the zip down the front,
    // ahead of the arm, to the belt
    c.beginPath(); c.arc(-6 * slim, -160, 14, 0, TAU); c.stroke();
    c.fillStyle = css(g.suitTrim, 0.35); c.fill(ell(-6 * slim, -160, 10, 10));
    c.beginPath(); c.moveTo(64 * slim, -226); c.bezierCurveTo(72 * slim, -190, 86 * slim, -130, 88 * slim, -73); c.stroke();
  } else {
    c.fillStyle = g.suit;
    c.fill(smooth([[-70, -200], [10, -214], [30, -110], [-60, -96]], true, 0.3)); // the back pack
    c.strokeStyle = g.suitTrim; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-50, -170); c.lineTo(10, -176); c.stroke();
  }
  c.restore();
  // the collar ring
  c.fillStyle = g.suit;
  c.fill(ell(back ? 40 : 30 * slim, back ? -236 : -230, 48, 13, -0.15));
  c.strokeStyle = g.suitTrim; c.lineWidth = 4;
  c.beginPath(); c.ellipse(back ? 40 : 30 * slim, back ? -236 : -230, 48, 13, -0.15, 0, TAU); c.stroke();
}
/** The space suit from the front: the belt, the zip, the chest badge, the collar ring. Its lit panel is a teardrop
 * down the middle, narrow at the chest and wide at the belly: the shoulders and the flanks stay in the suit's dark
 * tone, so the sleeves (the lit tone, a dark band down their outer side) are told from the torso by tone. */
function paintSuitFront(c: C2, slim: number) {
  const g = GEAR, sh = frontShape(slim);
  c.save(); c.clip(sh);
  c.fillStyle = g.suit; c.fillRect(-140, -240, 280, 260);
  const edge: Pt[] = [[13, -244], [15, -200], [20, -166], [31, -136], [48, -109], [60, -80], [63, -50], [58, -22], [50, 0], [46, 30]];
  c.fillStyle = g.suitLit; c.fill(smooth(slimX([...edge, ...edge.map(([x, y]) => [-x, y] as Pt).reverse()], slim), true, 0.5));
  c.strokeStyle = g.suitTrim; c.lineCap = 'round';
  c.lineWidth = 7; c.beginPath(); c.moveTo(-140, -70); c.lineTo(140, -70); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(0, -228); c.lineTo(0, -76); c.stroke();
  // (the badge high on the chest, between the zip and the arm)
  c.lineWidth = 3.5; c.beginPath(); c.arc(12.5 * slim, -186, 6, 0, TAU); c.stroke();
  c.fillStyle = css(g.suitTrim, 0.35); c.fill(ell(12.5 * slim, -186, 4, 4));
  c.restore();
  c.fillStyle = g.suit; c.fill(ell(0, -232, 54, 13));
  c.strokeStyle = g.suitTrim; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -232, 54, 13, 0, 0, TAU); c.stroke();
}
/** The suit's cuff (origin its centre, across the arm: 8 along it, 2 × 26 across, scaled to the wrist). */
function paintCuff(c: C2) { c.fillStyle = GEAR.suitTrim; c.fill(smooth([[-4, -26], [4, -26], [4, 26], [-4, 26]], true, 0.3)); }
function paintToolbox(c: C2) {
  const g = GEAR;
  const box = smooth([[-56, -18], [56, -18], [58, 40], [-58, 40]], true, 0.12);
  cel(c, box, g.toolboxLit, g.toolbox, ell(-10, -10, 80, 30));
  c.strokeStyle = g.toolbox; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-24, -18); c.lineTo(-20, -40); c.lineTo(20, -40); c.lineTo(24, -18); c.stroke();
  c.fillStyle = GEAR.stripe; c.fillRect(-8, -2, 16, 12);
}

// ------------------------------------------------------------------------------------------------------------
// The arm's tube: a spine from the shoulder through a ROUNDED elbow to the wrist, sampled for the discs
// ------------------------------------------------------------------------------------------------------------
interface Knot { x: number; y: number; r: number; nx: number; ny: number }
/** The tube's knots (rig units): the elbow is a fillet (a quadratic from the upper arm into the forearm, its tangent
 * length about the elbow's radius × tan(bend/2), never past 40 % of either segment), the radius tapers shoulder →
 * elbow → wrist, a knot every fifth of the local radius (close enough that the discs' edge is one smooth line); n is
 * the spine's normal (the upper side of a forward arm, the inside of the bend). */
function armKnots(S: Pt, E: Pt, W: Pt, r0: number, r1: number, r2: number): Knot[] {
  const L1 = Math.hypot(E[0] - S[0], E[1] - S[1]) || 1e-3, L2 = Math.hypot(W[0] - E[0], W[1] - E[1]) || 1e-3;
  const d1: Pt = [(E[0] - S[0]) / L1, (E[1] - S[1]) / L1], d2: Pt = [(W[0] - E[0]) / L2, (W[1] - E[1]) / L2];
  const bend = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1));
  const tl = Math.min(0.4 * L1, 0.4 * L2, 1.35 * r1 * Math.tan(Math.min(1.35, bend) / 2));
  const A: Pt = [E[0] - d1[0] * tl, E[1] - d1[1] * tl], B: Pt = [E[0] + d2[0] * tl, E[1] + d2[1] * tl];
  // a dense polyline along the spine with each point's share of the way (0 shoulder, 1 wrist; the elbow's middle at
  // L1 ÷ (L1 + L2))
  const pts: { p: Pt; t: Pt }[] = [];
  const line = (a: Pt, b: Pt, d: Pt, n: number) => { for (let i = 0; i < n; i++) { const u = i / n; pts.push({ p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], t: d }); } };
  line(S, A, d1, 10);
  for (let i = 0; i < 12; i++) {
    const u = i / 12, v = 1 - u;
    const p: Pt = [v * v * A[0] + 2 * u * v * E[0] + u * u * B[0], v * v * A[1] + 2 * u * v * E[1] + u * u * B[1]];
    const tx = 2 * v * (E[0] - A[0]) + 2 * u * (B[0] - E[0]), ty = 2 * v * (E[1] - A[1]) + 2 * u * (B[1] - E[1]), m = Math.hypot(tx, ty) || 1;
    pts.push({ p, t: tl > 1e-3 ? [tx / m, ty / m] : d1 });
  }
  line(B, W, d2, 10);
  pts.push({ p: W, t: d2 });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]!.p[0] - pts[i - 1]!.p[0], pts[i]!.p[1] - pts[i - 1]!.p[1]));
  const total = cum[cum.length - 1]!, mid = L1 / (L1 + L2);
  const rAt = (s: number) => { const u = s / Math.max(1e-6, total); return u < mid ? lerp(r0, r1, smootherstep(0, mid, u) * 0.85 + 0.15 * (u / mid)) : lerp(r1, r2, (u - mid) / Math.max(1e-6, 1 - mid)); };
  const out: Knot[] = [];
  let s = 0, j = 0;
  for (let guard = 0; guard < 120; guard++) {
    while (j < pts.length - 2 && cum[j + 1]! < s) j++;
    const k = clamp((s - cum[j]!) / Math.max(1e-6, cum[j + 1]! - cum[j]!), 0, 1), a = pts[j]!, b = pts[j + 1]!;
    const tx = lerp(a.t[0], b.t[0], k), ty = lerp(a.t[1], b.t[1], k), m = Math.hypot(tx, ty) || 1, r = rAt(s);
    out.push({ x: lerp(a.p[0], b.p[0], k), y: lerp(a.p[1], b.p[1], k), r, nx: ty / m, ny: -tx / m });
    if (s >= total) break;
    s = Math.min(total, s + Math.max(1, 0.2 * r));
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------
// The character
// ------------------------------------------------------------------------------------------------------------
export type SqView = 'side' | 'back' | 'front';
export interface SqDrawOpts extends DrawOpts {
  /** world px per rig unit (default 1) */
  scale?: number;
  /** 1 facing right (default), −1 facing left (from the front: the tail on the left for 1, on the right for −1) */
  face?: 1 | -1;
  /** 'side' (profile; default), 'back' (three-quarter from behind, seated at a desk: the references) or 'front' (the
   * whole body toward us, reference 01: paws at the chest, the cream belly, haunches and feet, the tail rising behind one
   * side; the pose's angles read in the picture's plane, ArmAngles' rot and ab say how the arms open) */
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
  /** what to skip (a chair hides the legs) */
  noLegs?: boolean;
  /** the scene's light on the character, from the stage's look (default on): the key light's colour on the fur, a thin
   * counter rim on the side away from the key, a soft contact shadow (profile and front; none seated from behind, with
   * noLegs or as a silhouette). false: the flat cel character alone; or each one's strength (1 the default, 0 off):
   * contact 0 where the scene draws its own shadow or nothing is under the character (a jump off a ledge, a flight) */
  light?: false | { tint?: number; rim?: number; contact?: number };
  /** lights in the scene that reach the character (stage.ts's Source: a key it presses, the screen it faces, a lamp
   * over it; up to two reach each part, see lightBank for nearby lights): the fur within about a paw's length of one turned to its colour, a rim on
   * the head's and body's edges toward it (none on the limbs and ears, where inner edges and joints would show, nor
   * on the tail, which the body stands between), the eyes catching each, the counter rim giving way to them. None on a
   * silhouette or with `light: false`; a flat fill takes them in proportion. */
  sources?: readonly Source[] | null;
}
export interface Joints {
  /** world points (eye: the near eye; mouth: the middle of the lips) */
  head: Pt; eye: Pt; nose: Pt; mouth: Pt; pawN: Pt; pawF: Pt; tip: Pt; neck: Pt; chest: Pt; tailTop: Pt;
  shoulderN: Pt; shoulderF: Pt; elbowN: Pt; elbowF: Pt; wristN: Pt; wristF: Pt;
  grip: Pt;
  /** the scale in use */
  s: number;
}
/** A reach solved: the point for pose.reachN / reachF (rig units), whether the paw gets there, and by how much it
 * misses (world px; 0 when it reaches): beyond the whole arm, or nearer the shoulder than the folded arm's paw. */
export interface Reach { pt: Pt; ok: boolean; short: number }
/** The baked parts. (`upper` and `fore` are the arm's two discs, the shade one and the lit one: a scene's arm-only bake
 * that keeps `upper`, `fore` and `pawPoint` still draws a whole arm.) */
interface Parts {
  head: Art; eye: Art; mouth: Art; earN: Art; earF: Art; tuft?: Art; body: Art; back: Art; thigh: Art; foot: Art;
  upper: Art; fore: Art; paw: Art; pawPoint: Art; tail: Art; tailBack: Art;
  headT: Art[]; eyeT: Art; lidU: Art; lidL: Art; lidUT: Art; lidLT: Art; lidLine: Art; lidHorns: Art; blush: Art;
  /** the lower lid of a head turned part of the way (the full front's is lidLT, the profile's lidL) */
  lidLM: Art;
  /** the cream beside a cheek's raised lid (paintLidSeam) */
  lidSeam: Art;
  /** the turned eyes' glints, the eye's lash, a brow (optional: a scene's arm-only bake drops them) */
  glintT?: Art; lash?: Art; brow?: Art;
  mouthSeg: Art; mouthWavyP: Art; grinT: Art; ohT: Art;
  /** an eye's patch for the rig to lay under a grown eye: the profile's, the turned heads' (as headT) */
  patch: Art; patchT: Art[];
  front: Art; thighFront: Art; footFront: Art;
  hat?: Art; hatT?: Art[]; vest?: Art; vestBack?: Art; vestFront?: Art; glasses?: Art; lensT?: Art; bar?: Art; backpack?: Art; straps?: Art;
  cap?: Art; capT?: Art[];
  suit?: Art; suitBack?: Art; suitFront?: Art; suitUpper?: Art; suitFore?: Art; suitThigh?: Art; suitThighFront?: Art; cuff?: Art;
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
const BODY_W = 1.04, HEAD_K = 1.1;
/** The torso's length, as a switch (1: the body as painted, hardly taller from chin to floor than the head; the
 * references' squirrel has a body of one and a half heads or more, a chest the paws have room on): the body and what
 * it wears are drawn this much taller from the seat point up, and the neck and the shoulders ride up with it; the
 * hips, the feet and the tail's root stay where they are, so the figure stands and sits as before and only what is
 * above the haunch moves (at 1.08 the neck and the head with it 17 rig units, the shoulders 15, joints().chest 13).
 * Past 1.1 the crown passes the tail's dome, which the references keep above the skull. */
const TORSO: number = 1.08;
/** The shelf packing of Atlas.add (the same rule), to size the atlas to the parts a character bakes. */
function packHeight(width: number, sizes: [number, number, number][]): number {
  let x = 0, y = 0, rowH = 0;
  for (const [w, h, pad] of sizes) {
    const gw = Math.ceil(w + 2 * pad) + 2, gh = Math.ceil(h + 2 * pad) + 2;
    if (x + gw > width) { x = 0; y += rowH; rowH = 0; }
    x += gw; rowH = Math.max(rowH, gh);
  }
  return y + rowH;
}

/** Which baked head shows at a turn: 0 the profile, 1-3 the turned heads (YAWS). ONE head at every turn (`b` is `a`
 * and `k` 0, kept for what reads them): a change of drawing is a cut, as cut-out replacement is, never a fade of one
 * head over another, which showed as two heads in a frame. */
function headsAt(turn: number, front: boolean): { a: number; b: number; k: number } {
  // a head's band, as the rig has always read `turn`: the profile up to 0.46 (a small turn squashes it), the swap
  // inside 0.46-0.54, three-quarter from 0.54 to 1.5,
  // front beyond. The 62° head is the swap's in-between (from 0.47 to 0.53: with headTurn() a turn
  // lingers there for a few frames), so a turn passes profile → 62° → three-quarter and every held value from
  // 0.54 up is the three-quarter face toward us (0.46 and 0.54 are still exactly the profile and the three-quarter).
  // The body toward us reads the turn the other way: the face toward us under 0.5, the three-quarter from there.
  // Where the drawing changes is HEAD_CUTS, which heldTurn() keeps a frame's samples on one side of.
  const a = front ? (turn < HEAD_CUTS[1] ? 3 : 2) : turn >= HEAD_CUTS[3] ? 3 : turn >= HEAD_CUTS[2] ? 2 : turn >= HEAD_CUTS[0] ? 1 : 0;
  return { a, b: a, k: 0 };
}

export class Squirrel {
  readonly atlas: Atlas;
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
   * Bake the character (call it as a scene field, after the scene's Stage, so the Stage owns the texture).
   * res: texels per rig unit (default 0.9: crisp up to ~1 world px per unit at --scale 1).
   */
  constructor(spec: SquirrelSpec, o: { res?: number } = {}) {
    this.spec = spec;
    const f = spec.fur, slim = (this.slim = (spec.slim ?? 1) * BODY_W), g = spec.gear ?? {};
    this.headK = (spec.head ?? 1) * HEAD_K;
    const rl = lin(furTones(f).rim), rm = Math.max(1e-3, rl[0], rl[1], rl[2]);
    this.rimFur = [rl[0] / rm, rl[1] / rm, rl[2] / rm];
    const TB = tailBox(TAIL);
    const BW = Math.ceil(206 * slim) + 10, BX = Math.ceil(100 * slim) + 5, KW = Math.ceil(252 * slim) + 10, KX = Math.ceil(130 * slim) + 5;
    // (the front body holds the haunches inside its own outline: as wide as they are)
    const FW = Math.ceil(252 * slim) + 12, FX = Math.ceil(126 * slim) + 6;
    // (the haunch from the side: an egg behind and under its hip)
    const TW = Math.ceil(124 * slim) + 8, TX = Math.ceil(98 * slim) + 4;
    // every part: [key, w, h, px, py, paint, rim]; packed tallest first (below), the atlas sized to hold them
    type Spec = [string, number, number, number, number, (c: C2) => void, number?];
    const L: Spec[] = [
      ['tail', TB.x1 - TB.x0, TB.y1 - TB.y0, -TB.x0, -TB.y0, (c) => paintTail(c, f), 0.7],
      ['head', 272, 232, 108, 218, (c) => paintHead(c, f, !spec.tuft), 0.55],
      ...GEO.map((G, i): Spec => [`headT${i}`, 292, 236, 140, 222, (c) => paintHeadT(c, f, G, !spec.tuft), 0.55]),
      ['body', BW, 262, BX, 250, (c) => paintBody(c, f, slim), 0.45],
      ['back', KW, 280, KX, 262, (c) => paintBack(c, f, slim), 0.45],
      ['front', FW, 262, FX, 250, (c) => paintFront(c, f, slim), 0.45],
      ['thigh', TW, 136, TX, 62, (c) => paintThigh(c, f, slim)],
      ['thighFront', 104, 128, 52, 64, (c) => paintThighFront(c, f, slim)],
      ['eye', 76, 90, 38, 45, (c) => paintEye(c, f)],
      ['eyeT', 60, 66, 30, 33, (c) => paintEyeT(c, f)],
      ['earN', 90, 136, 45, 126, (c) => paintEar(c, f, false), 0.55],
      ['earF', 90, 136, 45, 126, (c) => paintEar(c, f, true), 0.3],
      ['foot', 92, 42, 20, 21, (c) => paintFoot(c, f)],
      ['footFront', 92, 40, 46, 38, (c) => paintFootFront(c, f)],
      ['upper', 2 * DISC_R + 2, 2 * DISC_R + 2, DISC_R + 1, DISC_R + 1, (c) => paintDisc(c, furTones(f).plane)],
      ['fore', 2 * DISC_R + 2, 2 * DISC_R + 2, DISC_R + 1, DISC_R + 1, (c) => paintDisc(c, furTones(f).mid)],
      ['paw', 66, 48, 18, 24, (c) => paintPaw(c, f, false)],
      ['pawPoint', 84, 48, 18, 24, (c) => paintPaw(c, f, true)],
      ['mouth', 34, 26, 17, 13, (c) => paintMouth(c, f)],
      ['lidU', 62, 32, 31, 31, (c) => paintLidU(c, ringCream(f))],
      ['lidL', 62, 44, 31, 13, (c) => paintLidL(c, ringCream(f, LID_TONE.lower))],
      ['lidUT', 62, 32, 31, 31, (c) => paintLidU(c, ringCream(f))],
      ['lidLT', 62, 44, 31, 13, (c) => paintLidL(c, furTones(f).lit)],
      ['lidLM', 62, 44, 31, 13, (c) => paintLidL(c, furTones(f).mid)],
      ['lidSeam', 32, 32, 31, 31, (c) => paintLidSeam(c, ringCream(f, LID_TONE.lower))],
      ['lidLine', 64, 6, 32, 3, (c) => paintLidLine(c, f)],
      ['lidHorns', 62, 14, 31, 12.5, (c) => paintLidHorns(c, ringCream(f))],
      ['blush', 32, 19, 16, 9.5, (c) => paintBlush(c, f)],
      ['mouthSeg', 8, 4, 4, 2, (c) => paintMouthSeg(c, f)],
      ['patch', 84, 100, 44, 57, (c) => paintPatch(c, f, 1, EYE_P.rx, EYE_P.ry)],
      ...GEO.map((G, i): Spec => [`patchT${i}`, 84, 100, 44, 57, (c) => paintPatch(c, f, G.ps)]),
      ['mouthWavyP', 34, 26, 26, 4, (c) => paintMouthWavyP(c, f)],
      ['grinT', 50, 32, 25, 12, (c) => paintOpenT(c, f, false)],
      ['ohT', 24, 32, 12, 12, (c) => paintOpenT(c, f, true)],
    ];
    if (spec.tuft) L.push(['tuft', 48, 66, 24, 58, (c) => paintTuft(c, f), 0.4]);
    if (g.hat) { L.push(['hat', 260, 112, 120, 254 - GEAR_DY, (c) => paintHat(c), 0.4]); GEO.forEach((G, i) => L.push([`hatT${i}`, 264, 120, 132, 256 - GEAR_DY, (c) => paintHatT(c, G), 0.4])); }
    if (g.cap) { L.push(['cap', 272, 124, 104, 250 - GEAR_DY, (c) => paintCap(c), 0.4]); GEO.forEach((G, i) => L.push([`capT${i}`, 264, 140, 112, 250 - GEAR_DY, (c) => paintCapT(c, G), 0.4])); }
    if (g.vest) { L.push(['vest', BW, 262, BX, 250, (c) => paintVest(c, slim, false)], ['vestBack', KW, 280, KX, 262, (c) => paintVest(c, slim, true)], ['vestFront', FW, 262, FX, 250, (c) => paintVestFront(c, slim)]); }
    if (g.glasses) L.push(['glasses', 156, 96, 112, 48, (c) => paintGlasses(c)], ['lensT', 76, 76, 38, 38, (c) => paintLensT(c)], ['bar', 41, 8, 0.5, 4, (c) => paintBar(c)]);
    if (g.backpack) L.push(['backpack', 110, 170, 140, 222, (c) => paintBackpack(c), 0.3], ['straps', FW, 262, FX, 250, (c) => paintStrapsFront(c, slim)]);
    if (g.suit) {
      L.push(
        ['suit', BW, 262, BX, 250, (c) => paintSuitBody(c, slim, false), 0.45],
        ['suitBack', KW, 280, KX, 262, (c) => paintSuitBody(c, slim, true), 0.45],
        ['suitFront', FW, 262, FX, 250, (c) => paintSuitFront(c, slim), 0.45],
        ['suitUpper', 2 * DISC_R + 2, 2 * DISC_R + 2, DISC_R + 1, DISC_R + 1, (c) => paintDisc(c, GEAR.suit)],
        ['suitFore', 2 * DISC_R + 2, 2 * DISC_R + 2, DISC_R + 1, DISC_R + 1, (c) => paintDisc(c, GEAR.suitLit)],
        ['suitThigh', TW, 136, TX, 62, (c) => paintSuitThigh(c, slim)],
        ['suitThighFront', 104, 128, 52, 64, (c) => paintSuitThighFront(c, slim)],
        ['cuff', 10, 54, 5, 27, (c) => paintCuff(c)],
      );
    }
    L.push(['toolbox', 124, 88, 62, 44, (c) => paintToolbox(c), 0.3]);
    // (the turned eyes' glints, the lash, the brow; small, so they pack into the last row's free width)
    L.push(['glintT', 26, 26, 13, 13, (c) => paintGlintT(c, f)], ['lash', 16, 14, 4, 10, (c) => paintLash(c, f)], ['brow', 36, 12, 18, 6, (c) => paintBrow(c, f)]);
    // packed tallest first (Atlas.add fills rows left to right, each row as tall as its tallest part: in the list's own
    // order a tall part of the gear landed in a row of eyes and lids and made that row as tall as a body, and some
    // gear sets no longer fitted the atlas). Nothing reads where a part sits: the parts are found by name
    L.sort((a, b) => b[2] - a[2]);
    const PAD = 5, AW = 1280;
    const AH = Math.min(2048, Math.ceil(packHeight(AW, L.map(([, w, h]): [number, number, number] => [w, h, PAD])) / 16) * 16 + 16);
    const A = (this.atlas = new Atlas(AW, AH, o.res ?? 0.9));
    const arts: Record<string, Art> = {};
    // rim: the outer masses only (0 on the limbs: no seams at the joints)
    for (const [key, w, h, px, py, paint, rim] of L) arts[key] = A.add(w, h, (c) => { c.save(); c.translate(px, py); paint(c); c.restore(); }, { anchor: [px / w, py / h], pad: PAD, rim: rim ?? 0 });
    arts.tailBack = arts.tail!; // (the seated tail is the same art, drawn a step smaller: TAIL_BACK_K)
    const rec = <K extends string>(pre: string, ks: K[]) => Object.fromEntries(ks.map((k) => [k, arts[pre + k]!])) as Record<K, Art>;
    const opt = (k: string) => arts[k];
    this.parts = {
      head: arts.head!, eye: arts.eye!, mouth: arts.mouth!, earN: arts.earN!, earF: arts.earF!, tuft: opt('tuft'),
      body: arts.body!, back: arts.back!, thigh: arts.thigh!, foot: arts.foot!,
      upper: arts.upper!, fore: arts.fore!, paw: arts.paw!, pawPoint: arts.pawPoint!, tail: arts.tail!, tailBack: arts.tailBack!,
      headT: GEO.map((_, i) => arts[`headT${i}`]!), eyeT: arts.eyeT!, lidU: arts.lidU!, lidL: arts.lidL!, lidUT: arts.lidUT!, lidLT: arts.lidLT!, lidLM: arts.lidLM!, lidSeam: arts.lidSeam!, lidLine: arts.lidLine!, lidHorns: arts.lidHorns!, blush: arts.blush!,
      glintT: opt('glintT'), lash: opt('lash'), brow: opt('brow'),
      mouthSeg: arts.mouthSeg!, mouthWavyP: arts.mouthWavyP!, grinT: arts.grinT!, ohT: arts.ohT!, patch: arts.patch!, patchT: GEO.map((_, i) => arts[`patchT${i}`]!),
      front: arts.front!, thighFront: arts.thighFront!, footFront: arts.footFront!,
      hat: opt('hat'), hatT: g.hat ? GEO.map((_, i) => arts[`hatT${i}`]!) : undefined, vest: opt('vest'), vestBack: opt('vestBack'), vestFront: opt('vestFront'),
      glasses: opt('glasses'), lensT: opt('lensT'), bar: opt('bar'), backpack: opt('backpack'), straps: opt('straps'),
      cap: opt('cap'), capT: g.cap ? GEO.map((_, i) => arts[`capT${i}`]!) : undefined,
      suit: opt('suit'), suitBack: opt('suitBack'), suitFront: opt('suitFront'), suitUpper: opt('suitUpper'), suitFore: opt('suitFore'),
      suitThigh: opt('suitThigh'), suitThighFront: opt('suitThighFront'), cuff: opt('cuff'),
    };
    this.toolbox = arts.toolbox!;
  }

  /** The rig solved: every part's pivot (rig units, facing right) and angle. */
  private solve(p: SqPose, view: SqView) {
    const back = view === 'back', front = view === 'front';
    const root: Pt = [p.dx, p.dy - p.lift];
    // from the front a lean (toward us) only settles the body a little; a nod tilts the head to the side
    const lean = front ? 0 : p.lean, sy0 = p.sy * (front ? 1 - 0.06 * Math.max(0, p.lean) : 1), sy = sy0 * TORSO;
    // (the torso's length stretches the body from the line of the feet up, so its base stays on the ground: the body's
    // art and every point on it are placed from `rootT`, the seat point moved by what that takes)
    const rootT = addP(root, rotP([0, SKF.footN[1] * sy0 * (1 - TORSO)], lean));
    const onBody = (q: Pt): Pt => { const r = rotP([q[0] * this.slim, q[1] * sy], lean); return addP(rootT, r); };
    // (the hips and the tail's root: where they are at any length of the torso)
    const onSeat = (q: Pt): Pt => addP(root, rotP([q[0] * this.slim, q[1] * sy0], lean));
    const neck = onBody(front ? SKF.neck : back ? SK.neckBack : SK.neck);
    const headA = front ? 0.35 * p.head : lean + p.head;
    const hk = this.headK;
    const onHead = (q: Pt): Pt => addP(neck, rotP([q[0] * hk, q[1] * hk], headA));
    // (from the front a posed arm leaves from the shoulder's outer corner, so a raised paw comes up beside the cheek;
    // one read as the idle hangs from further in, under the cheek, inside the pear's outline; between while mixPose
    // turns one into the other)
    const shFront = (q: Pt, a: ArmAngles, out: 1 | -1): Pt => onBody([q[0] + out * SKF.shoulderOut * (1 - idleOf(a)), q[1]]);
    const shN = front ? shFront(SKF.shoulderN, p.armN, 1) : onBody(back ? SK.shoulderBack : SK.shoulderN), shF = front ? shFront(SKF.shoulderF, p.armF, -1) : onBody(back ? SK.shoulderBackF : SK.shoulderF);
    const rk = armK(p, 'N'), rkF = armK(p, 'F');
    const arm = (sh: Pt, a: ArmAngles, reach: Pt | null | undefined, k: number, out: 1 | -1, rw = 1, pk = 0): ArmSolved => {
      const L1 = SK.upper * k, L2 = SK.fore * k;
      let elbow: Pt, wrist: Pt, short = 0, hang = 0.55;
      // the reach: the paw (not the wrist) lands on the target and continues the forearm, so the forearm and the paw
      // are one bone from the elbow to the target; the wrist sits a forearm's length along it
      const reached = (to: Pt) => {
        const dx = to[0] - sh[0], dy = to[1] - sh[1], dd = Math.hypot(dx, dy), L2p = L2 + SK.paw;
        // (from the front the elbow bends out to its own side: solve the arm on the −x side mirrored)
        const m = front && out < 0 ? -1 : 1, r = reach2([m * dx, dy], L1, L2p);
        const d1 = dirA(r.sh), d2 = dirA(r.sh + r.el), e = addP(sh, [m * d1[0] * L1, d1[1] * L1]);
        // (what the paw misses by: past the whole arm, or nearer than the folded arm's paw; and the joints, with the
        // target's direction, for a blend: r.sh is that direction less the elbow's offset, 0..π)
        return { elbow: e, wrist: addP(e, [m * d2[0] * L2, d2[1] * L2]), short: Math.max(0, dd - (L1 + L2p), Math.abs(L2p - L1) - dd), u: r.sh, bend: r.el, base: Math.atan2(m * dx, dy) };
      };
      const w = reach ? clamp(rw) : 0;
      if (w > 0 && w < 1) {
        // a blend into or out of a reach (mixPose): the arm goes from where the pose puts it to the reach as an arm
        // moves, never folding to nothing between two opposed forearms. Angles from hanging down, + forward, as reached()
        // solves them. An angle has to be cut somewhere on its circle to be blended, so each is read from a fixed
        // direction no arm takes, not from the other end, which moves during the blend. The reach's upper arm is taken
        // through its target's direction (the elbow's offset from it, 0..π, needs no cut), cut straight into the torso
        // in profile and from behind (−0.65, in the rig's frame: a cut turning with the lean would sweep across targets
        // as a pose change leans), over the head to the other side from the front (−2.36). In profile and
        // from behind the pose's own joints blend with the reach's (they need no cut); from the front, armBetween.
        const A = arm(sh, a, null, k, out), B = reached(reach!), m = front && out < 0 ? -1 : 1;
        const from = (x: number, lo: number) => lo + ((((x - lo) % TAU) + TAU) % TAU);
        const cut = front ? -2.36 : -0.65, uB = B.u + from(B.base, cut) - B.base;
        let el: Pt, wr: Pt;
        if (front) [el, wr] = armBetween(sh, [A.elbow, A.wrist], [B.elbow, B.wrist], w, m, uB);
        else {
          const u = lerp(a.sh + lean, uB, w), v = u + lerp(a.el, B.bend, w);
          el = addP(sh, [Math.sin(u) * L1, Math.cos(u) * L1]); wr = addP(el, [Math.sin(v) * L2, Math.cos(v) * L2]);
        }
        const a1 = Math.atan2(el[1] - sh[1], el[0] - sh[0]), a2 = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
        const hw = lerp(A.hang, 0, w);
        return { sh, elbow: el, wrist: wr, a1, a2, aPaw: front ? pawFront(a2, hw * (1 - pk), Math.hypot(wr[0] - el[0], wr[1] - el[1]) / L2) : a2 + pawDroop(a2) * (hw / 0.55) * (1 - pk), hang: hw, short: B.short };
      }
      if (reach && w >= 1) {
        ({ elbow, wrist, short } = reached(reach));
        hang = 0; // a reaching paw continues the forearm, from the front too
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
        const k0 = 1 - smootherstep(A0.sh, 0.35, a.sh), shI = a.sh + (0.2 - A0.sh) * k0;
        // (fold: 0 the resting arm, 1 a side pose's elbow bent 0.45 further; an elbow more open than the resting one
        // opens the idle a little too, so an arm that sways through rest does not stop dead there. It is read both
        // ways, as the resting arm's elbow and as a forward arm's, and the two are mixed by the shoulder, each within
        // its limits first: the fold then changes over the shoulder's whole way between them, at most by its range
        // over a radian and a half. Taken from the elbow shifted by the shoulder instead, the whole fold went by in a
        // sixth of a radian: an arm swinging through there, a walk's or a hop's, shot its paw up the chest, 19 u in a
        // frame. The elbow out from the side by 0.3 more than the arm's own opening, which a blend toward a posed arm
        // changes from its first frame: added to it, so the idle never jumps there)
        const foldOf = (el0: number) => { const xf = (a.el - el0) / 0.45; return xf >= 0 ? Math.min(1, xf) : softLimit(xf, 0.1, 0); };
        const fold = lerp(foldOf(0.55), foldOf(A0.el), k0);
        const I = w > 0 ? place(armFront({ sh: 0.06 + 0.25 * shI, el: lerp(1.4, 2.25, fold), rot: lerp(-0.95, -0.68, fold), ab: (a.ab ?? 0.1) + 0.3 }, out), lerp(0.72, 0.8, fold), lerp(0.88, 0.8, fold)) : null;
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
      // (a pointing paw, pk, continues the forearm: it turns there as pointN rises, instead of snapping at the swap)
      // in profile a resting paw droops from the wrist (pawDroop); a reaching or a pointing one continues the forearm
      const aPaw = front ? pawFront(a2, hang * (1 - pk), Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) / L2) : a2 + pawDroop(a2) * (hang / 0.55) * (1 - pk);
      return { sh, elbow, wrist, a1, a2, aPaw, hang, short };
    };
    const armN = arm(shN, p.armN, p.reachN, rk, 1, p.reachNw, smootherstep(0.25, 0.75, p.pointN));
    const armF = arm(shF, p.armF, p.reachF, rkF, -1, p.reachFw);
    const hipN = onSeat(front ? SKF.hipN : SK.hipN), hipF = onSeat(front ? SKF.hipF : SK.hipF);
    const leg = (hip: Pt, th: number, foot: number, step: number, near: boolean, plant?: Pt | null) => {
      // (a planted foot, the pose's plantN / plantF: the leg turns to it and gives along its length, k)
      const to = plant && !front ? legTo(near, this.slim, plant, hip) : null;
      let a = to ? to[0] : lean - th * 0.6, k = to ? to[1] : 1;
      if (!to && !front) {
        // (a leg that hangs from its thigh's angle, near the ground: it stands on it, standOn(), giving as a planted
        // one does)
        const own = addP(hip, heelFrom(a)), r0 = restHeel(near, this.slim), d = own[1] - r0[1] - p.dy, on = standOn(d, p.lift);
        if (on !== d) [a, k] = legTo(near, this.slim, [own[0] - r0[0], on + p.dy], hip);
      }
      const heel = addP(hip, heelFrom(a, k));
      return { hip, a, k, heel: [heel[0], heel[1] - (to ? 0 : step)] as Pt, footA: foot };
    };
    const legN = leg(hipN, p.thighN, p.footN, p.stepN, true, p.plantN), legF = leg(hipF, p.thighF, p.footF, p.stepF, false, p.plantF);
    if (front) {
      // (from the front the feet keep to the ground while the hips ride up and down over them, a walk's rise and fall,
      // a pose that stretches up or sinks: from about standing height the hips' height is the body's alone, as far as
      // the legs give, and the feet lift only by the step. Under that the feet come down with the seat, as a sitting
      // pose has them)
      const up = p.lift - BASE_POSE.lift, fl = up >= 0 ? p.lift - softLimit(up, (LEG_GIVE[1] - 1) * SK.heel[1], 0.8) : BASE_POSE.lift * smootherstep(0, 0.75 * BASE_POSE.lift, p.lift);
      const ground: Pt = [root[0], p.dy - fl];
      legN.heel = addP(addP(ground, [SKF.footN[0] * this.slim, SKF.footN[1]]), [0, -p.stepN]); legF.heel = addP(addP(ground, [SKF.footF[0] * this.slim, SKF.footF[1]]), [0, -p.stepF]);
    }
    const tailBase = onSeat(front ? SKF.tailBase : back ? SK.tailBaseBack : SK.tailBase);
    return { root: rootT, lean, sy, neck, headA, onHead, armN, armF, legN, legF, tailBase };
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
    const k = armK(p, arm), d = Math.hypot(pt[0] - sh[0], pt[1] - sh[1]), L1 = SK.upper * k, L2p = SK.fore * k + SK.paw;
    const short = Math.max(0, d - (L1 + L2p), Math.abs(L2p - L1) - d) * (o.scale ?? 1);
    return { pt, ok: short <= 0.5, short };
  }
  /** Put joints().tip on a world point with the near paw. Use a pointing pose for fingertip contact.
   * Solve to the tip, then give reachN the middle of that same paw. Subtracting a finger length from
   * the target before solving misses because the forearm turns as the elbow bends. */
  reachTip(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.tap): Reach {
    const target = this.local(x, y, wx, wy, o), sh = this.solve(p, o.view ?? 'side').armN.sh;
    const k = armK(p, 'N'), upper = SK.upper * k, fore = SK.fore * k;
    const r = reach2([target[0] - sh[0], target[1] - sh[1]], upper, fore + tipLength(p));
    const u = dirA(r.sh), v = dirA(r.sh + r.el);
    const pt: Pt = [sh[0] + upper * u[0] + (fore + SK.paw) * v[0], sh[1] + upper * u[1] + (fore + SK.paw) * v[1]];
    // Measure the full reach as drawn, including the slight bend the rig keeps at full extension.
    const { tip } = this.joints(x, y, { ...p, reachN: pt, reachNw: 1 }, o);
    const short = Math.hypot(tip[0] - wx, tip[1] - wy);
    return { pt, short, ok: short <= 0.5 };
  }
  /**
   * Point AT a world point from where the character stands (a gesture, not a touch): the point for reachN. The paw
   * goes out from the shoulder toward the target, `ext` of the arm's length (0.9: the elbow bent, the arm one curve),
   * its rise held between level and `maxRise` (rad above horizontal, 0.62): a target high above still gets a paw at
   * eye level in front of the face, as the pointing squirrel in reference 03 does, never a rod past the crown or across the
   * muzzle. Use reach() when the paw must land on the thing.
   */
  pointAt(x: number, y: number, wx: number, wy: number, o: SqDrawOpts = {}, p: SqPose = POSE.point, ext = 0.9, arm: 'N' | 'F' = 'N', maxRise = 0.62): Pt {
    const pt = this.local(x, y, wx, wy, o), R = this.solve(p, o.view ?? 'side'), sh = arm === 'N' ? R.armN.sh : R.armF.sh;
    // (from the side the paw always goes forward, as before; from the front toward the target's side)
    const side = (o.view ?? 'side') === 'front' && pt[0] < sh[0] ? -1 : 1;
    const rise = clamp(Math.atan2(sh[1] - pt[1], Math.max(1, side * (pt[0] - sh[0]))), -0.1, maxRise);
    const L = ((SK.upper + SK.fore) * armK(p, arm) + SK.paw) * ext, d = Math.min(L, Math.hypot(pt[0] - sh[0], pt[1] - sh[1]));
    return [sh[0] + side * Math.cos(rise) * d, sh[1] - Math.sin(rise) * d];
  }
  /** Where to stand (the x of the ground point, facing `o.face`) so the near paw reaches (wx, wy) with the arm
   * `ext` of its full length (0.8: a comfortable reach, the elbow bent), in pose p. */
  standFor(wx: number, wy: number, groundY: number, o: SqDrawOpts = {}, p: SqPose = POSE.tap, ext = 0.8): number {
    const s = o.scale ?? 1, face = o.face ?? 1, R = this.solve(p, o.view ?? 'side');
    const sh = R.armN.sh, L = ((SK.upper + SK.fore) * (p.reachK ?? 1) + SK.paw) * ext * s;
    const dy = wy - (groundY + sh[1] * s), dx = Math.sqrt(Math.max(0, L * L - dy * dy));
    return wx - face * (sh[0] * s + dx);
  }

  /** The face's points for the head showing (rig units): the near eye, the nose, the lips. */
  private facePts(p: SqPose, view: SqView, R: ReturnType<Squirrel['solve']>): { eye: Pt; nose: Pt; mouth: Pt } {
    const H = headsAt(p.turn, view === 'front'), i = H.k > 0.5 ? H.b : H.a;
    if (i === 0) {
      const sxP = 1 - 0.16 * smootherstep(0, 0.5, clamp(p.turn, 0, 1));
      return { eye: R.onHead([SK.eye[0] * sxP, SK.eye[1]]), nose: R.onHead([SK.nose[0] * sxP, SK.nose[1]]), mouth: R.onHead([SK.mouth[0] * sxP, SK.mouth[1]]) };
    }
    const G = GEO[i - 1]!;
    return { eye: R.onHead([G.eyes[0]!.x, G.eyes[0]!.y]), nose: R.onHead([G.nose.x, G.nose.y]), mouth: R.onHead([G.mouth.x, G.mouth.y]) };
  }
  /** Where things are, in world px (for props, taps, threads). */
  joints(x: number, y: number, p: SqPose, o: SqDrawOpts = {}): Joints {
    const s = o.scale ?? 1, face = o.face ?? 1, view = o.view ?? 'side', R = this.solve(p, view);
    const W2 = (q: Pt): Pt => [x + face * q[0] * s, y + q[1] * s];
    // (the paws as drawn: from the front a resting paw hangs from its wrist; in profile a paw that holds something
    // continues the forearm, as draw() places it and what it holds)
    const aN = o.hold && view !== 'front' ? R.armN.a2 : R.armN.aPaw;
    // (the tip marker swaps with the art at pointN 0.5; the paw's angle doesn't jump)
    const tipLen = tipLength(p), d = [Math.cos(aN), Math.sin(aN)], df = [Math.cos(R.armF.aPaw), Math.sin(R.armF.aPaw)];
    const F = this.facePts(p, view, R), tv = view === 'back' ? 'back' : 'side';
    return {
      head: W2(R.onHead([20 * (view === 'front' ? 0 : 1), -100])), eye: W2(F.eye), nose: W2(F.nose), mouth: W2(F.mouth), neck: W2(R.neck),
      pawN: W2(addP(R.armN.wrist, [d[0]! * SK.paw, d[1]! * SK.paw])), pawF: W2(addP(R.armF.wrist, [df[0]! * SK.paw, df[1]! * SK.paw])), tip: W2(addP(R.armN.wrist, [d[0]! * tipLen, d[1]! * tipLen])),
      chest: W2(addP(R.root, rotP([(view === 'front' ? 0 : 40) * this.slim, -150 * TORSO], R.lean))), tailTop: W2(addP(R.tailBase, rotP(tailTop(tv), this.tailRot(p, R.lean, view === 'back', 0.5)))),
      shoulderN: W2(R.armN.sh), shoulderF: W2(R.armF.sh), elbowN: W2(R.armN.elbow), elbowF: W2(R.armF.elbow),
      wristN: W2(R.armN.wrist), wristF: W2(R.armF.wrist), grip: W2(grip(R.armN)), s,
    };
  }

  /** The tail's angle about its root: it follows a third of the body's lean in profile; seated from behind, the plume
   * rests against the back, so it follows most of it (a hunch over the keys never opens a gap between them). */
  /** the tail's turn about its root; `flexK` adds that share of its flex (a point on a bent tail lies half its turn
   * round from the root: 0.5 for the tail's top) */
  private tailRot(p: SqPose, lean: number, back: boolean, flexK = 0) { return lean * (back ? 0.75 : 0.3) + (back ? TAIL_BACK_TURN : 0) + p.tail + flexK * (p.tailBend ?? 0); }
  /** Draw the squirrel at (x, y) (the ground point under the hip, or the seat point) in pose p. */
  draw(st: Stage, x: number, y: number, p: SqPose, o: SqDrawOpts = {}) {
    const s = o.scale ?? 1, face = o.face ?? 1, view = o.view ?? 'side', back = view === 'back', front = view === 'front', P2 = this.parts;
    const R = this.solve(p, view), rk = armK(p, 'N'), rkF = armK(p, 'F');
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
      return { ...S, width: S.width ?? clamp(7 * s * sp, 2, 14), near: Math.min(S.near ?? SOURCE.near, (55 * s * sp) / Math.max(1e-6, S.r * ls)) };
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
    const mul = (t: [number, number, number]): Col => (tint ? (Array.isArray(tint) ? [t[0] * tint[0]!, t[1] * tint[1]!, t[2] * tint[2]!] : mulHex(tint, t)) : t);
    // where a back light can't reach the head and the ears: where they lie over the tail's plume (a circle: its centre
    // and radius under the tail's sway and curl, on screen), so their counter rim is kept outside it. A scene's own
    // clip wins: then only the tail takes the counter rim.
    const sceneClip = o.clip === undefined ? st.clip : o.clip;
    let plume: Clip | null | undefined;
    const plumeClip = (): Clip | null => {
      if (plume !== undefined) return plume;
      const k = tailK(view), cu = p.tailCurl, sxT = 1 / Math.sqrt(cu), c = TAIL_DEF.c;
      const pc = addP(R.tailBase, rotP([c[0] * k * sxT, c[1] * k * cu], this.tailRot(p, R.lean, back, 0.4)));
      const q = st.project(x + face * pc[0] * s, y + pc[1] * s, o.depth ?? 1);
      plume = { x: q.x, y: q.y, r: (PLUME_R + PLUME_NAPE) * k * 0.5 * (sxT + cu) * s * q.s, feather: 4, outside: true };
      return plume;
    };
    const put = (a: Art | undefined, q: Pt, rot: number, o2: { sx?: number; sy?: number; tint?: Col; scale?: number; alpha?: number; rimColor?: Col; anchor?: readonly [number, number]; counter?: boolean | 'outer'; srcRim?: number; bend?: number; crop?: readonly [number, number, number, number] } = {}) => {
      if (!a) return;
      const al = (o.alpha ?? 1) * (o2.alpha ?? 1);
      if (al <= 0.002) return;
      const X = x + face * q[0] * s, Y = y + q[1] * s;
      const geo = { rot: face * rot, sx: face * (o2.sx ?? 1) * s * (o2.scale ?? 1), sy: (o2.sy ?? 1) * s * (o2.scale ?? 1), anchor: o2.anchor, bend: o2.bend ? face * o2.bend : undefined };
      st.sprite(a, X, Y, {
        ...base, ...geo,
        tint: o2.tint ?? tint, alpha: al, rim: rimK * (a.rim ?? 0) * (sil ? 3 : 1), rimColor: o2.rimColor ?? (sil ? sil.rim : undefined) ?? o.rimColor,
        sourceRim: o2.srcRim ?? a.rim ?? 0, crop: o2.crop,
      });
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
    // the arm: one tube of discs along its spine (shade discs, then the lit ones shifted toward the lit side), the paw
    // (`part`: all of it; 1 only the upper arm, to the elbow; 2 only from the elbow on, with the paw: the front view
    // draws a raised forearm again over the head)
    const tube = (A: ReturnType<Squirrel['solve']>['armN'], k: number, tn: Col | undefined, paw: Art | null, out: 1 | -1 = 1, part: 0 | 1 | 2 = 0, alpha = 1) => {
      const th = Math.sqrt(k) * (front ? 0.96 : 1), K = armKnots(A.sh, A.elbow, A.wrist, SK.rSh * th, SK.rEl * th, SK.rWr * th);
      const dark = g.suit ? P2.suitUpper ?? P2.upper : P2.upper, lit = g.suit ? P2.suitFore ?? P2.fore : P2.fore;
      const m = K.length - 1, L1 = Math.hypot(A.elbow[0] - A.sh[0], A.elbow[1] - A.sh[1]), L2 = Math.hypot(A.wrist[0] - A.elbow[0], A.wrist[1] - A.elbow[1]);
      // (the elbow's knot, and the first knot whose lit disc reaches the elbow's shade disc: a part's lit discs start
      // there, so they cover what its first shade disc put over the other part)
      const jE = part ? Math.round((m * L1) / Math.max(1e-6, L1 + L2)) : 0;
      let jL = jE; while (jL > 0 && Math.hypot(K[jL - 1]!.x - K[jE]!.x, K[jL - 1]!.y - K[jE]!.y) < K[jE]!.r + K[jL - 1]!.r) jL--;
      const inD = (i: number) => (part === 1 ? i <= jE : part === 2 ? i >= jE : true), inL = (i: number) => (part === 1 ? i <= jE : part === 2 ? i >= jL : true);
      // (the shade discs a hair smaller than the arm's own, so where the two are one size, at the arm's root, no dark
      // hairline rings it on the body)
      if (dark) K.forEach((n, i) => { if (inD(i)) put(dark, [n.x, n.y], 0, { scale: Math.max(0.1, n.r - 0.8) / DISC_R, tint: tn, alpha }); });
      // the arm's own tone over them, each disc pushed toward the light (from above and a little from the front) and
      // smaller by as much: the tube's far edge stays its edge, and the side turned from the light is left as ONE band
      // of the shadow tone with a crisp edge, a third of the arm's width at most, none at the shoulder (so the arm
      // grows out of the body with no cap) and none where the arm runs along the light (so the band changes sides
      // through nothing, never with a jump). The band tapers out again before the wrist (a crescent, not a stripe), so
      // the paw, whose heel is the arm's own tone, takes over with no seam.
      // From the front the light comes from above and from the body's middle, so the band lies along the outside of a
      // resting arm's bend, one crescent with no change of side: down the upper arm's outer edge, round the elbow and
      // along the forearm's underside to the wrist, under the paw's heel (reference 01: the forearm's underside one
      // crisp shadow shape).
      const lx = front ? -0.42 * out : 0.34, ly = -0.94, u0 = front ? ARM_BAND.front : ARM_BAND.side;
      if (lit) K.forEach((n, i) => {
        if (!inL(i)) return;
        const u = i / Math.max(1, m), e = ARM_SHADE * clamp((n.nx * lx + n.ny * ly) / 0.3, -1, 1) * smootherstep(u0[0], u0[1], u) * (1 - smootherstep(u0[2], u0[3], u));
        put(lit, [n.x + n.nx * e * n.r, n.y + n.ny * e * n.r], 0, { scale: ((1 - Math.abs(e)) * n.r) / DISC_R, tint: tn, alpha });
      });
      if (part === 1) return;
      // the suit's cuff, across the forearm a little above the wrist (its tangent: the spine's normal turned back)
      if (g.suit && P2.cuff && K.length > 3) {
        let j = m; while (j > 1 && Math.hypot(K[j]!.x - K[m]!.x, K[j]!.y - K[m]!.y) < 12) j--;
        const n = K[j]!; put(P2.cuff, [n.x, n.y], Math.atan2(n.nx, -n.ny), { sy: n.r / 26, tint: tn, alpha });
      }
      // from the front a resting paw hangs from the wrist toward the ground (reference 01's paws at the chest)
      if (paw) put(paw, A.wrist, A.aPaw, { tint: tn, alpha });
    };
    // the shadow an arm throws on the body under it (reference 01, 02: a crisp darker shape under each forearm and paw,
    // on the fur and on the cream alike): the body's own art drawn again a step darker, each time kept to a circle a
    // little under one of the arm's knots, so together they are the arm's own shape pushed down; the arm, drawn after,
    // covers all of it but a crescent under it. It goes where the arm goes: none off the body, none at the shoulder
    // (the arm grows out of the body there), none under a scene's own clip (a sprite takes one clip) or on a
    // silhouette. It weakens with the character's flatness and goes while the character fades (all of it from 0.6 of
    // its alpha down), so it never comes or goes in one frame.
    // (the arm's shape as rounds a little under its knots and its paw; `far`: how much further down they fall)
    const castRounds = (A: ReturnType<Squirrel['solve']>['armN'], k: number, far = 1) => {
      const th = Math.sqrt(k) * (front ? 0.96 : 1), K = armKnots(A.sh, A.elbow, A.wrist, SK.rSh * th, SK.rEl * th, SK.rWr * th), m = K.length - 1;
      const cs: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i <= m; i += 2) {
        const n = K[i]!, e = smootherstep(ARM_CAST.from[0], ARM_CAST.from[1], i / Math.max(1, m));
        if (e > 0.02) cs.push({ x: n.x + (front ? 0 : ARM_CAST.dx) * e * n.r, y: n.y + ARM_CAST.dy * far * e * n.r, r: n.r });
      }
      const aP = o.hold && !front && A === R.armN ? A.a2 : A.aPaw, d = [Math.cos(aP), Math.sin(aP)], rw = SK.rWr * th;
      for (const [t, r] of ARM_CAST.paw) cs.push({ x: A.wrist[0] + d[0]! * t + (front ? 0 : ARM_CAST.dx) * rw, y: A.wrist[1] + d[1]! * t + ARM_CAST.dy * far * rw, r });
      return cs;
    };
    const armCast = (arts: (Art | undefined)[], A: ReturnType<Squirrel['solve']>['armN'], k: number) => {
      const kS = unflat * smootherstep(0.6, 1, o.alpha ?? 1);
      if (sceneClip || sil || kS <= 0.01) return;
      const cs = castRounds(A, k);
      for (const a of arts) {
        if (!a) continue;
        const W = a.w + 2 * a.pad, H = a.h + 2 * a.pad;
        // (the fur's rounds a little smaller under what the character wears, whose own rounds then cover their soft edge: drawn
        // the same size, a hair of dark fur showed round each on a vest)
        const fur = a === P2.body || a === P2.back || a === P2.front, in1 = fur && arts.some((b) => b && b !== a) ? 1.5 : 0;
        for (const ci of cs) {
          // (the circle in the art's own frame: only that part of the art is drawn)
          const l = rotP([ci.x - R.root[0], ci.y - R.root[1]], -R.lean), u = (l[0] + a.ax * a.w + a.pad) / W, v = (l[1] / R.sy + a.ay * a.h + a.pad) / H, du = (ci.r + 2) / W, dv = (ci.r / R.sy + 2) / H;
          if (u + du <= 0 || u - du >= 1 || v + dv <= 0 || v - dv >= 1) continue;
          const q = P(x + face * ci.x * s, y + ci.y * s, d1);
          st.sprite(a, x + face * R.root[0] * s, y + R.root[1] * s, {
            ...base, rot: face * R.lean, sx: face * s, sy: R.sy * s, tint: mul(fur ? armCastTint(this.spec.fur) : ARM_CAST.gear), alpha: kS * (o.alpha ?? 1), rim: 0, sourceRim: 0,
            crop: [clamp(u - du), clamp(v - dv), clamp(u + du), clamp(v + dv)], clip: { x: q.x, y: q.y, r: Math.max(0.5, ci.r * s * q.s - in1), feather: 1 },
          });
        }
      }
    };
    // the same shadow on the tail, where an arm lies over it from the front (a shrug's far arm, a cheer's): the tail is
    // the fur's own tone, so an arm over it reads by the shadow under it, as it does on the body. The tail's art drawn
    // again a step darker inside each round, placed exactly as the tail is: on the backdrop it draws nothing, and the
    // body, drawn after, covers what falls behind it. Only the rounds near the tail are drawn.
    const armCastTail = (A: ReturnType<Squirrel['solve']>['armN'], k: number, rot: number, sx: number, sy: number) => {
      const kS = unflat * smootherstep(0.6, 1, o.alpha ?? 1), a = P2.tail;
      if (!a || sceneClip || sil || kS <= 0.01) return;
      const reach = Math.hypot(a.w, a.h) * Math.max(sx, sy);
      for (const ci of castRounds(A, k, ARM_CAST.tail)) {
        const l = rotP([ci.x - R.tailBase[0], ci.y - R.tailBase[1]], -rot);
        if (l[0] / sx > a.w * (1 - a.ax) + ci.r || l[0] / sx < -a.w * a.ax - ci.r || l[1] / sy > a.h * (1 - a.ay) + ci.r || l[1] / sy < -a.h * a.ay - ci.r || Math.hypot(l[0], l[1]) > reach) continue;
        const q = P(x + face * ci.x * s, y + ci.y * s, d1);
        st.sprite(a, x + face * R.tailBase[0] * s, y + R.tailBase[1] * s, {
          ...base, rot: face * rot, sx: face * sx * s, sy: sy * s, bend: p.tailBend ? face * p.tailBend : undefined, tint: mul(armCastTint(this.spec.fur)), alpha: kS * (o.alpha ?? 1), rim: 0, sourceRim: 0,
          clip: { x: q.x, y: q.y, r: Math.max(0.5, ci.r * s * q.s), feather: 1 },
        });
      }
    };
    // 0 the contact shadow, under it all (profile and front, on the ground or a seat)
    // (and none for a bake whose body was dropped: a second pass that draws only an arm over a prop)
    const kC = lt && !back && !o.noLegs && P2.body && P2.thigh ? CHAR_LIGHT.contact * (lo!.contact ?? 1) * unflat * (o.alpha ?? 1) : 0;
    if (kC > 0.002) {
      // off the ground (a hop, a stride's lift) it shrinks and fades
      const air = clamp(1 - Math.max(0, -p.dy) / 90 - Math.max(0, p.lift - 16) / 70), w = 0.7 + 0.3 * air, cx = x + face * (p.dx + (front ? -18 : 4) * this.slim) * s;
      const co = { depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip };
      if (air > 0.01) {
        st.contact(cx - face * 6 * s, y + 3 * s, (front ? 290 : 250) * s * this.slim * w, 30 * s * w, { ...co, alpha: 0.6 * kC * air });
        st.contact(cx + face * 8 * s, y + 2 * s, (front ? 200 : 160) * s * this.slim * w, 13 * s * w, { ...co, alpha: 0.75 * kC * air });
        // and its core: tight and dark under the soles and the haunch (its upper edge the figure's own base, its lower
        // edge soft), darker than the look's shadow so it still reads on a dark floor
        const sh = lin(st.look.shadow), core: RGB = [sh[0] * CONTACT_CORE.dark, sh[1] * CONTACT_CORE.dark, sh[2] * CONTACT_CORE.dark];
        st.disc(x + face * (p.dx + (front ? 0 : -2) * this.slim) * s, y + 1.5 * s, (front ? 118 : 98) * s * this.slim * w, core, { ...co, ry: CONTACT_CORE.ry * s * w, feather: CONTACT_CORE.feather * s, alpha: CONTACT_CORE.alpha * kC * air });
      }
    }
    // 1 the tail (behind everything): it sways about its root and flexes along its length (the pose's tailBend)
    const curl = p.tailCurl, tk = tailK(view);
    // (and behind it, in profile, the back of the neck: NAPE. How far the tail's edge has left the nape: its turn
    // against the body's lean at the nape's height, and what a tighter curl narrows it by. The round goes with a
    // fading figure too, all of it from 0.6 of its alpha down, where it would show through the head)
    if (!back && !front && P2.body && (P2.head || P2.headT)) {
      const gap = Math.max(0, R.lean - this.tailRot(p, R.lean, false, 0.35)) * NAPE.h + NAPE.edge * Math.max(0, 1 - 1 / Math.sqrt(curl));
      const kN = (1 - smootherstep(NAPE.open[0], NAPE.open[1], gap)) * smootherstep(0.6, 1, o.alpha ?? 1);
      if (kN > 0.02) put(P2.upper, addP(R.root, rotP([NAPE.at[0] * this.slim, NAPE.at[1] * R.sy], R.lean)), 0, { scale: (NAPE.r * kN) / DISC_R, counter: false });
    }
    put(P2.tail, R.tailBase, this.tailRot(p, R.lean, back), { sx: tk / Math.sqrt(curl), sy: tk * curl, rimColor: sil?.tailRim, counter: 'outer', srcRim: 0, bend: p.tailBend }); // (no source rim: a light the character acts on is in front of it, the body between)
    if (front) for (const A of [R.armF, R.armN]) armCastTail(A, A === R.armN ? rk : rkF, this.tailRot(p, R.lean, back), tk / Math.sqrt(curl), tk * curl);
    const hk = this.headK, ex = exprOf(p);
    // an eye catching a source in the scene: a small round glint of its colour on the iris, on the side toward it,
    // under the lids (q: the iris on the head; vis: how much of the eye shows; sxk: its width in this view)
    const catchlight = (q: Pt, vis: number, sxk: number, open: number, rot: number) => {
      if (!sources || !P2.glintT || vis <= 0.002 || open <= 0.02) return;
      const X = x + face * q[0] * s, Y = y + q[1] * s;
      // (its own glint art, one for each of the two sources that reach it most, tinted and turned with the face: at most
      // about half the eye's white glint, growing with its light, none while it is off; toward it on screen, turned back
      // into the world through the camera's roll, and drawn in toward the iris's centre as the lids close, so a blink
      // never leaves it on the cheek)
      const w = Math.max(0.6, Math.abs(sxk)), u = 9 * hk * s * w * open * open, cr = Math.cos(st.cam.rot), sr = Math.sin(st.cam.rot);
      for (const n of srcNear(X, Y)) {
        const k = n.w * vis;
        if (k <= 0.01) continue;
        const wx = o.screen ? n.ux : n.ux * cr + n.uy * sr, wy = o.screen ? n.uy : -n.ux * sr + n.uy * cr;
        const g = 0.5 * hk * s * w * Math.sqrt(Math.min(1, k));
        st.sprite(P2.glintT, X + wx * u, Y + wy * u, { ...base, sources: null, rimWidth: undefined, rim: 0, rot: face * rot, sx: face * g, sy: g * open, tint: n.S.color, gain: 1.05, alpha: (o.alpha ?? 1) * Math.min(1, 1.2 * k) });
      }
    };
    if (front) {
      // FROM THE FRONT (reference 01): the body, the haunches and feet over it, both arms in front, then the head
      put(g.suit ? P2.suitFront ?? P2.front : P2.front, R.root, 0, { sy: R.sy, counter: false });
      if (g.vest) put(P2.vestFront, R.root, 0, { sy: R.sy, counter: false });
      if (g.backpack) put(P2.straps, R.root, 0, { sy: R.sy, counter: false });
      for (const A of [R.armF, R.armN]) armCast([g.suit ? P2.suitFront ?? P2.front : P2.front, g.vest ? P2.vestFront : undefined, g.backpack ? P2.straps : undefined], A, A === R.armN ? rk : rkF);
      if (!o.noLegs) {
        // (one art, drawn for the +x side: mirrored on the other)
        for (const L of [R.legF, R.legN]) put(g.suit ? P2.suitThighFront ?? P2.thighFront : P2.thighFront, L.hip, 0, { sx: L === R.legF ? -1 : 1 });
        // (flat on their soles: the sole is the art's lower edge)
        put(P2.footFront, R.legF.heel, 0); put(P2.footFront, R.legN.heel, 0);
      }
      // (a raised forearm and its paw come toward us, in front of the head: startled's paws at the cheeks. They are
      // drawn again over the head, fading in while the wrist is still too low for the paw to reach the chin, so
      // nothing jumps; an arm that holds something stays under what it holds)
      const over = (A: ReturnType<Squirrel['solve']>['armN']) => (o.hold ? 0 : smootherstep(R.neck[1] + 44, R.neck[1] + 24, A.wrist[1]));
      const ovF = over(R.armF), ovN = over(R.armN), pawN = p.pointN > 0.5 ? P2.pawPoint : P2.paw;
      tube(R.armF, rkF, undefined, P2.paw, -1, ovF >= 1 ? 1 : 0);
      tube(R.armN, rk, undefined, pawN, 1, ovN >= 1 ? 1 : 0);
      if (o.hold) {
        put(o.hold, grip(R.armN), o.holdRot ?? 0, { scale: o.holdScale ?? 1, sx: face, anchor: o.holdAnchor, tint: undefined, rimColor: undefined, counter: false });
      }
      this.drawHead(put, R, p, ex, true, hk, catchlight);
      if (ovF > 0) tube(R.armF, rkF, undefined, P2.paw, -1, 2, ovF);
      if (ovN > 0) tube(R.armN, rk, undefined, pawN, 1, 2, ovN);
      return;
    }
    // 2 far ear, far arm, far leg (behind the body)
    const H = headsAt(p.turn, false);
    const kP = H.a === 0 ? 1 : H.b === 0 ? 1 - H.k : 0;
    // (under a hard hat or a cap the far ear is shorter and a droop moves it less, as the near one: drawHeadAt)
    const droopF = ex.droop * (g.hat || g.cap ? 0.4 : 1);
    if (kP > 0) put(P2.earF, R.onHead(SK.earF), R.headA - 0.62 - 0.18 * (p.ears + ex.ears) + 0.7 * droopF, { sy: (1 + 0.08 * (p.ears + ex.ears)) * (g.hat || g.cap ? 0.76 : 1) * (1 - 0.2 * droopF), scale: hk * 0.86, alpha: kP , srcRim: 0 });
    // the haunch from the side: a big mass of the body, so it turns with its leg only part of the way (THIGH_TURN) and
    // stays ON its foot (its ankle on the heel): standing it is the pear's rear, in a stride it slides along the body
    // with the foot and opens behind it as the leg trails, sitting it lies forward into the lap, and it never swings
    // down through the seat
    const haunch = (L: { a: number; heel: Pt }, o2: { tint?: Col; sx?: number } = {}) => {
      const sw = L.a - R.lean - THIGH_REST.a, th = R.lean + THIGH_REST.a + lerp(THIGH_TURN[0], THIGH_TURN[1], smootherstep(-0.2, 0.2, sw)) * sw, q = rotP(SK.heel, th);
      put(g.suit ? P2.suitThigh : P2.thigh, [L.heel[0] - q[0], L.heel[1] - q[1]], th, o2);
    };
    const farUp = !back && R.armF.wrist[1] < R.neck[1] - 10 && R.armF.wrist[0] < R.neck[0]; // a far paw raised behind the crown (cheer)
    const farArm = () => tube(R.armF, rkF, mul(FAR_TINT), P2.paw);
    if (!back) {
      if (!o.noLegs) {
        // (the far haunch a little narrower, so at rest all of it hides behind the body, whose back the near one's is)
        put(P2.foot, R.legF.heel, R.legF.footA, { tint: mul(FAR_TINT) });
        haunch(R.legF, { tint: mul(FAR_TINT), sx: 0.82 });
      }
      if (!farUp) farArm();
    } else farArm();
    // 3 the body (and what it wears)
    // (no counter rim on the body: its back edge lies over the tail, where a back light can't reach)
    put(back ? P2.back : P2.body, R.root, R.lean, { sy: R.sy, counter: false });
    if (g.suit) put(back ? P2.suitBack : P2.suit, R.root, R.lean, { sy: R.sy, counter: false });
    if (g.vest) put(back ? P2.vestBack : P2.vest, R.root, R.lean, { sy: R.sy, counter: false });
    armCast([back ? P2.back : P2.body, g.suit ? (back ? P2.suitBack : P2.suit) : undefined, g.vest ? (back ? P2.vestBack : P2.vest) : undefined], R.armN, rk);
    // (the pack over the body's shadow, then its own: a paw reaching back casts on the pack, never the fur's tone on it)
    if (g.backpack && !back) { put(P2.backpack, R.root, R.lean, { sy: R.sy, counter: false }); armCast([P2.backpack], R.armN, rk); }
    // 4 near leg
    if (!back && !o.noLegs) {
      put(P2.foot, R.legN.heel, R.legN.footA);
      haunch(R.legN);
    }
    // 5 the head: profile or turned, eyes, lids, mouth, ears, gear
    this.drawHead(put, R, p, ex, false, hk, catchlight);
    // a far paw raised up behind the crown (cheer) shows over the back of the head
    if (farUp) farArm();
    // 6 the near arm (in front of the body) and what it holds
    // (a stretched arm thickens with it, √reachK, so it stays one limb as thick as the references' raised arm)
    if (o.hold) {
      tube(R.armN, rk, undefined, null);
      // never mirrored (a held sheet's writing must read): sx = face undoes the facing's flip
      put(o.hold, grip(R.armN), o.holdRot ?? 0, { scale: o.holdScale ?? 1, sx: face, anchor: o.holdAnchor, tint: undefined, rimColor: undefined, counter: false });
      put(p.pointN > 0.5 ? P2.pawPoint : P2.paw, R.armN.wrist, R.armN.a2);
    } else tube(R.armN, rk, undefined, p.pointN > 0.5 ? P2.pawPoint : P2.paw);
  }

  /** The head showing at the pose's turn, with its face: one drawing, whatever the turn (headsAt). */
  private drawHead(put: PutFn, R: ReturnType<Squirrel['solve']>, p: SqPose, ex: Expr, front: boolean, hk: number, catchlight: EyeLight) {
    // (a bake whose head parts were dropped, a scene's arm-only second pass, draws no head)
    if (!this.parts.head && !this.parts.headT) return;
    const H = headsAt(p.turn, front);
    this.drawHeadAt(put, R, p, ex, H.a, 1, hk, catchlight);
  }
  /** One baked head (0 the profile, 1-3 the turned heads) and its face at alpha `al`. */
  private drawHeadAt(put: PutFn, R: ReturnType<Squirrel['solve']>, p: SqPose, ex: Expr, i: number, al: number, hk: number, catchlight: EyeLight) {
    const P2 = this.parts, g = this.spec.gear ?? {};
    const earUp = p.ears + ex.ears;
    // under a hard hat or a cap the ears are shorter (about three quarters: they come out of it as ears), and a droop
    // swings and shortens them less: drooped all the way, they lay along the crown's sides as a rim of fur with their
    // tufts over it
    const earK = g.hat || g.cap ? 0.74 : 1, earDroop = ex.droop * (g.hat || g.cap ? 0.4 : 1);
    // the eyes: open (the pose's blink and wideness, the expression's), and the lids over them
    const eyeOpen = clamp(p.eye, 0, 1.4), wideK = 1 + 0.12 * clamp(ex.wide, 0, 1);
    // (an eye opened wider than 1, startled, is drawn bigger: its lids span it as drawn)
    const big = Math.max(1, eyeOpen);
    const eyeSy = Math.max(0.07, eyeOpen) * hk * wideK, eyeSx = (eyeOpen > 1 ? eyeOpen : 1) * hk * wideK;
    const lidL0 = clamp(ex.lidL + 0.35 * ex.cheek, 0, 1);
    // the round eyes don't squash to close: the lids close over them (a blink, a held squint: the pose's `eye` below
    // 1), in profile as turned toward us, so a pleased half-shut look reads as one and never as a dark slit, and an eye
    // closes the same way on both sides of a head turn
    const shut = 1 - clamp(eyeOpen, 0, 1);
    // (the lid comes down to the eye's middle, then the eye flattens up to it, as the profile's eye flattens the whole
    // way: the lid's corners stay where the eye's patch is widest, so the lid never leaves the cream, and a shut eye
    // is a dark line across its patch)
    const blinkLu = Math.min(0.94 * shut, 0.5), blinkSq = lerp(1, 0.04, smootherstep(0.5, 1, shut));
    // this head's skull as painted (a brow and a grown eye's patch stay under its top; a far eye's lids stay inside its
    // far edge), and how much a small turn squashes the profile across
    const GT = i > 0 ? GEO[i - 1]! : GEO_P, HL = headLobes(GT), SKL = HL.skull;
    const xk = i === 0 ? 1 - 0.16 * smootherstep(0, 0.5, clamp(p.turn, 0, 1)) : 1;
    // a lens tints what is under it: its glass lifts the dark eye to a mid grey and takes a lowered lid's
    // edge line with it, so behind glasses a lid didn't read. The edge line is drawn again OVER the lens (its part inside
    // the frame's inner edge, in head units less the line's cap): the lid reads through the glass
    const overLens: [Pt, number, { sx: number; scale?: number; sy: number; alpha: number; crop?: readonly [number, number, number, number] }][] = [];
    // a short piece of a lid's curved line from A to B (rig units): the line's art at its own size, cut to the piece's
    // length (squeezed to it, a tenth of its length, the art blurred into a soft bar with a tick at every joint). The
    // line's first piece (cap −1) and its last (+1) are the art's own ends, so the line ends round: [where, angle, how]
    type LinePiece = [Pt, number, { sx: number; sy: number; alpha: number; crop: readonly [number, number, number, number] }];
    const linePiece = (A: Pt, B: Pt, alpha: number, cap: -1 | 0 | 1 = 0): LinePiece => {
      const a = P2.lidLine, W = (a.w + 2 * a.pad) * hk, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const du = Math.min(0.5, (0.56 * L) / W), mid: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      if (!cap) return [mid, ang, { sx: hk, sy: hk, alpha, crop: [0.5 - du, 0, 0.5 + du, 1] }];
      // (the art's end starts u0 of its width in; that stretch's own place is off its middle by `off`)
      const u0 = ((a.pad + a.w / 2 - 31.2) * hk) / W, off = (u0 + du - 0.5) * W, c0 = cap < 0 ? u0 : 1 - u0 - 2 * du, sh = cap < 0 ? off : -off;
      return [[mid[0] - Math.cos(ang) * sh, mid[1] - Math.sin(ang) * sh], ang, { sx: hk, sy: hk, alpha, crop: [c0, 0, c0 + 2 * du, 1] }];
    };
    const lensR = (turned: boolean) => (turned ? LENS_T_IN : LENS_P_IN) - 1.6;
    // The eye's patch under an eye that has grown (paintPatch), never past the skull's top. Not under a far eye on the
    // contour: there it would leave the head. In profile, where the patch runs into the muzzle under the eye, it is
    // scaled with the eye about its centre. On a head turned toward us only the lobe over the eye and its side toward
    // the nose grow with the eye: the rim under the eye and on its outer side stays where it is painted, the grown eye
    // comes down over it, and from there the cream runs out on the eye's lower outer side, the eye's outline on the
    // fur (reference 01). (Grown evenly there too, the cream was one band all round a wide eye: a ring, where the
    // eye at rest sits low in a lobe.)
    const patchUnder = (c: Pt, rx: number, ry: number, sx: number, turned: boolean, inner: 1 | -1 = 1, near = true) => {
      const kx = rx / (turned ? FM.eye.rx : EYE_P.rx), ky = ry / (turned ? FM.eye.ry : EYE_P.ry);
      if (kx < 1.01 || sx < 0.75) return;
      const roomTop = c[1] - skullTop(SKL, c[0] / xk) - 5;
      if (!turned) {
        put(P2.patch, R.onHead(c), R.headA, { sx: inner * sx * hk * kx, sy: hk * Math.min(ky, Math.max(1, roomTop / (EYE_P.ry + FM.patch.up))), alpha: al });
        return;
      }
      // the drawing's own reach from the eye's centre (toward the nose, away from it, up, down), the painted patch's
      // on this head, and the reach wanted
      const P = FM.patch, psE = near ? GT.ps : 0, km = clamp(sx, 0.5, 1), ry0 = ry / kx;
      const aIn = FM.eye.rx + lerp(P.in[0]!, P.in[1]!, GT.ps), aOut = FM.eye.rx + lerp(P.out[0]!, P.out[1]!, GT.ps), aBot = FM.eye.ry + P.down;
      const bIn = FM.eye.rx * sx + lerp(P.in[0]!, P.in[1]!, psE) * km, bOut = FM.eye.rx * sx + lerp(P.out[0]!, P.out[1]!, psE) * km;
      const wIn = bIn * kx, wOut = Math.max(bOut, rx * sx + 3), top = Math.min(ry + P.up * kx, Math.max(ry0 + P.up, roomTop)), bot = Math.max(ry0 + P.down, ry - 1.5);
      const sxA = (wIn + wOut) / (aIn + aOut), syA = (top + bot) / (FM.eye.ry + P.up + aBot);
      put(P2.patchT[i - 1], R.onHead([c[0] + inner * (wIn - sxA * aIn), c[1] + bot - syA * aBot]), R.headA, { sx: inner * sxA * hk, sy: syA * hk, alpha: al });
    };
    // a raised lower lid: how far up it is (0 under the eye, 1 with its arch just inside the eye's upper lid line: a
    // happy eye's dark arc; the last of the way comes early, so a wide smile's eye is that arc and not a sliver of eye
    // over a lid), the top of its arch and its bottom (head units), and how fast the arch falls from its top (per
    // unit across, squared: shallower for a lid that is lower). `cheek`: the lid is the cheek's fur (it starts under
    // the patch's lower rim, on the fur, and covers the rim on its way up; under an eye grown by `gk`, which has come
    // down over that rim, it starts at the eye's lower end: patchUnder); `oy` where the gaze has the eye: a lid
    // raised all the way rides with the eye, so the arc it leaves stays whole
    const lowerLid = (cy: number, rx: number, ry: number, ryL: number, sx: number, gk: number, cheek: boolean, l: number, oy: number) => {
      const up = clamp(l * (0.55 + 0.82 * l)), low = cheek ? cy + Math.max(ry / gk + FM.patch.down, ry) : cy + ryL, bot = cheek ? low + 1.5 : low + 3 * (ryL / ry);
      return { up, bot, peak: lerp(low, cy + oy + ryL * LID_ARC, up), fall: (LID_DROP * ryL * lerp(0.6, 1, up)) / ((rx + 3.5) * sx) ** 2 };
    };
    const lidLv = Math.max(lidL0, 0.24 * shut);
    // where such an arch meets the outline of an eye of half-size a x b whose centre is at the height cy: half the
    // width between the two points (0: the arch has not come up into the eye)
    const archMeet = (peak: number, fall: number, cy: number, a: number, b: number) => {
      const p0 = (peak - cy) / b, q = fall / b, B = 1 / (a * a) + 2 * p0 * q;
      if (p0 >= 1) return 0;
      return Math.sqrt(Math.max(0, q < 1e-7 ? (1 - p0 * p0) * a * a : (-B + Math.sqrt(Math.max(0, B * B + 4 * q * q * (1 - p0 * p0)))) / (2 * q * q)));
    };
    // An upper lid over an eye whose socket is at the height cy (half-height ry, flattened by `sq` as it shuts; `oy`
    // the gaze's lift): how far down it is (lu), its arch's weight (wA, the profile's inner corner up) and height (H),
    // its top and its edge (head units).
    const upperLid = (cy: number, ry: number, sq: number, near: boolean, turned: boolean, oy: number) => {
      const lu = Math.max(clamp(ex.lidU + (near ? 0.35 : -0.35) * ex.asym, 0, 1), blinkLu);
      // in profile, inner corners up (worried, sad): the lid's edge ARCHES (paintLidHorns), the arch growing with the
      // slant from nothing (so it starts as the straight lid), the lid set a little deeper so it droops at the back
      // (a closing eye's lid straightens on its way to the eye's middle, where the shut eye's own curve takes over)
      const wA = turned || !P2.lidHorns ? 0 : smootherstep(0.15, 0.6, ex.slant) * (1 - smootherstep(0, 0.5, shut));
      // (the lid keeps its top where the open eye's is while the eye flattens under it: the shut eye keeps the round
      // of its lid)
      const ryL = ry * sq, top = cy - ry - 3 + Math.min(0, oy), edge = cy - ryL + 2 * ryL * (lu + 0.16 * wA) + 1.2 * Math.abs(ex.slant) * 3 * sq;
      return { lu, wA, top, edge, H: Math.min(ARCH_H * wA, 0.6 * (edge - top)) };
    };
    // Where an eye's drawing `a` (drawn `syA` tall per unit, its centre at the height ey0) is cut under a lowered upper
    // lid, as the top of a crop (0: not at all): the level of the higher end of the lid's edge across the eye (`rx`
    // its half-width, `ox` the gaze's shift). Over that level the lid has the eye covered, and under the eye there is
    // its patch, in the lid's own cream: with the eye whole, a lid's patch narrower than the eye it slants across left
    // the top of the eye's outline showing over its higher end, a hairline on the cream.
    const eyeTopCut = (a: Art, U: ReturnType<typeof upperLid>, rx: number, ox: number, ey0: number, syA: number) => {
      if (U.lu <= 0.004) return 0;
      const hi = U.edge - U.H - Math.abs(Math.tan(0.36 * clamp(ex.slant, -1.2, 1.2))) * (rx + 1.2 + Math.abs(ox)) - 1;
      return clamp((a.pad + a.ay * a.h + ((hi - ey0) * hk) / syA) / (a.h + 2 * a.pad));
    };
    // c: the eye's socket (head units); rx, ry: the eye's half-size there (head units, before hk); sx its squash across
    // (a far eye, a squashed profile); sq the profile eye's own blink squash (its rest corner comes down with it); o
    // where the gaze has moved the eye from the socket; artDir which way the eye's drawing has its iris (1 toward the
    // nose, -1 mirrored)
    const lids = (c: Pt, rx: number, ry: number, sx: number, inner: 1 | -1, near: boolean, turned: boolean, sq = 1, lashK = 1, o: Pt = [0, 0], artDir = 1) => {
      const far = turned && !near, farT = far && GT.ps >= 0.05;
      // (a turned head's lower lids are the fur come up over the eye, the far eye's too: the fur under its patch. In
      // the patch's cream, that eye shut by its lower lid was a blank cream disc under a dark arc)
      const lidUP = turned ? P2.lidUT : P2.lidU, cheekLid = turned, lidLA = !cheekLid ? P2.lidL : GT.ps < 0.3 ? P2.lidLT : P2.lidLM;
      // (how far a lid may reach past the eye at its sides, inside the patch: less on a far eye, whose patch is a
      // narrow rim. Too little, and the eye's own outline showed beside a lowered, slanted lid)
      const mW = turned ? 7 * (far ? Math.min(1, 0.4 + 0.64 * sx) : 1) : 5;
      const UL = upperLid(c[1], ry, sq, near, turned, o[1]), lu = UL.lu;
      // (a blink brings the profile's cream lower lid up a little to meet the upper; the cheek does not rise for a blink)
      const lidL = cheekLid ? lidL0 : lidLv;
      const rot = -0.36 * clamp(ex.slant, -1.2, 1.2) * inner, th = R.headA + rot;
      // the eye as the lids span it (it flattens as it shuts: `sq`), and its patch, which doesn't: how wide
      // the patch is at a height from the eye's centre (patchPath, grown with the eye as patchUnder grows it)
      const ryL = ry * sq, gk = rx / (turned ? FM.eye.rx : EYE_P.rx);
      const patchIO = (dy: number): [number, number] => {
        const r0 = turned ? FM.eye.rx : EYE_P.rx, [uIn, uOut] = patchSpan(dy / gk, r0 * sx, ry / gk, far ? 0 : GT.ps, clamp((r0 * sx) / FM.eye.rx, 0.5, 1));
        return [uIn * gk, uOut * gk];
      };
      // a far eye's upper lid (a half-ellipse standing on its edge at the height y1, its top at y0) of half-width w
      // stays between the bridge of the nose and the head's far edge at every height it spans (past either it was
      // cream on the fur, or off the head): [its centre's shift, its half-width]. It narrows toward its top, where
      // the skull does too: held to the skull's width at its top all the way down, it left the eye's outer end
      // showing over its edge
      // (`wN`: its half-width toward the nose, where a far eye's patch is wider than on its other side)
      const fit = (w: number, y0: number, y1: number, wN = w): [number, number] => {
        if (!farT) return [0, w];
        let wl = inner < 0 ? wN : w, wr = inner < 0 ? w : wN;
        for (const t of [0, 0.35, 0.65, 0.9]) {
          const y = lerp(y1, y0, t), k = Math.sqrt(1 - t * t);
          wl = Math.min(wl, Math.max(0, c[0] - ridgeX(GT, y) - 0.6) / k);
          wr = Math.min(wr, Math.max(0, headSide(HL, y) - 1.2 - c[0]) / k);
        }
        return [(wr - wl) / 2, (wl + wr) / 2];
      };
      // (the lids' edge lines go on after both lids: a raised lower lid covered a shut eye's line)
      const lines: (() => void)[] = [];
      // (the outer end of a shut eye's bowed line, head units: its lash sits there)
      let lashAt: Pt | null = null;
      const wA = UL.wA;
      let edgeDy = -ryL;
      // the lower lid first: the upper lid, a shut eye's bowed edge and the lids' lines go over it. Its one drawing
      // twice, cut at the level of the arch's ends: the arch above that level at its own height (so its curve is the
      // eye's upper lid line's, whatever the lid's depth), the body under it down to the lid's bottom
      if (lidL > 0.004) {
        const L = lowerLid(c[1], rx, ry, ryL, sx, gk, cheekLid, lidL, o[1]), { up, peak, fall } = L;
        const a = lidLA, uW = a.w + 2 * a.pad, vH = a.h + 2 * a.pad, vE = (a.pad + a.ay * a.h) / vH;
        // (the arch about the eye's own middle, where the gaze has it; the eye's lid line is thickest a little to the
        // outer side of it)
        const d = (inner * o[0] + 1.5 * artDir * gk * sx) * up, cx = c[0] + inner * d;
        // the profile's lid, in the patch's cream, is the part of the eye under the arch and no more: the arch ends
        // on the eye's outline, the body under it is the eye's own lower end (wider, a lid part of the way up was a
        // pale mound with its corners out on the fur beside the patch)
        let W = archMeet(peak, fall, c[1] + o[1], (rx + 0.9) * sx, ryL + 0.9), u0 = 0, u1 = 1, uC = 1;
        // (a far eye's patch ends just over the nose: its lid ends with the patch, the painted one or, under a grown
        // eye, the one patchUnder lays)
        const bot = farT ? c[1] + Math.max(ry / gk + FM.patch.down, ry - 1.5) + 0.3 : L.bot;
        // (the bottom of the lid's drawing: `bot`, or lower: see LID_SEAM)
        let botF = bot;
        // the cheek's lid (in the cheek's own tone: paintLidL) reaches past the patch's outer edge at its widest, so
        // under its arch it covers the patch's rim under and outside the eye, and no cream is left between it and
        // the cheek it rises from; toward the nose it is cut inside the patch
        let seam: { x: number; w: number; h: number; y: number; u: number } | null = null;
        // the arch meets the eye's outline (the dark arc's end) this far to each side of the eye's middle; that middle
        // lies `e0` toward the nose from the arch's
        const wM = W, e0 = inner * o[0] - d;
        // Beside the arc's end, on a side where fur lies beyond the patch (a near eye's outer side, a far eye's side
        // toward the nose), the arch goes on falling to the patch's edge and left the patch's margin over it: a spike
        // of cream hanging beside the lid once the arc's end was above the eye's middle. The lid's tone fills that
        // margin from the level of the arc's end down: [from, to] toward the nose from the arch's middle, and how far
        // from that middle the arc's end is. Not in the full front's lit tone: the fur beside its patch is not lit
        let fill: [number, number, number] | null = null;
        // (a far eye's lid stops inside the head's far edge, the arch and the body under it each at their own height)
        let u0B = 0;
        if (cheekLid) {
          const [uIn, uOut] = patchSpan(0, FM.eye.rx * sx, ry / gk, farT ? 0 : GT.ps, clamp(sx, 0.5, 1));
          // (u of a point x from the arch's middle toward the nose)
          const uAt = (x: number) => clamp((a.pad + a.ax * a.w + (30 * x) / W) / uW);
          if (farT) {
            // the far eye: fur on both sides of its patch. Toward the nose the lid runs out over the bridge's fur; on
            // the other side it stops at the patch's edge, inside the head's (past it, it was off the head)
            W = Math.max(4, uIn * gk + 2.5 - d, uOut * gk + 0.6 + d);
            const mid = Math.min(bot, peak + fall * W * W), side = (ys: number[]) => uAt(Math.max(-(uOut * gk + 0.6 + d), inner * (Math.min(...ys.map((y) => headSide(HL, y))) - 0.5 - cx)));
            // (the arch reaches its outer end only near its ends' level: the head's edge is asked there, not at the
            // arch's top, where the skull is narrower and the cut left the patch's rim showing beside the contour)
            u0 = side([Math.min(mid, peak + fall * (uOut * gk + 0.6 + d) ** 2), mid]); u0B = side([mid, (mid + bot) / 2, bot]);
            if (wM > 0.5) fill = [e0 + wM, W, e0 + wM];
          } else {
            W = Math.max(4, uOut * gk + 2.5 + d);
            if (wM > 0.5 && lidLA === P2.lidLM) fill = [-W, e0 - wM, wM - e0];
            u1 = uC = uAt(uIn * gk - 0.5 - d);
            // it is fur as far as the point where its arch meets the eye's outline on the nose's side (xC: the dark
            // arc's end); from there its edge rounds down to where the lower face's cream meets the cheek under the
            // patch (xB), and the cream beside the nose stays a band from the brow down to the muzzle (paintLidSeam).
            // (Run on to the eye's inner corner and cut straight from there, the fur was a shelf with a point out on
            // that cream, and a pad with one long straight edge once it was all the way up.) A lid that has only
            // begun to rise ends in a small round
            // (that point is on the painted head: it stays where it is under an eye that has grown)
            const SM = LID_SEAM[i - 1]!, xB = SM.x - d, yB = c[1] + ry / gk + FM.patch.down + 1.5 + SM.below, xE = Math.sqrt(Math.max(0, yB - peak) / Math.max(1e-6, fall));
            // (the fur reaches down to that point: a little under the patch where it is the lobe's foot)
            if (SM.below > 0) botF = Math.max(bot, yB + 0.4);
            if (xE > xB + 0.5) {
              const xC = Math.max(xB + Math.min(6, 0.9 * (xE - xB)), e0 + wM);
              uC = Math.min(u1, uAt(xC));
              seam = { x: xC, w: xC - xB, h: yB - (peak + fall * xC * xC), y: yB, u: uAt(xB) };
            }
          }
        }
        if (W > 0.5) {
          const edge = peak + fall * W * W, sxA = inner * (W / 30) * hk;
          // (an arch whose ends would lie under the lid's bottom is cut there: a lid that has only begun to rise is the
          // top of the arch, a low round coming up into the patch)
          const vA = edge <= botF ? vE + 0.5 / vH : (a.pad + a.ay * a.h - 12 * (1 - (botF - peak) / (edge - peak))) / vH;
          const body = edge < botF - 0.05, syA = ((edge - peak) / 12) * hk, syB = ((botF - edge) / 30) * hk, q = R.onHead([cx, edge]);
          if (cheekLid) {
            // (the cream toward the nose first, a hair under the fur's end)
            if (uC < u1 - 0.004) {
              const uS = uC - 0.6 / uW, lc = P2.lidL;
              if (body) put(lc, q, R.headA, { sx: sxA, sy: syB, alpha: al, crop: [uS, vE - 0.5 / vH, u1, 1] });
              put(lc, q, R.headA, { sx: sxA, sy: syA, alpha: al, crop: [uS, 0, u1, vA] });
            }
            // (from the point its edge rounds down to on toward the nose, the fur ends at that point's level: lower, a
            // line of it showed under the cream)
            const uB = seam && botF > seam.y + 0.05 ? clamp(seam.u, u0, uC) : uC;
            if (body) {
              put(a, q, R.headA, { sx: sxA, sy: syB, alpha: al, crop: [farT ? u0B : u0, vE - 0.5 / vH, uB, 1] });
              if (uB < uC && seam!.y > edge) put(a, q, R.headA, { sx: sxA, sy: syB, alpha: al, crop: [uB, vE - 0.5 / vH, uC, Math.min(1, (a.pad + a.ay * a.h + (30 * (seam!.y - edge)) / (botF - edge)) / vH)] });
            }
            if (uB < uC && seam!.y < edge) {
              // (the same for an arch whose ends lie under that level: a lid that has only begun to rise)
              put(a, q, R.headA, { sx: sxA, sy: syA, alpha: al, crop: [u0, 0, uB, vA] });
              put(a, q, R.headA, { sx: sxA, sy: syA, alpha: al, crop: [uB, 0, uC, Math.min(vA, (a.pad + a.ay * a.h - 12 * (1 - (seam!.y - peak) / (edge - peak))) / vH)] });
            } else put(a, q, R.headA, { sx: sxA, sy: syA, alpha: al, crop: [u0, 0, uC, vA] });
            if (fill) {
              // (the fill comes in as the arc's end rises through the eye's lower half, its top sliding up to the
              // end's level, and is whole a little before that end reaches the eye's middle: later, the patch's
              // cream stood beside the eye's outer end as a leg. A block from inside the lid's drawing, stretched)
              const yEnd = peak + fall * fill[2] ** 2, y1 = Math.min(edge, botF) + 0.5;
              // (never from over a lowered upper lid's edge: beside an eye shutting on a risen cheek, its top was a
              // step in the patch's outline above the shut eye's line)
              const y0 = Math.max(lerp(y1, yEnd, 1 - smootherstep(0.1 * ryL, 0.5 * ryL, yEnd - c[1] - o[1])), lu > 0.004 ? UL.edge : -1e9);
              if (y1 - y0 > 0.3 && fill[1] - fill[0] > 0.3) {
                const kx = (fill[1] - fill[0]) / 24, ky = (y1 - y0) / 20, ox = a.pad + a.ax * a.w, oy = a.pad + a.ay * a.h;
                put(a, R.onHead([cx + inner * 0.5 * (fill[0] + fill[1]), y0 - 2 * ky]), R.headA, { sx: inner * kx * hk, sy: ky * hk, alpha: al, crop: [(ox - 12) / uW, (oy + 2) / vH, (ox + 12) / uW, (oy + 22) / vH] });
              }
            }
            if (seam && seam.h > 0.05) put(P2.lidSeam, R.onHead([cx + inner * seam.x, seam.y]), R.headA, { sx: inner * (seam.w / 30) * hk, sy: (seam.h / 30) * hk, alpha: al });
          } else {
            // (the arch sits a little to one side of the eye's middle: the body is that much wider, so it covers the
            // eye's outline on both sides)
            if (body) put(a, q, R.headA, { sx: ((W + Math.abs(d - inner * o[0])) / 30) * hk, sy: syB, alpha: al, crop: [0, vE - 0.5 / vH, 1, 1] });
            put(a, q, R.headA, { sx: sxA, sy: syA, alpha: al, crop: [0, 0, 1, vA] });
          }
        }
      }
      if (lu > 0.004) {
        const { top, edge } = UL;
        const bowl = (LID_BOWL * ry * (1 - sq)) / 0.96;
        edgeDy = edge - c[1];
        // (the line comes in at once: half-faded on a patch that has already covered the top of the eye's own thick
        // line, it was a grey bar there)
        const kL = smootherstep(0, 0.02, lu);
        const q0 = R.onHead([c[0], edge]), SX = ((rx + mW) / 30) * sx * hk;
        const H = UL.H; // the arch's height (head units)
        if (H < 0.05) {
          // the patch narrows to what covering the eye above its edge takes (its outline included), never past its
          // old width: at that width a shallow lid hung past the eye's narrow top onto the fur beside a far eye's patch,
          // a cream band with a hard edge (a skeptical look's far eye). It stays opaque: faded, it was a grey film.
          // (and never wider than the patch is at the lid's edge)
          // (a far eye's patch has more room toward the nose than on its other side: the lid takes it, or a slanted
          // lid left the top of the eye's outline showing on that side, a hairline on the cream)
          const cover = lidCoverW(edgeDy, rot, rx * sx + 1.2, ryL + 1.2, o, edge - top) + 1.5, need = Math.min((rx + mW) * sx, cover), [pIn, pOut] = patchIO(edgeDy);
          const wH = Math.min(need, Math.min(pIn, pOut) - 0.5), kE = al * kL;
          const [dxF, wF] = fit(wH, top, edge, Math.min(far ? cover : need, pIn - 0.5));
          put(lidUP, R.onHead([c[0] + dxF, edge]), th, { sx: (wF / 30) * hk, sy: ((edge - top) / 30) * hk, alpha: al });
          // the lid's line is the eye's thick upper lid line carried down: it spans the eye as it is at the
          // lid's edge (its chord), never past the eye's outline onto the cream
          const hl = Math.min((rx + 1) * sx, chordE(edgeDy, rot, rx * sx, ryL) + 1.4);
          if (bowl > 0.05 && hl > 0.6) {
            // the lid's edge bowed down over the flattening eye: the lid's own art upside down under its straight
            // edge (shallower on a narrow far eye; after the lower lid, which is the lighter one), and the line along
            // that bowl in short pieces, from just under one corner to just under the other
            // (set a unit into the lid above: edge to edge, a hairline of the eye showed between the two)
            const D = bowl * Math.min(1, wF / rx);
            lines.push(() => put(lidUP, R.onHead(addP([c[0] + dxF, edge], rotP([0, -1], rot))), th, { sx: (wF / 30) * hk, sy: -((D + 1) / 30) * hk, alpha: al }));
            const n = 12, at = (v: number): Pt => { const a = Math.PI * (0.93 - 0.86 * v); return [dxF + (hl - Math.abs(dxF)) * Math.cos(a), D * Math.sin(a)]; };
            const world = (q: Pt) => R.onHead(addP([c[0], edge], rotP(q, rot)));
            lashAt = addP([c[0], edge], rotP(at(inner > 0 ? 0 : 1), rot));
            for (let k = 0; k < n; k++) {
              const a0 = at(k / n), a1 = at((k + 1) / n), [q, a, o2] = linePiece(world(a0), world(a1), kE, k === 0 ? -1 : k === n - 1 ? 1 : 0);
              lines.push(() => put(P2.lidLine, q, a, o2));
              const l0 = addP([0, edgeDy], rotP(a0, rot)), l1 = addP([0, edgeDy], rotP(a1, rot));
              if (g.glasses && inLens(l0, lensR(turned), sx) && inLens(l1, lensR(turned), sx)) overLens.push([q, a, { ...o2, sy: hk * OVER_LENS.w, alpha: kE * OVER_LENS.a }]);
            }
          } else {
            if (hl > 0.6) lines.push(() => put(P2.lidLine, q0, th, { sx: (hl / 29) * hk, scale: 1, sy: hk, alpha: kE }));
            if (g.glasses) {
              const h = chordInLens(edgeDy, rot, hl, lensR(turned), sx);
              if (h > 1.5) overLens.push([q0, th, { sx: (h / 29) * hk, scale: 1, sy: hk * OVER_LENS.w, alpha: kE * OVER_LENS.a }]);
            }
          }
        } else {
          // the straight lid down to the arch's top, the horns under it, the line along the arch in short pieces (so it
          // keeps its width)
          put(lidUP, addP(q0, rotP([0, -H * hk], th)), th, { sx: SX, sy: ((edge - top - H) / 30) * hk, alpha: al });
          put(P2.lidHorns, q0, th, { sx: SX, sy: (H / ARCH_HB) * hk, alpha: al });
          const span = (rx + 1) / (rx + mW), n = 8, at = (u: number): Pt => {
            const v = 0.5 + (u - 0.5) * span;
            return addP(q0, rotP([30 * (2 * v - 1) * SX, -4 * v * (1 - v) * H * hk], th));
          };
          // (the same points about the eye's centre, head units: for the pieces drawn again over a lens)
          const local = (u: number): Pt => { const v = 0.5 + (u - 0.5) * span; return addP([0, edge - c[1]], rotP([(2 * v - 1) * (rx + mW) * sx, -4 * v * (1 - v) * H], rot)); };
          for (let k = 0; k < n; k++) {
            const [q, a, o2] = linePiece(at(k / n), at((k + 1) / n), al * kL, k === 0 ? -1 : k === n - 1 ? 1 : 0);
            lines.push(() => put(P2.lidLine, q, a, o2));
            if (g.glasses && inLens(local(k / n), lensR(turned), sx) && inLens(local((k + 1) / n), lensR(turned), sx)) overLens.push([q, a, { ...o2, sy: hk * OVER_LENS.w, alpha: al * kL * OVER_LENS.a }]);
          }
          edgeDy -= H;
        }
      }
      for (const line of lines) line();
      // the lash, a small flick at the eye's OUTER corner (reference 02, 07, 08), where the upper lid's line
      // ends: at rest the eye's upper outer corner, riding the lid's end down the eye's outline as the lid lowers
      if (P2.lash && lashK > 0.01) {
        const out = -inner, ryS = ry * sq, dy = Math.max(edgeDy, -0.52 * ryS), xk = Math.sqrt(Math.max(0, 1 - (dy / Math.max(1e-3, ryS)) ** 2));
        const k = rx / (turned ? FM.eye.rx : EYE_P.rx);
        put(P2.lash, R.onHead(lashAt ?? [c[0] + out * (rx * xk * sx + 0.6), c[1] + dy]), th, { sx: out * hk * k * Math.max(0.55, sx), sy: hk * k, alpha: al * lashK });
      }
    };
    // a brow above each eye (reference 02, 05, 07, 08: a short dark stroke on the cream patch's top edge, never
    // on the full front, reference 01): it acts with the face, up with wide eyes and a worry (its inner end up with the
    // lids' slant), down with a frown, one up and one down when skeptical. It comes down with its own eye's lowered lid
    // (that eye's lu from the expression, as lids() has it, not the blink) and flattens a little: left where it was,
    // it floated high over a heavy lid. Over glasses it stays above the frame: lower, the lens tints it into a ghost
    const brow = (c: Pt, rx: number, ry: number, sx: number, inner: 1 | -1, near: boolean, kA: number) => {
      if (!P2.brow || kA <= 0.01) return;
      const asy = (near ? 1 : -1) * ex.asym, lu = clamp(ex.lidU + (near ? 0.35 : -0.35) * ex.asym, 0, 1);
      const lift = 6 * clamp(ex.wide, 0, 1) + 2.5 * Math.max(0, ex.slant) - 3.5 * Math.max(0, -ex.slant) - (g.glasses ? 5 : 24) * lu - 4 * asy - 2.5 * Math.min(0, ex.lookY) + (g.glasses ? 6 : 0);
      const rotB = -0.3 * clamp(ex.slant, -1.2, 1.2) * inner;
      // (a far eye on the contour: its brow drawn in from the contour, so it stays on the head)
      const bx = c[0] - inner * 0.12 * rx * sx + (near ? 0 : inner * 16 * (1 - sx));
      // a grown eye's brow grows no longer than a brow at rest is, and stays under the skull's top edge at its middle
      // and at both ends (a startled eye pushed its brow's front end off the forehead)
      const len = Math.min(0.9 * rx, 24) * Math.max(0.45, sx);
      const roof = Math.max(skullTop(SKL, bx / xk) + 9, skullTop(SKL, (bx - len) / xk) + 5, skullTop(SKL, (bx + len) / xk) + 5);
      put(P2.brow, R.onHead([bx, Math.max(c[1] - ry - 15 - lift, roof)]), R.headA + rotB, { sx: -inner * hk * (len / 15), sy: hk * (1 - 0.35 * lu), alpha: al * kA });
    };
    // the mouth: the closed shapes by weight, the open one over them
    const wS = Math.max(0, ex.smile), wF = Math.max(0, -ex.smile), wFl = clamp(ex.flat), wW = clamp(ex.wavy);
    const sum = wS + wF + wFl + wW, nk = sum > 1 ? 1 / sum : 1, wN = Math.max(0, 1 - sum);
    const sharpen = (w: number) => w * w * (3 - 2 * w);
    const mw: [MouthKey, number][] = ([['w', wN], ['smile', wS * nk], ['frown', wF * nk], ['flat', wFl * nk], ['wavy', wW * nk]] as [MouthKey, number][]).map(([k, w]) => [k, sharpen(clamp(w))]);
    const mwSum = mw.reduce((a, [, w]) => a + w, 0) || 1;
    const open = clamp(Math.max(p.mouth, ex.open), 0, 1.2);
    const mx = 5 * ex.asym, mrot = -0.14 * ex.asym;
    // the closed mouth's line: short round-ended pieces from point to point (head units), thinner toward its ends. It
    // comes and goes by its thickness `k`, always opaque: its pieces overlap at their ends, so a see-through line
    // showed each overlap as a darker bead
    const lipLine = (pts: Pt[], k: number, thin0 = 1, thin1 = 0.6) => {
      const n = pts.length - 1;
      if (k < 0.04) return;
      for (let j = 0; j < n; j++) {
        const A = R.onHead(pts[j]!), B = R.onHead(pts[j + 1]!), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (L < 0.05) continue;
        const u = (j + 0.5) / n, w = lerp(thin0, 1, clamp(3 * u)) * lerp(thin1, 1, clamp(3 * (1 - u)));
        put(P2.mouthSeg, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Math.atan2(B[1] - A[1], B[0] - A[0]), { sx: L / LIP_SEG, sy: hk * w * k });
      }
    };
    // (the closed line gives way to an open mouth)
    const closedK = 1 - smootherstep(0.08, 0.4, open);
    if (i === 0) {
      // PROFILE (the approved head)
      const sxP = xk;
      put(P2.head, R.neck, R.headA, { scale: hk, sx: sxP, alpha: al });
      const look: Pt = [5 * clamp(ex.lookX, -1, 1), 5 * clamp(ex.lookY, -1, 1)];
      patchUnder([SK.eye[0] * sxP, SK.eye[1]], EYE_P.rx * wideK * big, EYE_P.ry * wideK * big, sxP, false);
      // (the eye is cut at the level where a raised lower lid's arch meets its outline: under that level the lid is
      // the patch itself, with no outline of the eye left round it, a ring round a blank of cream)
      let cutP: readonly [number, number, number, number] | undefined;
      if (lidLv > 0.004) {
        const rxE = EYE_P.rx * wideK * big, ryE = EYE_P.ry * wideK * big, ey0 = SK.eye[1] + look[1] * blinkSq, LL = lowerLid(SK.eye[1], rxE, ryE, ryE * blinkSq, sxP, wideK * big, false, lidLv, look[1] * blinkSq);
        const a = P2.eye, wL = archMeet(LL.peak, LL.fall, ey0, (rxE + 0.9) * sxP, ryE * blinkSq + 0.9), edge = LL.peak + LL.fall * wL * wL;
        if (wL > 0.5) cutP = [0, 0, 1, clamp((a.pad + a.ay * a.h + ((edge - 0.6 - ey0) * hk) / (Math.max(eyeSy, hk * wideK) * blinkSq)) / (a.h + 2 * a.pad))];
      }
      // (and under a lowered upper lid: eyeTopCut)
      const vP = eyeTopCut(P2.eye, upperLid(SK.eye[1], EYE_P.ry * wideK * big, blinkSq, true, false, look[1] * blinkSq), EYE_P.rx * wideK * big * sxP, look[0] * sxP, SK.eye[1] + look[1] * blinkSq, Math.max(eyeSy, hk * wideK) * blinkSq);
      if (vP > 0) cutP = [0, Math.min(vP, cutP?.[3] ?? 1), 1, cutP?.[3] ?? 1];
      put(P2.eye, R.onHead([(SK.eye[0] + look[0]) * sxP, SK.eye[1] + look[1] * blinkSq]), R.headA, { sy: Math.max(eyeSy, hk * wideK) * blinkSq, sx: eyeSx * sxP, alpha: al * (1 - smootherstep(0.9, 1, shut)), crop: cutP });
      catchlight(R.onHead([(SK.eye[0] + look[0] + 3) * sxP, SK.eye[1] + look[1] * blinkSq]), al * clamp(p.eye), sxP, clamp(p.eye), R.headA);
      lids([SK.eye[0] * sxP, SK.eye[1]], EYE_P.rx * wideK * big, EYE_P.ry * wideK * big, sxP, 1, true, false, blinkSq, 1, [look[0] * sxP, look[1] * blinkSq]);
      brow([SK.eye[0] * sxP, SK.eye[1]], EYE_P.rx * wideK * big, EYE_P.ry * wideK * big, sxP, 1, true, 1);
      const cr = Math.cos(mrot * 0.5), sr = Math.sin(mrot * 0.5), lx = SK.lip[0] * sxP + mx * 0.5;
      lipLine(lipPts(LIP_P, mw).map(([x, y]): Pt => [lx + (x * cr - y * sr) * sxP, SK.lip[1] + x * sr + y * cr]), al * closedK);
      const wWv = (mw[4]![1]) / mwSum;
      if (wWv > 0.01) put(P2.mouthWavyP, R.onHead([lx, SK.lip[1]]), R.headA + mrot * 0.5, { scale: hk, sx: sxP, alpha: al * wWv });
      if (open > 0.02) {
        const rd = clamp(ex.round);
        put(P2.mouth, R.onHead([SK.mouth[0] * sxP, SK.mouth[1]]), R.headA, { sx: (0.4 + 0.6 * open) * hk * sxP * (1 - 0.35 * rd), sy: open * hk * (1 + 0.1 * rd), alpha: al });
      }
      if (ex.cheek > 0.02) put(P2.blush, R.onHead([62 * sxP, -48]), R.headA, { scale: hk, sx: sxP, alpha: al * 0.5 * clamp(ex.cheek) });
      if (g.glasses) put(P2.glasses, R.onHead([SK.eye[0] * sxP, SK.eye[1]]), R.headA, { scale: hk, sx: sxP, alpha: al });
      for (const [q, a, o2] of overLens) put(P2.lidLine, q, a, o2);
      // the ear upright (the references' ears stand up, leaning back a little), its base where it was
      // (under a hard hat or a cap it never swings forward past the crown's back: further, it lay over the crown)
      const earA = -0.36 - 0.2 * earUp + 0.25 * p.earTwitch + 0.75 * earDroop;
      put(P2.earN, R.onHead(SK.earN), R.headA + (g.hat || g.cap ? Math.min(earA, -0.1) : earA), { sy: (1 + 0.1 * earUp) * hk * earK * (1 - 0.22 * earDroop), sx: hk, alpha: al , srcRim: 0 });
      if (P2.tuft && !g.hat && !g.cap) put(P2.tuft, R.onHead(SK.tuft), R.headA - 0.12, { scale: hk, alpha: al });
      if (g.hat) put(P2.hat, R.neck, R.headA, { scale: hk, sx: sxP, alpha: al });
      if (g.cap) put(P2.cap, R.neck, R.headA, { scale: hk, sx: sxP, alpha: al });
      return;
    }
    // TURNED TOWARD US (reference 02 at three-quarter, reference 01 at the full front): both ears behind the skull (the right one mirrored, so
    // each ear's fold lies toward the head), the head, the eyes in their patches
    const G = GEO[i - 1]!;
    G.ears.forEach((e, j) => {
      const sd = j === 0 ? -1 : 1;
      // (three-quarter and from the full front both ears show their hollows, the far one a step smaller behind the
      // skull: reference 02; nearer the profile the far ear shows its back)
      // (under a hard hat or a cap the far ear is shorter again: its tuft stays behind the crown)
      const farE = j === 1 && G.ps > 0.3, rear = farE && G.ps > 0.8, kR = farE ? 0.84 : 1, kG = farE && (g.hat || g.cap) ? 0.78 : 1;
      put(rear ? P2.earF : P2.earN, R.onHead([e.x, e.y]), R.headA + e.rot + sd * 0.16 * earUp * (1 - G.ps) - 0.18 * earUp * G.ps + (j === 0 ? 0.25 * p.earTwitch : 0) + earDroop * (0.6 * G.ps - sd * 0.45 * (1 - G.ps)), { sy: (1 + 0.1 * earUp) * hk * earK * kR * kG * (1 - 0.22 * earDroop), sx: -sd * hk * e.sx * kR, alpha: al , srcRim: 0 });
    });
    put(P2.headT?.[i - 1], R.neck, R.headA, { scale: hk, alpha: al });
    const look: Pt = [7 * clamp(ex.lookX, -1, 1), 6 * clamp(ex.lookY, -1, 1)];
    // (no brows and no lash flicks on the full front, reference 01; turned, they come in: reference 02)
    const browK = smootherstep(4, 20, G.yaw);
    for (let j = 1; j >= 0; j--) {
      const e = G.eyes[j]!;
      if (e.vis <= 0.02) continue;
      // each eye's iris toward the nose (the white a crescent on its outer side: reference 01, 02), its glints
      // on the iris, up and toward the way the face looks
      const ex0 = e.x + look[0] * e.sx, ey0 = e.y + look[1] * blinkSq, sY = Math.max(eyeSy, hk * wideK) * blinkSq;
      patchUnder([e.x, e.y], FM.eye.rx * wideK * big, FM.eye.ry * wideK * big * e.sy, e.sx, true, e.inner, j === 0);
      // (the last of the flattened eye goes under the shut lid: a far eye's lid is narrower than its eye, and the eye's
      // end showed beside it as a pale tick)
      const eyeA = al * e.vis * (1 - smootherstep(0.9, 1, shut));
      // (a far eye's raised lower lid stops at the skull's edge, where it may be narrower than the eye: the eye is cut
      // at the level where the lid's arch meets its outline, so none of that outline is left beside the lid or under it)
      let cut: readonly [number, number, number, number] | undefined;
      if (j === 1 && G.ps >= 0.05 && lidL0 > 0.004) {
        const rxE = FM.eye.rx * wideK * big, ryE = FM.eye.ry * wideK * big * e.sy, LL = lowerLid(e.y, rxE, ryE, ryE * blinkSq, e.sx, wideK * big, true, lidL0, look[1] * blinkSq);
        const a = P2.eyeT, wL = archMeet(LL.peak, LL.fall, ey0, (rxE + 0.9) * e.sx, ryE * blinkSq + 0.9), edge = LL.peak + LL.fall * wL * wL;
        if (wL > 0.5) cut = [0, 0, 1, clamp((a.pad + a.ay * a.h + ((edge - 0.6 - ey0) * hk) / (sY * e.sy)) / (a.h + 2 * a.pad))];
      }
      // (and every eye under a lowered upper lid: eyeTopCut)
      const vT = eyeTopCut(P2.eyeT, upperLid(e.y, FM.eye.ry * wideK * big * e.sy, blinkSq, j === 0, true, look[1] * blinkSq), FM.eye.rx * wideK * big * e.sx, look[0] * e.sx, ey0, sY * e.sy);
      if (vT > 0) cut = [0, Math.min(vT, cut?.[3] ?? 1), 1, cut?.[3] ?? 1];
      // three-quarter, with both eyes showing and no look directed, the near eye's iris sits on its OUTER side, toward
      // us, as the far eye's (toward the nose) already does: the two eyes meet the viewer. Both irises toward the nose
      // looked past us, the way the face points. A look that way (lookX > 0) turns the near eye back to the nose: the
      // iris flicks across at MEET_LOOK, as an eye does (one drawing or the other, never both: cross-faded, the eye
      // between the two was a grey film with two irises and two pairs of glints)
      const dr = j === 0 && G.ps > 0.3 && G.eyes[1]!.vis > 0.5 && ex.lookX < MEET_LOOK ? -1 : 1;
      put(P2.eyeT, R.onHead([ex0, ey0]), R.headA, { sx: eyeSx * e.sx * e.inner * dr, sy: sY * e.sy, alpha: eyeA, crop: cut });
      put(P2.glintT, R.onHead([ex0 + dr * e.inner * IRIS_T.dx * (eyeSx / hk) * e.sx, ey0 + IRIS_T.dy * (sY / hk)]), R.headA, { sx: eyeSx * Math.max(0.5, e.sx), sy: sY * e.sy, alpha: eyeA });
      catchlight(R.onHead([ex0, ey0]), al * e.vis * clamp(p.eye), e.sx, clamp(p.eye), R.headA);
      lids([e.x, e.y], FM.eye.rx * wideK * big, FM.eye.ry * wideK * big * e.sy, e.sx, e.inner, j === 0, true, blinkSq, browK, [look[0] * e.sx, look[1] * blinkSq], dr);
      brow([e.x, e.y], FM.eye.rx * wideK * big, FM.eye.ry * wideK * big * e.sy, e.sx, e.inner, j === 0, browK * e.vis);
      if (ex.cheek > 0.02 && G.blush[j]!.vis > 0.02) put(P2.blush, R.onHead([G.blush[j]!.x, G.blush[j]!.y]), R.headA, { scale: hk, sx: G.blush[j]!.sx, alpha: al * 0.5 * clamp(ex.cheek) * G.blush[j]!.vis });
    }
    const M = G.mouth, mq = R.onHead([M.x + mx, M.y]);
    if (closedK > 0.01) {
      // the philtrum down from the nose, then each half of the lips from the middle out: turned, the near half longer,
      // the far one shorter (reference 02)
      const half = lipPts(LIP_T, mw), cr = Math.cos(mrot), sr = Math.sin(mrot), kN = M.sx * (1 + 0.3 * G.ps), kF = M.sx * (1 - 0.45 * G.ps);
      const at = (x: number, y: number): Pt => [M.x + mx + x * cr - y * sr, M.y + x * sr + y * cr];
      lipLine([0, 1, 2, 3].map((k) => at(0, lerp(-10, half[0]![1], k / 3))), al * closedK, 1, 1);
      // (turned, a neutral or smiling mouth's near corner ends in a small tick up into the cheek: reference 02)
      const tick = G.ps * (mw[0]![1] + mw[1]![1]) / mwSum, end = half[LIP_N]!;
      lipLine([...half.map(([x, y]) => at(-x * kN, y)), ...(tick > 0.05 ? [at(-(end[0] + 2.2 * tick) * kN, end[1] - 3.4 * tick)] : [])], al * closedK);
      lipLine(half.map(([x, y]) => at(x * kF, y)), al * closedK);
    }
    if (open > 0.02) {
      // the shape: the expression's (round), or for the pose's own open mouth a grin when it smiles, else an 'o'
      // (the pose's own open mouth, no expression: an 'o' when the eyes are wide (startled), else a grin (a cheer, a beam))
      const rd = ex.open > 0.02 || ex.round !== 0 ? clamp(ex.round) : ex.smile > 0.25 ? 0 : p.eye >= 1.1 ? 1 : 0, oy = 0;
      if (rd < 0.99) put(P2.grinT, mq, R.headA + mrot, { scale: hk, sx: M.sx * (0.7 + 0.3 * clamp(open)), sy: clamp(open), alpha: al * (1 - rd) * smootherstep(0.02, 0.25, open) });
      if (rd > 0.01) put(P2.ohT, R.onHead([M.x + mx, M.y + oy]), R.headA, { scale: hk, sx: M.sx * (0.7 + 0.3 * clamp(open)), sy: 0.55 + 0.45 * clamp(open), alpha: al * rd * smootherstep(0.02, 0.25, open) });
    }
    if (g.glasses && P2.lensT && P2.bar) {
      const [eN, eF] = G.eyes as [FeatT, FeatT], rL = LENS_T;
      for (const e of [eF, eN]) if (e.vis > 0.02) put(P2.lensT, R.onHead([e.x, e.y]), R.headA, { scale: hk, sx: e.sx, alpha: al * e.vis });
      for (const [q, a, o2] of overLens) put(P2.lidLine, q, a, o2);
      // the bridge between the lenses' inner edges, the temples from the outer edges back toward the ears
      const bar = (a: Pt, b: Pt, k = 1) => { const qa = R.onHead(a), qb = R.onHead(b), L2 = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); if (L2 > 1) put(P2.bar, qa, Math.atan2(qb[1] - qa[1], qb[0] - qa[0]), { sx: L2 / 40, sy: hk, alpha: al * k }); };
      if (eF.vis > 0.02) bar([eN.x + eN.inner * rL * eN.sx, eN.y - 4], [eF.x + eF.inner * rL * eF.sx, eF.y - 4], eF.vis);
      bar([eN.x - eN.inner * rL * eN.sx, eN.y - 6], [eN.x - eN.inner * (rL * eN.sx + 18 + 40 * G.ps), eN.y - 10]);
      if (eF.vis > 0.5 && G.ps < 0.3) bar([eF.x - eF.inner * rL * eF.sx, eF.y - 6], [eF.x - eF.inner * (rL * eF.sx + 16), eF.y - 10], eF.vis);
    }
    if (P2.tuft && !g.hat && !g.cap) put(P2.tuft, R.onHead(G.tuft), R.headA - 0.12 * G.ps, { scale: hk, alpha: al });
    if (g.hat && P2.hatT) put(P2.hatT[i - 1], R.neck, R.headA, { scale: hk, alpha: al });
    if (g.cap && P2.capT) put(P2.capT[i - 1], R.neck, R.headA, { scale: hk, alpha: al });
  }
}
type PutFn = (a: Art | undefined, q: Pt, rot: number, o2?: { sx?: number; sy?: number; tint?: Col; scale?: number; alpha?: number; rimColor?: Col; anchor?: readonly [number, number]; counter?: boolean | 'outer'; srcRim?: number; crop?: readonly [number, number, number, number] }) => void;
/** an eye catching the scene's sources (Squirrel.draw): the iris on the head, how much of the eye shows, its width, how
 * open it is, the head's angle */
type EyeLight = (q: Pt, vis: number, sxk: number, open: number, rot: number) => void;
const BLACK: RGB = [0, 0, 0];
/** a colour (hex or linear) times a linear multiply */
const mulCol = (c: Col, t: RGB): RGB => (Array.isArray(c) ? [c[0] * t[0], c[1] * t[1], c[2] * t[2]] : mulHex(c, t));
function mulHex(h: string, t: [number, number, number]): [number, number, number] {
  const n = parseInt(h.replace('#', ''), 16), s2l = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return [s2l(((n >> 16) & 255) / 255) * t[0], s2l(((n >> 8) & 255) / 255) * t[1], s2l((n & 255) / 255) * t[2]];
}
