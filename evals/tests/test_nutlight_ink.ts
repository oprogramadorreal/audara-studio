// bun evals/tests/test_nutlight_ink.ts <initialized project with src/nutlight>
// Fold a real sleeve through both directions. Compare the pixels when
// a scene draws all of it at once and on opposite sides of an object.
import path from 'node:path';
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
  await page.route(url.href, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(url.href);
  const scores = await page.evaluate(async () => {
    const { paintLimb, limbKnots, FUR } = await import('/src/nutlight/index.ts');
    const c = document.createElement('canvas');
    const size = 366,
      half = 183,
      x = 1456,
      y = -1032;
    c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true })!;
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
        for (const p of limbKnots(a, b, end, ...radii))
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
  for (const s of scores) {
    console.log(s);
    assert.equal(s.dim, 0, 'hole inside the sleeve');
    assert.ok(s.covered > 1e6 && s.meanColor < 0.25 && s.meanAlpha < 1.5, 'split sleeve changes the drawing');
  }
} finally {
  await browser?.close();
  await vite.close();
}
