#!/usr/bin/env bun
// Offline tests of shorts' scripts/shorts.ts on media ffmpeg makes here (test patterns, tones, noise): snap's edges on
// a project's words (the mix's shift, the sentence each edge cuts, frame boundaries, never into another word), words
// from an SRT, shots finding a hard cut, cut's window per shot and its fit on a blurred fill, audio's gain toward the
// target or bounded by the true peak (and the dub's track, an older project's too), captions' ASS (Encoding -1 for
// Arabic) and where burn draws it, burn's size and frame rate, sheet, and check's exit codes. The project sits in a
// folder whose name has a space and an apostrophe, as the ass filter's path escaping has to survive. No network, no
// paid call; needs ffmpeg with libass and drawtext on PATH (or FFMPEG). Run: bun evals/tests/test_shorts.ts
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const SCRIPT = path.join(REPO, 'skills', 'shorts', 'scripts', 'shorts.ts');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';
const root = mkdtempSync(path.join(os.tmpdir(), "audara shorts'test-"));
let passed = 0, failed = 0;

function run(args: string[]): { code: number; out: string } {
  const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
}
function expect(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`ok    ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`); }
}
/** ffmpeg in the project folder; a fixture that can't be made stops the run. */
function ff(args: string[]) {
  const p = Bun.spawnSync([FFMPEG, '-nostdin', '-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  if (p.exitCode !== 0) throw new Error(`ffmpeg ${args.join(' ')}: ${p.stderr.toString()}`);
  return p;
}
function probe(file: string): any {
  const p = Bun.spawnSync([FFPROBE, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', file], { cwd: root, stdout: 'pipe' });
  return JSON.parse(p.stdout.toString() || '{}');
}
const vs = (j: any) => (j.streams ?? []).find((s: any) => s.codec_type === 'video');
const as = (j: any) => (j.streams ?? []).find((s: any) => s.codec_type === 'audio');
/** A file's frame at t as 8-bit luma, w*h bytes. */
function gray(file: string, t: number, filter = ''): Uint8Array {
  const p = ff(['-ss', String(t), '-i', file, '-frames:v', '1', ...(filter ? ['-vf', filter] : []), '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
  return new Uint8Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.byteLength);
}
function loud(file: string): { I: number; TP: number } {
  const p = Bun.spawnSync([FFMPEG, '-nostdin', '-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { cwd: root, stderr: 'pipe' });
  const s = p.stderr.toString();
  const sum = s.slice(s.lastIndexOf('Summary:'));
  return { I: +(/I:\s*(-?[\d.]+)\s*LUFS/.exec(sum)?.[1] ?? NaN), TP: +(/True peak:\s*Peak:\s*(-?[\d.]+)/.exec(sum)?.[1] ?? NaN) };
}
const write = (rel: string, body: string) => { const f = path.join(root, rel); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, body, 'utf8'); };
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

try {
  // ----------------------------------------------------------------------------------------------------------
  // fixtures
  // a 16:9 source with a hard cut at 2 s (a test pattern, then colour bars) and a tone
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:r=30:d=2', '-f', 'lavfi', '-i', 'smptehdbars=s=1920x1080:r=30:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=4:sample_rate=48000',
    '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[v]', '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-c:a', 'aac', '-shortest', 'src.mp4']);
  // a 9:16 picture, a 60 fps one, one that starts black, one without faststart
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=1080x1920:r=30:d=3', '-f', 'lavfi', '-i', 'sine=f=330:d=3:sample_rate=48000', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'picture.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=60:d=2', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'picture60.mp4']);
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:r=30:d=0.5', '-f', 'lavfi', '-i', 'color=c=0x808080:s=1080x1920:r=30:d=1.5', '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'blackstart.mp4']);
  ff(['-f', 'lavfi', '-i', 'color=c=0x808080:s=1080x1920:r=30:d=1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'slowstart.mp4']);
  // a project: words in two lines, placed 0.5 s later by the mix; its mix a steady tone; a dub's track; an older
  // project's dub where it was kept before 0.24.0
  const v = path.join('videos', 'v');
  write(path.join(v, 'video.json'), JSON.stringify({ fps: 30, duration: 12 }));
  const W = (w: string, start: number, end: number) => ({ w, start, end });
  write(path.join(v, 'data', 'words.json'), JSON.stringify({ lines: [
    { text: 'Hello there. This is a test of the snap.', words: [W('Hello', 0.5, 0.8), W('there.', 0.85, 1.2), W('This', 1.6, 1.8), W('is', 1.85, 1.95), W('a', 2.0, 2.05), W('test', 2.1, 2.4), W('of', 2.45, 2.55), W('the', 2.6, 2.7), W('snap.', 2.75, 3.2)] },
    { text: 'Another sentence here. And the last one ends now.', words: [W('Another', 4.0, 4.4), W('sentence', 4.45, 4.9), W('here.', 4.95, 5.3), W('And', 5.32, 5.45), W('the', 5.5, 5.6), W('last', 5.65, 5.9), W('one', 5.95, 6.1), W('ends', 6.15, 6.4), W('now.', 6.45, 6.9)] },
  ] }));
  write(path.join(v, 'audio', 'mix.wav.request.json'), JSON.stringify({ resolved: { voice: [{ file: 'videos/v/audio/narration.wav', at: 0, end: 12 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 0.5 } } } }));
  ff(['-f', 'lavfi', '-i', 'sine=f=220:d=12:sample_rate=48000', '-f', 'lavfi', '-i', 'sine=f=660:d=12:sample_rate=48000', '-filter_complex', '[0][1]amix=inputs=2,aformat=channel_layouts=stereo', '-c:a', 'pcm_s16le', path.join(v, 'audio', 'mix.wav')]);
  mkdirSync(path.join(root, v, 'languages', 'es'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=330:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(v, 'languages', 'es', 'mix.wav')]);
  write(path.join(v, 'youtube', 'fr', 'narration.txt'), 'Bonjour.\n\nEncore.\n');
  ff(['-f', 'lavfi', '-i', 'sine=f=550:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(v, 'youtube', 'fr', 'mix.wav')]);
  // a quiet tone with loud clicks: its true peak stops the gain long before the target
  ff(['-f', 'lavfi', '-i', "aevalsrc=exprs='0.01*sin(2*PI*440*t)+0.5*lt(mod(t,1),0.003)*sin(2*PI*3000*t)':s=48000:d=6", '-ac', '2', '-c:a', 'pcm_s16le', 'spiky.wav']);
  // captions
  write('en.srt', '1\n00:00:00,200 --> 00:00:01,400\nThe quick brown fox\njumps over the dog.\n\n2\n00:00:01,500 --> 00:00:02,800\nA second {cue} here.\n');
  write('ar.srt', '1\n00:00:00,200 --> 00:00:02,800\nمرحبا بالعالم.\n');

  // ----------------------------------------------------------------------------------------------------------
  // snap
  let r = run(['snap', '--video', 'v', '--from', '2.6', '--to', '5.0', '--json']);
  let j: any = {};
  try { j = JSON.parse(r.out); } catch {}
  // (video time is words.json + 0.5: "This" 2.10, "sentence" 4.95-5.40, "here." ends 5.80, "And" starts 5.82)
  expect('snap: --from inside a sentence moves back to its start, 0.15 s of air, on a frame (1.9333)', r.code === 0 && j.from === 1.9333, r.out);
  expect('snap: --to cutting a word moves out to its sentence\'s end, never into the next word (5.8, not 6.15)', j.to === 5.8 && j.frames === 116, r.out);
  expect('snap: reports the passage\'s text and what each edge cut', j.text === 'This is a test of the snap. Another sentence here.' && /starts inside a sentence; it starts at 2\.10/.test(j.edges?.from?.why ?? '') && /cuts the word "sentence"/.test(j.edges?.to?.why ?? ''), r.out);
  r = run(['snap', '--video', 'v', '--from', '1.2', '--to', '6.5', '--json']);
  try { j = JSON.parse(r.out); } catch { j = {}; }
  expect('snap: a cut first word moves to its start; the inward choice ends at the last whole sentence', r.code === 0 && j.from === 0.8333 && j.to === 7.7667 && j.inward?.to === 5.8 && j.inward?.from === 0.8333, r.out);
  r = run(['snap', '--video', 'v', '--from', '5.83', '--to', '7']);
  expect('snap: the air before a sentence stops at the word before it (5.80, not 5.67)', r.code === 0 && /proposed\s+5\.8000 s to 7\.7667 s/.test(r.out) && /\| And the last one ends/.test(r.out), r.out);
  r = run(['snap', '--video', 'v', '--lang', 'de', '--from', '1', '--to', '3']);
  expect('snap: --lang with no dub placed says what to do (exit 2)', r.code === 2 && /words-placed\.json doesn't exist/.test(r.out) && /leave --lang out/.test(r.out), r.out);
  // a dub's words, placed by dub.py in video time: no shift of the mix's applies to them
  write(path.join(v, 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ lines: [{ words: [W('Hola.', 1.0, 1.5), W('Esto', 2.0, 2.3), W('es', 2.4, 2.6), W('todo.', 2.7, 3.2)] }] }));
  r = run(['snap', '--video', 'v', '--lang', 'es', '--from', '2.5', '--to', '3', '--json']);
  try { j = JSON.parse(r.out); } catch { j = {}; }
  expect('snap: --lang reads the dub\'s placed words, in video time', r.code === 0 && j.from === 1.8333 && j.to === 3.5667 && j.text === 'Esto es todo.' && /dub\/es\/data\/words-placed\.json/.test(j.source), r.out);
  write('talk-words.json', JSON.stringify({ lines: [{ text: 'One two. Three four.', words: [W('One', 1, 1.3), W('two.', 1.4, 1.8), W('Three', 2.5, 2.8), W('four.', 2.9, 3.3)] }] }));
  r = run(['snap', '--words', 'talk-words.json', '--fps', '25', '--from', '1.5', '--to', '2.6', '--json']);
  try { j = JSON.parse(r.out); } catch { j = {}; }
  expect('snap: --words in the media\'s own time at --fps 25 (frame boundaries of 0.04 s)', r.code === 0 && j.from === 0.84 && j.to === 3.68 && j.fps === 25, r.out);
  // a caption's cue that ends mid-sentence (words from `words`): its end isn't a sentence's
  write('cue-words.json', JSON.stringify({ lines: [
    { text: 'First. And a second one', words: [W('First.', 0.2, 0.6), W('And', 1.0, 1.2), W('a', 1.25, 1.3), W('second', 1.35, 1.6), W('one', 1.65, 1.9)] },
    { text: 'that ends here. Then a third.', words: [W('that', 2.2, 2.4), W('ends', 2.45, 2.7), W('here.', 2.75, 3.1), W('Then', 3.5, 3.7), W('a', 3.75, 3.8), W('third.', 3.85, 4.2)] },
  ] }));
  r = run(['snap', '--words', 'cue-words.json', '--fps', '25', '--from', '2.3', '--to', '3.0', '--json']);
  try { j = JSON.parse(r.out); } catch { j = {}; }
  expect('snap: a cue\'s end inside a sentence isn\'t taken for the sentence\'s end', r.code === 0 && j.from === 0.84 && j.to === 3.48 && j.text === 'And a second one that ends here.' && j.sentences === 1, r.out);
  // lyrics with no sentence marks: a line's end is where a phrase ends
  write('lyric-words.json', JSON.stringify({ lines: [
    { text: 'la la la', words: [W('la', 1.0, 1.3), W('la', 1.4, 1.7), W('la', 1.8, 2.0)] },
    { text: 'sing it now', words: [W('sing', 2.5, 2.8), W('it', 2.85, 3.0), W('now', 3.05, 3.5)] },
    { text: 'and again', words: [W('and', 4.0, 4.4), W('again', 4.5, 5.0)] },
  ] }));
  r = run(['snap', '--words', 'lyric-words.json', '--fps', '25', '--from', '2.9', '--to', '3.2', '--json']);
  try { j = JSON.parse(r.out); } catch { j = {}; }
  expect('snap: in lyrics without punctuation, a line is the unit', r.code === 0 && j.from === 2.32 && j.to === 3.88 && j.text === 'sing it now', r.out);
  r = run(['snap', '--words', 'talk-words.json', '--from', '1.5', '--to', '2.6']);
  expect('snap: --words without a frame rate asks for --fps or --media (exit 2)', r.code === 2 && /--fps N, or --media/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // words
  r = run(['words', 'en.srt', '--out', 'en.words.json']);
  const wj = existsSync(path.join(root, 'en.words.json')) ? JSON.parse(readFileSync(path.join(root, 'en.words.json'), 'utf8')) : {};
  const l0 = wj.lines?.[0]?.words ?? [];
  expect('words: a cue a line, its words spread over its time (first at its start, last at its end, in order)', r.code === 0 && wj.lines?.length === 2 && l0.length === 8
    && l0[0].start === 0.2 && l0[7].end === 1.4 && l0.every((w: any, i: number) => w.end > w.start && (!i || w.start >= l0[i - 1].end)) && wj.lines[0].text === 'The quick brown fox jumps over the dog.', r.out + JSON.stringify(wj).slice(0, 400));

  // ----------------------------------------------------------------------------------------------------------
  // shots
  r = run(['shots', 'src.mp4', '--from', '0.5', '--to', '3.5', '--out', 'shots']);
  const sj = existsSync(path.join(root, 'shots', 'shots.json')) ? JSON.parse(readFileSync(path.join(root, 'shots', 'shots.json'), 'utf8')) : [];
  expect('shots: finds the hard cut within two frames, in the stretch\'s own time (1.5 s)', r.code === 0 && sj.length === 2 && near(sj[0].end, 1.5, 2 / 30) && sj[0].start === 0 && near(sj[1].end, 3, 1 / 30), r.out + JSON.stringify(sj));
  expect('shots: writes a contact sheet', existsSync(path.join(root, 'shots', 'shots-1.png')) && vs(probe('shots/shots-1.png'))?.width > 1000, r.out);

  // ----------------------------------------------------------------------------------------------------------
  // cut: two windows and a fit
  write('plan.json', JSON.stringify({ shots: [{ at: 0, x: 0.25 }, { at: 0.8, x: 0.75 }, { at: 1.5, fit: true }] }));
  r = run(['cut', 'src.mp4', '--from', '0.5', '--to', '3.5', '--plan', 'plan.json', '--out', 'out/picture.mp4']);
  let pj = probe('out/picture.mp4');
  expect('cut: 1080x1920, the stretch\'s length to a frame, the source\'s sound kept', r.code === 0 && vs(pj)?.width === 1080 && vs(pj)?.height === 1920
    && near(+vs(pj)?.duration, 3, 1 / 30 + 1e-3) && !!as(pj), r.out + JSON.stringify(vs(pj) ?? {}).slice(0, 300));
  expect('cut: reports each shot\'s choice', /x 0\.25: the 608x1080 window from x 176 of 1920/.test(r.out) && /x 0\.75: the 608x1080 window from x 1136/.test(r.out) && /fit: the whole frame/.test(r.out) && /scaled up 1\.78x/.test(r.out), r.out);
  // the first shot shows the window at x 176, the second the one at 1136 (each against a crop made straight from the source)
  const diff = (a: Uint8Array, b: Uint8Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
  const c1 = gray('out/picture.mp4', 0.4), c2 = gray('out/picture.mp4', 1.1);
  const ref = (t: number, x: number) => gray('src.mp4', t, `crop=608:1080:${x}:0,scale=1080:1920:flags=lanczos`);
  const d11 = diff(c1, ref(0.9, 176)), d12 = diff(c1, ref(0.9, 1136)), d22 = diff(c2, ref(1.6, 1136)), d21 = diff(c2, ref(1.6, 176));
  expect('cut: each shot\'s window is where its x puts it', c1.length === 1080 * 1920 && d11 < 4 && d12 > 4 * d11 + 4 && d22 < 4 && d21 > 4 * d22 + 4, `${d11.toFixed(2)} ${d12.toFixed(2)} ${d22.toFixed(2)} ${d21.toFixed(2)}`);
  // the fit shot: the bars sharp across the middle band, their blurred copy above it
  const fit = gray('out/picture.mp4', 2.0);
  // (sharp steps between neighbouring pixels: a bar's edge has them, a blurred one spreads its step over 40 pixels)
  const edges = (y: number) => { let s = 0; for (let x = 1; x < 1080; x++) if (Math.abs(fit[y * 1080 + x] - fit[y * 1080 + x - 1]) > 25) s++; return s; };
  expect('cut: the fit shot is the whole frame on a blurred fill', edges(800) >= 4 && edges(120) === 0, `${edges(800)} ${edges(120)}`);
  write('bad-plan.json', JSON.stringify({ shots: [{ at: 1, x: 0.5 }] }));
  r = run(['cut', 'src.mp4', '--from', '0', '--to', '2', '--plan', 'bad-plan.json', '--out', 'out/bad.mp4']);
  expect('cut: a plan that doesn\'t start at 0 is refused, saying so (exit 2)', r.code === 2 && /start the plan at 0/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // audio
  r = run(['audio', '--video', 'v', '--from', '2', '--to', '8', '--out', 'out/audio.en.wav']);
  expect('audio: --video without --lang is refused: the original voice is the passage\'s render (exit 2)', r.code === 2 && /audio --media out\/v\/shorts\/<name>\/picture\.mp4/.test(r.out), r.out);
  r = run(['audio', '--media', 'videos/v/audio/mix.wav', '--from', '2', '--to', '8', '--out', 'out/audio.en.wav']);
  let aj = probe('out/audio.en.wav');
  let lv = loud('out/audio.en.wav');
  expect('audio: a stretch at -14 LUFS (within 0.5 LU), true peak under -1 dBTP', r.code === 0 && near(lv.I, -14, 0.5) && lv.TP <= -1, r.out + JSON.stringify(lv));
  expect('audio: 48 kHz stereo 24-bit, the stretch\'s length to the sample', as(aj)?.sample_rate === '48000' && as(aj)?.channels === 2 && as(aj)?.codec_name === 'pcm_s24le' && +as(aj)?.duration_ts === 288000, JSON.stringify(as(aj) ?? {}).slice(0, 300));
  expect('audio: reports before and after', /measured\s+-?\d/.test(r.out) && /result\s+-1[34]\.\d LUFS/.test(r.out) && /videos\/v\/audio\/mix\.wav/.test(r.out), r.out);
  r = run(['audio', '--media', 'picture.mp4', '--out', 'out/audio.whole.wav']);
  expect('audio: --media alone takes the whole file (a passage\'s render, as it plays)', r.code === 0 && +as(probe('out/audio.whole.wav'))?.duration_ts === 144000 && /0\.000-3\.000 s/.test(r.out), r.out + JSON.stringify(as(probe('out/audio.whole.wav'))?.duration_ts));
  r = run(['audio', '--media', 'spiky.wav', '--from', '0', '--to', '6', '--fade-in', '0', '--fade-out', '0', '--out', 'out/spiky.wav']);
  lv = loud('out/spiky.wav');
  expect('audio: a peaky file stops at the -1 dBTP ceiling, short of the target, and says why', r.code === 0 && /the true peak bounds it/.test(r.out) && lv.TP <= -1 + 0.05 && lv.TP > -1.5 && lv.I < -16, r.out + JSON.stringify(lv));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav']);
  expect('audio: --lang reads the dub\'s full track (languages/es/mix.wav)', r.code === 0 && /videos\/v\/languages\/es\/mix\.wav 1\.000-3\.000/.test(r.out), r.out);
  r = run(['audio', '--video', 'v', '--lang', 'fr', '--from', '1', '--to', '3', '--out', 'out/audio.fr-dub.wav']);
  expect('audio: an older project\'s dub in youtube/fr/ is read where it is', r.code === 0 && /videos\/v\/youtube\/fr\/mix\.wav/.test(r.out) && /older place/.test(r.out), r.out);
  r = run(['audio', '--video', 'v', '--lang', 'de', '--from', '1', '--to', '3', '--out', 'out/x.wav']);
  expect('audio: --lang with no dub says what to do (exit 2)', r.code === 2 && /languages\/de\/mix\.wav doesn't exist/.test(r.out) && /audio --media <picture\.mp4>/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // captions
  r = run(['captions', 'en.srt', '--out', 'en.ass', '--lang', 'en']);
  const en = existsSync(path.join(root, 'en.ass')) ? readFileSync(path.join(root, 'en.ass'), 'utf8') : '';
  expect('captions: ASS at the frame\'s size, scaled borders, 64 px bold, in the box at 120/300/672, left to right', r.code === 0 && /PlayResX: 1080\nPlayResY: 1920/.test(en) && /ScaledBorderAndShadow: yes/.test(en)
    && /Style: Default,[^,]+,64,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,5,0,2,120,300,672,1\n/.test(en), r.out + en);
  expect('captions: the SRT\'s line breaks kept as \\N, its braces kept as text', /,The quick brown fox\\Njumps over the dog\.\n/.test(en) && /A second \\\{cue\\\} here\./.test(en), en);
  expect('captions: reports the longest line against the box, estimated and measured', /longest line: 20 characters, "A second \{cue\} here\."/.test(r.out) && /of the 660 px box/.test(r.out) && /measured \(libass/.test(r.out), r.out);
  r = run(['captions', 'ar.srt', '--out', 'ar.ass', '--lang', 'ar']);
  const ar = existsSync(path.join(root, 'ar.ass')) ? readFileSync(path.join(root, 'ar.ass'), 'utf8') : '';
  expect('captions: Arabic is right to left (Encoding -1 on its style)', r.code === 0 && /,672,-1\n/.test(ar) && /right to left/.test(r.out), r.out + ar);
  r = run(['captions', 'ar.srt', '--out', 'ar2.ass']);
  expect('captions: without --lang, the text\'s own script picks right to left', r.code === 0 && /,672,-1\n/.test(readFileSync(path.join(root, 'ar2.ass'), 'utf8')), r.out);
  r = run(['captions', 'en.srt', '--out', 'en-16x9.ass', '--size', '1920x1080']);
  const wide = existsSync(path.join(root, 'en-16x9.ass')) ? readFileSync(path.join(root, 'en-16x9.ass'), 'utf8') : '';
  expect('captions: a landscape frame: type 5% of the height, 10% sides, 7% bottom', r.code === 0 && /PlayResX: 1920\nPlayResY: 1080/.test(wide) && /,54,&H00FFFFFF[^\n]*,1,4,0,2,192,192,76,1\n/.test(wide), wide);

  // ----------------------------------------------------------------------------------------------------------
  // burn
  r = run(['burn', 'picture.mp4', '--ass', 'en.ass', '--out', 'out/v.en.mp4']);
  pj = probe('out/v.en.mp4');
  expect('burn: H.264 High yuv420p, AAC-LC 48 kHz stereo, the picture\'s size and length', r.code === 0 && vs(pj)?.codec_name === 'h264' && vs(pj)?.profile === 'High' && vs(pj)?.pix_fmt === 'yuv420p'
    && vs(pj)?.width === 1080 && as(pj)?.codec_name === 'aac' && as(pj)?.profile === 'LC' && as(pj)?.sample_rate === '48000' && as(pj)?.channels === 2 && near(+pj.format?.duration, 3, 0.05), r.out);
  // where the captions are: bright fill inside the box, nothing (fill or outline) below y 1248 and its outline
  const shot = gray('out/v.en.mp4', 0.8);
  const census = (f: Uint8Array) => {
    let inBox = 0, below = 0, outside = 0;
    for (let y = 0; y < 1920; y++) for (let x = 0; x < 1080; x++) {
      const p = f[y * 1080 + x];
      const ink = p > 200, outline = p < 45;
      if (ink && x >= 120 && x <= 780 && y < 1248) inBox++;
      if ((ink && y >= 1248) || (outline && y > 1248 + 5 + 2)) below++;
      if ((ink || outline) && (x < 120 - 8 || x > 780 + 8)) outside++;
    }
    return { inBox, below, outside };
  };
  let c = census(shot);
  expect('burn: the English caption is drawn inside the box, none of it below y 1248 (with its outline) or past the sides', shot.length === 1080 * 1920 && c.inBox > 2000 && c.below === 0 && c.outside === 0, JSON.stringify(c));
  r = run(['burn', 'picture.mp4', '--ass', 'ar.ass', '--out', 'out/v.ar.mp4']);
  c = census(gray('out/v.ar.mp4', 1.0));
  expect('burn: the Arabic caption is drawn inside the box too', r.code === 0 && c.inBox > 1000 && c.below === 0 && c.outside === 0, r.out + JSON.stringify(c));
  r = run(['burn', 'picture60.mp4', '--ass', 'en.ass', '--size', '720x1280', '--fps', '30', '--out', 'out/v.en.x.mp4']);
  pj = probe('out/v.en.x.mp4');
  expect('burn: --size 720x1280 --fps 30 (X on the web)', r.code === 0 && vs(pj)?.width === 720 && vs(pj)?.height === 1280 && vs(pj)?.r_frame_rate === '30/1' && near(+vs(pj)?.duration, 2, 1 / 30 + 1e-3) && !as(pj), r.out + JSON.stringify(vs(pj) ?? {}).slice(0, 200));
  expect('burn: says when there is no sound', /no sound: the picture has none/.test(r.out), r.out);
  r = run(['burn', 'picture.mp4', '--audio', 'out/audio.en.wav', '--out', 'out/v.clean.mp4']);
  pj = probe('out/v.clean.mp4');
  expect('burn: --audio longer than the picture is cut at the picture\'s end', r.code === 0 && near(+as(pj)?.duration, 3, 0.05) && near(+vs(pj)?.duration, 3, 1 / 30 + 1e-3) && /longer than the picture/.test(r.out), r.out + JSON.stringify(as(pj) ?? {}).slice(0, 200));
  r = run(['burn', 'src.mp4', '--size', '1080x1920', '--out', 'out/nope.mp4']);
  expect('burn: --size of another shape is refused (exit 2)', r.code === 2 && /another shape/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // sheet
  r = run(['sheet', 'out/v.en.mp4', '--n', '4', '--guides', '--out', 'out/sheet.png']);
  const sh = vs(probe('out/sheet.png'));
  expect('sheet: four 9:16 frames in a row with the guides\' legend', r.code === 0 && sh?.width === 8 + 4 * (360 + 8) && sh?.height === 8 + (640 + 28 + 8) + 6 * 24 + 12 && /ad-overlay guides/.test(r.out), r.out + JSON.stringify(sh ?? {}).slice(0, 200));

  // ----------------------------------------------------------------------------------------------------------
  // check
  r = run(['check', 'out/v.en.mp4']);
  expect('check: a burned file passes (exit 0)', r.code === 0 && /ok\s+faststart/.test(r.out) && /ok\s+H\.264 High/.test(r.out) && /ok\s+first frame isn't black/.test(r.out), r.out);
  r = run(['check', 'out/v.en.mp4', '--from', '10', '--to', '13']);
  expect('check: its length matches the stretch it was cut from', r.code === 0 && /the stretch's 3\.000 s to a frame/.test(r.out), r.out);
  r = run(['check', 'out/v.en.mp4', '--from', '10', '--to', '15']);
  expect('check: a length that doesn\'t match the stretch fails (exit 1)', r.code === 1 && /FAIL\s+length/.test(r.out), r.out);
  r = run(['check', 'slowstart.mp4']);
  expect('check: the index after the media fails (exit 1)', r.code === 1 && /FAIL\s+the index \(moov\) is after the media/.test(r.out), r.out);
  r = run(['check', 'blackstart.mp4']);
  expect('check: a black first frame fails (exit 1)', r.code === 1 && /FAIL\s+first frame is black/.test(r.out) && /ok\s+last frame/.test(r.out), r.out);
  r = run(['check', 'picture60.mp4']);
  expect('check: a 60 fps file with no sound passes with warnings, naming X\'s 40 fps', r.code === 0 && /X on the web takes 40 at most/.test(r.out) && /WARN\s+no sound/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // an ffmpeg without libass or drawtext (Homebrew's plain ffmpeg since 2026-01-13): a stand-in that lists neither
  // filter and hands everything else to the real one, named by FFMPEG
  const fakeDir = mkdtempSync(path.join(os.tmpdir(), 'audara-fake-ffmpeg-'));
  try {
    const fake = path.join(fakeDir, process.platform === 'win32' ? 'ffmpeg.cmd' : 'ffmpeg');
    if (process.platform === 'win32') writeFileSync(fake, `@echo off\r\nif "%2"=="-filters" (echo  T. scale  V->V  Scale.& exit /b 0)\r\nif "%2"=="-encoders" (echo  V..... libx264  H.264& exit /b 0)\r\n"${FFMPEG}" %*\r\n`);
    else writeFileSync(fake, `#!/bin/sh\ncase "$2" in -filters) echo " T. scale  V->V  Scale."; exit 0;; -encoders) echo " V..... libx264  H.264"; exit 0;; esac\nexec "${FFMPEG}" "$@"\n`, { mode: 0o755 });
    const runWith = (args: string[]) => {
      const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, FFMPEG: fake, FFPROBE } });
      return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
    };
    r = runWith(['burn', 'picture.mp4', '--ass', 'en.ass', '--out', 'out/noass.mp4']);
    expect('no libass: burn says how to get a build with it (ffmpeg-full, FFMPEG) and writes nothing (exit 2)', r.code === 2 && /has no ass filter/.test(r.out) && /brew install ffmpeg-full/.test(r.out) && !existsSync(path.join(root, 'out', 'noass.mp4')), r.out);
    r = runWith(['captions', 'en.srt', '--out', 'en-noass.ass']);
    expect('no libass: captions still writes the ASS, unmeasured, and says so', r.code === 0 && existsSync(path.join(root, 'en-noass.ass')) && /not measured: this ffmpeg has no ass filter/.test(r.out), r.out);
    if (process.platform !== 'win32') {
      r = runWith(['sheet', 'out/v.en.mp4', '--n', '2', '--guides', '--out', 'out/sheet-nolabels.png']);
      expect('no drawtext: sheet draws the frames and guides unlabelled, the legend in its report', r.code === 0 && existsSync(path.join(root, 'out', 'sheet-nolabels.png')) && /no labels/.test(r.out) && /Google ads/.test(r.out), r.out);
    } else {
      // (Bun won't pass a % to a .cmd file, and sheet's frame pattern has one: the stand-in can't run it here)
      r = runWith(['sheet', 'out/v.en.mp4', '--n', '2', '--out', 'out/sheet-nolabels.png']);
      expect('a wrapper that can\'t start is named as such, not as a missing ffmpeg (exit 1)', r.code === 1 && /couldn't start/.test(r.out) && !/not found/.test(r.out), r.out);
      console.log('skip  no drawtext: sheet unlabelled (a .cmd stand-in can\'t take sheet\'s % pattern on Windows)');
    }
  } finally { rmSync(fakeDir, { recursive: true, force: true }); }

  // ----------------------------------------------------------------------------------------------------------
  // usage
  r = run(['snap', '--size', '1080x1920']);
  expect('usage: an option of another mode is refused (exit 2)', r.code === 2 && /isn't an option of snap/.test(r.out), r.out);
  r = run(['--help']);
  expect('usage: --help prints the header', r.code === 0 && /snap:/.test(r.out) && /check:/.test(r.out) && !/import /.test(r.out), r.out.slice(0, 300));
} finally {
  for (let i = 0; i < 20; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
