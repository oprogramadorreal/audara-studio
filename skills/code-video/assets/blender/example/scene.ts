// The Blender kit's example shot (shots/orb/), played full frame: copy into videos/<video>/scenes/orb.ts and add
//   E('orb', 'orb', start, start + 3, { post: { bloom: 0, shoulder: 0, halation: 0 } }),
// to the timeline. The frames arrive finished (Blender's AgX, in sRGB), so the entry's post leaves them as they
// are: the engine's bloom and tone shoulder would act on them a second time. Grain and vignette stay the look's.
import * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import { openFootage, type Footage } from '../../../src/engine/footage';

export default class Orb extends Scene {
  private clip!: Footage;
  override async init() { this.clip = await openFootage(this.ctx, 'orb'); }
  override prepare(t0: number, t1: number) { return this.clip.prepare(t0, t1); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) { this.ctx.comp.draw(this.ctx.renderer, this.clip.frame(f.t), out); }
  override dispose() { this.clip.dispose(); }
}
