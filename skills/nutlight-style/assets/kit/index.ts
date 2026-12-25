// The Nutlight kit: scenes import from here only (`import { Stage, rig, Squirrel, … } from '../../../src/nutlight'`).
// README.md beside this file is the guide.
export * from './light';
export { band, enamel, moulding, paintCabinet, stud, paintMist, paintRays, metal, pool, strip, gleam, reflectedBars, type Reflections, relief, paving, type ReliefOptions, type C2 } from './finish';
export * from './squirrel';
export { spriteSpace } from './bend';
export { measureArm, armOf, paceGesture, paceReaches, checkArms, limbKnots, profile, smoothOutline, type ProfileSegment, outlinePart, ovalKnots, limbBounds, limbShape, Strand, type Knot } from './limb';
export * from './props';
export { paintCloud, paintCloudBank, paintRidge, paintPines, paintCrown, paintLake, paintIsland, paintRock, paintBoulder, firMark, type CloudOptions, type RidgeOptions, type PineOptions, type LakeOptions, type IslandOptions, type RockOptions } from './nature';
export * from './structures';
export { paintBeam, paintGable, gable, type GableOptions } from './timber';
export * from './instruments';
export * from './gallery';
export * from './readout';
export * from './worktop';
export * from './field';
export * from './exhibit';
export * from './diorama';
export * from './vista';
export * from './valley';
export { sweep, travel, retime, cameraTrack, compareAt, type Comparison, Flight, follow, wave } from './motion';
export * from './camera';
export { Cutout, DrawingBounds, type CutoutOptions } from './cutout';
export { overlaps, checkHands, scatter, type DrawingPlane } from './overlap';
export { Solid, sockets, offsetEdge, pin, grasp, rehearse, type CheckActor, Attachment, type Anchor, type Edge, type Surface, type Approach, type GraspOptions } from './contact';
export type { Mirror, MirrorOptions } from './mirror';
export type { Cord, CordOptions } from './cord';
export type { Lamp, Face } from './lamp';
export { DepthStage, Support, walkIn, type XYZ, type View, type Faces, type PlaceOptions } from './depth';
export { Stage, SOURCE, HAZE_FAR, HAZE_FAR_SUN, LANDS, hazeAt, planetFrame, surfacePoint, surfaceView, type P, type Clip, type LiveCell, type DrawOpts, type SpriteOpts, type MarkOpts, type LineOpts, type Source, type LitArt } from './stage';
export { bake, bakeTiles, Atlas, pack, paintInset, type Illustration, label, layerArt, smooth, rr, polyPath, type Art, type Pt } from './art';
export { lin, hex, css, mixc, mixh, mixs, gain, airOf, airNight, airKeeps, AIR_KEEPS, type Col, type RGB, type Look } from './color';
export { Path, cam, camKeys, camLerp, frameRect, zoomThrough, glide, lead, pop, spring, springRest, drag, strike, stagger, bob, sway, drift1, softLimit, trail, ballistic, shake, resample, morph, type Cam, type Strike } from './motion';
export { StarField, Counter, Flame, drawSun, drawMoon, flare, fadeIn, corner, cablePath, drawCable,
  traffic, drawTraffic, drawPlume, type TrailPt } from './live';
export { FUR, GEAR, type FurPalette } from './palette';
export { ease, smoothKeys, smootherstep, smoothstep, clamp, lerp, invLerp, remap, prog, hash, mulberry32, frameIdx, frameTime, noise1, noise2, fbm1, window01, pulse, mod, TAU, type V2 } from '../engine/util';
export { PixelStage, PIXEL_POST, paletteOf, joinPalettes, choosePalette, type Palette, type LayerOpts, type FrameFx } from './pixel';
