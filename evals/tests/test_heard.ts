#!/usr/bin/env bun
// Offline tests of soundtrack's scripts/heard.ts, the one rule for where a video's narration is heard (subtitles.ts,
// youtube.ts check and shorts.ts snap read it): its pieces, mapWords and videoLength, called directly. No network,
// no paid call. Run: bun evals/tests/test_heard.ts
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const H = await import(path.join(REPO, 'skills', 'soundtrack', 'scripts', 'heard.ts'));
const root = mkdtempSync(path.join(os.tmpdir(), 'audara-heard-test-'));
let passed = 0, failed = 0;
function expect(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`ok    ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`); }
}
const sha = (s: string | Buffer) => new Bun.CryptoHasher('sha256').update(s).digest('hex');
/** videos/<name>/ with video.json, data/words.json, the files given, and with `shift` the mix as mix.py leaves it. */
function video(name: string, vj: object, words: object, files: Record<string, string> = {}, shift?: number, row?: { at: number; end: number }): string {
  const vd = path.join(root, 'videos', name);
  for (const [f, body] of Object.entries({ 'video.json': JSON.stringify(vj), 'data/words.json': JSON.stringify(words), ...files })) {
    mkdirSync(path.dirname(path.join(vd, f)), { recursive: true });
    writeFileSync(path.join(vd, f), body);
  }
  if (shift !== undefined) {
    const mix = `the ${name} mix`, wordsBody = JSON.stringify(words);
    mkdirSync(path.join(vd, 'audio'), { recursive: true });
    writeFileSync(path.join(vd, 'audio', 'mix.wav'), mix);
    writeFileSync(path.join(vd, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(wordsBody) }, outputs: { 'mix.wav': sha(mix) },
      resolved: { voice: [{ file: `videos/${name}/audio/narration.wav`, ...(row ?? { at: shift, end: shift + 5 }) }], timing_data: { 'words.json': { layer: 'voice', shift_s: shift } } } }));
  }
  return vd;
}
const one = (w: string, start: number, end: number) => ({ lines: [{ text: w, words: [{ w, start, end }] }] });
const words = (doc: any) => doc.lines.flatMap((l: any) => l.words);

