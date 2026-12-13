#!/usr/bin/env bun
// Offline tests of soundtrack's scripts/heard.ts, the one rule for where a video's narration is heard (subtitles.ts,
// youtube.ts check and shorts.ts snap read it): its pieces, mapWords and videoLength, and the translation's sentences
// over the original's (sentencePairs, playsOf, heardOf), called directly. No network, no paid call. Run:
// bun evals/tests/test_heard.ts
import { chmodSync, cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
/** videos/<name>/ with its mix as mix.py leaves it, `rec` the rest of the record (inputs, plan, resolved): made from
 *  data/words.json as it is (under "data") and naming the stand-in mix.wav it made (outputs). */
function mixed(name: string, vj: object, doc: object, files: Record<string, string>, rec: object): string {
  const vd = video(name, vj, doc, files);
  const mix = `the ${name} mix`;
  mkdirSync(path.join(vd, 'audio'), { recursive: true });
  writeFileSync(path.join(vd, 'audio', 'mix.wav'), mix);
  writeFileSync(path.join(vd, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(JSON.stringify(doc)) }, outputs: { 'mix.wav': sha(mix) }, ...rec }));
  return vd;
}
/** The words' starts on the video's clock, "word@start" each. */
const heardAt = (vd: string, doc: any, end?: number) => H.mapWords(words(doc), H.wordsTiming(vd, doc, end).pieces).map((w: any) => `${w.w}@${+w.start.toFixed(6)}`).join(' ');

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
  // (each fixture's take written, its sha256 given: a name alone tells no file played)
  const edgeDoc = { audio: 'narration.wav', audioSha256: sha('the edge take'), ...one('Edge.', 0.3, 0.5) };
  const ed = video('edge', { fps: 30, duration: 12, audio: [{ file: 'audio/narration.wav', at: 0, from: 0.1, dur: 0.2 }] }, edgeDoc, { 'audio/narration.wav': 'the edge take' });
  const et = H.wordsTiming(ed, edgeDoc);
  expect('wordsTiming: a segment from 0.1 s for 0.2 s ends at 0.300 s, and a word starting there isn\'t in it',
    et.pieces.length === 1 && et.pieces[0].hi === 0.3 && H.mapWords(words(one('Edge.', 0.3, 0.5)), et.pieces).length === 0, JSON.stringify(et));
  // ...cut at the video's end, its one file played from 0 to it
  const oneDoc = { audio: 'narration.wav', audioSha256: sha('the one take'), ...one('Hi.', 3, 5) };
  const fd = video('one', { fps: 30, duration: 4, audio: 'audio/narration.wav' }, oneDoc, { 'audio/narration.wav': 'the one take' });
  const ft = H.wordsTiming(fd, oneDoc, 4);
  expect('wordsTiming: one file plays from 0, cut at the video\'s end',
    JSON.stringify(ft.pieces) === JSON.stringify([{ lo: 0, hi: 4, off: 0 }]) && ft.mapped[0]?.kind === 'own' && ft.how === '' && !ft.notes.length, JSON.stringify(ft));

  // (2) the words' sha256 beats a name: music/take.wav first, audio/take.wav (theirs) at 3 s
  const take = 'the recorded take';
  const td = video('take', { fps: 30, duration: 12, audio: [{ file: 'music/take.wav', at: 0, dur: 3 }, { file: 'audio/take.wav', at: 3, dur: 5 }] },
    { audio: 'take.wav', audioSha256: sha(take), ...one('Hello.', 0.2, 0.8) }, { 'music/take.wav': 'the music', 'audio/take.wav': take });
  const tt = H.wordsTiming(td, { audio: 'take.wav', audioSha256: sha(take), ...one('Hello.', 0.2, 0.8) });
  expect('wordsTiming: the file with the words\' sha256 is theirs, the same-named one left aside with a note',
    tt.mapped.length === 1 && tt.mapped[0].name === 'audio/take.wav' && JSON.stringify(tt.pieces) === JSON.stringify([{ lo: 0, hi: 5, off: 3 }]) && /music\/take\.wav has the name/.test(tt.notes.join('\n')), JSON.stringify(tt));

  // (3) a mix segment and a raw-voice segment, each on its own (the raw voice there: one not there may hold the mix,
  // and where the words are heard then can't be told, below)
  const rawDoc = { audio: 'narration.wav', audioSha256: sha('the raw voice'), ...one('Hello.', 0.2, 0.8) };
  const vd = video('raw', { fps: 30, duration: 12, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/narration.wav', at: 2, from: 0, dur: 5 }] },
    rawDoc, { 'audio/narration.wav': 'the raw voice' }, 2);
  const vt = H.wordsTiming(vd, rawDoc);
  const vw = H.mapWords(words(one('Hello.', 0.2, 0.8)), vt.pieces);
  expect('wordsTiming: a mix segment doesn\'t hide the raw voice another plays (heard at 2.2 s)',
    vt.mapped.map((s: any) => s.kind).join(' ') === 'mix own' && vw.length === 1 && vw[0].start === 2.2, JSON.stringify({ vt, vw }));

  // nothing played that the words are on: their own times, and why
  const noneDoc = { audio: 'narration.wav', audioSha256: sha('the narration, not played'), ...one('Hello.', 0.2, 0.8) };
  const nd = video('none', { fps: 30, duration: 12, audio: 'audio/music.wav' }, noneDoc, { 'audio/music.wav': 'the music' });
  const nt = H.wordsTiming(nd, noneDoc, 12);
  expect('wordsTiming: no file of theirs played: their own times (cut at the end), and a note says why',
    !nt.mapped.length && JSON.stringify(nt.pieces) === JSON.stringify([{ lo: 0, hi: 12, off: 0 }]) && /timed on narration\.wav, which video\.json doesn't play \(it plays audio\/music\.wav\)/.test(nt.notes.join('\n')), JSON.stringify(nt));

  // codex's sixth review of a998689: the words of a recording sound at 0.2-0.8 ("First.") and 3.2-3.8 s ("Second.")
  const rec6 = 'a stand-in for the recorded take', takeSha = sha(rec6);
  const takeDoc = { audio: 'take.wav', audioSha256: takeSha, lines: [{ text: 'First.', words: [{ w: 'First.', start: 0.2, end: 0.8 }] }, { text: 'Second.', words: [{ w: 'Second.', start: 3.2, end: 3.8 }] }] };
  const takeFiles = { 'audio/take.wav': rec6 };
  // (1) one recording used twice: a block at 0 from 0, one at 4 from 3, each a second (mix.py's first match is the
  // record's layer, voice[0]); every block of the file is heard, each at its own at - from
  const twice = (name: string, rows: object[], plan: object) => mixed(name, { fps: 30, duration: 5, audio: 'audio/mix.wav' }, takeDoc, takeFiles, {
    inputs: { [`videos/${name}/audio/take.wav`]: takeSha }, plan,
    resolved: { duration: 5, voice: rows.map((r) => ({ file: `videos/${name}/audio/take.wav`, gain_db: 0, ...r })), music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0 } } } });
  const blocks = { voice: [{ file: 'audio/take.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/take.wav', at: 4, from: 3, dur: 1 }] };
  const tw = twice('twice', [{ at: 0, from: 0, end: 1 }, { at: 4, from: 3, end: 5 }], blocks);
  const twt = H.wordsTiming(tw, takeDoc);
  expect('wordsTiming: one recording in two voice blocks is heard in both ("First." at 0.2 s, "Second." at 4.2 s), each block its shift',
    heardAt(tw, takeDoc) === 'First.@0.2 Second.@4.2' && twt.shift === 0 && twt.shifts.join(' ') === '0 1' && / \(0\.000 and \+1\.000 s, where the video's mix places them\)/.test(twt.how)
    && !twt.notes.length, JSON.stringify({ twt, at: heardAt(tw, takeDoc) }));
  // ...the mix's 4-5 s alone, played at 0 s: "Second." at 0.2 s
  writeFileSync(path.join(tw, 'video.json'), JSON.stringify({ fps: 30, duration: 1, audio: [{ file: 'audio/mix.wav', at: 0, from: 4, dur: 1 }] }));
  expect('wordsTiming: the second block\'s stretch of the mix, played alone at 0 s, has "Second." at 0.2 s', heardAt(tw, takeDoc) === 'Second.@0.2', heardAt(tw, takeDoc));
  // ...a record from before voice rows kept "from": each block's from is its plan's, in order (m:ss as a plan has it)
  const old = twice('twice-old', [{ at: 0, end: 1 }, { at: 4, end: 5 }], { voice: [{ file: 'audio/take.wav', at: 0, dur: 1 }, { file: 'audio/take.wav', at: 4, from: '0:03', dur: 1 }] });
  expect('wordsTiming: an older record (no "from" on its voice rows) takes each block\'s from from its plan', heardAt(old, takeDoc) === 'First.@0.2 Second.@4.2', heardAt(old, takeDoc));
  // (2) the recording as music, trimmed: at 4 from 3 for 1 s (the record's music row: file, at, from, end). The lyric
  // the trim cut ("First.") isn't heard; with no inputs to match, the layer the record names (music) still bounds it
  const song = (name: string, inputs: boolean) => mixed(name, { fps: 30, duration: 5, audio: 'audio/mix.wav' }, takeDoc, takeFiles, {
    ...(inputs ? { inputs: { [`videos/${name}/audio/take.wav`]: takeSha } } : {}), plan: { music: { file: 'audio/take.wav', at: 4, from: 3, dur: 1 } },
    resolved: { duration: 5, voice: [], music: { file: `videos/${name}/audio/take.wav`, at: 4, from: 3, end: 5 }, timing_data: { 'words.json': { layer: 'music', shift_s: 1 } } } });
  const sg = song('song', true), sg2 = song('song-layer', false);
  expect('wordsTiming: words timed on the music are heard only where the mix plays it: a trimmed song\'s cut lyric isn\'t ("Second." at 4.2 s alone)',
    heardAt(sg, takeDoc) === 'Second.@4.2' && heardAt(sg2, takeDoc) === 'Second.@4.2', `${heardAt(sg, takeDoc)} | ${heardAt(sg2, takeDoc)}`);
  // (3) a mix that never played the recording (music only: its record read data/words.json, layer null), its first
  // 2 s, then the recording itself at 3 s: the words are heard where the recording plays (3.2 s), none in the mix
  const music = 'a stand-in for the music';
  const mo = mixed('music-only', { fps: 30, duration: 4, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/take.wav', at: 3, from: 0, dur: 1 }] }, takeDoc, { ...takeFiles, 'audio/music.wav': music }, {
    inputs: { 'videos/music-only/audio/music.wav': sha(music) }, plan: { music: { file: 'audio/music.wav' } },
    resolved: { duration: 5, voice: [], music: { file: 'videos/music-only/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const mot = H.wordsTiming(mo, takeDoc);
  expect('wordsTiming: a mix that never played the words\' file holds none of them when the video plays that file itself (3.2 s only), and says so',
    heardAt(mo, takeDoc) === 'First.@3.2' && mot.mapped.map((s: any) => s.kind).join(' ') === 'own' && /audio\/mix\.wav holds none of data\/words\.json's words[^\n]*audio\/take\.wav, itself/.test(mot.notes.join('\n')),
    JSON.stringify({ mot, at: heardAt(mo, takeDoc) }));
  // ...kept: words timed on the finished mix (their audioSha256 is its) map through its segments: 1.2 s in it, from
  // 1 s at 5 s, is 5.2 s
  const onMixDoc = { audio: 'mix.wav', audioSha256: sha('the on-mix mix'), ...one('Mixed.', 1.2, 1.6) };
  const om = mixed('on-mix', { fps: 30, duration: 9, audio: [{ file: 'audio/mix.wav', at: 5, from: 1, dur: 3 }] }, onMixDoc, {}, {
    inputs: {}, resolved: { duration: 5, voice: [], music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  // ...and words of a file nothing else plays, a record naming no layer: as mix.py takes them, video time in the mix
  const vtDoc = { audio: 'narration.wav', audioSha256: sha('the video-time narration'), ...one('Hello.', 2.2, 2.6) };
  const vt2 = mixed('video-time', { fps: 30, duration: 3, audio: [{ file: 'audio/mix.wav', at: 0, from: 2, dur: 3 }] }, vtDoc, {}, {
    resolved: { duration: 5, voice: [{ file: 'videos/video-time/audio/narration.wav', at: 0, from: 0, end: 5 }], timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  expect('wordsTiming: words timed on the finished mix map through its segments; words no other file plays, with no layer, are in the mix at video time',
    heardAt(om, onMixDoc) === 'Mixed.@5.2' && heardAt(vt2, vtDoc) === 'Hello.@0.2', `${heardAt(om, onMixDoc)} | ${heardAt(vt2, vtDoc)}`);

  // codex's seventh review of ec9d1e6 (4): one recording placed at 10/30 s from 0 for 10/30 s, then at 20/30 s from
  // 10/30 s, both 16,000 samples later at 48 kHz, though the record's seconds round to 0.333 and 0.334 s: a word
  // across the seam ("Hello.", 0.2-0.8 s) is heard once, at 0.533 s, by the rows' samples; a record from before them,
  // by its plan's times to a sample (rows with "from", and rows from before "from" too)
  const third = 1 / 3, helloDoc = { audio: 'take.wav', audioSha256: takeSha, ...one('Hello.', 0.2, 0.8) };
  const seam = (name: string, rows: object[]) => mixed(name, { fps: 30, duration: 2, audio: 'audio/mix.wav' }, helloDoc, takeFiles, {
    inputs: { [`videos/${name}/audio/take.wav`]: takeSha },
    plan: { voice: [{ file: 'audio/take.wav', at: 10 / 30, from: 0, dur: 10 / 30 }, { file: 'audio/take.wav', at: 20 / 30, from: 10 / 30, dur: 1 }], duration: 2 },
    resolved: { duration: 2, voice: rows.map((r) => ({ file: `videos/${name}/audio/take.wav`, gain_db: 0, ...r })), music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0.3333 } } } });
  const samples = [{ at_samples: 16000, from_samples: 0, end_samples: 32000, sample_rate: 48000 }, { at_samples: 32000, from_samples: 16000, end_samples: 80000, sample_rate: 48000 }];
  const s1 = seam('seam', [{ at: 0.333, from: 0, end: 0.667, ...samples[0] }, { at: 0.667, from: 0.333, end: 1.667, ...samples[1] }]);
  const s2 = seam('seam-from', [{ at: 0.333, from: 0, end: 0.667 }, { at: 0.667, from: 0.333, end: 1.667 }]);
  const s3 = seam('seam-old', [{ at: 0.333, end: 0.667 }, { at: 0.667, end: 1.667 }]);
  const s1t = H.wordsTiming(s1, helloDoc);
  expect('wordsTiming: two blocks that carry on one another by their samples are one piece: a word across the seam once ("Hello." at 0.533 s)',
    heardAt(s1, helloDoc) === 'Hello.@0.533333' && s1t.pieces.length === 1 && s1t.shifts.length === 1 && Math.abs(s1t.shifts[0] - third) < 1e-6, JSON.stringify({ s1t, at: heardAt(s1, helloDoc) }));
  expect('wordsTiming: a record from before the samples takes its plan\'s times to a sample at 48 kHz: the word once, rows with "from" or without',
    heardAt(s2, helloDoc) === 'Hello.@0.533333' && heardAt(s3, helloDoc) === 'Hello.@0.533333', `${heardAt(s2, helloDoc)} | ${heardAt(s3, helloDoc)}`);
  // ...a plan that doesn't agree with its rows (edited since, by hand) isn't taken: the rows' own seconds
  const s4 = mixed('seam-edited', { fps: 30, duration: 6, audio: 'audio/mix.wav' }, takeDoc, takeFiles, { inputs: { 'videos/seam-edited/audio/take.wav': takeSha },
    plan: { voice: [{ file: 'audio/take.wav', at: 2, dur: 1 }] }, resolved: { duration: 6, voice: [{ file: 'videos/seam-edited/audio/take.wav', at: 0, from: 0, end: 1, gain_db: 0 }], music: null, timing_data: { 'words.json': { layer: 'voice', shift_s: 0 } } } });
  expect('wordsTiming: a plan that disagrees with its record\'s rows is left aside for the rows\' seconds', heardAt(s4, takeDoc) === 'First.@0.2', heardAt(s4, takeDoc));

  // codex's seventh review (5): a music-only audio/mix.wav at 0-2 s and other/mix.wav at 3-5 s, the words naming
  // other/mix.wav (no audioSha256), a fresh record naming no layer: the path the words name is theirs, so the mix
  // holds none of them (3.2 s only); a path naming audio/mix.wav is the mix (0.2 s only)
  const otherDoc = (audio: string) => ({ audio, ...one('Hello.', 0.2, 0.8) });
  const twoMixes = (name: string, audio: string, segs = [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }], resolved?: object) =>
    mixed(name, { fps: 30, duration: 6, audio: segs }, otherDoc(audio), { 'other/mix.wav': 'another mix', 'audio/music.wav': music }, {
      inputs: { [`videos/${name}/audio/music.wav`]: sha(music) }, plan: { music: { file: 'audio/music.wav' } },
      resolved: resolved ?? { duration: 5, voice: [], music: { file: `videos/${name}/audio/music.wav`, at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const om5 = twoMixes('other-mix', 'other/mix.wav'), om5t = H.wordsTiming(om5, otherDoc('other/mix.wav'));
  const am5 = twoMixes('audio-mix', 'audio/mix.wav'), am5t = H.wordsTiming(am5, otherDoc('audio/mix.wav'));
  expect('wordsTiming: the path the words name (other/mix.wav) is theirs, and the mix (audio/mix.wav), sharing its name, holds none of them: 3.2 s only',
    heardAt(om5, otherDoc('other/mix.wav')) === 'Hello.@3.2' && om5t.mapped.map((s: any) => `${s.kind}:${s.name}`).join(' ') === 'own:other/mix.wav'
    && /audio\/mix\.wav holds none of data\/words\.json's words[^\n]*other\/mix\.wav, itself/.test(om5t.notes.join('\n')) && !om5t.ambiguous, JSON.stringify({ om5t, at: heardAt(om5, otherDoc('other/mix.wav')) }));
  expect('wordsTiming: a path naming audio/mix.wav is the mix (0.2 s only)',
    heardAt(am5, otherDoc('audio/mix.wav')) === 'Hello.@0.2' && am5t.mapped.map((s: any) => s.kind).join(' ') === 'mix' && !am5t.notes.length && !am5t.ambiguous, JSON.stringify(am5t));
  // codex's eighth review of 6436061 (3): "mix.wav" alone names two files (a fresh music-only mix played from 0 at
  // 1 s for 1.5 s, then other/mix.wav at 3 s), and nothing says which. Nothing places them: no cue over the music's
  // silence at 1.2 s (mix.py's video time) nor anywhere else, and `ambiguous` names both files and asks for a path or
  // an audioSha256. (The same with the bare name in the earlier fixture, which once gave 0.2 s.) A record placing
  // them by a sha256 (its layer: voice at 0.5 s) still does, and a note says the name was shared
  const nm8 = twoMixes('name-mix', 'mix.wav', [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1.5 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }]);
  const nm8t = H.wordsTiming(nm8, otherDoc('mix.wav')), nm5 = twoMixes('name-mix-5', 'mix.wav'), nm5t = H.wordsTiming(nm5, otherDoc('mix.wav'));
  const asks = (t: any) => typeof t.ambiguous === 'string' && /the recording the words were timed on \(mix\.wav\) isn't there and no sha256 says what it was: restore it, or give its audioSha256/.test(t.ambiguous);
  expect('wordsTiming: a name two files played share, nothing saying which: nothing placed (no "Hello." at 1.2 s or 0.2 s), and `ambiguous` says the file the words name isn\'t there and asks for it or its audioSha256',
    heardAt(nm8, otherDoc('mix.wav')) === '' && !nm8t.pieces.length && !nm8t.mapped.length && asks(nm8t) && heardAt(nm5, otherDoc('mix.wav')) === '' && asks(nm5t),
    JSON.stringify({ nm8t, nm5t }));
  const lm8 = twoMixes('name-mix-layer', 'mix.wav', undefined, { duration: 5, voice: [{ file: 'videos/name-mix-layer/audio/narration.wav', at: 0.5, from: 0, end: 2 }], music: null,
    timing_data: { 'words.json': { layer: 'voice', shift_s: 0.5 } } });
  const lm8t = H.wordsTiming(lm8, otherDoc('mix.wav'));
  // (codex's thirty-fourth review: with no sha256 for the file the words name, which files played hold them can't be
  // told, the mix's record placing them or not: refused, as above; it once placed them, 0.7 s)
  expect('wordsTiming: the same shared name, with the mix\'s record placing them (its layer, voice at 0.5 s): refused too, the file the words name not there and no sha256 for it',
    heardAt(lm8, otherDoc('mix.wav')) === '' && asks(lm8t), JSON.stringify(lm8t));

  // codex's eighth review (2): words naming audio/take.wav, the file there, with no audioSha256, and a mix (as mix.py
  // records it: its inputs' sha256, the voice row at 0.5 s from 0 in samples, no layer named, since nothing gave mix.py
  // a sha256) placing it at 0.5 s: the sha256 the record kept for that path (the file's, unchanged) stands for theirs,
  // so "Hello." (0.2-0.8 s in take.wav) is at 0.7 s, the mix alone or beside a raw segment of take.wav trimmed from
  // 1 s (none of the words in it)
  const takeOnly = 'a stand-in for the take, its sound at 0.2-0.8 s';
  const pathDoc = { audio: 'audio/take.wav', ...one('Hello.', 0.2, 0.8) };
  const placedAt = (name: string, audio: unknown, takeSha = sha(takeOnly)) => mixed(name, { fps: 30, duration: 4, audio }, pathDoc, { 'audio/take.wav': takeOnly }, {
    inputs: { [`videos/${name}/audio/take.wav`]: takeSha }, plan: { voice: [{ file: 'audio/take.wav', at: 0.5 }], duration: 2.5 },
    resolved: { duration: 2.5, voice: [{ file: `videos/${name}/audio/take.wav`, at: 0.5, from: 0, end: 2, gain_db: 0, at_samples: 24000, from_samples: 0, end_samples: 96000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const p1 = placedAt('path-alone', 'audio/mix.wav');
  const p2 = placedAt('path-raw', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/take.wav', at: 3, from: 1, dur: 0.5 }]);
  const p2t = H.wordsTiming(p2, pathDoc);
  expect('wordsTiming: a path the words name, with no audioSha256, finds the mix\'s placement of that file by the sha256 its record kept: 0.7 s, the mix alone or beside a raw segment of it from 1 s',
    heardAt(p1, pathDoc) === 'Hello.@0.7' && heardAt(p2, pathDoc) === 'Hello.@0.7' && p2t.mapped.map((s: any) => s.kind).join(' ') === 'mix own' && p2t.shifts.join(' ') === '0.5' && !p2t.notes.length,
    `${heardAt(p1, pathDoc)} | ${JSON.stringify(p2t)}`);
  // codex's ninth review of 8f7dec2 (2): the mix's record holds (made from these words, the mix it made), so the
  // input it kept at the path the words name is theirs, by the sha256 it recorded, whatever is at that path now: the
  // take renamed away, or replaced by another recording (the mix unchanged), "Hello." stays at 0.7 s, where the mix
  // plays it (both once gave 0.2 s, video time); the mix played from 0.9 s holds the word's last 0.4 s (0-0.4 s; it
  // once held none). Another recording at that path, played raw beside the mix, is left aside with a note (it once
  // took the words, 3.2 s, and the mix none)
  const span = (vd: string, doc: any) => H.mapWords(words(doc), H.wordsTiming(vd, doc).pieces).map((w: any) => `${w.w}@${+w.start.toFixed(6)}-${+w.end.toFixed(6)}`).join(' ');
  const p3 = placedAt('path-stale', 'audio/mix.wav', sha('the take as it was when mixed'));
  const p3t = H.wordsTiming(p3, pathDoc);
  const pr = placedAt('path-renamed', 'audio/mix.wav');
  renameSync(path.join(pr, 'audio', 'take.wav'), path.join(pr, 'audio', 'take-old.wav'));
  const prt = H.wordsTiming(pr, pathDoc);
  expect('wordsTiming: with no audioSha256, the input the mix\'s record kept at the path the words name is theirs: the take renamed or replaced since, "Hello." stays at 0.7 s, no note',
    heardAt(p3, pathDoc) === 'Hello.@0.7' && p3t.shifts.join(' ') === '0.5' && !p3t.notes.length && heardAt(pr, pathDoc) === 'Hello.@0.7' && prt.shifts.join(' ') === '0.5' && !prt.notes.length,
    `${JSON.stringify(p3t)} | ${JSON.stringify(prt)}`);
  const pf = placedAt('path-from', [{ file: 'audio/mix.wav', at: 0, from: 0.9, dur: 1.6 }]);
  renameSync(path.join(pf, 'audio', 'take.wav'), path.join(pf, 'audio', 'take-old.wav'));
  expect('wordsTiming: the mix played from 0.9 s, the take renamed: the word\'s last 0.4 s is heard (0-0.4 s)', span(pf, pathDoc) === 'Hello.@0-0.4', span(pf, pathDoc));
  const ps = placedAt('path-stale-raw', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/take.wav', at: 3, from: 0, dur: 1 }], sha('the take as it was when mixed'));
  const pst = H.wordsTiming(ps, pathDoc);
  expect('wordsTiming: another recording now at the path the words name, played raw beside the mix, is left aside with a note: "Hello." at 0.7 s only',
    heardAt(ps, pathDoc) === 'Hello.@0.7' && pst.mapped.map((s: any) => s.kind).join(' ') === 'mix'
    && /audio\/take\.wav, the file data\/words\.json names, isn't the one its words were timed on[^\n]*audio\/mix\.wav\.request\.json kept for that path[^\n]*another recording, left aside/.test(pst.notes.join('\n')),
    JSON.stringify(pst));
  // ...a path the words name with nothing there and nothing the record kept at it: what they were timed on can't be
  // told, so nothing is placed (codex's thirty-fourth review; taken as mix.py took them, video time, 0.2 s, it once
  // was, with a note)
  const goneDoc = { audio: 'audio/gone.wav', ...one('Hello.', 0.2, 0.8) };
  const pg = mixed('path-gone', { fps: 30, duration: 4, audio: 'audio/mix.wav' }, goneDoc, { 'audio/take.wav': takeOnly }, {
    inputs: { 'videos/path-gone/audio/take.wav': sha(takeOnly) }, plan: { voice: [{ file: 'audio/take.wav', at: 0.5 }], duration: 2.5 },
    resolved: { duration: 2.5, voice: [{ file: 'videos/path-gone/audio/take.wav', at: 0.5, from: 0, end: 2, gain_db: 0, at_samples: 24000, from_samples: 0, end_samples: 96000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const pgt = H.wordsTiming(pg, goneDoc);
  expect('wordsTiming: a path the words name with nothing there, which the mix\'s record never kept: nothing placed, the file named and its audioSha256 asked for',
    heardAt(pg, goneDoc) === '' && /the recording the words were timed on \(audio\/gone\.wav\) isn't there and no sha256 says what it was/.test(pgt.ambiguous ?? ''),
    JSON.stringify(pgt));
  // codex's tenth review of 422f58d (10): take A mixed at 0 s and take B at 1 s (as mix.py records them: inputs by
  // path with their sha256, rows in samples, no layer), the words naming audio/b.wav with no audioSha256 ("Hello.",
  // 0.2-0.8 s): 1.2 s. Raw B replaced since by a hard link to A, the mix unchanged: still 1.2 s, the path the record
  // kept before any other name for the same file now (A, the first input that was, once won: 0.2 s). Words naming a
  // hard link to B, a path the record never kept, still find B's input through it
  const aBody = 'a stand-in for take A', bBody = 'a stand-in for take B';
  const linkDoc = (audio: string) => ({ audio, ...one('Hello.', 0.2, 0.8) });
  const ab = (name: string, audio = 'audio/b.wav') => mixed(name, { fps: 30, duration: 4, audio: 'audio/mix.wav' }, linkDoc(audio), { 'audio/a.wav': aBody, 'audio/b.wav': bBody }, {
    inputs: { [`videos/${name}/audio/a.wav`]: sha(aBody), [`videos/${name}/audio/b.wav`]: sha(bBody) },
    plan: { voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: 'audio/b.wav', at: 1 }], duration: 3 },
    resolved: { duration: 3, voice: [
      { file: `videos/${name}/audio/a.wav`, at: 0, from: 0, end: 1, gain_db: 0, at_samples: 0, from_samples: 0, end_samples: 48000, sample_rate: 48000 },
      { file: `videos/${name}/audio/b.wav`, at: 1, from: 0, end: 3, gain_db: 0, at_samples: 48000, from_samples: 0, end_samples: 144000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const lk0 = ab('link-control'), lk1 = ab('link-replaced'), lk2 = ab('link-alias', 'audio/b-link.wav');
  rmSync(path.join(lk1, 'audio', 'b.wav'));
  linkSync(path.join(lk1, 'audio', 'a.wav'), path.join(lk1, 'audio', 'b.wav'));
  linkSync(path.join(lk2, 'audio', 'b.wav'), path.join(lk2, 'audio', 'b-link.wav'));
  expect('wordsTiming: the input the record kept at the path the words name comes before a hard link made since: B replaced by a link to A, "Hello." stays at 1.2 s; a link to B the record never kept still finds B',
    heardAt(lk0, linkDoc('audio/b.wav')) === 'Hello.@1.2' && heardAt(lk1, linkDoc('audio/b.wav')) === 'Hello.@1.2' && heardAt(lk2, linkDoc('audio/b-link.wav')) === 'Hello.@1.2'
    && !H.wordsTiming(lk1, linkDoc('audio/b.wav')).notes.length,
    `${heardAt(lk0, linkDoc('audio/b.wav'))} | ${JSON.stringify(H.wordsTiming(lk1, linkDoc('audio/b.wav')))} | ${heardAt(lk2, linkDoc('audio/b-link.wav'))}`);

  // codex's tenth review (1): one file played in two segments that carry on one another, their times evaluated before
  // writing JSON. At 8/30 s from 0 for 32/30 s, then at 40/30 s from 32/30 s for 1 s: the render's microseconds give
  // offsets of 0.266667 and 0.266666 s (sorted by offset, the second came first and the first's start was lost, so
  // "Hello." at 0.2-0.8 s was heard nowhere). At 1/30 s from 0 for 31/30 s, then at 32/30 s from 31/30 s: offsets a
  // little over a microsecond apart in floating point (a word across the seam, 0.8-1.2 s, was heard twice). One piece
  // each: "Hello." at 0.467 s, as the file played whole has it; the word across the seam once
  const splitAt = (name: string, segs: number[][], w: [number, number]) => {
    const doc = { audio: 'audio/narration.wav', ...one('Hello.', ...w) };
    return { vd: video(name, { fps: 30, duration: 3, audio: segs.map(([at, from, dur]) => ({ file: 'audio/narration.wav', at, from, dur })) }, doc, { 'audio/narration.wav': 'a stand-in narration' }), doc };
  };
  const u1 = splitAt('split-whole', [[8 / 30, 0, 64 / 30]], [0.2, 0.8]);
  const k1 = splitAt('split-thirds', [[8 / 30, 0, 32 / 30], [40 / 30, 32 / 30, 1]], [0.2, 0.8]);
  const k2 = splitAt('split-seam', [[1 / 30, 0, 31 / 30], [32 / 30, 31 / 30, 1]], [0.8, 1.2]);
  const k1t = H.wordsTiming(k1.vd, k1.doc, 3), k2t = H.wordsTiming(k2.vd, k2.doc, 3);
  expect('wordsTiming: one file in two segments on one clock, their offsets a microsecond apart as the render rounds them, is one piece from the first one\'s start: "Hello." at 0.467 s as unsplit; a word across the seam once',
    heardAt(u1.vd, u1.doc, 3) === 'Hello.@0.466667' && heardAt(k1.vd, k1.doc, 3) === 'Hello.@0.466667' && k1t.pieces.length === 1 && k1t.pieces[0].lo === 0
    && span(k2.vd, k2.doc) === 'Hello.@0.833333-1.233333' && k2t.pieces.length === 1 && k2t.pieces[0].lo === 0,
    `${heardAt(k1.vd, k1.doc, 3)} ${JSON.stringify(k1t.pieces)} | ${span(k2.vd, k2.doc)} ${JSON.stringify(k2t.pieces)}`);
  // ...and on one clock, a gap is no seam: 0-1 s and 2-3 s of the file at their own times stay two pieces (a word in
  // the gap, 1.2-1.8 s, unheard), and overlapping windows join from the earlier start to the later end
  const g1 = splitAt('split-gap', [[0, 0, 1], [2, 2, 1]], [1.2, 1.8]), g2 = splitAt('split-overlap', [[0.5, 0.5, 1.5], [0, 0, 1]], [0.2, 0.8]);
  const g1t = H.wordsTiming(g1.vd, g1.doc, 3), g2t = H.wordsTiming(g2.vd, g2.doc, 3);
  expect('wordsTiming: on one clock, windows past a gap stay apart (a word in the gap unheard); overlapping ones join from the earlier start to the later end',
    g1t.pieces.length === 2 && heardAt(g1.vd, g1.doc, 3) === '' && JSON.stringify(g2t.pieces) === JSON.stringify([{ lo: 0, hi: 2, off: 0 }]) && heardAt(g2.vd, g2.doc, 3) === 'Hello.@0.2',
    `${JSON.stringify(g1t.pieces)} | ${JSON.stringify(g2t.pieces)}`);

  // codex's seventh review (6): where the render will end before there is one, in whole frames (render.ts makes
  // round(length x fps) of them): 4.015 s and 3.987 s at 30 fps are both 120 frames, ending at 4.000 s; at
  // video.json's fps, else 60 (the engine's), else the rate given
  const r1 = H.renderedLength(video('frames1', { fps: 30, duration: 4.015, audio: null }, one('x', 0, 1)));
  const r2 = H.renderedLength(video('frames2', { fps: 30, duration: 3.987, audio: null }, one('x', 0, 1)));
  const r3 = H.renderedLength(video('frames3', { duration: 4.015, audio: null }, one('x', 0, 1)));
  const r4 = H.renderedLength(path.join(root, 'videos', 'frames1'), undefined, 24);
  const r5 = H.renderedLength(video('frames5', { fps: 30, audio: null }, one('x', 0, 1)));
  expect('renderedLength: 4.015 s and 3.987 s at 30 fps end at 4.000 s (120 frames); 60 fps when video.json gives none; another rate when given; unknown stays unknown',
    r1.seconds === 4 && r1.frames === 120 && r1.length === 4.015 && /video\.json, 4\.015 s: 120 frames at 30 fps/.test(r1.from) && r2.seconds === 4 && r2.frames === 120
    && r3.frames === 241 && r3.fps === 60 && r4.frames === 96 && r4.seconds === 4 && r5.seconds === undefined && r5.frames === undefined, JSON.stringify([r1, r2, r3, r4, r5]));

  // codex's eighth review (4): no duration, one segment at 0 for 49/48 s (1.0208333333333333 in video.json) at 24 fps:
  // the engine's length is at + dur as given (its segmentsEnd, imported from the template here), 24.5 frames, which
  // render.ts rounds to 25 (its n1 = Math.round(to * fps), mirrored: render.ts is a script, not a module, so the line
  // itself is checked to still read so). The word at 1.005-1.020833 s is heard; rounded to 1.020833 s first, the
  // length was 24 frames and the video ended at 1.000 s, before it
  const TEMPLATE = path.join(REPO, 'skills', 'code-video', 'assets', 'template-webgl');
  const { segmentsEnd } = await import(path.join(TEMPLATE, 'src', 'engine', 'soundtrack.ts'));
  const renderTs = (await Bun.file(path.join(TEMPLATE, 'scripts', 'render.ts')).text()).includes('n1 = Math.round(to * fps)');
  const seg48 = [{ file: 'audio/narration.wav', at: 0, from: 0, dur: 49 / 48 }];
  const frames48 = Math.round(segmentsEnd(seg48) * 24);
  const lateDoc = { audio: 'audio/narration.wav', ...one('Late.', 1.005, 1.02) };
  const v48 = video('frames48', { fps: 24, audio: seg48 }, lateDoc, { 'audio/narration.wav': 'a stand-in narration' });
  const r48 = H.renderedLength(v48);
  expect('renderedLength: a segment at 0 for 49/48 s at 24 fps is 25 frames, as the engine\'s segmentsEnd and render.ts\'s rounding make it, and a word at 1.005 s is heard',
    renderTs && frames48 === 25 && r48.frames === frames48 && r48.length === 49 / 48 && Math.abs(r48.seconds - 25 / 24) < 1e-12 && heardAt(v48, lateDoc, r48.seconds) === 'Late.@1.005',
    JSON.stringify({ renderTs, frames48, r48, at: heardAt(v48, lateDoc, r48.seconds) }));

  // codex's eleventh review (10): in 1/48000 s, a take placed in the mix at 6003 (its row's at_samples), played raw at
  // (at, from, dur) = (6400, 3200, 42005), then the mix at (48405, 51208, 48000): both 3200 samples later in the video,
  // edge to edge (45205 in the take), but each time rounded on its own puts the offsets at 66,666 and 66,668
  // microseconds, and "Hello." (0.8-1.2 s, across the seam) was heard twice. One piece to half a sample at 48 kHz;
  // the same take placed a sample later (20.8 microseconds) is another placement, heard twice
  const SR = 48000;
  const sampled = (name: string, mixAt: number) => {
    const doc = { audio: 'audio/take.wav', ...one('Hello.', 0.8, 1.2) };
    const vd = mixed(name, { fps: 30, duration: 3, audio: [{ file: 'audio/take.wav', at: 6400 / SR, from: 3200 / SR, dur: 42005 / SR }, { file: 'audio/mix.wav', at: 48405 / SR, from: 51208 / SR, dur: 1 }] },
      doc, { 'audio/take.wav': 'a stand-in take' }, { inputs: { [`videos/${name}/audio/take.wav`]: sha('a stand-in take') },
        resolved: { duration: 3, voice: [{ file: `videos/${name}/audio/take.wav`, at: mixAt / SR, from: 0, end: (mixAt + 2 * SR) / SR, at_samples: mixAt, from_samples: 0, end_samples: mixAt + 2 * SR, sample_rate: SR }], timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
    return { vd, doc, t: H.wordsTiming(vd, doc) };
  };
  const sa = sampled('samples', 6003), sb = sampled('samples-apart', 6004);
  expect('wordsTiming: a take played raw, then inside the mix that placed it to a sample, 3200 samples later both ways, is one piece: a word across the seam once; placed a sample later, two',
    sa.t.pieces.length === 1 && heardAt(sa.vd, sa.doc) === 'Hello.@0.866666' && sb.t.pieces.length === 2 && heardAt(sb.vd, sb.doc).split(' ').length === 2,
    `${JSON.stringify(sa.t.pieces)} ${heardAt(sa.vd, sa.doc)} | ${JSON.stringify(sb.t.pieces)} ${heardAt(sb.vd, sb.doc)}`);

  // codex's twelfth review (7, 8): a translation's sentences over the original's, and where the video plays each.
  // "Good" 0-0.5 s, "morning." 0.5-1 s: two placements apart (0 and 0.7 s) are one play, both words; the whole take
  // twice two plays; a replay split in two (each half again at 2 and 2.7 s) two plays, each whole. "Do not enter."
  // (0-0.3, 0.5-0.8, 1-1.5 s) with its first and third words back to back: one play, "not" missing ("Do ... enter.");
  // a stretch's edge (to 0.2 s) leaves "morning." out of the play
  const gm = [{ w: 'Good', start: 0, end: 0.5 }, { w: 'morning.', start: 0.5, end: 1 }];
  const dn = [{ w: 'Do', start: 0, end: 0.3 }, { w: 'not', start: 0.5, end: 0.8 }, { w: 'enter.', start: 1, end: 1.5 }];
  const summary = (ps: any[]) => ps.map((p) => `${p.placed.length}:${p.missing.join(',') || '-'}`).join(' ');
  const pA = H.playsOf(gm, [{ lo: 0, hi: 0.5, off: 0 }, { lo: 0.5, hi: 1, off: 0.2 }], 0, Infinity);
  const pB = H.playsOf(gm, [{ lo: 0, hi: 1, off: 0 }, { lo: 0, hi: 1, off: 2 }], 0, Infinity);
  const pC = H.playsOf(gm, [{ lo: 0, hi: 0.5, off: 0 }, { lo: 0.5, hi: 1, off: 0.2 }, { lo: 0, hi: 0.5, off: 2 }, { lo: 0.5, hi: 1, off: 2.2 }], 0, Infinity);
  const pD = H.playsOf(dn, [{ lo: 0, hi: 0.3, off: 0 }, { lo: 1, hi: 1.5, off: -0.7 }], 0, Infinity);
  const pE = H.playsOf(gm, [{ lo: 0, hi: 1, off: 0 }], 0, 0.2);
  expect('playsOf: placements apart are one play, a replay another, a replay split in two two whole plays; a word cut out, or past a stretch\'s edge, is missing',
    summary(pA) === '2:-' && summary(pB) === '1:- 1:-' && summary(pC) === '2:- 2:-' && summary(pD) === '2:1' && summary(pE) === '1:1'
    && pE[0].placed[0].words[0].end === 0.2, [pA, pB, pC, pD, pE].map(summary).join(' | '));
  // the halves of "Good morning." played back to front, "morning." at 0 s and "Good" at 1 s, are no "Good morning."
  // (a review found them one whole play, and "Coche rojo." shown as "rojo. Coche"): two plays, each in part; what
  // carries on forward after the jump back joins it ("morning." again at 2 s), and a play only moves forward
  const pF = H.playsOf(gm, [{ lo: 0, hi: 0.5, off: 1 }, { lo: 0.5, hi: 1, off: -0.5 }], 0, Infinity);
  const pG = H.playsOf(gm, [{ lo: 0.5, hi: 1, off: -0.5 }, { lo: 0, hi: 0.5, off: 1 }, { lo: 0.5, hi: 1, off: 1.5 }], 0, Infinity);
  const pH = H.playsOf(dn, [{ lo: 1, hi: 1.5, off: -1 }, { lo: 0, hi: 0.3, off: 1 }, { lo: 0.5, hi: 0.8, off: 1 }], 0, Infinity);
  expect('playsOf: placements that jump back through the sentence start another play, each in part; one forward after the jump joins it',
    summary(pF) === '1:0 1:1' && summary(pG) === '1:0 2:-' && summary(pH) === '1:0,1 2:2'
    && pF[0].placed[0].words[0].w === 'morning.' && pF[1].placed[0].words[0].w === 'Good', [pF, pG, pH].map(summary).join(' | '));
  expect('heardOf: the words heard, each run of missing ones "..."; with none missing, the sentence',
    H.heardOf(dn, [1]) === 'Do ... enter.' && H.heardOf(gm, [1]) === 'Good ...' && H.heardOf(dn, [0, 1]) === '... enter.' && H.heardOf(dn, []) === 'Do not enter.'
    && H.heardOf([{ w: '雪が' }, { w: '溶ける。' }], []) === '雪が溶ける。', [H.heardOf(dn, [1]), H.heardOf(gm, [1]), H.heardOf(dn, [0, 1])].join(' | '));
  // (sentences paired one for one when a paragraph has as many as its line, else the paragraph with the line; a
  // Japanese paragraph with no spaces split into its words first, so its two sentences pair with two)
  const pairs = H.sentencePairs(['No entres. Hola.', 'Todo junto.', '雪が降る。雪が溶ける。'], [dn.concat([{ w: 'Hi.', start: 2, end: 2.2 }]), [...gm, { w: 'Bye.', start: 1.2, end: 1.4 }], [{ w: 'It', start: 0, end: 0.1 }, { w: 'snows.', start: 0.1, end: 0.2 }, { w: 'It', start: 0.3, end: 0.4 }, { w: 'melts.', start: 0.4, end: 0.5 }]], 'es');
  const jaPairs = H.sentencePairs(['雪が降る。雪が溶ける。'], [[{ w: 'It', start: 0, end: 0.1 }, { w: 'snows.', start: 0.1, end: 0.2 }, { w: 'It', start: 0.3, end: 0.4 }, { w: 'melts.', start: 0.4, end: 0.5 }]], 'ja');
  expect('sentencePairs: one for one where the counts match, else the paragraph with its whole line; a Japanese paragraph split into words first',
    pairs.map((p: any) => `${p.para}${p.matched ? 'm' : 'w'}:${H.joinTimed(p.tw)}=${p.ows.length}`).join(' ') === '1m:No entres.=3 1m:Hola.=1 2w:Todo junto.=3 3w:雪が降る。雪が溶ける。=4'
    && jaPairs.length === 2 && jaPairs.every((p: any) => p.matched), JSON.stringify(pairs.map((p: any) => [p.para, p.matched, H.joinTimed(p.tw)])) + JSON.stringify(jaPairs.map((p: any) => H.joinTimed(p.tw))));

  // (4) videoLength as the engine resolves it: video.json's duration, else the last segment's end, else
  // data/audio.json's duration
  const l1 = H.videoLength(video('len1', { fps: 30, duration: 9, audio: [{ file: 'a.wav', at: 5, dur: 6 }] }, one('x', 0, 1)));
  const l2 = H.videoLength(video('len2', { fps: 30, audio: [{ file: 'm.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', at: 5, dur: 6 }] }, one('x', 0, 1)));
  const l3 = H.videoLength(video('len3', { fps: 30, audio: null }, one('x', 0, 1), { 'data/audio.json': JSON.stringify({ duration: 7.5 }) }));
  const l4 = H.videoLength(video('len4', { fps: 30, audio: null }, one('x', 0, 1)));
  expect('videoLength: video.json\'s duration, else the last segment\'s end, else data/audio.json, else unknown',
    l1.seconds === 9 && l2.seconds === 11 && /segments/.test(l2.from) && l3.seconds === 7.5 && l4.seconds === undefined, JSON.stringify([l1, l2, l3, l4]));

  // (5) to (10): whether two spellings name one take, as the folder they are in tells it (heard.ts's sameEntry). A
  // folder set to mind case (`cased`: a Windows folder set so with fsutil, or Linux's), and the one the test runs in
  // as it is (`caseless` where it ignores case); each test where its folder can be had, else skipped
  const SUBS = path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts'), MIX = path.join(REPO, 'skills', 'soundtrack', 'scripts', 'mix.py');
  const put = (dir: string, files: Record<string, string | Buffer>) => { for (const [f, body] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), body); } return dir; };
  /** Whether a folder ignores case: a name written there, read back in capitals. */
  const ignoresCase = (dir: string) => { writeFileSync(path.join(dir, 'probe'), ''); return existsSync(path.join(dir, 'PROBE')); };
  const cased = path.join(root, 'cased'), caseless = path.join(root, 'caseless');
  mkdirSync(cased, { recursive: true }); mkdirSync(caseless, { recursive: true });
  if (process.platform === 'win32') Bun.spawnSync(['fsutil.exe', 'file', 'setCaseSensitiveInfo', cased, 'enable'], { stdout: 'pipe', stderr: 'pipe' });
  const minds = !ignoresCase(cased), ignores = ignoresCase(caseless);
  /** A mono 16-bit WAV at 48 kHz, a sine at `hz` for `s` seconds. */
  const sine = (hz: number, s: number) => {
    const n = Math.round(48000 * s), b = Buffer.alloc(44 + 2 * n);
    b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * hz * i) / 48000)), 44 + 2 * i);
    return b;
  };
  const OLD_EN = '1\n00:00:01,000 --> 00:00:01,500\nThe subtitles from before.\n', OLD_YT = '1\n00:00:01,000 --> 00:00:01,500\nThe older copy.\n';
  /** subtitles.ts --video `given` --lang en in project `pd`, the video's subtitles and its older YouTube copy put
   *  there first: its exit, what it says, and the two files after it ('(gone)', removed). */
  const subtitled = (pd: string, video: string, given = video) => {
    const vd = path.join(pd, 'videos', video);
    put(vd, { 'languages/en/subtitles.en.srt': OLD_EN, 'youtube/subtitles.en.srt': OLD_YT });
    const s = Bun.spawnSync(['bun', SUBS, '--video', given, '--lang', 'en'], { cwd: pd, stdout: 'pipe', stderr: 'pipe' });
    const read = (f: string) => (existsSync(path.join(vd, f)) ? readFileSync(path.join(vd, f), 'utf8') : '(gone)');
    return { code: s.exitCode, out: (s.stdout.toString() + s.stderr.toString()).slice(0, 1500), en: read('languages/en/subtitles.en.srt'), yt: read('youtube/subtitles.en.srt') };
  };
  // (the one cue, "Hello.", from where the word starts: at that time, or the frame before, as a segment's own start
  // puts it, 1.167 s for a word at 1.2 s in a segment at 1 s)
  const cueAt = (srt: string, t: number) => {
    const m = /^1\r?\n(\d\d):(\d\d):(\d\d),(\d{3}) --> [^\n]*\r?\nHello\.\r?\n(\r?\n)?$/.exec(srt), at = m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : NaN;
    return at <= t + 0.0005 && at >= t - 1 / 30 - 0.0005;
  };
  let built = 0, builds = 0;
  /** videos/v/ of project `pd`, its `files`, words and plan, mixed: by mix.py where uv runs it here, else its record
   *  written as mix.py writes it (each voice row to the sample, the files read by their sha256). `before`: a change
   *  made to the folder before it is mixed. */
  const mixedProject = (pd: string, files: Record<string, string | Buffer>, plan: { duration: number; voice: { file: string; at: number; dur?: number }[] }, doc: object, before?: (vd: string) => void) => {
    const vd = put(path.join(pd, 'videos', 'v'), { ...files, 'mix.json': JSON.stringify(plan), 'data/words.json': JSON.stringify(doc) });
    before?.(vd);
    builds++;
    let ok = false;
    try { ok = Bun.spawnSync(['uv', 'run', '--quiet', MIX, 'build', '--video', 'v'], { cwd: pd, stdout: 'pipe', stderr: 'pipe' }).exitCode === 0 && existsSync(path.join(vd, 'audio', 'mix.wav.request.json')); } catch {}
    if (ok) { built++; return vd; }
    const rows = plan.voice.map((r) => {
      const end = r.at + (r.dur ?? ((files[r.file] as Buffer).length - 44) / 96000);
      return { file: `videos/v/${r.file}`, at: r.at, from: 0, end, gain_db: 0, at_samples: Math.round(r.at * 48000), from_samples: 0, end_samples: Math.round(end * 48000), sample_rate: 48000 };
    });
    const mix = sine(220, plan.duration);
    put(vd, { 'audio/mix.wav': mix, 'audio/mix.wav.request.json': JSON.stringify({ tool: 'mix.py', plan_file: 'videos/v/mix.json', plan,
      inputs: Object.fromEntries(plan.voice.map((r) => [`videos/v/${r.file}`, sha(files[r.file])])), data: { 'videos/v/data/words.json': sha(JSON.stringify(doc)) },
      resolved: { duration: plan.duration, voice: rows, music: null, timing_data: { 'audio.json': { layer: null, shift_s: 0 }, 'words.json': { layer: null, shift_s: 0 }, block_gaps: 0 } },
      outputs: { 'mix.wav': sha(mix) } }) });
    return vd;
  };
  const howMixed = () => (built === builds ? 'mixed by mix.py' : built ? 'some mixed by mix.py, the rest by its record as mix.py writes it' : 'its record as mix.py writes it');

  // (5) codex's twenty-fifth review: in a folder that minds case, audio/Mix.wav and audio/mix.wav are two takes (they
  // were taken for one, as Windows and macOS read names, and the words heard where both play). video.json plays
  // Mix.wav at 0 s and mix.wav at 3 s: words naming either are heard where it plays, only there. A name in another case
  // names neither there (codex's twenty-seventh review: a fold alone never makes two names one): MIX.WAV, and Take.wav
  // with only take.wav played, name no file there, and no sha256 says what it held, so nothing is placed (codex's
  // thirty-fourth review: they were taken at their own times, and a copy of either file put back under that name
  // would place them where it plays; for a while Take.wav was taken for take.wav: 3.2 s)
  if (minds) {
    const cv = put(path.join(cased, 'videos', 'two-takes'), { 'audio/Mix.wav': 'the take in Mix.wav', 'audio/mix.wav': 'the take in mix.wav',
      'video.json': JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/Mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/mix.wav', at: 3, from: 0, dur: 2 }] }) });
    const tv = put(path.join(cased, 'videos', 'one-take'), { 'audio/take.wav': 'the take', 'video.json': JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/take.wav', at: 3, from: 0, dur: 2 }] }) });
    const timed = (vd: string, audio: string) => {
      const doc = { audio, ...one('Hello.', 0.2, 0.8) };
      put(vd, { 'data/words.json': JSON.stringify(doc) });
      return { at: heardAt(vd, doc), t: H.wordsTiming(vd, doc) };
    };
    const [upper, lower, alike, take] = [timed(cv, 'audio/Mix.wav'), timed(cv, 'audio/mix.wav'), timed(cv, 'audio/MIX.WAV'), timed(tv, 'audio/Take.wav')];
    expect('wordsTiming: where a folder minds case, audio/Mix.wav and audio/mix.wav are two takes: words naming either are heard where it plays, only there (0.2 s, 3.2 s); MIX.WAV, and Take.wav with only take.wav played, name no file there, with no sha256: nothing placed',
      upper.at === 'Hello.@0.2' && !upper.t.ambiguous && lower.at === 'Hello.@3.2' && !lower.t.ambiguous
      && alike.at === '' && /the recording the words were timed on \(audio\/MIX\.WAV\) isn't there and no sha256 says what it was/.test(alike.t.ambiguous ?? '')
      && take.at === '' && /the recording the words were timed on \(audio\/Take\.wav\) isn't there and no sha256 says what it was/.test(take.t.ambiguous ?? ''),
      JSON.stringify({ upper: upper.at, lower: lower.at, alike: [alike.at, alike.t.ambiguous, alike.t.notes], take: [take.at, take.t.ambiguous, take.t.notes] }));
  } else console.log('skip  wordsTiming: two takes whose names differ only in case (no folder here can be made to mind case)');

  // (6) codex's twenty-sixth review: where a folder ignores case, the input the mix's record kept at the path the
  // words name is found however that path is spelled: the video given as V for v, or the words naming audio/B.wav
  // for audio/b.wav. Take A mixed at 0 s and take B at 1 s, the video playing the mix from 1 s, the words naming B with
  // no audioSha256 ("Hello.", 0.2-0.8 s). B renamed since, or replaced by a hard link to A, the mix unchanged: the
  // record's B stands, "Hello." at 0.2 s, and subtitles.ts writes it there, the older YouTube copy kept. (Matched only
  // as spelled, B's input was missed: renamed, the words were taken at their own times, the trim left none, and
  // subtitles.ts removed both subtitle files; linked, A, the first input that is the same file now, put them at 0.2 s
  // in the mix, before the part the video plays, and so too. Each spelling its own project: words-b and words-B were
  // one folder here, the second mix over the first. Where the folder minds case, skipped: V is no folder there)
  if (ignores) {
    const takeA = sine(440, 1), takeB = sine(880, 2);
    const plan = { duration: 3, voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: 'audio/b.wav', at: 1 }] };
    const project = (name: string, audio: string) => {
      const pd = path.join(caseless, name), doc = { language: 'en', audio, ...one('Hello.', 0.2, 0.8) };
      mixedProject(pd, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 1, dur: 2 }] }), 'audio/a.wav': takeA, 'audio/b.wav': takeB }, plan, doc);
      return { pd, doc };
    };
    const lowerB = project('words-lower', 'audio/b.wav'), upperB = project('words-upper', 'audio/B.wav');
    const runs = [['renamed', lowerB, 'V'], ['renamed', upperB, 'v'], ['linked', lowerB, 'V'], ['linked', upperB, 'v']].map(([change, p, given]: any) => {
      const pd = `${p.pd}-${change}`, vd = path.join(pd, 'videos', 'v');
      cpSync(p.pd, pd, { recursive: true });
      if (change === 'renamed') renameSync(path.join(vd, 'audio', 'b.wav'), path.join(vd, 'audio', 'b.wav.saved'));
      else { rmSync(path.join(vd, 'audio', 'b.wav')); linkSync(path.join(vd, 'audio', 'a.wav'), path.join(vd, 'audio', 'b.wav')); }
      const read = JSON.parse(readFileSync(path.join(vd, 'data', 'words.json'), 'utf8')).audio;
      const t = H.wordsTiming(path.join(pd, 'videos', given), p.doc), at = heardAt(path.join(pd, 'videos', given), p.doc), s = subtitled(pd, 'v', given);
      return { what: `${p.doc.audio} ${change}, --video ${given}`, ok: read === p.doc.audio && at === 'Hello.@0.2' && !t.ambiguous && s.code === 0 && cueAt(s.en, 0.2) && s.yt === OLD_YT,
        detail: { read, at, ambiguous: t.ambiguous, notes: t.notes, ...s } };
    });
    expect(`wordsTiming and subtitles.ts: where a folder ignores case, the record's take B is found as the video or the words spell it (${howMixed()}): B renamed, or a hard link to A, "Hello." at 0.2 s, both subtitle files kept`,
      runs.every((r) => r.ok), JSON.stringify(runs.filter((r) => !r.ok)));
  } else console.log('skip  wordsTiming: the record\'s take spelled another way (this folder minds case)');

  // (7) ...and where the record kept two takes at one path but for a letter's case (videos/x/audio/Take.wav at 0 s and
  // take.wav at 2 s, as mix.py keeps them where a folder minds case; both gone since), the one spelled as the words
  // spell it is theirs (0.2 s, 2.2 s). Spelled as neither (TAKE.WAV): in a folder that ignores case, it may name each,
  // so which can't be told, both named, nothing placed, and subtitles.ts writes nothing and removes nothing; in one
  // that minds case, it names neither, and no sha256 says what it held: nothing placed. Words naming audio/c.wav, a
  // hard link made since to the file a.wav and b.wav now both are: an entry of its own, never a or b by what it is
  // (codex's twenty-seventh review: a file number alone never makes two names one); its sha256 now, A's, finds A, heard
  // where the record places A (0.2 s, to 1 s); A recorded again first, c holds a recording the mix never played, and
  // the words are taken as mix.py took them (0.2 s, the whole mix), not refused (they were, as two inputs it might be)
  const twoCases = (name: string, audio: string) => mixed(name, { fps: 30, duration: 4, audio: 'audio/mix.wav' }, { language: 'en', audio, ...one('Hello.', 0.2, 0.8) }, {}, {
    inputs: { [`videos/${name}/audio/Take.wav`]: sha('take one'), [`videos/${name}/audio/take.wav`]: sha('take two') },
    plan: { voice: [{ file: 'audio/Take.wav', at: 0, dur: 1 }, { file: 'audio/take.wav', at: 2 }], duration: 3 },
    resolved: { duration: 3, voice: [
      { file: `videos/${name}/audio/Take.wav`, at: 0, from: 0, end: 1, gain_db: 0, at_samples: 0, from_samples: 0, end_samples: 48000, sample_rate: 48000 },
      { file: `videos/${name}/audio/take.wav`, at: 2, from: 0, end: 3, gain_db: 0, at_samples: 96000, from_samples: 0, end_samples: 144000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const caseDoc = (audio: string) => ({ language: 'en', audio, ...one('Hello.', 0.2, 0.8) });
  const [kt, kl, ku] = [['kept-Take', 'audio/Take.wav'], ['kept-take', 'audio/take.wav'], ['kept-TAKE', 'audio/TAKE.WAV']].map(([n, a]) => {
    const vd = twoCases(n, a);
    return { vd, at: heardAt(vd, caseDoc(a)), t: H.wordsTiming(vd, caseDoc(a)) };
  });
  const kus = subtitled(root, 'kept-TAKE');
  const ln = ab('kept-linked', 'audio/c.wav'), lu = ab('kept-linked-again', 'audio/c.wav');
  writeFileSync(path.join(lu, 'audio', 'a.wav'), 'take A recorded again');
  for (const vd of [ln, lu]) { rmSync(path.join(vd, 'audio', 'b.wav')); linkSync(path.join(vd, 'audio', 'a.wav'), path.join(vd, 'audio', 'b.wav')); linkSync(path.join(vd, 'audio', 'a.wav'), path.join(vd, 'audio', 'c.wav')); }
  const lnt = H.wordsTiming(ln, linkDoc('audio/c.wav')), lut = H.wordsTiming(lu, linkDoc('audio/c.wav'));
  expect('wordsTiming: two takes the record kept at one path but for a letter\'s case: the one spelled as the words spell it (0.2 s, 2.2 s), else, where the folder ignores case, which can\'t be told and subtitles.ts leaves both files; a hard link to the file two inputs now are: its sha256 now (A, to 1 s), else as mix.py took them',
    kt.at === 'Hello.@0.2' && !kt.t.ambiguous && kl.at === 'Hello.@2.2' && !kl.t.ambiguous
    && (ignores ? ku.at === '' && /kept videos\/kept-TAKE\/audio\/Take\.wav, videos\/kept-TAKE\/audio\/take\.wav \(2 sha256s\)[^\n]*can't be told/.test(ku.t.ambiguous ?? '')
      && kus.code !== 0 && /can't be told, so no subtitles were written/.test(kus.out) && kus.en === OLD_EN && kus.yt === OLD_YT
      : ku.at === '' && /the recording the words were timed on \(audio\/TAKE\.WAV\) isn't there and no sha256 says what it was/.test(ku.t.ambiguous ?? ''))
    && heardAt(ln, linkDoc('audio/c.wav')) === 'Hello.@0.2' && !lnt.ambiguous && lnt.pieces.length === 1 && lnt.pieces[0].hi === 1
    && heardAt(lu, linkDoc('audio/c.wav')) === 'Hello.@0.2' && !lut.ambiguous && lut.pieces.length === 1 && lut.pieces[0].hi === Infinity,
    JSON.stringify({ Take: kt.at, take: kl.at, TAKE: [ku.at, ku.t.ambiguous, ku.t.notes, kus], linked: [lnt.pieces, lnt.ambiguous], again: [lut.pieces, lut.ambiguous] }));

  // (8) codex's twenty-seventh review (1): b.wav mixed at 1 s and B.wav, another recording, played raw at 1 s after a
  // second of the mix, the words naming audio/B.wav with no audioSha256 (a real mix where uv runs here). In a folder
  // that minds case the two are both there, two entries, so B.wav is none of the record's: a file of its own, played,
  // and "Hello." is heard there, 1.2 s, written so by subtitles.ts, the older copy kept. (Folded, the record's b.wav
  // was taken for it, B.wav called a recording that replaced it, and subtitles.ts removed both files.) So too, in any
  // folder that keeps them apart, k.wav and K.wav, the Kelvin sign, which JavaScript lowercases alike
  const kelvin = 'K';
  const rawTake = (pd: string, b: string, B: string) => {
    const doc = { language: 'en', audio: `audio/${B}`, ...one('Hello.', 0.2, 0.8) };
    const vd = mixedProject(pd, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 1 }, { file: `audio/${B}`, at: 1, from: 0, dur: 1 }] }),
      'audio/a.wav': sine(440, 1), [`audio/${b}`]: sine(880, 2), [`audio/${B}`]: sine(1200, 1) }, { duration: 3, voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: `audio/${b}`, at: 1 }] }, doc);
    const t = H.wordsTiming(vd, doc), s = subtitled(pd, 'v');
    return { at: heardAt(vd, doc), ambiguous: t.ambiguous, notes: t.notes, ...s };
  };
  const rawOk = (r: ReturnType<typeof rawTake>) => r.at === 'Hello.@1.2' && !r.ambiguous && r.code === 0 && cueAt(r.en, 1.2) && r.yt === OLD_YT;
  const kDir = path.join(caseless, 'kelvin-probe');
  put(kDir, { 'k.wav': 'k' });
  const kApart = !existsSync(path.join(kDir, `${kelvin}.wav`));
  const raws = [...(minds ? [['B.wav, beside b.wav where a folder minds case', rawTake(path.join(cased, 'raw-B'), 'b.wav', 'B.wav')]] : []),
    ...(kApart ? [[`${kelvin}.wav (the Kelvin sign), beside k.wav`, rawTake(path.join(caseless, 'raw-kelvin'), 'k.wav', `${kelvin}.wav`)]] : [])] as [string, ReturnType<typeof rawTake>][];
  if (raws.length) expect(`wordsTiming and subtitles.ts: a take played raw beside the one mixed, its name alike but for case, is its own (${raws.map(([w]) => w).join('; ')}; ${howMixed()}): "Hello." at 1.2 s, written there, the older copy kept`,
    raws.every(([, r]) => rawOk(r)), JSON.stringify(raws.filter(([, r]) => !rawOk(r))));
  else console.log('skip  wordsTiming: a raw take named like the mixed one (no folder here keeps such names apart)');

  // (9) codex's twenty-seventh review (2): video.json plays audio/Take.wav at 0 s and audio/take.wav at 3 s, two
  // recordings in a folder that minds case, no mix; the words name audio/take.wav: "Hello." at 3.2 s only. Both moved
  // away since (renamed to .wav.saved): take.wav, the file the words name, isn't there, and no sha256 says what it
  // held, so which files played hold the words can't be told (Take.wav may be a copy of it), nothing is placed, and
  // subtitles.ts writes and removes nothing (both moved, they were taken for one: 0.2 and 3.2 s; codex's
  // thirty-third review: 3.2 s was written). Words naming audio/TAKE.WAV, no file there, the same (codex's
  // thirty-fourth review: they were taken at their own times). A folder that can't be asked (no name in it with a
  // letter): the same, take.wav not there
  const segDoc = (audio: string) => ({ language: 'en', audio, ...one('Hello.', 0.2, 0.8) });
  const segVj = JSON.stringify({ fps: 30, duration: 5, audio: [{ file: 'audio/Take.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/take.wav', at: 3, from: 0, dur: 1 }] });
  const un = put(path.join(root, 'videos', 'unasked'), { 'video.json': segVj, 'data/words.json': JSON.stringify(segDoc('audio/take.wav')), 'audio/1': 'no letter' });
  const unt = H.wordsTiming(un, segDoc('audio/take.wav')), uns = subtitled(root, 'unasked');
  const unOk = !unt.pieces.length && /the recording the words were timed on \(audio\/take\.wav\) isn't there and no sha256 says what it was/.test(unt.ambiguous ?? '')
    && uns.code !== 0 && uns.en === OLD_EN && uns.yt === OLD_YT;
  if (minds) {
    const mv = put(path.join(cased, 'videos', 'moved'), { 'video.json': segVj, 'data/words.json': JSON.stringify(segDoc('audio/take.wav')), 'audio/Take.wav': sine(440, 1), 'audio/take.wav': sine(880, 1) });
    const there = heardAt(mv, segDoc('audio/take.wav'));
    for (const f of ['Take.wav', 'take.wav']) renameSync(path.join(mv, 'audio', f), path.join(mv, 'audio', `${f}.saved`));
    const gone = heardAt(mv, segDoc('audio/take.wav')), goneT = H.wordsTiming(mv, segDoc('audio/take.wav')), ms = subtitled(cased, 'moved');
    const upperT = H.wordsTiming(mv, segDoc('audio/TAKE.WAV')), upperAt = heardAt(mv, segDoc('audio/TAKE.WAV'));
    expect('wordsTiming and subtitles.ts: Take.wav and take.wav, two takes where a folder minds case: "Hello." at 3.2 s only; moved away, take.wav, the file the words name, isn\'t there and no sha256 says what it held: nothing placed, written or removed; TAKE.WAV, no file, the same; in a folder that can\'t be asked, which can\'t be told, nothing written or removed',
      there === 'Hello.@3.2' && gone === '' && /the recording the words were timed on \(audio\/take\.wav\) isn't there and no sha256 says what it was/.test(goneT.ambiguous ?? '')
      && ms.code === 2 && ms.en === OLD_EN && ms.yt === OLD_YT
      && upperAt === '' && /the recording the words were timed on \(audio\/TAKE\.WAV\) isn't there and no sha256 says what it was/.test(upperT.ambiguous ?? '') && unOk,
      JSON.stringify({ there, gone, ambiguous: goneT.ambiguous, ms, upper: [upperAt, upperT.ambiguous, upperT.notes], unasked: [unt.pieces, unt.ambiguous, uns] }));
  } else expect('wordsTiming and subtitles.ts: in a folder that can\'t be asked how it compares names, take.wav, the file the words name, isn\'t there and no sha256 says what it held: nothing written or removed',
    unOk, JSON.stringify({ unasked: [unt.pieces, unt.ambiguous, uns] }));

  // (10) codex's twenty-seventh review (3): two videos, V and v, in a videos folder that minds case, each with an
  // audio/b.wav, both in v's mix (V's at 0 s, v's at 1 s), and v's words naming audio/b.wav: the record's path exactly
  // as v's own is theirs, 1.2 s, written so (both were taken as spelled alike below their video, and refused)
  if (minds) {
    const pd = put(path.join(cased, 'two-videos'), { 'videos/V/audio/b.wav': 'the b of V', 'videos/V/video.json': JSON.stringify({ fps: 30, duration: 4 }) });
    const doc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) }, mix = 'the mix of v';
    const vd = put(path.join(pd, 'videos', 'v'), { 'audio/b.wav': 'the b of v', 'audio/mix.wav': mix, 'video.json': JSON.stringify({ fps: 30, duration: 4, audio: 'audio/mix.wav' }), 'data/words.json': JSON.stringify(doc),
      'audio/mix.wav.request.json': JSON.stringify({ data: { 'videos/v/data/words.json': sha(JSON.stringify(doc)) }, outputs: { 'mix.wav': sha(mix) },
        inputs: { 'videos/V/audio/b.wav': sha('the b of V'), 'videos/v/audio/b.wav': sha('the b of v') }, plan: { duration: 3, voice: [{ file: '../V/audio/b.wav', at: 0, dur: 1 }, { file: 'audio/b.wav', at: 1 }] },
        resolved: { duration: 3, voice: [
          { file: 'videos/V/audio/b.wav', at: 0, from: 0, end: 1, gain_db: 0, at_samples: 0, from_samples: 0, end_samples: 48000, sample_rate: 48000 },
          { file: 'videos/v/audio/b.wav', at: 1, from: 0, end: 3, gain_db: 0, at_samples: 48000, from_samples: 0, end_samples: 144000, sample_rate: 48000 }],
          music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } }) });
    const t = H.wordsTiming(vd, doc), at = heardAt(vd, doc), s = subtitled(pd, 'v');
    expect('wordsTiming and subtitles.ts: two videos, V and v, each with audio/b.wav in v\'s mix: v\'s words take the record\'s path exactly as v\'s own, 1.2 s, written so',
      at === 'Hello.@1.2' && !t.ambiguous && s.code === 0 && cueAt(s.en, 1.2), JSON.stringify({ at, ambiguous: t.ambiguous, s }));
  } else console.log('skip  wordsTiming: two videos whose names differ only in case (no folder here can be made to mind case)');

  // (11) codex's twenty-eighth review: what a file holds decides first, names only what can't be read, and what can't
  // be told is never taken for a no. Take A mixed at 0 s and take B at 1 s (a real mix where uv runs here)
  const takeB = sine(880, 2), abPlan = (dir: string) => ({ duration: 3, voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: `${dir}/b.wav`, at: 1 }] });
  const trimmed = { fps: 30, duration: 1, audio: [{ file: 'audio/mix.wav', at: 0, from: 2, dur: 1 }] };
  // (1) takes/b.wav mixed, played raw as takes/B.wav after the mix's first second, the words naming takes/b.wav (and
  // so with B's audioSha256): "Hello." at 1.2 s, written so. b.wav moved away since, leaving takes/ empty (a folder
  // that can't be asked how it compares names): whether B.wav is theirs can't be told, and taken as theirs it is heard
  // at 1.2 s, so nothing is placed, and subtitles.ts writes and removes nothing (the record's B in the mix, past the
  // second the video plays, was taken alone, and both files were removed). B.wav played from 1 s, none of the words
  // in it: with b.wav there, subtitles.ts finds no word heard and removes nothing (exit 2, both files named: both were
  // removed). Moved away, B.wav may hold anything, the mix too, whose second second has "Hello." at 1.2 s: which can't
  // be told, so nothing is placed, and nothing written or removed (codex's thirty-third review: taken as theirs or
  // another file only, it stood, none heard)
  if (ignores) {
    const rawB = (name: string, from: number, extra: object = {}) => {
      const pd = path.join(caseless, name), doc = { language: 'en', audio: 'takes/b.wav', ...extra, ...one('Hello.', 0.2, 0.8) };
      const vd = mixedProject(pd, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 1 }, { file: 'takes/B.wav', at: 1, from, dur: 1 }] }),
        'audio/a.wav': sine(440, 1), 'takes/b.wav': takeB }, abPlan('takes'), doc);
      const before = { at: heardAt(vd, doc), ...subtitled(pd, 'v') };
      renameSync(path.join(vd, 'takes', 'b.wav'), path.join(vd, 'b.wav.moved'));
      const t = H.wordsTiming(vd, doc);
      return { before, at: heardAt(vd, doc), t, after: subtitled(pd, 'v') };
    };
    const runs = [rawB('r28-raw-moved', 0), rawB('r28-raw-moved-sha', 0, { audioSha256: sha(takeB) })];
    const none = rawB('r28-raw-moved-none', 1);
    const refused = (r: ReturnType<typeof rawB>) => r.before.at === 'Hello.@1.2' && r.before.code === 0 && cueAt(r.before.en, 1.2) && r.before.yt === OLD_YT
      && r.at === '' && /takes\/B\.wav, which video\.json plays at 1 s, isn't there, so what it holds can't be told: as the recording they were timed on/.test(r.t.ambiguous ?? '')
      && r.after.code === 2 && r.after.en === OLD_EN && r.after.yt === OLD_YT;
    const bothNamed = /Nothing was removed: videos\/v\/languages\/en\/subtitles\.en\.srt \(the one its upload reads\) and videos\/v\/youtube\/subtitles\.en\.srt \(an older copy\) are still there/;
    const noneOk = none.before.code === 2 && bothNamed.test(none.before.out) && none.before.en === OLD_EN && none.before.yt === OLD_YT
      && none.at === '' && /takes\/B\.wav, which video\.json plays at 1 s, isn't there, so what it holds can't be told: as the mix audio\/mix\.wav\.request\.json made, the part the video plays \(1 to 2 s\) holds some of the words it places there/.test(none.t.ambiguous ?? '')
      && none.after.code === 2 && /can't be told, so no subtitles were written/.test(none.after.out) && none.after.en === OLD_EN && none.after.yt === OLD_YT;
    expect(`wordsTiming and subtitles.ts: a raw take that may be theirs, not there now (B.wav for the b.wav mixed, moved away), is never taken for another file beside the mix's placement (${howMixed()}): "Hello." at 1.2 s before, after which can't be told and nothing is written or removed; one holding none of the words, moved away, may hold the mix, which can't be told either: nothing written or removed, before or after`,
      runs.every(refused) && noneOk, JSON.stringify({ runs: runs.filter((r) => !refused(r)).map((r) => ({ ...r, t: [r.t.ambiguous, r.t.notes] })), none: noneOk ? 'ok' : { ...none, t: [none.t.ambiguous, none.t.settled, none.t.unresolved, none.t.notes] } }));
  } else console.log('skip  wordsTiming: a raw take named like the mixed one, moved away (this folder minds case)');
  // (2) the mix played as audio/upload.wav, a hard link to it, its sha256 the record's outputs["mix.wav"]: from 2 s,
  // "Hello." (1.2-1.8 s in B) at 0.2 s; the mix's first second, then upload.wav's third, at 1.2 s (an entry of its
  // own, it wasn't the mix: the words were taken at their own times, past the video's end, and both files removed)
  const linkedMix = (name: string, vj: object) => {
    const pd = path.join(root, name), doc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 1.2, 1.8) };
    const vd = mixedProject(pd, { 'video.json': JSON.stringify(trimmed), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), doc);
    linkSync(path.join(vd, 'audio', 'mix.wav'), path.join(vd, 'audio', 'upload.wav'));
    writeFileSync(path.join(vd, 'video.json'), JSON.stringify(vj));
    return { at: heardAt(vd, doc), ambiguous: H.wordsTiming(vd, doc).ambiguous, ...subtitled(pd, 'v') };
  };
  const upload = linkedMix('r28-linked-mix', { ...trimmed, audio: [{ ...trimmed.audio[0], file: 'audio/upload.wav' }] });
  const upEdit = linkedMix('r28-linked-mix-edit', { fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/upload.wav', at: 1, from: 2, dur: 1 }] });
  const linkedOk = (r: ReturnType<typeof linkedMix>, t: number) => r.at === `Hello.@${t}` && !r.ambiguous && r.code === 0 && cueAt(r.en, t) && r.yt === OLD_YT;
  expect(`wordsTiming and subtitles.ts: the mix played as a hard link to it, audio/upload.wav, is the mix by its sha256 (${howMixed()}): "Hello." at 0.2 s from its third second, at 1.2 s after the mix's first, written so`,
    linkedOk(upload, 0.2) && linkedOk(upEdit, 1.2), JSON.stringify({ upload, upEdit }));
  // (3) data/words.json read as data/WORDS.JSON, the name mix.py recorded, a long-s hard link WORDſ.JSON beside it; and
  // audio/MIX.wav played, a dotless-i hard link mıx.wav beside the mix: the record's words and its mix by their
  // sha256, "Hello." at 0.2 s, written so (whether the names were one entry couldn't be told, which was taken for a
  // no: the record didn't hold, and both files were removed)
  if (ignores) {
    const folded = (name: string, before: ((vd: string) => void) | undefined, after: (vd: string) => void) => {
      const pd = path.join(caseless, name), doc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 1.2, 1.8) };
      const vd = mixedProject(pd, { 'video.json': JSON.stringify(trimmed), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), doc, before);
      const recFile = path.join(vd, 'audio', 'mix.wav.request.json'), rec = JSON.parse(readFileSync(recFile, 'utf8'));
      after(vd);
      return { keys: Object.keys(rec.data ?? {}), at: heardAt(vd, doc), ambiguous: H.wordsTiming(vd, doc).ambiguous, ...subtitled(pd, 'v') };
    };
    const upperWords = folded('r28-words-upper', (vd) => renameSync(path.join(vd, 'data', 'words.json'), path.join(vd, 'data', 'WORDS.JSON')), (vd) => {
      // (a record written here keeps the name as mix.py does: the one it read)
      const recFile = path.join(vd, 'audio', 'mix.wav.request.json'), rec = JSON.parse(readFileSync(recFile, 'utf8'));
      if (!rec.data?.['videos/v/data/WORDS.JSON']) writeFileSync(recFile, JSON.stringify({ ...rec, data: { 'videos/v/data/WORDS.JSON': sha(readFileSync(path.join(vd, 'data', 'WORDS.JSON'))) } }));
      linkSync(path.join(vd, 'data', 'WORDS.JSON'), path.join(vd, 'data', 'WORDſ.JSON'));
    });
    const upperMix = folded('r28-mix-upper', undefined, (vd) => {
      linkSync(path.join(vd, 'audio', 'mix.wav'), path.join(vd, 'audio', 'mıx.wav'));
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ ...trimmed, audio: [{ ...trimmed.audio[0], file: 'audio/MIX.wav' }] }));
    });
    const foldOk = (r: ReturnType<typeof folded>) => r.at === 'Hello.@0.2' && !r.ambiguous && r.code === 0 && cueAt(r.en, 0.2) && r.yt === OLD_YT;
    expect(`wordsTiming and subtitles.ts: the record's words read as data/WORDS.JSON beside a long-s link, and the mix played as audio/MIX.wav beside a dotless-i link, are found by their sha256 (${howMixed()}): "Hello." at 0.2 s, written so`,
      foldOk(upperWords) && foldOk(upperMix), JSON.stringify({ upperWords, upperMix }));
  } else console.log('skip  wordsTiming: the words and the mix read by another case (this folder minds case)');

  // (12) codex's twenty-ninth review: what can't be read is never a yes or a no, and one file played by two paths
  // keeps both. (1) audio/b.wav played from 2 s at 1 s, other/c.wav a hard link to it played first, the words naming
  // a bare "b.wav" ("Hello." at 2.2 s) with its audioSha256: both paths hold it, and b.wav's segment has the word,
  // 1.2 s, written so (only the first path, c.wav, was kept, so b.wav was played by nothing: the words were taken at
  // their own times, past the end, and both subtitle files were removed). Played in the other order, the same. With
  // no sha256, b.wav names no file there (videos/v/b.wav), so which files hold the words can't be told: nothing
  // placed, written or removed (codex's thirty-fourth review: by its name alone, it was 1.2 s)
  const bareDoc = (withSha: boolean) => ({ language: 'en', audio: 'b.wav', ...(withSha ? { audioSha256: sha(sine(880, 3)) } : {}), ...one('Hello.', 2.2, 2.8) });
  const bare = (name: string, segs: object[], withSha = true) => {
    const doc = bareDoc(withSha);
    const pd = path.join(root, name), vd = put(path.join(pd, 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: segs }), 'audio/b.wav': sine(880, 3), 'data/words.json': JSON.stringify(doc) });
    mkdirSync(path.join(vd, 'other'), { recursive: true });
    linkSync(path.join(vd, 'audio', 'b.wav'), path.join(vd, 'other', 'c.wav'));
    return { at: heardAt(vd, doc), ambiguous: H.wordsTiming(vd, doc).ambiguous, ...subtitled(pd, 'v') };
  };
  const cSegs = [{ file: 'other/c.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/b.wav', at: 1, from: 2, dur: 1 }];
  const cFirst = bare('r29-link-names', cSegs);
  const bFirst = bare('r29-link-names-b', [{ file: 'audio/b.wav', at: 1, from: 2, dur: 1 }, { file: 'other/c.wav', at: 0, from: 0, dur: 1 }]);
  const byName = bare('r29-link-names-bare', cSegs, false);
  const bareOk = (r: ReturnType<typeof bare>) => r.at === 'Hello.@1.2' && !r.ambiguous && r.code === 0 && cueAt(r.en, 1.2) && r.yt === OLD_YT;
  const byNameOk = byName.at === '' && /the recording the words were timed on \(b\.wav\) isn't there and no sha256 says what it was/.test(byName.ambiguous ?? '')
    && byName.code === 2 && byName.en === OLD_EN && byName.yt === OLD_YT;
  expect('wordsTiming and subtitles.ts: one file played by two paths (other/c.wav, a hard link to audio/b.wav, first), the words naming a bare "b.wav" with its audioSha256: b.wav\'s segment has them, "Hello." at 1.2 s, written so, in either order; with none, nothing placed, written or removed',
    bareOk(cFirst) && bareOk(bFirst) && byNameOk, JSON.stringify({ cFirst, bFirst, byName }));

  // (2) audio/mix.wav replaced by take B since the mix was made, and held open by another program, so it can't be
  // read: whether it is the mix its record made can't be told, nor whether it is B; taken either way the words are
  // heard at other times, so nothing is placed, and subtitles.ts writes and removes nothing (it was taken for the mix
  // by its path, the record's placement put "Hello." past the second the video plays, and both files were removed).
  // Read again once let go: B, played raw, "Hello." at 0.2 s. (Held by an exclusive lock on Windows, by mode 000
  // elsewhere; where neither stops this user, root, skipped)
  const lockedDoc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) };
  const lockedPd = path.join(root, 'r29-locked-mix');
  const lockedVd = mixedProject(lockedPd, { 'video.json': JSON.stringify({ fps: 30, duration: 1, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 1 }] }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), lockedDoc);
  const lockedMix = path.join(lockedVd, 'audio', 'mix.wav');
  renameSync(lockedMix, path.join(lockedPd, 'old-mix.wav'));
  writeFileSync(lockedMix, takeB);
  /** `f` made unreadable to this process and its children: a function that lets it go, or undefined where it can't be. */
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
  const letGo = await hold(lockedMix);
  if (letGo) {
    let heldT: any, heldS: ReturnType<typeof subtitled> | undefined;
    try { heldT = H.wordsTiming(lockedVd, lockedDoc); heldS = subtitled(lockedPd, 'v'); } finally { await letGo(); }
    const free = { at: heardAt(lockedVd, lockedDoc), ...subtitled(lockedPd, 'v') };
    expect(`wordsTiming and subtitles.ts: audio/mix.wav replaced by take B and held open so it can't be read (${howMixed()}): which it is can't be told, nothing written or removed; read again once let go, "Hello." at 0.2 s`,
      !heldT.pieces.length && /couldn't be read \(locked, say\)/.test(heldT.ambiguous ?? '') && heldS!.code === 2 && /can't be told, so no subtitles were written/.test(heldS!.out)
      && heldS!.en === OLD_EN && heldS!.yt === OLD_YT && free.at === 'Hello.@0.2' && free.code === 0 && cueAt(free.en, 0.2) && free.yt === OLD_YT,
      JSON.stringify({ held: [heldT.ambiguous, heldT.notes, heldS], free }));
  } else console.log('skip  wordsTiming: a mix that can\'t be read (nothing here keeps this user from reading a file: root)');

  // (3) and (4): take A mixed at 0 s and B at 1 s, "Hello." at 1.2-1.8 s in B (2.2 s in the mix), the video playing
  // the mix from 2 s. (3) only audio/mıx.wav played (a dotless i), a copy of the mix: its sha256 is the record's mix,
  // "Hello." at 0.2 s. Both WAVs moved away since: where the folder can't be asked how it compares the two names,
  // whether mıx.wav is the mix can't be told, and taken for it the words are heard at 0.2 s, so nothing is placed, and
  // subtitles.ts writes and removes nothing (with no segment sure to be the mix, the one that may be was dropped:
  // settled, nothing heard, and both files removed). Where it says they are two names (a folder that minds case, its
  // own answer), mıx.wav, not there, may still hold the mix (it did: a copy), so the same (codex's thirty-third
  // review: it was taken for another file, nothing heard, settled). (4) audio/mix.wav's first
  // half second, then 2-3 s of audio/archive.wav, a copy: mix.wav moved away, archive.wav is still the mix by its
  // sha256, and places "Hello." at 0.7 s; mix.wav, not there, holds none of the words either way, so that stands,
  // said, unsettled (mix.wav not there undid the record, and the words were taken at their own times: past the end,
  // and both files removed)
  const twoTone = (name: string, vj: object, after: (vd: string, pd: string) => void) => {
    const pd = path.join(root, name), doc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 1.2, 1.8) };
    const vd = mixedProject(pd, { 'video.json': JSON.stringify(trimmed), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), doc);
    writeFileSync(path.join(vd, 'video.json'), JSON.stringify(vj));
    return { pd, vd, doc, after: () => after(vd, pd) };
  };
  const dotless = twoTone('r29-dotless-only', { fps: 30, duration: 1, audio: [{ file: 'audio/mıx.wav', at: 0, from: 2, dur: 1 }] }, (vd, pd) => {
    for (const f of ['mix.wav', 'mıx.wav']) renameSync(path.join(vd, 'audio', f), path.join(pd, `moved-${f}`));
  });
  writeFileSync(path.join(dotless.vd, 'audio', 'mıx.wav'), readFileSync(path.join(dotless.vd, 'audio', 'mix.wav')));
  const dBefore = { at: heardAt(dotless.vd, dotless.doc), ...subtitled(dotless.pd, 'v') };
  dotless.after();
  const dT = H.wordsTiming(dotless.vd, dotless.doc), dAfter = subtitled(dotless.pd, 'v');
  const apart = H.sameEntry(path.join(dotless.vd, 'audio', 'mıx.wav'), path.join(dotless.vd, 'audio', 'mix.wav')) === false;
  const dotlessOk = dBefore.at === 'Hello.@0.2' && dBefore.code === 0 && cueAt(dBefore.en, 0.2) && dBefore.yt === OLD_YT && dAfter.code === 2 && dAfter.en === OLD_EN && dAfter.yt === OLD_YT
    && !dT.pieces.length && dT.settled === false && /audio\/mıx\.wav, which video\.json plays at 0 s, isn't there, so what it holds can't be told: as the mix audio\/mix\.wav\.request\.json made, the part the video plays \(2 to 3 s\) holds some of the words it places there/.test(dT.ambiguous ?? '');
  const archive = twoTone('r29-archive-copy', { fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 0.5 }, { file: 'audio/archive.wav', at: 0.5, from: 2, dur: 1 }] }, (vd, pd) => {
    renameSync(path.join(vd, 'audio', 'mix.wav'), path.join(pd, 'moved-mix.wav'));
  });
  writeFileSync(path.join(archive.vd, 'audio', 'archive.wav'), readFileSync(path.join(archive.vd, 'audio', 'mix.wav')));
  archive.after();
  const aT = H.wordsTiming(archive.vd, archive.doc), aAt = heardAt(archive.vd, archive.doc), aS = subtitled(archive.pd, 'v');
  const archiveOk = aAt === 'Hello.@0.7' && !aT.ambiguous && aT.settled === false && /audio\/mix\.wav, which video\.json plays, isn't there, but no part of it the video plays could hold one of data\/words\.json's words/.test(aT.unresolved ?? '')
    && /audio\/mix\.wav, which video\.json plays, isn't there, but no part[^\n]*: left aside/.test(aT.notes.join('\n')) && aS.code === 0 && cueAt(aS.en, 0.7) && aS.yt === OLD_YT;
  expect(`wordsTiming and subtitles.ts: a file that may be the mix, not there now, is weighed whether or not another segment is sure to be it (${howMixed()}): mıx.wav alone, ${apart ? 'two names in this folder, but it may hold the mix (a copy)' : 'which can\'t be told'}, nothing written or removed; beside archive.wav, a copy of the mix, "Hello." at 0.7 s stands, unsettled`,
    dotlessOk && archiveOk, JSON.stringify({ dotless: dotlessOk ? 'ok' : { dBefore, dT: [dT.ambiguous, dT.settled, dT.notes], dAfter }, archive: archiveOk ? 'ok' : { aAt, aT: [aT.ambiguous, aT.settled, aT.unresolved, aT.notes], aS } }));

  // (5) the same, 1,536 times each: archive.wav and audio/mix.wav (not there: whether it is the mix can't be told, in
  // any folder), 0.1 s from 2 s in turn, none of the words in them. Each file that may be the mix is taken both ways
  // once, with every segment that plays it (once a segment, the whole list copied each time: 5.4 s); under a second
  const many = path.join(root, 'r29-many'), manyVd = put(path.join(many, 'videos', 'v'), {});
  cpSync(archive.vd, manyVd, { recursive: true });
  writeFileSync(path.join(manyVd, 'video.json'), JSON.stringify({ fps: 30, duration: 1536 / 5, audio: Array.from({ length: 3072 }, (_, i) => ({ file: i % 2 ? 'audio/mix.wav' : 'audio/archive.wav', at: i / 10, from: 2, dur: 0.1 })) }));
  H.wordsTiming(manyVd, archive.doc, 1536 / 5);
  const t0 = performance.now(), manyT = H.wordsTiming(manyVd, archive.doc, 1536 / 5), took = performance.now() - t0;
  expect(`wordsTiming: 3,072 segments, half of them a file that may be the mix, weighed in under a second (${Math.round(took)} ms)`,
    took < 1000 && !manyT.ambiguous && manyT.settled === false, JSON.stringify({ took, ambiguous: manyT.ambiguous, settled: manyT.settled }));

  // (6) codex's twenty-ninth review (P3): audio/b.wav played and takes/B.wav after the video's first second, one take
  // in two places (the same bytes), the words naming takes/b.wav with their audioSha256: "Hello." at 0.2 s. takes/b.wav
  // moved away since, takes/ empty: whether B.wav is theirs can't be told, and taken either way it differs only after
  // the video's end, so "Hello." at 0.2 s stands, written so (subtitles.ts weighed it past the end, and refused)
  if (ignores) {
    const pd = path.join(caseless, 'r29-past-end'), take = sine(880, 3), doc = { language: 'en', audio: 'takes/b.wav', audioSha256: sha(take), ...one('Hello.', 0.2, 0.8) };
    const vd = put(path.join(pd, 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 1, audio: [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'takes/B.wav', at: 1, from: 0, dur: 1 }] }),
      'audio/b.wav': take, 'takes/b.wav': take, 'data/words.json': JSON.stringify(doc) });
    const before = subtitled(pd, 'v');
    renameSync(path.join(vd, 'takes', 'b.wav'), path.join(pd, 'moved-b.wav'));
    const after = subtitled(pd, 'v'), t = H.wordsTiming(vd, doc, Infinity, 1), endless = H.wordsTiming(vd, doc);
    expect('subtitles.ts: what can\'t be told is weighed only up to the video\'s end: takes/B.wav, which may be theirs, differs only after it, so "Hello." at 0.2 s stands, written so (weighed with no end, it differs)',
      before.code === 0 && cueAt(before.en, 0.2) && after.code === 0 && cueAt(after.en, 0.2) && after.yt === OLD_YT && !t.ambiguous && t.pieces.length === 1 && /takes\/B\.wav, which video\.json plays at 1 s, isn't there/.test(endless.ambiguous ?? ''),
      JSON.stringify({ before, after, t: [t.ambiguous, t.pieces], endless: endless.ambiguous }));
  } else console.log('skip  subtitles.ts: a take that may be theirs, past the end (this folder minds case)');

  // (13) codex's thirtieth review. (1) take A mixed at 0 s and B at 1 s, the video playing the whole mix (2 s), the
  // words naming audio/b.wav ("Hello." at 0.2 s in B, 1.2 s in the mix); B moved away since, and the mix held open, so
  // it can't be read. Taken for the mix, the record puts "Hello." at 1.2 s; taken for another file, at its own time,
  // 0.2 s: which can't be told, so nothing is placed, and subtitles.ts writes and removes nothing, the stretch from 1 s
  // too, clip.srt kept (the record's take was looked up only once a segment was sure to be the mix: both ways put
  // "Hello." at 0.2 s, the whole video's file was rewritten so, and the stretch, hearing nothing, removed clip.srt).
  // Let go, "Hello." at 1.2 s, and 0.2 s in the stretch
  const CLIP = '1\n00:00:00,500 --> 00:00:01,000\nThe clip from before.\n';
  const clipped = (pd: string, from: string, to: string) => {
    const s = Bun.spawnSync(['bun', SUBS, '--video', 'v', '--lang', 'en', '--from', from, '--to', to, '--out', 'clip.srt'], { cwd: pd, stdout: 'pipe', stderr: 'pipe' });
    return { code: s.exitCode, out: (s.stdout.toString() + s.stderr.toString()).slice(0, 1500), clip: existsSync(path.join(pd, 'clip.srt')) ? readFileSync(path.join(pd, 'clip.srt'), 'utf8') : '(gone)' };
  };
  const movedDoc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) };
  const movedPd = path.join(root, 'r30-locked-moved-take');
  const movedVd = mixedProject(movedPd, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }] }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), movedDoc);
  renameSync(path.join(movedVd, 'audio', 'b.wav'), path.join(movedPd, 'moved-b.wav'));
  writeFileSync(path.join(movedPd, 'clip.srt'), CLIP);
  const letGoMoved = await hold(path.join(movedVd, 'audio', 'mix.wav'));
  if (letGoMoved) {
    let heldT: any, heldS: ReturnType<typeof subtitled> | undefined, heldC: ReturnType<typeof clipped> | undefined;
    try { heldT = H.wordsTiming(movedVd, movedDoc); heldS = subtitled(movedPd, 'v'); heldC = clipped(movedPd, '1', '2'); } finally { await letGoMoved(); }
    const free = { at: heardAt(movedVd, movedDoc), ...subtitled(movedPd, 'v') }, freeC = clipped(movedPd, '1', '2');
    expect(`wordsTiming and subtitles.ts: the mix held open, the take it placed moved away since (${howMixed()}): taken for the mix, "Hello." at 1.2 s, else at 0.2 s, which can't be told: nothing written or removed, the stretch's clip.srt kept; let go, 1.2 s, and 0.2 s in the stretch`,
      !heldT.pieces.length && /couldn't be read \(locked, say\)/.test(heldT.ambiguous ?? '') && heldS!.code === 2 && heldS!.en === OLD_EN && heldS!.yt === OLD_YT
      && heldC!.code === 2 && heldC!.clip === CLIP && free.at === 'Hello.@1.2' && free.code === 0 && cueAt(free.en, 1.2) && freeC.code === 0 && cueAt(freeC.clip, 0.2),
      JSON.stringify({ held: [heldT.ambiguous, heldT.notes, heldS, heldC], free, freeC }));
  } else console.log('skip  wordsTiming: a mix that can\'t be read, its take moved (nothing here keeps this user from reading a file: root)');

  // (2) no mix: the words naming takes/b.wav, takes/ empty, takes/B.wav played from 0 s in a 2 s video. takes/b.wav
  // isn't there, and no sha256 says what it held: a stretch from 1 s is refused, clip.srt kept (it was removed; once,
  // where the folder told B.wav apart, the words were taken at their own times). takes/b.wav back: B.wav, the same
  // file where the folder ignores case, holds them, and the stretch, hearing none, keeps clip.srt, named, to delete
  // if the stretch has no speech (codex's thirty-second review: no run that hears nothing removes a file; one
  // wrongly settled removed a short's captions); deleted, none, exit 0. Where B.wav, not there, is another name than
  // b.wav, back, it may be a copy of it, its part played holding "Hello." (codex's thirty-third review): nothing is
  // placed, and the stretch is refused, clip.srt kept (it was named); deleted, refused too (exit 2: it said none)
  const up = path.join(root, 'r30-stretch-untold'), takesDoc = { language: 'en', audio: 'takes/b.wav', ...one('Hello.', 0.2, 0.8) };
  const svd = put(path.join(up, 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'takes/B.wav', at: 0, from: 0, dur: 1 }] }), 'data/words.json': JSON.stringify(takesDoc) });
  mkdirSync(path.join(svd, 'takes'), { recursive: true });
  writeFileSync(path.join(up, 'clip.srt'), CLIP);
  const asked = H.sameEntry(path.join(svd, 'takes', 'B.wav'), path.join(svd, 'takes', 'b.wav'));
  const ut = H.wordsTiming(svd, takesDoc), un1 = clipped(up, '1', '2');
  writeFileSync(path.join(svd, 'takes', 'b.wav'), takeB);
  writeFileSync(path.join(up, 'clip.srt'), CLIP);
  const un2 = clipped(up, '1', '2'), twoNow = H.sameEntry(path.join(svd, 'takes', 'B.wav'), path.join(svd, 'takes', 'b.wav')) === false;
  rmSync(path.join(up, 'clip.srt'), { force: true });
  const un3 = clipped(up, '1', '2');
  const kept = (x: typeof un1) => x.code === 2 && x.clip === CLIP && /nothing is heard in this stretch \(between 1\.00 s and 2\.00 s\), and there is no note there; clip\.srt holds captions from before, and nothing was removed: delete it yourself if this stretch has no speech, then run again/.test(x.out);
  const untoldOk = !ut.pieces.length && /the recording the words were timed on \(takes\/b\.wav\) isn't there and no sha256 says what it was/.test(ut.ambiguous ?? '')
    && un1.code === 2 && un1.clip === CLIP && /can't be told, so no subtitles were written: the recording the words were timed on \(takes\/b\.wav\) isn't there/.test(un1.out);
  const un2Ok = twoNow ? un2.code === 2 && un2.clip === CLIP && /takes\/B\.wav, which video\.json plays at 0 s, isn't there/.test(un2.out) : kept(un2);
  expect(`subtitles.ts: a stretch hearing none of the words never removes its file (takes/b.wav, the file the words name, not there, with no sha256: refused, clip.srt kept); takes/b.wav back, ${twoNow ? 'B.wav, not there, may be its copy: refused, kept; deleted, refused' : 'kept and named; deleted, none (exit 0)'}`,
    untoldOk && un2Ok && un3.clip === '(gone)' && (twoNow ? un3.code === 2 && /can't be told, so no subtitles were written/.test(un3.out) : un3.code === 0 && /No subtitles between 1\.00 s and 2\.00 s/.test(un3.out)), JSON.stringify({ asked, ambiguous: ut.ambiguous, un1, un2, un3 }));

  // (14) codex's thirty-first review (1): take A mixed at 0 s and B at 1 s, the words naming audio/b.wav ("Hello." at
  // 1.6 s in B), B moved to other/b.wav since; the video (1.5 s) plays the mix's first half second, then other/b.wav
  // from 1 s at 0.5 s, "Hello." heard at 1.1 s, and a note, "Map label", at 0 s. Written so. Then the mix and
  // other/b.wav moved away: other/b.wav, not there, may hold anything, the take the record kept among them, and the
  // part the video plays holds "Hello.": at 1.1 s or not at all, which can't be told, and nothing is placed (it was
  // dropped for the record's sha256 alone, nothing was
  // heard, and the note replaced "Hello.", exit 0). And subtitles.ts, with only notes to write over a file holding
  // "Hello.", writes nothing either way (exit 2, the file kept). other/b.wav back: "Hello." at 1.1 s
  const ap = path.join(root, 'r31-moved-take-named'), aDoc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 1.6, 1.9) };
  const avd = mixedProject(ap, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }] }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), aDoc);
  mkdirSync(path.join(avd, 'other'), { recursive: true });
  renameSync(path.join(avd, 'audio', 'b.wav'), path.join(avd, 'other', 'b.wav'));
  put(avd, { 'video.json': JSON.stringify({ fps: 30, duration: 1.5, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 0.5 }, { file: 'other/b.wav', at: 0.5, from: 1, dur: 1 }] }),
    'languages/en/notes.tsv': '0\t1\tMap label\n' });
  const aSrt = path.join(avd, 'languages', 'en', 'subtitles.en.srt'), aRead = () => (existsSync(aSrt) ? readFileSync(aSrt, 'utf8') : '(gone)');
  const aRun = () => { const r = Bun.spawnSync(['bun', SUBS, '--video', 'v', '--lang', 'en'], { cwd: ap, stdout: 'pipe', stderr: 'pipe' }); return { code: r.exitCode, out: (r.stdout.toString() + r.stderr.toString()).slice(0, 1500), srt: aRead() }; };
  const a0 = { at: heardAt(avd, aDoc), ...aRun() };
  renameSync(path.join(avd, 'audio', 'mix.wav'), path.join(ap, 'moved0.wav'));
  renameSync(path.join(avd, 'other', 'b.wav'), path.join(ap, 'moved1.wav'));
  const movedT = H.wordsTiming(avd, aDoc), a1 = aRun();
  renameSync(path.join(ap, 'moved1.wav'), path.join(avd, 'other', 'b.wav'));
  const a2 = { at: heardAt(avd, aDoc), ...aRun() };
  expect(`wordsTiming: a file played with the name the words give theirs, not there, may be theirs though the mix's record keeps their take's sha256 (${howMixed()}): "Hello." at 1.1 s or nowhere, which can't be told, so nothing is placed; back, 1.1 s`,
    a0.at === 'Hello.@1.1' && a0.code === 0 && /Hello\./.test(a0.srt) && !movedT.pieces.length && movedT.settled === false
    && /other\/b\.wav, which video\.json plays at 0\.5 s, isn't there, so what it holds can't be told: as the recording they were timed on, the part the video plays \(1 to 2 s\) holds some of its words/.test(movedT.ambiguous ?? '')
    && a2.at === 'Hello.@1.1' && a2.code === 0, JSON.stringify({ a0, ambiguous: movedT.ambiguous, notes: movedT.notes, a2 }));
  expect('subtitles.ts: with the take and the mix moved away, the file holding "Hello." is kept, nothing written (exit 2), never replaced by the note alone',
    a1.code === 2 && a1.srt === a0.srt, JSON.stringify({ a0, a1 }));

  // (15) codex's thirty-second review, from before it: the words naming audio/b.wav with its audioSha256 (a 440 Hz
  // take), "Hello." at 0.2-0.8 s; the video (2 s) plays only other/b.wav, another recording (880 Hz), at 1 s. Heard at
  // their own times, a stretch from 0 to 1 s writes "Hello." to clip.srt; other/b.wav moved away, refused, kept. Then
  // audio/b.wav moved away too: other/b.wav, the one file played with that name, was taken for theirs by its name
  // alone, "Hello." at 1.2 s, settled, and clip.srt was removed. Not there, it may hold anything, the take among
  // them, and its part played holds "Hello.": nothing is placed; the stretch is refused, clip.srt kept
  const dp = path.join(root, 'r32-digest-both-gone'), dDoc = { language: 'en', audio: 'audio/b.wav', audioSha256: sha(sine(440, 2)), ...one('Hello.', 0.2, 0.8) };
  const dvd = put(path.join(dp, 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'other/b.wav', at: 1, from: 0, dur: 1 }] }),
    'data/words.json': JSON.stringify(dDoc), 'audio/b.wav': sine(440, 2), 'other/b.wav': sine(880, 2) });
  const d0 = { at: heardAt(dvd, dDoc), ...clipped(dp, '0', '1') };
  renameSync(path.join(dvd, 'other', 'b.wav'), path.join(dp, 'moved-other.wav'));
  const d1 = clipped(dp, '0', '1');
  renameSync(path.join(dvd, 'audio', 'b.wav'), path.join(dp, 'moved-audio.wav'));
  const digestT = H.wordsTiming(dvd, dDoc), d2 = clipped(dp, '0', '1');
  expect('wordsTiming and subtitles.ts: with an audioSha256, a file played with the name of theirs, not there, is never theirs for its name alone: the named take gone too, "Hello." at 1.2 s or at 0.2 s, which can\'t be told, nothing placed, the stretch refused and clip.srt kept (it was removed)',
    d0.at === 'Hello.@0.2' && d0.code === 0 && /Hello\./.test(d0.clip) && d1.code === 2 && d1.clip === d0.clip
    && !digestT.pieces.length && digestT.settled === false && /other\/b\.wav, which video\.json plays at 1 s, isn't there, so what it holds can't be told: as the recording they were timed on, the part the video plays \(0 to 1 s\) holds some of its words/.test(digestT.ambiguous ?? '')
    && d2.code === 2 && d2.clip === d0.clip, JSON.stringify({ d0, d1, ambiguous: digestT.ambiguous, notes: digestT.notes, d2 }));
  // (and the mix its record holds, still playing the take once (B at 1 s, "Hello." at 1.2 s), with other/b.wav, the
  // same take, played raw at 2 s: "Hello." twice, at 1.2 and 2.2 s. Both raw files moved away, other/b.wav was taken
  // for theirs by its name, "Hello. Hello." for sure; it may be the take or not, so once or twice can't be told, and
  // nothing is placed; back, twice again)
  const tp = path.join(root, 'r32-mix-and-raw'), tDoc = { language: 'en', audio: 'audio/b.wav', audioSha256: sha(takeB), ...one('Hello.', 0.2, 0.8) };
  const tvd = mixedProject(tp, { 'video.json': JSON.stringify({ fps: 30, duration: 3, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'other/b.wav', at: 2, from: 0, dur: 1 }] }),
    'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB, 'other/b.wav': takeB }, abPlan('audio'), tDoc);
  const mt0 = heardAt(tvd, tDoc);
  renameSync(path.join(tvd, 'audio', 'b.wav'), path.join(tp, 'moved-audio.wav'));
  renameSync(path.join(tvd, 'other', 'b.wav'), path.join(tp, 'moved-other.wav'));
  const mtT = H.wordsTiming(tvd, tDoc);
  renameSync(path.join(tp, 'moved-other.wav'), path.join(tvd, 'other', 'b.wav'));
  const mt2 = heardAt(tvd, tDoc);
  expect(`wordsTiming: the mix playing the take once and other/b.wav, the take too, raw: "Hello." twice; both raw files moved away, other/b.wav may be the take or not, so once or twice can't be told, nothing placed (it said "Hello. Hello." for sure); back, twice (${howMixed()})`,
    mt0 === 'Hello.@1.2 Hello.@2.2' && !mtT.pieces.length && mtT.settled === false && /other\/b\.wav, which video\.json plays at 2 s, isn't there, so what it holds can't be told: as the recording they were timed on/.test(mtT.ambiguous ?? '')
    && mt2 === 'Hello.@1.2 Hello.@2.2', JSON.stringify({ mt0, ambiguous: mtT.ambiguous, notes: mtT.notes, mt2 }));

  // (16) codex's thirty-third review: the words retimed on a finished mix, takes/mix.wav (a 440 Hz stand-in, its
  // audioSha256 theirs; "Hello." at 0.2-0.8 s), a copy of it played as audio/mix.wav from 1 s, the record naming that
  // mix (outputs alone): "Hello." at 1.2 s, written so. Both moved away, the record kept: audio/mix.wav was taken for
  // neither the take nor the mix, and the words lost the segment's 1 s (written at 0.2 s, exit 0). Not there, it may
  // hold the take, the mix or another file: heard at 1.2 s or at 0.2 s, which can't be told, so nothing is placed,
  // and the file is kept (exit 2). And so with a mix made by mix.py, copied, the words retimed on it, its record kept
  const retimed = (name: string, files: Record<string, string | Buffer>, doc: any, vj: object, mixFirst?: (pd: string) => string) => {
    const pd = path.join(root, name);
    const vd = mixFirst ? mixFirst(pd) : put(path.join(pd, 'videos', 'v'), files);
    put(vd, { ...(mixFirst ? files : {}), 'video.json': JSON.stringify(vj), 'data/words.json': JSON.stringify(doc) });
    const srt = path.join(vd, 'languages', 'en', 'subtitles.en.srt');
    const run = () => { const r = Bun.spawnSync(['bun', SUBS, '--video', 'v', '--lang', 'en'], { cwd: pd, stdout: 'pipe', stderr: 'pipe' }); return { code: r.exitCode, out: (r.stdout.toString() + r.stderr.toString()).slice(0, 1500), srt: existsSync(srt) ? readFileSync(srt, 'utf8') : '(gone)' }; };
    const r0 = { at: heardAt(vd, doc), ...run() };
    renameSync(path.join(vd, 'takes', 'mix.wav'), path.join(pd, 'moved-take.wav'));
    renameSync(path.join(vd, 'audio', 'mix.wav'), path.join(pd, 'moved-mix.wav'));
    const t = H.wordsTiming(vd, doc);
    return { r0, ambiguous: t.ambiguous, placed: t.pieces.length, r1: run() };
  };
  const stand = sine(440, 2), rDoc = { language: 'en', audio: 'takes/mix.wav', audioSha256: sha(stand), ...one('Hello.', 0.2, 0.8) };
  const rs = retimed('r33-retimed-mix', { 'takes/mix.wav': stand, 'audio/mix.wav': stand, 'audio/mix.wav.request.json': JSON.stringify({ outputs: { 'mix.wav': sha(stand) } }) }, rDoc,
    { fps: 30, duration: 2, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1 }] });
  // (the real mix's words, retimed on it: "Hello." at 1.2 s in it, its sha256 theirs, given once it is made)
  const rmDoc: any = { language: 'en', audio: 'takes/mix.wav', ...one('Hello.', 1.2, 1.8) };
  const rm = retimed('r33-retimed-real-mix', {}, rmDoc, { fps: 30, duration: 3, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 2 }] }, (pd) => {
    const vd = mixedProject(pd, { 'video.json': JSON.stringify({ fps: 30, duration: 3, audio: 'audio/mix.wav' }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) });
    const made = readFileSync(path.join(vd, 'audio', 'mix.wav'));
    rmDoc.audioSha256 = sha(made);
    put(vd, { 'takes/mix.wav': made });
    return vd;
  });
  const retimedOk = (r: ReturnType<typeof retimed>, at: number) => r.r0.at === `Hello.@${at}` && r.r0.code === 0 && cueAt(r.r0.srt, at) && !r.placed
    && /audio\/mix\.wav, which video\.json plays at 1 s, isn't there, so what it holds can't be told: as the recording they were timed on/.test(r.ambiguous ?? '')
    && r.r1.code === 2 && r.r1.srt === r.r0.srt;
  expect(`wordsTiming and subtitles.ts: words retimed on a finished mix, played from 1 s, the mix and the take moved away, the record kept: what audio/mix.wav held can't be told, so nothing is placed and the file is kept (it was written 1 s early); a stand-in, and a real mix (${howMixed()})`,
    retimedOk(rs, 1.2) && retimedOk(rm, 2.2), JSON.stringify({ rs, rm }));

  // (17) worlds from a sweep (a scratch script made a few hundred: the words' path with or without its audioSha256,
  // one to three segments under names that match theirs, the mix or neither, a mix record or none, each file there or
  // not; each run with a file missing set against that file put back as the take, the mix or another file, every way;
  // on c1b4e88 660 of 1,200 placed words where the ways disagree). (1) other/x.wav, played from 1 s, not there, the
  // take there but not played: x.wav may be a copy of it (1.2 s) or not (their own times, 0.2 s), which can't be
  // told (0.2 s was placed). (2) the take played raw from 1 s, not there: what is at its path may be another
  // recording now (1.2 s was placed). (3) no sha256: the take played raw from 1 s, not there, other/x.wav from 2 s,
  // there: x.wav may hold what the take held (theirs too, 2.2 s as well) or not (1.2 s was placed); now the take
  // named with no sha256 is refused first. (4) other/x.wav, not there, played from 5 s in a 4 s video, can hold none
  // of them: the take's segment stands, said, unsettled
  const swept = (name: string, vj: { duration: number }, doc: object, files: Record<string, string>) => {
    const vd = put(path.join(root, name, 'videos', 'v'), { 'video.json': JSON.stringify(vj), 'data/words.json': JSON.stringify(doc), ...files });
    return { t: H.wordsTiming(vd, doc, vj.duration), at: heardAt(vd, doc, vj.duration) };
  };
  const sweptDoc = (withSha: boolean) => ({ language: 'en', audio: 'takes/take.wav', ...(withSha ? { audioSha256: sha('the take') } : {}), ...one('Hello.', 0.2, 0.8) });
  const w1 = swept('r33-swept-1', { fps: 30, duration: 4, audio: [{ file: 'other/x.wav', at: 1, from: 0, dur: 2 }] } as any, sweptDoc(true), { 'takes/take.wav': 'the take' });
  const w2 = swept('r33-swept-2', { fps: 30, duration: 4, audio: [{ file: 'takes/take.wav', at: 1, from: 0, dur: 2 }] } as any, sweptDoc(true), {});
  const w3 = swept('r33-swept-3', { fps: 30, duration: 4, audio: [{ file: 'takes/take.wav', at: 1, from: 0, dur: 1 }, { file: 'other/x.wav', at: 2, from: 0, dur: 1 }] } as any, sweptDoc(false), { 'other/x.wav': 'the take' });
  const w4 = swept('r33-swept-4', { fps: 30, duration: 4, audio: [{ file: 'takes/take.wav', at: 0, from: 0, dur: 2 }, { file: 'other/x.wav', at: 5, from: 0, dur: 2 }] } as any, sweptDoc(true), { 'takes/take.wav': 'the take' });
  const refusedFor = (w: ReturnType<typeof swept>, f: string) => !w.t.pieces.length && new RegExp(`${f.replace(/[./]/g, (c) => `\\${c}`)}, which video\\.json plays at 1 s, isn't there, so what it holds can't be told: as the recording they were timed on`).test(w.t.ambiguous ?? '');
  expect('wordsTiming: a file played that isn\'t there, its part played holding a word as the take, places nothing (worlds from a sweep): another name that may be a copy of the take, the take played raw; the take named with no sha256: nothing placed; a part that holds none of them: it stands, said, unsettled',
    refusedFor(w1, 'other/x.wav') && refusedFor(w2, 'takes/take.wav') && !w3.t.pieces.length && /the recording the words were timed on \(takes\/take\.wav\) isn't there and no sha256 says what it was/.test(w3.t.ambiguous ?? '')
    && w4.at === 'Hello.@0.2' && !w4.t.ambiguous && w4.t.settled === false && /other\/x\.wav, which video\.json plays, isn't there, but no part of it the video plays could hold one of data\/words\.json's words: left aside/.test(w4.t.notes.join('\n')),
    JSON.stringify({ w1: [w1.at, w1.t.ambiguous], w2: [w2.at, w2.t.ambiguous], w3: [w3.at, w3.t.ambiguous], w4: [w4.at, w4.t.settled, w4.t.notes] }));
  // (18) codex's thirty-fourth review: a file not there, or not read, may hold anything, so the file the words were
  // timed on is known by a sha256 or not at all. (1) the words naming audio/Take.wav (audio/take.wav where a folder
  // minds case) with no audioSha256, "Late." at 0.2-0.8 s; audio/take.wav played from 0 for 1 s and audio/b.wav, a
  // copy of it, at 1 s: "Late." at 0.2 and 1.2 s. take.wav moved away: no sha256 says what it held, so which files
  // played hold the words can't be told, and nothing is placed, written or removed (it said the same words are heard
  // either way, and "Late." was written once, the copy's cue lost). So too with take.wav held open, and with the
  // words naming it through a linked folder (alt/, a junction to audio/)
  const late34 = (audio: string) => ({ language: 'en', audio, ...one('Late.', 0.2, 0.8) });
  const lp = path.join(ignores ? caseless : root, 'r34-spellings'), lName = ignores ? 'audio/Take.wav' : 'audio/take.wav';
  const late34Vj = JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/take.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/b.wav', at: 1, from: 0, dur: 1 }] });
  const lvd = put(path.join(lp, 'videos', 'v'), { 'video.json': late34Vj, 'audio/take.wav': sine(440, 2), 'audio/b.wav': sine(440, 2), 'data/words.json': JSON.stringify(late34(lName)) });
  const lTake = path.join(lvd, 'audio', 'take.wav'), lAway = path.join(lp, 'moved-take.wav');
  const q0 = heardAt(lvd, late34(lName));
  renameSync(lTake, lAway);
  const q1 = H.wordsTiming(lvd, late34(lName)), q1s = subtitled(lp, 'v');
  renameSync(lAway, lTake);
  const letGoL = await hold(lTake);
  let q2: ReturnType<typeof subtitled> | undefined;
  // (subtitles.ts, a run of its own: this one read take.wav's sha256 above, and keeps it for the run)
  if (letGoL) { try { q2 = subtitled(lp, 'v'); } finally { await letGoL(); } }
  symlinkSync(path.join(lvd, 'audio'), path.join(lvd, 'alt'), 'junction');
  put(lvd, { 'data/words.json': JSON.stringify(late34('alt/take.wav')) });
  const q3 = heardAt(lvd, late34('alt/take.wav'));
  renameSync(lTake, lAway);
  const q4 = H.wordsTiming(lvd, late34('alt/take.wav'));
  const notKnown = (t: any, name: string, state = 'isn\'t there') => !t.pieces.length && t.ambiguous === `the recording the words were timed on (${name}) ${state} and no sha256 says what it was: ${state === 'isn\'t there' ? 'restore it' : 'close what holds it'}, or give its audioSha256 in data/words.json`;
  expect(`wordsTiming and subtitles.ts: the words naming ${lName} with no audioSha256, take.wav and a copy played: "Late." twice; take.wav moved away${letGoL ? ', or held open,' : ''} or named through a linked folder and moved: what it held can't be told, nothing placed, written or removed`,
    q0 === 'Late.@0.2 Late.@1.2' && notKnown(q1, lName) && q1s.code === 2 && q1s.en === OLD_EN && q1s.yt === OLD_YT && (!letGoL || q2!.code === 2 && q2!.out.includes(`the recording the words were timed on (${lName}) couldn't be read (locked, say) and no sha256 says what it was: close what holds it, or give its audioSha256`) && q2!.en === OLD_EN)
    && q3 === 'Late.@0.2 Late.@1.2' && notKnown(q4, 'alt/take.wav'), JSON.stringify({ q0, q1: [q1.ambiguous, q1.notes], q1s, q2, q3, q4: q4.ambiguous }));
  // (2) take A mixed at 0 s and B at 1 s, the words naming audio/b.wav with no audioSha256 ("Hello." at 0.2-0.8 s in
  // B); the mix copied to alt/x.wav, B to alt/b.wav and alt/y.wav, then the mix and audio/b.wav moved away, the
  // record kept: B is the take it kept, by its sha256. alt/b.wav and alt/x.wav played from 0 for 1 s, alt/y.wav at
  // 1 s: x and y there, "Hello." at 0.2 and 1.2 s. Neither there, or x alone back: y, or x, may hold B, its part
  // played holding "Hello.", so nothing is placed (with neither, "Hello." was written once; restoring x made the
  // record hold, and y was never tried as the take)
  const hp = path.join(root, 'r34-revealed'), hDoc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) };
  const hvd = mixedProject(hp, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: 'audio/mix.wav' }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), hDoc);
  put(hvd, { 'alt/x.wav': readFileSync(path.join(hvd, 'audio', 'mix.wav')), 'alt/b.wav': takeB, 'alt/y.wav': takeB,
    'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'alt/b.wav', at: 0, from: 0, dur: 1 }, { file: 'alt/x.wav', at: 0, from: 0, dur: 1 }, { file: 'alt/y.wav', at: 1, from: 0, dur: 1 }] }) });
  renameSync(path.join(hvd, 'audio', 'mix.wav'), path.join(hp, 'moved-mix.wav'));
  renameSync(path.join(hvd, 'audio', 'b.wav'), path.join(hp, 'moved-b.wav'));
  const h0 = heardAt(hvd, hDoc);
  for (const f of ['x', 'y']) renameSync(path.join(hvd, 'alt', `${f}.wav`), path.join(hp, `moved-${f}.wav`));
  const h1 = H.wordsTiming(hvd, hDoc), h1s = subtitled(hp, 'v');
  renameSync(path.join(hp, 'moved-x.wav'), path.join(hvd, 'alt', 'x.wav'));
  const h2 = H.wordsTiming(hvd, hDoc);
  renameSync(path.join(hp, 'moved-y.wav'), path.join(hvd, 'alt', 'y.wav'));
  const h3 = heardAt(hvd, hDoc);
  expect(`wordsTiming and subtitles.ts: copies of the mix and the take played, the record kept (${howMixed()}): "Hello." twice; the copies moved away, or the mix's alone back, nothing placed, written or removed; back, twice`,
    h0 === 'Hello.@0.2 Hello.@1.2' && !h1.pieces.length && /alt\/x\.wav, which video\.json plays at 0 s, isn't there, so what it holds can't be told: as the recording they were timed on/.test(h1.ambiguous ?? '')
    && h1s.code === 2 && h1s.en === OLD_EN && h1s.yt === OLD_YT && !h2.pieces.length && /alt\/y\.wav, which video\.json plays at 1 s, isn't there, so what it holds can't be told: as the recording they were timed on/.test(h2.ambiguous ?? '')
    && h3 === 'Hello.@0.2 Hello.@1.2', JSON.stringify({ h0, h1: h1.ambiguous, h1s, h2: h2.ambiguous, h3 }));
  // (3) the words naming audio/take.wav, and as source.audio audio/alternate.wav, another recording (880 Hz) there,
  // with no audioSha256; take.wav and its copy played as in (1): "Late." twice. take.wav moved away: source.audio's
  // file never stands in for it (it did, and "Late." was written once), so nothing is placed, written or removed
  const ap34 = path.join(root, 'r34-source-audio'), saDoc = { language: 'en', audio: 'audio/take.wav', source: { language: 'en', audio: 'audio/alternate.wav' }, ...one('Late.', 0.2, 0.8) };
  const savd = put(path.join(ap34, 'videos', 'v'), { 'video.json': late34Vj, 'audio/take.wav': sine(440, 2), 'audio/b.wav': sine(440, 2), 'audio/alternate.wav': sine(880, 2), 'data/words.json': JSON.stringify(saDoc) });
  const sa0 = heardAt(savd, saDoc);
  renameSync(path.join(savd, 'audio', 'take.wav'), path.join(ap34, 'moved-take.wav'));
  const sa1 = H.wordsTiming(savd, saDoc), sa1s = subtitled(ap34, 'v');
  expect('wordsTiming and subtitles.ts: the words naming audio/take.wav and, as source.audio, another recording there, no audioSha256: "Late." twice; take.wav moved away, source.audio\'s file never stands in for it: nothing placed, written or removed',
    sa0 === 'Late.@0.2 Late.@1.2' && notKnown(sa1, 'audio/take.wav') && sa1s.code === 2 && sa1s.en === OLD_EN && sa1s.yt === OLD_YT, JSON.stringify({ sa0, sa1: sa1.ambiguous, sa1s }));
  // (4) words that say nothing, or can't be read: a timed space before "Real." (1.2-1.6 s), audio/b.wav played from
  // 0 and other/b.wav, not there, at 1 s from 0 for 1 s: the space is no word, so no part of other/b.wav played can
  // hold one, and "Real." at 1.2 s stands, said (codex's thirty-fourth review: weighed as a word, it was dropped only
  // by the comparison, and a translation was shown over it). A word whose text is null, or a number, makes
  // data/words.json unreadable, its line named: nothing placed (null was shown as "null")
  const blankDoc = (w: unknown) => ({ language: 'en', audio: 'audio/b.wav', audioSha256: sha(sine(440, 2)), lines: [{ text: ' ', words: [{ w, start: 0.2, end: 0.6 }] }, { text: 'Real.', words: [{ w: 'Real.', start: 1.2, end: 1.6 }] }] });
  const bvd = put(path.join(root, 'r34-blank', 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0 }, { file: 'other/b.wav', at: 1, from: 0, dur: 1 }] }),
    'audio/b.wav': sine(440, 2), 'data/words.json': JSON.stringify(blankDoc(' ')) });
  const bt = H.wordsTiming(bvd, blankDoc(' '), Infinity, 2), nulled = H.wordsTiming(bvd, blankDoc(null)), numbered = H.wordsTiming(bvd, blankDoc(5));
  expect('wordsTiming: a timed space is no word, so a file not there whose part played holds only it is left aside ("Real." at 1.2 s); a word whose text is null or a number makes data/words.json unreadable, its line named',
    H.mapWords(words(blankDoc(' ')), bt.pieces).filter((w: any) => H.spoken(w)).map((w: any) => `${w.w}@${+w.start.toFixed(6)}`).join(' ') === 'Real.@1.2' && !bt.ambiguous && bt.settled === false
    && !nulled.pieces.length && nulled.ambiguous === 'data/words.json can\'t be read as timed words: line 1, word 1 has no text: its "w" is null, not a string. Give it its text, or take it out, then run again'
    && /line 1, word 1 has no text: its "w" is 5, not a string/.test(numbered.ambiguous ?? '') && !H.spoken({ w: null }) && !H.spoken({ w: 5 }) && !H.spoken({ w: ' \n' }) && H.spoken({ w: 'Real.' }),
    JSON.stringify({ bt, nulled: nulled.ambiguous, numbered: numbered.ambiguous }));
  // (19) codex's thirty-fifth review. (1) a file not there that holds no word can still join parts that do: coalesce
  // keeps one clock for parts within half a sample, so audio/x.wav, a copy of the take played at 8 microseconds (0 to
  // 0.1 s), joins the take's parts at 0 and 16 (0.1 to 0.5 s, 0.5 to 1 s): "Late." (0.2-0.8 s) once, at 0.200008 s.
  // Moved away, the two parts stayed apart, "Late." twice (0.2 and 0.500016 s). So too x at 0 s for 0.2 s, the take
  // at 8 microseconds from 0.2 s: "Late." at 0.2 s, at 0.200008 s without x (snap's end a frame later). Nothing is
  // placed, written or removed now while x is away; back, as before
  const r35Take = sine(440, 2), r35Doc = (end: number) => ({ language: 'en', audio: 'audio/b.wav', audioSha256: sha(r35Take), ...one('Late.', 0.2, end) });
  const r35Near = (vd: string, doc: any) => H.mapWords(words(doc), H.wordsTiming(vd, doc, Infinity, 2).pieces).map((w: any) => `${w.w}@${+w.start.toFixed(6)}-${+w.end.toFixed(6)}`).join(' ');
  const r35Away = (name: string, audio: object[], doc: any) => {
    const pd = path.join(root, name), vd = put(path.join(pd, 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio }), 'audio/b.wav': r35Take, 'audio/x.wav': r35Take, 'data/words.json': JSON.stringify(doc) });
    const there = r35Near(vd, doc);
    renameSync(path.join(vd, 'audio', 'x.wav'), path.join(pd, 'moved-x.wav'));
    const away = H.wordsTiming(vd, doc, Infinity, 2), s = subtitled(pd, 'v');
    renameSync(path.join(pd, 'moved-x.wav'), path.join(vd, 'audio', 'x.wav'));
    return { there, away: away.ambiguous ?? `placed: ${H.mapWords(words(doc), away.pieces).length} word(s)`, placed: away.pieces.length, s, back: r35Near(vd, doc) };
  };
  const j3 = r35Away('r35-join-three', [{ file: 'audio/x.wav', at: 0.000008, from: 0, dur: 0.099992 }, { file: 'audio/b.wav', at: 0.1, from: 0.1, dur: 0.4 }, { file: 'audio/b.wav', at: 0.500016, from: 0.5, dur: 0.5 }], r35Doc(0.8));
  const j2 = r35Away('r35-join-two', [{ file: 'audio/x.wav', at: 0, from: 0, dur: 0.2 }, { file: 'audio/b.wav', at: 0.200008, from: 0.2, dur: 0.8 }], r35Doc(0.8));
  const joined = (r: typeof j3, part: string, at: string) => !r.placed && r.s.code === 2 && r.s.en === OLD_EN && r.s.yt === OLD_YT && r.back === r.there
    && r.away.startsWith(`audio/x.wav, which video.json plays at 0 s, isn't there, so what it holds can't be told: as the recording they were timed on, the part the video plays (${part}) carries on, to within half a sample, the part of audio/b.wav that holds some of their words, so where they are heard, or how often, would change with it. Restore it, or, if it plays no speech, drop that segment from video.json, then run again`)
    && r.there === `Late.@${at}-${+(+at + 0.6).toFixed(6)}`;
  expect('wordsTiming and subtitles.ts: a file not there that holds no word but would join the parts that do (a copy of the take 8 microseconds off theirs): "Late." once; moved away, nothing placed, written or removed (it was twice, or a frame later); back, once',
    joined(j3, '0 to 0.1 s', '0.200008') && joined(j2, '0 to 0.2 s', '0.2'), JSON.stringify({ j3, j2 }));
  // (2) a word that spans a microsecond, or none (0.2 to 0.200001 s, 0.2 to 0.2 s): mapWords places it, so a file
  // not there whose part played could hold it is weighed by the same test (a test of its own left it out, and,
  // x.wav away, one of its two cues was lost)
  const shortRuns = [0.200001, 0.2].map((e) => r35Away(`r35-short-${e}`, [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/x.wav', at: 1, from: 0, dur: 1 }], r35Doc(e)));
  expect('wordsTiming and subtitles.ts: a word spanning a microsecond, or none, heard twice (the take and a copy): the copy moved away, nothing placed, written or removed (one cue was lost); back, twice',
    shortRuns.every((r, i) => r.there === `Late.@0.2-${['0.200001', '0.2'][i]} Late.@1.2-${['1.200001', '1.2'][i]}` && !r.placed && r.s.code === 2 && r.s.en === OLD_EN && r.s.yt === OLD_YT && r.back === r.there
      && r.away.startsWith('audio/x.wav, which video.json plays at 1 s, isn\'t there, so what it holds can\'t be told: as the recording they were timed on, the part the video plays (0 to 1 s) holds some of its words')),
    JSON.stringify(shortRuns));
  // (3) the mix's record held open (take A mixed at 0 s and B at 1 s, "Hello." at 0.2-0.8 s in B; audio/b.wav played
  // from 0 for 1 s and the mix from 1 s for 1 s: "Hello." twice): taken for no record, "Hello." was written once.
  // Where the mix places the words can't be told now, so nothing is placed, written or removed; nor where the record
  // isn't JSON. Let go, twice again
  const rkDoc = { language: 'en', audio: 'audio/b.wav', ...one('Hello.', 0.2, 0.8) }, rkPd = path.join(root, 'r35-record-held');
  const rkVd = mixedProject(rkPd, { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/mix.wav', at: 1, from: 1, dur: 1 }] }), 'audio/a.wav': sine(440, 1), 'audio/b.wav': takeB }, abPlan('audio'), rkDoc);
  const rkFile = path.join(rkVd, 'audio', 'mix.wav.request.json'), rkBody = readFileSync(rkFile);
  const rk0 = heardAt(rkVd, rkDoc), letGoR = await hold(rkFile);
  let rk1: any, rk1s: ReturnType<typeof subtitled> | undefined;
  if (letGoR) { try { rk1 = H.wordsTiming(rkVd, rkDoc); rk1s = subtitled(rkPd, 'v'); } finally { await letGoR(); } }
  writeFileSync(rkFile, '{"outputs": ');
  const rk2 = H.wordsTiming(rkVd, rkDoc);
  writeFileSync(rkFile, rkBody);
  const rk3 = heardAt(rkVd, rkDoc);
  expect(`wordsTiming and subtitles.ts: the mix's record${letGoR ? ' held open, or' : ''} not JSON (${howMixed()}): never taken for none, nothing placed, written or removed ("Hello." was written once); read again, twice`,
    rk0 === 'Hello.@0.2 Hello.@1.2' && rk3 === rk0 && !rk2.pieces.length && rk2.ambiguous === 'audio/mix.wav.request.json, the mix\'s record, isn\'t JSON, so where the mix places data/words.json\'s words can\'t be told, and none is placed. Mix again (soundtrack\'s mix.py), or move the file aside if the video plays no mix, then run again'
    && (!letGoR || !rk1.pieces.length && /^audio\/mix\.wav\.request\.json, the mix's record, couldn't be read \(E[A-Z]+\), so where the mix places data\/words\.json's words can't be told, and none is placed\. Close what holds it, then run again$/.test(rk1.ambiguous ?? '')
      && rk1s!.code === 2 && rk1s!.en === OLD_EN && rk1s!.yt === OLD_YT),
    JSON.stringify({ rk0, rk1: rk1?.ambiguous, rk1s, rk2: rk2.ambiguous, rk3 }));
  if (!letGoR) console.log('skip  wordsTiming: the mix\'s record held open (nothing here keeps this user from reading a file: root)');
  // (4) a word's time that isn't a number of seconds: "0.8" (a string), null, NaN, Infinity, or none where another
  // word has one, makes data/words.json unreadable, its line named (the string end was left out of where the words
  // are heard, and the word shown anyway: a cue lost). Words none of which is timed are no flaw: heard nowhere
  const r35Words = (...ws: object[]) => ({ language: 'en', audio: 'audio/b.wav', lines: [{ text: 'Late. Now.', words: ws }] });
  const tVd = put(path.join(root, 'r35-times', 'videos', 'v'), { 'video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/x.wav', at: 1, from: 0, dur: 1 }] }), 'audio/b.wav': r35Take });
  const tCases: [object[], string][] = [
    [[{ w: 'Late.', start: 0.2, end: '0.8' }], 'line 1, word 1 has no time: its "end" is "0.8", not a number of seconds'],
    [[{ w: 'Late.', start: null, end: 0.8 }], 'line 1, word 1 has no time: its "start" is null, not a number of seconds'],
    [[{ w: 'Late.', start: NaN, end: 0.8 }], 'line 1, word 1 has no time: its "start" is NaN, not a number of seconds'],
    [[{ w: 'Late.', start: 0.2, end: Infinity }], 'line 1, word 1 has no time: its "end" is Infinity, not a number of seconds'],
    [[{ w: 'Late.', start: 0.2, end: 0.8 }, { w: 'Now.', end: 1.2 }], 'line 1, word 2 has no time: its "start" is missing, where other words have one'],
  ];
  const tGot = tCases.map(([ws]) => H.wordsTiming(tVd, r35Words(...ws)));
  const untimed = H.wordsTiming(tVd, r35Words({ w: 'Late.' }, { w: 'Now.' }));
  expect('wordsTiming: a word\'s time a string, null, NaN, Infinity, or missing where another word has one, makes data/words.json unreadable, its line named, nothing placed; words none of which is timed are no flaw',
    tGot.every((t, i) => !t.pieces.length && t.ambiguous === `data/words.json can't be read as timed words: ${tCases[i][1]}. Give it its time, in seconds, or take it out, then run again`)
    && !untimed.ambiguous && H.wordsFlaw(r35Words({ w: 'Late.' }, { w: 'Now.' })) === undefined,
    JSON.stringify({ got: tGot.map((t) => t.ambiguous), untimed }));
} finally {
  for (let i = 0; i < 20; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
