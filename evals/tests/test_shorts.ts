#!/usr/bin/env bun
// Offline tests of shorts' scripts/shorts.ts on media ffmpeg makes here (test patterns, tones, noise): snap's edges on
// a project's words where they are heard, by soundtrack's heard.ts (the mix's shift only when the video plays that mix,
// its record was made from these words and the mix is the one it made, not one replaced since; each placement of
// their file in it, so one recording used twice is heard twice, both shifts said, a trimmed song's cut lyric not at
// all, and a mix that never played their file holds none of them beside that file played itself; the words' own file,
// by its sha256 before a name another file played shares, a path they name with no sha256 found where the mix placed
// that file by the sha256 its record kept for that path (alone or beside a raw segment of it; the take renamed away or
// replaced since, still there, and replaced by a hard link to another take the mix played, the path before the link;
// the mix played from 0.9 s holding the word's last 0.4 s), and snap refused when two
// share their name and nothing tells which (no cue over a mix's silence); else their
// own times and a note; each segment on its own, so a mix segment hides no raw voice after it; the mix played at 5 s
// among them, a trimmed one leaving words out, a repeated one putting them in twice, one split in two hearing a word
// across the seam once, a segment's end to the microsecond; with no duration, the video's end where its last segment
// ends; one recording in two mix blocks that carry on one another, 16,000 samples later each though the record's
// seconds round apart, a word across their seam once, by samples or an older record's plan; one narration in two
// segments on one clock whose offsets the render's microseconds round apart (8/30 s from 0, then 40/30 s from 32/30
// s), its word where the file played whole has it, and a word across such a seam once; a take played raw, then in
// the mix that placed it to a sample, 3200 samples later both ways though each time rounds on its own, a word across
// that seam once, and the take placed a sample later twice; words naming
// other/mix.wav that file's, not the mix of that name played first; an unrendered video's end in the frames its
// render will have, as subtitles.ts and youtube.ts check end it, 4.015 s at 30 fps ending at 4.000 s, a segment of
// 49/48 s at 24 fps 25 frames, and a video.json with no fps at the engine's 60, --fps over it; heard.ts
// missing said, --words read without it), the sentence each edge cuts, frame
// boundaries as a half-open range with a rational rate, never into another word, every edge to the microsecond (a
// first word a few nanoseconds before frame 1 starting on it, no word before it looked for; one that close after
// another's end, no clip said; every edge given exact, 1.3666666666666667 for frame 41 at 30 fps, and read back the
// same frame and words, and handed on to soundtrack's subtitles.ts --vertical, "First." alone; at a project's decimal
// fps, 29.97 as 2997/100, the same; a silent selection rounded inward inside its pause, no word, and so handed on),
// a variable frame rate by the
// source's own timestamps, two dropped frames in a steady rate found by them while clean 29.97 and 25 fps stay
// constant, a steady file's last frame counted (and an unrendered video's, as the render will count its frames), a
// word wholly past --media's picture left out and one across its end cut to it, a range past the end refused, an edge inside a caption's cue called an
// estimate, a dub's words checked against its translation, word boundaries kept, and against the range as given),
// words from an SRT, shots finding a hard cut, cut's window per shot and its fit on a blurred fill (a variable rate
// made constant from the frame nearest --from, its sound from there, and anamorphic pixels made square), an output
// never replacing an input (its name, a hard link, a dub's track or video.json audio finds itself), audio's gain
// toward the target or bounded by the true peak (and the dub's track, an older project's too, only when soundtrack's
// dub.py status finds it current: anything short of that stops, and --media cuts an approved track as it is, its
// fades and target carried over), the picture's clock everywhere (a sound that starts late stays late in audio, cut
// and burn; an AAC source's first frame kept), captions' ASS (Encoding -1 for Arabic, a square frame's margins, the
// outline and --box inside the box; a cue ending before it starts, or out of order, refused) and where burn draws it,
// burn's size, frame rate by the rate rule (a variable
// rate's 120 fps burst capped, the stretch named, not passed on its average; a 1/90 s clock's two-tick frames, 45
// fps, and a 1/75 s clock's, 37.5, capped; the written file read on its own clock, refused over the cap, and frames
// within 30 only by a 1/75 s clock's rounding encoded again with the fps filter; a 20 fps picture left at 20, with
// how to raise it, and 23.976 named 24 by name, unverified, read from its frames on 23.976's grid, not its span (a
// last sample 45 ms long kept it, a true 24's 3 ms longer last sample didn't make one); a cap at a picture's own rate
// keeping its last frame),
// square pixels and bitrate (a noisy picture under 25 Mb/s), an ordinary MP4 by default (B-frames, edit lists,
// every sample kept: an opening click at 2-18 ms and its true peak, a flash and its click together, the length
// exact) and --no-edit-lists's copy for the publishing APIs (no B-frames, no edit list, the whole file 21 ms later
// behind the AAC priming: the opening click kept, a flash and its click together, through a sound encoded again for
// its true peak too), an interlaced picture made progressive (a 90-degree-turned one deinterlaced as stored, in cut
// and burn, and upright as shown), a streamed WebM's length
// from its packets, a variable rate's last frame 1.6 s after the rest, past the length ffprobe gives its picture,
// kept with the sound under it (in check, both burns and cut), a steady picture's last frame held from 1.967 to 3 s (an
// MP4's index patched: snap --media ending it at 3 s, cut repeating it through its end, from 0 and from inside it,
// burn of that cut and of the file itself keeping the tone under it, check and sheet reading it), cut and burn
// refusing a file ffmpeg writes frames short of what they say (a download cut short; a variable rate written on a
// coarser clock than its late burst, skipped, said, where ffmpeg keeps them) and, before writing, one whose index
// says a frame its packets don't hold (a download cut just before its last packet, not padded with the frame before;
// the whole file's 60 frames kept; cut before packet 48 or 59, refused by burn --fps 30 too and failed by check; by
// social.ts's rule too: 120 fps jittered on a millisecond clock, its last frame cut away, refused, and 30 fps on a 1/75 s
// clock saying a tick past its last frame's whole slot burned whole), the
// frames a player shows (a
// stream-copied cut's 60 at 30 fps, the 120 its edit list hides left out, in check, snap and cut; 73 frames in 4 s
// 18.25 fps on average where ffprobe says 30; a steady 66 on a millisecond clock named once, not ffprobe's 132; three
// frames 10 ms apart over 60 at 100), the rate rule social.ts shares and where a picture ends (a steady 61 fps timed
// in milliseconds, copied onto a 1/16384 s clock, over 60 and a steady 60 so copied not; a steady 60.5, 36 frames,
// and a steady 61, 65 frames, timed in milliseconds over 60 on that clock and copied onto 1/90000 s; 120 fps's even
// frames and frame 5 within 60 on 1/15360 and 1/1000 s; a steady 60.3, 45 frames, over 60 on 1/1000 s and copied
// onto 1/90000 s, a regular picture having no stray frame to set aside; a lead of exactly 1,002 us at 60 on a
// 1/1000000 s clock within, in whole numbers, a tick more over; a steady 30 or 40 on a 1/1000000 s clock with two
// frames repeated a tick later within 60, one frame each, never 1,000,000 fps, and 91 frames in 4 s with one
// repeated at tick 1 91 frames, 22.75 fps; three frames 17 ticks of 1/1024 s apart passing at 60; a
// regular picture by its minimax grid, the 60.5's short last sample a whole frame; 59, 65, 239, 61 and 241 frames at
// 60 fps written at --fps 30 as 30, 33, 120, 31 and 121; a stream copy's last frame, 1/120 s on a 30 fps grid, a
// whole frame in snap, cut, burn and check, and one count in all three with a frame 40 ticks late; a B-frame
// picture its stream holds to 2.967 s repeated through it in cut, from 0 and from inside it, and burn, the tone kept;
// a picture too short for a frame at --fps refused before encoding, and a failed probe of the file being written,
// leaving no .part), and its true peak held at -1 dBTP after the AAC encode, sheet and its guides, and check's exit
// codes (silence, black frames and pixels that aren't square warn, a true peak over -1 dBTP fails, and so do 61 fps
// held for two seconds and a steady 61 on a millisecond clock, for four seconds or one, and a steady 60.5, while a
// steady 60 on one passes, at lengths and a first timestamp that round its ends apart, a steady 41 and
// a steady 40.5 name X's 40, 30 fps with one stray frame doesn't, frames are counted on the packets, and a copy with
// no edit lists is the stretch's length with the AAC priming); nothing written in a project's video folder (any with
// a video.json, whatever is read, by its name, through a junction or a junction to one, an 8.3 name or
// \\localhost\c$, a shorts/ junction elsewhere kept too) but inside its own shorts/ folder, nor over a file its
// video.json names (made or not), nor a folder over one, nor where a link in it leads not made yet, nor a file where
// a folder above one of those goes, a folder without one left free, every file a run writes (shots' too) checked
// before any is written; every write to a new file of the run's own with a short name in the output's folder, a
// hard link at the output replaced and a file at an old .part name kept, a 245-character output written (captions
// of such a name burned); --out
// naming a folder refused before anything is touched; a packet that doesn't decode stopping cut, burn and audio; a
// stretch decoded from the keyframe before it and taken from its first frame by its time (an open GOP's leading
// frame); packets without a pts (an AVI with B-frames, MPEG-PS) read from the frames as decoded; a
// variable rate made constant from its first frame, counted on its clock's ticks, none of its frames from the end
// frame on, its sound to the edge it picked and silence after (the words a range holds those in the sound its cut
// delivers, a word it can't carry, the picture's end or an audio edit cut, said clipped; the captions' edges that
// sound's, said apart from the picture's; the range inside the stretch the sentences as spoken wholly inside --from
// and --to, each word heard whole, one run with no other word in its time, played in the order spoken (words that
// overlap, a sentence's end past the picture's, an edit that reverses or interleaves words), offered only when its
// sound holds them and nothing else; a word heard in part, what is lost at each end; each edge's air the word-free
// sound its cut delivers, 0 before a word it never reaches, what held it back named, the word an edge falls in the one
// that holds it; the words around a passage limits no edge passes, every word of it that runs past one clipped, said
// in one note, a passage they leave no frame refused, and one whose free frames hold none of the stretch asked for,
// words that only touch (never overlap), no frame between, the frame after, the next word's start in it clipped;
// what is heard of a word both an edit and the cut's edge cut, none null, each loss said, every clipped word's heard
// part; a silence-only stretch with no whole frame inside it the frames that hold it, a word they catch clipped and
// said, every field a passage's result has, its sides as known (no later timed word, never "Infinity s"); with
// --media, the rate cut uses, another --fps refused), and a cap
// showing at each slot the frame on screen then in the source's true time (a regular picture's on its grid from its
// phase, an irregular one's by its own timestamps), its end kept (500 frames at 30 made 29.97 are 500; 30 on a
// 1/40 s clock are 30; 26 at 50 fps on a 1/60 s clock, their times rounded up, down or to the nearest, 26, none
// held, nor a last frame that lasts a step
// its clock rounded); a cut from a coarse
// clock's frame starting on it; every read of
// the picture in the stream media() chose; a download cut to one packet short by its frame count; an SRT's < and >
// as text, a WebVTT's entities too; a cue's times in whole milliseconds, one under a hundredth of a second in ASS
// refused; snap refusing edges that make no whole frame at the cut's rate. The project sits in a folder whose name has a space
// and an apostrophe, as the ass filter's path escaping has to survive. No paid call; dub.py is a stand-in
// beside a copy of the script, except one run of the real one (through uv), which finds no job. Needs ffmpeg with libass and drawtext on PATH (or FFMPEG), and uv; the WebM case needs
// libvpx-vp9 and libopus (skipped, said, without). Run: bun evals/tests/test_shorts.ts
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const SCRIPT = path.join(REPO, 'skills', 'shorts', 'scripts', 'shorts.ts');
// (soundtrack's subtitles.ts, where shorts' SKILL.md hands snap's edges on for the captions)
const SUBS = path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';
const root = mkdtempSync(path.join(os.tmpdir(), "audara shorts'test-"));
// (a copy of the script with a stand-in dub.py beside it, where the script looks for soundtrack's)
const kit = mkdtempSync(path.join(os.tmpdir(), 'audara-shorts-kit-'));
let passed = 0, failed = 0;

function run(args: string[], script = SCRIPT): { code: number; out: string } {
  const p = Bun.spawnSync(['bun', script, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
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
/** An image's pixels as RGB, with its width. */
function rgb(file: string): { w: number; px: Uint8Array } {
  const p = ff(['-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  return { w: +vs(probe(file))?.width, px: new Uint8Array(p.stdout.buffer, p.stdout.byteOffset, p.stdout.byteLength) };
}
/** A file's sound as ffmpeg decodes it (its edit list applied): 48 kHz mono samples; none for a file that wasn't
 *  written (its test fails, the run goes on). */
function pcm(file: string): Float32Array {
  if (!existsSync(path.join(root, file))) return new Float32Array(0);
  const p = ff(['-i', file, '-map', '0:a:0', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-']);
  const b = new Uint8Array(p.stdout);
  return new Float32Array(b.buffer, 0, Math.floor(b.byteLength / 4));
}
const onset = (x: Float32Array, thr = 0.08) => x.findIndex((v) => Math.abs(v) > thr);
const rms = (x: Float32Array, a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
function loud(file: string): { I: number; TP: number } {
  const p = Bun.spawnSync([FFMPEG, '-nostdin', '-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { cwd: root, stderr: 'pipe' });
  const s = p.stderr.toString();
  const sum = s.slice(s.lastIndexOf('Summary:'));
  return { I: +(/I:\s*(-?[\d.]+)\s*LUFS/.exec(sum)?.[1] ?? NaN), TP: +(/True peak:\s*Peak:\s*(-?[\d.]+)/.exec(sum)?.[1] ?? NaN) };
}
const write = (rel: string, body: string) => { const f = path.join(root, rel); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, body, 'utf8'); };
/** A project file's sha256, as mix.py records the files it read. */
const sha = (rel: string) => new Bun.CryptoHasher('sha256').update(readFileSync(path.join(root, rel))).digest('hex');
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
/** A time to four decimals: snap gives its edges exact (a frame's own time), its tests name them to 0.1 ms. */
const r4 = (t: number) => +Number(t).toFixed(4);
/** An MP4's boxes as paths (moov/trak/edts/elst ...), the containers that hold its index walked. */
function boxPaths(file: string): string[] {
  const f = path.join(root, file);
  if (!existsSync(f)) return [];
  const b = readFileSync(f), out: string[] = [];
  const HOLD = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'udta']);
  const walk = (s: number, e: number, p: string) => {
    for (let pos = s; pos + 8 <= e;) {
      let len = b.readUInt32BE(pos), hdr = 8;
      const type = b.toString('latin1', pos + 4, pos + 8);
      if (len === 1) { len = Number(b.readBigUInt64BE(pos + 8)); hdr = 16; } else if (len === 0) len = e - pos;
      if (len < hdr) break;
      out.push(p ? `${p}/${type}` : type);
      if (HOLD.has(type)) walk(pos + hdr, pos + len, p ? `${p}/${type}` : type);
      pos += len;
    }
  };
  walk(0, b.length, '');
  return out;
}
const json = (s: string) => { try { return JSON.parse(s); } catch { return {}; } };
/** Whether a run left a file of its own in `dir` (in the project): one it writes under a name of its own in its
 *  output's folder until it is placed (.<8 hex>.part.mp4), any run's: none is ever left. */
const leftIn = (dir: string) => { try { return readdirSync(path.join(root, dir)).some((f) => /^\.[0-9a-f]{8}\.part\./.test(f)); } catch { return false; } };
/** An MP4 (its index after its media) copied with its picture's last sample made to last `ticks` of its clock: the
 *  last entry of its stts split off (the index 8 bytes longer, the media where it was), and the track's, its media's
 *  and the file's durations and its edit list lengthened to match, as a muxer writes a held last frame. */
function holdLast(src: string, dst: string, ticks: number) {
  let b = readFileSync(path.join(root, src));
  type Box = { type: string; at: number; len: number; kids?: Box[] };
  const HOLD = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts']);
  const parse = (s: number, e: number): Box[] => {
    const out: Box[] = [];
    for (let pos = s; pos + 8 <= e;) {
      const len = b.readUInt32BE(pos), type = b.toString('latin1', pos + 4, pos + 8);
      if (len < 8) break;
      out.push({ type, at: pos, len, kids: HOLD.has(type) ? parse(pos + 8, pos + len) : undefined });
      pos += len;
    }
    return out;
  };
  const top = parse(0, b.length), moov = top.find((x) => x.type === 'moov')!;
  if (moov.at < top.find((x) => x.type === 'mdat')!.at) throw new Error(`${src}: its index is before its media`);
  const kid = (x: Box, t: string) => x.kids!.find((k) => k.type === t)!;
  const trak = moov.kids!.filter((k) => k.type === 'trak').find((t) => { const h = kid(kid(t, 'mdia'), 'hdlr'); return b.toString('latin1', h.at + 16, h.at + 20) === 'vide'; })!;
  const mdia = kid(trak, 'mdia'), minf = kid(mdia, 'minf'), stbl = kid(minf, 'stbl'), stts = kid(stbl, 'stts'), mdhd = kid(mdia, 'mdhd'), tkhd = kid(trak, 'tkhd'), mvhd = kid(moov, 'mvhd');
  // (version 0 boxes: mdhd's and mvhd's timescale at +20 and duration at +24, tkhd's duration at +28)
  const entries: [number, number][] = [];
  for (let i = 0; i < b.readUInt32BE(stts.at + 12); i++) entries.push([b.readUInt32BE(stts.at + 16 + 8 * i), b.readUInt32BE(stts.at + 20 + 8 * i)]);
  const end = entries[entries.length - 1], extra = ticks - end[1];
  if (end[0] > 1) { end[0]--; entries.push([1, ticks]); } else end[1] = ticks;
  const box = Buffer.alloc(16 + 8 * entries.length);
  box.writeUInt32BE(box.length, 0); box.write('stts', 4, 'latin1'); box.writeUInt32BE(entries.length, 12);
  entries.forEach(([c, d], i) => { box.writeUInt32BE(c, 16 + 8 * i); box.writeUInt32BE(d, 20 + 8 * i); });
  const more = Math.round(extra * b.readUInt32BE(mvhd.at + 20) / b.readUInt32BE(mdhd.at + 20));
  b.writeUInt32BE(b.readUInt32BE(mdhd.at + 24) + extra, mdhd.at + 24);
  b.writeUInt32BE(b.readUInt32BE(tkhd.at + 28) + more, tkhd.at + 28);
  b.writeUInt32BE(Math.max(b.readUInt32BE(mvhd.at + 24), b.readUInt32BE(tkhd.at + 28)), mvhd.at + 24);
  const edts = trak.kids!.find((k) => k.type === 'edts');
  if (edts) { const elst = kid(edts, 'elst'), at = elst.at + 16 + 12 * (b.readUInt32BE(elst.at + 12) - 1); b.writeUInt32BE(b.readUInt32BE(at) + more, at); }
  for (const x of [moov, trak, mdia, minf, stbl]) b.writeUInt32BE(x.len + box.length - stts.len, x.at);
  b = Buffer.concat([b.subarray(0, stts.at), box, b.subarray(stts.at + stts.len)]);
  writeFileSync(path.join(root, dst), b);
}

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
  // a picture whose sound starts 0.8 s after its first frame (as an external clip can), one whose AAC sound starts
  // with it and beeps at 1.0 s, a silent track, a sound peaking over -1 dBTP, and a variable frame rate (6 fps for a
  // second, then 30)
  ff(['-f', 'lavfi', '-i', 'sine=f=1000:d=2.2:sample_rate=48000', '-c:a', 'pcm_s16le', 'tone.wav']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=3', '-itsoffset', '0.8', '-i', 'tone.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', 'delayed.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=3', '-f', 'lavfi', '-i', "aevalsrc='if(gte(t,1),0.5*sin(2*PI*1000*t),0)':s=48000:d=3", '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'beep.mp4']);
  ff(['-f', 'lavfi', '-i', 'color=c=0x606060:s=1080x1920:r=30:d=2', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-t', '2', '-movflags', '+faststart', 'silent.mp4']);
  ff(['-f', 'lavfi', '-i', 'color=c=0x606060:s=1080x1920:r=30:d=2', '-f', 'lavfi', '-i', "aevalsrc='0.95*sin(2*PI*440*t)|0.95*sin(2*PI*440*t)':s=48000:d=2", '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', 'loud.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=2', '-vf', "select='gte(n\\,30)+not(mod(n\\,5))'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'vfr.mp4']);
  // a steady 30 fps recording missing two frames (2.9667 s, then 3.0667 s: r_frame_rate 30, its average 179/6, within
  // 1%), and clean 29.97 and 25 fps ones
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30:d=12', '-vf', "select='not(between(n\\,90\\,91))'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'dropped.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30000/1001:d=4', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'ntsc.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=25:d=4', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'pal.mp4']);
  // 37 frames at 30 fps, which ffprobe says last 1.233333 s (rounded down, a whole frame short of 37 at 30)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=30', '-frames:v', '37', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'f37.mp4']);
  // anamorphic: 720x480 stored in 2:3 pixels, shown 480x480, with a white box 80x80 as shown (120x80 stored)
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=720x480:r=30:d=1', '-vf', 'drawbox=x=300:y=200:w=120:h=80:color=white:t=fill,setsar=2/3', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'ana.mp4']);
  // a white flash on the frame at 1.000 s and a click at 1.000 s, one frame dropped far from them (3.0 s), so the file
  // is read as a variable rate
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=320x180:r=30:d=4', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,1.004),0.8*sin(2*PI*2000*t),0)':s=48000:d=4",
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,30)',select='not(eq(n,90))'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'flash.mp4']);
  // a noisy 720x1280 30 fps picture, which CRF 18 alone encodes at well over 100 Mb/s
  ff(['-f', 'lavfi', '-i', 'color=c=0x808080:s=720x1280:r=30:d=2,noise=alls=60:allf=t', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '16', '-pix_fmt', 'yuv420p', 'noisy.mp4']);
  // a variable rate with a 120 fps burst (its first half second), then 12 fps footage: under 31 fps on average, its
  // frames 8.3 ms apart in the burst
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=3', '-f', 'lavfi', '-i', 'sine=f=440:d=3:sample_rate=48000', '-vf', "select='lt(n\\,60)+not(mod(n\\,10))'", '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'burst.mp4']);
  // a 1/90 s clock (timescale 90): ten frames two ticks apart (45 fps), then seven ticks apart; 30 fps is three ticks
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=90:d=1', '-vf', "settb=1/90,setpts='if(lt(N\\,11)\\,2*N\\,20+7*(N-10))'", '-fps_mode', 'passthrough', '-enc_time_base', '1:90',
    '-frames:v', '40', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '90', 'tick90.mp4']);
  // a sustained peak on a microsecond clock: 61 fps for two seconds, then 59 (60 on average, r_frame_rate 60); a steady
  // 60 fps on a millisecond clock (16 and 17 ms apart); and a steady 20 fps
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=5', '-vf', "settb=1/1000000,setpts='if(lt(N\\,122)\\,N*1000000/61\\,2000000+(N-122)*1000000/59)'", '-fps_mode', 'passthrough',
    '-enc_time_base', '1:1000000', '-frames:v', '240', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000000', '-movflags', '+faststart', 'r61-59.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=60:d=2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'ms60.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=20:d=2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'f20.mp4']);
  // a steady 61 fps and a steady 41 fps on a millisecond clock (four seconds, 360x640 H.264/AAC: every three gaps of
  // the 61 hold a 17 ms one, rounded up), and a 30 fps picture with one stray frame halfway between two of its frames
  for (const fps of [61, 41]) {
    ff(['-f', 'lavfi', '-i', `testsrc2=s=360x640:r=${fps}:d=4`, '-f', 'lavfi', '-i', 'sine=f=440:d=4:sample_rate=48000', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
      '-video_track_timescale', '1000', '-movflags', '+faststart', `ms${fps}.mp4`]);
  }
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=60:d=4', '-vf', "select='not(mod(n\\,2))+eq(n\\,61)'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'stray30.mp4']);
  // a steady 60.5 fps (121/2) and a steady 40.5 (81/2) on a millisecond clock, four seconds of H.264/AAC (codex's
  // seventh review): two seconds' worth of gaps forgive both, the whole file doesn't
  for (const [name, r] of [['ms60_5', '121/2'], ['ms40_5', '81/2']]) {
    ff(['-f', 'lavfi', '-i', `testsrc2=s=180x320:r=${r}:d=4`, '-f', 'lavfi', '-i', 'sine=f=440:d=4:sample_rate=48000', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
      '-video_track_timescale', '1000', '-movflags', '+faststart', `${name}.mp4`]);
  }
  // (codex's eighth review) a steady 61 fps for one second on a millisecond clock (61 frames, 60 gaps in 0.984 s); a
  // steady 60 on one at lengths whose gaps total no whole millisecond (59, 61, 88 and 119 gaps: 983.3 to 1983.3 ms),
  // its first frame at 0 and at 0.6 ms, so its two ends round different ways; and a steady 30 with one stray frame
  // there, a second long
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=61:d=1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'ms61_1s.mp4']);
  const ms60s: string[] = [];
  for (const off of [0, 600]) for (const n of [60, 62, 89, 120]) {
    ms60s.push(`ms60_${off}_${n}.mp4`);
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=60:d=3', '-vf', `settb=1/1000000,setpts='${off}+N*1000000/60'`, '-fps_mode', 'passthrough', '-enc_time_base', '1:1000000', '-frames:v', String(n),
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', ms60s[ms60s.length - 1]]);
  }
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=60:d=1', '-vf', "select='not(mod(n\\,2))+eq(n\\,31)'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '1000', '-movflags', '+faststart', 'stray30ms.mp4']);
  // (codex's eighth review) a variable rate whose last frame comes long after the rest: four seconds at 60 fps, its
  // frames 0-143 (grey) and 239 (white) kept, the last shown from 3.983 to 4.000 s, H.264 with B-frames, a tone at
  // 3.70-3.85 s. ffprobe gives its picture 2.417 s
  const lateTone = 'if(between(t,3.7,3.85),0.5*sin(2*PI*1000*t),0)';
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=60:d=4', '-f', 'lavfi', '-i', `aevalsrc='${lateTone}|${lateTone}':s=48000:d=4`,
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,239)',select='if(lt(n,144),1,eq(n,239))'", '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', 'late.mp4']);
  // a 1/75 s clock: ten frames two ticks apart (37.5 fps: exactly half a tick under 1/30 s), then seven apart
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=75:d=5', '-vf', "settb=1/75,setpts='if(lt(N\\,11)\\,2*N\\,20+7*(N-10))'", '-fps_mode', 'passthrough', '-enc_time_base', '1:75',
    '-frames:v', '50', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '75', 'tick75.mp4']);
  // a steady 30 fps picture with a white flash on its frame at 1.000 s and an AAC click at 1.000 s
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=180x320:r=30:d=4', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,1.004),0.8*sin(2*PI*2000*t),0)':s=48000:d=4",
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,30)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'flash30.mp4']);
  // a sound that opens on its loudest moment, a click at 2-18 ms, then a quiet tone at 1.0-3.7 s (codex's seventh
  // review: trimming the sound's first 1024 samples for the AAC priming erased the click); and a click at 1.000 s at
  // 0.99, which the AAC encode takes over -1 dBTP
  const beepAt = (t0: number, t1: number, a: number) => `if(between(t,${t0},${t1}),${a}*sin(2*PI*1000*t),0)`;
  const opening = `${beepAt(0.002, 0.018, 0.9)}+if(between(t,1,3.7),0.1*sin(2*PI*440*t),0)`;
  ff(['-f', 'lavfi', '-i', `aevalsrc='${opening}|${opening}':s=48000:d=4`, '-c:a', 'pcm_s16le', 'opening.wav']);
  ff(['-f', 'lavfi', '-i', `aevalsrc='${beepAt(1, 1.004, 0.99)}|${beepAt(1, 1.004, 0.99)}':s=48000:d=4`, '-c:a', 'pcm_s16le', 'loudclick.wav']);
  // bursts of white noise over a quiet tone: at -1.5 dBTP as a WAV, ffmpeg's AAC at 192 kb/s takes its true peak over
  // -1 dBTP (to -0.7 with ffmpeg 9.0), and a 6 s picture for it
  ff(['-f', 'lavfi', '-i', 'anoisesrc=d=6:c=white:r=48000:a=0.9:seed=7', '-f', 'lavfi', '-i', "aevalsrc='0.05*sin(2*PI*220*t)|0.05*sin(2*PI*330*t)':s=48000:d=6",
    '-filter_complex', "[0]volume='lt(mod(t\\,0.25)\\,0.03)':eval=frame,aformat=channel_layouts=stereo[s];[s][1]amix=inputs=2:normalize=0", '-c:a', 'pcm_f32le', 'bursts.wav']);
  ff(['-f', 'lavfi', '-i', 'color=c=0x505050:s=360x640:r=30:d=6', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'pic6.mp4']);
  // a project: words in two lines, placed 0.5 s later by the mix the video plays, made from these words; its mix a
  // steady tone; a dub's track and its translation; an older project's dub where it was kept before 0.24.0
  const v = path.join('videos', 'v');
  write(path.join(v, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: 'audio/mix.wav' }));
  const W = (w: string, start: number, end: number) => ({ w, start, end });
  write(path.join(v, 'data', 'words.json'), JSON.stringify({ lines: [
    { text: 'Hello there. This is a test of the snap.', words: [W('Hello', 0.5, 0.8), W('there.', 0.85, 1.2), W('This', 1.6, 1.8), W('is', 1.85, 1.95), W('a', 2.0, 2.05), W('test', 2.1, 2.4), W('of', 2.45, 2.55), W('the', 2.6, 2.7), W('snap.', 2.75, 3.2)] },
    { text: 'Another sentence here. And the last one ends now.', words: [W('Another', 4.0, 4.4), W('sentence', 4.45, 4.9), W('here.', 4.95, 5.3), W('And', 5.32, 5.45), W('the', 5.5, 5.6), W('last', 5.65, 5.9), W('one', 5.95, 6.1), W('ends', 6.15, 6.4), W('now.', 6.45, 6.9)] },
  ] }));
  mkdirSync(path.join(root, v, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=220:d=12:sample_rate=48000', '-f', 'lavfi', '-i', 'sine=f=660:d=12:sample_rate=48000', '-filter_complex', '[0][1]amix=inputs=2,aformat=channel_layouts=stereo', '-c:a', 'pcm_s16le', path.join(v, 'audio', 'mix.wav')]);
  // (the mix's record, as mix.py writes it: the words it read and the mix.wav it made, by their sha256)
  write(path.join(v, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/v/data/words.json': sha(path.join(v, 'data', 'words.json')) }, outputs: { 'mix.wav': sha(path.join(v, 'audio', 'mix.wav')) },
    resolved: { voice: [{ file: 'videos/v/audio/narration.wav', at: 0, end: 12 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 0.5 } } } }));
  mkdirSync(path.join(root, v, 'languages', 'es'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=330:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(v, 'languages', 'es', 'mix.wav')]);
  write(path.join(v, 'languages', 'es', 'narration.txt'), 'Hola. Esto es todo.\n');
  write(path.join(v, 'youtube', 'fr', 'narration.txt'), 'Bonjour.\n\nEncore.\n');
  ff(['-f', 'lavfi', '-i', 'sine=f=550:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(v, 'youtube', 'fr', 'mix.wav')]);
  // a quiet tone with loud clicks: its true peak stops the gain long before the target
  ff(['-f', 'lavfi', '-i', "aevalsrc=exprs='0.01*sin(2*PI*440*t)+0.5*lt(mod(t,1),0.003)*sin(2*PI*3000*t)':s=48000:d=6", '-ac', '2', '-c:a', 'pcm_s16le', 'spiky.wav']);
  // captions
  write('en.srt', '1\n00:00:00,200 --> 00:00:01,400\nThe quick brown fox\njumps over the dog.\n\n2\n00:00:01,500 --> 00:00:02,800\nA second {cue} here.\n');
  write('ar.srt', '1\n00:00:00,200 --> 00:00:02,800\nمرحبا بالعالم.\n');
  write('long.srt', '1\n00:00:00,200 --> 00:00:02,800\nPneumonoultramicroscopicsilicovolcanoconiosis is\n');
  // the copy of the script, and a stand-in dub.py that answers with fake-status.json (from the project folder)
  mkdirSync(path.join(kit, 'skills', 'shorts', 'scripts'), { recursive: true });
  mkdirSync(path.join(kit, 'skills', 'soundtrack', 'scripts'), { recursive: true });
  const KIT = path.join(kit, 'skills', 'shorts', 'scripts', 'shorts.ts');
  copyFileSync(SCRIPT, KIT);
  writeFileSync(path.join(kit, 'skills', 'soundtrack', 'scripts', 'dub.py'), [
    'import json, os, sys',
    "open(os.path.join(os.getcwd(), 'fake-args.txt'), 'w').write(' '.join(sys.argv[1:]))",
    "spec = json.load(open(os.path.join(os.getcwd(), 'fake-status.json'), encoding='utf-8'))",
    "sys.stderr.write(spec.get('err', ''))",
    "print(spec['out'])",
    "sys.exit(spec.get('exit', 0))", ''].join('\n'));
  // (what the stand-in prints: its answer on its output, and on its error output what dub.py --json says there)
  const status = (out: string, exit = 0, err = '') => write('fake-status.json', JSON.stringify({ out, exit, err }));
  const row = (state: string[], next = 'verify') => JSON.stringify({ ok: true, video: 'v', rows: [{ lang: 'es', state, next }] });

  // ----------------------------------------------------------------------------------------------------------
  // snap
  let r = run(['snap', '--video', 'v', '--from', '2.6', '--to', '5.0', '--json']);
  let j: any = json(r.out);
  // (video time is words.json + 0.5: "This" 2.10, "sentence" 4.95-5.40, "here." ends 5.80, "And" starts 5.82)
  expect('snap: --from inside a sentence moves back to its start, 0.15 s of air, on a frame (1.9333)', r.code === 0 && r4(j.from) === 1.9333, r.out);
  expect('snap: --to cutting a word moves out to its sentence\'s end, never into the next word (5.8, not 6.15)', r4(j.to) === 5.8 && j.frames === 116, r.out);
  expect('snap: the range is half-open, whole frames and a rational rate ([58, 174) at 30/1)', j.range?.first === 58 && j.range?.end === 174 && j.range?.fps === '30/1' && j.fps === '30/1' && /frames \[58, 174\) at 30\/1/.test(run(['snap', '--video', 'v', '--from', '2.6', '--to', '5.0']).out), r.out);
  expect('snap: reports the passage\'s text and what each edge cut', j.text === 'This is a test of the snap. Another sentence here.' && /starts inside a sentence; it starts at 2\.10/.test(j.edges?.from?.why ?? '') && /cuts the word "sentence"/.test(j.edges?.to?.why ?? ''), r.out);
  r = run(['snap', '--video', 'v', '--from', '1.2', '--to', '6.5', '--json']);
  j = json(r.out);
  // (the inward choice is the sentences wholly inside --from and --to: "Hello there." starts at 1.0 s, before 1.2, so
  // it starts at "This" (2.1 s, its air to 1.9333); it once took in "Hello there." too, 0.8333)
  expect('snap: a cut first word moves to its start; the inward choice is the whole sentences inside, from "This" (1.9333) to the last whole one (5.8)', r.code === 0 && r4(j.from) === 0.8333 && r4(j.to) === 7.7667 && r4(j.inward?.to) === 5.8 && r4(j.inward?.from) === 1.9333 && j.inward?.text === 'This is a test of the snap. Another sentence here.', r.out);
  r = run(['snap', '--video', 'v', '--from', '5.83', '--to', '7']);
  expect('snap: the air before a sentence stops at the word before it (5.80, not 5.67)', r.code === 0 && /proposed\s+5\.8 s to 7\.766666666666667 s/.test(r.out) && /\| And the last one ends/.test(r.out), r.out);
  r = run(['snap', '--video', 'v', '--lang', 'de', '--from', '1', '--to', '3']);
  expect('snap: --lang with no dub placed says what to do (exit 2)', r.code === 2 && /words-placed\.json doesn't exist/.test(r.out) && /leave --lang out/.test(r.out), r.out);
  // a dub's words, placed by dub.py in video time from languages/es/narration.txt: no shift of the mix's applies, and
  // the range stays as given (the short's: every version is cut on one picture)
  write(path.join(v, 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ lines: [{ words: [W('Hola.', 1.0, 1.5), W('Esto', 2.0, 2.3), W('es', 2.4, 2.6), W('todo.', 2.7, 3.2)] }] }));
  r = run(['snap', '--video', 'v', '--lang', 'es', '--from', '2.5', '--to', '3', '--json']);
  j = json(r.out);
  expect('snap: --lang keeps the range as given and reports the dubbed sentence each edge cuts', r.code === 0 && j.kept === true && r4(j.from) === 2.5 && j.to === 3 && j.range?.first === 75 && j.range?.end === 90
    && j.cuts?.length === 2 && j.cuts[0].edge === 'from' && j.cuts[0].sentence === 'Esto es todo.' && j.cuts[0].word === 'es' && j.cuts[1].word === 'todo.' && /dub\/es\/data\/words-placed\.json/.test(j.source)
    && /snap --video v --from 2 --to 3\.2/.test(j.notes?.join(' ') ?? ''), r.out);
  r = run(['snap', '--video', 'v', '--lang', 'es', '--from', '1.8', '--to', '3.5']);
  expect('snap: --lang with edges between the dub\'s sentences says neither cuts one', r.code === 0 && /neither edge cuts a sentence of the es dub/.test(r.out) && /Esto es todo\./.test(r.out), r.out);
  write(path.join(v, 'languages', 'es', 'narration.txt'), 'Hola. Esto es otra cosa.\n');
  r = run(['snap', '--video', 'v', '--lang', 'es', '--from', '2.5', '--to', '3']);
  expect('snap: --lang refuses a dub placed from another text than narration.txt, naming the free step (exit 2)', r.code === 2 && /placed from another text than videos\/v\/languages\/es\/narration\.txt/.test(r.out) && /dub\.py place --video v --lang es/.test(r.out), r.out);
  write(path.join(v, 'languages', 'es', 'narration.txt'), 'Hola. Esto es todo.\n');
  // the paragraphs dub.py records, against the translation's, each run of whitespace one space: "nowhere" isn't "now
  // here"; a line break or a double space is still the same text
  write(path.join(v, 'dub', 'it', 'data', 'words-placed.json'), JSON.stringify({ source: { kind: 'narration', dub: 'it', paragraphs: ['It is nowhere.'] }, lines: [{ words: [W('It', 1.0, 1.2), W('is', 1.3, 1.5), W('nowhere.', 1.6, 2.2)] }] }));
  write(path.join(v, 'languages', 'it', 'narration.txt'), 'It is now here.\n');
  r = run(['snap', '--video', 'v', '--lang', 'it', '--from', '1', '--to', '2']);
  expect('snap: --lang refuses a dub placed from "It is nowhere." when the text now says "It is now here." (exit 2)', r.code === 2 && /placed from another text than videos\/v\/languages\/it\/narration\.txt/.test(r.out), r.out);
  write(path.join(v, 'languages', 'it', 'narration.txt'), 'It  is\nnowhere.\n');
  r = run(['snap', '--video', 'v', '--lang', 'it', '--from', '1', '--to', '2']);
  expect('snap: --lang takes the same paragraph with other whitespace as the text it was placed from', r.code === 0 && /neither edge cuts|cuts the it dub's sentence/.test(r.out), r.out);
  // (an older dub.py recorded no paragraphs: its words against the text, spaces aside, so words split where the text
  // has no space, as Chinese is written, still match it)
  write(path.join(v, 'dub', 'zh', 'data', 'words-placed.json'), JSON.stringify({ lines: [{ words: [W('积雪', 1.0, 1.4), W('慢慢', 1.5, 1.9), W('融化了。', 2.0, 2.6)] }] }));
  write(path.join(v, 'languages', 'zh', 'narration.txt'), '积雪慢慢融化了。\n');
  r = run(['snap', '--video', 'v', '--lang', 'zh', '--from', '1', '--to', '3']);
  const legacyOk = r;
  write(path.join(v, 'languages', 'zh', 'narration.txt'), '积雪慢慢化了。\n');
  r = run(['snap', '--video', 'v', '--lang', 'zh', '--from', '1', '--to', '3']);
  expect('snap: an older dub (its words, no paragraphs recorded) matches its unspaced text, and is refused once the text changes', legacyOk.code === 0 && r.code === 2 && /placed from another text/.test(r.out), legacyOk.out + r.out);
  write('talk-words.json', JSON.stringify({ lines: [{ text: 'One two. Three four.', words: [W('One', 1, 1.3), W('two.', 1.4, 1.8), W('Three', 2.5, 2.8), W('four.', 2.9, 3.3)] }] }));
  r = run(['snap', '--words', 'talk-words.json', '--fps', '25', '--from', '1.5', '--to', '2.6', '--json']);
  j = json(r.out);
  expect('snap: --words in the media\'s own time at --fps 25 (frame boundaries of 0.04 s)', r.code === 0 && r4(j.from) === 0.84 && r4(j.to) === 3.68 && j.fps === '25/1' && j.range?.first === 21 && j.range?.end === 92, r.out);
  r = run(['snap', '--words', 'talk-words.json', '--fps', '29.97', '--from', '1.5', '--to', '2.6', '--json']);
  j = json(r.out);
  expect('snap: 29.97 is NTSC\'s 30000/1001, its frames whole numbers', r.code === 0 && j.fps === '30000/1001' && j.range?.fps === '30000/1001' && Number.isInteger(j.range?.first) && j.from === j.range.first * 1001 / 30000 && j.to === j.range.end * 1001 / 30000, r.out);
  // (codex's tenth review of 422f58d, 11: one tolerance for every edge, a microsecond. The first word at
  // 0.03333333-0.4 s, a few nanoseconds before frame 1 at 30 fps, --pre 0: frame 1 is on it, and no word before it is
  // looked for (it threw at words[-1]). "There." at 0.43333333 s, after "Hi." ends at 0.4 s: frame 13 is on it, and
  // frame 12, at 0.4 s, lies between them, so nothing is said to run into it (it said "Hi." did))
  write('first-words.json', JSON.stringify({ lines: [{ text: 'Hello.', words: [W('Hello.', 0.03333333, 0.4)] }] }));
  write('next-words.json', JSON.stringify({ lines: [{ text: 'Hi. There.', words: [W('Hi.', 0.1, 0.4), W('There.', 0.43333333, 0.8)] }] }));
  r = run(['snap', '--words', 'first-words.json', '--fps', '30', '--pre', '0', '--from', '0', '--to', '0.5', '--json']);
  j = json(r.out);
  const next11 = run(['snap', '--words', 'next-words.json', '--fps', '30', '--pre', '0', '--from', '0.5', '--to', '0.7', '--json']), n11 = json(next11.out);
  expect('snap: a first word a few nanoseconds before frame 1 (0.03333333 s at 30 fps, --pre 0) starts on frame 1, [1, 23), exit 0; a word so close after another\'s end starts on its frame (13), no clip said',
    r.code === 0 && j.range?.first === 1 && j.range?.end === 23 && r4(j.from) === 0.0333 && j.text === 'Hello.' && !(j.notes ?? []).length
    && next11.code === 0 && n11.range?.first === 13 && n11.text === 'There.' && !(n11.notes ?? []).some((x: string) => /runs into/.test(x)), r.out + next11.out);
  r = run(['snap', '--words', 'talk-words.json', '--media', 'picture.mp4', '--from', '6', '--to', '8']);
  expect('snap: a --from past the source\'s end is refused, no negative length (exit 2)', r.code === 2 && /past the source's end \(3\.000 s, picture\.mp4\)/.test(r.out) && !/-\d+ frames/.test(r.out), r.out);
  // a variable frame rate: the source's own frames, by their timestamps
  write('vfr-words.json', JSON.stringify({ lines: [{ text: 'Hello. Two three.', words: [W('Hello.', 0.45, 0.8), W('Two', 1.2, 1.35), W('three.', 1.4, 1.6)] }] }));
  r = run(['snap', '--words', 'vfr-words.json', '--media', 'vfr.mp4', '--from', '0.5', '--to', '1.5', '--json']);
  j = json(r.out);
  expect('snap: a variable frame rate says so and gives the edges as the source\'s own timestamps, with the constant rate cut makes', r.code === 0 && j.range?.variable === true && j.range?.timeBase === '1/15360'
    && j.range?.firstPts === 2560 && j.range?.endPts === 30208 && j.range?.constant === '30/1' && r4(j.from) === 0.1667 && r4(j.to) === 1.9667 && /the frame rate varies/.test(j.notes?.join(' ') ?? ''), r.out);
  write('plan-one.json', JSON.stringify({ shots: [{ at: 0, x: 0.5 }] }));
  r = run(['cut', 'vfr.mp4', '--from', String(j.from), '--to', String(j.to), '--plan', 'plan-one.json', '--size', '180x320', '--out', 'out/vfr.cut.mp4']);
  let pj = probe('out/vfr.cut.mp4');
  expect('cut: a variable rate is made a constant one, said, the whole range in frames (54 at 30/1)', r.code === 0 && /a constant 30\/1 fps/.test(r.out) && vs(pj)?.avg_frame_rate === '30/1' && +vs(pj)?.nb_frames === 54, r.out + JSON.stringify(vs(pj) ?? {}).slice(0, 300));
  // two frames missing from a steady 30 fps (its average 1% within its rate): the frames' own timestamps show it, so
  // an edge is a frame the source has (2.9667 s), never a 3.0000 s it doesn't
  const dv = vs(probe('dropped.mp4'));
  write('dropped-words.json', JSON.stringify({ lines: [{ text: 'Before. After the gap.', words: [W('Before.', 1.0, 1.6), W('After', 3.15, 3.5), W('the', 3.55, 3.7), W('gap.', 3.75, 4.2)] }] }));
  r = run(['snap', '--words', 'dropped-words.json', '--media', 'dropped.mp4', '--from', '3.2', '--to', '4.0', '--json']);
  j = json(r.out);
  expect('snap: a steady rate with two frames dropped is variable, the gap named, its edges the source\'s own frames', r.code === 0 && dv?.r_frame_rate === '30/1' && dv?.avg_frame_rate === '179/6'
    && j.range?.variable === true && j.range?.constant === '30/1' && r4(j.from) === 2.9667 && j.range?.firstPts === 45568 && j.range?.timeBase === '1/15360' && /after its frame at 2\.9667 s the next comes 0\.1000 s later, 3\.00 frames at 30\/1: a frame dropped there/.test(j.notes?.join(' ') ?? ''),
    `${JSON.stringify(dv ? { r: dv.r_frame_rate, avg: dv.avg_frame_rate } : {})}\n${r.out}`);
  r = run(['cut', 'dropped.mp4', '--from', '2.9667', '--to', '4', '--plan', 'plan-one.json', '--size', '180x320', '--out', 'out/dropped.cut.mp4']);
  pj = probe('out/dropped.cut.mp4');
  expect('cut: the dropped frames\' file is made a constant 30/1, the gap said', r.code === 0 && /varies .*a frame dropped there.*a constant 30\/1 fps/.test(r.out) && vs(pj)?.avg_frame_rate === '30/1', r.out);
  for (const [file, fps] of [['ntsc.mp4', '30000/1001'], ['pal.mp4', '25/1']]) {
    r = run(['snap', '--words', 'talk-words.json', '--media', file, '--from', '1.5', '--to', '2.6', '--json']);
    j = json(r.out);
    expect(`snap: a clean ${fps} file stays constant (whole frames, no variable range)`, r.code === 0 && j.range?.fps === fps && j.range?.variable === undefined && Number.isInteger(j.range?.first) && !/varies/.test(j.notes?.join(' ') ?? ''), r.out);
  }
  // a steady file ends after its last frame, counted: 37 frames at 30 fps, though ffprobe gives 1.233333 s
  write('f37-words.json', JSON.stringify({ lines: [{ text: 'One. Last word.', words: [W('One.', 0.2, 0.5), W('Last', 0.9, 1.1), W('word.', 1.17, 1.2315)] }] }));
  r = run(['snap', '--words', 'f37-words.json', '--media', 'f37.mp4', '--from', '1.0', '--to', '1.23', '--pre', '0', '--post', '0', '--json']);
  j = json(r.out);
  expect('snap: a 37-frame 30 fps file\'s last word keeps its last frame: [27, 37), to 1.2333 s, the end said', r.code === 0 && j.range?.first === 27 && j.range?.end === 37 && r4(j.to) === 1.2333 && j.text === 'Last word.'
    && /the end is the video's \(1\.23 s, from f37\.mp4\)/.test(j.notes?.join(' ') ?? ''), r.out);
  // (a video's final render, its end, likewise)
  write(path.join('videos', 'r', 'video.json'), JSON.stringify({ fps: 30, duration: 30 }));
  write(path.join('videos', 'r', 'data', 'words.json'), readFileSync(path.join(root, 'f37-words.json'), 'utf8'));
  mkdirSync(path.join(root, 'out', 'r'), { recursive: true });
  copyFileSync(path.join(root, 'f37.mp4'), path.join(root, 'out', 'r', 'r.mp4'));
  r = run(['snap', '--video', 'r', '--from', '1.0', '--to', '1.23', '--pre', '0', '--post', '0', '--json']);
  j = json(r.out);
  expect('snap: a video whose 37-frame render ends it keeps the last frame too: [27, 37)', r.code === 0 && j.range?.end === 37 && /out\/r\/r\.mp4/.test(j.notes?.join(' ') ?? ''), r.out);
  // (a video not yet rendered ends in the frames its render will have, round(length x fps): a 59,200-sample WAV at
  // 30 fps is 37 frames, though ffprobe gives 1.233333 s; a typed duration of 1.2333 s likewise (Codex's sixth review))
  const uv = path.join('videos', 'u');
  mkdirSync(path.join(root, uv, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=300:sample_rate=48000', '-af', 'atrim=end_sample=59200', '-c:a', 'pcm_s16le', path.join(uv, 'audio', 'voice.wav')]);
  write(path.join(uv, 'video.json'), JSON.stringify({ fps: 30, audio: 'audio/voice.wav' }));
  write(path.join(uv, 'data', 'words.json'), JSON.stringify({ audio: 'audio/voice.wav', lines: [{ text: 'One. Last.', words: [W('One.', 0.2, 0.5), W('Last.', 1.17, 1.2315)] }] }));
  const unrendered = ['snap', '--video', 'u', '--from', '1.15', '--to', '1.2333', '--pre', '0', '--post', '0', '--json'];
  r = run(unrendered);
  j = json(r.out);
  write(path.join(uv, 'video.json'), JSON.stringify({ fps: 30, duration: 1.2333, audio: 'audio/voice.wav' }));
  const typed = json(run(unrendered).out);
  expect('snap: a video not yet rendered keeps its last frame, as the render counts them (round(1.233333 x 30) = 37): [35, 37), from its WAV\'s length or a typed 1.2333 s',
    r.code === 0 && j.range?.first === 35 && j.range?.end === 37 && r4(j.to) === 1.2333 && j.text === 'Last.' && /the end is the video's \(1\.23 s/.test(j.notes?.join(' ') ?? '')
    && typed.range?.first === 35 && typed.range?.end === 37, r.out + JSON.stringify(typed));
  // the words where they are heard: in the file they were timed on (words.json's "audio", eleven.py's source.audio, or
  // its audioSha256) when the video plays it and no mix record places them, mapped through the segments that play it
  // (at + time - from, cut to the segment: a word no segment plays is left out)
  const wv = path.join('videos', 'w');
  write(path.join(wv, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: [{ file: 'audio/intro.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/song.wav', at: 2, from: 0.5, dur: 10 }] }));
  mkdirSync(path.join(root, wv, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=220:d=2:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(wv, 'audio', 'intro.wav')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=330:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(wv, 'audio', 'song.wav')]);
  write(path.join(wv, 'data', 'words.json'), JSON.stringify({ audio: 'song.wav', audioSha256: sha(path.join(wv, 'audio', 'song.wav')), lines: [{ text: 'One two. Three four.', words: [W('One', 3, 3.3), W('two.', 3.4, 3.8), W('Three', 4.5, 4.8), W('four.', 4.9, 5.3)] }] }));
  r = run(['snap', '--video', 'w', '--from', '4.6', '--to', '5.0', '--json']);
  j = json(r.out);
  expect('snap: video.json playing words.json\'s file from 2 s (0.5 s into it) puts its words there: "One" at 4.5 s, not 3', r.code === 0 && j.text === 'One two.' && r4(j.from) === 4.3333 && r4(j.to) === 5.6667
    && /where video\.json plays audio\/song\.wav: at 2 s from 0\.5 s for 10 s/.test(j.source ?? '') && !(j.notes ?? []).length, r.out);
  write(path.join(wv, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: [{ file: 'audio/song.wav', at: 0, from: 0, dur: 12 }] }));
  r = run(['snap', '--video', 'w', '--from', '3.5', '--to', '4.6', '--json']);
  expect('snap: words.json\'s file played from 0 at 0 needs no note', r.code === 0 && !(json(r.out).notes ?? []).length && json(r.out).text === 'One two. Three four.', r.out);
  // the file the words were timed on as eleven.py tts names it: source.audio, and its audioSha256 (no top-level audio)
  const ev = path.join('videos', 'e');
  mkdirSync(path.join(root, ev, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=300:d=3:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(ev, 'audio', 'voice.wav')]);
  const elevenWords = (src: object) => JSON.stringify({ lines: [{ text: 'One two. Three four.', words: [W('One', 0.3, 0.6), W('two.', 0.7, 1.0), W('Three', 1.5, 1.8), W('four.', 1.9, 2.3)] }], ...src });
  // (every file a fixture's video.json plays is written, and a sha256 the words or a record give for it is its own:
  // heard.ts tries a missing file in each part it could play, and refuses where they disagree)
  ff(['-f', 'lavfi', '-i', 'sine=f=440:d=3:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(ev, 'audio', 'narration.wav')]);
  write(path.join(ev, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: [{ file: 'audio/narration.wav', at: 2, from: 0, dur: 10 }] }));
  write(path.join(ev, 'data', 'words.json'), elevenWords({ audioSha256: sha(path.join(ev, 'audio', 'narration.wav')), source: { kind: 'narration', tool: 'audara-studio soundtrack/scripts/eleven.py', audio: 'audio/narration.wav', duration: 2.3 } }));
  r = run(['snap', '--video', 'e', '--from', '2.4', '--to', '2.8', '--json']);
  j = json(r.out);
  expect('snap: an eleven.py words.json (source.audio) played from 2 s is heard 2 s later: "One" at 2.3 s', r.code === 0 && j.text === 'One two.' && r4(j.from) === 2.1333 && r4(j.to) === 3.3667 && !(j.notes ?? []).length, r.out);
  // (a trimmed segment, found by the words' audioSha256 alone: voice.wav from 1 s, at 3 s, for 2 s; the words before 1 s
  // in it aren't heard)
  write(path.join(ev, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: [{ file: 'audio/voice.wav', at: 3, from: 1, dur: 2 }] }));
  write(path.join(ev, 'data', 'words.json'), elevenWords({ audioSha256: sha(path.join(ev, 'audio', 'voice.wav')), source: { kind: 'song', audio: 'audio/take-3.wav' } }));
  r = run(['snap', '--video', 'e', '--from', '3', '--to', '4.5', '--json']);
  j = json(r.out);
  const early = json(run(['snap', '--video', 'e', '--from', '0.5', '--to', '1.2', '--json']).out);
  expect('snap: a trimmed segment of the words\' file (found by its audioSha256) plays "Three four." at 3.5 s and leaves out the words before its "from"', r.code === 0 && j.text === 'Three four.' && j.words === 2 && r4(j.from) === 3.3333
    && early.text === '' && early.words === 0, r.out + JSON.stringify(early));
  // the words' clock: their times are where they are in the voice they were timed on; the mix's placement (its shift,
  // its voice block) is added only when the video plays that mix, its record was made from these words and the mix is
  // the one it made; then each segment that plays the mix puts them where it plays it
  const cv = path.join('videos', 'c'), cmix = path.join(cv, 'audio', 'mix.wav');
  write(path.join(cv, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hello there. Bye now.', words: [W('Hello', 0.2, 0.5), W('there.', 0.55, 0.9), W('Bye', 2.0, 2.3), W('now.', 2.35, 2.7)] }] }));
  mkdirSync(path.join(root, cv, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=250:d=20:sample_rate=48000', '-c:a', 'pcm_s16le', cmix]);
  ff(['-f', 'lavfi', '-i', 'sine=f=300:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(cv, 'audio', 'narration.wav')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=150:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(cv, 'audio', 'music.wav')]);
  const narrationSha = sha(path.join(cv, 'audio', 'narration.wav'));
  const receipt = (wordsSha: string, shift = 4, mixSha = sha(cmix)) => write(path.join(cv, 'audio', 'mix.wav.request.json'), JSON.stringify({ inputs: { 'videos/c/audio/narration.wav': narrationSha }, data: { 'videos/c/data/words.json': wordsSha },
    outputs: { 'mix.wav': mixSha, 'music-only.wav': 'ef'.repeat(32) }, resolved: { voice: [{ file: 'videos/c/audio/narration.wav', at: shift, end: shift + 12 }], timing_data: { 'words.json': { layer: 'voice', shift_s: shift } } } }));
  const clock = (audio: unknown, from: number, to: number) => { write(path.join(cv, 'video.json'), JSON.stringify({ fps: 30, duration: 20, audio })); return json(run(['snap', '--video', 'c', '--from', String(from), '--to', String(to), '--json']).out); };
  receipt(sha(path.join(cv, 'data', 'words.json')));
  j = clock('audio/narration.wav', 0, 1);
  expect('snap: a video that plays narration.wav itself (the words\' file) hears them at their own times; a +4 s record for a mix it doesn\'t play is left aside, said', j.text === 'Hello there.' && r4(j.from) === 0.0333
    && (j.notes ?? []).some((x: string) => /places the voice data\/words\.json was timed on \+4 s \(heard from 4 to 16 s\), but video\.json plays audio\/narration\.wav, not audio\/mix\.wav: the words are taken at their own times, as they are, on audio\/narration\.wav, the file they were timed on$/.test(x)), JSON.stringify(j));
  j = clock('audio/mix.wav', 4, 5);
  const viaSegment = clock([{ file: 'audio/mix.wav', at: 0, from: 0, dur: 20 }], 4, 5);
  expect('snap: a video that plays the mix made from these words hears them where the mix places them (+4 s), as audio or as a segment', j.text === 'Hello there.' && r4(j.from) === 4.0333 && /\+4\.000 s, where the video's mix plays them/.test(j.source ?? '')
    && !(j.notes ?? []).length && viaSegment.text === 'Hello there.' && r4(viaSegment.from) === 4.0333, JSON.stringify(j) + JSON.stringify(viaSegment));
  // (a fresh record placing the voice 2 s in, the mix played from 0 at 5 s for 6 s after a music segment: a word at 0.2
  // s in the voice is at 2.2 s in the mix and 7.2 s in the video)
  receipt(sha(path.join(cv, 'data', 'words.json')), 2);
  j = clock([{ file: 'audio/music.wav', at: 0, from: 0, dur: 5 }, { file: 'audio/mix.wav', from: 0, at: 5, dur: 6 }], 7, 8);
  expect('snap: the mix played as a segment at 5 s puts the voice\'s 0.2 s word, 2.2 s in the mix, at 7.2 s: a 7-8 s stretch finds it', j.text === 'Hello there.' && r4(j.from) === 7.0333 && r4(j.to) === 8.2667
    && /\+2\.000 s, where the video's mix plays them/.test(j.source ?? '') && /where video\.json plays audio\/mix\.wav: at 5 s from 0 s for 6 s/.test(j.source ?? '') && !(j.notes ?? []).length, JSON.stringify(j));
  j = clock([{ file: 'audio/mix.wav', from: 2.6, at: 5, dur: 6 }], 4.9, 7.2);
  expect('snap: a trimmed segment of the mix (from 2.6 s) leaves out the word before it and cuts the one it starts in', j.text === 'there. Bye now.' && j.words === 3 && r4(j.from) === 4.8333 && r4(j.to) === 7.4667, JSON.stringify(j));
  const twice = [{ file: 'audio/mix.wav', from: 2, at: 0, dur: 1.5 }, { file: 'audio/mix.wav', from: 2, at: 5, dur: 1.5 }];
  j = clock(twice, 0, 6);
  const second = clock(twice, 5, 6);
  expect('snap: a segment of the mix played twice puts its words in twice (0.2 s and 5.2 s), each found', j.text === 'Hello there. Hello there.' && j.words === 4 && second.text === 'Hello there.' && r4(second.from) === 5.0333, JSON.stringify(j) + JSON.stringify(second));
  receipt('00'.repeat(32));
  j = clock('audio/mix.wav', 0, 1);
  expect('snap: a mix made from other words (retimed since) doesn\'t move these: their own times, said', j.text === 'Hello there.' && r4(j.from) === 0.0333
    && (j.notes ?? []).some((x: string) => /but it was made from another data\/words\.json than this one .*: the words are taken at their own times, as they are/.test(x)), JSON.stringify(j));
  // (the mix replaced at the same path since its record: the record's placement isn't this file's)
  receipt(sha(path.join(cv, 'data', 'words.json')), 2);
  const fresh = clock('audio/mix.wav', 2, 3);
  ff(['-f', 'lavfi', '-i', 'sine=f=350:d=20:sample_rate=48000', '-c:a', 'pcm_s16le', cmix]);
  j = clock('audio/mix.wav', 0, 1);
  expect('snap: a mix.wav replaced since its record (another sha256 than its outputs say) isn\'t placed by it: their own times, said', r4(fresh.from) === 2.0333 && j.text === 'Hello there.' && r4(j.from) === 0.0333
    && (j.notes ?? []).some((x: string) => /audio\/mix\.wav isn't the file it made .*: the words are taken at their own times, as they are/.test(x)), JSON.stringify(fresh) + JSON.stringify(j));
  // each file video.json plays taken on its own, by soundtrack's heard.ts (Codex's fifth review's fixtures): a fresh
  // +2 s record, the mix's first two seconds, then the raw voice from its start at 2 s: the voice's 0.2 s word is at
  // 2.2 s, not hidden by the mix segment
  receipt(sha(path.join(cv, 'data', 'words.json')), 2);
  j = clock([{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/narration.wav', at: 2, from: 0, dur: 10 }], 2, 3);
  expect('snap: a mix segment hides nothing another segment plays: the raw voice at 2 s puts its 0.2 s word at 2.2 s ("Hello there." from 2.0333)',
    j.text === 'Hello there.' && r4(j.from) === 2.0333 && /audio\/narration\.wav: at 2 s from 0 s for 10 s/.test(j.source ?? ''), JSON.stringify(j));
  /** A video `name` whose mix (`secs` long) was made from its words, its record placing the voice 2 s in. */
  const mixed = (name: string, lines: object[], secs: number, video: object) => {
    const d = path.join('videos', name);
    mkdirSync(path.join(root, d, 'audio'), { recursive: true });
    ff(['-f', 'lavfi', '-i', 'sine=f=300:d=12:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(d, 'audio', 'narration.wav')]);
    write(path.join(d, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines }));
    ff(['-f', 'lavfi', '-i', `sine=f=250:d=${secs}:sample_rate=48000`, '-c:a', 'pcm_s16le', path.join(d, 'audio', 'mix.wav')]);
    write(path.join(d, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(path.join(d, 'data', 'words.json')) }, outputs: { 'mix.wav': sha(path.join(d, 'audio', 'mix.wav')) },
      resolved: { voice: [{ file: `videos/${name}/audio/narration.wav`, at: 2, end: 14 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 2 } } } }));
    write(path.join(d, 'video.json'), JSON.stringify({ fps: 30, ...video }));
  };
  // (one mix split at 2.5 s into two segments that carry on one another: "Hello." at 2.2-2.8 s in it is heard once,
  // and a stretch starting inside its second half keeps the whole word)
  mixed('split', [{ text: 'Hello.', words: [W('Hello.', 0.2, 0.8)] }], 12, { duration: 12, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/mix.wav', at: 2.5, from: 2.5, dur: 9.5 }] });
  j = json(run(['snap', '--video', 'split', '--from', '2', '--to', '3', '--json']).out);
  const half = json(run(['snap', '--video', 'split', '--from', '2.6', '--to', '3', '--json']).out);
  expect('snap: one mix split at 2.5 s into two segments hears "Hello." (2.2-2.8 s) once, and a stretch from inside its second half keeps it whole (from 2.0333, not 2.5)',
    j.text === 'Hello.' && j.words === 1 && r4(j.from) === 2.0333 && half.text === 'Hello.' && half.words === 1 && r4(half.from) === 2.0333, JSON.stringify(j) + JSON.stringify(half));
  // (a segment from 0.1 s for 0.2 s ends at 0.300 s, to the microsecond, as the render trims it: the word starting
  // there isn't in it)
  mkdirSync(path.join(root, 'videos', 'edge', 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=300:d=3:sample_rate=48000', '-c:a', 'pcm_s16le', path.join('videos', 'edge', 'audio', 'narration.wav')]);
  write(path.join('videos', 'edge', 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hi. Yes.', words: [W('Hi.', 0.3, 0.5), W('Yes.', 1.2, 1.5)] }] }));
  write(path.join('videos', 'edge', 'video.json'), JSON.stringify({ fps: 30, duration: 3, audio: [{ file: 'audio/narration.wav', at: 0.1, from: 0.1, dur: 0.2 }, { file: 'audio/narration.wav', at: 1, from: 1, dur: 1 }] }));
  r = run(['snap', '--video', 'edge', '--from', '0', '--to', '0.9', '--json']);
  j = json(r.out);
  expect('snap: a segment from 0.1 s for 0.2 s ends at 0.300 s: the word starting there isn\'t heard (no word in 0-0.9 s)', r.code === 0 && j.words === 0 && j.text === '', r.out);
  // (music/take.wav first, then audio/take.wav at 3 s, the words naming take.wav: with the second's sha256, it is
  // theirs; with none, neither is, said)
  const hv = path.join('videos', 'h');
  mkdirSync(path.join(root, hv, 'music'), { recursive: true });
  mkdirSync(path.join(root, hv, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=200:d=3:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(hv, 'music', 'take.wav')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=400:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(hv, 'audio', 'take.wav')]);
  const takeWords = (src: object) => write(path.join(hv, 'data', 'words.json'), JSON.stringify({ audio: 'take.wav', lines: [{ text: 'Hello. Bye.', words: [W('Hello.', 0.2, 0.6), W('Bye.', 1.0, 1.4)] }], ...src }));
  write(path.join(hv, 'video.json'), JSON.stringify({ fps: 30, duration: 8, audio: [{ file: 'music/take.wav', at: 0, from: 0, dur: 3 }, { file: 'audio/take.wav', at: 3, from: 0, dur: 5 }] }));
  takeWords({ audioSha256: sha(path.join(hv, 'audio', 'take.wav')) });
  j = json(run(['snap', '--video', 'h', '--from', '3', '--to', '3.8', '--json']).out);
  expect('snap: the file with the words\' sha256 is theirs, not an earlier one of the same name: "Hello." at 3.2 s, music/take.wav left aside, said',
    j.text === 'Hello.' && r4(j.from) === 3.0333 && (j.notes ?? []).some((x: string) => /^music\/take\.wav has the name data\/words\.json gives the file it was timed on .* but not its sha256/.test(x)), JSON.stringify(j));
  // (with none, the name tells nothing, and no record places them: where they are heard can't be told, so snap
  // refuses, as subtitles.ts does; it once took their own times, "Hello." at 0.2 s over music/take.wav)
  takeWords({});
  r = run(['snap', '--video', 'h', '--from', '0', '--to', '1', '--json']);
  expect('snap: two files played with the name the words give and nothing telling which: refused (exit 2), both named, a path or audioSha256 asked for, no passage',
    r.code === 2 && !json(r.out).range && /^shorts: where videos\/h\/data\/words\.json's words are heard can't be told, so no passage was snapped: the recording the words were timed on \(take\.wav\) isn't there and no sha256 says what it was: restore it, or give its audioSha256/m.test(r.out), r.out);
  // (no duration in video.json: the six-second mix played at 5 s ends the video at 11 s, where its last segment ends,
  // not at the mix's 6 s)
  mixed('late', [{ text: 'Hello there. Bye now.', words: [W('Hello', 0.2, 0.5), W('there.', 0.55, 0.9), W('Bye', 2.0, 2.3), W('now.', 2.35, 2.7)] }], 6,
    { audio: [{ file: 'audio/music.wav', at: 0, from: 0, dur: 5 }, { file: 'audio/mix.wav', at: 5, from: 0, dur: 6 }] });
  ff(['-f', 'lavfi', '-i', 'sine=f=150:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join('videos', 'late', 'audio', 'music.wav')]);
  r = run(['snap', '--video', 'late', '--from', '7', '--to', '8', '--json']);
  j = json(r.out);
  expect('snap: with no duration in video.json, the video ends where its last segment does (11 s, not the mix\'s 6 s): 7-8 s finds "Hello there." at 7.2 s',
    r.code === 0 && j.text === 'Hello there.' && r4(j.from) === 7.0333 && r4(j.to) === 8.2667, r.out);
  // (Codex's sixth review, by soundtrack's heard.ts, on its fixtures: a recording, audio/take.wav, whose words sound
  // at 0.2-0.8 s ("First.") and 3.2-3.8 s ("Second."), in mixes of it as mix.py records them: its inputs by their
  // path from the project with their sha256, the plan, each voice block's at, from and end, the music's)
  /** A video `name` playing `video` (video.json less its fps), its mix made from its words, `rec` the rest of the
   *  mix's record (given videos/<name>/audio, the path its files are recorded by, and take.wav's sha256). */
  const take6 = (name: string, video: object, rec: (a: string, takeSha: string, musicSha: string) => object) => {
    const d = path.join('videos', name), a = `videos/${name}/audio`;
    mkdirSync(path.join(root, d, 'audio'), { recursive: true });
    ff(['-f', 'lavfi', '-i', 'sine=f=320:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(d, 'audio', 'take.wav')]);
    ff(['-f', 'lavfi', '-i', 'sine=f=180:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(d, 'audio', 'music.wav')]);
    ff(['-f', 'lavfi', '-i', 'sine=f=260:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(d, 'audio', 'mix.wav')]);
    const takeSha = sha(path.join(d, 'audio', 'take.wav'));
    write(path.join(d, 'data', 'words.json'), JSON.stringify({ audio: 'take.wav', audioSha256: takeSha, lines: [{ text: 'First.', words: [W('First.', 0.2, 0.8)] }, { text: 'Second.', words: [W('Second.', 3.2, 3.8)] }] }));
    write(path.join(d, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(path.join(d, 'data', 'words.json')) },
      outputs: { 'mix.wav': sha(path.join(d, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) }, ...rec(a, takeSha, sha(path.join(d, 'audio', 'music.wav'))) }));
    write(path.join(d, 'video.json'), JSON.stringify({ fps: 30, ...video }));
  };
  const snap6 = (name: string, from: number, to: number) => run(['snap', '--video', name, '--from', String(from), '--to', String(to), '--json']);
  // (1) the recording used twice: a second at 0 from 0 and a second at 4 from 3 (mix.py's first match, voice[0], is
  // the record's layer): "Second." is heard where the mix's second block plays it, 4.2 s; the mix's 4-5 s played
  // alone at 0 s has it at 0.2 s
  const twice6 = (a: string, takeSha: string) => ({ inputs: { [`${a}/take.wav`]: takeSha },
    plan: { voice: [{ file: 'audio/take.wav', at: 0, dur: 1 }, { file: 'audio/take.wav', at: 4, from: 3, dur: 1 }] },
    resolved: { duration: 5, voice: [{ file: `${a}/take.wav`, at: 0, from: 0, end: 1, gain_db: 0 }, { file: `${a}/take.wav`, at: 4, from: 3, end: 5, gain_db: 0 }],
      music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0 } } } });
  take6('twice', { duration: 6, audio: 'audio/mix.wav' }, twice6);
  r = snap6('twice', 4, 5);
  j = json(r.out);
  const both6 = json(snap6('twice', 0, 6).out);
  expect('snap: one recording in two voice blocks of the mix: "Second." where the second block plays it (4.2 s, from 4.0333), both words over the whole, the two placements said',
    r.code === 0 && j.text === 'Second.' && j.words === 1 && r4(j.from) === 4.0333 && r4(j.to) === 5.1667 && both6.text === 'First. Second.' && both6.words === 2
    && /\(0\.000 and \+1\.000 s, where the video's mix plays them\)/.test(j.source ?? ''), r.out + JSON.stringify(both6));
  take6('twice-4-5', { duration: 2, audio: [{ file: 'audio/mix.wav', at: 0, from: 4, dur: 1 }] }, twice6);
  r = snap6('twice-4-5', 0, 1);
  j = json(r.out);
  expect('snap: the mix\'s 4-5 s (its second block of the recording) played alone at 0 s has "Second." at 0.2 s (from 0.0333)',
    r.code === 0 && j.text === 'Second.' && j.words === 1 && r4(j.from) === 0.0333 && r4(j.to) === 1.1667, r.out);
  // (2) the recording as music, trimmed: at 4 from 3 for 1 s. The lyric the trim cut ("First.", 1.2 s on the record's
  // +1 s) isn't heard; "Second." is, at 4.2 s
  take6('song', { duration: 6, audio: 'audio/mix.wav' }, (a, takeSha) => ({ inputs: { [`${a}/take.wav`]: takeSha }, plan: { music: { file: 'audio/take.wav', at: 4, from: 3, dur: 1 } },
    resolved: { duration: 5, voice: [], music: { file: `${a}/take.wav`, at: 4, from: 3, end: 5 }, timing_data: { 'words.json': { layer: 'music', shift_s: 1 } } } }));
  r = snap6('song', 1, 2);
  j = json(r.out);
  const kept6 = json(snap6('song', 4, 5).out);
  expect('snap: a song the mix trims has no word where the lyric it cut would be (none in 1-2 s), and "Second." at 4.2 s',
    r.code === 0 && j.words === 0 && j.text === '' && kept6.text === 'Second.' && kept6.words === 1 && r4(kept6.from) === 4.0333, r.out + JSON.stringify(kept6));
  // (3) a music-only mix (its record read data/words.json: layer null) for 2 s, then the recording itself at 3 s:
  // nothing in the mix at 0.2 s, "First." at 3.2 s, and a note saying the mix holds none of the words
  take6('music-only', { duration: 8, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/take.wav', at: 3 }] }, (a, _t, musicSha) => ({ inputs: { [`${a}/music.wav`]: musicSha },
    plan: { music: { file: 'audio/music.wav' } }, resolved: { duration: 5, voice: [], music: { file: `${a}/music.wav`, at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } }));
  r = snap6('music-only', 0, 1);
  j = json(r.out);
  const raw6 = json(snap6('music-only', 3, 4).out);
  expect('snap: a mix that never played the recording holds none of its words when the video plays the recording itself: none in 0-1 s, "First." at 3.2 s, said',
    r.code === 0 && j.words === 0 && j.text === '' && raw6.text === 'First.' && raw6.words === 1 && r4(raw6.from) === 3.0333 && r4(raw6.to) === 4.1667
    && (raw6.notes ?? []).some((x: string) => /^audio\/mix\.wav holds none of data\/words\.json's words[^\n]*audio\/take\.wav, itself/.test(x)), r.out + JSON.stringify(raw6));
  // (Codex's seventh review, by soundtrack's heard.ts, on its fixtures. 4: the recording placed at 10/30 s from 0 for
  // 10/30 s, then at 20/30 s from 10/30 s, both 16,000 samples later at 48 kHz, though the record's seconds round to
  // 0.333 and 0.334 s: "First." (0.2-0.8 s) across the seam is one word at 0.533 s, by the rows' samples, and by the
  // plan's times for a record from before them, its rows with "from" or without)
  const seam7 = (rows: object[]) => (a: string, takeSha: string) => ({ inputs: { [`${a}/take.wav`]: takeSha },
    plan: { voice: [{ file: 'audio/take.wav', at: 10 / 30, from: 0, dur: 10 / 30 }, { file: 'audio/take.wav', at: 20 / 30, from: 10 / 30, dur: 1 }], duration: 3 },
    resolved: { duration: 3, voice: rows.map((x) => ({ file: `${a}/take.wav`, gain_db: 0, ...x })), music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0.3333 } } } });
  take6('seam', { duration: 3, audio: 'audio/mix.wav' }, seam7([{ at: 0.333, from: 0, end: 0.667, at_samples: 16000, from_samples: 0, end_samples: 32000, sample_rate: 48000 },
    { at: 0.667, from: 0.333, end: 1.667, at_samples: 32000, from_samples: 16000, end_samples: 80000, sample_rate: 48000 }]));
  take6('seam-from', { duration: 3, audio: 'audio/mix.wav' }, seam7([{ at: 0.333, from: 0, end: 0.667 }, { at: 0.667, from: 0.333, end: 1.667 }]));
  take6('seam-old', { duration: 3, audio: 'audio/mix.wav' }, seam7([{ at: 0.333, end: 0.667 }, { at: 0.667, end: 1.667 }]));
  const seams = ['seam', 'seam-from', 'seam-old'].map((name) => ({ name, whole: json(snap6(name, 0, 3).out), past: json(snap6(name, 0.7, 1).out) }));
  expect('snap: one recording in two mix blocks that carry on one another (10/30 s from 0, then 20/30 s from 10/30 s) has "First." across the seam once, at 0.533 s (from 0.3667), one shift said, a stretch past the seam keeping it whole; by samples, or a record\'s plan from before them',
    seams.every(({ whole, past }) => whole.text === 'First.' && whole.words === 1 && r4(whole.from) === 0.3667 && /\(\+0\.333 s, where the video's mix plays them\)/.test(whole.source ?? '')
      && past.text === 'First.' && past.words === 1 && r4(past.from) === 0.3667), JSON.stringify(seams));
  // (5: a music-only audio/mix.wav at 0-2 s and other/mix.wav at 3-5 s, the words naming other/mix.wav and no
  // audioSha256, a fresh record naming no layer: the words are other/mix.wav's, so the mix holds none of them, said;
  // nothing at 0.2 s, in the mix's music, and "Hello." at 3.2 s)
  const om7 = path.join('videos', 'other-mix');
  mkdirSync(path.join(root, om7, 'audio'), { recursive: true });
  mkdirSync(path.join(root, om7, 'other'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=180:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(om7, 'audio', 'music.wav')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=190:d=5:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(om7, 'audio', 'mix.wav')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=330:d=2:sample_rate=48000', '-c:a', 'pcm_s16le', path.join(om7, 'other', 'mix.wav')]);
  write(path.join(om7, 'data', 'words.json'), JSON.stringify({ audio: 'other/mix.wav', lines: [{ text: 'Hello.', words: [W('Hello.', 0.2, 0.8)] }] }));
  write(path.join(om7, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/other-mix/data/words.json': sha(path.join(om7, 'data', 'words.json')) },
    inputs: { 'videos/other-mix/audio/music.wav': sha(path.join(om7, 'audio', 'music.wav')) }, plan: { music: { file: 'audio/music.wav' } },
    resolved: { duration: 5, voice: [], music: { file: 'videos/other-mix/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
    outputs: { 'mix.wav': sha(path.join(om7, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
  write(path.join(om7, 'video.json'), JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }));
  r = snap6('other-mix', 0, 1);
  j = json(r.out);
  const other7 = json(snap6('other-mix', 3, 4).out);
  expect('snap: words naming other/mix.wav are that file\'s, not the mix of the same name played first: none in 0-1 s (the mix\'s music), "Hello." at 3.2 s, the mix said to hold none',
    r.code === 0 && j.words === 0 && j.text === '' && other7.text === 'Hello.' && other7.words === 1 && r4(other7.from) === 3.0333
    && (other7.notes ?? []).some((x: string) => /^audio\/mix\.wav holds none of data\/words\.json's words/.test(x)), r.out + JSON.stringify(other7));
  // (6: before a render, the video ends where render.ts will end it, as subtitles.ts and youtube.ts check end it,
  // round(length x fps) frames: 4.015 s at 30 fps is 120 frames, ending at 4.000 s, so the word at 4.005 s is never
  // heard; 3.987 s is 120 frames too, so the one at 3.990 s is, to the last frame; the end said as counted)
  const ends7 = (name: string, duration: number, start: number) => {
    write(path.join('videos', name, 'video.json'), JSON.stringify({ fps: 30, duration, audio: null }));
    write(path.join('videos', name, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'End.', words: [W('End.', start, start + 0.3)] }] }));
  };
  ends7('frames-late', 4.015, 4.005);
  ends7('frames-early', 3.987, 3.99);
  const late7 = snap6('frames-late', 3.5, 4.3), past7 = snap6('frames-late', 4.005, 4.3), early7 = snap6('frames-early', 3.5, 4.3);
  j = json(early7.out);
  expect('snap: a video not yet rendered ends where its render will (4.015 s at 30 fps: 4.000 s): the word at 4.005 s isn\'t heard, --from 4.005 is past the end; the one at 3.990 s of a 3.987 s video is, to frame 120; the end said as counted',
    late7.code === 2 && /no timed words/.test(late7.out)
    && past7.code === 2 && /past the source's end \(4\.000 s, video\.json, 4\.015 s: 120 frames at 30 fps, as the render makes it\)/.test(past7.out)
    && early7.code === 0 && j.text === 'End.' && j.words === 1 && j.range?.end === 120 && j.to === 4
    && /the end is the video's \(4\.00 s, from video\.json, 3\.987 s: 120 frames at 30 fps, as the render makes it\)/.test(j.notes?.join(' ') ?? ''), late7.out + past7.out + early7.out);
  // (Codex's eighth review, by soundtrack's heard.ts, on its fixtures. 2: words naming audio/take.wav, the file there,
  // with no audioSha256, and a mix placing it at 0.5 s (as mix.py records it: take.wav's sha256 in its inputs, the
  // voice row in samples, no layer named): the sha256 the record kept for that path (the file's, unchanged) stands
  // for theirs, so "Hello." (0.2-0.8 s in take.wav) is at 0.7 s, with the mix alone and beside a raw segment of
  // take.wav from 1 s at 3 s. It once was at 0.2 s, and with the raw segment nowhere)
  const path8 = (name: string, audio: unknown) => {
    const d = path.join('videos', name), a = `videos/${name}/audio`;
    mkdirSync(path.join(root, d, 'audio'), { recursive: true });
    ff(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.2,0.8),0.3*sin(2*PI*330*t),0)':s=48000:d=2", '-c:a', 'pcm_s16le', path.join(d, 'audio', 'take.wav')]);
    ff(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.7,1.3),0.3*sin(2*PI*330*t),0)':s=48000:d=2.5", '-c:a', 'pcm_s16le', path.join(d, 'audio', 'mix.wav')]);
    write(path.join(d, 'data', 'words.json'), JSON.stringify({ audio: 'audio/take.wav', lines: [{ text: 'Hello.', words: [W('Hello.', 0.2, 0.8)] }] }));
    write(path.join(d, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(path.join(d, 'data', 'words.json')) },
      inputs: { [`${a}/take.wav`]: sha(path.join(d, 'audio', 'take.wav')) }, plan: { voice: [{ file: 'audio/take.wav', at: 0.5 }], duration: 2.5 },
      resolved: { duration: 2.5, voice: [{ file: `${a}/take.wav`, at: 0.5, from: 0, end: 2, gain_db: 0, at_samples: 24000, from_samples: 0, end_samples: 96000, sample_rate: 48000 }],
        music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
      outputs: { 'mix.wav': sha(path.join(d, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
    write(path.join(d, 'video.json'), JSON.stringify({ fps: 30, duration: 4, audio }));
  };
  path8('path-alone', 'audio/mix.wav');
  path8('path-raw', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/take.wav', at: 3, from: 1, dur: 0.5 }]);
  const alone8 = snap6('path-alone', 0.5, 1.2), raw8 = snap6('path-raw', 0.5, 1.2);
  const placed8 = (x: { code: number; out: string }) => { const y = json(x.out); return x.code === 0 && y.text === 'Hello.' && y.words === 1 && r4(y.from) === 0.5333 && /\(\+0\.500 s, where the video's mix plays them/.test(y.source ?? ''); };
  expect('snap: words naming audio/take.wav with no audioSha256 are where the mix placed that file (+0.5 s): "Hello." at 0.7 s (from 0.5333), the mix alone or beside a raw segment of it from 1 s',
    placed8(alone8) && placed8(raw8), alone8.out + raw8.out);
  // (Codex's ninth review, by soundtrack's heard.ts, on its fixtures. 2: the same words and mix, its record holding,
  // the take the words name renamed away (archived) or replaced by another recording since, the mix unchanged: the
  // input the record kept at that path is theirs, by the sha256 it recorded, so "Hello." stays where the mix plays it,
  // 0.7 s, with no note. The mix played from 0.9 s, the take renamed, holds the word's last 0.4 s: "Hello." at 0-0.4 s,
  // snapped 0-0.7667, its one note saying so (0.400 s of its 0.600 s heard). Each once took them at video time,
  // 0.2 s, and the mix from 0.9 s had no timed words)
  const take9 = (name: string) => path.join(root, 'videos', name, 'audio', 'take.wav');
  path8('path-renamed', 'audio/mix.wav');
  renameSync(take9('path-renamed'), take9('path-renamed').replace(/take\.wav$/, 'take-old.wav'));
  path8('path-replaced', 'audio/mix.wav');
  ff(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,1.2,1.8),0.3*sin(2*PI*440*t),0)':s=48000:d=2", '-c:a', 'pcm_s16le', take9('path-replaced')]);
  path8('path-from9', [{ file: 'audio/mix.wav', at: 0, from: 0.9, dur: 1.6 }]);
  renameSync(take9('path-from9'), take9('path-from9').replace(/take\.wav$/, 'take-old.wav'));
  const renamed9 = snap6('path-renamed', 0.5, 1.2), replaced9 = snap6('path-replaced', 0.5, 1.2), from9 = snap6('path-from9', 0, 1);
  const quiet9 = (x: { out: string }) => !(json(x.out).notes ?? []).length;
  expect('snap: with no audioSha256, the take the words name renamed away or replaced since, the mix unchanged: "Hello." where the mix placed it (+0.5 s, 0.7 s, from 0.5333), no note',
    placed8(renamed9) && quiet9(renamed9) && placed8(replaced9) && quiet9(replaced9), renamed9.out + replaced9.out);
  j = json(from9.out);
  expect('snap: the mix played from 0.9 s, the take renamed: the word\'s last 0.4 s is heard, "Hello." at 0-0.4 s (snapped 0-0.7667), +0.5 s said, one note: heard in part',
    from9.code === 0 && j.text === 'Hello.' && j.words === 1 && j.from === 0 && r4(j.to) === 0.7667
    && /\(\+0\.500 s, where the video's mix plays them\)[^\n]*audio\/mix\.wav: at 0 s from 0\.9 s for 1\.6 s/.test(j.source ?? '')
    && (j.notes ?? []).length === 1 && /^"Hello\." is heard in part, 0\.400 s of its 0\.600 s/.test(j.notes[0]), from9.out);
  // (3: a fresh music-only mix, its record naming no layer, silent until 2.5 s, played from 0 at 1 s for 1.5 s, then
  // other/mix.wav at 3 s; the words name a bare "mix.wav", "Hello." at 0.2 s, other/mix.wav's. Which file can't be
  // told and nothing places them: refused, both files named, a path or audioSha256 asked for. It once put "Hello." at
  // 1.2 s, in the mix's silence)
  const am8 = path.join('videos', 'am8');
  mkdirSync(path.join(root, am8, 'audio'), { recursive: true });
  mkdirSync(path.join(root, am8, 'other'), { recursive: true });
  ff(['-f', 'lavfi', '-i', "aevalsrc='if(gte(t,2.5),0.3*sin(2*PI*180*t),0)':s=48000:d=5", '-c:a', 'pcm_s16le', path.join(am8, 'audio', 'music.wav')]);
  ff(['-f', 'lavfi', '-i', "aevalsrc='if(gte(t,2.5),0.25*sin(2*PI*180*t),0)':s=48000:d=5", '-c:a', 'pcm_s16le', path.join(am8, 'audio', 'mix.wav')]);
  ff(['-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.2,0.8),0.3*sin(2*PI*330*t),0)':s=48000:d=2", '-c:a', 'pcm_s16le', path.join(am8, 'other', 'mix.wav')]);
  write(path.join(am8, 'data', 'words.json'), JSON.stringify({ audio: 'mix.wav', lines: [{ text: 'Hello.', words: [W('Hello.', 0.2, 0.8)] }] }));
  write(path.join(am8, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/am8/data/words.json': sha(path.join(am8, 'data', 'words.json')) },
    inputs: { 'videos/am8/audio/music.wav': sha(path.join(am8, 'audio', 'music.wav')) }, plan: { music: { file: 'audio/music.wav' } },
    resolved: { duration: 5, voice: [], music: { file: 'videos/am8/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
    outputs: { 'mix.wav': sha(path.join(am8, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
  write(path.join(am8, 'video.json'), JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1.5 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }));
  r = snap6('am8', 1, 2);
  expect('snap: words naming "mix.wav", a name two files played share, nothing telling which: refused (exit 2), both files named, a path or audioSha256 asked for; no "Hello." at 1.2 s',
    r.code === 2 && !json(r.out).range && !/1\.2\d*\s*s/.test(r.out)
    && /^shorts: where videos\/am8\/data\/words\.json's words are heard can't be told, so no passage was snapped: the recording the words were timed on \(mix\.wav\) isn't there and no sha256 says what it was: restore it, or give its audioSha256/m.test(r.out), r.out);
  // (4: no duration, one segment at 0 for 49/48 s at 24 fps: the engine's length is at + dur as given, 24.5 frames,
  // which the render rounds to 25, ending at 1.042 s; "Late." at 1.005 s is heard. Rounded to the microsecond first,
  // it was 24 frames, ending at 1.000 s, before it)
  const f48 = path.join('videos', 'frames48');
  mkdirSync(path.join(root, f48, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=300:sample_rate=48000', '-af', 'atrim=end_sample=49000', '-c:a', 'pcm_s16le', path.join(f48, 'audio', 'narration.wav')]);
  write(path.join(f48, 'video.json'), JSON.stringify({ fps: 24, audio: [{ file: 'audio/narration.wav', at: 0, from: 0, dur: 49 / 48 }] }));
  write(path.join(f48, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Late.', words: [W('Late.', 1.005, 1.02)] }] }));
  r = snap6('frames48', 0.9, 1.02);
  j = json(r.out);
  expect('snap: a segment at 0 for 49/48 s at 24 fps (no duration) is 25 frames, as the render makes it: "Late." at 1.005 s found, to frame 25',
    r.code === 0 && j.text === 'Late.' && j.words === 1 && j.range?.end === 25 && j.range?.fps === '24/1' && /25 frames at 24 fps, as the render makes it/.test(j.notes?.join(' ') ?? ''), r.out);
  // (Codex's eighth review, 11: no fps in video.json, a 1.5 s project: the engine takes 60, so 90 frames, as heard.ts
  // counts them; snap once asked for --fps. --fps stays an override, and an fps the engine refuses is refused)
  const nf = path.join('videos', 'nofps');
  mkdirSync(path.join(root, nf, 'audio'), { recursive: true });
  ff(['-f', 'lavfi', '-i', 'sine=f=300:sample_rate=48000', '-af', 'atrim=end_sample=72000', '-c:a', 'pcm_s16le', path.join(nf, 'audio', 'voice.wav')]);
  write(path.join(nf, 'video.json'), JSON.stringify({ audio: 'audio/voice.wav' }));
  write(path.join(nf, 'data', 'words.json'), JSON.stringify({ audio: 'audio/voice.wav', lines: [{ text: 'Hello. Last.', words: [W('Hello.', 0.2, 0.6), W('Last.', 1.2, 1.48)] }] }));
  r = snap6('nofps', 1.1, 1.5);
  j = json(r.out);
  const past11 = snap6('nofps', 1.5, 1.6);
  const at30 = json(run(['snap', '--video', 'nofps', '--fps', '30', '--from', '1.1', '--to', '1.5', '--json']).out);
  write(path.join(nf, 'video.json'), JSON.stringify({ fps: 'fast', audio: 'audio/voice.wav' }));
  const bad11 = snap6('nofps', 1.1, 1.5);
  expect('snap: no fps in video.json is 60, as the engine takes it: a 1.5 s video is 90 frames, "Last." to frame 90, --from 1.5 past its end; --fps 30 over it (45 frames); an fps the engine refuses, refused (exit 2)',
    r.code === 0 && j.fps === '60/1' && j.range?.fps === '60/1' && j.range?.end === 90 && j.text === 'Last.' && /90 frames at 60 fps, as the render makes it/.test(j.notes?.join(' ') ?? '')
    && past11.code === 2 && /past the source's end \(1\.500 s, [^\n]*90 frames at 60 fps/.test(past11.out)
    && at30.fps === '30/1' && at30.range?.end === 45 && at30.text === 'Last.'
    && bad11.code === 2 && /video\.json's "fps" \("fast"\) isn't a frame rate the engine takes[^\n]*pass --fps N/.test(bad11.out), r.out + past11.out + JSON.stringify(at30) + bad11.out);
  // (codex's tenth review of 422f58d, by soundtrack's heard.ts, on its fixtures. 1: one narration played in two
  // segments on one clock, their times evaluated before writing JSON, at 8/30 s from 0 for 32/30 s, then at 40/30 s
  // from 32/30 s for 1 s: the render's microseconds give offsets of 0.266667 and 0.266666 s. "Hello." (0.2-0.8 s) is
  // at 0.467 s, as the file played whole has it (snap found no timed words). At 1/30 s from 0 for 31/30 s, then at
  // 32/30 s from 31/30 s: a word across the seam (0.8-1.2 s) once, at 0.833 s (it was "Hello. Hello.")
  const split10 = (name: string, segs: number[][], w: [number, number]) => {
    const d = path.join('videos', name);
    write(path.join(d, 'video.json'), JSON.stringify({ fps: 30, duration: 3, audio: segs.map(([at, from, dur]) => ({ file: 'audio/narration.wav', at, from, dur })) }));
    write(path.join(d, 'audio', 'narration.wav'), 'a stand-in narration');
    write(path.join(d, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hello.', words: [W('Hello.', ...w)] }] }));
  };
  split10('split10-whole', [[8 / 30, 0, 64 / 30]], [0.2, 0.8]);
  split10('split10-thirds', [[8 / 30, 0, 32 / 30], [40 / 30, 32 / 30, 1]], [0.2, 0.8]);
  split10('split10-seam', [[1 / 30, 0, 31 / 30], [32 / 30, 31 / 30, 1]], [0.8, 1.2]);
  const whole10 = snap6('split10-whole', 0, 1), thirds10 = snap6('split10-thirds', 0, 1), seam10 = snap6('split10-seam', 0.5, 1.5);
  const once10 = (x: { code: number; out: string }, from: number, to: number) => { const y = json(x.out); return x.code === 0 && y.text === 'Hello.' && y.words === 1 && r4(y.from) === from && r4(y.to) === to; };
  expect('snap: one narration in two segments on one clock (8/30 s from 0, then 40/30 s from 32/30 s) hears "Hello." at 0.467 s, as played whole (0.3-1.4333); a word across such a seam once (0.6667-1.6), not twice',
    once10(whole10, 0.3, 1.4333) && once10(thirds10, 0.3, 1.4333) && once10(seam10, 0.6667, 1.6), whole10.out + thirds10.out + seam10.out);
  // (10: take A mixed at 0 s and take B at 1 s, as mix.py records them, the words naming audio/b.wav with no
  // audioSha256 ("Hello.", 0.2-0.8 s): 1.2 s. Raw B replaced since by a hard link to A, the mix unchanged: the input
  // the record kept at that path, B, is theirs before another name for the same file now, so still 1.2 s (it was 0.2 s,
  // A's, and 1-2 s held no word))
  const lk10 = path.join('videos', 'link10');
  write(path.join(lk10, 'video.json'), JSON.stringify({ fps: 30, duration: 4, audio: 'audio/mix.wav' }));
  write(path.join(lk10, 'data', 'words.json'), JSON.stringify({ audio: 'audio/b.wav', lines: [{ text: 'Hello.', words: [W('Hello.', 0.2, 0.8)] }] }));
  write(path.join(lk10, 'audio', 'a.wav'), 'a stand-in for take A');
  write(path.join(lk10, 'audio', 'b.wav'), 'a stand-in for take B');
  write(path.join(lk10, 'audio', 'mix.wav'), 'a stand-in for the mix of A and B');
  write(path.join(lk10, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/link10/data/words.json': sha(path.join(lk10, 'data', 'words.json')) },
    inputs: { 'videos/link10/audio/a.wav': sha(path.join(lk10, 'audio', 'a.wav')), 'videos/link10/audio/b.wav': sha(path.join(lk10, 'audio', 'b.wav')) },
    plan: { voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: 'audio/b.wav', at: 1 }], duration: 3 },
    resolved: { duration: 3, voice: [
      { file: 'videos/link10/audio/a.wav', at: 0, from: 0, end: 1, gain_db: 0, at_samples: 0, from_samples: 0, end_samples: 48000, sample_rate: 48000 },
      { file: 'videos/link10/audio/b.wav', at: 1, from: 0, end: 3, gain_db: 0, at_samples: 48000, from_samples: 0, end_samples: 144000, sample_rate: 48000 }],
      music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
    outputs: { 'mix.wav': sha(path.join(lk10, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
  const control10 = snap6('link10', 1, 2);
  rmSync(path.join(root, lk10, 'audio', 'b.wav'));
  linkSync(path.join(root, lk10, 'audio', 'a.wav'), path.join(root, lk10, 'audio', 'b.wav'));
  r = snap6('link10', 1, 2);
  j = json(r.out);
  const at1 = (x: { code: number; out: string }) => { const y = json(x.out); return x.code === 0 && y.text === 'Hello.' && y.words === 1 && r4(y.from) === 1.0333 && r4(y.to) === 2.1667 && /\(\+1\.000 s, where the video's mix plays them\)/.test(y.source ?? ''); };
  expect('snap: words naming take B, replaced since by a hard link to take A (the mix unchanged): "Hello." stays where the mix played B, 1.2 s (1.0333-2.1667, +1 s said), no note',
    at1(control10) && at1(r) && !(j.notes ?? []).length, control10.out + r.out);
  // (codex's eleventh review of df6fe8c, by soundtrack's heard.ts, on its fixture. 10: in 1/48000 s, the take placed
  // in the mix at 6003 (its row's at_samples), played raw at (at, from, dur) = (6400, 3200, 42005), then the mix at
  // (48405, 51208, 48000): 3200 samples later both ways, edge to edge, though each time rounded on its own puts the
  // offsets at 66,666 and 66,668 microseconds. "Hello." (0.8-1.2 s in the take, across the seam) is heard once (it was
  // "Hello. Hello."); the take placed a sample later (6004) is another placement, and its word is heard twice)
  const sampled11 = (name: string, mixAt: number) => {
    const S = 48000, d = path.join('videos', name);
    write(path.join(d, 'video.json'), JSON.stringify({ fps: 30, duration: 3, audio: [{ file: 'audio/take.wav', at: 6400 / S, from: 3200 / S, dur: 42005 / S }, { file: 'audio/mix.wav', at: 48405 / S, from: 51208 / S, dur: 1 }] }));
    write(path.join(d, 'data', 'words.json'), JSON.stringify({ audio: 'audio/take.wav', lines: [{ text: 'Hello.', words: [W('Hello.', 0.8, 1.2)] }] }));
    write(path.join(d, 'audio', 'take.wav'), 'a stand-in take');
    write(path.join(d, 'audio', 'mix.wav'), 'a stand-in mix of the take');
    write(path.join(d, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha(path.join(d, 'data', 'words.json')) },
      inputs: { [`videos/${name}/audio/take.wav`]: sha(path.join(d, 'audio', 'take.wav')) }, outputs: { 'mix.wav': sha(path.join(d, 'audio', 'mix.wav')) },
      resolved: { duration: 3, voice: [{ file: `videos/${name}/audio/take.wav`, at: mixAt / S, from: 0, end: (mixAt + 2 * S) / S, at_samples: mixAt, from_samples: 0, end_samples: mixAt + 2 * S, sample_rate: S }],
        music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } }));
    return snap6(name, 0.5, 1.5);
  };
  r = sampled11('samples11', 6003);
  j = json(r.out);
  const apart11 = json(sampled11('samples11-apart', 6004).out);
  expect('snap: a take played raw, then inside the mix that placed it to a sample (3200 samples later both ways, the offsets rounded 2 µs apart), hears "Hello." across the seam once, [21, 49); placed a sample later, twice',
    r.code === 0 && j.text === 'Hello.' && j.words === 1 && j.sentences === 1 && j.range?.first === 21 && j.range?.end === 49
    && apart11.text === 'Hello. Hello.' && apart11.words === 2, r.out + JSON.stringify(apart11));
  // (the rule is soundtrack's: a copy of this script with no soundtrack skill beside it says so for --video, and reads
  // --words without it)
  r = run(['snap', '--video', 'v', '--from', '2.6', '--to', '5.0'], KIT);
  const lone = run(['snap', '--words', 'talk-words.json', '--fps', '25', '--from', '1.5', '--to', '2.6', '--json'], KIT);
  expect('snap --video: without the soundtrack skill beside it, says that scripts/heard.ts isn\'t there and where it looked (exit 2); --words needs no heard.ts',
    r.code === 2 && /scripts\/heard\.ts, which isn't at .*skills\/soundtrack\/scripts\/heard\.ts/.test(r.out) && lone.code === 0 && r4(json(lone.out).from) === 0.84, r.out + lone.out);
  // a caption's cue that ends mid-sentence (words from `words`): its end isn't a sentence's
  write('cue-words.json', JSON.stringify({ lines: [
    { text: 'First. And a second one', words: [W('First.', 0.2, 0.6), W('And', 1.0, 1.2), W('a', 1.25, 1.3), W('second', 1.35, 1.6), W('one', 1.65, 1.9)] },
    { text: 'that ends here. Then a third.', words: [W('that', 2.2, 2.4), W('ends', 2.45, 2.7), W('here.', 2.75, 3.1), W('Then', 3.5, 3.7), W('a', 3.75, 3.8), W('third.', 3.85, 4.2)] },
  ] }));
  r = run(['snap', '--words', 'cue-words.json', '--fps', '25', '--from', '2.3', '--to', '3.0', '--json']);
  j = json(r.out);
  expect('snap: a cue\'s end inside a sentence isn\'t taken for the sentence\'s end', r.code === 0 && r4(j.from) === 0.84 && r4(j.to) === 3.48 && j.text === 'And a second one that ends here.' && j.sentences === 1, r.out);
  // lyrics with no sentence marks: a line's end is where a phrase ends
  write('lyric-words.json', JSON.stringify({ lines: [
    { text: 'la la la', words: [W('la', 1.0, 1.3), W('la', 1.4, 1.7), W('la', 1.8, 2.0)] },
    { text: 'sing it now', words: [W('sing', 2.5, 2.8), W('it', 2.85, 3.0), W('now', 3.05, 3.5)] },
    { text: 'and again', words: [W('and', 4.0, 4.4), W('again', 4.5, 5.0)] },
  ] }));
  r = run(['snap', '--words', 'lyric-words.json', '--fps', '25', '--from', '2.9', '--to', '3.2', '--json']);
  j = json(r.out);
  expect('snap: in lyrics without punctuation, a line is the unit', r.code === 0 && r4(j.from) === 2.32 && r4(j.to) === 3.88 && j.text === 'sing it now', r.out);
  r = run(['snap', '--words', 'talk-words.json', '--from', '1.5', '--to', '2.6']);
  expect('snap: --words without a frame rate asks for --fps or --media (exit 2)', r.code === 2 && /--fps N, or --media/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // words
  r = run(['words', 'en.srt', '--out', 'en.words.json']);
  const wj = existsSync(path.join(root, 'en.words.json')) ? JSON.parse(readFileSync(path.join(root, 'en.words.json'), 'utf8')) : {};
  const l0 = wj.lines?.[0]?.words ?? [];
  expect('words: a cue a line, its words spread over its time (first at its start, last at its end, in order)', r.code === 0 && wj.lines?.length === 2 && l0.length === 8
    && l0[0].start === 0.2 && l0[7].end === 1.4 && l0.every((w: any, i: number) => w.end > w.start && (!i || w.start >= l0[i - 1].end)) && wj.lines[0].text === 'The quick brown fox jumps over the dog.', r.out + JSON.stringify(wj).slice(0, 400));
  expect('words: marked as made from captions (source.kind "captions")', wj.source?.kind === 'captions' && wj.source?.file === 'en.srt', JSON.stringify(wj.source ?? {}));
  // an edge inside a cue rests on an estimated word time; one at a cue's end doesn't
  write('cues.srt', '1\n00:00:00,200 --> 00:00:02,000\nFirst one. Second one is here.\n\n2\n00:00:02,500 --> 00:00:03,000\nThird.\n');
  run(['words', 'cues.srt', '--out', 'cues.words.json']);
  r = run(['snap', '--words', 'cues.words.json', '--fps', '25', '--from', '1.3', '--to', '1.8', '--json']);
  j = json(r.out);
  expect('snap: an edge inside a caption\'s cue is said to be an estimate; one on a cue\'s end isn\'t', r.code === 0 && j.text === 'Second one is here.' && j.edges?.from?.estimate === true && j.edges?.to?.estimate === false
    && /the start is inside a caption cue/.test(j.notes?.join(' ') ?? '') && !/the end is inside/.test(j.notes?.join(' ') ?? ''), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // an output never replaces its input (cut, burn: the original stays as it was)
  const srcBytes = readFileSync(path.join(root, 'src.mp4')), picBytes = readFileSync(path.join(root, 'picture.mp4'));
  write('plan0.json', JSON.stringify({ shots: [{ at: 0, x: 0.5 }] }));
  for (const alias of ['src.mp4', './src.mp4', ...(process.platform === 'win32' ? ['SRC.MP4'] : [])]) {
    r = run(['cut', 'src.mp4', '--from', '0', '--to', '1', '--plan', 'plan0.json', '--out', alias]);
    expect(`cut: --out ${alias}, its own source, is refused and the source left as it was (exit 2)`, r.code === 2 && /an input/.test(r.out) && Buffer.compare(readFileSync(path.join(root, 'src.mp4')), srcBytes) === 0, r.out);
  }
  r = run(['burn', 'picture.mp4', '--out', 'picture.mp4']);
  expect('burn: --out naming the picture is refused and the picture left as it was (exit 2)', r.code === 2 && Buffer.compare(readFileSync(path.join(root, 'picture.mp4')), picBytes) === 0, r.out);
  r = run(['audio', '--media', 'picture.mp4', '--out', 'picture.mp4']);
  expect('audio: --out naming its source is refused (exit 2)', r.code === 2 && Buffer.compare(readFileSync(path.join(root, 'picture.mp4')), picBytes) === 0, r.out);
  // a hard link to the source is the source: refused too (words writes in place, so a link there would have emptied
  // the caption file it reads)
  write('hl.srt', '1\n00:00:00,200 --> 00:00:01,400\nLinked words.\n');
  const hlBytes = readFileSync(path.join(root, 'hl.srt'));
  let linked = true;
  try {
    linkSync(path.join(root, 'src.mp4'), path.join(root, 'src-link.mp4'));
    linkSync(path.join(root, 'picture.mp4'), path.join(root, 'picture-link.mp4'));
    linkSync(path.join(root, 'hl.srt'), path.join(root, 'hl-link.json'));
  } catch (e) { linked = false; console.log(`skip  hard links: this file system refuses them (${(e as Error).message})`); }
  if (linked) {
    r = run(['cut', 'src.mp4', '--from', '0', '--to', '1', '--plan', 'plan0.json', '--out', 'src-link.mp4']);
    expect('cut: --out a hard link to its source is refused, both names left as they were (exit 2)', r.code === 2 && /an input/.test(r.out)
      && Buffer.compare(readFileSync(path.join(root, 'src.mp4')), srcBytes) === 0 && Buffer.compare(readFileSync(path.join(root, 'src-link.mp4')), srcBytes) === 0, r.out);
    r = run(['burn', 'picture.mp4', '--out', 'picture-link.mp4']);
    expect('burn: --out a hard link to the picture is refused (exit 2)', r.code === 2 && /an input/.test(r.out) && Buffer.compare(readFileSync(path.join(root, 'picture-link.mp4')), picBytes) === 0, r.out);
    r = run(['words', 'hl.srt', '--out', 'hl-link.json']);
    expect('words: --out a hard link to the SRT is refused and the SRT left as it was (exit 2)', r.code === 2 && Buffer.compare(readFileSync(path.join(root, 'hl.srt')), hlBytes) === 0, r.out);
  }

  // shots
  r = run(['shots', 'src.mp4', '--from', '0.5', '--to', '3.5', '--out', 'shots']);
  const sj = existsSync(path.join(root, 'shots', 'shots.json')) ? JSON.parse(readFileSync(path.join(root, 'shots', 'shots.json'), 'utf8')) : [];
  expect('shots: finds the hard cut within two frames, in the stretch\'s own time (1.5 s)', r.code === 0 && sj.length === 2 && near(sj[0].end, 1.5, 2 / 30) && sj[0].start === 0 && near(sj[1].end, 3, 1 / 30), r.out + JSON.stringify(sj));
  expect('shots: writes a contact sheet', existsSync(path.join(root, 'shots', 'shots-1.png')) && vs(probe('shots/shots-1.png'))?.width > 1000, r.out);

  // ----------------------------------------------------------------------------------------------------------
  // cut: two windows and a fit
  write('plan.json', JSON.stringify({ shots: [{ at: 0, x: 0.25 }, { at: 0.8, x: 0.75 }, { at: 1.5, fit: true }] }));
  r = run(['cut', 'src.mp4', '--from', '0.5', '--to', '3.5', '--plan', 'plan.json', '--out', 'out/picture.mp4']);
  pj = probe('out/picture.mp4');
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
  // a sound that starts 0.8 s after the first frame stays there, to the sample
  r = run(['cut', 'delayed.mp4', '--from', '0.5', '--to', '2.5', '--plan', 'plan-one.json', '--size', '180x320', '--out', 'out/delayed.cut.mp4']);
  let x = pcm('out/delayed.cut.mp4');
  expect('cut: a sound that starts after the first frame keeps its place (0.3 s into a cut from 0.5 s), as long as the cut', r.code === 0 && near(onset(x), 0.3 * 48000, 96) && x.length === 96000, `${r.out}\nonset ${onset(x)}, ${x.length} samples`);
  // anamorphic footage placed as it is shown: a 720x480 frame of 2:3 pixels is 480x480, so a 480x480 cut takes all of
  // it, and its 80x80 box stays square, in square pixels
  const boxIn = (file: string, t: number) => {
    const s = vs(probe(file)), W2 = +s?.width, H2 = +s?.height, f = gray(file, t);
    let x0 = W2, x1 = -1, y0 = H2, y1 = -1;
    for (let y = 0; y < H2; y++) for (let x2 = 0; x2 < W2; x2++) if (f[y * W2 + x2] > 128) { x0 = Math.min(x0, x2); x1 = Math.max(x1, x2); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { w: x1 - x0 + 1, h: y1 - y0 + 1, x: x0, sar: String(s?.sample_aspect_ratio ?? '1:1'), size: `${W2}x${H2}` };
  };
  r = run(['cut', 'ana.mp4', '--from', '0', '--to', '0.5', '--plan', 'plan-one.json', '--size', '480x480', '--out', 'out/ana.cut.mp4']);
  let anaBox = boxIn('out/ana.cut.mp4', 0.1);
  expect('cut: anamorphic 2:3 pixels: the window is placed on the 480x480 picture as shown, its 80x80 box stays 80x80 (not 120x80), square pixels written, said', r.code === 0 && anaBox.size === '480x480' && near(anaBox.w, 80, 2) && near(anaBox.h, 80, 2) && near(anaBox.x, 200, 2)
    && /1:1|^$/.test(anaBox.sar) && /window from x 0 of 480/.test(r.out) && /pixels aren't square \(2\/3: stored 720x480, shown 480x480\)/.test(r.out), `${r.out}\n${JSON.stringify(anaBox)}`);
  r = run(['burn', 'ana.mp4', '--out', 'out/ana.burn.mp4']);
  anaBox = boxIn('out/ana.burn.mp4', 0.1);
  const ckAna = run(['check', 'ana.mp4']);
  expect('burn: anamorphic footage is written 480x480 in square pixels, its box square; check warns of the source\'s pixels', r.code === 0 && anaBox.size === '480x480' && near(anaBox.w, 80, 2) && near(anaBox.h, 80, 2) && /1:1|^$/.test(anaBox.sar)
    && /WARN\s+size 720x480 in pixels that aren't square \(2\/3\), shown 480x480 \(1:1\)/.test(ckAna.out), `${r.out}\n${JSON.stringify(anaBox)}\n${ckAna.out}`);
  // a variable rate (one frame dropped at 3.0 s, far from the passage): the cut starts on the frame nearest --from
  // (0.9667 s for 0.977) and its sound from that frame's time, so the flash at 1.000 s and its click stay together
  r = run(['cut', 'flash.mp4', '--from', '0.977', '--to', '2', '--plan', 'plan-one.json', '--size', '180x320', '--out', 'out/flash.cut.mp4']);
  const lumas = (() => { const p = ff(['-i', 'out/flash.cut.mp4', '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']); const b = new Uint8Array(p.stdout); return Array.from({ length: b.length / 256 }, (_, k) => b.subarray(k * 256, (k + 1) * 256).reduce((s2, q) => s2 + q, 0) / 256); })();
  const flashAt = lumas.findIndex((l) => l > 128) / 30, clickAt = onset(pcm('out/flash.cut.mp4')) / 48000;
  expect('cut: on a variable rate the flash at 1.000 s and its click stay within 2 ms (the cut from the frame at 0.9667 s, said)', r.code === 0 && flashAt > 0 && Math.abs(flashAt - clickAt) <= 0.002
    && /starts on its frame at 0\.9667 s \(the one nearest --from\), its sound from there/.test(r.out), `${r.out}\nflash at ${flashAt.toFixed(4)} s, click at ${clickAt.toFixed(4)} s`);

  // ----------------------------------------------------------------------------------------------------------
  // audio
  r = run(['audio', '--video', 'v', '--from', '2', '--to', '8', '--out', 'out/audio.en.wav']);
  expect('audio: --video without --lang is refused: the original voice is the passage\'s render (exit 2)', r.code === 2 && /audio --media out\/v\/shorts\/<name>\/picture\.mp4/.test(r.out), r.out);
  r = run(['audio', '--media', 'videos/v/audio/mix.wav', '--from', '2', '--to', '8', '--out', 'out/audio.en.wav']);
  let aj = probe('out/audio.en.wav');
  let lv = loud('out/audio.en.wav');
  expect('audio: a stretch at -14 LUFS (within 0.5 LU), true peak under -1.5 dBTP', r.code === 0 && near(lv.I, -14, 0.5) && lv.TP <= -1.5, r.out + JSON.stringify(lv));
  expect('audio: 48 kHz stereo 24-bit, the stretch\'s length to the sample', as(aj)?.sample_rate === '48000' && as(aj)?.channels === 2 && as(aj)?.codec_name === 'pcm_s24le' && +as(aj)?.duration_ts === 288000, JSON.stringify(as(aj) ?? {}).slice(0, 300));
  expect('audio: reports before and after', /measured\s+-?\d/.test(r.out) && /result\s+-1[34]\.\d LUFS/.test(r.out) && /videos\/v\/audio\/mix\.wav/.test(r.out), r.out);
  r = run(['audio', '--media', 'picture.mp4', '--out', 'out/audio.whole.wav']);
  expect('audio: --media alone takes the whole file (a passage\'s render, as it plays)', r.code === 0 && +as(probe('out/audio.whole.wav'))?.duration_ts === 144000 && /0\.000-3\.000 s/.test(r.out), r.out + JSON.stringify(as(probe('out/audio.whole.wav'))?.duration_ts));
  x = pcm('out/audio.whole.wav');
  const tail = 20 * Math.log10(rms(x, x.length - 12000, x.length) / rms(x, 48000, 96000));
  expect('audio: no fade unless asked (the last 0.25 s as loud as the middle), and says so', /no fades/.test(r.out) && Math.abs(tail) < 0.5, `${r.out}\nlast 0.25 s ${tail.toFixed(2)} dB against the middle`);
  r = run(['audio', '--media', 'spiky.wav', '--from', '0', '--to', '6', '--out', 'out/spiky.wav']);
  lv = loud('out/spiky.wav');
  expect('audio: a peaky file stops at the -1.5 dBTP ceiling (room for the encode), short of the target, and says why', r.code === 0 && /the true peak bounds it/.test(r.out) && /-1\.5 dBTP ceiling/.test(r.out) && lv.TP <= -1.5 + 0.05 && lv.TP > -2.0 && lv.I < -16, r.out + JSON.stringify(lv));
  // the picture's clock: a sound that starts late stays late, an AAC sound's first frame isn't dropped
  r = run(['audio', '--media', 'delayed.mp4', '--out', 'out/delayed.wav']);
  x = pcm('out/delayed.wav');
  expect('audio: a sound that starts 0.8 s after the picture\'s first frame starts at 0.8 s, as long as the picture to the sample', r.code === 0 && near(onset(x), 0.8 * 48000, 96) && x.length === 144000 && /starts 0\.\d+ s after the picture's first frame/.test(r.out), `${r.out}\nonset ${onset(x)}, ${x.length} samples`);
  r = run(['audio', '--media', 'delayed.mp4', '--from', '0.5', '--to', '2.5', '--out', 'out/delayed.part.wav']);
  x = pcm('out/delayed.part.wav');
  expect('audio: a stretch of it from 0.5 s hears the sound at 0.3 s', r.code === 0 && near(onset(x), 0.3 * 48000, 96) && x.length === 96000, `${r.out}\nonset ${onset(x)}, ${x.length} samples`);
  r = run(['audio', '--media', 'beep.mp4', '--out', 'out/beep.wav']);
  x = pcm('out/beep.wav');
  const beepWhole = onset(x), beepLen = x.length;
  r = run(['audio', '--media', 'beep.mp4', '--from', '0.5', '--to', '2.5', '--out', 'out/beep.part.wav']);
  x = pcm('out/beep.part.wav');
  expect('audio: an AAC sound keeps its first frame: a beep at 1.0 s is at 1.0 s (0.5 s in a stretch from 0.5), to the sample\'s length', r.code === 0 && near(beepWhole, 48000, 48) && beepLen === 144000 && near(onset(x), 24000, 48) && x.length === 96000, `${r.out}\nwhole: onset ${beepWhole}, ${beepLen} samples; stretch: onset ${onset(x)}, ${x.length}`);
  // a dub's track, only when dub.py status finds it current (a stand-in dub.py beside a copy of the script)
  status(row(['translation yes', 'blocks 1/1', 'voice test passed', 'heard yes', '10/100 credits']));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  const asked = existsSync(path.join(root, 'fake-args.txt')) ? readFileSync(path.join(root, 'fake-args.txt'), 'utf8') : '';
  expect('audio: --lang reads the dub\'s full track (languages/es/mix.wav) once dub.py status finds it current', r.code === 0 && /videos\/v\/languages\/es\/mix\.wav 1\.000-3\.000/.test(r.out) && /dub\.py status: .* is made from the es dub's placement as it is now/.test(r.out) && asked === 'status --video v --json', `${r.out}\nasked: ${asked}`);
  rmSync(path.join(root, 'out', 'audio.es-dub.wav'), { force: true });
  // (the track it finds is an input too: --out naming it, or video.json, is refused, the dub left as it was)
  const esMix = path.join(root, v, 'languages', 'es', 'mix.wav'), esBytes = readFileSync(esMix), vjBytes = readFileSync(path.join(root, v, 'video.json'));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '0', '--to', '1', '--out', 'videos/v/languages/es/mix.wav'], KIT);
  expect('audio: --out the dub\'s own track is refused and the 12 s track left as it was (exit 2)', r.code === 2 && /--out videos\/v\/languages\/es\/mix\.wav is videos\/v\/languages\/es\/mix\.wav, an input/.test(r.out) && Buffer.compare(readFileSync(esMix), esBytes) === 0, r.out);
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '0', '--to', '1', '--out', 'videos/v/video.json'], KIT);
  expect('audio: --out video.json, which it reads, is refused (exit 2)', r.code === 2 && /an input/.test(r.out) && Buffer.compare(readFileSync(path.join(root, v, 'video.json')), vjBytes) === 0, r.out);
  // (put back, should either have been replaced, so the tests after these see the project as it was)
  writeFileSync(esMix, esBytes);
  writeFileSync(path.join(root, v, 'video.json'), vjBytes);
  // anything short of a current row stops (exit 2), with the reason, the first free step when known, and the way to
  // cut a track the director approved as it is
  const asIs = (c: string, where = `languages/${c}`) => new RegExp(`A track the director has approved as it is is cut without this check: shorts\\.ts audio --media videos/v/${where}/mix\\.wav --from 1 --to 3 --out out/audio\\.${c}-dub\\.wav`);
  status(row(['translation yes', 'blocks 1/1', 'voice test passed', "not current: placed before the original's words changed (place again); mixed from an earlier placement (mix again)", 'heard yes'], 'placed before the original\'s words changed (place again)'));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a dub track older than its placement is refused, naming the first free step, nothing written (exit 2)', r.code === 2 && /isn't made from the es dub as it is now/.test(r.out) && /First free step: uv run \S*dub\.py place --video v --lang es, then uv run \S*dub\.py mix --video v --lang es/.test(r.out) && asIs('es').test(r.out) && !existsSync(path.join(root, 'out', 'audio.es-dub.wav')), r.out);
  status(row(['translation yes', 'not current: the narration made in this language doesn\'t say videos/v/languages/es/narration.txt any more (from paragraph 1): speak again (only what changed is made)'], 'speak'));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a dub whose narration is older than its text says speak is paid and needs the yes (exit 2)', r.code === 2 && /speak makes what changed \(paid, inside the approved job: the director's yes first\)/.test(r.out), r.out);
  // (the original's words.json edited and not mixed again: dub.py can't read the original, every placement stale)
  status(row(['translation yes', 'blocks 1/1', 'voice test passed', "not current: the reference can't be read", 'heard yes'], "the reference can't be read"), 0,
    'Dub job for v: approved 2026-12-01\nThe reference: the video\'s mix is older than videos/v/data/words.json: build it again (mix.py build --video v) before dubbing it\n');
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a dub whose original dub.py can\'t read is refused, saying what happened and that building the original\'s mix again changes the original (no "first free step"), nothing written (exit 2)', r.code === 2
    && /can't read the original it measures the dub against \(The reference: the video's mix is older than videos\/v\/data\/words\.json: build it again \(mix\.py build --video v\) before dubbing it\)/.test(r.out)
    && /The original's data\/words\.json changed after its mix \(audio\/mix\.wav\) was built\./.test(r.out)
    && /Building the original's mix again \(uv run \S*mix\.py build --video v\) changes the original video's sound: the director's call, not a step of the short's, and its render may need to follow/.test(r.out)
    && !/First free step/.test(r.out) && asIs('es').test(r.out) && !existsSync(path.join(root, 'out', 'audio.es-dub.wav')), r.out);
  // (the approved-track command every refusal gives carries every option given: the fades and the target too)
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--fade-in', '0.1', '--fade-out', '0.3', '--target', '-16', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a refusal\'s approved-track command keeps --fade-in, --fade-out and --target (exit 2)', r.code === 2
    && /cut without this check: shorts\.ts audio --media videos\/v\/languages\/es\/mix\.wav --from 1 --to 3 --fade-in 0\.1 --fade-out 0\.3 --target -16 --out out\/audio\.es-dub\.wav/.test(r.out), r.out);
  status('', 1, 'Traceback (most recent call last):\n  File "dub.py", line 1\nKeyError: \'rows\'\n');
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a dub.py that gives no answer stops it, naming its error, nothing written (exit 2)', r.code === 2 && /can't be checked against the es dub as it is now \(dub\.py status gave no answer \(exit 1\): KeyError: 'rows'\), so it isn't used/.test(r.out) && asIs('es').test(r.out) && !existsSync(path.join(root, 'out', 'audio.es-dub.wav')), r.out);
  status(JSON.stringify({ ok: true, video: 'v', rows: [{ lang: 'it', state: [], next: 'verify' }] }));
  r = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'out/audio.es-dub.wav'], KIT);
  expect('audio: a language dub.py\'s job doesn\'t hold stops it (exit 2)', r.code === 2 && /job \(videos\/v\/dub\/job\.json\) has no es/.test(r.out) && asIs('es').test(r.out), r.out);
  // a track the director approved as it is: named with --media, on the video's frames (1.9333 is frame 58: 51,200
  // samples to 3.0, not 51,202)
  r = run(['audio', '--media', 'videos/v/languages/es/mix.wav', '--from', '1.9333', '--to', '3', '--out', 'out/audio.es-asis.wav'], KIT);
  expect('audio: --media a dub\'s track cuts it without the check, on that video\'s frames', r.code === 0 && +as(probe('out/audio.es-asis.wav'))?.duration_ts === 51200 && Buffer.compare(readFileSync(esMix), esBytes) === 0, r.out + JSON.stringify(as(probe('out/audio.es-asis.wav'))?.duration_ts));
  // an older project's dub in youtube/fr/, read where it is
  status(JSON.stringify({ ok: true, video: 'v', rows: [{ lang: 'fr', state: ['translation yes', 'heard yes'], next: 'verify' }] }));
  r = run(['audio', '--video', 'v', '--lang', 'fr', '--from', '1', '--to', '3', '--out', 'out/audio.fr-dub.wav'], KIT);
  expect('audio: an older project\'s dub in youtube/fr/ is read where it is, said', r.code === 0 && /videos\/v\/youtube\/fr\/mix\.wav 1\.000-3\.000/.test(r.out) && /older place/.test(r.out), r.out);
  rmSync(path.join(root, 'out', 'audio.fr-dub.wav'), { force: true });
  // (the real dub.py, through uv: this project has no dub job, so the track can't be checked: it stops, saying so)
  r = run(['audio', '--video', 'v', '--lang', 'fr', '--from', '1', '--to', '3', '--out', 'out/audio.fr-dub.wav']);
  expect('audio: the real dub.py finds no job: the track isn\'t used, its reason said (exit 2)', r.code === 2 && /videos\/v\/youtube\/fr\/mix\.wav can't be checked against the fr dub as it is now \(dub\.py status: no approved job/.test(r.out) && asIs('fr', 'youtube/fr').test(r.out) && !existsSync(path.join(root, 'out', 'audio.fr-dub.wav')), r.out);
  r = run(['audio', '--video', 'v', '--lang', 'de', '--from', '1', '--to', '3', '--out', 'out/x.wav']);
  expect('audio: --lang with no dub says what to do (exit 2)', r.code === 2 && /languages\/de\/mix\.wav doesn't exist/.test(r.out) && /audio --media <picture\.mp4>/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // captions
  r = run(['captions', 'en.srt', '--out', 'en.ass', '--lang', 'en']);
  const en = existsSync(path.join(root, 'en.ass')) ? readFileSync(path.join(root, 'en.ass'), 'utf8') : '';
  expect('captions: ASS at the frame\'s size, scaled borders, 64 px bold, the outline inside the box at 120/300/672, left to right', r.code === 0 && /PlayResX: 1080\nPlayResY: 1920/.test(en) && /ScaledBorderAndShadow: yes/.test(en)
    && /Style: Default,[^,]+,64,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,5,0,2,125,305,677,1\n/.test(en), r.out + en);
  expect('captions: the SRT\'s line breaks kept as \\N, its braces kept as text', /,The quick brown fox\\Njumps over the dog\.\n/.test(en) && /A second \\\{cue\\\} here\./.test(en), en);
  expect('captions: reports the look and the longest line against the box, estimated and measured', /white with a 5 px dark outline; the block's bottom at y 1248, between x 120 and 780 \(660 px wide\), the outline included/.test(r.out)
    && /longest line: 20 characters, "A second \{cue\} here\."/.test(r.out) && /of the 650 px the words have/.test(r.out) && /measured \(libass/.test(r.out), r.out);
  r = run(['captions', 'ar.srt', '--out', 'ar.ass', '--lang', 'ar']);
  const ar = existsSync(path.join(root, 'ar.ass')) ? readFileSync(path.join(root, 'ar.ass'), 'utf8') : '';
  expect('captions: Arabic is right to left (Encoding -1 on its style)', r.code === 0 && /,677,-1\n/.test(ar) && /right to left/.test(r.out), r.out + ar);
  r = run(['captions', 'ar.srt', '--out', 'ar2.ass']);
  expect('captions: without --lang, the text\'s own script picks right to left', r.code === 0 && /,677,-1\n/.test(readFileSync(path.join(root, 'ar2.ass'), 'utf8')), r.out);
  r = run(['captions', 'en.srt', '--out', 'en-16x9.ass', '--size', '1920x1080']);
  const wide = existsSync(path.join(root, 'en-16x9.ass')) ? readFileSync(path.join(root, 'en-16x9.ass'), 'utf8') : '';
  expect('captions: a landscape frame: type 5% of the height, 10% sides, 7% bottom (the outline inside)', r.code === 0 && /PlayResX: 1920\nPlayResY: 1080/.test(wide) && /,54,&H00FFFFFF[^\n]*,1,4,0,2,196,196,80,1\n/.test(wide), wide);
  r = run(['captions', 'en.srt', '--out', 'en-1x1.ass', '--size', '1080x1080']);
  const sq = existsSync(path.join(root, 'en-1x1.ass')) ? readFileSync(path.join(root, 'en-1x1.ass'), 'utf8') : '';
  const r45 = run(['captions', 'en.srt', '--out', 'en-4x5.ass', '--size', '1080x1350']);
  const fx = existsSync(path.join(root, 'en-4x5.ass')) ? readFileSync(path.join(root, 'en-4x5.ass'), 'utf8') : '';
  expect('captions: a square or 4:5 frame takes the 9:16 margins as fractions (64 px type, 120/300 of 1080, 672/1920 of the height)', r.code === 0 && r45.code === 0
    && /,64,&H00FFFFFF[^\n]*,1,5,0,2,125,305,383,1\n/.test(sq) && /,64,&H00FFFFFF[^\n]*,1,5,0,2,125,305,478,1\n/.test(fx), sq + fx);
  r = run(['captions', 'en.srt', '--out', 'en-box.ass', '--box']);
  const bx = existsSync(path.join(root, 'en-box.ass')) ? readFileSync(path.join(root, 'en-box.ass'), 'utf8') : '';
  expect('captions --box: says the box, and its padding sits inside the box (margins 136/316/688)', r.code === 0 && /,&H60000000,&H80000000,-1,0,0,0,100,100,0,0,3,16,0,2,136,316,688,1\n/.test(bx)
    && /white on a dark box \(16 px around each line\)/.test(r.out) && !/no box/.test(r.out) && /the box included/.test(r.out), r.out + bx);
  r = run(['captions', 'long.srt', '--out', 'long.ass']);
  expect('captions: a spaced line drawn past the box blames the long word, not a missing space', /drawn past the box's sides/.test(r.out) && /a word wider than the box/.test(r.out) && !/no space/.test(r.out), r.out);

  // ----------------------------------------------------------------------------------------------------------
  // burn
  r = run(['burn', 'picture.mp4', '--ass', 'en.ass', '--out', 'out/v.en.mp4']);
  pj = probe('out/v.en.mp4');
  expect('burn: H.264 High yuv420p, AAC-LC 48 kHz stereo, the picture\'s size and length', r.code === 0 && vs(pj)?.codec_name === 'h264' && vs(pj)?.profile === 'High' && vs(pj)?.pix_fmt === 'yuv420p'
    && vs(pj)?.width === 1080 && as(pj)?.codec_name === 'aac' && as(pj)?.profile === 'LC' && as(pj)?.sample_rate === '48000' && as(pj)?.channels === 2 && near(+pj.format?.duration, 3, 0.05), r.out);
  // where the captions are: bright fill inside the box, nothing (fill or outline) below y 1248 or past x 120..780
  const shot = gray('out/v.en.mp4', 0.8);
  const census = (f: Uint8Array) => {
    let inBox = 0, below = 0, outside = 0;
    for (let y = 0; y < 1920; y++) for (let x = 0; x < 1080; x++) {
      const p = f[y * 1080 + x];
      const ink = p > 200, dark = p < 45;
      if (ink && x >= 120 && x <= 780 && y < 1248) inBox++;
      if ((ink || dark) && y > 1248) below++;
      if ((ink || dark) && (x < 119 || x > 781)) outside++;
    }
    return { inBox, below, outside };
  };
  let c = census(shot);
  expect('burn: the English caption is drawn inside the box, its outline too: none below y 1248 or past the sides', shot.length === 1080 * 1920 && c.inBox > 2000 && c.below === 0 && c.outside === 0, JSON.stringify(c));
  r = run(['burn', 'picture.mp4', '--ass', 'ar.ass', '--out', 'out/v.ar.mp4']);
  c = census(gray('out/v.ar.mp4', 1.0));
  expect('burn: the Arabic caption is drawn inside the box too', r.code === 0 && c.inBox > 1000 && c.below === 0 && c.outside === 0, r.out + JSON.stringify(c));
  r = run(['burn', 'picture.mp4', '--ass', 'en-box.ass', '--out', 'out/v.en.box.mp4']);
  c = census(gray('out/v.en.box.mp4', 0.8));
  expect('burn: --box\'s box stays inside x 120 to 780 and above y 1248', r.code === 0 && c.inBox > 2000 && c.below === 0 && c.outside === 0, r.out + JSON.stringify(c));
  r = run(['burn', 'picture60.mp4', '--ass', 'en.ass', '--size', '720x1280', '--fps', '30', '--out', 'out/v.en.x.mp4']);
  pj = probe('out/v.en.x.mp4');
  expect('burn: --size 720x1280 --fps 30 (X on the web)', r.code === 0 && vs(pj)?.width === 720 && vs(pj)?.height === 1280 && vs(pj)?.r_frame_rate === '30/1' && near(+vs(pj)?.duration, 2, 1 / 30 + 1e-3) && !as(pj), r.out + JSON.stringify(vs(pj) ?? {}).slice(0, 200));
  expect('burn: says when there is no sound', /no sound: the picture has none/.test(r.out), r.out);
  // a noisy picture: CRF 18 alone gave 128 Mb/s, over the 25 Mb/s X on the web takes; held near 20, measured, reported
  r = run(['burn', 'noisy.mp4', '--size', '720x1280', '--fps', '30', '--out', 'out/noisy.x.mp4']);
  pj = probe('out/noisy.x.mp4');
  const noisyMbps = +pj.format?.bit_rate / 1e6, saidMbps = +(/bitrate (\d+\.\d+) Mb\/s on average, the picture \d+\.\d+ Mb\/s \(held near 20/.exec(r.out)?.[1] ?? NaN);
  expect('burn: a noisy 720x1280 30 fps picture comes out under 25 Mb/s, its bitrate measured and reported', r.code === 0 && noisyMbps > 5 && noisyMbps < 25 && near(saidMbps, noisyMbps, 0.1), `${r.out}\n${noisyMbps} Mb/s`);
  // (--fps caps by the rate rule, the fastest stretch of frames, not the average: the burst's are made a constant 30,
  // the stretch named, the file written read by the same rule)
  r = run(['burn', 'burst.mp4', '--fps', '30', '--out', 'out/burst.x.mp4']);
  const gaps = (file: string) => {
    const p = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' });
    const ts = p.stdout.toString().split(/\r?\n/).map((l) => parseFloat(l)).filter(Number.isFinite).sort((a, b) => a - b);
    return { n: ts.length, closest: Math.min(...ts.slice(1).map((t, i) => t - ts[i])) };
  };
  const src = gaps('burst.mp4'), got = gaps('out/burst.x.mp4');
  expect('burn --fps 30: a variable rate\'s 120 fps burst is made a constant 30 (no two frames closer than 1/30 s), measured and reported', r.code === 0 && near(src.closest, 1 / 120, 1e-4) && got.closest >= 1 / 30 - 1e-4
    && /the picture's frames 0 to \d+ \(0\.000-0\.[45]\d\d s\) come at 120 fps, over --fps 30/.test(r.out) && /at most 30 fps \(its closest frames 33\.3 ms apart, within --fps 30\)/.test(r.out) && vs(probe('out/burst.x.mp4'))?.avg_frame_rate === '30/1', `${r.out}\nsource closest ${src.closest}, written closest ${got.closest} (${got.n} frames)`);
  // (check judges the rate by the fastest the file holds, as social.ts does: the burst is over 60, though it averages
  // under 31; the capped copy passes)
  r = run(['check', 'burst.mp4']);
  const rc = run(['check', 'out/burst.x.mp4']);
  expect('check: a 120 fps burst among 12 fps footage fails over 60 by its fastest frames, not passed on its average; burn --fps 30\'s copy passes',
    r.code === 1 && /FAIL  frame rate [\d.]+ fps, up to 1[12]\d(\.\d+)? fps: over 60/.test(r.out) && /ok    frame rate 30 fps$/m.test(rc.out), r.out + rc.out);
  // (on a 1/90 s clock, two ticks are 45 fps and three are 30: ten frames two ticks apart get 7 ticks ahead of 30 fps
  // with one set aside, past the 12.1 ms their ends' rounding allows, so the run is capped, and what is written is read
  // on its own clock)
  /** A picture's frames' timestamps, in ticks of its time base, in order. */
  const ptsOf = (file: string) => Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map(Number).sort((a, b) => a - b);
  const pts90 = ptsOf('tick90.mp4');
  r = run(['burn', 'tick90.mp4', '--fps', '30', '--out', 'out/tick90.x.mp4']);
  const t90 = gaps('out/tick90.x.mp4');
  expect('burn --fps 30: a 1/90 s clock\'s frames two ticks apart (45 fps) are capped to a constant 30, not passed as within a tick of 30',
    vs(probe('tick90.mp4'))?.time_base === '1/90' && pts90.slice(0, 12).join(' ') === '0 2 4 6 8 10 12 14 16 18 20 27'
    && r.code === 0 && t90.closest >= 1 / 30 - 1e-4 && /the picture's frames 0 to 10 \(0\.000-0\.222 s\) come at 45 fps, over --fps 30 \(on its 1\/90 s clock/.test(r.out)
    && /at most 30 fps \(its closest frames 33\.3 ms apart, within --fps 30\)/.test(r.out) && !/at most 45 fps/.test(r.out) && vs(probe('out/tick90.x.mp4'))?.avg_frame_rate === '30/1',
    `${r.out}\nsource pts ${pts90.slice(0, 12).join(' ')}; written closest ${t90.closest}`);
  // (the written file is read on its own clock, with none of the source's tick: an ffmpeg that leaves the fps filter
  // out, and the shift of the picture's times that goes with it (settb, setpts=PTS-<us>), writes the 45 fps run on a
  // 1/11520 s clock, and nothing is placed)
  const capDir = mkdtempSync(path.join(os.tmpdir(), 'audara-nofps-'));
  try {
    const strip = path.join(capDir, 'nofps.ts');
    writeFileSync(strip, `const a = process.argv.slice(2);\nconst i = a.indexOf('-vf');\nif (i >= 0) a[i + 1] = a[i + 1].split(',').filter((f) => !/^(fps=|settb=1.1000000$|setpts=PTS-[0-9]+$)/.test(f)).join(',');\n`
      + `const p = Bun.spawnSync([${JSON.stringify(FFMPEG)}, ...a], { stdio: ['inherit', 'inherit', 'inherit'] });\nprocess.exit(p.exitCode ?? 1);\n`);
    const fake = path.join(capDir, process.platform === 'win32' ? 'ffmpeg.cmd' : 'ffmpeg');
    if (process.platform === 'win32') writeFileSync(fake, `@echo off\r\nbun "${strip}" %*\r\n`);
    else writeFileSync(fake, `#!/bin/sh\nexec bun "${strip}" "$@"\n`, { mode: 0o755 });
    const p = Bun.spawnSync(['bun', SCRIPT, 'burn', 'tick90.mp4', '--fps', '30', '--out', 'out/tick90.nofps.mp4'], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, FFMPEG: fake, FFPROBE } });
    const out = p.stdout.toString() + p.stderr.toString();
    expect('burn --fps 30: a written file over the cap on its own clock (the fps filter left out) is refused, nothing placed (exit 1)',
      p.exitCode === 1 && /the encoded picture's frames 0 to 10 \(0\.000-0\.222 s\) come at 45 fps on its 1\/\d+ s clock, over --fps 30/.test(out)
      && !existsSync(path.join(root, 'out', 'tick90.nofps.mp4')) && !leftIn('out'), out);
  } finally { rmSync(capDir, { recursive: true, force: true }); }
  // (on a 1/75 s clock two ticks are 37.5 fps, each gap exactly half a tick under 1/30 s, which the burst rule once
  // let through as rounding, to be encoded again when the finer clock it is written on showed it over. By the rate
  // rule ten gaps of two ticks are 5 ticks ahead of 30 fps, 2.5 with one frame set aside (33 ms), past the 14.3 ms
  // their two ends' rounding allows on that clock: over the cap at once, made a constant 30)
  r = run(['burn', 'tick75.mp4', '--fps', '30', '--out', 'out/tick75.x.mp4']);
  const t75 = gaps('out/tick75.x.mp4');
  expect('burn --fps 30: a 1/75 s clock\'s ten two-tick gaps (37.5 fps) are over 30 by the rate rule, made a constant 30 at once, the stretch named',
    vs(probe('tick75.mp4'))?.time_base === '1/75' && ptsOf('tick75.mp4').slice(0, 12).join(' ') === '0 2 4 6 8 10 12 14 16 18 20 27'
    && r.code === 0 && t75.n > 0 && t75.closest >= 1 / 30 - 1e-4 && vs(probe('out/tick75.x.mp4'))?.avg_frame_rate === '30/1'
    && /the picture's frames 0 to 10 \(0\.000-0\.267 s\) come at 37\.5 fps, over --fps 30 \(on its 1\/75 s clock/.test(r.out) && !/encoded again/.test(r.out) && !/already within --fps/.test(r.out),
    `${r.out}\nwritten closest ${t75.closest} (${t75.n} frames)`);
  // (within the cap only by its own clock's rounding: on a 1/75 s clock, a variable rate three ticks apart, then two
  // and three by turns, 6.7 ms ahead of 30 fps at most, within the 14.3 ms its ends' rounding allows there; written on
  // a finer clock, where that allowance is about 1 ms, they are over (the stretch named comes a little over 30): encoded
  // again with the fps filter, not refused)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=75:d=1', '-vf', "settb=1/75,setpts='if(lte(N\\,3)\\,3*N\\,9+2.5*(N-3)-0.5*mod(N-3\\,2))'", '-fps_mode', 'passthrough', '-enc_time_base', '1:75',
    '-frames:v', '40', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '75', 'turns75.mp4']);
  r = run(['burn', 'turns75.mp4', '--fps', '30', '--out', 'out/turns75.x.mp4']);
  const tt75 = gaps('out/turns75.x.mp4');
  expect('burn --fps 30: a 1/75 s clock\'s frames within 30 fps only by its rounding (gaps of 3, 3, 3, then 2 and 3 ticks by turns) are encoded again as a constant 30 when the written file is over the cap, not refused',
    vs(probe('turns75.mp4'))?.time_base === '1/75' && ptsOf('turns75.mp4').slice(0, 8).join(' ') === '0 3 6 9 11 14 16 19'
    && r.code === 0 && tt75.n > 0 && tt75.closest >= 1 / 30 - 1e-4 && vs(probe('out/turns75.x.mp4'))?.avg_frame_rate === '30/1'
    && /within --fps 30 only by its own clock's rounding: written on a 1\/\d+ s clock its frames \d+ to \d+ \([\d.]+-[\d.]+ s\) came at 3\d(\.\d+)? fps, so it was encoded again, made a constant 30 fps/.test(r.out) && !/already within --fps/.test(r.out),
    `${r.out}\nwritten closest ${tt75.closest} (${tt75.n} frames)`);
  // (an ordinary MP4 by default, which every place takes by hand: B-frames and the edit lists ffmpeg writes, every
  // sample of the sound kept. --no-edit-lists, for the publishing APIs that refuse edit lists: no B-frames, no edit list
  // in any track, the whole file 1024 samples later behind the AAC priming, picture and sound together. Codex's seventh
  // review: leaving those samples out for the priming instead erased a click at 2-18 ms, its true peak -1.5 dBTP down
  // to -14.3)
  /** Where a file's white flash is shown and its click heard, on the file's clock (each frame decoded once, as stored:
   *  a file with no edit lists holds its first frame longer). */
  const flashClick = (file: string) => {
    if (!existsSync(path.join(root, file))) return { flashAt: NaN, clickAt: NaN };
    const p = ff(['-i', file, '-fps_mode', 'passthrough', '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
    const b = new Uint8Array(p.stdout);
    const k = Array.from({ length: b.length / 256 }, (_, i) => b.subarray(i * 256, (i + 1) * 256).reduce((s2, q) => s2 + q, 0) / 256).findIndex((l) => l > 128);
    const shown = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' }).stdout.toString()
      .split(/\r?\n/).filter((l) => /\d/.test(l)).map(Number);
    return { flashAt: k >= 0 ? shown[k] : NaN, clickAt: onset(pcm(file)) / 48000 };
  };
  const PRIMING = 1024 / 48000;
  const elsts = (file: string) => boxPaths(file).filter((b) => /\/elst$/.test(b)).length;
  r = run(['burn', 'flash30.mp4', '--out', 'out/flash30.burn.mp4']);
  pj = probe('out/flash30.burn.mp4');
  let fl = flashClick('out/flash30.burn.mp4');
  expect('burn: an ordinary MP4 by default (B-frames, the edit lists ffmpeg writes), each track and the file the picture\'s 4.000 s, every sample kept, and the flash at 1.000 s and its click within 2 ms',
    r.code === 0 && +vs(pj)?.has_b_frames > 0 && elsts('out/flash30.burn.mp4') >= 1 && near(+vs(pj)?.duration, 4, 1e-3) && near(+as(pj)?.duration, 4, 1e-3) && near(+pj.format?.duration, 4, 1e-3)
    && pcm('out/flash30.burn.mp4').length === 192000 && near(fl.flashAt, 1, 0.001) && Math.abs(fl.flashAt - fl.clickAt) <= 0.002 && !/no edit lists/.test(r.out),
    `${r.out}\nB-frames ${vs(pj)?.has_b_frames}, ${elsts('out/flash30.burn.mp4')} edit lists; flash at ${fl.flashAt}, click at ${fl.clickAt}; durations ${vs(pj)?.duration} ${as(pj)?.duration} ${pj.format?.duration}`);
  r = run(['burn', 'flash30.mp4', '--no-edit-lists', '--out', 'out/flash30.api.mp4']);
  const fbox = boxPaths('out/flash30.api.mp4');
  pj = probe('out/flash30.api.mp4');
  fl = flashClick('out/flash30.api.mp4');
  expect('burn --no-edit-lists: no edit list in either track (the publishing APIs that refuse them), no B-frames, the whole file 1024 samples later behind the AAC priming (each track and the file 4.021 s, every sample kept, said), and the flash and its click within 2 ms',
    r.code === 0 && fbox.filter((b) => b === 'moov/trak').length === 2 && !fbox.some((b) => /\/(edts|elst)$/.test(b)) && +vs(pj)?.has_b_frames === 0
    && near(+vs(pj)?.duration, 4 + PRIMING, 1e-3) && near(+as(pj)?.duration, 4 + PRIMING, 1e-3) && near(+pj.format?.duration, 4 + PRIMING, 1e-3) && pcm('out/flash30.api.mp4').length === 192000 + 1024
    && near(fl.flashAt, 1 + PRIMING, 0.001) && Math.abs(fl.flashAt - fl.clickAt) <= 0.002
    && /no edit lists, for the publishing APIs that refuse them .*every sample kept: 4\.021 s against the picture's 4\.000/.test(r.out),
    `${r.out}\nboxes: ${fbox.filter((b) => /trak|edts|elst/.test(b)).join(' ')}\nflash at ${fl.flashAt}, click at ${fl.clickAt}; durations ${vs(pj)?.duration} ${as(pj)?.duration} ${pj.format?.duration}`);
  // (codex's fixture: audio's master of a click at 2-18 ms and a tone at 1.0-3.7 s, burned with --audio: the click and
  // its true peak kept in both files, at 2 ms in the ordinary one and 21 ms later in the copy, where its picture is too)
  r = run(['audio', '--media', 'opening.wav', '--out', 'out/opening.wav']);
  const openTP = loud('out/opening.wav').TP;
  const ro = run(['burn', 'flash30.mp4', '--audio', 'out/opening.wav', '--out', 'out/opening.mp4']);
  const ra = run(['burn', 'flash30.mp4', '--audio', 'out/opening.wav', '--no-edit-lists', '--out', 'out/opening.api.mp4']);
  const xo = pcm('out/opening.mp4'), xa = pcm('out/opening.api.mp4');
  const tpo = loud('out/opening.mp4').TP, tpa = loud('out/opening.api.mp4').TP;
  expect('burn: a sound that opens on a click at 2-18 ms keeps it, at 2 ms by default and 1024 samples later with --no-edit-lists (no edit list), its true peak within a dB of the master\'s -1.5 dBTP and at or under -1 in both',
    r.code === 0 && near(openTP, -1.5, 0.05) && ro.code === 0 && ra.code === 0 && near(onset(xo), 96, 48) && near(onset(xa), 1024 + 96, 48)
    && rms(xo, 96, 864) > 0.1 && rms(xa, 1024 + 96, 1024 + 864) > 0.1 && tpo <= -1 && tpo >= openTP - 1 && tpa <= -1 && tpa >= openTP - 1 && elsts('out/opening.api.mp4') === 0
    && xo.length === 192000 && xa.length === 192000 + 1024,
    `${ro.out}\n${ra.out}\nmaster ${openTP} dBTP; default: onset ${onset(xo)}, ${tpo} dBTP, ${xo.length} samples; --no-edit-lists: onset ${onset(xa)}, ${tpa} dBTP, ${xa.length} samples, ${elsts('out/opening.api.mp4')} edit lists`);
  // (a click the AAC encode takes over -1 dBTP: the sound encoded again, quieter, stays in step with the picture in the
  // copy too, which is made without edit lists last: a sound encoded again beside a picture copied from a file with
  // none would be moved twice, the picture only)
  r = run(['burn', 'flash30.mp4', '--audio', 'loudclick.wav', '--no-edit-lists', '--out', 'out/loudclick.api.mp4']);
  fl = flashClick('out/loudclick.api.mp4');
  const lcTP = loud('out/loudclick.api.mp4').TP;
  expect('burn --no-edit-lists: a sound encoded again for its true peak stays in step with the picture, no edit list, at or under -1 dBTP',
    r.code === 0 && /the sound encoded again \(try 1 of 4\)/.test(r.out) && elsts('out/loudclick.api.mp4') === 0 && lcTP <= -1
    && near(fl.flashAt, 1 + PRIMING, 0.001) && Math.abs(fl.flashAt - fl.clickAt) <= 0.002, `${r.out}\nflash at ${fl.flashAt}, click at ${fl.clickAt}, ${lcTP} dBTP`);
  // (check: a copy with no edit lists is the stretch's length and the AAC priming's 21 ms, more than a frame at 60 fps)
  r = run(['burn', 'ms60.mp4', '--audio', 'out/opening.wav', '--no-edit-lists', '--out', 'out/ms60.api.mp4']);
  const c60 = run(['check', 'out/ms60.api.mp4', '--from', '0', '--to', '2']);
  expect('check: a 60 fps copy with no edit lists is the stretch\'s 2 s to a frame and the AAC priming\'s 21.3 ms, said, not failed',
    r.code === 0 && c60.code === 0 && /ok    length 2\.021 s \(120 frames\), the stretch's 2\.000 s to a frame and the AAC encoder's 21\.3 ms of priming/.test(c60.out), `${r.out}\n${c60.out}`);
  // (--fps only caps: a 20 fps picture stays 20, said, with a constant-rate conversion for raising it)
  r = run(['burn', 'f20.mp4', '--fps', '30', '--out', 'out/f20.x.mp4']);
  expect('burn --fps 30: a 20 fps picture stays 20, and burn says --fps only caps and how to raise a rate',
    r.code === 0 && vs(probe('out/f20.x.mp4'))?.avg_frame_rate === '20/1' && /--fps only caps: the picture stays 20 fps on average/.test(r.out) && /-vf fps=30/.test(r.out), r.out);
  // (check: a sustained 61 fps is over 60, the average and the stream's rate not put in its place; a steady 60 on a
  // millisecond clock isn't)
  r = run(['check', 'r61-59.mp4']);
  expect('check: 61 fps for two seconds, then 59, on a microsecond clock fails over 60 (exit 1), its peak said, its rate its frames\' average (a variable rate)',
    vs(probe('r61-59.mp4'))?.time_base === '1/1000000' && ptsOf('r61-59.mp4').slice(0, 2).join(' ') === '0 16393'
    && r.code === 1 && /FAIL  frame rate 60(\.\d+)? fps, up to 61(\.0\d)? fps: over 60/.test(r.out) && /WARN  frame rate 60(\.\d+)? fps on average, a variable rate/.test(r.out) && (r.out.match(/^FAIL/gm) ?? []).length === 1, r.out);
  r = run(['check', 'ms60.mp4']);
  const ms60 = ptsOf('ms60.mp4');
  expect('check: a steady 60 fps on a millisecond clock (16 and 17 ms apart) passes, X\'s 40 named',
    vs(probe('ms60.mp4'))?.time_base === '1/1000' && ms60.slice(0, 4).join(' ') === '0 17 33 50' && r.code === 0 && /ok    frame rate 60 fps \(X on the web takes 40 at most/.test(r.out), r.out);
  // (the rate rule: a steady 61 on a millisecond clock gets 66 ms ahead of 60 fps in four seconds, 50 with one frame set
  // aside, far past the 2 ms its two ends' rounding allows; its frames counted on its packets, not 4 s x the 60
  // ffprobe guesses. A steady 41 is within 60 and over X's 40; 30 fps with one stray frame is within 40, that frame
  // set aside)
  r = run(['check', 'ms61.mp4']);
  expect('check: a steady 61 fps on a millisecond clock (four seconds, 360x640) fails over 60, its 244 frames counted (exit 1)',
    vs(probe('ms61.mp4'))?.time_base === '1/1000' && ptsOf('ms61.mp4').slice(0, 4).join(' ') === '0 16 33 49' && r.code === 1
    && /FAIL  frame rate 61 fps: over 60/.test(r.out) && (r.out.match(/^FAIL/gm) ?? []).length === 1 && /ok    length 4\.000 s \(244 frames\)/.test(r.out), r.out);
  r = run(['check', 'ms41.mp4']);
  expect('check: a steady 41 fps on a millisecond clock passes (60 at most), and names X on the web\'s 40, its 164 frames counted',
    r.code === 0 && /ok    frame rate 41 fps \(X on the web takes 40 at most/.test(r.out) && /\(164 frames\)/.test(r.out), r.out);
  r = run(['check', 'stray30.mp4']);
  expect('check: 30 fps with one stray frame passes, not over X\'s 40 (one stray frame set aside), its 121 frames counted, its rate its average',
    r.code === 0 && /ok    frame rate 30\.\d+ fps$/m.test(r.out) && !/X on the web/.test(r.out) && /\(121 frames\)/.test(r.out), r.out);
  // (a steady 60.5 on a millisecond clock, which a two-second window once forgave (codex's seventh review): 17 ms
  // ahead of 60 fps with one frame set aside. A steady 40.5 likewise over X's 40)
  r = run(['check', 'ms60_5.mp4']);
  expect('check: a steady 60.5 fps on a millisecond clock (four seconds, 242 frames) fails over 60 (exit 1)',
    vs(probe('ms60_5.mp4'))?.time_base === '1/1000' && ptsOf('ms60_5.mp4').length === 242 && r.code === 1
    && /FAIL  frame rate [\d.]+ fps(, up to 60\.\d+ fps)?: over 60/.test(r.out) && (r.out.match(/^FAIL/gm) ?? []).length === 1, r.out);
  r = run(['check', 'ms40_5.mp4']);
  expect('check: a steady 40.5 fps on a millisecond clock (four seconds, 162 frames) passes (60 at most) and names X on the web\'s 40',
    ptsOf('ms40_5.mp4').length === 162 && r.code === 0 && /ok    frame rate [\d.]+ fps.*\(X on the web takes 40 at most/.test(r.out) && /\(162 frames\)/.test(r.out), r.out);
  // (codex's eighth review: a steady 61 for one second on a millisecond clock once passed 60 on a stray frame's
  // allowance; by the rate rule it is 8 ms ahead with one frame set aside. A steady 60 on one passes at any length and
  // first timestamp, its two ends' rounding allowed; a steady 30 with one stray frame passes 40, here and above)
  r = run(['check', 'ms61_1s.mp4']);
  const p61 = ptsOf('ms61_1s.mp4');
  expect('check: a steady 61 fps for one second on a millisecond clock (61 frames, 60 gaps in 0.984 s) fails over 60, 8 ms ahead with one frame set aside (exit 1)',
    vs(probe('ms61_1s.mp4'))?.time_base === '1/1000' && p61.length === 61 && p61[60] - p61[0] === 984 && r.code === 1
    && /FAIL  frame rate [\d.]+ fps(, up to 6\d(\.\d+)? fps)?: over 60/.test(r.out) && (r.out.match(/^FAIL/gm) ?? []).length === 1, r.out);
  const steady60 = ms60s.map((f) => ({ f, p: ptsOf(f), r: run(['check', f]) }));
  const odd = steady60.find((s) => s.f === 'ms60_600_62.mp4')!;
  expect('check: a steady 60 fps on a millisecond clock passes at 59, 61, 88 and 119 gaps (no whole millisecond in all), its first frame at 0 and at 0.6 ms (1 and 1017: its ends rounded different ways, 1016 ms for 1016.7)',
    steady60.every(({ r: c }) => c.code === 0 && /ok    frame rate 60 fps/.test(c.out)) && odd.p.length === 62 && odd.p[0] === 1 && odd.p[61] === 1017,
    steady60.filter(({ r: c }) => c.code !== 0 || !/ok    frame rate 60 fps/.test(c.out)).map(({ f, p, r: c }) => `${f} (${p[0]}..${p[p.length - 1]}):\n${c.out}`).join('\n') || `${odd.p[0]}..${odd.p[odd.p.length - 1]}`);
  r = run(['check', 'stray30ms.mp4']);
  expect('check: a steady 30 fps with one stray frame, one second on a millisecond clock, passes and isn\'t over X\'s 40 (its stray frame set aside)',
    ptsOf('stray30ms.mp4').length === 31 && r.code === 0 && /ok    frame rate [\d.]+ fps/.test(r.out) && !/X on the web/.test(r.out), r.out);
  // (codex's eighth review: a variable rate whose last frame comes 1.6 s after the rest, past the 2.417 s ffprobe gives
  // its picture. The picture's length is its frames', to that frame's end at 4.000 s: check takes it as the stretch,
  // burn keeps the frame and the tone under it in both files (the copy with no edit lists 21 ms later), and cut over
  // [0, 4) does too)
  const lp = probe('late.mp4');
  /** A file's frames as shown: each one's time, how long it shows, and its mean luma. */
  const shown = (file: string) => {
    if (!existsSync(path.join(root, file))) return [];
    const t = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time,duration_time', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' }).stdout.toString()
      .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(',').map(Number));
    const b = new Uint8Array(ff(['-i', file, '-fps_mode', 'passthrough', '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']).stdout);
    return t.map(([at, dur], i) => ({ at, dur, luma: b.subarray(i * 256, (i + 1) * 256).reduce((s, q) => s + q, 0) / 256 }));
  };
  /** The white frame last, shown from `at` to `at` + 1/60 s, after `n` - 1 grey ones; the tone at `at` - 0.283 s (3.70
   *  s on the source's clock) and nothing just before it. */
  const lateKept = (file: string, n: number, at: number) => {
    const f = shown(file), x = pcm(file), last = f[f.length - 1], s = (t: number) => Math.round((t - 3.983333 + at) * 48000);
    const ok = f.length === n && near(last.at, at, 0.001) && near(last.at + last.dur, at + 1 / 60, 0.001) && last.luma > 200 && f.slice(0, -1).every((q) => q.luma < 100)
      && rms(x, s(3.72), s(3.83)) > 0.1 && rms(x, s(3.0), s(3.6)) < 0.01;
    return { ok, why: `${f.length} frames, last at ${last?.at} for ${last?.dur} (luma ${last?.luma}); tone rms ${rms(x, s(3.72), s(3.83))}, before it ${rms(x, s(3.0), s(3.6))}, ${x.length} samples` };
  };
  r = run(['check', 'late.mp4', '--from', '0', '--to', '4']);
  const src8 = lateKept('late.mp4', 145, 3.983333);
  expect('check --from 0 --to 4: a variable rate whose last frame shows from 3.983 to 4.000 s is 4.000 s (145 frames), the stretch, not the 2.417 s ffprobe gives its picture (exit 0)',
    src8.ok && near(+vs(lp)?.duration, 2.416667, 1e-3) && +vs(lp)?.has_b_frames > 0 && r.code === 0 && /ok    length 4\.000 s \(145 frames\), the stretch's 4\.000 s to a frame/.test(r.out), `${r.out}\n${src8.why}`);
  r = run(['burn', 'late.mp4', '--out', 'out/late.mp4']);
  let k8 = lateKept('out/late.mp4', 145, 3.983333);
  expect('burn: a variable rate\'s last frame, 1.6 s after the rest, is kept, the picture 4.000 s, and the tone under it (every sample: 192,000)',
    r.code === 0 && k8.ok && pcm('out/late.mp4').length === 192000 && /, 4\.000 s, H\.264/.test(r.out) && !/the sound is [\d.]+ s longer than the picture/.test(r.out), `${r.out}\n${k8.why}`);
  r = run(['burn', 'late.mp4', '--no-edit-lists', '--out', 'out/late.api.mp4']);
  k8 = lateKept('out/late.api.mp4', 145, 3.983333 + PRIMING);
  expect('burn --no-edit-lists: the same last frame and tone kept, the whole file 21 ms later: 4.021 s, no edit list',
    r.code === 0 && k8.ok && elsts('out/late.api.mp4') === 0 && pcm('out/late.api.mp4').length === 192000 + 1024 && /, 4\.021 s, H\.264/.test(r.out) && /4\.021 s against the picture's 4\.000/.test(r.out),
    `${r.out}\n${k8.why}`);
  write('late-plan.json', JSON.stringify({ shots: [{ at: 0, x: 0.5 }] }));
  r = run(['cut', 'late.mp4', '--from', '0', '--to', '4', '--plan', 'late-plan.json', '--size', '180x320', '--out', 'out/late.cut.mp4']);
  k8 = lateKept('out/late.cut.mp4', 240, 3.983333);
  expect('cut over [0, 4): a variable rate whose last frame comes 1.6 s after the rest is cut to 4.000 s, 240 frames at a constant 60, that frame last and the tone kept, its average its 145 frames over 4 s (36.25 fps, not the 60 ffprobe counts over 2.417 s)',
    r.code === 0 && k8.ok && /-> out\/late\.cut\.mp4: 180x320, 4\.000 s, 240 frames/.test(r.out) && !/past the media's end/.test(r.out) && /varies \(36\.25 fps on average;/.test(r.out), `${r.out}\n${k8.why}`);
  // (codex's ninth review) a steady picture whose last frame is held: 60 frames at 30 fps, no B-frames, on a 1/15360
  // clock, the last (white) one's sample made to last 15,872 ticks instead of 512 in the MP4's index (its stts), so it
  // shows from 1.967 to 3 s; three seconds of sound, a tone at 2.1-2.8 s. snap --media ends it at 3 s, cut repeats the
  // held frame through its end (90 frames), burn of that keeps the tone, burn of the file itself too, and check reads
  // its last frame where it starts
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=30:d=2', '-f', 'lavfi', '-i', `aevalsrc='${beepAt(2.1, 2.8, 0.5)}|${beepAt(2.1, 2.8, 0.5)}':s=48000:d=3`,
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,59)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-c:a', 'aac', 'held0.mp4']);
  holdLast('held0.mp4', 'held.mp4', 15872);
  const hp = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', 'held.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/).pop();
  const heldFixture = vs(probe('held.mp4'))?.time_base === '1/15360' && +vs(probe('held.mp4'))?.has_b_frames === 0 && hp === '30208,15872';
  /** The held frame repeated: `n` frames, the first `grey` grey and the rest white, the last ending at `end`; the tone
   *  at `tone` s on the file's clock and nothing in the second before it. (A file with no picture or sound: none.) */
  const heldKept = (file: string, n: number, grey: number, end: number, tone: number) => {
    const tryOr = <T,>(f: () => T, none: T) => { try { return f(); } catch { return none; } };
    const f = tryOr(() => shown(file), []), x = tryOr(() => pcm(file), new Float32Array(0)), last = f[f.length - 1], s = (t: number) => Math.round(t * 48000);
    const ok = f.length === n && f.slice(0, grey).every((q) => q.luma < 100) && f.slice(grey).every((q) => q.luma > 200) && !!last && near(last.at + last.dur, end, 0.002)
      && x.length === Math.round(end * 48000) && rms(x, s(tone + 0.05), s(tone + 0.65)) > 0.1 && (tone < 1 || rms(x, s(tone - 1), s(tone - 0.05)) < 0.01);
    return { ok, why: `${f.length} frames (${f.filter((q) => q.luma > 200).length} white), the last at ${last?.at} for ${last?.dur}; ${x.length} samples, tone rms ${rms(x, s(tone + 0.05), s(tone + 0.65))}` };
  };
  write('held-words.json', JSON.stringify({ lines: [{ words: [W('Hold', 0.4, 0.8), W('on.', 0.85, 1.2)] }, { words: [W('Tone.', 2.1, 2.8)] }] }));
  r = run(['snap', '--words', 'held-words.json', '--media', 'held.mp4', '--from', '2', '--to', '3', '--json']);
  j = json(r.out);
  expect('snap --media: a steady picture whose last frame shows from 1.967 to 3 s ends at 3 s, so --from 2 --to 3 takes the word there ([58, 90) at 30/1), not past the end',
    heldFixture && r.code === 0 && j.range?.end === 90 && j.range?.fps === '30/1' && j.to === 3 && j.text === 'Tone.', `${hp}\n${r.out}`);
  write('held-plan.json', JSON.stringify({ shots: [{ at: 0, x: 0.5 }] }));
  r = run(['cut', 'held.mp4', '--from', '0', '--to', '3', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/held.cut.mp4']);
  let k9 = heldKept('out/held.cut.mp4', 90, 59, 3, 2.1);
  expect('cut over [0, 3): the held last frame repeated through its end, 90 frames (59 grey, 31 white), the picture 3.000 s and the tone at 2.1 s kept, said',
    r.code === 0 && k9.ok && /-> out\/held\.cut\.mp4: 180x320, 3\.000 s, 90 frames/.test(r.out) && /last frame shows 1\.033 s, to its end at 3\.000 s: repeated through it/.test(r.out), `${r.out}\n${k9.why}`);
  r = run(['burn', 'out/held.cut.mp4', '--out', 'out/held.cut.burn.mp4']);
  k9 = heldKept('out/held.cut.burn.mp4', 90, 59, 3, 2.1);
  expect('burn of that cut keeps the tone at 2.1 s: the picture 3.000 s, 90 frames, every sample of the sound',
    r.code === 0 && k9.ok && /, 3\.000 s, H\.264/.test(r.out) && /, 90 frames$/m.test(r.out), `${r.out}\n${k9.why}`);
  r = run(['burn', 'held.mp4', '--out', 'out/held.burn.mp4']);
  k9 = heldKept('out/held.burn.mp4', 90, 59, 3, 2.1);
  expect('burn of the held file itself: the last frame repeated through its end (90 frames, 3.000 s, not a 2 s picture), the tone kept, said',
    r.code === 0 && k9.ok && /, 3\.000 s, H\.264/.test(r.out) && /its last frame shows 1\.033 s, to the picture's end at 3\.000 s: repeated through it/.test(r.out), `${r.out}\n${k9.why}`);
  r = run(['cut', 'held.mp4', '--from', '2', '--to', '3', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/held.end.mp4']);
  k9 = heldKept('out/held.end.mp4', 30, 0, 1, 0.1);
  expect('cut over [2, 3), inside the held frame: 30 frames of it, white, 1.000 s, the tone 0.1 s in',
    r.code === 0 && k9.ok && /-> out\/held\.end\.mp4: 180x320, 1\.000 s, 30 frames/.test(r.out), `${r.out}\n${k9.why}`);
  r = run(['check', 'held.mp4', '--from', '0', '--to', '3']);
  expect('check: the held file is 3.000 s (60 frames), its last frame read where it starts (white), not "couldn\'t read it"',
    /ok    length 3\.000 s \(60 frames\), the stretch's 3\.000 s/.test(r.out) && /ok    last frame isn't black \(brightest pixel 2[3-5]\d/.test(r.out), r.out);
  r = run(['sheet', 'held.mp4', '--times', '0.5,2.5', '--out', 'out/held-sheet.png']);
  const hs = existsSync(path.join(root, 'out', 'held-sheet.png')) ? rgb('out/held-sheet.png') : { w: 0, px: new Uint8Array(0) };
  const tileAt = (k: number) => hs.px[((36 + 320) * hs.w + 8 + k * 368 + 180) * 3] ?? -1;
  expect('sheet: the frame at 2.5 s is the held last one (white), read from where it starts, not passed by',
    r.code === 0 && tileAt(0) < 100 && tileAt(1) > 200, `${r.out}\ntiles ${tileAt(0)} ${tileAt(1)}`);
  // a writer that loses frames is refused, nothing left under the name: a download cut short (60 frames in its index,
  // 36 packets left, fewer decoded) in cut and burn, before writing (its packets hold fewer frames than its index
  // says); and a variable rate whose 120 fps burst comes after the first
  // seconds ffprobe reads its rate from (30 fps), which ffmpeg writes on a 1/30 s clock, leaving the burst out
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30:d=2', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'whole.mp4']);
  const wb = readFileSync(path.join(root, 'whole.mp4'));
  writeFileSync(path.join(root, 'short.mp4'), wb.subarray(0, Math.floor(wb.length * 0.6)));
  const rsc = run(['cut', 'short.mp4', '--from', '0', '--to', '2', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/short.cut.mp4']);
  const rsb = run(['burn', 'short.mp4', '--out', 'out/short.burn.mp4']);
  const said60 = /short\.mp4: its stream says 2\.000 s \(60 frames at 30\/1 fps\) and its packets hold [\d.]+ s \(\d+ frames\): the file is short of what it says/;
  expect('cut and burn: a download cut short, whose index says more frames than its packets hold, is refused before anything is written (exit 1), nothing left as the output',
    +vs(probe('short.mp4'))?.nb_frames === 60 && rsc.code === 1 && said60.test(rsc.out) && rsb.code === 1 && said60.test(rsb.out)
    && !['out/short.cut.mp4', 'out/short.burn.mp4'].some((f) => existsSync(path.join(root, f))) && !leftIn('out'), `${rsc.out}\n${rsb.out}`);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=8', '-vf', "settb=1/15360,setpts='if(lt(N\\,210)\\,N*512\\,if(lt(N\\,222)\\,107520+(N-210)*128\\,109056+(N-222)*512))'", '-fps_mode', 'passthrough',
    '-enc_time_base', '1:15360', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '15360', 'lateburst.mp4']);
  ff(['-i', 'lateburst.mp4', '-c:v', 'libx264', '-preset', 'ultrafast', 'lateburst.plain.mp4']);
  if (+vs(probe('lateburst.plain.mp4'))?.nb_frames < 240) {
    r = run(['burn', 'lateburst.mp4', '--out', 'out/lateburst.mp4']);
    expect('burn: a variable rate ffmpeg writes on a coarser clock than its burst (240 frames, written with some left out) is refused (exit 1), naming --fps, nothing left',
      vs(probe('lateburst.mp4'))?.r_frame_rate === '30/1' && r.code === 1 && /ffmpeg wrote \d+ frames of the 240 the picture has \(a variable rate/.test(r.out) && /--fps makes it a constant rate/.test(r.out)
      && !existsSync(path.join(root, 'out', 'lateburst.mp4')) && !leftIn('out'), r.out);
  } else console.log('skip  burn: a variable rate written with frames left out (this ffmpeg keeps them all)');
  // (codex's ninth review: the frames a player shows, for every rate. 120 fps for a second, then 30 fps for two, in one
  // GOP, stream-copied from 1 s: ffprobe lists the 120 its edit list hides, flagged discard at negative times, then 60
  // shown at 30 fps; ffprobe's rates are 120 and 60. A 30 fps picture with B-frames keeping frames 0-71 and 119, its
  // last ending at 4 s: 73 frames in 4 s, 18.25 fps on average, which ffprobe calls 30. A steady 66 fps on a
  // millisecond clock, which ffprobe calls 132. Three frames at 0, 10 and 20 ms, the last shown 33 ms)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=1', '-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30:d=2', '-filter_complex', '[0][1]concat=n=2:v=1:a=0', '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-g', '9999', '-keyint_min', '9999', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', 'gop120-30.mp4']);
  ff(['-ss', '1', '-i', 'gop120-30.mp4', '-c', 'copy', 'copycut.mp4']);
  const ccp = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,flags', '-of', 'csv=p=0', 'copycut.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(','));
  const hidden = ccp.filter((p) => p[1]?.includes('D')), kept = ccp.filter((p) => !p[1]?.includes('D'));
  const copyFixture = hidden.length === 120 && hidden.every((p) => +p[0] < 0) && kept.length === 60 && vs(probe('copycut.mp4'))?.r_frame_rate === '120/1';
  r = run(['check', 'copycut.mp4']);
  expect('check: a stream-copied cut shows 60 frames at 30 fps, the 120 its edit list hides left out: 30 fps, not variable, nothing at 60 or 120',
    copyFixture && /ok    length 2\.000 s \(60 frames\)/.test(r.out) && /^ok    frame rate 30 fps$/m.test(r.out) && !/variable rate/.test(r.out) && !/\b(60|60\.5|120) fps/.test(r.out), `${hidden.length} hidden, ${kept.length} shown\n${r.out}`);
  r = run(['snap', '--words', 'held-words.json', '--media', 'copycut.mp4', '--from', '0.3', '--to', '1', '--json']);
  j = json(r.out);
  const rcc = run(['cut', 'copycut.mp4', '--from', '0', '--to', '2', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/copycut.mp4']);
  expect('snap and cut: the stream-copied cut is a steady 30/1, not a variable rate made 60: its range in frames at 30/1, its cut 60 frames',
    r.code === 0 && j.range?.fps === '30/1' && j.range?.variable === undefined && !(j.notes ?? []).some((x: string) => /varies/.test(x))
    && rcc.code === 0 && /\(180x320, 30\/1 fps\) -> out\/copycut\.mp4: 180x320, 2\.000 s, 60 frames/.test(rcc.out) && !/varies/.test(rcc.out), `${r.out}\n${rcc.out}`);
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=30:d=4', '-vf', "select='if(lt(n,72),1,eq(n,119))'", '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'late30.mp4']);
  r = run(['check', 'late30.mp4', '--from', '0', '--to', '4']);
  expect('check: 73 frames whose last ends at 4 s (B-frames; ffprobe gives 2.433 s and 30 fps) are 18.25 fps on average, a variable rate, the frame rate said as that, up to 30',
    +vs(probe('late30.mp4'))?.has_b_frames > 0 && vs(probe('late30.mp4'))?.avg_frame_rate === '30/1' && r.code === 0 && /ok    length 4\.000 s \(73 frames\)/.test(r.out)
    && /WARN  frame rate 18\.25 fps on average, a variable rate/.test(r.out) && /ok    frame rate 18\.25 fps, up to 30 fps/.test(r.out), r.out);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=66:d=2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'ms66.mp4']);
  r = run(['check', 'ms66.mp4']);
  expect('check: a steady 66 fps on a millisecond clock fails over 60, 66 named once (the stretch that decides it at the file\'s own rate), not 132 or 67',
    vs(probe('ms66.mp4'))?.r_frame_rate === '132/1' && r.code === 1 && /FAIL  frame rate 66 fps: over 60/.test(r.out) && (r.out.match(/\b66(\.\d+)? fps/g) ?? []).length === 1 && !/\b(132|67) fps/.test(r.out), r.out);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30:d=1', '-vf', 'settb=1/1000,setpts=N*10', '-fps_mode', 'passthrough', '-enc_time_base', '1:1000', '-frames:v', '3',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'three.mp4']);
  r = run(['check', 'three.mp4']);
  expect('check: three frames at 0, 10 and 20 ms (the last shown 33 ms) fail over 60 at the 100 fps their two gaps hold',
    ptsOf('three.mp4').join(' ') === '0 10 20' && r.code === 1 && /FAIL  frame rate [\d.]+ fps, up to 100 fps: over 60/.test(r.out), r.out);
  // (codex's tenth review: the rate rule social.ts shares, and where a picture ends. 5: a steady 61 fps for one second
  // timed in milliseconds, copied onto a 1/16384 s clock: its 60 gaps take 0.984009 s, its inherited 16 and 17 ms
  // steps more than a tick apart, over 60 as on its own clock, the half millisecond in s carrying the millisecond
  // clock's rounding; a steady 60 copied so passes)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=61:d=1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'r61.mp4']);
  ff(['-i', 'r61.mp4', '-c', 'copy', '-video_track_timescale', '16384', '-movflags', '+faststart', 'r61fine.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=60:d=1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'r60.mp4']);
  ff(['-i', 'r60.mp4', '-c', 'copy', '-video_track_timescale', '16384', '-movflags', '+faststart', 'r60fine.mp4']);
  const p61f = ptsOf('r61fine.mp4');
  r = run(['check', 'r61fine.mp4']);
  const c60f = run(['check', 'r60fine.mp4']);
  expect('check: a steady 61 fps timed in milliseconds, copied onto 1/16384 s (60 gaps in 0.984009 s), fails over 60 as on its own clock (exit 1); a steady 60 copied so passes',
    vs(probe('r61fine.mp4'))?.time_base === '1/16384' && p61f.length === 61 && p61f[60] - p61f[0] === 16122 && r.code === 1 && /FAIL  frame rate [\d.]+ fps(, up to 6\d(\.\d+)? fps)?: over 60/.test(r.out)
    && vs(probe('r60fine.mp4'))?.time_base === '1/16384' && c60f.code === 0 && /ok    frame rate 60 fps/.test(c60f.out), `${r.out}\n${c60f.out}`);
  // (8: three frames at 60 fps on a 1/1024 s clock, 0, 17 and 34 ticks, each lasting 17: 0.13 ms ahead of 60 fps,
  // within its ends' slack, passes, said as 60; it once failed at 60.235, its average)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=60:d=1', '-frames:v', '3', '-bf', '0', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1024', '-movflags', '+faststart', 'trio1024.mp4']);
  r = run(['check', 'trio1024.mp4']);
  expect('check: three frames 17 ticks of 1/1024 s apart (60 fps rounded) pass at 60, said as 60, not failed at 60.235',
    ptsOf('trio1024.mp4').join(' ') === '0 17 34' && r.code === 0 && /ok    frame rate 60 fps/.test(r.out) && !/60\.2/.test(r.out), r.out);
  // (2: 59, 65, 239, 61 and 241 frames at 60 fps through --fps 30: their length at 30, rounded half up, is 30, 33, 120,
  // 31 and 121 frames, counted before the encode and the encode held to it. ffmpeg's -t once dropped the last of 30, 33
  // and 120, and the count check refused the file)
  for (const [n, want] of [[59, 30], [65, 33], [239, 120], [61, 31], [241, 121]]) {
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=60', '-frames:v', String(n), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', `f60x${n}.mp4`]);
    const src = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=time_base:packet=pts,duration', '-of', 'compact=p=0', `f60x${n}.mp4`], { cwd: root, stdout: 'pipe' }).stdout.toString();
    const tb60 = /time_base=1\/(\d+)/.exec(src)?.[1], pk = [...src.matchAll(/pts=(\d+)\|duration=(\d+)/g)].map((x) => [+x[1], +x[2]]).sort((a, b) => a[0] - b[0]);
    // (the span in ticks of its clock, the last frame's time plus its duration, and at 30 rounded half up, in whole numbers)
    const ticks = pk.length ? pk[pk.length - 1][0] - pk[0][0] + pk[pk.length - 1][1] : 0, den = +tb60!;
    r = run(['burn', `f60x${n}.mp4`, '--fps', '30', '--out', `out/f60x${n}.30.mp4`]);
    const got = ptsOf(`out/f60x${n}.30.mp4`).length;
    expect(`burn --fps 30: ${n} frames at 60 fps (${(n / 60).toFixed(4)} s, ${n / 2} frames at 30, rounded half up) are written as ${want}, not refused`,
      pk.length === n && ticks * 60 === n * den && Math.floor((2 * ticks * 30 + den) / (2 * den)) === want && r.code === 0 && got === want && new RegExp(`, ${want} frames$`, 'm').test(r.out),
      `${got} frames, span ${ticks}/${den} s\n${r.out}`);
  }
  // (3: three seconds at 120 fps in one GOP, no B-frames, frames 0-119 kept and every fourth after, the last (356)
  // white, stream-copied from 1 s: 60 shown frames on a 30 fps grid, the last lasting 1/120 s. A short last sample is
  // a whole frame: the picture is 2.000 s at 30, snap's [49, 60) for a word at 1.800-1.965 s is cut as its 11 frames,
  // 0-2 s as 60, and burn keeps the white frame. They once were 10 and 59, and burn lost it)
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=120:d=3', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,356)',select='lt(n,120)+not(mod(n,4))'",
    '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-g', '9999', '-keyint_min', '9999', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', 'gop120q.mp4']);
  ff(['-ss', '1', '-i', 'gop120q.mp4', '-c', 'copy', 'shortlast.mp4']);
  const slp = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration,flags', '-of', 'csv=p=0', 'shortlast.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(',')).filter((p) => !p[2]?.includes('D'));
  const shortFixture = slp.length === 60 && slp[59]?.[0] === '30208' && slp[59]?.[1] === '128' && vs(probe('shortlast.mp4'))?.time_base === '1/15360';
  write('short-words.json', JSON.stringify({ lines: [{ words: [W('Last.', 1.8, 1.965)] }] }));
  r = run(['snap', '--words', 'short-words.json', '--media', 'shortlast.mp4', '--from', '1.7', '--to', '1.97', '--json']);
  j = json(r.out);
  const rsl1 = run(['cut', 'shortlast.mp4', '--from', '1.6333', '--to', '2', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/shortlast.end.mp4']);
  const rsl2 = run(['cut', 'shortlast.mp4', '--from', '0', '--to', '2', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/shortlast.cut.mp4']);
  const sl1 = shown('out/shortlast.end.mp4'), sl2 = shown('out/shortlast.cut.mp4');
  expect('snap and cut: a stream copy whose last frame lasts 1/120 s on a 30 fps grid keeps it whole: snap\'s [49, 60) is cut as 11 frames, 0-2 s as 60, the last white',
    shortFixture && r.code === 0 && j.range?.first === 49 && j.range?.end === 60 && j.range?.fps === '30/1'
    && rsl1.code === 0 && sl1.length === 11 && sl1[10]?.luma > 200 && rsl2.code === 0 && sl2.length === 60 && sl2[59]?.luma > 200 && sl2.slice(0, 59).every((q) => q.luma < 100),
    `${slp[59]}\n${r.out}\n${sl1.length} and ${sl2.length} frames\n${rsl1.out}\n${rsl2.out}`);
  r = run(['burn', 'shortlast.mp4', '--out', 'out/shortlast.burn.mp4']);
  const slb = shown('out/shortlast.burn.mp4');
  const csl = run(['check', 'shortlast.mp4']);
  expect('burn keeps all 60 frames of that stream copy, the white last one too (its decoded luma), 2.000 s; check reads it 2.000 s at 30 fps, not 1.975 s at 30.38',
    r.code === 0 && slb.length === 60 && slb[59]?.luma > 200 && /, 2\.000 s, H\.264/.test(r.out) && /ok    length 2\.000 s \(60 frames\)/.test(csl.out) && /^ok    frame rate 30 fps$/m.test(csl.out),
    `${slb.length} frames, the last's luma ${slb[slb.length - 1]?.luma}\n${r.out}\n${csl.out}`);
  // (4: the held-frame picture with B-frames (-bf 2 -g 60), the last sample in decode order (shown at 1.933 s) made
  // to last 15,872 ticks by a stream copy keeping its times: the stream lasts 2.967 s, the last shown frame (1.967 s)
  // still 512 ticks. Cut and burn repeat it through 2.967 s, 89 frames (59 grey, 30 white), the tone at 2.1-2.8 s
  // under it, and so does a burn of that burn. Burn once wrote 2.000 s of picture under 2.967 s of sound, and a burn
  // of that lost the tone)
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=30:d=2', '-f', 'lavfi', '-i', `aevalsrc='${beepAt(2.1, 2.8, 0.5)}|${beepAt(2.1, 2.8, 0.5)}':s=48000:d=3`,
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,59)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '2', '-g', '60', '-pix_fmt', 'yuv420p', '-c:a', 'aac', 'heldbf0.mp4']);
  ff(['-i', 'heldbf0.mp4', '-map', '0', '-c', 'copy', '-bsf:v', "setts=pts=PTS:dts=DTS:duration='if(eq(N\\,59)\\,15872\\,DURATION)'", 'heldbf.mp4']);
  const hbp = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', 'heldbf.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/);
  const hbFixture = vs(probe('heldbf.mp4'))?.duration === '2.966667' && +vs(probe('heldbf.mp4'))?.has_b_frames > 0 && hbp.includes('29696,15872') && hbp.includes('30208,512');
  r = run(['cut', 'heldbf.mp4', '--from', '0', '--to', '3', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/heldbf.cut.mp4']);
  let k10 = heldKept('out/heldbf.cut.mp4', 89, 59, 2.966667, 2.1);
  expect('cut over [0, 3): a B-frame picture held by its stream to 2.967 s, its last shown frame\'s own sample ending at 2.000, is 89 frames (59 grey, 30 white), the tone kept',
    hbFixture && r.code === 0 && k10.ok && /-> out\/heldbf\.cut\.mp4: 180x320, 2\.967 s, 89 frames/.test(r.out), `${hbp.slice(-3).join(' ')}\n${r.out}\n${k10.why}`);
  r = run(['cut', 'heldbf.mp4', '--from', '2', '--to', '3', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/heldbf.end.mp4']);
  k10 = heldKept('out/heldbf.end.mp4', 29, 0, 29 / 30, 0.1);
  expect('cut over [2, 3), inside that hold: 29 frames of the last one, white, 0.967 s, the tone 0.1 s in',
    hbFixture && r.code === 0 && k10.ok && /-> out\/heldbf\.end\.mp4: 180x320, 0\.967 s, 29 frames/.test(r.out), `${r.out}\n${k10.why}`);
  r = run(['burn', 'heldbf.mp4', '--out', 'out/heldbf.burn.mp4']);
  k10 = heldKept('out/heldbf.burn.mp4', 89, 59, 2.966667, 2.1);
  const rhb2 = run(['burn', 'out/heldbf.burn.mp4', '--out', 'out/heldbf.burn2.mp4']);
  const k10b = heldKept('out/heldbf.burn2.mp4', 89, 59, 2.966667, 2.1);
  expect('burn of that picture: as long as its sound, 2.967 s and 89 frames, not 2.000 s, the tone kept; a burn of that burn keeps it too',
    hbFixture && r.code === 0 && k10.ok && near(+vs(probe('out/heldbf.burn.mp4'))?.duration, 2.966667, 0.002) && /, 2\.967 s, H\.264/.test(r.out) && rhb2.code === 0 && k10b.ok,
    `${r.out}\n${k10.why}\n${rhb2.out}\n${k10b.why}`);
  // (12: one frame at 120 fps through --fps 30 is a quarter of a frame, no frame rounded half up: refused before
  // anything is written, said, no .part left. It once encoded, failed reading what it wrote, and left the .part)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=120', '-frames:v', '1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', 'one120.mp4']);
  r = run(['burn', 'one120.mp4', '--fps', '30', '--out', 'out/one30.mp4']);
  expect('burn --fps 30: one frame at 120 fps (8 ms) rounds to no frame at 30: refused before encoding (exit 2), said, nothing left, no .part',
    r.code === 2 && /0\.25 of a frame at 30\/1 fps, which rounds \(half up\) to no frame/.test(r.out) && !existsSync(path.join(root, 'out', 'one30.mp4')) && !leftIn('out'), r.out);
  // (codex's eleventh review. 5 and 8: the rate rule, one for every verdict. A steady 60.5 fps, 36 frames timed in
  // milliseconds, and 65 frames of 61 fps from millisecond ticks round((N + 11) x 1000/61) - 180, each copied onto
  // 1/90000 s, are over 60 on both clocks, the stretch named: the 60.5 once passed after the copy, least squares
  // missing its grid by 0.004 ms. Four seconds at 120 fps, its even frames and frame 5, on 1/15360 and on 1/1000 s
  // (0, 17, 33, 42, 50 ms), are within 60 on both, the extra frame set aside: on the millisecond clock it once made a
  // 16, 9, 8 ms "burst")
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=121/2', '-frames:v', '36', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'r605ms.mp4']);
  ff(['-i', 'r605ms.mp4', '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart', 'r605k.mp4']);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=61', '-vf', "settb=1/1000,setpts='round((N+11)*1000/61)-180'", '-fps_mode', 'passthrough', '-enc_time_base', '1:1000', '-frames:v', '65',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'r61ms.mp4']);
  ff(['-i', 'r61ms.mp4', '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart', 'r61k.mp4']);
  for (const tb of [15360, 1000]) {
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=4', '-vf', "select='not(mod(n\\,2))+eq(n\\,5)'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-video_track_timescale', String(tb), '-movflags', '+faststart', `even5_${tb}.mp4`]);
  }
  const ms605 = Array.from({ length: 36 }, (_, k) => Math.round(k * 2000 / 121)), ms61 = Array.from({ length: 65 }, (_, k) => Math.round((k + 11) * 1000 / 61) - 180);
  const rateFixtures = ptsOf('r605ms.mp4').join(' ') === ms605.join(' ') && ptsOf('r605k.mp4').join(' ') === ms605.map((x) => x * 90).join(' ')
    && ptsOf('r61ms.mp4').join(' ') === ms61.join(' ') && ptsOf('r61k.mp4').join(' ') === ms61.map((x) => x * 90).join(' ') && vs(probe('r605k.mp4'))?.time_base === '1/90000' && vs(probe('r61k.mp4'))?.time_base === '1/90000'
    && ptsOf('even5_1000.mp4').slice(0, 6).join(' ') === '0 17 33 42 50 67' && ptsOf('even5_15360.mp4').slice(0, 6).join(' ') === '0 256 512 640 768 1024' && ptsOf('even5_1000.mp4').length === 241;
  const over11 = ['r605ms.mp4', 'r605k.mp4', 'r61ms.mp4', 'r61k.mp4'].map((f) => ({ f, r: run(['check', f]) }));
  const within11 = ['even5_15360.mp4', 'even5_1000.mp4'].map((f) => ({ f, r: run(['check', f]) }));
  expect('check: a steady 60.5 fps (36 frames) and a steady 61 (65 frames) timed in milliseconds fail over 60 on that clock and copied onto 1/90000 s, the stretch that decides it named; 120 fps\'s even frames and frame 5 pass 60 on 1/15360 and 1/1000 s',
    rateFixtures && over11.every(({ r: c }) => c.code === 1 && /FAIL  frame rate [\d.]+ fps(, up to [\d.]+ fps)?: over 60 \(its frames \d+ to \d+ \([\d.]+-[\d.]+ s\)\)/.test(c.out) && (c.out.match(/^FAIL/gm) ?? []).length === 1)
    && within11.every(({ r: c }) => c.code === 0 && /^ok    frame rate [\d.]+ fps/m.test(c.out) && !/^FAIL/m.test(c.out)),
    [...over11, ...within11].map(({ f, r: c }) => `${f} (${ptsOf(f).slice(0, 6).join(' ')} ...):\n${c.out}`).join('\n'));
  // (the rule reads the frames one per time shown, a microsecond or less after the one before that frame shown twice,
  // as social.ts's check reads them: the two copies run side by side on the same frames found this one counting a
  // steady 30 on a 1/1000000 s clock, its frames 10 and 40 each repeated a tick later, "up to 1000000 fps", over 60)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30', '-vf', "settb=1/1000000,setpts='if(lte(N\\,10)\\,N*1000000/30\\,if(eq(N\\,11)\\,10000000/30+1\\,if(lte(N\\,41)\\,(N-1)*1000000/30\\,if(eq(N\\,42)\\,40000000/30+1\\,(N-2)*1000000/30))))'",
    '-fps_mode', 'passthrough', '-enc_time_base', '1:1000000', '-frames:v', '62', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000000', '-movflags', '+faststart', 'dup1us.mp4']);
  const dupPts = ptsOf('dup1us.mp4');
  r = run(['check', 'dup1us.mp4']);
  expect('check: a steady 30 fps on a 1/1000000 s clock with frames 10 and 40 each repeated a tick later is within 60 (one frame each, shown twice), as social.ts reads it',
    vs(probe('dup1us.mp4'))?.time_base === '1/1000000' && dupPts.length === 62 && dupPts.slice(9, 13).join(' ') === '300000 333333 333334 366666' && dupPts[42] - dupPts[41] === 1
    && /^ok    frame rate [\d.]+ fps$/m.test(r.out) && !/over 60/.test(r.out) && !/^FAIL/m.test(r.out), `${dupPts.slice(0, 14).join(' ')}\n${r.out}`);
  // (5: a regular picture is every frame within s of the grid that fits it best in the worst case (minimax), not by
  // least squares: the 60.5 fps copied onto 1/90000 s fits a 1/60.5 s grid within 0.47 ms, under its 0.506 ms, where
  // least squares missed by 0.509. With its last sample made 372 ticks (a quarter frame), a regular picture's short
  // last sample is a whole frame: 0.595 s, its 36 periods, a steady 60.498 fps on average (by its grid; 36 frames of
  // 60.5 fps last 0.59504 s), not 0.583 s and a variable 61.7; its end once had its grid's phase added, 0.596 s and 60.45)
  ff(['-i', 'r605k.mp4', '-c', 'copy', '-bsf:v', "setts=duration='if(eq(N\\,35)\\,372\\,DURATION)'", '-video_track_timescale', '90000', '-movflags', '+faststart', 'r605short.mp4']);
  const r605s = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', 'r605short.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/).pop();
  r = run(['check', 'r605short.mp4']);
  expect('check: 36 frames of 60.5 fps on 1/90000 s, the last sample a quarter frame, are regular by their minimax grid: 0.595 s, its 36 periods, a steady 60.498 fps, not 0.583 s and a variable 61.7',
    r605s === '52110,372' && /ok    length 0\.595 s \(36 frames\)/.test(r.out) && /frame rate 60\.498 fps/.test(r.out) && !/variable rate/.test(r.out) && !/61\.7/.test(r.out), `${r605s}\n${r.out}`);
  // (1: snap's edges are exact, the shortest decimal that reads back as the frame's own time, in text and JSON: at 30
  // fps "First." at 0.15-1.05 s and "Second." at 41/30-2 s, --from 0 --to 1 is [0, 41), to 1.3666666666666667 s, and
  // that read back by snap is [0, 41) again. Its 1.3667 once brought "Second." in and the end out to frame 71)
  write('exact-words.json', JSON.stringify({ lines: [{ words: [W('First.', 0.15, 1.05)] }, { words: [W('Second.', 41 / 30, 2)] }] }));
  r = run(['snap', '--words', 'exact-words.json', '--fps', '30', '--from', '0', '--to', '1', '--json']);
  j = json(r.out);
  const exactText = run(['snap', '--words', 'exact-words.json', '--fps', '30', '--from', '0', '--to', '1']).out;
  const printed = /proposed\s+(\S+) s to (\S+) s/.exec(exactText);
  const backJson = json(run(['snap', '--words', 'exact-words.json', '--fps', '30', '--from', String(j.from), '--to', String(j.to), '--json']).out);
  const backText = printed ? json(run(['snap', '--words', 'exact-words.json', '--fps', '30', '--from', printed[1], '--to', printed[2], '--json']).out) : {};
  expect('snap: an edge is given exact, in JSON and text (1.3666666666666667 for frame 41 at 30 fps), and read back it is the same frame and words: [0, 41), "First." alone',
    r.code === 0 && j.range?.first === 0 && j.range?.end === 41 && j.text === 'First.' && j.to === 41 / 30 && printed?.[2] === '1.3666666666666667'
    && backJson.range?.end === 41 && backJson.text === 'First.' && backText.range?.end === 41 && backText.text === 'First.', `${r.out}\n${exactText}\n${JSON.stringify(backJson)}\n${JSON.stringify(backText)}`);
  // (and end to end, as shorts' SKILL.md hands them on: the printed edges to soundtrack's subtitles.ts --words ...
  // --lang en --vertical caption "First." alone, and read back by snap they are [0, 41) again. snap's 1.3667 once
  // put "First. Second." over the first sentence there)
  const subs1 = printed ? run(['--words', 'exact-words.json', '--lang', 'en', '--vertical', '--from', printed[1], '--to', printed[2], '--out', 'exact-en.srt'], SUBS) : { code: -1, out: 'snap printed no edges' };
  const srt1 = existsSync(path.join(root, 'exact-en.srt')) ? readFileSync(path.join(root, 'exact-en.srt'), 'utf8') : '';
  const cues1 = [...srt1.matchAll(/^\d\d:\S+ --> \S+\r?\n([\s\S]*?)(?:\r?\n\r?\n|\r?\n?$)/gm)].map((m) => m[1].replace(/\r?\n/g, ' '));
  expect('snap, then subtitles.ts: snap --from 0 --to 1 is [0, 41); its printed edges (0 to 1.3666666666666667) handed to subtitles.ts --words ... --lang en --vertical caption "First." alone, and back to snap give [0, 41) again',
    j.range?.first === 0 && j.range?.end === 41 && printed?.[1] === '0' && subs1.code === 0 && cues1.length === 1 && cues1[0] === 'First.' && !/Second/.test(srt1)
    && backText.range?.first === 0 && backText.range?.end === 41 && backText.text === 'First.', `${exactText}\n${subs1.out}\n${srt1}\n${JSON.stringify(backText)}`);
  // (7: --media's picture ends its words: a two-second picture with three seconds of sound, the only word at 2.1-2.8
  // s, wholly past the picture. --from 1.8 --to 3 finds no word there, said; it once gave [58, 60) and "Last.")
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=30:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=3:sample_rate=48000', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', 'pic2snd3.mp4']);
  write('past-words.json', JSON.stringify({ lines: [{ words: [W('Last.', 2.1, 2.8)] }] }));
  r = run(['snap', '--words', 'past-words.json', '--media', 'pic2snd3.mp4', '--from', '1.8', '--to', '3', '--json']);
  j = json(r.out);
  const p2s3 = probe('pic2snd3.mp4');
  expect('snap --media: a word wholly past the picture\'s end (2.1-2.8 s, a 2 s picture with 3 s of sound) is left out, said: no word in [54, 60), not "Last."',
    near(+vs(p2s3)?.duration, 2, 0.01) && near(+as(p2s3)?.duration, 3, 0.03) && r.code === 0 && j.words === 0 && j.text === '' && j.range?.first === 54 && j.range?.end === 60
    && (j.notes ?? []).some((x: string) => /^1 word from 2\.100 s on left out: past the picture's end \(2\.000 s/.test(x)), r.out);
  // (3: a download cut short just before its last packet: one second at 60 fps, faststart, no B-frames, a 1/1000 s
  // track, only frame 59 white. Its index says 60 frames and 1 s; its packets hold 59, the last ending at 983 ms (967 +
  // 16). Cut 0-1 and burn are refused before anything is written, the file said to be short; they once wrote 60
  // frames, the red frame 58 repeated where the white one was, a rounded-up last sample's 1 ms hold padded to the
  // index's 1 s. The whole file: 60 frames, the last white, in both)
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=180x320:r=60:d=1', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,59)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '1000', '-movflags', '+faststart', 'whole60.mp4']);
  const packets60 = (file: string) => Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration,pos', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(',').map(Number));
  const w60 = packets60('whole60.mp4');
  writeFileSync(path.join(root, 'cut60.mp4'), readFileSync(path.join(root, 'whole60.mp4')).subarray(0, w60[59]?.[2] ?? 0));
  const c60p = packets60('cut60.mp4');
  const truncFixture = w60.length === 60 && +vs(probe('cut60.mp4'))?.nb_frames === 60 && c60p.length === 59 && c60p[58]?.[0] === 967 && c60p[58]?.[1] === 16 && near(+vs(probe('cut60.mp4'))?.duration, 1, 0.001);
  const r60c = run(['cut', 'cut60.mp4', '--from', '0', '--to', '1', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/cut60.cut.mp4']);
  const r60b = run(['burn', 'cut60.mp4', '--out', 'out/cut60.burn.mp4']);
  const rwc = run(['cut', 'whole60.mp4', '--from', '0', '--to', '1', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/whole60.cut.mp4']);
  const rwb = run(['burn', 'whole60.mp4', '--out', 'out/whole60.burn.mp4']);
  const wcf = shown('out/whole60.cut.mp4'), wbf = shown('out/whole60.burn.mp4');
  const short60 = /cut60\.mp4: its stream says 1\.000 s \(60 frames at 60\/1 fps\) and its packets hold 0\.98\d s \(59 frames\): the file is short of what it says, its last frame missing/;
  expect('cut and burn: a download cut short before its last packet (60 frames in its index, 59 held) is refused before anything is written (exit 1), the file said to be short; the whole file gives 60 frames, the last white',
    truncFixture && r60c.code === 1 && short60.test(r60c.out) && r60b.code === 1 && short60.test(r60b.out)
    && !['out/cut60.cut.mp4', 'out/cut60.burn.mp4'].some((f) => existsSync(path.join(root, f))) && !leftIn('out')
    && rwc.code === 0 && wcf.length === 60 && wcf[59]?.luma > 200 && wcf.slice(0, 59).every((q) => q.luma < 120) && rwb.code === 0 && wbf.length === 60 && wbf[59]?.luma > 200,
    `${c60p.slice(-2).join(' ')} (${c60p.length} packets)\n${r60c.out}\n${r60b.out}\n${rwc.out}\n${rwb.out}\n${wcf.length} and ${wbf.length} frames, the last's luma ${wcf[59]?.luma} and ${wbf[59]?.luma}`);
  // (4: one steady count for an uncapped copy. 60 frames at 30 fps on 1/15360 s, the last (white) lasting 128 ticks,
  // frame 30 moved 40 ticks later (gaps of 552 and 472): not regular, yet steady (a quarter frame off at most). Snap
  // ends at frame 60, cut 0-2 writes 60, and burn writes 60 with the white frame; it once rounded 1.975 s down to 59)
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=180x320:r=30:d=2', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,59)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '15360', 'grid30.mp4']);
  ff(['-i', 'grid30.mp4', '-c', 'copy', '-bsf:v', "setts=pts='PTS+40*eq(N\\,30)':dts='DTS+40*eq(N\\,30)':duration='if(eq(N\\,59)\\,128\\,DURATION)'", 'shift30.mp4']);
  const s30 = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', 'shift30.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(',').map(Number)).sort((a, b) => a[0] - b[0]);
  const shiftFixture = s30.length === 60 && s30[29]?.[0] === 14848 && s30[30]?.[0] === 15400 && s30[31]?.[0] === 15872 && s30[59]?.[0] === 30208 && s30[59]?.[1] === 128 && vs(probe('shift30.mp4'))?.time_base === '1/15360';
  write('shift-words.json', JSON.stringify({ lines: [{ words: [W('Last.', 1.8, 1.965)] }] }));
  r = run(['snap', '--words', 'shift-words.json', '--media', 'shift30.mp4', '--from', '1.7', '--to', '1.97', '--json']);
  j = json(r.out);
  const rs30c = run(['cut', 'shift30.mp4', '--from', '0', '--to', '2', '--plan', 'held-plan.json', '--size', '180x320', '--out', 'out/shift30.cut.mp4']);
  const rs30b = run(['burn', 'shift30.mp4', '--out', 'out/shift30.burn.mp4']);
  const s30c = shown('out/shift30.cut.mp4'), s30b = shown('out/shift30.burn.mp4');
  expect('snap, cut and burn: 60 frames at 30 fps whose last lasts 1/120 s, frame 30 moved 40 ticks, are one count: snap ends at frame 60, cut and burn write 60, the last white (its decoded luma)',
    shiftFixture && r.code === 0 && j.range?.end === 60 && j.range?.fps === '30/1' && rs30c.code === 0 && s30c.length === 60 && s30c[59]?.luma > 200
    && rs30b.code === 0 && s30b.length === 60 && s30b[59]?.luma > 200 && s30b.slice(0, 59).every((q) => q.luma < 100) && /, 2\.000 s, H\.264/.test(rs30b.out),
    `${s30.slice(28, 32).join(' ')} ... ${s30[59]}\n${r.out}\n${rs30c.out}\n${rs30b.out}\n${s30c.length} and ${s30b.length} frames, the last's luma ${s30c[59]?.luma} and ${s30b[s30b.length - 1]?.luma}`);
  // (codex's twelfth review of 2c4a812. 1, 2 and 3: the rate rule in whole numbers on the picture's clock, its frames
  // one per time shown in ticks. 1: a steady 60.3 fps, 45 frames, no B-frames, on a 1/1000 s clock and stream-copied
  // onto 1/90000 s: a regular picture, so its whole drift (4 ms in 44 gaps) is the lead, over 60 on both clocks; on the
  // millisecond clock setting a middle frame aside once halved it and it passed)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=603/10', '-frames:v', '45', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'r603ms.mp4']);
  ff(['-i', 'r603ms.mp4', '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart', 'r603k.mp4']);
  const r603 = ['r603ms.mp4', 'r603k.mp4'].map((f) => ({ f, p: ptsOf(f), r: run(['check', f]) }));
  expect('check: a steady 60.3 fps (45 frames, no B-frames) fails over 60 on a 1/1000 s clock and copied onto 1/90000 s: a regular picture has no stray frame to set aside (exit 1)',
    r603[0].p.length === 45 && r603[0].p[44] === 730 && r603[1].p.join(' ') === r603[0].p.map((x) => x * 90).join(' ') && vs(probe('r603k.mp4'))?.time_base === '1/90000'
    && r603.every(({ r: c }) => c.code === 1 && /FAIL  frame rate [\d.]+ fps(, up to [\d.]+ fps)?: over 60/.test(c.out) && (c.out.match(/^FAIL/gm) ?? []).length === 1),
    r603.map(({ f, p, r: c }) => `${f} (${p.slice(0, 4).join(' ')} ... ${p[p.length - 1]}):\n${c.out}`).join('\n'));
  // (2: equality is within, in whole numbers: on a 1/1000000 s clock a stretch may lead 60 fps by 2s + 1 us, 1,002 us,
  // and no more. Codex's 24 timestamps lead by exactly that with one frame set aside: pass; a tick more at 300929 and
  // 403528 passes, a tick less fails. And 18 frames whose lead is exactly that, which the rule in floating-point
  // seconds called over)
  /** A picture on a 1/1000000 s clock with these timestamps, no B-frames. */
  const onUs = (name: string, ts: number[]) => ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30', '-vf', `settb=1/1000000,setpts='${ts.reduceRight((e, t, k) => (k === ts.length - 1 ? String(t) : `if(eq(N\\,${k})\\,${t}\\,${e})`), '')}'`,
    '-fps_mode', 'passthrough', '-enc_time_base', '1:1000000', '-frames:v', String(ts.length), '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000000', '-movflags', '+faststart', name]);
  const eq12 = [0, 17537, 34873, 52212, 69654, 86867, 104607, 123598, 142924, 160933, 180501, 198216, 216522, 234343, 251931, 268298, 284664, 300929, 318796, 336663, 354530, 370897, 387263, 403528];
  const eqAt = [0, 17103, 33391, 50706, 67336, 83854, 100305, 116630, 132852, 150289, 166602, 183032, 199287, 216238, 233281, 249641, 266625, 283831];
  const bump = (dx: number) => eq12.map((x) => (x === 300929 || x === 403528 ? x + dx : x));
  onUs('eq12.mp4', eq12); onUs('eq12p.mp4', bump(1)); onUs('eq12m.mp4', bump(-1)); onUs('eq12at.mp4', eqAt);
  const eqs = ['eq12.mp4', 'eq12p.mp4', 'eq12m.mp4', 'eq12at.mp4'].map((f) => ({ f, p: ptsOf(f), r: run(['check', f]) }));
  expect('check: a stretch leading 60 fps by exactly 1,002 us on a 1/1000000 s clock (2s + 1 us) is within, in whole numbers: Codex\'s 24 timestamps pass, a tick more at 300929 and 403528 passes, a tick less fails; 18 frames at that lead that seconds in floating point called over pass',
    eqs[0].p.join(',') === eq12.join(',') && eqs[3].p.join(',') === eqAt.join(',') && [0, 1, 3].every((k) => eqs[k].r.code === 0 && /^ok    frame rate /m.test(eqs[k].r.out) && !/over 60/.test(eqs[k].r.out))
    && eqs[2].r.code === 1 && /FAIL  frame rate [\d.]+ fps, up to [\d.]+ fps: over 60/.test(eqs[2].r.out), eqs.map(({ f, r: c }) => `${f}:\n${c.out}`).join('\n'));
  // (3: one second at 40 fps on a 1/1000000 s clock, its 50,000 and 100,000 tick frames repeated a tick later: each
  // that frame shown twice, in ticks, never 1,000,000 fps (seconds in floating point put the tick just over a
  // microsecond), the same verdict as with the repeats at 250,000 and 300,000. And 91 frames in 4 s at 91/4 with a
  // repeat at tick 1: 91 frames, 22.75 fps, not 92 and 23.06, in check and burn)
  const f40 = Array.from({ length: 40 }, (_, k) => k * 25000), rep40 = (a: number, b: number) => [...f40, a + 1, b + 1].sort((x, y) => x - y);
  onUs('rep40a.mp4', rep40(50000, 100000)); onUs('rep40b.mp4', rep40(250000, 300000));
  const reps = ['rep40a.mp4', 'rep40b.mp4'].map((f) => run(['check', f]));
  const rateLines = (s: string) => s.split(/\r?\n/).filter((l) => /frame rate/.test(l)).join('\n');
  expect('check: one second at 40 fps on 1/1000000 s with the 50,000 and 100,000 tick frames repeated a tick later is no 1,000,000 fps: 40 fps, 40 frames shown (42 encoded), the same verdict as with the repeats at 250,000 and 300,000',
    ptsOf('rep40a.mp4').slice(2, 6).join(' ') === '50000 50001 75000 100000' && reps.every((c) => c.code === 0 && /^ok    frame rate 40 fps$/m.test(c.out) && /\(40 frames, 42 encoded/.test(c.out))
    && rateLines(reps[0].out) === rateLines(reps[1].out) && !/1000000 fps/.test(reps[0].out), reps.map((c) => c.out).join('\n'));
  const f91 = Array.from({ length: 91 }, (_, k) => Math.round(k * 4000000 / 91));
  onUs('f91rep.mp4', [0, 1, ...f91.slice(1)]);
  r = run(['check', 'f91rep.mp4']);
  const b91 = run(['burn', 'f91rep.mp4', '--fps', '30', '--out', 'out/f91rep.mp4']);
  expect('check and burn --fps 30: 91 frames in 4 s at 91/4 with a repeat at tick 1 are 91 frames shown, 22.75 fps, not 92 and 23.06; burn writes 91 and says it stays 22.75, under 23 or 24',
    ptsOf('f91rep.mp4').slice(0, 3).join(' ') === '0 1 43956' && r.code === 0 && /ok    length 4\.000 s \(91 frames, 92 encoded/.test(r.out) && /^ok    frame rate 22\.75 fps$/m.test(r.out) && !/23\.0\d/.test(r.out)
    && b91.code === 0 && ptsOf('out/f91rep.mp4').length === 91 && /stays 22\.75 fps on average, under the 23 or 24/.test(b91.out), `${r.out}\n${b91.out}`);
  // (4: lowest rates. 72 frames at 24000/1001, on a 1/1000 s clock and copied onto 1/90000 s, are under 24 by the
  // lowest-rate rule, regular and NTSC's version of 24 within their timestamps' error: burn --fps 30 names them 24 by
  // name, unverified, with the constant 30 fps copy that is safe, not "under 24, raise it"; a true 24 says neither;
  // 23.9 is under 24, as before)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=24000/1001', '-frames:v', '72', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', '-movflags', '+faststart', 'ntsc24ms.mp4']);
  ff(['-i', 'ntsc24ms.mp4', '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart', 'ntsc24k.mp4']);
  for (const [name, r24] of [['true24', '24'], ['r239', '239/10']]) {
    ff(['-f', 'lavfi', '-i', `testsrc2=s=64x64:r=${r24}`, '-frames:v', '72', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${name}.mp4`]);
  }
  const lows = ['ntsc24ms', 'ntsc24k', 'true24', 'r239'].map((f) => run(['burn', `${f}.mp4`, '--fps', '30', '--out', `out/${f}.30.mp4`]));
  const byName = /the picture is 23\.976 fps, 24 by name: Facebook documents 24 to 60 fps and doesn't say whether 23\.976 counts; a constant 30 fps copy is safe: ffmpeg -i \S+ -vf fps=30 /;
  expect('burn --fps 30: 72 frames at 24000/1001 (1/1000 and 1/90000 s) are 23.976 fps, 24 by name, unverified, a constant 30 fps copy named safe, not "under 24"; a true 24 says neither; 23.9 fps is under 24',
    ptsOf('ntsc24k.mp4').join(' ') === ptsOf('ntsc24ms.mp4').map((x) => x * 90).join(' ') && lows.every((c) => c.code === 0)
    && [0, 1].every((k) => byName.test(lows[k].out) && !/under the 23 or 24/.test(lows[k].out)) && !byName.test(lows[2].out) && !/under the 23 or 24/.test(lows[2].out)
    && /stays 23\.9\d* fps on average, under the 23 or 24/.test(lows[3].out) && !byName.test(lows[3].out), lows.map((c) => c.out).join('\n'));
  // (NTSC's 24 by name is a regular picture on 23.976's grid, every frame within s of it, as social.ts's check reads
  // it, never its span: the 23.976 on a millisecond clock with its last sample 45 ms is still 24 by name (its span
  // read it under), and a true 24 whose last sample lasts 37 ticks of 1/12288 s more is under 24 on its average,
  // 23.976, not 24 by name (its span read it NTSC's))
  ff(['-i', 'ntsc24ms.mp4', '-c', 'copy', '-bsf:v', "setts=duration='if(eq(N\\,71)\\,45\\,DURATION)'", '-video_track_timescale', '1000', '-movflags', '+faststart', 'ntsc24long.mp4']);
  ff(['-i', 'true24.mp4', '-c', 'copy', '-bsf:v', "setts=duration='if(eq(N\\,71)\\,549\\,DURATION)'", '-video_track_timescale', '12288', '-movflags', '+faststart', 'true24long.mp4']);
  const lastPacket = (file: string) => Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', file], { cwd: root, stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/).pop()?.trim();
  const longs = ['ntsc24long', 'true24long'].map((f) => ({ f, last: lastPacket(`${f}.mp4`), b: run(['burn', `${f}.mp4`, '--fps', '30', '--out', `out/${f}.30.mp4`]) }));
  expect('burn --fps 30: NTSC\'s 24 by name is read from every frame on 23.976\'s grid, not the span: a 23.976 whose last sample is 45 ms is 24 by name; a true 24 whose last sample lasts 3 ms more is under 24 on its average, not 24 by name',
    longs[0].last === '2961,45' && longs[1].last === '36352,549' && vs(probe('true24long.mp4'))?.time_base === '1/12288' && longs.every(({ b }) => b.code === 0)
    && byName.test(longs[0].b.out) && !/under the 23 or 24/.test(longs[0].b.out)
    && /stays 23\.976 fps on average, under the 23 or 24/.test(longs[1].b.out) && !byName.test(longs[1].b.out), longs.map(({ f, last, b }) => `${f} (last packet ${last}):\n${b.out}`).join('\n'));
  // (5: a lower cap doesn't pass a download cut short: the one-second 60 fps file cut just before packet 48 (its index
  // still 60 frames, its packets to 0.800 s) and just before packet 59 are refused by burn --fps 30 before anything is
  // written, in their own frames, as an uncapped burn refuses them; check fails both, the stream's length against its
  // packets'. It once wrote 24 frames, 0.800 s. The whole file at --fps 30 writes 30)
  writeFileSync(path.join(root, 'cut48.mp4'), readFileSync(path.join(root, 'whole60.mp4')).subarray(0, w60[48]?.[2] ?? 0));
  const c48p = packets60('cut48.mp4');
  const t48 = ['cut48', 'cut60'].map((f) => ({ f, b: run(['burn', `${f}.mp4`, '--fps', '30', '--out', `out/${f}.30.mp4`]), c: run(['check', `${f}.mp4`]) }));
  const w30 = run(['burn', 'whole60.mp4', '--fps', '30', '--out', 'out/whole60.30.mp4']);
  expect('burn --fps 30 and check: a download cut short before packet 48 (index 60 frames, packets to 0.800 s) or before packet 59 is refused by burn --fps 30 before anything is written (exit 1), and check fails it; the whole file at --fps 30 writes 30 frames',
    c48p.length === 48 && +vs(probe('cut48.mp4'))?.nb_frames === 60 && c48p[47]?.[0] + c48p[47]?.[1] === 800
    && t48.every(({ f, b, c }) => b.code === 1 && new RegExp(`${f}\\.mp4: its stream says 1\\.000 s \\(60 frames at 60/1 fps\\) and its packets hold`).test(b.out)
      && !existsSync(path.join(root, 'out', `${f}.30.mp4`)) && !leftIn('out')
      && c.code === 1 && /FAIL  the stream says 1\.000 s, its packets reach 0\.(800|98\d) s: a download cut short\?/.test(c.out))
    && w30.code === 0 && ptsOf('out/whole60.30.mp4').length === 30, `${t48.map(({ b, c }) => `${b.out}\n${c.out}`).join('\n')}\n${w30.out}`);
  // (one rule for a download cut short, social.ts's check's too (shortOfStream): the stream's duration half a frame or
  // more past what its packets reach, in ticks of its clock, a frame the median gap between frames. The two copies run
  // side by side on the same packets cut short counted slots at different rates and disagreed: 120 fps jittered by up
  // to 3 ms on a millisecond clock, its 25th and last frame cut away (0.206 s said, 0.198 held), was whole here (its
  // length at the 60 fps a variable rate is cut at rounding to the same frames either way) and short to social.ts. And
  // the rule against both: a steady 30 fps on a 1/75 s clock (gaps of 3 and 2 ticks), its last frame of 2 ticks cut
  // away, says 1 tick past its last frame's whole slot (2.5 ticks rounded half up, wherever the search for its period
  // lands), 0.4 of a frame: no frame missing, where both refused it, its length's frames at 30 rounding apart)
  /** Frames at these ticks of a 1/hz s clock, no B-frames, the index at the front; `rate`, the source's, sets how long
   *  the last sample lasts. And the same file cut before its last packet's bytes, as a download cut short leaves it. */
  const atTicks = (name: string, hz: number, rate: string, ts: number[]) => ff(['-f', 'lavfi', '-i', `testsrc2=s=64x64:r=${rate}:d=10`, '-vf', `settb=1/${hz},setpts='${ts.reduceRight((e, t, k) => (k === ts.length - 1 ? String(t) : `if(eq(N\\,${k})\\,${t}\\,${e})`), '')}'`,
    '-fps_mode', 'passthrough', '-enc_time_base', `1:${hz}`, '-frames:v', String(ts.length), '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', String(hz), '-movflags', '+faststart', name]);
  const cutLast = (whole: string, name: string) => { const p = packets60(whole); writeFileSync(path.join(root, name), readFileSync(path.join(root, whole)).subarray(0, p[p.length - 1]?.[2] ?? 0)); return packets60(name); };
  const jit = [0, -3, 2, -1, 3, -2, 0, 1, -3, 2, -2, 3, -1, 0, 2, -3, 1, -2, 3, 0, -1, 2, -3, 1, -2], j120 = jit.map((x, k) => Math.round(k * 1000 / 120) + x);
  const ts75 = Array.from({ length: 41 }, (_, k) => Math.round(2.5 * k + 0.4));
  atTicks('jit120-whole.mp4', 1000, '120', j120); atTicks('t75-whole.mp4', 75, '75/2', ts75);
  const [jitPkts, t75Pkts] = [cutLast('jit120-whole.mp4', 'jit120.mp4'), cutLast('t75-whole.mp4', 't75.mp4')];
  const cutFixtures = jitPkts.map((p) => p[0]).join(' ') === j120.slice(0, 24).join(' ') && packets60('jit120-whole.mp4')[24]?.join(',').startsWith('198,8,') && vs(probe('jit120.mp4'))?.duration === '0.206000'
    && t75Pkts.map((p) => p[0]).join(' ') === ts75.slice(0, 40).join(' ') && packets60('t75-whole.mp4')[40]?.join(',').startsWith('100,2,') && vs(probe('t75.mp4'))?.time_base === '1/75' && vs(probe('t75.mp4'))?.duration === '1.360000';
  const [jitCheck, jitBurn, t75Check, t75Burn] = [run(['check', 'jit120.mp4']), run(['burn', 'jit120.mp4', '--out', 'out/jit120.mp4']), run(['check', 't75.mp4']), run(['burn', 't75.mp4', '--out', 'out/t75.mp4'])];
  expect('check and burn: 120 fps jittered by up to 3 ms on a millisecond clock, its last frame cut away, is a download cut short (25 frames said, 24 held), as social.ts reads it; a steady 30 fps on a 1/75 s clock whose stream says 1 tick past its last frame\'s whole slot is not, and burn writes its 40 frames',
    cutFixtures && jitCheck.code === 1 && /FAIL  the stream says 0\.206 s, its packets reach 0\.198 s: a download cut short\? \(25 frames at [\d/]+ fps said, 24 held/.test(jitCheck.out)
    && jitBurn.code === 1 && /jit120\.mp4: its stream says 0\.206 s \(25 frames at [\d/]+ fps\) and its packets hold 0\.198 s \(24 frames\): the file is short of what it says, its last frame missing/.test(jitBurn.out) && !existsSync(path.join(root, 'out', 'jit120.mp4'))
    && !/download cut short|short of what it says/.test(t75Check.out) && t75Burn.code === 0 && ptsOf('out/t75.mp4').length === 40,
    `${jitPkts.slice(-2).join(' ')} (${jitPkts.length} packets); ${t75Pkts.slice(-2).join(' ')} (${t75Pkts.length} packets)\n${jitCheck.out}\n${jitBurn.out}\n${t75Check.out}\n${t75Burn.out}`);
  // (6: a cap that is the picture's own rate keeps its last picture: 60 frames at 30 fps on 1/15360 s, red, the last
  // white and its sample 128 ticks, frames 20 and 40 moved 40 ticks later: burn --fps 30 writes the 60 an uncapped
  // burn does, ending white; it once rounded 1.975 s to 59 and ended red)
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=180x320:r=30:d=2', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,59)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '15360', 'red30.mp4']);
  ff(['-i', 'red30.mp4', '-c', 'copy', '-bsf:v', "setts=pts='PTS+40*(eq(N\\,20)+eq(N\\,40))':dts='DTS+40*(eq(N\\,20)+eq(N\\,40))':duration='if(eq(N\\,59)\\,128\\,DURATION)'", 'red2040.mp4']);
  const p2040 = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', 'red2040.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString()
    .split(/\r?\n/).filter((l) => /\d/.test(l)).map((l) => l.split(',').map(Number)).sort((a, b) => a[0] - b[0]);
  r = run(['burn', 'red2040.mp4', '--fps', '30', '--out', 'out/red2040.30.mp4']);
  const r2040 = shown('out/red2040.30.mp4');
  expect('burn --fps 30: 60 frames at 30 fps (1/15360 s, the last sample 128 ticks, frames 20 and 40 40 ticks late) at a cap that is their own rate are 60, the last white (its decoded luma), as uncapped',
    p2040.length === 60 && p2040[20]?.[0] === 10280 && p2040[40]?.[0] === 20520 && p2040[59]?.[0] === 30208 && p2040[59]?.[1] === 128
    && r.code === 0 && r2040.length === 60 && r2040[59]?.luma > 200 && r2040.slice(0, 59).every((q) => q.luma < 120) && /, 60 frames$/m.test(r.out),
    `${r.out}\n${r2040.length} frames, the last's luma ${r2040[r2040.length - 1]?.luma}`);
  // (9: captions refuses a cue that ends before it starts, or one out of order, naming it, nothing written: a clipped
  // translation once wrote 00:00:00,217 --> 00:00:00,150 and captions kept the cues around it)
  write('backward.srt', '1\n00:00:00,000 --> 00:00:00,150\nWe\n\n2\n00:00:00,217 --> 00:00:00,150\nhemos preparado\n\n3\n00:00:00,300 --> 00:00:01,000\nuna sorpresa.\n');
  write('unordered.srt', '1\n00:00:01,000 --> 00:00:02,000\nSecond.\n\n2\n00:00:00,000 --> 00:00:00,800\nFirst.\n');
  const cbk = run(['captions', 'backward.srt', '--out', 'out/backward.ass']), cun = run(['captions', 'unordered.srt', '--out', 'out/unordered.ass']);
  expect('captions: a cue that ends before it starts (00:00:00,217 --> 00:00:00,150), or one that starts before the cue before it, is refused (exit 1), the cue named, nothing written',
    cbk.code === 1 && /backward\.srt: cue 2 \(00:00:00,217 --> 00:00:00,150\) ends before it starts/.test(cbk.out) && !existsSync(path.join(root, 'out', 'backward.ass'))
    && cun.code === 1 && /unordered\.srt: cue 2 \(00:00:00,000 --> 00:00:00,800\) starts before the cue before it \(cue 1/.test(cun.out) && !existsSync(path.join(root, 'out', 'unordered.ass')),
    `${cbk.out}\n${cun.out}`);
  // (10: a project's fps as it declares it: 29.97 is 2997/100, the engine's frame k at k / 29.97, not 30000/1001. A 12 s
  // project, "First." from 9 s to 300/29.97, "Second." from there to 11: --from 10.2 --to 10.6 is "Second." alone from
  // 10.01001001001001 (frame 300), and those bounds read back by snap and handed to subtitles.ts --vertical are
  // "Second." alone; 30000/1001's 10.01 once let "First." in)
  const dec = path.join('videos', 'dec');
  write(path.join(dec, 'video.json'), JSON.stringify({ fps: 29.97, duration: 12 }));
  write(path.join(dec, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'First.', words: [W('First.', 9, 300 / 29.97)] }, { text: 'Second.', words: [W('Second.', 300 / 29.97, 11)] }] }));
  r = run(['snap', '--video', 'dec', '--from', '10.2', '--to', '10.6', '--json']);
  j = json(r.out);
  const decBack = json(run(['snap', '--video', 'dec', '--from', String(j.from), '--to', String(j.to), '--json']).out);
  const subs10 = run(['--words', path.join(dec, 'data', 'words.json'), '--lang', 'en', '--vertical', '--from', String(j.from), '--to', String(j.to), '--out', 'dec-en.srt'], SUBS);
  const srt10 = existsSync(path.join(root, 'dec-en.srt')) ? readFileSync(path.join(root, 'dec-en.srt'), 'utf8') : '';
  expect('snap --video at fps 29.97 (2997/100, as the engine places frames): "Second." alone, [300, 341) from 10.01001001001001; read back by snap, and handed to subtitles.ts --vertical, "Second." alone',
    r.code === 0 && j.fps === '2997/100' && j.range?.first === 300 && j.range?.end === 341 && j.from === 10.01001001001001 && j.from === 300 / 29.97 && j.to === 341 * 100 / 2997 && j.text === 'Second.'
    && decBack.range?.first === 300 && decBack.range?.end === 341 && decBack.text === 'Second.' && subs10.code === 0 && /Second\./.test(srt10) && !/First/.test(srt10),
    `${r.out}\n${JSON.stringify(decBack)}\n${subs10.out}\n${srt10}`);
  // (11: a silent selection rounds inward, inside its pause: at 30 fps, "First." 0.1-0.215 s and "Second." 0.715-1.1,
  // 0.22 to 0.71 is [7, 21), no word, where [6, 22) took in the end of one and the start of the other; handed to
  // subtitles.ts --vertical it captions nothing, and read back by snap it is [7, 21) again)
  write('pause-words.json', JSON.stringify({ lines: [{ text: 'First.', words: [W('First.', 0.1, 0.215)] }, { text: 'Second.', words: [W('Second.', 0.715, 1.1)] }] }));
  r = run(['snap', '--words', 'pause-words.json', '--fps', '30', '--from', '0.22', '--to', '0.71', '--json']);
  j = json(r.out);
  const pauseBack = json(run(['snap', '--words', 'pause-words.json', '--fps', '30', '--from', String(j.from), '--to', String(j.to), '--json']).out);
  const subs11 = run(['--words', 'pause-words.json', '--lang', 'en', '--vertical', '--from', String(j.from), '--to', String(j.to), '--out', 'pause-en.srt'], SUBS);
  const srt11 = existsSync(path.join(root, 'pause-en.srt')) ? readFileSync(path.join(root, 'pause-en.srt'), 'utf8') : '';
  expect('snap: a silent selection (0.22 to 0.71 s at 30 fps, between words ending at 0.215 and starting at 0.715) is [7, 21), no word; handed to subtitles.ts --vertical, no caption; read back by snap, [7, 21) again',
    r.code === 0 && j.range?.first === 7 && j.range?.end === 21 && j.words === 0 && j.text === '' && pauseBack.range?.first === 7 && pauseBack.range?.end === 21 && pauseBack.words === 0
    && subs11.code === 0 && !/First|Second/.test(srt11), `${r.out}\n${JSON.stringify(pauseBack)}\n${subs11.out}\n${srt11}`);
  // (12: with --media, a word across the picture's end is cut to it whatever follows: a 2 s picture with 3 s of sound,
  // "Last." 1.8-2.8 s and no word after it; --from 1.7 --to 2 doesn't cut it, its end is 2 s, said)
  write('cross-words.json', JSON.stringify({ lines: [{ words: [W('Last.', 1.8, 2.8)] }] }));
  r = run(['snap', '--words', 'cross-words.json', '--media', 'pic2snd3.mp4', '--from', '1.7', '--to', '2', '--json']);
  j = json(r.out);
  expect('snap --media: "Last." at 1.8-2.8 s under a 2 s picture, no word after it, is cut to the picture\'s end: --to 2 doesn\'t cut it, the word before the end ends at 2 s, said',
    r.code === 0 && j.text === 'Last.' && j.edges?.to?.lastBefore === 2 && !/cuts the word/.test(j.edges?.to?.why ?? '') && j.range?.end === 60
    && (j.notes ?? []).some((x: string) => /^"Last\." \(1\.800-2\.800 s\) runs past the picture's end \(2\.000 s/.test(x)), r.out);
  // (codex's thirteenth review of 4ed492d. 1: no mode writes in a source video's folder, videos/<video>/, but in its
  // shorts/ folder: a short leaves the original as it was. audio --video v --lang es --out videos/v/audio/mix.wav once
  // wrote the dub's stretch over the original's mix. That, a new file there, a stretch of the dub's track written
  // beside it, a burn of a render in that folder and shots' frames there are refused (exit 2), nothing written, out/v/
  // shorts/<name>/ named; videos/v/shorts/ takes a short's file)
  status(row(['translation yes', 'blocks 1/1', 'voice test passed', 'heard yes', '10/100 credits']));
  const mixFile = path.join(root, v, 'audio', 'mix.wav'), mixBytes = readFileSync(mixFile);
  ff(['-f', 'lavfi', '-i', 'color=c=0x404040:s=64x64:r=30:d=0.5', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', path.join(v, 'render.mp4')]);
  const original = [
    { o: 'videos/v/audio/mix.wav', r: run(['audio', '--video', 'v', '--lang', 'es', '--from', '0', '--to', '1', '--out', 'videos/v/audio/mix.wav'], KIT) },
    { o: 'videos/v/clip.es.wav', r: run(['audio', '--video', 'v', '--lang', 'es', '--from', '0', '--to', '1', '--out', 'videos/v/clip.es.wav'], KIT) },
    { o: 'videos/v/languages/es/clip.wav', r: run(['audio', '--media', 'videos/v/languages/es/mix.wav', '--from', '0', '--to', '1', '--out', 'videos/v/languages/es/clip.wav']) },
    { o: 'videos/v/render.short.mp4', r: run(['burn', 'videos/v/render.mp4', '--out', 'videos/v/render.short.mp4']) },
    { o: 'videos/v/shots', r: run(['shots', 'videos/v/render.mp4', '--out', 'videos/v/shots']) },
    // (a name in another case is the same folder where the file system says so)
    ...(process.platform === 'win32' ? [{ o: 'Videos/V/clip.es.wav', r: run(['audio', '--video', 'v', '--lang', 'es', '--from', '0', '--to', '1', '--out', 'Videos/V/clip.es.wav'], KIT) }] : []),
  ];
  const inV = (o: string) => new RegExp(`--out ${o.replace(/\./g, '\\.')} is inside videos/v/, the original video's folder, which a short leaves as it was \\(only its shorts/ folder takes the short's record and captions\\): write it to out/v/shorts/<name>/`);
  const mixKept = Buffer.compare(readFileSync(mixFile), mixBytes) === 0;
  const inShorts = run(['audio', '--video', 'v', '--lang', 'es', '--from', '1', '--to', '3', '--out', 'videos/v/shorts/s1/audio.es.wav'], KIT);
  const shortsWritten = existsSync(path.join(root, v, 'shorts', 's1', 'audio.es.wav'));
  expect('audio, burn and shots: nothing is written in a source video\'s folder but its shorts/ folder (exit 2, out/v/shorts/<name>/ named): the original\'s mix.wav left as it was, no new file there, beside its dub\'s track, beside a render or its frames; videos/v/shorts/s1/ takes the short\'s audio',
    original.every(({ o, r }) => r.code === 2 && inV(o).test(r.out)) && mixKept
    && !['clip.es.wav', 'languages/es/clip.wav', 'render.short.mp4', 'shots'].some((f) => existsSync(path.join(root, v, f))) && !leftIn(v)
    && inShorts.code === 0 && shortsWritten, `${original.map(({ o, r }) => `${o}: exit ${r.code}\n${r.out}`).join('\n')}\nmix.wav kept: ${mixKept}\n${inShorts.out}`);
  // (put back, should any have been written, so the tests after these see the project as it was)
  writeFileSync(mixFile, mixBytes);
  for (const f of ['clip.es.wav', 'languages/es/clip.wav', 'render.mp4', 'render.short.mp4', 'shots', 'shorts']) rmSync(path.join(root, v, f), { recursive: true, force: true });
  // (2 and 3: a variable rate made constant shows at each frame's time the frame on screen then, its first frame
  // first, its sound to the edge it picked and silence after. 12 s at 64x64 whose first five frames come 1/120 s apart,
  // then one every 5/120 s (24.4 fps on average, made 24), frame 2 (at 0.0167 s) white, a click at 0.425-0.429 s: cut
  // 0.0167 to 0.4167 is 10 frames at 24 fps, to 0.4333 s, the first white (the fps filter's rounding once took frame 3
  // for it) and no click (the sound once ran past the edge to 0.4333 s); and edges there whose frames make no whole
  // frame at 24 fps, 0.0083 to 0.0167 s, are refused by snap, which once gave 0 frames)
  ff(['-f', 'lavfi', '-i', 'color=c=0x202020:s=64x64:r=120:d=12', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.425,0.429),0.8*sin(2*PI*2000*t),0)':s=48000:d=12",
    '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,2)',select='lt(n,5)+not(mod(n,5))'", '-fps_mode', 'passthrough',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-shortest', 'open120.mov']);
  const o120p = probe('open120.mov'), o120v = vs(o120p);
  const open120 = o120v?.r_frame_rate === '120/1' && o120v?.time_base === '1/15360' && ptsOf('open120.mov').slice(0, 7).join(' ') === '0 128 256 384 512 640 1280';
  r = run(['cut', 'open120.mov', '--from', '0.0167', '--to', '0.41667', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/open120.cut.mp4']);
  const c120 = shown('out/open120.cut.mp4'), x120 = pcm('out/open120.cut.mp4'), peak120 = x120.reduce((s, q) => Math.max(s, Math.abs(q)), 0);
  expect('cut: a variable rate (five frames 1/120 s apart, then 24.4 fps) cut from its white frame at 0.0167 s to 0.4167 s is 10 frames at 24 fps, the first white, its sound to that edge and silence to 0.4333 s, said: the click at 0.425 s left out',
    open120 && r.code === 0 && c120.length === 10 && c120[0]?.luma > 200 && c120.slice(1).every((q) => q.luma < 60) && x120.length === 20000 && peak120 < 0.05
    && /its sound ends at the source's frame edge at 0\.4167 s \(the one nearest --to\), silence after it to the cut's end at 0\.4333 s/.test(r.out),
    `${r.out}\n${c120.map((q) => Math.round(q.luma)).join(' ')}; ${x120.length} samples, peak ${peak120.toFixed(3)}`);
  write('open-words.json', JSON.stringify({ lines: [{ words: [W('A.', 0, 0.005), W('B.', 0.018, 0.3)] }] }));
  r = run(['snap', '--words', 'open-words.json', '--media', 'open120.mov', '--from', '0.006', '--to', '0.015', '--json']);
  expect('snap --media: edges whose frames (1 to 2, 1/120 s apart) make no whole frame at the 24 fps cut makes are refused (exit 2), widen the range said',
    r.code === 2 && /--from 0\.006 --to 0\.015: the frames there \(0\.0083\d* to 0\.0166\d* s, the source's frames 1 to 2, timestamps 128 up to 256 in 1\/15360 s; 0 frames once made a constant 24\/1 fps\) make no whole frame at the constant 24\/1 fps cut makes the picture, so there is nothing to cut: widen the range/.test(r.out), r.out);
  // (a picture capped below its rate shows at each slot's time the frame on screen then: 120 fps whose frame 0 is
  // white starts white at --fps 30, frames 0, 4, 8 ..., where the fps filter's rounding once started at frame 1; a
  // steady 50 fps at 30 is frames 0 1 3 5 6 8 ... (those on screen at k / 30, not at (k + 0.5) / 30), and 60 fps on a
  // millisecond clock its even frames, which its rounded timestamps once made 0 2 5 6 8 11 ...)
  ff(['-f', 'lavfi', '-i', 'color=c=0x202020:s=64x64:r=120:d=0.5', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,0)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '15360', 'first120.mp4']);
  const n50 = ['50', '1000'], n60 = ['60', '1000'];
  for (const [fps, hz] of [n50, n60]) ff(['-f', 'lavfi', '-i', `color=c=black:s=64x64:r=${fps}:d=0.5`, '-vf', "geq=lum='16+7*N':cb=128:cr=128", '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', hz, '-movflags', '+faststart', `index${fps}.mp4`]);
  const rf = run(['burn', 'first120.mp4', '--fps', '30', '--out', 'out/first120.30.mp4']), f120 = shown('out/first120.30.mp4');
  const r50 = run(['burn', 'index50.mp4', '--fps', '30', '--out', 'out/index50.30.mp4']), r60 = run(['burn', 'index60.mp4', '--fps', '30', '--out', 'out/index60.30.mp4']);
  /** The source frame each frame of a file is, by its luma (16 + 7 * the frame's number, read from its Y plane). */
  const which = (file: string) => {
    if (!existsSync(path.join(root, file))) return '';
    const b = new Uint8Array(ff(['-i', file, '-fps_mode', 'passthrough', '-vf', 'scale=1:1:flags=neighbor', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-']).stdout);
    return Array.from({ length: Math.floor(b.length / 3) }, (_, k) => Math.round((b[3 * k] - 16) / 7)).join(' ');
  };
  expect('burn --fps 30: each slot the frame on screen at its time: 120 fps starting white starts white (15 frames); a steady 50 fps is frames 0 1 3 5 6 8 ..., 60 fps on a millisecond clock its even frames',
    rf.code === 0 && f120.length === 15 && f120[0]?.luma > 200 && f120.slice(1).every((q) => q.luma < 60)
    && r50.code === 0 && which('out/index50.30.mp4') === '0 1 3 5 6 8 10 11 13 15 16 18 20 21 23' && r60.code === 0 && which('out/index60.30.mp4') === '0 2 4 6 8 10 12 14 16 18 20 22 24 26 28',
    `${rf.out}\n${f120.map((q) => Math.round(q.luma)).join(' ')}\n${which('out/index50.30.mp4')}\n${which('out/index60.30.mp4')}`);
  // (4: every read of the picture names the stream media() chose: a file whose first picture (64x64, a test pattern
  // then colour bars, cut at 1 s) is followed by a larger black one marked as the default, which ffmpeg picks on its
  // own: check's frames, shots' scores and the sheet once read the black one, and found its frames black and no cut)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=1', '-f', 'lavfi', '-i', 'smptehdbars=s=64x64:r=30:d=1', '-f', 'lavfi', '-i', 'color=c=black:s=128x128:r=30:d=2',
    '-filter_complex', '[0][1]concat=n=2:v=1[p]', '-map', '[p]', '-map', '2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-disposition:v:0', '0', '-disposition:v:1', 'default', '-movflags', '+faststart', 'two.mp4']);
  const tw = probe('two.mp4').streams ?? [];
  const twoFixture = tw.length === 2 && tw[0].width === 64 && tw[1].width === 128 && tw[0].disposition?.default === 0 && tw[1].disposition?.default === 1;
  const twc = run(['check', 'two.mp4']), tws = run(['shots', 'two.mp4', '--out', 'out/two-shots']), twh = run(['sheet', 'two.mp4', '--n', '1', '--out', 'out/two-sheet.png']);
  const twk = run(['cut', 'two.mp4', '--from', '0', '--to', '2', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/two.cut.mp4']), twb = run(['burn', 'two.mp4', '--out', 'out/two.burn.mp4']);
  const tile = existsSync(path.join(root, 'out', 'two-sheet.png')) ? gray('out/two-sheet.png', 0, 'crop=40:40:20:40,scale=1:1')[0] : 0;
  const twCut = shown('out/two.cut.mp4'), twBurn = shown('out/two.burn.mp4');
  expect('check, shots, sheet, cut and burn: a file with a second, larger picture marked default read in the first, as media() chose it: its frames not black, its cut at 1 s found, the sheet\'s frame not black, cut and burn 64x64',
    twoFixture && /ok    first frame isn't black/.test(twc.out) && /ok    last frame isn't black/.test(twc.out) && tws.code === 0 && /: 2 shots, 1 cut/.test(tws.out)
    && twh.code === 0 && tile > 40 && twk.code === 0 && twCut.length === 60 && twCut[0]?.luma > 40 && twb.code === 0 && vs(probe('out/two.burn.mp4'))?.width === 64 && twBurn[0]?.luma > 40,
    `${twc.out}\n${tws.out}\n${twh.out} tile ${tile}\n${twk.out}\n${twb.out}`);
  // (5: a download cut to its first packet: the one-second 60 fps file (its index 60 frames, 1 s) cut before packet 1
  // holds one frame, 17 ms. A single frame has no gap between frames to read, so the rule once passed it: it is short
  // by its stream's frame count, refused by burn and cut (exit 1) and failed by check. A picture of one frame that says
  // one frame passes and burns)
  writeFileSync(path.join(root, 'cut1.mp4'), readFileSync(path.join(root, 'whole60.mp4')).subarray(0, w60[1]?.[2] ?? 0));
  ff(['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=60', '-frames:v', '1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'one60.mp4']);
  const c1p = packets60('cut1.mp4');
  const onePacket = c1p.length === 1 && +vs(probe('cut1.mp4'))?.nb_frames === 60 && vs(probe('cut1.mp4'))?.duration === '1.000000' && +vs(probe('one60.mp4'))?.nb_frames === 1;
  const [c1c, c1b, c1k, o1c, o1b] = [run(['check', 'cut1.mp4']), run(['burn', 'cut1.mp4', '--out', 'out/cut1.mp4']), run(['cut', 'cut1.mp4', '--from', '0', '--to', '1', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/cut1.cut.mp4']),
    run(['check', 'one60.mp4']), run(['burn', 'one60.mp4', '--out', 'out/one60.mp4'])];
  const short1 = /cut1\.mp4: its stream says 1\.000 s \(60 frames at 60\/1 fps\) and its packets hold 0\.017 s \(1 frame\): the file is short of what it says, its last frames missing \(a download cut short\?\)/;
  expect('check, burn and cut: a download cut to its first packet (60 frames said, one held) is short by its stream\'s frame count: refused (exit 1), nothing written, and failed by check; a one-frame picture that says one frame passes and burns',
    onePacket && c1c.code === 1 && /FAIL  the stream says 1\.000 s, its packets reach 0\.017 s: a download cut short\? \(60 frames at 60\/1 fps said, 1 held/.test(c1c.out)
    && c1b.code === 1 && short1.test(c1b.out) && c1k.code === 1 && short1.test(c1k.out) && !['cut1.mp4', 'cut1.cut.mp4'].some((f) => existsSync(path.join(root, 'out', f))) && !leftIn('out')
    && !/download cut short|FAIL/.test(o1c.out) && o1b.code === 0 && ptsOf('out/one60.mp4').length === 1,
    `${c1p.join(' ')}\n${c1c.out}\n${c1b.out}\n${c1k.out}\n${o1c.out}\n${o1b.out}`);
  // (6: an SRT's text keeps its < and >: only SubRip's tags (<b> <i> <u> <s>, <font ...>, any case) are tags, <i> and
  // <b> ASS's own; x < 3 and y > 0 once came out "x  0". A brace or backslash stays text: {braces} escaped, an SSA
  // override ({\an8}) left out, and C:\new folder\Nope \h a word joiner after each backslash, where libass read a space,
  // a line break and a hard space. A WebVTT's tags are all tags (<v Bob>, <c.loud>) and its entities text (&lt;b&gt;
  // is <b>, not bold). words reads the same text)
  write('brackets.srt', '1\n00:00:00,200 --> 00:00:01,400\nx < 3 and y > 0, <i>said</i> <font color="#ffcc00">she</font>\n\n2\n00:00:01,500 --> 00:00:02,800\n{\\an8}C:\\new folder\\Nope \\h <B>bold</B> <s>struck</s> {braces}\n');
  write('brackets.vtt', 'WEBVTT\n\n00:00:00.200 --> 00:00:01.400 align:start\n<v Bob>x &lt; 3 &amp;&amp; <c.loud>y</c> &gt; 0</v> <i>said</i> &lt;b&gt;\n');
  const [bs, bv, bw] = [run(['captions', 'brackets.srt', '--out', 'out/brackets.ass']), run(['captions', 'brackets.vtt', '--out', 'out/brackets-vtt.ass']), run(['words', 'brackets.srt', '--out', 'brackets.words.json'])];
  const said = (file: string) => (existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), 'utf8') : '').split(/\r?\n/).filter((l) => l.startsWith('Dialogue:')).map((l) => l.split(',').slice(9).join(','));
  const [sassL, vassL] = [said('out/brackets.ass'), said('out/brackets-vtt.ass')];
  const bwj = existsSync(path.join(root, 'brackets.words.json')) ? JSON.stringify(json(readFileSync(path.join(root, 'brackets.words.json'), 'utf8'))) : '';
  const joiner = '\u2060';
  expect('captions and words: an SRT\'s < and > stay text, its <i> <b> ASS\'s own and its <font> <s> left out, its braces and backslashes text (C:\\new no line break); a WebVTT\'s tags left out and its entities text',
    bs.code === 0 && sassL[0] === 'x < 3 and y > 0, {\\i1}said{\\i0} she' && sassL[1] === `C:\\${joiner}new folder\\${joiner}Nope \\${joiner}h {\\b1}bold{\\b0} struck \\{braces\\}`
    && bv.code === 0 && vassL[0] === 'x < 3 && y > 0 {\\i1}said{\\i0} <b>' && bw.code === 0 && bwj.includes('x < 3 and y > 0, said she'),
    `${bs.out}\n${JSON.stringify(sassL)}\n${bv.out}\n${JSON.stringify(vassL)}\n${bw.out}\n${bwj.slice(0, 400)}`);
  // (7: a cue that rounds to no length in ASS's hundredths of a second (1.001 to 1.004 s) is refused (exit 1), named,
  // nothing written: it was written from 0:00:01.00 to 0:00:01.00, and never shown)
  write('blink.srt', '1\n00:00:00,000 --> 00:00:01,000\nFirst.\n\n2\n00:00:01,001 --> 00:00:01,004\nblink\n');
  r = run(['captions', 'blink.srt', '--out', 'out/blink.ass']);
  expect('captions: a cue 1.001 to 1.004 s, no hundredth of a second in ASS, is refused (exit 1), the cue and its ASS times named, nothing written',
    r.code === 1 && /blink\.srt: cue 2 \(00:00:01,001 --> 00:00:01,004\) is 0:00:01\.00 to 0:00:01\.00 in ASS, which times captions to a hundredth of a second: it would never show, so nothing is written\. Make it a hundredth of a second long or more, or fix that cue/.test(r.out)
    && !existsSync(path.join(root, 'out', 'blink.ass')), r.out);
  // (codex's review of 2bb0ae8. 1: every project video folder is kept, videos/<x>/ with a video.json, whatever is read:
  // audio from a render of the short in out/ (nothing read in videos/) once replaced the original's mix. 2: by its
  // name and where a link leads: videos/j a junction to a folder outside videos/, videos/k/shorts a junction to
  // videos/k/audio, and out/jx a junction into videos/v/audio each let it replace a mix; a shorts/ folder that is
  // itself still takes a file, through videos/j too)
  const mixBefore = readFileSync(path.join(root, v, 'audio', 'mix.wav'));
  mkdirSync(path.join(root, 'out', 'v', 'shorts', 's1'), { recursive: true });
  copyFileSync(path.join(root, 'flash30.mp4'), path.join(root, 'out', 'v', 'shorts', 's1', 'picture.mp4'));
  const project = (dir: string) => {
    write(path.join(dir, 'video.json'), JSON.stringify({ fps: 30, duration: 12, audio: 'audio/mix.wav' }));
    mkdirSync(path.join(root, dir, 'audio'), { recursive: true });
    mkdirSync(path.join(root, dir, 'languages', 'es'), { recursive: true });
    copyFileSync(path.join(root, v, 'audio', 'mix.wav'), path.join(root, dir, 'audio', 'mix.wav'));
    copyFileSync(path.join(root, v, 'languages', 'es', 'mix.wav'), path.join(root, dir, 'languages', 'es', 'mix.wav'));
  };
  project(path.join('elsewhere', 'j'));
  project(path.join('videos', 'k'));
  // (junctions on Windows, which need no administrator; folder links elsewhere)
  symlinkSync(path.join(root, 'elsewhere', 'j'), path.join(root, 'videos', 'j'), 'junction');
  symlinkSync(path.join(root, 'videos', 'k', 'audio'), path.join(root, 'videos', 'k', 'shorts'), 'junction');
  symlinkSync(path.join(root, v, 'audio'), path.join(root, 'out', 'jx'), 'junction');
  const jMix = readFileSync(path.join(root, 'elsewhere', 'j', 'audio', 'mix.wav')), kMix = readFileSync(path.join(root, 'videos', 'k', 'audio', 'mix.wav'));
  const throughLinks = [
    { o: 'videos/v/audio/mix.wav', why: 'only its shorts/ folder takes the short\'s record and captions', r: run(['audio', '--media', 'out/v/shorts/s1/picture.mp4', '--from', '0', '--to', '1', '--out', 'videos/v/audio/mix.wav']) },
    { o: 'videos/j/audio/mix.wav', why: 'only its shorts/ folder takes the short\'s record and captions', r: run(['audio', '--media', 'videos/j/languages/es/mix.wav', '--from', '0', '--to', '1', '--out', 'videos/j/audio/mix.wav']) },
    { o: 'videos/k/audio/mix.wav', why: 'only its shorts/ folder takes the short\'s record and captions', r: run(['audio', '--media', 'videos/k/languages/es/mix.wav', '--from', '0', '--to', '1', '--out', 'videos/k/audio/mix.wav']) },
    { o: 'videos/k/shorts/mix.wav', why: 'its shorts/ folder is a link to videos/k/audio, so it is kept as the rest is', r: run(['audio', '--media', 'videos/k/languages/es/mix.wav', '--from', '0', '--to', '1', '--out', 'videos/k/shorts/mix.wav']) },
    { o: 'out/jx/mix.wav', why: 'only its shorts/ folder takes the short\'s record and captions', r: run(['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'out/jx/mix.wav']) },
  ];
  const refusedAt = (o: string, why: string) => {
    const x = /^videos\/(\w+)\//.exec(o)?.[1] ?? 'v', via = o.startsWith('out/') ? ` through a link \\(it lands in videos/v/audio/mix\\.wav\\)` : '';
    return new RegExp(`--out ${o.replace(/\./g, '\\.')} is inside videos/${x}/${via}, the original video's folder, which a short leaves as it was \\(${why.replace(/[.()/]/g, (c) => '\\' + c)}\\): write it to out/${x}/shorts/<name>/`);
  };
  const jShort = run(['audio', '--media', 'videos/j/languages/es/mix.wav', '--from', '0', '--to', '1', '--out', 'videos/j/shorts/s1/clip.wav']);
  const mixesKept = Buffer.compare(readFileSync(path.join(root, v, 'audio', 'mix.wav')), mixBefore) === 0 && Buffer.compare(readFileSync(path.join(root, 'elsewhere', 'j', 'audio', 'mix.wav')), jMix) === 0
    && Buffer.compare(readFileSync(path.join(root, 'videos', 'k', 'audio', 'mix.wav')), kMix) === 0;
  expect('audio: every project video folder is kept, whatever is read (a render of the short in out/), by its name and through a link (a junction to a folder outside videos/, a shorts/ junction to the audio folder, a junction in out/ into one): refused (exit 2), every mix as it was; a shorts/ folder that is itself takes a file, through the junction too',
    throughLinks.every(({ o, why, r }) => r.code === 2 && refusedAt(o, why).test(r.out)) && mixesKept
    && jShort.code === 0 && existsSync(path.join(root, 'elsewhere', 'j', 'shorts', 's1', 'clip.wav')),
    `${throughLinks.map(({ o, r }) => `${o}: exit ${r.code}\n${r.out}`).join('\n')}\nmixes kept: ${mixesKept}\n${jShort.out}`);
  writeFileSync(path.join(root, v, 'audio', 'mix.wav'), mixBefore);
  for (const l of [path.join('videos', 'j'), path.join('videos', 'k', 'shorts'), path.join('out', 'jx')]) rmSync(path.join(root, l), { force: true });
  for (const d of ['elsewhere', path.join('videos', 'k'), path.join('out', 'v')]) rmSync(path.join(root, d), { recursive: true, force: true });
  // (3: a hard link at an output's name is replaced, and one at an old .part name left alone (no run writes there
  // now), never written through: words over a link to the original's timed words, audio's .part name linked to the
  // original mix, burn's .part name and captions' output linked to another file each once wrote into that file)
  const wordsBefore = readFileSync(path.join(root, v, 'data', 'words.json'));
  mkdirSync(path.join(root, v, 'shorts', 'one'), { recursive: true });
  linkSync(path.join(root, v, 'data', 'words.json'), path.join(root, v, 'shorts', 'one', 'words.json'));
  mkdirSync(path.join(root, 'out', 'hl'), { recursive: true });
  linkSync(path.join(root, v, 'audio', 'mix.wav'), path.join(root, 'out', 'hl', 'clip.part.wav'));
  write('precious.bin', 'not to be written\n');
  linkSync(path.join(root, 'precious.bin'), path.join(root, 'out', 'hl', 'b.part.mp4'));
  write('precious2.bin', 'not to be written either\n');
  linkSync(path.join(root, 'precious2.bin'), path.join(root, 'out', 'hl', 'c.ass'));
  const [hw, ha, hb, hc] = [run(['words', 'en.srt', '--out', 'videos/v/shorts/one/words.json']), run(['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'out/hl/clip.wav']),
    run(['burn', 'whole60.mp4', '--out', 'out/hl/b.mp4']), run(['captions', 'en.srt', '--out', 'out/hl/c.ass'])];
  const newWords = existsSync(path.join(root, v, 'shorts', 'one', 'words.json')) ? readFileSync(path.join(root, v, 'shorts', 'one', 'words.json'), 'utf8') : '';
  const kept4 = [Buffer.compare(readFileSync(path.join(root, v, 'data', 'words.json')), wordsBefore) === 0, Buffer.compare(readFileSync(path.join(root, v, 'audio', 'mix.wav')), mixBefore) === 0,
    readFileSync(path.join(root, 'precious.bin'), 'utf8') === 'not to be written\n', readFileSync(path.join(root, 'precious2.bin'), 'utf8') === 'not to be written either\n'];
  const linksKept = kept4.every(Boolean);
  expect('words, audio, burn and captions: a hard link at the output\'s name is replaced, and one at an old .part name is left alone, neither written through: the original\'s words.json and mix.wav and two other files as they were, each output written, nothing of the run\'s left',
    hw.code === 0 && /The quick brown fox/.test(newWords) && ha.code === 0 && existsSync(path.join(root, 'out', 'hl', 'clip.wav')) && hb.code === 0 && existsSync(path.join(root, 'out', 'hl', 'b.mp4'))
    && hc.code === 0 && /^\[Script Info\]/.test(existsSync(path.join(root, 'out', 'hl', 'c.ass')) ? readFileSync(path.join(root, 'out', 'hl', 'c.ass'), 'utf8') : '') && linksKept
    && ['clip.part.wav', 'b.part.mp4'].every((f) => existsSync(path.join(root, 'out', 'hl', f))) && !leftIn('out/hl') && !leftIn(`${v}/shorts/one`),
    `${hw.out}\n${ha.out}\n${hb.out}\n${hc.out}\nkept (words.json, mix.wav, burn's, captions'): ${kept4.join(' ')}`);
  writeFileSync(path.join(root, v, 'data', 'words.json'), wordsBefore);
  writeFileSync(path.join(root, v, 'audio', 'mix.wav'), mixBefore);
  // (4: no video.json, nothing kept: in a folder with no project, a talk under videos/day/ is read and its shots
  // written beside it, as before the rule. 5: a file goes inside shorts/, not in its place: words --out videos/v/shorts
  // once made a file named shorts; shots, whose --out is a folder, may name it)
  const bare = mkdtempSync(path.join(os.tmpdir(), 'audara-shorts-bare-'));
  try {
    mkdirSync(path.join(bare, 'videos', 'day'), { recursive: true });
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', path.join(bare, 'videos', 'day', 'talk.mp4')]);
    const p = Bun.spawnSync(['bun', SCRIPT, 'shots', 'videos/day/talk.mp4', '--out', 'videos/day/talk-delivery/shots'], { cwd: bare, stdout: 'pipe', stderr: 'pipe' });
    const out = p.stdout.toString() + p.stderr.toString();
    const ws = run(['words', 'en.srt', '--out', 'videos/v/shorts']), ss = run(['shots', 'whole60.mp4', '--out', 'videos/v/shorts']);
    expect('shots: under videos/day/ with no video.json (no project) nothing is kept, its shots written beside the talk; words --out videos/v/shorts, a file in that folder\'s place, is refused (exit 2), shots --out videos/v/shorts, a folder, isn\'t',
      p.exitCode === 0 && existsSync(path.join(bare, 'videos', 'day', 'talk-delivery', 'shots', 'shots.json'))
      && ws.code === 2 && refusedAt('videos/v/shorts', 'a file goes inside its shorts/ folder, not in that folder\'s place').test(ws.out)
      && ss.code === 0 && existsSync(path.join(root, v, 'shorts', 'shots.json')), `${out}\n${ws.out}\n${ss.out}`);
  } finally { rmSync(bare, { recursive: true, force: true }); }
  rmSync(path.join(root, v, 'shorts'), { recursive: true, force: true });
  // (6 and 7: frames picked by the source's true time, the end kept whatever picks them. 500 frames at 30 fps on a
  // 1/30 s clock made 29.97, and at 60 on 1/60 s made 59.94, are 500 each: a shift as wide as the clock's slack moved
  // the stream's end and wrote 499, refused. 50 fps on a 1/50 s clock at 30 is frames 0 1 3 5 6 8 ..., as on 1/1000 s,
  // where that shift (10.5 ms) pulled frame 2, at 40 ms, into the slot at 33.3 ms. An opening at 0, 1, 67 and 100 ms,
  // frame 0 white, starts white in cut and burn --fps 30, where a 1 ms shift put the frame at 1 ms on 0)
  for (const [fps, hz] of [['30', '30'], ['60', '60']]) ff(['-f', 'lavfi', '-i', `color=black:s=64x64:r=${fps}`, '-frames:v', '500', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', hz, `f500x${fps}.mp4`]);
  const [b2997, b5994] = [run(['burn', 'f500x30.mp4', '--fps', '29.97', '--out', 'out/f500x30.2997.mp4']), run(['burn', 'f500x60.mp4', '--fps', '59.94', '--out', 'out/f500x60.5994.mp4'])];
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=64x64:r=50:d=0.5', '-vf', "geq=lum='16+7*N':cb=128:cr=128", '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p',
    '-video_track_timescale', '50', '-movflags', '+faststart', 'index50t50.mp4']);
  const r50t50 = run(['burn', 'index50t50.mp4', '--fps', '30', '--out', 'out/index50t50.30.mp4']), r50ms = run(['burn', 'index50.mp4', '--fps', '30', '--out', 'out/index50.30b.mp4']);
  ff(['-f', 'lavfi', '-i', 'color=c=0x202020:s=64x64:r=1000:d=0.3', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,0)',select='eq(n,0)+eq(n,1)+eq(n,67)+gte(n,100)*not(mod(n-100,33))'",
    '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '1000', 'open1ms.mp4']);
  const [oc, ob] = [run(['cut', 'open1ms.mp4', '--from', '0', '--to', '0.3', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/open1ms.cut.mp4']), run(['burn', 'open1ms.mp4', '--fps', '30', '--out', 'out/open1ms.30.mp4'])];
  const [ocf, obf] = [shown('out/open1ms.cut.mp4'), shown('out/open1ms.30.mp4')];
  const opens = ptsOf('open1ms.mp4').slice(0, 4).join(' ') === '0 1 67 100';
  const steps50 = '0 1 3 5 6 8 10 11 13 15 16 18 20 21 23';
  expect('burn and cut: 500 frames at 30 (1/30 s) made 29.97 and at 60 (1/60 s) made 59.94 are 500; 50 fps at 30 is 0 1 3 5 6 8 ... on a 1/50 s and a 1/1000 s clock; an opening at 0, 1, 67, 100 ms starts on its white frame 0',
    b2997.code === 0 && ptsOf('out/f500x30.2997.mp4').length === 500 && b5994.code === 0 && ptsOf('out/f500x60.5994.mp4').length === 500
    && r50t50.code === 0 && which('out/index50t50.30.mp4') === steps50 && r50ms.code === 0 && which('out/index50.30b.mp4') === steps50
    && opens && oc.code === 0 && ocf[0]?.luma > 200 && ocf.slice(1).every((q) => q.luma < 60) && ob.code === 0 && obf[0]?.luma > 200 && obf.slice(1).every((q) => q.luma < 60),
    `${b2997.out}\n${b5994.out}\n${which('out/index50t50.30.mp4')}\n${which('out/index50.30b.mp4')}\n${ptsOf('open1ms.mp4').join(' ')}\n${oc.out}\n${ob.out}\n${ocf.map((q) => Math.round(q.luma)).join(' ')} / ${obf.map((q) => Math.round(q.luma)).join(' ')}`);
  // (8: a cue's times in whole milliseconds, then hundredths, half rounded up: 00:00:00,135 --> 00:00:00,145 is 0.14
  // to 0.15 in ASS, a hundredth long; 0.145 s as a sum of seconds was 14.499999999999998 hundredths, refused)
  write('half.srt', '1\n00:00:00,135 --> 00:00:00,145\nblink\n\n2\n00:00:00,500 --> 00:00:01,000\nThen.\n');
  r = run(['captions', 'half.srt', '--out', 'out/half.ass']);
  const halfAss = existsSync(path.join(root, 'out', 'half.ass')) ? readFileSync(path.join(root, 'out', 'half.ass'), 'utf8') : '';
  expect('captions: 00:00:00,135 --> 00:00:00,145 is 0:00:00.14 to 0:00:00.15 in ASS (whole milliseconds, half a hundredth rounded up), written, not refused',
    r.code === 0 && /^Dialogue: 0,0:00:00\.14,0:00:00\.15,Default,,0,0,0,,blink$/m.test(halfAss) && /^Dialogue: 0,0:00:00\.50,0:00:01\.00,/m.test(halfAss), `${r.out}\n${halfAss.split('\n').filter((l) => l.startsWith('Dialogue')).join('\n')}`);
  {
    // (codex's review of 0b1d3e6. 1: a project's video folder is kept wherever a link from it leads: videos/chain/audio
    // a junction to chained/shared/, its mix there, and out/jc a junction to videos/chain/audio once let out/jc/mix.wav
    // replace the mix, its name in out/ and its place in chained/shared/. Its neighbours, each refused (exit 2), every
    // file as it was: that folder named itself, a new file there, a junction in a folder another leads to
    // (videos/chain/assets to chained/lib/, chained/lib/deep to chained/deep/), one inside shorts/ into the tree
    // (shorts/x to videos/chain/audio), a folder of shorts/ the tree reaches (videos/chain/held to shorts/held), a file
    // video.json names outside the tree (chained/extern/seg.wav) and a hard link to it, a file through a junction to a
    // video's folder whose shorts/ isn't made yet (out/jb to videos/bare) or in that shorts/ folder's place; on Windows
    // an 8.3 name, \\localhost\c$, and names ending in a dot or a space or holding a colon. A junction back up
    // (videos/chain/loop to videos/chain) ends the walk. Free: its own shorts/, a junction from it out of the tree, another
    // file beside the one video.json names, out/, and through out/jb a shorts/ folder not made yet)
    const c = path.join('videos', 'chain'), ch = (x: string) => path.join('chained', x), bare = path.join('videos', 'bare');
    write(path.join(c, 'video.json'), JSON.stringify({ fps: 30, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 3 }, { file: '../../chained/extern/seg.wav', at: 3, from: 0, dur: 1 }] }));
    write(path.join(bare, 'video.json'), JSON.stringify({ fps: 30 }));
    for (const d of [...['shared', 'extern', 'lib', 'deep', 'outside'].map(ch), path.join(c, 'shorts', 'held'), path.join('out', 'chain')]) mkdirSync(path.join(root, d), { recursive: true });
    ff(['-f', 'lavfi', '-i', 'sine=f=440:d=3:sample_rate=48000', '-ac', '2', '-c:a', 'pcm_s16le', path.join(ch('shared'), 'mix.wav')]);
    copyFileSync(path.join(root, ch('shared'), 'mix.wav'), path.join(root, ch('extern'), 'seg.wav'));
    ff(['-f', 'lavfi', '-i', 'sine=f=880:d=1:sample_rate=48000', '-ac', '2', '-c:a', 'pcm_s16le', 'passage.wav']);
    const junctions: [string, string][] = [[path.join(c, 'audio'), ch('shared')], [path.join('out', 'jc'), path.join(c, 'audio')], [path.join(c, 'assets'), ch('lib')], [path.join(ch('lib'), 'deep'), ch('deep')],
      [path.join(c, 'loop'), c], [path.join(c, 'shorts', 'x'), path.join(c, 'audio')], [path.join(c, 'shorts', 'ext'), ch('outside')], [path.join(c, 'held'), path.join(c, 'shorts', 'held')], [path.join('out', 'jb'), bare]];
    for (const [l, t] of junctions) symlinkSync(path.join(root, t), path.join(root, l), 'junction');
    linkSync(path.join(root, ch('extern'), 'seg.wav'), path.join(root, 'out', 'hlseg.wav'));
    const mixSha = sha(path.join(ch('shared'), 'mix.wav')), segSha = sha(path.join(ch('extern'), 'seg.wav'));
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const anotherWay = (o: string, is: string, x = 'chain') => new RegExp(`--out ${esc(o)} is inside videos/${x}/ by another way to it \\(it is ${esc(is)}, through a link or another name for the folder\\), the original video's folder, which a short leaves as it was \\(only its shorts/ folder takes the short's record and captions\\): write it to out/${x}/shorts/<name>/`);
    const chained = run(['audio', '--media', 'passage.wav', '--out', 'out/jc/mix.wav']);
    const ways = [['chained/shared/mix.wav', 'videos/chain/audio/mix.wav'], ['chained/shared/new.json', 'videos/chain/audio/new.json'], ['chained/deep/x.json', 'videos/chain/assets/deep/x.json'],
      ['videos/chain/shorts/x/mix.wav', 'videos/chain/audio/mix.wav'], ['videos/chain/shorts/held/x.json', 'videos/chain/held/x.json']]
      .map(([o, is, x]) => ({ o, is, x, r: run(['words', 'en.srt', '--out', o]) }));
    const namedIs = (o: string) => new RegExp(`--out ${esc(o)} is chained/extern/seg\\.wav, the file videos/chain/video\\.json names \\(audio\\[1\\]\\.file\\), which a short leaves as it was: write it to out/chain/shorts/<name>/`);
    const named = ['chained/extern/seg.wav', 'out/hlseg.wav'].map((o) => ({ o, r: run(['words', 'en.srt', '--out', o]) }));
    const inPlace = run(['words', 'en.srt', '--out', 'out/jb/shorts']), inBare = run(['words', 'en.srt', '--out', 'out/jb/x.json']);
    const win: { o: string; re: RegExp; r: { code: number; out: string } }[] = [];
    let winNote = '';
    const lv = path.join('videos', 'longvideoname');
    if (process.platform === 'win32') {
      write(path.join(lv, 'video.json'), JSON.stringify({ fps: 30, audio: 'audio/mix.wav' }));
      mkdirSync(path.join(root, lv, 'audio'), { recursive: true });
      copyFileSync(path.join(root, ch('shared'), 'mix.wav'), path.join(root, lv, 'audio', 'mix.wav'));
      const long = path.join(root, lv, 'audio');
      const short = Bun.spawnSync(['powershell', '-NoProfile', '-Command', '(New-Object -ComObject Scripting.FileSystemObject).GetFolder($env:P).ShortPath'], { stdout: 'pipe', env: { ...process.env, P: long } }).stdout.toString().trim();
      const add = (o: string, re: RegExp) => win.push({ o, re, r: run(['words', 'en.srt', '--out', o]) });
      if (short && short.toLowerCase() !== long.toLowerCase()) add(path.join(short, 'mix.wav'), /is inside videos\/longvideoname\/ through a link \(it lands in videos\/longvideoname\/audio\/mix\.wav\)/);
      else winNote += 'no 8.3 names on this volume; ';
      const unc = `\\\\localhost\\${root[0].toLowerCase()}$${root.slice(2)}`;
      if (existsSync(unc)) add(path.join(unc, lv, 'audio', 'mix.wav'), anotherWay(path.join(unc, lv, 'audio', 'mix.wav'), 'videos/longvideoname/audio/mix.wav', 'longvideoname'));
      else winNote += 'no \\\\localhost\\c$ here; ';
      for (const o of ['videos/longvideoname./audio/mix.wav', 'videos/longvideoname /audio/mix.wav', 'out/x.json:alt']) add(o, new RegExp(`--out ${esc(o)}: a name that ends in a dot or a space, or holds a colon, is read two ways on Windows`));
    }
    const free = ['videos/chain/shorts/one/w.json', 'videos/chain/shorts/ext/w.json', 'chained/extern/other.json', 'out/chain/shorts/one/w.json', 'out/jb/shorts/two/w.json'].map((o) => ({ o, r: run(['words', 'en.srt', '--out', o]) }));
    const keptAll = sha(path.join(ch('shared'), 'mix.wav')) === mixSha && sha(path.join(ch('extern'), 'seg.wav')) === segSha && !existsSync(path.join(root, ch('shared'), 'new.json')) && !existsSync(path.join(root, ch('deep'), 'x.json'))
      && !existsSync(path.join(root, c, 'shorts', 'held', 'x.json')) && !existsSync(path.join(root, bare, 'x.json')) && (process.platform !== 'win32' || sha(path.join(lv, 'audio', 'mix.wav')) === mixSha);
    expect(`every way to a project's video folder is kept: out/jc/mix.wav through a junction to a junction to the mix's folder refused (exit 2), as are that folder named itself, a link inside a folder a link leads to, a link inside shorts/ into the tree, a shorts/ folder the tree reaches, a file video.json names outside it and a hard link to that, a file through a link to a video's folder or in the place of its shorts/ folder not made yet${process.platform === 'win32' ? ', an 8.3 name, \\\\localhost\\c$ and names Windows reads two ways' : ''}; every file as it was; its own shorts/ (made, or not yet through a link), a link out of the tree and out/ free${winNote ? ` (${winNote.replace(/; $/, '')})` : ''}`,
      chained.code === 2 && anotherWay('out/jc/mix.wav', 'videos/chain/audio/mix.wav').test(chained.out) && ways.every(({ o, is, x, r }) => r.code === 2 && anotherWay(o, is, x).test(r.out))
      && named.every(({ o, r }) => r.code === 2 && namedIs(o).test(r.out)) && win.every(({ re, r }) => r.code === 2 && re.test(r.out))
      && inBare.code === 2 && /--out out\/jb\/x\.json is inside videos\/bare\/ through a link \(it lands in videos\/bare\/x\.json\)/.test(inBare.out)
      && inPlace.code === 2 && /--out out\/jb\/shorts is inside videos\/bare\/ through a link \(it lands in videos\/bare\/shorts\), the original video's folder, which a short leaves as it was \(a file goes inside its shorts\/ folder, not in that folder's place\)/.test(inPlace.out)
      && free.every(({ r }) => r.code === 0) && existsSync(path.join(root, ch('outside'), 'w.json')) && existsSync(path.join(root, bare, 'shorts', 'two', 'w.json')) && keptAll,
      [`out/jc/mix.wav: exit ${chained.code}\n${chained.out}`, `out/jb/shorts: exit ${inPlace.code}\n${inPlace.out}`, `out/jb/x.json: exit ${inBare.code}\n${inBare.out}`, ...[...ways, ...named, ...win, ...free].map(({ o, r }) => `${o}: exit ${r.code}\n${r.out}`), `kept: ${keptAll}`].join('\n'));
    for (const [l] of junctions) rmSync(path.join(root, l), { force: true });
    for (const d of ['chained', c, bare, lv, path.join('out', 'chain'), path.join('out', 'hlseg.wav')]) rmSync(path.join(root, d), { recursive: true, force: true });
    // (2: each write goes to a new file of the run's own in its output's folder (.<8 hex>.part.mp4), made exclusively, and
    // nothing else is removed: words --out story.json once deleted the story.part.json an earlier run had written as
    // its output. Its neighbours: a file of the director's at the old .part name of captions, audio, cut, burn, sheet and
    // shots' two files, each kept; and an input at that name, once refused as the output's .part name, read and kept)
    const pt = path.join('out', 'pt');
    mkdirSync(path.join(root, pt, 'sh'), { recursive: true });
    const st1 = run(['words', 'en.srt', '--out', 'out/pt/story.part.json']), st2 = run(['words', 'en.srt', '--out', 'out/pt/story.json']);
    const storyBoth = /The quick brown fox/.test(existsSync(path.join(root, pt, 'story.part.json')) ? readFileSync(path.join(root, pt, 'story.part.json'), 'utf8') : '') && existsSync(path.join(root, pt, 'story.json'));
    const theirs = ['c.part.ass', 'a.part.wav', 'k.part.mp4', 'b.part.mp4', 's.part.png', 'sh/shots.part.json', 'sh/shots-1.part.png'];
    for (const f of theirs) write(path.join(pt, f), 'the director\'s\n');
    copyFileSync(path.join(root, 'whole60.mp4'), path.join(root, pt, 'in.part.mp4'));
    const inSha = sha(path.join(pt, 'in.part.mp4'));
    const kinds = [
      { out: 'c.ass', r: run(['captions', 'en.srt', '--out', 'out/pt/c.ass']) },
      { out: 'a.wav', r: run(['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'out/pt/a.wav']) },
      { out: 'k.mp4', r: run(['cut', 'whole60.mp4', '--from', '0', '--to', '0.5', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/pt/k.mp4']) },
      { out: 'b.mp4', r: run(['burn', 'whole60.mp4', '--out', 'out/pt/b.mp4']) },
      { out: 's.png', r: run(['sheet', 'whole60.mp4', '--n', '2', '--out', 'out/pt/s.png']) },
      { out: 'sh/shots.json', r: run(['shots', 'whole60.mp4', '--out', 'out/pt/sh']) },
      { out: 'in.mp4', r: run(['burn', 'out/pt/in.part.mp4', '--out', 'out/pt/in.mp4']) },
    ];
    const textAt = (f: string) => (existsSync(path.join(root, f)) ? readFileSync(path.join(root, f), 'utf8') : '');
    const theirsKept = theirs.every((f) => textAt(path.join(pt, f)) === 'the director\'s\n') && existsSync(path.join(root, pt, 'in.part.mp4')) && sha(path.join(pt, 'in.part.mp4')) === inSha;
    const ownLeft = [pt, path.join(pt, 'sh')].filter((d) => leftIn(d));
    expect('every mode writes to a new file of its own and removes nothing else: words --out story.json keeps the story.part.json written before it; a file at the old .part name of captions, audio, cut, burn, sheet and shots kept as it was; an input at it read and kept; each output written, nothing of the runs left',
      st1.code === 0 && st2.code === 0 && storyBoth && kinds.every(({ out, r }) => r.code === 0 && existsSync(path.join(root, pt, out))) && theirsKept && !ownLeft.length,
      [`story: ${st1.code} ${st2.code} both: ${storyBoth}`, ...kinds.map(({ out, r }) => `${out}: exit ${r.code}\n${r.out}`), `theirs kept: ${theirsKept}; left: ${ownLeft.join(' ')}`].join('\n'));
    rmSync(path.join(root, pt), { recursive: true, force: true });
    // (3: cut, burn and audio stop on a frame or sound their input can't decode (exit 1), said, nothing written: a
    // 30-frame picture whose last packet was zeroed came out as 30 frames, the frame before repeated in place of its
    // white last one, and passed the count. Its neighbours: the packet zeroed in the middle or first, at --fps 15, the
    // last of a picture whose last frame is held, and a packet of sound zeroed; the picture whole still passes)
    const zeroed = (src: string, dst: string, sel: 'v' | 'a', k: number) => {
      const rows = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', `${sel}:0`, '-show_entries', 'packet=pos,size', '-of', 'compact=p=0', src], { cwd: root, stdout: 'pipe' }).stdout.toString()
        .split(/\r?\n/).filter((l) => /pos=\d/.test(l)).map((l) => ({ pos: +/pos=(\d+)/.exec(l)![1], size: +/size=(\d+)/.exec(l)![1] }));
      const p = rows.at(k)!, b = readFileSync(path.join(root, src));
      b.fill(0, p.pos, p.pos + p.size);
      writeFileSync(path.join(root, dst), b);
    };
    ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30:d=1', '-vf', "drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,29)'", '-c:v', 'libx264', '-g', '1', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'dmg.mp4']);
    zeroed('dmg.mp4', 'dmg-last.mp4', 'v', -1); zeroed('dmg.mp4', 'dmg-mid.mp4', 'v', 15); zeroed('dmg.mp4', 'dmg-first.mp4', 'v', 0);
    zeroed('held.mp4', 'dmg-held.mp4', 'v', -1); zeroed('flash30.mp4', 'dmg-sound.mp4', 'a', 20);
    const cutArgs = (f: string, to: string, size: string, out: string) => ['cut', f, '--from', '0', '--to', to, '--plan', 'held-plan.json', '--size', size, '--out', out];
    const damaged = [['burn', 'dmg-last.mp4', '--out', 'out/dmg-last.b.mp4'], cutArgs('dmg-last.mp4', '1', '64x64', 'out/dmg-last.c.mp4'), ['burn', 'dmg-mid.mp4', '--out', 'out/dmg-mid.b.mp4'],
      cutArgs('dmg-mid.mp4', '1', '64x64', 'out/dmg-mid.c.mp4'), ['burn', 'dmg-first.mp4', '--out', 'out/dmg-first.b.mp4'], ['burn', 'dmg-last.mp4', '--fps', '15', '--out', 'out/dmg-last.15.mp4'],
      ['burn', 'dmg-held.mp4', '--out', 'out/dmg-held.b.mp4'], cutArgs('dmg-held.mp4', '3', '180x320', 'out/dmg-held.c.mp4'), ['burn', 'dmg-sound.mp4', '--out', 'out/dmg-sound.b.mp4'],
      ['audio', '--media', 'dmg-sound.mp4', '--out', 'out/dmg-sound.wav']].map((a) => ({ a, r: run(a) }));
    const whole = [run(['burn', 'dmg.mp4', '--out', 'out/dmg.b.mp4']), run(cutArgs('dmg.mp4', '1', '64x64', 'out/dmg.c.mp4'))];
    const wholeFrames = shown('out/dmg.b.mp4');
    const undecoded = /its input doesn't decode whole \(.+\), a damaged file\? Nothing is written/;
    const outOf = (a: string[]) => a[a.length - 1], stemOf = (o: string) => path.basename(o).replace(/\.[^.]+$/, '');
    expect('cut, burn and audio: a packet that doesn\'t decode (the last, the middle or the first frame\'s, at --fps 15, a held last frame\'s, one of sound) stops them (exit 1), said, nothing written or left; the picture whole is 30 frames, its last white',
      damaged.every(({ a, r }) => r.code === 1 && undecoded.test(r.out) && !existsSync(path.join(root, outOf(a))) && !leftIn('out'))
      && whole.every((r) => r.code === 0) && wholeFrames.length === 30 && wholeFrames[29]?.luma > 200 && wholeFrames[28]?.luma < 60,
      [...damaged.map(({ a, r }) => `${a.slice(0, 2).join(' ')}: exit ${r.code}\n${r.out}`), ...whole.map((r) => r.out), `whole: ${wholeFrames.length} frames, ${wholeFrames.map((q) => Math.round(q.luma)).join(' ')}`].join('\n'));
    // (4: a regular picture's frames on its grid from the grid's own phase: 60 fps on a 1/75 s clock, frames at ticks
    // 0 1 2 3 5 6 ... (5 ms early on average), at 30 once gave frames 0 3 4 7 8, its frames 2 and 3 on one slot; 0 2 4 ...
    // now. Its neighbours: the same at 24 and 20, the ticks rounded up instead (5 ms late), 50 fps on that clock at 25
    // and 30, a cut from its middle at its own rate (its seek, halfway back to the frame before, once fell on that
    // frame's tick: it opened on it), and 30 fps on a 1/40 s clock and 50 on a 1/60 s one, which ffprobe calls 40 and 60:
    // cut at 30 and 50, not those, every frame once (40 repeated every third frame), and at --fps 24 its frames on screen,
    // its 15 frames 0.5 s long, its grid's, so 12 frames at 24, the last frame 13)
    const grid = (name: string, r: number, expr: string, hz = 75) => ff(['-f', 'lavfi', '-i', `color=black:s=64x64:r=${r}:d=0.5`, '-vf', `geq=lum='16+7*N':cb=128:cr=128,settb=1/${hz},setpts='${expr}'`,
      '-fps_mode', 'passthrough', '-enc_time_base', `1/${hz}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', String(hz), name]);
    grid('grid60.mp4', 60, 'floor(5*N/4)'); grid('grid60up.mp4', 60, 'ceil(5*N/4)'); grid('grid50.mp4', 50, 'floor(3*N/2)');
    grid('grid30on40.mp4', 30, 'floor(4*N/3)', 40); grid('grid50on60.mp4', 50, 'floor(6*N/5)', 60);
    const picks = [['grid60.mp4', '30', '0 2 4 6 8 10 12 14 16 18 20 22 24 26 28'], ['grid60.mp4', '24', '0 2 5 7 10 12 15 17 20 22 25 27'], ['grid60.mp4', '20', '0 3 6 9 12 15 18 21 24 27'],
      ['grid60up.mp4', '30', '0 2 4 6 8 10 12 14 16 18 20 22 24 26 28'], ['grid50.mp4', '25', '0 2 4 6 8 10 12 14 16 18 20 22 24'], ['grid50.mp4', '30', '0 1 3 5 6 8 10 11 13 15 16 18 20 21 23'],
      ['grid30on40.mp4', '24', '0 1 2 3 5 6 7 8 10 11 12 13']]
      .map(([f, fps, want]) => { const o = `out/${stemOf(f)}.${fps}.mp4`; const r = run(['burn', f, '--fps', fps, '--out', o]); return { f, fps, want, got: which(o), r }; });
    const mid = run(['cut', 'grid60.mp4', '--from', '0.25', '--to', '0.5', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/grid60.mid.mp4']);
    const midGot = which('out/grid60.mid.mp4');
    const own = [['grid30on40.mp4', '30/1', '6 7 8 9 10 11'], ['grid50on60.mp4', '50/1', '10 11 12 13 14 15 16 17 18 19']].map(([f, rate, want]) => {
      const o = `out/${stemOf(f)}.cut.mp4`, r = run(['cut', f, '--from', '0.2', '--to', '0.4', '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
      return { f, rate, want, got: which(o), r };
    });
    expect('burn --fps and cut: a regular picture on a coarse clock takes its frames by its grid\'s phase: 60 fps on a 1/75 s clock at 30 is 0 2 4 ... 28 (its ticks rounded down or up), at 24 0 2 5 7 ..., at 20 0 3 6 ...; 50 fps there at 25 is 0 2 4 ..., at 30 0 1 3 5 6 8 ...; cut from its frame 15 at its own rate is 15 to 29; 30 fps on a 1/40 s clock and 50 on a 1/60 s one cut at 30 and 50, each frame once, the first at 24 0 1 2 3 5 6 ...',
      picks.every(({ want, got, r }) => r.code === 0 && got === want) && mid.code === 0 && midGot === '15 16 17 18 19 20 21 22 23 24 25 26 27 28 29'
      && own.every(({ rate, want, got, r }) => r.code === 0 && got === want && r.out.includes(`(64x64, ${rate} fps)`)),
      [...picks.map(({ f, fps, want, got, r }) => `${f} at ${fps}: ${got} (want ${want})${r.code ? `\n${r.out}` : ''}`), `cut from 0.25: ${midGot}\n${mid.out}`,
        ...own.map(({ f, want, got, r }) => `${f} cut 0.2-0.4: ${got} (want ${want})\n${r.out}`)].join('\n'));
    // (5: an irregular picture's frames by its own timestamps, nothing taken off them: frame 0 white, frame 1 2 us later
    // on a microsecond clock, once put frame 1 on 0, so cut and burn --fps 24 opened on it. Its neighbours: frame 1 500 us
    // in, and one tick in on a 1/90000 s clock (11 us); each at cut, --fps 24 and --fps 25)
    const opening = (name: string, hz: number, at1: number) => ff(['-f', 'lavfi', '-i', 'color=c=0x202020:s=64x64:r=30:d=2', '-vf',
      `drawbox=x=0:y=0:w=iw:h=ih:color=white:t=fill:enable='eq(n,0)',settb=1/${hz},setpts='if(eq(N,1),${at1},PTS)'`, '-fps_mode', 'passthrough', '-enc_time_base', `1/${hz}`,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', String(hz), name]);
    opening('open2us.mp4', 1000000, 2); opening('open500us.mp4', 1000000, 500); opening('open1tick.mp4', 90000, 1);
    const openings = ['open2us', 'open500us', 'open1tick'].flatMap((f) => [
      { f, how: 'cut', o: `out/${f}.cut.mp4`, r: run(cutArgs(`${f}.mp4`, '1', '64x64', `out/${f}.cut.mp4`)) },
      { f, how: '--fps 24', o: `out/${f}.24.mp4`, r: run(['burn', `${f}.mp4`, '--fps', '24', '--out', `out/${f}.24.mp4`]) },
      { f, how: '--fps 25', o: `out/${f}.25.mp4`, r: run(['burn', `${f}.mp4`, '--fps', '25', '--out', `out/${f}.25.mp4`]) },
    ]).map((x) => ({ ...x, q: shown(x.o) }));
    expect('cut and burn --fps 24 and 25: an irregular picture whose frame 1 comes 2 us, 500 us or one 1/90000 s tick after its white frame 0 opens on that white frame, the next grey',
      openings.every(({ r, q }) => r.code === 0 && q[0]?.luma > 200 && q[1]?.luma < 60),
      openings.map(({ f, how, r, q }) => `${f} ${how}: ${q.slice(0, 4).map((x) => Math.round(x.luma)).join(' ')}${r.code ? `\n${r.out}` : ''}`).join('\n'));
    // (6: --out naming a folder is refused before anything is touched (exit 2): a folder dir.json beside a file
    // dir.part.json once had that file replaced, the rename failed, and a player was blamed. Its neighbours: a folder at
    // each file mode's --out, a junction to a folder, --out ending in a slash, --out under a file, shots with a folder
    // where shots.json goes or --out naming a file; nothing written anywhere)
    const fd = path.join('out', 'fd');
    for (const d of ['dir.json', 'c.ass', 'a.wav', 'k.mp4', 'b.mp4', 's.png', path.join('sh', 'shots.json')]) mkdirSync(path.join(root, fd, d), { recursive: true });
    write(path.join(fd, 'dir.part.json'), 'kept\n');
    write(path.join(fd, 'file.txt'), 'a file\n');
    symlinkSync(path.join(root, fd, 'dir.json'), path.join(root, fd, 'link.json'), 'junction');
    const isAFolder = (o: string, ext: string) => new RegExp(`--out ${esc(o)} is a folder: --out names the file to write \\(${esc(o)}/<name>${esc(ext)}\\)`);
    const folders = [
      { a: ['words', 'en.srt', '--out', 'out/fd/dir.json'], re: isAFolder('out/fd/dir.json', '.json') },
      { a: ['captions', 'en.srt', '--out', 'out/fd/c.ass'], re: isAFolder('out/fd/c.ass', '.ass') },
      { a: ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'out/fd/a.wav'], re: isAFolder('out/fd/a.wav', '.wav') },
      { a: cutArgs('whole60.mp4', '0.5', '64x64', 'out/fd/k.mp4'), re: isAFolder('out/fd/k.mp4', '.mp4') },
      { a: ['burn', 'whole60.mp4', '--out', 'out/fd/b.mp4'], re: isAFolder('out/fd/b.mp4', '.mp4') },
      { a: ['sheet', 'whole60.mp4', '--n', '2', '--out', 'out/fd/s.png'], re: isAFolder('out/fd/s.png', '.png') },
      { a: ['words', 'en.srt', '--out', 'out/fd/link.json'], re: isAFolder('out/fd/link.json', '.json') },
      { a: ['words', 'en.srt', '--out', 'out/fd/new/'], re: /--out out\/fd\/new\/ names a folder \(it ends in a slash\): --out names the file to write \(out\/fd\/new\/<name>\.json\)/ },
      { a: ['words', 'en.srt', '--out', 'out/fd/file.txt/w.json'], re: /--out out\/fd\/file\.txt\/w\.json: can't make the folder it goes in/ },
      { a: ['shots', 'whole60.mp4', '--out', 'out/fd/sh'], re: /--out out\/fd\/sh: out\/fd\/sh\/shots\.json is a folder, where shots writes that file: move it, or another --out/ },
      { a: ['shots', 'whole60.mp4', '--out', 'out/fd/file.txt'], re: /--out out\/fd\/file\.txt is a file: shots writes a folder/ },
    ].map(({ a, re }) => ({ a, re, r: run(a) }));
    const untouched = readFileSync(path.join(root, fd, 'dir.part.json'), 'utf8') === 'kept\n' && readFileSync(path.join(root, fd, 'file.txt'), 'utf8') === 'a file\n'
      && ['dir.json', 'c.ass', 'a.wav', 'k.mp4', 'b.mp4', 's.png', path.join('sh', 'shots.json')].every((d) => readdirSync(path.join(root, fd, d)).length === 0)
      && readdirSync(path.join(root, fd)).sort().join(' ') === 'a.wav b.mp4 c.ass dir.json dir.part.json file.txt k.mp4 link.json s.png sh' && readdirSync(path.join(root, fd, 'sh')).join(' ') === 'shots.json';
    expect('--out naming a folder (one there, a junction to one, a trailing slash) or under a file is refused before anything is touched (exit 2), in words, captions, audio, cut, burn and sheet; shots with a folder where shots.json goes, or --out a file, too; dir.part.json beside dir.json kept, nothing written',
      folders.every(({ r, re }) => r.code === 2 && re.test(r.out)) && untouched,
      [...folders.map(({ a, r }) => `${a[0]} ${a[a.length - 1]}: exit ${r.code}\n${r.out}`), `untouched: ${untouched}; out/fd: ${readdirSync(path.join(root, fd)).join(' ')}`].join('\n'));
    rmSync(path.join(root, fd, 'link.json'), { force: true });
    rmSync(path.join(root, fd), { recursive: true, force: true });
  }
  {
    // (codex's review of e68b60e. 1: every file a run writes passes one gate (keepOriginal) before any is written:
    // videos/named/video.json naming external/shots.json and external/shots-1.png, words --out external/shots.json
    // was refused and shots --out external replaced both. Its neighbours, each refused whole (exit 2), nothing
    // written: shots.json gone (a name video.json gives, not made, is the original's too), a folder where only its
    // contact sheet is named (shots.json not written either), a junction to that folder, a hard link to the named
    // sheet at shots' sheet; words at a named file not made; another folder free)
    const nv = path.join('videos', 'named');
    write(path.join(nv, 'video.json'), JSON.stringify({ fps: 30, storyboard: '../../external/shots.json', poster: '../../external/shots-1.png', later: '../../external/later.json', sheet: '../../sheets/shots-1.png' }));
    write(path.join('external', 'shots.json'), '[{"start":0,"end":9}]\n');
    ff(['-f', 'lavfi', '-i', 'color=white:s=8x8', '-frames:v', '1', path.join('external', 'shots-1.png')]);
    mkdirSync(path.join(root, 'sheets'), { recursive: true });
    mkdirSync(path.join(root, 'out', 'hl6'), { recursive: true });
    symlinkSync(path.join(root, 'external'), path.join(root, 'out', 'jext'), 'junction');
    linkSync(path.join(root, 'external', 'shots-1.png'), path.join(root, 'out', 'hl6', 'shots-1.png'));
    const listSha = sha(path.join('external', 'shots.json')), sheetSha = sha(path.join('external', 'shots-1.png'));
    const re = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const itsFile = (o: string, f: string, is: string, key: string) => new RegExp(`--out ${re(o)}: its ${re(f)} is ${re(is)}, the file videos/named/video\\.json names \\(${key}\\), which a short leaves as it was: write it to out/named/shorts/<name>/ \\(shots writes none of its files\\)`);
    const asWords = run(['words', 'en.srt', '--out', 'external/shots.json']);
    const shotsRuns = [
      { o: 'external', want: itsFile('external', 'shots.json', 'external/shots.json', 'storyboard') },
      { o: 'out/jext', want: itsFile('out/jext', 'shots.json', 'external/shots.json', 'storyboard') },
      { o: 'out/hl6', want: itsFile('out/hl6', 'shots-1.png', 'external/shots-1.png', 'poster') },
      { o: 'sheets', want: itsFile('sheets', 'shots-1.png', 'sheets/shots-1.png', 'sheet') },
    ].map((x) => ({ ...x, r: run(['shots', 'whole60.mp4', '--out', x.o]) }));
    const keptBoth = sha(path.join('external', 'shots.json')) === listSha && sha(path.join('external', 'shots-1.png')) === sheetSha;
    rmSync(path.join(root, 'external', 'shots.json'));
    const notMade = run(['shots', 'whole60.mp4', '--out', 'external']), later = run(['words', 'en.srt', '--out', 'external/later.json']);
    const free = run(['shots', 'whole60.mp4', '--out', 'out/shotsfree']);
    const nothing = readdirSync(path.join(root, 'external')).join(' ') === 'shots-1.png' && readdirSync(path.join(root, 'sheets')).length === 0
      && readdirSync(path.join(root, 'out', 'hl6')).join(' ') === 'shots-1.png' && sha(path.join('external', 'shots-1.png')) === sheetSha && !leftIn('out/hl6') && !leftIn('external');
    expect('shots: each file it writes is checked against the files video.json names before any is written: --out external, where shots.json and shots-1.png are named, refused whole (exit 2) as words --out external/shots.json is, and so are a junction to that folder, a hard link to the named sheet at shots-1.png, a folder where only the sheet is named, shots.json named and not made, and words at a named file not made; nothing written, each file as it was; another folder free',
      asWords.code === 2 && shotsRuns.every(({ r, want }) => r.code === 2 && want.test(r.out)) && keptBoth
      && notMade.code === 2 && itsFile('external', 'shots.json', 'external/shots.json', 'storyboard').test(notMade.out)
      && later.code === 2 && /--out external\/later\.json is external\/later\.json, the file videos\/named\/video\.json names \(later\)/.test(later.out)
      && free.code === 0 && existsSync(path.join(root, 'out', 'shotsfree', 'shots-1.png')) && nothing,
      [`words: exit ${asWords.code}\n${asWords.out}`, ...shotsRuns.map(({ o, r }) => `shots --out ${o}: exit ${r.code}\n${r.out}`), `kept: ${keptBoth}`,
        `shots.json not made: exit ${notMade.code}\n${notMade.out}`, `later.json: exit ${later.code}\n${later.out}`, `free: exit ${free.code}\n${free.out}`, `nothing written: ${nothing}`].join('\n'));
    rmSync(path.join(root, 'out', 'jext'), { force: true });
    for (const d of [nv, 'external', 'sheets', path.join('out', 'hl6'), path.join('out', 'shotsfree')]) rmSync(path.join(root, d), { recursive: true, force: true });
    // (2 and 3: a stretch of a variable rate counted on its clock's ticks, and none of its frames from the end frame on:
    // 30 frames on a 1/40 s clock (ticks 0 1 2 4 5 6 8 ...), cut 0.05 to 0.2 s, once showed in its last frame frame 6,
    // which starts at 0.2 s, the next shot's, put on the last slot by the grid's phase; 0.10-0.25 and 0.20-0.35, both 6
    // ticks (4.5 frames at 30), were 5 and 4 frames, and snap said the same. Its neighbours: the whole picture cut and
    // burned at 30, its last frame (tick 38, 38.67 on its grid, one tick long) once lost, the picture read as 39 ticks
    // and its end put on that frame's slot; its last 0.2 s; and burn at 24. A regular picture's stretch is counted on
    // its grid since (codex's review of 73c3c79): 0.05-0.2 s, frames 2 to 6, is 4 periods, frames 2 to 5 each once,
    // where its 6 ticks counted 4.5 frames, 5, frame 5 twice; 0.10-0.25 and 0.20-0.35 are 5 periods)
    ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30', '-frames:v', '30', '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/40,setpts='floor(N*40/30)'",
      '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '40', 'c40.mp4']);
    const c40 = [['0.05', '0.2', '2 3 4 5'], ['0.1', '0.25', '3 4 5 6 7'], ['0.2', '0.35', '6 7 8 9 10'], ['0.3', '0.6', '9 10 11 12 13 14 15 16 17'], ['0.8', '1', '24 25 26 27 28 29'],
      ['0', '1', Array.from({ length: 30 }, (_, i) => i).join(' ')]].map(([from, to, want]) => {
      const o = `out/c40.${from}.mp4`, r = run(['cut', 'c40.mp4', '--from', from, '--to', to, '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
      return { how: `cut ${from}-${to}`, want, got: which(o), r };
    });
    const c40b = [['30', Array.from({ length: 30 }, (_, i) => i).join(' ')], ['24', '0 1 2 3 5 6 7 8 10 11 12 13 15 16 17 18 20 21 22 23 25 26 27 28']].map(([fps, want]) => {
      const o = `out/c40.b${fps}.mp4`, r = run(['burn', 'c40.mp4', '--fps', fps, '--out', o]);
      return { how: `burn --fps ${fps}`, want, got: which(o), r };
    });
    write('c40-words.json', JSON.stringify({ lines: [{ words: [{ w: 'later.', start: 0.84, end: 0.88 }] }] }));
    const snaps = [['0.05', '0.2', 2, 8, 4], ['0.1', '0.25', 4, 10, 5], ['0.2', '0.35', 8, 14, 5]].map(([from, to, first, end, frames]) => {
      const r = run(['snap', '--media', 'c40.mp4', '--words', 'c40-words.json', '--from', String(from), '--to', String(to), '--json']), j = json(r.out);
      return { from, ok: r.code === 0 && j.range?.firstPts === first && j.range?.endPts === end && j.frames === frames, r };
    });
    expect('cut, burn and snap: 30 frames on a 1/40 s clock: cut 0.05-0.2 s ends on its own frames (2 3 4 5, its 4 periods, each frame once, not frame 6, which starts at 0.2 s); 0.10-0.25 and 0.20-0.35, 6 ticks each, are 5 periods, 5 frames each, as snap says; the whole picture cut and burned at 30 is its 30 frames, its last 0.2 s 24 to 29, at 24 the frames on screen',
      [...c40, ...c40b].every(({ want, got, r }) => r.code === 0 && got === want) && snaps.every((x) => x.ok),
      [...[...c40, ...c40b].map(({ how, want, got, r }) => `${how}: ${got} (want ${want})${r.code ? `\n${r.out}` : ''}`), ...snaps.map(({ from, ok, r }) => `snap from ${from}: ${ok}\n${r.out}`)].join('\n'));
    // (4: the file a run writes until it is placed has a short name of its own in the output's folder (.<8 hex>.part.mp4):
    // one built on the output's (x.<6 hex>.part.json) passed the 255 characters a name may have, where a 245-character
    // output didn't, and words, captions, burn, cut, audio and sheet failed. Each written now, nothing of the runs left)
    const stem = path.join('out', 'long', 'a'.repeat(240));
    mkdirSync(path.join(root, 'out', 'long'), { recursive: true });
    const longRuns = [
      ['.json', ['words', 'en.srt']], ['.ass', ['captions', 'en.srt']], ['.mp4', ['burn', 'whole60.mp4']],
      ['.c.mp4', ['cut', 'whole60.mp4', '--from', '0', '--to', '0.5', '--plan', 'held-plan.json', '--size', '64x64']],
      ['.wav', ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1']], ['.png', ['sheet', 'whole60.mp4', '--n', '2']],
    ].map(([ext, a]) => ({ o: `${stem}${ext}`, r: run([...(a as string[]), '--out', `${stem}${ext}`]) }));
    expect('words, captions, burn, cut, audio and sheet: an output named with 240 letters and its extension (244 to 246 characters, under the 255 a name may have) is written, through a short name of the run\'s own; nothing of the runs left',
      longRuns.every(({ o, r }) => r.code === 0 && existsSync(path.join(root, o))) && !leftIn(path.join('out', 'long')),
      longRuns.map(({ o, r }) => `${path.basename(o).length} characters: exit ${r.code}\n${r.out}`).join('\n'));
    rmSync(path.join(root, 'out', 'long'), { recursive: true, force: true });
  }
  {
    // (codex's review of 73c3c79. 1: a stretch is decoded from the keyframe at or before its first frame and taken from
    // that frame by its time on the source's own clock: 30 fps on a 1/40 s clock, B-frames in open GOPs of 10, the
    // keyframe at tick 26 stored before the frame at tick 25 (frame 19) it shows after: cut 0.625-0.65 s once gave
    // frame 20, the seek past the leading frame. Its neighbours: cuts from 0.6 s (frame 18, inside a GOP), 0.65 (the
    // keyframe itself) and 1.3 (frame 39, the next GOP's leading frame); sheet at 0.625 s (frame 19's corner, not 20's);
    // and a stream copy that starts on that leading frame, which doesn't decode, refused by cut and burn, nothing written;
    // and MPEG-TS, H.264 and MPEG-2 in open GOPs at 30 fps, which ffmpeg seeks by the time a frame is decoded: a cut from
    // a leading frame (frames 7 and 9), from inside a GOP (16) and from a keyframe (30) opened on another, 10 or 18)
    const marker = "geq=lum='if(lt(X,16)*lt(Y,16),24+10*mod(N,20),lum(X,Y))':cb='if(lt(X,16)*lt(Y,16),128,cb(X,Y))':cr='if(lt(X,16)*lt(Y,16),128,cr(X,Y))'";
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=2', '-vf', `${marker},settb=1/40,setpts='floor(N*40/30)'`,
      '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'medium', '-bf', '3', '-x264-params', 'keyint=10:min-keyint=10:open_gop=1:scenecut=0',
      '-video_track_timescale', '40', '-pix_fmt', 'yuv420p', 'gop.mp4']);
    const order = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,flags', '-of', 'csv=p=0', 'gop.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/);
    const leading = order.indexOf('26,K__') >= 0 && order.indexOf('26,K__') < order.indexOf('25,___');
    // (the frame each frame of a file shows, from its corner: 24 + 10 x (its frame mod 20))
    const corner = (file: string) => {
      if (!existsSync(path.join(root, file))) return '';
      const b = new Uint8Array(ff(['-i', file, '-fps_mode', 'passthrough', '-vf', 'crop=2:2:7:7,scale=1:1:flags=neighbor', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-']).stdout);
      return Array.from({ length: Math.floor(b.length / 3) }, (_, k) => Math.round((b[3 * k] - 24) / 10)).join(' ');
    };
    const gopCuts = [['0.625', '0.65', '19'], ['0.6', '0.7', '18 19 0'], ['0.65', '0.7', '0'], ['1.3', '1.375', '19 0 1']].map(([from, to, want]) => {
      const o = `out/gop.${from}.mp4`, r = run(['cut', 'gop.mp4', '--from', from, '--to', to, '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
      return { from, want, got: corner(o), r };
    });
    const tile = (t: string) => {
      const r = run(['sheet', 'gop.mp4', '--times', t, '--out', `out/gop.sheet.${t}.png`]);
      const b = new Uint8Array(ff(['-i', `out/gop.sheet.${t}.png`, '-vf', 'format=gray,scale=1:1:flags=area', '-f', 'rawvideo', '-']).stdout);
      return { r, mean: b[0] };
    };
    const t19 = tile('0.625'), t18 = tile('0.6'), t20 = tile('0.65');
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=2', '-vf', marker, '-c:v', 'libx264', '-preset', 'medium', '-x264-params', 'keyint=10:min-keyint=10:open_gop=1:scenecut=0:b-adapt=0:bframes=3', '-pix_fmt', 'yuv420p', 'gop-h264.ts']);
    ff(['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=2', '-vf', marker, '-c:v', 'mpeg2video', '-q:v', '2', '-bf', '2', '-g', '9', '-sc_threshold', '1000000000', '-pix_fmt', 'yuv420p', 'gop-mpeg2.ts']);
    const tsCuts = ['gop-h264.ts', 'gop-mpeg2.ts'].flatMap((f) => [['0.2333', '7 8 9'], ['0.3', '9 10 11'], ['0.5333', '16 17 18'], ['1', '10 11 12']].map(([from, want]) => {
      const o = `out/${f}.${from}.mp4`, r = run(['cut', f, '--from', from, '--to', String(+from + 0.1), '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
      return { from: `${f} ${from}`, want, got: corner(o), r };
    }));
    ff(['-ss', '0.625', '-i', 'gop.mp4', '-c', 'copy', 'gop-lead.mp4']);
    const undecoded = /its frame at 0\.000 s \(timestamp 0 in 1\/\d+ s\) isn't a frame ffmpeg decodes at that time/;
    const leadCut = run(['cut', 'gop-lead.mp4', '--from', '0', '--to', '0.2', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/gop-lead.cut.mp4']);
    const leadBurn = run(['burn', 'gop-lead.mp4', '--fps', '30', '--out', 'out/gop-lead.burn.mp4']);
    expect('cut and sheet: a stretch decoded from the keyframe at or before its first frame, taken from it by its time: an open GOP\'s leading frame (frame 19 at tick 25 of 1/40 s, stored after the keyframe at tick 26) is the cut\'s first frame, from 0.625 s, not frame 20; from inside a GOP, its keyframe and the next GOP\'s leading frame too; sheet\'s frame at 0.625 s is frame 19; in MPEG-TS, H.264 and MPEG-2, from leading frames, inside a GOP and a keyframe, each its own frame first; a stream copy that starts on a leading frame that doesn\'t decode refused by cut and burn (exit 1), nothing written',
      leading && [...gopCuts, ...tsCuts].every(({ want, got, r }) => r.code === 0 && got === want) && [t19, t18, t20].every((t) => t.r.code === 0) && t19.mean > t20.mean && Math.abs(t19.mean - t18.mean) <= 2
        && leadCut.code === 1 && undecoded.test(leadCut.out) && leadBurn.code === 1 && undecoded.test(leadBurn.out)
        && !existsSync(path.join(root, 'out', 'gop-lead.cut.mp4')) && !existsSync(path.join(root, 'out', 'gop-lead.burn.mp4')) && !leftIn('out'),
      [`leading frame stored after its keyframe: ${leading}`, ...[...gopCuts, ...tsCuts].map(({ from, want, got, r }) => `cut from ${from}: ${got} (want ${want})${r.code ? `\n${r.out}` : ''}`),
        `sheet means: 0.6 ${t18.mean}, 0.625 ${t19.mean}, 0.65 ${t20.mean}`, `lead cut: exit ${leadCut.code}\n${leadCut.out}`, `lead burn: exit ${leadBurn.code}\n${leadBurn.out}`].join('\n'));
    // (2: a regular picture ends N periods after its first frame's slot, exact, never rounded to its clock first, and
    // a hold is counted only where its packets show one: 26 frames at 50 fps on a 1/60 s clock, each time rounded up,
    // ended at 31.6 ticks rounded to 32, so cut and burn --fps 50 gave 27 frames, the last held. Its neighbours: the
    // same picture's times rounded down and to the nearest, at 50 and at 24 fps (12 frames each, 12.48 at 24, where
    // the one rounded up gave 13); a cut from frame 1, 0.8 tick late, to the end (25 frames); check's length)
    const grids = ['ceil', 'floor', 'round'].map((how) => {
      ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=50', '-frames:v', '26', '-vf', `geq=lum='16+7*N':cb=128:cr=128,settb=1/60,setpts='${how}(N*60/50)'`,
        '-fps_mode', 'passthrough', '-enc_time_base', '1/60', '-c:v', 'libx264', '-qp', '0', '-bf', '0', '-video_track_timescale', '60', `grid-${how}.mp4`]);
      const f = `grid-${how}.mp4`, all = Array.from({ length: 26 }, (_, i) => i).join(' ');
      const b50 = run(['burn', f, '--fps', '50', '--out', `out/${how}.b50.mp4`]), b24 = run(['burn', f, '--fps', '24', '--out', `out/${how}.b24.mp4`]);
      const cut = run(['cut', f, '--from', '0', '--to', '0.52', '--plan', 'held-plan.json', '--size', '64x64', '--out', `out/${how}.cut.mp4`]);
      const from1 = run(['cut', f, '--from', String((how === 'ceil' ? 2 : 1) / 60), '--to', '1', '--plan', 'held-plan.json', '--size', '64x64', '--out', `out/${how}.cut1.mp4`]);
      const check = run(['check', f]);
      const ok = b50.code === 0 && which(`out/${how}.b50.mp4`) === all && cut.code === 0 && which(`out/${how}.cut.mp4`) === all
        && b24.code === 0 && which(`out/${how}.b24.mp4`).split(' ').length === 12 && from1.code === 0 && which(`out/${how}.cut1.mp4`) === all.split(' ').slice(1).join(' ')
        && /length 0\.520 s \(26 frames\)/.test(check.out);
      return { how, ok, detail: `${how}: burn 50 ${which(`out/${how}.b50.mp4`)}; cut ${which(`out/${how}.cut.mp4`)}; burn 24 ${which(`out/${how}.b24.mp4`)}; from frame 1 ${which(`out/${how}.cut1.mp4`)}\n${[b50, b24, cut, from1].filter((r) => r.code).map((r) => r.out).join('\n')}${check.out.split('\n').find((l) => /length/.test(l)) ?? check.out}` };
    });
    // (and a step its clock rounded is no hold: 26 frames at 24 fps on a 1/40 s clock, each time rounded to the nearest,
    // the last at tick 42 for 2 ticks, as long as the step before it, were read as held to 1.100 s, and burn --fps 15
    // made 17 frames, the last twice)
    ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=24', '-frames:v', '26', '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/40,setpts='round(N*40/24)'",
      '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-qp', '0', '-bf', '0', '-video_track_timescale', '40', 'r24.mp4']);
    const r24check = run(['check', 'r24.mp4']), r24b = run(['burn', 'r24.mp4', '--fps', '15', '--out', 'out/r24.b15.mp4']);
    const r24ok = /length 1\.083 s \(26 frames\)/.test(r24check.out) && r24b.code === 0 && which('out/r24.b15.mp4') === '0 1 3 4 6 8 9 11 12 14 16 17 19 20 22 24';
    expect('cut, burn and check: 26 frames at 50 fps on a 1/60 s clock, each time rounded up, down or to the nearest, are 26 frames (0.520 s), cut and burned at 50, never the last held; 12 at 24 fps (12.48), each way; 25 from frame 1 to the end; 26 at 24 fps on a 1/40 s clock, rounded to the nearest, its last frame as long as the step before it, 1.083 s, at 15 fps 16 frames',
      grids.every((g) => g.ok) && r24ok, [...grids.map((g) => g.detail), `24 on 1/40: ${r24check.out.split('\n').find((l) => /length/.test(l)) ?? r24check.out}; burn 15 ${which('out/r24.b15.mp4')}${r24b.code ? `\n${r24b.out}` : ''}`].join('\n'));
    // (4: every folder a run makes is checked before any is made: video.json naming external5/mix.wav and
    // external5/track.wav, neither made yet, words --out external5/mix.wav/words.json and shots --out external5/track.wav
    // once made folders of those names, so neither file could be made. Its neighbours: a folder deeper, a junction to
    // external5, the name in another case (Windows and macOS fold it); a folder beside them free)
    const rv = path.join('videos', 'r5');
    write(path.join(rv, 'video.json'), JSON.stringify({ fps: 30, audio: [{ file: '../../external5/mix.wav' }, { file: '../../external5/track.wav' }] }));
    const folding = process.platform === 'win32' || process.platform === 'darwin';
    const madeOver = [
      ['words', 'en.srt', '--out', 'external5/mix.wav/words.json'], ['shots', 'whole60.mp4', '--out', 'external5/track.wav'],
      ['words', 'en.srt', '--out', 'external5/mix.wav/a/b/words.json'], ['shots', 'whole60.mp4', '--out', 'external5/track.wav/sh'],
      ...(folding ? [['words', 'en.srt', '--out', 'EXTERNAL5/Mix.wav/words.json']] : []),
    ].map((a) => ({ a, r: run(a) }));
    const noneMade = !existsSync(path.join(root, 'external5'));
    mkdirSync(path.join(root, 'external5'), { recursive: true });
    symlinkSync(path.join(root, 'external5'), path.join(root, 'out', 'j5'), 'junction');
    const viaLink = run(['words', 'en.srt', '--out', 'out/j5/mix.wav/words.json']), besideFree = run(['words', 'en.srt', '--out', 'external5/other/words.json']);
    const reserved = (r: { code: number; out: string }) => r.code === 2 && /is external5\/(mix|track)\.wav, the file videos\/r5\/video\.json names \(audio\[[01]\]\.file\), which a short leaves as it was/.test(r.out);
    expect('words and shots: a folder a run would make where video.json names a file not made yet (external5/mix.wav/words.json, shots\' external5/track.wav, deeper, through a junction, in another case) is refused before any is made (exit 2); a folder beside them free',
      madeOver.every(({ r }) => reserved(r)) && noneMade && reserved(viaLink) && readdirSync(path.join(root, 'external5')).join(' ') === 'other' && besideFree.code === 0,
      [...madeOver.map(({ a, r }) => `${a.join(' ')}: exit ${r.code}\n${r.out}`), `none made: ${noneMade}`, `junction: exit ${viaLink.code}\n${viaLink.out}`, `beside: exit ${besideFree.code}\n${besideFree.out}`].join('\n'));
    rmSync(path.join(root, 'out', 'j5'), { force: true });
    for (const d of [rv, 'external5']) rmSync(path.join(root, d), { recursive: true, force: true });
    // (5: libass is given the run's own short copy of the captions: captions --out with a 240-letter name worked and
    // burn --ass of it failed, libass unable to open a 298-character path)
    const longAss = path.join('out', 'long5', `${'a'.repeat(240)}.ass`);
    const madeAss = run(['captions', 'en.srt', '--out', longAss]), burned = run(['burn', 'whole60.mp4', '--ass', longAss, '--out', 'out/long5/burned.mp4']);
    expect('burn --ass with a captions file named in 240 letters (the one captions writes) burns it, through a short copy of the run\'s own',
      madeAss.code === 0 && burned.code === 0 && existsSync(path.join(root, 'out', 'long5', 'burned.mp4')) && !leftIn(path.join('out', 'long5')), `${madeAss.out}\n${burned.out}`);
    rmSync(path.join(root, 'out', 'long5'), { recursive: true, force: true });
    // (6: a stream whose packets give the time each is decoded and not the time it shows (pts missing: an AVI with
    // B-frames, MPEG-PS) is read from its frames as decoded, the rule social.ts keeps: read by their dts, the AVI's
    // frames were a frame early, cut --from 0.467 opening on frame 13, and burn left MPEG-PS's last frame out.
    // Its neighbours: TS, MKV and MP4, whose packets give their pts, read from them as before; TS's cut once wrote no
    // picture)
    const lum = ['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30:d=1', '-vf', "geq=lum='16+7*N':cb=128:cr=128"];
    ff([...lum, '-c:v', 'mpeg4', '-q:v', '1', '-bf', '2', 'bf.avi']);
    ff([...lum, '-c:v', 'mpeg2video', '-q:v', '1', '-bf', '2', '-f', 'vob', 'bf.mpg']);
    for (const x of ['ts', 'mkv', 'mp4']) ff([...lum, '-c:v', 'libx264', '-qp', '0', '-bf', '2', `bf.${x}`]);
    const all30 = Array.from({ length: 30 }, (_, i) => i);
    const noPts = ['bf.avi', 'bf.mpg', 'bf.ts', 'bf.mkv', 'bf.mp4'].map((f) => {
      const cuts = [['0.467', 14], ['0.5', 15], ['0.967', 29]].map(([from, first]) => {
        const o = `out/${f}.${from}.mp4`, r = run(['cut', f, '--from', String(from), '--to', '1', '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
        return { r, got: which(o), want: all30.slice(first as number).join(' ') };
      });
      const burn = run(['burn', f, '--out', `out/${f}.burn.mp4`]), check = run(['check', f]);
      const ok = cuts.every((c) => c.r.code === 0 && c.got === c.want) && burn.code === 0 && which(`out/${f}.burn.mp4`) === all30.join(' ') && /length 1\.000 s \(30 frames\)/.test(check.out);
      return { f, ok, detail: `${f}: ${cuts.map((c) => `${c.got} (want ${c.want})${c.r.code ? `\n${c.r.out}` : ''}`).join('; ')}; burn ${which(`out/${f}.burn.mp4`)}${burn.code ? `\n${burn.out}` : ''}` };
    });
    expect('cut, burn and check: an AVI with B-frames and an MPEG-PS file, their packets without a pts, read from their frames as decoded: cut from 0.467, 0.5 and 0.967 s opens on frames 14, 15 and 29, burn is its 30 frames, check 1.000 s; TS, MKV and MP4 alike, read from their packets',
      noPts.every((x) => x.ok), noPts.map((x) => x.detail).join('\n'));
  }
  {
    // (codex's review of d639ea5. 1: the words a range holds are those in the sound a cut of it delivers, from its
    // first frame for its frames at the constant rate: 30 frames at 30 fps on a 1/40 s clock, each time rounded down,
    // a 10 ms beep at 0.187-0.197 s, the word "Beep." there: snap --pre 0 --post 0 gave 0.15-0.2 s, one frame, whose
    // cut carried the sound to 0.1833 s, every sample silent. Now the end is a frame later, 0.225 s, the sound to
    // 0.2167 s, the beep in the cut. Its neighbours: cut 0.15-0.2 and 0.05-0.2 s say their sound ends before the
    // stretch's end; a word at the picture's end, and one a word right after it blocks, said clipped, in text and JSON)
    ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30', '-frames:v', '30', '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/40,setpts='floor(N*40/30)'",
      '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '40', 'c40b.mp4']);
    ff(['-i', 'c40b.mp4', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.187,0.197),0.8*sin(2*PI*1000*t),0)':s=48000:d=1", '-c:v', 'copy', '-video_track_timescale', '40', '-c:a', 'pcm_s16le', '-f', 'mov', 'beep40.mov']);
    write('beep-words.json', JSON.stringify({ lines: [{ words: [{ w: 'Beep.', start: 0.187, end: 0.197 }] }] }));
    write('beep-blocked.json', JSON.stringify({ lines: [{ words: [{ w: 'Beep.', start: 0.187, end: 0.197 }, { w: 'Boop.', start: 0.205, end: 0.3 }] }, { words: [{ w: 'End.', start: 0.98, end: 0.999 }] }] }));
    const loud = (f: string) => pcm(f).filter((v) => Math.abs(v) > 0.1).length;
    const tight = ['--pre', '0', '--post', '0', '--json'];
    const sn = run(['snap', '--media', 'beep40.mov', '--words', 'beep-words.json', '--from', '0.187', '--to', '0.197', ...tight]), sj = json(sn.out);
    const cutOf = (from: string, to: string, o: string) => run(['cut', 'beep40.mov', '--from', from, '--to', to, '--plan', 'held-plan.json', '--size', '64x64', '--out', o]);
    const onSnap = sn.code === 0 ? cutOf(String(sj.from), String(sj.to), 'out/beep.snap.mp4') : { code: -1, out: '' };
    const old1 = cutOf('0.15', '0.2', 'out/beep.1.mp4'), old4 = cutOf('0.05', '0.2', 'out/beep.4.mp4');
    const endsEarly = (r: { out: string }, from: string) => new RegExp(`its sound ends at 0\\.1833 s \\(its \\d frames? at 30/1 fps from ${from.replace('.', '\\.')}0* s\\), before the stretch's end on the source's clock at 0\\.2000 s: what the source plays between them isn't in the cut`).test(r.out);
    const blocked = run(['snap', '--media', 'beep40.mov', '--words', 'beep-blocked.json', '--from', '0.187', '--to', '0.197', ...tight]), bj = json(blocked.out);
    const atEnd = run(['snap', '--media', 'beep40.mov', '--words', 'beep-blocked.json', '--from', '0.98', '--to', '0.999', '--pre', '0', '--post', '0']);
    const atEndJ = json(run(['snap', '--media', 'beep40.mov', '--words', 'beep-blocked.json', '--from', '0.98', '--to', '0.999', ...tight]).out);
    expect('snap and cut: the words a range holds are those in the sound its cut delivers: a beep at 0.187-0.197 s, 30 fps on a 1/40 s clock rounded down, snaps to 0.15-0.225 s (two frames, the sound to 0.2167 s), not one frame whose sound ends at 0.1833, and its cut carries the beep; cut 0.15-0.2 and 0.05-0.2 say their sound ends at 0.1833 s; a word a word right after it blocks, and one at the picture\'s end, said clipped, in text and JSON',
      sn.code === 0 && sj.from === 0.15 && sj.to === 0.225 && sj.frames === 2 && Math.abs(sj.sound?.to - 0.65 / 3) < 1e-9 && sj.clipped?.length === 0 && sj.text === 'Beep.'
        && onSnap.code === 0 && loud('out/beep.snap.mp4') >= 380 && old1.code === 0 && endsEarly(old1, '0.15') && old4.code === 0 && endsEarly(old4, '0.05')
        && blocked.code === 0 && bj.to === 0.2 && bj.clipped?.map((w: any) => w.w).join(' ') === 'Beep.' && bj.notes?.some((x: string) => /"Beep\." \(0\.187-0\.197 s\) is clipped: the sound a cut of this range delivers ends at 0\.1833 s .*taking in part of "Boop\."/.test(x))
        && atEnd.code === 0 && /note: "End\." \(0\.980-0\.999 s\) is clipped: the sound a cut of this range delivers ends at 0\.9833 s \(its 1 frame at 30\/1 fps from 0\.95 s\), and it can't end later without going past the picture's end/.test(atEnd.out)
        && atEndJ.clipped?.map((w: any) => w.w).join(' ') === 'End.',
      [`snap: ${sn.out}`, `cut on it: loud ${loud('out/beep.snap.mp4')}\n${onSnap.out}`, `cut 0.15-0.2:\n${old1.out}`, `cut 0.05-0.2:\n${old4.out}`, `blocked: ${blocked.out}`, `at the end: ${atEnd.out}`].join('\n'));
    // (2: a link in a video's folder to a place not made yet keeps that place, by where it leads: videos/v6/audio a
    // junction to a shared6/ not made, video.json naming audio/mix.wav, words --out shared6/mix.wav/words.json made a
    // folder of that mix, and audio --out shared6/mix.wav wrote it. Its neighbours, each refused (exit 2), nothing made:
    // the name in another case, a junction elsewhere to shared6, one to the video's link, a deeper link
    // (deep/a/b to store6/b, naming deep/a/b/track.wav), a link to a link not made (chain to hop6, itself to
    // store6/hop), and a link outside into a video's folder not made (out/k6 to videos/w6/newdir); another folder free)
    write(path.join('videos', 'v6', 'video.json'), JSON.stringify({ fps: 30, audio: [{ file: 'audio/mix.wav' }, { file: 'deep/a/b/track.wav' }, { file: 'chain/m.wav' }] }));
    write(path.join('videos', 'w6', 'video.json'), JSON.stringify({ fps: 30 }));
    mkdirSync(path.join(root, 'videos', 'v6', 'deep', 'a'), { recursive: true });
    const links: [string, string][] = [[path.join('videos', 'v6', 'audio'), 'shared6'], [path.join('videos', 'v6', 'deep', 'a', 'b'), path.join('store6', 'b')], ['hop6', path.join('store6', 'hop')],
      [path.join('videos', 'v6', 'chain'), 'hop6'], [path.join('out', 'j6'), 'shared6'], [path.join('out', 'n6'), path.join('videos', 'v6', 'audio')], [path.join('out', 'k6'), path.join('videos', 'w6', 'newdir')]];
    for (const [at, to] of links) symlinkSync(path.join(root, to), path.join(root, at), 'junction');
    const folding6 = process.platform === 'win32' || process.platform === 'darwin';
    const reserved6 = [
      ['words', 'en.srt', '--out', 'shared6/mix.wav/words.json'], ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'shared6/mix.wav'],
      ['words', 'en.srt', '--out', 'shared6/other/words.json'], ...(folding6 ? [['words', 'en.srt', '--out', 'SHARED6/MIX.WAV/words.json']] : []),
      ['words', 'en.srt', '--out', 'out/j6/mix.wav/words.json'], ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'out/j6/mix.wav'],
      ['words', 'en.srt', '--out', 'out/n6/x/words.json'], ['words', 'en.srt', '--out', 'store6/b/track.wav/words.json'],
      ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'store6/b/track.wav'], ['audio', '--media', 'spiky.wav', '--from', '0', '--to', '1', '--out', 'store6/hop/m.wav'],
      ['shots', 'whole60.mp4', '--out', 'store6/hop/sh'], ['words', 'en.srt', '--out', 'out/k6/words.json'],
    ].map((a) => ({ a, r: run(a) }));
    const made6 = ['shared6', path.join('store6', 'b'), path.join('store6', 'hop'), path.join('videos', 'w6', 'newdir')].filter((d) => existsSync(path.join(root, d)));
    const free6 = run(['words', 'en.srt', '--out', 'store6/free/words.json']);
    expect('words, audio and shots: a link in a video\'s folder to a place not made yet (videos/v6/audio to shared6/, video.json naming audio/mix.wav) keeps that place: shared6/mix.wav as a folder or a file, another name in it, the name in another case, through a junction to shared6 or to the video\'s link, a deeper link, a link to a link not made, and a link outside into a video\'s folder not made, each refused (exit 2), nothing made; another folder free',
      reserved6.every(({ r }) => r.code === 2 && /(where videos\/v6\/(audio|deep\/a\/b|chain) leads \(.+, not made yet\), a link in videos\/v6\/|is inside videos\/w6\/ through a link)/.test(r.out)) && !made6.length && free6.code === 0,
      [...reserved6.map(({ a, r }) => `${a.join(' ')}: exit ${r.code}\n${r.out}`), `made: ${made6.join(' ')}`, `free: exit ${free6.code}\n${free6.out}`].join('\n'));
    for (const [at] of links) rmSync(path.join(root, at), { force: true });
    for (const d of [path.join('videos', 'v6'), path.join('videos', 'w6'), 'store6', 'shared6']) rmSync(path.join(root, d), { recursive: true, force: true });
  }
  {
    // (codex's review of 9d6bbd3, on beep40.mov above: 30 frames at 30 fps on a 1/40 s clock, rounded down. 1: the
    // captions' edges are the sound a cut delivers, not the picture's: Beep. at 0.187-0.197 s and Next. at 0.220 s,
    // snap 0.15-0.225 s, its sound to 0.2167 s; subtitles.ts on the picture's edges captioned "Beep. Next.", the cut
    // plays Beep. On a steady rate they are the same, said once. 2: the range inside the given stretch is offered only
    // when its cut's sound carries its words: Say hello. Beep. Boop., --from 0.031 --to 0.197, offered 0.15-0.2 s, its
    // text empty, its cut silent; on a steady 30 fps it carries Beep., offered. 4: a word the picture's end cuts,
    // Bye. at 0.9-1.15 s on the 1 s picture, is in "clipped" by its own end, its note said once)
    write('cap-words.json', JSON.stringify({ lines: [{ words: [{ w: 'Beep.', start: 0.187, end: 0.197 }] }, { words: [{ w: 'Next.', start: 0.22, end: 0.34 }] }] }));
    write('in-words.json', JSON.stringify({ lines: [{ words: [{ w: 'Say', start: 0.001, end: 0.02 }, { w: 'hello.', start: 0.031, end: 0.05 }, { w: 'Beep.', start: 0.187, end: 0.197 }, { w: 'Boop.', start: 0.205, end: 0.3 }] }] }));
    write('bye-words.json', JSON.stringify({ lines: [{ words: [{ w: 'Bye.', start: 0.9, end: 1.15 }] }] }));
    const tight = ['--pre', '0', '--post', '0'];
    const capJ = json(run(['snap', '--media', 'beep40.mov', '--words', 'cap-words.json', '--from', '0.187', '--to', '0.197', ...tight, '--json']).out);
    const capT = run(['snap', '--media', 'beep40.mov', '--words', 'cap-words.json', '--from', '0.187', '--to', '0.197', ...tight]);
    const line = /\n  captions  (\S+) s to (\S+) s \(0\.07 s\): the captions' edges, subtitles\.ts --from and --to, where the cut's sound ends; the edges above are the picture's, cut --from and --to/.exec(capT.out);
    rmSync(path.join(root, 'cap-en.srt'), { force: true });
    const capSubs = line ? run(['--words', 'cap-words.json', '--lang', 'en', '--vertical', '--from', line[1], '--to', line[2], '--out', 'cap-en.srt'], SUBS) : { code: -1, out: 'no captions line' };
    const capSrt = existsSync(path.join(root, 'cap-en.srt')) ? readFileSync(path.join(root, 'cap-en.srt'), 'utf8') : '';
    const capCues = [...capSrt.matchAll(/^\d\d:\S+ --> \S+\r?\n([\s\S]*?)(?:\r?\n\r?\n|\r?\n?$)/gm)].map((m) => m[1].replace(/\r?\n/g, ' '));
    const sameT = run(['snap', '--words', 'cap-words.json', '--fps', '30', '--from', '0.187', '--to', '0.197', ...tight]);
    const sameJ = json(run(['snap', '--words', 'cap-words.json', '--fps', '30', '--from', '0.187', '--to', '0.197', ...tight, '--json']).out);
    expect('snap: the captions\' edges, the sound its cut delivers, said apart from the picture\'s where they differ, in text and JSON: Beep. then Next. at 0.220 s on beep40.mov, the picture 0.15-0.225 s, the captions 0.15-0.21666666666666667 s, which subtitles.ts captions "Beep." alone; on a steady 30 fps the same, said once ("the captions\' edges too")',
      capJ.from === 0.15 && capJ.to === 0.225 && capJ.captions?.from === 0.15 && capJ.captions?.to === capJ.sound?.to && Math.abs(capJ.captions?.to - 0.65 / 3) < 1e-9 && capJ.text === 'Beep.'
        && capT.code === 0 && line?.[1] === '0.15' && line?.[2] === '0.21666666666666667' && capSubs.code === 0 && capCues.length === 1 && capCues[0] === 'Beep.' && !/Next/.test(capSrt)
        && sameT.code === 0 && /\n  proposed  0\.16666666666666666 s to 0\.2 s \([^\n]*\), the captions' edges too\n/.test(sameT.out) && !/\n  captions  /.test(sameT.out)
        && sameJ.captions?.from === sameJ.from && sameJ.captions?.to === sameJ.to,
      [`snap: ${capT.out}`, `json captions ${JSON.stringify(capJ.captions)} sound ${JSON.stringify(capJ.sound)}`, `subtitles.ts: exit ${capSubs.code}\n${capSubs.out}\n${capSrt}`, `steady: ${sameT.out}`].join('\n'));
    const inJ = json(run(['snap', '--media', 'beep40.mov', '--words', 'in-words.json', '--from', '0.031', '--to', '0.197', ...tight, '--json']).out);
    const inT = run(['snap', '--media', 'beep40.mov', '--words', 'in-words.json', '--from', '0.031', '--to', '0.197', ...tight]);
    const in30 = json(run(['snap', '--words', 'in-words.json', '--fps', '30', '--from', '0.031', '--to', '0.197', ...tight, '--json']).out);
    const in30T = run(['snap', '--words', 'in-words.json', '--fps', '30', '--from', '0.031', '--to', '0.197', ...tight]);
    expect('snap: the range inside the given stretch is offered only where its cut\'s sound carries its words: Say hello. Beep. Boop. on beep40.mov, --from 0.031 --to 0.197, offers none (its frame, 0.15-0.2 s, plays to 0.1833 s, before Beep.); on a steady 30 fps, 0.16666666666666666-0.2 s, "Beep."',
      inJ.from === 0 && inJ.text === 'Say hello. Beep.' && inJ.inward === null && inT.code === 0 && !/or inside the given stretch/.test(inT.out)
        && in30.inward?.from === 0.5 / 3 && in30.inward?.to === 0.2 && in30.inward?.text === 'Beep.' && in30.inward?.captions?.to === 0.2
        && /or inside the given stretch: 0\.16666666666666666 s to 0\.2 s \(0\.03 s\), its whole sentences only, the captions' edges too/.test(in30T.out),
      [`beep40: ${inT.out}`, `inward ${JSON.stringify(inJ.inward)}`, `steady: ${in30T.out}`].join('\n'));
    const byeJ = json(run(['snap', '--media', 'beep40.mov', '--words', 'bye-words.json', '--from', '0.9', '--to', '1', ...tight, '--json']).out);
    expect('snap: a word the picture\'s end cuts is clipped, by its own end: Bye. at 0.9-1.15 s on a 1 s picture, "clipped" [Bye. 0.9-1.15, heard 0.9-1], the sound to 1 s, its note (cut to the end) said once',
      byeJ.to === 1 && byeJ.sound?.to === 1 && JSON.stringify(byeJ.clipped) === JSON.stringify([{ w: 'Bye.', start: 0.9, end: 1.15, heard: { from: 0.9, to: 1 } }])
        && byeJ.notes?.filter((x: string) => /"Bye\."/.test(x)).length === 1 && byeJ.notes?.some((x: string) => /"Bye\." \(0\.900-1\.150 s\) runs past the picture's end \(1\.000 s, beep40\.mov\): cut to it/.test(x)),
      JSON.stringify(byeJ, null, 2));
    // (3: a file where a folder goes above a place not made yet: videos/v7/audio a junction to shared7/session, neither
    // made, and words --out shared7 wrote a file named shared7, so shared7/session could never be made; likewise above
    // a file video.json names outside its folder, ext7/deep/mix.wav. A folder there is fine, and a file beside it)
    write(path.join('videos', 'v7', 'video.json'), JSON.stringify({ fps: 30, audio: 'audio/mix.wav' }));
    write(path.join('videos', 'u7', 'video.json'), JSON.stringify({ fps: 30, audio: '../../ext7/deep/mix.wav' }));
    symlinkSync(path.join(root, 'shared7', 'session'), path.join(root, 'videos', 'v7', 'audio'), 'junction');
    const folding7 = process.platform === 'win32' || process.platform === 'darwin';
    const above7 = [['words', 'en.srt', '--out', 'shared7'], ...(folding7 ? [['words', 'en.srt', '--out', 'SHARED7']] : []), ['words', 'en.srt', '--out', 'ext7'], ['words', 'en.srt', '--out', 'ext7/deep']]
      .map((a) => ({ a, r: run(a) }));
    const made7 = ['shared7', 'ext7'].filter((d) => existsSync(path.join(root, d)));
    const beside7 = [['words', 'en.srt', '--out', 'shared7/other.json'], ['words', 'en.srt', '--out', 'ext7/other.json']].map((a) => ({ a, r: run(a) }));
    rmSync(path.join(root, 'shared7'), { recursive: true, force: true });
    const shots7 = run(['shots', 'whole60.mp4', '--out', 'shared7']);
    const shots7Dir = existsSync(path.join(root, 'shared7', 'shots.json'));
    expect('words and shots: a file where a folder goes above a place not made yet is refused (videos/v7/audio a junction to shared7/session, neither made: --out shared7, in another case too; video.json naming ../../ext7/deep/mix.wav: --out ext7 and ext7/deep), nothing made; a file beside it, and shots\' folder there, made',
      above7.every(({ r }) => r.code === 2 && /would be a file where a folder goes: (videos\/v7\/audio, a link in videos\/v7\/, the original video's folder, leads to shared7\/session, not made yet|videos\/u7\/video\.json names ext7\/deep\/mix\.wav \(audio\), not made yet)/.test(r.out))
        && !made7.length && beside7.every(({ r }) => r.code === 0) && shots7.code === 0 && shots7Dir,
      [...above7.map(({ a, r }) => `${a.join(' ')}: exit ${r.code}\n${r.out}`), `made: ${made7.join(' ')}`, ...beside7.map(({ a, r }) => `${a.join(' ')}: exit ${r.code}\n${r.out}`), `shots: exit ${shots7.code}\n${shots7.out}`].join('\n'));
    rmSync(path.join(root, 'videos', 'v7', 'audio'), { force: true });
    for (const d of [path.join('videos', 'v7'), path.join('videos', 'u7'), 'shared7', 'ext7']) rmSync(path.join(root, d), { recursive: true, force: true });
  }
  {
    // (codex's review of bc0f4f8. 1: with --media, snap reads it at the rate cut uses, its own: --fps 24 over a steady
    // 30 fps file, a beep at 0.201-0.207 s, gave 0.1667-0.2083 s and captions "Beep.", and cut, on 30, ended at 0.2,
    // silent. Another --fps is refused, on a steady file and a varying one (beep40.mov, once "left aside"); its own
    // rate, written either way, taken. 2: the range inside the stretch only when its cut's sound holds its sentences
    // and nothing else: "hello." ending at 0.170 s, no frame between it and "Beep.", put part of it first in one
    // offered as "its whole sentences only"; likewise a word starting 2 ms after "Beep." at its end, on a steady 30 fps)
    ff(['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30:d=1', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.201,0.207),0.8*sin(2*PI*1000*t),0)':s=48000:d=1", '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'pcm_s16le', 'beep30.mov']);
    write('beep30-words.json', JSON.stringify({ lines: [{ words: [{ w: 'Beep.', start: 0.201, end: 0.207 }] }] }));
    const tight = ['--pre', '0', '--post', '0', '--json'];
    const over = (file: string, words: string, fps: string, from: string, to: string) => run(['snap', '--media', file, '--words', words, '--fps', fps, '--from', from, '--to', to, ...tight]);
    const o24 = over('beep30.mov', 'beep30-words.json', '24', '0.201', '0.207'), o30 = over('beep30.mov', 'beep30-words.json', '30', '0.201', '0.207'), o301 = over('beep30.mov', 'beep30-words.json', '30/1', '0.201', '0.207');
    const v24 = over('beep40.mov', 'beep-words.json', '24', '0.187', '0.197'), v30 = over('beep40.mov', 'beep-words.json', '30', '0.187', '0.197');
    const j30 = json(o30.out);
    const cut30 = o30.code === 0 ? run(['cut', 'beep30.mov', '--from', String(j30.from), '--to', String(j30.to), '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/beep30.mp4']) : { code: -1, out: '' };
    const loud30 = cut30.code === 0 ? pcm('out/beep30.mp4').filter((v) => Math.abs(v) > 0.1).length : 0;
    const refused = (r: { code: number; out: string }, file: string) => r.code === 2 && new RegExp(`--fps 24: ${file.replace('.', '\\.')} is 30/1 fps, the rate cut uses for it, so snap reads it at that rate too: leave --fps out with --media \\(it is for --video, and --words alone\\)`).test(r.out);
    expect('snap --media: another --fps than the rate cut uses is refused (exit 2), on a steady 30 fps file and a varying one; its own, as 30 or 30/1, taken: a beep at 0.201-0.207 s snaps to 0.2-0.2333 s and its cut carries it',
      refused(o24, 'beep30.mov') && refused(v24, 'beep40.mov') && o301.code === 0 && json(o301.out).to === j30.to && v30.code === 0 && json(v30.out).to === 0.225
        && o30.code === 0 && j30.from === 0.2 && j30.to === 7 / 30 && j30.text === 'Beep.' && cut30.code === 0 && loud30 >= 200,
      [`24: ${o24.out}`, `30: ${o30.out}`, `30/1: ${o301.out}`, `varying 24: ${v24.out}`, `varying 30: ${v30.out}`, `cut: loud ${loud30}\n${cut30.out}`].join('\n'));
    const W = (w: string, start: number, end: number) => ({ w, start, end });
    write('frag-start.json', JSON.stringify({ lines: [{ words: [W('Say', 0.001, 0.02), W('hello.', 0.031, 0.17), W('Beep.', 0.187, 0.197), W('Boop.', 0.25, 0.3)] }] }));
    write('frag-end.json', JSON.stringify({ lines: [{ words: [W('Say', 0.001, 0.02), W('hello.', 0.031, 0.05), W('Beep.', 0.187, 0.197), W('Boop.', 0.199, 0.3)] }] }));
    write('frag-none.json', JSON.stringify({ lines: [{ words: [W('Say', 0.001, 0.02), W('hello.', 0.031, 0.05), W('Beep.', 0.187, 0.197), W('Boop.', 0.25, 0.3)] }] }));
    const inward = (args: string[]) => json(run(['snap', ...args, '--from', '0.031', '--to', '0.197', ...tight]).out);
    const fsMedia = inward(['--media', 'beep40.mov', '--words', 'frag-start.json']), fs30 = inward(['--words', 'frag-start.json', '--fps', '30']);
    const fe30 = inward(['--words', 'frag-end.json', '--fps', '30']), fn30 = inward(['--words', 'frag-none.json', '--fps', '30']);
    const fsText = run(['snap', '--media', 'beep40.mov', '--words', 'frag-start.json', '--from', '0.031', '--to', '0.197', '--pre', '0', '--post', '0']);
    expect('snap: the range inside the stretch is offered only when its cut\'s sound holds its sentences and nothing else: "hello." ending 17 ms before "Beep." (beep40.mov, and a steady 30 fps), and "Boop." starting 2 ms after it (30 fps), part of either in its frames, offer none; "Boop." at 0.25 s, "Beep." alone, 0.16666666666666666-0.2 s',
      fsMedia.text === 'Say hello. Beep.' && fsMedia.inward === null && !/or inside the given stretch/.test(fsText.out) && fs30.inward === null && fe30.inward === null
        && fn30.inward?.from === 0.5 / 3 && fn30.inward?.to === 0.2 && fn30.inward?.text === 'Beep.',
      [`beep40: ${JSON.stringify(fsMedia.inward)}`, `start 30: ${JSON.stringify(fs30.inward)}`, `end 30: ${JSON.stringify(fe30.inward)}`, `none 30: ${JSON.stringify(fn30.inward)}`].join('\n'));
  }
  {
    // (codex's review of 4388ff4: the range inside the stretch is the sentences wholly inside --from and --to, chosen
    // before they are fitted to frames. "Start." 0.1-0.4, "Middle." 0.5-0.6, "Next end." 0.7-1, --from 0.25 --to 0.85
    // at 30 fps: it offered 0.1-0.6 s, "Start. Middle.", while saying 0.25 cuts "Start."; the other way round, "Say
    // hello." 0.1-0.4, "Middle.", "Last." 0.7-1, it offered 0.5-1 s. Each is "Middle." alone, 0.5-0.6 s; with --to
    // 0.55 no sentence is wholly inside, and none is offered)
    const Wd = (w: string, start: number, end: number) => ({ w, start, end });
    write('cut-first.json', JSON.stringify({ lines: [{ words: [Wd('Start.', 0.1, 0.4), Wd('Middle.', 0.5, 0.6), Wd('Next', 0.7, 0.8), Wd('end.', 0.9, 1)] }] }));
    write('cut-last.json', JSON.stringify({ lines: [{ words: [Wd('Say', 0.1, 0.2), Wd('hello.', 0.3, 0.4), Wd('Middle.', 0.5, 0.6), Wd('Last.', 0.7, 1)] }] }));
    const snap9 = (f: string, to = '0.85', more: string[] = ['--json']) => run(['snap', '--words', f, '--fps', '30', '--from', '0.25', '--to', to, '--pre', '0', '--post', '0', ...more]);
    const cf = json(snap9('cut-first.json').out), cl = json(snap9('cut-last.json').out), none9 = json(snap9('cut-first.json', '0.55').out), cfT = snap9('cut-first.json', '0.85', []);
    expect('snap: the range inside the stretch is the sentences wholly inside --from and --to: "Start." 0.1-0.4 cut by --from 0.25, and "Last." 0.7-1 or "Next end." cut by --to 0.85, left out: "Middle." alone, 0.5-0.6 s, each way; --to 0.55, none wholly inside, none offered',
      cf.from === 0.1 && cf.to === 1 && cf.inward?.from === 0.5 && cf.inward?.to === 0.6 && cf.inward?.text === 'Middle.' && cl.inward?.from === 0.5 && cl.inward?.to === 0.6 && cl.inward?.text === 'Middle.'
        && none9.inward === null && /or inside the given stretch: 0\.5 s to 0\.6 s \(0\.10 s\), its whole sentences only, the captions' edges too/.test(cfT.out),
      [`cut first: ${JSON.stringify(cf.inward)}`, `cut last: ${JSON.stringify(cl.inward)}`, `none: ${JSON.stringify(none9.inward)}`, cfT.out].join('\n'));
  }
  {
    // (codex's review of cc5c205: the range inside the stretch is judged on the words as spoken. 1: words that overlap:
    // "Long." 0.7-1.0 and "Short." 0.75-0.8, --from 0.25 --to 0.85, offered 0.5-1.0 "Middle. Long. Short.", the
    // sentence --to cuts put back between two that qualified; and "Long end." (Long 0.5-1.0, end. 0.7-0.8) for its
    // last word ending first. Neither now; "Middle." then "Long end." wholly inside, overlapping, is offered, and its
    // --pre stops at the end of the word before that ends last ("Aa" 0.1-0.6 s, not "bb." 0.2-0.4 s, the word just
    // before it by its start, whose end once let the cut start inside "Aa", none offered). 2: the
    // picture's end: "Next" 0.7-0.8 with its "end." at 1.1 s past a 1 s picture made "Middle. Next" whole; "Middle."
    // alone now. 3: an audio edit: a segment playing 0.1 s of "Final." (0.7-1.0) offered "Middle. Final." with
    // nothing clipped; "Middle." alone now, "Final." in "clipped" by its time as spoken, with the part heard, and said
    // (codex's review of ad9174c: what is lost at each end); a segment from 0.55 s, halfway into "Middle.", offered
    // it; none now)
    const Wt = (w: string, start: number, end: number) => ({ w, start, end });
    const one = (ws: ReturnType<typeof Wt>[]) => JSON.stringify({ lines: [{ words: ws }] });
    write('over1.json', one([Wt('Start.', 0.1, 0.4), Wt('Middle.', 0.5, 0.6), Wt('Long.', 0.7, 1.0), Wt('Short.', 0.75, 0.8)]));
    write('over2.json', one([Wt('Start.', 0.1, 0.4), Wt('Long', 0.5, 1.0), Wt('end.', 0.7, 0.8)]));
    write('over3.json', one([Wt('Start.', 0.1, 0.4), Wt('Middle.', 0.5, 0.6), Wt('Long', 0.65, 0.8), Wt('end.', 0.7, 0.75)]));
    write('over4.json', one([Wt('Aa', 0.1, 0.6), Wt('bb.', 0.2, 0.4), Wt('Cc.', 0.7, 0.9), Wt('Dd.', 1.2, 1.4)]));
    write('past-end.json', one([Wt('Start.', 0.1, 0.4), Wt('Middle.', 0.5, 0.6), Wt('Next', 0.7, 0.8), Wt('end.', 1.1, 1.2)]));
    const tight10 = ['--from', '0.25', '--to', '0.85', '--pre', '0', '--post', '0', '--json'];
    const o1 = json(run(['snap', '--words', 'over1.json', '--fps', '30', ...tight10]).out), o2 = json(run(['snap', '--words', 'over2.json', '--fps', '30', ...tight10]).out);
    const o3 = json(run(['snap', '--words', 'over3.json', '--fps', '30', ...tight10]).out), pe = json(run(['snap', '--words', 'past-end.json', '--media', 'beep30.mov', ...tight10]).out);
    const o4 = json(run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.5', '--to', '1.5', '--json']).out);
    const v10 = path.join('videos', 'v10');
    ff(['-f', 'lavfi', '-i', 'sine=f=440:d=2:sample_rate=48000', '-c:a', 'pcm_s16le', 'tone2.wav']);
    const edited = (seg: object, from: string) => {
      rmSync(path.join(root, v10), { recursive: true, force: true });
      write(path.join(v10, 'video.json'), JSON.stringify({ fps: 30, duration: 2, audio: [seg] }));
      write(path.join(v10, 'data', 'words.json'), JSON.stringify({ audio: 'audio/voice.wav', lines: [{ text: 'Start. Middle. Final.', words: [Wt('Start.', 0.1, 0.4), Wt('Middle.', 0.5, 0.6), Wt('Final.', 0.7, 1)] }] }));
      mkdirSync(path.join(root, v10, 'audio'), { recursive: true });
      copyFileSync(path.join(root, 'tone2.wav'), path.join(root, v10, 'audio', 'voice.wav'));
      return json(run(['snap', '--video', 'v10', '--from', from, '--to', '0.85', '--pre', '0', '--post', '0', '--json']).out);
    };
    const e1 = edited({ file: 'audio/voice.wav', at: 0, from: 0, dur: 0.8 }, '0.25'), e2 = edited({ file: 'audio/voice.wav', at: 0.55, from: 0.55, dur: 0.7 }, '0.55');
    rmSync(path.join(root, v10), { recursive: true, force: true });
    expect('snap: the range inside the stretch is judged on the words as spoken: overlapping words (a sentence --to cuts between two inside, a sentence\'s last word ending first) offer none, two inside that overlap are offered, --pre stopping at the end of the word before that ends last; a sentence the picture\'s end cuts, and one an audio edit plays in part, at its end or its start, left out, that word in "clipped" by its time as spoken, with the part heard, and said',
      o1.inward === null && o2.inward === null && o3.inward?.from === 0.5 && o3.inward?.to === 0.8 && o3.inward?.text === 'Middle. Long end.'
        && o4.inward?.from === 0.6 && o4.inward?.text === 'Cc. Dd.'
        && pe.inward?.from === 0.5 && pe.inward?.to === 0.6 && pe.inward?.text === 'Middle.'
        && e1.inward?.from === 0.5 && e1.inward?.to === 0.6 && e1.inward?.text === 'Middle.' && JSON.stringify(e1.clipped) === JSON.stringify([{ w: 'Final.', start: 0.7, end: 1, heard: { from: 0.7, to: 0.8 } }])
        && e1.notes?.some((x: string) => /^"Final\." is heard in part, 0\.100 s of its 0\.300 s \(0\.700-1\.000 s as spoken, 0\.700-0\.800 s heard\): its last 0\.200 s after the video's audio stops playing it$/.test(x))
        && e2.inward === null && JSON.stringify(e2.clipped) === JSON.stringify([{ w: 'Middle.', start: 0.5, end: 0.6, heard: { from: 0.55, to: 0.6 } }]),
      [`overlap: ${JSON.stringify(o1.inward)}`, `in a sentence: ${JSON.stringify(o2.inward)}`, `both inside: ${JSON.stringify(o3.inward)}`, `air: ${JSON.stringify(o4.inward)}`, `picture end: ${JSON.stringify(pe.inward)} ${JSON.stringify(pe.notes)}`,
        `edit end: ${JSON.stringify(e1.inward)} ${JSON.stringify(e1.clipped)} ${JSON.stringify(e1.notes)}`, `edit start: ${JSON.stringify(e2.inward)} ${JSON.stringify(e2.clipped)}`].join('\n'));
  }
  {
    // (codex's review of ad9174c. 1: the order played: an edit playing "go." before "Don't" offered "go. Don't" as the
    // whole sentence "Don't go."; another putting "Wait." between them, "Don't Wait. go."; none now, and "Don't go."
    // played in order still offered. 2: "Example." at -0.2-1.1 s on a 1 s picture, said heard 1.1 s of 1.3, all its
    // loss at its start; 1.0 s now (the sound is 0-1 s), 0.2 s lost at its start and 0.1 s at its end, in "clipped"
    // at -0.2-1.1 s, heard 0-1 s. 3: --pre 0.3 before "Cc." at 0.7 s, "Aa" ending at 0.6 s, said 0.3 s and the word
    // before at 0.40 s ("bb."); 0.1 s now, "Aa" named, at 0.6 s in edges.from.lastBefore; --post 0.5 after it, "Dd." at
    // 1.2 s, 0.3 s)
    const Wo = (w: string, start: number, end: number) => ({ w, start, end });
    const v11 = path.join('videos', 'v11');
    const order = (segs: [number, number, number][], ws: ReturnType<typeof Wo>[]) => {
      rmSync(path.join(root, v11), { recursive: true, force: true });
      write(path.join(v11, 'video.json'), JSON.stringify({ fps: 30, duration: 2, audio: segs.map(([at, from, dur]) => ({ file: 'audio/voice.wav', at, from, dur })) }));
      write(path.join(v11, 'data', 'words.json'), JSON.stringify({ audio: 'audio/voice.wav', lines: [{ words: ws }] }));
      mkdirSync(path.join(root, v11, 'audio'), { recursive: true });
      copyFileSync(path.join(root, 'tone2.wav'), path.join(root, v11, 'audio', 'voice.wav'));
      return json(run(['snap', '--video', 'v11', '--from', '0.25', '--to', '0.95', '--pre', '0', '--post', '0', '--json']).out);
    };
    const go = [Wo('Start', 0.1, 0.4), Wo('here.', 0.42, 0.46), Wo("Don't", 0.5, 0.6), Wo('go.', 0.7, 0.8), Wo('Last.', 0.9, 1.2)];
    const rev = order([[0, 0, 0.4], [0.5, 0.7, 0.1], [0.7, 0.5, 0.1], [0.9, 0.9, 0.5]], go), inOrder = order([[0, 0, 0.4], [0.5, 0.5, 0.1], [0.7, 0.7, 0.1], [0.9, 0.9, 0.5]], go);
    const between = order([[0, 0, 0.4], [0.5, 0.5, 0.1], [0.65, 1.5, 0.1], [0.8, 0.7, 0.1], [1.0, 1.7, 0.3]], [...go.slice(0, 4), Wo('Wait.', 1.5, 1.6), Wo('Last.', 1.7, 1.9)]);
    rmSync(path.join(root, v11), { recursive: true, force: true });
    write('both-ends.json', JSON.stringify({ lines: [{ words: [Wo('Example.', -0.2, 1.1)] }] }));
    const both = json(run(['snap', '--words', 'both-ends.json', '--media', 'beep30.mov', '--from', '0.25', '--to', '0.85', '--pre', '0', '--post', '0', '--json']).out);
    const leadT = run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.65', '--to', '0.93', '--pre', '0.3', '--post', '0']);
    const leadJ = json(run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.65', '--to', '0.93', '--pre', '0.3', '--post', '0', '--json']).out);
    const tailT = run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.65', '--to', '0.93', '--pre', '0', '--post', '0.5']);
    const tailJ = json(run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.65', '--to', '0.93', '--pre', '0', '--post', '0.5', '--json']).out);
    expect('snap: the range inside the stretch only where each sentence\'s words play in the order spoken, one after another, and the sentences too: "go. Don\'t" and "Don\'t Wait. go." offer none, "Don\'t go." in order is offered; a word across both ends heard for the part inside the cut\'s sound, each end\'s loss said, "clipped" by its time as spoken; each edge\'s air the cut\'s, the word that bounds it named, in text and JSON',
      rev.inward === null && between.inward === null && between.text === "Start Don't Wait. go." && inOrder.inward?.from === 0.5 && inOrder.inward?.to === 0.8 && inOrder.inward?.text === "Don't go."
        && both.sound?.from === 0 && both.sound?.to === 1 && JSON.stringify(both.clipped) === JSON.stringify([{ w: 'Example.', start: -0.2, end: 1.1, heard: { from: 0, to: 1 } }])
        && both.notes?.some((x: string) => x === '"Example." is heard in part, 1.000 s of its 1.300 s (-0.200-1.100 s as spoken, 0.000-1.000 s heard): its first 0.200 s before 0 s, where the source starts; its last 0.100 s past the picture\'s end (1.000 s, beep30.mov)')
        && both.notes?.some((x: string) => /^"Example\." \(-0\.200-1\.100 s\) runs past the picture's end/.test(x))
        && /from 0\.6: .*; 0\.1 s before its first word \(the word before, "Aa", ends at 0\.60 s: not the 0\.3 s --pre asks\)/.test(leadT.out) && leadJ.edges?.from?.lastBefore === 0.6 && leadJ.edges?.from?.air === 0.1
        && /to   1\.2: .*; 0\.3 s after its last word \(the next word, "Dd\.", starts at 1\.20 s: not the 0\.5 s --post asks\)/.test(tailT.out) && tailJ.edges?.to?.air === 0.3 && tailJ.edges?.to?.firstAfter === 1.2,
      [`reversed: ${JSON.stringify(rev.inward)}`, `in order: ${JSON.stringify(inOrder.inward)}`, `between: ${between.text} ${JSON.stringify(between.inward)}`, `both ends: ${JSON.stringify(both.sound)} ${JSON.stringify(both.clipped)} ${JSON.stringify(both.notes)}`,
        leadT.out, JSON.stringify(leadJ.edges?.from), tailT.out, JSON.stringify(tailJ.edges?.to)].join('\n'));
  }
  {
    // (codex's review of 463d739: each edge's air is the word-free sound the cut delivers there. 1: beep40.mov, whose
    // cut of 0.15-0.2 s plays to 0.1833 s, said "0.003 s after its last word" for "Beep." at 0.187-0.197 s, the picture's
    // end; its sound ends 0.0137 s before the word does, said so, air 0 at both edges, no edge inside it, the sound
    // said to end before it starts (it never reaches it: named inside once, and 37 ms of air before it, codex's
    // review of b3ff686). The cut of 0.15-0.225 s, its sound to 0.2167 s, said 0.028 s; 0.0197 now, and with --post
    // 0.02 the sound named as what held it back. "Early." at 0.1-0.54 s
    // running into the frame a cut before "Now." starts on, said 0.021 s; it started inside "Early." then, air 0; "Late."
    // starting inside the cut's end, likewise (since codex's review of 7448f92 neither is taken in: the cut starts
    // after "Early." ends, at 0.5667 s, and ends before "Late." starts, at 0.5 s, "Now." clipped, air 0 inside it). 2: "Long" at 0.1-0.8 s over "end." at 0.2-0.4 s, --post 0.15 counted
    // from "end.", stopped at 0.8 s and blamed the source's end at 1 s (--media), said nothing (--fps alone); 0.9667 s
    // now, 0.1667 s after it, and --post 0.5 on a 1 s picture names the source's end. The range inside the stretch has
    // its air in JSON too)
    const Wa = (w: string, start: number, end: number) => ({ w, start, end });
    const one12 = (ws: ReturnType<typeof Wa>[]) => JSON.stringify({ lines: [{ words: ws }] });
    write('early12.json', one12([Wa('Early.', 0.1, 0.54), Wa('Now.', 0.521, 0.6)]));
    write('late12.json', one12([Wa('Now.', 0.1, 0.538), Wa('Late.', 0.532, 0.8)]));
    write('long12.json', one12([Wa('Long', 0.1, 0.8), Wa('end.', 0.2, 0.4)]));
    const both12 = (a: string[]) => ({ t: run(a), j: json(run([...a, '--json']).out) });
    const beepAt = ['snap', '--media', 'beep40.mov', '--from', '0.187', '--to', '0.197', '--pre', '0'];
    const blk = both12([...beepAt, '--words', 'beep-blocked.json', '--post', '0']), bp = both12([...beepAt, '--words', 'beep-words.json', '--post', '0']);
    const bp2 = run([...beepAt, '--words', 'beep-words.json', '--post', '0.02']);
    const ea = both12(['snap', '--words', 'early12.json', '--fps', '30', '--from', '0.56', '--to', '0.58', '--pre', '0.01', '--post', '0']);
    const la = both12(['snap', '--words', 'late12.json', '--fps', '30', '--from', '0.11', '--to', '0.5', '--pre', '0', '--post', '0.01']);
    const lm = both12(['snap', '--words', 'long12.json', '--media', 'beep30.mov', '--from', '0.15', '--to', '0.31', '--pre', '0', '--post', '0.15']);
    const lf = both12(['snap', '--words', 'long12.json', '--fps', '30', '--from', '0.15', '--to', '0.31', '--pre', '0', '--post', '0.15']);
    const l5 = run(['snap', '--words', 'long12.json', '--media', 'beep30.mov', '--from', '0.15', '--to', '0.31', '--pre', '0', '--post', '0.5']);
    const inw = json(run(['snap', '--words', 'over4.json', '--fps', '30', '--from', '0.5', '--to', '1.5', '--json']).out).inward;
    const toLine = (r: { out: string }) => r.out.split('\n').find((l) => /^\s+to\s/.test(l)) ?? '', fromLine = (r: { out: string }) => r.out.split('\n').find((l) => /^\s+from\s/.test(l)) ?? '';
    expect('snap: each edge\'s air is the word-free sound its cut delivers, never the picture\'s past it nor a word the frames catch: a sound ending before "Beep." ends said so, air 0; 0.0197 s where the sound ends at 0.2167 s, the sound named where it held --post back; a cut starting inside "Early." or ending inside "Late." said so, air 0; --post from the word that ends last, "Long" (0.9667 s), the source\'s end named only where it binds; the range inside the stretch\'s air in JSON',
      blk.j.edges?.to?.air === 0 && blk.j.edges?.to?.inside === null && blk.j.edges?.from?.air === 0 && /; the cut's sound ends 0\.0137 s before its last word ends$/.test(toLine(blk.t))
        && /; its sound ends at 0\.1833 s, before its first word starts$/.test(fromLine(blk.t))
        && bp.j.edges?.to?.air === 0.019667 && /; 0\.0197 s after its last word$/.test(toLine(bp.t))
        && /0\.0197 s after its last word \(the sound the cut delivers ends at 0\.2167 s, before its last frame does at 0\.225 s: not the 0\.02 s --post asks\)$/.test(toLine(bp2))
        && ea.j.from === 0.5666666666666667 && ea.j.edges?.from?.air === 0 && ea.j.edges?.from?.inside?.w === 'Now.' && ea.j.clipped?.map((x: any) => x.w).join(' ') === 'Now.' && /; it starts inside "Now\." \(0\.52-0\.60 s\)$/.test(fromLine(ea.t))
        && la.j.to === 0.5 && la.j.edges?.to?.air === 0 && la.j.edges?.to?.inside?.w === 'Now.' && la.j.clipped?.map((x: any) => x.w).join(' ') === 'Now.' && /; the cut's sound ends 0\.038 s before its last word ends$/.test(toLine(la.t))
        && lm.j.to === 0.9666666666666667 && lm.j.edges?.to?.air === 0.166667 && /; 0\.1667 s after its last word$/.test(toLine(lm.t))
        && lf.j.to === 0.9666666666666667 && lf.j.edges?.to?.air === 0.166667 && /; 0\.1667 s after its last word$/.test(toLine(lf.t))
        && /; 0\.2 s after its last word \(the source ends at 1\.00 s: not the 0\.5 s --post asks\)$/.test(toLine(l5))
        && inw?.air?.from === 0.1 && inw?.air?.to === 0.366667,
      [fromLine(blk.t), toLine(blk.t), JSON.stringify(blk.j.edges), toLine(bp.t), JSON.stringify(bp.j.edges?.to), toLine(bp2), fromLine(ea.t), JSON.stringify(ea.j.edges?.from), toLine(la.t), JSON.stringify(la.j.edges?.to),
        `${lm.j.to} ${toLine(lm.t)}`, `${lf.j.to} ${toLine(lf.t)}`, toLine(l5), JSON.stringify(inw)].join('\n'));
  }
  {
    // (codex's review of b3ff686. 1: "Long" at 0.1-0.8 s over "end." at 0.2-0.4 s, then "Oh." at 0.5-0.6 s and
    // "Later." at 0.7-0.9 s: --post 0 took the end to 0.8 s for "Long", past "Oh." and into "Later.", its captions
    // "Long end. Oh. Later."; it stops at "Oh." now, 0.5 s, "Long" clipped and the reason said. "Long" ending at
    // 0.81 s, "Later." at 0.8 s: 0.8 s, not 0.8333. 2: the word an edge of the sound falls in, of all of them: "Late."
    // at 0.51-0.529 s, inside one frame, was named for an end at 0.5333 s inside "Oops."; "Oops." now, and none
    // without it (silence); "Early." at 0.501-0.52 s for a start at 0.5 s, before it; none now)
    const Wb = (w: string, start: number, end: number) => ({ w, start, end });
    const one13 = (ws: ReturnType<typeof Wb>[]) => JSON.stringify({ lines: [{ words: ws }] });
    write('oh13.json', one13([Wb('Long', 0.1, 0.8), Wb('end.', 0.2, 0.4), Wb('Oh.', 0.5, 0.6), Wb('Later.', 0.7, 0.9)]));
    write('later13.json', one13([Wb('Long', 0.1, 0.81), Wb('end.', 0.2, 0.4), Wb('Later.', 0.8, 0.9)]));
    write('oops13.json', one13([Wb('Now.', 0.1, 0.505), Wb('Late.', 0.51, 0.529), Wb('Oops.', 0.53, 0.8)]));
    write('late13.json', one13([Wb('Now.', 0.1, 0.505), Wb('Late.', 0.51, 0.529)]));
    write('early13.json', one13([Wb('Early.', 0.501, 0.52), Wb('Now.', 0.522, 0.7)]));
    const go13 = (f: string, a: string[]) => ({ t: run(['snap', '--words', f, '--fps', '30', ...a]), j: json(run(['snap', '--words', f, '--fps', '30', ...a, '--json']).out) });
    const longCut = ['--from', '0.15', '--to', '0.31', '--pre', '0', '--post', '0'], nowCut = ['--from', '0.2', '--to', '0.45', '--pre', '0', '--post', '0.01'];
    const oh = go13('oh13.json', longCut), later = go13('later13.json', longCut), oops = go13('oops13.json', nowCut), late = go13('late13.json', nowCut);
    const early = go13('early13.json', ['--from', '0.6', '--to', '0.65', '--pre', '0.01', '--post', '0']);
    const lineOf = (r: { out: string }, side: string) => r.out.split('\n').find((l) => new RegExp(`^\\s+${side}\\s`).test(l)) ?? '';
    expect('snap: no end moves past the next word\'s start for an earlier word that ends later: "Long" stops at "Oh." (0.5 s), clipped, said, its captions "Long end."; at "Later." (0.8 s); an edge\'s "inside" the word whose span holds it, of all of them, else none: "Oops." not "Late.", none in silence, none before "Early."',
      oh.j.to === 0.5 && oh.j.captions?.to === 0.5 && oh.j.text === 'Long end.' && oh.j.clipped?.map((x: any) => x.w).join(' ') === 'Long' && oh.j.edges?.to?.inside?.w === 'Long'
        && oh.j.notes?.some((x: string) => /^"Long" \(0\.100-0\.800 s\) is clipped: .*can't end later without taking in part of "Oh\."$/.test(x)) && /; the cut's sound ends 0\.3 s before its last word ends$/.test(lineOf(oh.t, 'to'))
        && later.j.to === 0.8 && later.j.text === 'Long end.' && later.j.clipped?.map((x: any) => x.w).join(' ') === 'Long'
        && oops.j.edges?.to?.inside?.w === 'Oops.' && /then it ends inside "Oops\." \(0\.53-0\.80 s\)$/.test(lineOf(oops.t, 'to'))
        && late.j.edges?.to?.inside === null && /; 0\.005 s after its last word \(the next word, "Late\.", starts at 0\.51 s\)$/.test(lineOf(late.t, 'to'))
        && early.j.edges?.from?.inside === null && early.j.edges?.from?.air === 0.002 && !/inside/.test(lineOf(early.t, 'from')),
      [`oh: ${oh.j.to} ${oh.j.text} ${JSON.stringify(oh.j.clipped)} ${JSON.stringify(oh.j.edges?.to)} ${JSON.stringify(oh.j.notes)}`, lineOf(oh.t, 'to'), `later: ${later.j.to} ${later.j.text} ${JSON.stringify(later.j.clipped)}`,
        lineOf(oops.t, 'to'), JSON.stringify(oops.j.edges?.to), lineOf(late.t, 'to'), JSON.stringify(late.j.edges?.to), lineOf(early.t, 'from'), JSON.stringify(early.j.edges?.from)].join('\n'));
  }
  {
    // (codex's review of 7448f92: the words around a passage are limits no edge passes. "end." at 0.2-0.52 s, the last
    // word, and "Long" at 0.1-0.8 s both run past "Oh." at 0.5 s: the frame after "end." took the end to 0.5333 s, "Oh."
    // in the captions, the note saying the cut stopped short of it; "Long" to 0.9 s, "end." to 0.8 s, "Later." at
    // 0.7-1.1 s: to 0.8 s, all of "Oh." and part of "Later.". Both end at 0.5 s now, "Long end." the captions, both
    // clipped in one note; three words past it likewise. At the start, "Pre." at 0.1-0.62 s over "Bb" and "cc.":
    // the cut started on "Bb" at 0.3 s, "Pre." in the captions; at 0.6333 s now, both clipped. Words that only touch,
    // no frame between them, keep the frame after the last word, said, and since codex's review of db4e9fe the next
    // word's start it takes in clipped, its 13 ms heard; a passage the words around it leave no frame is refused,
    // said why)
    const Wc = (w: string, start: number, end: number) => ({ w, start, end });
    const one14 = (ws: ReturnType<typeof Wc>[]) => JSON.stringify({ lines: [{ words: ws }] });
    write('both14.json', one14([Wc('Long', 0.1, 0.8), Wc('end.', 0.2, 0.52), Wc('Oh.', 0.5, 0.6), Wc('Later.', 0.7, 0.9)]));
    write('later14.json', one14([Wc('Long', 0.1, 0.9), Wc('end.', 0.2, 0.8), Wc('Oh.', 0.5, 0.6), Wc('Later.', 0.7, 1.1)]));
    write('three14.json', one14([Wc('Aa', 0.1, 0.9), Wc('bb', 0.2, 0.7), Wc('cc.', 0.3, 0.6), Wc('Oh.', 0.5, 0.6), Wc('Later.', 1.0, 1.2)]));
    write('pre14.json', one14([Wc('Pre.', 0.1, 0.62), Wc('Bb', 0.3, 0.9), Wc('cc.', 0.5, 1.0), Wc('Next.', 1.3, 1.5)]));
    write('touch14.json', one14([Wc('Hi.', 0.1, 0.51), Wc('There.', 0.52, 0.8)]));
    write('none14.json', one14([Wc('Pre.', 0.1, 0.41), Wc('Mid.', 0.3, 0.6), Wc('Post.', 0.43, 0.8)]));
    const go14 = (f: string, a: string[]) => ({ t: run(['snap', '--words', f, '--fps', '30', ...a]), j: json(run(['snap', '--words', f, '--fps', '30', ...a, '--json']).out) });
    const tight = ['--pre', '0', '--post', '0'];
    const both = go14('both14.json', ['--from', '0.15', '--to', '0.31', ...tight]), later = go14('later14.json', ['--from', '0.15', '--to', '0.31', ...tight]);
    const three = go14('three14.json', ['--from', '0.15', '--to', '0.35', ...tight]), pre14 = go14('pre14.json', ['--from', '0.95', '--to', '0.97', ...tight]);
    const touch = go14('touch14.json', ['--from', '0.2', '--to', '0.3', ...tight]), none = run(['snap', '--words', 'none14.json', '--fps', '30', '--from', '0.415', '--to', '0.425', ...tight]);
    const names = (j: any) => (j.clipped ?? []).map((x: any) => x.w).join(' ');
    expect('snap: no edge passes the words around it: "Long" and "end." both past "Oh." end at 0.5 s, "Long end." the captions, both clipped in one note; three words likewise; "Bb" and "cc." under "Pre." start after it, at 0.6333 s, both clipped; words that only touch keep the frame after, said, the next word\'s start in it clipped; a passage left no frame refused',
      both.j.to === 0.5 && both.j.captions?.to === 0.5 && both.j.text === 'Long end.' && names(both.j) === 'Long end.'
        && both.j.notes?.some((x: string) => /^"Long" \(0\.100-0\.800 s\) and "end\." \(0\.200-0\.520 s\) are clipped: the sound a cut of this range delivers ends at 0\.5000 s .*without taking in part of "Oh\."$/.test(x))
        && !both.j.notes?.some((x: string) => /runs into|also hold/.test(x))
        && later.j.to === 0.5 && later.j.text === 'Long end.' && names(later.j) === 'Long end.'
        && three.j.to === 0.5 && three.j.text === 'Aa bb cc.' && names(three.j) === 'Aa bb cc.' && three.j.notes?.some((x: string) => /^"Aa" \(0\.100-0\.900 s\), "bb" \(0\.200-0\.700 s\) and "cc\." \(0\.300-0\.600 s\) are clipped: /.test(x))
        && pre14.j.from === 0.6333333333333333 && pre14.j.text === 'Bb cc.' && names(pre14.j) === 'Bb cc.'
        && pre14.j.notes?.some((x: string) => /^"Bb" \(0\.300-0\.900 s\) and "cc\." \(0\.500-1\.000 s\) are clipped: the cut starts at 0\.6333333333333333 s, and it can't start earlier without taking in part of "Pre\." \(it ends at 0\.6200 s\)$/.test(x))
        && touch.j.to === 0.5333333333333333 && touch.j.notes?.some((x: string) => /^"Hi\." runs into "There\." with no frame between them/.test(x))
        && JSON.stringify(touch.j.clipped) === JSON.stringify([{ w: 'There.', start: 0.52, end: 0.8, heard: { from: 0.52, to: 0.533333 } }])
        && none.code === 2 && /no frame holds "Mid\." \(0\.30-0\.60 s\) without part of the words around it: "Pre\." ends at 0\.41 s, "Post\." starts at 0\.43 s/.test(none.out),
      [`both: ${both.j.to} ${both.j.text} ${names(both.j)} ${JSON.stringify(both.j.notes)}`, `later: ${later.j.to} ${later.j.text} ${names(later.j)}`, `three: ${three.j.to} ${three.j.text} ${names(three.j)} ${JSON.stringify(three.j.notes)}`,
        `pre: ${pre14.j.from} ${pre14.j.text} ${names(pre14.j)} ${JSON.stringify(pre14.j.notes)}`, `touch: ${touch.j.to} ${JSON.stringify(touch.j.notes)} ${JSON.stringify(touch.j.clipped)}`, `none: ${none.code} ${none.out}`].join('\n'));
  }
  {
    // (codex's review of 17d015c. 1: the frame shared with a neighbour is only for words that touch, not overlap.
    // "end." at 0.501-0.8 s merely started in the frame "Oh." starts in (0.52 s): the frame after it was taken, a
    // cut of 0.511-0.519 s ran 0.5333-0.8 s, after "Oh." began, "Long end. Oh. Later." its captions. "Bb" at 0.3-0.4
    // s lies wholly inside "Pre." (0.1-0.62 s): the frame before it was taken, a cut of 0.621-0.629 s was 0.3-0.6 s,
    // wholly inside "Pre.". Neither 10 ms holds a frame: both refused now; and a cut whose free frames hold none of
    // the stretch asked for is refused too. 2: "cc." at 0.3-0.6 s, played from 0.4 s, in a cut that starts at
    // 0.6333 s after "Pre." ends: said heard from 0.6333 to 0.6 s, its first 0.333 s before playback; heard null now,
    // 0.1 s before playback and 0.2 s before the cut starts)
    const Wd = (w: string, start: number, end: number) => ({ w, start, end });
    const one15 = (ws: ReturnType<typeof Wd>[]) => JSON.stringify({ lines: [{ words: ws }] });
    write('end15.json', one15([Wd('Pre.', 0.1, 0.51), Wd('Long', 0.2, 0.9), Wd('end.', 0.501, 0.8), Wd('Oh.', 0.52, 0.6), Wd('Later.', 0.7, 1.1)]));
    write('start15.json', one15([Wd('Pre.', 0.1, 0.62), Wd('Bb', 0.3, 0.4), Wd('cc.', 0.5, 1.0), Wd('Next.', 0.63, 0.95)]));
    write('free15.json', one15([Wd('Pre.', 0.1, 0.62), Wd('Bb', 0.3, 0.4), Wd('cc.', 0.5, 1.0), Wd('Next.', 1.3, 1.5)]));
    const tight15 = ['--fps', '30', '--pre', '0', '--post', '0'];
    const endR = run(['snap', '--words', 'end15.json', '--from', '0.511', '--to', '0.519', ...tight15, '--json']);
    const startR = run(['snap', '--words', 'start15.json', '--from', '0.621', '--to', '0.629', ...tight15, '--json']);
    const freeR = run(['snap', '--words', 'free15.json', '--from', '0.621', '--to', '0.629', ...tight15, '--json']);
    const freeOk = json(run(['snap', '--words', 'free15.json', '--from', '0.65', '--to', '0.7', ...tight15, '--json']).out);
    const v15 = path.join('videos', 'v15');
    rmSync(path.join(root, v15), { recursive: true, force: true });
    write(path.join(v15, 'video.json'), JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/voice.wav', at: 0.4, from: 0.4, dur: 1 }] }));
    write(path.join(v15, 'data', 'words.json'), JSON.stringify({ audio: 'audio/voice.wav', lines: [{ text: 'Pre. Bb cc.', words: [Wd('Pre.', 0.1, 0.62), Wd('Bb', 0.2, 0.9), Wd('cc.', 0.3, 0.6)] }] }));
    mkdirSync(path.join(root, v15, 'audio'), { recursive: true });
    copyFileSync(path.join(root, 'tone2.wav'), path.join(root, v15, 'audio', 'voice.wav'));
    const hv15 = json(run(['snap', '--video', 'v15', '--from', '0.68', '--to', '0.73', '--pre', '0', '--post', '0', '--json']).out);
    const cc15 = (hv15.clipped ?? []).find((x: any) => x.w === 'cc.'), bb15 = (hv15.clipped ?? []).find((x: any) => x.w === 'Bb');
    expect('snap: the frame shared with a neighbour only where the words touch: a last word that starts in the next one\'s frame, a first one wholly inside the one before, refused where no frame is free of them, and a cut whose free frames hold none of the stretch; a word the cut and an edit both cut: heard null, each loss said',
      endR.code === 2 && /no frame holds "Long end\." \(0\.20-0\.90 s\) without part of the words around it: "Pre\." ends at 0\.51 s, "Oh\." starts at 0\.52 s/.test(endR.out)
        && startR.code === 2 && /no frame holds "Bb cc\." \(0\.30-1\.00 s\) without part of the words around it: "Pre\." ends at 0\.62 s, "Next\." starts at 0\.63 s/.test(startR.out)
        && freeR.code === 2 && /the frames that hold "Bb cc\." free of the words around it, 0\.6333333333333333 s to 1 s, hold none of that stretch/.test(freeR.out)
        && freeOk.from === 0.6333333333333333 && freeOk.to === 1 && freeOk.text === 'cc.'
        && JSON.stringify(freeOk.clipped) === JSON.stringify([{ w: 'Bb', start: 0.3, end: 0.4, heard: null }, { w: 'cc.', start: 0.5, end: 1, heard: { from: 0.633333, to: 1 } }])
        && hv15.from === 0.6333333333333333 && hv15.text === 'Bb' && cc15?.heard === null && JSON.stringify(bb15?.heard) === JSON.stringify({ from: 0.633333, to: 0.9 })
        && hv15.notes?.some((x: string) => x === '"cc." isn\'t heard, none of its 0.300 s (0.300-0.600 s as spoken): its first 0.300 s: 0.100 s before the video\'s audio plays it, 0.200 s before the cut starts (0.6333333333333333 s)')
        && hv15.notes?.some((x: string) => /^"Bb" is heard in part, 0\.267 s of its 0\.700 s \(0\.200-0\.900 s as spoken, 0\.633-0\.900 s heard\): its first 0\.433 s: 0\.200 s before the video's audio plays it, 0\.233 s before the cut starts/.test(x)),
      [`end: ${endR.code} ${endR.out.slice(0, 300)}`, `start: ${startR.code} ${startR.out.slice(0, 300)}`, `free: ${freeR.code} ${freeR.out.slice(0, 300)}`, `free ok: ${freeOk.from}-${freeOk.to} ${freeOk.text} ${JSON.stringify(freeOk.clipped)}`,
        `heard: ${hv15.from} ${hv15.text} ${JSON.stringify(hv15.clipped)} ${JSON.stringify(hv15.notes)}`].join('\n'));
  }
  {
    // (codex's review of df0ec9d. 1: every clipped word has its heard part, null where none: "Bb", left out wholly by
    // the cut's edge, had no "heard" (above, free15.json). 2: a silence-only stretch with no whole frame inside it,
    // 0.412-0.418 s at 30 fps between words at 0.1-0.2 and 0.8-0.9 s, rounded inward past it, to 0.4333-0.4667 s; the
    // frame that holds it now, 0.4-0.4333 s; a word ending in that frame, at 0.405 s, in it and said. One across a
    // frame's edge, 0.43-0.436 s, keeps the frame inside the pause that holds part of it, 0.4333-0.4667 s, as before.
    // Codex's review of db4e9fe: that word's 5 ms in "clipped", heard 0.4-0.405 s, and its note, as a passage's
    // clipped word has; the pause's JSON with every field a passage's has, "edges" too)
    const We = (w: string, start: number, end: number) => ({ w, start, end });
    write('gap16.json', JSON.stringify({ lines: [{ words: [We('Aa.', 0.1, 0.2)] }, { words: [We('Bb.', 0.8, 0.9)] }] }));
    const gap = (from: string, to: string) => json(run(['snap', '--words', 'gap16.json', '--fps', '30', '--from', from, '--to', to, '--json']).out);
    const g1 = gap('0.412', '0.418'), g2 = gap('0.43', '0.436'), g3 = gap('0.41', '0.48');
    const gt = run(['snap', '--words', 'gap16.json', '--fps', '30', '--from', '0.412', '--to', '0.418']);
    write('gap16b.json', JSON.stringify({ lines: [{ words: [We('Cc.', 0.3, 0.405)] }, { words: [We('Dd.', 0.8, 0.9)] }] }));
    const g4 = run(['snap', '--words', 'gap16b.json', '--fps', '30', '--from', '0.412', '--to', '0.418']);
    const g4j = json(run(['snap', '--words', 'gap16b.json', '--fps', '30', '--from', '0.412', '--to', '0.418', '--json']).out);
    const g4main = json(run(['snap', '--words', 'gap16b.json', '--fps', '30', '--from', '0.31', '--to', '0.39', '--json']).out);
    const keys = (x: any) => Object.keys(x ?? {}).join(' '), edgeKeys = (x: any) => `${keys(x?.edges?.from)} | ${keys(x?.edges?.to)}`;
    expect('snap: a silence-only stretch with no whole frame inside it gets the frames that hold it, never frames past it: 0.412-0.418 s, 0.4-0.4333 s, a word ending in that frame said; inside the pause where those frames hold part of it, 0.43-0.436 s and 0.41-0.48 s to 0.4333-0.4667 s',
      g1.from === 0.4 && g1.to === 0.43333333333333335 && g1.range?.first === 12 && g1.range?.end === 13 && g1.text === ''
        && g2.from === 0.43333333333333335 && g2.to === 0.4666666666666667 && g2.text === '' && g3.from === 0.43333333333333335 && g3.to === 0.4666666666666667
        && /no word is heard between 0\.412 s and 0\.418 s, and no whole frame lies between them: the edges are on the frame that holds it \(0\.4 to 0\.43333333333333335 s\), no word in it/.test(gt.out)
        && g4j.from === 0.4 && g4j.to === 0.43333333333333335 && g4j.text === 'Cc.' && /the edges are on the frame that holds it \(0\.4 to 0\.43333333333333335 s\), with "Cc\."/.test(g4.out),
      [JSON.stringify(g1), JSON.stringify(g2), JSON.stringify(g3), gt.out, g4.out].join('\n'));
    expect('snap: a word a silence-only stretch\'s frame catches is clipped, as a passage\'s word is: "Cc." 0.3-0.405 s in the frame 0.4-0.4333 s, "clipped" [Cc. 0.3-0.405, heard 0.4-0.405], its note said; the JSON has every field a passage\'s has, "edges" too; a pause frame with no word, "clipped" []',
      JSON.stringify(g4j.clipped) === JSON.stringify([{ w: 'Cc.', start: 0.3, end: 0.405, heard: { from: 0.4, to: 0.405 } }])
        && g4j.notes?.some((x: string) => x === '"Cc." (0.300-0.405 s) is clipped: the cut starts at 0.4 s, where the frame that holds --from 0.412 starts, and it ends inside that frame, before the stretch asked for')
        && /\n  note: "Cc\." \(0\.300-0\.405 s\) is clipped: the cut starts at 0\.4 s/.test(g4.out)
        && g4main.text === 'Cc.' && !!g4main.edges && keys(g4j) === keys(g4main) && edgeKeys(g4j) === edgeKeys(g4main) && g4j.inward === null
        && g4j.sound?.from === 0.4 && g4j.sound?.to === 0.43333333333333335 && g4j.edges?.from?.inside?.w === 'Cc.' && g4j.edges?.to?.inside === null
        && keys(g1) === keys(g4main) && JSON.stringify(g1.clipped) === '[]',
      [`pause: ${keys(g4j)}; ${edgeKeys(g4j)}`, `passage: ${keys(g4main)}; ${edgeKeys(g4main)}`, JSON.stringify(g4j, null, 2)].join('\n'));
  }
  {
    // (codex's review of f24ad81: words alone have no end, and a pause after the last word said "to Infinity s (the
    // source ends)" in both edges' "why"; no later timed word said instead, no earlier one at the start, and a
    // refusal with no frame between --from and --to "the source ends at Infinity s, )": no end said. No Infinity or
    // NaN anywhere, text or JSON)
    write('late17.json', JSON.stringify({ lines: [{ words: [{ w: 'Late.', start: 0.1, end: 0.2 }] }] }));
    const late = (from: string, to: string, j = true) => run(['snap', '--words', 'late17.json', '--fps', '30', '--from', from, '--to', to, ...(j ? ['--json'] : [])]);
    const after = late('0.412', '0.418'), afterT = late('0.412', '0.418', false), before = late('0.012', '0.018'), thin = late('0.4', '0.4000005', false);
    const aj = json(after.out), bj = json(before.out);
    const bad = (s: string) => /Infinity|NaN/.test(s);
    expect('snap: a pause with no later timed word and no end known says so, never "Infinity s": "a pause from 0.200 s ("Late." ends), with no later timed word"; before the first word, "the source starts, no earlier timed word"; no frame between --from and --to refused with no end said; no Infinity or NaN in text or JSON',
      aj.edges?.from?.why === 'no word is heard between --from 0.412 and --to 0.418: they lie in a pause from 0.200 s ("Late." ends), with no later timed word' && aj.edges?.to?.why === aj.edges?.from?.why
        && bj.edges?.from?.why === 'no word is heard between --from 0.012 and --to 0.018: they lie in a pause from 0.000 s (the source starts, no earlier timed word) to 0.100 s ("Late." starts)'
        && thin.code === 2 && /--from 0\.400 --to 0\.400: no frame between them$/.test(thin.out.trim())
        && after.code === 0 && afterT.code === 0 && before.code === 0 && ![after.out, afterT.out, before.out, thin.out].some(bad),
      [after.out, afterT.out, before.out, thin.out].join('\n'));
  }
  // an interlaced picture (60 fps motion woven into 30 frames, its top field first) is made progressive before it is
  // scaled or encoded: its fields woven together comb every moving edge, which ffmpeg's idet counts, and Instagram's API
  // and X take progressive scan only (codex's sixth review)
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=720x480:r=60:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=2:sample_rate=48000', '-vf', 'tinterlace=mode=interleave_top,setfield=tff',
    '-c:v', 'libx264', '-preset', 'veryfast', '-flags', '+ildct+ilme', '-x264-params', 'tff=1', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'interlaced.mp4']);
  const combed = (file: string) => {
    const e = Bun.spawnSync([FFMPEG, '-nostats', '-i', path.join(root, file), '-vf', 'idet', '-an', '-f', 'null', '-'], { stderr: 'pipe' }).stderr.toString();
    const m = [...e.matchAll(/Multi frame detection: TFF:\s*(\d+)\s*BFF:\s*(\d+)\s*Progressive:\s*(\d+)/g)].pop();
    return m ? { woven: +m[1]! + +m[2]!, progressive: +m[3]! } : undefined;
  };
  r = run(['burn', 'interlaced.mp4', '--out', 'out/interlaced.mp4']);
  const ci = combed('interlaced.mp4'), co = combed('out/interlaced.mp4');
  expect('burn: an interlaced picture (top field first) comes out progressive, not its fields woven into combed frames',
    r.code === 0 && vs(probe('interlaced.mp4'))?.field_order === 'tt' && ci !== undefined && ci.woven > 50 && co !== undefined && co.progressive > 50 && co.woven < 8, `${r.out}\nsource ${JSON.stringify(ci)}, burned ${JSON.stringify(co)}`);
  // the same, turned: a display matrix turns it a quarter counterclockwise (a phone's footage stored on its side), and
  // a white box at its stored top left shows at the bottom left. ffmpeg turns it upright before any filter, so made
  // progressive then, its fields are columns and every frame stays combed (codex's seventh review): it is made
  // progressive as stored, then turned, in cut and burn, and comes out upright as shown. Combing is counted on the
  // frames turned back as stored (a quarter clockwise), where the fields are rows
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=720x480:r=60:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=2:sample_rate=48000', '-vf', 'drawbox=x=0:y=0:w=200:h=120:color=white:t=fill,tinterlace=mode=interleave_top,setfield=tff',
    '-c:v', 'libx264', '-preset', 'veryfast', '-flags', '+ildct+ilme', '-x264-params', 'tff=1', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'boxed-interlaced.mp4']);
  ff(['-display_rotation', '90', '-i', 'boxed-interlaced.mp4', '-c', 'copy', 'turned-interlaced.mp4']);
  write('plan-turned.json', JSON.stringify({ shots: [{ at: 0, x: 0.5 }] }));
  const combedStored = (file: string) => {
    const e = Bun.spawnSync([FFMPEG, '-nostats', '-i', path.join(root, file), '-vf', 'transpose=clock,idet', '-an', '-f', 'null', '-'], { stderr: 'pipe' }).stderr.toString();
    const m = [...e.matchAll(/Multi frame detection: TFF:\s*(\d+)\s*BFF:\s*(\d+)\s*Progressive:\s*(\d+)/g)].pop();
    return m ? { woven: +m[1]! + +m[2]!, progressive: +m[3]! } : undefined;
  };
  /** The mean luma of a frame's four corners as shown (each 13% of the width and 21% of the height, in from the edges). */
  const corners = (file: string) => {
    const j = vs(probe(file));
    let w = +j?.width, h = +j?.height;
    if (Math.abs(+(j?.side_data_list?.find((d: any) => d.rotation !== undefined)?.rotation ?? 0)) % 180 === 90) [w, h] = [h, w];
    const px = existsSync(path.join(root, file)) ? gray(file, 0.5) : new Uint8Array(0);
    const mean = (x0: number, y0: number) => {
      let s = 0, n = 0;
      for (let y = Math.round(y0 * h); y < Math.round((y0 + 0.21) * h); y++) for (let x = Math.round(x0 * w); x < Math.round((x0 + 0.13) * w); x++) { s += px[y * w + x]; n++; }
      return Math.round(s / n);
    };
    return { w, h, bl: mean(0.02, 0.76), tl: mean(0.02, 0.03), tr: mean(0.85, 0.03), br: mean(0.85, 0.76) };
  };
  const upright = (c: ReturnType<typeof corners>) => c.bl >= 240 && c.tl < 200 && c.tr < 200 && c.br < 200;
  const rtb = run(['burn', 'turned-interlaced.mp4', '--out', 'out/turned.burn.mp4']);
  const rtc = run(['cut', 'turned-interlaced.mp4', '--from', '0', '--to', '2', '--plan', 'plan-turned.json', '--size', '404x720', '--out', 'out/turned.cut.mp4']);
  const tsrc = corners('turned-interlaced.mp4'), tb = corners('out/turned.burn.mp4'), tc = corners('out/turned.cut.mp4');
  const csrc = combedStored('turned-interlaced.mp4'), cb = combedStored('out/turned.burn.mp4'), cc = combedStored('out/turned.cut.mp4');
  expect('burn and cut: a quarter-turned interlaced picture is made progressive as stored (not left combed down its columns), and comes out upright as shown (480x720, and 404x720 cut)',
    rtb.code === 0 && rtc.code === 0 && vs(probe('turned-interlaced.mp4'))?.field_order === 'tt' && upright(tsrc) && tsrc.w === 480
    && csrc !== undefined && csrc.woven > 50 && cb !== undefined && cb.progressive > 50 && cb.woven < 8 && cc !== undefined && cc.progressive > 50 && cc.woven < 8
    && upright(tb) && tb.w === 480 && tb.h === 720 && upright(tc) && tc.w === 404 && tc.h === 720,
    `${rtb.out}\n${rtc.out}\nas stored: source ${JSON.stringify(csrc)}, burned ${JSON.stringify(cb)}, cut ${JSON.stringify(cc)}\ncorners: source ${JSON.stringify(tsrc)}, burned ${JSON.stringify(tb)}, cut ${JSON.stringify(tc)}`);
  // a WebM streamed to a pipe records no length (ffprobe: N/A): burn reads it from its packets, not -t 0
  const encs = Bun.spawnSync([FFMPEG, '-hide_banner', '-encoders'], { stdout: 'pipe' }).stdout.toString();
  if (/libvpx-vp9/.test(encs) && /libopus/.test(encs)) {
    const piped = ff(['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=2:sample_rate=48000', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '300k', '-c:a', 'libopus', '-f', 'webm', '-']);
    writeFileSync(path.join(root, 'streamed.webm'), piped.stdout);
    const wm = probe('streamed.webm');
    r = run(['burn', 'streamed.webm', '--out', 'out/streamed.mp4']);
    pj = probe('out/streamed.mp4');
    expect('burn: a streamed VP9/Opus WebM with no recorded length is burned whole, its length measured from its packets (2 s), said', !(+wm.format?.duration > 0) && r.code === 0 && near(+vs(pj)?.duration, 2, 1 / 30 + 1e-3) && near(+as(pj)?.duration, 2, 0.05)
      && /records no length .*2\.000 s, measured from its packets/.test(r.out), `${r.out}\n${JSON.stringify(wm.format ?? {})}`);
  } else console.log('skip  burn: a streamed WebM (this ffmpeg has no libvpx-vp9 or libopus to make one)');
  r = run(['burn', 'picture.mp4', '--audio', 'out/audio.en.wav', '--out', 'out/v.clean.mp4']);
  pj = probe('out/v.clean.mp4');
  expect('burn: --audio longer than the picture is cut at the picture\'s end', r.code === 0 && near(+as(pj)?.duration, 3, 0.05) && near(+vs(pj)?.duration, 3, 1 / 30 + 1e-3) && /longer than the picture/.test(r.out), r.out + JSON.stringify(as(pj) ?? {}).slice(0, 200));
  r = run(['burn', 'src.mp4', '--size', '1080x1920', '--out', 'out/nope.mp4']);
  expect('burn: --size of another shape is refused (exit 2)', r.code === 2 && /another shape/.test(r.out), r.out);
  r = run(['burn', 'delayed.mp4', '--out', 'out/delayed.own.mp4']);
  x = pcm('out/delayed.own.mp4');
  const ownOnset = onset(x), ownLen = x.length;
  r = run(['burn', 'delayed.mp4', '--audio', 'out/delayed.wav', '--out', 'out/delayed.burn.mp4']);
  x = pcm('out/delayed.burn.mp4');
  expect('burn: a sound 0.8 s after the first frame is at 0.8 s in the MP4, from the picture or from audio\'s file, as long as the picture', r.code === 0 && near(ownOnset, 38400, 96) && ownLen === 144000 && near(onset(x), 38400, 96) && x.length === 144000, `${r.out}\nown: onset ${ownOnset}, ${ownLen}; --audio: onset ${onset(x)}, ${x.length}`);
  // (and in the copy with no edit lists, 0.8 s after the picture's first frame still, both 1024 samples later)
  r = run(['burn', 'delayed.mp4', '--audio', 'out/delayed.wav', '--no-edit-lists', '--out', 'out/delayed.api.mp4']);
  x = pcm('out/delayed.api.mp4');
  const dframes = Bun.spawnSync([FFPROBE, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-read_intervals', '%+#2', '-of', 'csv=p=0', 'out/delayed.api.mp4'], { cwd: root, stdout: 'pipe' }).stdout.toString().match(/[\d.]+/g)?.map(Number) ?? [];
  expect('burn --no-edit-lists: a sound 0.8 s after the first frame stays 0.8 s after the picture\'s frames, both 1024 samples later, no edit list, every sample kept',
    r.code === 0 && near(onset(x), 38400 + 1024, 96) && x.length === 144000 + 1024 && dframes[0] === 0 && near(dframes[1], 1 / 30 + PRIMING, 1e-3) && elsts('out/delayed.api.mp4') === 0,
    `${r.out}\nonset ${onset(x)}, ${x.length} samples; frames at ${dframes.join(', ')}`);
  r = run(['burn', 'picture.mp4', '--audio', 'out/spiky.wav', '--out', 'out/spiky.mp4']);
  lv = loud('out/spiky.mp4');
  expect('burn: audio\'s -1.5 dBTP leaves the encoded AAC at or under -1 dBTP', r.code === 0 && lv.TP <= -1.0 && !/FAIL\s+sound/.test(run(['check', 'out/spiky.mp4']).out), r.out + JSON.stringify(lv));
  // a mix the AAC encode takes over -1 dBTP (bursts of noise, its true peak at -1.5 as a WAV): read after the encode
  // and the sound encoded again quieter, the picture copied; and a picture's own sound over the ceiling likewise
  r = run(['audio', '--media', 'bursts.wav', '--out', 'out/bursts.wav']);
  const wavTP = loud('out/bursts.wav').TP;
  r = run(['burn', 'pic6.mp4', '--audio', 'out/bursts.wav', '--out', 'out/bursts.mp4']);
  lv = loud('out/bursts.mp4');
  pj = probe('out/bursts.mp4');
  const ck = run(['check', 'out/bursts.mp4']);
  expect('burn: noise bursts at -1.5 dBTP the AAC encode takes over: delivered at or under -1 dBTP, every try reported, the picture and the sound\'s length kept', r.code === 0 && near(wavTP, -1.5, 0.05) && lv.TP <= -1.0
    && new RegExp(`true peak ${lv.TP.toFixed(1)} dBTP`).test(r.out) && (/the AAC encode took the true peak to -?\d\.\d dBTP, over -1 dBTP: the sound encoded again \(try 1 of 4\)/.test(r.out) || !/try 1/.test(r.out))
    && +vs(pj)?.nb_frames === 180 && pcm('out/bursts.mp4').length === 288000 && ck.code === 0, `${r.out}\n${JSON.stringify(lv)}\n${ck.out}`);
  r = run(['burn', 'loud.mp4', '--no-edit-lists', '--out', 'out/loud.burn.mp4']);
  lv = loud('out/loud.burn.mp4');
  expect('burn --no-edit-lists: a picture whose own sound peaks over -1 dBTP is delivered at or under it, said, the file encoded again with no edit list either', r.code === 0 && lv.TP <= -1.0 && /the sound encoded again \(try 1 of 4\)/.test(r.out) && run(['check', 'out/loud.burn.mp4']).code === 0
    && boxPaths('out/loud.burn.mp4').includes('moov/trak') && !boxPaths('out/loud.burn.mp4').some((b) => /\/(edts|elst)$/.test(b)), r.out + JSON.stringify(lv) + boxPaths('out/loud.burn.mp4').join(' '));

  // ----------------------------------------------------------------------------------------------------------
  // sheet
  r = run(['sheet', 'out/v.en.mp4', '--n', '4', '--guides', '--out', 'out/sheet.png']);
  const sh = vs(probe('out/sheet.png'));
  expect('sheet: four 9:16 frames in a row with the guides\' legend', r.code === 0 && sh?.width === 8 + 4 * (360 + 8) && sh?.height === 8 + (640 + 28 + 8) + 6 * 24 + 12 && /ad-overlay guides/.test(r.out), r.out + JSON.stringify(sh ?? {}).slice(0, 200));
  // TikTok's buttons, filled magenta: from x 780 below y 840 (a frame's point (X, Y) is at (8 + X/3, 36 + Y/3) here)
  r = run(['sheet', 'picture.mp4', '--n', '1', '--guides', '--out', 'out/sheet1.png']);
  const img = rgb('out/sheet1.png');
  const tint = (X: number, Y: number) => { const i = (Math.round(36 + Y / 3) * img.w + Math.round(8 + X / 3)) * 3; return img.px[i] - img.px[i + 1]; };
  expect('sheet --guides: TikTok\'s buttons drawn from x 780 below y 840', r.code === 0 && tint(800, 1000) > 40 && tint(950, 1200) > 40 && tint(760, 1000) < 15 && tint(900, 800) < 15, `${r.out}\ntint at (800,1000) ${tint(800, 1000)}, (950,1200) ${tint(950, 1200)}, (760,1000) ${tint(760, 1000)}, (900,800) ${tint(900, 800)}`);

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
  expect('check: a black first frame is a warning to look at, saying why (exit 0)', r.code === 0 && /WARN\s+first frame is black/.test(r.out) && /what a feed shows before play where no cover is set/.test(r.out) && /ok\s+last frame/.test(r.out), r.out);
  r = run(['check', 'silent.mp4']);
  expect('check: a silent sound track is a warning to look at (exit 0)', r.code === 0 && /WARN\s+sound: silent/.test(r.out), r.out);
  r = run(['check', 'loud.mp4']);
  expect('check: a true peak over -1 dBTP fails (exit 1), naming burn, which fixes it', r.code === 1 && /FAIL\s+sound: .*over the -1 dBTP ceiling/.test(r.out) && /Make it with burn .*until it is at or under -1 dBTP/.test(r.out), r.out);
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
    // (codex's tenth review, 12: a probe of the file being written that fails, an ffprobe stand-in that can't read a
    // .part file: burn and cut stop, saying so, and leave no .part behind. They once left it)
    const badProbe = path.join(fakeDir, process.platform === 'win32' ? 'ffprobe.cmd' : 'ffprobe');
    if (process.platform === 'win32') writeFileSync(badProbe, `@echo off\r\necho %* | findstr /C:".part." >nul && (echo can't read a partial file 1>&2& exit /b 1)\r\n"${FFPROBE}" %*\r\n`);
    else writeFileSync(badProbe, `#!/bin/sh\ncase "$*" in *.part.*) echo "can't read a partial file" >&2; exit 1;; esac\nexec "${FFPROBE}" "$@"\n`, { mode: 0o755 });
    const probeWith = (args: string[]) => {
      const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, FFMPEG, FFPROBE: badProbe } });
      return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
    };
    const rpb = probeWith(['burn', 'f60x61.mp4', '--out', 'out/badprobe.mp4']);
    const rpc = probeWith(['cut', 'f60x61.mp4', '--from', '0', '--to', '1', '--plan', 'held-plan.json', '--size', '64x64', '--out', 'out/badprobe.cut.mp4']);
    expect('burn and cut: a probe of the file being written that fails stops them (exit 2), said, and leaves no .part behind',
      rpb.code === 2 && /out\/\.[0-9a-f]{8}\.part\.mp4: ffprobe can't read it/.test(rpb.out) && rpc.code === 2 && /out\/\.[0-9a-f]{8}\.part\.mp4: ffprobe can't read it/.test(rpc.out)
      && !['badprobe.mp4', 'badprobe.cut.mp4'].some((f) => existsSync(path.join(root, 'out', f))) && !leftIn('out'), `${rpb.out}\n${rpc.out}`);
  } finally { rmSync(fakeDir, { recursive: true, force: true }); }

  // ----------------------------------------------------------------------------------------------------------
  // usage
  r = run(['snap', '--size', '1080x1920']);
  expect('usage: an option of another mode is refused (exit 2)', r.code === 2 && /isn't an option of snap/.test(r.out), r.out);
  r = run(['--help']);
  expect('usage: --help prints the header', r.code === 0 && /snap:/.test(r.out) && /check:/.test(r.out) && /half-open/.test(r.out) && /-1\.5 dBTP/.test(r.out) && !/import /.test(r.out), r.out.slice(0, 300));
  expect('usage: --help says --fps only caps (a 20 fps picture stays 20) and names a constant-rate conversion to raise one, and half a tick of a clock',
    /--fps only caps: a 20 fps picture stays 20/.test(r.out) && /-vf fps=30/.test(r.out) && /half a tick of its clock/.test(r.out), r.out.slice(0, 300));
  expect('usage: --help says burn writes an ordinary MP4, every sample kept, and --no-edit-lists the copy for the publishing APIs, named <name>.<version>.api.mp4, 21 ms longer; and the one rate rule, a stretch ahead of the limit\'s clock, one stray frame set aside',
    /An ordinary MP4, which every place\s+takes by hand/.test(r.out) && /\[--no-edit-lists\]/.test(r.out) && /<name>\.<version>\.api\.mp4/.test(r.out) && /every sample of the sound kept/.test(r.out)
    && /the file 21 ms longer/.test(r.out) && /gets ahead of a clock ticking at L/.test(r.out) && /one stray frame set aside/.test(r.out) && !/or all of the file's/.test(r.out)
    && !/give way to the AAC encoder's priming/.test(r.out), r.out.slice(0, 300));
} finally {
  for (const d of [root, kit]) for (let i = 0; i < 20; i++) { try { rmSync(d, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
