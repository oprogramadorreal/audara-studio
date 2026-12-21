#!/usr/bin/env bun
// Offline tests of youtube-package's scripts/youtube.ts: check's rules (chapters, title, tags, hashtags,
// Markdown, images that don't decode or aren't 16:9; a language's subtitles and dub from its one folder, the video's
// own subtitles, an older project's package as it is) and shoot's diagnostics (a font that doesn't load, a
// character a font lacks, a missing image, the exit codes), and niche's numbers against a local stand-in for the
// Data API. No network, no paid call; shoot and check start a local Chrome. Run: bun evals/tests/test_youtube.ts
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, copyFileSync, existsSync, linkSync, lstatSync, symlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const SCRIPT = path.join(REPO, 'skills', 'youtube-package', 'scripts', 'youtube.ts');
const FONT = path.join(REPO, 'skills', 'code-video', 'assets', 'template-webgl', 'public', 'fonts', 'Archivo-w620-900.ttf');
const root = mkdtempSync(path.join(os.tmpdir(), 'audara-yt-test-'));
let passed = 0, failed = 0;

function run(args: string[]): { code: number; out: string } {
  const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
}
function expect(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`ok    ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`); }
}
/** A package folder with the given files; images are made by Chrome through shoot, so no encoder is needed here. */
function pkg(name: string, files: Record<string, string>): string {
  const dir = path.join(root, name);
  mkdirSync(dir, { recursive: true });
  for (const [f, body] of Object.entries(files)) writeFileSync(path.join(dir, f), body);
  return dir;
}

