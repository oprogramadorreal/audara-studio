#!/usr/bin/env bun
// Offline render regressions: bun evals/tests/test_render_inputs.ts
// Exercise the template's actual helpers without starting Chrome, Vite or ffmpeg.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const renderer = path.resolve(import.meta.dir, '../../skills/code-video/assets/template-webgl/scripts/render.ts');
const source = readFileSync(renderer, 'utf8');
function declaration(start: string, end: string): string {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`render.ts helper not found: ${start}`);
  return source.slice(a, b + end.length);
}
const seconds = source.match(/^const PIECE_SECONDS = [^\n]+/m)?.[0];
if (!seconds) throw new Error('render.ts PIECE_SECONDS not found');
const helperSource = [
  declaration('const samePath = ', '\n};'),
  seconds,
  declaration('function planPieces(', '\n}'),
  declaration('function commentsBlanked(', '\n}'),
  declaration('function importGlobs(', '\n}'),
  declaration('function inputsFingerprint(', '\n}'),
  declaration('function shotManifests(', '\n}'),
  declaration('function draftShots(', '\n}'),
  declaration('function takes(', '\n}'),
  declaration('function finalsNeeded(', '\n}'),
  declaration('const DRAFT_SIDE = ', ';'),
  declaration('function draftSize(', '\n}'),
  declaration('function shotOfManifest(', '\n}'),
  declaration('function openedManifests(', '\n}'),
  declaration('function shotReads(', '\n}'),
  declaration('function manifestOnDisk(', '\n}'),
  declaration('let OPENED', '= {};'),
  declaration('function otherVersions(', '\n}'),
  declaration('function finalCommand(', '\n}'),
].join('\n');
const compiled = new Bun.Transpiler({ loader: 'ts' }).transformSync(helperSource);
type Piece = [number, number];
type Opened = Map<string, Record<string, unknown> | null>;
type Take = { shot: string; draft: boolean; made: boolean; is: string; needs: string; why: string };
type Helpers = {
  inputsFingerprint(browser: string, skip: string[]): string;
  importGlobs(text: string, file: string): { take: string[]; drop: string[] }[] | null;
  shotManifests(): string;
  draftShots(opened: Opened): { shot: string; dir: string; draft: boolean; tiered: boolean; pixels: number[] | null; size1x: number[] | null }[];
  takes(opened: Opened, scale: number): Take[];
  finalsNeeded(short: Take[], scale: number): string;
  draftSize(w: number, h: number): [number, number] | null;
  shotOfManifest(url: string, served: string): string | null;
  planPieces(from: number, to: number, fps: number, cuts: number[], stateful: Piece[], shutter: number): Piece[];
  /** As the run sets them once its first page opened: the shots that page opened, with their manifests. */
  open(first: Opened): void;
  otherVersions(shots: Opened): string;
  shotReads(server: string): { shots: Opened; reading: Promise<void>[]; seen(url: string, text: () => Promise<string>): void; reset(): void };
  finalCommand(drafts: string[], scale: number): string;
};
const makeHelpers = new Function('path', 'existsSync', 'lstatSync', 'readdirSync', 'readFileSync', 'PROJECT', 'Bun', 'process',
  `${compiled}\nreturn { inputsFingerprint, importGlobs, planPieces, shotManifests, draftShots, takes, finalsNeeded, draftSize, shotOfManifest, otherVersions, finalCommand, shotReads, open: (first) => { OPENED = openedManifests(first); } };`) as (...args: unknown[]) => Helpers;
const tempRoot = realpathSync(os.tmpdir());
const scratch = mkdtempSync(path.join(tempRoot, 'audara-render-inputs-test-'));
const helpers = makeHelpers(path, existsSync, lstatSync, readdirSync, readFileSync, scratch, Bun,
  { platform: process.platform, env: { CHROME_FLAGS: '' } });