try {
  // mapWords: a word partly inside a piece cut to it, one in none left out, one in two there twice, in order
  const ws = [{ w: 'a', start: 0, end: 1 }, { w: 'b', start: 2, end: 3 }, { w: 'c', start: 5, end: 6 }];
  const got = H.mapWords(ws, [{ lo: 2.5, hi: 6, off: 10 }, { lo: 0.5, hi: 2.5, off: 0 }]);
  expect('mapWords: cuts, leaves out, repeats, sorts by start',
    JSON.stringify(got.map((w: any) => [w.w, w.start, w.end])) === JSON.stringify([['a', 0.5, 1], ['b', 2, 2.5], ['b', 12.5, 13], ['c', 15, 16]]), JSON.stringify(got));

  // (codex's fifth review, 1) one mix split at 2.5 s into two segments that carry on one another: one piece
  const sd = video('split', { fps: 30, duration: 12, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/mix.wav', at: 2.5, from: 2.5, dur: 5 }] }, one('Hello.', 0.2, 0.8), {}, 2);
  const st = H.wordsTiming(sd, one('Hello.', 0.2, 0.8));
  const sw = H.mapWords(words(one('Hello.', 0.2, 0.8)), st.pieces);
  expect('wordsTiming: segments that carry on one another are one piece, a word across the seam once',
    st.pieces.length === 1 && st.mapped.length === 2 && st.mapped.every((s: any) => s.kind === 'mix') && st.shift === 2 && sw.length === 1 && sw[0].start === 2.2 && sw[0].end === 2.8, JSON.stringify({ st, sw }));
  // ...and a segment played again (another clock) stays its own
  const rd = video('again', { fps: 30, duration: 12, audio: [{ file: 'audio/mix.wav', at: 0, from: 2, dur: 2 }, { file: 'audio/mix.wav', at: 6, from: 2, dur: 2 }] }, one('Hello.', 0.2, 0.8), {}, 2);
  const rw = H.mapWords(words(one('Hello.', 0.2, 0.8)), H.wordsTiming(rd, one('Hello.', 0.2, 0.8)).pieces);
  expect('wordsTiming: a stretch played twice is heard twice', rw.map((w: any) => w.start).join(' ') === '0.2 6.2', JSON.stringify(rw));
  // ...a segment's edges to the microsecond: from 0.1 s for 0.2 s ends at 0.3 s
  const ed = video('edge', { fps: 30, duration: 12, audio: [{ file: 'audio/narration.wav', at: 0, from: 0.1, dur: 0.2 }] }, { audio: 'narration.wav', ...one('Edge.', 0.3, 0.5) });
  const et = H.wordsTiming(ed, { audio: 'narration.wav', ...one('Edge.', 0.3, 0.5) });
  expect('wordsTiming: a segment from 0.1 s for 0.2 s ends at 0.300 s, and a word starting there isn\'t in it',
    et.pieces.length === 1 && et.pieces[0].hi === 0.3 && H.mapWords(words(one('Edge.', 0.3, 0.5)), et.pieces).length === 0, JSON.stringify(et));
  // ...cut at the video's end, its one file played from 0 to it
  const fd = video('one', { fps: 30, duration: 4, audio: 'audio/narration.wav' }, { audio: 'narration.wav', ...one('Hi.', 3, 5) });
  const ft = H.wordsTiming(fd, { audio: 'narration.wav', ...one('Hi.', 3, 5) }, 4);
  expect('wordsTiming: one file plays from 0, cut at the video\'s end',
    JSON.stringify(ft.pieces) === JSON.stringify([{ lo: 0, hi: 4, off: 0 }]) && ft.mapped[0]?.kind === 'own' && ft.how === '' && !ft.notes.length, JSON.stringify(ft));

  // (2) the words' sha256 beats a name: music/take.wav first, audio/take.wav (theirs) at 3 s
  const take = 'the recorded take';
  const td = video('take', { fps: 30, duration: 12, audio: [{ file: 'music/take.wav', at: 0, dur: 3 }, { file: 'audio/take.wav', at: 3, dur: 5 }] },
    { audio: 'take.wav', audioSha256: sha(take), ...one('Hello.', 0.2, 0.8) }, { 'music/take.wav': 'the music', 'audio/take.wav': take });
  const tt = H.wordsTiming(td, { audio: 'take.wav', audioSha256: sha(take), ...one('Hello.', 0.2, 0.8) });
  expect('wordsTiming: the file with the words\' sha256 is theirs, the same-named one left aside with a note',
    tt.mapped.length === 1 && tt.mapped[0].name === 'audio/take.wav' && JSON.stringify(tt.pieces) === JSON.stringify([{ lo: 0, hi: 5, off: 3 }]) && /music\/take\.wav has the name/.test(tt.notes.join('\n')), JSON.stringify(tt));

  // (3) a mix segment and a raw-voice segment, each on its own
  const vd = video('raw', { fps: 30, duration: 12, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/narration.wav', at: 2, from: 0, dur: 5 }] },
    { audio: 'narration.wav', ...one('Hello.', 0.2, 0.8) }, {}, 2);
  const vt = H.wordsTiming(vd, { audio: 'narration.wav', ...one('Hello.', 0.2, 0.8) });
  const vw = H.mapWords(words(one('Hello.', 0.2, 0.8)), vt.pieces);
  expect('wordsTiming: a mix segment doesn\'t hide the raw voice another plays (heard at 2.2 s)',
    vt.mapped.map((s: any) => s.kind).join(' ') === 'mix own' && vw.length === 1 && vw[0].start === 2.2, JSON.stringify({ vt, vw }));

  // nothing played that the words are on: their own times, and why
  const nd = video('none', { fps: 30, duration: 12, audio: 'audio/music.wav' }, { audio: 'narration.wav', ...one('Hello.', 0.2, 0.8) });
  const nt = H.wordsTiming(nd, { audio: 'narration.wav', ...one('Hello.', 0.2, 0.8) }, 12);
  expect('wordsTiming: no file of theirs played: their own times (cut at the end), and a note says why',
    !nt.mapped.length && JSON.stringify(nt.pieces) === JSON.stringify([{ lo: 0, hi: 12, off: 0 }]) && /timed on narration\.wav, which video\.json doesn't play \(it plays audio\/music\.wav\)/.test(nt.notes.join('\n')), JSON.stringify(nt));

  // (4) videoLength as the engine resolves it: video.json's duration, else the last segment's end, else
  // data/audio.json's duration
  const l1 = H.videoLength(video('len1', { fps: 30, duration: 9, audio: [{ file: 'a.wav', at: 5, dur: 6 }] }, one('x', 0, 1)));
  const l2 = H.videoLength(video('len2', { fps: 30, audio: [{ file: 'm.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', at: 5, dur: 6 }] }, one('x', 0, 1)));
  const l3 = H.videoLength(video('len3', { fps: 30, audio: null }, one('x', 0, 1), { 'data/audio.json': JSON.stringify({ duration: 7.5 }) }));
  const l4 = H.videoLength(video('len4', { fps: 30, audio: null }, one('x', 0, 1)));
  expect('videoLength: video.json\'s duration, else the last segment\'s end, else data/audio.json, else unknown',
    l1.seconds === 9 && l2.seconds === 11 && /segments/.test(l2.from) && l3.seconds === 7.5 && l4.seconds === undefined, JSON.stringify([l1, l2, l3, l4]));
} finally {
  for (let i = 0; i < 20; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