try {
  // shoot: a good page, then one with a missing font, a missing image and a character the font lacks
  mkdirSync(path.join(root, 'fonts'));
  copyFileSync(FONT, path.join(root, 'fonts', 'Archivo-w620-900.ttf'));
  const style = `@font-face{font-family:'A';src:url('/fonts/Archivo-w620-900.ttf')}
    @font-face{font-family:'Gone';src:url('/fonts/missing.ttf')}
    body{margin:0;width:1280px;height:720px;background:#202830}`;
  pkg('pages', {
    'good.html': `<!doctype html><meta charset="utf-8"><style>${style} h1{font:900 120px A;color:#f6f1eb;margin:60px}</style><h1>VOCÊ TEM CONSCIÊNCIA?</h1>`,
    'bad.html': `<!doctype html><meta charset="utf-8"><style>${style} .a{font:900 120px Gone;color:#fff} .b{font:900 60px A;color:#fff} .c{position:absolute;right:16px;bottom:12px;font:700 40px A;color:#fff}</style><div class="a">X</div><div class="b">Ç ✓ 日</div><div class="c">canto</div><img src="/nope.png">`,
    'wide.html': `<!doctype html><meta charset="utf-8"><style>body{margin:0;width:1000px;height:1000px;background:#345}</style><p>square</p>`,
  });
  let r = run(['shoot', 'pages/good.html']);
  expect('shoot: a clean page exits 0 and writes its PNG beside it', r.code === 0 && existsSync(path.join(root, 'pages', 'good.png')), r.out);
  expect('shoot: reports the type at 168 px wide', /120 px type, 15\.8 px at 168 wide/.test(r.out), r.out);
  r = run(['shoot', 'pages/bad.html']);
  expect('shoot: a page that loads wrong exits 1', r.code === 1, r.out);
  expect('shoot: names the face that did not load', /looks drawn by a fallback face, not "Gone"/.test(r.out) && /font "Gone" failed to load/.test(r.out), r.out);
  expect('shoot: names the characters a face lacks (not the accented ones it has)', /seems to lack "✓" "日"/.test(r.out) && !/lack[^\n]*"Ç"/.test(r.out), r.out);
  expect('shoot: flags text in the duration badge\'s corner', /enters the duration badge's corner/.test(r.out), r.out);
  expect('shoot: reports the missing image', /404 nope\.png/.test(r.out), r.out);
  r = run(['shoot', 'pages/good.png']);
  expect('shoot: refuses anything but an HTML page (it would overwrite a source)', r.code === 2, r.out);
  // an image whose name is another name of a file kept elsewhere (a hard link): written as a new file, so the other
  // keeps its bytes (a shorts review found an output written through such a link)
  const elsewhere = path.join(root, 'elsewhere', 'kept.png'), shotPng = path.join(root, 'pages', 'good.png');
  mkdirSync(path.dirname(elsewhere), { recursive: true });
  writeFileSync(elsewhere, 'an image kept elsewhere');
  rmSync(shotPng);
  linkSync(elsewhere, shotPng);
  r = run(['shoot', 'pages/good.html']);
  expect('shoot: an image whose name is a hard link to another file is written as a new file, the other keeping its bytes',
    r.code === 0 && readFileSync(elsewhere, 'utf8') === 'an image kept elsewhere' && readFileSync(shotPng).subarray(1, 4).toString() === 'PNG', r.out);
  // images CSS draws: a broken one loads fine and then draws nothing (codex's review reproduced it)
  const cutOff = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  writeFileSync(path.join(root, 'pages', 'broken.png'), cutOff);
  writeFileSync(path.join(root, 'pages', 'broken-c.png'), cutOff);
  const noise = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%23888'/%3E%3C/svg%3E`;
  pkg('pages', {
    'css-ok.html': `<!doctype html><style>body{margin:0;width:1280px;height:720px;background:url(good.png)} div{width:100px;height:100px;background-image:url("${noise}")} .m{background:#fff;mask-image:url(#cut)} .q{background:#fff;mask-image:url(css-ok.html#cut)}</style><svg width="0" height="0"><mask id="cut"><rect width="100" height="50" fill="#fff"/></mask></svg><div></div><div class="m"></div><div class="q"></div>`
      // (images nothing draws: on an element without a box, a hidden one, a ::before without content or not
      // displayed, the 2x candidate of an image-set at 1x, a file's or an inline one's; and a file Chrome fetched
      // for a hidden element, named again where nothing draws it)
      + `<div style="display:none;background:url(nope-none.png)"></div><div style="visibility:hidden;background:url(broken.png)"></div><p class="e"></p><style>.e::before{background:url(nope-before.png)} .e::after{content:'';display:none;background:url(nope-after.png)}</style>`
      + `<div style="display:none;background:url(broken.png)"></div><p class="f"></p><style>.f::before{background:url(broken.png)}</style>`
      + `<div style="width:100px;height:100px;background-image:image-set(url(good.png) 1x, url(nope-2x.png) 2x)"></div>`
      + `<div style="width:100px;height:100px;background-image:image-set(url(&quot;${noise}&quot;) 1x, url(&quot;data:image/png;base64,iVBORw0KGgoAAAAN&quot;) 2x)"></div>`,
    // (a broken background on a ::before, and on a display:contents element's ::before, which draws though its
    // element has no box)
    'css-bad.html': `<!doctype html><style>body{margin:0;width:1280px;height:720px;background:#123} div{width:100px;height:100px} div::before{content:'';display:block;width:100px;height:100px;background:url(broken.png)} .c{display:contents} .c::before{content:'';display:block;width:50px;height:50px;background:url(broken-c.png)}</style><div></div><span class="c"></span>`,
  });
  r = run(['shoot', 'pages/css-ok.html']);
  expect('shoot: CSS images that decode (a file, an inline SVG), a mask naming an SVG element and images nothing draws pass', r.code === 0, r.out);
  r = run(['shoot', 'pages/css-bad.html']);
  expect('shoot: a CSS background that doesn\'t decode fails, a display:contents element\'s ::before\'s too', r.code === 1 && /image didn't decode: pages\/broken\.png/.test(r.out) && /image didn't decode: pages\/broken-c\.png/.test(r.out), r.out);
  // CSS images still loading when the page is measured (set on load, served a second later), or reached through a
  // redirect, are decoded too (codex's review reproduced each passing)
  const slow = Bun.serve({ hostname: '127.0.0.1', port: 0, async fetch(req) {
    if (new URL(req.url).pathname === '/alias.png') return Response.redirect('/target.png', 302);
    await Bun.sleep(1000);
    return new Response(readFileSync(path.join(root, 'pages', 'broken.png')));
  } });
  const far = `http://127.0.0.1:${slow.port}`;
  writeFileSync(path.join(root, 'pages', 'late.html'), `<!doctype html><style>body{margin:0;width:1280px;height:720px} div{width:100px;height:100px;background:url(${far}/alias.png)}</style><div></div><script>onload = () => { document.body.style.background = 'url(${far}/late.png)' }</script>`);
  const lp = Bun.spawn(['bun', SCRIPT, 'shoot', 'pages/late.html'], { cwd: root, stdout: 'pipe', stderr: 'pipe' }); // (async: the server answers from this process)
  const lateOut = await new Response(lp.stdout).text() + await new Response(lp.stderr).text();
  await lp.exited; slow.stop(true);
  expect('shoot: CSS images still loading, or reached through a redirect, are decoded too', lp.exitCode === 1 && /image didn't decode: late\.png/.test(lateOut) && /image didn't decode: alias\.png/.test(lateOut), lateOut);
  run(['shoot', 'pages/wide.html', '--size', '1000x1000', '--out', 'pages/square.png']);

  // check: a valid package
  const good = pkg('good', {
    'title.txt': 'O que o Claude disse é inquietante\n',
    'description.txt': 'Perguntei pra IA se ela era consciente.\n\nCAPÍTULOS\n0:00 Começo\n0:17 Meio\n1:10 Fim\n\n#IA #Claude\n',
    'tags.txt': 'inteligência artificial, ia, claude, canal curioso\n',
  });
  copyFileSync(path.join(root, 'pages', 'good.png'), path.join(good, 'thumbnail-1.png'));
  r = run(['check', 'good', '--duration', '4:26']);
  expect('check: a valid package passes', r.code === 0, r.out);
  expect('check: counts characters, not bytes (34 for an accented title)', /34 characters/.test(r.out), r.out);
  expect('check: tags counted as YouTube does (quotes around a tag with a space, commas between)', /4 tags, 51 of 500/.test(r.out), r.out);

  // check: what YouTube refuses or ignores
  const bad = pkg('bad', {
    'title.txt': 'x'.repeat(101) + '\n',
    'description.txt': '**Bold** <b>tags</b>\n0:00 Start\n0:05 Too soon\n0:20 End\n',
    'tags.txt': Array.from({ length: 60 }, (_, i) => `tag number ${i}`).join(', ') + '\n',
  });
  copyFileSync(path.join(root, 'pages', 'square.png'), path.join(bad, 'thumbnail-1.png'));
  writeFileSync(path.join(bad, 'thumbnail-2.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]));
  r = run(['check', 'bad', '--duration', '0:25']);
  expect('check: exits 1 when YouTube would refuse something', r.code === 1, r.out);
  expect('check: a title over 100 characters fails', /title\.txt\s+101 characters/.test(r.out), r.out);
  expect('check: angle brackets in the description fail', /has < or >/.test(r.out), r.out);
  expect('check: a chapter under 10 s fails the list', /lasts 5 s, under 10 s/.test(r.out), r.out);
  expect('check: the last chapter must last 10 s too', /the last chapter lasts 5\.0 s/.test(r.out), r.out);
  expect('check: tags over 500 as YouTube counts them fail', /characters as YouTube counts them .*the limit is 500/.test(r.out), r.out);
  expect('check: a square image fails (not 16:9)', /thumbnail-1\.png\s+1000x1000 PNG.*not 16:9/.test(r.out), r.out);
  expect('check: a damaged PNG fails', /thumbnail-2\.png\s+PNG that doesn't decode/.test(r.out), r.out);

  // check: chapters YouTube wouldn't make, hashtags past its limits, Markdown
  const odd = pkg('odd', {
    'description.txt': 'Intro text.\n1:00 A\n2:00 B\n3:00 C\n\n**bold** and [a link](https://example.com)\n' + Array.from({ length: 20 }, (_, i) => `#tag${i}`).join(' ') + '\n',
  });
  r = run(['check', 'odd']);
  expect('check: timestamps without 0:00 make no chapters (a warning)', /none at 0:00 first/.test(r.out), r.out);
  expect('check: Markdown marks are flagged', /has Markdown/.test(r.out), r.out);
  expect('check: more than 15 hashtags warn, without failing below 60', /20: a list that long reads as spam/.test(r.out) && r.code === 0, r.out);

  // check --full: the whole package, three thumbnails at the size asked for
  r = run(['check', 'good', '--duration', '4:26', '--full']);
  expect('check --full: one thumbnail alone falls short by default', r.code === 1 && /the full package has three/.test(r.out), r.out);
  r = run(['check', 'good', '--duration', '4:26', '--full', '--min-thumbnails', '1']);
  expect('check --full --min-thumbnails 1: one thumbnail and the three text files pass', r.code === 0 && /complete: 1 1280x720 PNG thumbnail,/.test(r.out), r.out);
  r = run(['check', 'good', '--duration', '4:26', '--full', '--min-thumbnails', '2']);
  expect('check --full --min-thumbnails 2: one falls short', r.code === 1 && /asked for at least 2/.test(r.out) && !/complete:/.test(r.out), r.out);
  for (const n of ['0', '-1', '1.5', 'x', '9007199254740992']) {
    r = run(['check', 'good', '--full', '--min-thumbnails', n]);
    expect(`check --full: --min-thumbnails ${n} is a usage error`, r.code === 2 && /positive integer/.test(r.out), r.out);
  }
  r = run(['check', 'good', '--min-thumbnails', '1']);
  expect('check: --min-thumbnails needs --full', r.code === 2 && /needs check --full/.test(r.out), r.out);
  for (const i of [2, 3]) copyFileSync(path.join(good, 'thumbnail-1.png'), path.join(good, `thumbnail-${i}.png`));
  r = run(['check', 'good', '--duration', '4:26', '--full']);
  expect('check --full: three 1280x720 thumbnails and the three text files pass', r.code === 0 && /complete: three 1280x720 PNG thumbnails/.test(r.out), r.out);
  // a fourth option the director asked for is no failure (2026-12-02: "fix every FAIL" made a session explain it twice)
  copyFileSync(path.join(good, 'thumbnail-1.png'), path.join(good, 'thumbnail-4.png'));
  r = run(['check', 'good', '--duration', '4:26', '--full']);
  expect('check --full: a fourth thumbnail passes, with a note', r.code === 0 && /complete: 4 1280x720 PNG thumbnails/.test(r.out) && /4 thumbnails: Test & Compare takes three/.test(r.out), r.out);
  r = run(['check', 'good', '--duration', '4:26', '--full', '--min-thumbnails', '5']);
  expect('check --full: the Test & Compare note is independent of the requested minimum', r.code === 1 && /asked for at least 5/.test(r.out) && /4 thumbnails: Test & Compare takes three/.test(r.out), r.out);
  rmSync(path.join(good, 'thumbnail-4.png'));
  // a Short's thumbnail: 9:16 at the size asked for passes, and fails the default 16:9
  const short = pkg('short', { 'title.txt': 'Tchau, mundo!\n', 'description.txt': 'Um curta.\n', 'tags.txt': 'curta\n' });
  run(['shoot', 'pages/wide.html', '--size', '1080x1920', '--out', 'short/thumbnail-1.png']);
  for (const i of [2, 3]) copyFileSync(path.join(short, 'thumbnail-1.png'), path.join(short, `thumbnail-${i}.png`));
  r = run(['check', 'short', '--full', '--size', '1080x1920']);
  expect('check --full --size 1080x1920: a Short\'s 9:16 thumbnails pass', r.code === 0 && !/not 9:16|not 16:9/.test(r.out), r.out);
  r = run(['check', 'short']);
  expect('check: a 9:16 image fails without --size (not 16:9)', r.code === 1 && /1080x1920 PNG.*not 16:9/.test(r.out), r.out);
  // a Short's minimum is its height, 640 (YouTube Help, custom thumbnails, read 2026-12-02): 540x960 passes
  pkg('short-small', { 'title.txt': 'Tchau, mundo!\n', 'description.txt': 'Um curta.\n', 'tags.txt': 'curta\n' });
  run(['shoot', 'pages/wide.html', '--size', '540x960', '--out', 'short-small/thumbnail-1.png']);
  r = run(['check', 'short-small', '--size', '540x960']);
  expect('check --size 540x960: a Short\'s thumbnail 540 wide passes (its minimum is a height of 640)', r.code === 0 && !/minimum/.test(r.out), r.out);
  // A Short with its own timeline is a whole video. Neither a working title nor a translated title fills its gap.
  const working = JSON.stringify({ title: 'Working title', size: [1080, 1920], fps: 30, duration: 20, audio: null });
  const video = pkg('videos/portrait', { 'video.json': working, 'timeline.ts': 'export default [];' });
  const yt = pkg('videos/portrait/youtube', { 'description.txt': 'A seed opens.', 'tags.txt': 'seed, plants' });
  const es = pkg('videos/portrait/youtube/es', { 'title.txt': 'La primera raíz', 'description.txt': 'Se abre una semilla.' });
  const art = path.join(short, 'thumbnail-1.png'), approved = path.join(yt, 'thumbnail-2.png');
  for (const i of [1, 2, 3]) copyFileSync(art, path.join(yt, `thumbnail-${i}.png`));
  copyFileSync(art, path.join(es, 'thumbnail-2.png'));
  const checkPortrait = () => run(['check', '--video', 'portrait', '--full', '--size', '1080x1920']);
  r = checkPortrait();
  expect('editable Short: the publishing title is required even with a working title', r.code === 1 && /title\.txt is missing/.test(r.out), r.out);
  writeFileSync(path.join(yt, 'title.txt'), 'The first root');
  r = checkPortrait();
  expect('editable Short: three native PNGs, separate publishing title and localized package pass with one tag list',
    r.code === 0 && /complete: three 1080x1920 PNG/.test(r.out) && /es: the title, the description/.test(r.out), r.out);
  copyFileSync(path.join(root, 'short-small', 'thumbnail-1.png'), path.join(es, 'thumbnail-2.png'));
  r = checkPortrait();
  expect('editable Short: the translated picture needs the same native dimensions even at the right ratio',
    r.code === 1 && /thumbnail-2\.png is 540x960 PNG, not the 1080x1920 asked for/.test(r.out), r.out);
  expect('editable Short: checking leaves the source and approved art untouched',
    readFileSync(path.join(video, 'video.json'), 'utf8') === working && readFileSync(approved).equals(readFileSync(art)));
  r = run(['check', 'odd', '--full']);
  expect('check --full: missing thumbnails and files fail', r.code === 1 && /0 thumbnails: the full package has three/.test(r.out) && /title\.txt is missing/.test(r.out), r.out);
  copyFileSync(shotPng, path.join(odd, 'thumbnail-1.png'));
  r = run(['check', 'odd', '--full', '--min-thumbnails', '1', '--size', '1920x1080']);
  expect('check --full --min-thumbnails 1: the size and text files are still required', r.code === 1 && /not the 1920x1080 asked for/.test(r.out) && /title\.txt is missing/.test(r.out) && /tags\.txt is missing/.test(r.out), r.out);

  // check: limits at their edges, and what codex's review reproduced
  const edges = pkg('edges', {
    'description.txt': 'é'.repeat(4990) + '\n0:00 A\n0:99 B\n2:00 C\n' + Array.from({ length: 61 }, (_, i) => `#t${i}`).join(' ') + '\n',
  });
  r = run(['check', 'edges', '--duration', '200']);
  expect('check: the description counts characters, so 4,990 accented letters plus the rest pass 5,000 only past it', /description\.txt\s+\d+ characters: YouTube's limit is 5000/.test(r.out), r.out);
  expect('check: "0:99" is not a time', /"0:99" isn't a time/.test(r.out), r.out);
  expect('check: more than 60 hashtags fail', /61: over 60, YouTube ignores every hashtag/.test(r.out), r.out);
  // a stamp with digits past a time ("0:100") is no time either, not 0:10 with a "0" in the name (codex's review)
  pkg('long-stamps', { 'description.txt': '16:9 and 1:1 crops.\n\nChapters\n0:00 Start\n0:100 Middle\n0:200 End\n0:10:0 Late\n1:22:33:44 Far\n' });
  r = run(['check', 'long-stamps', '--duration', '40']);
  expect('check: "0:100" or "0:10:0" is not read as 0:10, nor a ratio opening a line as a timestamp', r.code === 1 && /"0:100" isn't a time/.test(r.out)
    && /"0:200" isn't a time/.test(r.out) && /"0:10:0" isn't a time/.test(r.out) && /"1:22:33:44" isn't a time/.test(r.out)
    && !/"16:9" isn't|"1:1" isn't/.test(r.out), r.out);
  // Codex's reproduction: with a one-digit last part, the stamp used to shrink to 0:10 and pass
  pkg('short-tail', { 'description.txt': '0:00 Start\n0:10:0 Middle\n0:20:0 End\n' });
  r = run(['check', 'short-tail', '--duration', '40']);
  expect('check: "0:10:0" and "0:20:0" fail, not read as 0:10 and 0:20', r.code === 1 && /"0:10:0" isn't a time/.test(r.out) && /"0:20:0" isn't a time/.test(r.out), r.out);
  // the forms that are times still read: hours, a bracket, a colon or dash after the stamp
  pkg('stamp-forms', { 'description.txt': 'Capítulos\n(0:00) Começo\n0:15: Meio\n1:05:30 - Fim\n' });
  r = run(['check', 'stamp-forms', '--duration', '1:10:00']);
  expect('check: (0:00), "0:15:" and 1:05:30 still read as chapters', r.code === 0 && !/isn't a time/.test(r.out), r.out);
  const ok5000 = pkg('ok5000', { 'description.txt': 'ã'.repeat(5000) + '\n' });
  r = run(['check', 'ok5000']);
  expect('check: exactly 5,000 accented characters pass (characters, not bytes)', r.code === 0 && /5000 characters/.test(r.out), r.out);
  expect('check: past 5,000 bytes, a warning that the Data API counts bytes', /10000 bytes: Studio takes 5000 characters/.test(r.out), r.out);
  r = run(['check', 'does-not-exist', '--full', '--duration', '40']);
  expect('check: a mistyped folder fails instead of checking the folder above it', r.code === 2 && /no such folder or file/.test(r.out), r.out);
  const jpgs = pkg('jpgs', { 'title.txt': 'T\n', 'description.txt': 'D\n', 'tags.txt': 'a\n' });
  run(['shoot', 'pages/good.html', '--jpg', '90', '--out', 'jpgs/thumbnail-1.jpg']);
  for (const i of [2, 3]) copyFileSync(path.join(jpgs, 'thumbnail-1.jpg'), path.join(jpgs, `thumbnail-${i}.jpg`));
  r = run(['check', 'jpgs', '--full']);
  expect('check --full: JPEG thumbnails fail the PNG package', r.code === 1 && /is JPEG, not PNG/.test(r.out), r.out);
  r = run(['check', 'jpgs', '--full', '--jpg']);
  expect('check --full --jpg: the same JPEGs pass when JPEG was asked for', r.code === 0, r.out);

  // check without Chrome: thumbnails read from their headers, and one cut off before its size fails
  const noChrome = { ...process.env, CHROME_PATH: path.join(root, 'no-chrome.exe') };
  const headless = (args: string[]) => {
    const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: noChrome });
    return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
  };
  r = headless(['check', 'good', '--duration', '4:26', '--full']);
  expect('check without Chrome: whole thumbnails pass from their headers', r.code === 0 && /read from their headers only/.test(r.out) && /complete: three/.test(r.out), r.out);
  const cut = pkg('cut', { 'title.txt': 'T\n', 'description.txt': 'D\n', 'tags.txt': 'a\n' });
  for (const i of [1, 2, 3]) copyFileSync(path.join(root, 'pages', 'broken.png'), path.join(cut, `thumbnail-${i}.png`));
  r = headless(['check', 'cut', '--full']);
  expect('check without Chrome: a PNG cut off before its size fails (codex\'s review reproduced it passing)', r.code === 1 && /PNG whose header is cut off/.test(r.out), r.out);
  const jfill = pkg('jfill', {});
  // (a JPEG header with a fill byte before a marker, and a restart marker without a length, before its size)
  writeFileSync(path.join(jfill, 'thumbnail-1.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xd0, 0xff, 0xc0, 0, 11, 8, 2, 0xd0, 5, 0, 1, 1, 0x11, 0, 0, 0, 0]));
  r = headless(['check', 'jfill']);
  expect('check without Chrome: a JPEG header read past fill bytes and markers without a length', /thumbnail-1\.jpg\s+1280x720 JPEG/.test(r.out), r.out);

  // check: the length as the engine reads it (video.json's duration before a longer soundtrack: the case codex
  // reproduced, a 30 s video over 60 s of audio)
  mkdirSync(path.join(root, 'proj', 'videos', 'v', 'youtube'), { recursive: true });
  mkdirSync(path.join(root, 'proj', 'videos', 'v', 'data'), { recursive: true });
  writeFileSync(path.join(root, 'proj', 'videos', 'v', 'video.json'), JSON.stringify({ title: 'V', size: [1920, 1080], fps: 30, audio: 'song.wav', duration: 30 }));
  writeFileSync(path.join(root, 'proj', 'videos', 'v', 'data', 'audio.json'), JSON.stringify({ duration: 60 }));
  writeFileSync(path.join(root, 'proj', 'videos', 'v', 'youtube', 'description.txt'), 'x\n0:00 A\n0:10 B\n0:25 C\n');
  const lenRun = Bun.spawnSync(['bun', SCRIPT, 'check', '--video', 'v'], { cwd: path.join(root, 'proj'), stdout: 'pipe', stderr: 'pipe' });
  const lenOut = lenRun.stdout.toString() + lenRun.stderr.toString();
  expect('check: video.json\'s duration sets the length (the last chapter, 5 s of a 30 s video, fails)', lenRun.exitCode === 1 && /the last chapter lasts 5\.0 s/.test(lenOut) && /video\.json/.test(lenOut), lenOut);
  // the same video with the package in another folder: the length still comes from the video (codex's review)
  mkdirSync(path.join(root, 'proj', 'alternate'));
  writeFileSync(path.join(root, 'proj', 'alternate', 'description.txt'), 'x\n0:00 A\n0:10 B\n0:25 C\n');
  const altRun = Bun.spawnSync(['bun', SCRIPT, 'check', 'alternate', '--video', 'v'], { cwd: path.join(root, 'proj'), stdout: 'pipe', stderr: 'pipe' });
  const altOut = altRun.stdout.toString() + altRun.stderr.toString();
  expect('check: a package folder elsewhere still takes the video\'s length from --video', altRun.exitCode === 1 && /the last chapter lasts 5\.0 s/.test(altOut), altOut);

  // shoot: two pages with one name into one folder would overwrite each other
  mkdirSync(path.join(root, 'twins', 'a'), { recursive: true }); mkdirSync(path.join(root, 'twins', 'b'), { recursive: true });
  for (const d of ['a', 'b']) writeFileSync(path.join(root, 'twins', d, 'same.html'), '<!doctype html><body style="margin:0;width:1280px;height:720px;background:#123"></body>');
  r = run(['shoot', 'twins/a/same.html', 'twins/b/same.html', '--out', 'twins/out']);
  expect('shoot: refuses two pages that would write the same image', r.code === 2 && /would write the same image/.test(r.out), r.out);

  // preview: from the package folder, with other videos from a folder (no network); the same videos beside
  // every option (a regression: a second function named niche once shadowed the folder reader)
  mkdirSync(path.join(root, 'others'));
  copyFileSync(path.join(root, 'pages', 'good.png'), path.join(root, 'others', 'a.png'));
  writeFileSync(path.join(root, 'others', 'niche.json'), JSON.stringify([{ file: 'a.png', title: 'Another video', channel: 'Someone', views: '1K views', duration: '3:00' }]));
  r = run(['preview', 'good', '--niche', 'others', '--channel', 'Test', '--duration', '4:26', '--out', 'prev']);
  expect('preview: writes the size sheet, both feeds and the search row', r.code === 0 && ['sizes', 'feed-dark', 'feed-light', 'search'].every((n) => existsSync(path.join(root, 'prev', `${n}.png`))), r.out);
  expect('preview: says whether the title was cut', /title \(34 characters\): whole everywhere shown/.test(r.out), r.out);

  // niche: what it refuses before any network call
  r = run(['niche', 'not-a-link']);
  expect('niche: a bad link stops it before anything is fetched', r.code === 2 && /not a YouTube video link/.test(r.out), r.out);
  const nk = Bun.spawnSync(['bun', SCRIPT, 'niche', '--search', 'x'], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, YOUTUBE_API_KEY: '' } });
  const so = nk.stdout.toString() + nk.stderr.toString();
  expect('niche: --search without YOUTUBE_API_KEY says what it needs', nk.exitCode === 2 && /YOUTUBE_API_KEY/.test(so), so);
  // niche with a key, against a local stand-in for the Data API: each video's views against its channel's
  // average per video and its subscribers (hidden ones left out), highest first; pictures from the API's own links
  const pic = readFileSync(path.join(root, 'pages', 'good.png'));
  const vids: Record<string, [number, string]> = { aaaaaaaaaaa: [2_158_820, 'UCbig'], bbbbbbbbbbb: [102_897, 'UCsmall'], ccccccccccc: [939, 'UChidden'] };
  const chans: Record<string, object> = {
    UCbig: { subscriberCount: '8520000', viewCount: '762194974', videoCount: '241', hiddenSubscriberCount: false },
    UCsmall: { subscriberCount: '20000', viewCount: '400000', videoCount: '40', hiddenSubscriberCount: false },
    UChidden: { subscriberCount: '0', viewCount: '3000', videoCount: '6', hiddenSubscriberCount: true },
  };
  const api = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch(req, server): Response {
    const u = new URL(req.url), base = `http://127.0.0.1:${server.port}`;
    if (u.pathname.startsWith('/img/')) return new Response(pic);
    if (u.pathname === '/search') return Response.json({ items: Object.keys(vids).map((videoId) => ({ id: { videoId } })) });
    if (u.pathname === '/videos') return Response.json({ items: u.searchParams.get('id')!.split(',').map((id) => ({ id,
      snippet: { title: `Video ${id[0]}`, channelTitle: vids[id][1], channelId: vids[id][1], publishedAt: '2025-07-25T13:00:00Z', thumbnails: { maxres: { url: `${base}/img/${id}.jpg` } } },
      statistics: { viewCount: String(vids[id][0]) }, contentDetails: { duration: 'PT15M11S' } })) });
    if (u.pathname === '/channels') return Response.json({ items: u.searchParams.get('id')!.split(',').map((id) => ({ id, statistics: chans[id] })) });
    return new Response('not here', { status: 404 });
  } });
  // one video already there from a run without a key (oEmbed: no numbers): this run adds them, keeping its picture
  mkdirSync(path.join(root, 'niche-api'));
  writeFileSync(path.join(root, 'niche-api', 'aaaaaaaaaaa.jpg'), 'the picture fetched before');
  writeFileSync(path.join(root, 'niche-api', 'niche.json'), JSON.stringify([{ file: 'aaaaaaaaaaa.jpg', id: 'aaaaaaaaaaa', title: 'Video a', channel: 'UCbig' }]));
  const np = Bun.spawn(['bun', SCRIPT, 'niche', '--search', 'como a ia cria imagens', '--out', 'niche-api', '--lang', 'pt'], { cwd: root, stdout: 'pipe', stderr: 'pipe',
    env: { ...process.env, YOUTUBE_API_KEY: 'test', YOUTUBE_API_URL: `http://127.0.0.1:${api.port}` } });
  const nout = await new Response(np.stdout).text() + await new Response(np.stderr).text();
  await np.exited; api.stop(true);
  let got: Record<string, any> = {};
  try { got = Object.fromEntries(JSON.parse(readFileSync(path.join(root, 'niche-api', 'niche.json'), 'utf8')).map((o: any) => [o.id, o])); } catch {}
  expect('niche: with a key, each video against its channel (average per video, subscribers; hidden ones left out)',
    np.exitCode === 0 && got.aaaaaaaaaaa?.vsChannel === 0.68 && got.aaaaaaaaaaa?.vsSubscribers === 0.25 && got.bbbbbbbbbbb?.vsChannel === 10
    && got.bbbbbbbbbbb?.vsSubscribers === 5.1 && got.ccccccccccc?.vsChannel === 1.9 && !('vsSubscribers' in got.ccccccccccc) && got.aaaaaaaaaaa?.published === '2025-07-25', nout + JSON.stringify(got));
  expect('niche: a video already in the folder gets the numbers a run with a key reads, and keeps its picture (codex\'s review)',
    /2 added, 1 updated, 3 in all/.test(nout) && got.aaaaaaaaaaa?.viewCount === 2_158_820 && got.aaaaaaaaaaa?.duration === '15:11'
    && readFileSync(path.join(root, 'niche-api', 'aaaaaaaaaaa.jpg'), 'utf8') === 'the picture fetched before', nout + JSON.stringify(got));
  const order = ['bbbbbbbbbbb', 'ccccccccccc', 'aaaaaaaaaaa'].map((id) => nout.indexOf(`  ${id}  `));
  expect('niche: lists the videos that outran their channel first', order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1])) && /10x its average, 5\.1x its subscribers/.test(nout), nout);

  // srt moved to soundtrack's subtitles.ts (evals/tests/test_subtitles.ts tests it): youtube.ts srt forwards there,
  // and a project from before 0.24.0 (a translation in youtube/<code>/, the video's own notes in youtube/) is read and
  // written where it is, and checked there
  {
    const op = path.join(root, 'old'), ov = path.join(op, 'videos', 'v');
    mkdirSync(path.join(ov, 'data'), { recursive: true });
    mkdirSync(path.join(ov, 'youtube', 'es'), { recursive: true });
    writeFileSync(path.join(ov, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    const said = (text: string, t0: number) => text.split(' ').map((w, i) => ({ w, start: t0 + i * 0.5, end: t0 + i * 0.5 + 0.4 }));
    writeFileSync(path.join(ov, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'Hello there, world.', words: said('Hello there, world.', 1) }] }));
    writeFileSync(path.join(ov, 'youtube', 'notes.en.tsv'), '0:06\t2\t[on screen]\n');
    writeFileSync(path.join(ov, 'youtube', 'es', 'narration.txt'), 'Hola, mundo.\n');
    writeFileSync(path.join(ov, 'youtube', 'es', 'title.txt'), 'Un vídeo\n');
    writeFileSync(path.join(ov, 'youtube', 'es', 'description.txt'), 'Una descripción.\n');
    const old = (args: string[]) => { const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: op, stdout: 'pipe', stderr: 'pipe' }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
    const o1 = old(['srt', '--video', 'v', '--lang', 'es']), o2 = old(['srt', '--video', 'v', '--lang', 'en']);
    const es = path.join(ov, 'youtube', 'es', 'subtitles.es.srt'), en = path.join(ov, 'youtube', 'subtitles.en.srt');
    expect('srt: youtube.ts srt forwards to soundtrack\'s subtitles.ts; an older project\'s translation is written where it is',
      o1.code === 0 && /subtitles\.ts now/.test(o1.out) && existsSync(es) && /Hola, mundo\./.test(readFileSync(es, 'utf8')) && !existsSync(path.join(ov, 'languages', 'es')), o1.out);
    // (where youtube.ts srt always wrote them, while languages/en/ has none: codex's review of 67f81dd, below)
    expect('srt: youtube.ts srt writes the video\'s own subtitles to youtube/subtitles.<code>.srt, its older notes (youtube/notes.<code>.tsv) still read',
      o2.code === 0 && existsSync(en) && /\[on screen\]/.test(readFileSync(en, 'utf8')) && !existsSync(path.join(ov, 'languages', 'en', 'subtitles.en.srt')), o2.out);
    const o3 = old(['check', '--video', 'v', '--duration', '10']);
    expect('check: an older project\'s language folder is checked where it is, with its subtitles',
      /ok\s+subtitles\.es\.srt/.test(o3.out) && /ok\s+subtitles\.en\.srt/.test(o3.out), o3.out);
  }

  // the fixes after the platform review (codex's and claude's): one language, one folder, resolved once
  {
    const said = (text: string, t0: number) => text.split(' ').map((w, i) => ({ w, start: t0 + i * 0.5, end: t0 + i * 0.5 + 0.4 }));
    const wav = (seconds: number) => {
      const n = Math.round(seconds * 48000) * 4, b = Buffer.alloc(44 + n);
      b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
      b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28);
      b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b;
    };
    const srt = (text: string) => `1\n00:00:01,000 --> 00:00:03,000\n${text}\n`;
    const sha256 = (f: string) => new Bun.CryptoHasher('sha256').update(readFileSync(f)).digest('hex');
    /** The video's mix as mix.py leaves it: audio/mix.wav (a stand-in) and its record, made from data/words.json as it
     *  is now and naming that mix.wav's sha256 (outputs["mix.wav"]), placing the voice at `resolved`; `rest`, the
     *  rest of the record (its inputs, its plan). */
    const mixOf = (v: string, resolved: object, rest: object = {}) => {
      mkdirSync(path.join(v, 'audio'), { recursive: true });
      writeFileSync(path.join(v, 'audio', 'mix.wav'), `a stand-in mix, ${JSON.stringify(resolved)}`);
      writeFileSync(path.join(v, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/v/data/words.json': sha256(path.join(v, 'data', 'words.json')) }, resolved,
        outputs: { 'mix.wav': sha256(path.join(v, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) }, ...rest }));
    };
    /** A project with video v (10 s, narrated from 1 s), its YouTube package whole (three thumbnails, title,
     *  description, tags), and the files given (relative to videos/v/). */
    const project = (name: string, files: Record<string, string | Buffer>, words: object = { lines: [{ text: 'Our garden blooms.', words: said('Our garden blooms.', 1) }] }) => {
      const p = path.join(root, name), v = path.join(p, 'videos', 'v');
      const all: Record<string, string | Buffer> = { 'video.json': JSON.stringify({ fps: 30, duration: 10, audio: null }), 'data/words.json': JSON.stringify(words),
        'youtube/title.txt': 'A garden\n', 'youtube/description.txt': 'About a garden.\n', 'youtube/tags.txt': 'garden\n', ...files };
      for (const [f, body] of Object.entries(all)) { mkdirSync(path.dirname(path.join(v, f)), { recursive: true }); writeFileSync(path.join(v, f), body); }
      for (const i of [1, 2, 3]) copyFileSync(path.join(good, 'thumbnail-1.png'), path.join(v, 'youtube', `thumbnail-${i}.png`));
      return p;
    };
    // (thumbnails read from their headers: no browser needed here)
    const at = (p: string, args: string[]) => {
      const r = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: p, stdout: 'pipe', stderr: 'pipe', env: noChrome });
      return { code: r.exitCode ?? -1, out: r.stdout.toString() + r.stderr.toString() };
    };

    // codex's review (4): youtube.ts srt wrote the video's own subtitles to languages/en/ and left an older project's
    // upload file, youtube/subtitles.en.srt, as it was ("Old text."); rewritten there now. A run with nothing to show
    // removed it, until runs that heard nothing for a wrong reason removed uploads: now it stays, named, exit 2, and
    // check calls it stale
    const ip = project('inplace', { 'youtube/subtitles.en.srt': srt('Old text.') }), iv = path.join(ip, 'videos', 'v');
    const i1 = at(ip, ['srt', '--video', 'v', '--lang', 'en']);
    const kept = existsSync(path.join(iv, 'youtube', 'subtitles.en.srt')) ? readFileSync(path.join(iv, 'youtube', 'subtitles.en.srt'), 'utf8') : '';
    expect('srt: youtube.ts srt rewrites an older project\'s youtube/subtitles.<code>.srt where it is (the file its uploads use), and says so',
      i1.code === 0 && /Our garden blooms\./.test(kept) && !/Old text/.test(kept) && !existsSync(path.join(iv, 'languages', 'en', 'subtitles.en.srt'))
      && /rewritten there, in place/.test(i1.out), i1.out + kept);
    // (the video plays its mix, made from these words, which places the voice after the video's end)
    writeFileSync(path.join(iv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: 'audio/mix.wav' }));
    mixOf(iv, { duration: 10, voice: [{ file: 'videos/v/audio/narration.wav', at: 10.5, end: 12 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 9.5 } } });
    const i2 = at(ip, ['srt', '--video', 'v', '--lang', 'en']), i2c = at(ip, ['check', '--video', 'v']);
    expect('srt: a run with nothing heard removes nothing (exit 2) and names that file, to delete if the video has no speech now; check calls it stale',
      i2.code === 2 && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt \(the one its upload reads while videos\/v\/languages\/en\/ has none\) is still there\. If the video has no speech now, delete it yourself/.test(i2.out)
      && /Our garden blooms\./.test(readFileSync(path.join(iv, 'youtube', 'subtitles.en.srt'), 'utf8')) && !existsSync(path.join(iv, 'languages', 'en', 'subtitles.en.srt'))
      && /warn +youtube\/subtitles\.en\.srt +stale: subtitles\.ts writes no subtitles for en now \(nothing it would show is heard in the video, and there is no note\)/.test(i2c.out), i2.out + i2c.out);
    // codex's review of 67f81dd (5): after that removal, the next youtube.ts srt wrote languages/en/ only, and the
    // package's file was gone; the forwarder keeps youtube/subtitles.en.srt (first word at 5 s: --duration 2, then 9).
    // A run with nothing heard keeps it now (exit 2); deleted, as it says to, the next run writes it there again
    const rp = project('recreate', { 'youtube/subtitles.en.srt': srt('Old text.') }, { lines: [{ text: 'Our garden blooms.', words: said('Our garden blooms.', 5) }] });
    const rv = path.join(rp, 'videos', 'v'), ryt = path.join(rv, 'youtube', 'subtitles.en.srt');
    const q1 = at(rp, ['srt', '--video', 'v', '--lang', 'en', '--duration', '2']), q1kept = existsSync(ryt) && /Old text\./.test(readFileSync(ryt, 'utf8'));
    rmSync(ryt);
    const q2 = at(rp, ['srt', '--video', 'v', '--lang', 'en', '--duration', '9']);
    const back = existsSync(ryt) ? readFileSync(ryt, 'utf8') : '';
    const q2lang = existsSync(path.join(rv, 'languages', 'en', 'subtitles.en.srt'));
    // (subtitles.ts run directly keeps its rule: a new file goes to languages/en/)
    const q3 = Bun.spawnSync(['bun', path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts'), '--video', 'v', '--lang', 'en', '--duration', '2'], { cwd: rp });
    const q3kept = existsSync(ryt);
    rmSync(ryt, { force: true });
    const q4 = Bun.spawnSync(['bun', path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts'), '--video', 'v', '--lang', 'en', '--duration', '9'], { cwd: rp });
    expect('srt: youtube.ts srt keeps the video\'s own youtube/subtitles.<code>.srt when nothing is heard (exit 2); deleted, it writes it there again (not to languages/) once something is',
      q1.code === 2 && q1kept && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt/.test(q1.out) && q2.code === 0 && /Our garden blooms\./.test(back) && !q2lang
      && q3.exitCode === 2 && q3kept && q4.exitCode === 0 && existsSync(path.join(rv, 'languages', 'en', 'subtitles.en.srt')) && !existsSync(ryt), q1.out + q2.out + back);

    // codex's review of 67f81dd (4): a package staged in another folder for the video (three 1280x720 PNGs, its text
    // and an English SRT there) failed check --full for want of subtitles, which it has
    const gp = project('staged', {}), gd = path.join(gp, 'staged');
    mkdirSync(gd, { recursive: true });
    for (const f of ['title.txt', 'description.txt', 'tags.txt']) copyFileSync(path.join(gp, 'videos', 'v', 'youtube', f), path.join(gd, f));
    for (const i of [1, 2, 3]) copyFileSync(path.join(good, 'thumbnail-1.png'), path.join(gd, `thumbnail-${i}.png`));
    const g0 = at(gp, ['check', 'staged', '--video', 'v', '--full']);
    writeFileSync(path.join(gd, 'subtitles.en.srt'), srt('Our garden blooms.'));
    const g1 = at(gp, ['check', 'staged', '--video', 'v', '--full']);
    expect('check --full: a package staged in another folder for --video has its own-language subtitles there (and fails without them)',
      g0.code === 1 && /FAIL\s+package\s+no subtitles\.<code>\.srt in this folder/.test(g0.out) && g1.code === 0 && /ok\s+subtitles\.en\.srt/.test(g1.out) && !/FAIL/.test(g1.out), g0.out + g1.out);

    // codex's review (2) and claude's: a language whose folder is languages/es/ (its new translation there) took an
    // older youtube/es/ SRT about something else, and an older dub, and passed --full
    const sp = project('superseded', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'languages/es/narration.txt': 'Nuestro jardín florece.\n',
      'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n', 'youtube/es/subtitles.es.srt': srt('El gato duerme.'), 'youtube/es/mix.wav': wav(10) });
    const s1 = at(sp, ['check', path.join('videos', 'v', 'youtube', 'es'), '--video', 'v', '--full']), s2 = at(sp, ['check', '--video', 'v', '--full']);
    expect('check --full: a language\'s subtitles and dub come only from its one folder; an older copy in youtube/<code>/ is named and never passes',
      [s1, s2].every((x) => x.code === 1 && /FAIL\s+package\s+languages\/es\/subtitles\.es\.srt is missing/.test(x.out) && /warn\s+youtube\/es\/subtitles\.es\.srt\s+an older copy/.test(x.out)
        && /warn\s+youtube\/es\/mix\.wav\s+an older copy/.test(x.out) && !/ok\s+subtitles\.es\.srt/.test(x.out) && !/ok\s+mix\.wav/.test(x.out)), s1.out + s2.out);
    // ...and once its own subtitles and track are there, they pass, the older copies still named
    writeFileSync(path.join(sp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), srt('Nuestro jardín florece.'));
    writeFileSync(path.join(sp, 'videos', 'v', 'languages', 'es', 'mix.wav'), wav(10));
    const s3 = at(sp, ['check', '--video', 'v', '--full']);
    expect('check --full: the language\'s own files pass, its older copies still named', s3.code === 0 && /ok\s+subtitles\.es\.srt/.test(s3.out) && /ok\s+mix\.wav/.test(s3.out)
      && /warn\s+youtube\/es\/subtitles\.es\.srt\s+an older copy[^\n]*upload languages\/es\/subtitles\.es\.srt and delete this one/.test(s3.out), s3.out);

    // a package from before 0.24.0, as it is: its languages in youtube/<code>/, its own subtitles in youtube/
    const lp = project('legacy', { 'youtube/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/es/narration.txt': 'Nuestro jardín florece.\n',
      'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n', 'youtube/es/subtitles.es.srt': srt('Nuestro jardín florece.'), 'youtube/es/mix.wav': wav(10) });
    const l1 = at(lp, ['check', '--video', 'v', '--full']);
    expect('check --full: a package from before 0.24.0 passes as it is', l1.code === 0 && /ok\s+subtitles\.en\.srt/.test(l1.out) && /ok\s+subtitles\.es\.srt/.test(l1.out)
      && /ok\s+mix\.wav/.test(l1.out) && !/older copy|warn/.test(l1.out), l1.out);

    // codex's review (3): Spanish made for another place (languages/es/, no youtube/es/) failed the English package
    const ep = project('elsewhere', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'languages/es/narration.txt': 'Nuestro jardín florece.\n',
      'languages/es/subtitles.es.srt': srt('Nuestro jardín florece.'), 'languages/es/mix.wav': wav(10) });
    const e1 = at(ep, ['check', '--video', 'v', '--full']);
    expect('check --full: a language with no youtube/<code>/ is never asked for, only named', e1.code === 0 && !/FAIL/.test(e1.out)
      && /note\s+languages\/es\/\s+a translation, subtitles and a dubbed track; es isn't in this YouTube package/.test(e1.out), e1.out);

    // claude's review: an older project's Spanish (youtube/es/ with its translation) and a languages/es/ holding only
    // subtitles: those are no subtitles of the video's own, which are missing
    const op = project('ownlang', { 'youtube/es/narration.txt': 'Nuestro jardín florece.\n', 'youtube/es/title.txt': 'Un jardín\n',
      'youtube/es/description.txt': 'Sobre un jardín.\n', 'youtube/es/subtitles.es.srt': srt('Nuestro jardín florece.'), 'languages/es/subtitles.es.srt': srt('Hola.') });
    const w1 = at(op, ['check', '--video', 'v', '--full']);
    expect('check --full: a languages/<code>/ for an older project\'s translation isn\'t the video\'s own subtitles',
      w1.code === 1 && /FAIL\s+package\s+no subtitles\.<code>\.srt/.test(w1.out) && /note\s+languages\/es\/\s+languages\/es\/subtitles\.es\.srt not read/.test(w1.out), w1.out);
    // (the language declared, as align.py transcribe writes it: the failure names it, and its file passes)
    writeFileSync(path.join(op, 'videos', 'v', 'data', 'words.json'), JSON.stringify({ source: { kind: 'transcript', language: 'en' }, lines: [{ text: 'Our garden blooms.', words: said('Our garden blooms.', 1) }] }));
    const w2 = at(op, ['check', '--video', 'v', '--full']);
    mkdirSync(path.join(op, 'videos', 'v', 'languages', 'en'), { recursive: true });
    writeFileSync(path.join(op, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), srt('Our garden blooms.'));
    const w3 = at(op, ['check', '--video', 'v', '--full']);
    expect('check --full: the video\'s declared language names its subtitles, and they pass', w2.code === 1 && /FAIL\s+package\s+no subtitles\.en\.srt/.test(w2.out)
      && w3.code === 0 && /ok\s+subtitles\.en\.srt/.test(w3.out), w2.out + w3.out);

    // codex's review of 1dacef3 (3): words from align.py song (a corrected transcript) declare their language as
    // provenance.lang: an English narration's French-named SRT, no translation anywhere, passed as its own subtitles
    const songWords = { lines: [{ i: 0, text: 'Our garden blooms.', start: 1, end: 2.4, words: said('Our garden blooms.', 1).map((w) => ({ ...w, conf: 0.9 })) }],
      audio: 'speech.wav', audioSha256: 'a'.repeat(64), notes: 'Made by align.py song.', provenance: { tool: 'align.py song', lyrics: 'transcript.txt', lang: 'en', corrections: 1, origin: 'first sample' } };
    const sgp = project('song', { 'languages/fr/subtitles.fr.srt': srt('Our garden blooms.') }, songWords);
    const sg1 = at(sgp, ['check', '--video', 'v', '--full']);
    expect('check --full: words from align.py song declare the video\'s language (provenance.lang): a French-named SRT of it isn\'t its own subtitles',
      sg1.code === 1 && /FAIL\s+package\s+no subtitles\.en\.srt/.test(sg1.out) && !/ok\s+subtitles\.fr\.srt/.test(sg1.out), sg1.out);

    // codex's review of 1dacef3 (2): whether the narration is heard follows subtitles.ts: a video that plays
    // narration.wav directly hears its words at their own times, whatever an old mix record (placing the voice after
    // the video's end) says, so its package needs subtitles (the file there: one played that isn't may hold the mix,
    // and where the words are heard then can't be told)
    const dp = project('direct', { 'audio/narration.wav': 'the raw voice' }), dv = path.join(dp, 'videos', 'v');
    writeFileSync(path.join(dv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: 'audio/narration.wav' }));
    mixOf(dv, { duration: 12, voice: [{ file: 'videos/v/audio/narration.wav', at: 10.5, end: 12 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 9.5 } } });
    const d1 = at(dp, ['check', '--video', 'v', '--full']);
    // (the same record, when the video plays that mix: nothing heard before the end, no subtitles asked for)
    writeFileSync(path.join(dv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: 'audio/mix.wav' }));
    const d2 = at(dp, ['check', '--video', 'v', '--full']);
    expect('check --full: a video playing narration.wav directly needs subtitles though an old mix record places the voice after its end; playing that mix, it doesn\'t',
      d1.code === 1 && /FAIL\s+package\s+no subtitles/.test(d1.out) && d2.code === 0 && !/no subtitles/.test(d2.out), d1.out + d2.out);
    // codex's fourth review of 0d503d1 (2): another mix.wav at the same path since (its sha256 isn't the record's
    // outputs["mix.wav"]): the record's placement isn't its, so the words are taken as they are, heard at 1 s
    writeFileSync(path.join(dv, 'audio', 'mix.wav'), 'another mix, made by hand');
    const d3 = at(dp, ['check', '--video', 'v', '--full']);
    expect('check --full: a mix.wav replaced since its record (the voice no longer after the end) needs subtitles',
      d3.code === 1 && /FAIL\s+package\s+no subtitles/.test(d3.out), d3.out);
    // codex's fourth review (1): where video.json's segments play the mix. A fresh +2 s record has "Our garden blooms."
    // at 3-4.4 s of the mix; a segment playing 0-2 s of it plays none of the narration (no subtitles asked for), one
    // playing 3-5 s of it at 5 s plays all of it
    const gp2 = project('segments', { 'audio/music.wav': 'the music' }), gv = path.join(gp2, 'videos', 'v');
    mixOf(gv, { duration: 12, voice: [{ file: 'videos/v/audio/narration.wav', at: 2, end: 8 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 2 } } });
    writeFileSync(path.join(gv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: [{ file: 'audio/music.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', from: 0, at: 5, dur: 2 }] }));
    const m1 = at(gp2, ['check', '--video', 'v', '--full']);
    writeFileSync(path.join(gv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: [{ file: 'audio/music.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', from: 3, at: 5, dur: 2 }] }));
    const m2 = at(gp2, ['check', '--video', 'v', '--full']);
    expect('check --full: narration video.json\'s segments never play (the mix\'s 0-2 s) needs no subtitles; the same narration played by a segment needs them',
      m1.code === 0 && !/no subtitles/.test(m1.out) && m2.code === 1 && /FAIL\s+package\s+no subtitles/.test(m2.out), m1.out + m2.out);
    // codex's fifth review of f2c6ec0 (1-3): the rule is soundtrack's heard.ts now, the one subtitles.ts uses.
    // (2) music/take.wav first, trimmed past the word, then audio/take.wav at 3 s, the words naming take.wav with the
    // second's sha256: heard at 3.2 s on the second, so subtitles are asked for (the first file, found by its name,
    // played none of it, and the package passed without them)
    const take = Buffer.from('a stand-in for the recorded take');
    const tp = project('take', { 'music/take.wav': 'a stand-in for the music', 'audio/take.wav': take,
      'video.json': JSON.stringify({ fps: 30, duration: 10, audio: [{ file: 'music/take.wav', at: 0, from: 0.5, dur: 2.5 }, { file: 'audio/take.wav', at: 3, dur: 5 }] }) },
      { audio: 'take.wav', audioSha256: new Bun.CryptoHasher('sha256').update(take).digest('hex'), lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.45 }] }] });
    const k1 = at(tp, ['check', '--video', 'v', '--full']);
    expect('check --full: the file with the words\' sha256 plays them (at 3.2 s), not another of the same name played first, so subtitles are asked for',
      k1.code === 1 && /FAIL\s+package\s+no subtitles/.test(k1.out), k1.out);
    // (3) the +2 s mix's first 2 s (no voice in it yet), then the raw voice from its start at 2 s: heard at 2.2 s
    const rp2 = project('rawvoice', { 'audio/narration.wav': 'the raw voice', 'video.json': JSON.stringify({ fps: 30, duration: 10, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/narration.wav', at: 2, from: 0, dur: 5 }] }) },
      { audio: 'narration.wav', audioSha256: new Bun.CryptoHasher('sha256').update('the raw voice').digest('hex'), lines: [{ text: 'Our garden blooms.', words: said('Our garden blooms.', 0.2) }] });
    mixOf(path.join(rp2, 'videos', 'v'), { duration: 12, voice: [{ file: 'videos/v/audio/narration.wav', at: 2, end: 7 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 2 } } });
    const k2 = at(rp2, ['check', '--video', 'v', '--full']);
    expect('check --full: a mix segment hides nothing another segment plays: the raw voice after it is heard, so subtitles are asked for',
      k2.code === 1 && /FAIL\s+package\s+no subtitles/.test(k2.out), k2.out);
    // (1) a segment's edges to the microsecond, as the render cuts them: from 0.1 s for 0.2 s plays none of a word at
    // 0.300 s, so a package whose only word that is needs no subtitles
    // (the take written, its sha256 in the words)
    const ep2 = project('edge', { 'video.json': JSON.stringify({ fps: 30, duration: 10, audio: [{ file: 'audio/narration.wav', at: 0, from: 0.1, dur: 0.2 }] }), 'audio/narration.wav': 'the edge voice' },
      { audio: 'narration.wav', audioSha256: new Bun.CryptoHasher('sha256').update('the edge voice').digest('hex'), lines: [{ text: 'Edge.', words: [{ w: 'Edge.', start: 0.3, end: 0.5 }] }] });
    const k3 = at(ep2, ['check', '--video', 'v', '--full']);
    expect('check --full: a word starting where a segment ends (0.1 + 0.2 s) isn\'t heard, so no subtitles are asked for',
      k3.code === 0 && !/no subtitles/.test(k3.out), k3.out);
    // (heard.ts is read from the soundtrack skill beside this one: without it, check says where it looked)
    const lone = path.join(root, 'lone', 'skills', 'youtube-package', 'scripts');
    mkdirSync(lone, { recursive: true });
    copyFileSync(SCRIPT, path.join(lone, 'youtube.ts'));
    const k4p = Bun.spawnSync(['bun', path.join(lone, 'youtube.ts'), 'check', '--video', 'v', '--full'], { cwd: rp2, stdout: 'pipe', stderr: 'pipe', env: noChrome });
    const k4 = k4p.stdout.toString() + k4p.stderr.toString();
    expect('check: without the soundtrack skill beside it, says that scripts/heard.ts isn\'t there and where it looked',
      k4p.exitCode === 2 && /soundtrack skill's scripts\/heard\.ts, which isn't at [^\n]*lone[\\/]skills[\\/]soundtrack[\\/]scripts[\\/]heard\.ts/.test(k4), k4);
    // codex's sixth review of a998689: a recording whose words sound at 0.2-0.8 s ("First.") and 3.2-3.8 s
    // ("Second."), mixed as mix.py records it (its inputs' sha256, the plan, each block's at, from and end)
    const rec6 = Buffer.from('a stand-in for the recorded take'), rec6Sha = new Bun.CryptoHasher('sha256').update(rec6).digest('hex');
    const music6 = Buffer.from('a stand-in for the music');
    const words6 = { audio: 'take.wav', audioSha256: rec6Sha, lines: [{ text: 'First.', words: [{ w: 'First.', start: 0.2, end: 0.8 }] }, { text: 'Second.', words: [{ w: 'Second.', start: 3.2, end: 3.8 }] }] };
    const sixth = (name: string, audio: unknown, duration: number, resolved: object, rest: object) => {
      const p = project(name, { 'audio/take.wav': rec6, 'audio/music.wav': music6, 'video.json': JSON.stringify({ fps: 30, duration, audio }) }, words6);
      mixOf(path.join(p, 'videos', 'v'), resolved, rest);
      return at(p, ['check', '--video', 'v', '--full']);
    };
    // (1) the recording used twice (a second at 0 from 0, a second at 4 from 3; the record's layer, mix.py's first
    // match, voice[0]): the mix's 4-5 s played alone at 0 s plays "Second.", so subtitles are asked for
    const y1 = sixth('sixth-twice', [{ file: 'audio/mix.wav', at: 0, from: 4, dur: 1 }], 2, { duration: 5, voice: [{ file: 'videos/v/audio/take.wav', at: 0, from: 0, end: 1, gain_db: 0 },
      { file: 'videos/v/audio/take.wav', at: 4, from: 3, end: 5, gain_db: 0 }], music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0 } } },
    { inputs: { 'videos/v/audio/take.wav': rec6Sha }, plan: { voice: [{ file: 'audio/take.wav', at: 0, dur: 1 }, { file: 'audio/take.wav', at: 4, from: 3, dur: 1 }] } });
    expect('check --full: the second use of one recording in the mix, played alone, is narration heard, so subtitles are asked for',
      y1.code === 1 && /FAIL\s+package\s+no subtitles/.test(y1.out), y1.out);
    // (2) the recording as music, trimmed (at 4 from 3 for 1 s), the video the mix's first 3 s: the lyric the trim cut
    // isn't heard, so none are asked for
    const y2 = sixth('sixth-song', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 3 }], 3, { duration: 5, voice: [], music: { file: 'videos/v/audio/take.wav', at: 4, from: 3, end: 5 },
      timing_data: { 'words.json': { layer: 'music', shift_s: 1 } } }, { inputs: { 'videos/v/audio/take.wav': rec6Sha }, plan: { music: { file: 'audio/take.wav', at: 4, from: 3, dur: 1 } } });
    expect('check --full: a lyric the mix\'s trim of the song cut isn\'t heard, so no subtitles are asked for', y2.code === 0 && !/no subtitles/.test(y2.out), y2.out);
    // (3) a music-only mix (layer null: it read data/words.json, never played the recording) for 2 s, then the
    // recording's 1-2.5 s (between its words) at 3 s: no narration heard, so none are asked for
    const y3 = sixth('sixth-musiconly', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/take.wav', at: 3, from: 1, dur: 1.5 }], 5,
      { duration: 5, voice: [], music: { file: 'videos/v/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
      { inputs: { 'videos/v/audio/music.wav': new Bun.CryptoHasher('sha256').update(music6).digest('hex') }, plan: { music: { file: 'audio/music.wav' } } });
    expect('check --full: a mix that never played the recording, beside the recording itself, hears none of its words over the music, so no subtitles are asked for',
      y3.code === 0 && !/no subtitles/.test(y3.out), y3.out);
    // codex's seventh review of ec9d1e6 (6): before a render, the video ends where render.ts will end it, in whole
    // frames (round(length x fps)): 4.015 s at 30 fps is 120 frames, ending at 4.000 s, so a word at 4.005 s is never
    // heard and no subtitles are asked for; 3.987 s is 120 frames too, so one at 3.990 s is heard and they are
    const endsAt = (name: string, duration: number, start: number) => at(project(name, { 'video.json': JSON.stringify({ fps: 30, duration, audio: null }) },
      { lines: [{ text: 'End.', words: [{ w: 'End.', start, end: start + 0.3 }] }] }), ['check', '--video', 'v', '--full']);
    const z1 = endsAt('frames-late', 4.015, 4.005), z2 = endsAt('frames-early', 3.987, 3.99);
    expect('check --full: the video ends where its render will (4.015 s at 30 fps: 4.000 s): a word at 4.005 s needs no subtitles; one at 3.990 s of a 3.987 s video needs them',
      z1.code === 0 && !/no subtitles/.test(z1.out) && z2.code === 1 && /FAIL\s+package\s+no subtitles/.test(z2.out), z1.out + z2.out);
    // codex's eighth review of 6436061 (4): no duration, one segment at 0 for 49/48 s at 24 fps: the engine's length
    // is 1.0208333333333333 s, 24.5 frames, the render's 25 (ending at 1.042 s), so a word at 1.005 s, inside the
    // segment (to 1.020833 s), is heard and subtitles are asked for (rounded to 1.020833 s first: 24 frames, none)
    const z3 = at(project('frames-48', { 'video.json': JSON.stringify({ fps: 24, audio: [{ file: 'audio/narration.wav', at: 0, from: 0, dur: 49 / 48 }] }), 'audio/narration.wav': 'a stand-in narration' },
      { audio: 'audio/narration.wav', lines: [{ text: 'Late.', words: [{ w: 'Late.', start: 1.005, end: 1.02 }] }] }), ['check', '--video', 'v', '--full']);
    expect('check --full: a segment at 0 for 49/48 s at 24 fps ends the video at 25 frames, as the render does: a word at 1.005 s needs subtitles',
      z3.code === 1 && /FAIL\s+package\s+no subtitles/.test(z3.out), z3.out);
    // codex's eighth review (3): a fresh music-only mix (layer null) played from 0 at 1 s for 1.5 s, then other/mix.wav
    // at 3 s, the words naming a bare "mix.wav" (no file there, no sha256): where they are heard can't be told, so
    // --full fails for it (the reason the subtitles can't be judged, not a missing file), a warning without --full; a
    // path naming one asks for subtitles
    const amb = (name: string, audio: string) => {
      const p = project(name, { 'video.json': JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1.5 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }),
        'audio/music.wav': music6, 'other/mix.wav': 'another mix, its words' }, { audio, lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] });
      mixOf(path.join(p, 'videos', 'v'), { duration: 5, voice: [], music: { file: 'videos/v/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
        { inputs: { 'videos/v/audio/music.wav': new Bun.CryptoHasher('sha256').update(music6).digest('hex') }, plan: { music: { file: 'audio/music.wav' } } });
      return p;
    };
    const ap = amb('ambiguous', 'mix.wav'), a1 = at(ap, ['check', '--video', 'v', '--full']), a2 = at(ap, ['check', '--video', 'v']);
    const a3 = at(amb('ambiguous-path', 'other/mix.wav'), ['check', '--video', 'v', '--full']);
    const unsure = String.raw`\s+subtitles\s+where the narration \(videos\/v\/data\/words\.json\) is heard can't be told, so the subtitles can't be judged[^\n]*the recording the words were timed on \(mix\.wav\) isn't there and no sha256 says what it was[^\n]*audioSha256`;
    expect('check: words naming a name two played files share: --full fails, saying where the narration is heard can\'t be told (no "no subtitles" besides); a warning without --full; a path naming one asks for subtitles',
      a1.code === 1 && new RegExp(`FAIL${unsure}`).test(a1.out) && !/no subtitles/.test(a1.out) && a2.code === 0 && new RegExp(`warn${unsure}`).test(a2.out)
      && a3.code === 1 && /FAIL\s+package\s+no subtitles/.test(a3.out) && !/can't be told/.test(a3.out), [a1.out, a2.out, a3.out].join('\n'));
    // codex's ninth review of 8f7dec2 (2): the words name audio/take.wav with no audioSha256, the mix (its record made
    // from these words) places take.wav at 0.5 s, and take.wav has been renamed since; the video plays the mix from
    // 0.9 s, which holds the word's last 0.4 s ("Hello.", 0.2-0.8 s in take.wav): narration heard, so --full asks for
    // subtitles (it once read the words at video time, found none heard, and passed without them)
    const take9 = Buffer.from('a stand-in for the take, its sound at 0.2-0.8 s');
    const rp9 = project('ninth-renamed', { 'video.json': JSON.stringify({ fps: 30, duration: 1.6, audio: [{ file: 'audio/mix.wav', at: 0, from: 0.9, dur: 1.6 }] }), 'audio/take-old.wav': take9 },
      { audio: 'audio/take.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] });
    mixOf(path.join(rp9, 'videos', 'v'), { duration: 2.5, voice: [{ file: 'videos/v/audio/take.wav', at: 0.5, from: 0, end: 2, gain_db: 0, at_samples: 24000, from_samples: 0, end_samples: 96000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
    { inputs: { 'videos/v/audio/take.wav': new Bun.CryptoHasher('sha256').update(take9).digest('hex') }, plan: { voice: [{ file: 'audio/take.wav', at: 0.5 }], duration: 2.5 } });
    const t9 = at(rp9, ['check', '--video', 'v', '--full']);
    expect('check --full: words naming a take renamed since the mix are where the mix\'s record placed it: the mix from 0.9 s holds the word\'s last 0.4 s, so subtitles are asked for',
      t9.code === 1 && /FAIL\s+package\s+no subtitles/.test(t9.out), t9.out);

    // claude's review of 1dacef3: in a brand-new project youtube.ts srt said its file was "as before 0.24.0", and that
    // subtitles.ts writes a new one to languages/en/ (it rewrites youtube/'s in place). Each message is true now
    const np = project('fresh', {}), nv = path.join(np, 'videos', 'v');
    const n1 = at(np, ['srt', '--video', 'v', '--lang', 'en']), n2 = at(np, ['srt', '--video', 'v', '--lang', 'en']);
    const n3 = Bun.spawnSync(['bun', path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts'), '--video', 'v', '--lang', 'en'], { cwd: np, stdout: 'pipe', stderr: 'pipe' });
    const n3out = n3.stdout.toString() + n3.stderr.toString();
    const inPlace = /videos\/v\/youtube\/subtitles\.en\.srt holds the video's own subtitles while videos\/v\/languages\/en\/ has none, so it is rewritten there, in place/;
    expect('srt: in a new project youtube.ts srt says where it writes the video\'s own subtitles and what subtitles.ts then does, true of a new project',
      n1.code === 0 && /youtube\.ts srt writes the video's own subtitles where it always has, videos\/v\/youtube\/subtitles\.en\.srt, while videos\/v\/languages\/en\/ has none; subtitles\.ts, run directly, rewrites that file in place while it is there/.test(n1.out)
      && n2.code === 0 && inPlace.test(n2.out) && n3.exitCode === 0 && inPlace.test(n3out) && existsSync(path.join(nv, 'youtube', 'subtitles.en.srt')) && !existsSync(path.join(nv, 'languages', 'en', 'subtitles.en.srt'))
      && ![n1.out, n2.out, n3out].some((o) => /0\.24\.0|writes a new one/.test(o)), [n1.out, n2.out, n3out].join('\n'));

    // codex's eighteenth review: languages/en/ a junction to youtube/ makes languages/en/subtitles.en.srt and
    // youtube/subtitles.en.srt one file, and check called them two copies, "delete the other": the one there is. One
    // file now, checked once; and youtube/es/ a junction to languages/es/ (its translation there) names no older copy
    const kp = project('linked-own', { 'youtube/subtitles.en.srt': srt('Our garden blooms.') }), kv = path.join(kp, 'videos', 'v');
    mkdirSync(path.join(kv, 'languages'), { recursive: true });
    symlinkSync(path.join(kv, 'youtube'), path.join(kv, 'languages', 'en'), 'junction');
    const lk1 = at(kp, ['check', '--video', 'v', '--full']);
    const qp = project('linked-language', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'languages/es/narration.txt': 'Nuestro jardín florece.\n',
      'languages/es/title.txt': 'Un jardín\n', 'languages/es/description.txt': 'Sobre un jardín.\n', 'languages/es/subtitles.es.srt': srt('Nuestro jardín florece.') }), qv = path.join(qp, 'videos', 'v');
    symlinkSync(path.join(qv, 'languages', 'es'), path.join(qv, 'youtube', 'es'), 'junction');
    const lq1 = at(qp, ['check', '--video', 'v', '--full']);
    expect('check: a linked folder makes two paths one file: never "two copies" or "an older copy" to delete, and it is checked once',
      !/two copies|older copy|delete/.test(lk1.out) && (lk1.out.match(/ok\s+subtitles\.en\.srt/g) ?? []).length === 1
      && !/older copy|delete/.test(lq1.out) && /ok\s+subtitles\.es\.srt/.test(lq1.out), lk1.out + lq1.out);
    // (two files, the older reached through youtube/ a junction out of the video's folder, as to another video's: two
    // copies, the current one named to upload, and the older never one to delete, since it may be another's; nor
    // checked as one to upload)
    const lop = project('linked-away', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') }), lov = path.join(lop, 'videos', 'v');
    renameSync(path.join(lov, 'youtube'), path.join(lop, 'shared-yt'));
    symlinkSync(path.join(lop, 'shared-yt'), path.join(lov, 'youtube'), 'junction');
    const lo1 = at(lop, ['check', '--video', 'v', '--full']);
    expect('check: an older copy through a linked folder out of the video\'s: two copies, upload the current one, the other left as it may be another\'s',
      /two copies[^\n]*upload languages\/en\/subtitles\.en\.srt and leave the other: its path goes through videos\/v\/youtube, a link to shared-yt, so it may be another's/.test(lo1.out) && !/delete/.test(lo1.out)
      && (lo1.out.match(/ok\s+subtitles\.en\.srt/g) ?? []).length === 1, lo1.out);
    // (languages/es/ a junction to youtube/: the older youtube/subtitles.en.srt, reached as languages/es/'s too, was
    // checked as a second English file to upload. An older copy by any path is never one. And since codex's
    // twentieth review it is called one to delete only when plainly the video's own: a link leads to its folder, so
    // it is left, the link named)
    const lep = project('linked-es-older', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') }), lev = path.join(lep, 'videos', 'v');
    symlinkSync(path.join(lev, 'youtube'), path.join(lev, 'languages', 'es'), 'junction');
    const le1 = at(lep, ['check', '--video', 'v', '--full']);
    expect('check: an older copy reached through another language\'s linked folder is still the older copy, never checked as one to upload, and left, the link named',
      /two copies[^\n]*leave the other: videos\/v\/languages\/es is a link to videos\/v\/youtube, a folder it is in/.test(le1.out) && !/delete/.test(le1.out)
      && (le1.out.match(/ok\s+subtitles\.en\.srt/g) ?? []).length === 1, le1.out);

    // codex's nineteenth review (3): videos/w/youtube/ a junction to videos/v/youtube/, which holds w's only SRT. Once
    // v has languages/en/, check for v said "delete the other": the file w uploads. A file another video's subtitles
    // are read from is never one to delete: w's link named, and w (the file is in v's folder, and w reaches it
    // through its link: what w reaches is w's)
    const cp = project('claimed-incoming', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('W speaks.') });
    const cw = path.join(cp, 'videos', 'w');
    mkdirSync(cw, { recursive: true });
    writeFileSync(path.join(cw, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    symlinkSync(path.join(cp, 'videos', 'v', 'youtube'), path.join(cw, 'youtube'), 'junction');
    const cv1 = at(cp, ['check', '--video', 'v', '--full']);
    expect('check: the older copy is the file another video uploads (its youtube/ linked to this one): upload the current one, the other left, w\'s link named, never "delete"',
      /two copies[^\n]*upload languages\/en\/subtitles\.en\.srt and leave the other: videos\/w\/youtube is a link to videos\/v\/youtube, a folder it is in, so it is read there too, as videos\/w's \(undo that link/.test(cv1.out)
      && !/delete/.test(cv1.out), cv1.out);
    // (4) an older youtube/subtitles.en.srt ("invalid") hard-linked to languages/en-US/subtitles.en-US.srt, that
    // language's upload: the filter of older copies by file identity passed the en-US file over, and check passed.
    // Only the older copy's own entry is passed over: a hard link is a file of its own, checked
    const hp = project('hardlink-older', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': 'invalid\n' }), hv = path.join(hp, 'videos', 'v');
    mkdirSync(path.join(hv, 'languages', 'en-US'), { recursive: true });
    linkSync(path.join(hv, 'youtube', 'subtitles.en.srt'), path.join(hv, 'languages', 'en-US', 'subtitles.en-US.srt'));
    const hc = at(hp, ['check', '--video', 'v']);
    expect('check: a hard link to the older copy that is another code\'s upload (en-US) is checked as its own file, and fails',
      hc.code === 1 && /FAIL\s+subtitles\.en-US\.srt/.test(hc.out) && /two copies/.test(hc.out), hc.out);

    // codex's twentieth review: an older copy is called one to delete only when it is plainly the video's own (as
    // subtitles.ts asks before it replaces or removes one). A link elsewhere among the videos to a folder it is in
    // (videos/w/languages/xx/ a junction to videos/v/) leaves it, the link and w named: what w reaches is w's
    const pa = project('plain-above', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') });
    mkdirSync(path.join(pa, 'videos', 'w', 'languages'), { recursive: true });
    writeFileSync(path.join(pa, 'videos', 'w', 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    symlinkSync(path.join(pa, 'videos', 'v'), path.join(pa, 'videos', 'w', 'languages', 'xx'), 'junction');
    const pa1 = at(pa, ['check', '--video', 'v', '--full']);
    expect('check: a link among the videos to a folder the older copy is in: two copies, the other left, w\'s link named, never "delete"',
      /two copies[^\n]*leave the other: videos\/w\/languages\/xx is a link to videos\/v, a folder it is in, so it is read there too, as videos\/w's/.test(pa1.out) && !/delete/.test(pa1.out), pa1.out);
    // (languages/en/subtitles.en.srt a file link to youtube/subtitles.en.srt: one file by two paths, never "two
    // copies" with the other to delete, which would break the link. Where links to files can be made: Windows makes
    // them only in developer mode)
    const fp = project('file-link-own', { 'youtube/subtitles.en.srt': srt('Our garden blooms.') }), fv = path.join(fp, 'videos', 'v');
    mkdirSync(path.join(fv, 'languages', 'en'), { recursive: true });
    let made = true;
    try { symlinkSync(path.join(fv, 'youtube', 'subtitles.en.srt'), path.join(fv, 'languages', 'en', 'subtitles.en.srt'), 'file'); }
    catch (e) { if ((e as { code?: string }).code === 'EPERM') made = false; else throw e; }
    if (made) {
      const fp1 = at(fp, ['check', '--video', 'v', '--full']);
      expect('check: the language\'s file a link to the older youtube/ copy: one file, checked once, never "two copies" or "delete"',
        !/two copies|delete/.test(fp1.out) && (fp1.out.match(/ok\s+subtitles\.en\.srt/g) ?? []).length === 1, fp1.out);
    } else console.log('skip  check: a file link to the older copy (this system makes no links to files: on Windows, developer mode)');

    // codex's twenty-first review: the proof walks every entry under each video, at any depth, not only the subtitle
    // places; a short's folder in another video (videos/w/shorts/teaser/ a junction to videos/v/youtube/) was missed,
    // and the older copy w reads through it called one to delete
    const sl = project('walk-shorts', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') });
    mkdirSync(path.join(sl, 'videos', 'w', 'shorts'), { recursive: true });
    writeFileSync(path.join(sl, 'videos', 'w', 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    symlinkSync(path.join(sl, 'videos', 'v', 'youtube'), path.join(sl, 'videos', 'w', 'shorts', 'teaser'), 'junction');
    const sl1 = at(sl, ['check', '--video', 'v', '--full']);
    expect('check: another video\'s short folder a junction to youtube/: two copies, the other left, w\'s link named, never "delete"',
      /two copies[^\n]*leave the other: videos\/w\/shorts\/teaser is a link to videos\/v\/youtube, a folder it is in, so it is read there too, as videos\/w's/.test(sl1.out) && !/delete/.test(sl1.out), sl1.out);
    // (and a folder there that can't be read, videos/w/languages/ holding a junction to youtube/: taken for empty, the
    // link was missed. No proof now: the deletion advice withheld, the folder and the error named. A folder made
    // unreadable to this user: its listing denied on Windows, mode 000 elsewhere; where that doesn't stop this user,
    // root, skipped)
    const readable = (d: string) => { if (process.platform === 'win32') Bun.spawnSync(['icacls', d, '/remove:d', process.env.USERNAME ?? '']); else chmodSync(d, 0o755); };
    const unreadable = (d: string) => {
      if (process.platform === 'win32') Bun.spawnSync(['icacls', d, '/deny', `${process.env.USERNAME}:(RD)`]);
      else chmodSync(d, 0);
      try { readdirSync(d); readable(d); return false; } catch { return true; }
    };
    const ur = project('walk-unread', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') }), ul = path.join(ur, 'videos', 'w', 'languages');
    mkdirSync(ul, { recursive: true });
    writeFileSync(path.join(ur, 'videos', 'w', 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    symlinkSync(path.join(ur, 'videos', 'v', 'youtube'), path.join(ul, 'en'), 'junction');
    if (unreadable(ul)) {
      let ur1 = { code: -1 as number | null, out: '' };
      try { ur1 = at(ur, ['check', '--video', 'v', '--full']); } finally { readable(ul); }
      expect('check: a folder under the videos that can\'t be read: two copies, the other left, the folder and the error named, never "delete"',
        /two copies[^\n]*leave the other: whether it is the video's own can't be told, since videos\/w\/languages couldn't be read \(E[A-Z]+: [^)]*\)/.test(ur1.out) && !/delete/.test(ur1.out), ur1.out);
    } else console.log('skip  check: a folder the proof can\'t read (this user reads every folder: root)');
    // codex's twenty-second review: a chain of links out of another video and back. videos/w/languages/ a junction to
    // shared/, and shared/en/ one to videos/v/youtube/: the walk took where w's link led and stopped, and check for v
    // said "delete the other", the file w uploads. Now a video's reach is every place its links lead to, and on
    // through the links there: what w reaches is w's. (And a folder there that can't be read is no proof)
    const cb = project('walk-chain', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') });
    const cu = project('walk-chain-unread', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') });
    for (const [p, inner] of [[cb, 'en'], [cu, path.join('locked', 'en')]] as const) {
      mkdirSync(path.join(p, 'videos', 'w'), { recursive: true });
      writeFileSync(path.join(p, 'videos', 'w', 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
      mkdirSync(path.dirname(path.join(p, 'shared', inner)), { recursive: true });
      symlinkSync(path.join(p, 'shared'), path.join(p, 'videos', 'w', 'languages'), 'junction');
      symlinkSync(path.join(p, 'videos', 'v', 'youtube'), path.join(p, 'shared', inner), 'junction');
    }
    const cb1 = at(cb, ['check', '--video', 'v', '--full']);
    expect('check: a chain of links out of another video and back to youtube/ (w\'s languages/ to shared/, shared/en/ to it): two copies, the other left, w\'s link named, never "delete"',
      /two copies[^\n]*leave the other: videos\/w\/languages\/en is a link to videos\/v\/youtube, a folder it is in, so it is read there too, as videos\/w's/.test(cb1.out) && !/delete/.test(cb1.out), cb1.out);
    const cuLocked = path.join(cu, 'shared', 'locked');
    if (unreadable(cuLocked)) {
      let cu1 = { code: -1 as number | null, out: '' };
      try { cu1 = at(cu, ['check', '--video', 'v', '--full']); } finally { readable(cuLocked); }
      expect('check: a folder that can\'t be read where another video\'s link leads: two copies, the other left, the folder by that video\'s path and the error named, never "delete"',
        /two copies[^\n]*leave the other: whether it is the video's own can't be told, since videos\/w\/languages\/locked couldn't be read \(E[A-Z]+: [^)]*\)/.test(cu1.out) && !/delete/.test(cu1.out), cu1.out);
    } else console.log('skip  check: a folder the proof can\'t read where a link leads (this user reads every folder: root)');
    // codex's twenty-third review: videos/w/shorts/teaser/k/ (empty) and .../K/ (the Kelvin sign, U+212A), two
    // folders on Windows, one name to toLowerCase: the walk read k and took K for it, missed K/captions, a junction to
    // youtube/, and check said "delete the other". A folder is told by what it is now, never by its name. (Where this
    // file system makes the two one folder, skipped)
    const kz = project('walk-kelvin', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.') });
    const kzt = path.join(kz, 'videos', 'w', 'shorts', 'teaser');
    mkdirSync(path.join(kzt, 'k'), { recursive: true });
    writeFileSync(path.join(kz, 'videos', 'w', 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
    mkdirSync(path.join(kzt, '\u212A'), { recursive: true });
    if (readdirSync(kzt).length === 2) {
      symlinkSync(path.join(kz, 'videos', 'v', 'youtube'), path.join(kzt, '\u212A', 'captions'), 'junction');
      const kz1 = at(kz, ['check', '--video', 'v', '--full']);
      expect('check: two folders whose names fold alike (k and the Kelvin sign) are both read: a junction in the second to youtube/ is seen, the other left, the link named, never "delete"',
        new RegExp(`two copies[^\\n]*leave the other: videos/w/shorts/teaser/\u212A/captions is a link to videos/v/youtube, a folder it is in, so it is read there too, as videos/w's`).test(kz1.out) && !/delete/.test(kz1.out), kz1.out);
    } else console.log('skip  check: two folders whose names fold alike (this file system makes k and the Kelvin sign one folder)');
    // and check's own list of files to check, each once: youtube/subtitles.sk.srt and youtube/subtitles.sK.srt (the
    // Kelvin sign), two files, were taken for one by their folded names, so the second was never checked and an
    // invalid one passed. Told by what each is now. (Where this file system makes the two one file, skipped)
    const kd = project('dedupe-kelvin', { 'youtube/subtitles.sk.srt': srt('Our garden blooms.'), 'youtube/subtitles.s\u212A.srt': 'invalid\n' });
    if (readdirSync(path.join(kd, 'videos', 'v', 'youtube')).filter((f) => /^subtitles\./.test(f)).length === 2) {
      const kd1 = at(kd, ['check', '--video', 'v']);
      expect('check: two subtitle files whose names only read alike (k and the Kelvin sign) are two, each checked: the invalid one fails',
        kd1.code === 1 && /FAIL\s+subtitles\.s\u212A\.srt/.test(kd1.out) && /ok\s+subtitles\.sk\.srt/.test(kd1.out), kd1.out);
    } else console.log('skip  check: two subtitle files whose names only read alike (this file system makes k and the Kelvin sign one name)');
    // codex's twenty-fourth review: a file's two names in one folder are told by name, never by what the file is. The
    // older copy, youtube/Subtitles.en.srt on disk, and youtube/backup.srt, a hard link to it: asked as
    // youtube/subtitles.en.srt, as check spells the older copy, the folder listed neither spelling, so the two names
    // were called one entry, and backup.srt, a file of its own, was passed over as that copy and never checked. (Where
    // the folder minds case, a case-sensitive Mac volume or a Windows folder set so, Subtitles.en.srt is no older copy
    // either, just a file of its own: asked of the folder here, and there each name is checked, and no copy is older)
    const hb = project('dedupe-hard-link', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/Subtitles.en.srt': srt('Old words.') });
    const hy = path.join(hb, 'videos', 'v', 'youtube');
    linkSync(path.join(hy, 'Subtitles.en.srt'), path.join(hy, 'backup.srt'));
    const hbOne = existsSync(path.join(hy, 'subtitles.en.srt')), hb1 = at(hb, ['check', '--video', 'v', '--full']);
    expect('check: a hard link beside the older copy, by a name of its own (backup.srt), is checked, not passed over as that copy (where the folder minds case, each name its own file, none older)',
      /ok\s+backup\.srt/.test(hb1.out) && (hbOne ? /two copies: youtube\/subtitles\.en\.srt is the older one/.test(hb1.out) : /ok\s+Subtitles\.en\.srt/.test(hb1.out) && !/two copies/.test(hb1.out)), hb1.out);
    // and two names of one link in two folders (a hard link to a link), its text relative, lead where each folder
    // takes them: videos/v/a/b/alias.srt to a/youtube/'s file, videos/v/z/alias.srt to the older copy. Told apart by
    // the link's own file number, the second was never met, and check said "delete the other". Each link is told by
    // its folder and its name there now. (Where no link to a file, or no hard link to one, can be made, skipped: on
    // Windows, through an adapter that reports placeholders as links, it failed before and passes)
    const hl = project('walk-hard-linked-link', { 'languages/en/subtitles.en.srt': srt('Our garden blooms.'), 'youtube/subtitles.en.srt': srt('Old words.'), 'a/youtube/subtitles.en.srt': srt('Third.') });
    const [ha, hz] = ['a/b', 'z'].map((d) => path.join(hl, 'videos', 'v', d, 'alias.srt'));
    let twins = false;
    try {
      for (const f of [ha, hz]) mkdirSync(path.dirname(f), { recursive: true });
      symlinkSync(path.join('..', 'youtube', 'subtitles.en.srt'), ha, 'file');
      linkSync(ha, hz);
      twins = lstatSync(hz).isSymbolicLink() && lstatSync(ha).ino === lstatSync(hz).ino && readFileSync(hz, 'utf8') === srt('Old words.');
    } catch {}
    if (twins) {
      const hl1 = at(hl, ['check', '--video', 'v', '--full']);
      expect('check: a link\'s second name in another folder leading to the older copy (a hard link to a relative link) is seen: the other left, that name said, never "delete"',
        /two copies[^\n]*leave the other: videos\/v\/z\/alias\.srt is a link to videos\/v\/youtube\/subtitles\.en\.srt, so it is read there too/.test(hl1.out) && !/delete/.test(hl1.out), hl1.out);
    } else console.log('skip  check: two names of one link in two folders (this system makes no link to a file, or no hard link to one: on Windows, developer mode)');

    {
      // codex's thirtieth review: check's stale subtitles, decided as subtitles.ts decides what it writes. Video v,
      // 2 s, its one word at 3 s, never heard (w, beside it, its word at 0.2 s)
      const SUBS = path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts');
      const late = (t0: number) => ({ language: 'en', source: { language: 'en' }, lines: [{ text: 'Late.', words: [{ w: 'Late.', start: t0, end: t0 + 0.8 }] }] });
      const silent = (name: string, files: Record<string, string | Buffer>) => project(name, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...files }, late(3));
      const write = (dir: string, files: Record<string, string | Buffer>) => { for (const [f, body] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), body); } };
      const subs = (p: string, args: string[]) => { const r = Bun.spawnSync(['bun', SUBS, ...args], { cwd: p, stdout: 'pipe', stderr: 'pipe' }); return { code: r.exitCode ?? -1, out: r.stdout.toString() + r.stderr.toString() }; };
      const inside = (text: string) => `1\n00:00:00,200 --> 00:00:01,200\n${text}\n`, early = inside('Late.');
      const wFiles = { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), 'data/words.json': JSON.stringify(late(0.2)), 'youtube/title.txt': 'W\n' };
      // (4) a stale file another video reaches: videos/v/languages/en/ a junction to w's, its file w's subtitles; and
      // videos/v/youtube/ a junction to w's youtube/, holding the only SRT. check called it stale, "delete this file":
      // named now with w's link, to leave, never one to delete
      const jl = silent('r30-check-linked-language', {});
      write(path.join(jl, 'videos', 'w'), { ...wFiles, 'languages/en/subtitles.en.srt': early });
      mkdirSync(path.join(jl, 'videos', 'v', 'languages'), { recursive: true });
      symlinkSync(path.join(jl, 'videos', 'w', 'languages', 'en'), path.join(jl, 'videos', 'v', 'languages', 'en'), 'junction');
      const jy = silent('r30-check-linked-youtube', {});
      renameSync(path.join(jy, 'videos', 'v', 'youtube'), path.join(jy, 'w-youtube'));
      write(path.join(jy, 'videos', 'w'), wFiles);
      rmSync(path.join(jy, 'videos', 'w', 'youtube'), { recursive: true });
      renameSync(path.join(jy, 'w-youtube'), path.join(jy, 'videos', 'w', 'youtube'));
      writeFileSync(path.join(jy, 'videos', 'w', 'youtube', 'subtitles.en.srt'), early);
      symlinkSync(path.join(jy, 'videos', 'w', 'youtube'), path.join(jy, 'videos', 'v', 'youtube'), 'junction');
      const linkedRuns = [jl, jy].flatMap((p) => [at(p, ['check', '--video', 'v']), at(p, ['check', '--video', 'v', '--full'])]);
      const jw = subs(jy, ['--video', 'v', '--lang', 'en']);
      expect('check and subtitles.ts: stale subtitles another video reaches (v\'s languages/en/ or youtube/ a junction to w\'s) are named with w, to leave, never one to delete; the writer says the same',
        linkedRuns.every((r) => /stale: subtitles\.ts writes no subtitles for en now[^\n]*\. Leave this file: [^\n]*videos\/w/.test(r.out) && !/delete/.test(r.out))
        && existsSync(path.join(jl, 'videos', 'w', 'languages', 'en', 'subtitles.en.srt')) && existsSync(path.join(jy, 'videos', 'w', 'youtube', 'subtitles.en.srt'))
        && jw.code === 2 && /\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: it is videos\/w's too/.test(jw.out) && !/yourself/.test(jw.out),
        [...linkedRuns, jw].map((r) => r.out).join('\n'));
      // (5) notes before the video's end, in the video's own language and a translation: subtitles.ts writes them (a
      // cue each), so they aren't stale (check called both stale, and failed --full). A notes line subtitles.ts can't
      // read: whether they are can't be told (that run stops, its --print too, and says why), so run it to see why,
      // then check again, never "delete"
      const np = silent('r30-check-notes', { 'languages/en/notes.tsv': '0.2\t1\tMap label\n', 'languages/es/narration.txt': 'Tarde.\n', 'languages/es/notes.tsv': '0.2\t1\tMapa\n',
        'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n' });
      const nw = [subs(np, ['--video', 'v', '--lang', 'en']), subs(np, ['--video', 'v', '--lang', 'es'])];
      const n1 = at(np, ['check', '--video', 'v']), n2 = at(np, ['check', 'videos/v/youtube/es', '--full']);
      writeFileSync(path.join(np, 'videos', 'v', 'languages', 'es', 'notes.tsv'), '0:99\t1\tMapa\n');
      const n3 = at(np, ['check', 'videos/v/youtube/es', '--full']);
      expect('check: a language\'s notes before the video\'s end give its subtitles when none of the narration is heard: not stale (the video\'s own and a translation, --full passes); a line subtitles.ts can\'t read: run it, then check again',
        nw.every((r) => r.code === 0) && /Map label/.test(readFileSync(path.join(np, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), 'utf8'))
        && !/stale/.test(n1.out) && n2.code === 0 && !/stale/.test(n2.out)
        && /warn +languages\/es\/subtitles\.es\.srt +whether these subtitles are what subtitles\.ts writes now can't be told: soundtrack's subtitles\.ts --video v --lang es --root ('[^'\n]+'|\S+) stops \(notes\.tsv line 1: time<TAB>seconds<TAB>text\)\. Run soundtrack's subtitles\.ts --video v --lang es --root ('[^'\n]+'|\S+) to see why, then check again/.test(n3.out)
        && !/delete/.test(n3.out), [...nw, n1, n2, n3].map((r) => r.out).join('\n'));
      // (6) a dub placed from an earlier translation ("Antes.", the text now "Tarde."): subtitles.ts times the
      // translation on the original then, hears nothing, writes nothing; so its file is stale (check passed it). Placed
      // from this text, the dub gives "Tarde.", but the file there, "Previous.", isn't what the writer writes: still
      // stale, and the writer stops while it is there (codex's thirty-second review: it replaced it, and check passed
      // the file before); deleted, the dub's are written, and check passes them
      const dp = silent('r30-check-old-dub', { 'languages/es/narration.txt': 'Tarde.\n', 'languages/es/subtitles.es.srt': inside('Previous.'),
        'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n',
        'dub/es/data/words-placed.json': JSON.stringify({ lines: [{ text: 'Antes.', words: [{ w: 'Antes.', start: 0.1, end: 0.9 }] }] }) });
      const d1 = subs(dp, ['--video', 'v', '--lang', 'es']), d2 = at(dp, ['check', 'videos/v/youtube/es', '--full']);
      const dKept = readFileSync(path.join(dp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') === inside('Previous.');
      writeFileSync(path.join(dp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ lines: [{ text: 'Tarde.', words: [{ w: 'Tarde.', start: 0.2, end: 1 }] }] }));
      const d3 = subs(dp, ['--video', 'v', '--lang', 'es']), d4 = at(dp, ['check', 'videos/v/youtube/es', '--full']);
      const dStill = readFileSync(path.join(dp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') === inside('Previous.');
      rmSync(path.join(dp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'));
      const d5 = subs(dp, ['--video', 'v', '--lang', 'es']), d6 = at(dp, ['check', 'videos/v/youtube/es', '--full']);
      expect('check: a dub placed from an earlier translation exempts nothing: the translation\'s file, kept by a run that hears nothing, is stale (--full fails); placed from the text, the file there isn\'t the dub\'s: still stale, kept by the writer; deleted, the dub\'s are written, and pass',
        d1.code === 2 && dKept && d2.code === 1 && /FAIL +languages\/es\/subtitles\.es\.srt +stale: subtitles\.ts writes no subtitles for es now/.test(d2.out)
        && d3.code === 2 && dStill && d4.code === 1 && /FAIL +languages\/es\/subtitles\.es\.srt +stale: these aren't what subtitles\.ts writes for es now/.test(d4.out)
        && d5.code === 0 && /Tarde\./.test(readFileSync(path.join(dp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8')) && d6.code === 0 && !/stale/.test(d6.out),
        [d1, d2, d3, d4, d5, d6].map((r) => r.out).join('\n'));
      // (8) two copies, both stale: check said "upload languages/en/subtitles.en.srt" and, below, called that file
      // stale. Whether the current one is stale is decided first now: neither is called one to upload. And a
      // translation's older youtube/es/ copy beside languages/es/'s, the same
      const tp = silent('r30-check-two-stale', { 'languages/en/subtitles.en.srt': inside('New words.'), 'youtube/subtitles.en.srt': inside('Old words.'),
        'languages/es/narration.txt': 'Tarde.\n', 'languages/es/subtitles.es.srt': inside('Nuevo.'), 'youtube/es/subtitles.es.srt': inside('Viejo.'),
        'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n' });
      const t1 = at(tp, ['check', '--video', 'v']), t2 = at(tp, ['check', 'videos/v/youtube/es']);
      expect('check: two copies of subtitles while none of the narration is heard: neither called one to upload, both stale (the video\'s own, and a translation\'s older copy)',
        /two copies[^\n]*neither is one to upload while languages\/en\/subtitles\.en\.srt is stale \(below\)/.test(t1.out) && !/upload languages\/en\/subtitles\.en\.srt/.test(t1.out)
        && /warn +languages\/en\/subtitles\.en\.srt +stale: /.test(t1.out) && /an older copy[^\n]*nor is languages\/es\/subtitles\.es\.srt, stale \(below\)/.test(t2.out)
        && !/upload languages\/es\/subtitles\.es\.srt/.test(t2.out) && /warn +languages\/es\/subtitles\.es\.srt +stale: /.test(t2.out), t1.out + t2.out);

      // codex's thirty-first review. (3) notes give a subtitle, but the file holds others: the Spanish written while
      // the English word was at 0.2 s ("Tarde.", the note "Mapa" dropped beside it), the word moved to 3 s since,
      // and an older youtube/es/ copy holding "Mapa". check took "Tarde." for the notes' and said to upload it and
      // delete the "Mapa" copy: it is stale now, never one to upload, and the writer stops while it is there;
      // deleted, it writes "Mapa", which passes
      const es = { 'languages/es/narration.txt': 'Tarde.\n', 'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n' };
      const placement = (w: string, start: number, end: number) => JSON.stringify({ lines: [{ text: w, words: [{ w, start, end }] }] });
      const mp = project('r31-check-notes-held', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...es, 'languages/es/notes.tsv': '0.2\t1\tMapa\n' }, late(0.2));
      const mv = path.join(mp, 'videos', 'v'), mes = path.join(mv, 'languages', 'es', 'subtitles.es.srt');
      const m0 = subs(mp, ['--video', 'v', '--lang', 'es']);
      writeFileSync(path.join(mv, 'data', 'words.json'), JSON.stringify(late(3)));
      writeFileSync(path.join(mv, 'youtube', 'es', 'subtitles.es.srt'), inside('Mapa'));
      const m1 = at(mp, ['check', 'videos/v/youtube/es', '--full']), m2 = subs(mp, ['--video', 'v', '--lang', 'es']);
      const mHeld = existsSync(mes) && /Tarde\./.test(readFileSync(mes, 'utf8')) && !/Mapa/.test(readFileSync(mes, 'utf8'));
      rmSync(mes);
      const m3 = subs(mp, ['--video', 'v', '--lang', 'es']), m4 = at(mp, ['check', 'videos/v/youtube/es', '--full']);
      expect('check and subtitles.ts: notes that give a subtitle don\'t vouch for a file holding others: "Tarde.", no longer heard, is stale (--full fails), never one to upload; the writer stops while it is there; deleted, it writes "Mapa", which passes',
        m0.code === 0 && m1.code === 1 && /FAIL +languages\/es\/subtitles\.es\.srt +stale: these aren't what subtitles\.ts writes for es now, and it stops while they are there: where none of the narration \(videos\/v\/data\/words\.json\) is heard, or only notes would be shown, it writes its notes, or a dub's words as it places them now, only where no file holds others/.test(m1.out)
        && !/upload languages\/es\/subtitles\.es\.srt/.test(m1.out) && /nor is languages\/es\/subtitles\.es\.srt, stale \(below\)/.test(m1.out)
        && m2.code === 2 && mHeld && m3.code === 0 && /Mapa/.test(readFileSync(mes, 'utf8')) && m4.code === 0 && !/stale/.test(m4.out)
        && /upload languages\/es\/subtitles\.es\.srt and delete this one/.test(m4.out), [m0, m1, m2, m3, m4].map((r) => r.out).join('\n'));
      // (4) a dub's placement check can't read (lines not a list, null, a word null), or a file it reads held open
      // (narration.txt, or the older youtube/es/ translation notesFileOf compares): said for that language, the rest of
      // the package checked (it stopped: "flatMap is not a function", or EBUSY), never one to delete
      const bp = silent('r31-check-unreadable', { ...es, 'languages/es/subtitles.es.srt': inside('Tarde.'), 'dub/es/data/words-placed.json': '{"lines":{}}' });
      const bPlaced = path.join(bp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json');
      const shapes = ['{"lines":{}}', 'null', '{"lines":[{"words":[null]}]}'].map((body) => { writeFileSync(bPlaced, body); return at(bp, ['check', 'videos/v/youtube/es', '--full']); });
      expect('check: a dub placement it can\'t read as one is said for its language, the package checked on, never "delete": no TypeError',
        shapes.every((r) => r.code === 0 && /ok +title\.txt/.test(r.out) && !/is not a function|TypeError/.test(r.out) && !/delete/.test(r.out)
          && /warn +languages\/es\/subtitles\.es\.srt +whether these subtitles are what subtitles\.ts writes now can't be told: soundtrack's subtitles\.ts --video v --lang es --root ('[^'\n]+'|\S+) stops \(the dub placed for es, videos\/v\/dub\/es\/data\/words-placed\.json, can't be read as a placement \(/.test(r.out)),
        shapes.map((r) => r.out).join('\n'));
      /** `f` made unreadable to this process and its children: a function that lets it go, or undefined where it
       *  can't be. */
      const hold = async (f: string): Promise<(() => Promise<void>) | undefined> => {
        let release: () => Promise<void>;
        if (process.platform === 'win32') {
          const ps = Bun.spawn(['powershell', '-NoProfile', '-Command', `$h = [System.IO.File]::Open('${f.replace(/'/g, "''")}', 'Open', 'Read', 'None'); 'ready'; [Console]::In.ReadLine() | Out-Null; $h.Dispose()`], { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' });
          const r = ps.stdout.getReader();
          let said = '';
          while (!said.includes('ready')) { const { value, done } = await r.read(); if (done) break; said += new TextDecoder().decode(value); }
          r.releaseLock();
          release = async () => { ps.stdin.end(); await ps.exited; };
        } else { chmodSync(f, 0); release = async () => chmodSync(f, 0o644); }
        try { readFileSync(f); } catch { return release; }
        await release();
        return undefined;
      };
      writeFileSync(bPlaced, placement('Tarde.', 0.2, 1));
      const lockedText = path.join(bp, 'videos', 'v', 'languages', 'es', 'narration.txt'), letGo = await hold(lockedText);
      const op = silent('r31-check-locked-older', { 'youtube/es/narration.txt': 'Tarde.\n', 'youtube/es/notes.tsv': '0.2\t1\tMapa\n', 'youtube/es/title.txt': 'Un jardín\n', 'youtube/es/description.txt': 'Sobre un jardín.\n',
        'languages/es/narration.txt': 'Tarde.\n', 'languages/es/subtitles.es.srt': inside('Mapa') });
      if (letGo) {
        let l1: { code: number; out: string } | undefined, l2: typeof l1;
        try { l1 = at(bp, ['check', 'videos/v/youtube/es', '--full']); } finally { await letGo(); }
        const letGo2 = await hold(path.join(op, 'videos', 'v', 'youtube', 'es', 'narration.txt'));
        try { l2 = at(op, ['check', 'videos/v/youtube/es', '--full']); } finally { await letGo2?.(); }
        expect('check: a file it reads to judge a language\'s subtitles held open (its narration.txt, or the older youtube/es/ translation notesFileOf compares) is said for that language, the package checked on',
          [l1!, l2!].every((r) => r.code !== 2 && !/youtube: E[A-Z]+/.test(r.out) && /ok +description\.txt/.test(r.out) && !/delete/.test(r.out)
            && /warn +languages\/es\/subtitles\.es\.srt +whether these subtitles are what subtitles\.ts writes now can't be told: [^\n]*narration\.txt couldn't be read \(E[A-Z]+\)/.test(r.out)),
          [l1!, l2!].map((r) => r.out).join('\n'));
      } else console.log('skip  check: a file it reads held open (nothing here keeps this user from reading a file: root)');
      // (5) a dub's word in the video by subtitles.ts's rule (heard.ts's heardIn: a microsecond inside, its end too):
      // "Tarde." placed at 1.5 s in a video of 1.5000005 s, or ending at 0 s, gives no subtitle, so a file holding
      // "Tarde." is stale (check passed it, its start before the end)
      const ip = silent('r31-check-dub-edge', { ...es, 'languages/es/subtitles.es.srt': inside('Tarde.'), 'dub/es/data/words-placed.json': placement('Tarde.', 1.5, 1.9) });
      const i1 = subs(ip, ['--video', 'v', '--lang', 'es', '--duration', '1.5000005']);
      const i2 = at(ip, ['check', 'videos/v/youtube/es', '--full', '--duration', '1.5000005']), i3 = at(ip, ['check', 'videos/v/youtube/es', '--full', '--duration', '1.5']);
      writeFileSync(path.join(ip, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), placement('Tarde.', -0.4, 0));
      const i4 = subs(ip, ['--video', 'v', '--lang', 'es']), i5 = at(ip, ['check', 'videos/v/youtube/es', '--full']);
      const staleEs = /FAIL +languages\/es\/subtitles\.es\.srt +stale: /;
      expect('check: a placed dub word a microsecond inside the end, or ending at 0 s, gives no subtitle, as subtitles.ts has it: the file holding it is stale',
        i1.code === 2 && i4.code === 2 && [i2, i3, i5].every((r) => r.code === 1 && staleEs.test(r.out)), [i1, i2, i3, i4, i5].map((r) => r.out).join('\n'));
      // (6) an export of its own (alternate.srt, written from notes given with --notes), and an older copy of it in
      // youtube/es/: judged by nothing of the language's own inputs, so called the one to upload, no finding "below"
      const xp = silent('r31-check-custom', { ...es });
      writeFileSync(path.join(xp, 'labels.tsv'), '0.2\t1\tMapa\n');
      const x1 = subs(xp, ['--video', 'v', '--lang', 'es', '--notes', 'labels.tsv', '--out', 'videos/v/languages/es/alternate.srt']);
      writeFileSync(path.join(xp, 'videos', 'v', 'youtube', 'es', 'alternate.srt'), inside('Older.'));
      const x2 = at(xp, ['check', 'videos/v/youtube/es', '--full']);
      expect('check: an export of its own (alternate.srt) beside an older copy is not judged by the language\'s own notes: upload it, delete the other, no finding "below"',
        x1.code === 0 && /Mapa/.test(readFileSync(path.join(xp, 'videos', 'v', 'languages', 'es', 'alternate.srt'), 'utf8')) && x2.code === 0
        && /an older copy[^\n]*upload languages\/es\/alternate\.srt and delete this one/.test(x2.out) && !/below|nor is/.test(x2.out), x1.out + x2.out);
      // (7) where the narration is heard can't be told (takes/B.wav played, takes/ empty, the words naming
      // takes/b.wav): check said to upload languages/en/'s copy and that the timing can't be judged. Three states now:
      // whether it is stale can't be told, so neither copy is called one to upload or to delete
      const up = project('r31-check-unsure', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'takes/B.wav', at: 1, from: 0, dur: 1 }] }),
        'languages/en/subtitles.en.srt': inside('New words.'), 'youtube/subtitles.en.srt': inside('Old words.') }, { ...late(0.2), audio: 'takes/b.wav' });
      mkdirSync(path.join(up, 'videos', 'v', 'takes'), { recursive: true });
      const u1 = at(up, ['check', '--video', 'v']);
      expect('check: where the narration is heard can\'t be told, two copies: neither is called one to upload or to delete, keep both',
        /where the narration \(videos\/v\/data\/words\.json\) is heard can't be told/.test(u1.out) && /two copies[^\n]*can't be told yet[^\n]*keep both until it can/.test(u1.out)
        && !/upload languages\/en\/subtitles\.en\.srt|delete the other/.test(u1.out), u1.out);

      // codex's thirty-second review: none of the narration heard, check compares a language's subtitles with what
      // subtitles.ts writes then, its --print, byte for byte, rather than with its own reading of the notes and the dub
      // (a cue's text in a set, a substring of the dub's words, any "-->" for a time line). Each file below passed, or
      // was called one to upload; each is stale now, and the writer stops while it is there
      const esFile = (p: string) => path.join(p, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), enFile = (p: string) => path.join(p, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt');
      const staleNow = /FAIL +languages\/es\/subtitles\.es\.srt +stale: these aren't what subtitles\.ts writes for es now/;
      // (1) the dub placed from the text ("Tarde." at 0.4-1.5 s) over "Antes.": check said the writer stops, and it
      // replaced it (exit 0), and check passed it then. Stale, kept; deleted, written, and it passes
      const dubP = silent('r32-check-dub', { ...es, 'languages/es/subtitles.es.srt': inside('Antes.'), 'dub/es/data/words-placed.json': placement('Tarde.', 0.4, 1.5) });
      const dc1 = at(dubP, ['check', 'videos/v/youtube/es', '--full']), dw1 = subs(dubP, ['--video', 'v', '--lang', 'es']), dubKept = readFileSync(esFile(dubP), 'utf8') === inside('Antes.');
      const dc2 = at(dubP, ['check', 'videos/v/youtube/es', '--full']);
      rmSync(esFile(dubP));
      const dw2 = subs(dubP, ['--video', 'v', '--lang', 'es']), dc3 = at(dubP, ['check', 'videos/v/youtube/es', '--full']);
      expect('check and subtitles.ts: a placed dub over other subtitles, none of the original heard: stale (--full fails), the writer keeps them (exit 2), still stale; deleted, the dub\'s are written, and pass',
        dc1.code === 1 && staleNow.test(dc1.out) && dw1.code === 2 && dubKept && dc2.code === 1 && staleNow.test(dc2.out)
        && dw2.code === 0 && /Tarde\./.test(readFileSync(esFile(dubP), 'utf8')) && dc3.code === 0 && !/stale/.test(dc3.out), [dc1, dw1, dc2, dw2, dc3].map((r) => r.out).join('\n'));
      // (2) "Go." at 0.2 s and a note "Go." at 2.5 s, written (two cues); the word moved to 6 s in the 4 s video, and
      // youtube/subtitles.en.srt, "Backup.", beside them: check said to upload the two cues and delete the backup, and
      // the writer replaced them with the note alone. (3) "Now here." and a note "Nowhere." there, the same. (4)
      // "Different." and a note "Start" there, the transcript then emptied (no word timed): the same
      const said = (text: string, t: number) => ({ language: 'en', source: { language: 'en' }, lines: [{ text, words: [{ w: text, start: t, end: t + 0.7 }] }] });
      const four = (name: string, text: string, note: string, after: object = said(text, 6)) => {
        const p = project(name, { 'video.json': JSON.stringify({ fps: 30, duration: 4, audio: null }), 'languages/en/notes.tsv': note }, said(text, 0.2));
        const w = subs(p, ['--video', 'v', '--lang', 'en']), body = existsSync(enFile(p)) ? readFileSync(enFile(p), 'utf8') : '';
        writeFileSync(path.join(p, 'videos', 'v', 'data', 'words.json'), JSON.stringify(after));
        return { p, w, body };
      };
      const go = four('r32-check-go', 'Go.', '2.5\t1\tGo.\n'), nh = four('r32-check-now-here', 'Now here.', '0.2\t1\tNowhere.\n');
      const em = four('r32-check-empty', 'Different.', '0.2\t1\tStart\n', { language: 'en', source: { language: 'en' }, lines: [] });
      writeFileSync(path.join(go.p, 'videos', 'v', 'youtube', 'subtitles.en.srt'), inside('Backup.'));
      const gc = at(go.p, ['check', '--video', 'v']), gw = subs(go.p, ['--video', 'v', '--lang', 'en']), nc = at(nh.p, ['check', '--video', 'v', '--full']), nhW = subs(nh.p, ['--video', 'v', '--lang', 'en']);
      const ec = at(em.p, ['check', '--video', 'v', '--full']), ew = subs(em.p, ['--video', 'v', '--lang', 'en']);
      expect('check and subtitles.ts: notes alone don\'t vouch for spoken cues saying the same ("Go." twice, one note), the same letters ("Now here.", a note "Nowhere."), or any, the transcript emptied: stale, never one to upload, the writer keeps them',
        go.w.code === 0 && (go.body.match(/Go\./g) ?? []).length === 2 && /two copies[^\n]*neither is one to upload while languages\/en\/subtitles\.en\.srt is stale \(below\)/.test(gc.out)
        && !/upload languages\/en\/subtitles\.en\.srt/.test(gc.out) && gw.code === 2 && readFileSync(enFile(go.p), 'utf8') === go.body
        && nh.w.code === 0 && /Now here\./.test(nh.body) && nc.code === 1 && /FAIL +languages\/en\/subtitles\.en\.srt +stale: these aren't what subtitles\.ts writes for en now/.test(nc.out)
        && nhW.code === 2 && readFileSync(enFile(nh.p), 'utf8') === nh.body
        && em.w.code === 0 && /Different\./.test(em.body) && ec.code === 1 && /FAIL +languages\/en\/subtitles\.en\.srt +stale: these aren't what subtitles\.ts writes for en now/.test(ec.out)
        && ew.code === 2 && readFileSync(enFile(em.p), 'utf8') === em.body, [go.w, gc, gw, nh.w, nc, nhW, em.w, ec, ew].map((r) => r.out).join('\n'));
      // (4) a dub "No entre." placed from the text: "entre." (and "entre." then "No", in two cues) passed, and was
      // called the one to upload over the older youtube/es/ copy, "No entre."; stale now. The writer gives "No entre."
      // at 0.2 s, which passes, and the older copy is the one to delete
      const negation = JSON.stringify({ lines: [{ text: 'No entre.', words: [{ w: 'No', start: 0.2, end: 0.45 }, { w: 'entre.', start: 0.5, end: 1.3 }] }] });
      const negP = silent('r32-check-negation', { ...es, 'languages/es/narration.txt': 'No entre.\n', 'dub/es/data/words-placed.json': negation, 'languages/es/subtitles.es.srt': inside('entre.'), 'youtube/es/subtitles.es.srt': inside('No entre.') });
      const nc1 = at(negP, ['check', 'videos/v/youtube/es', '--full']);
      writeFileSync(esFile(negP), '1\n00:00:00,200 --> 00:00:00,700\nentre.\n\n2\n00:00:00,700 --> 00:00:01,300\nNo\n');
      const nc2 = at(negP, ['check', 'videos/v/youtube/es', '--full']);
      rmSync(esFile(negP));
      const nw1 = subs(negP, ['--video', 'v', '--lang', 'es']), nc3 = at(negP, ['check', 'videos/v/youtube/es', '--full']);
      expect('check: a dub\'s words with one left out ("entre.") or out of order ("entre." then "No") are stale, never the one to upload over "No entre."; written by subtitles.ts, "No entre." passes, the older copy to delete',
        [nc1, nc2].every((r) => r.code === 1 && staleNow.test(r.out) && /nor is languages\/es\/subtitles\.es\.srt, stale \(below\)/.test(r.out) && !/upload languages\/es\/subtitles\.es\.srt/.test(r.out))
        && nw1.code === 0 && /^1\n00:00:00,200 --> [^\n]*\nNo entre\.\n$/.test(readFileSync(esFile(negP), 'utf8')) && nc3.code === 0 && /upload languages\/es\/subtitles\.es\.srt and delete this one/.test(nc3.out),
        [nc1, nc2, nw1, nc3].map((r) => r.out).join('\n'));
      // (5) notes subtitles.ts doesn't place: "Mapa" at 0 s and "Madrid" at 0.2 s (no room left for it), "Madrid" in
      // the file: check passed it, and called it the one to upload over the older "Mapa"; stale. (6) a "time line" that
      // is none ("old --> private", "00:99:01,000 --> 00:99:02,000") above "Mapa": check failed its format and still
      // called it the one to upload, and the writer replaced it; stale, kept
      const roomP = silent('r32-check-notes-room', { ...es, 'languages/es/notes.tsv': '0\t1\tMapa\n0.2\t1\tMadrid\n', 'languages/es/subtitles.es.srt': inside('Madrid'), 'youtube/es/subtitles.es.srt': inside('Mapa') });
      const mc = at(roomP, ['check', 'videos/v/youtube/es', '--full']), mw = subs(roomP, ['--video', 'v', '--lang', 'es']), mf = subs(roomP, ['--video', 'v', '--lang', 'es', '--out', 'fresh.srt']);
      const lines = ['1\nold --> private\nMapa\n', '1\n00:99:01,000 --> 00:99:02,000\nMapa\n'].map((body, i) => {
        const p = silent(`r32-check-time-line-${i}`, { ...es, 'languages/es/notes.tsv': '0.2\t1\tMapa\n', 'languages/es/subtitles.es.srt': body, 'youtube/es/subtitles.es.srt': inside('Mapa') });
        return { c: at(p, ['check', 'videos/v/youtube/es', '--full']), w: subs(p, ['--video', 'v', '--lang', 'es']), kept: readFileSync(esFile(p), 'utf8') === body };
      });
      expect('check and subtitles.ts: a note subtitles.ts has no room for ("Madrid"), or a time line that is none, is stale, never the one to upload; the writer keeps it (exit 2)',
        mc.code === 1 && staleNow.test(mc.out) && !/upload languages\/es\/subtitles\.es\.srt/.test(mc.out) && mw.code === 2 && readFileSync(esFile(roomP), 'utf8') === inside('Madrid')
        && mf.code === 0 && /Mapa/.test(readFileSync(path.join(roomP, 'fresh.srt'), 'utf8')) && !/Madrid/.test(readFileSync(path.join(roomP, 'fresh.srt'), 'utf8'))
        && lines.every((x) => x.c.code === 1 && staleNow.test(x.c.out) && !/upload languages\/es\/subtitles\.es\.srt/.test(x.c.out) && x.w.code === 2 && x.kept),
        [mc, mw, mf, ...lines.flatMap((x) => [x.c, x.w])].map((r) => r.out).join('\n'));
      // (G) the language's subtitles held open: check stopped, exit 2, EBUSY. Said for that language now (a failure
      // with --full: what it holds can't be checked, codex's thirty-third review), the rest checked, never one to
      // delete
      const lp = silent('r32-check-locked-srt', { ...es, 'languages/es/notes.tsv': '0.2\t1\tMapa\n' });
      subs(lp, ['--video', 'v', '--lang', 'es']);
      const letSrtGo = await hold(esFile(lp));
      if (letSrtGo) {
        let lc: { code: number; out: string } | undefined;
        try { lc = at(lp, ['check', 'videos/v/youtube/es', '--full']); } finally { await letSrtGo(); }
        expect('check: the language\'s subtitles held open are said for that language (couldn\'t be read: a failure with --full), the rest checked, never one to delete: no EBUSY exit',
          lc!.code === 1 && !/youtube: E[A-Z]+/.test(lc!.out) && /ok +description\.txt/.test(lc!.out) && /FAIL +subtitles\.es\.srt +couldn't be read \(E[A-Z]+\)/.test(lc!.out)
          && !/ok +package/.test(lc!.out) && !/delete/.test(lc!.out), lc!.out);
      } else console.log('skip  check: the language\'s subtitles held open (nothing here keeps this user from reading a file: root)');

      // codex's thirty-third review. Check decides from subtitles.ts --print alone: 0, current; 4 (its run keeps a file
      // unless it holds the same bytes), current only so; 3, stale; 2, can't be told
      let made = 0;
      const fresh = (dur: number, files: Record<string, string | Buffer>, words: object) => project(`r33-check-${++made}`, { 'video.json': JSON.stringify({ fps: 30, duration: dur, audio: null }), ...files }, words);
      // (1) the original heard ("Late." at 0.2 s in a 5 s video), the dub placed ("Tarde." at 3 s), a note "Mapa":
      // written. The dub moved past the end, and an older youtube/es/ copy, "Backup.": --print gave the note alone,
      // exit 0, and check called the file there, the dub's words, the one to upload, the backup to delete (the writer
      // replaced it). Stale now, neither called one to upload
      const qd = fresh(5, { ...es, 'languages/es/notes.tsv': '0.2\t1\tMapa\n', 'dub/es/data/words-placed.json': placement('Tarde.', 3, 3.8) }, late(0.2));
      const qd0 = subs(qd, ['--video', 'v', '--lang', 'es']);
      writeFileSync(path.join(qd, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), placement('Tarde.', 6, 6.8));
      writeFileSync(path.join(qd, 'videos', 'v', 'youtube', 'es', 'subtitles.es.srt'), inside('Backup.'));
      const qd1 = at(qd, ['check', 'videos/v/youtube/es', '--full']);
      const notWrittenNow = /FAIL +languages\/es\/subtitles\.es\.srt +stale: these aren't what subtitles\.ts writes for es now, and it stops while they are there/;
      expect('check: the original heard, the dub it follows moved past the end: the file holding the dub\'s words is stale (--full fails), never one to upload over the older copy',
        qd0.code === 0 && /Tarde\./.test(readFileSync(esFile(qd), 'utf8')) && qd1.code === 1 && notWrittenNow.test(qd1.out)
        && /nor is languages\/es\/subtitles\.es\.srt, stale \(below\)/.test(qd1.out) && !/upload languages\/es\/subtitles\.es\.srt/.test(qd1.out), qd0.out + qd1.out);
      // (2) "Late." at 0.2 s in a 2 s video, written; then a note "Map", the words a blank one at 0.2 s (" ", "", a
      // line break) and "Late." at 3 s, and youtube/subtitles.en.srt, "Backup.": the blank word counted as heard, and
      // check said to upload the old "Late." and delete the backup. Stale now, neither called one to upload (the
      // backup, no longer written once languages/en/'s is there, still one to delete)
      const qb = [' ', '', '\n'].map((blank) => {
        const p = fresh(2, {}, late(0.2));
        subs(p, ['--video', 'v', '--lang', 'en']);
        write(path.join(p, 'videos', 'v'), { 'languages/en/notes.tsv': '0.2\t1\tMap\n', 'youtube/subtitles.en.srt': inside('Backup.'),
          'data/words.json': JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text: 'Late.', words: [{ w: blank, start: 0.2, end: 0.5 }, { w: 'Late.', start: 3, end: 3.8 }] }] }) });
        return at(p, ['check', '--video', 'v']);
      });
      expect('check: a blank word (" ", "", a line break) is no speech: the old "Late." is stale, never one to upload over the backup',
        qb.every((r) => /two copies[^\n]*neither is one to upload while languages\/en\/subtitles\.en\.srt is stale \(below\)/.test(r.out) && !/upload languages\/en\/subtitles\.en\.srt/.test(r.out)
          && /warn +languages\/en\/subtitles\.en\.srt +stale: these aren't what subtitles\.ts writes for en now/.test(r.out)), qb.map((r) => r.out).join('\n'));
      // (3) the language's subtitles a folder (or held open, above), speech heard and the dub placed to match, a valid
      // older copy: "upload languages/es/subtitles.es.srt and delete this one", "ok package", a warning beside them.
      // The word at 3 s, no placement: "delete" both. Never called one to upload or delete now, and --full fails
      const qf = fresh(2, { ...es, 'dub/es/data/words-placed.json': placement('Tarde.', 0.2, 1), 'youtube/es/subtitles.es.srt': inside('Tarde.'), 'languages/es/subtitles.es.srt/Keep.txt': 'keep' }, late(0.2));
      const qn = fresh(2, { ...es, 'youtube/es/subtitles.es.srt': inside('Tarde.'), 'languages/es/subtitles.es.srt/Keep.txt': 'keep' }, late(3));
      const qfr = [at(qf, ['check', 'videos/v/youtube/es', '--full']), at(qn, ['check', 'videos/v/youtube/es', '--full'])];
      const qbroken = fresh(2, { ...es, 'dub/es/data/words-placed.json': placement('Tarde.', 0.2, 1), 'youtube/es/subtitles.es.srt': inside('Tarde.'), 'languages/es/subtitles.es.srt': 'broken' }, late(0.2));
      const qLet = await hold(esFile(qbroken));
      if (qLet) { try { qfr.push(at(qbroken, ['check', 'videos/v/youtube/es', '--full'])); } finally { await qLet(); } }
      else console.log('skip  check: the language\'s subtitles held open beside an older copy (nothing here keeps this user from reading a file: root)');
      expect('check: the language\'s subtitles a folder, or held open, beside a valid older copy: never called one to upload, nor the other one to delete, no "ok package"; --full fails',
        qfr.every((r) => r.code === 1 && /FAIL +subtitles\.es\.srt +(is a folder, not a subtitle file|couldn't be read \(E[A-Z]+\))/.test(r.out)
          && /whether languages\/es\/subtitles\.es\.srt is can't be told yet \([^\n]*(is a folder, not a subtitle file|couldn't be read \(E[A-Z]+\))\), so keep both until it can/.test(r.out)
          && !/upload languages|delete|ok +package/.test(r.out)) && existsSync(path.join(qf, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt', 'Keep.txt')), qfr.map((r) => r.out).join('\n'));
      // (4) youtube.ts srt --print: its notice went to stdout with the bytes (213 bytes for 38); on stderr now, stdout
      // byte for byte subtitles.ts's, nothing to print too (exit 3)
      const qw = fresh(2, {}, late(0.2)), qw3 = fresh(2, {}, late(3));
      const outOf = (p: string, cmd: string[]) => { const x = Bun.spawnSync(['bun', ...cmd], { cwd: p, stdout: 'pipe', stderr: 'pipe', env: noChrome }); return { code: x.exitCode, out: x.stdout.toString(), err: x.stderr.toString() }; };
      const qwr = [qw, qw3].map((p) => [outOf(p, [SCRIPT, 'srt', '--video', 'v', '--lang', 'en', '--print']), outOf(p, [SUBS, '--video', 'v', '--lang', 'en', '--print'])]);
      expect('youtube.ts srt --print: stdout is subtitles.ts\'s, byte for byte (the notice on stderr); nothing to print, exit 3, stdout empty, both',
        qwr[0][0].code === 0 && qwr[0][0].out === qwr[0][1].out && /Late\./.test(qwr[0][0].out) && /youtube\.ts srt is soundtrack's subtitles\.ts now/.test(qwr[0][0].err)
        && qwr[1].every((x) => x.code === 3 && x.out === ''), JSON.stringify(qwr));
      // (5) check --duration 1.5: the command it names to write them again was given without it
      const qt = fresh(2, { ...es, 'languages/es/notes.tsv': '0.2\t1.8\tMapa\n' }, late(3));
      const qt0 = subs(qt, ['--video', 'v', '--lang', 'es']), qt1 = at(qt, ['check', 'videos/v/youtube/es', '--full', '--duration', '1.5']);
      expect('check --duration: the stale finding names the command with it (soundtrack\'s subtitles.ts --video v --lang es --duration 1.5)',
        qt0.code === 0 && qt1.code === 1 && /FAIL +languages\/es\/subtitles\.es\.srt +stale: [^\n]*soundtrack's subtitles\.ts --video v --lang es --duration 1\.5\b/.test(qt1.out), qt0.out + qt1.out);
      // codex's thirty-fourth review. (1) check --root, run from another project: run through the shells, below
      // (2) where the narration is heard can't be told (the words naming takes/b.wav, not there, no sha256; audio/b.wav
      // and other/b.wav played), the Spanish dub's placement printing what languages/es/ holds, an older "Old." copy
      // in youtube/es/: no copy is called one to upload or to delete (it said "upload languages/es/subtitles.es.srt
      // and delete this one" beside "the subtitles can't be judged")
      const un = fresh(2, { ...es, 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'other/b.wav', at: 1, from: 0, dur: 1 }] }),
        'audio/b.wav': 'a stand-in for a 440 Hz take', 'other/b.wav': 'a stand-in for an 880 Hz take', 'dub/es/data/words-placed.json': placement('Tarde.', 0.2, 1) }, { ...late(0.2), audio: 'takes/b.wav' });
      const un0 = subs(un, ['--video', 'v', '--lang', 'es']);
      write(path.join(un, 'videos', 'v'), { 'youtube/es/subtitles.es.srt': inside('Old.') });
      const un1 = at(un, ['check', 'videos/v/youtube/es', '--full']);
      expect('check: where the narration is heard can\'t be told, a dub\'s print matching the language\'s subtitles: no copy called one to upload or to delete, both kept',
        un0.code === 0 && un1.code === 1 && /FAIL +subtitles +where the narration \(videos\/v\/data\/words\.json\) is heard can't be told, so the subtitles can't be judged/.test(un1.out)
        && /whether languages\/es\/subtitles\.es\.srt is can't be told yet \(the subtitles can't be judged while where the narration is heard can't be told\), so keep both until it can/.test(un1.out)
        && !/upload languages|delete this one/.test(un1.out), un0.out + un1.out);
      // (3) a folder (Keep.txt in it) where an older copy would be, the language's own subtitles current: the English
      // in youtube/, the Spanish in youtube/es/; and languages/es/alternate.srt a folder beside a readable older
      // youtube/es/alternate.srt. Never called one to upload or to delete (each folder was called one to delete, and
      // alternate.srt's one to upload, the readable export one to delete)
      const fe = fresh(2, {}, late(0.2)), fe0 = subs(fe, ['--video', 'v', '--lang', 'en']);
      write(path.join(fe, 'videos', 'v'), { 'youtube/subtitles.en.srt/Keep.txt': 'keep' });
      const fes = fresh(2, { ...es, 'youtube/es/subtitles.es.srt/Keep.txt': 'keep' }, late(0.2)), fes0 = subs(fes, ['--video', 'v', '--lang', 'es']);
      const fa = fresh(2, { ...es, 'languages/es/alternate.srt/Keep.txt': 'keep', 'youtube/es/alternate.srt': inside('Older.') }, late(0.2)), fa0 = subs(fa, ['--video', 'v', '--lang', 'es']);
      const fr = [at(fe, ['check', '--video', 'v']), at(fes, ['check', 'videos/v/youtube/es', '--full']), at(fa, ['check', 'videos/v/youtube/es', '--full'])];
      expect('check: a folder where an older copy would be (youtube/subtitles.en.srt, youtube/es/subtitles.es.srt), or an export\'s own (alternate.srt), is never called one to upload or to delete',
        [fe0, fes0, fa0].every((r) => r.code === 0) && /two copies: youtube\/subtitles\.en\.srt is the older one[^\n]*; it is a folder, not a subtitle file: leave it as it is/.test(fr[0].out)
        && /youtube\/es\/subtitles\.es\.srt +an older copy[^\n]*; it is a folder, not a subtitle file: leave it as it is/.test(fr[1].out)
        && /youtube\/es\/alternate\.srt +an older copy[^\n]*whether languages\/es\/alternate\.srt is can't be told yet \(languages\/es\/alternate\.srt is a folder, not a subtitle file\), so keep both until it can/.test(fr[2].out)
        && fr.every((r) => !/upload languages|delete (this|the other)/.test(r.out)), fr.map((r) => r.out).join('\n'));
      // codex's thirty-fifth review. (1) the command check names, run as it is shown: through bash and PowerShell,
      // soundtrack's subtitles.ts standing for bun and its path (parsed and given to Bun whole, as this test once
      // did, a $ that PowerShell expands went unseen). Each run starts with the checked project's file moved aside
      const gitBash = process.platform !== 'win32' ? Bun.which('bash') ?? '' : (() => {
        const exec = Bun.spawnSync(['git', '--exec-path'], { stdout: 'pipe', stderr: 'pipe' }).stdout.toString().trim();
        return [exec && path.resolve(exec, '..', '..', '..', 'bin', 'bash.exe'), Bun.which('bash') ?? ''].find((b) => !!b && existsSync(b) && !/[\\/](System32|WindowsApps)[\\/]/i.test(b)) ?? '';
      })();
      const pwsh = Bun.which(process.platform === 'win32' ? 'powershell' : 'pwsh') ?? '';
      let pastes = 0;
      const pasted = (said: string, cwd: string, aside: string) => {
        const m = /\brun soundtrack's subtitles\.ts (.*?) again; if it has/.exec(said);
        if (!m) return [];
        const line = `'${process.execPath}' '${SUBS}' ${m[1]}`, runs: { shell: string; code: number; out: string; after: string }[] = [];
        const after = () => (existsSync(aside) ? readFileSync(aside, 'utf8') : '(none)');
        if (gitBash) {
          rmSync(aside, { force: true });
          const f = path.join(root, `pasted-${++pastes}.sh`);
          writeFileSync(f, `${line}\n`);
          const x = Bun.spawnSync([gitBash, f], { cwd, stdout: 'pipe', stderr: 'pipe' });
          runs.push({ shell: 'bash', code: x.exitCode ?? -1, out: x.stdout.toString() + x.stderr.toString(), after: after() });
        }
        if (pwsh) {
          rmSync(aside, { force: true });
          const x = Bun.spawnSync([pwsh, '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(`& ${line}; exit $LASTEXITCODE`, 'utf16le').toString('base64')], { cwd, stdout: 'pipe', stderr: 'pipe' });
          runs.push({ shell: path.basename(pwsh), code: x.exitCode ?? -1, out: x.stdout.toString() + x.stderr.toString(), after: after() });
        }
        return runs;
      };
      if (!gitBash || !pwsh) console.log(`skip  check: the command it names, run through ${!gitBash ? 'bash' : 'PowerShell'} (not found here)`);
      // (the project checked: its notes ("Mapa", 0.2-1.8 s), "Late." at 3 s, a stale "Keep."; the other: "Otro.", its
      // word heard, "Keep." too)
      const target = { ...es, 'languages/es/notes.tsv': '0.2\t1.8\tMapa\n', 'languages/es/subtitles.es.srt': inside('Keep.') };
      const other = { 'languages/es/narration.txt': 'Otro.\n', 'youtube/es/title.txt': 'Otro jardín\n', 'youtube/es/description.txt': 'Sobre otro jardín.\n', 'languages/es/subtitles.es.srt': inside('Keep.') };
      const wrote = (runs: ReturnType<typeof pasted>, theirs: string) => runs.length > 0 && runs.every((x) => x.code === 0 && /^1\r?\n00:00:00,200 --> 00:00:01,500\r?\nMapa\r?\n/.test(x.after)) && readFileSync(esFile(theirs), 'utf8') === inside('Keep.');
      // (a) run from another project (codex's thirty-fourth review): the command keeps --root and the project checked
      const ra = fresh(2, target, late(3)), rb = fresh(2, other, late(0.2));
      const ra1 = at(rb, ['check', '--root', ra, '--video', 'v', '--duration', '1.5']), raRuns = pasted(ra1.out, rb, esFile(ra));
      expect('check --root, run from another project: the command it names, pasted into each shell from there, writes the project checked ("Mapa" to 1.5 s), the other\'s "Keep." kept',
        wrote(raRuns, rb), ra1.out + JSON.stringify(raRuns));
      // (b) Test$Cut checked beside Test, from their folder: the root in single quotes, so no shell reads $Cut (in
      // double quotes, PowerShell wrote Test's, "Keep." lost, and left Test$Cut's missing)
      const dollar = path.join(root, 'r35-dollar');
      const dc = project('r35-dollar/Test$Cut', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...target }, late(3));
      const dt = project('r35-dollar/Test', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...other }, late(0.2));
      const dcCheck = at(dollar, ['check', '--root', dc, '--video', 'v', '--duration', '1.5']), dcRuns = pasted(dcCheck.out, dollar, esFile(dc));
      expect('check --root Test$Cut, from its folder beside Test: the command it names, pasted into each shell, writes Test$Cut\'s ("Mapa" to 1.5 s), Test\'s "Keep." kept',
        wrote(dcRuns, dt) && /--root '[^'\n]*Test\$Cut'/.test(dcCheck.out), dcCheck.out + JSON.stringify(dcRuns));
      // (c) Test checked from test, in a folder that minds case: --root always, never compared with where check runs
      // (Windows' path.relative took the two for one, the command named without it wrote test's)
      const cs = path.join(root, 'r35-cased');
      mkdirSync(cs, { recursive: true });
      if (process.platform === 'win32') Bun.spawnSync(['fsutil.exe', 'file', 'setCaseSensitiveInfo', cs, 'enable'], { stdout: 'pipe', stderr: 'pipe' });
      mkdirSync(path.join(cs, 'Test')); writeFileSync(path.join(cs, 'Test', 'mark'), 'Test');
      let minds = false;
      try { mkdirSync(path.join(cs, 'test')); minds = !existsSync(path.join(cs, 'test', 'mark')); } catch {}
      if (minds) {
        const cT = project('r35-cased/Test', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...target }, late(3));
        const ct = project('r35-cased/test', { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), ...other }, late(0.2));
        const cs1 = at(ct, ['check', '--root', cT, '--video', 'v', '--duration', '1.5']), csRuns = pasted(cs1.out, ct, esFile(cT));
        expect('check --root Test, run from test in a folder that minds case: the command it names keeps --root; pasted into each shell from test, it writes Test\'s ("Mapa" to 1.5 s), test\'s "Keep." kept',
          wrote(csRuns, ct), cs1.out + JSON.stringify(csRuns));
      } else console.log('skip  check --root in a folder that minds case (none can be made here)');
      // (2) one instruction beside an older entry that isn't a file check can read (a folder, or held open), the
      // language's own subtitles stale, the video silent ("Late." at 3 s, no notes, "Keep."): that entry only to be
      // left as it is, the current file's own finding speaking for it (it said "keep both until you have seen what it
      // holds" beside "delete this file"). In youtube/es/ and, the video's own language, in youtube/
      const oe = fresh(2, { ...es, 'languages/es/subtitles.es.srt': inside('Keep.'), 'youtube/es/subtitles.es.srt/Keep.txt': 'keep' }, late(3));
      const oen = fresh(2, { 'languages/en/subtitles.en.srt': inside('Keep.'), 'youtube/subtitles.en.srt/Keep.txt': 'keep' }, late(3));
      const oel = fresh(2, { ...es, 'languages/es/subtitles.es.srt': inside('Keep.'), 'youtube/es/subtitles.es.srt': inside('Older.') }, late(3));
      const oenl = fresh(2, { 'languages/en/subtitles.en.srt': inside('Keep.'), 'youtube/subtitles.en.srt': inside('Older.') }, late(3));
      const oRuns = [{ what: 'folder', es: true, r: at(oe, ['check', 'videos/v/youtube/es', '--full']) }, { what: 'folder', es: false, r: at(oen, ['check', '--video', 'v']) }];
      for (const [p, isEs] of [[oel, true], [oenl, false]] as [string, boolean][]) {
        const older = path.join(p, 'videos', 'v', 'youtube', ...(isEs ? ['es', 'subtitles.es.srt'] : ['subtitles.en.srt']));
        const letGo = await hold(older);
        if (letGo) { try { oRuns.push({ what: 'lock', es: isEs, r: at(p, isEs ? ['check', 'videos/v/youtube/es', '--full'] : ['check', '--video', 'v']) }); } finally { await letGo(); } }
        else console.log('skip  check: an older copy held open (nothing here keeps this user from reading a file: root)');
      }
      const gone = (w: string) => (w === 'folder' ? 'is a folder, not a subtitle file' : 'couldn\'t be read \\(E[A-Z]+\\)');
      expect('check: an older entry that is a folder, or held open, beside stale subtitles in a silent video: only "leave it as it is" for it, never "keep both", the current file called stale, to delete if there is no speech',
        oRuns.length >= 2 && oRuns.every(({ what, es: isEs, r }) => new RegExp(isEs ? `youtube/es/subtitles\\.es\\.srt +an older copy[^\\n]*; it ${gone(what)}: leave it as it is\\n` : `two copies: youtube/subtitles\\.en\\.srt is the older one[^\\n]*; it ${gone(what)}: leave it as it is\\n`).test(r.out)
          && /subtitles\.e[sn]\.srt +stale: [^\n]*If the video has no speech now, delete this file/.test(r.out) && !/keep both/.test(r.out))
          && existsSync(path.join(oe, 'videos', 'v', 'youtube', 'es', 'subtitles.es.srt', 'Keep.txt')) && readFileSync(path.join(oel, 'videos', 'v', 'youtube', 'es', 'subtitles.es.srt'), 'utf8') === inside('Older.'),
        oRuns.map((x) => x.r.out).join('\n'));
    }
  }

  // shoot: a Korean face draws its characters a square wide, as the fallback does; it is still the face that draws
  const malgun = 'C:\\Windows\\Fonts\\malgunsl.ttf';
  if (existsSync(malgun)) {
    mkdirSync(path.join(root, 'pages', 'fonts'), { recursive: true });
    copyFileSync(malgun, path.join(root, 'pages', 'fonts', 'k.ttf'));
    pkg('pages', { 'ko.html': `<!doctype html><style>@font-face{font-family:'K';src:url('fonts/k.ttf')} body{margin:0;width:1280px;height:720px;background:#123} p{font:80px 'K';color:#fff;margin:80px}</style><p>구름도 진짜입니다</p>` });
    r = run(['shoot', 'pages/ko.html']);
    expect('shoot: a CJK face that has the characters isn\'t called a fallback (its glyphs, not its widths, are compared)', r.code === 0 && !/fallback|seems to lack/.test(r.out), r.out);
  } else console.log('skip  shoot: a CJK face (needs Windows\' Malgun Gothic Semilight to load as a web font)');
} finally {
  for (let i = 0; i < 20; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
