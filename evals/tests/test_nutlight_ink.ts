// bun evals/tests/test_nutlight_ink.ts <initialized project with src/nutlight>
// Fold a real sleeve through both directions. Compare the pixels when
// a scene draws all of it at once and on opposite sides of an object.
import path from 'node:path';
import { checkExamples } from './nutlight_examples';
import assert from 'node:assert/strict';
const folder = Bun.argv[2];
if (!folder) throw Error('Pass a code-video project with src/nutlight');
const project = path.resolve(folder);
process.env.AUDARA_NO_HMR = '1';
const { createServer } = await import(Bun.resolveSync('vite', project));
const { chromium } = await import(Bun.resolveSync('playwright-core', project));
const vite = await createServer({
  root: project,
  cacheDir: path.join(project, 'node_modules', '.vite-render'),
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, watch: null },
  clearScreen: false,
  logLevel: 'error',
});
let browser;
try {
  await vite.listen();
  const opts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };

  browser = await chromium.launch({ ...opts, headless: true });
  const page = await browser.newPage();
  const url = new URL('_ink.html', vite.resolvedUrls.local[0]);
  url.searchParams.set('scale', '2');
  await page.route(url.href, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url.href);
  if (Bun.argv.includes('--examples')) console.log('Nutlight examples', await page.evaluate(checkExamples));
  // A last-bit shift in a sampling coordinate changed the colours of
  // high contrast edges in repeat renders, with identical scene textures.
  // Probe the coordinates before the lens reads the red and blue channels.
  const lens = await page.evaluate(async () => {
    const { Post } = await import('/src/engine/post.ts');
    const T = await import('/@id/three');
    const renderer = new T.WebGLRenderer();
    const pass = new Post(true).final, u = pass.u;
    // Use the actual shader with a diagnostic output. Red marks a
    // non-identity mapping, green a wrong zoom or translation. Blue
    // distinguishes a clean frame from an empty target.
    const src = pass.mat.fragmentShader;
    pass.mat.fragmentShader = src.replace('vec2 dc = uv - 0.5;', `
      vec2 check = 0.5 + (vUv - 0.5) / zoom - shake / res;
      fragColor = vec4(any(notEqual(uv, vUv)) ? 1.0 : 0.0,
        length(uv - check) > 0.000001 ? 1.0 : 0.0, 1.0, 1.0);
      return;
      vec2 dc = uv - 0.5;`);
    if (src === pass.mat.fragmentShader) throw Error('Missing lens probe');
    const target = new T.WebGLRenderTarget(1920, 1080);
    const bytes = new Uint8Array(target.width * target.height * 4);
    function check(zoom: number, x: number, y: number) {
      u.zoom.value = zoom;
      u.shake.value.set(x, y);
      pass.render(renderer, target);
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, bytes);
      let moved = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        if (bytes[i + 1] || !bytes[i + 2]) throw Error('Wrong zoom or shift');
        if (bytes[i]) moved++;
      }
      return moved;
    }
    const samples = [
      check(1, 0, 0), check(1, 2, -1), check(1.123, 0, 0), check(0.937, -.33, .65), check(1, 0, 0),
    ];
    target.dispose();
    pass.mat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    return samples;
  });
  assert.deepEqual([lens[0], lens[4]], [0, 0], 'unit zoom moved the texture coordinates');
  assert.ok(lens.slice(1, 4).every((n: number) => n >= 1920 * 1080 - 1), 'missing zoom or shake');

  // The lake ripples sideways. At equal heights either side of
  // the waterline the amount of tree in a row should still agree.
  const woods = await page.evaluate(async () => {
    const { paintIsland, rig } = await import('/src/nutlight/index.ts');
    const w = 940,
      h = 264,
      R = rig('golden'),
      cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h * 2;
    const c = cv.getContext('2d', { willReadFrequently: true })!;
    c.translate(w / 2, h);
    let total = 0,
      delta = 0;
    for (const seed of [5, 17, 24, 29])
      for (const side of [-1, 1]) {
        c.clearRect(-w / 2, -h, w, h * 2);
        paintIsland(c, w * 0.95, h, R, { seed, reflection: 1, light: [side, -0.3] });
        const data = c.getImageData(0, 0, w, h * 2).data;
        for (let y = Math.ceil(0.06 * h); y < h * 0.44; y++) {
          // The image is one flat tone that thins out below the crowns,
          // so the last tips go rather than end as loose specks. Down
          // to there each row should be as wide as the wood above it.
          let trees = 0,
            reflected = 0;
          for (let x = 0; x < w; x++) {
            if (data[((h - y - 1) * w + x) * 4 + 3] >= 128) trees++;
            if (data[((h + y) * w + x) * 4 + 3] >= 48) reflected++;
          }
          if (trees) {
            total += trees;
            delta += Math.abs(trees - reflected);
          }
        }
      }
    return { total, delta };
  });
  assert.ok(woods.total > 100000 && woods.delta < 0.05 * woods.total, 'reflection lost treetops');
  // The near edge of a round platform sits below the sides. Mirroring
  // everything about its front point lets daylight show at both ends.
  const quaySeam = await page.evaluate(async () => {
    const { paintWaterline, paintQuay, quayInset, rig } = await import('/src/nutlight/index.ts');
    const cv = document.createElement('canvas'),
      R = rig('prize');
    cv.width = 690;
    cv.height = 480;
    const c = cv.getContext('2d', { willReadFrequently: true })!;
    let calls = 0,
      low = 255;
    for (const seed of [2, 13, 35]) {
      c.clearRect(0, 0, cv.width, cv.height);
      c.save();
      c.translate(345, 291);
      const d = quayInset(650, 81);
      paintWaterline(
        c,
        680,
        281,
        (q) => {
          calls++;
          paintQuay(q, R, 650, 81, seed);
        },
        {
          alpha: 0.69,
          seed,
          inset: d,
          stretch: 0.79,
          ripple: 1.86,
        }
      );
      c.restore();
      const data = c.getImageData(20, 0, 650, cv.height).data;
      for (let x = 3; x < 647; x++) {
        const y = Math.floor(291 + d * (Math.sqrt(1 - ((x - 325) / 325) ** 2) - 1));
        for (let j = y - 1; j <= y + 2; j++) low = Math.min(low, data[(650 * j + x) * 4 + 3]);
      }
    }
    return { low, calls };
  });
  assert.equal(quaySeam.calls, 3);
  assert.ok(quaySeam.low > 20, 'daylight under the curved rim of a quay');
  // Spread shifts the boards vertically by linear interpolation.
  // The two endpoint gaps therefore cover all intermediate positions.
  const boardGap = await page.evaluate(async () => {
    const { Exhibit, rig } = await import('/src/nutlight/index.ts');
    let gap = Infinity;
    for (const kind of ['processor', 'stack']) {
      const parts = new Exhibit(rig('prize'), { kind, brass: true });
      const edges = new Map();
      for (const spread of [0, 1]) {
        const bounds = [];
        parts.draw(
          {
            glow() {},
            rect() {},
            sprite(art, x, y) {
              if (!edges.has(art)) {
                const cv = art.tex.image;
                // One sheet can contain several boards. Read each cell
                // at its precise painted offset, including fractional texels.
                const x = Math.floor(cv.width * art.u0),
                  y = Math.floor(cv.height * art.v0);
                const width = Math.ceil(cv.width * art.u1) - x;
                const data = cv.getContext('2d').getImageData(x, y, width, Math.ceil(cv.height * art.v1) - y).data;
                let first = Infinity,
                  last = -Infinity;
                for (let q = 3; q < data.length; q += 4)
                  if (data[q] >= 96) {
                    const row = Math.floor(q / 4 / width);
                    first = Math.min(first, row);
                    last = Math.max(last, row);
                  }
                const step = (art.h + art.pad * 2) / (cv.height * (art.v1 - art.v0));
                const offset = art.h * art.ay + art.pad + (art.v0 * cv.height - y) * step;
                edges.set(art, [first * step - offset, (last + 1) * step - offset]);
              }
              bounds.push(edges.get(art).map((v) => v + y));
            },
          },
          0,
          0,
          0,
          { spread }
        );
        bounds.sort((a, b) => a[0] - b[0]);
        if (bounds.length !== 6) throw Error('incomplete exhibit');
        for (let i = 1; i < bounds.length; i++) gap = Math.min(gap, bounds[i][0] - bounds[i - 1][1]);
      }
    }
    return gap;
  });
  assert.ok(boardGap > 3 && Number.isFinite(boardGap), 'board or pin touched its neighbour');
  const packed = await page.evaluate(async () => {
    const { pack, rig, paintCabinet } = await import('/src/nutlight/index.ts');
    const colors = ['#ff0099', '#1ac87d', '#1156af'];
    const list = {},
      seen = [];
    for (let i = 0; i < 31; i++) {
      const w = 437 + (i % 3) * 11,
        h = 293 + (i % 4) * 16;
      list['cell' + i] = [
        w,
        h,
        (c) => {
          c.fillStyle = colors[i % 3];
          if (i % 3) c.fillRect(-.7 * w, -.9 * h, w, h);
          else c.fillRect(0, 0, w, h);
          return i;
        },
        {
          origin: i % 3 ? [w * .7, h * .9] : undefined,
          anchor: i % 3 === 1 ? undefined : [0.2, 0.91],
          pad: 5,
          rim: 0.42,
        },
      ];
    }
    list.shelf = [
      418,
      355,
      (c) =>
        paintCabinet(c, rig('morning'), [0, 0, 418, 355], {
          rows: 3,
          cols: 4,
          fill: (_g, { col, row }) => seen.push(row * 4 + col),
        }),
    ];
    const art = pack(list, 0.841);
    const sheets = new Set(Object.values(art).map((a) => a.tex));
    let changed = 0;
    for (let i = 0; i < 31; i++) {
      const a = art['cell' + i],
        s = a.tex.image;
      const x = (a.u0 + a.u1) * 0.5 * s.width,
        y = (a.v0 + a.v1) * 0.5 * s.height;
      const pixel = s.getContext('2d').getImageData(x, y, 1, 1).data;
      const hex = Array.from(pixel.slice(0, 3))
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('');
      if ('#' + hex !== colors[i % 3] || a.rim !== 0.42 || a.data !== i) changed++;
      if (i % 3 && (a.ox !== a.w * .7 || a.oy !== a.h * .9)) changed++;
      const [ax, ay] = i % 3 === 1 ? [.7, .9] : [.2, .91];
      if (Math.hypot(a.ax - ax, a.ay - ay) > 1e-8) changed++;
    }
    const dims = [...sheets].map((t) => [t.image.width, t.image.height]);
    for (const t of sheets) t.dispose();
    return { dims, changed, seen };
  });
  assert.ok(packed.dims.length > 1 && packed.dims.every((d) => Math.max(...d) <= 4096));
  assert.equal(packed.changed, 0);
  assert.deepEqual(
    packed.seen,
    Array.from({ length: 12 }, (_, i) => i)
  );
  // A pin stays at a printed mark on a mirrored, cropped or letterboxed drawing.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const print = [72, 48, c => {
      c.fillStyle = '#174571';
      c.fillRect(-56, -36, 180, 112);
      c.fillStyle = '#ed291c';
      c.fillRect(15, 7, 8, 8);
      c.translate(110, 0);
    }, { origin: [22, 13], pad: 9 }];
    const { tile, scrap } = N.pack({ scrap: [152, 61, c => {
      c.fillStyle = '#00ff00';
      c.fillRect(0, 0, 152, 61);
    }], tile: print }, .781);
    if (tile.tex !== scrap.tex || tile.u0 + tile.v0 === 0) throw Error('expected a shared sheet');
    const cv = document.createElement('canvas');
    cv.width = cv.height = 104;
    const c = cv.getContext('2d', { willReadFrequently: true });
    const mark = N.sockets(c);
    for (const src of [tile, print]) for (const fit of ['cover', 'contain']) {
      c.clearRect(0, 0, 104, 104);
      c.save();
      c.transform(-1, 0, 0, 1, 104, 0);
      let pin;
      N.paintInset(c, [12, 12, 80, 80], src, { fit, align: [1, .25], overlay() { pin = mark([19, 11]); } });
      c.restore();
      const [u, v] = pin.point;
      const s = 80 / (fit === 'cover' ? 48 : 72);
      if (Math.abs(u - (12 + 31*s)) > .0001 || Math.abs(v - (32 + 12*s)) > .0001 ||
          c.getImageData(u, v, 1, 1).data[0] < 208) throw Error('mark moved in the inset');
      if (c.getImageData(96, 48, 1, 1).data[3] || c.getImageData(24, 15, 1, 1).data[3] !== (fit === 'contain' ? 0 : 255))
        throw Error('print outside its mat');
    }
    tile.tex.dispose();
  });
  await page.evaluate(async () => {
    // The same vertical light crosses the face and skirt of the drum.
    // From below it lands on the far inner wall of the ring, leaving
    // the hole open. Read in local units after moving the origin.
    const N = await import('/src/nutlight/index.ts');
    const R = N.rig('hub'), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    c.canvas.width = 400;
    c.canvas.height = 300;
    c.translate(200, 150);
    const read = (x: number, y: number) => c.getImageData(200 + x, 150 + y, 1, 1).data;
    const reflections = [[.25, .14, '#ff1405']] as const;
    const red = (x: number, y: number) => {
      const [r, , b] = read(x, y);
      if (!(r > b + 44)) throw Error('Reflected strip ' + [x, y, r, b]);
    };
    N.paintPlatform(c, R, 160, 42, 73, { reflections, polish: 1, ring: 0, ticks: 0 });
    red(40, -16);
    red(40, 72);
    c.clearRect(-200, -150, 400, 300);
    N.paintHallRing(c, R, { cx: 0, cy: 0, rx: 160, ry: 68, th: 26, band: 31, second: 0, reflections });
    red(40, 38);
    if (read(40, 0)[3] || read(178, 36)[3]) throw Error('Strip outside metal');
    for (const below of [false, true]) {
      c.clearRect(-200, -150, 400, 300);
      N.paintHangModule(c, R, 70, 99, { below, d: 32, glow: false });
      if (read(45, 6)[3] !== (below ? 255 : 0) || read(42, -108)[3] !== (below ? 0 : 255))
        throw Error('Wrong side of the hanging module');
    }
  });
  await page.evaluate(async () => {
    const { bakeAt, paintKeyboard, rig, sockets } = await import('/src/nutlight/index.ts');
    const R = rig('hub');
    const art = bakeAt(
      730,
      168,
      360,
      91,
      (c) => {
        const mark = sockets(c);
        c.save();
        c.translate(17, 23);
        c.transform(-1.63, 0.47, 0.68, 0.87, 4, -7);
        const { point, normal } = mark([5, 3]);
        if (
          Math.hypot(point[0] - 14.89, point[1] - 20.96) > 0.001 ||
          Math.abs(Math.hypot(...normal) - 1) > 0.0001 ||
          normal[1] > 0 ||
          Math.abs(-1.63 * normal[0] + 0.47 * normal[1]) > 0.0001
        )
          throw Error('Mirrored socket');
        c.restore();
        c.transform(-1, 0.07, -0.9, 1.32, 19, 24);
        const caps = [];
        paintKeyboard(c, R, 313, {
          key(g, row, col, w, h) {
            const on = row === 2 && col === 4;
            caps.push({ row, col, w, h, on, ...mark() });
            if (on) {
              g.fillStyle = '#ff00ff';
              g.fillRect(-w / 2, -h / 2, w, h);
              return true;
            }
          },
        });
        c.scale(0, 1);
        try {
          mark();
        } catch {
          return caps;
        }
        throw Error('Socket missing its plane');
      },
      { res: 0.87 }
    );
    if (art.data.length !== 33 || !art.data.every((q) => q.w > 0 && q.h > 0)) throw Error('Three rows of keys');
    const space = art.data.find((q) => q.on);
    const s = (art.tex.image.width * art.u1) / (art.w + art.pad * 2);
    const [x, y] = space.point;
    const p = art.tex.image
      .getContext('2d')
      .getImageData((art.pad + art.ox + x) * s, (art.pad + art.oy + y) * s, 1, 1).data;
    if (p[0] !== 255 || p[2] !== 255 || p[1] !== 0 || space.w < 90) throw Error('Missing space bar');
    art.tex.dispose();
  });
  // A live prop behind glass uses the same projection as a baked
  // mark and can stand on the curved landing under that mark.
  await page.evaluate(async () => {
    const { Gallery, rig } = await import('/src/nutlight/index.ts');
    const marks = [];
    const hall = new Gallery(rig('hub'), {
      wall: 'window',
      defocus: 1.5,
      res: 0.4,
      bay(c, row, col, seed, point) {
        if (row !== 1 || Math.abs(col) > 2) return;
        const m = c.getTransform().transformPoint({ x: 119, y: 149 });
        marks.push({ m, stage: point(119, 149), floor: point(119), rack: col === 0 });
        if (col === 0) return 'racks';
      },
    });
    let first = true;
    hall.draw(
      {
        sprite(a, _x, _y, opts) {
          if (opts.blur) throw Error('Softened a fixed-focus drawing twice');
          a.tex.dispose();
          if (!first) return;
          first = false;
          const c = a.tex.image.getContext('2d');
          const res = (a.tex.image.width * (a.u1 - a.u0)) / (a.w + 2 * a.pad);
          const here = ([x, y]) => [(x + a.ox + a.pad) * res, (y + a.oy + a.pad) * res];
          const alpha = (p) => c.getImageData(...here(p), 1, 1).data[3];
          for (const { m, stage, floor, rack } of marks) {
            const [x, y] = here(stage);
            if (Math.hypot(m.x * res - x, m.y * res - y) > 0.02) throw Error('The prop left the glass');
            if (rack ? alpha(stage) < 251 : alpha(stage) > 182) throw Error('Window and rack coverage');
            if (alpha([floor[0], floor[1] + 7]) < 251) throw Error('Window cut through the landing');
          }
        },
        glow() {},
      },
      0
    );
    if (first || marks.length !== 5) throw Error('Missing bay');
  });
  // Thin streaks in small landscapes can be narrower than two
  // drawing units. Their fringes still need positive radii.
  await page.evaluate(async () => {
    const { paintCloud, paintValley, rig } = await import('/src/nutlight/index.ts');
    const c = document.createElement('canvas').getContext('2d');
    const R = rig('golden');
    for (const w of [0.1, 0.88, 1.66, 3.2, 9]) {
      paintCloud(c, w, 0.5, R, { streak: true, edge: 0.6 });
      paintValley(c, 96, 48, R, { relief: w });
    }
  });
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts'), R = N.rig('cabin');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = 320;
    c.canvas.height = 480;
    c.translate(160,90);
    const paint = o => {
      c.clearRect(-160,-90,320,480);
      N.paintSmallPlant(c,R,1,5,o);
      return c.getImageData(0,0,320,480).data;
    };
    const a = paint(3), b = paint({ count: 3 });
    if (a.some((v,i) => v!==b[i])) throw Error('changed the original vines');
    for (const length of [63,246,371]) {
      const d = paint({ count: 3, length });
      let end = d.length-1;
      while (end>0 && d[end]<128) end-=4;
      const tip = Math.floor(end/1280) - 70;
      if (tip<length-2 || tip>length+19) throw Error('ivy missed shelf ' + [length,tip]);
    }
  });
  // Local coordinates can be far from zero in the same bake as a
  // landscape. Mirroring changes its anchor, not which bays light.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts'), R = N.rig('city');
    for (const [ox,oy] of [[0,0],[-618,-445],[1523,947]]) {
      const art = N.bakeAt(250,260,ox,oy,()=>({
        bays:[{x:92-ox,y:96-oy,w:38,h:83,kind:'rack'}], lights:[]
      }));
      for (const sx of [-1.51,.447]) for (const sy of [-.82,1.31]) {
        const x=950, y=463, ax=.21, ay=.36;
        const bx=x+sx*(111-250*ax), by=y+sy*(137.5-260*ay);
        let hits = 0, seen;
        const stage = {
          look: R,
          lit: [{art,x,y,sx,sy,ax,ay,depth:2,haze:.124}],
          rect(u,v,w,h,_,options) {
            seen = options.haze;
            if(Math.hypot(u-bx,v-by)<.001 && w<38*Math.abs(sx) && h<83*Math.abs(sy)) hits++;
          },
        };
        N.drawWindowGlow(stage,R,bx,by,91,175,{depth:2,k:1.42});
        if (hits!==1 || seen!==.124) throw Error('missed a bay ' + [ox,oy,sx,sy,hits]);
        N.drawWindowGlow(stage,R,bx,by,91,175,{depth:2,k:1.42,haze:0});
        if (hits!==2 || seen!==0) throw Error('overrode an explicit haze');
      }
      art.tex.dispose();
    }
  });
  // Centre the camera on the two pitch circles at their tangent.
  // The gap between teeth stays narrow throughout the turn, including
  // a reversal and a large wheel driven by a much smaller one.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts'), R = N.rig('city');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const w = c.canvas.width = 96, h = c.canvas.height = 154;
    for (const [n,m,line] of [[6,39,-1.61],[17,12,.43],[9,9,2.32]]) {
      const x = Math.cos(line), y = Math.sin(line);
      const pair = N.gearPair([-n*x,-n*y],[m*x,m*y],n,m);
      const paint = (wheel,theta) => {
        c.resetTransform();
        c.clearRect(0,0,w,h);
        c.translate(w/2,h/2);
        c.scale(16,16);
        c.rotate(-line);
        c.translate(...wheel.center);
        c.rotate(theta);
        N.paintGear(c,R,wheel);
        return c.getImageData(0,0,w,h).data;
      };
      for (let i=0; i<42; i++) {
        const angle = Math.sin(.35*i)*2;
        const a = paint(pair.first,angle), b = paint(pair.second,pair.follow(angle));
        let nearest = w;
        for (let j=0; j<h; j++) {
          let end = -1, start = w;
          for (let k=0; k<w; k++) {
            const p = (j*w+k)*4+3;
            if (a[p]>=142) end = k;
            if (b[p]>=142) start = Math.min(start,k);
          }
          if (end >= 0 && start < w) nearest = Math.min(nearest,start-end-1);
        }
        if (nearest < 0 || nearest > 5) throw Error('gears out of mesh '+[n,m,i,nearest]);
      }
    }
  });
  // Changing the service bay can change its lights. It should
  // leave anchors on the windows and terraces in the same place.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const c = document.createElement('canvas').getContext('2d');
    const tower = fanStep => N.paintCylinder(c, N.rig('city'), {
      x: 15, top: 98, bottom: 853, w: 295, slits: 6, seed: 72, fanStep
    }).bays;
    const normal = tower(), bare = tower(0);
    if (!normal.some(b => b.kind === 'fan') || bare.some(b => b.kind === 'fan')) throw Error('fan spacing');
    if (normal.length !== bare.length || bare.some((b,i) => b.x !== normal[i].x || b.y !== normal[i].y))
      throw Error('tower anchors moved');
    // Even an oblique row needs an address for each light. A flash goes
    // at the centre of the returned box, long after the bake.
    c.canvas.width = 420;
    c.canvas.height = 516;
    for (let i = 0; i < 10; i++) {
      c.clearRect(0, 0, 420, 516);
      const w = 88 + 32 * i;
      const { lights, unlit } = N.paintCylinder(c, N.rig('city'), {
        x: 12, top: 60, w, bottom: 501, tiers: [248], seed: 31 + i,
        slits: 3 + i % 4, far: i % 3 * .25, mist: true, lit: i % 2 ? 'left' : 'right'
      });
      const pixels = c.getImageData(0, 0, 420, 516).data;
      if (!lights.length || !unlit?.length) throw Error('empty tower lights');
      for (const light of [true, false]) for (const b of light ? lights : unlit) {
        const x = Math.floor(b.x + b.w / 2), y = Math.floor(b.y + b.h / 2), k = (420 * y + x) * 4;
        if (!(b.w > 0 && b.h > 0 && x >= 12 && x < 12 + w && y >= 60 && y < 501 && pixels[k + 3]))
          throw Error('light outside tower '+[i, x, y]);
        if (light && b.w >= 2 && b.h >= 2 && (b.a ?? 1) >= .88 &&
            Math.max(pixels[k], pixels[k+1], pixels[k+2]) < 110) throw Error('light missed '+[i,x,y]);
      }
    }
  });
  // Tape a marker to the train, then seek past both ends of the
  // line. The marker and the painted car need the same world pose.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    // The analytic curve and the chords in a painted arch can
    // differ at the crown. Count even the last partial interval.
    const bridge={x0:7,x1:190,y:94,rise:62};
    const ground=N.archLine(bridge);
    for(let x=7;x<=190;x+=.25){
      const a=Math.min(183,7+8*Math.floor((x-7)/8)),b=Math.min(a+8,190);
      const y=N.lerp(N.archY(bridge,a),N.archY(bridge,b),(x-a)/(b-a));
      if(Math.abs(ground.y(x)-y)>1e-7) throw Error('bridge '+x);
    }
    if(Math.abs(ground.y(111,80)-N.archY(bridge,95))>1e-7)throw Error('missed the crown');
    const stone=document.createElement('canvas');
    stone.width=198; stone.height=157;
    const paint=stone.getContext('2d',{willReadFrequently:true});
    N.paintArches(paint,N.rig('city'),{...bridge,deck:17,base:155,n:6});
    const surface=ground.footing(paint,111,80,'#485367',5);
    const patch=paint.getImageData(72,0,78,157).data;
    for(let i=0;i<78;i++){
      for(let j=Math.ceil(surface)+1;j<ground.y(72.5+i)+7;j++)
        if(patch[(j*78+i)*4+3]<250)throw Error('gap setting tower on bridge '+[i,j]);
    }
    let empty=false;
    try { N.archLine({...bridge,x1:7}); } catch { empty=true; }
    if(!empty) throw Error('empty span');
    const path = N.Path.through([{x:0,y:152},{x:173,y:66},{x:371,y:145},{x:538,y:28}]);
    const rig = N.rig('city');
    const opts = {
      scale: u => .54 + .29 * u, ground: x => N.archY({x0:0,x1:538,y:267,rise:72}, x),
      piers: [{u:.21}, {u:.58}, {u:.82,base:252}]
    };
    const rail = new N.Skyrail(rig, path, opts);
    // A signal travelling along the deck needs the same track,
    // without the train or the survey for fitting carriages.
    let samples = 0;
    const deck = N.bakeTrack(rig, path, { ...opts, scale(u) { samples++; return opts.scale(u); } });
    if (samples > path.pts.length + 80) throw Error('extra route survey for an empty deck');
    // The thick section is at a real vertex between survey points.
    // Measure that vertex when reserving the canvas, even without piers.
    const span = new N.Path([{x:0,y:100},{x:117,y:100},{x:620,y:100}]);
    const flare = N.bakeTrack(rig, span, { piers: 0, scale: u => Math.abs(u*620-117) < .01 ? 4 : 1 });
    const c = flare.tex.image.getContext('2d');
    const density = flare.tex.image.width * flare.u1 / (flare.w + 2*flare.pad);
    if (c.getImageData((117+flare.ox+flare.pad)*density, (184+flare.oy+flare.pad)*density, 1, 1).data[3] < 240)
      throw Error('high deck edge clipped');
    // Measure both edges of each foot against the bank. The last
    // pier stands on a level abutment instead of following the curve.
    rail.draw({sprite(a) {
      const image = a.tex.image, ctx = image.getContext('2d');
      const other = deck.tex.image;
      const pixels = canvas => canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      const actual = pixels(image), expected = pixels(other);
      if (a.ox !== deck.ox || a.oy !== deck.oy || image.width !== other.width ||
          image.height !== other.height || actual.some((value, i) => value !== expected[i]))
        throw Error('deck differs from the railway');
      const res = image.width * (a.u1-a.u0) / (a.w+2*a.pad);
      const ox = a.ox+a.pad, oy = a.oy+a.pad;
      const alpha = (x,y) => ctx.getImageData((x+ox)*res,(y+oy)*res,1,1).data[3];
      for(const u of [.21,.58,.82]){
        const {x} = path.atU(u);
        for(let dx=-10;dx<=10;dx++){
          const y = u===.82 ? 252 : 267-72*Math.sin(Math.PI*(x+dx)/538);
          if(alpha(x+dx,y-2)<200 || alpha(x+dx,y+2)>185)
            throw Error('floating or buried pier at '+[u,dx,y]);
        }
      }
    }},0,{cars:0});
    let count = 0, hidden = 0;
    for (const speed of [160,-120]) {
      const run = { speed, cars: 3, phase: .41 };
      for (let i=0; i<126; i++) {
        const t = ((i*47)%126)/16;
        const poses = [2,1,0].map(j => rail.carAt(t,run,j)).filter(Boolean);
        const cars = [];
        rail.draw({ sprite(_, x,y,o) { cars.push({x,y,...o}); }, disc(){}, rect(){}, glow(){} }, t, run);
        cars.shift(); // the bridge
        if (poses.length !== cars.length) throw Error('visible car count');
        if (!poses.length) hidden++;
        poses.forEach((p,j) => {
          for (const k of ['x','y','rot','sx','sy','alpha'])
            if (p[k] !== cars[j][k] || !Number.isFinite(p[k])) throw Error('car drift at '+t+' '+k);
          const w = p.sx / p.sy;
          if (w < .93 || w > 1.07) throw Error('coach changed shape '+w);
          count++;
        });
      }
    }
    if (!hidden || count < 140) throw Error('incomplete journey');
  });
  // The wall and both boards share the apex. Check the join
  // directly, including the flat, open face and a reversed slope.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const R = N.rig('cabin');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.height = 288;
    const px = (x, y) => c.getImageData(60 + Math.round(x), 150 + Math.round(y), 1, 1).data[3];
    for (const back of [[0, 0], [-48, -24], [37, -31]]) for (const drop of [-19, 23]) {
      const style = { peak: drop > 0 ? .31 : .62, drop, back, truss: false, thickness: 12 };
      const g = N.gable(178, 73, style);
      c.resetTransform();
      c.clearRect(0, 0, 300, 288);
      c.translate(60, 150);
      N.paintGable(c, R, 178, 73, style);
      if (px(g.peak[0], 23)) throw Error('closed the open truss');
      for (const end of [g.left,g.right]) for(let i = 0; i < 39; i++) {
        const x = N.lerp(g.peak[0],end[0],i/40);
        const y = N.lerp(g.peak[1],end[1],i/40);
        if (px(x,y) < 242) throw Error('hole at the ridge ' + [x,y,drop,back]);
      }
      c.save();
      c.clip(g.cut(80));
      N.paintInterior(c,R,{x0:0, x1:178, floor:80, ceiling:-102,
        lamp:{x:86,y:23,r:91},inset:14,boards:13,courses:21});
      c.restore();
      N.paintBeam(c,R,[178,89],[0,89],13,{pins:true});
      if(px(80,7)<242 || px(80,89)<242 || px(-4,89) || px(182,89)) throw Error('beam past end');
    }
    // The projecting edges still read with only the gable end
    // visible. Changing the sky lights both slopes. Leave the
    // opening, wood and outside contour in place.
    for (const drop of [-16, 28]) {
      const end = (sky) => {
        c.resetTransform();
        c.clearRect(0, 0, 300, 288);
        c.translate(26, 159);
        const g = N.gable(248, 96, {drop});
        N.paintGable(c, R, 248, 96, {sky, drop, back:[0,0], thickness:18, truss:false});
        const pixels = c.getImageData(0, 0, 300, 288).data;
        for (const e of [g.left, g.right]) {
          const down = Math.atan2(e[1]-g.peak[1], e[0]-g.peak[0]);
          const offset = Math.sign(e[0]-g.peak[0]) * 10;
          for (let i = 2; i < 29; i++) {
            const x = 26 + N.lerp(g.peak[0],e[0],i/30) + offset * Math.sin(down);
            const y = 159 + N.lerp(g.peak[1],e[1],i/30) - offset * Math.cos(down);
            if (pixels[(Math.floor(y)*300+Math.floor(x))*4+3] < 230)
              throw Error('open tile end at ' + [x,y,drop]);
          }
        }
        return pixels;
      };
      const night = end('#010617'), day = end('#FFEE99');
      const lit = [0,0];
      for (let i = 0; i < day.length; i += 4) {
        if (night[i+3] !== day[i+3]) throw Error('roof moved with the light');
        if (day[i] - night[i] > 13) lit[(i/4)%300 < 150 ? 0 : 1]++;
      }
      if (Math.min(...lit) < 135) throw Error('unlit tiles on ' + [drop, ...lit]);
    }
    for (const [floor, right] of [
      [95, 37],
      [43, 96],
      [77, 77],
    ]) {
      const opts = {
        x0: 0,
        x1: 178,
        floor,
        ceiling: -119,
        floorRight: right,
        floorBack: 12,
        floorRows: 5,
        inset: 21,
        lamp: { x: 65, y: -48, r: 185 },
      };
      c.resetTransform();
      c.clearRect(0, 0, 300, 288);
      c.translate(60, 150);
      const { point } = N.paintInterior(c, R, opts);
      const p = N.interiorPlanes(opts).point;
      const a = p(0, 0),
        b = p(1, 1);
      if (Math.hypot(a[0] - 21, a[1] - 12, b[0] - 178, b[1] - right) > 0.001) throw Error('floor in the wrong place');
      for (let i = 0; i <= 20; i++) {
        const u = i / 20,
          [x, y] = point(u, u),
          [l, edge] = point(u);
        if (Math.abs((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) > 0.001)
          throw Error('a straight path across the floor bent');
        if (i > 0 && i < 20 && (px(l, edge - 3) < 239 || px(l, edge + 2) > 45))
          throw Error('the floor missed the beam at ' + [l, edge]);
      }
      N.paintSlabEdge(c, R, 0, 178, floor, 12, { rightY: right });
      for (let i = 1; i < 20; i++) {
        const [x, y] = p(i / 20);
        if (px(x, y + 9) < 244 || px(x, y + 14)) throw Error('loose floor trim');
      }
    }
  });
  // A forest on the edge of a cliff. Grow trees on the broken
  // crest, even at a steep drop or near the top of the painting.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const w = 763,
      h = 320;
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    c.canvas.width = w;
    c.canvas.height = h;
    // A moving key changes colour and intensity, never leaf positions.
    const bank = (seed, far, blades, side) => {
      c.clearRect(0, 0, w, h);
      N.paintBushes(c, w, h, 6, {
        base: '#09152f', lit: '#2e806c', edge: '#feb862', leaves: true,
        seed, n: 13, r: far ? [46, 92] : [56, 133], blades,
        light: [side, -.8], litK: side < 0 ? .14 : .97,
      });
      return c.getImageData(0, 0, w, h).data;
    };
    for (const seed of [4, 12, 16, 32]) for (const far of [false, true]) {
      const a = bank(seed, far, seed % 3 / 2, -1), b = bank(seed, far, seed % 3 / 2, 1);
      let changed = 0;
      for (let i = 3; i < a.length; i += 4) {
        if (i < w * 4 && a[i] > 96) throw Error('cut leaf at ' + [seed, i]);
        if (Math.abs(a[i] - b[i]) > 3) throw Error('leaf moved at ' + [seed, i]);
        if (Math.abs(a[i - 2] - b[i - 2]) > 4) changed++;
      }
      if (changed < 500) throw Error('light missed the leaves');
    }
    // The same path can run along the shelf, down the side or
    // up towards the lens. Turning the light keeps the same leaves.
    const vine = N.Path.through([
      {x:71, y:221}, {x:309, y:72}, {x:501, y:226}, {x:685, y:91},
    ]);
    for (const size of [21, 54]) for (const seed of [13, 5, 46]) {
      const paint = (side) => {
        c.clearRect(0, 0, w, h);
        N.paintVine(c, N.rig('cabin'), vine, {
          size, seed, edge:'#FDA033', light:[side, -.31], tip: seed === 5 ? .1 : .87,
          base:'#092125', lit:'#88A444',
        });
        return c.getImageData(0, 0, w, h).data;
      };
      const a = paint(1), b = paint(-1);
      let changed = 0;
      for (let i = 3; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) > 3) throw Error('vine moved at ' + [seed, size, i]);
        if (a[i] > 245 && Math.abs(a[i-2] - b[i-2]) > 12) changed++;
      }
      if (changed < 500) throw Error('unlit vine ' + [seed, size, changed]);
      for (let i = 0; i <= 400; i++) {
        const {x, y} = vine.atU(i / 400);
        if (a[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 184)
          throw Error('broken stem at ' + [seed, size, i]);
      }
    }
    const relit = (type, side, seed) => {
      const light = [side, -0.6],
        R = { ...N.rig('golden'), L: light };
      c.clearRect(0, 0, w, h);
      c.save();
      if (type === 'tree') N.paintWipeTree(c, R, w, h, seed);
      if (type === 'meadow') N.paintMeadow(c, w, h, R, { seed, light, wind: seed === 19 ? -1 : 1, flowers: 11 });
      if (type === 'bough') N.paintBough(c, R, w, h, { seed, light });
      c.translate(w / 2, h);
      if (type === 'spray') N.paintSpray(c, R, w, h, { seed, light, broad: true });
      if (type === 'island') {
        c.translate(0, -122);
        N.paintIsland(c, w * 0.9, 173, R, { seed, light });
      }
      c.restore();
      return c.getImageData(0, 0, w, h).data;
    };
    for (const type of ['tree', 'meadow', 'bough', 'spray', 'island'])
      for (const seed of [7, 19]) {
        const a = relit(type, -1, seed),
          b = relit(type, 1, seed);
        let match = 0;
        for (let i = 3; i < a.length; i += 4) {
          if (a[i] > 172) match++;
          if (Math.abs(a[i] - b[i]) > 8) throw Error(type + ' shifted during relight at ' + [seed, i]);
        }
        if (match < 1000) throw Error('empty ' + type);
      }
    // One seed is one city. Its lamps go on at night and off by day, and
    // no tower, tree or roof moves for it.
    const street = (rig, seed) => {
      c.clearRect(0, 0, w, h);
      N.paintSkyline(c, N.rig(rig), { from: 0, to: w, y: h - 4, height: 230, centre: 410, gap: 130, ranks: 4, seed, glow: 0 });
      return c.getImageData(0, 0, w, h).data;
    };
    for (const seed of [3, 8, 21]) {
      const night = street('blueHour', seed), day = street('morning', seed);
      let built = 0,
        moved = 0;
      for (let i = 3; i < night.length; i += 4) {
        built += Number(night[i] > 128);
        moved += Number(night[i] > 128 !== day[i] > 128);
      }
      // A red lamp on a mast is a few pixels.
      if (built < 20000 || moved > 0.004 * built) throw Error('the city changed overnight ' + [seed, built, moved]);
    }
    const treeLine = (seed, sun, rugged) => {
      c.clearRect(0, 0, w, h);
      const knots = [
        [0, 0.085],
        [0.33, 0.038],
        [0.46, 0.16],
        [0.49, 0.27],
        [0.53, 0.288],
        [0.61, 0.314],
        [0.67, 0.79],
        [0.75, 0.95],
        [0.88, 0.928],
        [1, 0.61],
      ];
      N.paintRidge(c, w, h, N.rig('city'), { forest: 93, seed, rugged, sun, knots });
      const data = c.getImageData(0, 0, w, h).data;
      const bits = new Uint8Array(w * h);
      for (let i = 0; i < bits.length; i++) bits[i] = data[i * 4 + 3];
      if (bits.subarray(0, w).some((x) => x > 70)) throw Error('sawn treetops at seed ' + seed);
      return bits;
    };
    const stack = new Uint32Array(w * h);
    // Start inside the ground. Ignore the very lowest roots where
    // the foot of a meadow fades to transparent.
    const connected = (a, row, label) => {
      let top = 0;
      const add = (i) => {
        if (a[i] > 18) {
          stack[top++] = i;
          a[i] = 0;
        }
      };
      for (let i = w * row; i < a.length; i++) add(i);
      if (top < w / 2) throw Error('empty ' + label);
      while (top) {
        const i = stack[--top],
          x = i % w;
        for (let j = i - w; j <= i + w; j += w) {
          if (x) add(j - 1);
          if (x + 1 < w) add(j + 1);
          add(j);
        }
      }
      if (a.some((x) => x > 127)) throw Error('detached ink on ' + label);
    };
    for (const seed of [7, 11, 15, 37]) {
      const data = relit('meadow', 1, seed);
      const bits = new Uint8Array(w * h);
      for (let i = 0; i < bits.length; i++) bits[i] = data[i * 4 + 3];
      connected(bits, Math.floor(0.944 * h), 'meadow ' + seed);
      const bush = bank(seed, true, 0, 1);
      for (let i = 0; i < bits.length; i++) bits[i] = bush[i * 4 + 3];
      connected(bits, h - 1, 'bush ' + seed);
    }
    for (const rugged of [0, 0.93])
      for (const seed of [8, 31, 72, 252]) {
        const a = treeLine(seed, 0.28, rugged),
          b = treeLine(seed, 0.88, rugged);
        // A change in lighting leaves the same trees on the horizon.
        for (let i = 0; i < a.length; i++)
          if ((a[i] < 5 && b[i] > 169) || (b[i] < 5 && a[i] > 169))
            throw Error('tree moved during relight at ' + [seed, i]);
        connected(a, h - 1, 'ridge ' + seed);
      }
  });
  // The bottom of a clump can rest on a solid. Its other edges
  // pass through the frame in a pan. Check on a canvas wider than
  // the requested bounds, including tips outside an ordinary bake.
  await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts'), R = N.rig('golden');
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const h = 186, pad = 38;
    function inspect(w, seed, paint, branch = false) {
      const W = c.canvas.width = w + pad * 2, H = c.canvas.height = h + pad * 2;
      c.translate(pad + (branch ? 0 : w / 2), pad + (branch ? 0 : h));
      paint(c, R, w, h, { seed, flowers: 8, broad: seed % 2 === 0 });
      const pixels = c.getImageData(0, 0, W, H).data;
      let n = 0;
      for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        if (pixels[i] < 96) continue;
        n++;
        const margin = branch ? 1 : 0;
        if (x < pad || y < pad || x >= pad + w - margin || y >= pad + h - margin)
          throw Error(paint.name + ' crossed the edge at ' + [w, seed, x, y]);
      }
      if (n < w * h * .018) throw Error('empty plant');
    }
    for (const w of [96, 186, 332, 618]) {
      for (const seed of [6, 14, 31, 51]) inspect(w, seed, N.paintSpray);
      inspect(w, 36, N.paintBoulder);
      inspect(w, 2, N.paintWildflowers);
      // A cover and its specimen fit the same box whether they
      // share a bake or a moving drawing goes between the passes.
      inspect(w, 1, (q, rig, w, h) => N.paintVitrine(q, rig, w, h));
      const one = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
      inspect(w, 1, (q, rig, w, h) => {
        for (const part of ['back','glass']) N.paintVitrine(q, rig, w, h, undefined, {part});
      });
      const both = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
      if (one.some((x,i)=>x!==both[i])) throw Error('vitrine changed on split');
      const space = N.vitrineSpace(w,h);
      inspect(w, 1, (q, rig) => N.paintVitrine(q, rig, w, h, (ctx, width, height) => {
        if (width !== space.width || height !== space.height ||
            Math.abs(ctx.getTransform().f + space.base - h - pad) > .0001)
          throw Error('Moving exhibit missed the base');
      }, {posts:false}));
      const clear = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
      if (clear.every((x,i)=>x===one[i])) throw Error('Posts still in front of exhibit');
    }
    for (const seed of [14, 51, 55]) inspect(294, seed, N.paintBough, true);
    // The halo on a long rail used to cross an atlas cell and
    // leave a bright rectangular end in the air.
    for (const [w,h] of [[662,7],[8,518]]) {
      c.canvas.width = w + 2 * pad;
      c.canvas.height = h + 2 * pad;
      N.strip(c,pad,pad,w,h,R.c.slot,R.c.paper);
      const pixel = (x,y) => c.getImageData(x,y,1,1).data[3];
      if (pixel(pad + w/2,pad + h/2) !== 255 || pixel(pad + w/2,pad + h + 3) < 8 ||
        pixel(2,pad + h/2) || pixel(pad + w/2,2)) throw Error('Strip light falloff');
    }
  });
  // A shaft can pass through a band, from either side.
  const band = await page.evaluate(async () => {
    const { band } = await import('/src/nutlight/index.ts');
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d', { willReadFrequently: true });
    const read = (x, y) =>
      Array.from(c.getImageData(x, y, 1, 1).data)
        .slice(0, 3)
        .join();
    let count = 0;
    for (const up of [-1, 1])
      for (const r of [0, 30, 55, 88]) {
        c.fillStyle = '#0000ff';
        c.fillRect(0, 0, 128, 128);
        band(c, 64, 64, 55, 15, 33, '#ff0000', '#00ff00', '#ffffff', up < 0, r);
        if (read(64, 64 + up * 21) !== '255,0,0') throw Error('missing side');
        if (read(64, 64 - up * 7) !== (r ? '0,0,255' : '0,255,0')) throw Error('shaft behind cap');
        if (r === 30 && read(102, 64 + up * 2) !== '0,255,0') throw Error('open collar');
        count++;
      }
    return count;
  });
  assert.equal(band, 8);
  // The first scene stopped mid-frame (for instance, a preview save
  // during an edit). Its marks, sprite and ribbon share the pool used
  // by the next scene. Only the right half ever gets a complete draw.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(256, 128);
    const stage = (id) => new N.Stage({ renderer, W: 1920, H: 1080, id }, N.rig('hub'));
    const failed = stage('failed'),
      next = stage('after');
    try {
      const art = N.bake(48, 48, (c) => {
        c.fillStyle = '#ff0000';
        c.fillRect(0, 0, 48, 48);
      });
      const opts = { screen: true };
      const pixel = new Uint8Array(4);
      const red = (x) => {
        renderer.readRenderTargetPixels(out, x, 64, 1, 1, pixel);
        return pixel[0];
      };
      const stamp = (s, x) => s.sprite(art, x, 64, { ...opts, anchor: [0.5, 0.5] });
      for (const draw of [
        (s, x) => s.disc(x, 64, 23, '#ff0000', opts),
        (s, x) =>
          s.line(
            [
              [x, 35],
              [x, 93],
            ],
            23,
            '#ff0000',
            opts
          ),
        stamp,
      ]) {
        failed.begin(out);
        draw(failed, 64);
        next.begin(out);
        next.clear('#000000');
        draw(next, 192);
        next.end();
        if (red(64) || red(192) < 240) throw Error('A shared buffer carried part of a failed frame into the next one');
      }
      // Force the sprite to change buffers. Neither pooled material
      // should keep the scene's canvas alive after the draw.
      next.begin(out);
      stamp(next, 128);
      const small = next.cur.b.mat.uniforms.tex;
      for (let i = 1; i < 80; i++) stamp(next, 128);
      const large = next.cur.b.mat.uniforms.tex;
      next.end();
      if (red(128) < 240 || small === large) throw Error('Sprite batch failed to grow');
      if (small.value || large.value) throw Error('Sprite sheet retained');

      // The two costumes never draw the full bare turn. Request
      // those parts explicitly after the next scene has started.
      failed.begin(out);
      const coat = new N.Squirrel({ ...N.CAST.amber, gear: { suit: true } }, { height: 288 });
      const vest = new N.Squirrel({ ...N.CAST.grey, gear: { vest: true } }, { height: 288 });
      for (const turn of [0, .52, 1]) {
        if (turn) failed.begin(out);
        for (const a of [coat, vest]) a.draw(failed, 120, 112, { ...N.POSE.stand, turn },
          { view: 'front', screen: true, scale: .2 });
        failed.end();
      }
      next.begin(out);
      const other = next.texels;
      for (const [actor, key] of [[coat, 'front'], [coat, 'quarter'], [vest, 'quarter']]) {
        const before = failed.texels;
        const a = actor.parts[key], cv = a.tex.image;
        if (a !== actor.parts[key] || !a.rim || failed.texels - before !== cv.width * cv.height || next.texels !== other)
          throw Error('unused costume part baked early, twice or for the wrong scene');
      }
      const extra = N.bake(4, 5, () => {});
      if (next.texels - other !== extra.tex.image.width * extra.tex.image.height)
        throw Error('pass over the costume changed the active scene');
      next.end();
    } finally {
      failed.dispose();
      next.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // The preview can draw the old scene while its replacement is
  // still loading. A second player may use the very same entry ID.
  const swap = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { BUDGET } = await import('/src/nutlight/art.ts');
    const renderer = new T.WebGLRenderer();
    const out = new T.WebGLRenderTarget(128, 72);
    renderer.autoClear = false;
    const frame = (r = renderer) =>
      new N.DepthStage({ renderer: r, W: 1920, H: 1080, id: 'walk', params: {} }, N.rig('city'));
    const ink = () => N.bake(24, 24, c => {
      c.fillStyle = '#ff0000';
      c.fillRect(0, 0, 24, 24);
    });
    const read = (st, target = out) => {
      st.begin(target);
      st.view([0, 1, 3], [0, 1, 0]);
      st.clear('#000000');
      st.show();
      st.end();
      const data = new Uint8Array(4);
      st.renderer.readRenderTargetPixels(target, 64, 36, 1, 1, data);
      return data[0];
    };
    const base = BUDGET.texels;
    let releases = 0;
    const old = frame(), art = ink();
    old.place(art, 1, [0, 1, 0]);
    art.tex.addEventListener('dispose', () => releases++);
    const original = read(old);
    const side = new T.WebGLRenderer(), buffer = new T.WebGLRenderTarget(128, 72);
    const otherPlayer = frame(side);
    read(otherPlayer, buffer);
    otherPlayer.dispose();
    buffer.dispose();
    side.dispose();
    // A 16-bit replacement can draw to choose its palette in init().
    const ctx = { renderer, W: 1920, H: 1080, id: 'walk', params: {} };
    const sheet = new N.Stage(ctx, N.rig('city'));
    const pixel = new N.PixelStage(ctx, sheet);
    pixel.extract(() => sheet.disc(960, 540, 130, '#ff0000'), 2);
    const preparing = read(old);
    sheet.dispose();
    pixel.dispose();
    const next = frame();
    next.build(() => {
      next.build(() => read(next));
      read(next);
    });
    const during = read(old), early = releases;
    const other = old.texels;
    let late = 0;
    const drawing = next.build(ink);
    drawing.tex.addEventListener('dispose', () => late++);
    next.batch([0, 2].map(x => next.place(drawing, 1, [x, 1, 0])));
    // A failed painter should restore the previous owner too.
    let caught = false;
    try { next.build(() => { throw Error('intentional'); }); } catch { caught = true; }
    ink();
    const owner = caught && next.texels === other && old.texels === 2 * other;
    // Engine.reload now retires the old entry.
    old.dispose();
    const middle = late;
    const after = read(next);
    // Missing dispose hook. Reclaim the old stage on first use only.
    const fallback = frame();
    read(fallback);
    const reclaimed = late;
    // A second call used to dispose the Three batch twice and throw.
    next.dispose();
    fallback.dispose();
    out.dispose();
    renderer.dispose();
    return { original, preparing, during, after, early, releases, middle, reclaimed, late, owner, drift: BUDGET.texels - base };
  });
  assert.deepEqual(swap, {
    original: 255, preparing: 255, during: 255, after: 255, early: 0, releases: 1,
    middle: 0, reclaimed: 1, late: 1, owner: true, drift: 0,
  });

  // A wall of tiles. A fractional texel at the far edge of the
  // source used to leave thin red lines as the camera turned.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(384, 216);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'wall' }, N.rig('morning'));
    try {
      // Shared colour where two support faces meet, including a
      // displaced origin and a face too long to fit the sheet.
      const face = (w, ox, fill) => [w, 48, c => {
        c.translate(-ox, -24);
        c.fillStyle = fill;
        c.fillRect(0, 0, w, 48);
        return 'pivot';
      }, { origin: [ox, 24] }];
      const faces = N.pack({
        top: face(48, 0, '#ff0000'), front: face(48, 31, '#0000ff'), side: face(2070, -85, '#0000ff'),
      }, 1, { color: '#00ff00' });
      if (faces.top.tex !== faces.front.tex || faces.top.tex === faces.side.tex)
        throw Error('Test needs two faces on a sheet and one outside');
      for (const a of Object.values(faces)) {
        if (a.data !== 'pivot') throw Error('Lost a painter mark');
        const cv = a.tex.image;
        const x = Math.round(cv.width * a.u0), y = Math.round(cv.height * a.v0);
        const scale = cv.width * (a.u1 - a.u0) / (a.w + a.pad * 2);
        const c = cv.getContext('2d');
        const pixel = n => Math.floor((n + a.pad + .5) * scale);
        const green = (u, v) => c.getImageData(x + pixel(u), y + pixel(v), 1, 1).data[1];
        if (green(0,24) !== 255 || green(12,47) !== 255 || green(a.w-1,15) !== 255 ||
          green(20,0) !== 255 || green(20,10) || !(green(1,24) > green(3,24)))
          throw Error('A support face has a break in its trim');
      }
      const before = st.texels;
      const tiles = N.bakeTiles(51, 37, [7, 5], c => {
        c.fillStyle = '#0000ff'; c.fillRect(0, 0, 51, 37);
        c.fillStyle = '#00ffff'; c.fillRect(16, 10, 19, 17);
      }, { res: .65 });
      const img = tiles.tex.image;
      if (st.texels - before !== img.width * img.height || img.width >= 100 || tiles.w !== 357 || tiles.h !== 185)
        throw Error('Expected one small texture for the whole wall');
      const inset = N.bake(357, 185, c => N.paintInset(c, [0, 0, 357, 185], tiles));
      const wall = st.place(tiles, 7, [0, 0, 0], { facing: 'fixed' });
      const bytes = new Uint8Array(out.width * out.height * 4);
      for (let i = -8; i <= 10; i++) {
        st.begin(out);
        st.clear('#ff0000');
        if (i <= 8) {
          st.view([i * .42, .16 * i, 8.5], [0, 0, 0], 34);
          st.show();
        } else st.sprite(i === 9 ? tiles : inset, 192, 108, { screen: true });
        st.end();
        renderer.readRenderTargetPixels(out, 0, 0, 384, 216, bytes);
        for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) {
          const dx = x * 25.5, dy = y * 18.5;
          const p = st.socket(wall, [dx, dy]).project(st.eye);
          const u = 192 + Math.floor(i <= 8 ? 192 * p.x : dx);
          const v = 108 + Math.floor(i <= 8 ? 108 * p.y : -dy);
          const j = 4 * (u + 384 * v), centre = !(x % 2 || y % 2);
          if (!(bytes[j] < 3 && bytes[j + 2] > 250 && (centre ? bytes[j + 1] > 240 : bytes[j + 1] < 12)))
            throw Error('Tile changed at ' + [i, x, y, u, v, bytes.slice(j, j + 3)]);
        }
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // A strip in a sheet keeps its painted width when the eye crosses
  // the plane of the hanging line. The two sockets move separately.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(512, 288);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'cord' }, N.rig('city'));
    let released = 0;
    try {
      const art = N.pack({
        end: [64, 32, c => { c.fillStyle = '#ff0000'; c.fillRect(0, 0, 64, 32); }],
        line: [256, 24, c => {
          c.fillStyle = '#00ff00'; c.fillRect(0, 0, 128, 24);
          c.fillStyle = '#0000ff'; c.fillRect(128, 0, 128, 24);
        }],
      });
      const a = st.place(art.end, .2, [-1, 0, 0]), b = st.place(art.end, .2, [1, 0, 0]);
      const line = st.cord(art.line, .32, [0, 0, 0], [0, 0, 0], { sag: .17 });
      const g = line.mesh.geometry;
      if (a.material !== line.mesh.material) throw Error('No shared paint for cord');
      g.addEventListener('dispose', () => released++);
      const bytes = new Uint8Array(out.width * out.height * 4);
      const draw = () => {
        st.begin(out);
        st.clear('#000000');
        st.show();
        st.end();
        renderer.readRenderTargetPixels(out, 0, 0, out.width, out.height, bytes);
      };
      for (let i = 0; i < 96; i++) {
        const t = i * Math.PI / 48;
        st.view([6 * Math.cos(t), 4, 6 * Math.sin(t)], [0, 0, 0]);
        a.position.set(-1.6, .1 * Math.sin(4*t), -.4 - .27 * Math.sin(t));
        b.position.set(1.6, .1 * Math.cos(2*t), .4 - .24 * Math.cos(t));
        st.socket(a, [0, 0], line.from);
        st.socket(b, [0, 0], line.to);
        draw();
        for (const u of [.1, .3, .47, .62, .9]) {
          const at = line.at(u);
          const along = line.at(u + .01).sub(line.at(u - .01));
          const side = st.eye.position.clone().sub(at).cross(along).normalize();
          for (const r of [-.77, -.32, 0, .32, .77]) {
            const p = at.clone().addScaledVector(side, r * line.width).project(st.eye);
            const j = 4 * (Math.floor((p.x+1)*256) + Math.floor((p.y+1)*144)*512);
            const ink = bytes[j + (u < .5 ? 1 : 2)];
            if (bytes[j] > 5 || !(Math.abs(r) < .5 ? ink > 245 : ink < 5))
              throw Error('Cord width or ink changed at ' + [i, u, r, bytes.slice(j, j + 3)]);
          }
        }
      }
      // The same stroke can pass behind or in front of a real support.
      st.view([0, 0, 6], [0, 0, 0]);
      const block = st.support([.5, 1, .25], [0, -.5, 1], { front: art.end });
      line.from.set(-1.5, 0, -.3);
      line.to.set(1.5, 0, .3);
      line.bow.set(0, 0, 0);
      const k = 4 * (512 * 144 + 251);
      block.position.z = 0;
      if (!line.hits(block.solid)) throw Error('Missed a block across the cord');
      for (const z of [1, -1, 1]) {
        block.position.z = z;
        if (line.hits(block.solid)) throw Error('Apparent overlap is clear in space');
        draw();
        if (bytes[k + (z > 0 ? 0 : 1)] < 245) throw Error('Cord depth');
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
    if (released !== 1) throw Error('Cord release count ' + released);
  });
  // Scaled glazes at exactly the same depth. A rounding difference
  // in the sort key used to reverse their colours during a pan.
  const order = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(128, 72);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'veils' }, N.rig('city'));
    try {
      const panel = (col, facing) => st.place(N.bake(32, 32, c => {
        c.globalAlpha = .54;
        c.fillStyle = col;
        c.fillRect(0, 0, 32, 32);
      }), 2, [0, 0, 0], { facing, soft: true });
      const pixel = new Uint8Array(4);
      const errors = [];
      for (const facing of ['fixed', 'upright', 'camera']) {
        const p = new T.Group(), red = panel('#ff0000', facing), blue = panel('#0000ff', facing);
        if (facing === 'fixed') {
          st.world.add(p);
          p.add(red, blue);
        }
        for (const dz of [0, -1e-7, 1e-7]) {
          let swaps = 0;
          for (let i = 0; i < 240; i++) {
            const t = i * Math.PI / 120;
            const d = new T.Vector3(2.9 * Math.cos(t), .73, 1.1 * Math.sin(t));
            st.view([d.x + 1.7 * Math.sin(t), 2.1, d.z + 4.6], d);
            red.position.set(0, .37 * Math.sin(t), 0);
            blue.position.set(0, .28 * Math.cos(t), dz);
            blue.scale.setScalar(1.61 + .48 * Math.sin(t * 4));
            if (facing === 'fixed') {
              p.position.copy(d);
              p.rotation.set(.09 * Math.cos(2 * t), .28 * Math.sin(t), .12 * t);
              red.position.x = .42 * Math.cos(3 * t);
              blue.position.x = .32 * Math.sin(t);
            } else {
              for (const layer of [red, blue]) layer.position.applyQuaternion(layer.quaternion).add(d);
            }
            st.begin(out);
            st.clear('#000000');
            st.show();
            st.end();
            renderer.readRenderTargetPixels(out, 64, 36, 1, 1, pixel);
            const last = dz < 0 ? 0 : 2;
            if (pixel[last] - pixel[2 - last] < 40) swaps++;
          }
          errors.push(swaps);
        }
        red.visible = blue.visible = false;
      }
      return errors;
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  assert.deepEqual(order, Array(9).fill(0), 'Coplanar blend or true depth order');
  // Two see-through sheets at a slant. Where they overlap without passing through each other, the nearer one is drawn over
  // the other. The first two pairs are a hair apart, where a strip used to go behind the pane it is in front of.
  const slant = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { mulberry32 } = await import('/src/engine/util.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 320, h = 180, out = new T.WebGLRenderTarget(w, h), px = new Uint8Array(4 * w * h);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'slant' }, N.rig('morning'));
    try {
      const sheets = ['#0000ff', '#ff0000'].map((col) => [[300, 300, 3], [500, 50, 5], [60, 400, 1]].map(([w, h, width]) => st.place(N.bake(w, h, (c) => {
        c.globalAlpha = .6;
        c.fillStyle = col;
        c.fillRect(0, 0, w, h);
      }, { anchor: [.5, .5], pad: 0 }), width, [0, 0, 0], { facing: 'fixed', soft: true })));
      const ray = new T.Raycaster(), dice = mulberry32(5), any = (a, b) => a + (b - a) * dice(), wrong = [];
      const shoot = () => {
        st.begin(out);
        st.clear('#000000');
        st.show();
        st.end();
        renderer.readRenderTargetPixels(out, 0, 0, w, h, px);
        return px.slice();
      };
      // (the one in front along a grid of rays, or neither when they miss or cross each other)
      const nearer = (a, b, across) => {
        let front = 0, behind = 0;
        for (let i = 0; i < across; i++) for (let j = 0; j < across * h / w; j++) {
          ray.setFromCamera(new T.Vector2((2 * i + 1) / across - 1, (2 * j + 1) / (across * h / w) - 1), st.eye);
          const p = ray.intersectObject(a, false)[0], q = ray.intersectObject(b, false)[0];
          if (p && q) p.distance < q.distance ? front++ : behind++;
        }
        return front && behind ? undefined : front ? a : behind ? b : undefined;
      };
      let pairs = 0;
      const look = (a, b, name) => {
        for (const m of sheets.flat()) m.visible = m === a || m === b;
        for (const m of [a, b]) m.updateMatrixWorld(true);
        const top = nearer(a, b, 64);
        if (!top) return;
        pairs++;
        const got = shoot();
        top.renderOrder = 1;
        const right = shoot();
        top.renderOrder = 0;
        let off = 0;
        for (let i = 0; i < got.length; i += 4) if (Math.abs(got[i] - right[i]) > 25 || Math.abs(got[i + 2] - right[i + 2]) > 25) off++;
        // (a small patch can hide a crossing that those rays went past)
        if (off > 3 && nearer(a, b, w)) wrong.push(name + ': ' + off);
      };
      st.view([0, 0, 6], [0, 0, 0], 55);
      const pane = sheets[0][0], strip = sheets[1][1];
      pane.position.set(0, -1, 0);
      strip.rotation.set(Math.PI / 4, 0, Math.PI / 4, 'ZXY');
      for (const y of [-1.28148, -1.28147]) {
        strip.position.set(-1, y, .3);
        look(pane, strip, 'the strip at ' + y);
      }
      for (let i = 0; i < 180; i++) {
        const a = sheets[0][i % 3], b = sheets[1][Math.floor(i / 3) % 3];
        for (const m of [a, b]) {
          m.position.set(any(-1.6, 1.6), any(-1, 1), any(-2, 2));
          m.rotation.set(any(-1.2, 1.2), any(-1.2, 1.2), any(-1.6, 1.6), 'XYZ');
          m.scale.setScalar(any(.5, 1.6));
        }
        look(a, b, 'pair ' + i);
      }
      return { pairs, wrong };
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  assert.ok(slant.pairs > 40, 'too few sheets one in front of the other: ' + slant.pairs);
  assert.deepEqual(slant.wrong, [], 'a sheet drawn behind the one it is in front of');
  // Tint premultiplied ink and its reflection. Even through dense
  // red air, half the blue backdrop should survive a half-covered card.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(480, 270);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'air' }, N.rig('morning'));
    try {
      const plate = N.bake(128, 128, (c) => {
        c.fillStyle = '#0000ff';
        c.fillRect(0, 0, 128, 128);
      });
      const bg = st.place(plate, 25, [0, 1, -8], { backdrop: true });
      const card = st.drawing(1.4, [0, 1, 0], { size: [120, 120] });
      const floor = st.place(plate, 6, [0, 0, 0], { facing: 'ground' });
      if (bg.material === floor.material || bg.material.fog || !floor.material.fog)
        throw Error('A sky on the same sheet changed the floor');
      floor.material.fog = false;
      st.mirror(card, floor, { tint: '#ffffff', fade: 5, opacity: 1 });
      st.view([0, 2, 5], [0, 0.06, 0], 38);
      for (const near of [0, 7, 0]) {
        st.begin(out);
        renderer.setRenderTarget(card.image);
        renderer.setClearColor(0, 0.5);
        renderer.clear();
        renderer.setRenderTarget(out);
        st.air(near, 1, '#ff0000');
        st.show();
        st.end();
        for (const [y, blue] of [
          [1, 128],
          [-1, 141],
        ]) {
          const q = new T.Vector3(0, y, 0).project(st.eye);
          const buf = new Uint8Array(4);
          renderer.readRenderTargetPixels(out, 240, Math.floor(135 + q.y * 135), 1, 1, buf);
          if (Math.abs(buf[2] - blue) > 2 || Math.abs(buf[0] - (near ? 0 : 255 - blue)) > 2)
            throw Error('Haze changed the coverage at ' + y + ' ' + buf);
        }
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // Turn through the join in an atlas-backed panorama. Check the
  // whole horizon for a roll or a line of clear texture padding.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(336, 189);
    const st = new N.DepthStage({ renderer, W:1920, H:1080, params:{}, id:'sky' }, N.rig('morning'));
    try {
      const art = N.pack({
        sky: [1012, 358, c => {
          c.fillStyle='#ff0000'; c.fillRect(0, 0, 1012, 179);
          c.fillStyle='#00ff00'; c.fillRect(0, 179, 1012, 179);
          c.fillStyle='#0000ff'; c.fillRect(0, 169, 1012, 20);
        }],
        wall: [16, 16, c => { c.fillStyle='#ffffff'; c.fillRect(0, 0, 16, 16); }],
      });
      const sky = st.panorama(art.sky, 360);
      const wall = st.support([45,45,20], [0,-22.5,-200], {front:art.wall});
      const row = new Uint8Array(336 * 4);
      for (let i=0; i<=24; i++) {
        const yaw = Math.PI*i/12 + .004, pitch = .16*Math.sin(2.37*yaw);
        wall.visible = !i;
        st.begin(out);
        st.clear('#ff00ff');
        st.frameOn([i,0,0], .8, {x:960, y:540, r:300}, {yaw,pitch,fov:39});
        if (st.coverScale(sky)>1) throw Error('short sky');
        st.show();
        st.end();
        const line = Math.floor(94.5*(1+Math.tan(pitch)/Math.tan(39*Math.PI/360)));
        for (const [y,k] of [[line,2],[line-27,1],[line+27,0]]) {
          renderer.readRenderTargetPixels(out,0,y,336,1,row);
          if (!i && k===2 && Math.min(...row.subarray(4*168,4*168+3))<252)
            throw Error('panorama covered distant solid');
          if (i) for (let x=0; x<336; x++) if (row[4*x+k]<248)
            throw Error('horizon broke at ' + [i,x,y,k,row[4*x+k]]);
        }
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // Neither cast nor contact should add orange light to a dark
  // green floor. The same shadows disappear in opaque air.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(480, 270);
    const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'cast' }, N.rig('morning'));
    try {
      const ink = N.bake(32, 32, (c) => {
        c.fillStyle = '#008800';
        c.fillRect(0, 0, 32, 32);
      });
      st.place(ink, 8, [0, 0, 0], { facing: 'ground' });
      st.place(ink, 2, [0, 1, 0]);
      st.shadows([0, 0, 0], 6, { direction: [0, 1, -1], opacity: 0.6, res: 256 });
      const owner = new T.Object3D();
      owner.position.set(-1.8, 0, 1);
      st.world.add(owner);
      st.footprint(owner, 1.5, 1.5);
      st.view([0, 3, 5], [0, 0, 0], 48);
      const read = (x: number) => {
        const q = new T.Vector3(x, 0, 1).project(st.eye);
        const buf = new Uint8Array(4);
        renderer.readRenderTargetPixels(out, Math.floor(240 + q.x * 240), Math.floor(135 + q.y * 135), 1, 1, buf);
        return buf;
      };
      for (const near of [10, 0, 10]) {
        st.begin(out);
        st.air(near, 1, '#ff0000');
        st.show();
        st.end();
        const light = read(1.8);
        if (light[3] !== 255 || (near ? light[1] < 60 : light[0] < 254)) throw Error('Lost floor ' + light);
        for (const x of [-1.8, 0]) {
          const shade = read(x);
          if (
            renderer.shadowMap.enabled ||
            shade[3] !== 255 ||
            shade[0] !== light[0] ||
            shade[2] !== light[2] ||
            (near ? shade[1] < 8 || shade[1] > 0.7 * light[1] : shade[1] !== light[1])
          )
            throw Error('Shadow at ' + x + ' on ' + light + ' gave ' + shade);
        }
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // A suspended platform moves into a shadow. A neighbouring
  // solid and the floor below are outside the receiving surfaces.
  // Try both setup orders and keep the separate draws as a control.
  for (const group of [0,1,2]) await page.evaluate(async (group) => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const out = new T.WebGLRenderTarget(320, 180);
    const st = new N.DepthStage({ renderer, W:1920, H:1080, params:{}, id:'treads' }, N.rig('city'));
    try {
      const art = N.bake(24, 24, c => {
        c.fillStyle = '#ffffff';
        c.fillRect(0,0,24,24);
      });
      const floor = st.place(art, 12, [0,-.35,0], { facing:'ground' });
      const first = st.support([.9,.2,1.1], [-.75,0,1], {front:art});
      const other = st.support([.9,.2,1.1], [.75,0,1], {front:art});
      const caster = st.place(art, 3, [0,1.5,0], {facing:'fixed'});
      const ramp = new T.Group();
      st.world.add(ramp);
      ramp.add(first);
      if (group===1) st.batch([first,other]);
      st.shadows([0,0,0],7,{onto:[first,first],direction:[0,1,-1],res:512,opacity:.63});
      if (group===2) st.batch([first,other]);
      if (first.children.length!==Number(!group) || other.children.length || floor.children.length) throw Error('duplicate cover');
      const cover = group ? st.world.children.find(p=>p.isInstancedMesh&&p.receiveShadow) : first.children[0];
      if (cover.geometry!==first.geometry || cover.castShadow) throw Error('rebuilding the receiver');
      st.view([0,3.8,6],[0,.05,.9],35);
      const data = new Uint8Array(4);
      const read = (x,y,z) => {
        const p = new T.Vector3(x,y,z).project(st.eye);
        renderer.readRenderTargetPixels(out,Math.floor((1+p.x)*160),Math.floor((1+p.y)*90),1,1,data);
        return data[1];
      };
      for(const x of [0,-1.8,0]) for (const lit of [true,false]) {
        st.world.position.z = group ? .36 : 0;
        ramp.position.set(x,.2 + x*.13,0);
        ramp.rotation.z = x*.095;
        caster.visible = !lit;
        st.begin(out); st.show(); st.end();
        const spot = first.solid.at(.5,1,.5);
        const g = read(spot.x,spot.y,spot.z);
        if (x===0 && !lit ? g<65 || g>145 : g<245) throw Error('shadow on moving support '+[x,lit,g]);
        if (read(.75,.2,1)<245 || read(0,-.35,1)<245) throw Error('shadow spilled across a gap');
      }
      if (group) {
        const paint = st.world.children.find(p=>p.isInstancedMesh&&p.castShadow);
        const matrix = new T.Matrix4();
        paint.getMatrixAt(0,matrix);
        const top = new T.Vector3(0,1,0).applyMatrix4(matrix).applyMatrix4(paint.matrixWorld);
        if (top.distanceTo(first.solid.at(.5,1,.5))>1e-6) throw Error('surface drift');
        // The visible box, its solid and its shadow keep the same
        // contact when the whole set is far from the world origin.
        const shift = 6688.711;
        st.world.position.x = shift;
        st.view([shift,3.8,6],[shift,.05,.9],35);
        st.begin(out); st.show(); st.end();
        paint.getMatrixAt(0,matrix);
        top.set(0,1,0).applyMatrix4(matrix).applyMatrix4(paint.matrixWorld);
        if (top.distanceTo(first.solid.at(.5,1,.5))>1e-6) throw Error('shifted surface drift');
        const value = read(top.x,top.y,top.z);
        if (value<65 || value>145) throw Error('lost the shadow after tracking');
        for(const seen of [false, true]) {
          ramp.visible=seen;
          st.begin(out); st.show(); st.end();
          if (cover.visible!==seen || paint.count!==1+Number(seen)) throw Error('hidden step');
        }
        st.world.remove(ramp);
        st.begin(out); st.show(); st.end();
        if (cover.visible || paint.count!==1) throw Error('detached step');
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  },group);
  // A block ends where its triangles do, and a floor cuts off what stands on it. Both come out like the average of the same
  // picture drawn eight times as large, and bit for bit the same however often they are drawn. Nothing else is touched:
  // neither a card that only passes through a surface nor a walk, which plants its feet wherever its card stands.
  const smooth = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const K = 8, w = 240, h = 135, sizes = [new T.WebGLRenderTarget(w, h), new T.WebGLRenderTarget(K * w, K * h)];
    const flat = color => N.bake(24, 24, c => { c.fillStyle = color; c.fillRect(0, 0, 24, 24); });
    // (its anchor is where it stands, and its ink runs on below that)
    const sheet = color => { const a = N.bake(100, 160, c => { c.fillStyle = color; c.fillRect(8, 8, 84, 152); }); a.ay = .93; return a; };
    const picture = (st, out, draw = () => {}) => {
      const p = new Uint8Array(4 * out.width * out.height);
      st.begin(out); st.clear('#101820'); draw(); st.show(); st.end();
      renderer.readRenderTargetPixels(out, 0, 0, out.width, out.height, p);
      return p;
    };
    const off = (st, fn) => { const own = st.smooth; st.smooth = () => {}; try { return fn(); } finally { st.smooth = own; } };
    const got = {}, stages = [];
    const make = () => { const st = new N.DepthStage({ renderer, W: 1920, H: 1080, params: {}, id: 'edges' + stages.length }, N.rig('city')); stages.push(st); return st; };
    try {
      {
        const st = make(), faces = { front: flat('#d03020'), top: flat('#f0f0e0'), side: flat('#2040c0') };
        st.place(flat('#305040'), 9, [0, 0, 0], { facing: 'ground' });
        const box = st.support([1.3, .8, .9], [.5, 0, .2], faces), far = [0, 1, 2].map(i => st.support([.5, .3 + .3 * i, .5], [-1.6 + .55 * i, 0, -1.4], faces));
        box.rotation.y = .43;
        st.batch(far);
        st.place(sheet('#30e080'), .55, [-.7, 0, .6]);
        st.place(sheet('#f0c020'), .3, [.45, .8, .25]);
        // (how far the picture is from the average of the large one, in levels: the mean over the edges, and the worst)
        const compare = () => {
          const small = picture(st, sizes[0]), large = picture(st, sizes[1]);
          let sum = 0, n = 0, bad = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            let far = 0, mixed = 0;
            for (let c = 0; c < 3; c++) {
              let all = 0, low = 255, high = 0;
              for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) {
                const p = large[4 * ((y * K + v) * w * K + x * K + u) + c];
                all += p; low = Math.min(low, p); high = Math.max(high, p);
              }
              far = Math.max(far, Math.abs(all / K / K - small[4 * (y * w + x) + c])); mixed = Math.max(mixed, high - low);
            }
            if (mixed > 40) { sum += far; n++; if (far > 45) bad++; }
          }
          return { mean: sum / n, n, bad };
        };
        got.views = [[[-2.6, 2.4, 5], [0, .4, 0]], [[1.9, 1.5, 4.4], [.1, .4, 0]], [[.3, 3.1, 3.9], [.2, .3, 0]]].map(([from, at]) => {
          st.view(from, at, 34);
          const on = compare(), hard = off(st, compare), first = picture(st, sizes[0]);
          st.view([0, 1, 6], [0, .4, 0], 41); picture(st, sizes[0]);
          st.view(from, at, 34);
          return { on, hard, same: picture(st, sizes[0]).every((v, i) => v === first[i]) };
        });
      }
      {
        const st = make(), who = st.drawing(1.2, [.7, 0, .3], { size: [100, 160], origin: [50, 149] });
        st.place(flat('#305040'), 9, [0, 0, 0], { facing: 'ground' });
        const through = st.place(sheet('#30e080'), .6, [-.6, -.4, .2]);
        let walks = false;
        const draw = () => { who.paint(st, (x, y) => st.rect(x, y - 60, 84, 150, '#e0a030')); if (walks) who.soles[0].lift = 0; };
        st.view([-1.4, 1.6, 4.6], [0, .4, 0], 34);
        const changed = () => { const a = picture(st, sizes[0], draw), b = off(st, () => picture(st, sizes[0], draw)); return a.filter((v, i) => v !== b[i]).length; };
        got.standing = changed();
        walks = true;
        got.left = changed();
        through.position.y = 0;
        got.stood = changed();
      }
      {
        // A ladder close before a long shelf, both before a wall and at an angle to the eye. By their middles the ladder can
        // be the farther one. Its soft edge must still lie over the shelf, and not over the wall behind them.
        const st = make(), all = [], put = (color, [u, v], width, x, z) => {
          all.push([st.place(N.bake(u, v, c => { c.fillStyle = color; c.fillRect(0, 0, u, v); }), width, [0, 0, 0], { facing: 'fixed' }), x, z]);
        };
        put('#ff0000', [300, 200], 9, 0, -1);
        put('#00ff00', [400, 60], 4, 1.45, 0);
        put('#0000ff', [20, 120], .16, -.2, .03);
        got.order = [-.7, -.35, -.1, 0, .1, .35, .7].map(turn => {
          const c = Math.cos(turn), s = Math.sin(turn), to = (x, z) => [x * c + z * s, 0, z * c - x * s];
          for (const [piece, x, z] of all) { piece.position.set(...to(x, z)); piece.rotation.y = turn; }
          st.view([0, .2, 5], [.2, 0, 0], 21);
          const p = picture(st, sizes[0]), [a, b] = [-.34, .5].map(x => new T.Vector3(...to(x, 0)).project(st.eye));
          let wall = 0;
          for (let x = Math.ceil((1 + a.x) * w / 2); x < (1 + b.x) * w / 2; x++) wall = Math.max(wall, p[4 * (Math.floor((1 + a.y) * h / 2) * w + x)]);
          return { turn, wall };
        });
      }
      return got;
    } finally {
      for (const st of stages) st.dispose();
      for (const out of sizes) out.dispose();
      renderer.dispose();
    }
  });
  for (const { on, hard, same } of smooth.views) {
    assert.ok(on.n > 300 && hard.mean > 20 && hard.bad > 60, `the view has hard edges to smooth: ${JSON.stringify(hard)}`);
    assert.ok(on.mean < .4 * hard.mean && on.bad < .2 * hard.bad, `edges come out smooth: ${JSON.stringify({ on, hard })}`);
    assert.ok(same, 'the same picture however often it is drawn');
  }
  assert.ok(smooth.standing > 0 && smooth.stood > 0, 'the line where a floor cuts off a sheet that stands on it');
  assert.equal(smooth.left, 0, 'no line under a walk, or where a card passes through');
  for (const { turn, wall } of smooth.order) assert.ok(wall < 6, `the wall shows through the edge of a ladder before a shelf, turned by ${turn}: ${wall}`);
  // A dense moving group in one depth band. Compare the actual
  // premultiplied edges and holes with a draw per illustration.
  for (const sheet of [false, true])
    for (const crossing of [false, true]) {
      const group = await page.evaluate(
        async ({ sheet, crossing }) => {
          const T = await import('/@id/three');
          const N = await import('/src/nutlight/index.ts');
          const renderer = new T.WebGLRenderer();
          renderer.autoClear = false;
          const w = 480,
            h = 270;
          const out = new T.WebGLRenderTarget(w, h);
          const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'school' }, N.rig('morning'));
          const { ring, star } = N.pack({
            ring: [
              158,
              116,
              (c) => {
                const shape = N.ell(81, 62, 72, 52);
                shape.addPath(N.ell(58, 49, 21, 22));
                c.fillStyle = N.lgrad(c, 20, 0, 101, 34, [
                  [0, '#f75d16'],
                  [1, '#6126c8'],
                ]);
                c.fill(shape, 'evenodd');
              },
            ],
            star: [
              113,
              127,
              (c) => {
                c.fillStyle = '#66ef51';
                c.fill(new Path2D('M4 109 Q81 90 64 6 Q78 82 108 102 Q49 82 4 109Z'));
              },
              { anchor: [0.235, 0.72], pad: 8 },
            ],
          });
          const multi = renderer.extensions.has('WEBGL_multi_draw');
          // An outside drawing passes through the group, both against
          // and behind its antialiased edges.
          const visitor = crossing
            ? st.place(
                N.bake(128, 128, (c) => {
                  c.fillStyle = '#fcf6f0';
                  c.fillRect(0, 0, 128, 128);
                }),
                2,
                [0, 0, 0]
              )
            : undefined;
          const parent = new T.Group();
          st.world.add(parent);
          const copies = Array.from({ length: 65 }, (_, i) => {
            const p = st.place(
              sheet && i % 3 === 1 ? star : ring,
              0.474,
              [1.71 * Math.cos(i * 2), 0.74 * Math.cos(i * 1.62), 0],
              { castShadow: false }
            );
            if (i % 2) parent.add(p);
            return p;
          });
          const frame = (i: number) => {
            st.begin(out);
            st.clear('#000000');
            parent.visible = i < 8;
            if (visitor) {
              visitor.position.z = (i - 5) * 0.2;
              visitor.visible = i < 11;
            }
            parent.rotation.y = i * 0.18;
            for (const [j, p] of copies.entries()) {
              p.visible = (j + i) % 11 !== 1 && i < 11;
              p.position.z = Math.cos(i * 0.53 + 3 * j) * 0.49;
              p.rotation.z = j * 0.23 + i * 0.09;
            }
            // A tracking shot can be a long way from the set's origin.
            // Comparing here catches rounding before the camera transform.
            const x = i === 5 ? 8731.42 : i === 9 ? -6150.73 : 0;
            st.world.position.x = x;
            st.view([x + 1.19 * Math.sin(i * 0.46), crossing ? 0 : 0.74, 3.95], [x, 0, 0]);
            st.show();
            st.end();
            const pixels = new Uint8Array(w * h * 4);
            renderer.readRenderTargetPixels(out, 0, 0, w, h, pixels);
            return { pixels, draws: renderer.info.render.calls };
          };
          try {
            const before = Array.from({ length: 12 }, (_, i) => frame(i));
            st.batch(copies, visitor ? [visitor] : []);
            let errors = 0,
              largest = 0;
            for (const [i, ref] of before.entries()) {
              const { pixels, draws } = frame(i);
              const expected = crossing ? draws === 2 || draws === 3 : draws === 1;
              if (i < 11 && (ref.draws < 14 || ((!sheet || multi) && !expected)))
                throw Error('batch calls: ' + [ref.draws, draws]);
              if (i === 11 && draws > 0) throw Error('hidden copies still drawn');
              for (let j = 0; j < pixels.length; j++) {
                const d = Math.abs(ref.pixels[j] - pixels[j]);
                if (d > 3) errors++;
                largest = Math.max(largest, d);
              }
            }
            return { errors, largest };
          } finally {
            out.dispose();
            st.dispose();
            renderer.dispose();
          }
        },
        { sheet, crossing }
      );
      console.log({ sheet, crossing, group });
      assert.ok(group.errors < 80 && group.largest < 40, 'lost coverage in repeated art');
    }
  // Compare the light pool with distances at actual camera rays on
  // both sides of a moving face edge, including a light just behind.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer(), out = new T.WebGLRenderTarget(160, 90);
    renderer.autoClear = false;
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'pool' }, N.rig('hub'));
    const front = N.bake(64,64,c => c.fillRect(0,0,64,64));
    const block = st.support([3.1,2.6,2.87],[0,0,0],{front}), frame = new T.Group();
    st.world.add(frame);
    frame.add(block);
    const lamp = st.lamp('#ff0000',2.3), data = new Uint8Array(160*90*4);
    const ray = new T.Raycaster(), hit = new T.Vector3(), local = hit.clone(), uv = new T.Vector2();
    let lit = 0;
    try {
      for (const face of ['top','bottom','left','right','front','back']) {
        const spot = lamp.spill(block, face, {radius:1,strength:1});
        for (const [i,height] of [.12,.0,-.1,.45].entries()) {
          frame.scale.set(1.3,.82,1);
          frame.rotation.set(i,.3,-i*.32);
          block.rotation.set(.6,-.2,1.23);
          const p = spot.getWorldPosition(new T.Vector3());
          const n = new T.Vector3(0,0,1).applyNormalMatrix(new T.Matrix3().getNormalMatrix(spot.matrixWorld));
          const plane = new T.Plane().setFromNormalAndCoplanarPoint(n,p);
          const inv = spot.matrixWorld.clone().invert();
          const source = spot.localToWorld(new T.Vector3(.46,.02*i,0)).addScaledVector(n,height);
          lamp.at(source,.95);
          st.begin(out);
          st.clear('#000000');
          st.view(p.clone().addScaledVector(n,7),p,39);
          st.show();
          st.end();
          renderer.readRenderTargetPixels(out,0,0,160,90,data);
          for(let y=0;y<90;y+=2) for(let x=0;x<160;x+=2) {
            ray.setFromCamera(uv.set((x+.5)/80-1,(y+.5)/45-1),st.eye);
            ray.ray.intersectPlane(plane,hit);
            local.copy(hit).applyMatrix4(inv);
            const d = Math.max(Math.abs(local.x),Math.abs(local.y));
            if (Math.abs(d-.5)<.02) continue; // (the edge itself is smooth)
            const q = hit.distanceToSquared(source);
            const red = d>.5 || height<0 ? 0 : 255*.95*Math.max(0,1-q)**2/(1+12*q);
            if (Math.abs(red-data[4*(y*160+x)])>2) throw Error('Lamp on '+[face,i,x,y]);
            if (red>45) lit++;
          }
        }
        spot.removeFromParent();
      }
      if (lit<100) throw Error('No bright pool on this surface');
    } finally {
      st.dispose(); out.dispose(); renderer.dispose();
    }
  });
  // Projections of bounding centres cross in depth during a tilt or
  // pan past a window assembled from parts. Their planes stay apart.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer(), out = new T.WebGLRenderTarget(320, 180);
    renderer.autoClear = false;
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'pitch' }, N.rig('morning'));
    const paint = (fill: string) => (c: CanvasRenderingContext2D) => {
      c.fillStyle = fill;
      c.fillRect(0, 0, 128, 128);
    };
    const { back, front } = N.pack({
      back: [128, 128, paint('#1266ff')],
      front: [128, 128, paint('rgba(243,26,31,.62)')],
    });
    const far = st.place(back, 2, [0, .66, 0]);
    const near = st.place(front, 2, [0, -.16, .03]);
    const visitor = st.place(N.bake(128, 128, paint('rgba(78,223,33,.61)')), 2, [0, .25, .015]);
    const read = (pitch: number, visible: boolean, side = .5, angle = 0) => {
      st.begin(out);
      st.clear('#000000');
      st.view([side, pitch, 5], [0, 0, 0]);
      if (angle) {
        far.parent!.rotation.set(-.08, .27, angle);
        for (const p of [far,near,visitor]) p.rotation.set(0,0,0);
      }
      visitor.visible = visible;
      st.show();
      st.end();
      const d = new Uint8Array(4);
      renderer.readRenderTargetPixels(out, 160, 90, 1, 1, d);
      return d;
    };
    try {
      far.renderOrder = -2;
      visitor.renderOrder = -1;
      const expected = [read(0, false), read(0, true)];
      if (expected[0][2] < 80 || expected[1][1] < 42) throw Error('Missing background or visitor');
      far.renderOrder = visitor.renderOrder = 0;
      const frame = new T.Group();
      st.world.add(frame);
      frame.add(far, near, visitor);
      for (const batch of [false, true]) {
        frame.rotation.set(0,0,0);
        far.position.set(0,.66,0); near.position.set(0,-.16,.03);
        visitor.position.set(0,.25,.015);
        if (batch) st.batch([near, far], [visitor]);
        for (const y of [-2, 1.5, 3.5, 0]) for (const [i, ref] of expected.entries()) {
          const d = read(y, i === 1);
          if (d.some((v, k) => Math.abs(v - ref[k]) > 2)) throw Error('Lost edge at ' + [batch, y, i, d]);
        }
        far.position.x = -.57;
        near.position.x = .61;
        for (const x of [-1.8,-1,.3,1.82,2.84]) for(const [i,ref] of expected.entries()) {
          const d=read(.93,i===1,x,.14*x);
          if (d.some((v,k)=>Math.abs(v-ref[k])>2)) throw Error('Lost trim at ' + [batch,x,i,d]);
        }
      }
    } finally {
      out.dispose();
      st.dispose();
      renderer.dispose();
    }
  });
  const scores = await page.evaluate(async () => {
    const { paintLimb, limbKnots, limbShape, limbBounds, overlaps, FUR } = await import('/src/nutlight/index.ts');
    const c = document.createElement('canvas');
    const size = 366,
      half = 183,
      x = 1456,
      y = -1032;
    c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    // An end folds all the way back, two knots coincide, and the
    // little one disappears into the large one. Both directions
    // leave the same winding even at the cusp.
    const chain = [
      { x: 110, y: 180, r: 11 },
      { x: 195, y: 179.99, r: 21 },
      { x: 195, y: 179.99, r: 21 },
      { x: 200, y: 180, r: 8 },
      { x: 250, y: 180, r: 16 },
      { x: 212, y: 180, r: 11 },
      { x: 184, y: 180.04, r: 25 },
    ];
    for (const points of [chain, [...chain].reverse()]) {
      const shape = limbShape(points);
      for (let i = 100; i <= 264; i++) {
        if (!g.isPointInPath(shape, i, 180) || g.isPointInPath(shape, i, 210))
          throw Error('pinch or spill at the folded limb');
      }
    }
    const scores = [];
    for (const suit of [false, true]) {
      let checked = 0,
        dim = 0,
        covered = 0,
        color = 0,
        alpha = 0;
      const n = 361;
      for (let i = 0; i < n; i++) {
        const q = (i * 2 * Math.PI) / (n - 1),
          k = 1 + 0.117 * Math.sin(q * 3),
          ang = 1.72 * Math.cos(q);
        const a = [x, y],
          b = [x + 62 * k * Math.cos(ang), y + 62 * k * Math.sin(ang)];
        const bend = ang + Math.sin(q * 2) * 2.88;
        const end = [b[0] + 58 * k * Math.cos(bend), b[1] + 58 * k * Math.sin(bend)];
        const radii = [26 * Math.sqrt(k), 29 * Math.sqrt(k), 18];
        const opt = { suit, side: i > 180 ? -1 : 1 };
        const draw = (part?: string) => paintLimb(g, FUR.amber, a, b, end, radii, { ...opt, part });
        const capture = (split: boolean) => {
          g.clearRect(0, 0, size, size);
          g.save();
          g.translate(half - x, half - y);
          if (split) {
            draw('upper');
            draw('lower');
          } else draw();
          g.restore();
          return g.getImageData(0, 0, size, size).data;
        };
        const plain = capture(false),
          split = capture(true);
        const knots = limbKnots(a, b, end, ...radii);
        // Compare the same clearance query a scene runs against the
        // rendered contour, approaching from every side. A point a
        // little inside must hit. A point just outside has clear air.
        const guides = limbBounds(knots);
        for (let j = 0; j < 24; j++) {
          const u = Math.cos((j * Math.PI) / 12), v = Math.sin((j * Math.PI) / 12);
          const extent = (k) => k.x * u + k.y * v + k.r;
          const p = knots.reduce((a, b) => extent(a) > extent(b) ? a : b);
          for (const gap of [-1.75, 1.75]) {
            const px = Math.floor(half - x + p.x + u * (p.r + gap));
            const py = Math.floor(half - y + p.y + v * (p.r + gap));
            const pt = [px + 0.5 - half + x, py + 0.5 - half + y];
            const hits = overlaps(guides, [{name:'probe',a:pt,r:0}]);
            const ink = plain[(py * size + px) * 4 + 3]!;
            if (hits.length !== +(gap < 0) || (hits.length ? ink < 250 : ink > 5))
              throw Error('limb boundary ' + [suit, i, j, gap, hits.length, ink]);
          }
        }
        for (const p of knots)
          for (let j = 0; j < 24; j++) {
            const w = (j * Math.PI) / 12;
            const dx = Math.floor(half + p.x - x + (p.r - 2.4) * Math.cos(w));
            const dy = Math.floor(half + p.y - y + (p.r - 2.4) * Math.sin(w));
            const pos = (dy * size + dx) * 4 + 3;
            checked++;
            if (!(plain[pos] >= 251 && split[pos] >= 251)) dim++;
          }
        // Edge coverage varies slightly with canvas antialiasing.
        // Check alpha over the footprint and color inside its opaque area.
        for (let p = 3; p < plain.length; p += 4) {
          const a = plain[p],
            b = split[p];
          alpha += Math.abs(a - b);
          if (a === 255 && b === 255) {
            covered++;
            color += Math.max(
              Math.abs(plain[p - 1] - split[p - 1]),
              Math.abs(plain[p - 2] - split[p - 2]),
              Math.abs(plain[p - 3] - split[p - 3])
            );
          }
        }
      }
      scores.push({ suit, n, checked, dim, covered, meanColor: color / covered, meanAlpha: alpha / covered });
    }
    return scores;
  });
  // Sleeves in profile through ten seconds of standing still. On an integrated GPU the browser filled about one in a
  // thousand wrong when its outline had arcs, and a corner shot out of the arm. (These ten seconds hold some of those.)
  // The same outline on a CPU canvas is the measure.
  const shards = await page.evaluate(async () => {
    const { WebGLRenderer } = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new WebGLRenderer(), st = new N.Stage({ renderer, params: {}, W: 1920, H: 1080, id: 'sleeves' }, N.rig('city'));
    const actor = new N.Squirrel(N.CAST.amber), sleeves: any[] = [], points = actor.sleeveKnots;
    actor.sleeveKnots = function (...a) { const k = points.apply(this, a); sleeves.push(k); return k; };
    const size = 260, across = 8, bad: string[] = [];
    for (let batch = 0; batch < 6; batch++) {
      sleeves.length = 0;
      for (let i = 0; i < 16; i++) actor.bounds(0, 0, N.alive(N.POSE.stand, 3008 + 1.6 * batch + i / 10, 4));
      const [gpu, cpu] = [false, true].map((willReadFrequently) => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = size * across;
        const c = cv.getContext('2d', { willReadFrequently, ...(!willReadFrequently && { colorType: 'float16' }) })!;
        for (let i = 0; i < across * across; i++) {
          const s = i % 2 ? 1.25 : 1;
          c.setTransform(s, 0, 0, s, size * (i % across) + 90, size * Math.floor(i / across) + 340);
          c.fill(N.limbShape(sleeves[i >> 1]));
        }
        const copy = document.createElement('canvas');
        copy.width = copy.height = cv.width;
        const g = copy.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(cv, 0, 0);
        return new Uint32Array(g.getImageData(0, 0, cv.width, cv.width).data.buffer);
      });
      const off = new Map<number, number>();
      for (let i = 0; i < gpu.length; i++)
        if (gpu[i] !== cpu[i] && Math.abs((gpu[i]! >>> 24) - (cpu[i]! >>> 24)) > 60) {
          const cell = Math.floor(i / (size * across) / size) * across + Math.floor((i % (size * across)) / size);
          off.set(cell, (off.get(cell) ?? 0) + 1);
        }
      for (const [cell, n] of off) if (n > 100) bad.push(batch + '/' + cell + ': ' + n);
    }
    st.dispose();
    renderer.dispose();
    return bad;
  });
  assert.deepEqual(shards, [], 'a sleeve filled outside its outline');
  for (const s of scores) {
    console.log(s);
    assert.equal(s.dim, 0, 'hole inside the sleeve');
    assert.ok(s.covered > 1e6 && s.meanColor < 0.25 && s.meanAlpha < 1.5, 'split sleeve changes the drawing');
  }
  // Track the reflection in each open eye through the corners.
  // A real blink should cover it. At profile the far eye is hidden.
  const glints = await page.evaluate(async () => {
    const { faceInk, FUR, POSE } = await import('/src/nutlight/index.ts');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 90;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const fur = { ...FUR.amber, glint: '#ff00ff' };
    function visible(face, side, scale = 1) {
      const [x, y] = face[side];
      c.resetTransform();
      c.clearRect(0, 0, 90, 90);
      c.setTransform(scale, 0, 0, scale, 45 - scale * x, 45 - scale * y);
      c.save();
      c.clip(face.outline);
      face.eyes(c);
      // The nose catches the same light and can cover the far eye.
      c.globalCompositeOperation = 'destination-out';
      c.fill(face.nose);
      c.restore();
      const ink = c.getImageData(0, 0, 90, 90).data;
      let dots = 0;
      for (let i = 0; i < ink.length; i += 4)
        if (ink[i]! > 190 && ink[i + 1]! < 80 && ink[i + 2]! > 190 && ink[i + 3]! > 120) dots++;
      return dots;
    }
    for (const angle of [0, 18, 42, 55, 90])
      for (const side of ['near', 'far'] as const) {
        if (side === 'far' && angle > 42) continue;
        for (const eye of [1, 0])
          for (const lookY of [-0.77, 0, 0.85, undefined])
            for (const lookX of [-1, -0.5, 0, 0.5, 1]) {
              const yaw = ((angle - 42) * Math.PI) / 180;
              const face = faceInk(fur, { ...POSE.stand, eye, turn: 1, yaw, expr: { lookX, lookY } });
              const dots = visible(face, side);
              if (eye ? dots < 2 : dots) return { angle, side, eye, lookX, lookY, dots };
            }
      }
    // Follow the far eye all the way behind the bridge. Allow a
    // few antialiased pixels at the edge as the reflection leaves.
    for (const lookY of [-.64, 0, .91]) {
      let hidden = false;
      for (let angle = 36; angle <= 72; angle += .5) {
        const face = faceInk(fur, { ...POSE.stand, turn: 0, yaw: angle * Math.PI / 180, expr: { lookY } });
        const dots = visible(face, 'far', 2);
        if ((angle <= 47 && dots < 2) || (hidden && dots > 4) || (angle >= 67 && dots))
          return { angle, lookY, dots, hidden };
        if (dots < 2) hidden = true;
      }
    }
    return null;
  });
  assert.deepEqual(glints, null, 'catchlight should follow the open eye and disappear under the lid');
  // At the first hint of a wider eye the shaded cheek used to
  // disappear under a flat patch of cream. Compare both controls.
  const flash = await page.evaluate(async () => {
    const { faceInk, FUR, POSE } = await import('/src/nutlight/index.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 296;
    canvas.height = 196;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    c.translate(148, 190);
    let worst = 0;
    for (const angle of [0, 18, 32, 42, 54, 66, 89]) {
      const yaw = (angle * Math.PI) / 180;
      const paint = (wide: number, eye: number) => {
        c.clearRect(-148, -190, 296, 196);
        faceInk(FUR.amber, { ...POSE.stand, turn: 0, yaw, eye, expr: { wide } }).head(c);
        return c.getImageData(0, 0, 296, 196).data;
      };
      const before = paint(0, 1);
      for (const after of [paint(1e-7, 1), paint(0, 1 + 1e-8)]) {
        let changed = 0;
        for (let i = 0; i < before.length; i += 4)
          if (Math.abs(before[i + 1]! - after[i + 1]!) > 8) changed++;
        worst = Math.max(worst, changed);
      }
    }
    return worst;
  });
  assert.ok(flash < 16, `cheek flashed when the eye opened (${flash} pixels)`);
  // Blink, look down and open wide. At three-quarter views the far
  // eye passes behind the nose, including when the chin tips up.
  await page.evaluate(async () => {
    const { faceInk, FUR, POSE } = await import('/src/nutlight/index.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 190;
    canvas.height = 150;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const pixels = () => c.getImageData(0, 0, 190, 150).data;
    for (const angle of [0, 17, 24, 31, 34, 37, 40, 43, 46, 49, 52, 55, 58, 61, 64, 77, 86, 90])
      for (const nod of [-.21, -.071, 0, .08, .21]) {
        const p = { ...POSE.stand, turn: 0, yaw: angle * Math.PI / 180, nod };
        c.setTransform(2, 0, 0, 2, angle < 24 ? 32 : -64, angle > 58 ? 158 : 189);
        c.clearRect(-90, -144, 312, 230);
        c.fill(faceInk(FUR.amber, p).nose);
        const nose = pixels();
        const draw = (eye: number, lookX = 0, lookY = 0, wide = 0) => {
          c.clearRect(-90, -144, 312, 230);
          faceInk(FUR.amber, { ...p, eye, expr: { lookX, lookY, wide } }).head(c);
          return pixels();
        };
        const shut = draw(.03);
        const open = [draw(1), draw(1.3), draw(1, -.43, .62, 1), draw(1, .62, .53)];
        let area = 0;
        for (let i = 3; i < nose.length; i += 4) {
          if (nose[i] !== 255) continue;
          area++;
          if (shut[i]! < 250) throw Error('nose cropped at ' + [angle, nod]);
          for (const ink of open)
            for (let j = i - 3; j < i; j++)
              if (Math.abs(ink[j]! - shut[j]!) > 4) throw Error('eye over nose at ' + [angle, nod]);
        }
        if (area < 500) throw Error('nose outside sample');
      }
  });
  // Sweep the actual lip strokes and dark opening. The little link
  // to the nose is intentional contact, so leave just that stroke out.
  const faces = await page.evaluate(async () => {
    const { faceInk, FUR, POSE, EXPR } = await import('/src/nutlight/index.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 428;
    canvas.height = 212;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const pixels = () => {
      const im = c.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < im.length; i += 4) if (im[i]! > 110) return true;
      return false;
    };
    c.setTransform(2, 0, 0, 2, 122, 184);
    const poses = { ...EXPR, vowel: { open: 1, round: 1 }, laugh: { open: 1, smile: 1 }, cry: { open: 1, smile: -0.8 } };
    let n = 0;
    for (const nod of [-0.21, 0, 0.21])
      for (let angle = 0; angle <= 90; angle += 5) {
        // A backwards turn in a fur tip can punch holes inside
        // the cheek. Compare the filled skin to the plain outline.
        const face = faceInk(FUR.amber, { ...POSE.stand, yaw: (angle * Math.PI) / 180, nod });
        for (const side of [-1, 1]) {
          c.setTransform(4, 0, 0, 4, 214 - side * 374, 304);
          c.clearRect(-156, -90, 312, 136);
          c.fill(face.outline);
          const under = c.getImageData(0, 0, canvas.width, canvas.height).data;
          c.clearRect(-156, -90, 312, 136);
          face.head(c, { forelock: side === 1, glasses: angle % 2 === 0 });
          const painted = c.getImageData(0, 0, canvas.width, canvas.height).data;
          for (let i = 3; i < under.length; i += 4) {
            if (under[i] === 255 && painted[i]! < 224) throw Error('hole in cheek ' + [angle, nod, side]);
          }
        }
        c.setTransform(2, 0, 0, 2, 122, 184);
        for (const [name, expr] of Object.entries(poses)) {
          const ink = faceInk(FUR.amber, { ...POSE.stand, yaw: (angle * Math.PI) / 180, nod, expr });
          c.clearRect(-68, -96, 224, 130);
          ink.mouth(c);
          if (!pixels()) throw Error('empty mouth ' + name);
          c.save();
          c.globalCompositeOperation = 'destination-out';
          c.fill(ink.outline);
          if (pixels()) throw Error('lip outside the face ' + [name, angle, nod]);
          c.restore();
          c.clearRect(-68, -96, 224, 130);
          ink.mouth(c);
          c.save();
          c.globalCompositeOperation = 'destination-in';
          c.fill(ink.nose);
          if (pixels()) throw Error('mouth crossed the nose ' + [name, angle, nod]);
          c.restore();
          n++;
        }
      }
    return n;
  });
  console.log({ faces });
  // The same instant comes out the same wherever the player was before.
  // The wind used to be laid out round the last frame's camera, and a
  // lake view in layers let the last picture through at the horizon.
  const again = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 960, h = 540, out = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType });
    const R = N.rig('golden'), ctx = { renderer, params: {}, W: 1920, H: 1080 };
    const flat = new N.Stage({ ...ctx, id: 'again' }, R), deep = new N.DepthStage({ ...ctx, id: 'again-deep' }, R);
    const tuft = (st) => st.build(() => N.bakeAt(300, 220, 150, 210, (c) => N.paintSpray(c, R, 280, 190, { seed: 5 }), { flex: { root: [0, 0], tip: [0, -190] } }));
    const read = () => {
      const bytes = new Uint16Array(w * h * 4);
      renderer.readRenderTargetPixels(out, 0, 0, w, h, bytes);
      return bytes;
    };
    const apart = (a: Uint16Array, b: Uint16Array) => a.reduce((n, v, i) => n + Number(v !== b[i]), 0);
    try {
      const lake = flat.build(() => N.valley(2240, 1180, R, { res: 0.6, horizon: 0.38, sun: 0.7 })), grass = tuft(flat);
      const paint = (under: string, t: number) => {
        flat.begin(out);
        flat.clear(under);
        flat.stir(t).sprite(lake, 960, 540);
        for (let i = 0; i < 6; i++) flat.sprite(grass, 240 + 290 * i, 900, { still: i % 2 === 0 });
        flat.flush();
        return read();
      };
      const first = paint('#000000', 2.4);
      paint('#FFFFFF', 7.1);
      const seam = apart(first, paint('#FFFFFF', 2.4));
      const plant = tuft(deep);
      for (let i = 0; i < 40; i++) deep.place(plant, 1.4, [-6 + 0.31 * i, 0, -((i * 7) % 11)]);
      const visit = (from) => {
        deep.begin(out).stir(5).view(from, [0, 1, 0]);
        deep.show();
        deep.begin(out).stir(2.4).view([1, 1.6, 6], [0, 1, 0]);
        deep.show();
        return read();
      };
      const near = visit([1, 1.6, 6]);
      return { seam, wind: apart(near, visit([9.3, 2.2, 14])), moved: apart(first, paint('#000000', 2.9)) };
    } finally {
      flat.dispose();
      deep.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  assert.deepEqual([again.seam, again.wind], [0, 0], 'the last frame left a trace');
  assert.ok(again.moved > 1000, 'nothing stirred');
  // Wind reads a drawing's paint a little to one side. On a depth card
  // it read past the edge and brought in the drawing beside it in the
  // atlas: a red panel showed at the sides of a green plant.
  const bled = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 960, h = 540, out = new T.WebGLRenderTarget(w, h), bytes = new Uint8Array(w * h * 4);
    const deep = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'bled' }, N.rig('city'));
    try {
      const [tall, short] = deep.build(() => {
        const atlas = new N.Atlas(1800, 440), flex = { root: [200, 370], tip: [200, 15], flutter: 0.12 };
        const fill = (color: string, x: number, wide: number, tall: number) => (c: CanvasRenderingContext2D) => {
          c.fillStyle = color;
          c.fillRect(x, 370 - tall, wide, tall);
        };
        return [370, 240].map((tall) => {
          atlas.add(400, 370, fill('#FF0000', 0, 400, 370));
          return atlas.add(400, 370, fill('#00FF00', 170, 60, tall), { anchor: [0.5, 0.5], flex });
        });
      });
      // By itself and mirrored, two of a kind in a batch, and two kinds in another.
      const at = (art, x: number, y: number) => deep.place(art, 1.4, [x, y, 0]);
      at(tall, -2.2, 0.8);
      at(tall, -2.2, -0.8).scale.x *= -1;
      deep.batch([at(tall, 0, 0.8), at(tall, 0, -0.8)]);
      deep.batch([at(tall, 2.2, 0.8), at(short, 2.2, -0.8)]);
      return [0, 1, 0.75, 0.5, -0.5, -1].map((wind, i) => {
        deep.begin(out).stir(i / 2, () => wind).view([0, 0, 6], [0, 0, 0]);
        deep.show();
        renderer.readRenderTargetPixels(out, 0, 0, w, h, bytes);
        const n = { red: 0, green: 0, side: 0 };
        for (let j = 0; j < bytes.length; j += 4) {
          if (bytes[j]! > 60) n.red++;
          if (bytes[j + 1]! > 150) { n.green++; n.side += (j / 4) % w; }
        }
        return n;
      });
    } finally {
      deep.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  assert.deepEqual(bled.map((n) => n.red), bled.map(() => 0), 'the wind brought in the drawing next door');
  assert.ok(bled.every((n) => n.green > 0.9 * bled[0]!.green), 'the wind lost some of the plant');
  assert.ok(Math.abs(bled[1]!.side / bled[1]!.green - bled[5]!.side / bled[5]!.green) > 2, 'the plants stood still');
  // A light from behind runs along the edge of the head. As a turn
  // brings the far eye up to that edge it tinted the white of it, and
  // the eye looked sore. The fur over the brow and beside the eye does
  // take the light: left out there, the line broke off in two steps.
  const edges = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 640, h = 640, out = new T.WebGLRenderTarget(w, h);
    const [lit, plain] = [0, 1].map(() => new Uint8Array(w * h * 4));
    const st = new N.Stage({ renderer, params: {}, W: w, H: h, id: 'edges' }, N.rig('hub'));
    const actor = new N.Squirrel(N.CAST.amber, { height: 640 }), rows: Record<string, number>[] = [];
    try {
      for (const face of [1, -1]) for (const [yaw, rx] of [[42, 6.7], [49, 6.2], [56, 4.8]] as const) {
        const p = { ...N.POSE.stand, yaw: (yaw * Math.PI) / 180, turn: 0 }, x = 320 - 60 * face, y = 700;
        const o = { view: 'front', face, scale: 1.2 } as const;
        for (const buffer of [plain, lit]) {
          const sun = { x: x + face * 900, y: 100, r: 3400, near: .8, width: 8, wash: 0, rim: buffer === lit ? 3.6 : 0, backlight: true, color: '#52a8ff' };
          st.begin(out);
          st.clear('#203050');
          actor.draw(st, x, y, p, { ...o, sources: [sun], light: { rim: Number(buffer === lit) } });
          st.end();
          renderer.readRenderTargetPixels(out, 0, 0, w, h, buffer);
        }
        // From the screen into the head's own units, by its neck and near eye.
        const { neck, eye } = actor.joints(x, y, p, o), ink = N.faceInk(N.FUR.amber, p, 'front');
        const [a, b] = [(eye[0] - neck[0]) * face, eye[1] - neck[1]], [u, v] = ink.near, d = u * u + v * v;
        const c = (a * u + b * v) / d, s = (b * u - a * v) / d, k = c * c + s * s;
        const seen = { face, yaw, eye: 0, fur: 0 };
        for (let i = 0; i < w * h; i++) {
          const px = ((i % w) + .5 - neck[0]) * face, py = h - Math.floor(i / w) - .5 - neck[1];
          const X = (c * px + s * py) / k - ink.far[0], Y = (c * py - s * px) / k - ink.far[1];
          // (a pixel the contour half covers keeps up to half of the light)
          if (X < -40 || X > 40 || Math.max(...[0, 1, 2].map((q) => Math.abs(lit[4 * i + q] - plain[4 * i + q]))) < 144) continue;
          if (X > -8 && (X / rx) ** 2 + ((Y + 2) / 26) ** 2 < 0.8) seen.eye++;
          if (Y > -66 && Y < -46) seen.fur++;
        }
        rows.push(seen);
      }
      return rows;
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  console.log({ edges });
  for (const { face, yaw, eye, fur } of edges) {
    assert.ok(fur > 20, `no light along the brow at ${yaw}, facing ${face}`);
    assert.equal(eye, 0, `the light on the head's edge reached the far eye at ${yaw}, facing ${face}`);
  }
  // Two examples stood a laptop in a box worked out by hand, and it cut
  // the top off the lid. A fitted box holds all that a roomy one does,
  // with the origin in the same place, and nothing touches its sides.
  const fitted = await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const R = N.rig('hub'), half = 1300, res = 0.5;
    const things: Record<string, (c: CanvasRenderingContext2D) => void> = {
      screen: (c) => N.paintNotebook(c, R, 492, { diagram: 'orbit', slant: 0.41 }),
      lid: (c) => N.paintNotebook(c, R, 465, { back: true, slant: -0.31 }),
      mast: (c) => {
        c.fillStyle = '#FFFFFF';
        c.fillRect(300, -900, 1, 700);
      },
      light: (c) => N.pool(c, -40, 60, 330, 90, '#FFD9A8', 0.9),
      haze: (c) => {
        c.filter = 'blur(14px)';
        c.fillStyle = '#FFFFFF';
        c.fillRect(-60, -500, 120, 90);
      },
    };
    const wrong: string[] = [], sizes: Record<string, number[]> = {};
    for (const [name, paint] of Object.entries(things)) {
      const fit = N.bakeFit(paint, { res }), roomy = N.bakeAt(2 * half, 2 * half, half, half, paint, { res });
      const [a, b] = [fit, roomy].map(({ tex: { image } }) =>
        image.getContext('2d').getImageData(0, 0, image.width, image.height)
      );
      // Pages of this check paint at twice the size, so here a unit is a pixel.
      const dx = half - fit.ox, dy = half - fit.oy;
      let outside = 0, apart = 0, edge = 0;
      for (let y = 0, i = 0; y < b.height; y++)
        for (let x = 0; x < b.width; x++, i += 4) {
          const u = x - dx, v = y - dy;
          if (u < 0 || v < 0 || u >= a.width || v >= a.height) {
            outside += b.data[i + 3];
            continue;
          }
          const j = 4 * (v * a.width + u);
          // Colour counts as much as it covers. A few edges round another way at another place in the canvas.
          if ([0, 1, 2].some((q) => Math.abs(a.data[j + q] * a.data[j + 3] - b.data[i + q] * b.data[i + 3]) > 8 * 255)) apart++;
          if (!u || !v || u === a.width - 1 || v === a.height - 1) edge += a.data[j + 3];
        }
      if (outside || apart > 60 || edge) wrong.push([name, outside, apart, edge].join(' '));
      sizes[name] = [fit.w, fit.h];
    }
    for (const paint of [() => {}, (c) => c.fillRect(-10, -10, 3000, 20)])
      try {
        N.bakeFit(paint);
        wrong.push('no complaint');
      } catch {}
    return { wrong, sizes };
  });
  assert.deepEqual(fitted.wrong, [], 'a fitted box cut its drawing');
  console.log({ fitted: fitted.sizes });
  // The browser builds another raster pass the first time it paints a
  // gradient under a globalAlpha. In the preview the first turn of a
  // head used to stop for it. A part that fades does so in its colours.
  const fades = await page.evaluate(async () => {
    const { WebGLRenderer } = await import('/@id/three');
    const { makeRT } = await import('/src/engine/gl.ts');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new WebGLRenderer();
    const st = new N.Stage({ renderer, params: {}, W: 1920, H: 1080, id: 'fades' }, N.rig('hub'));
    const out = makeRT(240, 135);
    const P = CanvasRenderingContext2D.prototype as any;
    const real = { fill: P.fill, fillRect: P.fillRect, stroke: P.stroke };
    const found = new Set<string>();
    let now = '', plain = 0;
    for (const op of ['fill', 'fillRect', 'stroke'] as const)
      P[op] = function (...args: unknown[]) {
        // Paint that never changes stays on the CPU.
        if (this.globalAlpha < 1 && !this.getContextAttributes().willReadFrequently) {
          if (typeof (op === 'stroke' ? this.strokeStyle : this.fillStyle) === 'string') plain++;
          else found.add(now);
        }
        return real[op].apply(this, args);
      };
    try {
      for (const [name, spec] of Object.entries(N.CAST)) {
        const actor = new N.Squirrel(spec);
        for (const view of ['front', 'away', undefined] as const)
          for (let i = 0; i <= 30; i++) {
            const k = i / 30, o = { view, sources: [{ x: 1200, y: 300, color: '#6CF5DC', r: 900 }] };
            now = [name, view ?? 'side', i].join(' ');
            const p = { ...N.POSE.stand, turn: k, eye: 1 - 0.94 * k * (1 - k) * 4, expr: { smile: k, cheek: k, open: 1 - k } };
            st.begin(out);
            actor.draw(st, 960, 900, N.wavePaw(actor.watch(960, 900, 400 + 1300 * k, 500, o, p), 2.4 * k, 0), o);
            st.end();
          }
      }
    } finally {
      Object.assign(P, real);
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
    return { plain, found: [...found].slice(0, 4) };
  });
  assert.deepEqual(fades.found, [], 'gradient under a fading alpha');
  assert.ok(fades.plain > 0, 'nothing faded');
  // Compare the analytic support with the actual paint. A vertical
  // surface used to cut through the cheek tips and the nose in profile.
  const jaws = await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const actor = new N.Squirrel(N.CAST.tan, { height: 360 });
    const sheet = document.createElement('canvas');
    sheet.width = 876;
    sheet.height = 64;
    const c = sheet.getContext('2d', { willReadFrequently: true })!;
    let count = 0,
      min = Infinity,
      max = -Infinity;
    for (const face of [-1, 1])
      for (const nod of [-0.21, 0, 0.21])
        for (let yaw = 0; yaw <= 90; yaw += 5) {
          const o = { view: 'front', face, scale: 1.14 };
          const p = { ...N.POSE.stand, yaw: (yaw * Math.PI) / 180, turn: 0, head: Math.sin(yaw) * 0.45, nod };
          const { neck, head } = actor.joints(0, 0, p, o);
          const theta = Math.atan2(face * (head[0] - neck[0]), neck[1] - head[1]);
          const ink = N.faceInk(N.CAST.tan.fur, p);
          for (const a of [-Math.PI / 2, -1.3, -0.45, -0.18, 0, 0.18, 0.45, 1.3, Math.PI / 2]) {
            const gap = actor.faceGap(0, 0, p, { point: neck, normal: [Math.sin(a), -Math.cos(a)] }, o);
            c.resetTransform();
            c.clearRect(0, 0, sheet.width, sheet.height);
            c.translate(438, 48 + gap * 2);
            c.rotate(face * theta - a);
            c.scale(2 * o.scale * actor.headK * face, 2 * o.scale * actor.headK);
            ink.head(c, { forelock: false });
            const im = c.getImageData(0, 0, sheet.width, sheet.height).data;
            let i = im.length - 1;
            while (i > 0 && im[i] < 128) i -= 4;
            if (i < 0) throw Error('jaw left probe');
            const extra = (47.5 - Math.floor(i / (4 * sheet.width))) / 2;
            min = Math.min(min, extra);
            max = Math.max(max, extra);
            count++;
          }
        }
    return { count, min, max };
  });
  console.log({ jaws });
  assert.ok(jaws.min >= -0.5 && jaws.max < 8, 'face clearance disagrees with artwork');
  // Between the front and three-quarter the pale marking joins up. It
  // once grew from inside the front's patches, so a cheek had two lobes
  // with a notch between them, and a straight cut on the far side. Below
  // the mouth each side is one bulge, and no small step of the turn moves
  // much more of it than the steps around it.
  const cheeks = await page.evaluate(async () => {
    const N = await import('/src/nutlight/index.ts');
    const S = 3, W = 1020, H = 720, X = 165, Y = 205;
    const sheet = document.createElement('canvas');
    sheet.width = W;
    sheet.height = H;
    const c = sheet.getContext('2d', { willReadFrequently: true })!;
    const pale = ['cream', 'creamShade', 'muzzle', 'nose', 'eye', 'iris', 'irisRing', 'sclera', 'scleraShade', 'glint', 'blush', 'mouthIn'];
    const fur = N.coat('#3a1408', Object.fromEntries(pale.map((k) => [k, '#ffffff'])));
    let notch = 0, jump = 0;
    for (const nod of [-.2, .1]) {
      const moved: number[] = [];
      let last: Uint8Array | undefined;
      for (let i = 0; i <= 120; i++) {
        const ink = N.faceInk(fur, { ...N.POSE.stand, turn: .08 + .004 * i, nod });
        c.resetTransform();
        c.clearRect(0, 0, W, H);
        c.setTransform(S, 0, 0, S, X * S, Y * S);
        ink.head(c, { forelock: false });
        c.fillStyle = '#fff';
        c.fill(ink.nose);
        const im = c.getImageData(0, 0, W, H).data, now = new Uint8Array(W * H); // 0 outside, 1 fur, 2 the marking
        let changed = 0;
        for (let k = 0; k < now.length; k++) {
          now[k] = im[4 * k + 3]! < 250 ? 0 : im[4 * k]! + im[4 * k + 1]! + im[4 * k + 2]! < 640 ? 1 : 2;
          if (last && now[k] !== last[k]) changed++;
        }
        if (last) moved.push(changed);
        last = now;
        const x = Math.round((ink.lips[0] + X) * S), top = Math.round((ink.lips[1] - 8 + Y) * S);
        for (const side of [-1, 1]) {
          // How wide the marking is at each height. The lips' ink is thin.
          const wide: number[] = [];
          for (let y = top; y < (Y - 13) * S; y++) {
            let u = 0, fur = 0;
            while (fur < 3 * S) {
              const q = now[y * W + x + side * u++];
              if (!q) break;
              fur = q === 2 ? 0 : fur + 1;
            }
            wide.push(fur < 3 * S ? -1 : u - fur);
          }
          for (let k = 1; k < wide.length - 1; k++)
            if (wide[k]! >= 0) notch = Math.max(notch, (Math.min(Math.max(...wide.slice(0, k)), Math.max(...wide.slice(k + 1))) - wide[k]!) / S);
        }
      }
      moved.forEach((m, i) => {
        const near = moved.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b);
        jump = Math.max(jump, m / near[near.length >> 1]!);
      });
    }
    return { notch, jump };
  });
  console.log({ cheeks });
  assert.ok(cheeks.notch < .7, 'a notch in the cheek of a turning head: ' + cheeks.notch);
  assert.ok(cheeks.jump < 1.8, 'the marking jumps in a turn: ' + cheeks.jump);
  // Now use the engine's actual alpha at the floor and contact.
  const probe = await page.evaluate(async () => {
    const { WebGLRenderer, DataUtils } = await import('/@id/three');
    const { makeRT, SCALE } = await import('/src/engine/gl.ts');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new WebGLRenderer();
    renderer.autoClear = false;
    const st = new N.Stage({ renderer, params: {}, W: 1920, H: 1080, id: 'check' }, N.rig('city'));
    const card = new N.Cutout(1.5, { size: [810, 636], origin: [486, 596] });
    const actor = card.actor(N.CAST.amber);
    const out = makeRT(8, 8);
    const inside = new N.Solid([-55, -145], [12, -92]);
    let high = -Infinity,
      gap = 0,
      contacts = 0,
      samples = 0;
    try {
      // Match painted edges against their contact guides. Read
      // the left and right extremes on each occupied scanline.
      const board = new N.Cutout(1, {size:[1320,990],origin:[660,862],res:.5});
      const compare = (parts, area, tolerance) => {
        const rows = new Map();
        board.inspect(renderer, ...area, (x,y) => {
          const span=rows.get(y);
          if (span) span[1]=x;
          else rows.set(y,[x,x]);
        }, .5);
        if (!rows.size) throw Error('missing ink');
        for (let i=0; i<32; i++) {
          const dx=Math.cos(i*Math.PI/16), dy=Math.sin(i*Math.PI/16);
          let pixel=-Infinity, guide=-Infinity;
          for (const [y,x] of rows) pixel=Math.max(pixel,y*dy+x[Number(dx>0)]*dx);
          for (const {a,b=a,r,endRadius=r,outline} of parts) {
            if (outline) for (const [x,y] of outline) guide=Math.max(guide,x*dx+y*dy);
            else guide=Math.max(guide,a[0]*dx+a[1]*dy+r,b[0]*dx+b[1]*dy+endRadius);
          }
          if (Math.abs(pixel-guide)>tolerance) throw Error('outline misses ' + [parts[0]?.name,i,pixel,guide]);
        }
      };
      const flag=N.profile([[-24,-64],[24,-64],[8,-44,12,34,24,64],[-24,64]]);
      const art=N.bake(64,144,c=>{ c.translate(32,72); c.fill(flag.path()); });
      const put=st.sprite;
      try {
        // The cliff is a separate fill. Check the interior of each
        // footing down to the bottom of the drawing, including the join.
        for (const sx of [-1, 1])
          for (const scale of [0.64, 1, 1.721, 2, 3]) {
            const c = document.createElement('canvas');
            c.width = Math.ceil(436 * scale);
            c.height = Math.ceil(300 * scale);
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.scale(scale, scale);
            if (sx < 0) {
              ctx.translate(436, 0);
              ctx.scale(-1, 1);
            }
            const spots = [];
            N.paintRidge(ctx, 436, 300, N.rig('city'), {
              rugged: 0.85,
              seed: 132,
              crest(g, line) {
                for (const x of [57, 165, 286, 383]) {
                  const y = line.footing(g, x, 84, '#7b42b3', 2.5);
                  if (Math.abs(y + 2.5 - line.y(x, 84)) > 1e-6) throw Error('shifted bearing');
                  spots.push({ x: sx < 0 ? 436 - x : x, y });
                }
              },
            });
            const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
            if (spots.length !== 4) throw Error('missing ledge');
            for (const { x, y } of spots) {
              for (let i = Math.ceil((x - 42) * scale) + 1; i < Math.floor((x + 42) * scale) - 1; i++) {
                for (let j = Math.ceil(y * scale) + 1; j < Math.floor(299 * scale); j++) {
                  if (pixels[4 * (i + j * c.width) + 3] < 251)
                    throw Error('daylight under the footing at ' + [sx, scale, i, j]);
                }
              }
            }
          }
        // Measure the painting below a moving window. Compare with
        // projecting the window corners back through a different path.
        const panel = N.bake(131,92,c=>c.fillRect(0,0,131,92),{pad:6});
        for(let i=0;i<72;i++) {
          const rot=i*Math.PI/36;
          const depth=[.78,1,2.7,Infinity][i%4];
          const sx=i%3?-1.3:.93, sy=i%2?1.7:-1.31;
          const opts={anchor:[.15,.7],sx,sy,depth,scale:.71,rot};
          st.withCam(N.cam(1047,431,1.53,-rot*.34,.077),()=>st.withMagnify(651,552,1.27,()=>{
            const measured=st.spriteMargins(panel,907,443,opts,[496,359,443,162]);
            const xs=[],ys=[];
            for (const x of [496,939]) for(const y of [359,521]){
              const p=st.unproject(x,y,depth);
              const dx=p.x-907,dy=p.y-443;
              xs.push(panel.w*.15+(dx*Math.cos(rot)+dy*Math.sin(rot))/(sx*.71));
              ys.push(panel.h*.7+(dy*Math.cos(rot)-dx*Math.sin(rot))/(sy*.71));
            }
            const ref={left:Math.min(...xs),right:panel.w-Math.max(...xs),top:Math.min(...ys),bottom:panel.h-Math.max(...ys)};
            for(const k in ref)if(Math.abs(ref[k]-measured[k])>1e-7)throw Error('margin '+[i,k]);
          }));
        }
        // The crop uses padded coordinates. A clear border contributes
        // no coverage, even when a stamp has been mirrored.
        for (const sx of [-1.29,1.29]) for (const rot of [0,.45,1.65]) {
          const opts={screen:true,sx,rot,anchor:[.31,.66],crop:[.22,0,1,.82]};
          st.begin(out);
          board.paint(st,(x,y)=>st.sprite(panel,x,y-210,opts));
          const room={left:Infinity,right:Infinity,top:Infinity,bottom:Infinity};
          board.inspect(renderer,[-172,-380],[172,-50],(x,y)=>{
            const m=st.spriteMargins(panel,board.x,board.y-210,opts,[x+board.x-.005,y+board.y-.005,.01,.01]);
            for(const k in room)room[k]=Math.min(room[k],m[k]);
          },.5);
          if(Object.values(room).some(d=>Math.abs(d)>1.5)) throw Error('painted edge '+[sx,rot,JSON.stringify(room)]);
        }
        for (const bendFrom of [.18,.8]) for (const sx of [-1.3,1.3]) for (const sy of [-1,1]) {
          const opts={ bend:.59, bendFrom, sx, sy, rot:.4, screen:true, anchor:[.5,.5] };
          st.begin(out);
          board.paint(st, (x,y)=>st.sprite(art,x,y-120,opts));
          compare([N.outlinePart('flag',flag.points,N.spriteSpace(art,0,-120,opts))], [[-160,-260],[160,22]], 2);
        }
        // Lift the sole around its toe on a slope. The shadow of
        // a raised heel stays down on the bank throughout takeoff.
        st.sprite=put;
        const disc = st.disc;
        let shadows=0;
        for (const slope of [-.24,.24]) for (const face of [-1,1]) {
          const opts={face,view:'side'};
          st.disc=function (x,y,r,color,o) {
            if(o?.ry===5.4) {
              const offset = y - board.y - (x - board.x)*slope;
              if(Math.abs(offset-1)>.001)throw Error('floating shadow ' + offset);
              shadows++;
            }
            disc.call(this,x,y,r,color,o);
          };
          for(let i=0;i<=24;i++){
            const p=actor.onSlope(N.walk(i/24),slope,opts);
            st.begin(out);
            board.paint(st,(x,y)=>actor.draw(st,x,y,p,{...opts,screen:true}));
            // Measure the sole alone, omitting both shadow passes.
            board.draw(st,actor,p,opts);
            let bottom=-Infinity;
            board.inspect(renderer,[-300,-112],[300,112],(x,y)=>bottom=Math.max(bottom,y-slope*x),.72);
            if(bottom>1 || bottom< -2.1)throw Error('sole on bank ' + [face,slope,i,bottom]);
          }
        }
        st.disc=disc;
        if(shadows<72)throw Error('missing contact shadows ' + shadows);
        // Read the actual ankle, belly and plume over every tread.
        // The painted shadow and the world pivot use the same step.
        for (const face of [-1, 1]) {
          const { marks, tops, run } = N.stairs(face > 0 ? [26, 26, 28] : [-24, -28, -26]);
          const opts = { face };
          for (let i = 0; i <= marks.length * 17; i++) {
            const { x, y, pose, index } = N.climb(i / 17, 0, marks.length, marks);
            const p = N.alive(pose, i / 60, 4);
            const level = u => tops[N.clamp(Math.round((x + face*u - tops[0][0])/run),0,tops.length-1)][1];
            const at = marks[index][1];
            let contacts = 0;
            st.disc = function (u,v,r,color,o) {
              if (o?.ry === 5.4 && o.alpha > .05) {
                const dy = y + v - board.y - 1;
                if (Math.abs(dy - level(u-board.x)) > .25) throw Error('shadow between steps ' + [i,dy]);
                if (Math.abs(dy - at) < .001) contacts++;
              }
              disc.call(this,u,v,r,color,o);
            };
            st.begin(out);
            board.paint(st, (u,v) => actor.draw(st,u,v,p,{...opts,screen:true}));
            if (!contacts) throw Error('no planted shadow');
            st.disc = disc;
            board.mesh.position.set(face*x/520,-y/520,0);
            board.rest();
            board.draw(st,actor,p,opts);
            const mark = board.soles[1 - index%2];
            if (mark.at.distanceTo(mark.ground) > 1e-6 || Math.abs(mark.ground.y + at/520) > 1e-6)
              throw Error('lost support on stairs');
            let contact = -Infinity;
            board.inspect(renderer,[-410,-160],[410,82],(u,v) => {
              const h = level(u);
              if (y+v > h+1) throw Error('ink below tread ' + [i,u,v,h]);
              if (h === at) contact = Math.max(contact, y+v-h);
            },.5);
            if (contact < -1.9) throw Error('ankle floated ' + [face,i,contact]);
          }
        }
        board.mesh.position.set(0,0,0);
        board.rest();
        if (board.soles.some(s => s.inset || Number.isFinite(s.lift))) throw Error('persistent footprints');
        // A level cushion touches the painted haunch through a
        // lean. The moving knee, tail and boot all stay above it.
        st.sprite = put;
        const cushion = new N.Solid([-760,0],[760,86]);
        for (const suit of [false,true]) {
          const seated = new N.Squirrel({ ...N.CAST.amber, slim:suit ? .85 : 1.14, gear:{suit} });
          for (const view of ['front','side','back']) for (const face of [-1,1]) {
            for (let i=0; i<=8; i++) {
              const p = seated.onSeat({ ...N.POSE.sitType, lean:-.19+.08*i, turn:i/8, sy:1+.04*Math.cos(i) });
              const opts = {view,face};
              const hits = cushion.crossings(seated.bounds(0,0,p,opts));
              if (hits.length) throw Error('guide below seat ' + [suit,view,face,i,hits]);
              st.begin(out);
              board.draw(st,seated,p,opts);
              let low = -Infinity;
              board.inspect(renderer,[-305,-22],[305,50],(_,y) => { low = Math.max(low,y); },.5);
              if (low < -1.6 || low > .8) throw Error('seat contact ' + [suit,view,face,i,low]);
            }
          }
        }
        // Follow the centre of the far ear while its cup narrows. Render just the ears over transparency so a
        // background showing through either pass can't go unnoticed.
        for (let angle = 8; angle <= 43; angle += 0.5) {
          let centre;
          st.sprite = function (art, x, y, o) {
            if (art !== actor.parts.ear && art !== actor.parts.earCup) return;
            centre ??= [x + 43 * o.sy * Math.sin(o.rot) - board.x, y - 43 * o.sy * Math.cos(o.rot) - board.y];
            put.call(this, art, x, y, o);
          };
          st.begin(out);
          board.draw(st, actor, { ...N.POSE.stand, yaw: (angle * Math.PI) / 180 }, { view: 'front', light: false });
          const [u, v] = centre.map(Math.round);
          let solid = 0;
          board.inspect(renderer, [u - 3, v - 3], [u + 3, v + 3], () => solid++, 0.999);
          if (solid !== 36) throw Error('background through ear ' + [angle, solid]);
        }
        for (const darkTip of [false,'coil']) for (const head of [false,true]) {
          const s=new N.Squirrel({...N.CAST.amber,darkTip,tuft:false,plume:1.12});
          st.sprite=function (a,x,y,o) {
            if (head ? a.w===292 && a.h===244 : a===s.parts.tail && !o?.clip && !o?.shadowPath) put.call(this,a,x,y,o);
          };
          for (const face of [-1,1]) for (const view of ['front','side','away']) for (const k of [-1,0,1]) {
            const p={...N.POSE.stand,turn:.5+.5*k,head:k*.22,tail:.31*k,tailBend:.57*k,tailCurl:1+.18*k};
            const opts={face,view};
            st.begin(out);
            board.draw(st,s,p,opts);
            const keep=head ? ['head','muzzle'] : ['plume','tail'];
            compare(s.bounds(0,0,p,opts).filter(q=>keep.includes(q.name)), [[-660,-862],[660,128]], head?6:2.5);
          }
        }
        // Check the brim, turned crown and the pouch under shoulder roll,
        // separately from the head and body that can hide a miss.
        for (const name of ['hat', 'cap', 'backpack']) {
          const s = new N.Squirrel({ ...N.CAST.amber, slim:.87, gear:{ [name]:true } }, { height:410 });
          st.sprite = function (a,x,y,o) {
            if (name === 'backpack' ? a === s.parts.backpack && !o?.shadowPath && !o?.clip : a.w === 314 && a.h === 152)
              put.call(this,a,x,y,o);
          };
          for (const face of [-1,1]) for (const view of name === 'backpack' ? ['front','side'] : ['front','side','away']) for (const turn of [0,.38,.69,1]) {
            if (view==='front' && !turn && name==='backpack') continue;
            const p = N.alive({...N.POSE.stand,turn,head:.4*turn-.18,lean:.53*(turn-.45)},2*turn);
            const opts = {face,view};
            st.begin(out);
            board.draw(st,s,p,opts);
            compare(s.bounds(0,0,p,opts).filter(q=>q.name===name),[[-422,-666],[422,60]],2.5);
          }
        }
        // Turning a slim pear, setting the weight over the feet
        // and walking all change how far the body reaches.
        for (const slim of [.83,1.14]) {
          const s=new N.Squirrel({...N.CAST.amber,slim},{height:410});
          st.sprite=function (a,x,y,o) {
            if (!o?.clip && !o?.shadowPath && (a===s.parts.body || a===s.parts.back || (a.w===s.parts.front.w && a.h===262)))
              put.call(this,a,x,y,o);
          };
          // Tiny steps either side of the change between live and
          // resting paint. Without a stride both paintings can be used.
          for (const d of [0, 1e-7, 6e-7, 1e-5]) {
            const p = { ...N.POSE.stand, turn: 1 - d }, opts = { view: 'front', face: -1 };
            st.begin(out);
            board.draw(st, s, p, opts);
            const body = s.bounds(0, 0, p, opts).filter(q => q.name === 'body');
            compare(body, [[-265, -360], [265, 90]], 2.2);
          }
          for (const view of ['side','front','back']) for (const face of [-1,1]) for (const k of [0,.24,.55,.87,1]) {
            const opts={face,view};
            const p=N.alive({...N.POSE.stand,turn:k,lean:.62*(k-.5),gait:view==='front'?k:0},k*4.1);
            st.begin(out);
            board.draw(st,s,p,opts);
            compare(s.bounds(0,0,p,opts).filter(q=>q.name==='body'),[[-265,-360],[265,90]],2.2);
            const seated = s.onSeat(p);
            st.begin(out);
            board.draw(st,s,seated,opts);
            compare(s.bounds(0,0,seated,opts).filter(q=>q.name==='body'),[[-305,-360],[305,80]],2.2);
          }
        }
        // The tip alone can be on its mark while a curled finger
        // enters the solid. Isolate each hand, including the turned
        // far palm and its partial pass over the chin.
        function drawHand(p,opts,id,who=actor) {
          const [u,v]=who.joints(0,0,p,opts)['wrist'+id];
          st.sprite=function (a,x,y,o) {
            if ((a.h===48||a.h===88) && Math.abs(x-board.x-u)<.01 && Math.abs(y-board.y-v)<.01)
              put.call(this,a,x,y,o);
          };
          st.begin(out);
          board.draw(st,who,p,opts);
          return [u,v];
        }
        for (const view of ['side','front']) for (const face of [1,-1]) for (const id of ['N','F']) {
          // Trace the diminishing wash as the hand closes on an object.
          const poses = [0,.27,.56,1,-1,-.72,-.33,0,0,0,0];
          for (const [i,pad] of poses.entries()) {
            const angle=.46*(i-2), point=i>=7 ? (i===10 ? .33 : 0) : 1-Math.abs(pad);
            const touch={angle,pad,weight:1};
            const arm={sh:.51+Math.sin(i*.59),el:.84+.82*Math.cos(i*.83),across:i%3===0,curl:.8};
            const p={...N.POSE.stand,turn:Math.min(1,i/7),armN:arm,armF:arm,pointN:point,pointF:point,touchN:touch,touchF:touch};
            const opts={face,view,...(i>=7?{hold:art,holdBoth:true,holdWeight:[1,.32,.56,1][i-7]}:{})};
            const [u,v]=drawHand(p,opts,id);
            const parts=actor.bounds(0,0,p,opts).filter(q=>q.name.endsWith(id)&&/^(paw|finger|tip)/.test(q.name));
            compare(parts,[[u-78,v-78],[u+78,v+78]],2.4);
          }
        }
        // As the elbow rises, the back of the hand rounds up to
        // meet the wrist. The fingertip stays on the same plane.
        for (const id of ['N','F']) for (const pad of [1,-1]) for (const face of [1,-1]) {
          const opts={face,view:'side'};
          let start;
          for (const angle of [.25,.62,.93,1.16]) {
            const arm={sh:Math.PI/2-pad*angle-.6,el:.6,curl:pad<0?1:0};
            const touch={angle:pad*Math.PI/4,weight:1,pad};
            const p={...N.POSE.stand,lean:0,['arm'+id]:arm,['touch'+id]:touch};
            const [u,v]=drawHand(p,opts,id);
            let top=Infinity, bottom=-Infinity;
            board.inspect(renderer,[u-36,v-32],[u+36,v+32],(x,y)=>{
              const dx=face*(x-u), dy=pad*(y-v);
              if (dx>=10 && dx<=13) top=Math.min(top,dy);
              if (dx>=18 && dx<=32) bottom=Math.max(bottom,dy);
            },.95);
            start ??= top;
            if (Math.abs(bottom-24)>2 || !isFinite(top) || top>start+1.5 || start-top>8)
              throw Error('pressed hand left the wrist or surface');
            if (angle===1.16 && start-top<4) throw Error('palm did not follow the forearm');
          }
        }
        // A bare hand fades into its forearm. A suit's comes out of one
        // clean edge. Past the wrist they are the same hand, up to the
        // fingertip on its mark. (In profile the two wrists coincide.)
        const suited=new N.Squirrel({...N.CAST.amber,gear:{suit:true}});
        for (const view of ['side','front']) for (const id of ['N','F']) for (const pad of [0,1,-1]) for (const bend of [-.7,.7]) {
          const arm={sh:.62,el:.7,curl:pad?.4:0}, touch={angle:(pad?pad*Math.PI/4:.27)+bend,weight:1,...(pad?{pad}:{follow:true})};
          const p={...N.POSE.stand,turn:1,armN:arm,armF:arm,touchN:touch,touchF:touch}, opts={view,light:false};
          const [bare,cloth]=[actor,suited].map(who=>{
            const [u,v]=drawHand(p,opts,id,who);
            return [.1,.5,.9].map(level=>{
              const ink=new Map<string,boolean>();
              board.inspect(renderer,[u-80,v-80],[u+80,v+80],(x,y)=>ink.set(x+','+y,Math.hypot(x-u,y-v)<32),level);
              return ink;
            });
          });
          const count=(ink,wrist)=>[...ink.values()].filter(at=>at===wrist).length/(SCALE*board.res)**2;
          const soft=count(cloth[0],true)-count(cloth[2],true), heel=count(cloth[1],true)/count(bare[1],true);
          if (soft>170 || heel<.5 || heel>.85) throw Error('sleeve without a clean edge '+[view,id,pad,bend,soft,heel]);
          const off=[[bare,cloth],[cloth,bare]].reduce((n,[a,b])=>n+[...a[1]].filter(([k,wrist])=>!wrist&&!b[1].has(k)).length,0);
          if (view==='side' && off>60) throw Error('hand of a suit off its mark '+[id,pad,bend,off]);
        }
        // The hip can be a long way from the thigh in a stride.
        // Check the actual leg, ankle and both feet separately.
        for (const suit of [false,true]) for (const leg of [false,true]) {
          const s=new N.Squirrel({...N.CAST.amber,gear:{suit}});
          const a=s.parts;
          st.sprite=function (art,x,y,o) {
            const thigh = art===a.thigh || art===a.suitThigh || art===a.thighFar || (art.h===a.thighFront.h && art.w===a.thighFront.w);
            const foot = art===a.foot || (art.h===a.footFront.h && art.w===a.footFront.w);
            if (leg ? thigh || art===a.ankle : foot) put.call(this,art,x,y,o);
          };
          for (const face of [-1,1]) for (const view of ['front','side']) for (const k of [0,.19,.33,.46,.67,.83,-.5,-1]) {
            const pose = k < 0 ? N.POSE.stand : N.walk(k);
            const p={...pose,turn:k < 0 ? -k : Math.min(1, k*1.27),lean:.2*Math.cos(6*k),grade:view === 'front' ? .26*Math.sin(9*k) : 0};
            const opts={face,view};
            st.begin(out);
            board.draw(st,s,p,opts);
            const guides=s.bounds(0,0,p,opts).filter(q=>q.name.startsWith(leg?'leg':'foot'));
            compare(guides,[[-360,-440],[360,128]],3.5);
          }
        }
      } finally {
        st.sprite=put;
        art.tex.dispose();
        board.dispose();
      }
      // Two upright posts at different heights meet their reflections
      // along one receding edge. The mirror keeps both vertical.
      const surface = makeRT(384, 280, { pxScale: 1 });
      try {
        const one = new Uint16Array(4);
        for (const arc of [46, 0]) for (const slope of [-.28, 0, .2]) {
          const foot = (x) => 130 + slope * (x - 192) - arc * (1 - Math.sqrt(1 - ((x - 192) / 164) ** 2));
          const stretch = arc ? .75 : 1;
          const posts = [91, 192, 260];
          st.begin(out).target(surface);
          for (const x of posts) {
            st.rect(x, foot(x) - 29, 11, 58, '#ffffff', { screen: true });
          }
          st.reflect(192, 130, 328, 104, { arc, slope, stretch, alpha: 1, screen: true, blur: 0 });
          st.end();
          const at = (x, y) => {
            renderer.readRenderTargetPixels(surface, x, 279 - Math.round(y), 1, 1, one);
            return DataUtils.fromHalfFloat(one[0]);
          };
          for (const x of posts) {
            const y = foot(x);
            if (!(at(x, y + 4) > .84 && at(x, y + 53 * stretch) > .35 && at(x, y + 63 * stretch) < .01 && at(x+12, y + 37) < .01))
              throw Error('Reflection missed a foot at ' + [x, y, slope, arc]);
          }
        }
      } finally {
        surface.dispose();
      }
      // Rotate both ways across a slope and read just the plume.
      // The tip of a bent curl can be lower than its root. A check
      // on pivots missed 79 pixels of ink under the floor here.
      const width = 452, height = 346, target = makeRT(width, height, { pxScale: 1 });
      const ink = new Uint16Array(width * height * 4);
      const send = st.sprite;
      try {
        for (const darkTip of [false, 'coil']) {
          const s = new N.Squirrel({ ...N.CAST.amber, darkTip, plume: 1.15 });
          st.sprite = function (a, x, y, opts) {
            if (a === s.parts.tail && !opts?.clip && !opts?.shadowPath) send.call(this, a, x, y, opts);
          };
          for (const face of [-1, 1]) for (const view of ['side', 'front']) for (const grade of [-.38, 0, .25, .38]) {
            for (const direction of [-1, 1]) for (const swing of [.35, .55, .67]) {
              const pose = {
                ...N.POSE.stand, grade, turn: 1, lean: .31 * direction,
                tail: swing * direction, tailBend: (swing + .03) * direction, tailCurl: .82,
              };
              const x = face > 0 ? 369 : width - 369, y = 181;
              st.begin(out).target(target);
              s.draw(st, x, y, pose, { view, face, screen: true, light: false, scale: .57 });
              st.end();
              renderer.readRenderTargetPixels(target, 0, 0, width, height, ink);
              let n = 0;
              for (let v = 0; v < height; v++) for (let u = 0; u < width; u++) {
                if (ink[4 * (u + v * width) + 3] < 0x3800) continue; // half alpha in RGBA16F
                const below = height - v - .5 - y - face * grade * (u + .5 - x);
                if (below > .05) throw Error('tail below floor ' + [darkTip, view, grade, swing, below]);
                n++;
              }
              if (n < 850) throw Error('tail missing at ' + [n, darkTip, view, direction, swing]);
            }
          }
        }
      } finally {
        st.sprite = send;
        target.dispose();
      }
      // One scatter pass. Its near bank can occlude the action and
      // every far stone and shadow remains on the ground.
      const terrain = () => document.createElement('canvas').getContext('2d')!;
      const hill = terrain(),
        bank = terrain();
      let behind = 0,
        ahead = 0;
      N.paintScree(hill, N.rig('moonbase'), 300, 150, {
        density: 4,
        maxSize: 34,
        front: { c: bank, edge: (x: number) => 60 + 0.17 * x },
        stone(g: CanvasRenderingContext2D) {
          const { e: x, f: y } = g.getTransform();
          if (y > 60 + 0.17 * x) {
            if (g !== bank) throw Error('near stone baked behind actor');
            ahead++;
          } else {
            if (g !== hill) throw Error('distant stone over actor');
            behind++;
          }
        },
      });
      if (
        !behind ||
        !ahead ||
        bank.getImageData(0, 4, 300, 20).data.some(Boolean) ||
        !bank.getImageData(0, 120, 300, 30).data.some(Boolean)
      )
        throw Error('missing ground or foreground shadow');
      // At fractional density the second actor used to move the first
      // when they shared a surface. Paint outside each cell on purpose.
      let paints = 0;
      const cell = (v: number) =>
        st.redraw(
          92,
          40,
          46,
          38,
          0.913,
          (c: CanvasRenderingContext2D) => {
            paints++;
            c.fillStyle = `rgb(${v},0,0)`;
            c.fillRect(-500, -500, 1100, 1100);
          },
          0,
          [v],
          true
        );
      st.begin(out);
      for (const art of [cell(12), cell(24)]) st.sprite(art, -5000, -5000);
      st.end();
      if (paints !== 0) throw Error('painted culled cells');
      for (const sequence of [
        [50, 100, 150, 200],
        [50, 250],
        [50, 100, 150, 200],
      ]) {
        st.begin(out);
        const tiles = sequence.map(cell);
        // See only the second sprite of each pair. Both cells are ready.
        for (let i = 1; i < tiles.length; i += 2) st.sprite(tiles[i], 0, 0);
        if (tiles[0].tex !== tiles[1].tex || (tiles[2] && tiles[2].tex === tiles[0].tex))
          throw Error('expected two sleeves per page');
        for (const [i, tile] of tiles.entries()) {
          const cv = tile.tex.image,
            g = cv.getContext('2d');
          const attr = g.getContextAttributes?.();
          if (attr && attr.colorType !== 'float16' && !attr.willReadFrequently)
            throw Error('8-bit GPU gradient on held art');
          const x = Math.floor(((tile.u0 + tile.u1) * cv.width) / 2);
          if (g.getImageData(x, 5, 1, 1).data[0] !== sequence[i]) throw Error('redraw crossed cells');
        }
        st.end();
      }
      if (paints !== 6) throw Error('repainted a held sleeve');
      // A smaller live drawing can share a texture with another
      // part of the same character. Fill right past their edges to
      // catch bleed in the second column and at fractional scales.
      let repaints = 0;
      const swatch = (value: number) => (c: CanvasRenderingContext2D) => {
        repaints++;
        c.fillStyle = 'rgb(' + value + ',0,0)';
        c.fillRect(-200, -200, 400, 400);
      };
      const columns = (v: number, left = 7) => st.redrawRows({
        top: [49, 17, left, 4, swatch(v)],
        base: [26, 15, 13, 9, swatch(v + 20), 0],
        peg: [14, 22, 6, 5, swatch(v + 30), .42, true],
        below: [44, 13, 5, 8, swatch(v + 40)],
      }, .668, [swatch, v], true);
      for (const x of [7, 7, 12]) {
        st.begin(out);
        const a = columns(24, x), b = columns(104);
        st.sprite(b.base, 0, 0);
        if (a.top.tex !== b.base.tex || a.base.rim !== 0 || a.top.ax !== x / 49) throw Error('shared live art');
        for (const cells of [a, b]) {
          const { base, peg, below } = cells;
          if (peg.v0 !== base.v0 || peg.u0 < base.u1 || peg.rim !== .42
            || below.u0 !== base.u0 || below.v0 < peg.v1 || below.tex !== peg.tex)
            throw Error('misaligned cells');
          const cv = peg.tex.image;
          if (cv.width % 16 || cv.height % 8) throw Error('partial block at live sheet edge');
          for (const pos of [peg.u0 * cv.width, peg.v0 * cv.height, below.v0 * cv.height])
            if (Math.abs(pos / 8 - Math.round(pos / 8)) > 1e-6) throw Error('shifted mip origin');
        }
        for (const [tile, v] of [
          [a.top, 24], [a.base, 44], [a.peg, 54], [a.below, 64],
          [b.top, 104], [b.base, 124], [b.peg, 134], [b.below, 144],
        ] as const) {
          const cv = tile.tex.image, g = cv.getContext('2d');
          const x = Math.floor((tile.u0 + tile.u1) * cv.width / 2);
          const y = Math.floor((tile.v0 + tile.v1) * cv.height / 2);
          if (g.getImageData(x, y, 1, 1).data[0] !== v) throw Error('live drawing crossed a row');
        }
        st.end();
      }
      if (repaints !== 12) throw Error('stale or wasteful live row');
      // The same long strip misses when horizontal, touches the top
      // after a mirror and turn and can also be used as a cast.
      const strokes: number[] = [];
      const stripArt = (v: number, visible = true) =>
        st.redraw(
          118,
          12,
          59,
          6,
          1,
          (c: CanvasRenderingContext2D) => {
            strokes.push(v);
            c.fillStyle = `rgb(${v},0,0)`;
            c.fillRect(-59, -6, 118, 12);
          },
          0,
          [v],
          visible ? 'visible' : false
        );
      for (const v of [15, 32, 32]) {
        st.begin(out);
        const before = strokes.length, strip = stripArt(v);
        st.sprite(strip, 20, -22, { screen: true });
        st.sprite(strip, 20, 10, { screen: true, clip: { x: 300, y: 10, r: 7 } });
        if (strokes.length !== before) throw Error('painted a hidden strip');
        st.sprite(strip, 5, -18, { screen: true, rot: Math.PI / 2, sy: -1 });
        st.sprite(strip, 15, 10, { screen: true });
        st.end();
        if (v === 15) {
          st.begin(out);
          st.sprite(stripArt(32), -5000, 10);
          st.end();
        }
      }
      st.begin(out);
      stripArt(50, false);
      if (strokes.join() !== '15,32,50') throw Error('missed, repeated or delayed a strip');
      st.end();
      // The inside and outside of a round window reconstruct the
      // original, including the coloured stripes across a bending tip.
      // Cutting the quad itself to the window used to change the UVs.
      const stripes = N.bake(180, 217, (c) => {
        c.fillStyle = '#397bd4';
        c.fillRect(0, 0, 180, 217);
        c.fillStyle = '#f99131';
        for (let x = 2; x < 180; x += 9) c.fillRect(x, 0, 4, 217);
      });
      const testRT = makeRT(163, 160);
      const readClip = (bend: number, side?: boolean) => {
        const clip = side == null ? null : { x: 58, y: 63, r: 31, feather: 2, outside: side };
        st.begin(out).target(testRT);
        st.sprite(stripes, 80, 129, { screen: true, anchor: [0.43, 0.92], rot: -0.175, sx: -1, bend, clip });
        st.end();
        const { width, height } = testRT;
        const a = new Uint16Array(width * height * 4);
        renderer.readRenderTargetPixels(testRT, 0, 0, width, height, a);
        return a;
      };
      const flat = readClip(0);
      for (const bend of [0, -0.47, 0.52, 0.02]) {
        const ref = readClip(bend), a = readClip(bend, false), b = readClip(bend, true);
        let error = 0, shown = 0;
        const f = DataUtils.fromHalfFloat;
        for (let i = 0; i < a.length; i++) {
          if (i % 4 === 3 && a[i]) shown++;
          error += Math.abs(f(a[i]) + f(b[i]) - f(ref[i]));
        }
        if (shown < 3000 || error / shown > 0.006) throw Error('sprite clip changed the grid ' + [bend, error, shown]);
      }
      // A bend that has died away is no bend (and is not taken for a slice).
      if (readClip(1e-42).some((v, i) => v !== flat[i])) throw Error('a bend of next to nothing cuts the drawing');
      // All but a slice and then the slice are the whole picture again: turned, mirrored, faded, as added light and
      // under a lamp. A card drawn between them is behind the slice and in front of the rest.
      const between = N.bake(90, 90, (c) => { c.fillStyle = '#ff0000'; c.fillRect(0, 0, 90, 90); });
      for (const [rot, sx, alpha, add] of [[0, 1, 1, 0], [0.2, 1, 0.5, 0], [-0.6, -1, 0.5, 0], [0.31, -1.1, 0.7, 1], [0.1, 1.2, 0.8, 0.5]]) {
        const show = (slices: any[], card = false) => {
          st.begin(out).target(testRT);
          st.disc(80, 80, 60, '#33558f', { screen: true });
          for (const [i, slice] of slices.entries()) {
            if (card && i) st.sprite(between, 80, 60, { screen: true, rim: 0 });
            st.sprite(stripes, 80, 129, { screen: true, anchor: [0.43, 0.92], rot, sx, alpha, add, rim: 1, slice, sources: [{ x: 30, y: 40, color: '#ffd080', r: 130 }] });
          }
          st.end();
          const a = new Uint16Array(testRT.width * testRT.height * 4);
          renderer.readRenderTargetPixels(testRT, 0, 0, testRT.width, testRT.height, a);
          return a;
        };
        const whole = show([undefined]), f = DataUtils.fromHalfFloat;
        for (const [from, to] of [[-30, 22.3], [-11.7, -11.4], [-600, 600], [-600, 4.2], [20, 20], [5, 5 + 1e-9], [5, 5.0005], [5, 5.002]]) {
          const parts = show([{ from, to, rest: true }, { from, to }]);
          let off = 0;
          for (let i = 0; i < whole.length; i++) off = Math.max(off, Math.abs(f(whole[i]) - f(parts[i])));
          if (off > 0.006) throw Error('a slice and the rest are not the whole picture ' + [rot, sx, alpha, add, from, to, off]);
        }
        if (rot || alpha < 1) continue;
        const a = show([{ from: -30, to: 22, rest: true }, { from: -30, to: 22 }], true), red = (x: number) => { const i = 4 * ((testRT.height - 1 - 60 * SCALE) * testRT.width + x * SCALE); return f(a[i]) > 0.9 && f(a[i + 1]) < 0.1 && f(a[i + 2]) < 0.1; };
        if (red(52) || red(80) || red(100) || !red(47) || !red(104)) throw Error('a card between two slices is on the wrong side of one');
      }
      // The cut would show in a picture in layers, and a bend has no straight one. Neither is drawn wrong in silence.
      const plate = () => N.bake(90, 90, (c) => { c.fillStyle = '#2255dd'; c.fillRect(0, 0, 90, 90); });
      for (const [art, bend] of [[N.layered(90, 90, [plate(), plate()]), 0], [plate(), 0.2]] as const) {
        let said = '';
        st.begin(out).target(testRT);
        try { st.sprite(art, 80, 60, { screen: true, bend, slice: { from: -9, to: 20, rest: true } }); } catch (e) { said = (e as Error).message; }
        st.end();
        if (!said.includes('slices')) throw Error('a cut that would show is not refused, bend ' + bend);
      }
      // A flat run uses the four corners, including the frame
      // after a mixed run reused that batch for a bent tail.
      const { SPRITE_ROWS } = await import('/src/nutlight/stage-gl.ts');
      for (const bend of [0, 0.41, 0, -0.21, 0]) {
        st.begin(out).target(testRT);
        st.sprite(stripes, 30, 103, { screen: true, scale: 0.28 });
        st.sprite(stripes, 85, 103, { screen: true, scale: 0.28, bend });
        const count = bend === 0.41 ? 70 : 3;
        for (let i = 2; i < count; i++) st.sprite(stripes, 129, 110, { screen: true, scale: 0.28 });
        st.end();
        const { calls, triangles } = renderer.info.render;
        if (calls !== 1 || triangles !== 2 * count * (bend ? SPRITE_ROWS : 1)) {
          throw Error('sprite batch changed ' + [bend, calls, triangles]);
        }
      }
      // Cross all three short-buffer boundaries. Compare every pixel
      // with the same art sent in short runs, including a bend in
      // the first group, and lines with their own sets of indices.
      const runs = (split: boolean) => {
        st.begin(out).target(testRT);
        renderer.info.autoReset = false;
        renderer.info.reset();
        const draw = (n: number, body: (i: number) => void) => {
          for (let i = 0; i < n; i++) {
            if (split && i % 9 === 0) st.flush();
            body(i);
          }
        };
        draw(75, (i) => {
          st.sprite(stripes, 10 + 14 * (i % 11), 17 + 12 * Math.floor(i / 11), {
            screen: true, scale: 0.06, bend: i % 9 === 0 ? 0.44 : 0, anchor: [0.5, 0.5],
          });
        });
        draw(34, (i) => st.disc(8 + 4 * i, 101, 5, i % 2 ? '#ff6633' : '#ddddee', { screen: true }));
        draw(140, (i) => st.line([[i + 7, 116], [i + 19, 149]], 1.25, '#a0f0ee', { screen: true, alpha: 0.8 }));
        st.end();
        renderer.info.autoReset = true;
        if (!split && renderer.info.render.calls !== 3) throw Error('split a growing batch');
        const a = new Uint16Array(testRT.width * testRT.height * 4);
        renderer.readRenderTargetPixels(testRT, 0, 0, testRT.width, testRT.height, a);
        return a;
      };
      const short = runs(true), long = runs(false);
      if (!short.some(Boolean) || short.some((pixel, i) => pixel !== long[i])) throw Error('lost ink while growing');
      testRT.dispose();
      // A ledge can nick the end of a long sleeve while both
      // straight bone guides still clear it. Verify the report
      // against the rendered squirrel, including a mirrored pose.
      for (const face of [-1, 1]) {
        const o = { face, view: 'front', light: false };
        const arm = (p) => p.name === 'armN' || p.name === 'forearmN';
        const p = { ...N.POSE.stand, reachK: 1.6, reachN: [262, -215] };
        const parts = actor.bounds(0, 0, p, o).filter(arm);
        const coarse = actor.bounds(0, 0, p, { ...o, sleeves: false }).filter(arm);
        const ymax = Math.max(...parts.map(k => k.a[1] + k.r));
        const x = parts.find(k => k.a[1] + k.r === ymax)!.a[0];
        const ledge = new N.Solid([x-1, ymax-2], [x+1, ymax+3]);
        const clear = new N.Solid([x-1, ymax+1], [x+1, ymax+3]);
        if (clear.crossings(parts).length) throw Error('rejected a clear pass');
        if (!ledge.crossings(parts).length || ledge.crossings(coarse).length) throw Error('missed taper ' + [face,x,ymax]);
        st.begin(out);
        card.draw(st,actor,p,o);
        let seen = 0;
        card.inspect(renderer,[x-1,ymax-2],[x+1,ymax], () => seen++);
        if (!seen) throw Error('no fur on ledge ' + [face,x,ymax]);
        st.end();
      }
      // Put a bright blue card between the sleeves and palms. It
      // should be visible in the middle, never through either wrist.
      const sign = N.bakeAt(280, 126, 140, 63, (c) => {
        c.fillStyle = '#0000ff';
        c.fillRect(-140, -63, 280, 126);
      });
      const tile = new Uint16Array(16);
      const blue = ([x, y]) => {
        renderer.readRenderTargetPixels(
          card.image,
          Math.round(SCALE * (x + 486)) - 1,
          card.image.height - Math.round(SCALE * (y + 596)) - 1,
          2,
          2,
          tile
        );
        return Math.max(tile[2], tile[6], tile[10], tile[14]);
      };
      // The same goes for a suit, and where only the hands come over it.
      // With its sleeve hidden, a hand ending at the cuff looked cut off.
      const dressed = card.actor({ ...N.CAST.amber, gear: { suit: true } });
      // (one read around both hands instead of one for each point)
      const pairW = 460 * SCALE, pairH = 270 * SCALE, pair = new Uint16Array(pairW * pairH * 4), pairX = SCALE * (486 - 230), pairY = card.image.height - SCALE * 596;
      const probe = ([x, y]) => {
        const u = Math.round(SCALE * (x + 486)) - 1 - pairX, v = card.image.height - Math.round(SCALE * (y + 596)) - 1 - pairY, at = 4 * (v * pairW + u) + 2;
        if (u < 0 || v < 0 || u > pairW - 2 || v > pairH - 2) throw Error('a wrist outside the picture ' + [x, y]);
        return Math.max(pair[at], pair[at + 4], pair[at + 4 * pairW], pair[at + 4 * pairW + 4]);
      };
      let worst = 0;
      for (const [who, view, pass] of [
        [actor, 'front', 'hold'], [actor, 'front', 'grip'], [actor, 'side', 'hold'],
        [dressed, 'front', 'hold'], [dressed, 'front', 'grip'], [dressed, 'front', 'wrist'], [dressed, 'side', 'hold'],
      ]) for (const face of [-1, 1])
        for (let i = 0; i <= 24; i++) {
          // (in profile the near hand takes the side by the body)
          const side = view === 'side', a = Math.sin(0.3 * i) * (side ? .2 : .41), half = side ? -50 : 69;
          const p = { ...N.POSE.stand, reachK: 1.28, reachKF: 1.28 };
          const prop = new N.Attachment(side ? [70 * face, -112] : [0, -145], a, 1, [-half * face, 0]);
          const grip = N.grasp(
            who,
            [0, 0],
            p,
            sign,
            prop,
            // (and an option left from a load in profile changes nothing from the front)
            { view, face, holdAnchor: [0.5 + (half * face) / 280, 0.5], ...(!side && i % 3 === 0 && { holdBetween: true }) },
            { other: [-2 * half * face, 0], curl: i % 2 ? 0.8 : 0 }
          );
          st.begin(out);
          card.draw(st, pass === 'hold' ? who : Object.assign(Object.create(who), {
            draw(st, x, y, p, o) {
              const hands = who.drawBehind(st, x, y, p, o, pass);
              st.sprite(sign, x + prop.pivot[0], y + prop.pivot[1], { rot: a, anchor: o.holdAnchor });
              hands();
            },
          }), grip.pose, grip.opts);
          const j = who.joints(0, 0, grip.pose, grip.opts);
          renderer.readRenderTargetPixels(card.image, pairX, pairY, pairW, pairH, pair);
          if (DataUtils.fromHalfFloat(probe(prop.point([-half * face, 0]))) < 0.375) throw Error('card missing');
          for (const [w, g] of [
            [j.wristN, j.grip],
            [j.wristF, j.gripF],
          ]) {
            // Probe the rounded heel and both sides too. A centre line
            // ending halfway back to the heel missed a blue triangle
            // where the glass crossed the hand at a slant.
            const dx = g[0] - w[0], dy = g[1] - w[1];
            for (const [u, v] of [
              [-1.36, 0], [-1, -.6], [-1, .6], [-.46, 0], [0, 0], [0, -1], [0, 1],
              [.5, 0], [.84, 0], [.84, .65], [.84, -.65],
            ]) {
              if (pass === 'wrist' && u < -1) continue; // (an open hand's heel ends there)
              worst = Math.max(worst, probe([w[0] + u * dx - v * dy, w[1] + u * dy + v * dx]));
            }
          }
          st.end();
          samples++;
        }
      if (DataUtils.fromHalfFloat(worst) > 0.157) throw Error('blue through wrist: ' + DataUtils.fromHalfFloat(worst));
      // Both arms come from behind a load and stay there. Only the paws
      // come round it, from outside its edges, and never as far as its
      // middle. At every moment each point of the card is either behind
      // a paw or in front of it.
      const across = 280 * SCALE, down = 126 * SCALE, front = new Uint16Array(across * down * 4);
      for (const who of [actor, dressed]) for (const face of [-1, 1]) {
        let last = 0;
        for (let i = 9; i <= 20; i++) {
          const at = [0, -167], { pose, opts } = N.carry(who, [0, 0], N.POSE.stand, sign, { view: 'front', face, light: false }, { weight: i / 20, rest: { at, k: 1 } });
          st.begin(out);
          card.draw(st, who, pose, opts);
          renderer.readRenderTargetPixels(card.image, SCALE * (card.x - 140), card.image.height - SCALE * (card.y - 104), across, down, front);
          st.end();
          let half = 0, arms = 0, middle = 0;
          for (let j = 2; j < front.length; j += 4) {
            const b = DataUtils.fromHalfFloat(front[j]!), arm = +(b < .25);
            arms += arm; half += +(b > .25 && b < .7);
            if (Math.abs(((j >> 2) % across) / SCALE - 140) < 64) middle += arm;
          }
          if (half > 2600 || i > 17 && arms < last - 400) throw Error('paws fade over a load ' + [who === dressed, face, i, half, arms, last]);
          if (middle || i < 15 && arms > 200) throw Error('an arm over the load ' + [who === dressed, face, i, middle, arms]);
          last = arms;
        }
        if (last < 9000) throw Error('no paws over the load ' + [who === dressed, face, last]);
      }
      // None of it comes at once, and nothing counts twice. As they start round the load, are round it and close, the
      // picture is the same just before and just after: with a paw on the middle of it, through a fade, and in a clip
      // of the scene's own.
      const bodyW = 460 * SCALE, bodyH = 340 * SCALE, mid = [[-60, 40], [0, 40]], crate = N.bakeAt(170, 124, 85, 62, (c) => { c.fillStyle = '#0000ff'; c.fillRect(-85, -62, 170, 124); });
      const [was, is] = [0, 1].map(() => new Uint16Array(bodyW * bodyH * 4)), num = DataUtils.fromHalfFloat;
      for (const who of [actor, dressed]) for (const [o, grips] of [[{}, mid], [{ alpha: 0.5 }, undefined], [{ alpha: 0.5, clip: { x: 486, y: 420, r: 150 } }, mid]])
        for (const at of [0.5, 0.96, 1]) {
          for (const [i, into] of [was, is].entries()) {
            const weight = Math.min(1, at + (i ? 1e-6 : at === 0.5 ? 0 : -1e-6));
            const { pose, opts } = N.carry(who, [0, 0], N.POSE.stand, crate, { view: 'front', ...o }, { weight, grips, rest: { at: [0, -168], k: 1 } });
            st.begin(out);
            card.draw(st, who, pose, opts);
            renderer.readRenderTargetPixels(card.image, SCALE * (486 - 230), card.image.height - SCALE * 596, bodyW, bodyH, into);
            st.end();
          }
          let jump = 0;
          for (let i = 0; i < was.length; i++) if (was[i] !== is[i] && Math.abs(num(was[i]) - num(is[i])) > 0.1) jump++;
          if (jump > 40) throw Error('arms jump round a load ' + [who === dressed, JSON.stringify(o), !!grips, at, jump]);
        }
      // Nor does anything of a hand on its way from one thing to the next: the far palm as it turns over, the fingers
      // round a prop, the cloth behind a suited one, and the badge up its sleeve as the elbow bends.
      const flatOn = (x, y) => ({ point: [x, y], normal: [0, -1] }), speck = N.bakeAt(170, 124, 85, 62, (c) => c.fillRect(-85, -62, 2, 2));
      const does = {
        rest: (who, p, o) => ({ pose: p, opts: o }), point: (who, p, opts, weight) => ({ pose: N.pin(who, [0, 0], p, [-95, -175], opts, { joint: 'tipF', weight }), opts }),
        press: (who, p, opts, weight) => ({ pose: N.pin(who, [0, 0], p, flatOn(-80, -150), opts, { joint: 'tipF', pad: true, weight }), opts }),
        turn: (who, p, opts, weight) => ({ pose: N.pin(who, [0, 0], p, flatOn(-70, -150), opts, { joint: 'tipF', pad: -1, weight }), opts }),
        hold: (who, p, o, weight) => N.grasp(who, [0, 0], p, speck, [0, -160], o, { handle: [80, 40], other: [-80, 40], weight }),
      };
      for (const who of [actor, dressed]) for (const [a, b, from, to] of [['point', 'press', 0, 1e-6], ['press', 'point', 0, 1e-6], ['hold', 'press', 0, 1e-6], ['press', 'hold', 1 - 1e-6, 1], ['rest', 'hold', 0, 1e-6], ['rest', 'turn', 0.85673, 0.85675]]) {
        for (const [weight, into] of [[from, was], [to, is]]) {
          const first = does[a](who, N.POSE.stand, { view: 'front' }, 1), { pose, opts } = weight ? does[b](who, first.pose, first.opts, weight) : first;
          st.begin(out);
          card.draw(st, who, pose, opts);
          renderer.readRenderTargetPixels(card.image, SCALE * (486 - 230), card.image.height - SCALE * 596, bodyW, bodyH, into);
          st.end();
        }
        let jump = 0;
        for (let i = 0; i < was.length; i++) if (was[i] !== is[i] && Math.abs(num(was[i]) - num(is[i])) > 0.1) jump++;
        if (jump > 40) throw Error('a hand jumps ' + [who === dressed, a, b, jump]);
      }
      // The belly can mask the root of the far shoulder during a
      // turn. Sweep the folded wrist across that edge and check the
      // colour right through the join, including partial reaches.
      let pale = 0;
      for (const face of [-1, 1]) {
        for (let i = 0; i <= 54; i++) {
          const weight = i / 73;
          const p = {
            ...N.POSE.stand,
            lean: 0.1,
            turn: 0.95,
            reachK: 1 + 0.68 * weight,
            armN: { ...N.POSE.stand.armN, across: true },
          };
          const o = { view: 'front', face };
          const pose = N.pin(actor, [0, 0], p, [277 * face, -158], o, {
            joint: 'grip',
            weight,
            via: [-81 * face, -72],
            toward: [-face, 0],
          });
          st.begin(out);
          card.draw(st, actor, pose, o);
          const {
            wristN: [x, y],
          } = actor.joints(0, 0, pose, o);
          for (let j = 0; j < 12; j++) {
            const angle = (j * Math.PI) / 6;
            pale = Math.max(pale, blue([x + 13 * Math.cos(angle), y + 13 * Math.sin(angle)]));
          }
          st.end();
        }
      }
      if (DataUtils.fromHalfFloat(pale) > 0.157) throw Error('belly through sleeve: ' + DataUtils.fromHalfFloat(pale));
      // At the inside of a folded arm the old three-sided mask left
      // a five-pixel step. Follow the actual cream-to-fur edge at 2x,
      // along the return from the wrist and short of the armpit.
      const w = 10 * SCALE, h = 30 * SCALE;
      const patch = new Uint16Array(w * h * 4);
      const gold = DataUtils.toHalfFloat(.157);
      for (const face of [-1, 1]) for (const turn of [.9, .96, 1]) {
        const p = { ...N.POSE.stand, turn };
        const o = { view: 'front', face, light: false };
        const [x, y] = actor.joints(0, 0, p, o).elbowN;
        const left = 486 + Math.round(x) - (face > 0 ? 42 : -32);
        const top = 596 + Math.round(y) - 38;
        st.begin(out);
        card.draw(st, actor, p, o);
        renderer.readRenderTargetPixels(card.image, left * SCALE, card.image.height - top * SCALE - h, w, h, patch);
        let last;
        for (let i = 0; i < w; i++) {
          let row = 0;
          while (row < h && patch[4 * ((h - 1 - row) * w + i) + 2] >= gold) row++;
          if (!row || row === h || (last !== undefined && Math.abs(row - last) > 2))
            throw Error('step in folded forearm ' + [face, turn, i, last, row]);
          last = row;
        }
        st.end();
      }
      // The haunch across a turned body comes out from behind the belly (02), whatever the lean. Cut along a
      // line of its own, it let the set show between the two as the body leaned back.
      const wide = 130 * SCALE, tall = 96 * SCALE, flank = new Uint16Array(wide * tall * 4);
      const hips = (turn, lean, face) => {
        st.begin(out);
        card.draw(st, actor, { ...N.POSE.cheer, turn, lean }, { view: 'front', face, light: false });
        renderer.readRenderTargetPixels(card.image, SCALE * (486 + (face > 0 ? 20 : -150)),
          card.image.height - SCALE * (596 - 40), wide, tall, flank);
        st.end();
        return flank;
      };
      for (const face of [-1, 1]) for (const lean of [-.6, 0, .6]) for (const turn of [.6, .75, .9, 1]) {
        const px = hips(turn, lean, face);
        for (let v = 0; v < tall; v++) for (let i = 0, open = false; i < wide; i++) {
          const ink = DataUtils.fromHalfFloat(px[4 * (v * wide + (face > 0 ? i : wide - 1 - i)) + 3]!);
          if (ink < .1) open = true;
          else if (open && ink > .5) throw Error('set between belly and haunch ' + [face, lean, turn, i, v]);
        }
      }
      // It changes hands without a step: where the copy behind comes in, where the one in front has its final
      // form and starts to slide, and where that one has gone.
      const quarterAt = (q) => {
        let a = 0, b = 1;
        for (let i = 0; i < 40; i++) {
          const turn = (a + b) / 2;
          if (actor.solve({ ...N.POSE.cheer, turn }, 'front').quarter < q) a = turn; else b = turn;
        }
        return b;
      };
      for (const face of [-1, 1]) for (const lean of [-.3, .4]) for (const q of [.2, .5, .6, .85, 1]) {
        const last = hips(quarterAt(q - 1e-4), lean, face).slice(), next = hips(q < 1 ? quarterAt(q + 1e-4) : 1, lean, face);
        let moved = 0; // (a few soft pixels of an outline change with any step this small)
        for (let i = 0; i < next.length; i += 4) moved += +[0, 1, 2, 3].some(j => Math.abs(DataUtils.fromHalfFloat(next[i + j]!) - DataUtils.fromHalfFloat(last[i + j]!)) > .06);
        if (moved > 24) throw Error('haunch changes hands in one frame ' + [face, lean, q, moved]);
      }
      // A folded arm rolls out across the bib during a shrug.
      // Even on a slim build the returning forearm keeps its full
      // colour and width on the side nearest the cream.
      const slim = card.actor({ ...N.CAST.amber, slim: .83 });
      for (const face of [-1, 1]) {
        const o = { view: 'front', face, light: false };
        for (let i = 0; i <= 26; i++) {
          const p = { ...N.mixPose(N.POSE.shrug, N.POSE.sitType, i / 32), turn: 1 };
          st.begin(out);
          card.draw(st, slim, p, o);
          const arm = slim.bounds(0, 0, p, o).filter(k => k.name === 'forearmN');
          for (let j = Math.ceil(.24 * arm.length); j < arm.length; j++) {
            const k = arm[j]!;
            const b = blue([k.a[0] - face * .83 * k.r, k.a[1]]);
            if (DataUtils.fromHalfFloat(b) > .157) throw Error('lost forearm in shrug ' + [face, i, j]);
          }
          st.end();
        }
      }
      // Across the inside edge of a bare shoulder, the back should
      // continue into the arm without a dark circular joint.
      const rows = new Uint16Array(32 * 44 * SCALE * SCALE * 4);
      const stride = 32 * SCALE * 4;
      for (const view of ['back', 'side']) for (const face of [-1, 1]) for (const lean of [-.16, .12, .33]) {
        const p = actor.onSeat({ ...N.POSE.sitType, lean });
        const o = { view, face };
        const [x, y] = actor.joints(0, 0, p, o).shoulderN;
        st.begin(out);
        card.draw(st, actor, p, o);
        renderer.readRenderTargetPixels(card.image, Math.round(SCALE * (x + 486 - 27 * face - 16)),
          card.image.height - Math.round(SCALE * (y + 596 + 22)), 32 * SCALE, 44 * SCALE, rows);
        for (let v = 0; v < rows.length; v += stride) for (let i = 1; i < stride - SCALE * 12; i += 4) {
          const jump = Math.abs(DataUtils.fromHalfFloat(rows[v+i]) - DataUtils.fromHalfFloat(rows[v+i+SCALE*12]));
          if (jump > .014) throw Error('dark shoulder ' + [view, face, lean, i, v, jump]);
        }
        st.end();
      }
      // Split the arm as for a prop, leaving the prop out. The
      // light on the fold stays put.
      const full = new Uint16Array(18 * 18 * 4), two = full.slice();
      for (const view of ['side','back']) for (let i = 47; i <= 63; i++) {
        const t = i / 72;
        const o = { view, face: i%2 ? 1 : -1, screen: true, light: false };
        const p = actor.onSeat(N.alive({
          ...N.POSE.sitType, lean: .22*Math.sin(7*t), turn: .3,
          armN: { sh: .05+2.75*t, el: 1.12+1.11*Math.sin(18*t+.36) },
        }, t*5, 6));
        const { elbowN: e, wristN: w } = actor.joints(0, 0, p, o);
        const x = Math.round(SCALE * (486 + .58*e[0] + .42*w[0])) - 9;
        const y = card.image.height - Math.round(SCALE * (596 + .58*e[1] + .42*w[1])) - 9;
        st.begin(out);
        card.paint(st, (a,b) => actor.draw(st,a,b,p,o));
        renderer.readRenderTargetPixels(card.image,x,y,18,18,full);
        card.paint(st, (a,b) => actor.drawBehind(st,a,b,p,o,'elbow','N')());
        renderer.readRenderTargetPixels(card.image,x,y,18,18,two);
        st.end();
        for (let j = 0; j < full.length; j++) {
          if (Math.abs(DataUtils.fromHalfFloat(full[j]) - DataUtils.fromHalfFloat(two[j])) > .012)
            throw Error('forearm changed across layers ' + [view,i,j]);
        }
      }
      // In the other direction, the shoulder stays behind the bib
      // on the way up. A round cap used to cut into the cream here.
      for (const face of [-1, 1]) {
        const o = { view: 'front', face };
        for (const turn of [0, 0.3, 0.88]) {
          for (let i = 0; i <= 18; i++) {
            const arm = { sh: 1.4 + 0.07 * i, el: 0.81 + 0.76 * Math.sin(3 + 0.07 * i), rot: 0, ab: 0.58 };
            const p = { ...N.POSE.stand, armN: arm, armF: arm, turn };
            st.begin(out);
            card.draw(st, actor, p, o);
            const [x, y] = actor.joints(0, 0, p, o).shoulderN;
            for (const dy of [-1, 6]) {
              const cream = DataUtils.fromHalfFloat(blue([x - face * 17, y + dy]));
              if (cream < 0.17) throw Error('shoulder through bib ' + [face, turn, i, dy, cream]);
            }
            st.end();
            samples++;
          }
        }
      }
      for (const pad of [false, true])
        for (let i = 0; i <= 120; i++) {
          const t = i / 120,
            x = 140 + 26 * Math.cos(t * 2 * Math.PI),
            y = -185 - 40 * Math.sin(t * 3 * Math.PI);
          const a = pad ? 161 + 7 * Math.sin(t * 14.8) : x;
          const b = pad ? -116 - 14 * Math.cos(t * 10.8) : y;
          const wall = pad ? new N.Solid([a - 32, b], [a + 32, b + 67]) : new N.Solid([a, b - 69], [a + 72, b + 69]);
          const base = N.alive({ ...N.POSE.stand, pointN: pad ? 0 : 1, reachK: pad ? 1.18 : 1, turn: 1 }, t, 12);
          const p = N.pin(actor, [0, 0], base, wall.surface(pad ? [0.5, 0] : [0, 0.5]), {}, { pad, brace: !pad });
          st.begin(out);
          card.draw(st, actor, p);
          if (!inside.ink(renderer, card)) throw Error('Expected opaque belly');
          if (wall.ink(renderer, card)) contacts++;
          card.inspect(renderer, [-240, -2], [148, 40], (x, y) => {
            high = Math.max(high, y);
          });
          let d = Infinity;
          card.inspect(renderer, [a - 10, b - 8], [a + 3, b + 8], (u, v) => {
            d = Math.min(d, Math.hypot(u - a, v - b));
          });
          gap = Math.max(d, gap);
          st.end();
          samples++;
        }
      // A sleeve can cross a broad desk before the hand lands on it.
      // Measure the painted edge across the whole support, including
      // the hidden curve underneath the bend and the turned cuff.
      const uniform = card.actor({ ...N.CAST.tan, gear: { suit: true } });
      for (const view of ['side', 'back'])
        for (const face of [-1, 1]) {
          const o = { view, face };
          const painter = view === 'side' ? actor : uniform;
          const base = painter.onSeat({ ...N.POSE.sitType, reachK: 1.28, lean: 0.168, armF: { sh: -0.24, el: 0.76 } });
          const [sx, sy] = painter.joints(0, 0, base, o).shoulderN;
          for (let i = 0; i <= 28; i++) {
            const x = sx + face * 144,
              y = sy + 61 + 9 * Math.sin(i * 0.131);
            const desk = new N.Solid(
              [Math.min(x - 100 * face, x + 20 * face), y],
              [Math.max(x - 100 * face, x + 20 * face), y + 10]
            );
            const w = N.smootherstep(0, 12, i) * (1 - N.smootherstep(17, 28, i));
            const p = N.pin(painter, [0, 0], base, [x, y], o, { normal: [0, -1], pad: true, weight: w, brace: false });
            st.begin(out);
            card.draw(st, painter, p, o);
            if (desk.ink(renderer, card)) throw Error('sleeve through desk ' + [view, face, i]);
            if (w === 1) {
              let d = Infinity;
              card.inspect(renderer, [x - 5, y - 6], [x + 5, y + 4], (u, v) => {
                d = Math.min(d, Math.hypot(u - x, v - y));
              });
              gap = Math.max(d, gap);
            }
            st.end();
            samples++;
          }
        }
      // The same guard also covers a painted card. The outer curled
      // finger can be closer than the tip on the way to a high switch.
      for (const face of [-1, 1]) {
        const o = { view: 'front', face }, x = 204 * face, y = -285;
        const wall = new N.Solid([Math.min(x, x + 42 * face), -348], [Math.max(x, x + 42 * face), -66]);
        for (let i = 0; i <= 60; i++) {
          const u = i / 60;
          const base = { ...N.POSE.stand, lean: .11, turn: 1, pointN: N.smootherstep(.18, .88, u), reachK: 1.36 };
          const p = N.pin(actor, [0, 0], base, [x, y], o, { weight: u, normal: [-face, 0] });
          st.begin(out);
          card.draw(st, actor, p, o);
          const hit = wall.ink(renderer, card);
          if (hit) throw Error('finger or sleeve through switch ' + [face, i, hit.depth, ...hit.point]);
          if (i === 60) {
            let d = Infinity;
            card.inspect(renderer, [x - 5, y - 4], [x + 5, y + 4], (u, v) => {
              d = Math.min(d, Math.hypot(u - x, v - y));
            });
            gap = Math.max(d, gap);
          }
          st.end();
          samples++;
        }
      }
      // Compare the same wave with and without a strong backlight.
      // It catches the elbow. It used to trace the hole where the
      // upper arm emerges. Lighting the sleeve to the end put a
      // bright ring round the wrist instead.
      {
        const w = 214 * SCALE, h = 179 * SCALE;
        const lit = new Uint16Array(w*h*4), plain = new Uint16Array(lit.length);
        const green = (buf: Uint16Array, j: number) => DataUtils.fromHalfFloat(buf[j + 1]);
        for (const face of [-1, 1]) for (const t of [.18, .35, .42, .48, .56, .68, .75, .88, 1.08, 1.43, 1.78, 1.96, 2.03]) {
          const p = N.wavePaw({ ...N.POSE.stand, turn: .96 }, t, 0);
          const o = { view: 'away', face };
          const { wristN, elbowN } = actor.joints(0, 0, p, o);
          const left = face > 0 ? 40 : -254;
          for (const buffer of [plain, lit]) {
            const lamp = { x: face * 599, y: -261, r: 3100, width: 8, near: .8, wash: .01,
              color: '#ffcf88', rim: buffer === lit ? 3.6 : 0, backlight: true };
            st.begin(out);
            card.draw(st, actor, p, { ...o, sources: [lamp] });
            renderer.readRenderTargetPixels(card.image, (card.x + left) * SCALE,
              card.image.height - (card.y - 94) * SCALE, w, h, buffer);
            st.end();
          }
          let elbow = 0;
          for (let i = 0; i < w*h; i++) {
            const j = 4*i;
            if (green(lit, j) - green(plain, j) < .05 || DataUtils.fromHalfFloat(lit[j+3]) < .97) continue;
            const x = left + (i % w + .5) / SCALE;
            const y = -94 - (Math.floor(i/w) + .5) / SCALE;
            if (Math.hypot(x - wristN[0], y - wristN[1]) < 24 || (face*x < 111 && y < -158 && y > -222))
              throw Error('Light at internal join ' + [face, t, x, y]);
            if (Math.hypot(x - elbowN[0], y - elbowN[1]) < 39) elbow++;
          }
          // (as the arm comes round, the paw passes in front of the elbow)
          const covered = Math.hypot(wristN[0] - elbowN[0], wristN[1] - elbowN[1]) < 25;
          if (elbow < 10 && !covered) throw Error('No light at elbow ' + [face, t, elbow]);
        }
      }
      // A wave starts behind the shoulder. On the return neither
      // the gold paw nor the bright blue cuff may come through the
      // navy elbow. Check the front pass too after each change of
      // view. The straight-on head has the same yaw in both drawings.
      {
        const coat = card.actor({ ...N.CAST.golden, gear: { suit: true } });
        const stamp = new Uint16Array(24 * 55 * 4);
        for (const face of [-1, 1]) {
          for (let i = 69; i <= 95; i++) {
            const t = i / 60;
            const p = N.wavePaw({ ...N.walk(t * 1.13), turn: N.window01(t, .25, 3.9, 1.5, 1.14) }, t, 1.55);
            st.begin(out);
            card.draw(st, coat, p, { view: 'away', face, light: false });
            // (the walk rolls the shoulders from foot to foot: follow the elbow)
            const [arm, still] = [p, { ...p, tilt: 0 }].map(q => coat.joints(0, 0, q, { view: 'away', face }).elbowN);
            const x = Math.round((card.x + face * 97 + arm[0] - still[0]) * SCALE) - 12;
            const y = card.image.height - Math.round((card.y - 184 + arm[1] - still[1]) * SCALE) - 28;
            renderer.readRenderTargetPixels(card.image, x, y, 24, 55, stamp);
            for (let j = 0; j < stamp.length; j += 4) {
              const r = DataUtils.fromHalfFloat(stamp[j]), g = DataUtils.fromHalfFloat(stamp[j + 1]);
              const alpha = DataUtils.fromHalfFloat(stamp[j + 3]);
              if (alpha < .93 || r > .12 || g > .22) throw Error('exposed wrist ' + [face, i, j, r, g, alpha]);
            }
            st.end();
          }
          const eye = N.POSE.stand;
          for (const view of ['front', 'away', 'front']) {
            const j = actor.joints(0, 0, eye, { view: 'front', face });
            st.begin(out);
            card.draw(st, actor, eye, { view, face, light: false });
            const x = Math.round((card.x + j.eye[0]) * SCALE) - 11;
            const y = card.image.height - Math.round((card.y + j.eye[1]) * SCALE) - 11;
            renderer.readRenderTargetPixels(card.image, x, y, 22, 22, stamp);
            let dark = 0;
            for (let n = 0; n < 22 * 22; n++) {
              if (DataUtils.fromHalfFloat(stamp[n * 4]) < .08) dark++;
            }
            if (view === 'away' ? dark : dark < 24) throw Error('eye on wrong side ' + [view, face, dark]);
            st.end();
          }
        }
      }
      // On a rise without an explicit step the haunch can lift
      // off the toes. Look for a connected band in every row from
      // the sole to the hip, on each foot, with shadows turned off.
      for (const suit of [false, true]) {
        const rising = card.actor({ ...N.CAST.coral, gear: { suit } });
        const o = { view: 'front', light: false };
        for (const grade of [-0.172, 0.173]) {
          for (let i = 0; i <= 12; i++) {
            const p = { ...N.POSE.stand, turn: i / 12, lean: 0.212 * Math.sin(i * 0.38), lift: 41, grade };
            st.begin(out);
            card.draw(st, rising, p, o);
            const j = rising.joints(0, 0, p, o);
            for (const [x, y] of [j.soleN, j.soleF]) {
              const rows = new Uint16Array(59);
              card.inspect(renderer, [x - 34, y - 84], [x + 34, y + 12], (u, v) => {
                const r = Math.floor(y + (u - x) * grade - v - 5);
                if (r >= 0 && r < rows.length) rows[r]++;
              });
              if (Math.min(...rows) < 10) throw Error('gap between thigh and toe');
            }
            st.end();
            samples++;
          }
        }
      }
      // A broad haunch used to cross the downhill edge even with
      // both soles planted. Check the ink throughout the turn.
      for (const slim of [1, 1.18]) {
        const walker = card.actor({ ...N.CAST.amber, slim, gear: { suit: slim === 1 } });
        for (const grade of [-0.241, -0.139, 0.132, 0.245]) {
          for (let i = -18; i <= 18; i++) {
            const t = 1.72 + i / 60;
            const p = {
              ...N.POSE.stand,
              lean: 0.284 * Math.sin(t * 4.1),
              turn: 1 + i / 18, // from facing us into profile
              sy: 1 + 0.097 * Math.cos(5 * t),
              grade,
            };
            st.begin(out);
            card.draw(st, walker, p, { view: 'front' });
            const soles = [-Infinity, -Infinity];
            const { soleN, soleF } = walker.joints(0, 0, p, { view: 'front' });
            card.inspect(renderer, [-185, -50], [185, 65], (x, y) => {
              const d = y - grade * x,
                j = x < (soleN[0] + soleF[0]) / 2 ? 0 : 1;
              // A smooth loop through flat toe marks can still bow
              // below the floor between them. Test the painted pads.
              if (d * card.res * SCALE > .5) throw Error('toe below the bank at ' + [grade, i, x, y]);
              soles[j] = Math.max(soles[j], d);
              high = Math.max(high, d);
            });
            gap = Math.max(gap, -soles[0], -soles[1]);
            st.end();
            samples++;
          }
        }
      }
    } finally {
      card.dispose();
      out.dispose();
      st.dispose();
      renderer.dispose();
    }
    return { SCALE, gap, high, contacts, samples };
  });
  console.log(probe);
  assert.equal(probe.contacts, 0, 'penetration');
  assert.ok(probe.gap < 2 / probe.SCALE, 'missed the moving face');
  assert.ok(Math.abs(probe.high) < 1.6 / probe.SCALE, 'missed the floor');
  // Test the visible result as well as the projected joints. At
  // oblique angles a correct screen-space anchor can still lie on
  // the wrong side of the depth buffer. Draw with and without the
  // floor, then deliberately raise it as a positive control.
  const walk = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 1024,
      h = 576;
    const out = new T.WebGLRenderTarget(w, h);
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'incline' }, N.rig('morning'));
    const card = st.cutout(1.69, [0, 0, 0], { size: [924, 686], origin: [524, 581], contact: 0 });
    const actor = card.actor(N.CAST.amber);
    const ground = (x: number, z: number) => 0.175 * x + 0.04 * z;
    const slab = new T.Mesh(new T.BoxGeometry(14, .25, 14).translate(0, -.125, 0), new T.MeshBasicMaterial({ colorWrite: false }));
    slab.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-0.175, 1, -0.04).normalize());
    st.world.add(slab);
    const box = N.Solid.of(slab);
    const rw = 430,
      rh = 240;
    const a = new Uint8Array(rw * rh * 4),
      b = new Uint8Array(a.length);
    const stamp = (buf: Uint8Array, x: number, y: number, level?: number) => {
      slab.visible = level !== undefined;
      slab.position.y = level ?? 0;
      renderer.setRenderTarget(out);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(st.world, st.eye);
      renderer.readRenderTargetPixels(out, x, y, rw, rh, buf);
    };
    const loss = () => {
      let n = 0;
      for (let j = 3; j < a.length; j += 4) if (a[j]! >= 195 && b[j]! < 195) n++;
      return n;
    };
    let samples = 0,
      worst = 0,
      controls = 0,
      gaps = 0,
      turned = 0,
      apart = 0,
      stair = 0;
    try {
      // A backdrop's soft pixels must not pick up the previous sample.
      const firstPixel = () => {
        const pixel = new Uint8Array(4);
        renderer.readRenderTargetPixels(out, 0, 0, 1, 1, pixel);
        return pixel.join();
      };
      st.begin(out);
      const sky = firstPixel();
      st.clear('#FF0000');
      st.begin(out, undefined, true);
      if (firstPixel() === sky) throw Error('dropped the current base');
      st.begin(out);
      if (firstPixel() !== sky) throw Error('kept the previous sample');
      for (const [view, face] of [['front', 1], ['away', 1], ['side', 1], ['side', -1]] as const) {
        const path = view === 'side'
          ? N.Path.bezier(
              { x: -1.9 * face, y: -1.05 },
              { x: -0.63 * face, y: -0.4 },
              { x: 0.8 * face, y: -0.25 },
              { x: 1.99 * face, y: 0.34 }
            )
          : view === 'away'
          ? N.Path.bezier({ x: 0.73, y: 0.86 }, { x: -0.18, y: -0.21 }, { x: 0.36, y: -1.83 }, { x: -0.432, y: -2.72 })
          : N.Path.bezier({ x: -0.432, y: -2.72 }, { x: 0.36, y: -1.83 }, { x: -0.18, y: -0.21 }, { x: 0.73, y: 0.86 });
        // Compare a supplied ramp and a walk reading the actual
        // top face against the same independently rendered box.
        const o = { view, face, ground: view === 'away' || face < 0 ? box : ground };
        for (const t of [0, 0.4, 0.82, 1.27, 1.6, 1.77, 2.4, 2.61, 3.6, 4.33, 4.6, 4.98]) {
          slab.position.y = 0;
          box.follow(slab);
          const u = N.smootherstep(0, 5, t),
            c = path.at(u * path.len);
          st.begin(out);
          st.view([c.x + 1.652 - 3.474 * u, 1.971 - 0.811 * u, c.y + 3.92 - 0.84 * u], [c.x, c.x * 0.175 + 0.711, c.y], 27);
          const p = card.walk(actor, path, st.eye, t, 0.36, 4.54, o);
          for (const sole of card.soles) {
            if (!box.onTop(sole.ground)) throw Error('Sole misses the slab');
          }
          card.draw(st, actor, N.alive({ ...p, turn: 0.056 + 0.89 * u }, t, 161), o);
          for (const [x, y] of p.frontSoles ?? []) {
            const seen = new Uint8Array(84);
            card.inspect(renderer, [x - 7, y - 81], [x + 7, y], (_u, v) => (seen[Math.floor(y - v)] = 1));
            if (seen.subarray(4, 80).includes(0)) gaps++;
          }
          const origin = card.point([0, 0]).project(st.eye);
          const x = Math.max(0, Math.min(w - rw, Math.round(w * 0.5 * (1 + origin.x) - rw * 0.5)));
          const y = Math.max(0, Math.min(h - rh, Math.round(h * 0.5 * (1 + origin.y) - rh * 0.5)));
          stamp(a, x, y);
          stamp(b, x, y, 0);
          worst = Math.max(worst, loss());
          samples++;
          if (t === 0 || t === 4.98) {
            stamp(b, x, y, 0.028);
            if (loss() > 100) controls++;
          }
          st.end();
        }
      }
      // He sets off from facing us and turns back to us on arrival. His feet go from one stance to the other, and the
      // depth and the footprint of each go with it.
      for (const face of [1, -1] as const) {
        const path = N.Path.bezier({ x: -1.9 * face, y: -1.05 }, { x: -0.63 * face, y: -0.4 }, { x: 0.8 * face, y: -0.25 }, { x: 1.99 * face, y: 0.34 });
        for (const t of [0.4, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 4.7, 4.8, 4.85, 4.9, 4.95, 5, 5.1, 5.6]) {
          slab.position.y = 0;
          box.follow(slab);
          const u = N.smootherstep(0, 5, t), c = path.at(u * path.len), o = { view: 'front', face } as const;
          st.begin(out);
          st.view([c.x + 1.652 - 3.474 * u, 1.971 - 0.811 * u, c.y + 3.92 - 0.84 * u], [c.x, c.x * 0.175 + 0.711, c.y], 27);
          const walk = N.fromSide(card.walk(actor, path, st.eye, t, 1.6, 4.54, { view: 'side', face, ground }));
          const p = N.alive(N.turnTo(N.turnTo({ ...walk, turn: 0 }, t, 0.8), t, 4.6, 0), t, 161);
          card.draw(st, actor, p, o);
          const j = actor.joints(0, 0, p, o), feet = [j.soleN, j.soleF];
          for (const sole of card.soles) {
            if (!box.onTop(sole.ground)) throw Error('A turning foot leaves the slab at ' + [face, t]);
            const [px, py] = card.project(st.eye, sole.at);
            apart = Math.max(apart, Math.min(...feet.map(([fx, fy]) => Math.hypot(fx - px, fy - py))));
          }
          const origin = card.point([0, 0]).project(st.eye);
          const x = Math.max(0, Math.min(w - rw, Math.round(w * 0.5 * (1 + origin.x) - rw * 0.5)));
          const y = Math.max(0, Math.min(h - rh, Math.round(h * 0.5 * (1 + origin.y) - rh * 0.5)));
          stamp(a, x, y);
          stamp(b, x, y, 0);
          turned = Math.max(turned, loss());
          st.end();
        }
      }
      // On a stair a climb leaves the same footprints in either view, and they follow him round at the top.
      const { marks } = N.stairs([26, 26, 28]), at = (o, p) => {
        st.begin(out);
        card.draw(st, actor, p, o);
        st.end();
        return card.soles.map((s) => [card.local(s.ground), s.lift, s.inset ?? 0].flat());
      };
      for (let i = 0; i <= 60; i++) {
        const { pose } = N.climb(i / 15, 0.2, 3.8, marks), side = at({ view: 'side' }, pose), front = at({ view: 'front' }, N.fromSide(pose));
        side.forEach((s, k) => s.forEach((v, n) => (stair = Math.max(stair, Math.abs(v - front[1 - k]![n]!)))));
      }
      const top = N.turnTo(N.fromSide(N.climb(4, 0.2, 3.8, marks).pose), 9, 4, 0), stand = at({ view: 'front' }, top), { soleN, soleF } = actor.joints(0, 0, top, { view: 'front' });
      stair = Math.max(stair, Math.abs(stand[0]![0]! - soleN[0]), Math.abs(stand[1]![0]! - soleF[0]));
    } finally {
      slab.material.dispose();
      slab.geometry.dispose();
      out.dispose();
      st.dispose();
      renderer.dispose();
    }
    return { samples, worst, controls, gaps, turned, apart, stair };
  });
  console.log(walk);
  assert.equal(walk.controls, 8, 'floor must still occlude the illustration');
  assert.equal(walk.gaps, 0, 'daylight between the rear leg and the toes');
  assert.ok(walk.worst <= 3, 'lost pixels on an inclined floor');
  assert.ok(walk.turned <= 12, 'the floor hides a turning foot: ' + walk.turned);
  assert.ok(walk.apart < .05, 'a footprint away from its turning foot: ' + walk.apart);
  assert.ok(walk.stair < .01, 'footprints on a stair differ between the views: ' + walk.stair);
  // A reflected foot and the planted ink meet at the same point,
  // even if the footprint is closer to the lens than the drawing.
  const glass = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 1024,
      h = 576,
      out = new T.WebGLRenderTarget(w, h);
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'glass' }, N.rig('morning'));
    const tile = (color: string) =>
      N.bake(
        48,
        48,
        (c) => {
          c.fillStyle = color;
          c.fillRect(0, 0, 48, 48);
        },
        { pad: 12 }
      );
    let disposed = 0;
    const floor = st.place(tile('#000000'), 12, [0, 0, 0], { facing: 'ground', normal: [-0.16, 1, 0] });
    const card = st.cutout(1.78, [0, 0, 0], { size: [488, 336], origin: [244, 208], contact: 0 });
    const mirror = st.mirror(card, floor, { opacity: 1, fade: 1.49 });
    const actor = card.actor(N.CAST.amber);
    const route = N.Path.bezier({ x: -0.41, y: -1.87 }, { x: 0.09, y: -0.98 }, { x: -0.29, y: -0.37 }, { x: 0.4, y: 0.48 });
    const pixels = new Uint8Array(4 * 13);
    function read(v, offset = 0) {
      const p = v.clone().project(st.eye);
      renderer.readRenderTargetPixels(
        out,
        Math.floor(((1 + p.x) * w) / 2),
        Math.floor(((1 + p.y) * h) / 2) - 6 + offset,
        1,
        13,
        pixels
      );
      return pixels;
    }
    let tested = 0,
      low = 255,
      join = 255,
      high = 0;
    try {
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        st.begin(out);
        const q = route.at(t * route.len);
        st.view([q.x - 0.81 + t * 1.914, 1.227 + 0.65 * t, q.y + 3.29], [q.x, q.x * 0.16 + 0.35, q.y], 31);
        const pose = card.walk(actor, route, st.eye, 3 * t, 0, 3, {
          view: 'front',
          ground: (x: number) => 0.16 * x,
          gait: 'walk',
        });
        card.paint(st, (x, y) => {
          for (const [u, v] of pose.frontSoles) st.rect(x + u, y + v - 16, 62, 32, '#FF0000');
        });
        st.show();
        for (const foot of card.soles) {
          if (foot.lift > 1e-7) continue;
          const data = read(foot.at);
          low = Math.min(low, data[0]!, data[48]!);
          for (let j = 4; j < 48; j += 4) join = Math.min(join, data[j]!);
          tested++;
        }
        st.end();
      }
      // A steep depth correction used to fold triangles under the
      // returning foot. Two half-opaque layers leave a bright stripe.
      const window = new Uint8Array(416 * 184 * 4);
      let stripe = 0;
      card.mesh.material.colorWrite = false;
      mirror.opacity = 0.5;
      for (const t of [0.29, 0.45, 0.54, 0.66, 0.77]) {
        const q = route.at(t * route.len);
        st.begin(out);
        st.clear('#000000');
        st.view([q.x - 0.35, 2.29, q.y + 2.96], [q.x, 0.16 * q.x + 0.04, q.y]);
        card.walk(actor, route, st.eye, 3 * t, 0, 3, { view: 'front', ground: (x: number) => 0.16 * x, gait: 'walk' });
        card.paint(st, (x, y) => st.rect(x, y - 60, 456, 310, '#ff0000'));
        st.show();
        renderer.readRenderTargetPixels(out, 304, 107, 416, 184, window);
        for (let j = 0; j < window.length; j += 4) stripe = Math.max(stripe, window[j]!);
        st.end();
      }
      card.mesh.material.colorWrite = true;
      mirror.opacity = 0;
      st.begin(out);
      st.view([0, 1.63, 3.9], [0, 0.35, 0.48]);
      card.walk(actor, route, st.eye, 3, 0, 3, { view: 'front', ground: (x: number) => 0.16 * x, gait: 'walk' });
      card.paint(st, (x, y) => st.rect(x, y - 160, 48, 48, '#ff0000'));
      st.show();
      high = read(card.soles[0].at)[0]!;
      st.end();
      card.mesh.visible = false;
      mirror.opacity = 1;
      floor.rotation.set(-Math.PI / 2, 0, 0);
      const ink = tile('#8080ff'),
        blue = st.place(ink, 0.46, [-0.44, 0.23, 0], { ownPaint: true });
      blue.material.addEventListener('dispose', () => disposed++);
      const spare = st.place(ink, 0.46, [-1.14, 0.23, 0]);
      if (blue.material === spare.material || blue.geometry !== spare.geometry ||
          blue.material.map !== spare.material.map || blue.material.onBeforeCompile !== spare.material.onBeforeCompile)
        throw Error('Individual paint should share the illustration and shader');
      const block = st.support([0.52, 0.48, 0.35], [0.44, 0, 0], { front: tile('#f0a021'), top: tile('#54fa00') });
      st.mirror(blue, floor, { opacity: 1, fade: 2.4 });
      st.mirror(block, floor, { opacity: 1, fade: 2.4 });
      const see = () => {
        st.begin(out);
        st.view([0, 1.5, 3], [0, 0.17, 0]);
        st.show();
        st.end();
      };
      see();
      const pt = new T.Vector3(-0.44, -0.15, 0);
      const plate = Array.from(read(pt).subarray(24, 27));
      const face = Array.from(read(new T.Vector3(0.44, -0.15, 0.175)).subarray(24, 27));
      blue.material.color.g = 0.25;
      blue.material.opacity = 0.5;
      see();
      const dim = read(pt);
      if (Math.abs(dim[25] - plate[1] * 0.125) > 2 || Math.abs(dim[26] - plate[2] * 0.5) > 2 ||
          read(spare.position)[26] < 252 || spare.material.color.g !== 1 || spare.material.opacity !== 1)
        throw Error('Paint leaked to a neighbour or missed the reflection');
      blue.material.color.g = blue.material.opacity = 1;
      const gauge = st.decal(block, 'front', [128, 110]);
      const left = st.contactShadow(block, [0.28, 0.43], 0.47, 0.67);
      const right = st.contactShadow(block, [0.72, 0.43], 0.47, 0.67);
      right.material.opacity = 0;
      if (left.material.map !== right.material.map || left.geometry !== right.geometry)
        throw Error('Duplicate shadow textures');
      let guided = 0,
        seated = 0;
      for (let i = 0; i <= 8; i++) {
        const x = i / 8;
        block.rotation.y = 0.91 - 1.82 * x;
        block.scale.y = 0.48 - 0.15 * x;
        st.begin(out);
        st.view([0.06 * x, 1.5, 3], [0, 0.17, 0]);
        gauge.paint(st, () => st.rect(96, 39, 19, 19, '#00ff00'));
        st.show();
        const anchor = block.solid.at(96 / 128, 1 - 39 / 110, 1);
        const data = read(anchor);
        if (data[25]! > 237 && data[24]! < 8) guided++;
        const lit = read(block.solid.at(0.72, 1, 0.43))[25]!;
        const shaded = read(block.solid.at(0.28, 1, 0.43))[25]!;
        if (lit > 225 && lit - shaded > 60) seated++;
        st.end();
      }
      // The finite floor ends just before the reflection. Include
      // the transparent texture padding to catch padded clipping.
      floor.scale.setScalar(0.71);
      st.begin(out);
      st.clear('#000000');
      st.show();
      st.end();
      const beyond = read(pt)[26];
      return { tested, low, join, high, plate, face, beyond, stripe, guided, seated, hidden: !mirror.mesh.visible };
    } finally {
      out.dispose();
      st.dispose();
      renderer.dispose();
      if (disposed !== 1) throw Error('Paint disposed ' + disposed + ' times');
    }
  });
  console.log(glass);
  assert.equal(glass.seated, 9, 'contact shadow moved or darkened its neighbour');
  assert.equal(glass.guided, 9, 'decal lost contact with a rotating support');
  assert.ok(glass.tested >= 37);
  assert.ok(glass.stripe >= 117 && glass.stripe <= 129, 'mirror folded across itself');
  assert.ok(glass.low > 225 && glass.join > 88, 'reflection left a gap at the sole');
  assert.ok(glass.high < 10 && glass.hidden, 'orphan reflection');
  assert.ok(glass.plate[2] > 218 && Math.abs(glass.plate[0] - 55) < 8, 'sRGB drawing reflected as linear');
  assert.ok(glass.face[0] > 185 && glass.face[1] > 68 && glass.face[2] < 16, 'reflected wrong side of support');
  assert.ok(glass.beyond < 8, 'reflection outside its floor');
  // Facing us he can stand on a mirror without a walk to go by. His image is there from the first frame, and a walk in
  // another shot leaves nothing in this one.
  const still = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const w = 640, h = 360, out = new T.WebGLRenderTarget(w, h);
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'still' }, N.rig('morning'));
    try {
      const black = N.bake(48, 48, (c) => { c.fillStyle = '#000000'; c.fillRect(0, 0, 48, 48); }, { pad: 12 });
      const floor = st.place(black, 12, [0, 0, 0], { facing: 'ground' }), card = st.cutout(1.78, [0, 0, 0]), who = card.actor(N.CAST.amber);
      st.mirror(card, floor, { opacity: 1, fade: 2.7 });
      const route = N.Path.line({ x: -1.4, y: -.6 }, { x: 0, y: 0 });
      const shoot = (view) => {
        const px = new Uint8Array(4 * w * h);
        st.begin(out);
        st.view([0, 2, 5], [0, 0, 0], 45);
        const pose = view === 'side' ? card.walk(who, route, st.eye, 2, 0, 2) : N.POSE.stand;
        card.draw(st, who, pose, { view });
        st.show();
        st.end();
        renderer.readRenderTargetPixels(out, 0, 0, w, h, px);
        return px;
      };
      const first = shoot('front');
      shoot('side');
      const again = shoot('front');
      let image = 0, changed = 0;
      for (let i = 0; i < first.length; i += 4) {
        if (i < first.length / 2 && first[i] > 40) image++;
        if (first[i] !== again[i] || first[i + 1] !== again[i + 1] || first[i + 2] !== again[i + 2]) changed++;
      }
      return { image, changed };
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  assert.ok(still.image > 6000, 'no image of him in the mirror: ' + still.image);
  assert.equal(still.changed, 0, 'a walk in another shot changes how he stands');
  // A narrow striped pennant between two blue cells. A strong
  // ripple can move the sample right off the edge of the drawing.
  const water = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const st = new N.DepthStage({ renderer, params: {}, W: 1920, H: 1080, id: 'water' }, N.rig('morning'));
    const ink = new N.Atlas(176, 128);
    const neighbor = () => ink.add(56, 112, c => {
      c.fillStyle = '#0000ff';
      c.fillRect(0, 0, 56, 112);
    }, { pad: 0 });
    neighbor();
    const flag = ink.add(32, 112, c => {
      c.fillStyle = '#ff0000';
      c.fillRect(0, 0, 32, 112);
      c.fillStyle = '#ffff00';
      c.fillRect(13, 0, 6, 112);
    }, { pad: 0, anchor: [0.5, 1] });
    neighbor();
    const floor = st.place(N.bake(32, 32, c => {
      c.fillStyle = '#000000';
      c.fillRect(0, 0, 32, 32);
    }), 16, [0, 0, 0], { facing: 'ground' });
    const post = st.place(flag, 0.32, [0, 0, 0], { facing: 'fixed' });
    const flat = st.mirror(post, floor, { opacity: 0, fade: 2.7 });
    const wave = st.mirror(post, floor, { opacity: 1, fade: 2.7, ripple: 0.34, wavelength: 0.73 });
    let change = 1, repeat = 0, leak = 0, gap = 0, join = 255;
    try {
      for (const w of [320, 1280]) {
        const h = (w * 9) / 16;
        const out = new T.WebGLRenderTarget(w, h), n = w / 8;
        try {
          function see(t: number, from = 0, still = false) {
            flat.opacity = still ? 1 : 0;
            wave.opacity = 1 - flat.opacity;
            st.begin(out);
            st.clear('#000000');
            st.view([from, 1.5, 3.7], [0, 0, 0], 41);
            st.show(t);
            st.end();
            const data = new Uint8Array(4 * n * h / 2);
            renderer.readRenderTargetPixels(out, (w - n) / 2, 0, n, h / 2, data);
            for (let i = 2; i < data.length; i += 4) leak = Math.max(leak, data[i]);
            return data;
          }
          const a = see(0.14), b = see(1.85);
          // The first row can be softened by the source's mipmap.
          // Compare with the same sample in a still reflection.
          for (const x of [0, -1.92, 2.01]) {
            const still = see(1.7, x, true), moving = see(1.7, x);
            for (let i = 1; i <= 2; i++) {
              const j = still.length - 4 * n * (i - 0.5);
              join = Math.min(join, moving[j]);
              gap = Math.max(gap, Math.abs(still[j] - moving[j]));
            }
          }
          const c = see(0.14);
          let diff = 0;
          for (let i = 0; i < a.length; i++) {
            if (i % 4 === 1) diff += Math.abs(a[i] - b[i]);
            repeat = Math.max(repeat, Math.abs(a[i] - c[i]));
          }
          change = Math.min(change, (4 * diff) / (255 * a.length));
        } finally {
          out.dispose();
        }
      }
      return { change, repeat, leak, join, gap };
    } finally {
      st.dispose();
      renderer.dispose();
    }
  });
  console.log(water);
  assert.ok(water.change > 0.018 && water.repeat === 0, 'water lost its clock');
  assert.ok(water.join > 152 && water.leak < 5 && water.gap < 4, 'gap or neighbouring cell in the water');
  // The real texture sampler can leak colour at the ends of a soft
  // post even if its corners extend past the viewport.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { makeRT, W, H } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const room = N.rig('hub');
    const st = new N.Stage({ renderer, W, H, id: 'pass', params: {} }, room);
    const target = () => makeRT(W, H, { pxScale: 1 / 6, type: T.UnsignedByteType });
    const under = target(),
      out = target();
    const { width: w, height: h } = out;
    const pixels = new Uint8Array(w * h * 4);
    const post = N.bake(114, 936, (c) => {
      c.fillStyle = '#00ff00';
      c.fillRect(0, 0, 114, 936);
    });
    try {
      const castRT = makeRT(w, h, { pxScale: 1, type: T.UnsignedByteType });
      // The two ends can both miss a receiver. Check the common
      // tangent between them and the nested (folded wrist) case.
      const panel = N.bake(640, 440, (c) => {
        c.fillStyle = '#ff0000';
        c.fillRect(0, 0, 640, 440);
      });
      const a = { x: -280, y: 100, r: 28 },
        b = { x: w + 280, y: 64, r: 52 },
        tip = { x: 86, y: 94, r: 4 };
      for (const [left, right] of [
        [a, b],
        [b, a],
        [tip, { ...tip, x: 91, r: 29 }],
      ]) {
        st.begin(out).target(castRT);
        st.clear('#000000');
        st.sprite(panel, w / 2, h / 2, { screen: true, sx: -1, rot: 0.18, shadowPath: [left, right] });
        st.end();
        renderer.readRenderTargetPixels(castRT, 0, 0, w, h, pixels);
        for (let y = 1; y < h; y += 3)
          for (let x = 2; x < w; x += 4) {
            let d = Infinity;
            // An independent sweep of discs with centres at most 1 px apart.
            for (let k = 0; k <= 900; k++) {
              const t = k / 900;
              d = Math.min(
                d,
                Math.hypot(x + 0.5 - left.x - (right.x - left.x) * t, h - y - 0.5 - left.y - (right.y - left.y) * t) -
                  left.r -
                  (right.r - left.r) * t
              );
            }
            if (Math.abs(d) > 2 && pixels[4 * (y * w + x)] > 128 !== d < 0) throw Error('Broken cast ' + [x, y, d]);
          }
      }
      // Grow a short run, spill the long one, then reuse its short
      // buffer. The lights and curved UVs travel through both changes.
      const path = Array.from({ length: 1140 }, (_, i) => ({
        x: i < 3 || (i > 800 && i < 830) ? -570 : 12 + (i % 45) * 6,
        y: 25 + Math.floor(i / 45) * 5,
        r: 1.65 + (i % 3) * 0.39,
      }));
      const run = (split: boolean) => {
        st.begin(out).target(castRT);
        st.clear('#000000');
        const stamp = (shadowPath: typeof path) =>
          st.sprite(panel, w / 2, h / 2, {
            screen: true,
            sx: -0.56,
            sy: 0.43,
            bend: 0.28,
            rot: -0.17,
            alpha: 0.31,
            tint: '#e1dfea',
            sources: [
              { x: 24, y: 80, color: '#f28a24', r: 134 },
              { x: 221, y: 72, color: '#246aff', r: 125 },
            ],
            shadowPath,
          });
        if (split) for (let i = 1; i < path.length; i++) stamp([path[i - 1], path[i]]);
        else stamp(path);
        st.end();
        renderer.readRenderTargetPixels(castRT, 0, 0, w, h, pixels);
        return pixels.slice();
      };
      const bulk = run(false),
        one = run(true);
      castRT.dispose();
      if (bulk.some((v, i) => v !== one[i]) || !bulk.some((v, i) => i % 4 === 0 && v > 20))
        throw Error('Cast changed between batches');
      // As the projected side of a glass cube vanishes, the back
      // stroke once doubled the brightness of the other edge.
      const cube = (angle: number) => {
        st.begin(out);
        st.clear('#17152a');
        N.drawCube(st, room, W / 2, H / 2, 546, angle, { power: 0.42 });
        st.end();
        renderer.readRenderTargetPixels(out, 0, 0, w, h, pixels);
        return pixels.slice();
      };
      for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const at = cube(angle);
        for (const side of [-1, 1]) {
          const near = cube(angle + side * 1e-6);
          if (near.some((v, i) => Math.abs(at[i] - v) > 12)) throw Error('Flash in the turn');
        }
      }
      st.begin(under);
      st.clear('#ff0000');
      st.end();
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4,
          pass = N.passBehind({ angle });
        for (const tin of [0, 0.25, 0.5, 0.75, 1]) {
          st.cam = N.cam(712, 447, 1.29, -0.29, 0.23);
          st.begin(out);
          st.clear('#0000ff');
          pass.draw(st, { tin, under: under.texture }, post);
          st.end();
          const p = pass.place(tin, post),
            nx = Math.cos(angle),
            ny = Math.sin(angle);
          renderer.readRenderTargetPixels(out, 0, 0, w, h, pixels);
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const d = nx * (((x + 0.5) * W) / w - p.x) + ny * (H - ((y + 0.5) * H) / h - p.y);
              if (tin > 0 && tin < 1 && Math.abs(d) > 3) continue;
              const channel = tin === 0 ? 0 : tin === 1 ? 2 : 1;
              if (pixels[4 * (y * w + x) + channel] < 239) throw Error('Uncovered wipe at ' + [tin, angle, x, y]);
            }
        }
      }
    } finally {
      st.dispose();
      under.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // A layer that stopped short of the frame used to show what was drawn there before. The gap takes the
  // sky's colour now, and the console names its side once for each scene. An empty bake is named too.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { W, H, makeRT, clearRT, SUBFRAME } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), R = N.rig('morning'), out = makeRT(), warn = console.warn, said = [];
    renderer.autoClear = false;
    const px = new Uint16Array(4), scale = out.width / W, stages = [];
    const at = (x, y) => {
      renderer.readRenderTargetPixels(out, Math.round(x * scale), out.height - 1 - Math.round(y * scale), 1, 1, px);
      return px.slice(0, 3).join();
    };
    const stage = (id, more = {}) => {
      const st = new N.Stage({ renderer, params: {}, W, H, id, export: true, ...more }, R);
      stages.push(st);
      return st;
    };
    // The card starts at the left edge of the picture and reaches down to `foot`.
    const frame = (st, foot, before, keep = false) => {
      clearRT(renderer, out, before);
      st.begin(out, undefined, keep);
      st.rect(1300, foot / 2, 2600, foot, '#224466');
      st.end();
      return at(700, 1040);
    };
    // (the answer comes a moment after the frame, so that no frame waits for it)
    const expect = async (n, ...words) => {
      for (let i = 0; i < 200 && said.length < n; i++) await new Promise((r) => setTimeout(r, 10));
      await new Promise((r) => setTimeout(r, 25));
      if (said.length !== n || words.some((w) => !said[n - 1].includes(w))) throw Error('Bare edge: ' + n + ' of ' + words + ', got ' + JSON.stringify(said));
    };
    console.warn = (...a) => said.push(a.join(' '));
    try {
      const short = stage('short'), a = frame(short, 1000, [1, 0, 0]), b = frame(short, 1000, [0, 0, 1]);
      if (a !== b || a === at(700, 500)) throw Error('A gap kept the frame before: ' + [a, b]);
      await expect(1, "'short'", 'bottom edge', '80 px deep on 100%');
      frame(stage('whole'), 1080, [1, 0, 0]);
      await expect(1);
      const red = frame(stage('kept'), 1000, [1, 0, 0], true), one = T.DataUtils.toHalfFloat(1);
      if (red !== [one, 0, 0].join()) throw Error('Lost a backdrop to keep: ' + red);
      await expect(1);
      const aside = stage('aside');
      aside.cam = N.cam(930, 540);
      frame(aside, 1100, [0, 0, 0]);
      await expect(2, "'aside'", 'left edge', '30 px deep on 100%', 'camera at 930, 540');
      frame(stage('live', { export: false }), 1000, [0, 0, 0]);
      await expect(3, "'live'", 'bottom edge');
      N.bake(40, 32, (c) => c.fillRect(-60, 0, 40, 32));
      await expect(4, '40 × 32', 'came out empty');
      N.bake(40, 32, (c) => c.fillRect(2, 2, 3, 3));
      await expect(4);
      // A frame of a render is many samples. One of them asks, and none waits for the answer.
      const asks = { readRenderTargetPixelsAsync: 0, readRenderTargetPixels: 0 }, many = stage('many');
      for (const k in asks) { const was = renderer[k]; renderer[k] = function (...a) { asks[k]++; return was.apply(this, a); }; }
      for (let i = 0; i < 24; i++) {
        SUBFRAME.k = i % 12;
        many.begin(out);
        many.rect(1300, 540, 2600, 1080, '#224466');
        many.end();
      }
      if (asks.readRenderTargetPixelsAsync !== 2 || asks.readRenderTargetPixels) throw Error('Looked for bare edges ' + JSON.stringify(asks) + ' times in two frames');
    } finally {
      SUBFRAME.k = -1;
      console.warn = warn;
      for (const st of stages) st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // Gas painted by the GPU: the same each time, round its path and nowhere else, cut out clean on the side of the light.
  // The renderer is left as it was, and the sheet goes with its stage.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { BUDGET } = await import('/src/nutlight/art.ts');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), out = makeRT(8, 8), texels = BUDGET.texels;
    const st = new N.Stage({ renderer, params: {}, W, H, id: 'gas' }, N.rig('space'));
    try {
      renderer.setRenderTarget(out);
      renderer.setClearColor(0x336699, .4);
      const path = N.Path.bezier({ x: -330, y: 0 }, { x: -110, y: -12 }, { x: 110, y: 12 }, { x: 330, y: 0 });
      const paint = (light, seed = 3) => {
        const art = st.nebula(800, 600, [{ path, width: 80, base: '#321FC0', lit: '#A63CD6', accent: '#FF9CC4', seed }], { res: .5, light });
        const rt = st.owned.at(-1), px = new Uint8Array(4 * rt.width * rt.height);
        if (art.tex !== rt.texture) throw Error('The sheet of a nebula belongs to nobody');
        renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, px);
        return { w: rt.width, h: rt.height, a: (x, y) => px[4 * (Math.round(y * rt.height) * rt.width + Math.round(x * rt.width)) + 3], px, art, rt };
      };
      const one = paint([0, -1]), two = paint([0, -1]), under = paint([0, 1]);
      if (renderer.getRenderTarget() !== out || renderer.getClearAlpha() !== .4 || renderer.getClearColor(new T.Color()).getHex() !== 0x336699) throw Error('A nebula left the renderer changed');
      if (one.px.some((v, i) => v !== two.px[i])) throw Error('A nebula came out in two ways');
      // A render gives up the memory of scenes it has passed. Back in this one, the gas is there again.
      two.rt.dispose();
      if (two.art.tex !== two.rt.texture) throw Error('A nebula came back on another sheet');
      two.px.fill(0);
      renderer.readRenderTargetPixels(two.rt, 0, 0, two.w, two.h, two.px);
      if (one.px.some((v, i) => v !== two.px[i])) throw Error('A nebula was not painted again');
      if (!(one.a(.5, .5) > 60) || one.a(.5, .02) || one.a(.5, .97) || one.a(.02, .1)) throw Error('Gas off its path: ' + [one.a(.5, .5), one.a(.5, .02), one.a(.5, .97), one.a(.02, .1)]);
      // The clean cuts met on the way down each column, into the gas and out of it.
      const cuts = (p) => {
        let into = 0, outOf = 0;
        for (let x = 0; x < p.w; x++) for (let y = 1; y < p.h; y++) {
          const d = p.px[4 * (y * p.w + x) + 3] - p.px[4 * ((y - 1) * p.w + x) + 3];
          if (d > 50) into++; else if (d < -50) outOf++;
        }
        return [into, outOf];
      };
      const lit = cuts(one), turned = cuts(under);
      if (!(lit[0] > 2 * lit[1] && turned[1] > 2 * turned[0])) throw Error('Gas is not cut out toward its light: ' + [lit, turned].join(' / '));
      let refused = false;
      try { st.nebula(100, 100, [{ path, width: 0, base: '#000', lit: '#000', accent: '#000' }]); } catch { refused = true; }
      if (!refused) throw Error('A nebula took a bank of no width');
      // A piece in depth and a panorama take the gas once and keep it. It comes back there too.
      const deep = new N.DepthStage({ renderer, params: {}, W, H, id: 'deep' }, N.rig('space')), seen = new T.WebGLRenderTarget(960, 540), size = 4 * 960 * 540;
      try {
        const bank = (seed) => deep.nebula(800, 600, [{ path, width: 80, base: '#321FC0', lit: '#A63CD6', accent: '#FF9CC4', seed }], { res: .5 });
        for (const [where, put] of [['set in depth', () => deep.place(bank(3), 4, [0, 0, 0], { facing: 'fixed' })], ['round a panorama', () => deep.panorama(bank(4), 80)]]) {
          const piece = put(), gas = deep.owned.filter((x) => x.isWebGLRenderTarget).at(-1);
          const look = () => {
            deep.begin(seen); deep.clear('#000000'); deep.view([.2, 0, 5], [0, 0, 0], 50); deep.show(); deep.end();
            const px = new Uint8Array(size);
            renderer.readRenderTargetPixels(seen, 0, 0, seen.width, seen.height, px);
            return px;
          };
          const before = look(), lit = before.filter((v, i) => i % 4 < 3 && v > 60).length;
          gas.dispose();
          const off = look().filter((v, i) => v !== before[i]).length;
          if (lit < 5e3 || off) throw Error(`A nebula ${where}: ${lit} lit, ${off} other than before`);
          piece.visible = false;
        }
      } finally {
        deep.dispose();
        seen.dispose();
      }
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
    if (BUDGET.texels !== texels) throw Error('A nebula outlived its stage');
  });
  // A planet's belts and its craters come in bit by bit. A hair more of either is a hair's change in the picture.
  const grown = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const renderer = new T.WebGLRenderer();
    renderer.autoClear = false;
    const { SCALE } = await import('/src/engine/gl.ts');
    const size = 400, mid = size / 2 / SCALE, out = new T.WebGLRenderTarget(size, size);
    const st = new N.Stage({ renderer, params: {}, W: 1920, H: 1080, id: 'belts' }, N.rig('space'));
    const shoot = (o) => {
      const px = new Uint8Array(4 * size * size);
      st.begin(out);
      st.clear('#000000');
      st.planet(mid, mid, .8 * mid, { day: '#ffdb55', day2: '#862740', light: [.2, -.2, 1], ...o });
      st.end();
      renderer.readRenderTargetPixels(out, 0, 0, size, size, px);
      return px;
    };
    const apart = (a, b) => a.reduce((most, v, i) => Math.max(most, Math.abs(v - b[i])), 0);
    try {
      return Object.fromEntries(['bands', 'craters'].map((name) => {
        let hair = 0, at = 0;
        for (let i = 0; i <= 50; i++) {
          const k = i / 50, d = apart(shoot({ [name]: k }), shoot({ [name]: k + 1e-4 }));
          if (d > hair) [hair, at] = [d, k];
        }
        return [name, { hair, at, whole: apart(shoot({}), shoot({ [name]: 1 })) }];
      }));
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  for (const [name, { hair, at, whole }] of Object.entries(grown)) assert.ok(hair <= 2 && whole > 40, name + ' come in at once: ' + hair + ' at ' + at + ' of ' + whole);
  // What nearly every picture is drawn with starts compiling as the page gets its first stage, while the scene paints its
  // art, and the papers of a world start together. So an ordinary first frame asks for no program of its own.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), gl = renderer.getContext(), link = gl.linkProgram, compile = renderer.compile, out = makeRT(64, 36);
    renderer.autoClear = false;
    let late = 0, early = false;
    gl.linkProgram = function (p) { if (!early) late++; return link.call(this, p); };
    renderer.compile = function (...a) { early = true; try { return compile.apply(this, a); } finally { early = false; } };
    const stage = (S, id, rig) => new S({ renderer, params: {}, W, H, id }, N.rig(rig));
    const st = stage(N.Stage, 'first', 'space'), world = stage(N.DepthStage, 'world', 'morning');
    try {
      if (renderer.info.memory.textures) throw Error('The drawing made for the brush was kept');
      const nut = new N.Squirrel({ fur: N.FUR.amber }, { height: 400 });
      const gas = st.nebula(800, 400, [{ path: N.Path.bezier({ x: -330, y: 0 }, { x: -110, y: -12 }, { x: 110, y: 12 }, { x: 330, y: 0 }), width: 80, base: '#321FC0', lit: '#A63CD6', accent: '#FF9CC4' }]);
      st.begin(out);
      st.sky();
      st.sprite(gas, 960, 300, { depth: 4 });
      st.planet(1300, 300, 200, { surface: { map: 'earth' } });
      st.planet(500, 300, 90, { craters: 1 });
      st.line([[200, 900], [1700, 900]], 6, '#FFFFFF');
      st.glow(960, 800, 200, '#FFB73A');
      nut.draw(st, 960, 940, N.POSE.stand, { view: 'front' });
      st.reflect(960, 940, 600, 80);
      st.end();
      if (late) throw Error(`The first frame waited for ${late} programs`);
      const card = (o) => N.bake(80, 120, (c) => { c.fillStyle = '#C87840'; c.fillRect(0, 0, 80, 120); }, o);
      world.place(card(), 1, [-1, 0, 0], {});
      world.place(card(), 1, [1, 0, -1], { soft: true, facing: true });
      world.place(card({ flex: { root: [0, 120], tip: [0, 0] } }), 1, [0, 0, -2], { soft: true });
      world.view([0, 2, 6], [0, 1, 0]);
      world.begin(out);
      world.show();
      world.end();
      if (late) throw Error(`The papers of a world compiled one after the other: ${late}`);
    } finally {
      st.dispose(); world.dispose(); out.dispose(); renderer.dispose();
    }
  });
  // A render rehearses before its first frame. The preview shows the picture first and rehearses in its idle moments,
  // sample after sample all the same, and what it finds comes up at that scene's next frame.
  await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    // (a copy of the module that has drawn nothing yet)
    const { Stage } = await import('/src/nutlight/stage.ts?alone');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), R = N.rig('morning'), out = makeRT(8, 8), log = console.error, said = [], stages = [], here = location.href;
    renderer.autoClear = false;
    const stage = (id, more = {}) => {
      const st = new Stage({ renderer, params: {}, W, H, id, ...more }, R);
      stages.push(st);
      return st;
    };
    const frame = (st) => { st.begin(out); st.end(); };
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const until = async (done) => { for (let i = 0; i < 400 && !done(); i++) await pause(10); return done(); };
    const message = (act) => { try { act(); return ''; } catch (e) { return e.message; } };
    const bad = (t) => t > .1 ? 'dropped it' : undefined, broken = [], note = (e) => broken.push(e.message);
    addEventListener('error', note);
    // (`slow`: each sample takes that many ms)
    const samples = (o, slow = 0) => {
      const at = [], n = N.rehearse(0, .5, (t) => { at.push(t); for (const end = performance.now() + slow; performance.now() < end;); }, o);
      return { at, n };
    };
    console.error = (...a) => said.push(a.map((x) => x?.message ?? x).join(' '));
    try {
      const sure = samples({ stage: stage('render', { export: true }) }), plain = samples({});
      if (sure.n !== 121 || sure.at.length !== 121 || plain.n !== 121) throw Error('A render left its rehearsal for later');
      const fault = 'Rehearsal at 0.10417 s: dropped it', full = message(() => N.rehearse(0, .5, bad, { stage: stages[0] }));
      if (full !== fault + ' (until 0.50000 s)') throw Error('A render did not stop at the fault: ' + full);
      // Each kind of fault is named once, with the time it lasts, however its numbers change.
      const both = message(() => N.rehearse(0, .5, (t) => [t > .1 && t < .2 && 'dropped it', t > .3 && 'sank ' + (9 * t).toFixed(1) + ' px'].filter(Boolean)));
      if (both !== fault + ' (until 0.19583 s)\n  and at 0.30417 s: sank 2.7 px (until 0.50000 s)') throw Error('Two faults came out as ' + both);
      // The page of render.ts --as-preview draws the preview's path, and is a render all the same.
      history.replaceState(null, '', '?export=1&preview=1');
      const offline = samples({ stage: stage('as preview') });
      history.replaceState(null, '', here);
      if (offline.n !== 121 || offline.at.length !== 121) throw Error('An offline preview left its rehearsal for later');

      const live = stage('live'), other = stage('other'), first = samples({ stage: live });
      N.rehearse(0, .5, bad, { stage: other });
      await pause(120);
      if (first.n || first.at.length) throw Error('The preview rehearsed before its picture');
      frame(live);
      if (first.at.length) throw Error('The preview rehearsed inside a frame');
      if (!await until(() => said.length)) throw Error('The preview lost a fault');
      if (first.at.join() !== sure.at.join()) throw Error('The preview rehearsed other samples: ' + first.at.length);
      if (said.length !== 1 || !said[0].includes('other') || !said[0].includes(fault)) throw Error('Fault reported as ' + JSON.stringify(said));
      frame(live);
      for (let i = 0; i < 2; i++) if (message(() => frame(other)) !== fault) throw Error('The scene drew on after its fault');

      // A scene that is replaced takes its rehearsal with it.
      const old = stage('old'), left = samples({ stage: old }, 2);
      if (!await until(() => left.at.length)) throw Error('The next rehearsal never started');
      old.dispose();
      const seen = left.at.length;
      await pause(120);
      if (left.at.length !== seen || seen > 60 || said.length !== 1) throw Error('A closed scene went on rehearsing: ' + [seen, left.at.length, said.length]);
      if (broken.length) throw Error('The page threw: ' + broken);

      // What is built from a measurement cannot wait for it.
      const actor = new N.Squirrel(N.CAST.amber), measure = new N.DrawingBounds();
      const wait = message(() => N.rehearse(0, 0, (_, check) => check(actor, N.POSE.stand, { measure }), { stage: stages[0] }));
      if (!/Measure .* without a stage/.test(wait)) throw Error('Measured for a stage: ' + wait);
      N.rehearse(0, 0, (_, check) => check(actor, N.POSE.stand, { measure }));
      measure.fit();
    } finally {
      console.error = log;
      removeEventListener('error', note);
      history.replaceState(null, '', here);
      for (const st of stages) st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  // A frame of a render is a dozen pictures or more, a quarter of a millisecond apart. What nobody can tell apart in them
  // is drawn once, and still a moment looks the same whichever way it was reached.
  const shared = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { curled } = await import('/src/nutlight/bend.ts');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), stand = N.POSE.stand;
    const out = makeRT(W, H, { pxScale: .5, type: T.UnsignedByteType }), deep = makeRT(W, H, { pxScale: .5 });
    renderer.autoClear = false;
    const st = new N.Stage({ renderer, params: {}, W, H, id: 'shared' }, N.rig('hub'));
    const [w, h] = [448, 384], px = new Uint8Array(4 * w * h), read = () => { renderer.readRenderTargetPixels(out, 246, 8, w, h, px); return px.slice(); };
    const wipe = CanvasRenderingContext2D.prototype.clearRect, seen = { curl: 0, tail: [], still: {}, ways: ['', 0], glow: [] };
    let paints = 0;
    CanvasRenderingContext2D.prototype.clearRect = function (...a) { paints++; return wipe.apply(this, a); };
    const painted = (fn) => { const n = paints; fn(); return paints - n; };
    const squirrel = (gear, more = {}) => new N.Squirrel({ ...N.CAST.amber, gear, ...more }, { height: 520 });
    const bare = squirrel({}), vest = squirrel({ vest: true, cap: true }), suit = squirrel({ suit: true });
    const show = (who, p, o) => { st.begin(out); st.clear('#8fa6c8'); who.draw(st, 960, 1000, p, { face: 1, ...o }); st.end(); };
    try {
      // The shader brings each spot of the paint to where the kit says it goes.
      const spin = { at: [-112, -320], across: [-52, -246], down: [-222, -22] };
      for (const spot of [[-112, -320], [-250, -300], [-200, -400], [-200, -200], [-150, -120], [-280, -260], [-60, -200]]) {
        const art = { ...N.bakeAt(402, 486, 346, 468, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(spot[0], spot[1], 4, 0, 7); c.fill(); }), curl: spin };
        for (const [turn, sx] of [[0, 1], [.34, 1], [-.34, 1], [.2, -1]]) {
          st.begin(out);
          st.clear('#000');
          st.sprite(art, 960, 900, { curl: turn, sx, rim: 0 });
          st.end();
          read();
          let n = 0, x = 0, y = 0;
          for (let i = 0; i < w * h; i++) { const v = px[4 * i + 1]; n += v; x += v * (i % w + .5); y += v * (Math.floor(i / w) + .5); }
          const [u, v] = curled(spin, spot, turn);
          seen.curl = Math.max(seen.curl, Math.hypot(2 * (246 + x / n) - 960 - sx * u, 2 * (540 - 8 - y / n) - 900 - v) || (n ? 0 : 99));
        }
      }
      // So a tail can curl as it likes and nothing is painted again, but for the shade it leaves on a back turned to us.
      for (const view of ['side', 'front', 'back', 'away']) {
        show(bare, { ...stand, tailTip: -.2 }, { view });
        const was = read(), again = painted(() => show(bare, { ...stand, tailTip: .25 }, { view })), now = read();
        seen.tail.push([view, again, was.filter((v, i) => Math.abs(v - now[i]) > 24).length]);
      }
      // A breath, a slow look round: a dozen samples share their drawings.
      for (const [name, who, at, o] of [
        ['front', bare, (t) => N.alive(stand, t, 3), { view: 'front' }], ['side', vest, (t) => N.alive(N.POSE.hold, t, 5), { view: 'side' }],
        ['suit', suit, (t) => N.alive({ ...stand, turn: 1 }, t, 7), { view: 'front' }],
      ]) {
        const n = [];
        for (let t = 2; t < 6; t += .4) { show(who, at(t), o); n.push(painted(() => { for (let i = 1; i < 12; i++) show(who, at(t + i / 3600), o); })); }
        seen.still[name] = n.sort((a, b) => a - b)[n.length >> 1];
      }
      // Come to a moment straight from another pose, or up to it in steps too small to see.
      const lamp = { x: 1200, y: 500, color: '#6CF5DC', r: 900 };
      for (const [name, who, at, o] of [
        ['turn', bare, (t) => N.turnTo(stand, t, 0), { view: 'front' }], ['turn in a vest', vest, (t) => N.turnTo(stand, t, 0), { view: 'front', sources: [lamp] }],
        ['walk', bare, (t) => N.walk(t), { view: 'side' }], ['breath', suit, (t) => N.alive(N.POSE.point, t, 3), { view: 'front', sources: [lamp] }],
        ['away', bare, (t) => N.alive({ ...stand, turn: .5 }, t, 3), { view: 'away', sources: [{ ...lamp, backlight: true }] }],
      ]) for (const t of [.31, .47, .6]) {
        // (a busy graphics card can paint an edge otherwise once. What the way there leaves behind comes back)
        let off = 2;
        for (let tries = 0; tries < 3 && off > 1; tries++) {
          show(who, N.POSE.cheer, o);
          show(who, at(t), o);
          const straight = read();
          for (let i = 40; i >= 0; i--) show(who, at(t - i / 20000), o);
          const slowly = read();
          off = straight.reduce((m, v, i) => Math.max(m, Math.abs(v - slowly[i])), 0);
        }
        if (off > seen.ways[1]) seen.ways = [name + ' ' + t, off];
      }
      // Lights along a road are one glow: they light what lies behind them, not each other, in two draw calls.
      const fine = new Uint16Array(4 * w * h);
      const row = (back, together) => {
        st.begin(deep);
        st.rect(960, 540, 1920, 1080, '#28406a');
        st.flush();
        renderer.info.autoReset = false;
        renderer.info.reset();
        const lights = () => {
          for (let i = 0; i < 30; i++) { const k = back ? 29 - i : i; st.glow(660 + 20 * k, 700, 90, k % 2 ? '#ffb45c' : '#5cc8ff', { gain: .5, lands: .8 }); }
        };
        if (together) st.withOneGlow(lights); else lights();
        st.flush();
        const calls = renderer.info.render.calls;
        renderer.info.autoReset = true;
        st.end();
        renderer.readRenderTargetPixels(deep, 246, 8, w, h, fine);
        return { calls, px: Array.from(fine, (v) => 255 * T.DataUtils.fromHalfFloat(v)) };
      };
      const one = row(false, true), other = row(true, true), apart = row(false, false);
      seen.glow = [one.calls, apart.calls, one.px.reduce((m, v, i) => Math.max(m, Math.abs(v - other.px[i])), 0)];
      return seen;
    } finally {
      CanvasRenderingContext2D.prototype.clearRect = wipe;
      st.dispose();
      out.dispose();
      deep.dispose();
      renderer.dispose();
    }
  });
  console.log({ shared });
  assert.ok(shared.curl < .5, 'the shader turns a curl elsewhere than the kit says: ' + shared.curl);
  for (const [view, again, moved] of shared.tail) assert.ok(again <= (view === 'away' ? 1 : 0) && moved > 300, 'a tail that curls is painted again, or stays: ' + [view, again, moved]);
  for (const [name, n] of Object.entries(shared.still)) assert.ok(n <= 12, 'eleven more samples of ' + name + ' painted ' + n + ' drawings again');
  assert.ok(shared.ways[1] <= 1, 'a moment looks different by the way it was reached: ' + shared.ways);
  assert.ok(shared.glow[0] <= 3 && shared.glow[1] > 20 && shared.glow[2] < 3, 'lights drawn as one glow: calls together, calls apart, difference by order: ' + shared.glow);
  // From three quarters he goes on round into profile in one piece. The pictures at both ends are drawn in other ways, so
  // look at the joins, at every step between them, for anything seen through anything else, and at where the guides lie.
  const round = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), out = makeRT(W, H, { pxScale: .5, type: T.UnsignedByteType }), stand = N.POSE.stand;
    renderer.autoClear = false;
    const st = new N.Stage({ renderer, params: {}, W, H, id: 'round' }, N.rig('hub'));
    const [w, h] = [448, 384], px = new Uint8Array(4 * w * h), wide = w >> 4;
    const shot = (who, p, o = {}) => {
      st.begin(out);
      st.clear(o.clear ?? '#8fa6c8');
      who.draw(st, 960, 1000, p, { view: 'front', face: 1, ...o });
      st.end();
      renderer.readRenderTargetPixels(out, 246, 8, w, h, px);
      return px.slice();
    };
    // How much every patch of the picture changes, 1 from black to white. A part that comes or goes in a single step
    // changes its own patch far more than the steps on either side change that patch or the ones round it.
    const change = (a, b) => {
      const t = new Float32Array(wide * (h >> 4));
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4)
        t[(y >> 4) * wide + (x >> 4)] += (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 195840;
      return t;
    };
    const near = (t, i) => { let v = 0; for (let y = -wide; y <= wide; y += wide) for (let x = -1; x <= 1; x++) v = Math.max(v, t[i + x + y] ?? 0); return v; };
    const squirrel = (gear, more = {}) => new N.Squirrel({ ...N.CAST.amber, gear, ...more }, { height: 520 });
    const bare = squirrel({}), coat = squirrel({ vest: true, cap: true, backpack: true }), suit = squirrel({ suit: true, backpack: true });
    const seat = (who) => who.onSeat({ ...N.POSE.sit }), folded = { ...stand, foldArms: 1 };
    const load = (wide, high) => N.bakeAt(wide, high, wide / 2, high / 2, (c) => { c.fillStyle = '#f4ead2'; c.fillRect(-wide / 2, -high / 2, wide, high); c.fillStyle = '#7a4a22'; c.fillRect(10 - wide / 2, 12 - high / 2, wide - 20, 12); });
    const page = load(110, 140), book = load(190, 130), sheet = load(250, 126);
    const carried = (who, p, art, o) => { const k = N.carry(who, [960, 1000], p, art, { face: 1, ...o }); return shot(who, k.pose, k.opts); };
    const seen = { step: ['', 0], swept: ['', 0], joins: ['', 0], through: ['', 0], ends: 0, guide: ['', 0], vest: ['', 0], bare: ['', 0] };
    const most = (key, name, v) => { if (v > seen[key][1]) seen[key] = [name, v]; };
    try {
      for (const [name, who, pose, face = 1, art] of [
        ['bare stand', bare, stand], ['bare startled', bare, N.POSE.startled], ['bare walk', bare, N.walk(.3)], ['bare folded', bare, folded, -1],
        ['coat stand', coat, stand, -1], ['coat walk', coat, N.walk(.6), -1], ['coat sit', coat, seat(coat)], ['suit stand', suit, stand], ['suit walk', suit, N.walk(.3), -1],
        ['bare page', bare, stand, 1, page], ['coat book', coat, stand, -1, book], ['suit sheet', suit, stand, 1, sheet],
      ]) {
        const steps = [], at = (turn) => art ? carried(who, { ...pose, turn }, art, { view: 'front', face }) : shot(who, { ...pose, turn }, { face });
        let last = at(.9);
        for (let i = 1; i <= 44; i++) {
          const now = at(Math.min(2, .9 + i * .025));
          steps.push(change(now, last));
          last = now;
        }
        for (let i = 1; i < 43; i++) steps[i].forEach((d, k) => most('step', name + ' ' + (.9 + i * .025).toFixed(3), d - Math.max(near(steps[i - 1], k), near(steps[i + 1], k))));
        for (const [a, b] of [[1, 1.0002], [1.9998, 2]]) most('joins', name + ' ' + b, Math.max(...change(at(a), at(b))));
      }
      // (the far arm's drawing in front of his chest ends between these: what is left of it has faded by then)
      for (const [name, pose] of [['cheer', N.POSE.cheer], ['walk', N.walk(.1)], ['lookUp', N.POSE.lookUp]]) {
        const all = Array.from({ length: 16 }, (_, i) => shot(bare, { ...pose, turn: 1.66 + i * .004 })), steps = all.slice(1).map((p, i) => change(p, all[i]));
        for (let i = 1; i < steps.length - 1; i++) steps[i].forEach((d, k) => most('swept', name + ' ' + (1.66 + i * .004).toFixed(3), d - Math.max(near(steps[i - 1], k), near(steps[i + 1], k))));
      }
      seen.ends = Math.max(...change(shot(coat, { ...stand, turn: 2 }), shot(coat, { ...stand, turn: 0 }, { view: 'side' })));
      seen.load = Math.max(...[[bare, page, 1], [coat, book, -1], [suit, sheet, 1]].map(([who, art, face]) =>
          Math.max(...change(carried(who, { ...stand, turn: 2 }, art, { view: 'front', face }), carried(who, { ...stand, turn: 0 }, art, { view: 'side', face })))));

      // Black fur, white cream and no light: whatever is drawn in part comes out grey, on his own body or on a white wall.
      const pale = ['cream', 'creamShade', 'muzzle', 'sclera', 'scleraShade', 'glint'];
      const fur = Object.fromEntries(Object.keys(N.FUR.amber).map((k) => [k, pale.includes(k) ? '#ffffff' : '#000000'])), ink = squirrel({}, { fur, darkTip: false });
      const mug = N.bakeAt(60, 60, 30, 30, (c) => { c.fillStyle = '#000'; c.fillRect(-14, -26, 28, 34); });
      const plain = { light: false, rim: 0, clip: { x: 960, y: 700, r: 5000 } };
      const patches = (is) => { let n = 0; for (let i = 2 * w; i < w * h - 2 * w; i++) if (is(i) && is(i - 2) && is(i + 2) && is(i - 2 * w) && is(i + 2 * w)) n++; return n; };
      const grey = (p, clear, o) => { const g = shot(ink, p, { clear, ...plain, ...o }); return patches((i) => g[4 * i + 1] > 12 && g[4 * i + 1] < 153); };
      for (const [name, p, o] of [['stand', stand], ['startled', N.POSE.startled], ['cheer', N.POSE.cheer], ['point', N.POSE.point], ['walk', N.walk(.3)], ['mug', N.POSE.hold, { hold: mug }]]) {
        for (const clear of ['#000000', '#ffffff']) {
          const all = Array.from({ length: 11 }, (_, i) => grey({ ...p, turn: 1 + i / 10 }, clear, o)), least = Math.max(all[0], all[10]);
          all.forEach((n, i) => most('through', [name, 1 + i / 10, clear].join(' '), n - least));
        }
      }

      // A vest is one garment from every side. Its picture is the same on black fur as on white, or the fur shows through
      // it, and it goes on round to the edge of his back.
      const [night, snow] = ['#000000', '#ffffff'].map((c) => squirrel({ vest: true }, { fur: Object.fromEntries(Object.keys(fur).map((k) => [k, c])), darkTip: false }));
      for (const [name, pose] of [['stand', stand], ['cheer', N.POSE.cheer], ['point', N.POSE.point]]) for (let i = 0; i <= 10; i++) {
        const p = { ...pose, turn: 1 + i / 10 }, [a, b] = [night, snow].map((who) => shot(who, p, { clear: '#000000', rim: 0 }));
        most('vest', name + ' ' + p.turn, patches((j) => a[4 * j] > 10 && Math.abs(a[4 * j + 2] - b[4 * j + 2]) > 8));
        const line = night.bounds(0, 0, p, { view: 'front', face: 1 }).find((q) => q.name === 'body').outline;
        for (let y = -174; y < -142; y += 8) {
          let x = 0, edge = 0;
          while (x < w && a[4 * (((64 - y) / 2) * w + x)] < 84) x++;
          line.forEach(([u, v], j) => { const [k, l] = line[(j + 1) % line.length]; if ((v - y) * (l - y) < 0) edge = Math.min(edge, u + (k - u) * (y - v) / (l - v)); });
          most('bare', [name, p.turn, y].join(' '), Math.abs(2 * x - 468 - edge));
        }
      }

      // The legs, the feet and the belly on the side he turns to, from the knee down.
      const board = new N.Cutout(1, { size: [900, 700], origin: [450, 640], res: .5 });
      try {
        for (const [name, who, pose] of [['bare', bare, stand], ['bare walk', bare, N.walk(.3)], ['suit', suit, stand], ['coat', coat, N.walk(.6)]]) for (const face of [-1, 1]) for (let i = 0; i <= 8; i++) {
          const p = { ...pose, turn: 1 + i / 8 }, o = { view: 'front', face, scale: 1 }, low = -78;
          st.begin(out);
          board.draw(st, who, p, o);
          let edge = -Infinity, guide = -Infinity;
          board.inspect(renderer, face > 0 ? [0, low] : [-300, low], face > 0 ? [300, 12] : [0, 12], (x) => { edge = Math.max(edge, face * x); }, .5);
          for (const { name: part, a, b = a, r, endRadius = r, outline } of who.bounds(0, 0, p, o)) {
            if (/arm|hand|finger|paw/i.test(part)) continue;
            if (outline) outline.forEach(([x, y], j) => {
              const [u, v] = outline[(j + 1) % outline.length], t = (low - y) / (v - y);
              if (y >= low) guide = Math.max(guide, face * x);
              else if (t > 0 && t < 1) guide = Math.max(guide, face * (x + (u - x) * t));
            });
            else for (const [[x, y], q] of [[a, r], [b, endRadius]]) if (y + q >= low) guide = Math.max(guide, face * x + (y >= low ? q : Math.sqrt(q * q - (low - y) ** 2)));
          }
          most('guide', [name, face, p.turn].join(' '), Math.abs(edge - guide));
        }
      } finally { board.dispose?.(); }
      return seen;
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  console.log({ round });
  assert.ok(round.step[1] < .1, 'the turn into profile jumps: ' + round.step);
  assert.ok(round.swept[1] < .004, 'the far arm is gone in a single step: ' + round.swept);
  assert.ok(round.joins[1] < .04, 'the turn into profile starts or ends with a jump: ' + round.joins);
  assert.equal(round.ends, 0, 'a front view turned into profile is not the side view');
  assert.ok(round.load < .03, 'what he carries into profile is not where the side view carries it: ' + round.load);
  assert.ok(round.through[1] < 60, 'something shows through on the way into profile: ' + round.through);
  assert.ok(round.guide[1] < 2.5, 'the guides lose the legs on the way into profile: ' + round.guide);
  assert.ok(round.vest[1] < 40, 'the fur shows through a vest on the way into profile: ' + round.vest);
  assert.ok(round.bare[1] < 8, 'a vest leaves his back bare on the way into profile: ' + round.bare);
  // Behind what has to read a gallery's wall keeps to the blue: no lit room there, and nobody passing.
  const wall = await page.evaluate(async () => {
    const T = await import('/@id/three');
    const N = await import('/src/nutlight/index.ts');
    const { W, H, makeRT } = await import('/src/engine/gl.ts');
    const renderer = new T.WebGLRenderer(), R = N.rig('hub');
    renderer.autoClear = false;
    const st = new N.Stage({ renderer, params: {}, W, H, id: 'wall' }, R), out = makeRT(W, H, { pxScale: .25 });
    const w = 122, h = 95, px = new Uint16Array(4 * w * h), seen = { kept: [0, 0], any: [0, 0] };
    try {
      // A place on it can be asked for again once it stands.
      const marks = [], hall = new N.Gallery(R, { bay: (_, row, column, seed, point) => { marks.push([column, row, point(40, 200), point(150)]); } });
      for (const [column, row, a, b] of marks) if ([...hall.at(column, row, 40, 200), ...hall.at(column, row)].some((v, i) => Math.abs(v - [...a, ...b][i]) > 1e-6)) throw Error('a place moved on the wall: ' + [column, row]);
      if (marks.length < 12) throw Error('no bays to ask for');
      let lost = '';
      try { hall.at(40, 0); } catch (e) { lost = e.message; }
      if (!lost.includes('no bay in column 40')) throw Error('a bay that is not there: ' + lost);
      for (const [wall, seed] of [['racks', 1], ['racks', 6], ['offices', 4], ['offices', 8], ['shelves', 3], ['shelves', 12]]) {
        for (const name of ['kept', 'any']) {
          const g = new N.Gallery(R, { wall, seed, pitch: 470, cx: 968, folk: 4, clear: name === 'kept' ? [[760, 1250]] : [] });
          const look = (t) => {
            st.cam = N.cam();
            st.begin(out);
            g.draw(st, t, { depth: 1 });
            st.end();
            renderer.readRenderTargetPixels(out, 190, out.height - 140, w, h, px);
            return Float32Array.from(px, T.DataUtils.fromHalfFloat);
          };
          const count = (test) => Array.from({ length: w * h }, (_, i) => 4 * i).filter(test).length;
          const first = look(0), warm = count((i) => first[i] > .12 && first[i] > 1.1 * first[i + 2]) / (w * h);
          let passing = 0;
          for (let t = 1; t < 40; t += 1.5) {
            const now = look(t);
            passing = Math.max(passing, count((i) => Math.abs(now[i] - first[i]) > .06));
          }
          seen[name] = [Math.max(seen[name][0], warm), Math.max(seen[name][1], passing)];
        }
      }
      return seen;
    } finally {
      st.dispose();
      out.dispose();
      renderer.dispose();
    }
  });
  console.log({ wall });
  assert.ok(wall.any[0] > .4 && wall.any[1] > 300, 'nothing to keep out of a stretch of wall: ' + wall.any);
  assert.ok(wall.kept[0] < .12, 'a lit room stands where a wall was to stay clear: ' + wall.kept);
  assert.ok(wall.kept[1] < 90, 'someone passes where a wall was to stay clear: ' + wall.kept);
  // A single sample can tip a palette vote and recolour a whole layer.
  // Draw at the same grid size in a preview and an export context.
  const grid = () =>
    page.evaluate(async () => {
      const T = await import('/@id/three');
      const N = await import('/src/nutlight/index.ts');
      const { W, H, SCALE } = await import('/src/engine/gl.ts');
      const renderer = new T.WebGLRenderer();
      renderer.autoClear = false;
      const ctx = { renderer, params: {}, W, H, id: 'grid' };
      const R = N.rig('golden');
      const st = new N.Stage(ctx, R);
      const p = new N.PixelStage(ctx, st);
      const actor = new N.Squirrel(N.CAST.coral, { height: 491 });
      const out = new T.WebGLRenderTarget(p.gw, p.gh);
      const full = new N.Stage({ ...ctx, id: 'normal' }, R);
      try {
        // Lift travels every frame. Gaze travels with a held drawing
        // measured from takeoff, even when it falls between whole seconds.
        const a = p.hop(N.POSE.stand, 1.375, 1.2, 146, .6);
        const b = p.hop(N.POSE.stand, 1.4, 1.2, 146, .6);
        const mid = 5 / 24, u = mid / .6;
        if (a.lift === b.lift || a.drawTime !== b.drawTime || a.drawLift !== b.drawLift ||
            Math.abs(a.drawTime - 1.2 - mid) > 1e-6 || Math.abs(a.drawLift - 584*u*(1-u)) > 1e-6)
          throw Error('gaze changed inside a held hop or used the ground position');
        const hd = new N.PixelStage(ctx, full, { hd: true });
        const live = hd.hop(N.POSE.stand, 1.375, 1.2, 146, .6);
        hd.dispose();
        if (live.drawTime !== 1.375 || live.drawLift || live.lift)
          throw Error('HD pose already carries the lift');
        const width = () => N.bake(40, 40, () => {}).tex.image.width;
        if (width() !== 52 * SCALE) throw Error('grid leaked into a full-size scene');
        const draw = () => actor.draw(st, 844, 808, N.POSE.point, { view: 'front', scale: 1.15 });
        const palette = p.extract(draw, 15);
        p.begin(out);
        if (st.out.width !== W || st.out.height !== H || width() !== 52) throw Error('grid scaled twice');
        p.layer({ kind: 'sprites', palette }, draw);
        p.layer({ kind: 'raw' }, () => {
          st.poly([[1123, 218], [1350, 245], [1235, 560]], '#ff7e10');
          st.line([[1122, 812], [1288, 329], [1360, 819]], 16.3, '#ffa544');
          st.disc(1337, 413, 33, '#9d2854');
        });
        p.end();
        const bytes = new Uint8Array(p.gw * p.gh * 4);
        renderer.readRenderTargetPixels(out, 0, 0, p.gw, p.gh, bytes);
        if (palette.hex.length < 8 || new Set(bytes).size < 8) throw Error('empty palette or grid');
        const hash = bytes.reduce((a, b) => Math.imul(a ^ b, 16777619), 2166136261);

        // A closed smile can vanish between cells. Count dark columns
        // around the mouth at every alignment on the cast sheet grid.
        const small = new N.Squirrel(N.CAST.amber, { res: .9 });
        const opts = { view: 'front', scale: .62, light: { contact: 0, rim: 0 } };
        const front = N.POSE.stand;
        const pal = p.extract(() => small.draw(st, 960, 870, front, { ...opts, scale: 1 }), 15);
        let shortest = 10;
        for (let y = 870; y < 870 + p.px; y++) for (let x = 960; x < 960 + p.px; x++) {
          const [cx, cy] = small.joints(x, y, front, opts).mouth;
          p.begin(out);
          p.layer({ kind: 'sprites', palette: pal, bias: -.25 }, () => small.draw(st, x, y, front, opts));
          p.end();
          renderer.readRenderTargetPixels(out, 0, 0, p.gw, p.gh, bytes);
          let streak = 0, best = 0;
          for (let u = Math.ceil((cx - 19) / p.px - .5); u < (cx + 19) / p.px - .5; u++) {
            let dark = false;
            for (let v = Math.ceil((cy - 8) / p.px - .5); v < (cy + 10) / p.px - .5; v++) {
              const j = ((p.gh - 1 - v) * p.gw + u) * 4;
              if (bytes[j] < 117 && bytes[j + 1] < 38 && bytes[j + 2] < 32) dark = true;
            }
            streak = dark ? streak + 1 : 0;
            best = Math.max(streak, best);
          }
          shortest = Math.min(shortest, best);
        }
        if (shortest < 5) throw Error('lost the smile between pixel cells');
        return { colors: palette.hex, hash };
      } finally {
        full.dispose();
        st.dispose();
        p.dispose();
        out.dispose();
        renderer.dispose();
      }
    });
  const big = await grid();
  url.searchParams.set('scale', '1');
  await page.route(url.href, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url.href);
  assert.deepEqual(await grid(), big, '16-bit preview and export differ before the final enlargement');
} finally {
  await browser?.close();
  await vite.close();
}
