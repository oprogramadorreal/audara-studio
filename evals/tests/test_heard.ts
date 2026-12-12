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
  const vtDoc = { audio: 'narration.wav', ...one('Hello.', 2.2, 2.6) };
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
  // holds none of them (3.2 s only); a path naming audio/mix.wav is the mix (0.2 s only); "mix.wav" alone names
  // two files, so neither is taken by its name, and the record, naming no layer, has them as mix.py took them (video
  // time in the mix: 0.2 s), never in other/mix.wav too
  const otherDoc = (audio: string) => ({ audio, ...one('Hello.', 0.2, 0.8) });
  const twoMixes = (name: string, audio: string) => mixed(name, { fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] },
    otherDoc(audio), { 'other/mix.wav': 'another mix', 'audio/music.wav': music }, {
      inputs: { [`videos/${name}/audio/music.wav`]: sha(music) }, plan: { music: { file: 'audio/music.wav' } },
      resolved: { duration: 5, voice: [], music: { file: `videos/${name}/audio/music.wav`, at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } });
  const om5 = twoMixes('other-mix', 'other/mix.wav'), om5t = H.wordsTiming(om5, otherDoc('other/mix.wav'));
  const am5 = twoMixes('audio-mix', 'audio/mix.wav'), am5t = H.wordsTiming(am5, otherDoc('audio/mix.wav'));
  const nm5 = twoMixes('name-mix', 'mix.wav'), nm5t = H.wordsTiming(nm5, otherDoc('mix.wav'));
  expect('wordsTiming: the path the words name (other/mix.wav) is theirs, and the mix (audio/mix.wav), sharing its name, holds none of them: 3.2 s only',
    heardAt(om5, otherDoc('other/mix.wav')) === 'Hello.@3.2' && om5t.mapped.map((s: any) => `${s.kind}:${s.name}`).join(' ') === 'own:other/mix.wav'
    && /audio\/mix\.wav holds none of data\/words\.json's words[^\n]*other\/mix\.wav, itself/.test(om5t.notes.join('\n')), JSON.stringify({ om5t, at: heardAt(om5, otherDoc('other/mix.wav')) }));
  expect('wordsTiming: a path naming audio/mix.wav is the mix (0.2 s only); "mix.wav" alone, two files\' name, takes neither by it and says so (the mix\'s record has them at 0.2 s)',
    heardAt(am5, otherDoc('audio/mix.wav')) === 'Hello.@0.2' && am5t.mapped.map((s: any) => s.kind).join(' ') === 'mix' && !am5t.notes.length
    && heardAt(nm5, otherDoc('mix.wav')) === 'Hello.@0.2' && nm5t.mapped.map((s: any) => s.kind).join(' ') === 'mix' && /2 files video\.json plays have the name[^\n]*audio\/mix\.wav, other\/mix\.wav/.test(nm5t.notes.join('\n')),
    JSON.stringify({ am5t, nm5t, at: heardAt(am5, otherDoc('audio/mix.wav')) }));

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
