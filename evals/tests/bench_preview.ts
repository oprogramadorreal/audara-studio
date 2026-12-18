// bun evals/tests/bench_preview.ts <initialized project> <video> <from> <to> [ids] [runs] [--around=<frame>]
// Warm, wall-clock playback in the unmodified browser player. No export,
// readback or forced sync. The renderer's own "perf" times those separately.
import path from 'node:path';
const args = Bun.argv.slice(2);
const probes = args.filter((arg) => arg.startsWith('--around='));
const [folder, video, a, b, only, count = '2'] = args.filter((arg) => !arg.startsWith('--around='));
const around = probes.length ? Number(probes[0]!.slice('--around='.length)) : null;
const from = Number(a),
  to = Number(b),
  runs = Number(count);
if (!folder || !video || !(from >= 0 && to > from && Number.isFinite(to)) || !Number.isInteger(runs) || runs < 1)
  throw Error(
    'Give a code-video project, video, from and to in seconds, optionally comma-separated entry IDs and run count'
  );
const project = path.resolve(folder);
const { fps } = await Bun.file(path.join(project, 'videos', video, 'video.json')).json();
if (
  around !== null &&
  (probes.length !== 1 || !/^--around=\d+$/.test(probes[0]!) || !Number.isSafeInteger(around) ||
    around < Math.round(from * fps) || around >= Math.ceil(to * fps - 1e-6))
) {
  throw Error('Use one --around=<frame> within the playback interval (zero-based, from the start of the video)');
}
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
  browser = await chromium.launch({
    ...opts,
    headless: true,
    args: [
      '--force_high_performance_gpu',
      '--enable-gpu-rasterization',
      '--ignore-gpu-blocklist',
      '--enable-precise-memory-info',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', (m: any) => {
    if (['warning', 'error'].includes(m.type())) console.error(m.text());
  });
  page.on('pageerror', (e: Error) => console.error(e.message));
  const url = new URL(vite.resolvedUrls.local[0]);
  url.searchParams.set('v', video);
  url.searchParams.set('t', String(from));
  if (only) url.searchParams.set('only', only);
  const boot = performance.now();
  await page.goto(url.href);
  await page.waitForFunction(() => (window as any).__audara?.preview, null, { timeout: 120000 });
  console.log(
    JSON.stringify({
      video,
      from,
      to,
      only,
      fps,
      chrome: browser.version(),
      startupMs: Math.round(performance.now() - boot),
    })
  );
  for (let run = 0; run < runs; run++) {
    const report = await page.evaluate(
      async ({ from, to, fps, around }: { from: number; to: number; fps: number; around: number | null }) => {
        const { engine, track } = (window as any).__audara;
        if (engine.errors.length) throw Error(engine.errors.join('\n'));
        if (to > engine.duration + 1e-6) throw Error('End after the last frame');
        const r = engine.renderer,
          gl: WebGL2RenderingContext = r.getContext(),
          info = r.info;
        const gpu = gl.getExtension('EXT_disjoint_timer_query_webgl2');
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        const mem = () => Math.round(((performance as any).memory?.usedJSHeapSize || 0) / 10485.76) / 100;
        const raf = () => new Promise<number>((done) => requestAnimationFrame(done));
        track.pause();
        track.seek(from);
        for (let i = 0; i < 15; i++) await raf();
        const heap = mem();
        const cpu: number[] = [],
          times: number[] = [],
          stamps: number[] = [],
          calls: number[] = [],
          triangles: number[] = [],
          queries: WebGLQuery[] = [];
        // Time every submitted frame near the cue. Keep the indices
        // of the queries so an unavailable timer cannot shift the rest.
        const radius = Math.ceil(fps / 4);
        const near = (frame: number) => around !== null && Math.abs(frame - around) <= radius;
        const queryAt: number[] = [],
          perFrame: number[] = [];
        const tasks: PerformanceEntry[] = [];
        const observer = around !== null && PerformanceObserver.supportedEntryTypes.includes('longtask')
          ? new PerformanceObserver((list) => tasks.push(...list.getEntries()))
          : null;
        observer?.observe({ type: 'longtask' });
        const render = engine.render,
          reset = info.autoReset;
        info.autoReset = false;
        const start = performance.now();
        engine.render = function (t: number, ...args: unknown[]) {
          if (!track.playing || t >= to) return render.call(this, t, ...args);
          // At the video's end the player can hold D - .001. The
          // nearest timestamp rounds past the last addressable frame.
          const frame = Math.min(Math.round(t * fps), Math.ceil(engine.duration * fps - 1e-6) - 1);
          const q = gpu && (!((times.length + 1) % 5) || near(frame)) ? gl.createQuery() : null;
          if (q) gl.beginQuery(gpu.TIME_ELAPSED_EXT, q);
          info.reset();
          const a = performance.now();
          const result = render.call(this, t, ...args);
          cpu.push(performance.now() - a);
          times.push(a);
          stamps.push(frame);
          calls.push(info.render.calls);
          triangles.push(info.render.triangles);
          if (q) {
            gl.endQuery(gpu.TIME_ELAPSED_EXT);
            if (around !== null) queryAt.push(times.length - 1);
            queries.push(q);
          }
          return result;
        };
        track.play();
        while (track.playing && track.now() < to) {
          await raf();
          if (performance.now() - start > 1000 * (to - from) + 30000) throw Error('Playback stalled');
        }
        track.pause();
        const seconds = (performance.now() - start) * 0.001;
        engine.render = render;
        info.autoReset = reset;
        if (gl.isContextLost() || !times.length || engine.errors.length)
          throw Error(engine.errors.join('\n') || 'No output or lost GL context');
        for (let i = 0; i < 4; i++) await raf();
        observer?.disconnect();
        const elapsed: number[] = [];
        for (const [index, q] of queries.entries()) {
          if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
            const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
            elapsed.push(ms);
            if (around !== null) perFrame[queryAt[index]!] = ms;
          }
          gl.deleteQuery(q);
        }
        if (gpu && gl.getParameter(gpu.GPU_DISJOINT_EXT)) elapsed.length = 0;
        const round = (x: number) => Math.round(x * 100) / 100;
        const stats = (xs: number[]) => {
          if (!xs.length) return null;
          const v = xs.slice().sort((a, b) => a - b);
          return {
            n: v.length,
            mean: round(v.reduce((a, b) => a + b, 0) / v.length),
            median: round(v[Math.floor(v.length / 2)]!),
            p95: round(v[Math.ceil(v.length * 0.95) - 1]!),
            max: round(v[v.length - 1]!),
          };
        };
        const intervals = times.slice(1).map((x, i) => x - times[i]!);
        // The seek frame is already on screen at play(). A refresh
        // after half a frame can start on its neighbour. Distinguish
        // a partial first or last interval from a gap during the run.
        const startFrame = Math.round(from * fps), endFrame = Math.ceil(to * fps - 1e-6);
        const seen = new Set(stamps);
        const first = stamps[0]!, last = stamps[stamps.length - 1]!;
        const timeline = {
          first, last,
          before: Math.max(0, first - startFrame),
          after: Math.max(0, endFrame - 1 - last),
          skipped: last - first + 1 - seen.size,
          repeated: stamps.length - seen.size,
        };
        const longFrames = intervals.flatMap((ms, i) =>
          ms > 33.5 ? [{ frame: stamps[i], gapMs: round(ms), submitMs: round(cpu[i]!) }] : []
        );
        return {
          size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          seconds: round(seconds),
          fps: round(times.length / seconds),
          unique: seen.size,
          timeline,
          frames: times.length,
          tickMs: stats(intervals),
          gapsOver33ms: longFrames.length,
          ...(around === null ? {} : {
            focus: {
              around,
              radius,
              frames: stamps.flatMap((frame, i) => near(frame) || (intervals[i] ?? 0) > 33.5 ? [{
                frame, startMs: round(times[i]! - start),
                gapMs: i < intervals.length ? round(intervals[i]!) : null,
                submitMs: round(cpu[i]!),
                gpuMs: elapsed.length && perFrame[i] != null ? round(perFrame[i]!) : null,
                calls: calls[i], triangles: triangles[i],
              }] : []),
              longTasks: observer ? tasks.map((task) => ({
                startMs: round(task.startTime - start), durationMs: round(task.duration),
              })) : null,
            },
          }),
          worstGaps: longFrames.sort((a, b) => b.gapMs - a.gapMs).slice(0, 5),
          submitMs: stats(cpu),
          gpuMs: stats(elapsed),
          calls: stats(calls),
          triangles: stats(triangles),
          memory: info.memory,
          heapMiB: [heap, mem()],
        };
      },
      { from, to, fps, around }
    );
    console.log(JSON.stringify({ run: run + 1, ...report }));
  }
} finally {
  await browser?.close();
  await vite.close();
}
