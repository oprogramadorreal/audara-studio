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
  declaration('function inputsFingerprint(', '\n}'),
  declaration('function shotManifests(', '\n}'),
  declaration('function draftShots(', '\n}'),
].join('\n');
const compiled = new Bun.Transpiler({ loader: 'ts' }).transformSync(helperSource);
type Piece = [number, number];
type Helpers = {
  inputsFingerprint(browser: string, skip: string[]): string;
  shotManifests(): string;
  draftShots(opened: Map<string, Record<string, unknown> | null>): { shot: string; dir: string; draft: boolean }[];
  planPieces(from: number, to: number, fps: number, cuts: number[], stateful: Piece[], shutter: number): Piece[];
};
const makeHelpers = new Function('path', 'existsSync', 'lstatSync', 'readdirSync', 'readFileSync', 'PROJECT', 'Bun', 'process',
  `${compiled}\nreturn { inputsFingerprint, planPieces, shotManifests, draftShots };`) as (...args: unknown[]) => Helpers;
const tempRoot = realpathSync(os.tmpdir());
const scratch = mkdtempSync(path.join(tempRoot, 'audara-render-inputs-test-'));
const helpers = makeHelpers(path, existsSync, lstatSync, readdirSync, readFileSync, scratch, Bun,
  { platform: process.platform, env: { CHROME_FLAGS: '' } });
const out = path.join(scratch, 'videos', 'one', 'final.mp4');
const skipped = [out, `${out}.part`, `${out}.pieces`];
const fingerprint = () => helpers.inputsFingerprint('fixture-chrome', skipped);
function write(name: string, text: string) {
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
const test = (name: string, run: () => void) => cases.push([name, run]);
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
test('of the shots a page opened, a shot\'s draft is the one whose version, as the page read its manifest, has a record that says so (without a record, its manifest); a manifest\'s own "tier" beside a record, a shot not opened, or footage shot.ts didn\'t make is not', () => {
  const shot = (name: string, manifest: object, made?: object, dir = 'g1-aaaaaaaa') => {
    write(`footage/${name}/manifest.json`, JSON.stringify({ frames: 1, fps: 30, ...manifest }));
    if (made) write(`footage/${name}/${dir}/made.json`, JSON.stringify(made));
  };
  shot('rough', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, { tier: 'draft' });
  shot('done', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'final' }, { tier: 'final' });
  shot('plain', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, {});
  shot('captured', { tier: 'draft' });
  shot('unopened', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, { tier: 'draft' });
  shot('norecord', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' });
  // (the page read the draft's manifest; a final was published before the guard looked at the disk)
  shot('raced', { dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }, { tier: 'draft' });
  shot('raced', { dir: 'g2-bbbbbbbb', made: 'scripts/shot.ts', tier: 'final' }, { tier: 'final' }, 'g2-bbbbbbbb');
  const read = new Map<string, Record<string, unknown> | null>([['rough', null], ['done', null], ['plain', null], ['captured', null], ['missing', null], ['norecord', null],
    ['raced', { frames: 1, fps: 30, dir: 'g1-aaaaaaaa', made: 'scripts/shot.ts', tier: 'draft' }]]);
  const got = helpers.draftShots(read);
  const want = [{ shot: 'done', dir: 'g1-aaaaaaaa', draft: false }, { shot: 'norecord', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'plain', dir: 'g1-aaaaaaaa', draft: false },
    { shot: 'raced', dir: 'g1-aaaaaaaa', draft: true }, { shot: 'rough', dir: 'g1-aaaaaaaa', draft: true }];
  check(JSON.stringify(got) === JSON.stringify(want), `opened: ${JSON.stringify(got)}`);
  check(helpers.draftShots(new Map()).length === 0, 'a page that opened no shot');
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
    'tsconfig.json', 'tsconfig.scripts.json', 'tsconfig.base.json', 'bun.lockb', 'footage/shot/full/000001.jpg',
  ]) write(name, 'fixture');
  for (const [name, run] of cases) {
    try { run(); passed++; console.log('PASS ' + name); }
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
