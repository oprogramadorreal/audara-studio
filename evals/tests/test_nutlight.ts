// bun evals/tests/test_nutlight.ts — run the rig without baking its sprites or starting WebGL.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const kit = path.resolve(import.meta.dir, '../../skills/nutlight-style/assets/kit');
const src = path.resolve(import.meta.dir, '../../skills/code-video/assets/template-webgl/src');
// Optionally run the cutout checks with the three.js in a local
// code-video project. The ordinary rig checks have no dependencies.
const project = process.argv[2] && path.resolve(process.argv[2]);
if (project) assert.ok(await Bun.file(path.join(project, 'node_modules/three/package.json')).exists(), 'Pass an initialized code-video project');
const dir = mkdtempSync(path.join(project || tmpdir(), 'nutlight-test-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const file of ['squirrel', 'hands', 'bend', 'limb', 'morph', 'sheet', 'motion', 'light', 'color', 'palette', 'props', 'nature', 'stamps', 'worktop', 'readout', 'instruments', 'finish', 'folk', 'exhibit', 'diorama'])
  await Bun.write(path.join(dir, 'kit', file + '.ts'), Bun.file(path.join(kit, file + '.ts')));
await Bun.write(path.join(dir, 'engine/util.ts'), Bun.file(path.join(src, 'engine/util.ts')));
await Bun.write(path.join(dir, 'video.ts'), 'export const VIDEO = { fps: 60 }');
await Bun.write(path.join(dir, 'engine/gl.ts'), `
export const W = 1920, H = 1080, SCALE = 2;
export const makeRT = (w, h, { pxScale }) => ({ texture: {}, width: Math.round(w * pxScale), height: Math.round(h * pxScale), dispose() {} });
`);
await Bun.write(path.join(dir, 'engine/post.ts'), 'export const DEFAULT_POST = {}');
await Bun.write(path.join(dir, 'engine/type.ts'), 'export const F = {}, font = null, measure = null');
await Bun.write(path.join(dir, 'kit/art.ts'), `
// Record how a drawing will be lit without touching canvas or WebGL.
export const smooth = null, rr = null, polyPath = null, warmBrush = null, BUDGET = { texels: 0 }, paintScale = () => 2;
export function spare(parts, name, paint) { parts[name] = paint(); }
export function bake(w, h, _, { origin, anchor, pad = 6, rim } = {}) {
  const [ox, oy] = origin ?? [];
  const [ax, ay] = anchor ?? (origin ? [ox/w, oy/h] : [.5, .5]);
  return { w, h, ax, ay, pad, rim, ...(origin && { ox, oy }) };
}
export function pack(entries) {
  return Object.fromEntries(Object.entries(entries).map(([name,args])=>[name,bake(...args)]));
}
export class Atlas {
  constructor(w, h, res) { this.w = w; this.h = h; this.res = res; this.x = 0; this.y = 0; this.row = 0; }
  add(w, h, _, options) {
    const art = bake(w, h, _, options), { pad } = art;
    const dx = Math.ceil(w+2*pad)+2, dy = Math.ceil(h+2*pad)+2;
    if(this.x+dx>this.w) { this.x=0; this.y+=this.row; this.row=0; }
    if(dx>this.w || this.y+dy>this.h) throw Error('Cast texture too small');
    this.row=Math.max(this.row,dy); this.x+=dx;
    return art;
  }
}
`);
await Bun.write(path.join(dir, 'kit/vista.ts'), 'export const paintTerrace = null');
await Bun.write(path.join(dir, 'kit/towers.ts'), 'export const paintTower = null, paintHighrise = null');
await Bun.write(path.join(dir, 'kit/live.ts'), 'export const moonSeas = null');
await Bun.write(path.join(dir, 'kit/stage.ts'), 'export const SOURCE = {}, early = []; export class Stage { constructor(ctx,look) {this.ctx = ctx;this.look = look;} own() {} flush() {} dispose() {} }');
const { Squirrel, CAST, POSE, coat, withPose, mixPose, poseKeys, headTurn, heldTurn, turnTo, fromSide, typing, wavePaw, walk, walkTo } = await import(path.join(dir, 'kit/squirrel.ts'));
const { spriteSpace } = await import(path.join(dir, 'kit/bend.ts'));
const { armOf, measureArm, checkArms, limbKnots, profile, smoothOutline, outlinePart, ovalKnots, limbBounds, paceGesture, paceReaches, Strand } = await import(path.join(dir, 'kit/limb.ts'));
const { lightBank, charLight, rig, relight, mixRig } = await import(path.join(dir, 'kit/light.ts'));
const { strike, sweep, travel, retime, cameraTrack, compareAt, Flight, Path, follow, cam, hover, wave } = await import(path.join(dir, 'kit/motion.ts'));
const { mixPost, lin, hex } = await import(path.join(dir, 'kit/color.ts'));
const close = (actual: number, expected: number, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} != ${expected}`);

// The picture catalogue shows everything the kit can paint, and the guide links each of its pages. (The three left out
// have no picture of their own: they paint a part of something else.)
{
  const read = (file: string) => Bun.file(path.join(kit, file)).text(), index = await read('index.ts'), names = new Set<string>();
  for (const [, file] of index.matchAll(/^export \* from '\.\/(\w+)'/gm))
    for (const [, name] of (await read(file + '.ts')).matchAll(/^export (?:function|const) (paint[A-Z]\w*)/gm)) names.add(name!);
  for (const [, list] of index.matchAll(/^export \{([^}]*)\}/gm)) for (const [name] of list!.matchAll(/\bpaint[A-Z]\w*/g)) names.add(name);
  const sheet = await read('../kit-sheet.ts');
  assert.ok(names.size > 80);
  assert.deepEqual([...names].filter((name) => !sheet.includes('N.' + name + '(')).sort(), ['paintInset', 'paintLimb', 'paintShine']);
  const pages = readdirSync(kit).filter((file) => /^sheet-.*\.jpg$/.test(file)), linked = [...(await read('README.md')).matchAll(/\]\((sheet-\w+\.jpg)\)/g)].map(([, file]) => file);
  assert.deepEqual([...new Set(linked)].sort(), pages.sort());
}
// A resting camera keeps sliding, slowly, and leaves the exact frame
// alone where a join asks for it.
{
  const base = cam(1130, 402, 2.3, 0.04, 0.2);
  assert.deepEqual(hover(base, 5.1, 0), base);
  for (let i = 0; i < 1800; i++) {
    const a = hover(base, i / 60), b = hover(base, (i + 1) / 60);
    assert.ok(Math.hypot(a.x - base.x, a.y - base.y) * base.zoom < 20);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) * base.zoom * 60 < 9);
    assert.ok(a.rot === base.rot && a.back === base.back && Math.abs(a.zoom / base.zoom - 1) < 0.009);
  }
}
// Once the ramps end, the translation component of screen velocity
// stays level on the selected plane, even during a push and dolly.
{
  const from = cam(120, 87, 1.13, 0.05, 0.027),
    to = cam(1415, 754, 4.08, -0.18, 0.614);
  for (const depth of [0.39, 0.83, 1, 1.41, 3.9]) {
    const take = cameraTrack(from, [{ start: 2, end: 5, to, depth, launch: 0.4, brake: 0.6 }]);
    const velocity = (t: number) => {
      const p = take(t),
        step = 0.000001;
      const a = take(t - step),
        b = take(t + step);
      const scale = p.zoom ** (1 / depth) / (depth + p.back);
      return (Math.hypot(b.x - a.x, b.y - a.y) * scale) / (2 * step);
    };
    const top = velocity(3);
    for (let j = 0; j < 48; j++) close(velocity(2.42 + j * 0.041) / top, 1, 1e-6);
    close(velocity(2), 0, 0.001);
    close(velocity(5), 0, 0.001);
    assert.deepEqual(take(5), to);
    assert.deepEqual(take(0), from);
    const saved = take(3);
    take(4.85);
    take(1.1);
    assert.deepEqual(take(3), saved);
  }
  const drift = (t: number) => cam(970 + t * 32, 450 - 8 * t, 1 + 0.13 * t);
  const track = cameraTrack(from, [
    { start: 1, end: 3, to: drift },
    { start: 4, end: 5, to },
  ]);
  for (const t of [3, 3.7, 4]) {
    const a = track(t - 0.0001),
      b = track(t + 0.0001);
    close((b.x - a.x) / 0.0002, 32, 0.002);
    close((b.y - a.y) / 0.0002, -8, 0.002);
  }
  const coast = travel(0.3, 2.1, { launch: 1, brake: 1.8 });
  const flight = new Flight(Path.line({ x: 0, y: 0 }, { x: 324, y: 0 }), 0.3, 2.1, { launch: 1, brake: 1.8 });
  for (let i = 0; i < 601; i++) close(coast(i / 240) * 324, flight.point(i / 240).x);
  assert.throws(
    () =>
      cameraTrack(from, [
        { start: 0, end: 2, to },
        { start: 1, end: 3, to },
      ]),
    /overlap/
  );
  assert.throws(() => cameraTrack(from, [{ start: 0, end: 2, to, depth: 0 }]), /plane/);
  assert.throws(() => travel(1, 1), /duration/);
}

// A hold on a switch must stay exactly on the mark. A one-ulp
// undershoot can extinguish the light even though the paw looks still.
{
  const marks = [
    [0, 0], [.72, .53], [1.9, 1.73], [2.42, 2.13], [2.81, 2.48],
    [4.92, 2.48], [5.39, 2.91], [6.13, 3.65], [7.03, 4.43], [9.1, 6.5],
  ] as const;
  const tick = retime(marks);
  assert.equal(tick(-3), 0);
  assert.equal(tick(10), 6.5);
  const step = 1e-5;
  for (const [at, when] of marks) {
    assert.equal(tick(at), when);
    const left = (when - tick(at - step)) / step;
    const right = (tick(at + step) - when) / step;
    close(left, right, 1e-6);
    for (const d of [-step, step])
      close((tick(at + 2*d) - 2*tick(at + d) + when) / (d*d), 0, .01);
  }
  for (const fps of [24, 30, 60, 240]) {
    for (let i = 0; i <= 10*fps; i++) {
      const t = i / fps, u = tick(t);
      assert.equal(u >= 2.48, t >= 2.81);
      if (t >= 2.81 && t <= 4.92) assert.equal(u, 2.48);
      assert.ok(u >= tick(t - 1/fps));
    }
  }
  // A through move can enter and leave at speed. Test steep changes
  // of rate and sample backwards, as the shutter can do.
  const through = retime([[0, 2], [1, 4], [7, 16]], 'free');
  const uneven = retime([[0, 1], [.02, 4], [5, 4.002], [5.01, 8], [8, 8]], 'free');
  for (let i = 8000; i > 0; i--) {
    const t = i / 1000;
    close(through(t), Math.min(16, 2 + 2*t), 1e-12);
    assert.ok(uneven(t) >= uneven(t - .001));
  }
  assert.throws(() => retime([[0,0]]), /two/);
  assert.throws(() => retime([[0,0],[0,1]]), /Increase/);
  assert.throws(() => retime([[0,1],[2,0]]), /forward/);
  assert.throws(() => retime([[0,0],[1,NaN]]), /finite/);
}

// Continuous contacts agree even when the impact lies between frames.
{
  const {VIDEO} = await import(path.join(dir,'video.ts'));
  const stroke = () => Array.from({length:361}, (_,i) => strike(i/240, .5172, {lock:true}));
  const at60 = stroke();
  for(const fps of [24,30,120]) {
    VIDEO.fps = fps;
    assert.deepEqual(stroke(),at60);
  }
  VIDEO.fps = 60;
}

// Contact marks are in the same coordinate system as what is drawn.
{
  const {worktopPoint} = await import(path.join(dir, 'kit/worktop.ts'));
  const top = {depth: 17, shift: -36};
  assert.deepEqual(worktopPoint(210,0,0,top), [-123,-17]);
  assert.deepEqual(worktopPoint(210,.5,.5,top), [0,0]);
  assert.deepEqual(worktopPoint(210,1,1,top), [123,17]);
  const {Panel} = await import(path.join(dir, 'kit/readout.ts'));
  for (const tilt of [-.22,.14]) for(const slant of [-.146,.136]){
    const glass = new Panel(rig('prize'),355,179,{tilt,slant,diagram:'wire',companion:'ring'});
    const point = (u,v) => glass.point(183,251,u,v);
    const centre = point(.5,.5);
    for(const [side,u,v] of [['top',.277,0],['left',0,.277],['bottom',.277,1],['right',1,.277]]){
      const {point:p,normal:[nx,ny]} = glass.edge(183,251,.277,side);
      assert.deepEqual(p,point(u,v));
      const distance = ([x,y]) => nx*(x-p[0])+ny*(y-p[1]);
      assert.ok(distance(centre)<0);
      close(distance(point(u === .277 ? .72 : u,v === .277 ? .72 : v)),0);
    }
    assert.deepEqual(glass.edge(183,251,.27),glass.edge(183,251,.27,'top'));
    // The light sits on the very same angled glass as the fingers.
    const bars = [];
    let dots = 0;
    const stage = {sprite(){},glow(){dots++},rect(...p){bars.push(p)}};
    glass.draw(stage,183,251,0,{spill:.5,power:0});
    assert.equal(dots,0);
    assert.equal(bars.length,0);
    glass.draw(stage,183,251,0,{spill:.5,power:.7,alpha:.8});
    assert.equal(bars.length,1);
    const [x,y,w,,,opts]=bars[0];
    for(const dir of [-1,0,1]) {
      const dx = .5*w*dir*Math.cos(opts.rot);
      const dy = .5*w*dir*Math.sin(opts.rot);
      const p = point(.5+dx/355,1);
      close(x+dx,p[0]); close(y+dy,p[1]);
    }
    close(opts.alpha,.56);
  }
  const {Exhibit} = await import(path.join(dir, 'kit/exhibit.ts'));
  // A side cube used to turn into the central one. Collect the actual
  // projected faces between glows. The centres vary linearly with spread
  // and the full turn sweeps the widest corners through the frame.
  const cloud = new Exhibit(rig('hub'), { kind: 'cubes' });
  for (let j = 0; j < 180; j++)
    for (const spread of [0, 0.5, 1]) {
      const boxes = [];
      let points;
      cloud.draw(
        {
          rect() {},
          line() {},
          sprite() {},
          glow() {
            points = undefined;
          },
          poly(face) {
            if (!points) {
              points = [];
              boxes.push(points);
            }
            points.push(...face);
          },
        },
        0,
        0,
        j * 0.117,
        { angle: (j * Math.PI) / 180, spread }
      );
      assert.equal(boxes.length, 9);
      const limits = boxes.map((ps) => {
        const x = ps.map((p) => p[0]),
          y = ps.map((p) => p[1]);
        return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
      });
      for (const [i, [l, r, top, bottom]] of limits.entries()) {
        assert.ok(l > -191 && r < 191 && top > -261 && bottom < 178, 'in the housing');
        for (const [a, b, c, d] of limits.slice(0, i))
          assert.ok(Math.max(l - b, a - r, top - d, c - bottom) > 4, 'crossing cubes');
      }
    }
  // Two curved displays, with an unobstructed opening between them.
  for (const span of [1.25, 1.76, 2.4]) {
    const row = new Exhibit(rig('hub'), { kind: 'stack', cutaway: true, span });
    const bounds = [];
    row.draw({
      glow() {}, rect() {},
      sprite({ w, ax, pad }, x, y, o) {
        const k = o.sx ?? o.scale;
        bounds.push([x - (w * ax + pad) * k, x + (w * (1 - ax) + pad) * k]);
      }
    }, 0, 0, 2);
    assert.equal(bounds.length, 8);
    const [left, right] = bounds.slice(-2);
    close(left[0], -right[1]);
    close(left[1], -right[0]);
    assert.ok(left[1] < -116 * span && right[0] > 116 * span);
  }
  const art = {w: 48,h: 90};
  const ex = new Exhibit(rig('hub'), {layers:[{art,x:12,y:33,travel:-52,scale:1.25}]});
  assert.throws(()=>ex.point(1,0,0),/layer/);
  for(let i=0;i<=60;i++){
    const spread = i/60, scale = .7 + spread;
    let centre;
    ex.draw({glow(){},rect(){},sprite(img,x,y,o){if(img===art) centre=[x,y,o.scale];}},
      318,417,spread,{scale,spread});
    assert.ok(centre);
    const p=ex.point(0,318,417,scale,spread,[4,-8]);
    close(p[0],centre[0]+4*centre[2]); close(p[1],centre[1]-8*centre[2]);
    close(p[1],417+(23-52*spread)*scale);
  }
}

// The walkable disc fits inside the overlap of the lip and its
// recessed floor. The model can be staged at any scale.
{
  const {Diorama} = await import(path.join(dir, 'kit/diorama.ts'));
  const R=rig('dusk');
  assert.throws(()=>new Diorama(R,{rx:-1}),/positive/);
  assert.throws(()=>new Diorama(R,{headroom:-1}),/headroom/);
  assert.throws(()=>new Diorama(R,{thickness:Infinity}),/thickness/);
  assert.throws(()=>new Diorama(R,{reflection:Infinity}),/headroom/);
  const model=new Diorama(R,{rx:397,ry:81,thickness:65});
  assert.throws(()=>model.point(5,30,'launch'),/landmark/);
  model.marks.set('launch',model.local([.3,.2,20]));
  assert.deepEqual(model.point(5,30,'launch',.63),model.point(5,30,[.3,.2,20],.63));
  for(let i=0;i<=360;i++){
    const a=i*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
    const [x,y]=model.local([u,v]);
    for(const offset of [0,.311]) assert.ok((x/(.911*397))**2+((y/81-offset)/.868)**2<1);
    const scale=.37+i/263;
    const [X,Y]=model.point(107,802,[u,v,51],scale);
    close(X,107+x*scale); close(Y,802+(y-51)*scale);
    const [rx,ry]=model.rim(101,688,u,v>=0,scale);
    close(rx,101+397*scale*u); close(ry,688+81*scale*v);
  }
}

// A projection can carry an arbitrary custom drawing. The source,
// face and readout stay together through the whole extension.
{
  const {drawProjection,projectionAt,Orbit} = await import(path.join(dir, 'kit/readout.ts'));
  const R=rig('dusk');
  let calls=0,planet;
  const mark=()=>{calls++};
  const st={glow:mark, ring:mark, rect:mark, planet(x,y,r,o){planet=[x,y,r,o.surface.grid]}};
  for(let j=0;j<=60;j++){
    const u=j/60;
    let p=null;
    const source=drawProjection(st,R,31,201,75,u,{open:u,height:125,depth:2,alpha:.81,draw:(x,y,r,layer)=>{p=[x,y,r,layer]}});
    assert.deepEqual(source,projectionAt(R,31,201,75,{open:u,height:125,depth:2,alpha:.81}));
    close(source.x,31); close(source.y,201-u*125);
    close(source.k,u*.81); close(source.depth,2);
    if(u>0) {
      assert.deepEqual(p,[source.x,source.y,75*u,{depth:2,haze:undefined,screen:undefined,clip:undefined,alpha:.81}]);
      assert.ok(calls>0);
    } else {assert.equal(p,null);assert.equal(calls,0)}
    assert.equal(planet,undefined);
  }
  const light=drawProjection(st,R,31,201,75,2);
  assert.deepEqual(planet,[light.x,light.y,75,R.c.paper]);

  // Light positions use the same plane as the two arc drawings.
  // Check visibility, perspective-independent timing and random seeks.
  for (const tilt of [-.47,0,.341,1.46]) {
    const roll=.613, end=2*Math.PI/.79;
    const orbit=new Orbit({radius:1.4,phase:.37,tilt,roll,rate:-.79,marks:2});
    const at=(t,i)=>orbit.at(light.x,light.y,75,t,i);
    const test=at(.625,0);
    for (let j=240;j>=0;j--) {
      const t=end*j/240,p=at(t,0),q=at(t,1);
      close(Math.hypot(p.x-light.x,p.y-light.y,p.z),105);
      close(p.x+q.x,light.x*2);close(p.y+q.y,light.y*2);close(p.z+q.z,0);
      let near=false;
      const nodes=[],lines=[];
      const marks={...st,
        line(points){lines.push([near, ...points[0],...points.at(-1)])},
        disc(x,y){nodes.push([near,x,y])},
      };
      drawProjection(marks,R,31,201,75,t,{orbits:[orbit],draw:()=>{near=true}});
      const [a,b]=p.z<0?[p,q]:[q,p];
      assert.deepEqual(nodes,[[false,a.x,a.y],[false,a.x,a.y],[true,b.x,b.y],[true,b.x,b.y]]);
      assert.equal(lines.length,2);
      assert.ok(!lines[0][0] && lines[1][0]);
      close(lines[0][1],lines[1][3]);close(lines[0][2],lines[1][4]);
      close(lines[0][3],lines[1][1]);close(lines[0][4],lines[1][2]);
    }
    assert.deepEqual(at(.625,0),test);
  }
}

// A move can spend most of its time slowing down and still join at
// equal speed. The four sides all need coverage between the key poses.
for (const p of [.15, .4, .83]) for (const accent of [0, .35, 1]) {
  const move = (t: number) => sweep(t, p, accent);
  close(move(0), 0);
  close(move(p), p);
  close(move(1), 1);
  for (const step of [-1e-6, 1e-6]) {
    close((move(p + step) - p) / step, 3 + accent, 1e-6);
    for (const end of [0, 1]) close((move(end + step) - end) / step, 0, 1e-6);
  }
  for (let i = 1; i <= 480; i++) {
    const change = move(i / 480) - move((i - 1) / 480);
    assert.ok(change >= 0 && change * 480 <= 3 + accent);
  }
}
{
  // Time the two moving parts separately. A four-frame difference
  // measures the visible peak instead of the derivative at one instant.
  const peak = [0, 0];
  const at = (i: number) => compareAt(i / (60 * 4.6)).k;
  for (let i = 0; i <= 276; i++) {
    const j = i < 138 ? 0 : 1;
    peak[j] = Math.max(peak[j]!, (at(i + 2) - at(i - 2)) * 15);
  }
  assert.ok(peak[0]! > 1.9 && peak[0]! < 2.1 && peak[1]! > 1.7 && peak[1]! < 1.95);
  close(at(70), at(210));
  close(at(120), .5);
  close(compareAt(.2 * .14, { accent: 0 }).k, .5 * .14);
}
for (const from of ['top', 'bottom', 'left', 'right']) {
  const axis = ['top', 'bottom'].includes(from) ? 'y' : 'x';
  const size = axis === 'x' ? 1920 : 1080, forward = from === 'right' || from === 'bottom';
  for (const share of [.25, .5, .75]) {
    const o = { from, share, outFocus: size * .42, inFocus: size * .6 };
    close(compareAt(0, o).outgoing[axis], 0);
    close(compareAt(1, o).incoming[axis], 0);
    const m = compareAt(.5, o);
    close(m.k, share);
    close(o.outFocus + m.outgoing[axis], (m.edge + (forward ? 0 : size)) / 2);
    close(o.inFocus + m.incoming[axis], (m.edge + (forward ? size : 0)) / 2);
    assert.deepEqual(compareAt(.22, o), compareAt(.76, o));
    // The travelling picture keeps its focus fixed relative to
    // the divider until the full panel arrives or disappears.
    for (let i = 0; i <= 240; i++) {
      const q = compareAt(i / 240, o);
      const which = q.k < share ? 'incoming' : 'outgoing';
      close(q[which][axis] - q.edge, m[which][axis] - m.edge);
    }
    for (const focus of [-size, size / 2, size * 2]) for (let n = 0; n <= 240; n++) {
      const q = compareAt(n / 240, { from, share, outFocus: focus, inFocus: focus });
      for (const [shift, right] of [[q.outgoing[axis], !forward], [q.incoming[axis], forward]] as const) {
        const a = right ? q.edge : 0, b = right ? size : q.edge;
        assert.ok(a - shift >= -1e-6 && b - shift <= size + 1e-6);
      }
    }
  }
}
{
  const a = rig('hub'), b = rig('prize');
  for (const k of [0, .5, 1]) close(mixPost(a, b, k).bloom, a.post.bloom * (1 - k) + b.post.bloom * k);
  // One turn of tread per circumference on a slope, plus the
  // change in surface normal around a bend. Include reverse travel.
  for (const side of [-1,1] as const) {
    const track=Path.arc(0,0,280,-2.2,-1.1,160);
    const radius=18;
    for (let i=240;i>0;i--) {
      const s=track.len*i/241;
      const {x,y,tangent,contact,rot}=track.roll(s,radius,side);
      close(Math.hypot(contact.x-x,contact.y-y),radius);
      close((rot-tangent)*radius,side*s);
      // The same point on the tread has zero velocity at contact.
      const at=(q:number)=>{
        const p=track.roll(q,radius,side);
        const a=p.rot-rot+tangent;
        return [p.x-side*radius*Math.sin(a),p.y+side*radius*Math.cos(a)];
      };
      const a=at(s-.15), b=at(s+.15);
      assert.ok(Math.hypot(b[0]-a[0],b[1]-a[1])<.003);
    }
    assert.deepEqual(track.roll(-5,radius,side),track.roll(0,radius,side));
    assert.throws(()=>track.roll(0,0,side),/radius/);
  }
  {
    // Inside and outside of the same rail, a repeated point,
    // a hairpin and cars changing direction on a bend.
    const trackBend = Path.arc(0,0,214,2.8,.34,256);
    close(trackBend.tightestTurn(1).radius,214,.01);
    assert.equal(trackBend.tightestTurn(-1).radius,Infinity);
    const at = (x,y) => ({x,y});
    const corner = new Path([at(0,0),at(20,0),at(20,0),at(20,-10)]);
    assert.deepEqual(corner.tightestTurn(),{ radius: 5, s: 20 });
    assert.equal(new Path([at(0,0),at(4,4),at(2,2)]).tightestTurn(-1).radius,0);
    const {drawTube, GroundLine} = await import(path.join(dir,'kit/props.ts'));
    // A horizontal load can touch at either end, or on a jut in
    // the middle of a span. Compare against the full polyline.
    const ledge = Array.from({length:163},(_,i)=>[i*3.5-87,87+34*Math.sin(i*.21)+5*Math.cos(3*i)]);
    const ground = new GroundLine(ledge);
    const edgeY = (x:number) => {
      const i = Math.min(ledge.length-2,Math.floor((x+87)/3.5));
      return ledge[i][1] + (x-ledge[i][0])*(ledge[i+1][1]-ledge[i][1])/3.5;
    };
    for (let i=0;i<1024;i++) {
      const w = i%5 ? 437*(.5+.5*Math.cos(i)) : 0;
      const x = -87 + w*.5 + (3.5*162-w)*((i*613)%1024)/1024;
      const a = x-w/2, b = x+w/2;
      const inside = ledge.filter(([u])=>u>=a&&u<=b).map(([,v])=>v);
      close(ground.y(x,w), Math.min(edgeY(a),edgeY(b),...inside),1e-8);
    }
    assert.equal(ground.y(480),ledge.at(-1)[1]);
    assert.throws(()=>ground.y(480,1),/whole base/);
    assert.throws(()=>ground.y(0,-1),/positive/);
    assert.throws(()=>new GroundLine([[1,12],[1,0]]),/increasing/);
    assert.throws(()=>new GroundLine([[1,12],[2,Infinity]]),/increasing/);
    assert.throws(()=>new GroundLine([]),/two points/);
    const R=rig('city');
    const width=12;
    for (const speed of [-147,147]) for (const convoy of [1,3]) {
      let samples=0;
      for (let i=0;i<=240;i++) {
        const seen=[];
        let drawn=0;
        const st={
          glow(_x,_y,_r,_col,o){if(o.lands===0) drawn++}, line(){}, disc(){},
          rect(x,y,w,h,col,o) {
            if(o.lands!==0 || o.alpha<.05) return;
            // The second rectangle is the square's smaller light.
            if(seen.some(b => x===b.x && y===b.y)) return;
            const r=.6*width+w/2;
            close(Math.hypot(x-r*Math.sin(o.rot),y+r*Math.cos(o.rot)),214,.01);
            for (const b of seen) assert.ok(Math.hypot(x-b.x,y-b.y)>(w+b.w)*.5);
            seen.push({x,y,w});
            samples++;
          }
        };
        drawTube(st,R,trackBend,i/240,{segments:'rail',width,convoy,packets:{n:11,speed,size:29}});
        assert.equal(drawn,11*convoy); // the last car stays after the first one wraps
      }
      assert.ok(samples>2000*convoy);
    }
  }
  const trip = new Flight(Path.line({ x: 500, y: 520 }, { x: 1450, y: 520 }), 2, 5, { launch: .4, brake: .6 });
  close(trip.cruise, 380);
  for (const t of [3.4, 1, 2, 2.3, 2.4, 4.4, 4.7, 5, 6, 3.4]) {
    const p = trip.at(t);
    close((trip.at(t + 1e-5).x - trip.at(t - 1e-5).x) / 2e-5, p.speed);
    close(p.x, 500 + 950 * p.u);
    const wake = trip.wake(t);
    if (t > 2 && t < 5.24) close(wake.at(-1)!.x, p.x);
    else assert.equal(wake.length, 0);
  }
  // Transfer between two moving anchors. The speed at the join is
  // the speed of the handler, and a wake follows the new hand.
  const left = (t:number) => ({x:200+44*t,y:345+13*t});
  const right = (t:number) => ({x:891-31*t,y:477+7*t*t});
  const pass = new Flight(Path.bezier(left(1),{x:318,y:97},{x:726,y:216},right(3)),1,3,{from:left,to:right});
  for (const t of [3.18, 1, .35, 3, 2.25, 1.3, 3.1, 2.94, 1.06, 1, 3]) {
    const p = pass.at(t);
    assert.deepEqual(pass.point(t),{x:p.x,y:p.y});
    if (t<=1 || t>=3) {
      const q = t<=1?left(t):right(t);
      close(p.x,q.x); close(p.y,q.y);
      close(p.speed*Math.cos(p.angle),t<=1?44:-31,1e-5);
      close(p.speed*Math.sin(p.angle),t<=1?13:14*t,1e-5);
    }
    const w=pass.wake(t);
    if (t>1 && t<3.24) {close(w.at(-1).x,p.x); close(w.at(-1).y,p.y);}
  }
  for (const t of [1,3]) {
    const a=pass.point(t-1e-5), b=pass.point(t), c=pass.point(t+1e-5);
    close(a.x+c.x,2*b.x,1e-7); close(a.y+c.y,2*b.y,1e-7);
  }
  assert.equal(pass.wake(3.24).length,0);
  assert.throws(()=>new Flight(new Path([]),0,1,{to:right}),/path/);
  const arc = new Flight(Path.arc(0, 0, 100, -1, 2), 0, 1, { launch: .9, brake: .7 });
  close(arc.at(.5625).u, .5625);
  close(arc.at(1).u, 1);
  assert.ok(arc.at(.57).angle > arc.at(.55).angle);
  const base = cam(300, 120, 1.3, .3, .6), anchor = { x: 429, y: 392 };
  for (const d of [.6, 1, 2.4]) {
    const c = follow(base, 2.5, (t: number) => trip.at(t), { depth: d, anchor, blur: 0, lag: 0 });
    const p = trip.at(2.5), s = c.zoom ** (1 / d) * d / (d + c.back);
    const x = (p.x - 960 - (c.x - 960) / d) * s, y = (p.y - 540 - (c.y - 540) / d) * s;
    close(960 + x * Math.cos(c.rot) - y * Math.sin(c.rot), anchor.x);
    close(540 + y * Math.cos(c.rot) + x * Math.sin(c.rot), anchor.y);
  }
  const at = (t: number) => trip.at(t);
  assert.ok(follow(cam(), 5, at).x < 1450);
  close(follow(cam(), 5.25, at).x, 1450);
  const from = { x: 0, y: 0 }, to = { x: 300, y: 400 };
  const hit = wave(3.12, 2, from, to, { speed: 500 });
  close(hit.crest, 500);
  close(hit.flash, 1);
  close(wave(12, 2, from, to).flash, 0);
  close(wave(12, 2, from, to).rise, 1);
  close(wave(2, 2, from, to, { angle: 0, speed: 300 }).age, -1);
}
const sq = Object.assign(Object.create(Squirrel.prototype), { spec: CAST.amber, slim: 1.04, headK: 1.1 });
// Each paw uncurls as it rises and returns to the same contact shape.
// The keys are targets for the paw centres, so curling leaves their path alone.
{
  const rest = { ...POSE.sitType, lean: .18, turn: 1, reachN: [221, -87], reachF: [198, -87] };
  const seen = new Set<string>();
  let prev = typing(rest, 0);
  for (let i = 0; i < 1440; i++) {
    const p = typing(rest, i / 240);
    for (const key of ['armN', 'armF'] as const) {
      const other = key === 'armN' ? 'armF' : 'armN', r = key === 'armN' ? 'reachN' : 'reachF';
      const a = p[key].curl;
      assert.ok(a >= 0 && a <= 1 && Math.abs(prev[key].curl - a) < .04);
      assert.equal(a === 1, p[r][1] === rest[r][1]);
      if (a < .9 && p[other].curl === 1) seen.add(key);
      if (a === 1 && p[other].curl === 1) seen.add('rest');
      const q = mixPose(p, rest, .5);
      assert.equal(q[key].curl, a / 2);
    }
    prev = p;
  }
  assert.equal(seen.size, 3);
}
const stretch = withPose(POSE.stand, { reachK: 1.6 });
const dist = ([x, y]: number[], [u, v]: number[]) => Math.hypot(x - u, y - v);
for (const view of ['front', 'side', 'back'] as const) for (const face of [-1, 1]) {
  const o = { scale: 0.64, face, view };
  const rest = sq.joints(50, 400, POSE.stand, o);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    for (const pose of [mixPose(POSE.stand, stretch, t), poseKeys(t, [[0, POSE.stand], [1, stretch]], 1)]) {
      const j = sq.joints(50, 400, pose, o);
      assert.ok(Math.abs(dist(j.shoulderF, j.elbowF) - dist(rest.shoulderF, rest.elbowF)) < 1e-6);
      assert.ok(Math.abs(dist(j.grip, j.wristN) - 12 * o.scale) < 1e-6);
    }
  }
  // The face and ear guides can turn to a co-star while a tray or a
  // grip stays fixed. Small extra turns use the head's own timing.
  {
    const base = { ...POSE.stand, turn: 1 };
    const toward = { ...base, yaw: .36 };
    assert.equal(mixPose(base, toward, .5).yaw, .18);
    assert.equal(mixPose(toward, base, .5).yaw, .18);
    const anchor = sq.joints(50, 400, base, o);
    let last = anchor, travel = 0;
    for (let step = 0; step <= 240; step++) {
      const t = step / 240;
      const p = poseKeys(t, [[0, base], [.82, toward]], .63);
      const j = sq.joints(50, 400, p, o);
      assert.ok(dist(anchor.tip, j.tip) < 1e-5 && dist(anchor.gripF, j.gripF) < 1e-5);
      assert.ok(dist(last.eye, j.eye) < 1.2 && dist(last.nose, j.nose) < 1.2);
      travel = Math.max(travel, dist(anchor.eye, j.eye));
      last = j;
    }
    assert.ok(travel > 12);
  }
  // Lower the face over two steady hands. The muzzle, eye and ear
  // guides follow the same front or three-quarter drawing as the art.
  for (const u of view === 'front' ? [0,.45,1] : [1,1.45,2]) {
    const a = { ...POSE.stand, turn: u }, b = { ...a, nod: .195 };
    const up = { ...a, nod: -.16 };
    assert.equal(mixPose(b, a, .5).nod, .0975);
    assert.equal(mixPose(a, up, .5).nod, -.08);
    const get = (p: typeof a) => sq.joints(50, 400, p, o);
    const j = get(a), down = get(b);
    assert.ok(down.eye[1] > j.eye[1] + 14 * o.scale);
    assert.ok(down.nose[1] > down.eye[1] && down.mouth[1] > down.nose[1]);
    let last = get(up);
    for (let i=0; i<=360; i++) {
      const cur = get(poseKeys(i/240, [[0,up],[.83,b]],.62));
      assert.ok(dist(j.grip,cur.grip)<1e-5 && dist(j.tipF,cur.tipF)<1e-5);
      assert.ok(dist(last.nose,cur.nose)<1 && dist(last.mouth,cur.mouth)<1);
      last=cur;
    }
    close(dist(down.eye,last.eye),0);
    const target = [j.nose[0], 580];
    const follow = sq.watch(50,400,...target,o,a);
    if (view === 'front') assert.ok(follow.nod>0);
    assert.equal(sq.watch(50,400,...target,o,{...a,nod:0}).nod,0);
  }
  // The nose and the visible eye move through the old drawing boundaries.
  // Sample off-frame too, as a shutter can straddle the middle of a turn.
  const limit = view === 'front' ? 1 : 2;
  let previous = rest;
  for (let step = 1; step <= 480; step++) {
    const t = step / 480, turn = headTurn(t, limit, 0, .75, Math.round(t * 30) / 30);
    assert.equal(heldTurn(turn, .5), turn);
    const p = { ...POSE.stand, turn, pointN: t };
    const j = sq.joints(50, 400, p, o);
    assert.ok(dist(previous.eye, j.eye) < .75);
    assert.ok(dist(previous.nose, j.nose) < .85);
    assert.ok(dist(previous.tip, j.tip) < .5);
    previous = j;
  }
  assert.ok(Math.abs(dist(previous.tip, previous.wristN) - 60 * o.scale) < 1e-6);
  const x = rest.shoulderF[0] + face * (view === 'front' ? -1 : 1) * 170 * o.scale;
  const y = rest.shoulderF[1];
  assert.equal(sq.reach(50, 400, x, y, o, 'F', stretch).ok, false);
  const both = { ...stretch, reachKF: 1.4 };
  const far = sq.reach(50, 400, x, y, o, 'F', both);
  assert.ok(far.ok);
  assert.ok(dist(sq.joints(50, 400, { ...both, reachF: far.pt }, o).pawF, [x, y]) < 1e-6);
  // Pointing across the chest at the model in 08 uses the other paw.
  // In front view the elbow's hinge is mirrored, independently of face.
  const show = { ...both, pointF: 1, reachFw: .32 };
  const tx = rest.shoulderF[0] + face * 158 * o.scale;
  for (let i = 0; i <= 60; i++) {
    const k = i / 60, ty = y + 61 * k * o.scale;
    const p = mixPose(both, show, k);
    assert.ok(Math.abs((p.pointF ?? 0) - k) < 1e-7);
    const r = sq.reachTip(50, 400, tx, ty, o, p, 'F');
    const j = sq.joints(50, 400, { ...p, reachF: r.pt, reachFw: 1 }, o);
    assert.ok(r.ok && dist(j.tipF, [tx, ty]) < 1e-6);
  }
  assert.equal(sq.reachTip(50, 400, tx + face * 500, y, o, show, 'F').ok, false);
  const tap = { ...POSE.tap, reachNw: 0.4 };
  const [sx, sy] = sq.joints(50, 400, tap, o).shoulderN;
  // Approach a moving button, stay on it through the downstroke and lift clear.
  for (let frame = -10; frame <= 25; frame += 0.5) {
    const hit = strike(1 + frame / 60, 1);
    const edge = sx + face * (165 + 10 * hit.sink) * o.scale;
    const gap = frame < 0 ? 40 * (1 - hit.press) : Math.max(0, frame - 15) ** 2 / 4;
    const tx = edge - face * gap * o.scale;
    const ty = sy + 76 * o.scale;
    const r = sq.reachTip(50, 400, tx, ty, o, tap);
    const j = sq.joints(50, 400, { ...tap, reachN: r.pt, reachNw: 1 }, o);
    assert.ok(r.ok && dist(j.tip, [tx, ty]) < 1e-6);
  }
  for (const span of [0, 65, 95, 125, 165, 180, 210, 260]) {
    const tx = sx + face * span * o.scale, ty = sy + Math.sin(span) * 10 * o.scale;
    const r = sq.reachTip(50, 400, tx, ty, o, tap);
    const j = sq.joints(50, 400, { ...tap, reachN: r.pt, reachNw: 1 }, o);
    assert.equal(r.ok, span >= 65 && span <= 210);
    assert.equal(dist(j.tip, [tx, ty]), r.short);
    if (r.ok) assert.ok(r.short < 1e-6);
  }
}

// Compare the shelf planner with every legal width on small sets.
// Padded fractional regions, a short last row and multi-page art
// all use the exact same cell dimensions as Atlas.add.
{
  const {cell,sheet}=await import(path.join(dir,'kit/sheet.ts'));
  const {mulberry32}=await import(path.join(dir,'engine/util.ts'));
  const rand=mulberry32(673);
  for(let pass=0;pass<384;pass++){
    const sizes=Array.from({length:1+Math.floor(rand()*29)},()=>cell(rand()*59+1,rand()*47+1,rand()*8));
    const width=40+Math.floor(119*rand()),height=60+Math.floor(122*rand());
    const step=pass%2?1:8, min=step;
    const start=pass%sizes.length;
    const fit=sheet(sizes,width,height,{step,min,start});
    let best=0,area=Infinity;
    for(let w=min;w<=width;w+=step){
      let x=0,y=0,row=0,i=start;
      for(;i<sizes.length;i++){
        const [a,b]=sizes[i]!;
        if(a>w)break;
        if(x+a>w){y+=row;x=0;row=0}
        if(Math.ceil((y+b)/step)*step>height)break;
        x+=a;row=Math.max(row,b);
      }
      if(i-start>=best){
        const size=w*step*Math.ceil((y+row)/step);
        area=i-start>best?size:Math.min(area,size);
        best=i-start;
      }
    }
    assert.equal(fit.count,best);
    if(best)assert.equal(fit.w*fit.h,area);
  }
}

// A different silhouette can keep the cast's features and inherit
// a new set of fur planes from just the local colour and a light.
{
  const guest = coat('#9d46b2', {light:'#eb6677'},CAST.coral.fur);
  assert.equal(guest.eye,CAST.coral.fur.eye);
  assert.equal(guest.light,'#eb6677');
  assert.notEqual(guest.tailCore,CAST.coral.fur.tailCore);
  assert.equal(guest.tailCore,guest.deep);
  const l=new Strand(210,u=>15-11*u,21),shape=l.knots;
  assert.throws(()=>new Strand(0,1),/positive/);
  assert.throws(()=>new Strand(1,()=>NaN),/positive/);
  const angle=(t:number,u:number)=>t*2-Math.sin(t*4+u*7);
  for(let i=0;i<=480;i++){
    const t=i/240;
    l.bend(t,[17*t,83],angle,.682);
    assert.equal(l.knots,shape);
    close(l.knots[0]!.x,17*t);close(l.knots[0]!.y,83);
    for(let j=1;j<=21;j++){
      const a=l.knots[j-1]!,b=l.knots[j]!,u=(j-.5)/21;
      close(Math.hypot(b.x-a.x,b.y-a.y),10);
      close(b.y-a.y,10*Math.sin(angle(t-.682*u,u)));
    }
  }
  const tip={...l.tip};
  l.bend(-5,[22,-12],angle);
  l.bend(2,[34,83],angle,.682);
  assert.deepEqual(l.tip,tip);
}

// The legs can swing well clear of the floor, but a planted foot keeps its
// world mark. Cover a first step, a long walk, a run and the closing half step.
for (const [duration, distance] of [[4, 500], [3, -410], [2, 1080], [.4, 120], [1.3, -1550]] as const) {
  const o = { face: Math.sign(distance), view: 'side' };
  const rest = sq.joints(0, 0, POSE.stand, o);
  let planted = 0, bothUp = 0;
  let last = [NaN, NaN];
  for (let f = 0; f <= 600; f++) {
    const { x, pose } = walkTo(duration * f / 600, 0, duration, 0, distance);
    const j = sq.joints(x, 0, pose, o);
    if (!f || f === 600) assert.equal(x, f ? distance : 0);
    const marks = [NaN, NaN];
    for (const [i, side] of ['N', 'F'].entries()) {
      const plant = pose['plant' + side], heel = j['heel' + side];
      if (!plant || Math.abs(plant[1]) > 1e-6) continue;
      assert.ok(Math.abs(heel[1] - rest['heel' + side][1]) < .001);
      if (Number.isFinite(last[i])) {
        assert.ok(Math.abs(heel[0] - last[i]!) < .001);
        planted++;
      }
      marks[i] = heel[0];
    }
    if (j.heelN[1] < rest.heelN[1] - 9 && j.heelF[1] < rest.heelF[1] - 9) bothUp++;
    last = marks;
  }
  assert.ok(planted > 35);
  if (Math.abs(distance / duration) > 480) assert.ok(bothUp > 10);
}

// At a run the previous test expects air time. Choose a carry at
// the same speed. One foot takes the weight before the other lifts,
// including a very short crossing and a long requested stride.
for (const [duration,distance,stride] of [[.23,37,120],[1.64,-706,140],[2,1259,228],[4,1507,107],[4.7,-815,600]] as const) {
  const last=[NaN,NaN], scale=.79;
  let transfers=0;
  for(let f=0; f<=1600; f++) {
    const {x,pose:p,face}=walkTo(duration*f/1600,0,duration,0,distance,scale,stride,'walk');
    assert.ok(Math.min(p.stepN,p.stepF)<1e-7);
    for(const [i,m] of [p.plantN,p.plantF].entries()){
      if (m && Math.abs(m[1])>1e-10) {
        last[i]=NaN;
        continue;
      }
      const at=x+scale*face*(m?.[0]??0);
      if(Number.isFinite(last[i])) assert.ok(Math.abs(at-last[i]!)<.001,`slip at ${distance}, ${f}, ${i}`);
      else transfers++;
      last[i]=at;
    }
    assert.ok(last.some(Number.isFinite));
  }
  assert.ok(transfers>=4);
}

// Lean into a touch without losing the soles. Also test the separate,
// shorter rise that keeps the front haunches on the walking feet.
const front = { view: 'front' };
// Share the painter's straight, quadratic and cubic segments with
// clearance checks. No Path2D or browser needed to use the outline.
{
  // The clearance curve includes the bulge between the four
  // corners and closes without a duplicate last point.
  const square = [[0,0],[8,0],[8,8],[0,8]];
  assert.deepEqual(smoothOutline(square,.5,1),square);
  const rim = smoothOutline(square,.5,2);
  assert.equal(rim.length,8);
  assert.deepEqual(rim[1],[4,-1]);
  assert.deepEqual(rim[7],[-1,4]);
  assert.throws(()=>smoothOutline(square,.5,0),/loop/);
  assert.throws(()=>smoothOutline(square.slice(0,2)),/loop/);
  assert.throws(() => profile([[0,0]], 0), /Sample/);
  const edge = profile([[0,0],[2,0],[4,0,4,4],[4,8,0,8,0,4]], 2);
  assert.deepEqual(edge.corners, [0,1,3,5]);
  assert.deepEqual(edge.points, [[0,0],[2,0],[3.5,1],[4,4],[2,7],[0,4]]);
  const art = { w: 48, h: 128, ax: .5, ay: 1, pad: 0 };
  const cloth = [[-20,0],[-20,-128],[20,-128],[20,0]];
  for (const sx of [-1.5,1.5]) for (const sy of [-1,1]) {
    const fixed = spriteSpace(art, 7, 12, { sx, sy, rot: Math.PI / 2, scale: .7 });
    close(dist(fixed.point([5, -10]), [7 + 7 * sy, 12 + 3.5 * sx]), 0);
    for (const bend of [-.56, .16]) {
      // Bottom pivot. A mark at the top follows the full arc.
      const map = spriteSpace(art, 7, 12, { sx, sy, bend });
      const high = [7 + 128*sy*(1-Math.cos(bend))/bend, 12 - 128*sy*Math.sin(bend)/bend];
      close(dist(high, map.point([0,-128])), 0);
      close(dist(map.point([0,0]), [7,12]), 0);
      const guide = outlinePart('sail', cloth, map).outline;
      assert.ok(guide.length > cloth.length);
      // The edges of the original rectangle stay on its guide,
      // including the slant across the two triangles in each row.
      for (const x of [-20,20]) for (let i=0; i<=111; i++) {
        const p = map.point([x, -128*i/111]);
        assert.ok(guide.some((a, j) => {
          const b = guide[(j+1)%guide.length];
          return Math.abs(dist(a,p)+dist(p,b)-dist(a,b)) < 1e-7;
        }));
      }
    }
  }
}

// One silhouette through a complete fold. No cursor or last frame is
// needed, even for a straight, reversed or end-on forearm.
{
  assert.throws(() => limbKnots([0,0], [1,2], [1,2], 9, 0, 7), /positive/);
  let prev;
  for (let i = -180; i <= 180; i++) {
    const a = i*Math.PI/180;
    const hand = [64+58*Math.cos(a), 58*Math.sin(a)];
    const k = limbKnots([0,0],[64,0],hand,26,29,18);
    const at = ({x,y}) => [x,y];
    assert.ok(dist(at(k[0]), [0,0]) < 1e-6 && dist(at(k.at(-1)), hand) < 1e-6);
    close(k[0].r,26); close(k.at(-1).r,18);
    for (let n = 0; n < k.length; n++) {
      assert.ok(k[n].r>=18 && k[n].r<=29);
      if (n) assert.ok(dist(at(k[n]), at(k[n-1])) < 6);
      if (prev) assert.ok(dist(at(k[n]), at(prev[n])) < 1.02);
    }
    prev=k;
  }
  for (const view of ['side','front']) for (const face of [-1,1]) for (const upper of [0,.57,.75,1,1.6]) {
    const o={view,face,scale:1.26}, p={...POSE.stand,armF:{...POSE.stand.armF,upper,across:true},pointF:1};
    const [x,y] = sq.joints(0,0,p,o).shoulderF;
    const r = sq.reachTip(0,0,x+face*108*o.scale,y,o,p,'F');
    const j = sq.joints(0,0,{...p,reachF:r.pt},o);
    assert.ok(r.ok && dist(j.tipF,[x+face*108*o.scale,y])<1e-6);
    close(armOf(j,'F').upper,64*Math.max(.45, Math.min(1,upper))*o.scale);
    close(armOf(j,'F').fore,58*o.scale);
  }
}

// Sweep the named poses and additional hand-authored angle ranges.
{
  let seed = 9843;
  const random = () => (seed = 48271 * seed % 2147483647) / 2147483647;
  const angles = () => ({ sh: random()*2.88-.67, el: random()*2.65, rot: random()*2.8-1.4, ab: random()*.8 });
  const choices = [...Object.values(POSE), ...Array.from({length:23}, () => ({armN:angles(),armF:angles()}))];
  const actor = Object.assign(Object.create(Squirrel.prototype), { spec: CAST.amber, slim:1, headK:1 });
  for (const side of ['N','F']) for (const a of choices) for (const b of choices) {
    if (a===b) continue;
    const key='arm'+side, tip=side==='N'?'tip':'tipF', pose=actor.gesture(side,a[key],b[key]);
    let before, speed;
    for(let i=0;i<=60;i++){
      const u=i/60, arm=pose(u**3*(10-15*u+6*u*u));
      const j=actor.joints(0,0,{...POSE.stand,[key]:arm},front);
      if (before) {
        const v=[j[tip][0]-before[tip][0], j[tip][1]-before[tip][1]];
        assert.equal(checkArms(j,before,{step:.25}).length,0);
        assert.ok(Math.hypot(...v)<14);
        if(speed)assert.ok(dist(speed,v)<2.6);
        speed=v;
      }
      before=j;
    }
  }
}

// A held pose may itself be a blend. Breathing, an edit or the
// change from a gesture to a target starts on its actual wrist.
{
  const at = (pose) => sq.joints(0, 0, pose, front);
  const tilt = p => ({ ...p, armN: { ...p.armN, sh:p.armN.sh + .067, el:p.armN.el - .12 } });
  const flatten = p => ({ ...p, armN: { ...p.armN, upper:.65, relax:.8, ab:.44 } });
  const pick = [POSE.stand, POSE.tap, POSE.sitType, POSE.cheer];
  for (const x of pick) for (const y of pick) {
    const p = mixPose(x, y, .37), j = at(p);
    close(dist(at(tilt(p)).tip, at(mixPose(tilt(x), tilt(y), .37)).tip), 0);
    close(dist(j.tip, at(mixPose(p, { ...p, armN:{ ...p.armN } }, .24)).tip), 0);
    for (const t of [0, 1]) {
      const ep = mixPose(x, y, t), near = mixPose(x, y, t ? 1 - 1e-8 : 1e-8);
      close(dist(at(flatten(ep)).tip, at(flatten(near)).tip), 0, .0001);
    }
    const goal = { ...POSE.stand, reachN:[164, -208] };
    close(dist(j.tip, at(mixPose(p, goal, 1e-8)).tip), 0, .0001);
    close(dist(j.tip, at(mixPose(goal, p, 1 - 1e-8)).tip), 0, .0001);
  }
  // A fully straight arm has no room for further opening, even
  // while the shoulder follows through and the fingers keep moving.
  const { alive } = await import(path.join(dir, 'kit/squirrel.ts'));
  const extended = { ...POSE.tap, armN:{ ...POSE.tap.armN, el:0 } };
  for (const [a, b] of [[POSE.stand, extended], [extended, POSE.stand]]) {
    let before;
    for (let i = 0; i <= 240; i++) {
      const t = .45 + i/240, pose = alive(poseKeys(t, [[0, a], [1, b]]), t, 77);
      assert.ok(pose.armN.el >= -1e-9);
      const j = at(pose);
      assert.deepEqual(checkArms(j, before), []);
      before = j;
    }
  }
}

// An inward curl to a wide, outward greeting used to turn 24 degrees
// in one frame, double back, then race to catch up with the shoulder.
{
  const a={sh:.392,rot:-.662,el:1.85,ab:.295,slide:[-19,-29]};
  const b={sh:1.61,el:.851,rot:.928,ab:.711,slide:[-4,-14]};
  for (const face of [-1,1]) for (const hand of ['N','F']) {
    const opts={view:'front',face};
    const swing=sq.gesture(hand,a,b);
    assert.equal(swing(0),a);assert.equal(swing(1),b);
    const get=(u:number)=>sq.joints(0,0,{...POSE.stand,['arm'+hand]:swing(u)},opts);
    const middle=get(.433);
    let prev=get(0), vel;
    for(let i=1;i<=54;i++){
      const u=i/54;
      const j=get(u**3*(10-15*u+6*u*u));
      assert.deepEqual(checkArms(j,prev,{step:.165}),[]);
      const k=hand==='N'?'tip':'tipF';
      const v=[j[k][0]-prev[k][0],j[k][1]-prev[k][1]];
      assert.ok(Math.hypot(...v)<11);
      if(vel)assert.ok(dist(vel,v)<2.1);
      prev=j;vel=v;
    }
    assert.deepEqual(get(.433),middle);
  }
  // Hold and reverse seeks. A stationary gesture needs no special case at playback.
  const still=sq.joints(0,0,POSE.stand,front);
  let calls=0;
  const warp=paceGesture(u=>{
    calls++;
    return {...still,tip:[200*Math.pow(u,5),-12]};
  },'N');
  const flat=paceGesture(()=>still);
  const setup=calls;
  close(warp(-1),0);close(warp(2),1);
  for(let i=1;i<=2048;i++){
    close(flat(i/2048),i/2048);
    assert.ok(warp(i/2048)>warp((i-1)/2048));
  }
  assert.equal(calls,setup);
  assert.ok(warp(.5)>.7);

  // Use local seconds for a pickup and a later put-down. Keep
  // both locks and the entire carry on their original clock.
  const clock = paceReaches((t: number) => {
    calls++;
    const u = t <= 3 ? (t - 1) / 2 : 5 - t, d = 225 * Math.pow(u, 5);
    return { ...still, tip: [still.tip[0] + d, still.tip[1]], wristN: [still.wristN[0] + d, still.wristN[1]] };
  }, [[1,3], [4,5]], 'N');
  const baked = calls;
  for (const t of [-1, 1, 3, 3.593, 4, 5, 11]) assert.equal(clock(t), t);
  assert.ok(clock(2) > 2.4 && clock(4.5) < 4.3);
  for (let i = 0; i < 1024; i++) {
    const t = i / 1024;
    assert.ok(clock(1 + 2*t) < clock(1 + 2*(t + 1/1024)));
    close((clock(1 + 2*t) - 1) / 2, 5 - clock(5 - t));
  }
  assert.equal(calls, baked);
  assert.throws(() => paceReaches(() => still, [[1, 3], [2, 5]]), /overlap/);
  assert.throws(() => paceReaches(() => still, [[5, 5]]), /duration/);
}
{
  // A roller, a puppet and the cast can share the same angle check.
  const fold = measureArm([0,0], [20,0], [20,10], [10,10]);
  close(fold.elbow,Math.PI/2); close(fold.wrist,Math.PI/2);
  close(fold.upper,20); close(fold.fore,10); close(fold.palm,10);
  const idle = sq.joints(0,0,POSE.stand,front);
  const arm = (dy:number)=>({...idle,shoulderN:[30,0],elbowN:[20,0],wristN:[10,dy],tip:[0,0]});
  assert.deepEqual(checkArms(arm(.02),arm(-.02)),[]); // through the angle cut
  const broken={...arm(0),tip:[21,0],elbowF:idle.wristF};
  const notes=checkArms(broken,arm(0));
  for(const issue of ['pawN jumped','wristN folded back','armF collapsed'])assert.ok(notes.includes(issue));
  assert.ok(checkArms({...arm(0),wristN:[29,0]}).includes('elbowN fully folded'));
}
const planted = sq.joints(0, 0, POSE.stand, front);
// The front feet pivot on the sole. The reflected toes should touch it.
assert.equal(planted.heelN[1], 0);
assert.equal(planted.heelF[1], 0);
// The far arm rests further back in profile. Its apparent height should
// match the other cuff head-on, and follow the turn at three quarters.
for (const pair of [['wristN','wristF'],['pawN','pawF'],['tip','tipF']]) {
  close(planted[pair[0]][1],planted[pair[1]][1]);
  close(planted[pair[0]][0],-planted[pair[1]][0]);
}
const quarterRest = sq.joints(0,0,{ ...POSE.stand, turn:1 },front);
assert.ok(Math.abs(quarterRest.tip[1]-quarterRest.tipF[1]) < 10);
assert.ok(dist(quarterRest.elbowF,quarterRest.wristF) > dist(quarterRest.elbowN,quarterRest.wristN));
for (let i = 0; i <= 360; i++) {
  const t = i / 360;
  const p = { ...POSE.stand, turn: t, lean: .24 * t, head: .25 * t };
  const j = sq.joints(0, 0, p, front);
  for (const heel of ['heelN', 'heelF']) assert.deepEqual(j[heel], planted[heel]);
  if (i === 360) assert.ok(j.neck[0] - planted.neck[0] > 50);
  for (const distance of [300, 1050]) {
    const { pose } = walkTo(t * 1.5, 0, 1.5, 0, distance);
    const z = sq.joints(0, 0, pose, front);
    for (const leg of ['N', 'F']) {
      const floor = planted['heel' + leg][1];
      assert.ok(Math.abs(z['heel' + leg][1] + pose['step' + leg] - floor) < .01);
    }
  }
}

// A weight shift should leave room for the contact shadow under the
// belly. Project the lower corners of frontShape through the draw transform.
for (const slim of [.86, 1.04, 1.22]) {
  const actor = new Squirrel({ ...CAST.amber, slim: slim / 1.04 });
  for (const lean of [-.3, -.16, 0, .16, .3]) {
    const p = { ...POSE.stand, turn: 1, lean };
    const { root, hipRoll: rot, sy } = actor.solve(p, 'front');
    const floor = actor.joints(0, 0, p, front).heelN[1];
    for (const [x, y] of [[0, 11], [54, 5], [76, 2], [97, -4]] as const) {
      assert.ok(root[1] + x * slim * Math.abs(Math.sin(rot)) + y * sy * Math.cos(rot) <= floor);
    }
  }
}

// Resting hands meet at the chest with daylight between the fingers
// through the turn, even on a smaller character leaning into the shot.
for (const slim of [.86, .96, 1.04, 1.22]) {
  const actor = new Squirrel({ ...CAST.amber, slim: slim / 1.04 });
  for (const lean of [-.32, 0, .32]) for (let i = 0; i <= 60; ++i) {
    const j = actor.joints(0, 0, { ...POSE.stand, lean, turn: i / 60 }, { view: 'front' });
    const gap = j.tip[0] - j.tipF[0];
    assert.ok(gap > 23 && gap < 35, `resting paws at ${slim}/${lean}/${i}: ${gap}`);
    assert.ok(dist(j.pawN, j.pawF) > 37);
    const relaxed = {
      ...POSE.stand, lean, turn: i / 60,
      armN: { ...POSE.stand.armN, relax: 1 }, armF: { ...POSE.stand.armF, relax: 1 },
    };
    const lower = actor.joints(0, 0, relaxed, { view: 'front' });
    assert.deepEqual(j.shoulderN, lower.shoulderN);
    assert.deepEqual(j.shoulderF, lower.shoulderF);
    assert.ok(lower.tip[1] > j.tip[1] + 10 && lower.tipF[1] > j.tipF[1] + 10);
    assert.ok(dist(lower.pawN, lower.pawF) > 36);
    assert.deepEqual(checkArms(lower), []);
  }
}

// On a bank the walking foot rolls around the same toe from
// touchdown to takeoff, even while the heel is already rising.
{
  const actor=new Squirrel(CAST.amber);
  const stance=actor.stance();
  for (const face of [-1,1]) for (const slope of [-.38,0,.24]) {
    const o={face,scale:.84};
    const at=(x:number) => 580 + slope * x;
    let toe;
    for (let i=0;i<=240;i++) {
      const t=i/240 * (65/140), x=140*t*face*o.scale;
      const p=actor.onSlope(walk(t),slope,o);
      const j=actor.joints(x,at(x),p,o);
      const X=j.soleN[0]+face*60*o.scale*Math.cos(p.footN);
      const Y=j.soleN[1]+60*o.scale*Math.sin(p.footN);
      toe ??= X;
      close(X,toe); close(Y,at(toe));
    }
    for (const gait of ['auto','walk']) for (let i=0;i<=480;i++) {
      const {x,pose}=walkTo(i/240,0,2,0,face*840,o.scale,140,gait);
      const p=actor.onSlope(pose,slope,o), j=actor.joints(x,at(x),p,o);
      for (const [index,id] of ['N','F'].entries()) {
        const [dx,dy]=pose['plant'+id]??[0,0];
        if (Math.abs(dy)>1e-6) continue;
        const [u,v]=j['sole'+id];
        close(u,x+face*o.scale*(dx+stance[index]));
        close(v,at(u));
        close(face*Math.tan(p['foot'+id]),slope);
      }
    }
  }
}

// The soles follow one sloping line (including the toe angle). Neither
// a mirrored actor nor a weight shift should put the belly through it.
for (const face of [-1, 1] as const) for (const slope of [-.19, -.07, .13, .19]) {
  const actor = new Squirrel(CAST.coral);
  const o = { view: 'front', scale: 1.34, face };
  const floor = (x: number) => 793 + (x - 670) * slope;
  for (const lean of [-.3, -.14, 0, .14, .3]) {
    const p = { ...POSE.stand, dx: 7, grade: face * slope, lean, turn: 1 };
    const j = actor.joints(670, 793, p, o), r = actor.solve(p, 'front');
    for (const [x,y] of [j.heelN,j.heelF]) close(floor(x), y);
    close(Math.tan(r.legN.footA) * face, slope);
    for (const [x, y] of [[0, 11], [54, 5], [76, 2], [97, -4]] as const) {
      for (const side of [-1, 1]) {
        const a = r.hipRoll, u = x * actor.slim * side, v = y * r.sy;
        const X = r.root[0] + u * Math.cos(a) - v * Math.sin(a);
        const Y = r.root[1] + v * Math.cos(a) + u * Math.sin(a);
        assert.ok(Y <= p.grade * X);
      }
    }
  }
}

// A standing actor can breathe, lean or change their mind without
// sliding a foot. Preserve a thigh or step the scene actually poses.
{
  const { alive } = await import(path.join(dir,'kit/squirrel.ts'));
  const poses = Object.values(POSE).filter(p => p.lift >= 15);
  for (const face of [-1,1]) for (const view of ['side','front']) {
    const draw = {view, face, scale:1.25};
    const ref = sq.joints(650,810,POSE.stand,draw);
    for (const a of poses) for (const b of poses) if (a !== b) {
      for (let i = 0; i <= 48; i++) {
        const t = .39 + i/60, pose = poseKeys(t, [[0,a],[1,b]]);
        for (const p of [pose,alive(pose,t,100)]) {
          const j = sq.joints(650,810,p,draw);
          for (const name of ['soleN','soleF']) close(dist(j[name],ref[name]),0,.001);
        }
      }
    }
  }
  const p = {...POSE.stand,thighN:.35,stepF:7};
  const j = sq.joints(0,0,p);
  assert.ok(j.soleN[0] > sq.stance()[0] + 5);
  close(j.soleF[1],-7);
}

// A transition to a projected stride blends from the actor's own
// sole placement. Never jump to the new contact on its final frame.
{
  const a = POSE.stand;
  const b = { ...a, frontSoles: [[68, -12], [-54, 0]] };
  const c = { ...a, frontSoles: [[67, -1], [-50, -9]] };
  for (const [from, to] of [[a, b], [b, c], [c, a]]) {
    const l = sq.joints(0, 0, from, front), r = sq.joints(0, 0, to, front);
    for (let i = 0; i <= 60; i++) {
      const k = i / 60, q = sq.joints(0, 0, mixPose(from, to, k), front);
      for (const key of ['heelN','heelF']) close(dist(l[key], q[key]), k * dist(l[key], r[key]));
    }
  }
}

// In the front view the forearm changes sides as the elbow opens.
// Every pair of poses, including a raised wrist crossing the lens.
{
  const poses = Object.values(POSE);
  for(let i=0;i<poses.length;i++)for(const goal of poses.slice(i+1)){
    for(const turn of [0,.6,1]){
      let prev;
      for(let n=0;n<=120;n++){
        const pose={...mixPose(poses[i],goal,n/120),turn};
        const j=sq.joints(0,0,pose,front);
        assert.deepEqual(checkArms(j,prev),[],'transition from '+i+' at '+n);
        for(const id of ['N','F']){
          const m=armOf(j,id);
          assert.ok(m.upper>14 && m.fore>14);
        }
        prev=j;
      }
    }
  }
  // In an authored arm the upper and lower bones can each be aimed
  // directly at the viewer, even during a turn about the long axis.
  for(const rot of [-1.45,-.18,.04,.49,1.32])for(const el of [.025,.55,1.5,2.1,2.68]){
    for(const ab of [0,.11,.39]){
      let prev;
      for(let n=0;n<=120;n++){
        const armN={sh:-.6+2.8*n/120,rot,el,ab};
        const j=sq.joints(0,0,{...POSE.stand,armN},front);
        const m=armOf(j);
        assert.ok(m.upper>24 && m.fore>18);
        assert.deepEqual(checkArms(j,prev,{step:.18}),[]);
        prev=j;
      }
    }
  }
}

// The wrist turns outward as the tucked paw uncurls, then comes back
// along the same arc. Sample the curve, including the instant it points up.
for (const face of [-1, 1]) {
  const view = { face, view: 'front' };
  const p = { ...POSE.stand, turn: 1, lean: .12, reachK: 1.3 };
  const target = sq.reachTip(0, 0, 236 * face, -235, view, { ...p, pointN: 1 });
  assert.ok(target.ok);
  let last: number[] | undefined, delta: number[] | undefined;
  for (let i = 0; i <= 120; i++) {
    const t = .5 - .5 * Math.cos(Math.PI * i / 60);
    const q = { ...p, pointN: Math.max(0, 2 * t - 1), reachN: target.pt, reachNw: t };
    const { wristN, elbowN, tip } = sq.joints(0, 0, q, view);
    assert.ok(dist(wristN, elbowN) > 14);
    if (last) {
      const d = [tip[0] - last[0], tip[1] - last[1]];
      if (delta) assert.ok(dist(d, delta) < 1.5);
      delta = d;
    }
    last = tip;
  }
}

// Drive a lighting change through several windows of mixed colours.
// Reopening the original shades still gives the same RGB triplets.
{
  const first = lin('#030ef0');
  for (let i = 0; i < 12000; i++) {
    const key = '#' + ((i * 65537) & 0xffffff).toString(16).padStart(6, '0');
    assert.equal(hex(lin(key)), key);
  }
  assert.deepEqual(lin('#030ef0'), first);
  assert.equal(hex([-.02, 1.6, 0]), '#00ff00');
}

// A custom setting changes both painter and shader colours coherently,
// without editing a shared location or dropping its finishing pass.
{
  const base=rig('dusk');
  const palette={skyLow:base.c.book1,slot:base.c.brainLight,earthOcean:base.c.book2};
  const v=relight('dusk',{palette,angle:90,elevation:0,post:{ca:1.5}});
  assert.notEqual(v.c,base.c);
  assert.notEqual(v.post,base.post);
  assert.equal(v.c.slot,palette.slot);
  assert.deepEqual(v.cl.slot,lin(palette.slot));
  assert.deepEqual(v.accents[0],v.cl.slot);
  assert.deepEqual(v.mat.water,v.cl.earthOcean);
  assert.equal(v.hex.horizon,palette.skyLow);
  assert.deepEqual(v.skyBottom,v.cl.skyLow);
  close(v.L[0],0);close(v.L[1],1);close(v.L3[2],0);
  assert.equal(v.post.ca,1.5);
  assert.equal(v.post.grain,base.post.grain);
  assert.notEqual(rig('dusk').c.slot,v.c.slot);
  assert.equal(rig('dusk'),base);
}

// A setting sun draws an edge on its own side, the indoor counter on
// the opposite side. Move one into the other without a lighting cut.
const gold = rig('golden'), hub = rig('hub');
assert.ok(charLight(gold).dir[0] * gold.L[0] > 0);
assert.ok(charLight(hub).dir[0] * hub.L[0] < 0);
let lastDir = charLight(hub).dir;
for (let i = 1; i <= 240; i++) {
  const dir = charLight(mixRig(hub, gold, i / 240)).dir;
  assert.ok(dist(lastDir, dir) < .15);
  lastDir = dir;
}

// The in-betweens use a reusable drawing instead of either baked torso.
// Losing the rim on it makes the whole flank flash at the end of a turn.
for (const suit of [false, true]) {
  const actor = new Squirrel({ ...CAST.amber, gear: { suit } });
  const chest = suit ? actor.parts.suitFront : actor.parts.front;
  assert.ok(chest.rim > 0);
  const rims: number[] = [], sprites: { w: number; h: number }[] = [], painted = new Map<object, readonly unknown[] | undefined>();
  const stage = {
    redrawRows(rows, res) {
      const result = {};
      for (const [key, [w, h, x, y, paint, rim]] of Object.entries(rows))
        result[key] = this.redraw(w, h, x, y, res, paint, rim);
      return result;
    },
    redraw(w: number, h: number, x: number, y: number, _res: number, _paint: unknown, rim?: number, inputs?: readonly unknown[]) {
      const art = { w, h, ax: x / w, ay: y / h, pad: 6, rim: rim ?? 0 };
      painted.set(art, inputs);
      return art;
    },
    sprite(art: { w: number; h: number }, _x: number, _y: number, o: { sourceRim: number; backRim?: number }) {
      sprites.push(art);
      if (art === actor.parts.ear || art === actor.parts.earCup || art === actor.parts.tail) {
        assert.equal(o.sourceRim, 0, 'a local key traces the rear of the animal');
        if (art === actor.parts.earCup) assert.ok(!o.backRim, 'the sun outlines the inside of the ear');
        else assert.ok((o.backRim ?? 0) > 0, 'sun misses the ears or tail');
      }
      if (art.w === chest.w && art.h === chest.h) rims.push(o.sourceRim);
    },
  };
  // A suit paints each hand for its sleeve. Know that one by how far
  // its finger is out.
  const isPaw = (a: { w: number }, out: 0 | 1) =>
    suit ? a.w === 84 && painted.get(a)?.[1] === out : a === (out ? actor.parts.pawPoint : actor.parts.paw);
  const turns = [0, .004, .5, .996, 1];
  for (const turn of turns)
    actor.draw(stage, 0, 0, { ...POSE.stand, turn }, { view: 'front', light: false, screen: true, flat: 1 });
  assert.deepEqual(rims, turns.map(() => chest.rim));
  // Leave the three-quarter pose very slowly. One overshoot in
  // the last decimal place could swap the entire breast on a
  // single shutter sample, even though both keyframes were fine.
  if (!suit) {
    let previous = 1;
    for (let i = 0; i <= 128; i++) {
      const u = i / 128 / 200;
      const p = { ...POSE.stand, turn: 1 - u * u * (3 - 2 * u) };
      const q = actor.solve(p, 'front').quarter;
      assert.ok(q <= previous && q > .9999, 'chest reversed at ' + p.turn);
      previous = q;
      sprites.length = 0;
      actor.draw(stage, 0, 0, p, { view: 'front', light: false, screen: true, flat: 1 });
      assert.ok(!sprites.includes(actor.parts.front), 'wrong chest at ' + p.turn);
    }
  }

  // A cross-body point passes in front of the resting sleeve,
  // on the way up and as the forearm comes back below the chin.
  for (const face of [-1,1]) for (const w of [.72,.82,.91,1]) {
    const p={...POSE.stand,turn:1,lean:.237,armF:{...POSE.stand.armF,across:true}};
    const o={view:'front',face,light:false,screen:true,flat:1};
    const q=actor.indicate(0,0,face*388,-699,o,p,w,{arm:'F'});
    sprites.length=0;
    actor.draw(stage,0,0,q,o);
    const rest = sprites.findIndex(a => isPaw(a, 0));
    assert.ok(rest>=0 && sprites.findIndex(a => isPaw(a, 1))>rest, 'resting sleeve hid pointing paw');
  }

  // Even a tiny movement revealed the change of pixel grid at close range.
  // Match the size, anchor, padding and rim on both sides of the change.
  // (a paw is painted again from a finger's move of 1/16384 on)
  const rest = actor.parts.paw;
  assert.deepEqual(rest, actor.parts.pawPoint);
  if (!suit) assert.deepEqual(chest, actor.parts.quarter);
  sprites.length = 0;
  actor.draw(stage, 0, 0, { ...POSE.stand, turn: .5, armN: { ...POSE.stand.armN, curl: 1e-4 } },
    { view: 'front', light: false, screen: true, flat: 1 });
  for (const held of [chest, rest, actor.parts.footFront]) {
    const moving = sprites.find(a => a !== held && a.w === held.w && a.h === held.h);
    assert.deepEqual(moving, held);
  }

  if (!suit) {
    // Chest, vest and backpack straps have the same bounds. Check them
    // in drawing order so a matching chest cannot stand in for the gear.
    const dressed = new Squirrel({ ...CAST.amber, gear: { vest: true, backpack: true } });
    const layers = [dressed.parts.front, dressed.parts.vestFront, dressed.parts.straps];
    for (const turn of [0, .09, .9]) {
      sprites.length = 0;
      dressed.draw(stage, 0, 0, { ...POSE.stand, turn }, { view: 'front', light: false, screen: true, flat: 1 });
      const group = sprites.filter(a => a.w === chest.w && a.h === chest.h);
      assert.deepEqual(group, layers);
      group.forEach((a, i) => assert.equal(a === layers[i], turn === 0));
    }
  }

  // A seated knee extends beyond the hip, level with the cushion
  // as the shoulders come forward. The guide moves with that drawing.
  for (const face of [-1, 1]) for (const lean of [-.1, .1, .35, .52]) {
    const p = { ...POSE.sitType, lean }, o = { view: 'back', face, scale: .9, light: false, screen: true, flat: 1 };
    const joint = actor.bounds(24, 830, p, o).find(x => x.name === 'legN')!;
    const lap: number[][] = [];
    const s = { ...stage, sprite: (a, x, y, d) => {
      if (a === actor.parts.lap) lap.push([x, y, d.rot]);
    }};
    actor.draw(s, 24, 830, p, o);
    assert.equal(lap.length, 1);
    const [x, y, theta] = lap[0]!;
    close(Math.sin(theta), 0);
    const edge = joint.outline!;
    close(Math.max(...edge.map(([u]) => (u - x)*face)), (suit ? 188 : 166)*.9*actor.slim);
    close(Math.max(...edge.map(([,v]) => v - y)), 12*.9);
    actor.draw(s, 24, 830, p, { ...o, noLegs: true });
    assert.equal(lap.length, 1);
  }

  // A grip stays in the palm through a turn of the wrist. Even a
  // vanishingly light touch used to switch it to another direction.
  for (const view of ['front', 'side', 'back']) for (const face of [-1, 1]) {
    const x = 302, y = 514, opt = {view, face, screen:true, scale:.86, light:false, flat:1};
    const hold = actor.toolbox, seen:number[][] = [];
    const screen = { ...stage, sprite(art, u, v) { if (art === hold) seen.push([u,v]); } };
    for (const weight of [undefined, 0, 1e-8, .4, 1]) {
      const p = {
        ...POSE.stand, turn:.66,
        armN: { ...POSE.stand.armN, flex:.37 }, armF: { ...POSE.stand.armF, flex:.42 },
        touchN: weight === undefined ? undefined : { angle:.32, weight },
        touchF: weight === undefined ? undefined : { angle:.76, weight },
      };
      const bare = actor.joints(x,y,p,opt);
      const draw = { ...opt, hold };
      const j = actor.joints(x,y,p,draw);
      for (const [grip, paw, wrist] of [['grip','pawN','wristN'],['gripF','pawF','wristF']]) {
        close(dist(j[grip],bare[grip]),0);
        for (const d of [0,1]) close(j[grip][d]-j[wrist][d],.6*(j[paw][d]-j[wrist][d]));
      }
      actor.draw(screen,x,y,p,draw);
      assert.equal(seen.length,1);
      close(dist(seen.pop()!,j.grip),0);
    }
  }
  // The near fingers wrap the handle, including in front view.
  for (const view of ['side', 'front', 'back']) {
    sprites.length = 0;
    const handle = { ...actor.parts.paw };
    actor.draw(stage, 0, 0, POSE.tap, {view, hold: handle, light: false, screen: true, flat: 1});
    assert.ok(sprites.indexOf(handle) >= 0);
    assert.ok(sprites.indexOf(handle) < sprites.findIndex(a => isPaw(a, 1)));
    assert.equal(sprites.filter(a => isPaw(a, 1)).length, 1);
  }
  // Passing a single prop keeps its grip shape. No second copy, no
  // exposed knuckles and no duplicate fingers on either pass.
  for (const view of ['front','side','back']) for (const holdBoth of [false,true]) {
    const hold = {...actor.parts.paw}, o = {view,hold,holdBoth,screen:true,flat:1,light:false};
    const p = {...POSE.stand,turn:.83};
    sprites.length = 0;
    const closeGrip = actor.drawBehind(stage,0,0,p,o,'grip');
    assert.ok(!sprites.includes(hold));
    const start = sprites.length;
    closeGrip();
    const fingers = sprites.slice(start);
    assert.equal(fingers.length,holdBoth ? 2 : 1);
    assert.ok(fingers.every(art => art !== actor.parts.paw && art !== hold && art.w===84 && art.h===48));
    assert.throws(()=>actor.drawBehind(stage,0,0,p,{view},'grip'),/grasp/);
  }
  // A table shared by several characters. The far hand can already
  // be above the chin. Queue each selected hand exactly once.
  for (const view of ['side', 'front', 'back']) for (const from of ['elbow', 'wrist']) {
    for (const arm of [undefined, 'F', 'N']) {
      const pose = { ...POSE.cheer, pointN: 1, turn: .92 };
      const o = { view, light: false, screen: true, flat: 1, alpha: .46 };
      const delayed = [0, 1].filter(out => arm !== (out ? 'F' : 'N'));
      const waiting = () => sprites.flatMap(a => delayed.filter(out => isPaw(a, out)));
      sprites.length = 0;
      const inFront = actor.drawBehind(stage, 0, 0, pose, o, from, arm);
      assert.equal(waiting().length, 0);
      const before = sprites.length;
      inFront();
      assert.deepEqual(waiting(), delayed);
      // The stripe is painted inside the suit sleeve in both passes.
      const layers = (from === 'elbow' ? 2 : 1) * (arm ? 1 : 2);
      assert.equal(sprites.length - before, layers);
    }
  }
}

const a = Object.freeze({ x: 20, y: 30, r: 60, color: '#ff0000', k: 0.25 });
const b = { x: 40, y: 50, r: 80, color: '#0000ff', k: 0.75 };
assert.deepEqual(lightBank(a, b), { x: 35, y: 45, r: 75, color: [0.25, 0, 0.75], k: 1 });
assert.equal(lightBank(a, b, a).k, 1);
assert.equal(lightBank({ ...a, k: 0 }, b).x, b.x);
assert.equal(lightBank({ ...a, k: 0 }, { ...b, k: 0 }).k, 0);
// Shrink the sheets, never the rig. A close-up and a chorus member
// keep the same silhouette, joint coordinates and costume.
for(const gear of [{}, {suit:true,hat:true},{backpack:true,vest:true,glasses:true,cap:true}]){
  const spec={...CAST.amber,gear};
  const lead=new Squirrel(spec), extra=new Squirrel(spec,{height:380});
  assert.deepEqual(lead.joints(32,419,POSE.tap),extra.joints(32,419,POSE.tap));
  assert.ok(extra.atlas.res < lead.atlas.res && extra.atlas.res >= 380/520);
  assert.ok(lead.atlas.w*lead.atlas.h < 1280*(gear.suit||gear.vest?840:640));
}
// An act is led by the eyes, the head and the hips. Its loose parts
// come along behind, and nothing that is already held moves.
{
  const { alive, perform } = await import(path.join(dir, 'kit/squirrel.ts'));
  const { smootherstep } = await import(path.join(dir, 'engine/util.ts'));
  const { drag } = await import(path.join(dir, 'kit/motion.ts'));
  const who = new Squirrel(CAST.amber), at: [number, number] = [0, 0];
  const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const o of [{ view: 'front' as const }, { view: 'front' as const, face: -1 as const }, {}, { view: 'away' as const }]) for (const turn of [0, .5, 1]) {
    if (!o.view && turn) continue;
    const p = { ...POSE.stand, turn }, f = o.face ?? 1, high = [f * 330, -520] as const, low = [f * 260, -60] as const;
    const up = who.watch(...at, ...high, o, p), down = who.watch(...at, ...low, o, p);
    // A second look starts from the pose, never from the first look.
    const again = who.watch(...at, ...low, o, up);
    for (const key of ['yaw', 'nod', 'head'] as const) close(again[key] ?? 0, down[key] ?? 0, 1e-9);
    const half = who.watch(...at, ...low, o, up, .55);
    for (const key of ['yaw', 'nod', 'head'] as const) {
      const [a, b, c] = [up[key] ?? 0, half[key] ?? 0, down[key] ?? 0];
      assert.ok(b >= Math.min(a, c) - 1e-9 && b <= Math.max(a, c) + 1e-9, key + ' swung past the second look');
    }
    // The head goes the way of the eyes. An authored one stays put.
    if (o.view !== 'away') assert.ok(who.joints(...at, down, o).nose[1] > who.joints(...at, up, o).nose[1] + 6);
    // With its own nod only the eyes move, so one keyed from 0 starts without a jump.
    for (const nod of [0, 1e-6, -.1]) {
      const eyes = who.watch(...at, ...high, o, { ...p, nod });
      assert.deepEqual([eyes.yaw, eyes.nod, eyes.head], [undefined, nod, p.head]);
    }
    assert.equal(who.watch(...at, ...high, o, { ...p, yaw: .1 }).yaw, .1);
    // What the pose gives stays through any number of looks, and so does what it is given after one.
    for (const own of [{ nod: 0 }, { yaw: .1, nod: .08 }, { yaw: -.1 }]) {
      const straight = who.watch(...at, ...low, o, { ...p, ...own });
      for (const next of [who.watch(...at, ...high, o, { ...p, ...own }), { ...up, ...own }]) {
        const look = who.watch(...at, ...low, o, next);
        for (const key of ['yaw', 'nod', 'head'] as const) close(look[key] ?? 0, straight[key] ?? 0, 1e-9);
        for (const key of ['yaw', 'nod'] as const) if (key in own) close(look[key]!, (own as typeof p)[key]!, 1e-9);
      }
    }
    // Between a pose that gives its nod and one that doesn't, the head gets free or still bit by bit.
    const plain = { ...POSE.stand, turn };
    for (const [from, to] of [[{ nod: -.1 }, { nod: .1 }], [{}, { nod: 0 }], [{ nod: 0 }, { nod: .1, yaw: -.1 }], [up, { ...plain, nod: 0 }], [up, plain]] as const)
      for (const play of [(k: number) => mixPose({ ...plain, ...from }, { ...plain, ...to }, k), (k: number) => poseKeys(2 * k, [[0, { ...plain, ...from }], [1.2, { ...plain, ...to }]], .45)]) {
        let last: ReturnType<typeof who.watch> | undefined;
        for (let i = 0; i <= 480; i++) {
          const q = who.watch(...at, ...low, o, play(i / 480));
          if (last) for (const key of ['yaw', 'nod', 'head'] as const) assert.ok(Math.abs((q[key] ?? 0) - (last[key] ?? 0)) < .008, key + ' jumped between two poses at ' + i);
          last = q;
        }
      }
  }
  // The hand swings out at one pace. An eased weight eased again left
  // most of the arc to a tenth of a second.
  for (const [view, turn, mark] of [['front', 0, [300, -560]], ['front', 1, [330, -560]], ['side', 0, [330, -520]], ['side', 0, [340, -240]], ['front', 0, [300, -140]]] as const) {
    const o = { view }, base = who.watch(...at, ...mark, o, { ...POSE.stand, turn });
    let last = who.joints(...at, base, o).tip, length = 0, peak = 0;
    for (let i = 1; i <= 150; i++) {
      const tip = who.joints(...at, who.indicate(...at, ...mark, o, base, smootherstep(0, 150, i)), o).tip, d = far(tip, last);
      length += d; peak = Math.max(peak, d); last = tip;
    }
    assert.ok(peak / (length / 150) < 3.2, view + ' gesture snaps: ' + (peak / (length / 150)).toFixed(2));
    // The hips lead and the soles stay. A hand on something stops them.
    const early = who.indicate(...at, ...mark, o, base, .16), full = who.indicate(...at, ...mark, o, base);
    const key = view === 'front' ? 'tilt' : 'lean', moved = (q: typeof base) => (q[key] ?? 0) - (base[key] ?? 0);
    assert.ok(moved(full) > .012 && moved(early) > .15 * moved(full), 'the arm goes off on its own');
    const a = who.joints(...at, base, o), b = who.joints(...at, full, o);
    assert.ok(far(a.soleN, b.soleN) < 1e-9 && far(a.soleF, b.soleF) < 1e-9);
    const held = { ...base, reachF: who.reach(...at, view === 'front' ? -90 : 90, -130, o, 'F', base).pt };
    const still = who.indicate(...at, ...mark, o, held);
    assert.equal(still[key] ?? 0, held[key] ?? 0);
    assert.ok(far(who.joints(...at, still, o).pawF, who.joints(...at, held, o).pawF) < 1e-9);
  }
  // Weight toward a mark at the end of the arm. Two that pull apart cancel.
  {
    const o = { view: 'front' as const }, one = who.sway(...at, [{ at: [250, -190], arm: 'N' }], o, POSE.stand);
    assert.ok(one.tilt! > .02 && one.tilt! <= .13);
    assert.equal(who.sway(...at, [{ at: [80, -180], arm: 'N' }], o, POSE.stand), POSE.stand);
    const s = who.joints(...at, POSE.stand, o), dx = 190, y = -170;
    const both = who.sway(...at, [{ at: [s.shoulderN[0] + dx, y], arm: 'N' }, { at: [s.shoulderF[0] - dx, y], arm: 'F' }], o, POSE.stand);
    assert.ok(Math.abs(both.tilt ?? 0) < .004);
  }
  // Follow-through: nothing on a hold, late on a start, past a stop.
  const lean = (t: number) => .2 * smootherstep(0, .4, t), act = (t: number) => ({ ...POSE.stand, lean: lean(t), reachN: [60, -120] as [number, number] });
  close(drag(9, lean), .2, 1e-12); close(drag(-3, lean), 0, 1e-12);
  assert.ok(drag(.2, lean) < lean(.2) - .04 && Math.max(...Array.from({ length: 90 }, (_, i) => drag(.4 + i / 60, lean))) > .206);
  const acted = perform(act), rest = acted(9);
  for (const key of ['tail', 'ears'] as const) close(rest[key], POSE.stand[key], 1e-12);
  const mid = acted(.24);
  assert.ok(mid.tail > .03 && mid.tailBend! > mid.tail && mid.tailTip! > mid.tail && mid.ears < -.02);
  assert.deepEqual([mid.reachN, mid.lean, mid.armN], [act(.24).reachN, act(.24).lean, act(.24).armN]);
  // It remembers the act. The same frame comes back after a seek, and playing on asks for it once a frame (and once
  // more every seventh, to see that it still says the same).
  {
    let asked = 0;
    const scene = () => perform((t: number) => (asked++, { near: act(t), held: { pose: act(t - .5), prop: 'card' }, light: t })), play = scene();
    for (let i = 0; i <= 120; i++) play(i / 60);
    asked = 0;
    const on = Array.from({ length: 60 }, (_, i) => play((121 + i) / 60));
    assert.equal(asked, 68);
    assert.deepEqual(on[7], scene()(128 / 60));
    const back = play(.75);
    assert.deepEqual([back, back.near, back.held.prop, back.light], [scene()(.75), acted(.75), 'card', .75]);
    close(back.held.pose.tail, acted(.25).tail, 1e-12);
    assert.equal(perform(act, 0)(.24).tail, POSE.stand.tail);
    // A list comes back a list, with each pose in it carried through, and what is no pose comes back as it was.
    const [one, two, , crowd] = perform((t: number) => [act(t), act(t - .5), 'card', { row: [act(t)] }] as const)(.75);
    for (const [a, b] of [[one, .75], [two, .25], [crowd.row[0], .75]] as const) close(a.tail, acted(b).tail, 1e-12);
    const other = { lean: .3, sy: .4 }, spot = new Map([[1, 2]]), rest = perform(() => ({ other, spot, nothing: null }))(1);
    assert.deepEqual([rest.other, rest.spot, rest.nothing], [{ lean: .3, sy: .4 }, spot, null]);
    // An act that reads what something else sets answers in two ways, and is told so. One that doesn't is left in peace.
    const warn = console.warn, said: string[] = [];
    console.warn = (...a) => said.push(a.join(' '));
    try {
      let camera = 0;
      const own = perform((t: number) => { camera = t; return { ...act(t), head: .1 * camera }; });
      for (let i = 0; i < 90; i++) own(i / 60);
      assert.deepEqual(said, []);
      const borrowed = perform((t: number) => ({ ...act(t), head: .1 * camera }));
      for (let i = 0; i < 90; i++) { camera = i / 60; borrowed(i / 60); }
      assert.ok(said.length === 1 && said[0]!.startsWith('[act]'), said.join());
    } finally { console.warn = warn; }
  }
  // poseKeys follows its own keys through. perform replaces that part.
  const keys = (t: number) => poseKeys(t, [[0, POSE.stand], [.8, withPose(POSE.stand, { lean: .2 })]], .5);
  close(perform(keys)(.9).tail, perform(t => { const q = keys(t); return { ...q, tail: q.tail - (q.behind?.[0] ?? 0), behind: undefined }; })(.9).tail, 1e-12);
  assert.equal(alive(POSE.stand, 2, 3, 0), POSE.stand);
}
console.log('Nutlight turn, reach, gait and light checks passed');

if (project) {
  const file = path.join(dir, 'kit/cutout.ts');
  await Bun.write(file, Bun.file(path.join(kit, 'cutout.ts')));
  const { Cutout, DrawingBounds } = await import(file);
  const T = await import(Bun.resolveSync('three', project));
  const globe = path.join(dir,'kit/globe.ts');
  await Bun.write(globe,Bun.file(path.join(kit,'globe.ts')));
  const {surfacePoint,surfaceView} = await import(globe);
  const outPoint=new T.Vector3();
  for(let i=0;i<=128;i++){
    const a=i*.747,u=.75*Math.cos(a),v=.66*Math.sin(2*a);
    const angles=[a,.15+i*.018,.13-a/7];
    const mark=surfacePoint(u,v,...angles);
    const p=surfaceView(mark,...angles,outPoint);
    assert.equal(p,outPoint);
    close(p.x,u); close(p.y,v); close(p.z,Math.sqrt(1-u*u-v*v));
    close(surfaceView(mark,a+2*Math.PI,angles[1],angles[2]).distanceTo(p),0);
  }
  assert.ok(surfaceView(surfacePoint(.12,-.02,0,0),Math.PI,0).z<0);
  // Two different worlds, one moving mark. At every intermediate
  // frame both cameras project the centre and radius identically.
  await Bun.write(path.join(dir,'kit/stage-gl.ts'), "export class QuadPass {}; export const SMOOTH_GLSL = '';");
  await Bun.write(path.join(dir,'kit/camera.ts'), Bun.file(path.join(kit,'camera.ts')));
  const {matchAt, focusAt, matchCam, passBehind, camProject, openK, wipeEdge} = await import(path.join(dir,'kit/camera.ts'));
  const old={x:1077,y:684,r:68}, next={x:660,y:442,r:398};
  const from=focusAt(cam(1050,666,1.61),old), to=focusAt(cam(903,532,1.07),next);
  assert.throws(()=>matchCam(old,to,{depth:Infinity}),/finite/);
  assert.throws(()=>matchAt(0,from,{...to,r:0}),/positive/);
  for (let i=0;i<=480;i++){
    const u=i/480;
    const m=matchAt(u,from,to,{bow:89});
    if (!i || i===480) for(const key of ['x','y','r']) close(m[key],(i?to:from)[key]);
    for(const [world,depth] of [[old,1],[next,.7],[next,1.95]]) {
      const camera=matchCam(world,m,{depth,rot:u-.47,back:.31-u*.48});
      const q=focusAt(camera,world,depth);
      close(q.x,m.x); close(q.y,m.y); close(q.r,m.r);
    }
  }
  // One moving partition hides the whole cut. Even when the cameras
  // disagree on lens, roll and pullback, subjects travel together.
  assert.throws(()=>passBehind({pan:-5}),/pan/);
  assert.throws(()=>passBehind().place(.4,{w:55,h:0}),/positive/);
  for (let j=0;j<24;j++){
    const angle=j*Math.PI/12, c=Math.cos(angle), s=Math.sin(angle);
    const pass=passBehind({angle}), art={w:328,h:1333};
    const pan=.7*(1920*Math.abs(c)+1080*Math.abs(s));
    for(let i=0;i<=120;i++){
      const u=i/120;
      const p=pass.place(u,art);
      const edge=wipeEdge(u,angle,[0,1],p.margin);
      close(p.x,edge.x); close(p.y,edge.y);
      close(Math.abs(Math.cos(p.rot-angle)),1);
      for(const x of [0,1920]) for(const y of [0,1080]){
        assert.ok(Math.abs(s*(x-p.x)-c*(y-p.y)) < art.h*p.scale/2-4);
        if(!i || i===120) assert.ok((i?-1:1)*(c*(x-p.x)+s*(y-p.y)) > art.w*p.scale/2+4);
      }
      for(const side of ['in','out'] as const){
        const base=side==='out'?cam(850,500,1.8,-.36,.51):cam(1081,571,.89,.15,-.24);
        const a=camProject(base,840,734), b=camProject(pass.camera(base,u,side),840,734);
        const d=pan*(openK(u)-(side==='in'?1:0));
        close(b.x-a.x,d*c); close(b.y-a.y,d*s);
      }
    }
  }
  await Bun.write(path.join(dir,'kit/route.ts'), Bun.file(path.join(kit,'route.ts')));
  const contacts = path.join(dir, 'kit/contact.ts');
  await Bun.write(contacts, Bun.file(path.join(kit, 'contact.ts')));
  const guides=path.join(dir,'kit/overlap.ts');
  await Bun.write(guides,Bun.file(path.join(kit,'overlap.ts')));
  const { Solid, offsetEdge, pin, grasp, carry, Attachment, rehearse } = await import(contacts);
  const { overlaps, checkHands, scatter } = await import(guides);
  // A head can clear a shelf while the cap still catches it.
  // At full front the pack is behind the body. It comes into view
  // as the torso turns and rides the lean with it in profile.
  for (const name of ['hat','cap']) {
    const wearer = new Squirrel({ ...CAST.amber, gear:{ [name]:true, backpack:true } });
    const front = wearer.bounds(0,0,POSE.stand,{view:'front'});
    assert.ok(!front.some(q=>q.name==='backpack'));
    for (const view of ['front','side']) for (const turn of [.4,.8,1]) {
      const p = {...POSE.stand,turn,head:.2-turn*.35,lean:.48*(turn-.6)};
      const opts = {view,scale:.89};
      const parts = wearer.bounds(16,42,p,opts);
      const flip = wearer.bounds(16,42,p,{...opts,face:-1});
      for (const id of [name,'backpack']) {
        const edges = set => set.filter(q=>q.name===id).flatMap(q=>q.outline);
        const edge = edges(parts), reflected = edges(flip);
        assert.ok(edge.length>40 && edge.length===reflected.length);
        for (let j=0;j<edge.length;j++) {
          close(edge[j][0]+reflected[j][0],32);
          close(edge[j][1],reflected[j][1]);
        }
      }
      const brim = parts.filter(q=>q.name===name).at(2);
      const paw = {name:'fingerN',a:brim.outline[0],r:.8};
      assert.deepEqual(checkHands([paw,brim]),['fingerN overlaps '+name]);
    }
  }
  // A car spanning a crest clears every point between its axles.
  // On the inside of the bend put a second full-height car next to it.
  {
    const path = Path.through([[-100,40], [0,-18], [135,61], [337,-30], [598,45]]
      .map(([x,y]) => ({x,y})), false, 56);
    const span = 85, height = 24;
    assert.throws(() => path.chassis(55,55),/distinct/);
    for (const side of [-1,1] as const) {
      const coach = (s: number) => {
        const { x,y,rot,width } = path.chassis(s,s+span,{ clearance: 4, height, side });
        const dx = Math.cos(rot), dy = Math.sin(rot);
        const gap = path.slice(s,s+span).map(p => side * ((p.y-y)*dx - (p.x-x)*dy));
        close(Math.min(...gap),4);
        assert.ok(width > 0 && width <= span + .001);
        const corner = (u,v) => [x+dx*u+side*dy*v, y+dy*u-side*dx*v];
        const w = width * .49;
        return outlinePart('coach', [corner(-w,0),corner(w,0),corner(w,height),corner(-w,height)]);
      };
      for (let s=0; s<path.len-2*span; s+=1.43) {
        assert.deepEqual(overlaps([coach(s)],[coach(s+span)]), []);
      }
    }
  }
  // The hook is filled on three sides. A bar fits through its
  // notch and a small stud can be fully inside one of the prongs.
  {
    const loop=[[0,0],[9,0],[9,7],[7,7],[7,4],[5,4],[5,7],[0,7]];
    assert.throws(()=>outlinePart('bad',loop.slice(0,2)),/three/);
    assert.throws(()=>outlinePart('bad',[...loop,[NaN,0]]),/finite/);
    const hook=outlinePart('hook',loop);
    const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const fits=(p,expected)=>{
      const pairs = expected ? [['hook',p.name]] : [];
      assert.deepEqual(overlaps([hook],[p]),pairs);
      assert.deepEqual(overlaps([p],[hook]),pairs.map(([a,b])=>[b,a]));
    };
    fits(outlinePart('copy',[...loop].reverse()),true);
    for(const [x,y,w,h,hit] of [
      [5,4,2,5,false],[5,3.99,1,4,true],[7,7,1,1,false],
      [5,4,2.001,3,true],[1,1,.1,.1,true],[1,0,10,7,true],
      [1,7,10,7,false],[-1,-3,15,15,true]
    ]) {
      fits(outlinePart('stamp',rect(x,y,w,h)),hit);
      assert.deepEqual(new Solid([x,y],[x+w,y+h]).crossings([hook]),hit?['hook']:[]);
    }
    fits({name:'pin',a:[6,5],b:[6,8],r:1},false);
    fits({name:'pin',a:[6,5],b:[6,8],r:1,endRadius:1.02},true);
    fits({name:'stem',a:[6,7],b:[6,4],r:0},false);
    fits({name:'stem',a:[6,7],b:[6,3.9],r:0},true);
    fits({name:'inside',a:[1,1],r:0},true);
    // A moving illustrated hook and its guide share the same pivot.
    const a=new Cutout(520,{size:[9,7],origin:[0,0]}), b=new Cutout(520);
    assert.deepEqual(a.clipped([hook]),[]);
    assert.deepEqual(a.clipped([hook],.001),['hook']);
    const coin=outlinePart('coin',rect(-1,-.5,2,1));
    for(const face of [-1,1]) for(let i=0;i<=64;i++){
      const t=face*i/64;
      const X=new Attachment([5,5],t,.9-t*.06);
      const part=outlinePart('handle',loop,X);
      for (const [cx,hit] of [[6,false],[7.2,true]]) {
        assert.equal(!!overlaps([part],[{name:'pin',a:X.point([cx,5.5]),r:.1}]).length,hit);
      }
      // Tilt through the drawing. The slice at x=7 lies on the
      // edge and the one just across it cuts the right prong.
      b.mesh.rotation.y=face*(.11+2.82*i/64);
      for(const [x,y,hit] of [[6,5,false],[7,6,false],[7.01,6,true],[6,4.499,true]]){
        b.mesh.position.set(x,-y,0);
        const pairs=hit?[['hook','coin']]:[];
        assert.deepEqual(overlaps([hook],[coin],a,b),pairs);
        assert.deepEqual(overlaps([coin],[hook],b,a),pairs.map(([u,v])=>[v,u]));
      }
    }
    b.mesh.rotation.y=Math.PI;
    b.mesh.position.set(6,-5,0);
    assert.deepEqual(overlaps([coin],[hook],b,a),[]);
    b.mesh.position.x+=.01;
    assert.deepEqual(overlaps([coin],[hook],b,a),[['coin','hook']]);
    const pins=scatter(9,9,5,4,2,3,{radius:.2,avoid:[hook]});
    assert.equal(pins.length,9);
    for(const a of pins)fits({name:'dot',a,r:.2},false);
  }
  // A rigid button and a flat paw share one stroke even at a subframe.
  // The normal is deliberately not a unit vector. Slide along the rail
  // on approach, then hold the same material point as it turns.
  for (let i = 0; i <= 480; i++) {
    const t = i / 240, t0 = .9835, rest = .298;
    const h = strike(t, t0, {rest, lock:true});
    const a = t * 1.13, x = Math.sin(a), y = -Math.cos(a);
    const edge = {point:[41+t,97-t], normal:[x*3,y*3]};
    const key = offsetEdge(edge,-9*h.sink);
    const tip = offsetEdge(key, 58*(1-h.press), -14*(1-h.press));
    close((key.point[0]-edge.point[0])*x + (key.point[1]-edge.point[1])*y, -9*h.sink);
    const gap = (tip.point[0]-key.point[0])*x + (tip.point[1]-key.point[1])*y;
    assert.ok(gap >= -1e-9);
    if (t < t0) { assert.ok(gap > 0); close(h.sink, 0); }
    else if (t <= t0+rest) {
      assert.deepEqual(tip,key);
      if (t >= t0+.13) close(h.sink,1);
    }
  }
  assert.throws(()=>offsetEdge({point:[0,0],normal:[0,0]},4),/direction/);
  assert.equal(rehearse(0,10,()=>{}),2401);
  assert.equal(rehearse(.73,.73,t=>close(t,.73)),1);
  assert.throws(()=>rehearse(1,0,()=>{}),/interval/);
  // Both neighbouring 60 Hz frames are clear. Test the crossing, too.
  assert.throws(()=>rehearse(0,.25,t=>Math.abs(t-1/120)<.001?['paw','door']:[]),/0.00833 s: paw, door/);
  assert.throws(()=>rehearse(.72,.73,t=>{if(t===.73)throw Error('end');}),/0.73000 s: end/);
  // The same fault by another amount is one. Two couriers have one each, whatever they are called.
  const faults = (say) => { try { rehearse(0, .1, say); return 0; } catch (e) { return e.message.split('\n').length; } };
  for (const name of ['courier1', 'courier 1', 'Courier 1 (blue)', 'step-1', 'v1.5 bot', '1st crate']) assert.equal(faults((t) => name.replace('1', t < .05 ? '1' : '2') + ' off mark'), 2, name);
  for (const amount of [(t) => t * 90 + .5, (t) => Math.round(t * 90) + ' px', (t) => '[' + [900 + Math.round(90 * t), 40] + ']', (t) => Math.round(400 * t) + '%', (t) => 1e-9 * (t + .1), (t) => Math.round(90 * t)])
    assert.equal(faults((t) => 'grip missed by ' + amount(t)), 1, 'grip missed by ' + amount(.05));
  // Several go wrong at once, one of them all along: each has their own line, exact in its times, under whatever name.
  {
    const who = new Squirrel(CAST.amber), other = new Squirrel(CAST.amber), draw = { view: 'front' }, home = who.joints(0, 0, POSE.stand, draw).gripF;
    const said = (say) => { try { rehearse(0, .3, say); return ['']; } catch (e) { return e.message.replace('Rehearsal at ', '').split(/\n +(?:and at )?/); } };
    for (const names of [['courier1', 'courier2', 'courier3'], ['courier[0]', 'courier[1]', 'courier[2]'], ['lamp 1.5', 'lamp 2.5', 'lamp 3.5']])
      assert.deepEqual(said((t, check) => { names.forEach((key, i) => check(who, POSE.stand, { key, draw, lock: { gripF: t > .049 * i && t < .3 - .051 * i ? [5, 5] : home } })); }),
        [[.00417, .29583], [.05, .24583], [.1, .19583]].map(([a, b], i) => `${a.toFixed(5)} s: ${names[i]} gripF off mark (until ${b.toFixed(5)} s)`));
    // Two of the same name are two all the same. What is wrong with one of them over the very same time is one line.
    const pair = said((t, check) => { check(who, POSE.stand, { draw, lock: { gripF: [5, 5], tip: [9, 9] } }); check(other, POSE.stand, { draw, lock: { gripF: t > .2 ? [5, 5] : undefined } }); });
    assert.deepEqual(pair, ['0.00000 s: amber gripF off mark, tip off mark (until 0.30000 s)', '0.20417 s: amber gripF off mark (until 0.30000 s)']);
    // He goes into a wall bit by bit and out again: that is one fault, with all it was found on.
    const wall = said((t, check) => { check(who, POSE.stand, { at: [-560 + 3200 * t, 0], draw, against: { wall: new Solid([-20, -700], [20, 20]) } }); });
    assert.equal(wall.length, 1); assert.match(wall[0], /amber wall intersects .*(?=.*\bhead\b)(?=.*\bfootN\b)(?=.*\btail\b)/);
    // An error that is thrown ends its sample. The report says that, and whose hand it was.
    const thrown = said((t, check) => { check(who, pin(who, [0, 0], POSE.stand, t > .1 ? [900, -900] : [60, -200], draw), { draw }); check(other, POSE.stand, { draw, lock: { gripF: [5, 5] } }); });
    assert.equal(thrown.length, 3); assert.match(thrown[0], /^0.00000 s: amber gripF off mark \(until 0.10000 s\)/); assert.match(thrown[1], /^0.10417 s: amber tip missed its mark by .* \(until 0.30000 s\)/); assert.match(thrown[2], /an error ends its sample/);
  }
  // A hand can cross a thin moving obstacle in less than 1/240 s.
  // The guide for a finger on the edge stays tangent the whole way.
  const trace = Solid.trace();
  const thin = new Solid([0, -1], [.12, 1]);
  assert.deepEqual(trace(thin, { tip: [-1, 0], pad: [-1, 1], key: [-1, 0] }), []);
  assert.deepEqual(trace(thin, { tip: [1, 0], pad: [1, 1] }), ['tip']);
  assert.deepEqual(trace(thin, { key: [1, 0], pad: [2, 1], right: [.1, 0] }), ['right']);
  const moved = Solid.trace();
  assert.deepEqual(moved(new Solid([2, -1], [2.12, 1]), { tip: [1, 0], pad: [2, 0] }), []);
  assert.deepEqual(moved(thin, { tip: [1, 0], pad: [0, 0] }), ['tip']);
  assert.throws(() => moved(new Solid([0,0,0], [1,1,1]), { tip: [1, 0] }), /plane/);
  assert.throws(() => new Solid([NaN,0], [1,1]), /finite/);
  assert.throws(() => trace(thin, { tip:[0, Infinity] }), /tip.*finite/);
  assert.throws(() => new Solid([0,0,0], [1,1,1]).crossings([]), /drawing plane/);
  assert.throws(() => rehearse(-1e307,1e307,()=>{}), /finite/);
  // A taper from 1 to 7 over 10 has common tangent y=.75x+1.25.
  // Check a moving corner along the whole line, both ways around.
  const taperLine = [{ x: 0, y: 0, r: 1 }, { x: 10, y: 0, r: 7 }];
  const blade = limbBounds(taperLine, 'blade');
  const owner = new Solid([-1, -1], [1, 1]);
  assert.throws(() => new Solid([-1,-1,-1],[1,1,1]).follow(new Attachment([0,0])), /2D solid/);
  for (let i = 0; i <= 56; i++) {
    const x = -.4 + i * .108, y = .75 * x + 1.25;
    const root = [21 * Math.sin(i), 5-i], scale = .2 + i / 31;
    const prop = new Attachment(root, i * .42, scale, [x-1, y+1]);
    const middle = owner.follow(prop).at(.5,.5);
    const p = prop.point([0,0]);
    close(middle.x, p[0]); close(middle.y, p[1]);
    for (const gap of [-.001, 0, .001]) {
      const corner = new Solid([x-.7, y+gap], [x, y+gap+.8]).follow(prop);
      const expected = gap < 0 ? ['blade'] : [];
      assert.deepEqual(corner.crossings(limbBounds(taperLine,'blade',prop)), expected);
      assert.deepEqual(corner.crossings([prop.part('blade',7,[10,0],[0,0],1)]), expected);
      const probe = [{ name:'tip', a:[x, y+gap], r:0 }];
      assert.deepEqual(overlaps(blade, probe), gap < 0 ? [['blade','tip']] : []);
      assert.deepEqual(overlaps(probe, blade), gap < 0 ? [['tip','blade']] : []);
    }
  }
  const hairpin = limbBounds([...taperLine, { x: 10.1, y: .1, r: .1 }, ...taperLine], 'tail');
  assert.deepEqual(new Solid([8,1],[9,2]).crossings(hairpin), ['tail']);
  assert.deepEqual(overlaps(hairpin, blade), [['tail','blade']]);
  assert.deepEqual(overlaps(limbBounds([taperLine[0]!]), [{name:'tip', a:[.99,0], r:0}]), [['limb','tip']]);
  assert.deepEqual(limbBounds([]),[]);
  assert.throws(()=>ovalKnots([1,2],5,0),/positive radii/);
  for (const [rx,ry] of [[108,46],[35,80],[60,60],[7,110]]) {
    const knots=ovalKnots([8,16],rx,ry);
    for(let i=0;i<360;i++) {
      const dx=Math.cos(i*Math.PI/180),dy=Math.sin(i*Math.PI/180);
      const exact=Math.hypot(dx*rx,dy*ry);
      const guide=Math.max(...knots.map(({x,y,r})=>(x-8)*dx+(y-16)*dy+r));
      assert.ok(guide<=exact+1e-6 && guide>exact-1.5);
    }
  }

  const wall = new Solid([4,-3], [7,3]);
  assert.ok(wall.hits([5,0]));
  assert.throws(()=>new Solid([0,1],[1,2,3]),/corners/);
  assert.throws(()=>wall.surface([1,1]),/corner/);
  assert.throws(()=>wall.surface([.9,.1]),/one face/);
  assert.throws(()=>wall.surface([1,-.1]),/from 0 to 1/);
  const top=wall.surface([.5,0]);
  close(top.point[0],5.5); close(top.point[1],-3);
  close(top.normal[0],0); close(top.normal[1],-1);
  assert.ok(!wall.hits([4,1]));
  assert.ok(!wall.hits([0,3],[10,3]));
  close(wall.limit([0,0],[10,0]), .4);
  close(wall.limit([0,0],[10,0],1), .3);
  close(wall.limit([4,0],[0,0]), 1);
  close(wall.limit([4,0],[6,0]), 0);
  close(wall.limit([12,0],[-5,0]), 5/17);
  // A detour is a normal arc-length path. Compare against the
  // original boxes at every height, after rounding each turn.
  {
    const from = [-6, -1], to = [6, 1];
    const shelf = new Solid([-1.2, 1.6, -.85], [1.2, 2, .85]);
    const low = Solid.route(from, to, [shelf], {radius:.38, level:.5});
    assert.equal(low.pts.length, 2);
    assert.ok(shelf.blocks(low, .38, 1.62));
    const tall = Solid.route(from, to, [shelf], {radius:.38, level:.5, rise:1.34});
    assert.ok(tall.len > low.len && tall.pts.length > 24);
    for (let j = 0; j <= 10; j++) assert.ok(!shelf.blocks(tall, .38, .5+.134*j));
    const flats = [new Solid([-1.8,-.5],[1.8,.5]), new Solid([-2,-8],[2,-1])];
    const options = {radius:.41, bend:1.34};
    const path = Solid.route(from, to, flats, options);
    assert.ok(path.pts.some(p=>p.y>1) && path.pts.length > 24);
    assert.deepEqual(path.pts, Solid.route(from, to, flats, options).pts);
    for (const box of flats) assert.ok(!box.blocks(path, options.radius));
    assert.ok(path.pts.length>Solid.route(from,to,flats,{bend:0}).pts.length);
    // Extra room to soften a corner could close this gap and
    // send the walker around the far end of a very long wall.
    const opening = [new Solid([-1,-18],[1,.86]), new Solid([-1,1.7],[1,18])];
    const lane = Solid.route([-8,0],[8,0],opening,{ radius:.3 });
    assert.ok(lane.len < 16.5 && lane.pts.length > 24);
    for (const box of opening) assert.ok(!box.blocks(lane,.3));
    const ring = [
      new Solid([-2,-2],[2,-1]), new Solid([-2,1],[2,2]),
      new Solid([-2,-2],[-1,2]), new Solid([1,-2],[2,2])
    ];
    assert.throws(()=>Solid.route([0,0],to,ring), /No clear route/);
    assert.throws(()=>Solid.route([0,0],to,flats), /start.*obstacle 0/);
    assert.throws(()=>Solid.route(from,[0,.6],flats,options), /end.*obstacle 0/);
    assert.throws(()=>Solid.route(from,to,[shelf,...flats]), /either/);
    assert.throws(()=>Solid.route(from,to,flats,{radius:-1}), /nonnegative/);
    assert.throws(()=>Solid.route(from,from,[]), /distinct/);
    // Turn, tilt, shear and reflect a sign. A slim actor can
    // cross under it, while a cast member carrying a banner detours.
    const group = new T.Group();
    group.scale.set(-1.05,1,1.33);
    const sign = new T.Object3D();
    group.add(sign);
    for (let i=0;i<80;i++) {
      sign.rotation.set(Math.sin(i)*.24, i*.39, Math.cos(i)*.36);
      shelf.follow(sign);
      const banner = Solid.route(from,to,[shelf],{radius:.26,rise:2.17});
      assert.deepEqual(banner.pts[0], { x:-6,y:-1 });
      assert.deepEqual(banner.pts.at(-1), { x:6,y:1 });
      for(let j=0;j<24;j++) assert.ok(!shelf.blocks(banner,.26,j*.093));
    }
  }
  // A frame's displacement can be much larger than the obstacle.
  const stamp=new Solid([-2,-1],[2,1]);
  close(wall.sweep(stamp,[100,0]),.02);
  close(stamp.sweep(wall,[-100,0]),.02);
  close(wall.sweep(stamp,[2,0]),1);
  close(wall.sweep(stamp,[4,8]),1); // the corner skims once
  close(wall.sweep(stamp,[4,7.99]),.5);
  assert.equal(wall.intersects(stamp),false);
  assert.equal(stamp.intersects(new Solid([2,-1],[5,3])),false);
  assert.equal(stamp.intersects(new Solid([1.99999,-1],[5,3])),true);
  assert.throws(()=>stamp.intersects(new Solid([0,0,0],[1,1,1])),/rectangles/);
  const spin=new T.Object3D();
  spin.rotation.z=Math.PI*.25;
  close(wall.sweep(stamp.follow(spin),[4,0]),(4-3/Math.sqrt(2))/4);
  // A nonuniform parent can shear the entire test. The time of
  // first contact in the common parent frame is still the same.
  const local=new Solid([-1,-1,-1],[1,1,1]);
  const drawer=new Solid([-.5,-.5,-.5],[.5,.5,.5]);
  const cabinet=new T.Object3D(),insert=new T.Object3D();
  cabinet.add(insert);
  for(let i=0;i<113;i++){
    const yaw=i*.103;
    cabinet.rotation.set(i*.16,i*.037,i*.53);
    cabinet.position.set(2-i,Math.cos(yaw),0);
    cabinet.scale.set(i%2?1:-1,.23+i*.11,3);
    insert.position.x=-5;
    insert.rotation.y=yaw;
    const travel=new T.Vector3();
    local.follow(cabinet);
    travel.set(12,0,0).applyMatrix3(new T.Matrix3().setFromMatrix4(cabinet.matrixWorld));
    const stop=local.sweep(drawer.follow(insert),travel);
    close(stop,(4-.5*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw))))/12);
    close(drawer.sweep(local,travel.negate()),stop);
    insert.position.x+=stop*12;
    assert.ok(!local.intersects(drawer.follow(insert)));
    insert.position.x+=.0001;
    assert.ok(local.intersects(drawer.follow(insert)));
  }
  // Compare the separating axes with an independent construction.
  // For non-coplanar boxes at least one edge cuts the other body.
  // A face-normal-only test misses the gaps between two skew edges.
  function cuts(a: InstanceType<typeof Solid>, b: InstanceType<typeof Solid>) {
    for(let i=0;i<8;i++)for(const edge of [1,2,4]){
      if(i&edge)continue;
      const j=i|edge;
      if(a.hits(b.at(i&1,(i>>1)&1,i>>2), b.at(j&1,(j>>1)&1,j>>2)))return true;
    }
    return false;
  }
  let strikes=0;
  for(let i=0;i<321;i++){
    cabinet.rotation.set(i*.47,i*.71,i*.773);
    cabinet.scale.set(.36,1.05,.232);
    insert.rotation.set(.61*i,.93*i,.7*i);
    insert.scale.set(2,1.18,1.89);
    const rel=new T.Vector3(Math.cos(i*.727)*2,Math.sin(i*.66),Math.cos(i)*2.83);
    insert.position.copy(rel);
    local.follow(cabinet);
    drawer.follow(insert);
    const together=cuts(local,drawer)||cuts(drawer,local);
    assert.equal(local.intersects(drawer),together);
    assert.equal(drawer.intersects(local),together);
    if(together)continue;
    const step=rel.clone().multiplyScalar(-2).applyMatrix3(new T.Matrix3().setFromMatrix4(cabinet.matrixWorld));
    const stop=local.sweep(drawer,step);
    assert.ok(stop>0&&stop<.5);
    for(const side of [-1,1]){
      insert.position.copy(rel).multiplyScalar(1-2*(stop+side*.00001));
      drawer.follow(insert);
      assert.equal(cuts(drawer,local)||cuts(local,drawer),side===1);
    }
    strikes++;
  }
  assert.ok(strikes>77);
  for(let i=1;i<=89;i++){
    const a=i*Math.PI/180,h=Math.cos(a),v=Math.sin(a);
    const pole={name:'paw',a:[4-h,3+v],r:1};
    assert.deepEqual(wall.crossings([pole]),[]);
    assert.deepEqual(wall.crossings([{...pole,r:1.003}]),['paw']);
    // The nearest point can be in the middle of a moving forearm.
    const arm={name:'arm',a:[4-h-6*v,3+v-6*h],b:[4-h+6*v,3+v+6*h],r:1};
    assert.deepEqual(wall.crossings([arm]),[]);
    assert.deepEqual(wall.crossings([{...arm,r:1.003}]),['arm']);
  }
  assert.deepEqual(wall.crossings([{name:'tip',a:[1,2],b:[4,2],r:0},{name:'arm',a:[3,0],r:1.2}]),['arm']);
  const actor = new Squirrel(CAST.amber);
  // A small plume shares the turn, bend, ground clearance and
  // shadow with the default one. Both broad and fine guides follow.
  const kid = new Squirrel({...CAST.amber,darkTip:true,plume:.82});
  for(const view of ['front','back','side']) for(const face of [-1,1]) {
    const o={view,face,scale:1.3};
    const a={...POSE.stand,tailBend:.17,tailLift:28};
    const b={...a,tailLift:46};
    const middle=mixPose(a,b,.5);
    close(middle.tailLift,37);
    const j=kid.joints(0,0,middle,o), grown=actor.joints(0,0,middle,o);
    const body=kid.bounds(0,0,middle,o), normal=actor.bounds(0,0,middle,o);
    const pl=parts=>parts.find(part=>part.name==='plume');
    close(pl(body).r,.82*pl(normal).r);
    close(dist(j.tailTop,pl(body).a),.82*dist(grown.tailTop,pl(normal).a));
    close(dist(j.nose,grown.nose),0);
    assert.ok(kid.joints(0,0,a,o).tailTop[1]>kid.joints(0,0,b,o).tailTop[1]);
  }
  assert.throws(() => pin(actor,[0,0], POSE.stand, [950,-240]), /missed/);
  // The angle blend in this push crosses the surface before the held
  // frame arrives. Keep the approach, hold and release outside it.
  const { alive } = await import(path.join(dir,'kit/squirrel.ts'));
  const { smootherstep } = await import(path.join(dir,'engine/util.ts'));
  // Time a blink to a lift without catching half a seeded blink on the cut.
  const marks = [.7, 1.6] as const;
  assert.ok(alive(POSE.stand, 0, 91).eye < .95);
  for (const seed of [1, 7, 91]) for (const hz of [30, 60, 240]) {
    for (let i = 0; i <= 2 * hz; i++) {
      const t = i / hz, d = Math.min(...marks.map(at => Math.abs(t - at)));
      const p = alive(POSE.stand, t, seed, 1, marks);
      assert.deepEqual({ ...p, eye: POSE.stand.eye }, alive(POSE.stand, t, seed, 1, []));
      if (d < .015) close(p.eye, .06);
      if (d >= .14) close(p.eye, 1);
      const turn = { ...POSE.stand, blinkIn: 1 - t, blinkAlso: 1.93 - t };
      close(alive(turn, t, seed, 1, marks).eye, 1);
    }
  }
  assert.equal(alive(POSE.stand, .7, 91, 0, marks), POSE.stand);
  // An attachment should follow the cheek even while it is
  // hidden. The old smile travelled past the edge before appearing.
  for (const face of [1, -1]) {
    const o = { face, view: 'away' }, actor = new Squirrel(CAST.amber);
    let last;
    for (let i = 0; i <= 480; i++) {
      const p = { ...POSE.stand, turn: i / 480 };
      const j = actor.joints(0, 0, p, o);
      for (const key of ['mouth', 'nose', 'eye']) {
        const x = face * (j[key][0] - j.neck[0]);
        assert.ok(x >= -1e-6 && x < actor.headK * 120, key + ' left the head');
        if (last) assert.ok(dist(last[key], j[key]) < 2, 'jump in ' + key);
      }
      last = j;
    }
  }
  // A handle a few units beyond the relaxed span used to slip only
  // at the low point of a step. The shoulder takes the last fraction.
  for (const view of ['front', 'away']) for (const face of [-1, 1]) for (const far of [true, false]) {
    const o = { view, face, scale: 1.13 }, origin = [126, 502];
    const pose = { ...POSE.stand, turn: .37 };
    const at = actor.joints(...origin, pose, o);
    const root = far ? 'shoulderF' : 'shoulderN', joint = far ? 'gripF' : 'grip';
    const a = at[root];
    const target = (r: number) => [a[0] + face * (far ? -1 : 1) * .8 * r * o.scale, a[1] + .6 * r * o.scale];
    assert.throws(() => pin(actor, origin, pose, target(138), o, { joint, brace: false }), /missed/);
    // With the hips held, the shoulder alone can't cover this. The
    // weight going over with the reach can, up to a limit of its own.
    assert.throws(() => pin(actor, origin, pose, target(151), o, { joint, sway: false }), /missed/);
    const leant = pin(actor, origin, pose, target(151), o, { joint });
    close(dist(actor.joints(...origin, leant, o)[joint], target(151)), 0);
    assert.ok(Math.abs(leant.dx - pose.dx) + Math.abs((leant.tilt ?? 0) - (pose.tilt ?? 0)) > .01, 'the body stayed behind');
    assert.throws(() => pin(actor, origin, pose, target(230), o, { joint }), /missed/);
    let previous = at;
    for (let i = 0; i <= 240; i++) {
      const mark = target(119 + 20 * Math.sin(Math.PI * i / 240));
      const p = pin(actor, origin, pose, mark, o, { joint, sway: false });
      const j = actor.joints(...origin, p, o), arm = armOf(j, far ? 'F' : 'N');
      close(dist(j[joint], mark), 0);
      close(arm.upper, 64 * o.scale);
      close(arm.fore, 58 * o.scale);
      close(dist(j[far ? 'shoulderN' : 'shoulderF'], at[far ? 'shoulderN' : 'shoulderF']), 0);
      const travel = dist(a, j[root]);
      assert.ok(travel <= 13 * o.scale && dist(previous[root], j[root]) < .31);
      const mid = actor.joints(...origin, mixPose(pose, p, .5), o);
      close(dist(mid[root], a), travel * .5);
      previous = j;
    }
  }
  // A prop can be driven by the position of its tip. The same handle
  // then locates a light and a narrow collider, including when mirrored.
  for (const face of [-1,1]) for (const view of ['side','front']) {
    const scale = 1.27, origin = [517,802], socket = [14,-94];
    const o = {view, face, scale};
    for (let i=0; i<=360; i++) {
      const t=i/60, weight=smootherstep(.27,1.4,t)*(1-smootherstep(4.6,5.72,t));
      const k=smootherstep(1.4,4.6,t), angle=(k-.5)*1.4;
      const at=[517+face*scale*(182+11*k),802+scale*(-177-57*Math.sin(k*Math.PI))];
      const tip=new Attachment(at,angle,.87*scale).point(socket);
      const q=grasp(actor,origin,alive({...POSE.stand,reachK:1.37},t,23),actor.toolbox,tip,o,{socket,angle,scale:.87,weight});
      close(dist(q.prop.pivot,at),0);
      close(dist(q.prop.point(socket),tip),0);
      close(q.opts.holdRot*face,angle);
      close(q.opts.holdAt[0]*face*scale+517,at[0]);
      close(q.opts.holdAt[1]*scale+802,at[1]);
      const part=q.prop.part('handle',5,[0,0],socket);
      close(dist(part.b,tip),0);
      close(part.r,5*.87*scale);
      if(weight===1)close(dist(actor.joints(...origin,q.pose,q.opts).grip,at),0);
    }
  }
  // A shared object passes from one actor to another. One hand is
  // always on a handle. At both ends the wrist keeps its free angle.
  {
    const cast = [new Squirrel(CAST.amber),new Squirrel(CAST.coral)];
    const box = new Solid([-62,-101],[62,35]);
    const n = rehearse(0,3,(t,check)=>{
      const prop = new Attachment([811+21*Math.sin(t-1.5),558-22*Math.sin(t)],.083*Math.cos(t),1.23);
      const take = smootherstep(.31,1.17,t), give = 1-smootherstep(1.61,2.52,t);
      assert.ok(take===1 || give===1);
      box.follow(prop);
      for(const [i,wearer] of cast.entries()){
        const face = i ? -1 : 1, weight = i ? take : give;
        const at = [811-260*1.23*face,722], o={face,scale:1.23};
        const p = alive({...POSE.stand,turn:.52,lean:.064,reachK:1.05},t,2+i);
        const handle=[-104*face,0];
        const q = grasp(wearer,at,p,actor.toolbox,prop,o,{weight,handle,toward:[face,0],via:[-9*face,-20]});
        close(dist(prop.pivot,q.prop.pivot),0);
        close(dist(prop.point(handle),q.grip),0);
        const {joints}=check(wearer,q.pose,{at,draw:q.opts,lock:weight===1?{grip:q.grip}:undefined,against:{box}});
        if(!weight) close(dist(joints.pawN,wearer.joints(...at,p,o).pawN),0);
        const direct=grasp(wearer,at,p,actor.toolbox,q.grip,o,{handle,weight,angle:prop.angle,toward:[face,0],via:[-9*face,-20]});
        close(dist(direct.prop.pivot,prop.pivot),0);
      }
    });
    assert.equal(n,721);
  }
  // A one-handed prop can specify how the fingers lie across its
  // shaft. The direction follows its own axes through the rotation.
  for(const face of [-1,1]) for(const view of ['side','front']){
    const origin=[312,811], o={view,face,scale:1.04};
    for(let i=0;i<=160;i++){
      const angle=face*(i/160-.5)*.74;
      const p={...POSE.stand,reachK:1.36};
      const prop=new Attachment([312+face*171,627],angle,.84);
      const hand=grasp(actor,origin,p,actor.toolbox,prop,o,{toward:[face,0],wristLimit:Math.PI});
      const j=actor.joints(...origin,hand.pose,hand.opts);
      close(dist(j.grip,prop.pivot),0);
      const x=j.grip[0]-j.wristN[0],y=j.grip[1]-j.wristN[1],d=Math.hypot(x,y);
      close(x/d,face*Math.cos(angle)); close(y/d,face*Math.sin(angle));
      const limited=grasp(actor,origin,p,actor.toolbox,prop,o,{toward:[face,0],wristLimit:.86});
      const q=actor.joints(...origin,limited.pose,limited.opts);
      close(dist(q.grip,prop.pivot),0);
      assert.ok(Math.abs(armOf(q,'N').wrist)<=.8601);
    }
    // Rotate the requested grip through a full circle including
    // the two equally close solutions pointing back up the forearm.
    let prior;
    for(let i=0;i<=360;i++){
      const a=i*Math.PI/180;
      const prop=new Attachment([312+face*171,627],a,.84);
      const h=grasp(actor,origin,{...POSE.stand,reachK:1.36},actor.toolbox,prop,o,{toward:[face,0]});
      const j=actor.joints(...origin,h.pose,h.opts);
      assert.deepEqual(checkArms(j,prior,{step:.104}),[],'handle turn '+i);
      close(dist(j.grip,prop.pivot),0);
      assert.ok(Math.abs(armOf(j).wrist)<=1.171);
      prior=j;
    }
  }
  // Bring the palm around to a handle behind the swing. At first
  // the target direction is almost opposite that of the resting paw.
  // Interpolating absolute angles flipped it by up to 150 degrees.
  for (const view of ['front', 'side']) for (const id of ['N', 'F']) {
    const draw = { view }, origin = [280, 532];
    const pose = { ...POSE.stand, turn: .81, reachK: 1.23, reachKF: 1.23 };
    const sign = view === 'front' && id === 'F' ? -1 : 1;
    const [x,y] = actor.joints(...origin, pose, draw)['shoulder' + id];
    const at = [x + sign * 52, y - 22];
    for (const step of [2, 3, 5, 7, 10]) {
      const a = step * Math.PI / 6;
      const joint = id === 'F' ? 'gripF' : 'grip';
      const graspAt = (weight: number) => pin(actor, origin, pose, at, draw, {
        joint, toward: [sign * Math.cos(a), Math.sin(a)], wristLimit: 1.17, weight,
      });
      const end = graspAt(1);
      for (const mix of [true, false]) {
        let last;
        for (let i = 0; i <= 120; i++) {
          const p = mix ? mixPose(pose, end, i / 120) : graspAt(i / 120);
          const j = actor.joints(...origin, p, draw);
          assert.deepEqual(checkArms(j, last, { step: .051, wrist: 1.171 }), []);
          if (i === 120) close(dist(j[joint], at), 0);
          last = j;
        }
      }
    }
  }
  // Swivel a planted elbow past straight on the page. The palm
  // rotates with the forearm. Neither handle can leave its socket.
  for (const face of [-1, 1]) for (const id of ['N', 'F']) {
    const origin = [280, 510], o = { view: 'front', face, scale: .92 };
    const key = 'arm' + id, joint = id === 'F' ? 'gripF' : 'grip';
    const p = { ...POSE.stand, [key]: { ...POSE.stand[key], across: true } };
    const [x, y] = actor.joints(...origin, p, o)['shoulder' + id];
    const sign = id === 'N' ? face : -face;
    const handle = [x + sign * 71, y + 30];
    for (const toward of [undefined, [-sign, .51]]) {
      let first, last;
      for (let i = 0; i <= 120; i++) {
        const pinned = pin(actor, origin, p, handle, o, { joint, toward, swivel: i / 120, wristLimit: 1.18 });
        const j = actor.joints(...origin, pinned, o), m = armOf(j, id);
        if (!i) first = m;
        close(dist(j[joint], handle), 0);
        close(m.wrist, first.wrist);
        assert.ok(m.fore > 20 && m.fore < 58.01 * o.scale);
        assert.ok(m.upper > 20 && m.upper < 64.01 * o.scale);
        assert.deepEqual(checkArms(j, last, { step: .09 }), []);
        if (i === 120) assert.ok(m.elbow * first.elbow < -.12);
        last = j;
      }
    }
  }
  // High grips can put the virtual wrist on opposite sides of
  // the angle cut as the fingers curl. Follow the real handle.
  for (const swivel of [0, .2134]) {
    const o = { view: 'front', scale: .92 }, origin = [216, 380];
    const p = { ...POSE.stand, lean: -.1627, turn: .6228, reachK: 1.5866, armN: { ...POSE.stand.armN, across: true } };
    const [x, y] = actor.joints(...origin, p, o).shoulderN;
    const at = [x + 141.0827 * o.scale, y - 131.4181 * o.scale];
    let prev;
    for (let i = 0; i <= 60; i++) {
      const q = pin(actor, origin, p, at, o, {
        joint: 'grip', toward: [Math.cos(2.4875), Math.sin(2.4875)], wristLimit: 1.18, weight: i / 60, swivel,
      });
      const j = actor.joints(...origin, q, o);
      assert.deepEqual(checkArms(j, prev), []);
      if (i === 60) close(dist(j.grip, at), 0);
      prev = j;
    }
  }
  // From three quarters he goes on round into profile, where the front view is the side view with the names of the two
  // sides changed over. No joint moves far in a small step, and a hand on its mark stays there all the way.
  {
    const who = new Squirrel(CAST.amber), at = [40, -20], o = { view: 'front', scale: .9 }, other = { N: 'F', F: 'N' };
    const names = ['head', 'eye', 'nose', 'neck', 'chest', 'tailTop', 'elbowN', 'elbowF', 'wristN', 'wristF', 'tip', 'tipF', 'shoulderN', 'shoulderF', 'soleN', 'soleF'];
    const box = { ...who.toolbox, w: 60, h: 40, ax: .5, ay: .5 }, load = { ...who.toolbox, w: 110, h: 70, ax: .5, ay: 1 };
    const acts = {
      stand: (p, q) => [p, q], 'folded arms': (p, q) => [{ ...p, foldArms: 1 }, q], look: (p, q, m) => [who.watch(...at, ...m(640, -260), q, p), q], point: (p, q, m) => [who.indicate(...at, ...m(640, -260), q, p), q],
      press: (p, q, m) => [pin(who, at, p, m(175, -190), q), q, 'tip', m(175, -190)], low: (p, q, m) => [pin(who, at, p, m(157, -128), q), q, 'tip', m(157, -128)],
      'the hand nearest us': (p, q, m) => [pin(who, at, p, m(112, -155), q, { joint: 'tipF' }), q, 'tipF', m(112, -155)],
      wall: (p, q, m) => [pin(who, at, p, { point: m(193, -191), normal: [-q.face, 0] }, q), q, 'tip', m(193, -191)],
      grip: (p, q, m) => { const g = grasp(who, at, p, box, m(157, -164), q); return [g.pose, g.opts]; }, carry: (p, q) => { const g = carry(who, at, p, load, q); return [g.pose, g.opts]; },
    };
    for (const face of [1, -1]) for (const [name, act] of Object.entries(acts)) {
      let last;
      for (let i = 0; i <= 900; i++) {
        const turn = i / 450, [pose, q, joint, mark] = act({ ...POSE.stand, turn }, { ...o, face }, (x, y) => [at[0] + face * (x - at[0]), y]), j = who.joints(...at, pose, q);
        if (mark) assert.ok(dist(j[joint], mark) < .5, name + ' left its mark at ' + turn);
        // (the elbow under a load is the quickest, swinging across with it)
        if (last) for (const k of names) assert.ok(dist(j[k], last[k]) < .7, name + ': ' + k + ' jumped ' + dist(j[k], last[k]).toFixed(2) + ' at ' + turn);
        last = j;
      }
    }
    for (const pose of [POSE.stand, POSE.sit]) {
      const a = who.joints(...at, { ...pose, turn: 2 }, o), b = who.joints(...at, { ...pose, turn: 0 }, { ...o, view: 'side' });
      for (const k of ['head', 'eye', 'nose', 'mouth', 'neck', 'chest', 'tailTop']) close(dist(a[k], b[k]), 0, 1e-6);
      for (const k of ['shoulder', 'elbow', 'wrist', 'sole', 'heel']) for (const s of ['N', 'F']) close(dist(a[k + s], b[k + other[s]]), 0, 1e-6);
    }
    // A pose of the side view goes over to the front view with every joint and the face where they were, so a walk can end
    // in a turn to us.
    for (const turn of [0, .3, .62, 1, 1.7]) for (const phase of [0, .15, .4, .62, .9]) for (const yaw of [0, -.2]) {
      const level = { ...walk(phase), turn, yaw, armN: { ...POSE.stand.armN, sh: 1.1, el: .7 } }, side = { ...o, view: 'side' };
      // (on a slope too, whichever of the two comes first)
      for (const slope of [0, .2, -.24]) for (const first of [true, false]) {
        const p = who.onSlope(level, slope, side), q = first ? fromSide(p) : who.onSlope(fromSide(level), slope, o);
        const a = who.joints(...at, q, o), b = who.joints(...at, p, side);
        for (const k of ['head', 'eye', 'nose', 'mouth', 'neck', 'tailTop']) close(dist(a[k], b[k]), 0, 1e-6);
        close(dist(a.chest, b.chest), 0, .15); // (each view's own drawing bends a little differently)
        for (const k of ['shoulder', 'elbow', 'wrist', 'sole', 'heel']) for (const s of ['N', 'F']) close(dist(a[k + s], b[k + other[s]]), 0, 1e-6);
        close(dist(a.tip, b.tipF), 0, 1e-6); close(dist(a.tipF, b.tip), 0, 1e-6);
      }
    }
    // He steps round, one foot after the other, off the marks a walk has left him on too. Before and after there is nothing
    // left of it in the pose. Just before, it says when he will blink, so that alive() leaves out a blink of its own there.
    const planted = { plantN: [0, 0], plantF: [0, 0] };
    for (const [from, to] of [[0, 2], [2, 0], [0, 1], [1, 2]]) for (const marks of [{}, planted, { ...planted, frontSoles: who.stance('front').map((x) => [x, 0]) }]) {
      const p = { ...POSE.stand, ...marks, turn: from }, rest = [p, { ...p, turn: to }].map((v) => who.joints(...at, v, o)), up = [0, 0];
      assert.equal(turnTo(p, .3, 1, to), p);
      const { blinkIn, blinkAlso, ...soon } = turnTo(p, .8, 1, to);
      assert.deepEqual(soon, p); close(blinkIn, .52); assert.equal(blinkAlso, undefined);
      assert.deepEqual(turnTo(p, 2.5, 1, to), { ...p, turn: to });
      assert.deepEqual([turnTo(p, 1, 1, to, 0), turnTo(p, .999, 1, to, 0)], [{ ...p, turn: to }, p]);
      let last = rest[0], turned = from;
      for (let i = 0; i <= 3200; i++) {
        const v = turnTo(p, .8 + i / 2000, 1, to), j = who.joints(...at, v, o);
        assert.ok((v.turn - turned) * Math.sign(to - from) >= 0, 'he turns back on the way');
        turned = v.turn;
        for (const k of names) assert.ok(dist(j[k], last[k]) < .7, 'stepping round: ' + k + ' jumped ' + dist(j[k], last[k]).toFixed(2) + ' at ' + i);
        const high = ['soleN', 'soleF'].map((k) => Math.max(rest[0][k][1], rest[1][k][1]) - j[k][1]);
        assert.ok(Math.min(...high) < 2.5, 'both feet off the ground at ' + i);
        high.forEach((d, n) => { up[n] = Math.max(up[n], d); });
        last = j;
      }
      assert.ok(Math.min(...up) > 4, 'a foot never stepped: ' + up);
    }
    // He goes up on his legs for it only as far as they reach the ground, however tall the pose stands already.
    for (const [name, base] of Object.entries(POSE)) if (base.lift !== undefined) for (const [from, to] of [[0, 2], [2, 0]]) {
      const home = who.joints(...at, { ...base, turn: 2 }, o).soleN[1];
      for (let i = 0; i <= 80; i++) {
        const p = turnTo({ ...base, turn: from }, i / 100, 0, to);
        if (p.turn < 1.9) continue;
        const j = who.joints(...at, p, o), low = Math.max(j.soleN[1], j.soleF[1]);
        assert.ok(home - low < 1, name + ' floats ' + (home - low).toFixed(1) + ' above the ground at ' + i / 100);
      }
    }
  }
  // Whatever else is on its way while he turns or looks, none of it changes at once: a glance or a blink of alive()'s, one
  // pose that gives way to another, a hand that starts for its mark. A long step is halved again and again: a fast move
  // falls to nothing there, a jump stays as long as it was.
  {
    const { alive, express, exprKeys, hop, wavePaw, aimed } = await import(path.join(dir, 'kit/squirrel.ts')), { smootherstep } = await import(path.join(dir, 'engine/util.ts'));
    const who = new Squirrel(CAST.amber), at = [0, 0], front = { view: 'front' }, keys = ['head', 'elbowN', 'elbowF', 'wristN', 'wristF', 'pawN', 'pawF', 'tip', 'tipF', 'soleN', 'soleF'];
    const read = (p, o) => { const j = who.joints(...at, p, o), e = p.expr ?? {}; return [...keys.flatMap((k) => j[k]), 60 * p.eye, 60 * p.ears, 40 * (e.lookX ?? 0), 40 * (e.lookY ?? 0), 40 * (e.converge ?? 0)]; };
    const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    const smooth = (where, play, from = 0, to = 4, least = 2, o = front) => {
      for (let t = from, a = read(play(t), o); t < to; t += 1 / 60) {
        const b = read(play(t + 1 / 60), o);
        if (far(a, b) > least) {
          let lo = t, hi = t + 1 / 60, u = a, v = b;
          for (let i = 0; i < 18 && far(u, v) >= least / 2; i++) { const m = (lo + hi) / 2, w = read(play(m), o); if (far(u, w) > far(w, v)) { hi = m; v = w; } else { lo = m; u = w; } }
          assert.ok(far(u, v) < least / 2, where + ' jumps by ' + far(u, v).toFixed(1) + ' at ' + hi.toFixed(4));
        }
        a = b;
      }
    };
    const come = (t, a, b = a + .4) => smootherstep(a, b, t), hill = (t, a) => come(t, a) * (1 - come(t, a + 1.2));
    for (let seed = 1; seed <= 16; seed++) {
      const a = .7 + .13 * seed, acts = {
        turnTo: (t) => turnTo(POSE.stand, t, a), 'turnTo and back': (t) => turnTo(turnTo(POSE.stand, t, a), t, a + .6, 0), express: (t) => express(POSE.stand, seed % 2 ? 'thinking' : 'worried', hill(t, a)),
        exprKeys: (t) => ({ ...POSE.stand, expr: exprKeys(t, [[0, {}], [a, 'thinking'], [a + 1, 'smile'], [a + 1.7, {}]]) }), poseKeys: (t) => poseKeys(t, [[0, POSE.stand], [a, express(POSE.stand, 'thinking')], [a + 1.1, POSE.lookUp]]),
        watch: (t) => who.watch(...at, 700, -400, front, POSE.stand, hill(t, a)), mixPose: (t) => mixPose(POSE.stand, express(POSE.shrug, 'worried'), hill(t, a)), hop: (t) => turnTo(hop(POSE.stand, t, a, 40), t, a + .3),
      };
      for (const [name, act] of Object.entries(acts)) smooth(name + ' ' + seed, (t) => alive(act(t), t, seed));
    }
    const poses = ['stand', 'point', 'hold', 'cheer', 'lookUp', 'shrug', 'startled'];
    for (const a of poses) for (const b of poses) if (a !== b) for (const [from, to] of [[0, 2], [2, 0]])
      smooth(a + ' becomes ' + b + ' on the way to ' + to, (t) => turnTo({ ...poseKeys(t, [[0, POSE[a]], [1.3, POSE[b]]]), turn: from }, t, .6, to), .5, 1.9);
    // (free angles too, where a paw can come to point the other way on either side of three quarters)
    const { mulberry32 } = await import(path.join(dir, 'engine/util.ts')), dice = mulberry32(11), any = (lo, hi) => lo + (hi - lo) * dice();
    for (let i = 0; i < 60; i++) {
      const [a, b] = [0, 1].map(() => ({ ...POSE.stand, armN: { sh: any(-.8, 2.2), el: any(.1, 2.3) }, armF: { sh: any(-.8, 2.2), el: any(.1, 2.3) } }));
      smooth('free arms ' + i, (t) => turnTo(mixPose(a, b, come(t, .6, 1.5)), t, .6), .5, 1.6);
    }
    // (breathing after the pin moves the shoulder under it a little)
    for (const base of ['stand', 'hold']) for (const [from, to] of [[0, 2], [2, 0]]) for (const [x, y] of [[150, -190], [175, -230], [130, -120], [110, -240]]) for (const start of [.62, .8, .95])
      smooth(base + ', turned to ' + to + ': a hand that starts at ' + start + ' for ' + [x, y], (t) => alive(pin(who, at, turnTo({ ...POSE[base], turn: from }, t, .5, to), [x, y], front, { weight: .98 * come(t, start, start + .35) }), t, 3), .5, 1.6);
    for (const joint of ['tip', 'tipF']) for (const start of [.62, .8, .95])
      smooth(joint + ' goes at ' + start + ' from one mark to another', (t) => pin(who, at, pin(who, at, turnTo(POSE.stand, t, .5), [95, -190], front, { joint }), { point: [100, -140], normal: [-1, 0] }, front, { joint, weight: come(t, start, start + .35) }), .5, 1.6);
    // (more of them, where each of the two arms he is drawn between bends its own way)
    const ahead = [-1, 0], under = [0, -1];
    for (const [joint, base, to, start, a, b] of [
      ['tip', 'point', 2, .6, [95, -190], [170, -210]], ['tip', 'point', 2, .8, { point: [150, -150], normal: under }, { point: [120, -230], normal: ahead }],
      ['tip', 'point', 0, .72, [95, -190], { point: [120, -230], normal: under }], ['tip', 'point', 0, .88, { point: [95, -190], normal: ahead }, [95, -190]],
      ['tipF', 'point', 2, 1.08, [95, -190], { point: [150, -150], normal: ahead }], ['tipF', 'hold', 2, 1.1, [95, -190], [-90, -150]],
    ]) smooth(joint + ' goes from ' + JSON.stringify(a) + ' to ' + JSON.stringify(b), (t) => {
      const p = { ...turnTo({ ...POSE[base], turn: 2 - to }, t, .5, to), pointN: 1, pointF: 1 }, how = { joint, tolerance: 1e9 };
      return pin(who, at, pin(who, at, p, a, front, how), b, front, { ...how, weight: come(t, start, start + .44) });
    }, .5, 1.6);
    // (and marks he passes on his way to them, or away from them, on the side where one arm would go over and the other under)
    const slant = [-Math.sin(.7), -Math.cos(.7)];
    for (const [joint, base, from, to, dur, start, len, point, normal, back] of [
      ['tip', 'point', 0, 2, .6, .14, .59, [86, -147], under], ['tip', 'startled', 2, 0, .92, .65, .45, [79, -213], ahead], ['tip', 'hold', 2, .4, .88, .66, .55, [99, -245], ahead, true],
      ['tipF', 'point', 2, 1, .66, .02, .5, [129, -237], under], ['tipF', 'hold', 2, 0, .63, 0, .38, [86, -241], slant], ['tipF', 'shrug', 2, 0, .95, .08, .36, [114, -255], under, true],
    ]) smooth(joint + ' and ' + point + ' on the way from ' + from + ' to ' + to, (t) => {
      const w = come(t, start, start + len);
      return pin(who, at, turnTo({ ...POSE[base], turn: from }, t, 0, to, dur), { point, normal }, front, { joint, weight: back ? 1 - w : w, tolerance: 1e9 });
    }, -.02, 1.3);
    // (a sign he walks under while he points at it: the other arm takes over with both of them at rest)
    for (const [d, y, share] of [[420, -520, .3], [420, -640, .5], [700, -640, .5], [700, -520, .625]]) smooth('a sign over ' + share + ' of a walk of ' + d, (t) => {
      const { x, pose } = walkTo(t, .1, .1 + d / 230, 0, d);
      return who.indicate(40 + share * d, y, x, 0, front, alive({ ...fromSide(pose), turn: 2 }, t, 3));
    }, .1, .1 + d / 230, .5);
    // A finger that comes to a button or a table as he turns gets there without a jump, and never through it.
    for (const [what, point, normal, start = 0] of [['a button by the shoulder', [135, -255], ahead], ['a button', [175, -190], ahead], ['a table', [180, -100], under], ['a high shelf', [150, -190], under], ['a counter', [120, -130], under, .1]])
      for (const turn of [2, 1]) for (const clearance of [undefined, 12]) for (const seed of [3, 5, 7]) {
        const w = (t) => come(t, start, start + .44), where = what + ' from turn ' + turn + ', ' + seed;
        const press = (t) => pin(who, at, { ...alive(turnTo({ ...POSE.stand, turn }, t, 0, 0), t, seed), pointN: come(w(t), .18, .88) }, { point, normal }, front, { weight: w(t), clearance });
        smooth(where, press, 0, .8);
        for (let t = 0, above = false; t < .8; t += 1 / 120) {
          const { tip } = who.joints(...at, press(t), front), high = (tip[0] - point[0]) * normal[0] + (tip[1] - point[1]) * normal[1];
          above ||= high > 0;
          assert.ok(!above || high > -.5, where + ' goes in by ' + (-high).toFixed(1) + ' at ' + t.toFixed(3));
          if (t > start + .45) close(dist(tip, point), 0, 1e-6);
        }
      }
    // One act on top of another, each on a pose that the one under it is still changing, in whatever order they come and
    // go: what starts, ends or gives way there is as good as nothing at that moment.
    const worry = express(POSE.shrug, 'worried'), quarter = { ...POSE.stand, turn: 1 }, side = { ...POSE.stand, turn: 2 }, near = [95, -190], high = [120, -240], low = { point: [100, -140], normal: ahead };
    const on = (p, mark, weight, joint = 'tip') => pin(who, at, p, mark, front, { joint, weight, tolerance: 1e9 }), point = (p, side, k, y = -300) => who.indicate(...at, 700 * side, y, front, p, k);
    // (a hand on its way to a mark as another mark comes in under it)
    const between = (t, a, p, mark) => on(point(p, 1, come(t, a + .3, a + .9)), mark, hill(t, a));
    const over = { ...POSE.stand, armN: { ...POSE.stand.armN, across: true } };
    const stacks = {
      'a look kept over a turn': (t, a, s) => who.watch(...at, 700, -400, front, turnTo(s % 2 ? POSE.point : POSE.stand, t, a, s % 3)),
      'a turn on the heels of another': (t, a, s) => turnTo(turnTo(s % 2 ? POSE.cheer : worry, t, a, 2), t, a + .06 * s, 2),
      'a turn out of a face that is changing': (t, a, s) => alive(turnTo(mixPose({ ...worry, turn: s % 3 }, s % 2 ? POSE.startled : express(POSE.stand, 'thinking'), come(t, a - .3, a + .8)), t, a, (s + 1) % 3), t, s),
      'a blink kept through another pose': (t, a, s) => alive(mixPose(turnTo(side, t, a, .6), POSE.point, come(t, a - .2, a + .3 + .05 * (s % 9))), t, s),
      'a foot that comes down as he leans in': (t, a, s) => aimed(turnTo(s % 2 ? POSE.lookUp : POSE.point, t, a, 2), come(t, a + .1 + .03 * (s % 4), a + .9)),
      'a mark that comes and goes while the pose changes': (t, a, s) => mixPose(on(s % 2 ? POSE.cheer : POSE.point, near, hill(t, a + .3), s % 3 ? 'tip' : 'tipF'), s % 4 ? POSE.lookUp : quarter, come(t, a, a + 1.9)),
      'something pointed at while the pose changes': (t, a, s) => mixPose(point(POSE.point, 1, hill(t, a + .3), -90 * (s % 6)), s % 2 ? quarter : POSE.shrug, come(t, a, a + 1.9)),
      'pointing at one thing while he points at another': (t, a, s) => point(point(s % 2 ? quarter : side, -1, come(t, a + .5)), -1, hill(t, a), -90 * (s % 6)),
      'the other paw put in its place while he points across': (t, a, s) => point(mixPose(over, { ...over, armF: { ...over.armF, relax: .2 * (s % 3) } }, hill(t, a)), -1, 1, -90 * (s % 6)),
      'breath on a hand between two marks': (t, a, s) => alive(between(t, a, s % 2 ? quarter : POSE.cheer, near), t, s),
      'a foot the scene holds up over a turn': (t, a, s) => { const p = turnTo([side, quarter, POSE.stand][s % 3], t, a, s % 2 ? 0 : 2), up = s % 4 > 1 ? 'stepN' : 'stepF'; return { ...p, [up]: p[up] + 18 }; },
      'a hop as he turns to us': (t, a, s) => turnTo(hop({ ...(s % 2 ? POSE.cheer : POSE.lookUp), turn: 2 }, t, a + .1 * s, 40), t, a, s % 3 ? 1 : 0),
      'a foot that comes down as he breathes': (t, a, s) => alive(aimed({ ...POSE.stand, turn: s % 3, [s % 2 ? 'stepN' : 'stepF']: 22 * hill(t, a) }, 1), t, s),
      'a hop on it': (t, a, s) => hop(between(t, a, s % 2 ? POSE.lookUp : POSE.stand, high), t, a - .1, 50),
      'a wave on it': (t, a, s) => wavePaw(between(t, a, s % 2 ? POSE.shrug : POSE.lookUp, low), t, a - .4, 'N', 1),
      'another pose after it': (t, a, s) => mixPose(between(t, a, s % 2 ? POSE.lookUp : quarter, high), s % 3 ? POSE.shrug : POSE.cheer, come(t, a + .1, a + 1.8)),
      'another pose before it': (t, a, s) => mixPose(s % 2 ? POSE.shrug : POSE.cheer, between(t, a, s % 3 ? POSE.lookUp : quarter, low), come(t, a - .2, a + 1)),
      'a mark on a wave on a mark': (t, a, s) => on(wavePaw(on(s % 2 ? POSE.stand : POSE.lookUp, near, 1 - come(t, a + .3)), t, a - .5, 'N', 1), low, come(t, a, a + .9)),
      'a turn he has made, out of a pose that has not': (t, a, s) => alive(turnTo(mixPose(side, s % 2 ? POSE.stand : quarter, come(t, a + .1 + .05 * s, a + 1.1)), t, a, 2), t, 2 * s + 3),
    };
    for (const [name, act] of Object.entries(stacks)) for (let seed = 1; seed <= 8; seed++) smooth(name + ' ' + seed, (t) => act(t, .6 + .11 * seed, seed), .1, 3.4, 1);
    for (const nod of [-.15, .15]) {
      const [a, b] = [1 - 1e-6, 1].map((turn) => who.joints(...at, { ...POSE.stand, turn, nod }, { view: 'away' }));
      for (const k of ['nose', 'mouth']) assert.ok(dist(a[k], b[k]) < .01, 'from behind, a nod is lost as the head comes to profile');
    }
    // An act that leans him plants his feet where the pose has them: no foot moves as it begins, or as a step begins under
    // it, in either view, on a slope and with a leg swung out.
    for (const [name, base] of Object.entries(POSE)) if (base.lift !== undefined) for (const leg of [{}, { thighN: .9 }, { thighF: .9 }]) for (const how of ['side', 'slope', 1.5, 2]) for (const up of ['stepN', 'stepF']) {
      const pose = (step) => ({ ...base, ...leg, ...(how > 0 && { turn: how }), [up]: step });
      const heels = (p) => { const j = who.joints(...at, how === 'slope' ? who.onSlope(p, .2) : p, how > 0 ? front : {}); return [j.heelN, j.heelF]; };
      for (const [when, p, q] of [['a lean', pose(0), aimed(pose(0), 1e-9)], ['a lean on a raised foot', pose(22), aimed(pose(22), 1e-9)], ['a step under a lean', aimed(pose(0), .8), aimed(pose(1e-9), .8)]]) {
        const [a, b] = [heels(p), heels(q)], moved = Math.max(dist(a[0], b[0]), dist(a[1], b[1]));
        assert.ok(moved < .01, when + ' moves a foot by ' + moved.toFixed(2) + ' at once: ' + [name, how, up, ...Object.keys(leg)].join(' '));
      }
    }
    for (const seed of [38, 44, 53]) smooth('an elbow keyed through straight as he breathes ' + seed, (t) => alive({ ...POSE.tap, armN: { ...POSE.tap.armN, el: .3 - .6 * come(t, .6) } }, t, seed), .5, 1.8, 1, {});
    // A surface keeps a hand out from the moment there is a mark on it, before the hand leaves for it, and lets it go bit by
    // bit as another pose or another mark takes over.
    const wall = { point: [150, -200], normal: ahead }, desk = { point: [130, -150], normal: under }, shelf = { point: [140, -190], normal: under }, profile = {};
    const press = (p, mark, weight, how = {}, o = front) => pin(who, at, p, mark, o, { weight, tolerance: 1e9, ...how }), grip = { joint: 'grip' };
    const presses = {
      'another pose after a press': (t, a, s) => mixPose(press(s % 2 ? POSE.point : POSE.cheer, [wall, desk, shelf][s % 3], 1), s % 4 ? POSE.hold : POSE.shrug, come(t, a, a + .9)),
      'another pose as a press ends': (t, a, s) => mixPose(press(s % 2 ? POSE.point : POSE.shrug, [wall, desk, shelf][s % 3], hill(t, a - .8), s % 5 ? {} : { pad: true }), s % 4 ? POSE.hold : POSE.cheer, come(t, a + .2, a + 1.3)),
      'pointing after a press': (t, a, s) => point(press(s % 2 ? POSE.stand : POSE.tap, s % 3 ? shelf : desk, 1 - come(t, a - .5)), 1, come(t, a + .1 * (s % 4), a + .9)),
      'one press and then another': (t, a, s) => press(press(s % 2 ? POSE.stand : POSE.lookUp, s % 3 ? shelf : wall, hill(t, a - .6)), s % 3 ? wall : desk, come(t, a + .2 * (s % 4), a + 1.2)),
      'another pose after a grip': (t, a, s) => mixPose(press(s % 2 ? POSE.stand : POSE.tap, s % 3 ? wall : shelf, come(t, a), grip), s % 4 ? POSE.point : POSE.cheer, come(t, a + .2, a + 1.3)),
      'pointing after a grip': (t, a, s) => point(press(s % 2 ? POSE.point : POSE.stand, s % 3 ? wall : shelf, 1 - come(t, a - .4), grip), 1, come(t, a, a + .8)),
      'breath on a grip in profile': (t, a, s) => alive(press(s % 2 ? POSE.stand : POSE.tap, s % 3 ? wall : desk, hill(t, a), grip, profile), t, s),
    };
    for (const [name, act] of Object.entries(presses)) for (let seed = 1; seed <= 8; seed++) smooth(name + ' ' + seed, (t) => act(t, .6 + .11 * seed, seed), .1, 3.4, 1, name.endsWith('profile') ? profile : front);
    // (in profile the arm bends to where it is kept out. Neither half of it gets shorter)
    for (const base of ['stand', 'tap', 'hold']) for (const point of [[90, -130], [120, -220], [170, -200]]) for (const normal of [ahead, under, slant]) for (let i = 0; i <= 10; i++) {
      const j = who.joints(...at, press(POSE[base], { point, normal }, i / 10, grip, profile), profile), upper = dist(j.shoulderN, j.elbowN), fore = dist(j.elbowN, j.wristN);
      assert.ok(upper > 63.9 && fore > 57.9, base + ': an arm of ' + upper.toFixed(1) + ' and ' + fore.toFixed(1) + ' by ' + point + ', ' + normal);
    }
  }
  // The other hand's first move is a small one: the body, the pointing arm and the resting one all pass from one to the
  // other bit by bit, whichever hand comes first. The hand that has arrived stays on its mark.
  {
    const who = new Squirrel(CAST.amber), at = [0, 0], front = { view: 'front' };
    const names = ['head', 'elbowN', 'elbowF', 'wristN', 'wristF', 'tip', 'tipF', 'shoulderN', 'shoulderF'];
    const smooth = (label, act, limit = 1) => {
      let last;
      for (let i = 0; i <= 1200; i++) {
        const j = who.joints(...at, ...act(i / 1200));
        if (last) for (const name of names) assert.ok(dist(j[name], last[name]) < limit, label + ': ' + name + ' jumped ' + dist(j[name], last[name]).toFixed(1) + ' at ' + i / 1200);
        last = j;
      }
    };
    const near = [90, -130], out = [-220, -220];
    smooth('near, then far', (w) => [pin(who, at, pin(who, at, POSE.stand, near, front, { weight: w }), out, front, { joint: 'tipF' }), front]);
    smooth('far, then near', (w) => [pin(who, at, pin(who, at, POSE.stand, out, front, { joint: 'tipF' }), near, front, { weight: w }), front]);
    const box = { ...who.toolbox, w: 60, h: 40, ax: .5, ay: .5 };
    smooth('a hold beside a touch', (w) => [grasp(who, at, pin(who, at, POSE.stand, [-90, -130], front, { joint: 'tipF', weight: w }), box, [170, -150], front).pose, front]);
    for (const view of ['front', 'side', 'away'])
      for (const [x, joint] of [[600, 'tip'], [600, 'tipF'], [-600, 'tip'], [-600, 'tipF']])
        for (const how of [{}, { normal: [0, -1] }, { normal: [0, -1], pad: true }]) {
          const mark = view === 'side' ? [130, -150] : [joint === 'tip' ? 90 : -90, -130];
          smooth(view + ' points to ' + x + ' as ' + joint + ' leaves', (w) => [who.indicate(...at, x, -260, { view }, pin(who, at, POSE.stand, mark, { view }, { joint, weight: w, ...how })), { view }], 2.4);
        }
    const both = pin(who, at, pin(who, at, POSE.stand, near, front), [-130, -170], front, { joint: 'tipF' }), j = who.joints(...at, both, front);
    close(dist(j.tip, near), 0, 1e-6); close(dist(j.tipF, [-130, -170]), 0, 1e-6);
    // The same hand goes from one mark to the next, point at it and then press it: never by way of its rest, in any
    // order, with the one before still held or on its way out. A real jump stays one however finely its step is cut.
    for (const view of ['front', 'side', 'away', 'back']) {
      const o = { view }, end = view === 'front' || view === 'away', as = (act) => (p, weight, q) => [act(p, weight, q), q];
      const hold = (act) => (p, weight, q) => { const { pose, opts } = act(p, weight, q); return [pose, opts]; };
      const press = end ? [90, -130] : [130, -130], shelf = end ? [190, -200] : [170, -200], big = { ...who.toolbox, w: 150, h: 90, ax: .5, ay: 1 };
      const calls = {
        press: as((p, weight, q) => pin(who, at, p, press, q, { weight })),
        shelf: as((p, weight, q) => pin(who, at, p, shelf, q, { weight })),
        point: as((p, weight, q) => who.indicate(...at, 600, -260, q, p, weight)),
        wave: as((p, weight) => wavePaw(p, 1.62 * weight, 0)),
        hold: hold((p, weight, q) => grasp(who, at, p, box, end ? [120, -150] : [140, -150], q, { weight })),
        lift: hold((p, weight, q) => carry(who, at, p, big, q, { weight, rest: { at: [end ? 0 : 150, -90], k: 1 - weight } })),
        ...(view === 'back' ? {} : {
          palm: as((p, weight, q) => pin(who, at, p, { point: end ? [80, -110] : [120, -110], normal: [0, -1] }, q, { weight, pad: true })),
          wall: as((p, weight, q) => pin(who, at, p, { point: end ? [170, -190] : [175, -190], normal: [-1, 0] }, q, { weight })),
        }),
      };
      const ways = { 'as the first leaves': (w) => [1 - w, w], 'over the first': (w) => [1, w], 'under the second': (w) => [w, 1] };
      for (const [a, first] of Object.entries(calls)) for (const [b, second] of Object.entries(calls)) if (a !== b) for (const [how, way] of Object.entries(ways)) {
        const play = (w) => { const [u, v] = way(w), [p, q] = first(POSE.stand, u, o); return who.joints(...at, ...second(p, v, q)); };
        let last = play(0);
        for (let i = 1; i <= 60; i++) {
          const now = play(i / 60), far = names.filter(name => dist(now[name], last[name]) > 9), most = {};
          for (let s = 1, from = last; far.length && s <= 24; s++) { const to = play((i - 1 + s / 24) / 60); for (const name of far) most[name] = Math.max(most[name] ?? 0, dist(to[name], from[name])); from = to; }
          for (const name of far) assert.ok(most[name] < .5 * dist(now[name], last[name]), view + ', ' + a + ' then ' + b + ' ' + how + ': ' + name + ' jumped ' + most[name].toFixed(0) + ' at ' + i / 60);
          last = now;
        }
        // While the first is held the finger goes straight across to the next: a slight arc, no dip toward the chest.
        if (how === 'over the first' && ['press', 'shelf', 'point'].includes(a) && ['press', 'shelf'].includes(b)) {
          const from = play(0).tip, to = play(1).tip, long = dist(from, to);
          for (let i = 1; i < 20; i++) {
            const at = play(i / 20).tip, off = Math.abs((to[0] - from[0]) * (at[1] - from[1]) - (to[1] - from[1]) * (at[0] - from[0])) / long;
            assert.ok(off < .25 * long + 8, view + ', ' + a + ' then ' + b + ': the finger strays ' + off.toFixed(0) + ' of ' + long.toFixed(0));
          }
        }
        if (b === 'press' || b === 'shelf') close(dist(play(how === 'under the second' ? .5 : 1).tip, b === 'press' ? press : shelf), 0, 1e-6);
      }
      // A hand typing on its keys keeps patting while it still comes from somewhere else.
      const desk = (w) => typing(pin(who, at, who.indicate(...at, 600, -300, o, POSE.stand, 1 - w), press, o, { weight: w }), 1.1, 1, 3), lift = who.joints(...at, desk(1), o).tip[1] - press[1];
      assert.ok(Math.abs(lift) > 1 && dist(who.joints(...at, desk(.9999), o).tip, who.joints(...at, desk(1), o).tip) < .2, view + ' typing starts with a jerk');
    }
  }
  // On the way to a mark in reach a hand never fails, and none of it comes at once. The longest stretches are halved
  // again and again: a fast move falls to nothing there, a jump stays as long as it was.
  {
    const who = new Squirrel(CAST.amber), at = [0, 0], flat = (x, y, normal = [0, -1]) => ({ point: [x, y], normal });
    const seen = ([p, o]) => {
      const { joints: j, parts } = who.guides(...at, p, o), hand = (id) => parts.filter(({ name }) => name === 'finger' + id || name === 'tip' + id).flatMap(({ outline }) => outline);
      return { bones: [j.elbowN, j.wristN, j.elbowF, j.wristF, j.head], hands: [hand('N'), hand('F')] };
    };
    // (a palm that turns over is traced from its other side, so its nearest points count)
    const apart = (a, b) => Math.max(...a.bones.map((p, i) => dist(p, b.bones[i])), ...a.hands.flatMap((h, i) => h.map((p) => Math.min(...b.hands[i].map((q) => dist(p, q))))));
    const leap = (play) => {
      const n = 40, all = Array.from({ length: n + 1 }, (_, i) => play(i / n)), long = all.slice(1).map((v, i) => [apart(all[i], v), i]).sort((a, b) => b[0] - a[0]);
      let most = 0, when = 0;
      for (const i of [long[0][1], long[1][1], long[2][1], 0, n - 1]) {
        let a = i / n, b = (i + 1) / n, u = all[i], v = all[i + 1];
        for (let s = 0; s < 24; s++) { const m = (a + b) / 2, w = play(m); if (apart(u, w) > apart(w, v)) { b = m; v = w; } else { a = m; u = w; } }
        if (apart(u, v) > most) { most = apart(u, v); when = b; }
      }
      return [most, when];
    };
    const touch = (mark, how) => (p, weight, o) => [pin(who, at, p, mark, o, { ...how, weight }), o], ways = [];
    // A grip beside a surface, turned about its handle.
    for (const view of ['front', 'away']) for (const face of [1, -1]) {
      for (const [x, y] of [[31, -158], [62, -140]]) for (const swivel of [.31, .6, .923]) ways.push([`${view}, a grip at ${x * face} turned ${swivel}`, { view, face }, touch(flat(x * face, y), { joint: 'grip', swivel })]);
      ways.push([`${view}, a grip on a side`, { view, face }, touch(flat(43 * face, -158, [-face, 0]), { joint: 'grip', sway: false })]);
    }
    // Over the lip of a table in profile, by the way the guide gives.
    for (const face of [1, -1]) for (const x of [104, 118, 131]) for (const y of [-104, -126]) for (const pad of [undefined, true])
      ways.push([`over a lip at ${x * face}, ${y}${pad ? ', flat' : ''}`, { view: 'side', face }, touch(flat(x * face, y), { pad, via: { clear: [-90 * face, -65], over: [20 * face, -60] } })]);
    // The far hand turns over between what it did and what it does next.
    const lid = { ...who.toolbox, w: 160, h: 90, ax: .5, ay: .5 }, cross = { ...POSE.stand, armF: { ...POSE.stand.armF, across: true } };
    const does = {
      point: touch([-95, -175], { joint: 'tipF' }), press: touch(flat(-80, -150), { joint: 'tipF', pad: true }), grip: touch([-75, -150], { joint: 'gripF' }),
      hold: (p, weight, o) => { const { pose, opts } = grasp(who, at, p, lid, [80, -140], o, { handle: [80, 20], other: [-80, 20], weight }); return [pose, opts]; },
    };
    for (const [a, first] of Object.entries(does)) for (const [b, next] of Object.entries(does)) if (a !== b) ways.push([a + ' then ' + b, { view: 'front' }, (p, w, o) => { const [q, r] = first(p, 1, o); return next(q, w, r); }]);
    ways.push(['rest then hold', { view: 'front' }, (p, w, o) => (w ? does.hold(p, w, o) : [p, o])], ['rest then across', { view: 'front' }, (p, w, o) => [mixPose(p, cross, w), o]],
      ['a mix into a half closed grip', { view: 'front' }, (p, w, o) => [mixPose(p, pin(who, at, p, flat(55, -150), o, { joint: 'grip', swivel: .4, weight: .6 }), w), o]]);
    for (const [name, o, act] of ways) {
      const [by, when] = leap((w) => seen(act(POSE.stand, w, o)));
      assert.ok(by < .5, `${name}: a hand jumps ${by.toFixed(1)} at ${when.toFixed(4)}`);
    }
    // Turned or not, an arm brings its hand the same way, and no nearer to a surface than it was told to.
    for (const view of ['front', 'away']) for (const face of [1, -1]) for (const far of [false, true]) for (const [x, y, nx, ny] of [[125, -280, -1, 0], [88, -205, -.28, -.96], [62, -140, 0, -1]])
      for (const clearance of [undefined, 4]) for (const weight of [.3, .5, .6, .7, .8, .9, .97]) {
        const side = far ? -face : face, o = { view, face }, mark = flat(x * side, y, [nx * side, ny]), joint = far ? 'gripF' : 'grip', where = `${view} ${face} ${joint} at ${x}, ${y}, ${weight} of the way`;
        const [plain, ...turned] = [0, .31, .6, 1].map((swivel) => who.joints(...at, pin(who, at, POSE.lookUp, mark, o, { joint, swivel, weight, clearance }), o)[joint]);
        assert.ok((plain[0] - mark.point[0]) * nx * side + (plain[1] - y) * ny > (1 - weight) * (clearance ?? 35) - 1e-6, 'too near the surface, ' + where);
        for (const q of turned) assert.ok(dist(q, plain) < 1e-6, 'the turn moved the hand ' + dist(q, plain).toFixed(2) + ', ' + where);
      }
  }
  // A load in both arms from one call: any size, any view, still, on a walk and at a run. Both paws stay
  // on it, the load never jumps and never covers the face. At rest it lies exactly where the scene put it.
  for (const [view, turn] of [['side', 0], ['side', 1.2], ['front', 0], ['front', 1], ['away', .4], ['back', 0], ['back', 1]] as const)
    for (const [w, h] of [[170, 148], [150, 66], [120, 210], [300, 60], [44, 48]])
      for (const [face, scale, last] of [[1, 1.3, 3.1], [-1, .6, 1.6]]) {
        const box = { ...actor.toolbox, w, h, ax: .5, ay: 1 }, o = { view, face, scale };
        let before: number[] | undefined, step: number[] | undefined;
        for (let i = 0; i <= 240; i++) {
          const t = i / 60, go = walkTo(t, .3, last, 400, 400 + face * 700 * scale, scale), at = [go.x, 800];
          const p = alive({ ...go.pose, turn }, t, 5), { pose, opts, prop, grip, gripF } = carry(actor, at, p, box, o), where = w + '×' + h + ' ' + view + ' at ' + t;
          const j = actor.joints(...at, pose, opts);
          assert.ok(dist(j.grip, grip) + dist(j.gripF, gripF) < 1e-6, 'a paw off the load ' + where);
          if (view !== 'back') assert.ok(actor.faceGap(...at, pose, prop.edge([0, -h]), opts) > 3.5 * scale, 'the load in the face ' + where);
          const s = actor.joints(...at, p, o), now = [0, 1].map(n => (prop.pivot[n] - (s.shoulderN[n] + s.shoulderF[n]) / 2) / scale), d = before && [now[0] - before[0], now[1] - before[1]];
          // (in profile the chin rides on it, so it moves as evenly as the head does)
          if (d && step) assert.ok(Math.hypot(d[0] - step[0], d[1] - step[1]) < (view === 'side' ? 2.2 : 1.2), 'the load twitched in the arms, ' + where);
          before = now; step = d;
        }
        for (const base of [POSE.stand, POSE.sit, POSE.lookUp]) for (const angle of [-.3, -.15, .15, .3]) {
          const { pose, opts, prop, grip, gripF } = carry(actor, [400, 800], { ...base, turn }, box, o, { angle }), j = actor.joints(400, 800, pose, opts), where = w + '×' + h + ' ' + view + ' tilted ' + angle;
          assert.ok(dist(j.grip, grip) + dist(j.gripF, gripF) < 1e-6, 'a paw off the load ' + where);
          if (view === 'back') continue;
          // (with the chin up in profile, the line of a tipped edge goes on behind the load and through the throat)
          if (base !== POSE.lookUp || view !== 'side') assert.ok(actor.faceGap(400, 800, pose, prop.edge([0, -h]), opts) > 3.5 * scale, 'the load in the face ' + where);
          assert.ok(!new Solid([-w / 2, -h], [w / 2, 0]).follow(prop).crossings(actor.bounds(400, 800, pose, opts)).includes('head'), 'the load in the head ' + where);
        }
        const rest = [400 + face * 90 * scale, 800 - Math.max(0, Math.min(135, 210 - h)) * scale], still = { ...POSE.stand, turn };
        for (const weight of view === 'side' ? [0, .5, 1] : [0]) {
          const down = carry(actor, [400, 800], still, box, o, { weight, rest: { at: rest, k: 1 } });
          close(dist(down.prop.pivot, rest), 0);
        }
      }
  // Level or tipped, big or small, it goes round into profile in both paws. One shoulder is nearly over it on the way.
  for (const base of [POSE.stand, POSE.lookUp, POSE.sit]) for (const [w, h, angle] of [[170, 124, .15], [220, 124, .2], [220, 124, -.2], [260, 90, .3], [110, 70, 0], [60, 66, 0]])
    for (const face of [1, -1]) for (let i = 0; i <= 80; i++) {
      const o = { view: 'front', face, scale: 1.2 } as const, { pose, opts, grip, gripF } = carry(actor, [400, 800], { ...base, turn: 1 + i / 80 }, { ...actor.toolbox, w, h, ax: .5, ay: .5 }, o, { angle }), j = actor.joints(400, 800, pose, opts);
      assert.ok(dist(j.grip, grip) + dist(j.gripF, gripF) < 1e-6, `a paw off a ${w}×${h} load tilted ${angle}, turned ${1 + i / 80}`);
    }
  // A hand on a mark he gets to at three quarters and in profile stays on it all the way between: a grip, a palm, a finger,
  // curled or straight, on a wall, a desk or nothing. For one he can't get to he has his arm out, no longer than it is.
  {
    const { mulberry32 } = await import(path.join(dir, 'engine/util.ts')), dice = mulberry32(5), any = (lo, hi) => lo + (hi - lo) * dice(), at = [900, 1000];
    let kept = 0;
    for (let i = 0; i < 720; i++) {
      const kind = ['grip', 'free', 'wall', 'desk', 'slant', 'palm'][i % 6], arm = dice() < .5 ? 'F' : 'N', joint = (kind === 'grip' ? 'grip' : 'tip') + (arm === 'F' ? 'F' : ''), slant = any(.2, 1.3), scale = any(1, 2), face = i % 5 < 3 ? 1 : -1, o = { view: 'front', face, scale };
      const base = { ...[POSE.stand, POSE.lookUp, POSE.hold, POSE.point, POSE.sit][i % 5], ...(kind !== 'grip' && kind !== 'palm' && dice() < .4 && { ['point' + arm]: 1 }) };
      const mark = [at[0] + face * scale * any(20, 200), at[1] - scale * any(80, 270)], normal = { wall: [-face, 0], desk: [0, -1], palm: [0, -1], slant: [-face * Math.sin(slant), -Math.cos(slant)] }[kind];
      const off = (turn) => { try { return dist(actor.joints(...at, pin(actor, at, { ...base, turn }, normal ? { point: mark, normal } : mark, o, { joint, pad: kind === 'palm' }), o)[joint], mark); } catch { return 9; } };
      if (off(1) + off(2) > 1e-6) continue;
      kept++;
      for (const turn of [1.1, 1.25, 1.4, 1.5, 1.65, 1.75, 1.9]) assert.ok(off(turn) < 1e-6, `${joint} off its mark ${i} (${kind}), turned ${turn}`);
    }
    assert.ok(kept > 300);
    const out = (turn) => actor.joints(0, 0, { ...POSE.stand, turn, reachN: [420, -230] }, { view: 'front' });
    for (let i = 0; i <= 40; i++) { const j = out(1 + i / 40); assert.ok(dist(j.shoulderN, j.wristN) < 122, 'an arm stretched ' + dist(j.shoulderN, j.wristN)); }
    for (const [a, b] of [[1, 1 + 1e-6], [2 - 1e-6, 2]]) assert.ok(dist(out(a).pawN, out(b).pawN) < .01);
  }
  {
    const said: string[] = [], warn = console.warn;
    console.warn = (...a) => said.push(a.join(' '));
    try {
      // A load leaves its place and comes back to it from where it is, with no step however finely it is looked at. A
      // jump keeps its size when the time between two frames is cut in eight.
      const parts = ['head', 'elbowN', 'elbowF', 'wristN', 'wristF', 'shoulderN', 'shoulderF'];
      const coral = new Squirrel(CAST.coral);
      const lifts = [['front', 60, 66, 80, 130, 0, POSE.stand, actor], ['side', 170, 124, 130, 90, .15, POSE.lookUp, actor], ['side', 170, 124, 130, 90, .3, POSE.lookUp, coral]] as any[];
      // The guide's places: the top of the drawing at 200, or 230 end-on, on nothing higher than 135, and as much lower
      // as the corner of a tipped load hangs down. From there it comes up off its table and stays out of the face.
      for (const [view, xs, high] of [['side', [100, 140], 200], ['front', [-40, 0, 40], 230], ['away', [-40, 40], 230], ['back', [80, 100], 230]] as const)
        for (const [w, h] of [[170, 124], [120, 150], [60, 66], [300, 60], [150, 44]]) for (const x of xs) for (const angle of [0, .1, -.2])
          lifts.push([view, w, h, x, Math.min(135, high - h) - w / 2 * Math.sin(Math.abs(angle)), angle, POSE.stand, actor, true]);
      for (const [view, w, h, x, up, angle, pose, who, guide] of lifts) {
        const box = { ...who.toolbox, w, h, ax: .5, ay: 1 }, o = { view }, where = [view, w + '×' + h, 'from', x, up, 'tilted', angle].join(' ');
        const play = (u: number) => {
          const { pose: p, opts, prop, grip, gripF } = carry(who, [0, 0], pose, box, o, { angle, rest: { at: [x, -up], k: 1 - u } }), j = who.joints(0, 0, p, opts);
          assert.ok(dist(j.grip, grip) + dist(j.gripF, gripF) < 1e-6, 'a paw off the load, ' + where + ' at ' + u);
          if (guide) {
            const under = Math.max(prop.point([-w / 2, 0])[1], prop.point([w / 2, 0])[1]) + up;
            assert.ok(under < .1, 'the load sank ' + under.toFixed(1) + ' through its table, ' + where + ' at ' + u);
            if (view === 'front' || view === 'side') assert.ok(!new Solid([5 - w / 2, 5 - h], [w / 2 - 5, 0]).follow(prop).crossings(who.bounds(0, 0, p, opts)).some(n => n === 'head' || n === 'muzzle'), 'the load is in the face, ' + where + ' at ' + u);
          } else said.length = 0;
          return [...parts.map(n => j[n]), prop.pivot];
        };
        let last = play(0);
        for (let i = 1; i <= 40; i++) {
          const now = play(i / 40), far = [...now.keys()].filter(n => dist(now[n], last[n]) > 2.5), most = now.map(() => 0);
          for (let s = 1, from = last; far.length && s <= 8; s++) { const to = play((i - 1 + s / 8) / 40); for (const n of far) most[n] = Math.max(most[n]!, dist(to[n], from[n])); from = to; }
          for (const n of far) assert.ok(most[n]! < .5 * dist(now[n], last[n]), (parts[n] ?? 'the load') + ' jumped ' + most[n]!.toFixed(1) + ' in a lift ' + where + ' at ' + i / 40);
          last = now;
        }
      }
      assert.deepEqual(said, [], 'a load that stands where the guide says is under the chin and clear of its table');
      // One that stands higher than it is carried would sink through its table. The console says by how much, and as much
      // lower it is right.
      for (const [w, h, up, angle] of [[150, 44, 186, 0], [170, 124, 106, .3]]) {
        const box = { ...actor.toolbox, w, h, ax: .5, ay: 1 }, from = (up: number, k: number) => carry(actor, [0, 0], POSE.stand, box, { view: 'front' }, { angle, rest: { at: [0, -up], k } });
        from(up, 1);
        const by = +/^\[carry\] \w+: the load resting at \(0, -\d+\) sinks (\d+) px through what it stands on/.exec(said.join())![1]!;
        assert.ok(by > 20 && by < 30);
        for (let i = 0; i <= 20; i++) { const { prop } = from(up - by, 1 - i / 20); assert.ok(Math.max(prop.point([-w / 2, 0])[1], prop.point([w / 2, 0])[1]) + up - by < 5); }
        assert.equal(said.splice(0).length, 1);
      }
      // A load that is right for someone standing is looked at again when they sit down to it.
      const mug = { ...actor.toolbox, w: 60, h: 66, ax: .5, ay: 1 };
      for (const pose of [POSE.stand, POSE.stand, POSE.sit]) {
        assert.equal(said.length, 0);
        carry(actor, [0, 0], pose, mug, { view: 'front' }, { rest: { at: [0, -158], k: 1 } });
      }
      assert.ok(said.splice(0).length, 'the place was not looked at again');
      // Seen from the front the open arms are behind the load. The paws swing out clear of its sides, and only then come
      // round it.
      for (const [w, h] of [[170, 124], [120, 150], [60, 66], [240, 150]]) for (let i = 0; i <= 200; i++) {
        const box = { ...actor.toolbox, w, h, ax: .5, ay: 1 }, weight = i / 200;
        const { pose: p, opts } = carry(actor, [0, 0], POSE.stand, box, { view: 'front' }, { weight, rest: { at: [0, h - 230], k: 1 } });
        const [round, meet] = opts.holdRound!, { pawN, pawF } = actor.joints(0, 0, p, opts);
        assert.ok(weight > .74 ? round > 0 : round === 0);
        // (all the way round just before they close, or the last sliver of the load lingers over the arms)
        assert.ok(weight < .95 ? round < 1 : weight < .97 || round === 1);
        assert.ok(Math.abs(meet) < 1e-9, 'the arms do not meet between the paws');
        if (weight > .7 && weight < .8) assert.ok(Math.min(pawN[0], -pawF[0]) > w / 2 + 5, 'a paw comes through the front of a load ' + w + ' wide at ' + weight);
      }
      assert.equal(carry(actor, [0, 0], POSE.stand, actor.toolbox).opts.holdRound, undefined);
      for (const face of [1, -1] as const) assert.equal(carry(actor, [0, 0], POSE.stand, actor.toolbox, { view: 'front', face }, { grips: [[-60, 40], [0, 40]] }).opts.holdRound![1], -30);
      // The guide's example, frame by frame: a crate off one stand, across the room and onto another. It rises off the
      // first, comes down on the second and never goes through the face. (The box is the one bakeFit finds for it.)
      const window = (t: number, a: number, b: number, i: number, o: number) => smootherstep(a, a + i, t) * (1 - smootherstep(b - o, b, t));
      const crate = { ...actor.toolbox, w: 192, h: 128, ax: 16 / 192, ay: 120 / 128 };
      const play = (t: number, foot: number) => {
        const go = walkTo(t, 1.7, 4.6, 560, 1370, 1, 140, 'walk'), early = t < 3;
        const held = carry(actor, [go.x, 900], alive(go.pose, t, 4), crate, { face: go.face }, {
          weight: window(t, .35, 6.2, .6, .5), rest: { at: [early ? 600 : 1410, foot], k: early ? 1 - smootherstep(1, 1.6, t) : smootherstep(4.8, 5.5, t) },
        });
        return { ...held, x: go.x };
      };
      for (let i = 0; i <= 420; i++) {
        const t = i / 60, { x, pose, opts, prop } = play(t, 820);
        assert.ok(!new Solid([-16, -120], [176, 0]).follow(prop).crossings(actor.bounds(x, 900, pose, opts)).some(n => n === 'head' || n === 'muzzle'), 'the crate is in the face at ' + t);
        assert.ok(prop.pivot[1] < 820 + 1e-6, 'the crate sank at ' + t);
        // (it dips with the knees as the walker arrives)
        if (t > 1.6 && t < 4.8) assert.ok(prop.pivot[1] < 805, 'the crate was not lifted at ' + t);
      }
      assert.equal(said.length, 0);
      // And its other one: a page flies in and is caught. It goes where the flight takes it, slows down into the paws and
      // stays there, never through the face.
      {
        const O: [number, number] = [960, 1010], o = { view: 'front' as const, scale: 1.5 }, land = 1.7, page = { ...actor.toolbox, w: 158, h: 188, ax: .5, ay: .5 };
        const to = carry(actor, O, POSE.stand, page, o).prop.pivot;
        const trip = new Flight(Path.bezier({ x: 120, y: 60 }, { x: 330, y: 560 }, { x: 600, y: 820 }, { x: to[0], y: to[1] }), .6, land, { launch: .2, brake: .35 });
        let last: [number, number] | undefined, pace = 0;
        for (let i = 0; i <= 600; i++) {
          const t = i / 240, at = trip.point(t), pose = alive(POSE.stand, t, 7);
          const { pose: p, opts, prop, grip, gripF } = carry(actor, O, actor.watch(...O, at.x, at.y, o, pose, 1), page, o, {
            weight: smootherstep(land - .5, land + .2, t), rest: { at: [at.x, at.y], angle: -.5 * (1 - smootherstep(.7, land, t)), k: 1 - smootherstep(land, land + .4, t) },
          });
          const step = last ? dist(prop.pivot, last) : 0;
          assert.ok(Math.abs(step - pace) < 1 && step < 12, 'the page jumped at ' + t);
          assert.ok(!new Solid([5 - 79, 5 - 94], [79 - 5, 94]).follow(prop).crossings(actor.bounds(...O, p, opts)).some(n => n === 'head' || n === 'muzzle'), 'the page is in the face at ' + t);
          if (t > land + .2) { const j = actor.joints(...O, p, opts); assert.ok(dist(j.grip, grip) + dist(j.gripF, gripF!) < 1e-6 && dist(prop.pivot, to) < 12, 'the page was not caught'); }
          [last, pace] = [prop.pivot, step];
        }
      }
      assert.equal(said.length, 0);
      // Standing higher it would be in the face, and then sink. The console says so once for each place.
      for (let i = 0; i <= 420; i++) play(i / 60, 760);
      assert.equal(said.length, 4);
      for (const [i, x] of [600, 600, 1410, 1410].entries()) assert.match(said[i]!, RegExp('^\\[carry\\] \\w+: the load resting at \\(' + x + ', 760\\) ' + ['goes into the face', 'sinks \\d+ px'][i % 2]));
    } finally { console.warn = warn; }
  }
  // Two hands, one rigid prop. The handle in the art is on the near
  // edge, the socket is a moving centre. Body, wrists and panel rotate.
  for(const face of [-1,1]) {
    const origin=[812,679], o={view:'front',face,scale:.929};
    const other=[-168*face,19], socket=[-84*face,9];
    let previous;
    for(let i=0; i<=480; i++) {
      const t=i/120, a=t*.31-.62;
      const p=alive({...POSE.stand,turn:.56+.27*Math.cos(t),reachK:1.34,reachKF:1.31},t,3);
      const middle=[812+face*(34+9*Math.cos(1.3*t)),510-6*Math.sin(t)];
      const w=smootherstep(0,.71,t)*(1-smootherstep(3.6,4,t));
      const {pose,opts,prop}=grasp(actor,origin,p,actor.toolbox,middle,o,{other,socket,angle:a,weight:w});
      const j=actor.joints(...origin,pose,opts);
      assert.ok(opts.holdBoth);
      const held=grasp(actor,origin,p,actor.toolbox,prop,o,{other,weight:w,swivel:.54*w,otherSwivel:.29*w});
      const hands=actor.joints(...origin,held.pose,held.opts);
      close(dist(hands.grip,j.grip),0);
      close(dist(hands.gripF,j.gripF),0);
      close(held.opts.holdScale,opts.holdScale);
      close(held.opts.holdRot,opts.holdRot);
      close(dist(prop.point(socket),middle),0);
      // Moving the artwork's anchor cannot change either wrist, even
      // with both grips on the same side of the new anchor.
      const handle=[230*face,11], shifted=q=>[handle[0]+q[0],handle[1]+q[1]];
      const q=grasp(actor,origin,p,actor.toolbox,middle,o,{handle,other:shifted(other),socket:shifted(socket),angle:a,weight:w});
      const j2=actor.joints(...origin,q.pose,q.opts);
      close(dist(j2.grip,j.grip),0);
      close(dist(j2.gripF,j.gripF),0);
      close(dist(q.gripF,prop.point(other)),0);
      assert.ok(!checkArms(j,previous).some((s:string)=>s.includes('jumped')), 'joint at '+t);
      previous=j;
      if(w===1){
        close(dist(prop.pivot,j.grip),0);
        close(dist(prop.point(other),j.gripF),0);
        // The fingers curve in over the prop. They can roll slightly
        // around a handle rather than reverse along the forearm.
        for (const arm of ['N','F']) {
          assert.ok(Math.abs(armOf(j,arm).wrist)<=1.171, arm+' wrist at '+t);
        }
        assert.ok(dist(j.gripF,j.tip)<dist(j.gripF,j.grip));
        assert.ok(dist(j.grip,j.tipF)<dist(j.gripF,j.grip));
        // An explicitly directed finger line is still available.
        const exact=grasp(actor,origin,p,actor.toolbox,middle,o,{other,socket,angle:a,wristLimit:Math.PI});
        const locked=actor.joints(...origin,exact.pose,exact.opts);
        close(dist(locked.gripF,locked.tip)+26*o.scale,dist(locked.gripF,locked.grip));
        close(dist(locked.grip,locked.tipF)+26*o.scale,dist(locked.gripF,locked.grip));
      }
    }
  }
  // Lifting a tilted board should stop just below the talking
  // chin while both hands stay on their handles, including mid-nod.
  for (const face of [-1,1]) {
    const origin=[316,598], o={view:'front',face,scale:1.16};
    const other=[face*-142,0], socket=[face*-71,0];
    const chin={point:[0,-68],normal:[0,-2],gap:6};
    let clear=0, constrained=0, previous;
    for(let i=0;i<=480;i++){
      const t=i/120;
      const angle=face*.17*Math.sin(2.57*t);
      const p=alive({...POSE.stand,turn:.6+.36*Math.cos(t),head:.18*Math.sin(1.7*t),
        nod:.19*Math.sin(4*t),reachK:1.35,reachKF:1.35},t,12);
      const middle=[316+face*54,598+o.scale*(-187+37*Math.cos(1.47*t))];
      const free=new Attachment(middle,angle,o.scale,socket);
      const {prop,pose,opts}=grasp(actor,origin,p,actor.toolbox,middle,o,{angle,other,socket,chin});
      const j=actor.joints(...origin,pose,opts);
      close(dist(j.grip,prop.pivot),0);
      close(dist(j.gripF,prop.point(other)),0);
      const edge=prop.edge(chin.point,chin.normal);
      close(Math.hypot(...edge.normal),1);
      // The weight goes over with the board. Measure from that chin.
      const before=actor.faceGap(...origin,pose,free.edge(chin.point),o);
      const after=actor.faceGap(...origin,pose,edge,opts);
      assert.ok(after>=chin.gap*o.scale-1e-6);
      close(after-before,dist(prop.point(socket),middle));
      if(before>(6+chin.gap)*o.scale){close(after,before);clear++}
      if(before<0){close(after,chin.gap*o.scale);constrained++}
      assert.ok(!checkArms(j,previous).some((s:string)=>s.includes('jumped')), 'joint at '+t);
      previous=j;
    }
    assert.ok(clear>0 && constrained>0);
  }
  assert.throws(()=>new Attachment([0,0]).edge([0,-20],[0,0]), /direction/);
  {
    const g=new Attachment([31,41],.91,1.34,[64,14]);
    let stack=0;
    const m=new T.Matrix4();
    const c={
      save(){stack++},restore(){stack--},
      translate(x,y){m.makeTranslation(x,y,0)},
      rotate(a){m.multiply(new T.Matrix4().makeRotationZ(a))},
      scale(x,y){m.scale(new T.Vector3(x,y,1))}
    };
    const at=g.paint(c,()=>new T.Vector3(-13,67,0).applyMatrix4(m));
    close(dist(g.point([-13,67]),[at.x,at.y]),0);
    assert.throws(()=>g.paint(c,()=>{throw Error('unwind')}),/unwind/);
    assert.equal(stack,0);
  }
  // The staggered clocks take different routes in each direction.
  // Check the motion as well as the held poses, including breathing.
  {
    const keys = Object.values(POSE);
    for (const view of ['front', 'side', 'back']) {
      for (const a of keys) for (const b of keys) if (a !== b) {
        rehearse(.47, 1.35, (t, check) => {
          const p = alive(poseKeys(t, [[0,a], [1.21,b]]), t, 87);
          const {parts} = check(actor, p, { draw:{view} });
          const fore = parts.filter(q => q.name.startsWith('forearm'));
          return overlaps(fore, parts.filter(q => q.name === 'head' || q.name === 'muzzle'));
        }, 120);
      }
    }
  }

  // A whole actor clears the wall at either end. A horizontal move
  // carries its joints through the open box between consecutive samples.
  {
    const draw = { view:'front', face:-1 }, pose = POSE.stand;
    // In profile one resting paw hides the other. Enforce separation
    // for a two-hand action or an intentional foreground gesture.
    assert.doesNotThrow(()=>rehearse(0,0,(_,check)=>check(actor,pose)));
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{layeredHands:false})),/pawN overlaps (paw|finger|tip)F/);
    // The same from the front, once he has turned past three quarters.
    const turning = (layeredHands) => rehearse(0,1.2,(t,check)=>check(actor,turnTo(pose,t,.1),{draw:{view:'front'},layeredHands}));
    turning();
    assert.throws(()=>turning(false),/overlaps/);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{at:[0,NaN]})),/finite origin/);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{draw:{scale:0}})),/scale/);
    const partial = mixPose(pose, POSE.point, .634);
    const g = actor.guides(8,7,partial,draw), all = actor.bounds(8,7,partial,draw);
    assert.deepEqual([g.joints, g.parts], [actor.joints(8,7,partial,draw), all]);
    // The parts that reach for things come first, and without the rest being worked out.
    assert.deepEqual(g.reach, all.slice(0, g.reach.length));
    assert.ok(g.reach.length < all.length && ['pawN', 'pawF', 'forearmN', 'head'].every(n => g.reach.some(q => q.name === n)));
    const barrier = new Solid([-1,-600],[1,20]);
    const at = t => [t === 0 ? -730 : 630,0];
    // Even when both drawing boxes clear the obstacle and its
    // neighbours, the joints can pass right through it on the way.
    const against = { barrier, roof:new Solid([-1,-924],[21,-879]), well:new Solid([4,88],[18,99]) };
    const run = (t, check) => check(actor, pose, { at:at(t), draw, against });
    assert.throws(()=>rehearse(0,1/240,run),/0.00417 s: .*barrier crossed by .*wristN/);
    const cone = new Solid([-12,-543],[12,-144]);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{draw,against:{...against,cone}})),/intersects/);
    const fixed = new Solid([1000,-100],[1003,0]);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{
      draw, at:at(0), against:{...against,fixed}, extra:[{name:'rod',a:[930,-30],b:[996,-35],r:1,endRadius:14}]
    })),/fixed intersects rod/);
    assert.doesNotThrow(()=>rehearse(0,2/240,(t, check)=>{
      if (t !== 1/240) run(t, check); // an exit followed by a fresh entrance
    }));
    assert.throws(()=>rehearse(0,0,(t, check)=>{
      run(t, check); run(t, check);
    }),/own key/);
    assert.doesNotThrow(()=>rehearse(0,.08,(t, check)=>{
      for (const key of ['left','right']) {
        const {joints,parts} = check(actor,pose,{key,draw,at:at(Number(key==='right')),against:{barrier}});
        assert.ok(parts.length>20 && Math.abs(joints.head[0])>500);
      }
    }));
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{draw,lock:{gripF:[20,1]}})),/gripF off mark/);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,pose,{draw,at:at(0),against:{barrier},
      extra:[{name:'tray',a:[1,0],r:5}]})),/barrier intersects tray/);
    assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,{...pose,plantF:[220,0]})),/soleF out of reach/);
  }
  // A near mark can put the wrist almost on the shoulder. The
  // rigid sleeve crosses the block even with the tip on target.
  // Let the elbow yield, then brace to clear the head as well.
  for (const face of [-1,1]) {
    const o={face,scale:1.035};
    const original={...POSE.stand,turn:1,pointN:1};
    const rest=actor.joints(0,0,original,o);
    let previous, caught=0;
    rehearse(0,9,(t,check)=>{
      const k=smootherstep(.3,1.17,t)*(1-smootherstep(7.66,8.6,t));
      const x=face*(130+14*Math.sin(t*3.1+5)), y=-188+46*Math.sin(t*1.78);
      const box=new Solid([x+36*(face-1),y-68.5],[x+36*(face+1),y+68.5]);
      const target=box.surface([face>0?0:1,.5]);
      const p=alive(original,t,12);
      const lock=pin(actor,[0,0],p,target,o,{brace:true,weight:k});
      const { joints:j }=check(actor,lock,{ draw:o, against:{button:box}, lock:k===1?{tip:target}:{} });
      for (const heel of ['heelN','heelF']) close(dist(j[heel],rest[heel]),0);
      assert.deepEqual(box.crossings(actor.bounds(0,0,lock,o)),[], 'press at '+t);
      assert.deepEqual(checkArms(j,previous,{wrist:1.27,elbow:2.39,step:.12}),[]);
      if (k===1) {
        close(dist(j.tip,[x,y]),0);
        const soft=pin(actor,[0,0],p,target,o);
        assert.ok(!box.crossings(actor.bounds(0,0,soft,o)).includes('armN'));
        close(dist(actor.joints(0,0,soft,o).tip,[x,y]),0);
        const rigid=pin(actor,[0,0],p,target,o,{wristLimit:Math.PI});
        if (box.crossings(actor.bounds(0,0,rigid,o)).includes('armN')) caught++;
      }
      previous=j;
    });
    assert.ok(caught>0);
  }
  assert.throws(()=>pin(actor,[0,0],POSE.stand,[122,-180],{},{pad:true}),/normal/);
  // The fingertip can be exactly right while the long sleeve forces
  // a wrist to fold back. Let the upper arm project out of the page.
  for(const face of [-1,1]) {
    let previous, folded = 0;
    const o={face,scale:1.247};
    rehearse(0,4,t=>{
      const press=smootherstep(.41,1.36,t)*(1-smootherstep(2.5,3.56,t));
      const base=alive({...POSE.sitType,lean:.266+.145*press,sy:1.046,reachK:1.53},t,77,.733);
      const mark={point:[face*225,-155+5*press],normal:[face*.039,-1]};
      const lock=pin(actor,[0,0],base,mark,o,{pad:true,brace:false});
      const j=actor.joints(0,0,lock,o);
      close(dist(j.tip,mark.point),0);
      assert.deepEqual(checkArms(j,previous,{wrist:1.3,step:.025}),[]);
      assert.ok((lock.armN.upper??1)>=.68);
      assert.equal(base.armN.upper,undefined);
      const rigid=pin(actor,[0,0],base,mark,o,{pad:true,brace:false,wristLimit:Math.PI});
      if (checkArms(actor.joints(0,0,rigid,o)).includes('wristN folded back')) folded++;
      const flat=pin(actor,[0,0],{...base,armN:{...base.armN,upper:1}},mark,o,{pad:true,brace:false});
      close(dist(actor.joints(0,0,flat,o).elbowN,actor.joints(0,0,rigid,o).elbowN),0);
      previous=j;
    });
    assert.ok(folded>0);
  }
  for (const face of [-1,1]) {
    let previous;
    rehearse(0,4,t=>{
      const k=smootherstep(.12,1.17,t)*(1-smootherstep(3.16,3.85,t));
      const x=(161+7*Math.sin(t*3.7))*face, y=-116-14*Math.cos(t*2.7);
      const block=new Solid([x-32,y],[x+32,y+67]);
      const base=alive({...POSE.stand,turn:1,reachK:1.18},t,12);
      const p=pin(actor,[0,0],base,block.surface([.5,0]),{face},{pad:true,weight:k});
      const j=actor.joints(0,0,p,{face});
      if (k===1) {
        close(dist(j.tip,[x,y]),0);
        close(j.wristN[0]+24*face,x);
        close(j.wristN[1]+24,y);
      }
      assert.deepEqual(checkArms(j,previous),[]);
      assert.deepEqual(block.crossings(actor.bounds(0,0,p,{face})),[]);
      if(previous)assert.ok(dist(previous.tip,j.tip)<1);
      previous=j;
    });
    // The index points straight at the mark, but the curled fingers
    // reach past the old round palm. The gap below the index is free.
    for(const view of ['side','front'])for(const id of ['N','F']){
      const touch={angle:0,weight:1},o={view,face};
      const p={...POSE.stand,pointN:1,pointF:1,touchN:touch,touchF:touch};
      const [u,v]=actor.joints(0,0,p,o)['wrist'+id];
      const parts=actor.bounds(0,0,p,o).filter(q=>q.name.endsWith(id)&&/^(paw|finger|tip)/.test(q.name));
      const test=(x,y,hit)=>{
        const a=u+face*x,b=v+(view==='front'&&id==='F'?-1:1)*y;
        const lip=new Solid([a-.3,b-.3],[a+.3,b+.3]);
        const catchPart=hit?['finger'+id]:[];
        assert.deepEqual(lip.crossings(parts),catchPart);
        assert.deepEqual(overlaps(parts,[{name:'pin',a:[a,b],r:.3}]),catchPart.map(n=>[n,'pin']));
      };
      test(23,18.6,true);
      test(48,12,false);
    }
    // A high, close ledge needs the shoulder to draw back too.
    // Setting down the second hand leaves the near pad exactly in place.
    const typing={...POSE.sitType,lean:.31,reachK:1.2,reachKF:1.2};
    for(let i=0;i<=120;i++){
      const a=[face*(110+i*.58),-178+i*.36], b=[a[0]+face*34,a[1]+5];
      const first=pin(actor,[0,0],typing,a,{face},{pad:true,normal:[0,-1]});
      const pair=pin(actor,[0,0],first,b,{face},{joint:'tipF',pad:true,normal:[0,-1]});
      const j=actor.joints(0,0,pair,{face});
      close(dist(j.tip,a)+dist(j.tipF,b),0);
      close(first.lean,pair.lean);
      assert.deepEqual(checkArms(j),[]);
    }
    // Both pads stay put when a child turns over the edge of a desk.
    const o={face,view:'front',scale:.84};
    const x=36*face, y=-134;
    const edge=new Solid([-70,y],[70,y+32]);
    for(let i=0;i<180;i++){
      const base=alive({...POSE.stand,turn:.65+.22*Math.sin(i/32)},i/60,2);
      const hold=pin(actor,[0,0],base,[x,y],o,{pad:true,normal:[0,-1]});
      const p=pin(actor,[0,0],hold,[-x,y],o,{pad:true,joint:'tipF',normal:[0,-1]});
      const j=actor.joints(0,0,p,o);
      close(dist(j.tip,[x,y])+dist(j.tipF,[-x,y]),0);
      assert.deepEqual(checkArms(j),[]);
      const parts=actor.bounds(0,0,p,o).filter(part=>/^(paw|finger|tip|arm|forearm)/.test(part.name));
      assert.deepEqual(edge.crossings(parts),[]);
    }
  }
  let step = 0, prev, elbow=0, pe;
  for(let i=0;i<=720;i++){
    const t=i/120;
    const k=smootherstep(1.17,2.05,t)*(1-smootherstep(4.05,4.88,t));
    const p=alive(poseKeys(t,[[0,POSE.stand],[1.11,POSE.stand],[1.971,POSE.tap],[4.05,POSE.tap],[5.29,POSE.lookUp]]),t,87);
    p.reachK+=k*.365;
    const x=(.914+.182*smootherstep(2.1,3.86,t))*250;
    const target=[x,-1.242*.793*250];
    const exact=pin(actor,[0,0],p,target,{}, {weight:k,normal:[-1,0]});
    const j=actor.joints(0,0,exact);
    if(k===1){
      close(j.tip[0],x); close(j.tip[1],target[1]);
      // The painted finger pad, not just its centre line, stays outside.
      close(j.wristN[1],j.tip[1]); assert.ok(j.wristN[0]<x);
    }
    const block=new Solid([x,-1.242*250],[x+225,0]);
    assert.deepEqual(block.crossings(actor.bounds(0,0,exact)),[], 'intrusion at '+t);
    if(prev)step=Math.max(step,Math.hypot(j.tip[0]-prev[0],j.tip[1]-prev[1]));
    if(pe) elbow=Math.max(elbow,Math.hypot(j.elbowN[0]-pe[0],j.elbowN[1]-pe[1]));
    prev=j.tip; pe=j.elbowN;
  }
  assert.ok(step<11 && elbow<7,'the stop should not pop a joint to the mark');
  // Start the brace from the shoulder above the seat. On a low key
  // the standing shoulder estimate used to miss a reachable target.
  {
    const o = {scale:1.183,face:-1};
    const p = actor.onSeat({...POSE.sitType,lean:.15,reachK:.94});
    const [x,y] = actor.joints(0,0,p,o).shoulderN;
    const desk = new Attachment([x,y],-.238,o.scale);
    const edge = desk.edge([-65,117],[0,-1]);
    const q = pin(actor,[0,0],p,edge.point,o,{pad:true,support:edge});
    close(dist(actor.joints(0,0,q,o).tip,edge.point),0);
    assert.throws(()=>pin(actor,[0,0],p,offsetEdge(edge,-2),o,{pad:true,support:edge}),/inside the support/);
    assert.throws(()=>pin(actor,[0,0],p,edge,o,{pad:true,support:{point:edge.point,normal:[0,0]}}),/direction/);
  }
  // Pin the whole hand on a sloping desk. The near and far elbow
  // used to pass through the desk, even with the fingertip on its mark.
  for (const view of ['side', 'back']) for (const face of [-1,1]) for (const id of ['N','F']) {
    const o = {view, face, scale:.923}, A = [218,330], joint = id === 'N' ? 'tip' : 'tipF';
    const angle = .219*face, k = 1.253;
    const base = actor.onSeat({...POSE.sitType, lean:.173, reachK:k, reachKF:k});
    const [x,y] = actor.joints(...A,base,o)['shoulder'+id];
    const desk = new Solid([-206,0],[206,22]);
    let prev;
    for (let i=0; i<=240; i++) {
      const t=i/240, w=smootherstep(0,.36,t)*(1-smootherstep(.63,1,t));
      const pos = [x+151*o.scale*face,y+o.scale*(91+6*Math.sin(t*9))];
      const edge = desk.follow(new Attachment(pos,angle)).surface([.5,0]);
      // Separate the target in the air from the surface below.
      const hover = 11*Math.sin(t*6)**2*(1-w);
      const raised = offsetEdge(edge,hover);
      const curl = smootherstep(.39, .61, t), hand = 'arm'+id;
      const p = {...base, [hand]:{...base[hand], curl}};
      const pose = pin(actor,A,p,raised,o,{weight:w,pad:true,joint,brace:false,support:edge});
      const {joints:j,parts} = actor.guides(...A,pose,o);
      const arm=armOf(j,id);
      const sleeve = parts.filter(q=>q.name.endsWith(id)&&/arm|paw|finger/.test(q.name));
      assert.deepEqual(desk.crossings(sleeve),[]);
      assert.deepEqual(checkArms(j,prev),[]);
      assert.ok(arm.elbow*face<=.001 && arm.fore<58*k*o.scale+.1);
      if(w===1){
        close(dist(j[joint],pos),0);
        // The outer fingers roll down while the middle one stays planted.
        const [nx,ny] = edge.normal;
        const fingers = sleeve.find(part=>part.name==='finger'+id).outline;
        const gap = Math.min(...fingers.map(([u,v])=>(u-pos[0])*nx+(v-pos[1])*ny));
        if(!curl)assert.ok(gap>2);
        if(curl===1)assert.ok(gap>=0 && gap<1.5);
      }
      if(prev)assert.ok(dist(j[joint],prev[joint])<5);
      prev=j;
    }
  }
  // A high worktop hits the outside of the turning paw first.
  // Pin towards and away from the body, over a moving, sloping
  // plane. Keep the entire painted side clear through the release.
  for (const [id, turn, k, dx, dy, tilt] of [
    ['N', 0, 1.18, 68, 58, .32],
    ['N', 1, .92, -41, 43, -.25],
    ['F', 1, .92, 11, 58, -.48],
    ['N', 1, 1.36, 89, 74, .21],
  ]) for (const face of [-1, 1]) for (const pad of [true, id === 'F' ? -1 : 1]) for (const swivel of [0, 1]) {
    const o = { view:'front', face, scale:.82 }, origin = [261,437];
    const sign = id === 'F' ? -face : face, joint = id === 'F' ? 'tipF' : 'tip';
    const base = {...POSE.stand, lean:.11, turn, reachK:k, reachKF:k};
    const [sx,sy] = actor.joints(...origin, base, o)['shoulder'+id];
    const desk = new Solid([-236,0],[236,26]);
    let prev;
    for(let i=0; i<=240; i++){
      const w = 1 - Math.abs(i-120)/120, d = 2*Math.sin(i/20);
      const at = [sx + sign*dx*o.scale + d, sy + dy*o.scale + d];
      const edge = desk.follow(new Attachment(at,sign*(tilt+.007*d))).surface([.5,0]);
      const pose = pin(actor,origin,base,edge,o,{weight:w,joint,pad,swivel});
      const {joints:j,parts} = actor.guides(...origin,pose,o);
      const sleeve = parts.filter(v=>v.name.endsWith(id) && /arm|paw|finger|tip/.test(v.name));
      assert.deepEqual(desk.crossings(sleeve),[]);
      assert.deepEqual(checkArms(j,prev),[]);
      if(w===1) close(dist(j[joint],at),0);
      if(prev) assert.ok(dist(j[joint],prev[joint])<10*o.scale);
      prev=j;
    }
  }
  // From the side, a high touch passes close to the shoulder.
  // A second full-length solve to slide the hand up the wall
  // used to put the elbow through it and turn the wrist back.
  for (const face of [-1,1]) for (const id of ['N','F']) {
    const o = {view:'side',face,scale:.82}, origin = [261,437];
    const k = 1.304, angle = face*.233, joint = id==='F' ? 'tipF' : 'tip';
    const base = {...POSE.stand, lean:.052, reachK:k, reachKF:k};
    const [x,y] = actor.joints(...origin,base,o)['shoulder'+id];
    const mark = [x+face*106.35*o.scale,y-137*o.scale];
    const wall = new Solid([-24,-275],[0,275]);
    const edge = wall.follow(new Attachment(mark,angle+(face>0 ? Math.PI : 0))).surface([1,.5]);
    let prev;
    for(let i=0; i<=120; i++){
      const w=i/120, p={...base,['point'+id]:smootherstep(.18,.88,w)};
      const pose=pin(actor,origin,p,edge,o,{joint,weight:w});
      const {joints:j,parts}=actor.guides(...origin,pose,o);
      const sleeve=parts.filter(part=>part.name.endsWith(id) && /arm|paw|finger|tip/.test(part.name));
      assert.deepEqual(wall.crossings(sleeve),[]);
      assert.deepEqual(checkArms(j,prev),[]);
      const arm=armOf(j,id);
      assert.ok(arm.elbow*face<.001 && arm.upper<=64*k*o.scale+.1 && arm.fore<=58*k*o.scale+.1);
      if(i===120)close(dist(j[joint],mark),0);
      prev=j;
    }
  }
  // A front-on arm swings toward the lens. When it reaches a wall
  // early it used to pop from a foreshortened pose to full length.
  // Check the whole curve in both facings, including the release.
  for (const face of [-1,1]) for (const id of ['N','F']) for (const turn of [0,1]) {
    const o = { view:'front', face, scale:.83 };
    const sign = id === 'N' ? face : -face, joint = id === 'N' ? 'tip' : 'tipF';
    const origin = [230,433];
    const base = { ...POSE.stand, turn, lean:.11, reachK:1.36, reachKF:1.36 };
    const [sx,sy] = actor.joints(...origin,base,o)['shoulder'+id];
    for (const [dx,dy] of [[86,-148],[105,-49],[140,58]]) {
      const x = sx + sign*dx*o.scale, y = sy + dy*o.scale;
      const wall = new Solid([sign<0 ? x-90 : x, -70],[sign<0 ? x : x+90, 500]);
      let prev, last;
      for (let i=0; i<=240; i++) {
        const u = (120-Math.abs(120-i))/120;
        const p = { ...base, ['point'+id]:smootherstep(.18,.88,u) };
        const pose = pin(actor,origin,p,[x,y],o,{weight:u,joint,normal:[-sign,0]});
        const {joints:j,parts} = actor.guides(...origin,pose,o);
        assert.deepEqual(checkArms(j,prev),[]);
        const arm = armOf(j,id);
        if (last) {
          assert.ok(Math.abs(arm.fore-last.fore)<5*o.scale && Math.abs(arm.upper-last.upper)<6*o.scale);
          assert.ok(dist(j[joint],prev[joint])<7*o.scale);
        }
        if (u===1) close(dist(j[joint],[x,y]),0);
        const side = parts.filter(v=>v.name.endsWith(id)&&/^(arm|forearm|paw|finger|tip)/.test(v.name));
        assert.deepEqual(wall.crossings(side),[]);
        prev=j; last=arm;
      }
    }
  }
  for (const view of ['side','front']) for (const face of [-1,1]) {
    const o = {view,face,scale:1.46};
    for (const joint of ['grip','gripF','tip','tipF']) {
      const p = {...POSE.tap, pointF:1, reachK:1.16, reachKF:1.16};
      const x = 50 + (joint.endsWith('F') && view==='front' ? -1:1)*155*o.scale*face;
      const q = pin(actor,[50,370],p,[x,47],o,{joint});
      const at = actor.joints(50,370,q,o)[joint];
      close(at[0],x); close(at[1],47);
    }
  }
  for(const face of [-1,1])for(const view of ['side','front'])for(const joint of ['tip','tipF']){
    const side = face * (view === 'front' && joint==='tipF' ? -1 : 1);
    for(let i=-12;i<=12;i++){
      const a=i*.031,dx=side*Math.cos(a),dy=Math.sin(a);
      const pos=[30+side*214,-187],o={face,view};
      const p=pin(actor,[30,0],{...POSE.tap,pointF:1,reachK:1.64,reachKF:1.64},pos,o,{joint,normal:[-dx,-dy]});
      const j=actor.joints(30,0,p,o),w=joint==='tip'?j.wristN:j.wristF;
      close(dist(j[joint],pos),0);
      close(pos[0]-w[0],60*dx);close(pos[1]-w[1],60*dy);
    }
  }
  // The reaching finger takes the outside arc past the cheek. Watch
  // a shared point in either facing while the smile stays in place.
  for(const face of [-1,1])for(const arm of ['N','F']){
    const sign=face*(arm==='N'?1:-1);
    const o={view:'front',face};
    const base={...POSE.stand,expr:{smile:.7}};
    const watched=actor.watch(0,0,sign*720,-810,o,base);
    assert.equal(watched.expr.smile,.7);
    assert.ok(watched.expr.lookX*sign*face>.45 && watched.expr.lookY<0);
    let prev;
    for(let i=0;i<=180;i++){
      const p=actor.indicate(0,0,sign*720,-810,o,watched,smootherstep(0,180,i),{arm});
      const j=actor.joints(0,0,p,o);
      const tip=arm==='N'?j.tip:j.tipF;
      if(prev) assert.ok(dist(prev,tip)<12,'pointing arc travels smoothly');
      if(i===180) {
        assert.ok(tip[0]*sign>210 && tip[1]<j['shoulder'+arm][1]-100);
        assert.ok(dist(tip,j['shoulder'+arm])>200);
      }
      assert.ok(dist(tip,j.head)>102,'clear the cheek while lifting the finger');
      prev=tip;
    }
  }
  // Point across the chest and down to a small model. The finger
  // axis passes through the mark and stops short of touching it.
  for(const face of [-1,1])for(const arm of ['N','F']){
    const o={face,view:'front',scale:1.23}, side=arm==='F'?1:-1;
    const base={...POSE.stand,turn:1,lean:.183};
    base['arm'+arm]={...base['arm'+arm],across:true};
    let previous;
    for(let i=0;i<=240;i++){
      const k=smootherstep(0,108,i);
      const x=face*side*(332+66*Math.cos(i/43)), y=-155+35*Math.sin(i/31);
      const pose=actor.indicate(0,0,x,y,o,base,k,{arm,stretch:1.64});
      const j=actor.joints(0,0,pose,o);
      const wrist=j['wrist'+arm], tip=arm==='N'?j.tip:j.tipF;
      if(previous)assert.ok(dist(tip,previous)<15,'a smooth sweep across the chest');
      if(k===1) {
        close(dist(wrist,tip)+dist(tip,[x,y]),dist(wrist,[x,y]));
        assert.ok(dist(tip,[x,y])>3);
        assert.ok(j['elbow'+arm][1]>j['shoulder'+arm][1]);
      }
      previous=tip;
    }
    const from=actor.joints(0,0,base,o)['shoulder'+arm];
    // A high mark on the far side of the chest. Turn the wrist
    // toward it without lifting the whole forearm through the chin.
    const high=[from[0]+face*side*288,from[1]-268];
    const sa=actor.indicate(0,0,...high,o,base,1,{arm});
    const up=actor.joints(0,0,sa,o);
    assert.ok(up['wrist'+arm][1]>from[1]);
    assert.ok((arm==='N'?up.tip:up.tipF)[1]<up['wrist'+arm][1]);
    assert.ok(Math.abs(armOf(up,arm).wrist)<1.25);
    const free=actor.indicate(0,0,...high,o,base,1,{arm,maxRise:.42});
    assert.ok(actor.joints(0,0,free,o)['wrist'+arm][1]<from[1]);
    const low=[from[0]+face*side*346,from[1]+154];
    const level=actor.indicate(0,0,...low,o,base,1,{arm,maxDrop:0});
    const held=actor.joints(0,0,level,o),wrist=held['wrist'+arm],tip=arm==='N'?held.tip:held.tipF;
    assert.ok(tip[1]>wrist[1]);
    close(dist(wrist,tip)+dist(tip,low),dist(wrist,low));
    const target=[from[0]+face*side*164,from[1]+76];
    for(const joint of (arm==='N'?['grip','tip']:['gripF','tipF'])){
      const pose=pin(actor,[0,0],{...base,reachK:1.48,reachKF:1.48},target,o,{joint});
      close(dist(actor.joints(0,0,pose,o)[joint],target),0);
    }
  }
  const ear=(p:any)=>actor.bounds(0,0,p,{view:'front'}).find((b:any)=>b.name==='earN');
  assert.ok(dist(ear(POSE.stand).b,ear({...POSE.stand,earTwitch:1}).b)>10);
  assert.ok(dist(ear(POSE.stand).b,ear({...POSE.stand,turn:1}).b)>10);
  // Inspect a single opaque pixel in a real half-float layout.
  // The target is rounded to whole pixels, the drawing origin is not.
  {
    const art=new Cutout(520,{size:[53,41],res:.6875,origin:[11,13]});
    const dx=.6875*2;
    close(art.mesh.geometry.parameters.width,art.image.width/dx);
    close(art.mesh.geometry.parameters.height,art.image.height/dx);
    const px=26,py=31, point=[(px+.5)/dx-11,(py+.5)/dx-13];
    let reads=0;
    const probe={readRenderTargetPixels(rt,x,y,w,h,buf){
      reads++;
      assert.equal(rt,art.image);assert.ok(w*h<rt.width*rt.height*.25);
      const u=px-x,v=rt.height-py-y-1;
      buf.fill(0);buf[4*(v*w+u)+3]=T.DataUtils.toHalfFloat(.8);
    }};
    const [x,y]=point;
    const clip=new Solid([x-4,y-3],[x+4,y+5]);
    const picture=clip.ink(probe,art);
    assert.equal(picture.pixels,1); close(picture.depth,3);
    close(dist(picture.point,point),0);
    assert.equal(clip.ink(probe,art,.89),null);
    const world=new Solid([x-4,-y-5,-.1],[x+4,-y+3,.1]);
    close(world.ink(probe,art).depth,3);
    art.mesh.position.z=.1;
    assert.equal(world.ink(probe,art),null);
    art.mesh.position.z=.3;
    assert.equal(world.ink(probe,art),null);
    assert.equal(reads,3);
    art.dispose();
  }
  const card = new Cutout(1.8, { res: .5 });
  // A moving actor sweeps a path through repeated art. Leave space
  // for both the path and a building, including the radius of the art.
  const lane = {name:'lane', a:[-14,-8], b:[9,12], r:2};
  const keep = {name:'house', a:[7,-6], r:3};
  const plant = () => scatter(1024,78,-20,-14,40,28,{radius:.31,avoid:[lane,keep]});
  const field = plant();
  assert.equal(field.length,1024);
  assert.deepEqual(field,plant());
  const { hash } = await import(path.join(dir,'engine/util.ts'));
  assert.deepEqual(scatter(80,7,1,2,8,5),Array.from({length:80},(_,i)=>[1+hash(7,i,1)*8,2+hash(7,i,2)*5]));
  assert.throws(()=>scatter(12,4,0,0,3,5,{avoid:[{a:[3,NaN],r:4}]}),/obstacle/);
  assert.deepEqual(scatter(20,4,0,0,10,10,{radius:5}),[[5,5]]);
  assert.deepEqual(scatter(50,8,0,0,10,10,{avoid:[{a:[0,0],r:19}]}),[]);
  assert.deepEqual(scatter(80,7,3,0,7,6,{radius:3.51}),[]);
  assert.throws(()=>scatter(12,4,0,0,3,5,{radius:-1}),/radius/);
  assert.equal(overlaps(field.map(a=>({a, r:.31,name:"plant"})),[lane,keep]).length,0);
  for (let i=0;i<field.length;i++){
    const [x,y]=field[i];
    assert.ok(Math.abs(x)<=19.69 && Math.abs(y)<=13.69);
    for(let j=0;j<i;j++) assert.ok((field[j][0]-x)**2+(field[j][1]-y)**2>=.62**2);
  }
  // Uneven treads, a flat landing, both directions and both scales.
  // Check the stance itself as well as the feet and plume crossing
  // the other steps while the weight is on the opposite leg.
  {
    const { stairs, climb } = await import(path.join(dir, 'kit/squirrel.ts'));
    assert.throws(() => stairs([]), /finite/);
    assert.throws(() => stairs([26, NaN]), /finite/);
    assert.throws(() => stairs([26], 0), /positive/);
    assert.throws(() => climb(.3, 0, 1, [[0,0]]), /marks/);
    assert.throws(() => climb(.3, 0, 0, [[0,0],[5,4]]), /timed/);
    assert.throws(() => climb(.3, 0, 1, [[0,0],[-6,4]]), /ascending/);
    assert.deepEqual(actor.checkFeet(0, 0, {...POSE.stand, plantF:[220,0]}), ['soleF out of reach']);
    // The front view turned into profile draws the same legs under the other names, so it finds the same faults. On the
    // way there they count for as much as they show.
    {
      const steep = (view, turn = 2) => {
        const { marks } = stairs([26, 26, 0, -26, -26], view === 'level' ? 112 : 160), o = { view: view === 'side' ? 'side' : 'front' };
        try { rehearse(0, 3, (t, check) => { const { x, y, pose } = climb(t, 0, 3, marks); check(actor, view === 'side' ? pose : { ...fromSide(pose), turn }, { at: [x, y], draw: o }); }); return ''; } catch (e) { return e.message; }
      };
      const side = steep('side');
      assert.match(side, /soleN out of reach[^]*soleF out of reach/);
      assert.equal(steep('front').replace(/sole([NF])/g, (_, c) => 'sole' + (c === 'N' ? 'F' : 'N')), side);
      assert.deepEqual([steep('level'), steep('front', 1)], ['', '']);
      assert.match(steep('front', 1.8), /out of reach/);
    }
    const rest = actor.stance();
    for (const face of [-1, 1]) for (const rises of [[30,22,0,24,26],[-26,-24,-30,0,-28],[0,26,-28,26,26,-26]]) {
      const { marks, tops, run } = stairs(rises, face > 0 ? 112 : 120);
      const end = marks.length * .347, scale = 1 + face * .26, o = { face, scale };
      const solids = tops.map(([x,y], i) => {
        const a = face * scale * (i ? x - run / 2 : -640);
        const b = face * scale * (i + 1 === tops.length ? x + 360 : x + run / 2);
        return new Solid([Math.min(a,b),y * scale], [Math.max(a,b),(y+420) * scale]);
      });
      const held = climb(1.03, 0, end, marks);
      assert.deepEqual(climb(-.1, 0, end, marks), climb(0, 0, end, marks));
      assert.deepEqual(climb(end + .3, 0, end, marks), climb(end, 0, end, marks));
      let previous;
      rehearse(0, end, t => {
        const { x, y, pose, index } = climb(t, 0, end, marks);
        const px = x * face * scale, py = y * scale;
        const p = alive(pose, t, 9);
        const j = actor.joints(px, py, p, o);
        const sole = index % 2 ? j.soleN : j.soleF;
        close(sole[0], (marks[index][0] + rest[1 - index % 2]) * face * scale);
        close(sole[1], marks[index][1] * scale);
        const parts = actor.bounds(px, py, p, o);
        const issues = [...actor.checkFeet(px, py, p, o, j), ...checkArms(j, previous)];
        for (const solid of solids) issues.push(...solid.crossings(parts));
        previous = j;
        return issues;
      });
      assert.deepEqual(climb(1.03, 0, end, marks), held);
      for (let i = 1; i < marks.length; i++) {
        const at = end * i / marks.length;
        const { phase, pose, x, y } = climb(at, 0, end, marks);
        const j = actor.joints(x, y, pose);
        close(phase, i);
        // Both feet are down. The incoming foot takes the weight.
        close(j.soleN[1], marks[i - 1 + i % 2][1]);
        close(j.soleF[1], marks[i - i % 2][1]);
      }
    }
  }
  // The stance turns once, at casting. Keep both feet on those same
  // marks as the shoulders and face turn back toward the audience.
  for (const slim of [.74, .85, 1, 1.18]) {
    const partner = new Squirrel({ ...CAST.coral, slim, stanceTurn: 1 });
    const rest = partner.stance('front');
    for (const face of [-1, 1]) for (const grade of [-.31, 0, .31]) {
      const o = { view: 'front', face };
      for (let i = 0; i <= 30; i++) {
        const p = partner.onSlope({ ...POSE.stand, turn: i / 30, lean: .2, sy: .91 }, grade, o);
        const { parts, joints } = partner.guides(0, 0, p, o);
        for (const [index, sole] of [joints.soleN, joints.soleF].entries()) {
          close(sole[0], face * rest[index]);
          close(sole[1], grade * sole[0]);
        }
        const feet = parts.filter(part => part.name.startsWith('foot'));
        assert.equal(feet.length, 2);
        assert.deepEqual(overlaps([feet[0]], [feet[1]]), []);
      }
    }
  }
  // Front feet widen toward the nose. A solid can meet the toe
  // even though the centre of the standing heel has not moved.
  for (const face of [-1,1]){
    const o={view:'front',face};
    const turn={...POSE.stand,turn:1,lean:.158};
    const sole=actor.joints(0,0,turn,o).soleN;
    const edge=sole[0]+face*45;
    const toe=new Solid([edge-2,sole[1]-14],[edge+2,sole[1]-8]);
    const parts=actor.bounds(0,0,turn,o);
    assert.ok(toe.crossings(parts).includes('footN'));
    assert.ok(!toe.crossings(actor.bounds(0,0,{...turn,turn:0},o)).includes('footN'));
    const heel=sole[0]-face*55;
    const lip=new Solid([heel-1,sole[1]-12],[heel+1,sole[1]-9]);
    assert.ok(lip.crossings(parts).includes('footN'));
    assert.ok(!lip.crossings(actor.bounds(0,0,{...turn,gait:1},o)).includes('footN'));
    // Check the edge of the round knee, even at maximum squash
    // under a turn. Both toes should stay on a sloping floor.
    for (const grade of [-.31,.31]) for(let i=0;i<=48;i++) {
      const p=actor.onSlope({...turn,turn:i/48,sy:.90},grade,o);
      for (const part of actor.bounds(0,0,p,o)) {
        const leg=part.name.startsWith('leg');
        if(!leg&&!part.name.startsWith('foot'))continue;
        const bottom=Math.max(...part.outline.map(([x,y])=>y-grade*x));
        assert.ok(leg?bottom<-.95:Math.abs(bottom)<1e-5,part.name+' on slope: '+bottom);
      }
    }
    const wall=new Solid([face*110-3,-126],[face*110+3,-109]);
    assert.ok(wall.crossings(parts).includes('body'));
    // Move a partly extended arm over its reach limit at a constant
    // speed. A hard stop makes the elbow kick on the way back.
    for (const joint of ['tip','grip']) {
      let older, last, kick = 0;
      const p={...turn,reachK:1.1,armN:{...turn.armN,across:true}};
      for (let i=0;i<=440;i++) {
        const mark=[face*(151+i*.35),-165];
        const pose=pin(actor,[0,0],p,mark,o,{
          joint,weight:.55,via:[0,-33],brace:false,
          ...(joint==='tip'?{pad:1,normal:[0,-1]}:{toward:[-face,0]}),
        });
        const u=actor.joints(0,0,pose,o).wristN;
        if (older) kick=Math.max(kick,Math.hypot(...u.map((v,k)=>v-2*last[k]+older[k])));
        older=last; last=u;
      }
      assert.ok(kick<.03,'wrist velocity kink at '+joint+': '+kick);
    }
    // Gather a parcel on a stand. The approach can run backwards
    // at release. Both hands arrive, with clearance under the cuffs.
    const a=[face*277,-158],other=[-face*82,0],via=[-face*81,-72];
    const stand=new Solid([face*236-51,-131],[face*236+51,0]);
    let prev, caught=0;
    for(let i=0;i<=240;i++){
      const weight=smootherstep(0,1,i/240);
      const p={...POSE.stand,turn:.71+.265*weight,lean:.14*weight,head:.13,
        reachK:1+(.287+.407*weight)*weight,reachKF:1+(.286+.396*weight)*weight};
      const q=grasp(actor,[0,0],p,actor.toolbox,a,o,{weight,via,other,lead:.274});
      const j=actor.joints(0,0,q.pose,q.opts);
      const body=actor.bounds(0,0,q.pose,q.opts);
      assert.deepEqual(checkArms(j,prev,{step:.145}),[], 'gather '+i);
      assert.deepEqual(checkHands(body),[]);
      assert.deepEqual(stand.crossings(body),[]);
      prev=j;
      if(i===240){
        close(dist(q.prop.pivot,j.grip),0);
        close(dist(q.prop.point(other),j.gripF),0);
      }
      const raw=grasp(actor,[0,0],p,actor.toolbox,a,o,{weight,other});
      if(stand.crossings(actor.bounds(0,0,raw.pose,raw.opts)).length)caught++;
    }
    assert.ok(caught>0);
    // Over a raised seal. The far grip has to clear the entire
    // cylinder before coming down. Give the hands different arcs.
    const marked=[face*282,-158],second=[-face*92,0];
    let last, rubbed=0;
    for(let i=0;i<=240;i++){
      const t=i/240,weight=smootherstep(0,1,t);
      const tilt=smootherstep(-.13,.94,t);
      const p={...POSE.stand,turn:.71+.265*tilt,lean:.138*tilt,head:.13,
        reachK:1+(.287+.407*tilt)*weight,reachKF:1+(.286+.396*tilt)*weight};
      const lift={clear:[-129*face,-95],over:[31*face,-91]};
      const opt={weight,other:second,lead:.116};
      const q=grasp(actor,[0,0],p,actor.toolbox,marked,o,{...opt,via:lift,otherVia:via});
      const j=actor.joints(0,0,q.pose,q.opts);
      const mark=q.prop.part('seal',18,[-46*face,0]);
      const crosses=(h)=>overlaps([mark],actor.bounds(0,0,h.pose,h.opts).filter(k=>/^(paw|finger|tip)/.test(k.name)));
      assert.deepEqual(crosses(q),[],'seal at '+i);
      assert.deepEqual(checkArms(j,last,{step:.12}),[],'lift at '+i);
      assert.deepEqual(stand.crossings(actor.bounds(0,0,q.pose,q.opts)),[]);
      last=j;
      if(i===240){
        close(dist(q.prop.pivot,j.grip),0);
        close(dist(q.prop.point(second),j.gripF),0);
      }
      if(crosses(grasp(actor,[0,0],p,actor.toolbox,marked,o,{...opt,via})).length)rubbed++;
    }
    assert.ok(rubbed>0);
  }
  // Dropping one wrist before the other used to catch a curled
  // fingertip, even with a clear space between the paw centres.
  const small = new Squirrel({ ...CAST.amber, slim: .80 });
  for (const face of [1, -1]) for (const lean of [-.32, .22]) for (let i = 0; i <= 60; i++) {
    const p = { ...POSE.stand, lean, turn: 1,
      armN: { ...POSE.stand.armN, relax: 1 },
      armF: { ...POSE.stand.armF, relax: i / 60 },
    };
    const o = { view: 'front', face };
    assert.deepEqual(checkHands(small.bounds(0, 0, p, o)), []);
    assert.deepEqual(checkArms(small.joints(0, 0, p, o)), []);
  }
  // A crossing has two layers. The hands miss one another, then
  // each rests against the other sleeve. A raised arm used to
  // reverse by half a turn in one sample on its way to this pose.
  for (const face of [-1, 1]) {
    const squirrel = new Squirrel({ ...CAST.amber, slim: face === 1 ? .84 : 1.17 });
    const o = { view: 'front', face };
    const folded = { ...POSE.stand, turn: 1, foldArms: 1 };
    const parts = squirrel.bounds(0, 0, folded, o);
    for (const side of ['N', 'F']) {
      const palm = parts.filter(b => /^(paw|finger|tip)/.test(b.name) && b.name.endsWith(side));
      const sleeve = parts.filter(b => /arm/.test(b.name) && !b.name.endsWith(side));
      assert.ok(overlaps(palm, sleeve).length, 'floating hand on the fold');
    }
    for (const start of [POSE.stand, POSE.point, POSE.cheer, POSE.startled]) {
      for (const line of [
        u => poseKeys(u, [[0, start], [1, folded]], .91),
        u => mixPose(folded, start, u),
      ]) {
        let last;
        for (let i = 0; i <= 120; i++) {
          const { joints, parts } = squirrel.guides(0, 0, line(i / 120), o);
          assert.deepEqual(checkHands(parts), []);
          assert.deepEqual(checkArms(joints, last, { step: .18 }), []);
          last = joints;
        }
      }
    }
    const held = { ...POSE.stand, turn: 1, reachN: [117, -154] };
    assert.deepEqual(squirrel.joints(0, 0, { ...held, foldArms: 1 }, o), squirrel.joints(0, 0, held, o));
  }
  // The shoulder and wrist turn on different beats. Keep the arc
  // clear of the muzzle in profile and of the cheek in a turn.
  {
    const scout = new Squirrel({ ...CAST.coral, slim: .84, head: 1.12 });
    for (const view of ['front', 'side']) for (const arm of ['N', 'F']) {
      const o = { view, face: arm === 'N' ? -1 : 1 };
      const base = { ...POSE.stand, lean: .135, turn: view === 'front' ? .72 : 0 };
      const wave = t => wavePaw(base, t, 1, arm);
      const repeated = wave(1.84);
      assert.equal(wave(1), base);
      assert.equal(wave(3.39), base);
      let last, shoulderArc = 0, separation = 0;
      const initial = armOf(scout.joints(0, 0, base, o), arm);
      for (let i = 0; i <= 288; i++) {
        const { joints, parts } = scout.guides(0, 0, wave(1 + i / 120), o);
        assert.deepEqual(checkArms(joints, last, { step: .14 }), []);
        assert.deepEqual(checkHands(parts, view === 'side'), []);
        const angle = armOf(joints, arm);
        shoulderArc = Math.max(shoulderArc, Math.abs(angle.shoulder - initial.shoulder));
        separation = Math.max(separation, i > 80 && i < 190 ? Math.abs(angle.wrist) : 0);
        last = joints;
      }
      assert.ok(shoulderArc > .8 && separation > .25);
      assert.deepEqual(wave(1.84), repeated);
    }
    const o = { view: 'front' }, p = { ...POSE.stand, reachN: [135, -152] };
    assert.equal(wavePaw(p, .8, 0), p);
    const grip = q => scout.joints(0, 0, q, o).pawN;
    assert.deepEqual(grip(wavePaw(p, .8, 0, 'F')), grip(p));
    assert.deepEqual(grip({ ...p, armN: { ...p.armN, flex: .45 } }), grip(p));
  }
  // The free hand stays below the one pointing across the chest.
  // When a breath lifts one shoulder, adjusting the relaxed wrist
  // as though both paws were at rest made them cross briefly.
  {
    const speaker = new Squirrel({ ...CAST.amber, head: .936 });
    const p = { ...POSE.stand, turn: 1, lean: .277, sy: 1.104,
      armF: { ...POSE.stand.armF, across: true, slide: [-9, 12] },
      armN: { sh: -.242, el: .61, rot: -.372, idle: .921, ab: .248, relax: .988, curl: .785 },
    };
    for (const face of [-1, 1]) for (let i = 0; i <= 120; i++) {
      const o = { view: 'front', face, scale: 1.25 };
      const q = speaker.indicate(0, 0, face * 261, -221, o, alive(p, 2 + i / 120, 41), 1, {
        arm: 'F', stretch: 1.615, extent: .986, maxDrop: .472,
      });
      assert.deepEqual(checkHands(speaker.bounds(0, 0, q, o)), []);
    }
  }
  // A short, half-open gesture can come closer to the jaw than
  // full extension. Follow the whole arc, including a tilted head.
  for (const face of [1, -1]) for (const [x, y, lean, head] of [[58, -160, .068, -.175], [155, -275, .296, .213]]) {
    const s = new Squirrel({ ...CAST.amber, slim: 1.17, head: 1.15 });
    const o = { view: 'front', face };
    const p = { ...POSE.stand, lean, head, turn: 1, armF: { ...POSE.stand.armF, across: true } };
    let last;
    for (let i = 0; i <= 180; i++) {
      const q = s.indicate(0, 0, face * x, y, o, p, i / 180, { arm: 'F' });
      const j = s.joints(0, 0, q, o);
      assert.deepEqual(checkHands(s.bounds(0, 0, q, o)), [], 'near sign ' + [x, face, i]);
      assert.deepEqual(checkArms(j, last), []);
      last = j;
    }
  }
  // The arm clears the resting paw before straightening across the
  // chest. Check the entire stroke, both hands, including a deep lean.
  const cheek = [
    { name: 'muzzle', a: [23, 41], r: 11 },
    { name: 'forearmF', a: [34, 31], b: [53, 41], r: 6 },
    { name: 'tipF', a: [72, 29], r: 6 },
  ];
  assert.deepEqual(checkHands(cheek), []);
  assert.deepEqual(checkHands(cheek, false, 'N'), []);
  for (const side of [true, 'F'])
    assert.deepEqual(checkHands(cheek, true, side), ['forearmF overlaps muzzle']);
  assert.deepEqual(checkHands([{name:'pawF',a:[2,9],r:2},{name:'tipN',a:[2,8],r:1}]),
    ['tipN overlaps pawF']);
  assert.deepEqual(checkHands([{name:'head',a:[0,4],r:5},{name:'pawN',a:[2,8],r:1}]),
    ['pawN overlaps head']);
  for (const slim of [.855, 1.18]) for (const arm of ['N','F']) {
    const subject=new Squirrel({...CAST.amber,slim});
    const side=arm==='F'?1:-1;
    for (const turn of [0,.5,1]) for (const lean of [-.16,.237]) for(const y of [-26,-699]) {
      const opt={view:'front',face:slim<1?-1:1};
      const p={...POSE.stand,turn,lean};
      p['arm'+arm]={...p['arm'+arm],across:true};
      let last;
      for(let i=0;i<=120;i++){
        const q=subject.indicate(0,0,opt.face*side*388,y,opt,p,smootherstep(0,120,i),{arm});
        const j=subject.joints(0,0,q,opt);
        assert.deepEqual(checkHands(subject.bounds(0,0,q,opt)),[],
          'point '+[slim,arm,turn,lean,y,i]);
        assert.deepEqual(checkArms(j,last),[]);
        last=j;
      }
    }
  }
  // A target closer than the full extension. The finger can graze
  // a tilted jaw half-way through the lift even when both ends pass.
  for (const arm of ['N','F']) for (const head of [-.175,.175]) {
    const o={view:'front'};
    const p={...POSE.stand,turn:1,lean:arm==='N'?-.21:.24,head};
    p['arm'+arm]={...p['arm'+arm],across:true};
    const wide=new Squirrel({...CAST.amber,slim:1.17,head:1.15});
    for(let i=0;i<=120;i++){
      const q=wide.indicate(0,0,arm==='N'?-98:122,-665,o,p,i/120,{arm});
      assert.deepEqual(checkHands(wide.bounds(0,0,q,o)),[]);
    }
  }
  // A star crosses both shoulders in two seconds. Explicit gestures
  // withdraw on the same arm. In auto the other paw takes over.
  for (const face of [-1,1]) for (const turn of [0,1]) {
    const opt={view:'front',face};
    const rest={...POSE.stand,turn};
    for (const arm of ['auto','N','F']) for(const y of [-567,-209,10]) {
      let prev;
      for (let i=0;i<=480;i++) {
        const x=face*(2*i-480);
        const q=actor.indicate(0,0,x,y,opt,rest,1,{arm});
        const j=actor.joints(0,0,q,opt);
        const at=[face,turn,arm,i,y].join(' ');
        assert.deepEqual(checkHands(actor.bounds(0,0,q,opt)),[],at);
        assert.deepEqual(checkArms(j,prev,{step:.18}),[],at);
        if(prev)assert.ok(Math.max(dist(j.tip,prev.tip), dist(j.tipF,prev.tipF))<18,at);
        if(i===0)assert.equal(q.pointF??0,arm==='N'?0:1);
        if(i===480)assert.equal(q.pointN,arm==='F'?0:1);
        prev=j;
      }
    }
    const crossed={...rest,armF:{...rest.armF,across:true}};
    assert.equal(actor.indicate(0,0,face*548,-198,opt,crossed).pointF,1);
    const held={...rest,reachN:[140,-167]};
    const free=actor.indicate(0,0,-face*578,-279,opt,held);
    assert.equal(free.reachN,held.reachN);
    assert.equal(free.pointF,1);
    const both={...held,reachF:[-140,-167]};
    assert.equal(actor.indicate(0,0,-face*480,-275,opt,both),both);
    // The resting paw makes room for the other, unless its pose says how far it hangs. Even 0 keeps it there.
    for(const across of [true,undefined]){
      const pose={...rest,armN:{...rest.armN,across}},placed={...pose,armF:{...pose.armF,relax:0}},mark=[face*(across?-548:548),-198];
      assert.ok(actor.indicate(0,0,...mark,opt,pose,1,{arm:'N'}).armF.relax>(across?.5:.1));
      assert.deepEqual(actor.indicate(0,0,...mark,opt,placed,1,{arm:'N'}).armF,placed.armF);
    }
  }
  const sleeve=[{name:'sleeve',a:[-90,4],b:[50,4],r:20}];
  const fringe=[{name:'ear',a:[0,-64],b:[0,58],r:16}];
  const pair=[['sleeve','ear']];
  assert.deepEqual(overlaps(sleeve,fringe),pair);
  assert.deepEqual(overlaps(sleeve,[{...fringe[0],a:[86,-64],b:[86,58]}]),[]);
  assert.deepEqual(overlaps(sleeve,[{...fringe[0],a:[85,-64],b:[85,58]}]),pair);
  const friend = new Cutout(1.2);
  assert.deepEqual(overlaps(sleeve,fringe,card,friend),pair);
  friend.mesh.position.z = .0001;
  assert.deepEqual(overlaps(sleeve,fringe,card,friend),[]);
  for(let i=1;i<=48;i++) {
    // Two circles on different tilted drawings. The intersection of
    // the planes cuts a chord on each. Check both directions against
    // the chord lengths, including near-parallel and grazing cases.
    const k=friend.mesh.scale.x/card.mesh.scale.x;
    const a=[{name:'sleeve',a:[12,0],r:15}];
    const b=[{name:'ear',a:[5,0],r:13}];
    friend.mesh.rotation.y=Math.PI*i/49;
    for(const gap of [-.01,0,.01]){
      friend.mesh.position.set(0,(9+12*k+gap)*card.mesh.scale.x,0);
      assert.deepEqual(overlaps(a,b,card,friend),gap<0?pair:[]);
      assert.deepEqual(overlaps(b,a,friend,card),gap<0?[['ear','sleeve']]:[]);
      assert.deepEqual(overlaps(sleeve,fringe,card,friend),pair);
    }
  }
  // Tip a second drawing through the width of the first. At x=2
  // the tapered stroke reaches y=2.75, well outside its narrow end.
  const stud = [{name:'stud',a:[0,0],r:.25}];
  const sxCard = card.mesh.scale.x, pegR = .25 * friend.mesh.scale.x;
  for (let i=1;i<32;i++) {
    friend.mesh.rotation.y = Math.PI*i/32;
    for (const gap of [-.002,0,.002]) {
      friend.mesh.position.set(2*sxCard, -(2.75+gap)*sxCard-pegR, 0);
      assert.deepEqual(overlaps(blade,stud,card,friend),gap<0?[['blade','stud']]:[]);
      assert.deepEqual(overlaps(stud,blade,friend,card),gap<0?[['stud','blade']]:[]);
    }
  }
  friend.mesh.position.set(.31,0,0);
  friend.mesh.rotation.y=Math.PI/2;
  assert.deepEqual(overlaps(sleeve,fringe,card,friend),[]);
  friend.dispose();
  close(card.actor(CAST.amber).atlas.res, .5*1.08);
  const ink = card.mesh.children[0];
  assert.equal(ink.material.colorWrite,false);
  assert.equal(ink.material.transparent,false);
  assert.equal(ink.geometry,card.mesh.geometry);
  assert.equal(ink.material.map,card.image.texture);
  let freed=0;
  ink.material.addEventListener('dispose',()=>freed++);
  const glow=new Cutout(.5,{ occlude:false, size:[210,100], origin:[30,40] });
  assert.equal(glow.mesh.children.length,0);
  assert.deepEqual(glow.clipped([{name:'rim',a:[-21,30],r:9},{name:'out',a:[-10,0],b:[180,32],r:2}]),['out']);
  assert.deepEqual(glow.clipped([{name:'rim',a:[-21,30],r:9}],1),['rim']);
  const paint = [{ name:'paint', a:[-28,0], b:[175,0], r:1, endRadius:6 }];
  assert.deepEqual(glow.clipped(paint), ['paint']);
  assert.deepEqual(glow.clipped([{ ...paint[0], endRadius: 4 }]), []);
  // The open wing at mid-flight and a tapered lamp held beyond
  // the paw decide the crop. Keep the margin after texel rounding.
  {
    const crop=new DrawingBounds();
    assert.throws(()=>crop.fit(),/Measure/);
    const wing={name:'wing',a:[0,0],r:1100,outline:[[-11,-7.6],[2,-6],[3,5],[-8,5.7]]};
    crop.add([wing]);
    assert.deepEqual(crop.fit(),{size:[54,54],origin:[31,28],res:1});
    assert.throws(()=>crop.fit({res:0}),/positive/);
    assert.throws(()=>crop.fit({margin:-1}),/margin/);
    const measure=new DrawingBounds();
    const lifted=t=>({name:'antenna',a:[-3,0],r:4,b:[79,-666*Math.sin(Math.PI*t)],endRadius:13});
    rehearse(0,1,(t,check)=>check(actor,alive(POSE.sit,t,9),{card:glow,measure,extra:[lifted(t)]}));
    for(const res of [.16,.5,.668,1,1.3,1.587,2]) {
      const o=measure.fit({margin:18,res});
      assert.equal(o.origin[1],697);
      const small=new Cutout(1.8,o);
      for(let i=0;i<=240;i++){
        const t=i/240;
        const parts=actor.bounds(0,0,alive(POSE.sit,t,9));
        assert.deepEqual(small.clipped([...parts,lifted(t)],18),[]);
      }
      small.dispose();
    }
  }
  glow.dispose();
  // The route skirts a post. Compare every planted foot to its own
  // mark in world space with a moving perspective camera.
  const post = new Solid([-.34,0,-1.7],[.34,3,-1.3]);
  const route = Path.through([{x:0,y:-4},{x:1.4,y:-1.53},{x:1.1,y:0},{x:.74,y:1.2}]);
  assert.ok(post.blocks(Path.line({x:0,y:-4},{x:0,y:1.2}),.55));
  assert.ok(!post.blocks(route,.55));
  const eye = new T.PerspectiveCamera(34,16/9,.02,60);
  const s=card.mesh.scale.x;
  let plants=0;
  // Reverse the whole route and have the same actor turn and
  // wave back over one shoulder. Check both feet between frames.
  const retreat = Path.through([{x:.74,y:1.2},{x:1.1,y:0},{x:1.4,y:-1.53},{x:0,y:-4}]);
  for (const [view, path] of [['front', route], ['away', retreat]] as const) {
    const stance = actor.joints(0, 0, POSE.stand, { view });
    for (let i = 0; i <= 960; i++) {
      const t = i / 240;
      eye.position.set(1.74 * Math.sin(t), 1.92 + .18 * t, 6.582 - t * .18);
      eye.lookAt(.7, .87, -1);
      eye.updateMatrixWorld();
      card.upright(eye);
      const p = card.walk(actor, path, eye, t, 0, 4, { view });
      const pose = view === 'away' ? wavePaw({ ...p, turn: t / 4 }, t, 1.04) : p;
      const j = actor.joints(0, 0, alive(pose, t), { view });
      const run = walkTo(t, 0, 4, 0, path.len, s);
      for (const id of ['N', 'F']) {
        const plant = run.pose['plant' + id];
        const step = path.at(run.x + (plant?.[0] ?? 0) * s);
        const lift = run.pose['step' + id];
        const pos = new T.Vector3(step.x + s * stance['heel' + id][0], lift * s, step.y).project(eye);
        const shown = card.point(j['heel' + id]).project(eye);
        close(pos.x, shown.x);
        close(pos.y, shown.y);
        if (!lift) plants++;
      }
    }
  }
  assert.ok(plants > 800, 'check a mix of planted and lifted feet');
  const parent = new T.Group();
  parent.position.set(.19, -.32, 1.07);
  parent.rotation.y = .64;
  parent.scale.setScalar(1.11);
  parent.add(card.mesh);
  // A support stands on its origin. Putting a .45 deck at -.225
  // buries both feet by half its height on a walk at local Y=0.
  {
    const deck = new T.Mesh(new T.BoxGeometry().translate(0,.5,0));
    deck.scale.set(12,.45,14);
    deck.position.y = -.225;
    parent.add(deck);
    const box = Solid.of(deck);
    const support = { get solid() { return box.follow(deck) } };
    const view = 'away' as const;
    const checkAt = (height: number) => rehearse(0,.01,(t,check) => {
      const p = card.walk(actor,retreat,eye,t,0,4,{view,ground:height});
      check(actor,p,{card,draw:{view},floor:support.solid});
    });
    assert.throws(() => checkAt(0), /heelN off floor, heelF off floor/);
    assert.throws(() => checkAt(.45), /heelN off floor/);
    checkAt(.225);
    assert.throws(() => box.topAt(NaN,0), /outside/);
    assert.throws(() => box.topAt(30,0), /outside/);
    assert.throws(() => new Solid([0,0],[1,1]).topAt(.5,0), /world box/);
    // Move and tilt the deck inside a second moving frame. Compare
    // each sole to the original box coordinates, independently of
    // both the height calculation and the rehearsal contact test.
    for (let i=0;i<=480;i++) {
      const t = i/120;
      parent.rotation.y = .42*Math.cos(t);
      deck.position.y = -.45+.14*Math.sin(2*t);
      deck.rotation.set(.11*Math.sin(t),.3*Math.cos(t),.097*Math.cos(2*t));
      card.upright(eye);
      const draw = i%2 ? {view} : {view:'front' as const};
      const p = card.walk(actor,retreat,eye,t,0,4,{...draw,ground:i%2?support:support.solid});
      const n = new T.Vector3(0,1,0).transformDirection(deck.matrixWorld);
      close(card.up.distanceTo(n),0);
      for (const sole of card.soles) {
        const local = deck.worldToLocal(sole.ground.clone());
        close(local.y,1);
        assert.ok(Math.max(Math.abs(local.x),Math.abs(local.z))<.5);
        close(sole.normal.distanceTo(n),0);
        close(box.topAt(sole.ground.x,sole.ground.z),sole.ground.y);
        assert.ok(box.onTop(sole.ground));
        if (sole.lift <= 1e-7) assert.ok(box.onTop(sole.at));
      }
      assert.ok(p.frontSoles);
    }
    deck.rotation.set(0,0,Math.PI/2);
    assert.throws(() => card.walk(actor,retreat,eye,0,0,4,{view,ground:support}), /upward/);
    parent.remove(deck);
    deck.geometry.dispose();
    deck.material.dispose();
  }
  // The same marks on a moving, inclined platform. Sample the support
  // height at each planted sole, not just at the centre of the body.
  const ramp = (x:number,z:number) => .15*x - .075*z;
  const stance = actor.joints(0, 0, POSE.stand, {view:'front'});
  for (let i=0;i<=240;i++){
    const t = i/60;
    parent.position.y=.42*Math.sin(t);
    parent.rotation.y=.43*Math.cos(t);
    card.upright(eye);
    const p=card.walk(actor,route,eye,t,0,4,{view:'front',ground:ramp});
    const j=actor.joints(0,0,alive(p,t),{view:'front'});
    const run=walkTo(t,0,4,0,route.len,s);
    for(const id of ['N','F']){
      const plant=run.pose['plant'+id];
      const step=route.at(run.x+(plant?.[0]??0)*s);
      const x=step.x+s*stance['heel'+id][0];
      const at=parent.localToWorld(new T.Vector3(x,ramp(x,step.y)+s*run.pose['step'+id],step.y)).project(eye);
      const mark=card.soles[id==='N'?0:1];
      const floor=parent.localToWorld(new T.Vector3(x,ramp(x,step.y),step.y));
      close(mark.ground.distanceTo(floor),0);
      close(mark.at.clone().project(eye).distanceTo(at),0);
      const surfaceUp = new T.Vector3(-.15,1,.075).normalize().applyQuaternion(parent.quaternion);
      close(mark.normal.distanceTo(surfaceUp),0);
      close(card.up.distanceTo(surfaceUp),0);
      close(mark.lift,run.pose['step'+id]);
      const q=card.point(j['heel'+id]).project(eye);
      close(q.x,at.x);close(q.y,at.y);
    }
  }
  const partner = new Squirrel({ ...CAST.amber, stanceTurn: .86 });
  const feet = partner.stance('front');
  for (let i = 0; i <= 96; i++) {
    const t = i / 24;
    parent.rotation.y = .2 + .3 * Math.cos(t);
    card.upright(eye);
    const p = card.walk(partner, route, eye, t, 0, 4, { view: 'front', ground: ramp });
    const j = partner.joints(0, 0, { ...p, turn: i / 96 }, { view: 'front' });
    const run = walkTo(t, 0, 4, 0, route.len, s);
    for (const [index, id] of ['N', 'F'].entries()) {
      const step = route.at(run.x + (run.pose['plant' + id]?.[0] ?? 0) * s);
      const x = step.x + feet[index] * s;
      const mark = parent.localToWorld(new T.Vector3(x, ramp(x, step.y), step.y));
      close(card.soles[index].ground.distanceTo(mark), 0);
      const target = card.soles[index].at.clone().project(eye), heel = card.point(j['heel' + id]).project(eye);
      close(heel.x, target.x);
      close(heel.y, target.y);
    }
  }
  // In profile the leg joint sits above the floor. Its two different
  // ankle heights put both actual soles on the same support line.
  for(const face of [1,-1]){
    const route=Path.line({x:-face*.8,y:-2},{x:face*.8,y:-1.2});
    for(let i=0;i<=360;i++){
      const t=i/120;
      parent.position.y=.14*Math.sin(t);
      parent.rotation.y=.24*Math.cos(t);
      eye.position.set(.86*Math.sin(t),1.92+.18*t,6.582-t*.18);
      eye.lookAt(.7,.87,-1);eye.updateMatrixWorld();
      card.upright(eye);
      const o={view:'side',face,ground:ramp};
      const p=card.walk(actor,route,eye,t,0,3,o);
      const j=actor.joints(0,0,alive(p,t),o);
      for(const id of ['N','F']){
        const mark=card.soles[id==='N'?0:1];
        if(mark.lift>1e-7)continue;
        const xy=card.project(eye,mark.ground);
        const end=parent.worldToLocal(mark.ground.clone());
        end.x+=face*54*s; end.y=ramp(end.x,end.z);
        const v=card.project(eye,parent.localToWorld(end));
        close(j['sole'+id][0],xy[0],.01);
        close(j['sole'+id][1],xy[1],.01);
        close(p['foot'+id],Math.atan2(v[1]-xy[1],face*(v[0]-xy[0])),.0001);
      }
    }
    assert.equal(POSE.stand.footN,0);
    assert.equal(POSE.stand.footF,0);
  }
  // He turns on the way, or once he is there, on the level, on a slope or over a hill. The mark of each foot stays on the
  // floor right under the foot as he is drawn, and neither it nor its height, which fades the shadow, moves faster than a
  // foot can. The moment the turn begins or ends changes none of what the floor and a reflection in it are told.
  {
    const deck = new T.Group(), feet = new Cutout(1.8), lens = new T.PerspectiveCamera(30, 16 / 9, .1, 100), draw = (face) => ({ view: 'front', face });
    deck.position.set(.1, -.05, .2); deck.rotation.y = .14; deck.scale.setScalar(1.05); deck.add(feet.mesh);
    lens.position.set(1.1, 1.9, 7.5); lens.lookAt(.2, .8, 0); lens.updateMatrixWorld();
    feet.upright(lens);
    let turns = 0;
    for (const view of ['side', 'front']) for (const face of [1, -1]) for (const [land, ground] of Object.entries({ level: () => 0, slope: (x, z) => .12 * (x - .5 * z), hill: (x, z) => .1 * x * x + .04 * z })) for (const from of [0, 2]) {
      const who = new Squirrel({ ...CAST.amber, stanceTurn: land === 'level' ? 0 : .86 }), at = [.9, 1.62, 3.3, 3.45][turns++ % 4], what = `${view} walk on a ${land}, turn ${from} to ${2 - from} at ${at}: `;
      const way = view === 'side' ? Path.line({ x: -1.4 * face, y: -.4 }, { x: 1.4 * face, y: .2 }) : Path.line({ x: .4, y: -2.2 }, { x: -.3, y: 1 });
      const act = (t) => {
        const went = feet.walk(who, way, lens, t, .4, 3.4, { view, face, ground }), p = alive(turnTo({ ...(view === 'side' ? fromSide(went) : went), turn: from }, t, at, 2 - from), t, 7);
        feet.follow(who, p, draw(face));
        return p;
      };
      const told = (t) => {
        const round = view === 'side' && act(t).turn >= 2, { plantBias, plantN, plantF } = feet.footUniforms();
        return [...(round ? [plantF, plantN] : [plantN, plantF]).flatMap(({ value: { x, y, z, w } }) => [x, y, 1e5 * z, 100 * w]), 1e5 * plantBias.value];
      };
      for (const edge of [at, at + .8]) { const a = told(edge - 1e-7), b = told(edge + 1e-7); assert.ok(a.every((v, k) => Math.abs(v - b[k]) < .01), what + 'the feet change at ' + edge + ': ' + a + ' to ' + b); }
      let last;
      for (let i = 0; i <= 960; i++) {
        const t = i / 240, p = act(t);
        assert.deepEqual(who.checkFeet(0, 0, p, draw(face)), [], what + t);
        // (once he is in profile a side walk's marks go by the profile's names)
        const j = who.joints(0, 0, p, draw(face)), swap = view === 'side' && p.turn >= 2;
        const now = ['N', 'F'].map((id, k) => {
          const mark = feet.soles[swap ? 1 - k : k], [x, y] = feet.project(lens, mark.at), local = deck.worldToLocal(mark.ground.clone());
          const off = Math.min(...['heel', 'sole'].map((part) => Math.hypot(j[part + id][0] - x, j[part + id][1] - y)));
          assert.ok(off < .05, what + id + ' is ' + off.toFixed(1) + ' off its mark at ' + t);
          // (a reflection meets the foot there: the room the foot gets in front of the floor is taken back)
          const { plantBias, ...plants } = feet.footUniforms(), [paper, step] = [feet.point([x, y]), mark.at].map((v) => v.clone().applyMatrix4(lens.matrixWorldInverse).z);
          close(plants['plant' + 'NF'[swap ? 1 - k : k]].value.z + plantBias.value, .5 * lens.projectionMatrix.elements[14] * (paper / step - 1), 1e-9);
          close(local.y, ground(local.x, local.z));
          return [local.divideScalar(feet.mesh.scale.x), mark.lift] as const;
        });
        for (const k of last ? [0, 1] : []) assert.ok(now[k][0].distanceTo(last[k][0]) < 8 && Math.abs(now[k][1] - last[k][1]) < 8, what + 'a mark jumps at ' + t);
        last = now;
      }
    }
    // A rehearsal asks the floor under those marks. Turned to us before he sets off, he has a heel out past this edge.
    feet.mesh.removeFromParent();
    const seen = new T.PerspectiveCamera(45, 16 / 9, .1, 100), route = Path.line({ x: 0, y: 0 }, { x: 2, y: 0 });
    seen.position.set(0, 2, 4); seen.lookAt(0, 0, 0); seen.updateMatrixWorld();
    feet.upright(seen);
    const stands = (edge, end = .9) => {
      const floor = new Solid([edge, -.3, -1.5], [3.9, 0, 1.5]);
      try { rehearse(0, end, (t, check) => check(actor, turnTo({ ...fromSide(feet.walk(actor, route, seen, t, 1.3, 3.1, { ground: floor })), turn: 0 }, t, .5), { floor, card: feet, draw: draw(1) })); return ''; } catch (e) { return e.message; }
    };
    assert.match(stands(-.1), /heelF off floor/);
    assert.equal(stands(-.6), '');
    // Somebody who never walked has no marks to bring round.
    const still = new Cutout(1.8), plain = JSON.stringify(still.footUniforms());
    still.follow(actor, POSE.stand, draw(1));
    assert.equal(JSON.stringify(still.footUniforms()), plain);
    still.dispose();
    // A sample starts as a frame does. The marks of a walk before it say nothing about this one.
    assert.throws(() => rehearse(0, .01, (t, check) => { if (!t) feet.walk(actor, route, seen, 0, 1, 2); check(actor, POSE.stand, { floor: new Solid([-9, -1, -9], [9, 0, 9]), card: feet }); }), /0.00417 s: .*Check the floor after card.walk/);
    feet.dispose();
  }
  // A rider working a control on a moving bench. The seat and the
  // axle travel in the vehicle, the hand and soles in the drawing.
  {
    const seat=new T.Mesh(new T.BoxGeometry(3.4,.22,1.4));
    seat.position.y=-.11;
    parent.add(seat);
    const pad=Solid.of(seat), axle=[194,-17], socket=[0,125];
    card.mesh.position.set(0,0,0);
    card.mesh.rotation.set(0,0,0);
    const start=actor.joints(0,0,actor.onSeat(POSE.sit));
    const inCar=([x,y])=>parent.localToWorld(new T.Vector3(s*x,-s*y,0));
    rehearse(0,1.8,(t,check)=>{
      const a=Math.sin(t*4);
      parent.rotation.set(0,.47*Math.sin(t),.11*a);
      parent.position.set(t,.26*a,-.91*t);
      const base=actor.onSeat(alive({...POSE.sit,lean:.135+.16*a,head:-.13,reachK:1.21,armF:POSE.tap.armF},t,28));
      const angle=.385*a;
      const {pose,opts,prop}=grasp(actor,[0,0],base,actor.toolbox,axle,{},{socket,angle,toward:[1,0]});
      const grip=inCar([axle[0]+125*Math.sin(angle),axle[1]-125*Math.cos(angle)]);
      const lock={grip,soleN:inCar(start.soleN),soleF:inCar(start.soleF)};
      const shaft=prop.part('control',8,[0,38],socket);
      const {parts}=check(actor,pose,{card,draw:opts,against:{pad:pad.follow(seat)},lock,extra:[shaft]});
      close(card.point(prop.point(socket)).distanceTo(inCar(axle)),0);
      assert.deepEqual(overlaps(parts.filter(p=>!['control','pawN','fingerN'].includes(p.name)),[shaft]),[]);
    });
    seat.removeFromParent();
    parent.rotation.set(0,0,0);
    parent.position.set(.19,-.32,1.07);
  }
  parent.position.y=-.32;
  parent.rotation.y=.64;
  card.mesh.position.set(.43, -.06, -.93);
  const button = new T.Vector3(.5, .78, -.31);
  for (const lens of [new T.PerspectiveCamera(36, 16/9, .01, 80), new T.OrthographicCamera(-4, 4, 2, -2)]) {
    for (const x of [1, -3, 0, 2, -1, 1]) {
      lens.position.set(x, 2, 5);
      lens.lookAt(0, 1, -2);
      card.upright(lens);
      const flat = card.project(lens, button);
      const b = card.point(flat).project(lens), p = button.clone().project(lens);
      close(b.x, p.x); close(b.y, p.y);
      close(card.point([0, 0]).distanceTo(card.mesh.getWorldPosition(new T.Vector3())), 0);
      close(card.point([120, 0]).y, card.point([-120, 0]).y);
      close(card.point([0, 0]).distanceTo(card.point([0, -520])), 1.8 * 1.11);
    }
  }
  // A carried mark that merely lines up through the lens can penetrate
  // the surface. Turn the actor about its foot, and check in world space.
  const box = new T.Mesh(new T.BoxGeometry(.8,1.4,.64));
  const solid = Solid.of(box);
  const pressTrace = Solid.trace(), crossTrace = Solid.trace();
  for (let i=0;i<=120;i++) {
    const a = i/120;
    const base = card.point([0,0]);
    const d = .97+.035*Math.sin(a*3), angle = -.33+.53*a;
    box.rotation.y = angle;
    box.scale.x = 1+a*.5;
    box.position.copy(base).add(new T.Vector3(d+.4*box.scale.x,0,0).applyQuaternion(box.quaternion));
    box.position.y += .72;
    solid.follow(box);
    const mark = solid.at(0,.57);
    const face=solid.surface([0,.57,.5],card,1);
    close(face.world.distanceTo(mark),0);
    close(face.normal[0],-1);close(face.normal[1],0);
    const p = pin(actor,[0,0],{...POSE.tap,reachK:1.33},face);
    const j = actor.joints(0,0,p);
    close(card.point(j.tip).distanceTo(mark),0);
    assert.deepEqual(pressTrace(solid,{tip:j.tip},card),[]);
    const beyond = card.local(solid.at(i % 2 ? 1.5 : -.5,.57));
    assert.deepEqual(crossTrace(solid,{cross:beyond},card),i?['cross']:[]);
    if (!i) {
      assert.doesNotThrow(()=>rehearse(0,0,(_,check)=>check(actor,p,{card,against:{button:solid},lock:{tip:face}})));
      assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,p,{card,lock:{tip:solid.at(0,.57,.51)}})),/tip off mark/);
      assert.throws(()=>rehearse(0,0,(_,check)=>check(actor,p,{card,margin:1e4})),/cropped/);
    }
    assert.deepEqual(solid.crossings(actor.bounds(0,0,p),card),[]);
    if (i === 0) {
      // A successful IK solve alone is insufficient. Move the prop too
      // close. A cut into the muzzle, then deeper into the cheek.
      box.position.lerp(base,.188);
      box.position.y = base.y + .72;
      solid.follow(box);
      const q = pin(actor,[0,0],p,card.local(solid.at(0,.57)));
      assert.ok(solid.crossings(actor.bounds(0,0,q),card).includes('muzzle'));
      box.position.lerp(base, .04);
      box.position.y = base.y + .72;
      solid.follow(box);
      const deeper = pin(actor,[0,0],p,card.local(solid.at(0,.57)));
      assert.ok(solid.crossings(actor.bounds(0,0,deeper),card).includes('head'));
      box.position.copy(base).add(new T.Vector3(d+.4*box.scale.x,.72,0).applyQuaternion(box.quaternion));
      solid.follow(box);
    }
    assert.ok(!solid.hits(mark));
    assert.ok(solid.hits(solid.at(.0001,.57)));
    assert.throws(() => card.local(solid.at(0,.57,.35)),/off the drawing plane/);
  }
  // A world box tilts toward and away from a hand that is drawn
  // on a plane. The in-plane pad must turn with the face's trace.
  const start=card.point([0,0]);
  for(let i=0;i<=96;i++){
    const angle=i/96*1.84-.92;
    box.rotation.set(.21,.173,angle);
    box.scale.set(1.2,.81,.97);
    box.position.copy(start).add(new T.Vector3(1.32,.73,.13));
    const surface=solid.follow(box).surface([0,.5,.37],card,1);
    const {point:[x,y], normal:[nx,ny]}=surface;
    close(nx*nx+ny*ny,1);
    close(card.point([x,y]).distanceTo(surface.world),0);
    assert.ok(!solid.hits(card.point([x+nx,y+ny])));
    assert.ok(solid.hits(card.point([x-nx,y-ny])));
    assert.ok(!solid.hits(card.point([x-ny,y+nx])));
    assert.deepEqual(solid.crossings([{name:'pad',a:[x+9*nx,y+9*ny],r:9}],card),[]);
    assert.deepEqual(solid.crossings([{name:'pad',a:[x+8.7*nx,y+8.7*ny],r:9}],card),['pad']);
  }
  box.geometry.dispose(); box.material.dispose();
  const out = {}, st = {
    out, lit: [], target(next: unknown) { this.out = next; },
    withCam(_: unknown, fn: Function) { fn(); }, withClip(_: unknown, fn: Function) { fn(); },
  };
  assert.throws(() => card.paint(st, () => { throw Error('paint test'); }), /paint test/);
  assert.equal(st.out, out);
  card.dispose();
  assert.equal(parent.children.length, 0);
  assert.equal(freed,1);
  for (const f of ['mirror.ts','lamp.ts','cord.ts','stir.ts','edges.ts']) await Bun.write(path.join(dir,'kit',f),Bun.file(path.join(kit,f)));
  const depth=path.join(dir,'kit/depth.ts');
  await Bun.write(depth,Bun.file(path.join(kit,'depth.ts')));
  const { DepthStage }=await import(depth);
  const stage=new DepthStage({W:1920,H:1080,renderer:{}},rig('city'));
  // A short orbit across the angle seam. The targets track a moving
  // set. Random access should land at the same angle, range and size.
  for (const i of [0, 120, 60, ...Array.from({length: 119}, (_, j) => (j * 41) % 119 + 1)]) {
    const u = i / 120;
    const end = new T.Vector3(13 - 6*u, 1 + u, 4 + 6*u);
    const start = new T.Vector3(2*u, 2, -2);
    const angle = (160 + 65*u) * Math.PI / 180;
    const pitch = (.4 - u * .9);
    const offset = (yaw: number, p: number, d: number) =>
      new T.Vector3(Math.sin(yaw)*Math.cos(p), Math.sin(p), Math.cos(yaw)*Math.cos(p)).multiplyScalar(d);
    const a = { from: start.clone().add(offset(160 * Math.PI/180, .4, 15)).toArray(), at: start };
    const b = { from: end.clone().add(offset(-135 * Math.PI/180, -.5, 3)), at: end.toArray(), fov: 21 };
    const before = [a.at.toArray(), b.from.toArray()];
    const target = start.clone().lerp(end, u);
    stage.arc(a, b, u);
    const z = 15 ** (1-u) * 3 ** u;
    close(stage.eye.position.distanceTo(target.clone().add(offset(angle,pitch,z))), 0);
    const m = stage.focusAt(target);
    close(m.x, 960); close(m.y, 540);
    const size = (f: number,d: number) => 540/(d * Math.tan(f * Math.PI/360));
    close(m.r, size(34,15) ** (1-u) * size(21,3) ** u);
    assert.deepEqual(before, [a.at.toArray(), b.from.toArray()]);
    stage.arc(b, a, 1-u);
    close(stage.eye.position.distanceTo(target.clone().add(offset(angle,pitch,z))), 0);
  }
  {
    const a = { from: [1,0,4], at: [1,0,0] };
    const b = { from: [1,0,-4], at: [1,0,0], fov: 41 };
    stage.arc(a, b, .5);
    close(stage.eye.position.distanceTo(new T.Vector3(1,0,0)),4);
    stage.arc(a, b, -1);
    assert.deepEqual(stage.eye.position.toArray(), a.from);
    stage.arc(a, b, 2);
    assert.deepEqual(stage.eye.position.toArray(), b.from);
    assert.throws(() => stage.arc(a,{...b, from:b.at}, .5), /depth range/);
    assert.throws(() => stage.arc({...a, from:[1,1,0]}, b, .5), /horizontally/);
    assert.throws(() => stage.arc(a, {...b, fov:0}, .5), /degrees/);
    assert.throws(() => stage.arc(a, b, NaN), /progress/);
  }
  // Follow one mark through a 2D / perspective overlap. Check the
  // centre and two rim points in three.js, separately from focusAt.
  const matchMark = new T.Vector3();
  const frame = { x: 1288, y: 361, r: 59 };
  for (let i = 0; i <= 480; i++) {
    const u = i / 480;
    const m = matchAt(u, from, to, { bow: -203 });
    const yaw = (u * 2 - 1) * Math.PI;
    const pitch = 1.39 * Math.cos(u * 8);
    const r = .19 + u * .513;
    matchMark.set(Math.sin(13 * u) * 3, u + .94, 8 - 21 * u);
    stage.frameOn(i % 2 ? matchMark.toArray() : matchMark, r, m, { yaw, pitch, fov: 27 + 32 * u });
    const world = stage.focusAt(matchMark, r);
    const flat = focusAt(matchCam(old, m, { depth: 1.9, rot: u }), old, 1.9);
    close(world.x, flat.x); close(world.y, flat.y); close(world.r, flat.r);
    for (const [dx,dy] of [[0,0],[1,0],[0,1]]) {
      const q = new T.Vector3(dx*r, dy*r, 0).applyQuaternion(stage.eye.quaternion).add(matchMark).project(stage.eye);
      close(960 * (1 + q.x), m.x + dx*m.r);
      close(540 * (1 - q.y), m.y - dy*m.r);
    }
    const dir = stage.eye.getWorldDirection(new T.Vector3());
    close(dir.x, -Math.sin(yaw) * Math.cos(pitch));
    close(dir.y, -Math.sin(pitch));
    close(dir.z, -Math.cos(yaw) * Math.cos(pitch));
  }
  assert.throws(() => stage.frameOn(matchMark, 0, frame), /positive/);
  assert.throws(() => stage.frameOn(matchMark, .1, frame, { pitch: Math.PI / 2 }), /pitch/);
  assert.throws(() => stage.frameOn(matchMark, .1, frame, { fov: 181 }), /field of view/);
  assert.throws(() => stage.frameOn(matchMark, 4000, frame), /depth range/);
  stage.view([0, 1, 6], [0, 1, 0]);
  assert.throws(() => stage.focusAt([0, 1, 10]), /depth range/);
  assert.throws(() => stage.focusAt([0, 1, 0], -1), /radius/);
  assert.throws(() => stage.air(2,0,'#003355'),/span/);
  stage.air([1,2,-4],5,'#ff0000');
  close(stage.world.fog.near,10);
  close(stage.world.fog.far,15);
  stage.air(3,8,'#ffffff');
  close(stage.world.fog.far,11);
  const backdrop=stage.drawing(72,[0,.37,-42],{backdrop:true,res:.75});
  const custom=stage.drawing(2.75,[1,0,-3],{size:[330,426], origin:[78,395]});
  assert.equal(backdrop.mesh.renderOrder,-30);
  assert.equal(backdrop.mesh.castShadow,false);
  assert.equal(backdrop.mesh.children.length,0);
  assert.equal(custom.mesh.children.length,1);
  close(backdrop.point([0,0]).distanceTo(new T.Vector3(0,.37,-42)),0);
  close(backdrop.point([960,0]).distanceTo(backdrop.point([-960,0])),72);
  close(custom.point([-78,0]).distanceTo(custom.point([252,0])),2.75);
  const art={w:200,h:150,ax:.37,ay:1,pad:6,u0:0,u1:1,v0:0,v1:1,srcMode:0,tex:new T.Texture()};
  // The driver's contact patch follows a tilting deck in local
  // units. A sloped walk supplies the world normal instead.
  {
    const deck=new T.Group();
    stage.world.add(deck);
    stage.softSpot=art;
    const driver=stage.cutout(520,[42,0,-90],{contact:180,steps:true,facing:'fixed'});
    deck.add(driver.mesh);
    const [{piece:patch},{piece:step}]=stage.footprints;
    for(let i=0;i<83;i++) {
      const k=(.88+i*.003)/260;
      deck.scale.setScalar(k);
      deck.position.set(i*.16,.3*Math.cos(i*.43),i*.011);
      deck.rotation.set(.37*Math.cos(i*.14),i*.12,.49*Math.sin(i*.17));
      driver.mesh.rotation.y=i*.068;
      driver.rest();
      stage.placeContacts();
      const up=new T.Vector3(0,1,0).applyQuaternion(deck.quaternion);
      const right=new T.Vector3(1,0,0).applyQuaternion(driver.mesh.quaternion).applyQuaternion(deck.quaternion);
      close(patch.position.distanceTo(driver.point([0,0]).addScaledVector(up,.0006)),0);
      close(patch.scale.x,180*k);
      close(patch.scale.y,.49*180*k);
      close(up.distanceTo(new T.Vector3(0,0,1).applyQuaternion(patch.quaternion)),0);
      close(right.distanceTo(new T.Vector3(1,0,0).applyQuaternion(patch.quaternion)),0);
      assert.ok(!step.visible);
      const foot=driver.soles[0];
      driver.up.set(.3,1,-.1).normalize();
      foot.normal.set(-.12,1,.34).normalize();
      foot.lift=0;
      foot.ground.set(i*.021,.71,1);
      stage.placeContacts();
      close(foot.normal.distanceTo(new T.Vector3(0,0,1).applyQuaternion(step.quaternion)),0);
      close(driver.up.distanceTo(new T.Vector3(0,0,1).applyQuaternion(patch.quaternion)),0);
      close(step.position.distanceTo(foot.ground.clone().addScaledVector(foot.normal,.0006)),0);
      close(step.scale.x,.273*520*k);
    }
  }
  // A cylindrical sky tracks yaw. Translation does not move a star.
  // Compare the required arc with camera rays sampled across the frame.
  const round = stage.panorama(art, 182, { level: .43, yaw: -.32 });
  assert.throws(() => stage.panorama(art, 361), /degrees/);
  assert.throws(() => stage.panorama(art, 90, {level:-1}), /eye level/);
  for (let i=0; i<32; i++) {
    const yaw = -.84 + i*.061, pitch = .945 * Math.sin(i*.28);
    stage.frameOn([5*i, 3-i*.43, -i*4], 2, {x:960,y:540,r:320}, {yaw,pitch,fov:44});
    const actual = stage.coverScale(round);
    const ray = new T.Raycaster();
    let need = 0;
    for (let u=-12;u<=12;u++) for(const v of [-1,1]) {
      ray.setFromCamera({x:u/12,y:v},stage.eye);
      const { x,y,z } = ray.ray.direction;
      const a = Math.atan2(x,-z)-.32;
      need=Math.max(need, 2*Math.abs(a), Math.abs(y)/(Math.hypot(x,z)*.75*(y>0?.43:.57)));
    }
    close(actual,need/(182*Math.PI/180));
    close(round.position.distanceTo(stage.eye.position),0);
  }
  stage.view([0,2,6],[0,2.4,8]);
  close(stage.coverScale(round),360/182);
  stage.view([0,2,6],[0,24,5]);
  assert.equal(stage.coverScale(round), Infinity);
  assert.throws(()=>stage.socket(round,[1,1]),/place/);
  // Follow a painted opening through the same camera as the cast.
  // Read UVs on the actual triangles. Include the inset on a full wrap.
  {
    const star = {x:122.305, y:43.754};
    const paint = {...art, u0:.07, u1:.86, v0:.1, v1:.978, data:star};
    const wrap = stage.panorama(paint,360,{level:.372, yaw:-.54});
    const deck = new T.Group(), actor = new Cutout(1.85);
    deck.add(actor.mesh);
    actor.mesh.position.set(.315,-1,0);
    assert.throws(()=>stage.sunlight(round),/painting/);
    assert.throws(()=>stage.sunlight(round,{at:[201,0]}),/painting/);
    assert.throws(()=>stage.sunlight(actor.mesh),/panorama/);
    for (const [sky,source] of [[wrap,paint],[round,art]] as const) {
      const sun = stage.sunlight(sky,sky===wrap ? {} : {at:[star.x,star.y]});
      assert.throws(()=>sun.on(actor,1.1),/sunlight/);
      const d = new T.Vector3(...sun.direction);
      close(d.length(),1);
      let active = 0;
      for (let i=0;i<72;i++) {
        const yaw = i*Math.PI/36;
        deck.rotation.set(.07*Math.sin(yaw*4), yaw, -.31*Math.cos(yaw));
        deck.scale.setScalar(.43+.98*i/72);
        deck.position.set(10*i,.11*i,6-i);
        const goal = deck.position;
        const start = goal.clone().add(new T.Vector3(0, .67, 6).applyQuaternion(deck.quaternion));
        stage.view(start,goal);
        sky.updateWorldMatrix(true,false);
        const hit = new T.Raycaster(start,d).intersectObject(sky)[0]!;
        const u = (hit.uv!.x-source.u0)/(source.u1-source.u0);
        const v = (hit.uv!.y-source.v0)/(source.v1-source.v0);
        close(u,(star.x+6)/212);
        close(v,(star.y+6)/162);
        const light=sun.on(actor).sources?.[0];
        if (!light) continue;
        active++;
        const dir = actor.point([light.x,light.y]).sub(start).normalize();
        close(dir.distanceTo(d),0);
        assert.equal(light.backlight,true);
      }
      assert.ok(active>29 && active<44);
      assert.equal(sun.on(actor,0).sources,undefined);
    }
    actor.dispose();
  }
  stage.view([0, 1, 6], [0, 1, 0]);
  const tower=stage.place(art,4,[1,0,3]);
  const flag=stage.place(art,1,[1,2,3],{facing:'camera'});
  {
    const a = [-2, 0, 0], b = new T.Vector3(2, 0, 0);
    assert.throws(() => stage.cord(art, 0, a, b), /width/);
    assert.throws(() => stage.cord(art, .12, a, b, { segments: 2.5 }), /segments/);
    assert.throws(() => stage.cord(art, .12, a, b, { sag: Infinity }), /sag/);
    const line = stage.cord(art, .12, a, b, { sag: .8, segments: 8 });
    b.y = 1;
    assert.deepEqual(line.at(1).toArray(), [2, 0, 0]);
    close(line.at(.5).y, -.8);
    // Midway between the first two pairs of vertices. A weight riding
    // on the smooth parabola would sink below the painted line.
    close(line.at(.0625).y, -.175);
    const post = new Solid([-.04, -.2, -.1], [.04, .1, .1]);
    assert.equal(line.hits(post), false);
    line.bow.y = -.27;
    assert.equal(line.hits(post), false); // keep the full width clear
    line.bow.y = -.25;
    assert.equal(line.hits(post), true);
    const pivot = new T.Group();
    stage.world.add(pivot);
    pivot.add(line.mesh);
    pivot.position.set(5, .5, -3);
    pivot.rotation.y = .91;
    pivot.scale.setScalar(2);
    assert.equal(line.hits(post), false);
    assert.equal(line.hits(post.follow(pivot)), true);
    const g = line.mesh.geometry;
    const v = g.getAttribute('position');
    for (let i = 0; i < 241; i++) {
      const t = (i * 37 % 241) / 240;
      stage.view([4 * Math.cos(t * 6), 4, 5 * Math.sin(t * 6)], [0, 0, 0]);
      line.to.set(2, t, .1 * t);
      line.bow.set(.13 * t, -.43, .25 - t * .5);
      line.update(stage.eye);
      assert.equal(g.drawRange.count, 48);
      for (let j = 0; j <= 8; j++) {
        const top = new T.Vector3().fromBufferAttribute(v, j);
        const bottom = new T.Vector3().fromBufferAttribute(v, j + 9);
        close(top.distanceTo(bottom), line.width);
        assert.ok(g.boundingSphere.containsPoint(top) && g.boundingSphere.containsPoint(bottom));
        close(top.lerp(bottom, .5).distanceTo(line.at(j / 8)), 0);
      }
    }
    line.to.copy(line.from);
    line.update(stage.eye);
    assert.equal(g.drawRange.count, 0);
    assert.deepEqual(line.at(.5).toArray(), a);
    assert.equal(line.hits(post), false);
    stage.world.remove(pivot);
    stage.view([0, 1, 6], [0, 1, 0]);
  }
  {
    // Both ends of a branch can be outside the frame with the
    // middle still visible. Follow the actual paint, excluding pad.
    const rail=stage.place({...art,ax:.5,pad:60},24,[0,0,0],{facing:'fixed'});
    stage.view([0,0,4], [0,0,0]);
    assert.deepEqual(stage.exposedEdges(rail),['bottom']);
    assert.deepEqual(stage.exposedEdges(rail,'left','top'),[]);
    rail.position.y=-9;
    assert.deepEqual(stage.exposedEdges(rail),[]);
    rail.position.y=0;
    rail.rotation.y=Math.PI/2;
    assert.deepEqual(stage.exposedEdges(rail),['right','bottom']);
    rail.position.z=6;
    rail.rotation.y=0;
    assert.deepEqual(stage.exposedEdges(rail),[]);
    stage.view([0,0,12], [0,0,0]);
    assert.equal(stage.exposedEdges(custom).length,4);
    assert.deepEqual(stage.exposedEdges(backdrop),[]);
    assert.throws(()=>stage.exposedEdges(round),/placed/);
    stage.world.remove(rail);
    stage.view([0,1,6],[0,1,0]);
  }
  // The eye circles its subject: the mark keeps its place and nearly its
  // size, the world behind it slides. Also for a shot that looks past it.
  {
    const mark=[.4,1.2,-.3] as const, behind=[1,2,-14] as const;
    let slid=0;
    for(let i=0;i<240;i++) {
      const t=i*.17;
      const was=stage.view([2,1.6,6],mark).focusAt(behind);
      const now=stage.hover(t).focusAt(mark), then=stage.focusAt(behind);
      close(now.x,960); close(now.y,540);
      slid=Math.max(slid,Math.hypot(was.x-then.x,was.y-then.y));
      const before=stage.view([2,1.6,6],[1.4,1.7,-20]).focusAt(mark);
      const kept=stage.hover(t,1,{about:mark}).focusAt(mark);
      close(kept.x,before.x,1e-3); close(kept.y,before.y,1e-3);
      assert.ok(Math.abs(kept.r/before.r-1)<.009);
    }
    assert.ok(slid>12 && slid<45,String(slid));
    const eye=stage.view([2,1.6,6],mark).eye.position.toArray();
    assert.deepEqual(stage.hover(9,0).eye.position.toArray(),eye);
    stage.view([0,1,6],[0,1,0]);
  }
  // One wind moves everything in a setting. It is a plain function, so
  // a flag can read it anywhere, in any order, and gets the same push.
  {
    const { breeze, movesOf }=await import(path.join(dir,'kit/stir.ts'));
    const blow=breeze({seed:3}), west=breeze({seed:3,toward:-1});
    let widest=0;
    for(let i=0;i<4000;i++) {
      const t=i/60, x=(i*97)%1920, push=blow(t,x);
      assert.equal(push,breeze({seed:3})(t,x));
      close(west(t,-x),-push);
      assert.ok(Math.abs(blow(t+1/60,x)-push)<.05 && blow(t,x)===push && Math.abs(blow(t,x+4)-push)<.04);
      widest=Math.max(widest,Math.abs(push));
    }
    assert.ok(widest>.3 && widest<=1);
    assert.equal(breeze({strength:0,gust:(t: number)=>t})(.4,90),.4);
    assert.equal(breeze({gust:()=>3})(1,0),1);
    assert.throws(()=>breeze({span:0}),/span/);
    // The roots stay. The tips travel `sway` across the stem, to the
    // side the wind blows. Off-centre origin, leaning stem.
    const tuft={...art,ox:90,oy:140,flex:{root:[0,0],tip:[30,-130],sway:17}};
    const {give}=movesOf(tuft), w=tuft.w+2*tuft.pad, h=tuft.h+2*tuft.pad;
    const height=(x: number,y: number)=>((x+90+tuft.pad)/w-give.root[0])*give.ramp[0]+((y+140+tuft.pad)/h-give.root[1])*give.ramp[1];
    close(height(0,0),0); close(height(30,-130),1); close(height(15,-65),.5);
    const dx=give.shift[0]*w, dy=give.shift[1]*h;
    close(Math.hypot(dx,dy),17); close(30*dx-130*dy,0); assert.ok(dx>0);
    assert.equal(movesOf(art),null);
    assert.throws(()=>movesOf({...tuft,flex:{root:[1,1],tip:[1,1],sway:4}}),/tips/);
  }
  // A picture in layers measures like one painting, and each layer covers
  // its own part of it, flat or wrapped round the camera.
  {
    const whole={...art,ax:.5,ay:.5,ox:0,oy:0};
    const behind={...art,w:160,h:90,ox:-20,oy:-10,ax:.5,ay:65/90};
    const picture={w:200,h:150,layers:[behind,whole]};
    const flat=stage.place(picture,10,[1,2,-30],{backdrop:true}), one=stage.place(whole,10,[1,2,-30],{backdrop:true});
    close(stage.coverScale(flat),stage.coverScale(one));
    close(stage.socket(flat,[31,17]).distanceTo(stage.socket(one,[31,17])),0);
    const layer=flat.children[0]!;
    assert.ok(layer.renderOrder<flat.renderOrder);
    flat.updateWorldMatrix(true,true);
    // the back layer's own top left corner, past the padding
    const corner=new T.Vector3(-behind.ax,behind.ay*90/160,0).applyMatrix4(layer.matrixWorld);
    close(corner.x,1-5+20/20); close(corner.y,2+7.5/2-10/20);
    const sky=stage.panorama(picture,160,{level:.4}), arc=160*Math.PI/180;
    const v=(sky.children[0] as InstanceType<typeof T.Mesh>).geometry.getAttribute('position');
    close(Math.atan2(v.getX(0),-v.getZ(0)),(20/200-.5)*arc);
    close(v.getY(0),(.4-10/150)*arc*150/200);
    close(stage.coverScale(sky),stage.coverScale(stage.panorama(whole,160,{level:.4})));
    assert.throws(()=>stage.panorama(picture,360),/layers/);
    stage.world.remove(flat,one);
  }
  assert.equal(tower.geometry,flag.geometry);
  assert.equal(tower.material,flag.material);
  // A fixed painted rectangle seen through an orbit. Independent
  // three.js ray casts in parent space include a moving crop.
  const sky = stage.place({...art,ax:.38,ay:.54,pad:52}, 36, [1,1,-13], {facing:'fixed',backdrop:true});
  const mast = new T.Group();
  stage.world.add(mast); mast.add(sky);
  for(let i=0;i<=90;i++){
    const k=i/90;
    mast.rotation.set(.073*k,.21-.39*k,.013*k);
    mast.scale.set(1.21-k*.33,.93+.3*k,1);
    sky.position.z=-13+2*k;
    stage.view([-1.4+2.88*k,2.23-.76*k,5], [.42-k,1.03,0], 29+11*k);
    const rect = [812*k, 230*(1-k), 1081, 639];
    const actual = stage.coverScale(sky,rect);
    const ray = new T.Raycaster();
    const plane = new T.Plane(new T.Vector3(0,0,1),0).applyMatrix4(sky.matrixWorld);
    let required=0;
    for(let j=0;j<4;j++){
      ray.setFromCamera({x:(rect[0]+(j&1)*rect[2])/960-1,y:1-(rect[1]+(j>>1)*rect[3])/540},stage.eye);
      const q=sky.worldToLocal(ray.ray.intersectPlane(plane,new T.Vector3()));
      required=Math.max(required,q.x/(q.x<0?-.38:.62),q.y/(.75*(q.y<0?-.46:.54)));
    }
    close(actual,required);
    assert.ok(stage.coverScale(sky)>=actual-1e-8);
    assert.equal(actual<1,required<1);
  }
  stage.view([0,.37,6],[0,.37,0]);
  close(stage.coverScale(backdrop),2*48*Math.tan(17*Math.PI/180)/(72*9/16));
  close(stage.coverScale(backdrop,[480,270,960,540]),.5*stage.coverScale(backdrop));
  assert.throws(()=>stage.coverScale(backdrop,[0,0,0,0]),/rectangle/);
  stage.view([0,1,1],[0,1,2]);
  assert.equal(stage.coverScale(backdrop),Infinity);
  stage.view([0,1,1],[2,1,1]);
  assert.equal(stage.coverScale(backdrop),Infinity);
  stage.view([0,0,6],[0,0,0]);
  assert.equal(stage.coverScale(tower),Infinity);
  stage.view([0,1,6],[0,1,0]);
  // Validate the full list before hiding any individual draws.
  assert.throws(()=>stage.batch([]),/distinct/);
  assert.throws(()=>stage.batch([tower,tower]),/distinct/);
  const mist=stage.place(art,3,[0,0,5],{soft:true});
  assert.throws(()=>stage.batch([mist]),/distinct/);
  assert.throws(()=>stage.batch([tower,mist]),/distinct/);
  assert.equal(tower.layers.mask,1);
  stage.batch([tower,flag]);
  assert.throws(()=>stage.batch([tower,flag]),/distinct/);
  const copies=stage.world.children.find(child=>child.isInstancedMesh);
  assert.equal(copies.geometry,flag.geometry);
  let freeCopies=0;
  copies.addEventListener('dispose',()=>freeCopies++);
  stage.world.add(parent);
  parent.add(tower,flag);
  for(let i=0;i<=120;i++){
    parent.rotation.y=2*Math.sin(i/30);
    stage.view([3*Math.cos(i/30),3,5],[1,1,0]);
    close(stage.socket(tower,[0,0]).distanceTo(tower.getWorldPosition(new T.Vector3())),0);
    close(stage.socket(tower,[100,-150]).distanceTo(stage.socket(tower,[0,0])),Math.hypot(2,3)*1.11);
    const f=stage.eye.getWorldDirection(new T.Vector3()).negate();
    close(flag.getWorldDirection(new T.Vector3()).distanceTo(f),0);
    // The panorama belongs to the set. Turning the camera changes
    // what is visible through the opening without turning the view.
    close(backdrop.mesh.rotation.y,0);
    close(custom.mesh.getWorldDirection(new T.Vector3()).distanceTo(f.clone().setY(0).normalize()),0);
    close(tower.getWorldDirection(new T.Vector3()).distanceTo(f.setY(0).normalize()),0);
  }
  {
    // The same baked art in a batch keeps its drawing coordinates.
    // Swing a narrow probe into the right edge. A live drawing has a
    // different scale and plane, and a solid covers the same edge.
    assert.throws(()=>stage.plane(round),/place/);
    const guide=stage.plane(tower);
    const corner=outlinePart('sign', [[-15,-110],[30,-110],[30,-50],[-15,-50]]);
    const probe=new Cutout(1);
    const tip={ name:'pin',a:[0,0],r:.4 };
    const solidPin=new Solid([0,-.011,-.02],[.032,.011,.02]);
    for(let i=0;i<=120;i++){
      parent.rotation.set(.23*Math.sin(i),.08*i,.57);
      tower.scale.set(2+i/62,1.52+i/29,1);
      stage.view([2-Math.sin(i/9),2,4],[0,1,0]);
      for (const gap of [-.22,.22]) {
        const mark=stage.socket(tower,[30+gap,-85]);
        probe.mesh.position.copy(mark);
        probe.mesh.quaternion.copy(tower.getWorldQuaternion(new T.Quaternion()));
        const hit=gap<0;
        assert.deepEqual(solidPin.follow(probe.mesh).crossings([corner],guide),hit?['sign']:[]);
        probe.mesh.rotateY(i*.027);
        assert.deepEqual(overlaps([corner],[tip],guide,probe),hit?[['sign','pin']]:[]);
        assert.deepEqual(overlaps([tip],[corner],probe,guide),hit?[['pin','sign']]:[]);
      }
    }
    probe.dispose();
    tower.scale.setScalar(4);
    parent.rotation.set(0,0,0);
  }
  const fromSocket=stage.place(art,2,stage.socket(tower,[0,0]));
  close(fromSocket.position.distanceTo(tower.getWorldPosition(new T.Vector3())),0);
  stage.view(new T.Vector3(1,5,8),fromSocket.position);
  close(stage.eye.getWorldDirection(new T.Vector3()).distanceTo(fromSocket.position.clone().sub(stage.eye.position).normalize()),0);
  const surface = {front: art, top: {...art, u0:.31, u1:.72,v0:.51,v1:.77,pad:0}};
  const leaves = stage.place(surface.top, .4, [1, 0, -7]);
  const cluster = stage.place(art, .9, [3, 1, -6]);
  const sheetGroup = new T.Group();
  stage.world.add(sheetGroup);
  sheetGroup.add(leaves);
  const separate = stage.place({...art,tex:new T.Texture()}, .9, [3,1,-5]);
  assert.throws(()=>stage.batch([leaves,separate]),/one texture/);
  assert.equal(leaves.layers.mask,1);
  assert.throws(()=>stage.batch([leaves,cluster],[cluster]),/separate/);
  assert.throws(()=>stage.batch([leaves,cluster],[separate,separate]),/once/);
  assert.throws(()=>stage.batch([leaves,cluster],[backdrop]),/draw order/);
  stage.batch([leaves, cluster]);
  const grove = stage.world.children.find(child=>child.isBatchedMesh);
  assert.equal(grove.material,cluster.material);
  assert.equal(grove.geometry.getAttribute('uv').count,8);
  assert.equal(grove.instanceCount,2);
  grove.addEventListener('dispose',()=>freeCopies++);
  assert.throws(()=>stage.batch([leaves, cluster]),/distinct/);
  const desk=stage.support([1.3,.79,.7],[1.1,.1,0],surface);
  const stepBlock=stage.support([.82,.29,1],[.2,.3,0],surface);
  assert.ok(!Array.isArray(desk.material));
  assert.equal(desk.material.side,T.FrontSide);
  assert.equal(desk.material.transparent,false);
  assert.notEqual(desk.material,tower.material);
  assert.equal(tower.material.transparent,true);
  assert.equal(stepBlock.material,desk.material);
  assert.equal(stepBlock.geometry,desk.geometry);
  const uv=stepBlock.geometry.getAttribute('uv');
  close(uv.getX(8),.31,1e-6); close(uv.getY(8),.51,1e-6);
  close(uv.getX(11),.72,1e-6); close(uv.getY(11),.77,1e-6);
  close(desk.solid.at(.5,0,.5).distanceTo(desk.position),0);
  close(desk.solid.at(.5,1,.5).y,.89);
  parent.add(stepBlock);
  const before=stepBlock.solid;
  for(let i=0;i<=120;i++){
    stepBlock.position.y=.3+Math.sin(i/30)*.1;
    stepBlock.rotation.z=.1*Math.cos(i/15);
    const mark=stepBlock.localToWorld(new T.Vector3(-.23,1,.15));
    const now=stepBlock.solid;
    assert.equal(now,before);
    close(now.at(.27,1,.65).distanceTo(mark),0);
    close(now.topAt(mark.x,mark.z),mark.y);
    assert.ok(now.onTop(mark));
    assert.ok(!now.onTop(stepBlock.localToWorld(new T.Vector3(.51,1,.15))));
    assert.ok(now.hits(stepBlock.localToWorld(new T.Vector3(-.23,.99,.15))));
    assert.ok(!now.hits(stepBlock.localToWorld(new T.Vector3(-.23,1.01,.15))));
  }
  {
    // Follow a moving lamp through uniformly and nonuniformly scaled parents.
    // The circle stays within the sphere at every angle, even under shear.
    const bulb=new T.Object3D(), rig=new T.Group(), actor=new Cutout(1.8);
    const lamp=stage.lamp('#ffcb67',1.7);
    rig.add(actor.mesh);
    assert.throws(()=>stage.lamp('#000000',0),/reach/);
    assert.throws(()=>lamp.spill(stepBlock,'top',{radius:-1}),/radius/);
    assert.throws(()=>lamp.at([0,0,0],-1),/power/);
    for (let i=0;i<57;i++) {
      const s=.75+.25*Math.sin(i);
      rig.rotation.set(.13*i,.21*i,.31*i);
      rig.scale.set(s,s+.003*i,s+.013*i);
      actor.mesh.rotation.set(.24*i,.37*i,.1*i);
      const point=actor.point([43,-133]);
      const normal=new T.Vector3(0,0,1).applyNormalMatrix(new T.Matrix3().getNormalMatrix(actor.mesh.matrixWorld));
      const h=i*.04;
      bulb.position.copy(point).addScaledVector(normal,h);
      const src=lamp.at(i%2 ? bulb : bulb.position,.72).on(actor);
      close(src.x,43);
      close(src.y,-133);
      if (h>=1.7) {
        close(src.r,0);close(src.k,0);
      } else {
        assert.ok(src.k>0);
        let reach=0;
        for(let a=0;a<128;a++){
          const t=a*Math.PI/64;
          const p=actor.point([src.x+src.r*Math.cos(t),src.y+src.r*Math.sin(t)]);
          reach=Math.max(reach,p.distanceTo(bulb.position));
        }
        assert.ok(reach<=1.7000001 && reach>1.6994);
      }
    }
    actor.dispose();
  }
  // The animated paint shares the six faces' UV conventions, and
  // therefore also the button position on a rotating or tilting lid.
  const faces = {
    front:(u,v)=>[u,1-v,1], back:(u,v)=>[1-u,1-v,0],
    left:(u,v)=>[0,1-v,u], right:(u,v)=>[1,1-v,1-u],
    top:(u,v)=>[u,1,v], bottom:(u,v)=>[u,0,1-v],
  };
  for(const [face,mark] of Object.entries(faces)){
    const paint=stage.decal(stepBlock,face,[362,238],{res:.82});
    assert.ok(!paint.mesh.castShadow && paint.mesh.material.polygonOffset);
    for(let i=0;i<=90;i++){
      stepBlock.rotation.y=i*.023;
      stepBlock.scale.y=.75+.17*Math.sin(i*.039);
      stage.view([0,1,i*.123],[3,1,0]);
      const u=i/90,v=.5+.5*Math.sin(i*.12);
      const target=stepBlock.solid.at(...mark(u,v));
      close(target.distanceTo(paint.point([u*362,v*238])),0);
    }
  }
  // Reflection transforms and winding follow both pieces, even with a
  // tilted floor in a scaled parent. Borrowed GPU resources stay shared.
  const floor = stage.place(art,9,[0,0,0],{facing:'ground',normal:[-.1,1,.06]});
  parent.add(floor);
  const gloss=stage.mirror(desk,floor);
  const glass=stage.mirror(custom,floor,{blur:2});
  assert.throws(()=>stage.mirror(floor,floor),/separate/);
  assert.throws(()=>stage.mirror(tower,floor,{fade:0}),/positive/);
  assert.equal(gloss.mesh.geometry,desk.geometry);
  assert.equal(gloss.mesh.material.uniforms.image.value,desk.material.map);
  assert.equal(glass.mesh.geometry,custom.mesh.geometry);
  for(let i=0;i<=80;i++){
    parent.scale.set(1.2,1+i*.001,.89);
    parent.rotation.y=2*Math.cos(i/19);
    floor.position.y=.29*Math.sin(i/3);
    stage.view([.42,8,1],[0,0,0]);
    gloss.update(stage.world,stage.eye);
    assert.ok(gloss.mesh.visible && gloss.mesh.matrix.determinant()<0);
    const n=new T.Vector3(0,0,1).applyNormalMatrix(new T.Matrix3().getNormalMatrix(floor.matrixWorld));
    const a=desk.solid.at(.68,.93,.29);
    const h=a.clone().sub(floor.getWorldPosition(new T.Vector3())).dot(n);
    const v=gloss.mesh.localToWorld(new T.Vector3(.18,.93,-.21));
    close(v.distanceTo(a.addScaledVector(n,-2*h)),0);
  }
  parent.visible=false;
  gloss.update(stage.world,stage.eye);
  assert.equal(gloss.mesh.visible,false);
  parent.visible=true;
  custom.soles[0].lift=0;
  glass.update(stage.world,stage.eye);
  const grid=glass.mesh.geometry;
  assert.notEqual(grid,custom.mesh.geometry);
  custom.rest();
  glass.update(stage.world,stage.eye);
  assert.equal(glass.mesh.geometry,custom.mesh.geometry);
  let released=0;
  for(const owner of [grid,glass.mesh.material,gloss.mesh.material])owner.addEventListener('dispose',()=>released++);
  let freedStock=0;
  stepBlock.geometry.addEventListener('dispose',()=>freedStock++);
  // A transfer works both ways, between independently turning and
  // scaling parents. All points on the art meet, including a second grip.
  const parcel=stage.place(art,1,[0,0,0],{facing:'fixed'});
  parent.add(parcel);
  for(let i=0;i<=120;i++){
    parent.rotation.y=1.7*Math.sin(i/31);
    parent.scale.setScalar(1.2+.3*Math.cos(i/12));
    custom.mesh.rotation.set(.13,2*Math.cos(i/25),.01);
    custom.mesh.position.set(i*.02,.45,-1);
    const held=new Attachment([.98*i,-i],-3.2+.055*i,.5+i*.006,[-14,6]);
    stage.release(parcel,custom,held);
    const again=stage.take(parcel,custom);
    for(const at of [[0,0],[-14,6],[170,-130]]){
      close(stage.socket(parcel,at).distanceTo(custom.point(held.point(at))),0);
      close(dist(again.point(at),held.point(at)),0);
    }
  }
  parcel.position.z+=1;
  assert.throws(()=>stage.take(parcel,custom),/same plane/);
  stage.release(parcel,custom,new Attachment([6,-2]));
  parcel.scale.y*=.96;
  assert.throws(()=>stage.take(parcel,custom),/same plane/);
  parent.scale.z*=2;
  assert.throws(()=>stage.release(parcel,custom,new Attachment([6,-2])),/shearing/);
  // Same faces and depth, including shadows on only a subset. The
  // originals remain handles for closures, decals and contact tests.
  assert.throws(()=>stage.batch([desk,desk]),/distinct/);
  assert.throws(()=>stage.batch([desk,fromSocket]),/group/);
  assert.throws(()=>stage.batch([desk,stepBlock],[leaves]),/visitors/);
  const different=stage.support([1,1,1],[0,0,0],{front:art});
  assert.throws(()=>stage.batch([desk,different]),/faces/);
  stepBlock.castShadow=false;
  assert.throws(()=>stage.batch([desk,stepBlock]),/shadow/);
  stepBlock.castShadow=true;
  assert.equal(desk.layers.mask,1);
  stage.batch([desk,stepBlock]);
  assert.throws(()=>stage.batch([desk,stepBlock]),/distinct/);
  stage.shadows([0,0,0],12,{onto:[desk,desk,different]});
  assert.equal(different.children.length,1);
  stage.batch([different]);
  assert.equal(different.children.length,0);
  const groups=stage.world.children.filter(p=>p.isInstancedMesh&&p.geometry.type==='BoxGeometry');
  assert.equal(groups.length,4);
  for (const item of groups) item.addEventListener('dispose',()=>freeCopies++);
  const shade=groups.find(p=>p.geometry===desk.geometry&&p.receiveShadow);
  assert.equal(shade.instanceMatrix.count,1);
  shade.material.addEventListener('dispose',()=>released++);
  assert.equal(desk.solid.at(.5,1,.5).y,desk.position.y+desk.scale.y);
  stage.dispose();
  assert.equal(freedStock,1);
  assert.equal(freeCopies,6);
  assert.equal(released,4);
  art.tex.dispose();
  // The fast checks use a few actors and a selection of folds.
  // Also test every preset against every other one in either order.
  if (process.argv.includes('--sweep')) {
    const poses = Object.entries(POSE);
    for (const keyed of [true, false]) {
      let samples = 0, shortest = Infinity, fastest = 0;
      for (const [name, spec] of Object.entries(CAST)) {
        const actor = new Squirrel(spec);
        for (const view of ['front', 'side', 'away']) {
          const draw = { view, face: keyed ? 1 : -1 };
          for (const [from, a] of poses) for (const [to, b] of poses) {
            if (a === b) continue;
            let previous;
            for (let i = 0; i <= 240; i++) {
              const t = i / 240;
              const pose = keyed ? poseKeys(t, [[0, a], [1, b]], 1) : alive(mixPose(a, b, t), t, 17);
              const { joints, parts } = actor.guides(0, 0, pose, draw);
              const issues = checkArms(joints, previous);
              // In profile one hand may be entirely behind the other.
              issues.push(...checkHands(parts, view === 'side'));
              if (issues.length) assert.fail(`${name} ${view} ${from} to ${to} at ${t} s: ${issues.join(', ')}`);
              for (const side of ['N', 'F']) {
                const q = armOf(joints, side);
                shortest = Math.min(shortest, q.upper, q.fore);
                if (!previous) continue;
                const before = armOf(previous, side);
                for (const part of ['shoulder', 'forearm', 'paw']) {
                  const d = q[part] - before[part];
                  fastest = Math.max(fastest, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
                }
              }
              previous = joints;
              samples++;
            }
          }
        }
      }
      console.log({ keyed, samples, shortest, fastest });
      assert.ok(shortest > 14 && fastest < 0.055, 'projected arm collapsed or snapped through a turn');
    }
  }
  console.log('Nutlight 2D cutout projections and ground anchors passed');
}