const out = path.join(scratch, 'videos', 'one', 'final.mp4');
const skipped = [out, `${out}.part`, `${out}.pieces`];
const fingerprint = () => helpers.inputsFingerprint('fixture-chrome', skipped);
function write(name: string, text: string | Uint8Array) {
  const file = path.join(scratch, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}
function edit(name: string) {
  const file = path.join(scratch, name);
  writeFileSync(file, readFileSync(file, 'utf8') + '\nchanged');
}
function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
const cases: [string, () => void][] = [];
const test = (name: string, run: () => void | Promise<void>) => cases.push([name, run]);
function plan(cuts: number[], scenes: Piece[], shutter = 0.2, end = 960) {
  const pieces = helpers.planPieces(0, end, 60, cuts, scenes, shutter);
  check(pieces.length > 0 && pieces[0]![0] === 0 && pieces.at(-1)![1] === end, 'range not covered');
  for (let i = 0; i < pieces.length; i++) {
    check(pieces[i]![1] > pieces[i]![0], 'empty or reversed piece');
    if (i) check(pieces[i - 1]![1] === pieces[i]![0], 'gap or duplicate frames');
  }
  return pieces;
}
function together(pieces: Piece[], first: number, last: number) {
  check(pieces.some(([a, b]) => a <= first && b > last), `stateful frames ${first}-${last} split: ${JSON.stringify(pieces)}`);
}

// (the helpers below are taken out of render.ts by name, so a fault outside them, a */ in a doc comment that ends it
// early, would pass them all)
test('the whole of render.ts parses', () => {
  try { new Bun.Transpiler({ loader: 'ts' }).transformSync(source); }
  catch (e) {
    const first = (e as { errors?: { message: string; position?: { line: number; column: number } }[] }).errors?.[0];
    throw new Error(`render.ts doesn't parse: ${first ? `${first.message} at ${first.position?.line}:${first.position?.column}` : String(e)}`);
  }
});
test('unchanged inputs keep the same fingerprint', () => {
  check(fingerprint() === fingerprint(), 'fingerprint changed without an input edit');
});
for (const name of ['tsconfig.json', 'tsconfig.scripts.json', 'tsconfig.base.json', 'bun.lockb']) {
  test(`${name} edit invalidates resume`, () => {
    const before = fingerprint();
    edit(name);
    check(fingerprint() !== before, 'edited input was ignored');
  });
}
test('scene and other-video source edits invalidate resume', () => {
  for (const name of ['src/look.ts', 'videos/two/scenes/shared.ts']) {
    const before = fingerprint();
    edit(name);
    check(fingerprint() !== before, `${name} was ignored`);
  }
});
test('a streamed footage frame captured again invalidates resume', () => {
  const before = fingerprint();
  edit('footage/shot/full/000001.jpg');
  check(fingerprint() !== before, 'footage/ was ignored');
});
test('a shot made again shows in the shots\' manifests (what a --jobs render compares before its join); its frames alone don\'t', () => {
  write('footage/made/manifest.json', '{"frames":1,"fps":30,"dir":"g1-00000000","made":"scripts/shot.ts"}');
  write('footage/made/g1-00000000/full/000001.jpg', 'a');
  const before = helpers.shotManifests();
  check(before.includes('g1-00000000'), `manifests read: ${before}`);
  write('footage/made/g2-11111111/full/000001.jpg', 'b');
  check(helpers.shotManifests() === before, 'a version folder written before its manifest counted');
  // (what a system or another make leaves in footage/ while a render runs: none of it is a shot's manifest)
  write('footage/.DS_Store', 'x');
  write('footage/Thumbs.db', 'x');
  write('footage/another/g1-22222222/full/000001.jpg', 'c');
  check(helpers.shotManifests() === before, 'a file in footage/, or a shot\'s folder before its first manifest, counted as a shot made again');
  write('footage/another/manifest.json', '{"frames":1,"fps":30,"dir":"g1-22222222","made":"scripts/shot.ts"}');
  const both = helpers.shotManifests();
  check(both !== before, 'a shot\'s first manifest was not seen');
  rmSync(path.join(scratch, 'footage/another/manifest.json'));
  check(helpers.shotManifests() === before, 'a manifest removed was not seen');
  write('footage/made/manifest.json', '{"frames":1,"fps":30,"dir":"g2-11111111","made":"scripts/shot.ts"}');
  check(helpers.shotManifests() !== before, 'a manifest rewritten was not seen');
});
test('of the shots a page opened, a shot\'s draft is the one whose version, as the page read its manifest, has a record that says so (without a record, a manifest shot.ts wrote for a shot with two tiers: its "tier" beside the inputs\' identity and its 1x size, whatever its recipe says now); a manifest\'s own "tier" with a record or without, with its own sha256 "source" or in a recipe that has a draft now, a shot not opened, or footage shot.ts didn\'t make is not', () => {
  const shot = (name: string, manifest: object, made?: object, dir = 'g1-aaaaaaaa') => {
    write(`footage/${name}/manifest.json`, JSON.stringify({ frames: 1, fps: 30, ...manifest }));
    if (made) write(`footage/${name}/${dir}/made.json`, JSON.stringify(made));
  };
  const digest = '5b7b3fe2'.repeat(8);
  // (what shot.ts writes for a shot with two tiers: its "tier", "scale", "source" and "size1x" after the recipe's own fields)
  const tiered = (tier: string, dir = 'g1-aaaaaaaa', recipe = 'shots/x/shot.json') => ({ dir, made: 'scripts/shot.ts', recipe, tier, scale: 1, source: digest, size1x: [64, 36] });
  const recipe = (name: string, r: object) => write(`shots/${name}/shot.json`, JSON.stringify({ command: ['bun', 'draw.ts'], fps: 30, frames: 1, size: [64, 36], ...r }));
  shot('rough', tiered('draft'), { tier: 'draft' });
  shot('done', tiered('final'), { tier: 'final' });
  shot('plain', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, {});
  shot('captured', { tier: 'draft' });
  shot('unopened', tiered('draft'), { tier: 'draft' });
  shot('norecord', tiered('draft'));
  recipe('drafted', { draft: { size: 0.5 } });
  shot('drafted', tiered('draft', 'g1-aaaaaaaa', 'shots/drafted/shot.json'));
  // (a draft published, its record gone, then its recipe's draft taken out: the version on screen is still that draft)
  recipe('optedout', {});
  shot('optedout', tiered('draft', 'g1-aaaaaaaa', 'shots/optedout/shot.json'));
  // (an older shot whose own fields hold a "tier", its record gone, then its recipe given a draft: no draft made yet)
  recipe('optedin', { draft: { size: 0.5 }, manifest: { tier: 'draft' } });
  shot('optedin', { tier: 'draft', size: [64, 36], proxy: [32, 18], dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', recipe: 'shots/optedin/shot.json' });
  // (an older shot whose own fields hold a "tier", a sha256 "source" and a "size1x" of two strings: shot.ts writes numbers)
  shot('stringsize', { tier: 'draft', source: digest, size1x: ['64', '36'], dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', recipe: 'shots/stringsize/shot.json' });
  // (a draft's manifest saved again with a byte-order mark, as Windows PowerShell 5.1 writes one, its record there)
  write('footage/bommed/manifest.json', '\uFEFF' + JSON.stringify({ frames: 1, fps: 30, ...tiered('draft') }));
  write('footage/bommed/g1-aaaaaaaa/made.json', JSON.stringify({ tier: 'draft' }));
  // (an older shot whose recipe's own manifest fields hold a "tier", its record gone: no "source" of shot.ts beside it)
  shot('legacy', { title: 'rough cut', tier: 'draft', size: [64, 36], proxy: [32, 18], dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', recipe: 'shots/legacy/shot.json' });
  shot('legacysource', { tier: 'draft', source: 'clips/take2.mov', dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts' });
  // (one whose own fields hold a "tier" and its source clip's sha256, made by 0.21.0: its recipe has no draft, or is gone
  // with no 1x size beside them)
  recipe('legacydigest', { manifest: { tier: 'draft', source: digest } });
  shot('legacydigest', { tier: 'draft', source: digest, size: [64, 36], proxy: [32, 18], dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', recipe: 'shots/legacydigest/shot.json' });
  shot('nosize', { tier: 'draft', source: digest, size: [64, 36], proxy: [32, 18], dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', recipe: 'shots/nosize/shot.json' });
  // (the page read the draft's manifest; a final was published before the guard looked at the disk)
  shot('raced', tiered('draft'), { tier: 'draft' });
  shot('raced', tiered('final', 'g2-bbbbbbbb'), { tier: 'final' }, 'g2-bbbbbbbb');
  const read = new Map<string, Record<string, unknown> | null>([['rough', null], ['done', null], ['plain', null], ['captured', null], ['missing', null], ['norecord', null], ['drafted', null], ['optedout', null], ['optedin', null], ['stringsize', null], ['bommed', null],
    ['legacy', null], ['legacysource', null], ['legacydigest', null], ['nosize', null], ['raced', { frames: 1, fps: 30, ...tiered('draft') }]]);
  const got = helpers.draftShots(read).map(({ shot, dir, draft }) => ({ shot, dir, draft }));
  const want = [{ shot: 'bommed', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'done', dir: 'g1-aaaaaaaa', draft: false }, { shot: 'drafted', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'legacy', dir: 'g1-aaaaaaaa', draft: false },
    { shot: 'legacydigest', dir: 'g1-aaaaaaaa', draft: false }, { shot: 'legacysource', dir: 'g1-aaaaaaaa', draft: false },
    { shot: 'norecord', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'nosize', dir: 'g1-aaaaaaaa', draft: false }, { shot: 'optedin', dir: 'g1-aaaaaaaa', draft: false },
    { shot: 'optedout', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'plain', dir: 'g1-aaaaaaaa', draft: false },
    { shot: 'raced', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'rough', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'stringsize', dir: 'g1-aaaaaaaa', draft: false }];
  check(JSON.stringify(got) === JSON.stringify(want), `opened: ${JSON.stringify(got)}`);
  check(helpers.draftShots(new Map()).length === 0, 'a page that opened no shot');
});
test('a manifest is a shot\'s only at footage/<shot>/ of the page\'s own server: a clip streamed from another folder named footage, or another server, doesn\'t hide a draft', () => {
  const O = 'http://127.0.0.1:5173';
  const cases: [string, string | null][] = [
    [`${O}/footage/intro/manifest.json`, 'intro'], [`${O}/footage/my%20shot/manifest.json`, 'my shot'],
    [`${O}/videos/one/assets/footage/intro/manifest.json`, null], ['https://cdn.example/footage/intro/manifest.json', null],
    ['http://127.0.0.1:5174/footage/intro/manifest.json', null], [`${O}/footage/one/intro/manifest.json`, 'one/intro'], [`${O}/footage/%E0%A4%A/manifest.json`, null],
  ];
  for (const [url, want] of cases) check(helpers.shotOfManifest(url, O) === want, `${url}: ${helpers.shotOfManifest(url, O)}`);
  check(helpers.shotOfManifest(`${O}/footage/intro/manifest.json`, `${O}/`) === 'intro', 'a server URL with its slash');
  write('footage/intro/manifest.json', JSON.stringify({ frames: 1, fps: 30, dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }));
  write('footage/intro/g1-aaaaaaaa/made.json', JSON.stringify({ tier: 'draft' }));
  const root = { frames: 1, fps: 30, dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, clip = { frames: 1, fps: 30 };
  // (as openPage keeps them: the responses in either order, the clip's last)
  for (const order of [[[`${O}/footage/intro/manifest.json`, root], [`${O}/videos/one/assets/footage/intro/manifest.json`, clip]], [[`${O}/videos/one/assets/footage/intro/manifest.json`, clip], [`${O}/footage/intro/manifest.json`, root]]] as [string, object][][]) {
    const map = new Map<string, Record<string, unknown> | null>();
    for (const [url, body] of order) { const s = helpers.shotOfManifest(url, O); if (s !== null) map.set(s, body as Record<string, unknown>); }
    const got = helpers.draftShots(map).map(({ shot, dir, draft }) => ({ shot, dir, draft }));
    check(JSON.stringify(got) === JSON.stringify([{ shot: 'intro', dir: 'g1-aaaaaaaa', draft: true }]), `the draft hidden: ${JSON.stringify(got)}`);
  }
});
test('every page of a --jobs render opens the shots its first page opened, each with the same manifest: another version of a shot (made again, or kept and put back after an edit undone), the same version with another offset, a shot more or one less is named; the same shots and manifests pass, a manifest the page couldn\'t read compared as it is on disk', () => {
  const m = (dir: string, more: object = {}) => ({ frames: 1, fps: 30, dir, made: 'scripts/shot.ts', ...more });
  helpers.open(new Map([['jobs-a', m('g1-aaaaaaaa')], ['jobs-b', m('g3-cccccccc')]]));
  check(helpers.otherVersions(new Map([['jobs-b', m('g3-cccccccc')], ['jobs-a', m('g1-aaaaaaaa')]])) === '', 'the same shots and manifests');
  const other = helpers.otherVersions(new Map([['jobs-a', m('g2-bbbbbbbb')], ['jobs-b', m('g3-cccccccc')]]));
  check(other === 'jobs-a plays g2-bbbbbbbb there, g1-aaaaaaaa on the first page', `another version: ${other}`);
  const offset = helpers.otherVersions(new Map([['jobs-a', m('g1-aaaaaaaa', { frameOffset: 5 })], ['jobs-b', m('g3-cccccccc')]]));
  check(offset === 'jobs-a plays g1-aaaaaaaa there, g1-aaaaaaaa on the first page, its manifest written again between them', `another offset: ${offset}`);
  const more = helpers.otherVersions(new Map([['jobs-a', m('g1-aaaaaaaa')], ['jobs-b', m('g3-cccccccc')], ['jobs-c', m('g1-dddddddd')]]));
  check(more === 'jobs-c is opened there, not on the first page', `a shot more: ${more}`);
  const less = helpers.otherVersions(new Map([['jobs-a', m('g1-aaaaaaaa')]]));
  check(less === 'jobs-b, opened on the first page, isn\'t there', `a shot less: ${less}`);
  helpers.open(new Map());
  check(helpers.otherVersions(new Map()) === '', 'no shot on either page');
  check(helpers.otherVersions(new Map([['jobs-a', m('g2-bbbbbbbb')]])) !== '', 'a shot on a page when the first opened none');
  // (a manifest the page couldn't read, null: the one on disk, on both pages)
  write('footage/jobs-d/manifest.json', JSON.stringify(m('g1-eeeeeeee')));
  helpers.open(new Map([['jobs-d', null]]));
  check(helpers.otherVersions(new Map([['jobs-d', null]])) === '', 'the same manifest on disk');
  check(helpers.otherVersions(new Map([['jobs-d', m('g1-eeeeeeee')]])) === '', 'read by the page, as on disk');
  write('footage/jobs-d/manifest.json', JSON.stringify(m('g2-ffffffff')));
  check(helpers.otherVersions(new Map([['jobs-d', null]])) === 'jobs-d plays g2-ffffffff there, g1-eeeeeeee on the first page', 'the manifest on disk changed');
  // (two manifests with a byte-order mark, read from disk: each as the engine reads it, so they differ)
  write('footage/jobs-e/manifest.json', '\uFEFF' + JSON.stringify(m('g1-eeeeeeee')));
  helpers.open(new Map([['jobs-e', null]]));
  write('footage/jobs-e/manifest.json', '\uFEFF' + JSON.stringify(m('g2-ffffffff')));
  check(helpers.otherVersions(new Map([['jobs-e', null]])) === 'jobs-e plays g2-ffffffff there, g1-eeeeeeee on the first page', 'two manifests with a byte-order mark compared equal');
});
test('a page\'s shots are those its last load opened, each manifest read as the engine reads it: a load discarded for a dependency bundled meanwhile, or a read of it still under way, says nothing; a byte-order mark is dropped, and what can\'t be read is null', async () => {
  const O = 'http://127.0.0.1:5173', url = (s: string) => `${O}/footage/${s}/manifest.json`;
  const r = helpers.shotReads(O);
  let late!: (t: string) => void;
  r.seen(url('a'), async () => JSON.stringify({ dir: 'g1-aaaaaaaa' }));
  await Promise.all(r.reading);
  check(r.shots.get('a')?.dir === 'g1-aaaaaaaa', 'the first load\'s read');
  // (a read of the first load still under way when the page loads again: it lands after the second load's reads)
  r.seen(url('slow'), () => new Promise<string>((ok) => { late = ok; }));
  const slow = r.reading.at(-1)!;
  r.reset();
  r.seen(url('b'), async () => '\uFEFF' + JSON.stringify({ dir: 'g2-bbbbbbbb' }));
  r.seen(url('broken'), async () => '{ not json');
  r.seen(`${O}/videos/one/assets/footage/c/manifest.json`, async () => '{}');
  late(JSON.stringify({ dir: 'g9-99999999' }));
  await Promise.all([...r.reading, slow]);
  check(JSON.stringify([...r.shots]) === JSON.stringify([['b', { dir: 'g2-bbbbbbbb' }], ['broken', null]]), `the second load's: ${JSON.stringify([...r.shots])}`);
});
test('a render\'s refusal of a shot\'s draft gives the command for its final at the render\'s scale (a 4K master of a 720p video: --scale 3)', () => {
  check(helpers.finalCommand(['orb'], 1) === 'bun scripts/shot.ts make --final orb', helpers.finalCommand(['orb'], 1));
  check(helpers.finalCommand(['orb', 'sea'], 3) === 'bun scripts/shot.ts make --final --scale 3 orb sea', helpers.finalCommand(['orb', 'sea'], 3));
});
const manifest = (o: object) => ({ frames: 10, fps: 60, size: [1280, 720], ...o });
const why = (m: object, scale = 1) => { const k = helpers.takes(new Map([['one', manifest(m)]]), scale); return k.length ? k[0]!.why : 'not judged'; };
test('a capture the project\'s own tools published is judged by its manifest: "tier": "draft" never passes, whatever its size, alone or with the rest; no tier, or a word of the project\'s own, isn\'t judged', () => {
  const full = { size1x: [1920, 1080], samples: 1, final: { samples: 16 } };
  check(why({ tier: 'draft', ...full }) === 'a review take' && why({ tier: 'draft', ...full }, 2) === 'a review take', 'a draft');
  check(why({ tier: 'draft', size: [3840, 2160], samples: 16, size1x: [1920, 1080], final: { samples: 16 } }) === 'a review take', 'a draft at its final\'s size and samples');
  check(why({ tier: 'draft' }) === 'a review take', 'the word alone');
  for (const m of [{}, { samples: 1, supersample: 1 }, { tier: 'hero' }, { tier: 2 }, { size1x: [1920, 1080], final: { samples: 16 } }]) check(why(m, 2) === 'not judged', JSON.stringify(m));
});
test('a capture\'s final passes only at the size this render needs of it ("size1x" times the scale, or its final\'s own size) and at its final\'s samples and supersampling; one that doesn\'t say what it is stops where its needs are given', () => {
  const final = { tier: 'final', size: [1920, 1080], size1x: [1920, 1080], samples: 16, final: { size: [3840, 2160], samples: 16 } };
  check(why(final) === '', `a 1x final at 1x: ${why(final)}`);
  check(why(final, 2) === 'smaller than the 3840x2160 it fills in this render', `a 1x final in a 4K master: ${why(final, 2)}`);
  check(why({ ...final, size: [3840, 2160] }, 2) === '' && why({ ...final, size: [3840, 2160] }) === '', 'a 4K final, in either');
  // (the same pixels as its final, one sample: only the samples tell them apart)
  check(why({ ...final, samples: 1 }) === 'fewer samples than the 16 its final takes', why({ ...final, samples: 1 }));
  check(why({ ...final, samples: undefined }) === 'its manifest gives no "samples"' && why({ ...final, size: undefined }) === 'its manifest gives no "size"', 'what it is, left out');
  check(why({ ...final, final: { samples: 16, supersample: 2 } }) === 'drawn at less than the 2x its final takes' && why({ ...final, supersample: 2, final: { samples: 16, supersample: 2 } }) === '', 'supersampling');
  check(why({ ...final, size1x: undefined }) === 'smaller than the 3840x2160 it fills in this render', 'no "size1x": the final\'s own size');
  check(why({ tier: 'final' }, 2) === '', 'a final that gives no needs');
  check(why({ ...final, size: [853, 480], size1x: [853.4, 480] }) === '' && why({ ...final, size: [1000, 563], size1x: [1000, 562.5] }) === '', 'a size worked out from a fraction');
});
test('a two-tier shot of scripts/shot.ts: its final at 1x stops a 4K master, by its record or, that gone, its manifest; one without tiers isn\'t judged, whatever its own fields say', () => {
  const digest = 'b'.repeat(64), dir = 'g1-aaaaaaaa';
  const put = (name: string, m: object, record: object | null) => {
    write(`footage/${name}/manifest.json`, JSON.stringify({ frames: 1, fps: 30, dir, made: 'scripts/shot.ts', ...m }));
    if (record) write(`footage/${name}/${dir}/made.json`, JSON.stringify(record));
  };
  put('t-final', { tier: 'final', source: digest, size: [1920, 1080], size1x: [1920, 1080] }, { tier: 'final', size: [1920, 1080], pixels: [1920, 1080] });
  put('t-lost', { tier: 'final', source: digest, size: [1920, 1080], size1x: [1920, 1080] }, null);
  put('t-big', { tier: 'final', source: digest, size: [3840, 2160], size1x: [1920, 1080] }, { tier: 'final', size: [1920, 1080], pixels: [3840, 2160] });
  put('t-same', { tier: 'draft', source: digest, size: [640, 360], size1x: [640, 360] }, { tier: 'draft', size: [640, 360], pixels: [640, 360] });
  put('t-plain', { tier: 'draft', samples: 1, final: { samples: 16 }, size: [640, 360], size1x: [1920, 1080] }, { size: [640, 360], pixels: [640, 360] });
  const read = new Map(['t-final', 't-lost', 't-big', 't-same', 't-plain'].map((n) => [n, null] as [string, null]));
  const at = (scale: number) => helpers.takes(read, scale).map((k) => `${k.shot}:${k.why}`).join('|');
  check(at(1) === 't-big:|t-final:|t-lost:|t-same:a review take', at(1));
  const small = 'smaller than the 3840x2160 it fills in this render';
  check(at(2) === `t-big:|t-final:${small}|t-lost:${small}|t-same:a review take`, at(2));
  const text = helpers.finalsNeeded([...helpers.takes(read, 2).filter((k) => k.why), ...helpers.takes(new Map([['mine', manifest({ tier: 'draft', size1x: [1920, 1080], samples: 1, final: { samples: 16 } })]]), 2)], 2);
  check(/t-final, t-lost, t-same: bun scripts\/shot\.ts make --final --scale 2 t-final t-lost t-same\n {2}mine: film it again with the project's own capture command/.test(text) && /mine: a review take \(1280x720, 1 sample a frame\); this render needs 3840x2160, 16 samples a frame/.test(text), text);
});
test('a draft\'s frame: 720 px on its short side in even pixels, whatever its shape, and none bigger than it is drawn', () => {
  for (const [w, h, want] of [[1920, 1080, '1280,720'], [1080, 1920, '720,1280'], [1080, 1080, '720,720'], [1080, 1350, '720,900'], [3840, 2160, '1280,720'], [1920, 804, '1720,720'], [1280, 720, ''], [640, 360, '']] as [number, number, string][])
    check(String(helpers.draftSize(w, h) ?? '') === want, `${w}x${h}: ${helpers.draftSize(w, h)}`);
});
test('video notes and its YouTube package stay excluded', () => {
  const before = fingerprint();
  edit('videos/one/TREATMENT.md');
  edit('videos/one/CRITIQUE.md');
  edit('videos/one/youtube/thumbnail.png');
  check(fingerprint() === before, 'notes or YouTube edits invalidated resume');
});
test('source Markdown and a nested youtube folder remain inputs', () => {
  for (const name of ['src/plate.md', 'videos/one/assets/youtube/plate.png']) {
    const before = fingerprint();
    edit(name);
    check(fingerprint() !== before, `${name} was incorrectly excluded`);
  }
});
// (what shorts, social-package, subtitles.ts and dub.py write beside a video: none of it is read by a render)
const DELIVERED = [
  'videos/one/shorts/teaser/posts/x/en/text.txt', 'videos/one/shorts/teaser/short.json', 'videos/one/shorts/teaser/es-dub.ass',
  'videos/one/posts/linkedin/en/text.txt', 'videos/two/posts/x/en/text.txt', 'videos/one/youtube/title.txt',
];
// (a scene or video.json can read these: a dub's track, its placed words)
const READABLE = [
  'videos/one/languages/es/subtitles.es.srt', 'videos/one/languages/es/narration.txt', 'videos/one/languages/es/mix.wav',
  'videos/one/dub/es/audio/voice.wav', 'videos/one/dub/es/data/words-placed.json', 'videos/one/dub/job.json',
];
test('a video\'s delivery folders (its YouTube package, shorts and posts), edited or new, stay excluded', () => {
  const before = fingerprint();
  for (const name of DELIVERED) edit(name);
  check(fingerprint() === before, 'an edit in a delivery folder invalidated resume');
  for (const name of ['videos/one/shorts/second/short.json', 'videos/one/shorts/second/posts/tiktok/es/text.txt', 'videos/one/posts/bluesky/en/text.txt',
    'videos/one/youtube/es/title.txt']) write(name, 'new');
  check(fingerprint() === before, 'a new file in a delivery folder invalidated resume');
});
test('a video\'s languages/ and dub/ stay inputs (a scene can import a dub\'s placed words; video.json can play its track)', () => {
  for (const name of READABLE) {
    const before = fingerprint();
    edit(name);
    check(fingerprint() !== before, `${name} was excluded, but a render can read it`);
  }
  const before = fingerprint();
  write('videos/one/dub/fr/data/words-placed.json', '{}');
  check(fingerprint() !== before, 'a new dub placement was excluded');
});
test('a delivery folder a source names (a scene importing a short\'s record) is an input again, in every video', () => {
  const scene = 'videos/one/scenes/badge.ts';
  write(scene, "import short from '../shorts/teaser/short.json';\nexport default short;\n");
  const before = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() !== before, 'a short.json a scene imports was excluded');
  const mid = fingerprint();
  write('videos/two/shorts/other/short.json', '{}');
  check(fingerprint() !== mid, 'another video\'s shorts/ was excluded while a source names shorts/');
  const posts = fingerprint();
  edit('videos/one/posts/linkedin/en/text.txt');
  check(fingerprint() === posts, 'posts/, which no source names, invalidated resume');
  rmSync(path.join(scratch, scene));
  const gone = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() === gone, 'shorts/ stayed an input once no source named it');
});
test('a delivery folder named only by another one a scene imports is an input too (shorts/ re-exporting posts/)', () => {
  const scene = 'videos/one/scenes/title.ts', relay = 'videos/one/shorts/title/index.ts', data = 'videos/one/posts/launch/title.json';
  write(scene, "export { default } from '../shorts/title';\n");
  write(relay, "export { default } from '../../posts/launch/title.json';\n");
  write(data, '{"text": "Launch day"}');
  const before = fingerprint();
  write(data, '{"text": "New launch day"}');
  check(fingerprint() !== before, 'a posts/ file reached through shorts/ was excluded');
  for (const f of [scene, relay, data]) rmSync(path.join(scratch, f));
  const after = fingerprint();
  edit('videos/one/posts/linkedin/en/text.txt');
  check(fingerprint() === after, 'posts/ stayed an input once nothing reached it');
});
test('a directory import (../shorts, its index re-exporting posts/) makes both inputs', () => {
  const scene = 'videos/one/scenes/title.ts', relay = 'videos/one/shorts/index.ts', data = 'videos/one/posts/launch/title.json';
  write(scene, "export { default } from '../shorts';\n");
  write(relay, 'export { default } from "../posts/launch/title.json";\n');
  write(data, '{"text": "Launch day"}');
  const before = fingerprint();
  write(data, '{"text": "New launch day"}');
  check(fingerprint() !== before, 'a posts/ file reached through a directory import of shorts was excluded');
  for (const f of [scene, relay, data]) rmSync(path.join(scratch, f));
  // (a word alone, "shorts" in a sentence or a label, isn't a path)
  write(scene, "export const label = 'Make shorts from posts';\n");
  const quiet = fingerprint();
  edit('videos/one/posts/linkedin/en/text.txt');
  check(fingerprint() === quiet, 'a sentence naming shorts and posts made them inputs');
  rmSync(path.join(scratch, scene));
});
test('a .mts module re-exporting ../shorts/ and a path in another case (../Shorts/) make shorts an input', () => {
  const data = 'videos/one/shorts/label.json';
  write(data, '{"text": "Label"}');
  for (const [file, text] of [['videos/one/scenes/title.mts', "export { default } from '../shorts/label.json';\n"],
    ['videos/one/scenes/title.ts', "export { default } from '../Shorts/label.json';\n"]] as const) {
    write(file, text);
    const before = fingerprint();
    write(data, '{"text": "New label"}');
    check(fingerprint() !== before, `${file} (${text.trim()}) left shorts/ out`);
    write(data, '{"text": "Label"}');
    rmSync(path.join(scratch, file));
  }
  rmSync(path.join(scratch, data));
});
test('a delivery folder holding a file a source\'s import.meta.glob takes (a timeline\'s ./**/short.json, no folder named) is an input again, that folder alone', () => {
  const timeline = 'videos/one/timeline.ts', other = 'videos/two/shorts/other/short.json';
  write(timeline, "const shorts = import.meta.glob('./**/short.json', { eager: true });\nexport default shorts;\n");
  write(other, '{}');
  const before = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() !== before, 'a short.json the timeline\'s glob takes was excluded');
  const mid = fingerprint();
  edit('videos/one/posts/linkedin/en/text.txt');
  edit(other);
  check(fingerprint() === mid, 'a folder the glob takes nothing from (posts/, another video\'s shorts/) invalidated resume');
  rmSync(path.join(scratch, timeline));
  const gone = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() === gone, 'shorts/ stayed an input once no glob took from it');
});
test('a delivery folder a glob in another one takes is an input too (a scene\'s glob taking a short\'s index.ts, whose glob takes a post\'s data)', () => {
  const scene = 'videos/one/scenes/cards.ts', relay = 'videos/one/shorts/cards/index.ts', data = 'videos/one/posts/launch/title.json';
  write(scene, "export default import.meta.glob('../*/*/index.ts', { eager: true });\n");
  write(relay, "export default import.meta.glob('../../*/launch/*.json', { eager: true });\n");
  write(data, '{"text": "Launch day"}');
  const before = fingerprint();
  write(data, '{"text": "New launch day"}');
  check(fingerprint() !== before, 'a posts/ file reached through a glob in shorts/ was excluded');
  for (const f of [scene, relay, data]) rmSync(path.join(scratch, f));
});
test('the template\'s own globs (/videos/*/video.json, /videos/*/timeline.ts, /videos/*/data/*.json) and its comments leave every delivery folder out', () => {
  // (its src/, index.html and example video as shipped, beside the fixtures; a file one of those has kept)
  const template = path.dirname(path.dirname(renderer));
  const copied = ['index.html', ...['src', 'videos/example'].flatMap((d) => readdirSync(path.join(template, d), { recursive: true }).map((f) => path.join(d, String(f))))]
    .filter((f) => lstatSync(path.join(template, f)).isFile() && !existsSync(path.join(scratch, f)));
  // (files a segment deeper than the template's patterns: a * doesn't take a folder's /)
  const near = ['videos/one/shorts/teaser/video.json', 'videos/one/posts/data/words.json', 'videos/one/youtube/timeline.ts'];
  try {
    for (const f of copied) write(f, readFileSync(path.join(template, f)));
    check(copied.some((f) => readFileSync(path.join(template, f), 'utf8').includes('import.meta.glob(')), `no glob among the template's files copied: ${copied.join(', ')}`);
    for (const f of near) write(f, '{}');
    const before = fingerprint();
    for (const name of [...DELIVERED, ...near]) edit(name);
    check(fingerprint() === before, 'with the template\'s globs, an edit in a delivery folder invalidated resume');
  } finally {
    for (const f of [...copied, ...near]) rmSync(path.join(scratch, f), { force: true });
  }
});
test('a glob whose patterns its text doesn\'t give (a variable, a ${}, an alias, a base) makes every delivery folder, in every video, an input', () => {
  const scene = 'videos/one/scenes/any.ts';
  for (const text of [
    "const pattern = './**/*.txt';\nexport default import.meta.glob(pattern);\n",
    "const kind = 'text';\nexport default import.meta.glob(`./**/${kind}.txt`);\n",
    "export default import.meta.glob(['./*.ts', '@/**/*.txt']);\n",
    "export default import.meta.glob('./*.txt', { base: '../..' });\n",
  ]) {
    write(scene, text);
    const before = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== before, `${text.trim()} left another video's posts/ out`);
  }
  rmSync(path.join(scratch, scene));
});
test('a file a glob leaves out (a ! pattern) doesn\'t make its delivery folder an input; another the glob takes there does', () => {
  const timeline = 'videos/one/timeline.ts', cover = 'videos/one/shorts/teaser/cover.json';
  write(timeline, "export default import.meta.glob(['./**/*.json', '!**/short.json'], { eager: true });\n");
  const before = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() === before, 'a short.json the glob leaves out invalidated resume');
  write(cover, '{}');
  const taken = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() !== taken, 'with a file the glob takes in it, shorts/ was excluded');
  for (const f of [timeline, cover]) rmSync(path.join(scratch, f));
});
test('a ! pattern leaves out only what it names in its own case, as Vite\'s matcher does (!**/SHORT.json leaves short.json in); one taken matches in any case', () => {
  const timeline = 'videos/case/timeline.ts', short = 'videos/case/shorts/teaser/short.json';
  write(short, '{}');
  write(timeline, "export default import.meta.glob(['./**/*.json', '!**/SHORT.json'], { eager: true });\n");
  const before = fingerprint();
  edit(short);
  check(fingerprint() !== before, 'a short.json a ! pattern in another case doesn\'t leave out was excluded');
  for (const text of ["export default import.meta.glob(['./**/*.json', '!**/short.json'], { eager: true });\n", "export default import.meta.glob('./**/*.txt', { eager: true });\n"]) {
    write(timeline, text);
    const same = fingerprint();
    edit(short);
    check(fingerprint() === same, `${text.trim()}: shorts/ was made an input`);
  }
  write(timeline, "export default import.meta.glob('./**/SHORT.JSON', { eager: true });\n");
  const upper = fingerprint();
  edit(short);
  check(fingerprint() !== upper, 'a short.json a pattern taken in another case names was excluded');
  for (const f of [timeline, short]) rmSync(path.join(scratch, f));
});
test('a ! pattern leaves out nothing when its folder before any wildcard is above the one its call\'s taken patterns share, as Vite\'s matcher reads it; one inside it does', () => {
  const timeline = 'videos/one/timeline.ts';
  write(timeline, "export default import.meta.glob(['./**/*.json', '!/videos/*/*/*/short.json'], { eager: true });\n");
  const before = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() !== before, 'a short.json a ! pattern from above the call\'s folder leaves in was excluded');
  write(timeline, "export default import.meta.glob(['./**/*.json', '!./*/*/short.json', '!/videos/one/*/*/*/short.json'], { eager: true });\n");
  const inside = fingerprint();
  edit('videos/one/shorts/teaser/short.json');
  check(fingerprint() === inside, 'a short.json a ! pattern from the call\'s folder leaves out invalidated resume');
  rmSync(path.join(scratch, timeline));
});
test('a pattern is normalized as Vite joins it to its folder (/videos/./one, /videos//one, a ./ or x/.. among its wildcards); one reaching out of the project, or a ** one its normalizing turns into another, makes every delivery folder an input', () => {
  const timeline = 'videos/one/timeline.ts';
  for (const pattern of ['/videos/./one/**/short.json', '/videos//one/**/short.json', '/videos/one/**/./short.json', '/videos/x/../one/*//*/short.json', './/*/teaser/../teaser/short.json']) {
    write(timeline, `export default import.meta.glob('${pattern}', { eager: true });\n`);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${pattern}: a short.json the glob takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${pattern}: another video's posts/ was made an input`);
  }
  for (const pattern of ['../../../*/videos/one/**/short.json', '/../*/videos/one/**/short.json', '**/../one/*.json']) {
    write(timeline, `export default import.meta.glob('${pattern}', { eager: true });\n`);
    const before = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== before, `${pattern} left another video's posts/ out`);
  }
  rmSync(path.join(scratch, timeline));
});
test('a pattern\'s trailing / is dropped, as Vite\'s matcher drops it (./**/*.json/, /videos/one/tmp/../**/*.json/, ./**/short.json//)', () => {
  const timeline = 'videos/one/timeline.ts';
  for (const pattern of ['./**/*.json/', '/videos/one/tmp/../**/*.json/', './**/short.json//', '/videos/one/shorts/teaser/short.json/']) {
    write(timeline, `export default import.meta.glob('${pattern}', { eager: true });\n`);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${pattern}: a short.json the glob takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${pattern}: another video's posts/ was made an input`);
  }
  rmSync(path.join(scratch, timeline));
});
test('a ! pattern leaves out only as plainly written: one a normalizing would change (a //, a . or .. folder past its ./ or ../, a trailing /: !**/short.json//, which Vite\'s matcher reads as leaving nothing out) leaves nothing out, and its call is read still', () => {
  const timeline = 'videos/one/timeline.ts';
  for (const pattern of ['!**/short.json//', '!**/short.json///', '!**/short.json/', '!**//short.json', '!**/./short.json', '!**/x/../short.json', '!./**/short.json//', '!.//**/short.json',
    '!./shorts/./teaser/short.json', '!./shorts//teaser/*', '!./shorts/teaser/short.json/', '!/videos/one/../one/**/short.json', '!/videos//one/**/short.json', '!../one/shorts/./teaser/*']) {
    write(timeline, `export default import.meta.glob(['./**/*.json', '${pattern}'], { eager: true });\n`);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${pattern}: a short.json the glob may take was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${pattern}: another video's posts/ was made an input`);
  }
  rmSync(path.join(scratch, timeline));
});
test('a call\'s options are read: eager, import, query and as leave its patterns as they are; caseSensitive, exhaustive, base, another key, a spread, a computed key or options that aren\'t an object literal make every delivery folder an input', () => {
  // (aΣ-1 lowercases to aς-1: a case-insensitive *σ-1 takes it in Vite, and neither its exact nor its lowercase match does here)
  const timeline = 'videos/one/timeline.ts', sigma = 'videos/one/shorts/teaser/a\u{3A3}-1.json';
  write(sigma, '{}');
  for (const options of ["{ eager: true, caseSensitive: false }", "{ 'caseSensitive': false }", "{ exhaustive: true }", "{ eager: true, base: './shorts' }", "{ eager: true, ...more }",
    "{ ['eager']: true }", "options", "{ eager: true }, more", "{ eager }", "{ weird: 1 }"]) {
    write(timeline, `const options = {}, more = {};\nexport default import.meta.glob('./**/*\u{3C3}-1.json', ${options});\n`);
    const before = fingerprint();
    edit(sigma);
    check(fingerprint() !== before, `${options}: a file the glob may take was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== mid, `${options} left another video's posts/ out`);
  }
  for (const options of ["{ eager: true, import: 'default', query: { caseSensitive: 'no', size: [1, 2] } }", "{ 'eager': true, as: 'raw', }", "{ query: `?raw${''}` }", "{}"]) {
    write(timeline, `export default import.meta.glob('./**/short.json', ${options});\n`);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${options}: a short.json the glob takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${options}: another video's posts/ was made an input`);
  }
  for (const f of [timeline, sigma]) rmSync(path.join(scratch, f));
});
test('a ** pattern left out is read from the folder the taken ones share, as Vite\'s matcher reads it (below shorts/teaser/, **/teaser/* leaves nothing out); with a ** one taken, from anywhere', () => {
  const file = path.join('videos', 'one', 'timeline.ts');
  const read = (globs: string[]) => JSON.stringify(helpers.importGlobs(`export default import.meta.glob(${JSON.stringify(globs)});\n`, file));
  check(read(['./shorts/teaser/*', '!**/teaser/*']) === JSON.stringify([{ take: ['videos/one/shorts/teaser/*'], drop: ['videos/one/shorts/teaser/**/teaser/*'] }]), read(['./shorts/teaser/*', '!**/teaser/*']));
  check(read(['./**/*.json', '!**/teaser/*']) === JSON.stringify([{ take: ['videos/one/**/*.json'], drop: ['videos/one/**/teaser/*'] }]), read(['./**/*.json', '!**/teaser/*']));
  check(read(['**/*.json', '!**/teaser/*', '!./a/*']) === JSON.stringify([{ take: ['**/*.json'], drop: ['**/teaser/*'] }]), read(['**/*.json', '!**/teaser/*', '!./a/*']));
});
test('a ? in a pattern, taken or left out, makes every delivery folder an input (Vite\'s matcher reads one UTF-16 unit for it, Bun.Glob a character)', () => {
  const timeline = 'videos/one/timeline.ts', odd = 'videos/one/shorts/teaser/t\u{1F680}o.json';
  write(odd, '{}');
  for (const text of ["export default import.meta.glob('./**/t??o.json', { eager: true });\n", "export default import.meta.glob(['./**/*.json', '!**/t?o.json'], { eager: true });\n"]) {
    write(timeline, text);
    const before = fingerprint();
    edit(odd);
    check(fingerprint() !== before, `${text.trim()}: a file Vite's matcher takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== mid, `${text.trim()} left another video's posts/ out`);
  }
  for (const f of [timeline, odd]) rmSync(path.join(scratch, f));
});
test('a pattern taken matches as written as well as in any case (a final sigma lowercases by its neighbours)', () => {
  // (a capital sigma after a letter and before a -, aΣ-1, lowercases to a final sigma; after a *, *Σ-1, it doesn't)
  const timeline = 'videos/one/timeline.ts', sigma = 'videos/one/shorts/teaser/a\u{3A3}-1.json';
  write(sigma, '{}');
  write(timeline, "export default import.meta.glob('./*/*/*\u{3A3}-1.json', { eager: true });\n");
  const before = fingerprint();
  edit(sigma);
  check(fingerprint() !== before, 'a file the pattern takes as written was excluded');
  for (const f of [timeline, sigma]) rmSync(path.join(scratch, f));
});
test('a line comment and a #! line end at any line terminator (LF, CR, U+2028, U+2029), as Vite reads them; a string may hold U+2028 and U+2029, and continue past a CR LF after a backslash', () => {
  const timeline = 'videos/one/timeline.ts', call = "export default import.meta.glob('./**/short.json', { eager: true });\n";
  for (const text of [`// trace\u{2028}${call}`, `// trace\u{2029}${call}`, `// trace\r${call}`, `#!/usr/bin/env bun\u{2028}${call}`, `#!/usr/bin/env bun\r${call}`,
    `export const s = 'a\u{2028}b\u{2029}c';\n${call}`, `export const s = 'a\\\r\nb';\r\n${call}`]) {
    write(timeline, text);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${JSON.stringify(text)}: a short.json the glob takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${JSON.stringify(text)}: another video's posts/ was made an input`);
  }
  // (a regular expression can't hold one: one left open at it loses the reading)
  write(timeline, `export const r = /a\u{2028}b/;\n${call}`);
  const before = fingerprint();
  edit('videos/two/posts/x/en/text.txt');
  check(fingerprint() !== before, 'a regular expression broken by a U+2028 left another video\'s posts/ out');
  rmSync(path.join(scratch, timeline));
});
test('a ! pattern doesn\'t leave out a file below a folder whose name starts with a dot (Vite\'s ** and * don\'t reach it, Bun.Glob\'s do)', () => {
  const timeline = 'videos/case/timeline.ts', draft = 'videos/case/shorts/.drafts/cut.json';
  write(draft, '{}');
  write(timeline, "export default import.meta.glob(['./*/.drafts/*.json', '!**/*.json'], { eager: true });\n");
  const before = fingerprint();
  edit(draft);
  check(fingerprint() !== before, 'a file in a dot folder a ! pattern\'s ** doesn\'t reach in Vite was excluded');
  for (const f of [timeline, draft]) rmSync(path.join(scratch, f));
});
test('a pattern with more than *, **, ?, {a,b} and plain text (a [class], a POSIX class, an escape, a group, ** inside a name, nested braces), taken or left out, makes every delivery folder, in every video, an input', () => {
  const scene = 'videos/one/timeline.ts';
  for (const pattern of ["'./**/[[:alpha:]]*.json'", "'./**/[s]hort.json'", "'./**/s\\\\hort.json'", "'./**/(short).json'", "'./**short.json'", "'./**/{short,{cover,x}}.json'",
    "['./*.ts', '!**/[[:alpha:]]*.json']", "['./*.ts', '!./(a|b)/*.json']"]) {
    write(scene, `export default import.meta.glob(${pattern}, { eager: true });\n`);
    const before = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== before, `${pattern} left another video's posts/ out`);
  }
  rmSync(path.join(scratch, scene));
});
test('comments are blanked before a glob is read, as Vite does: a call with one before its ( or among its arguments counts; one in a comment or a string doesn\'t; the name in code that isn\'t a call, or a file whose reading loses its way, makes every delivery folder an input', () => {
  const timeline = 'videos/one/timeline.ts';
  for (const text of ["export default import.meta.glob /* trace */ ('./**/short.json', { eager: true });\n",
    "export default import.meta.glob(\n  // the shorts' records\n  './**/short.json', /* every one */ { eager: true },\n);\n"]) {
    write(timeline, text);
    const before = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== before, `${JSON.stringify(text)}: a short.json the glob takes was excluded`);
    const mid = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() === mid, `${JSON.stringify(text)}: another video's posts/ was made an input`);
  }
  write(timeline, "// an import.meta.glob(pattern) would tie every file\n/* import.meta.glob(other) */\nexport const note = 'import.meta.glob(pattern)', path = `${'a'}/import.meta.glob(x)`, re = /import.meta.glob(y)/;\n");
  const quiet = fingerprint();
  edit('videos/two/posts/x/en/text.txt');
  check(fingerprint() === quiet, 'a glob named in a comment, a string or a regular expression made the delivery folders inputs');
  for (const text of ["export const g = typeof import.meta.glob;\n", "function f() {}\n/x/.test('') && import.meta.glob('./a/*.json');\n",
    "export default import.meta.glob('./a/*.json'); /* left open\n", "export const s = 'left open;\nexport default import.meta.glob('./a/*.json');\n"]) {
    write(timeline, text);
    const before = fingerprint();
    edit('videos/two/posts/x/en/text.txt');
    check(fingerprint() !== before, `${JSON.stringify(text)} left another video's posts/ out`);
  }
  rmSync(path.join(scratch, timeline));
});
test('the shipped render.ts, which names every delivery folder in its comments, makes none of them an input', () => {
  const own = path.join(scratch, 'scripts', 'render.ts'), had = existsSync(own) ? readFileSync(own) : null;
  mkdirSync(path.dirname(own), { recursive: true });
  writeFileSync(own, readFileSync(renderer));
  try {
    for (const name of ['videos/one/posts/linkedin/en/text.txt', 'videos/one/shorts/teaser/short.json', 'videos/one/youtube/title.txt']) {
      const before = fingerprint();
      edit(name);
      check(fingerprint() === before, `${name} invalidated resume with the shipped render.ts in the project`);
    }
    write('vite.config.ts', "// builds to dist/ (not posts/)\nexport default {};\n");
    const before = fingerprint();
    edit('videos/one/posts/linkedin/en/text.txt');
    check(fingerprint() === before, 'a config naming posts/ made it an input');
    const scene = 'videos/one/scenes/badge.ts';
    write(scene, "import short from '../shorts/teaser/short.json';\nexport default short;\n");
    const mid = fingerprint();
    edit('videos/one/shorts/teaser/short.json');
    check(fingerprint() !== mid, 'with the shipped render.ts, a short.json a scene imports was excluded');
    rmSync(path.join(scratch, scene));
  } finally {
    if (had) writeFileSync(own, had); else rmSync(own);
  }
});
test('a folder named like a delivery folder deeper in, or a video of that name, remains an input, as do the video\'s data and soundtrack', () => {
  for (const name of ['videos/one/assets/posts/a.png', 'videos/one/assets/shorts/b.png', 'videos/one/scenes/languages/es.ts', 'videos/one/data/dub/es.json',
    'src/scenes/shorts/x.ts', 'src/posts/card.ts', 'public/languages/es.png', 'footage/shorts/full/000001.jpg', 'videos/shorts/scenes/a.ts', 'videos/posts/video.json',
    'videos/one/data/words.json', 'videos/one/data/audio.json', 'videos/one/audio/mix.wav']) {
    const before = fingerprint();
    edit(name);
    check(fingerprint() !== before, `${name} was incorrectly excluded`);
  }
  const before = fingerprint();
  write('videos/one/assets/posts/new.png', 'new');
  check(fingerprint() !== before, 'a new file in videos/one/assets/posts/ was incorrectly excluded');
});
test('actual output, partial file and pieces inside a video stay excluded', () => {
  const before = fingerprint();
  write('videos/one/final.mp4', 'delivery');
  write('videos/one/final.mp4.part', 'partial');
  write('videos/one/final.mp4.pieces/run.json', '{}');
  write('videos/one/final.mp4.pieces/0000000-0000240.mp4', 'piece');
  check(fingerprint() === before, 'render counted its own output as an input');
});
test('a similarly named source beside the output remains an input', () => {
  const before = fingerprint();
  write('videos/one/final.mp4.source', 'source');
  check(fingerprint() !== before, 'output exclusion also hid another source');
});
test('a leading exposure at 4.001 s stays with the stateful stretch', () => {
  // At 60 fps/shutter .2, frame 240 reaches the entry before its centre does.
  together(plan([], [[4.001, 10]]), 240, 600);
});
test('zero shutter preserves exact frame boundaries', () => {
  const pieces = plan([], [[4, 10]], 0);
  check(pieces.some(([a, b]) => a === 240 && b === 600), 'zero-shutter stateful span grew beyond its frames');
});
test('hard cuts keep the exact guarded boundaries', () => {
  const pieces = plan([4.001, 10], [[4.001, 10]]);
  check(pieces.some(([a, b]) => a === 241 && b === 600), 'hard-cut stateful span gained an unneeded exposure frame');
});
test('a trailing exposure remains in its stateful piece', () => {
  together(plan([], [[0, 4.001]]), 0, 240);
});
test('overlapping stateful stretches stay together', () => {
  together(plan([], [[0, 10], [8, 17]], 0.2, 1200), 0, 1020);
});
test('touching stateful stretches can split at a hard cut', () => {
  const pieces = plan([4, 8], [[0, 4], [4, 8]]);
  check(pieces.some(([, b]) => b === 240), 'touching hard-cut scenes were unnecessarily merged');
});
test("a change to a video's video.json (its shutter, say) invalidates resume", () => {
  const before = fingerprint();
  write('videos/one/video.json', '{ "shutter": 0.5 }');
  check(fingerprint() !== before, 'video.json was ignored');
});
// The video's own shutter (video.json's "shutter"), which a render takes when --shutter doesn't say otherwise.
test("a video's own shutter is read from video.json, and any value but a number from 0 to 1 is reported", () => {
  const src = [declaration('const projectText = ', ';'), declaration('function ownShutter(', '\n}')].join('\n');
  const own = new Function('path', 'readFileSync', 'PROJECT', `${new Bun.Transpiler({ loader: 'ts' }).transformSync(src)}\nreturn ownShutter;`)(path, readFileSync, scratch) as (video: string) => number | null;
  const json = (text: string) => { write('videos/s/video.json', text); return own('s'); };
  check(json('{ "fps": 60 }') === null, 'no field should give no shutter');
  check(json('{ "shutter": 0.5 }') === 0.5, 'a shutter of 0.5 was not read');
  check(json('{ "shutter": 0 }') === 0, 'a shutter of 0 (no blur) was not read');
  check(json('﻿{ "shutter": 1 }') === 1, 'a shutter after a byte-order mark was not read');
  // (reported by render.ts itself: a project's older src/video.ts would let the value pass unread)
  for (const bad of ['2', '-0.1', '"0.5"', 'null', 'true']) {
    let said = '';
    try { json(`{ "shutter": ${bad} }`); } catch (e) { said = (e as Error).message; }
    check(said.includes('videos/s/video.json') && said.includes('from 0 to 1') && said.includes(`It is ${bad}.`), `a shutter of ${bad} was not reported: ${said || '(nothing thrown)'}`);
  }
});

let passed = 0;
try {
  for (const name of [
    'src/look.ts', 'src/plate.md', 'videos/one/video.json', 'videos/one/TREATMENT.md', 'videos/one/CRITIQUE.md',
    'videos/one/youtube/thumbnail.png', 'videos/one/assets/youtube/plate.png', 'videos/two/scenes/shared.ts',
    'tsconfig.json', 'tsconfig.scripts.json', 'tsconfig.base.json', 'bun.lockb', 'footage/shot/full/000001.jpg', ...DELIVERED, ...READABLE,
    'videos/one/assets/posts/a.png', 'videos/one/assets/shorts/b.png', 'videos/one/scenes/languages/es.ts', 'videos/one/data/dub/es.json',
    'src/scenes/shorts/x.ts', 'src/posts/card.ts', 'public/languages/es.png', 'footage/shorts/full/000001.jpg', 'videos/shorts/scenes/a.ts', 'videos/posts/video.json',
    'videos/one/data/words.json', 'videos/one/data/audio.json', 'videos/one/audio/mix.wav',
  ]) write(name, 'fixture');
  for (const [name, run] of cases) {
    try { await run(); passed++; console.log('PASS ' + name); }
    catch (e) { console.log('FAIL ' + name + ': ' + (e as Error).message); }
  }
} finally {
  const target = realpathSync(scratch);
  if (path.dirname(target) !== tempRoot || !path.basename(target).startsWith('audara-render-inputs-test-'))
    throw new Error('refusing to remove a scratch folder outside the test temp directory');
  rmSync(target, { recursive: true, force: true });
}
console.log(`${passed}/${cases.length} checks passed`);
process.exitCode = passed === cases.length ? 0 : 1;
