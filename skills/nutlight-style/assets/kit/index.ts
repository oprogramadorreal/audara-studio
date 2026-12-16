// The Nutlight kit: scenes import from here only (`import { Stage, rig, Squirrel, … } from '../../../src/nutlight'`).
// README.md beside this file is the guide.
export * from './light';
export * from './squirrel';
export * from './props';
export * from './structures';
export * from './instruments';
export * from './gallery';
export * from './readout';
export * from './exhibit';
export * from './vista';
export { orbit, viewKeys, walk3, mix3, reach3, type View3D, type XYZ } from './spatial';
export { World3D, type Finish3D, type WorldOptions, type Paint3D } from './world';
export { Loft, Stroke3D, Ribbon3D, type Rail3D, type Ring3D, type Knot3D } from './forms';
export { Squirrel3D, type Acting3D } from './squirrel3d';
export { sweep, compareAt, type Comparison, Flight, follow, wave } from './motion';
export * from './camera';
export { Stage, SOURCE, HAZE_FAR, HAZE_FAR_SUN, LANDS, hazeAt, planetFrame, surfacePoint, type P, type Clip, type DrawOpts, type SpriteOpts, type MarkOpts, type LineOpts, type Source, type LitArt } from './stage';
export { bake, Atlas, label, layerArt, smooth, rr, polyPath, type Art, type Pt } from './art';
export { lin, hex, css, mixc, mixh, mixs, gain, airOf, airNight, airKeeps, AIR_KEEPS, type Col, type RGB, type Look } from './color';
export { Path, cam, camKeys, camLerp, frameRect, zoomThrough, glide, lead, pop, spring, springRest, strike, stagger, bob, sway, drift1, softLimit, trail, ballistic, shake, resample, morph, type Cam, type Strike } from './motion';
export { StarField, Counter, drawSun, drawMoon, flare, fadeIn, corner } from './live';
export { FUR, GEAR, type FurPalette } from './palette';
export { ease, smoothKeys, smootherstep, smoothstep, clamp, lerp, invLerp, remap, prog, hash, mulberry32, frameIdx, frameTime, noise1, noise2, fbm1, window01, pulse, mod, TAU, type V2 } from '../engine/util';
export { PixelStage, PIXEL_POST, paletteOf, joinPalettes, choosePalette, type Palette, type LayerOpts, type FrameFx } from './pixel';
