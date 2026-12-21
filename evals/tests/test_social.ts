#!/usr/bin/env bun
// Offline tests of social-package's scripts/social.ts: check's counts for each destination (X's weighted count:
// Japanese double, a link 23 found as twitter-text v3 finds it, under every ending in its lists (.camera, punycode,
// Cyrillic), a bare domain under a country code included, emoji 2; Instagram's five hashtags; LinkedIn's 3,000;
// Bluesky's graphemes; TikTok's two limits; a Short's title, description and hashtags), a Short's title and cover
// under --full (including a truncated picture and a video named cover.jpg), the note about links (file
// names aren't links), caption files beside a post (their sizes, LinkedIn's automatic captions), the media rules on
// small clips ffmpeg makes from its own test sources (a 1080x1920 30 fps H.264/AAC clip, one at 60 fps, MP3 audio,
// MPEG-4 Part 2, VP9 and HEVC video, 4:4:4 colour, the index at the end, a long one, a wide one, a 2.67:1 one, ones
// over 1920 px wide, a still PNG, Matroska and MOV, one at 30 Mbps, one of non-square pixels, TikTok's 360 to 4096 px,
// a WebM streamed to a pipe with no length recorded, a raw H.264 stream with none at all, a 120 fps burst in a file
// averaging 24 (the stretch named, frames 1 to 61), 61 then 59 fps and 41 then 39 timed to the microsecond, a steady 60, 61 and 41 timed to the
// millisecond, one frame early or extra, 20 and 8 fps and the constant-rate copy that fixes them, one JPEG frame with
// 5 s of sound, 10:01 and 5:00 for TikTok, 0.4 s and 20:01 for X, about 31 Mbps for Instagram, ffmpeg's edit lists and
// the encode without them that keeps a flash and a beep together, sound that starts 1 s into the picture and a click
// in the first 21 ms through it, an interlaced one, the same stored turned 90 degrees (burn its fix), a steady 60.5
// and 40.5 fps, a steady 60 with one frame extra, a steady 61 and 60 for one second on a millisecond clock (and 60
// from 0.6 ms) and the same copied onto 1/16384 s (and 60 onto 1/90000 s), 36 frames of a steady 60.5 fps and 65 of
// a steady 61 on a millisecond clock and copied onto 1/90000 s, a 120 fps file's even frames with frame 5 kept too on
// 1/15360 s and on milliseconds (one stray frame set aside), the frames a player shows (a cut copied from a GOP's middle, the
// 120 at 120 fps an edit list hides left out; a last frame shown long after the rest, 18.25 fps on average where
// ffprobe gives 30; a cut whose last frame lasts 1/120 s, 30 fps), a regular picture named by its own rate (a steady 66 fps on a
// millisecond clock, three frames 10 ms apart, three 17 ticks of 1/1024 s apart, 243 frames of a steady 60.5 copied
// from milliseconds onto 1/15360 s; three 10 then 33 ms apart, not regular), ones for Threads' API (edit lists,
// the index at the end, interlaced, 118 Mbps) and Facebook's (360x640, interlaced, 30 then 24 fps, a frame dropped
// every half second, one dropped, one early, a steady 30 on a 1/16000 clock and on a millisecond one, the same copied
// onto 1/16384 s, 29.97 on 1/90000 s and on milliseconds, 23.976 copied from milliseconds onto 1/600 s, 60 then
// 57.14 fps, a last frame held a second (and the
// same hold a frame earlier, a short last frame), 60 fps on a 1/100 s clock, a frame a tick after the one before,
// 44.1 kHz mono at 80 kbps, 16:9 and 2.39:1, a silent track, a quiet 192 kbps track in an MP4 and a MOV, 23.976 fps
// against its 24 on a millisecond clock and on 1/90000 s, named, a warning, 24 and 23.9), 22.98 fps against TikTok's 23,
// 45 frames of a steady 60.3 on a millisecond clock and copied onto 1/90000 s, 24 frames on a 1/1000000 clock ahead of
// 60 by exactly 1,002 µs (and a tick less and more), 40 fps with two frames repeated a tick later and 91 frames in 4 s
// with one, a second of 60 fps cut short before packet 48 and before packet 59 (every place, both routes), and by
// shorts.ts's rule 61 fps on 1/90 s and 120 fps jittered on milliseconds missing their last frame, not 30 fps on 1/75 s a
// tick over its slot, 2 s of 30 fps cut to its first packet (and the rule for one frame alone), Motion JPEG in a MOV
// read as any video (a 120 fps burst in its 24 fps average, and the same cut short), 15:1 and
// 1:15 for Instagram's and Threads' APIs' 0.01:1 to 10:1, the copy with no edit list of a 4 s 23 fps master, a 5:00
// one, 4 s of picture with 6 s of sound, 93 frames in 4 s with 16 kHz sound and 92 at 23.08 fps with 96 kHz (its
// length and average rate by route said, a 30 fps copy, its sound at 48 kHz, or a cut named), AAC signalled as Main, an
// MKV for Instagram's API, and the copies the fixes make), each codec, container and shape held where the place sets it, the
// route (--route app|api: a 320x320 file for TikTok by hand and through its API; the codecs, containers, frame rates,
// lengths, Instagram's width and bitrate, its edit lists, index and scan only an API gives, Threads' and Facebook's
// too, notes by hand; X's scan, pixels and AAC profile on both), twitter-text's tables in their own file
// with their license (a query or a port after a bare domain counted as twitter-text 3.1.0's parseTweet counts it),
// platforms.md agreeing with check, the usage errors, and cover's JPEG and preview (never over the source, a hard link
// included; a frame of non-square pixels drawn square; of two video streams, the one it reports; the frame on screen at
// --at, the last shown at or before it, taken by its own time (frames 0.5 ms apart on a 1 MHz clock, a frame a tick
// after the one before on 1/90000 s, a transparent video's, an open GOP's leading frames, an AVI's with B-frames and
// packets without a pts; a stream copy that starts on a leading frame refused, as shorts.ts refuses it), and --at
// within the picture, from its first frame, its end exact in ticks on a millisecond and a microsecond clock and where
// pictureEnd puts it between ticks (N frames at their rate, 26/30 s, 2.08 s at 12.5 fps on 1/60 s), --at said as typed
// (17 decimals, 101); never written through an output that is a hard link to another file, nor over a file beside
// it at its .part name (one linked, an earlier output, the source); a folder at --out or --preview; names of 240
// letters; a preview name it can't hold refused before the cover is written, and one named as a folder of the
// other, through a junction too, refused before any folder is made; a run that fails in a junction to no folder
// taking away the folders it made and none that were there; on Windows the cover put back where the preview, open
// elsewhere, can't be put in place, and the folders the run made taken away, those that were there left, past 260
// characters too).
// Needs ffmpeg and ffprobe (libvpx-vp9 and libx265 for two groups, skipped without); no network, no paid call.
// Run: bun evals/tests/test_social.ts
import { existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const SCRIPT = path.join(REPO, 'skills', 'social-package', 'scripts', 'social.ts');
const root = mkdtempSync(path.join(os.tmpdir(), 'audara-social-test-'));
let passed = 0, failed = 0;

function run(args: string[], env: Record<string, string> = {}): { code: number; out: string } {
  const p = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, ...env } });
  return { code: p.exitCode ?? -1, out: p.stdout.toString() + p.stderr.toString() };
}
function expect(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`ok    ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`); }
}
/** A post folder with the given files (relative to the temp root). */
function post(dir: string, files: Record<string, string | Buffer>): string {
  mkdirSync(path.join(root, dir), { recursive: true });
  for (const [f, body] of Object.entries(files)) writeFileSync(path.join(root, dir, f), body);
  return dir;
}
/** A clip from ffmpeg's own test sources, made once. */
function clip(name: string, args: string[]): string {
  const p = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', ...args, path.join(root, name)], { stdout: 'pipe', stderr: 'pipe' });
  if (p.exitCode !== 0) throw new Error(`ffmpeg couldn't make ${name}: ${p.stderr.toString()}`);
  return name;
}
const picture = (size: string, fps: number, secs: number) => ['-f', 'lavfi', '-i', `testsrc2=s=${size}:r=${fps}:d=${secs}`];
const tone = (secs: number) => ['-f', 'lavfi', '-i', `sine=f=440:r=48000:d=${secs}`];
const h264 = ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p'];
const aac = ['-c:a', 'aac', '-ac', '2', '-b:a', '128k'];
const front = ['-movflags', '+faststart', '-shortest'];
// (no edit lists: ffmpeg writes them unless told not to, for AAC's start-up delay and for B-frames; Instagram's publishing
// API takes none)
const noEdits = ['-bf', '0', '-use_editlist', '0'];
/** A JPEG's or PNG's size from its header. */
function imageSize(file: string): [number, number] | undefined {
  const b = readFileSync(file);
  if (b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return undefined;
}
/** The width and height of the leftmost green box in a picture: the runs of green pixels through its middle. */
function greenBox(file: string): [number, number] | undefined {
  const size = imageSize(path.join(root, file));
  if (!size) return undefined;
  const [W, H] = size;
  const px = Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, file), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdout: 'pipe' }).stdout;
  const green = (x: number, y: number) => { const i = (y * W + x) * 3; return px[i + 1] > 160 && px[i] < 100 && px[i + 2] < 100; };
  let left = -1;
  for (let x = 0; x < W && left < 0; x++) for (let y = 0; y < H; y++) if (green(x, y)) { left = x; break; }
  if (left < 0) return undefined;
  const ys = Array.from({ length: H }, (_, y) => y).filter((y) => green(left + 3, y));
  const mid = ys[Math.floor(ys.length / 2)];
  let w = 0; while (left + w < W && green(left + w, mid)) w++;
  const cx = left + Math.floor(w / 2);
  let top = mid; while (top > 0 && green(cx, top - 1)) top--;
  let h = 0; while (top + h < H && green(cx, top + h)) h++;
  return [w, h];
}

try {
  // the clips
  const good = clip('good.mp4', [...picture('1080x1920', 30, 5), ...tone(5), ...h264, ...aac, ...front]);
  const fast = clip('fast.mp4', [...picture('720x1280', 60, 2), ...tone(2), ...h264, ...aac, ...front]);
  const small = clip('small.mp4', [...picture('720x1280', 30, 2), ...tone(2), ...h264, ...aac, ...front]);
  const mp3 = clip('mp3.mp4', [...picture('1080x1920', 30, 2), ...tone(2), ...h264, '-c:a', 'libmp3lame', ...front]);
  const mpeg4 = clip('mpeg4.mp4', [...picture('1080x1920', 30, 2), ...tone(2), '-c:v', 'mpeg4', '-q:v', '8', ...aac, ...front]);
  const chroma = clip('chroma.mp4', [...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv444p', ...aac, ...front]);
  const slow = clip('slow.mp4', [...picture('720x1280', 30, 2), ...tone(2), ...h264, ...aac, '-shortest']);
  const long = clip('long.mp4', [...picture('180x320', 30, 190), ...tone(190), ...h264, ...aac, ...front]);
  const wide = clip('wide.mp4', [...picture('640x360', 30, 2), ...tone(2), ...h264, ...aac, ...front]);

  // X: the weighted count
  const ja = (n: number) => '日本語の説明です'.repeat(20).slice(0, n);
  let d = post('videos/v/posts/x/ja', { 'text.txt': ja(140), 'upload.md': '# X\n' });
  let r = run(['check', d]);
  expect('x: 140 Japanese characters count 280 and pass', r.code === 0 && /280 of 280 as X counts/.test(r.out), r.out);
  d = post('videos/v/posts/x/ja2', { 'text.txt': ja(141) });
  r = run(['check', d, '--destination', 'x']);
  expect('x: 141 Japanese characters count 282 and fail', r.code === 1 && /FAIL\s+text\.txt\s+282 as X counts/.test(r.out), r.out);
  const url = 'https://example.com/a/very/long/path/that/goes/on/and/on/for/a/while';
  d = post('videos/v/posts/x/link', { 'text.txt': `${'a'.repeat(256)} ${url}` });
  r = run(['check', d]);
  expect(`x: a ${url.length}-character link counts 23 (256 + 1 + 23 = 280 passes)`, r.code === 0 && /280 of 280/.test(r.out), r.out);
  d = post('videos/v/posts/x/link2', { 'text.txt': `${'a'.repeat(257)} ${url}.` });
  r = run(['check', d]);
  expect('x: one more character fails (a full stop after a link is not part of it)', r.code === 1 && /282 as X counts/.test(r.out), r.out);
  r = run(['check', d, '--premium']);
  expect('x --premium: 282 passes under 25,000, with the "Show more" note', r.code === 0 && /282 of 25,000/.test(r.out) && /Show more/.test(r.out), r.out);
  d = post('videos/v/posts/x/emoji', { 'text.txt': 'a👍🏽🇧🇷 1️⃣ é — “q” ü #one #two' });
  r = run(['check', d]);
  // a 1, 👍🏽 2, 🇧🇷 2, space 1, 1️⃣ 2, space 1, é 1, space 1, — 1, space 1, “q” 3, space 1, ü 1, " #one #two" 10: 28
  expect('x: emoji sequences 2 each, Latin, dashes and quotes 1, and a note for two hashtags', /28 of 280/.test(r.out) && /note\s+hashtags\s+2: #one #two/.test(r.out), r.out);
  d = post('videos/v/posts/x/mail', { 'text.txt': 'write to me@example.com or see www.example.org/page' });
  r = run(['check', d]);
  // "write to me@example.com or see " 31 (an email isn't a link), www.example.org/page 23
  expect('x: an email address is not a link, www. is', /54 of 280/.test(r.out), r.out);
  // links as twitter-text finds them (a review found a link swallowing the Japanese after it: a false pass)
  d = post('videos/v/posts/x/ja-link', { 'text.txt': '日'.repeat(120) + '詳しくはhttps://example.com/aから本本本' });
  r = run(['check', d]);
  // 120 x 2 + 詳しくは 8 + the link 23 + から本本本 10 = 281: the link ends where its path's characters do
  expect('x: Japanese right after a link is text again, 2 each (281 fails)', r.code === 1 && /FAIL\s+text\.txt\s+281 as X counts/.test(r.out), r.out);
  d = post('videos/v/posts/x/ja-bare', { 'text.txt': '詳しくはexample.com/aから' });
  r = run(['check', d]);
  expect('x: a bare domain right after Japanese is a link, and only the domain and its path (8 + 23 + 4 = 35)', /35 of 280/.test(r.out), r.out);
  d = post('videos/v/posts/x/tlds', { 'text.txt': 'a example.de b example.de/x c www.example.de d example.co e example.shop f example.zz' });
  r = run(['check', d]);
  // a 2, example.de 23 (one name under a country code: twitter-text v3 counts it), " b " 3, 23, " c " 3, 23, " d " 3,
  // 23, " e " 3, 23 (a generic ending posts use), " f " 3, example.zz 10 (no such ending): 142
  expect('x: country codes as twitter-text v3 has them, and the generic endings posts use (142)', /142 of 280/.test(r.out), r.out);
  // a bare domain under a country code is 23 to X (a review found "audara.io" counted 9: check passed a post X
  // refuses at 294), and so is a file name that looks like one
  d = post('videos/v/posts/x/io', { 'text.txt': 'x'.repeat(270) + ' audara.io' });
  r = run(['check', d]);
  expect('x: 270 characters and " audara.io" count 294 and fail', r.code === 1 && /FAIL\s+text\.txt\s+294 as X counts/.test(r.out), r.out);
  d = post('videos/v/posts/x/files', { 'text.txt': 'see main.py, README.md and fal.ai' });
  r = run(['check', d]);
  // "see " 4, main.py 23, ", " 2, README.md 23, " and " 5, fal.ai 23: 80
  expect('x: main.py, README.md and fal.ai are 23 each, as X counts them (80)', /80 of 280/.test(r.out), r.out);
  d = post('videos/v/posts/x/paths', { 'text.txt': 'https://en.wikipedia.org/wiki/Foo_(bar) HTTPS://EXAMPLE.COM. https://日本.jp/a です' });
  r = run(['check', d]);
  // 23 + 1 + 23 + "." 1 + 1 + 23 + 1 + です 4 = 77: parentheses in a path, capitals, a domain in Japanese
  expect('x: a path with parentheses, capitals and a Japanese domain are links (77)', /77 of 280/.test(r.out), r.out);
  // every ending twitter-text knows, from its own lists (a review found 270 letters and " a.camera" counted 279: X
  // counts .camera a link, 294, and refuses the post); the expected counts are twitter-text 3.1.0's parseTweet's
  d = post('videos/v/posts/x/camera', { 'text.txt': 'x'.repeat(270) + ' a.camera' });
  r = run(['check', d]);
  expect('x: 270 characters and " a.camera" count 294 and fail (.camera is one of twitter-text\'s endings)', r.code === 1 && /FAIL\s+text\.txt\s+294 as X counts/.test(r.out), r.out);
  d = post('videos/v/posts/x/endings', { 'text.txt': 'see a.camera, b.photography, c.xn--p1ai and news.google' });
  r = run(['check', d]);
  // "see " 4, 23, ", " 2, 23, ", " 2, 23 (punycode), " and " 5, 23: 105
  expect('x: .camera, .photography, punycode (.xn--p1ai) and .google are links (105)', /105 of 280/.test(r.out), r.out);
  d = post('videos/v/posts/x/scripts', { 'text.txt': 'd.онлайн, x.中国 and https://пример.рф/a' });
  r = run(['check', d]);
  // d.онлайн 23, ", " 2, x.中国 23, " and " 5, https://пример.рф/a 23: 76 (endings in other scripts are in its lists)
  expect('x: endings in Cyrillic and Chinese are links, with a protocol or without (76)', /76 of 280/.test(r.out), r.out);
  d = post('videos/v/posts/x/unknown', { 'text.txt': 'https://example.zz/a/very/long/path/that/goes/on' });
  r = run(['check', d]);
  expect('x: an ending twitter-text doesn\'t know is no link, with a protocol too (48 characters, not 23)', /48 of 280/.test(r.out), r.out);
  // a bare domain with a query or a port and no path is its domain alone, the rest text (a review found
  // "example.com?utm_source=video" counted 23 whole: 280 where X counts 297); with a path, all of it is the link.
  // The counts are twitter-text 3.1.0's parseTweet's
  for (const [tail, want, code] of [[' example.com?utm_source=video', 297, 1], [' example.com:8080', 285, 1], [' example.com:8080/x', 280, 0], [' example.com/?q=1', 280, 0]] as const) {
    r = run(['check', post(`videos/v/posts/x/q${want}${code}${tail.length}`, { 'text.txt': 'a'.repeat(256) + tail })]);
    expect(`x: 256 letters and "${tail}" count ${want}, as twitter-text 3.1.0 does`, r.code === code && new RegExp(code ? `FAIL\\s+text\\.txt\\s+${want} as X counts` : `${want} of 280`).test(r.out), r.out);
  }
  r = run(['check', post('videos/v/posts/x/qtext', { 'text.txt': 'see example.com?a=b.co then' })]);
  // "see " 4, example.com 23, "?a=b.co" 7 (the query is text, and no link is looked for in it), " then" 5: 39
  expect('x: a query after a bare domain is text, a domain inside it no link (39)', /39 of 280/.test(r.out), r.out);

  // twitter-text's tables in a file of their own, with its copyright, its license and what was changed (a review
  // found them inside social.ts with neither license nor notice); the counts above are unchanged with them
  const scripts = path.join(REPO, 'skills', 'social-package', 'scripts');
  const tldFile = path.join(scripts, 'twitter-text-tlds.ts'), tldLicense = path.join(scripts, 'LICENSE-twitter-text.txt');
  const tldText = existsSync(tldFile) ? readFileSync(tldFile, 'utf8') : '';
  expect('twitter-text-tlds.ts keeps the upstream header: copyright, Apache-2.0, source and version, and that it was reformatted', tldText.startsWith('// Copyright 2018 Twitter, Inc.\n// Licensed under the Apache License, Version 2.0\n// http://www.apache.org/licenses/LICENSE-2.0\n') && /twitter-text 3\.1\.0/.test(tldText) && /https:\/\/github\.com\/twitter\/twitter-text/.test(tldText) && /reformatted from validGTLD\.js and validCCTLD\.js/.test(tldText) && /LICENSE-twitter-text\.txt/.test(tldText), tldText.slice(0, 900));
  const licenseText = existsSync(tldLicense) ? readFileSync(tldLicense, 'utf8') : '';
  expect('the Apache License 2.0 text is beside it, as the twitter-text package has it', /^Copyright 2011 Twitter, Inc\./.test(licenseText) && /Apache License\s+Version 2\.0, January 2004/.test(licenseText) && /4\. Redistribution\./.test(licenseText) && /9\. Accepting Warranty or Additional Liability\./.test(licenseText), licenseText.slice(0, 300));
  let tables: { TLD_GENERIC?: string[]; TLD_COUNTRY?: string[] } = {};
  try { tables = await import(tldFile); } catch {}
  const socialText = readFileSync(SCRIPT, 'utf8');
  expect("social.ts imports the tables (1,259 generic endings, 315 country codes, as twitter-text 3.1.0 has them) and doesn't copy them", tables.TLD_GENERIC?.length === 1259 && tables.TLD_COUNTRY?.length === 315 && tables.TLD_GENERIC[0] === '삼성' && tables.TLD_GENERIC.at(-1) === 'onion' && tables.TLD_COUNTRY.at(-1) === 'ac' && /from '\.\/twitter-text-tlds'/.test(socialText) && !/삼성/.test(socialText), `${tables.TLD_GENERIC?.length} ${tables.TLD_COUNTRY?.length}`);
  const notice = readFileSync(path.join(REPO, 'NOTICE'), 'utf8'), license = readFileSync(path.join(REPO, 'LICENSE'), 'utf8');
  expect('NOTICE names twitter-text: what, where, its copyright, its license and where its text is; LICENSE lists its copyright', /\ntwitter-text\n-+\nhttps:\/\/github\.com\/twitter\/twitter-text\nCopyright 2018 Twitter, Inc\. Apache License 2\.0\./.test(notice) && /skills\/social-package\/scripts\/twitter-text-tlds\.ts/.test(notice) && /LICENSE-twitter-text\.txt/.test(notice) && /Copyright 2018 Twitter, Inc\./.test(license), notice.slice(notice.indexOf('twitter-text') - 40, notice.indexOf('twitter-text') + 900));

  // Instagram: five hashtags, mentions, links
  d = post('videos/v/posts/instagram/en', { 'text.txt': 'A caption #one #two #three #four #five', 'upload.md': 'steps' });
  r = run(['check', d]);
  expect('instagram: five hashtags pass, and no media is a note', r.code === 0 && /ok\s+hashtags\s+5:/.test(r.out) && /media\s+not checked/.test(r.out), r.out);
  d = post('videos/v/posts/instagram/en6', { 'text.txt': 'A caption #one #two #three #four #five #six @a @b see example.com' });
  r = run(['check', d, '--destination', 'instagram']);
  expect('instagram: six hashtags fail (the cap since December 2025)', r.code === 1 && /FAIL\s+hashtags\s+6: .*takes 5 a post/.test(r.out), r.out);
  expect('instagram: a link is a note (plain text, link in bio)', /note\s+links\s+example\.com: .*link in bio/.test(r.out), r.out);
  expect('instagram: a missing upload.md is a note', /note\s+upload\.md/.test(r.out), r.out);
  d = post('videos/v/posts/instagram/long', { 'text.txt': 'é'.repeat(2200) });
  r = run(['check', d]);
  expect('instagram: 2,200 accented characters pass (characters, not bytes)', r.code === 0 && /2,200 of 2,200 characters/.test(r.out), r.out);
  d = post('videos/v/posts/instagram/long2', { 'text.txt': 'é'.repeat(2201) });
  r = run(['check', d]);
  expect('instagram: 2,201 fail', r.code === 1 && /2,201 characters: Instagram's limit is 2,200/.test(r.out), r.out);
  d = post('videos/v/posts/instagram/mentions', { 'text.txt': Array.from({ length: 21 }, (_, i) => `@user${i}`).join(' ') });
  r = run(['check', d]);
  expect('instagram: 21 @mentions fail', r.code === 1 && /21 @mentions/.test(r.out), r.out);
  // the note about links reads what a reader takes for a link (a review found file names noted as links)
  d = post('videos/v/posts/instagram/files', { 'text.txt': 'The code: main.py, README.md, setup.sh' });
  r = run(['check', d]);
  expect('instagram: main.py, README.md and setup.sh are no links (no note)', r.code === 0 && !/links/.test(r.out), r.out);
  for (const [i, link] of ['audara.io/x', 'https://a.io', 'www.example.de', 'bbc.co.uk'].entries()) {
    r = run(['check', post(`videos/v/posts/instagram/link${i}`, { 'text.txt': `More at ${link} today` })]);
    expect(`instagram: ${link} is a link (a note)`, new RegExp(`note\\s+links\\s+${link.replace(/[./]/g, '\\$&')}: `).test(r.out), r.out);
  }

  // LinkedIn: 3,000 and the "see more" cut
  d = post('videos/v/posts/linkedin/en', { 'text.txt': 'x'.repeat(3000) });
  r = run(['check', d]);
  expect('linkedin: 3,000 characters pass, with where "see more" cuts', r.code === 0 && /3,000 of 3,000/.test(r.out) && /see more/.test(r.out), r.out);
  d = post('videos/v/posts/linkedin/en2', { 'text.txt': 'x'.repeat(3001) });
  r = run(['check', d]);
  expect('linkedin: 3,001 characters fail', r.code === 1 && /3,001 characters: LinkedIn's limit is 3,000/.test(r.out), r.out);

  // Threads, Bluesky
  d = post('videos/v/posts/threads/en', { 'text.txt': 'y'.repeat(501) });
  r = run(['check', d]);
  expect('threads: 501 characters fail', r.code === 1 && /501 characters: Threads' limit is 500/.test(r.out), r.out);
  d = post('videos/v/posts/bluesky/en', { 'text.txt': '🇧🇷'.repeat(150) + 'é'.repeat(150) });
  r = run(['check', d]);
  expect('bluesky: 300 graphemes pass (a flag is one)', r.code === 0 && /300 of 300 graphemes/.test(r.out), r.out);
  d = post('videos/v/posts/bluesky/en2', { 'text.txt': 'z'.repeat(301) });
  r = run(['check', d]);
  expect('bluesky: 301 graphemes fail', r.code === 1 && /301 graphemes/.test(r.out), r.out);
  d = post('videos/v/posts/bluesky/bytes', { 'text.txt': '👨‍👩‍👧'.repeat(200) });
  r = run(['check', d]);
  expect('bluesky: 200 family emoji (200 graphemes, 3,600 bytes) fail on bytes', r.code === 1 && /3,600 bytes: Bluesky's limit is 3,000/.test(r.out), r.out);

  // TikTok: the API's 2,200 is advice, the app's 4,000 a limit; hashtags
  d = post('videos/v/shorts/s/posts/tiktok/en', { 'text.txt': 'w'.repeat(2201) + ' #a #b' });
  r = run(['check', d]);
  expect("tiktok (a short's post): over 2,200 warns, exits 0; 2 hashtags pass", r.code === 0 && /warn\s+text\.txt\s+2,207 characters: over 2,200/.test(r.out) && /ok\s+hashtags\s+2:/.test(r.out) && /TikTok, en/.test(r.out), r.out);
  d = post('videos/v/shorts/s/posts/tiktok/en2', { 'text.txt': 'w'.repeat(4001) + ' #a #b #c #d #e #f' });
  r = run(['check', d]);
  expect('tiktok: over 4,000 fails; six hashtags warn', r.code === 1 && /FAIL\s+text\.txt\s+4,019 characters: over 4,000/.test(r.out) && /warn\s+hashtags\s+6:/.test(r.out), r.out);
  d = post('videos/v/shorts/s/posts/tiktok/emoji', { 'text.txt': '😀'.repeat(1101) });
  r = run(['check', d]);
  expect('tiktok: 1,101 emoji are 2,202 UTF-16 units, as its API counts (a warning)', r.code === 0 && /1,101 characters \(2,202 UTF-16 units/.test(r.out), r.out);

  // YouTube Shorts: title, description, hashtags, links
  d = post('videos/v/posts/youtube-shorts/en', { 'title.txt': 'T'.repeat(101), 'description.txt': 'See https://example.com\n' + Array.from({ length: 61 }, (_, i) => `#tag${i}`).join(' ') });
  r = run(['check', d]);
  expect('youtube-shorts: a 101-character title fails', r.code === 1 && /title\.txt\s+101 characters: YouTube's limit is 100/.test(r.out), r.out);
  expect('youtube-shorts: 61 hashtags fail (all ignored)', /61: over 60, YouTube ignores every hashtag/.test(r.out), r.out);
  expect('youtube-shorts: a link in the description is a note (Related Video)', /note\s+links\s+https:\/\/example\.com: .*Related Video/.test(r.out), r.out);
  d = post('videos/v/posts/youtube-shorts/pt', { 'title.txt': 'Um título curto #Shorts', 'description.txt': 'Uma descrição.' });
  r = run(['check', d]);
  expect('youtube-shorts: a good title and description pass; #Shorts is a note', r.code === 0 && /ok\s+title\.txt\s+23 characters/.test(r.out) && /#Shorts isn't needed/.test(r.out), r.out);
  d = post('videos/v/posts/youtube-shorts/es', { 'text.txt': 'Hola' });
  r = run(['check', d]);
  expect('youtube-shorts: text.txt alone is noted, and no title warns', r.code === 0 && /text\.txt\s+YouTube takes a title/.test(r.out) && /warn\s+title\.txt\s+none/.test(r.out), r.out);

  // Only a full Shorts post needs both files, in that language's own folder.
  r = run(['check', d, '--full']);
  expect('youtube-shorts --full: text.txt supplies neither title nor cover', r.code === 1 && /FAIL\s+title\.txt/.test(r.out) && /FAIL\s+cover/.test(r.out), r.out);
  const still = clip('cover.png', ['-f', 'lavfi', '-i', 'testsrc2=s=1080x1920', '-frames:v', '1']);
  const jpg = clip('still.jpg', ['-f', 'lavfi', '-i', 'testsrc2=s=1080x1920', '-frames:v', '1']), jpgBytes = readFileSync(path.join(root, jpg));
  const coverPng = readFileSync(path.join(root, still));
  const shortsPost = (name: string, files: Record<string, string | Buffer>) => post(`videos/v/posts/youtube-shorts/${name}`, files);
  for (const [ext, image] of [['jpg', jpgBytes], ['jpeg', jpgBytes], ['png', coverPng]] as const) {
    d = shortsPost(ext, { 'title.txt': 'A publishing title', [`cover.${ext}`]: image });
    r = run(['check', d, '--full']);
    expect(`youtube-shorts --full: a title and cover.${ext} pass without --media`, r.code === 0, r.out);
  }
  r = run(['check', d, '--full', '--media', wide]);
  expect('youtube-shorts --full: the video limits still apply', r.code === 1 && /wider than tall/.test(r.out), r.out);
  const squareCover = clip('square-cover.png', ['-f', 'lavfi', '-i', 'testsrc2=s=640x640', '-frames:v', '1']);
  d = shortsPost('square', { 'title.txt': 'A title', 'cover.png': readFileSync(path.join(root, squareCover)), 'cover.jpg': '' });
  r = run(['check', d, '--full']);
  expect('youtube-shorts --full: a 640 px square cover works even beside a bad export',
    r.code === 0 && /ok\s+cover\.png\s+640x640/.test(r.out) && /warn\s+cover\.jpg/.test(r.out), r.out);
  for (const [name, title] of [['missing', undefined], ['empty', ''], ['blank', '\uFEFF \r\n\t']] as const) {
    d = shortsPost(name, { 'cover.jpg': jpgBytes, ...(title === undefined ? {} : { 'title.txt': title }) });
    r = run(['check', d, '--full']);
    expect(`youtube-shorts --full: ${name} title fails with a good cover`, r.code === 1 && /FAIL\s+title\.txt/.test(r.out), r.out);
  }
  for (const [name, file, content] of [
    ['preview only', 'cover-preview.png', coverPng], ['empty', 'cover.jpg', ''], ['corrupt', 'cover.png', 'broken'],
    ['truncated PNG', 'cover.png', coverPng.subarray(0, coverPng.length / 2)],
    ['truncated JPEG', 'cover.jpg', jpgBytes.subarray(0, jpgBytes.length / 2)],
    ['missing JPEG end marker', 'cover.jpeg', jpgBytes.subarray(0, -2)],
    ['broken PNG with intact ends', 'cover.png', Buffer.concat([coverPng.subarray(0, 48), coverPng.subarray(-12)])],
    ['wrong extension', 'cover.jpg', coverPng],
    ['too small', 'cover.png', readFileSync(path.join(root, clip('tiny-cover.png', ['-f', 'lavfi', '-i', 'color=s=32x32', '-frames:v', '1'])))],
    ['renamed video', 'cover.jpg', readFileSync(path.join(root, small))],
  ] as const) {
    d = shortsPost(`cover-${name}`, { 'title.txt': 'A title', [file]: content });
    r = run(['check', d, '--full']);
    expect(`youtube-shorts --full: ${name} fails with a good title`, r.code === 1 && /FAIL\s+cover/.test(r.out), r.out);
  }
  d = post('elsewhere/full', { 'title.txt': 'A title' });
  mkdirSync(path.join(root, d, 'cover.jpg'));
  r = run(['check', d, '--destination', 'youtube-shorts', '--full']);
  expect('--destination youtube-shorts --full: a folder named cover.jpg fails', r.code === 1 && /FAIL\s+cover/.test(r.out), r.out);
  r = run(['check', d, '--destination', 'youtube-shorts']);
  expect('plain check ignores an unusable cover', r.code === 0, r.out);
  r = run(['check', post('videos/v/posts/instagram/full', { 'text.txt': 'A caption' }), '--full']);
  expect('--full leaves other destinations alone', r.code === 0, r.out);
  r = run(['cover', still, '--full', '--out', 'invalid.jpg']);
  expect('--full is a check option only', r.code === 2 && /--full is for check/.test(r.out), r.out);

  // Facebook: advice only
  d = post('videos/v/posts/facebook/en', { 'text.txt': 'Watch #a #b #c #d #e #f at https://example.com' });
  r = run(['check', d]);
  expect('facebook: six hashtags warn and a link is a note, exit 0', r.code === 0 && /warn\s+hashtags\s+6:/.test(r.out) && /note\s+links/.test(r.out), r.out);

  // not UTF-8
  d = post('videos/v/posts/threads/latin1', { 'text.txt': Buffer.from([0x63, 0x61, 0x66, 0xe9]) });
  r = run(['check', d]);
  expect('a text that is not UTF-8 fails', r.code === 1 && /not UTF-8/.test(r.out), r.out);

  // caption files beside a post
  d = post('videos/v/posts/bluesky/caps', { 'text.txt': 'hi', 'subtitles.en.srt': '1\n00:00:00,000 --> 00:00:01,000\nhi\n', 'subtitles.en.vtt': 'WEBVTT\n\n00:00.000 --> 00:01.000\nhi\n' + 'x'.repeat(20_001) });
  r = run(['check', d]);
  expect('bluesky: an SRT fails (WebVTT only), a VTT over 20,000 bytes fails', r.code === 1 && /FAIL\s+subtitles\.en\.srt\s+Bluesky takes WebVTT/.test(r.out) && /FAIL\s+subtitles\.en\.vtt\s+20,0\d\d bytes/.test(r.out), r.out);
  d = post('videos/v/posts/facebook/caps', { 'text.txt': 'hi', 'clip.srt': '1\n00:00:00,000 --> 00:00:01,000\nhi\n', 'clip.en_US.srt': '1\n00:00:00,000 --> 00:00:01,000\nhi\n' });
  r = run(['check', d]);
  expect('facebook: an SRT named without its locale fails, name.en_US.srt passes', r.code === 1 && /FAIL\s+clip\.srt\s+Facebook reads the language from the name/.test(r.out) && /ok\s+clip\.en_US\.srt/.test(r.out), r.out);
  d = post('videos/v/posts/x/caps', { 'text.txt': 'hi', 'subtitles.en.vtt': 'WEBVTT\n' });
  r = run(['check', d]);
  expect('x: a VTT fails (SRT only)', r.code === 1 && /X takes SRT \(\.srt\) only/.test(r.out), r.out);
  d = post('videos/v/posts/instagram/caps', { 'text.txt': 'hi', 'subtitles.en.srt': '1\n00:00:00,000 --> 00:00:01,000\nhi\n' });
  r = run(['check', d]);
  expect('instagram: a caption file is a note (it takes none)', r.code === 0 && /note\s+subtitles\.en\.srt\s+Instagram takes no caption file/.test(r.out), r.out);
  d = post('videos/v/posts/threads/caps', { 'text.txt': 'hi', 'subtitles.en.srt': '1\n00:00:00,000 --> 00:00:01,000\nhi\n' });
  r = run(['check', d]);
  expect('threads: a caption file is a note, and no automatic captions are promised', r.code === 0 && /note\s+subtitles\.en\.srt\s+Threads takes no caption file: captions burned into the video\n/.test(r.out), r.out);
  // a caption file's size for Bluesky's 20,000 bytes: check reports it, the SRT's too (a review found platforms.md
  // said subtitles.ts did)
  const cue = (i: number) => `${i + 1}\n00:00:${String(i % 60).padStart(2, '0')},000 --> 00:00:${String(i % 60).padStart(2, '0')},900\nline ${i}\n\n`;
  d = post('videos/v/posts/bluesky/size', { 'text.txt': 'hi', 'talk.en.vtt': 'WEBVTT\n\n00:00.000 --> 00:01.000\nhi\n', 'talk.pt.srt': Array.from({ length: 40 }, (_, i) => cue(i)).join('') });
  r = run(['check', d]);
  const srtBytes = statSync(path.join(root, d, 'talk.pt.srt')).size, vttBytes = statSync(path.join(root, d, 'talk.en.vtt')).size;
  expect("bluesky: a VTT's bytes against 20,000, and an SRT's bytes in its FAIL", new RegExp(`ok\\s+talk\\.en\\.vtt\\s+${vttBytes} of 20,000 bytes`).test(r.out) && new RegExp(`FAIL\\s+talk\\.pt\\.srt\\s+Bluesky takes WebVTT \\(\\.vtt\\) only, 20,000 bytes a file.*this SRT is ${srtBytes.toLocaleString('en-US')} bytes`).test(r.out), r.out);
  // LinkedIn's automatic captions (a review found the table saying none)
  d = post('videos/v/posts/linkedin/caps', { 'text.txt': 'hi' });
  r = run(['check', d]);
  expect('linkedin: a note on its automatic captions, their languages, the review and the switch', r.code === 0 && /note\s+captions\s+LinkedIn adds automatic captions \(English, Spanish, Portuguese, French, German, Italian, Indonesian, Turkish, Arabic and Dutch\) unless "Add auto captions" is switched off/.test(r.out) && /Review captions before viewers can see them/.test(r.out) && /LinkedIn Help, automatic captions/.test(r.out), r.out);

  // platforms.md says what check holds to (a review found TikTok's hashtags, figures with no source, the caption
  // file's size and LinkedIn's automatic captions wrong there)
  const md = readFileSync(path.join(REPO, 'skills', 'social-package', 'references', 'platforms.md'), 'utf8');
  const section = (h: string) => md.split(/\n## /).find((s) => s.startsWith(h)) ?? '';
  const row = (h: string, place: string) => section(h).split('\n').find((l) => l.startsWith(`| ${place} |`)) ?? '';
  const ttTags = row('The words', 'TikTok').split('|')[3] ?? '';
  expect("platforms.md: TikTok's hashtags as check advises them (2 to 3, TikTok's; 5 reported)", /2 to 3/.test(ttTags) && /5/.test(ttTags) && /reported/.test(ttTags) && !/3 to 5/.test(ttTags), ttTags);
  r = run(['check', post('videos/v/posts/tiktok/four', { 'text.txt': 'hi #a #b #c #d' })]);
  expect('tiktok: four hashtags are a note saying 2 to 3, as platforms.md does', r.code === 0 && /note\s+hashtags\s+4: .*TikTok advises 2 to 3/.test(r.out), r.out);
  const words = section('The words');
  expect('platforms.md: no hashtag figure without a source (LinkedIn 3 to 5, a Short 3 to 5)', !/3 to 5/.test(row('The words', 'LinkedIn')) && !/3 to 5/.test(row('The words', 'YouTube Shorts')) && /up to 3 show/.test(row('The words', 'YouTube Shorts')) && /reported/.test(row('The words', 'Instagram')), words);
  expect('platforms.md: Threads has no "one topic tag" (no source for it)', !/one topic tag/.test(md), section('Threads'));
  expect("platforms.md: social.ts check reports a caption file's size for Bluesky, not subtitles.ts", !/subtitles\.ts reports its\s+size/.test(md) && /social\.ts check/.test(section('Bluesky')), section('Bluesky'));
  const liCaps = row('Captions', 'LinkedIn');
  expect('platforms.md: LinkedIn has automatic captions, with a review, and a switch', !/\|\s*none\s*\|\s*$/.test(liCaps) && /automatic/i.test(liCaps + section('LinkedIn')) && /review/i.test(liCaps) && /Add auto captions/.test(section('LinkedIn')), `${liCaps}\n${section('LinkedIn')}`);
  // and the rules this change's review added: X's 25 Mbps, the containers, a bare domain counted 23 by X
  const xRow = row('One file for all', 'X'), allFile = section('One file for all');
  expect("platforms.md: X's web upload takes 25 Mbps of video, the copy from the approved version beside it", /25 Mbps/.test(xRow) && /25 Mbps/.test(section('X')) && /--out\s+<name>\.<version>\.x-web-720p30\.mp4/.test(section('X')), `${xRow}\n${section('X')}`);
  expect('platforms.md: the containers, as check holds them (Instagram and Threads MP4 or MOV; TikTok MP4, WebM or MOV; Bluesky with MPEG)', /Instagram and Threads, MP4 or MOV/.test(allFile) && /TikTok's posting API, MP4, WebM or MOV/.test(allFile) && /Bluesky, MP4, MPEG, WebM or MOV/.test(allFile) && /still picture/.test(allFile), allFile);
  expect('platforms.md: X counts a bare domain (audara.io, README.md) as a link; elsewhere a file name is no link', /audara\.io/.test(row('The words', 'X')) && /README\.md/.test(row('The words', 'X')) && /main\.py, README\.md and setup\.sh are file names/.test(words), words);
  // and the rules the third reviews added: twitter-text's endings, TikTok's sizes, a streamed WebM's length, a cover
  // of non-square pixels
  expect("platforms.md: X finds links under twitter-text's own endings (a.camera)", /twitter-text's own lists/.test(row('The words', 'X')) && /a\.camera/.test(row('The words', 'X')), row('The words', 'X'));
  expect("platforms.md: TikTok's posting API takes 360 to 4096 px a side", /360 to 4096 px a side/.test(row('One file for all', 'TikTok')), row('One file for all', 'TikTok'));
  expect('platforms.md: a streamed WebM is measured from its packets (no FAIL for no length), and the copy that writes it', /measured from its packets/.test(allFile) && /ffmpeg -i in\.webm -c\s+copy out\.webm/.test(allFile) && !/file with no length isn't a video/.test(allFile), allFile);
  expect('platforms.md: a cover of non-square pixels is drawn as it shows, in square pixels', /social\.ts cover` draws its frame that shape,\s+in square pixels/.test(allFile), allFile);
  // and the fourth review's: the route a post goes up by, the fastest frame rate a file holds, a query or a port
  // after a bare domain
  expect("platforms.md: the route (--route api): TikTok's 360 to 4096 px a FAIL through its API, a note by hand", /`--route api`/.test(allFile) && /a note by hand and a FAIL through the API:\s+TikTok's 360 to 4096 px a side/.test(allFile) && /the app and Studio Web give no size limit/.test(row('One file for all', 'TikTok')) && !/the only size limit TikTok gives/.test(md), allFile);
  expect('platforms.md: a frame rate is judged by the fastest the file holds (one stray frame set aside), X\'s 40 fps too', /fastest the file holds/.test(allFile) && /one\s+stray frame set\s+aside/.test(allFile) && /40 fps \(its fastest frames, not its average\)/.test(section('X')), `${allFile}\n${section('X')}`);
  expect('platforms.md: for X a query or a port after a bare domain with no path is text', /example\.com\?utm_source=video is 23 \+ 17/.test(row('The words', 'X')), row('The words', 'X'));
  // and the fifth review's: the route of the format checks, the APIs' lengths and Instagram's bitrate, a rate's
  // tolerance and the fix for a slow one
  expect("platforms.md: TikTok's and Instagram's formats and frame rates are their APIs' (a note by hand); TikTok's API 10:00, X's API 0.5 s to 20 min (6 hours)", /TikTok's 360 to 4096 px a side, 23 to 60 fps, codecs and\s+containers, 10:00/.test(allFile) && /Instagram's 1920 px\s+wide, 23 to 60 fps, 25 Mbps of video, codecs and containers/.test(allFile) && /the posting API: 10 min/.test(row('One file for all', 'TikTok')) && /X's API: 0\.5 s to 20 min, 6 hours with Premium or verified/.test(row('One file for all', 'X')), allFile);
  expect('platforms.md: each time off by half a tick of its clock and half a millisecond (61 fps over 60); a slower file a constant-rate copy, not burn --fps', /off by s, half a tick of that clock and half a millisecond/.test(allFile) && /61 fps in a file that averages 60 are over 60/.test(allFile) && /-vf fps=30/.test(allFile) && /`shorts\.ts burn --fps`\s+only lowers a rate/.test(allFile), allFile);
  // and the sixth review's: a steady rate just over a limit on a coarse clock, Instagram's edit lists, index and scan,
  // X's scan and pixels
  expect("platforms.md: frames ahead of a clock at the limit by more than both ends' rounding are over it (a steady 61 fps on a millisecond clock is over 60, a steady 60 isn't)", /run ahead of a clock ticking at L/.test(allFile) && /a steady\s+61 fps on a millisecond clock/.test(allFile) && /A steady 60 is 60 on a millisecond\s+clock/.test(allFile), allFile);
  expect("platforms.md: Instagram's publishing API takes no edit lists, the index at the front and progressive scan; X's API page's formats fail on both routes; both quoted", /codecs and containers, no edit lists, the index at the front, progressive\s+scan/.test(allFile) && /\(4:2:0, progressive scan, square\s+pixels, AAC-LC, mono or stereo\) fail on both routes/.test(allFile) && /bwdif=mode=send_frame/.test(allFile) && /"MOV or MP4 \(MPEG-4 Part 14\), no edit lists, moov atom at the front of the file"/.test(md) && /"Pixel aspect ratio: must have 1:1"/.test(md) && /"Must use\s+progressive scan"/.test(md), allFile);
  // and the seventh review's: the whole file's rate, Threads' and Facebook's APIs, AAC's profile, the copy with no edit
  // lists that burn makes for the APIs that take none
  expect("platforms.md: a steady 60.5 fps is over 60 (the most any stretch gets ahead, over twice s)", /is over L when\s+it passes twice s/.test(allFile) && /a steady 60\.5 fps \(242 frames in 4 s\)/.test(allFile), allFile);
  expect("platforms.md: Threads' API (no edit lists, the index at the front, progressive, 100 Mbps) and Facebook's (540x960, a fixed 24 to 60 fps, AAC-LC, 9:16 to 16:9 by its error 1363040), quoted", /Threads' no edit lists,\s+the index at the front, progressive scan and 100 Mbps of video/.test(allFile) && /540x960 at least, 24 to 60\s+fps at a fixed rate/.test(allFile) && /error 1363040/.test(allFile) && /"VBR, 100 Mbps maximum"/.test(md) && /"Minimum is 540 x 960 pixels"/.test(md) && /"Codec – AAC Low Complexity"/.test(md) && /"Fixed frame rate"/.test(md), allFile);
  expect('platforms.md: AAC Main or HE-AAC is no AAC-LC; the copy with no edit lists is burn --no-edit-lists, <name>.<version>.api.mp4; Facebook says nothing of edit lists', /AAC of another profile \(Main, HE-AAC/.test(allFile) && /--no-edit-lists --out <name>\.<version>\.api\.mp4/.test(allFile) && /Facebook's Reels page says nothing of them/.test(allFile), allFile);
  // and the eighth's: a regular file's rate, a fixed rate one frame at most disturbs, the APIs' shapes, what the copy
  // with no edit list will be, burn for interlaced footage stored turned
  expect("platforms.md: a regular file over a limit named by its own rate (a steady 61 fps for one second is over 60); a fixed rate is one at most one frame disturbs", /a regular\s+picture over a limit is named by its own rate/.test(allFile) && /a steady 61 for one\s+second \(60 intervals in 0\.984 s\), on any clock/.test(allFile) && /one frame at most may disturb\s+it/.test(allFile) && /drops a frame every half second/.test(allFile), allFile);
  expect("platforms.md: Instagram's and Threads' APIs take shapes from 0.01:1 to 10:1, quoted; the copy with no edit list said (22.88 fps, 5:00.021), burn for turned interlaced footage", /shapes from 0\.01:1 to 10:1/.test(row('One file for all', 'Instagram')) && /shapes from 0\.01:1 to 10:1/.test(row('One file for all', 'Threads')) && /shapes from 0\.01:1 to 10:1 \(width to height/.test(allFile) && (md.match(/"Required aspect ratio is\s+between 0\.01:1 and 10:1 but we recommend 9:16"/g) ?? []).length === 2 && /averages 22\.88 fps/.test(allFile) && /5:00\.021/.test(allFile) && /Stored turned \(a phone's footage, on its side\), only\s+burn does/.test(allFile), allFile);
  expect("platforms.md: the APIs' figures quoted with their pages and the day they were read", /"The longest video a developer can send via the\s+initialize Upload Video endpoint is 10 minutes"/.test(md) && /0\.5 seconds to 20 minutes and 512 MB, 0\.5 seconds to 6 hours and 16 GB for X Premium\s+or verified/.test(md) && /"Video bitrate: VBR,\s+25Mbps maximum"/.test(md) && (md.match(/read\s+2026-12-11/g) ?? []).length >= 3, section('Sources'));
  // and the ninth's: the frames a player shows and their average, a regular file read first, a fixed rate against
  // one grid
  expect("platforms.md: the frames a player shows (those an edit list hides left out) and their average over the time they show (18.25 fps); a regular file over a limit its own rate (66); a fixed rate against one grid (a 1/16384 s copy is one, 60 then 57 isn't)", /read from the frames a player shows/.test(allFile) && /less those an edit list hides/.test(allFile) && /average 18\.25 fps,\s+under TikTok's API's 23/.test(allFile) && /a regular\s+picture over a limit is named by its own rate/.test(allFile) && /a steady 66 fps there is 66/.test(allFile) && /against one grid/.test(allFile) && /half a tick of that clock and half a millisecond/.test(allFile) && /1\/16384 s clock/.test(allFile) && /60 fps then 57/.test(allFile) && !/the intervals more than a tick \(a millisecond at least\) off/.test(allFile), allFile);

  // and the tenth's: a regular picture across a change of clock, a short final sample a whole frame, the end and a
  // coarse clock's steps against the grid, the copy's rate its picture's and its length by route
  expect("platforms.md: a regular picture is every frame on one grid within half a tick and half a millisecond (the 61 fps copied onto 1/16384 s is over 60, three frames 17 ticks of 1/1024 s are 60), a short final sample a whole frame (30, not 30.38), the end and a 1/100 s clock against the fixed grid, the copy's length by route (4.021 and 6.021 s, 29.84 fps)", /A regular picture is every frame within s\s+of one steady grid, one after another, none excepted/.test(allFile) && /copied onto a 1\/16384 s clock \(its steps of 262 to 279 ticks more\s+than a tick apart\)/.test(allFile) && /17\s+ticks of 1\/1024 s apart \(60 fps, rounded\) are 60/.test(allFile) && /30 fps, not 30\.38 over 1\.975 s/.test(allFile) && /never the rate a line says/.test(allFile) && /the\s+picture ends by the grid's next slot/.test(allFile) && /1\/100 s clock/.test(allFile) && /whose last frame\s+shows a second more/.test(allFile) && /burn's copy keeps the picture's length, the encode the longer of\s+picture and sound/.test(allFile) && /4\.021 s and 6\.021 s/.test(allFile) && /29\.84 fps from either/.test(allFile) && !/every interval within a tick of every other/.test(allFile), allFile);
  // and the eleventh's: one rule for a rate over a limit (frames ahead of a clock at it, one stray frame set aside,
  // the stretch named), a regular picture's grid the best fit in the worst case, a lowest rate with no other allowance,
  // each API copy's delay at its own sound's rate
  expect("platforms.md: one rule for a rate over a limit, no other (no burst of 3, no two seconds' worth, no whole file less a tick); a regular picture's grid the best in the worst case; a lowest rate L with no other allowance; each API copy's delay at its own rate (23.13 and 22.88 fps)", /run ahead of a clock ticking at L/.test(allFile) && /one\s+stray frame set\s+aside \(in a file of five frames or more/.test(allFile) && /The line names that stretch, its frames and their\s+rate/.test(allFile) && /a 1\/90000 s one it still is/.test(allFile) && /even frames with frame 5 kept too over 60/.test(allFile) && /fits them best in the worst case/.test(allFile) && /and no other allowance/.test(allFile) && /burn writes its sound\s+at 48 kHz \(21 ms\), the encode keeps the file's rate \(64 ms at 16 kHz\)/.test(allFile) && /23\.13 fps from burn and 22\.88 from the encode/.test(allFile) && /a 24 fps file of 4 s at 23\.87/.test(allFile) && !/two seconds' worth|3 frame intervals|whole file's intervals do|picture is read first|30 s at 23\.98/.test(allFile), allFile);

  // and the twelfth's (codex's twelfth review): the frames one per time shown, counted in ticks; a download cut short
  // fails everywhere; a lowest rate with no NTSC allowance, 23.976 against Facebook's 24 a warning; a regular
  // picture's whole drift; equality within; every encode with what its sound needs, its copy's delay at that rate
  const flatAll = allFile.replace(/\s+/g, ' ');
  const twelfth = ["The frames are one per time shown: a frame a microsecond or less after the one before, counted in whole ticks of its clock, is that frame shown twice and left out", "40 fps, not a million", "91 frames in 4 s with a repeat a tick after the first are 91, under TikTok's 23", "says 1.000 s and holds 0.800; a file down to one frame, when its container states more", "of what it says), fails everywhere, its length and rates read from what the packets reach", "only a file read as an image is a still", "TikTok's and Instagram's 23 have no NTSC version, so 92 frames at 22.98 fps fail it", "is a warning where L is a place's lowest, as Facebook's Reels API documents 24 to 60 fps and doesn't say whether 23.976 counts; a constant 30 fps copy is safe", "a true 24 passes, and 23.9 fps fails", "a regular picture has none to set aside, and its whole drift counts", "a steady 60.3 (45 frames)", "lead by exactly 1,002 µs on a 1/1000000 clock pass 60", "`-ar 48000` and `-vf fps=30`, and its copy passes at 29.84"];
  expect("platforms.md: frames one per time shown (40 fps, not a million; 91 frames under 23), a download cut short a FAIL everywhere, no NTSC allowance (22.98 fails 23; 23.976 a warning against Facebook's 24), a regular picture's whole drift (60.3), equality within (1,002 µs), one command with -ar 48000 and fps=30", twelfth.every((x) => flatAll.includes(x)) && !/NTSC's version of it \(23\.976 for 24|meet Facebook's 24|met by an average of L x 1000\/1001/.test(flatAll), twelfth.filter((x) => !flatAll.includes(x)).join('\n'));

  // media, checked per destination
  const ig = post('videos/v/posts/instagram/m', { 'text.txt': 'ok', 'upload.md': 'steps' });
  r = run(['check', ig, '--media', good]);
  expect('instagram: a 1080x1920 30 fps H.264/AAC clip passes', r.code === 0 && /ok\s+good\.mp4\s+1080x1920 \(9:16\), 30 fps, 0:05/.test(r.out) && /index at the front/.test(r.out), r.out);
  const xd = post('videos/v/posts/x/m', { 'text.txt': 'ok' });
  r = run(['check', xd, '--media', good]);
  // the fix encodes the approved language version again beside it (a review found it naming the undubbed picture)
  const xFix = 'shorts.ts burn <name>.<version>.mp4 --size 720x1280 --fps 30 --out <name>.<version>.x-web-720p30.mp4';
  expect('x: 1080x1920 fails the web upload, with the fix from the approved version to a file of its own', r.code === 1 && /1080x1920: X's web upload takes at most 1920x1200 \(1200x1900 upright\)/.test(r.out) && r.out.includes(xFix) && !r.out.includes('picture.mp4'), r.out);
  r = run(['check', xd, '--media', small]);
  expect('x: 720x1280 at 30 fps passes', r.code === 0 && /ok\s+small\.mp4\s+720x1280/.test(r.out), r.out);
  r = run(['check', xd, '--media', fast]);
  expect('x: 60 fps fails the web upload (40 at most)', r.code === 1 && /60 fps: X's web upload/.test(r.out), r.out);
  r = run(['check', ig, '--media', fast]);
  expect('instagram: 60 fps passes (23 to 60)', r.code === 0, r.out);
  // a codec list only a place's publishing API gives is a FAIL on --route api and a note by hand (a review found MP3
  // in a Reel and MPEG-4 Part 2 for TikTok failing a manual upload on the API's list)
  r = run(['check', ig, '--media', mp3, '--route', 'api']);
  // (the fix: burn's copy for the API, with no edit lists, or ffmpeg's encode with none, every sample kept)
  expect('instagram --route api: MP3 audio fails (its publishing API takes AAC), with the fix', r.code === 1 && /FAIL\s+mp3\.mp4\s+MP3 audio: Instagram's publishing API takes AAC/.test(r.out) && /shorts\.ts burn <file\.mp4> --no-edit-lists --out <name>\.<version>\.api\.mp4 makes H\.264 and AAC/.test(r.out) && /ffmpeg -i <in> -af aresample=async=1:first_pts=0 -c:v libx264 -bf 0 /.test(r.out), r.out);
  r = run(['check', ig, '--media', mp3]);
  expect('instagram by hand: MP3 audio is a note (only its publishing API lists AAC), exit 0', r.code === 0 && /note\s+mp3\.mp4\s+MP3 audio: Instagram's publishing API takes AAC \(Instagram Graph API, IG User media, read [\d-]+\); a FAIL on --route api/.test(r.out) && !/^FAIL/m.test(r.out), r.out);
  const tt = post('videos/v/posts/tiktok/m', { 'text.txt': 'ok #a #b' });
  r = run(['check', tt, '--media', mpeg4, '--route', 'api']);
  expect("tiktok --route api: MPEG-4 Part 2 video fails (not in its posting API's list, the only one TikTok gives)", r.code === 1 && /FAIL\s+mpeg4\.mp4\s+MPEG-4 Part 2 video: TikTok's posting API, the only codec list TikTok gives, takes H\.264, HEVC, VP8 or VP9/.test(r.out), r.out);
  r = run(['check', tt, '--media', mpeg4]);
  expect('tiktok by hand: the same MPEG-4 Part 2 video is a note naming --route api, exit 0', r.code === 0 && /note\s+mpeg4\.mp4\s+MPEG-4 Part 2 video: TikTok's posting API, the only codec list TikTok gives, takes H\.264, HEVC, VP8 or VP9 .*a FAIL on --route api/.test(r.out), r.out);
  r = run(['check', tt, '--media', good]);
  expect('tiktok: a 5 s clip passes, with the Creator Rewards note (under a minute)', r.code === 0 && /under a minute, so Creator Rewards/.test(r.out), r.out);
  r = run(['check', xd, '--media', chroma]);
  expect('x: 4:4:4 colour fails (X takes 4:2:0 only)', r.code === 1 && /yuv444p colour: X takes 4:2:0 only/.test(r.out), r.out);
  // Instagram's 4:2:0 and its sound's 48 kHz and two channels are its publishing API's Reel specifications: a FAIL on
  // --route api, a note by hand; Threads' hold by hand too
  r = run(['check', ig, '--media', chroma, '--route', 'api']);
  const igChromaApi = r;
  r = run(['check', ig, '--media', chroma]);
  expect("instagram: 4:4:4 colour fails on --route api (its publishing API takes 4:2:0 only), a note by hand", igChromaApi.code === 1 && /FAIL\s+chroma\.mp4\s+yuv444p colour: Instagram's publishing API takes 4:2:0 only/.test(igChromaApi.out) && r.code === 0 && /note\s+chroma\.mp4\s+yuv444p colour: Instagram's publishing API takes 4:2:0 only .*a FAIL on --route api/.test(r.out), `${igChromaApi.out}\n${r.out}`);
  const surround = clip('surround.mp4', [...picture('720x1280', 30, 4), '-f', 'lavfi', '-i', 'sine=f=440:r=96000:d=4', ...h264, '-c:a', 'aac', '-ac', '6', '-ar', '96000', ...front]);
  const igSurApi = run(['check', ig, '--media', surround, '--route', 'api']), igSur = run(['check', ig, '--media', surround]);
  r = run(['check', post('videos/v/posts/threads/sur', { 'text.txt': 'ok' }), '--media', surround]);
  expect('instagram: 96 kHz 6-channel sound fails on --route api, notes by hand (exit 0); threads fails it by hand', igSurApi.code === 1 && /FAIL\s+surround\.mp4\s+96 kHz audio: Instagram's publishing API takes 48 kHz at most/.test(igSurApi.out) && /FAIL\s+surround\.mp4\s+6 audio channels: Instagram's publishing API takes mono or stereo/.test(igSurApi.out) && igSur.code === 0 && /note\s+surround\.mp4\s+96 kHz audio: Instagram's publishing API takes 48 kHz at most .*a FAIL on --route api/.test(igSur.out) && /note\s+surround\.mp4\s+6 audio channels: Instagram's publishing API/.test(igSur.out) && r.code === 1 && /FAIL\s+surround\.mp4\s+96 kHz audio: Threads takes 48 kHz at most/.test(r.out) && /FAIL\s+surround\.mp4\s+6 audio channels: Threads takes mono or stereo/.test(r.out), `${igSurApi.out}\n${igSur.out}\n${r.out}`);
  const ys = post('videos/v/posts/youtube-shorts/m', { 'title.txt': 'A title', 'description.txt': 'A description.' });
  r = run(['check', ys, '--media', chroma]);
  expect('youtube-shorts: 4:4:4 colour is a note (YouTube documents no such limit)', r.code === 0 && /note\s+chroma\.mp4\s+yuv444p colour: YouTube Shorts lists no colour format; phones play 4:2:0/.test(r.out), r.out);
  // (the index at the front is Instagram's publishing API's: a note by hand, a FAIL on --route api, below)
  r = run(['check', ig, '--media', slow]);
  expect('instagram by hand: the index at the end is a note naming --route api (faststart), exit 0', r.code === 0 && /note\s+slow\.mp4\s+its index \(moov\) is at the end: .*Instagram's publishing API takes it at the front only .*a FAIL on --route api/.test(r.out) && /-c copy -movflags \+faststart/.test(r.out), r.out);
  r = run(['check', xd, '--media', long]);
  expect('x: 3:10 fails without Premium (2:20)', r.code === 1 && /3:10: an account without Premium posts 2:20 at most/.test(r.out), r.out);
  r = run(['check', xd, '--media', long, '--premium']);
  expect('x --premium: 3:10 passes', r.code === 0 && !/Premium posts 2:20/.test(r.out), r.out);
  r = run(['check', ys, '--media', long]);
  expect('youtube-shorts: 3:10 fails (a long-form video, not a Short)', r.code === 1 && /3:10: over 3:00, YouTube makes it a long-form video/.test(r.out), r.out);
  r = run(['check', ig, '--media', long]);
  expect('instagram: 3:10 warns (not recommended to new audiences), and 180x320 is small but allowed', r.code === 0 && /warn\s+long\.mp4\s+3:10: Reels over 3:00/.test(r.out), r.out);
  r = run(['check', ys, '--media', wide]);
  expect('youtube-shorts: a 16:9 file fails (wider than tall)', r.code === 1 && /wider than tall: YouTube makes it a long-form video/.test(r.out), r.out);
  r = run(['check', ig, '--media', wide]);
  expect('instagram: a 16:9 file warns (not 9:16)', r.code === 0 && /16:9, not 9:16/.test(r.out), r.out);
  const li = post('videos/v/posts/linkedin/m', { 'text.txt': 'ok' });
  const th = post('videos/v/posts/threads/m', { 'text.txt': 'ok' });
  const bs = post('videos/v/posts/bluesky/m', { 'text.txt': 'ok' });
  for (const [dir, name] of [[li, 'linkedin'], [th, 'threads'], [bs, 'bluesky']]) {
    r = run(['check', dir, '--media', good]);
    expect(`${name}: the 1080x1920 clip passes`, r.code === 0 && /ok\s+good\.mp4/.test(r.out), r.out);
  }
  r = run(['check', th, '--media', long]);
  expect('threads: 3:10 passes (5:00 at most)', r.code === 0, r.out);

  // each hard limit where the place sets it (a review found a 2.67:1 file passing X, and VP9 failing TikTok's API)
  const ultrawide = clip('ultrawide.mp4', [...picture('720x270', 30, 2), ...tone(2), ...h264, ...aac, ...front]);
  r = run(['check', xd, '--media', ultrawide]);
  expect("x: 720x270 (2.67:1) fails X's web upload (1:2.39 to 2.39:1), saying its API takes up to 3:1", r.code === 1 && /FAIL\s+ultrawide\.mp4\s+2\.67:1: X's web upload takes shapes from 1:2\.39 to 2\.39:1 \(X Help, x-videos/.test(r.out) && /X's API takes up to 3:1/.test(r.out), r.out);
  r = run(['check', xd, '--media', wide]);
  expect('x: 640x360 (16:9) passes', r.code === 0 && /ok\s+wide\.mp4/.test(r.out), r.out);
  r = run(['check', xd, '--media', mp3]);
  expect('x: MP3 audio fails (X takes AAC-LC only)', r.code === 1 && /FAIL\s+mp3\.mp4\s+MP3 audio: X takes AAC \(X API/.test(r.out), r.out);
  r = run(['check', tt, '--media', mp3]);
  expect('tiktok: MP3 audio is a note (TikTok lists no audio codec), exit 0', r.code === 0 && /note\s+mp3\.mp4\s+MP3 audio: TikTok lists no audio codec; audara delivers H\.264 with AAC/.test(r.out), r.out);
  r = run(['check', li, '--media', mpeg4]);
  expect('linkedin: MPEG-4 Part 2 video is a note (LinkedIn lists formats, no codec), exit 0', r.code === 0 && /note\s+mpeg4\.mp4\s+MPEG-4 Part 2 video: LinkedIn lists no video codec/.test(r.out), r.out);
  const fb = post('videos/v/posts/facebook/m', { 'text.txt': 'ok' });
  r = run(['check', fb, '--media', mpeg4]);
  expect("facebook: MPEG-4 Part 2 video is a note naming the Reels publishing API's list, exit 0", r.code === 0 && /note\s+mpeg4\.mp4\s+MPEG-4 Part 2 video: Facebook's Reels publishing API takes H\.264, HEVC, VP9 or AV1 .*a FAIL on --route api .*the app and the website give no such limit/.test(r.out), r.out);
  r = run(['check', fb, '--media', mpeg4, '--route', 'api']);
  expect("facebook --route api: the same MPEG-4 Part 2 video fails", r.code === 1 && /FAIL\s+mpeg4\.mp4\s+MPEG-4 Part 2 video: Facebook's Reels publishing API takes H\.264, HEVC, VP9 or AV1/.test(r.out), r.out);
  const encoders = Bun.spawnSync(['ffmpeg', '-hide_banner', '-encoders'], { stdout: 'pipe' }).stdout.toString();
  if (/libvpx-vp9/.test(encoders) && /libopus/.test(encoders)) {
    const vp9 = clip('vp9.webm', [...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '600k', '-pix_fmt', 'yuv420p', '-c:a', 'libopus', '-b:a', '64k', '-shortest']);
    r = run(['check', tt, '--media', vp9]);
    expect("tiktok: VP9 in WebM passes (TikTok's posting API takes it), with a note that audara delivers H.264", r.code === 0 && /note\s+vp9\.webm\s+VP9 video: TikTok's posting API, the only codec list TikTok gives, takes it/.test(r.out) && /audara delivers H\.264 with AAC/.test(r.out), r.out);
    r = run(['check', ig, '--media', vp9, '--route', 'api']);
    expect("instagram --route api: VP9 and Opus in WebM fail (its publishing API takes H.264 or HEVC with AAC, in MP4 or MOV)", r.code === 1 && /FAIL\s+vp9\.webm\s+VP9 video: Instagram's publishing API takes H\.264 or HEVC/.test(r.out) && /FAIL\s+vp9\.webm\s+Opus audio: Instagram's publishing API takes AAC/.test(r.out) && /FAIL\s+vp9\.webm\s+WebM file: Instagram's publishing API takes MP4 or MOV/.test(r.out), r.out);
    r = run(['check', ig, '--media', vp9]);
    expect('instagram by hand: the same VP9, Opus and WebM are notes, exit 0', r.code === 0 && /note\s+vp9\.webm\s+VP9 video: Instagram's publishing API takes H\.264 or HEVC/.test(r.out) && /note\s+vp9\.webm\s+Opus audio: Instagram's publishing API takes AAC/.test(r.out) && /note\s+vp9\.webm\s+WebM file: Instagram's publishing API takes MP4 or MOV/.test(r.out), r.out);
    r = run(['check', li, '--media', vp9]);
    expect('linkedin: VP9 is a note, exit 0', r.code === 0 && /note\s+vp9\.webm\s+VP9 video: LinkedIn lists no video codec/.test(r.out), r.out);
    // a WebM streamed as it was recorded (a browser's MediaRecorder, or ffmpeg writing to a pipe) records no length:
    // it is measured from its packets (a review found it failing everywhere as "a damaged or unfinished file?")
    const piped = Bun.spawnSync(['ffmpeg', '-v', 'error', ...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '600k', '-pix_fmt', 'yuv420p', '-c:a', 'libopus', '-b:a', '64k', '-shortest', '-f', 'webm', '-'], { stdout: 'pipe', stderr: 'pipe' });
    writeFileSync(path.join(root, 'streamed.webm'), piped.stdout);
    const lengthOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
    expect('(the streamed WebM records no length: ffprobe gives none)', piped.exitCode === 0 && !/^\d/.test(lengthOf('streamed.webm')), lengthOf('streamed.webm'));
    for (const [dir, label] of [[tt, 'tiktok'], [bs, 'bluesky']]) {
      r = run(['check', dir, '--media', 'streamed.webm']);
      expect(`${label}: a streamed WebM passes, its length measured from its packets (2 s), with a note and the copy that writes it`, r.code === 0 && /(ok|note)\s+streamed\.webm\s+720x1280 \(9:16\), 30 fps, 0:02 \(2\.0\d s, measured\), WebM, VP9/.test(r.out) && /note\s+streamed\.webm\s+the file records no length \(a WebM streamed as it was recorded.*2\.0\d s, measured from its packets; ffmpeg -i <in> -c copy <out\.webm>/.test(r.out) && !/FAIL/.test(r.out), r.out);
    }
    const remux = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-i', path.join(root, 'streamed.webm'), '-c', 'copy', path.join(root, 'written.webm')]);
    expect('(the copy the note gives records its length)', remux.exitCode === 0 && /^2\.0\d*$/.test(lengthOf('written.webm')), lengthOf('written.webm'));
  } else console.log('skip  VP9 cases: this ffmpeg has no libvpx-vp9 or libopus');
  // a file whose packets carry no times either (a raw H.264 stream): its length is unknown, a warning with the copy
  // that writes one, not a FAIL
  const raw = clip('stream.h264', [...picture('720x1280', 30, 2), ...h264]);
  r = run(['check', fb, '--media', raw]);
  expect('facebook: a raw H.264 stream with no length anywhere warns (length unknown, the copy that writes it), exit 0', r.code === 0 && /warn\s+stream\.h264\s+no length: the file records none and its packets carry no times to measure one by.*ffmpeg -i <in> -c copy <out\.webm> \(<out\.mp4> for H\.264 or HEVC\)/.test(r.out) && /note\s+stream\.h264\s+720x1280 \(9:16\), .*length unknown/.test(r.out), r.out);
  if (/libx265/.test(encoders)) {
    const hevc = clip('hevc.mp4', [...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libx265', '-preset', 'ultrafast', '-x265-params', 'log-level=error', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', ...aac, ...front]);
    r = run(['check', xd, '--media', hevc]);
    expect('x: HEVC warns (X recommends H.264), exit 0', r.code === 0 && /warn\s+hevc\.mp4\s+HEVC video: X recommends H\.264/.test(r.out), r.out);
    r = run(['check', ig, '--media', hevc]);
    expect('instagram: HEVC passes (in its list)', r.code === 0 && !/HEVC video:/.test(r.out), r.out);
  } else console.log('skip  HEVC cases: this ffmpeg has no libx265');

  // what can't be the video, and containers where the place lists them (a review found a cover PNG passing as Shorts
  // and Bluesky media with "length unknown", and H.264/AAC in Matroska passing TikTok)
  for (const [dir, label] of [[ys, 'youtube-shorts'], [bs, 'bluesky']]) {
    r = run(['check', dir, '--media', still]);
    expect(`${label}: a PNG is a still picture, not a video (FAIL)`, r.code === 1 && /FAIL\s+cover\.png\s+a still picture \(PNG, 1080x1920\), not a video/.test(r.out), r.out);
  }
  const mkv = clip('rec.mkv', [...picture('720x1280', 30, 4), ...tone(4), ...h264, ...aac, '-shortest']);
  r = run(['check', tt, '--media', mkv, '--route', 'api']);
  expect("tiktok --route api: H.264/AAC in Matroska fails (its posting API takes MP4, WebM or MOV)", r.code === 1 && /FAIL\s+rec\.mkv\s+Matroska \(MKV\) file: TikTok's posting API takes MP4, WebM or MOV \(TikTok Content Posting API, media/.test(r.out) && /-c copy -movflags \+faststart <out\.mp4>/.test(r.out), r.out);
  r = run(['check', tt, '--media', mkv]);
  expect("tiktok by hand: the same Matroska is a note naming its posting API's list (a FAIL on --route api) and its web upload's, exit 0", r.code === 0 && /note\s+rec\.mkv\s+Matroska \(MKV\) file: TikTok's posting API takes MP4, WebM or MOV \(TikTok Content Posting API, media, read [\d-]+\); a FAIL on --route api .*; by hand, TikTok's web upload names MP4 or WebM/.test(r.out) && /-c copy -movflags \+faststart <out\.mp4>/.test(r.out), r.out);
  r = run(['check', li, '--media', mkv]);
  expect('linkedin: Matroska passes (LinkedIn names MKV)', r.code === 0 && !/MKV\) file/.test(r.out), r.out);
  r = run(['check', ys, '--media', mkv]);
  expect("youtube-shorts: Matroska warns (not in YouTube's list), exit 0", r.code === 0 && /warn\s+rec\.mkv\s+Matroska \(MKV\) file: YouTube lists the formats it takes as MP4, MOV/.test(r.out), r.out);
  const mov = clip('rec.mov', [...picture('720x1280', 30, 4), ...tone(4), ...h264, ...aac, ...front]);
  r = run(['check', tt, '--media', mov]);
  expect("tiktok: MOV passes, with a note that the web upload names MP4 and WebM", r.code === 0 && /note\s+rec\.mov\s+MOV file: TikTok's web upload names MP4 or WebM/.test(r.out), r.out);
  r = run(['check', bs, '--media', mkv]);
  expect('bluesky: Matroska fails (Bluesky takes MP4, MPEG, WebM or MOV)', r.code === 1 && /FAIL\s+rec\.mkv\s+Matroska \(MKV\) file: Bluesky takes MP4, MPEG-PS, WebM or MOV/.test(r.out), r.out);
  // audara's file passes everywhere: H.264 and AAC in MP4, its index at the front
  const every = clip('every.mp4', [...picture('720x1280', 30, 5), ...tone(5), ...h264, ...aac, ...front]);
  for (const dest of ['youtube-shorts', 'instagram', 'tiktok', 'x', 'facebook', 'linkedin', 'threads', 'bluesky']) {
    const dir = post(`videos/v/posts/${dest}/every`, dest === 'youtube-shorts' ? { 'title.txt': 'A title' } : { 'text.txt': 'ok' });
    r = run(['check', dir, '--media', every]);
    expect(`${dest}: a 720x1280 H.264/AAC MP4 passes, nothing said of its container`, r.code === 0 && /ok\s+every\.mp4\s+720x1280 \(9:16\), 30 fps, 0:05 \(5\.\d\d s\), MP4, H\.264/.test(r.out) && !/MP4 file: /.test(r.out), r.out);
  }

  // X's web upload takes 25 Mbps at most (a review found a 30.94 Mbps file passing)
  const heavy = clip('heavy.mp4', [...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '30M', '-minrate', '30M', '-maxrate', '30M', '-bufsize', '15M', '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', ...aac, ...front]);
  r = run(['check', xd, '--media', heavy]);
  expect("x: about 30 Mbps of video fails X's web upload (25 at most), with the copy from the approved version", r.code === 1 && /FAIL\s+heavy\.mp4\s+(2[6-9]|3\d)\.\d Mbps of video \(its video stream's\): X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps and 25 Mbps/.test(r.out) && r.out.includes(xFix), r.out);
  // Instagram's publishing API takes 25 Mbps of video too (a review found a 4 s 720x1280 file of 31.2 Mbps "ok" on
  // --route api): a FAIL there, a note by hand (the app gives no figure)
  const heavy4 = clip('heavy4.mp4', [...picture('720x1280', 30, 4), ...tone(4), '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '32M', '-minrate', '32M', '-maxrate', '32M', '-bufsize', '16M', '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', ...aac, ...noEdits, ...front]);
  r = run(['check', ig, '--media', heavy4, '--route', 'api']);
  const igMbps = /(\d+\.\d) Mbps of video \(its video stream's\): Instagram's publishing API takes 25 Mbps at most/.exec(r.out);
  expect("instagram --route api: about 31 Mbps of video fails (its publishing API takes 25), the only FAIL, with a copy held near 20", r.code === 1 && !!igMbps && +igMbps[1] > 27 && /FAIL\s+heavy4\.mp4\s+\d+\.\d Mbps of video \(its video stream's\): Instagram's publishing API takes 25 Mbps at most \(Instagram Graph API, IG User media/.test(r.out) && /shorts\.ts burn <file\.mp4> --no-edit-lists --out <name>\.<version>\.api\.mp4 makes a copy held near 20 Mbps/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  r = run(['check', ig, '--media', heavy4]);
  expect('instagram by hand: the same file is a note on bitrate naming --route api, exit 0', r.code === 0 && /note\s+heavy4\.mp4\s+\d+\.\d Mbps of video \(its video stream's\): Instagram's publishing API takes 25 Mbps at most .*a FAIL on --route api/.test(r.out), r.out);
  // (audara's clip as burn --no-edit-lists writes it: no edit lists, which Instagram's publishing API refuses, below)
  const clean = clip('clean.mp4', [...picture('1080x1920', 30, 5), ...tone(5), ...h264, ...aac, ...noEdits, ...front]);
  r = run(['check', ig, '--media', clean, '--route', 'api']);
  expect('instagram --route api: audara\'s 1080x1920 clip passes (under 25 Mbps, no edit lists)', r.code === 0 && !/Mbps of video/.test(r.out) && !/edit list/.test(r.out), r.out);

  // a non-square pixel's file is the shape it shows (a review found 720x480 of 2:3 pixels, shown square, called 1.50:1
  // and refused as a Short)
  const ana = clip('anamorphic.mp4', [...picture('720x480', 30, 2), ...tone(2), '-vf', 'setsar=2/3', ...h264, ...aac, ...front]);
  r = run(['check', ys, '--media', ana]);
  expect('youtube-shorts: 720x480 of 2:3 pixels shows square: a Short, not wider than tall', r.code === 0 && !/wider than tall/.test(r.out) && /720x480 \(1:1, shown 480x480: pixels 2:3\)/.test(r.out), r.out);
  r = run(['check', ig, '--media', ana]);
  expect('instagram: the same file is 1:1, not 9:16 (a warning on the shape it shows)', /warn\s+anamorphic\.mp4\s+1:1, not 9:16/.test(r.out), r.out);

  // TikTok's posting API takes 360 to 4096 px a side (a review found 4320x2160 with "Nothing TikTok documents against
  // it"); the app and Studio Web give no size limit, so it is a FAIL on --route api and a note by hand (a review found
  // a 320x320 file failing a manual upload's check, with no way to say the route)
  const huge = clip('huge.mp4', [...picture('4320x2160', 30, 1), ...tone(1), ...h264, ...aac, ...front]);
  r = run(['check', tt, '--media', huge, '--route', 'api']);
  expect("tiktok --route api: 4320x2160 fails (its posting API takes 4096 a side), the fix a copy of the same shape at 4096x2048", r.code === 1 && /FAIL\s+huge\.mp4\s+4320x2160: TikTok's posting API takes 360 to 4096 px a side \(TikTok Content Posting API, media, read/.test(r.out) && r.out.includes('--size 4096x2048 --out <copy.mp4>') && /TikTok, m, through its publishing API \(--route api\)/.test(r.out), r.out);
  r = run(['check', tt, '--media', huge]);
  expect('tiktok by hand (the default): the same 4320x2160 is a note naming --route api, exit 0', r.code === 0 && /note\s+huge\.mp4\s+4320x2160: TikTok's posting API \(a scheduler, or a script: --route api\) takes 360 to 4096 px a side .*; by hand, the app and Studio Web give no size limit/.test(r.out), r.out);
  const tiny = clip('tiny.mp4', [...picture('352x640', 30, 1), ...tone(1), ...h264, ...aac, ...front]);
  r = run(['check', tt, '--media', tiny, '--route', 'api']);
  expect('tiktok --route api: 352x640 fails (360 a side at least)', r.code === 1 && /FAIL\s+tiny\.mp4\s+352x640: TikTok's posting API takes 360 to 4096 px a side/.test(r.out), r.out);
  const sq320 = clip('square320.mp4', [...picture('320x320', 30, 1), ...tone(1), ...h264, ...aac, ...front]);
  r = run(['check', tt, '--media', sq320]);
  const byHand = run(['check', tt, '--media', sq320, '--route', 'app']), byApi = run(['check', tt, '--media', sq320, '--route', 'api']);
  expect('tiktok: one 320x320 MP4 passes by hand (no --route, and --route app: a note and the web upload\'s warning), fails on --route api', r.code === 0 && byHand.code === 0 && byApi.code === 1 && /note\s+square320\.mp4\s+320x320: TikTok's posting API \(a scheduler, or a script: --route api\)/.test(byHand.out) && /warn\s+square320\.mp4\s+320x320: TikTok's web upload asks for 720x1280/.test(byHand.out) && /FAIL\s+square320\.mp4\s+320x320: TikTok's posting API takes 360 to 4096 px a side/.test(byApi.out), `${r.code} ${byHand.code} ${byApi.code}\n${byHand.out}\n${byApi.out}`);
  const least = clip('least.mp4', [...picture('360x640', 30, 1), ...tone(1), ...h264, ...aac, ...front]);
  r = run(['check', tt, '--media', least, '--route', 'api']);
  expect('tiktok --route api: 360x640 passes its posting API, the web upload\'s 720x1280 a note (exit 0)', r.code === 0 && /note\s+least\.mp4\s+360x640: TikTok's web upload asks for 720x1280 or more/.test(r.out) && !/posting API takes 360/.test(r.out), r.out);
  r = run(['check', tt, '--media', least]);
  expect('tiktok by hand: 360x640, the web upload\'s 720x1280 a warning (exit 0)', r.code === 0 && /warn\s+least\.mp4\s+360x640: TikTok's web upload asks for 720x1280 or more/.test(r.out) && !/posting API/.test(r.out), r.out);
  // the other limits only a place's API documents, by route: Instagram's 3 s, X's web upload, a place with none
  r = run(['check', ig, '--media', small]);
  expect('instagram by hand: 2 s is a note (its publishing API takes 3 s), exit 0', r.code === 0 && /note\s+small\.mp4\s+under 3 s: Instagram's publishing API takes 3 s at least/.test(r.out), r.out);
  r = run(['check', ig, '--media', small, '--route', 'api']);
  expect('instagram --route api: 2 s fails', r.code === 1 && /FAIL\s+small\.mp4\s+under 3 s: Instagram's publishing API takes 3 s at least/.test(r.out), r.out);
  r = run(['check', xd, '--media', good, '--route', 'api']);
  expect("x --route api: 1080x1920 is a note (the web upload's limit, not the API's), exit 0", r.code === 0 && /note\s+good\.mp4\s+1080x1920: X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps and 25 Mbps \(X Help, x-videos, read [\d-]+\), not its API/.test(r.out), r.out);
  r = run(['check', li, '--media', good, '--route', 'api']);
  expect('linkedin --route api: a note that no limits of its publishing API were read beyond its pages\' own, exit 0', r.code === 0 && /note\s+--route\s+api: no limits of LinkedIn's publishing API were read beyond those its pages give every upload, so it is checked as by hand/.test(r.out), r.out);
  r = run(['check', tt, '--route', 'scheduler']);
  expect('--route takes app or api only (exit 2)', r.code === 2 && /--route scheduler: use app/.test(r.out), r.out);
  r = run(['cover', good, '--route', 'api', '--out', 'out/v/route.jpg']);
  expect('--route is for check (exit 2 on cover)', r.code === 2 && /--route is for check, not cover/.test(r.out), r.out);
  // TikTok's frame rates and codecs are its posting API's too (a review found a 720x1280 MP4 at 20 fps, and MPEG-4
  // Part 2 at 24 fps, failing both routes on the API's lists); and a rate under a place's lowest is raised by a
  // constant-rate copy, not burn --fps, which only lowers one (a review found 20 fps told to use burn --fps 30)
  const fps20 = clip('fps20.mp4', [...picture('720x1280', 20, 4), ...tone(4), ...h264, ...aac, ...front]);
  // (an ordinary MP4 where the place takes edit lists; with none for Instagram and Threads, whose APIs take none, so it
  // doesn't fail there for another reason: below)
  const raise = 'ffmpeg -i <in> -vf fps=30 -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart <out.mp4> makes a constant 30 fps copy';
  const raiseClean = 'ffmpeg -i <in> -vf fps=30 -af aresample=async=1:first_pts=0 -c:v libx264 -bf 0 -pix_fmt yuv420p -c:a aac -b:a 192k -use_editlist 0 -movflags +faststart <out.mp4> makes a constant 30 fps copy';
  r = run(['check', tt, '--media', fps20, '--route', 'api']);
  expect("tiktok --route api: 20 fps fails (its posting API takes 23 to 60), the fix a constant 30 fps copy or a render at 30, not burn --fps", r.code === 1 && /FAIL\s+fps20\.mp4\s+20 fps: TikTok's posting API takes 23 to 60 fps \(TikTok Content Posting API, media, read [\d-]+\); ffmpeg -i <in> -vf fps=30 /.test(r.out) && r.out.includes(raise) && /code-video renders again at 30 fps \(render\.ts video --fps 30\)/.test(r.out) && !/burn --fps 30 makes it 30/.test(r.out), r.out);
  r = run(['check', tt, '--media', fps20]);
  expect('tiktok by hand: the same 20 fps is a note naming --route api, with the same fix, exit 0', r.code === 0 && /note\s+fps20\.mp4\s+20 fps: TikTok's posting API takes 23 to 60 fps .*a FAIL on --route api/.test(r.out) && r.out.includes(raise), r.out);
  // the copy the fix makes passes
  const fixed = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-i', path.join(root, fps20), ...raise.replace(/^ffmpeg -i <in> /, '').replace(/ <out\.mp4> makes.*$/, '').split(' '), path.join(root, 'fps30.mp4')], { stdout: 'pipe', stderr: 'pipe' });
  r = run(['check', tt, '--media', 'fps30.mp4', '--route', 'api']);
  expect('tiktok --route api: the constant 30 fps copy the fix writes passes, 30 fps exactly (an ordinary MP4)', fixed.exitCode === 0 && r.code === 0 && /(ok|note)\s+fps30\.mp4\s+720x1280 \(9:16\), 30 fps, 0:04/.test(r.out) && !/fps:/.test(r.out), r.out);
  // Instagram's fix is the encode with no edit list, which its API takes: it passes there (its first frame held 21 ms
  // longer, AAC's start-up delay, so a 4 s file averages a little under 30)
  const igRate = post('videos/v/posts/instagram/fps30', { 'text.txt': 'ok' });
  r = run(['check', igRate, '--media', fps20, '--route', 'api']);
  const fixedIg = r.out.includes(raiseClean) && Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-i', path.join(root, fps20), ...raiseClean.replace(/^ffmpeg -i <in> /, '').replace(/ <out\.mp4> makes.*$/, '').split(' '), path.join(root, 'fps30ig.mp4')], { stdout: 'pipe', stderr: 'pipe' }).exitCode === 0;
  const rIg = fixedIg ? run(['check', igRate, '--media', 'fps30ig.mp4', '--route', 'api']) : r;
  expect('instagram --route api: 20 fps fails with the constant-rate encode that writes no edit list, and the copy it writes passes', r.code === 1 && fixedIg && rIg.code === 0 && /(ok|note)\s+fps30ig\.mp4\s+720x1280 \(9:16\), (29\.\d\d fps on average, up to )?30 fps( \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\))?, 0:04/.test(rIg.out) && !/edit list|fps:/.test(rIg.out), r.out + rIg.out);
  r = run(['check', post('videos/v/posts/linkedin/fps', { 'text.txt': 'ok' }), '--media', clip('fps8.mp4', [...picture('720x1280', 8, 4), ...tone(4), ...h264, ...aac, ...front])]);
  expect("linkedin: 8 fps fails its own 10 (not only its API's), with the constant-rate fix", r.code === 1 && /FAIL\s+fps8\.mp4\s+8 fps: LinkedIn takes 10 to 60 fps/.test(r.out) && r.out.includes(raise), r.out);
  const mp4v24 = clip('mpeg4-24.mp4', [...picture('720x1280', 24, 4), ...tone(4), '-c:v', 'mpeg4', '-q:v', '8', ...aac, ...front]);
  r = run(['check', tt, '--media', mp4v24]);
  const r2 = run(['check', tt, '--media', mp4v24, '--route', 'api']);
  expect('tiktok: MPEG-4 Part 2 at 24 fps is a note by hand (exit 0), a FAIL on --route api', r.code === 0 && /note\s+mpeg4-24\.mp4\s+MPEG-4 Part 2 video: TikTok's posting API/.test(r.out) && r2.code === 1 && /FAIL\s+mpeg4-24\.mp4\s+MPEG-4 Part 2 video: TikTok's posting API/.test(r2.out) && !/fps:/.test(r.out + r2.out), `${r.out}\n${r2.out}`);

  // lengths by route: TikTok's Upload Video endpoint takes 10:00 at most (a review found 10:01 passing --route api with
  // a warning); X's API takes 0.5 s to 20:00, 6 hours with Premium (a review found 3:00 refused there on X Help's 2:20,
  // and 0.4 s approved)
  const tt601 = clip('tt601.mp4', ['-f', 'lavfi', '-i', 'color=c=gray:s=360x640:r=24:d=601', '-f', 'lavfi', '-i', 'sine=f=440:r=48000:d=601', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '2', '-b:a', '32k', ...front]);
  r = run(['check', tt, '--media', tt601, '--route', 'api']);
  expect("tiktok --route api: 10:01 fails (its Upload Video endpoint takes 10:00 at most)", r.code === 1 && /FAIL\s+tt601\.mp4\s+10:01: the app and Studio Web take it; TikTok's posting API \(a scheduler\) takes 10:00 at most, from any account \(TikTok Content Posting API, media/.test(r.out) && !/every account can post 3:00/.test(r.out), r.out);
  r = run(['check', tt, '--media', tt601]);
  expect('tiktok by hand: 10:01 is a note (the app takes 60 minutes), exit 0', r.code === 0 && /note\s+tt601\.mp4\s+10:01: the app and Studio Web take it; TikTok's posting API \(a scheduler\) takes 10:00 at most/.test(r.out), r.out);
  const tt300 = clip('tt300.mp4', ['-f', 'lavfi', '-i', 'color=c=gray:s=360x640:r=24:d=300', '-f', 'lavfi', '-i', 'sine=f=440:r=48000:d=300', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '2', '-b:a', '32k', ...front]);
  r = run(['check', tt, '--media', tt300, '--route', 'api']);
  expect('tiktok --route api: 5:00 warns (every account posts 3:00, some 10:00), exit 0', r.code === 0 && /warn\s+tt300\.mp4\s+5:00: .*every account can post 3:00, some 10:00 \(its creator info says which\)/.test(r.out), r.out);
  r = run(['check', xd, '--media', long, '--route', 'api']);
  expect("x --route api: 3:10 passes X's API (20:00 without Premium), X Help's 2:20 a note, exit 0", r.code === 0 && /note\s+long\.mp4\s+3:10: X's API takes it \(20:00 at most \(X API, media best practices, read [\d-]+\)\); by hand, an account without Premium posts 2:20 at most \(X Help, x-videos/.test(r.out), r.out);
  r = run(['check', xd, '--media', long]);
  expect("x by hand: 3:10 still fails X Help's 2:20, naming the API's 20:00", r.code === 1 && /FAIL\s+long\.mp4\s+3:10: an account without Premium posts 2:20 at most .*through X's API, --route api: 20:00/.test(r.out), r.out);
  const blink = clip('blink.mp4', [...picture('720x1280', 30, 0.4), ...tone(0.4), ...h264, ...aac, ...front]);
  r = run(['check', xd, '--media', blink, '--route', 'api']);
  expect("x --route api: 0.4 s fails (X's API takes 0.5 s at least)", r.code === 1 && /FAIL\s+blink\.mp4\s+0\.4\d s: X's API takes 0\.5 s at least \(X API, media best practices/.test(r.out), r.out);
  r = run(['check', xd, '--media', blink]);
  expect('x by hand: 0.4 s is a note naming --route api, exit 0', r.code === 0 && /note\s+blink\.mp4\s+0\.4\d s: X's API takes 0\.5 s at least .*a FAIL on --route api/.test(r.out), r.out);
  const x21 = clip('x21.mp4', ['-f', 'lavfi', '-i', 'color=c=gray:s=64x64:r=2:d=1201', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']);
  r = run(['check', xd, '--media', x21, '--route', 'api']);
  expect("x --route api: 20:01 fails without Premium (X's API takes 20:00)", r.code === 1 && /FAIL\s+x21\.mp4\s+20:01: X's API takes 20:00 at most from an account without Premium \(X API, media best practices/.test(r.out), r.out);
  r = run(['check', xd, '--media', x21, '--route', 'api', '--premium']);
  expect('x --route api --premium: 20:01 passes (6 hours for Premium or verified), exit 0', r.code === 0 && !/20:01: X's API/.test(r.out), r.out);

  // a frame rate is held by the fastest the file keeps up, from its packets' times (a review found X approving a
  // copy at its 26.29 fps average whose frames were 8.33 ms apart: X's web upload takes 40): half a second at 120 fps,
  // then 4 s at 12, averages 24
  const burst = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', ...picture('720x1280', 120, 0.5), ...picture('720x1280', 12, 4), ...tone(4.5), '-filter_complex', '[0:v]settb=1/1440,setpts=PTS-STARTPTS[a];[1:v]settb=1/1440,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]', '-map', '[v]', '-map', '2:a', '-fps_mode', 'passthrough', ...h264, ...aac, ...front, path.join(root, 'burst.mp4')], { stdout: 'pipe', stderr: 'pipe' });
  const burstRate = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', path.join(root, 'burst.mp4')], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the burst file averages 24 fps)', burst.exitCode === 0 && burstRate === '24/1', `${burstRate}\n${burst.stderr}`);
  r = run(['check', xd, '--media', 'burst.mp4']);
  expect('x: a 120 fps burst in a file averaging 24 fails the web upload\'s 40 fps, saying both rates', r.code === 1 && /note\s+burst\.mp4\s+720x1280 \(9:16\), 24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\), 0:05/.test(r.out) && /FAIL\s+burst\.mp4\s+24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\): X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps/.test(r.out) && r.out.includes(xFix), r.out);
  r = run(['check', xd, '--media', 'burst.mp4', '--route', 'api']);
  expect("x --route api: the same burst fails X's API's 60 fps", r.code === 1 && /FAIL\s+burst\.mp4\s+24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\): X's API takes 60 fps at most/.test(r.out), r.out);
  r = run(['check', ig, '--media', 'burst.mp4', '--route', 'api']);
  expect("instagram --route api: the same burst fails its publishing API's 60 fps", r.code === 1 && /FAIL\s+burst\.mp4\s+24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\): Instagram's publishing API takes 23 to 60 fps/.test(r.out), r.out);
  // (the 23 to 60 fps is only its publishing API's: by hand a note, as a review found it failing a manual upload)
  r = run(['check', ig, '--media', 'burst.mp4']);
  expect('instagram by hand: the same burst is a note naming --route api, exit 0', r.code === 0 && /note\s+burst\.mp4\s+24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\): Instagram's publishing API takes 23 to 60 fps .*a FAIL on --route api/.test(r.out), r.out);
  // one frame early, or one extra, doesn't count: 30 fps with frame 15 moved 25 ms earlier, and with a frame between
  // 15 and 16
  // (times on a 1/1200 clock, kept to the file: the encoder's own would round them to the 30 fps grid)
  const tb = (expr: string) => ['-vf', `settb=1/1200,setpts='${expr}'`, '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1200', '-bf', '0'];
  const early = clip('early.mp4', [...picture('720x1280', 30, 2), ...tone(2), ...tb('if(eq(N,15),N*40-30,N*40)'), ...h264, ...aac, ...front]);
  const extra = clip('extra.mp4', [...picture('720x1280', 30, 2), ...tone(2), ...tb('if(lte(N,15),N*40,if(eq(N,16),620,(N-1)*40))'), ...h264, ...aac, ...front]);
  const gaps = (f: string) => { const t = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number).sort((a, b) => a - b); return t.slice(1).map((x, i) => Math.round((x - t[i]) * 1200)); };
  expect('(the fixtures: one interval of 10/1200 s then 70, and two of 20)', gaps(early).join(' ').includes('40 10 70 40') && gaps(extra).join(' ').includes('40 20 20 40'), `${gaps(early).join(' ')}\n${gaps(extra).join(' ')}`);
  for (const f of [early, extra]) {
    r = run(['check', xd, '--media', f]);
    expect(`x: ${f === early ? 'one frame early (8 ms after the last)' : 'one frame extra'} in a 30 fps file is no faster than its average, no FAIL`, r.code === 0 && new RegExp(`ok\\s+${f.replace('.', '\\.')}\\s+720x1280 \\(9:16\\), 30(\\.\\d\\d)? fps, 0:02`).test(r.out) && !/up to/.test(r.out), r.out);
  }
  // a peak near the limit counts, held to the file's own clock (a review found 2 s at 61 fps then 2 s at 59, timed to
  // the microsecond, passing 60 everywhere, and 41 then 39 passing X's 40: the average stood in for any peak within
  // 3%); a rate is over a limit only by more than half a tick of the clock, so a steady 60 on a WebM's milliseconds
  // (16 and 17 ms apart) is no faster than 60
  const twoRates = (name: string, a: number, b: number, clockHz: number) => {
    const p = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', ...picture('720x1280', a, 2), ...picture('720x1280', b, 2), ...tone(4), '-filter_complex', `[0:v]settb=1/${clockHz},setpts=PTS-STARTPTS[a];[1:v]settb=1/${clockHz},setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]`, '-map', '[v]', '-map', '2:a', '-fps_mode', 'passthrough', '-enc_time_base:v', `1/${clockHz}`, '-video_track_timescale', String(clockHz), ...h264, ...aac, ...front, path.join(root, name)], { stdout: 'pipe', stderr: 'pipe' });
    if (p.exitCode !== 0) throw new Error(`ffmpeg couldn't make ${name}: ${p.stderr.toString()}`);
    return name;
  };
  const timeBase = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const r6159 = twoRates('r61-59.mp4', 61, 59, 1_000_000), r4139 = twoRates('r41-39.mp4', 41, 39, 1_000_000);
  const ms60 = clip('ms60.mp4', [...picture('720x1280', 60, 4), ...tone(4), '-vf', 'settb=1/1000,setpts=PTS-STARTPTS', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1000', '-video_track_timescale', '1000', ...h264, ...aac, ...noEdits, '-avoid_negative_ts', 'disabled', ...front]);
  // (the intervals in the clock's own ticks)
  const tickGaps = (f: string) => { const t = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number).sort((a, b) => a - b); return [...new Set(t.slice(1).map((x, i) => x - t[i]))].sort((a, b) => a - b); };
  expect('(the fixtures: 61 then 59 fps and 41 then 39 on a microsecond clock; 60 fps on a millisecond one, 16 and 17 ms apart)', timeBase(r6159) === '1/1000000' && timeBase(r4139) === '1/1000000' && timeBase(ms60) === '1/1000' && tickGaps(ms60).join(' ') === '16 17' && tickGaps(r6159).every((g) => [16393, 16394, 16949, 16950].includes(g)) && tickGaps(r4139).every((g) => [24390, 24391, 25641, 25642].includes(g)), `${timeBase(r6159)} ${timeBase(r4139)} ${timeBase(ms60)}: ${tickGaps(ms60).join(' ')}; ${tickGaps(r6159).join(' ')}`);
  const yd = post('videos/v/posts/youtube-shorts/rate', { 'title.txt': 'A title' });
  r = run(['check', xd, '--media', r6159, '--route', 'api']);
  expect("x --route api: 61 then 59 fps fails X's API's 60, saying both rates", r.code === 1 && /FAIL\s+r61-59\.mp4\s+60 fps on average, up to 61 fps \(frames 1 to 123, 0\.000 to 2\.000 s\): X's API takes 60 fps at most/.test(r.out), r.out);
  r = run(['check', ig, '--media', r6159, '--route', 'api']);
  expect("instagram --route api: 61 then 59 fps fails its publishing API's 60", r.code === 1 && /FAIL\s+r61-59\.mp4\s+60 fps on average, up to 61 fps \(frames 1 to 123, 0\.000 to 2\.000 s\): Instagram's publishing API takes 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', tt, '--media', r6159, '--route', 'api']);
  expect("tiktok --route api: 61 then 59 fps fails its posting API's 60", r.code === 1 && /FAIL\s+r61-59\.mp4\s+60 fps on average, up to 61 fps \(frames 1 to 123, 0\.000 to 2\.000 s\): TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', yd, '--media', r6159]);
  expect('youtube-shorts: 61 then 59 fps is a note (no rate documented; the places that give one take 60 at most), exit 0', r.code === 0 && /note\s+r61-59\.mp4\s+60 fps on average, up to 61 fps \(frames 1 to 123, 0\.000 to 2\.000 s\): YouTube Shorts lists no frame rate; the places that give one take 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', xd, '--media', r4139]);
  expect("x: 41 then 39 fps fails X's web upload's 40", r.code === 1 && /FAIL\s+r41-39\.mp4\s+40 fps on average, up to 41 fps \(frames 1 to 83, 0\.000 to 2\.000 s\): X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps/.test(r.out), r.out);
  for (const [dir, label] of [[ig, 'instagram'], [xd, 'x']] as const) {
    r = run(['check', dir, '--media', ms60, '--route', 'api']);
    expect(`${label} --route api: a steady 60 fps on a millisecond clock (16 and 17 ms apart) passes 60, its rate 60`, r.code === 0 && /(ok|note)\s+ms60\.mp4\s+720x1280 \(9:16\), 60 fps, 0:04/.test(r.out) && !/up to/.test(r.out) && !/takes (23 to )?60 fps/.test(r.out), r.out);
  }
  for (const f of [early, extra]) {
    r = run(['check', tt, '--media', f, '--route', 'api']);
    expect(`tiktok --route api: ${f === early ? 'one frame early' : 'one frame extra'} in a 30 fps file passes 60, no "up to"`, r.code === 0 && !/up to/.test(r.out) && !/fps:/.test(r.out), r.out);
  }
  // a steady rate just over a limit on a coarse clock counts too (a review found a steady 61 fps on a millisecond
  // clock, 244 frames in 4 s, passing X's and TikTok's APIs' 60, and a steady 41 passing X's web 40: every 3 gaps in a
  // row hold a rounded-up 17 or 25 ms one); a run of two seconds' worth of gaps that takes too little time catches it
  const steady = (name: string, fps: number) => clip(name, [...picture('360x640', fps, 4), ...tone(4), ...h264, ...aac, '-video_track_timescale', '1000', ...front]);
  const s61 = steady('steady61.mp4', 61), s41 = steady('steady41.mp4', 41), s60 = steady('steady60.mp4', 60);
  const counted = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixtures: a steady 61, 41 and 60 fps on a millisecond clock: 244, 164 and 240 frames, 16 and 17, 24 and 25, 16 and 17 ms apart)', [s61, s41, s60].every((f) => timeBase(f) === '1/1000') && counted(s61) === '244' && counted(s41) === '164' && counted(s60) === '240' && tickGaps(s61).join(' ') === '16 17' && tickGaps(s41).join(' ') === '24 25' && tickGaps(s60).join(' ') === '16 17', [s61, s41, s60].map((f) => `${timeBase(f)} ${counted(f)} ${tickGaps(f).join(' ')}`).join('; '));
  r = run(['check', xd, '--media', s61, '--route', 'api']);
  expect("x --route api: a steady 61 fps on a millisecond clock fails X's API's 60, its rate 61", r.code === 1 && /FAIL\s+steady61\.mp4\s+61 fps: X's API takes 60 fps at most \(X API, media best practices/.test(r.out) && /360x640 \(9:16\), 61 fps, 0:04/.test(r.out), r.out);
  r = run(['check', tt, '--media', s61, '--route', 'api']);
  expect("tiktok --route api: the same steady 61 fps fails its posting API's 60", r.code === 1 && /FAIL\s+steady61\.mp4\s+61 fps: TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', ig, '--media', s61, '--route', 'api']);
  expect("instagram --route api: the same steady 61 fps fails its publishing API's 60", r.code === 1 && /FAIL\s+steady61\.mp4\s+61 fps: Instagram's publishing API takes 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', xd, '--media', s41]);
  expect("x: a steady 41 fps on a millisecond clock fails X's web upload's 40, its rate 41", r.code === 1 && /FAIL\s+steady41\.mp4\s+41 fps: X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps/.test(r.out), r.out);
  r = run(['check', xd, '--media', s41, '--route', 'api']);
  expect("x --route api: the same steady 41 fps is a note there (the web upload's 40; the API takes 60), exit 0", r.code === 0 && /note\s+steady41\.mp4\s+41 fps: X's web upload takes at most .*, not its API/.test(r.out), r.out);
  // (the controls: a steady 60 on the same clock passes 60; one frame early or extra against 40, and the 120 fps
  // burst, above)
  for (const [dir, label] of [[xd, 'x'], [tt, 'tiktok']] as const) {
    r = run(['check', dir, '--media', s60, '--route', 'api']);
    expect(`${label} --route api: a steady 60 fps on the same millisecond clock passes 60, its rate 60`, r.code === 0 && /360x640 \(9:16\), 60 fps, 0:04/.test(r.out) && !/up to/.test(r.out) && !/API takes (23 to )?60 fps/.test(r.out), r.out);
  }
  r = run(['check', tt, '--media', ms60, '--route', 'api']);
  expect('tiktok --route api: the 720x1280 steady 60 on a millisecond clock passes too', r.code === 0 && !/fps:/.test(r.out), r.out);
  // and a steady rate a little over a limit that no two seconds show is over it, by the whole file (a review found a
  // steady 60.5 fps, 242 frames in 4 s on a millisecond clock, passing X's and TikTok's APIs' 60, and a steady 40.5
  // passing X's web 40): its n intervals take less time than n - 1 at the limit, less a tick
  const s605 = steady('steady60_5.mp4', 60.5), s405 = steady('steady40_5.mp4', 40.5);
  expect('(the fixtures: a steady 60.5 and 40.5 fps on a millisecond clock, 242 and 162 frames)', timeBase(s605) === '1/1000' && timeBase(s405) === '1/1000' && counted(s605) === '242' && counted(s405) === '162', `${timeBase(s605)} ${counted(s605)} ${timeBase(s405)} ${counted(s405)}`);
  r = run(['check', xd, '--media', s605, '--route', 'api']);
  expect("x --route api: a steady 60.5 fps fails X's API's 60", r.code === 1 && /FAIL\s+steady60_5\.mp4\s+60\.50 fps(?: on average, up to 60\.5\d fps)?: X's API takes 60 fps at most/.test(r.out), r.out);
  r = run(['check', tt, '--media', s605, '--route', 'api']);
  expect("tiktok --route api: the same steady 60.5 fps fails its posting API's 60", r.code === 1 && /FAIL\s+steady60_5\.mp4\s+60\.50 fps(?: on average, up to 60\.5\d fps)?: TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  r = run(['check', xd, '--media', s405]);
  expect("x: a steady 40.5 fps fails X's web upload's 40", r.code === 1 && /FAIL\s+steady40_5\.mp4\s+40\.50 fps(?: on average, up to 40\.5\d fps)?: X's web upload takes at most 1920x1200 \(1200x1900 upright\), 40 fps/.test(r.out), r.out);
  // (the controls: a steady 60 on the same clock passes 60, and one frame early or extra in a 30 fps file passes 40,
  // above; and a steady 60 with one frame extra, 241 frames in 4 s, passes 60: one stray frame in the whole file. (On a
  // 1/90000 clock: on a millisecond one, its two short intervals beside a 16 ms one read as a burst, part one of the rule)
  const oneMore = clip('steady60-extra.mp4', [...picture('360x640', 60, 241 / 60), ...tone(5), '-vf', "settb=1/90000,setpts='if(lte(N,120),N*1500,if(eq(N,121),120*1500+720,(N-1)*1500))'", '-fps_mode', 'passthrough', '-enc_time_base:v', '1/90000', '-video_track_timescale', '90000', ...h264, ...aac, ...front]);
  r = run(['check', xd, '--media', oneMore, '--route', 'api']);
  expect('x --route api: a steady 60 fps with one frame extra (241 frames in 4 s) passes 60', counted(oneMore) === '241' && r.code === 0 && !/API takes 60 fps/.test(r.out), `${counted(oneMore)}\n${r.out}`);
  // a regular file, every interval within a tick of every other, has no stray frame to allow (a review found a steady
  // 61 fps for one second on a millisecond clock, 61 frames, passing X's API's 60 as "61 fps": 60 intervals in 0.984 s,
  // which one fewer at 60 allows): its intervals against as many at the limit, less a tick for its two ends' rounding
  const s61short = clip('steady61-1s.mp4', [...picture('360x640', 61, 1), ...tone(1), ...h264, ...aac, '-video_track_timescale', '1000', ...front]);
  const s60short = clip('steady60-1s.mp4', [...picture('360x640', 60, 1), ...tone(1), ...h264, ...aac, '-video_track_timescale', '1000', ...front]);
  // (the controls: a steady 60 on a millisecond clock, 59 frames, its first at 0.6 ms, rounded up to 1, its last at
  // 967.27, rounded down to 967: 58 intervals of 16.67 ms, 966.67 ms in all, read as 966)
  const s60off = clip('steady60-offset.mp4', [...picture('360x640', 60, 1), ...tone(1), '-vf', 'settb=1/60000,setpts=N*1000+36', '-frames:v', '59', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/60000', ...h264, ...aac, '-video_track_timescale', '1000', ...front]);
  const ends = (f: string) => { const t = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number).sort((a, b) => a - b); return `${t[0]} ${t[t.length - 1]}`; };
  expect('(the fixtures: a steady 61 and 60 fps for one second on a millisecond clock, 61 and 60 frames from 0 to 984 and 983 ms; 59 frames of a steady 60 from 1 to 967 ms)', [s61short, s60short, s60off].every((f) => timeBase(f) === '1/1000') && counted(s61short) === '61' && counted(s60short) === '60' && counted(s60off) === '59' && ends(s61short) === '0 984' && ends(s60short) === '0 983' && ends(s60off) === '1 967' && [s61short, s60short, s60off].every((f) => tickGaps(f).join(' ') === '16 17'), [s61short, s60short, s60off].map((f) => `${timeBase(f)} ${counted(f)} ${ends(f)} ${tickGaps(f).join(' ')}`).join('; '));
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    r = run(['check', dir, '--media', s61short, '--route', 'api']);
    expect(`${label} --route api: a steady 61 fps for one second on a millisecond clock fails 60, its rate 61`, r.code === 1 && new RegExp(`FAIL\\s+steady61-1s\\.mp4\\s+61 fps: ${says}`).test(r.out), r.out);
    for (const f of [s60short, s60off]) {
      r = run(['check', dir, '--media', f, '--route', 'api']);
      expect(`${label} --route api: a steady 60 on the same clock passes 60 (${f === s60off ? '59 frames, its ends rounded opposite ways' : 'one second'})`, r.code === 0 && !/API takes (23 to )?60 fps/.test(r.out) && !/up to/.test(r.out), r.out);
    }
  }
  // a regular picture is one across a change of clock (codex's tenth review: the same steady 61 fps for one second,
  // copied with -c copy onto a 1/16384 s clock, passed X's API at 61: its steps of 262 to 279 ticks are more than a tick
  // apart, so it wasn't read as regular, but every frame is within half a millisecond and half a tick of 1/61 s steps)
  const remux = (f: string) => clip(f.replace('.mp4', '-16k.mp4'), ['-i', path.join(root, f), '-c', 'copy', '-video_track_timescale', '16384', '-movflags', '+faststart']);
  const [s61k, s60k] = [remux(s61short), remux(s60short)];
  expect('(the fixtures: the steady 61 and 60 for one second copied onto 1/16384 s, 61 frames from 0 to 16,122 ticks and 60 to 16,105, their steps more than a tick apart)', [s61k, s60k].every((f) => timeBase(f) === '1/16384') && counted(s61k) === '61' && counted(s60k) === '60' && ends(s61k) === '0 16122' && ends(s60k) === '0 16105' && tickGaps(s61k).join(' ') === '262 263 278 279', [s61k, s60k].map((f) => `${timeBase(f)} ${counted(f)} ${ends(f)} ${tickGaps(f).join(' ')}`).join('; '));
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    r = run(['check', dir, '--media', s61k, '--route', 'api']);
    expect(`${label} --route api: the steady 61 fps copied onto 1/16384 s fails 60 still, its rate 61`, r.code === 1 && new RegExp(`FAIL\\s+steady61-1s-16k\\.mp4\\s+61 fps: ${says}`).test(r.out), r.out);
    r = run(['check', dir, '--media', s60k, '--route', 'api']);
    expect(`${label} --route api: the steady 60 copied the same way passes 60`, r.code === 0 && !/API takes (23 to )?60 fps/.test(r.out) && !/up to/.test(r.out), r.out);
  }
  // (and one frame extra in a steady 30 still passes 40, the whole file's allowance kept: above, x by hand; the steady
  // 60.5 still fails 60: above)
  // the frames a player shows (codex's ninth review): 120 fps for a second, then 30 for two, one GOP, copied from 1 s
  // with -c copy. ffprobe lists the 120 before the cut, flagged discarded at negative times, then the 60 it shows at
  // 30: X's API failed it on the hidden 120, and its average read 60
  const gop = clip('gop120-30.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=1', '-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=30:d=2', '-filter_complex', '[0:v]settb=1/1200,setpts=PTS-STARTPTS[a];[1:v]settb=1/1200,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]', '-map', '[v]', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1200', '-video_track_timescale', '1200', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-g', '1000', '-keyint_min', '1000', '-sc_threshold', '0', '-pix_fmt', 'yuv420p']);
  const cutGop = clip('gop-cut.mp4', ['-ss', '1', '-i', path.join(root, gop), '-c', 'copy', '-movflags', '+faststart']);
  const flags = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=flags', '-of', 'csv=p=0', path.join(root, cutGop)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim());
  expect('(the fixture: the cut keeps 180 packets, 120 flagged discarded)', flags.length === 180 && flags.filter((f) => f.includes('D')).length === 120, flags.join(' '));
  r = run(['check', xd, '--media', cutGop, '--route', 'api']);
  expect("x --route api: a cut copied from a GOP's middle is the 60 frames it shows at 30 fps, 30 on average, no FAIL (the 120 at 120 fps an edit list hides don't count)", r.code === 0 && /(ok|note)\s+gop-cut\.mp4\s+180x320 \(9:16\), 30 fps, 0:02/.test(r.out) && !/up to/.test(r.out) && !/120 fps/.test(r.out), r.out);
  // a short final sample is a whole frame in a regular picture (codex's tenth review: 3 s at 120 fps in one GOP, frames
  // 0 to 119 and every fourth after kept, copied from 1 s: the 60 frames shown at 30 fps, the last lasting 1/120 s,
  // read 30.38 fps over 1.975 s)
  const kept4 = clip('kept120-4.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=180x320:r=120:d=3', '-vf', "select='lt(n\\,120)+not(mod(n\\,4))'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'ultrafast', '-bf', '0', '-g', '1000', '-keyint_min', '1000', '-sc_threshold', '0', '-pix_fmt', 'yuv420p']);
  const shortLast = clip('kept-cut.mp4', ['-ss', '1', '-i', path.join(root, kept4), '-c', 'copy', '-movflags', '+faststart']);
  const shownAt = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration,flags', '-of', 'csv=p=0', path.join(root, shortLast)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim().split(',')).filter((p) => p.length === 3 && !p[2].includes('D'));
  const lastShown = shownAt.length ? shownAt[shownAt.length - 1] : [];
  expect('(the fixture: 60 frames shown, 512 ticks of 1/15360 s apart, the last lasting 128)', timeBase(shortLast) === '1/15360' && shownAt.length === 60 && tickGaps(shortLast).includes(512) && lastShown[0] === String(59 * 512) && lastShown[1] === '128', `${timeBase(shortLast)} ${shownAt.length} ${lastShown.join(',')}`);
  r = run(['check', xd, '--media', shortLast, '--route', 'api']);
  expect("x --route api: 60 frames on a 30 fps grid whose last lasts 1/120 s average 30 fps over 2 s, not 30.38", r.code === 0 && /(ok|note)\s+kept-cut\.mp4\s+180x320 \(9:16\), 30 fps, 0:02/.test(r.out) && !/30\.38|up to/.test(r.out), r.out);
  // its average is its frames over the time they show (codex's ninth review: 4 s at 30 fps keeping frames 0-71 and 119,
  // B-frames as libx264 writes them: ffprobe gives the stream 2.433 s at 30 fps, but its 73 frames show for 4 s, 18.25
  // fps on average, and TikTok's API, which takes 23 at least, passed it)
  const lateLast = clip('late-last.mp4', ['-f', 'lavfi', '-i', 'color=c=0x404040:s=360x640:r=30:d=4', ...tone(4), '-vf', "select='if(lt(n,72),1,eq(n,119))'", '-fps_mode', 'passthrough', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', ...aac, ...front]);
  const header = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=avg_frame_rate,duration,nb_frames,has_b_frames', '-of', 'csv=p=0', path.join(root, lateLast)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixture: B-frames, and 73 frames in a stream of 2.433 s at 30 fps, as ffprobe gives it)', /^[1-9],30\/1,2\.433\d*,73$/.test(header), header);
  r = run(['check', tt, '--media', lateLast, '--route', 'api']);
  expect("tiktok --route api: 73 frames shown over 4 s average 18.25 fps, under its posting API's 23, a FAIL", r.code === 1 && /(ok|note)\s+late-last\.mp4\s+360x640 \(9:16\), 18\.25 fps on average, up to 30 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\), 0:04/.test(r.out) && /FAIL\s+late-last\.mp4\s+18\.25 fps on average, up to 30 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\): TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  // a regular file is read first, and its rate is its own measure, named once (codex's ninth review: a steady 66 fps
  // on a millisecond clock was "66 fps on average, up to 67 fps", 3 of its 15 ms gaps in a row read as a burst)
  const s66 = steady('steady66.mp4', 66);
  expect('(the fixture: a steady 66 fps on a millisecond clock, 264 frames 15 and 16 ms apart)', timeBase(s66) === '1/1000' && counted(s66) === '264' && tickGaps(s66).join(' ') === '15 16', `${timeBase(s66)} ${counted(s66)} ${tickGaps(s66).join(' ')}`);
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    r = run(['check', dir, '--media', s66, '--route', 'api']);
    expect(`${label} --route api: a steady 66 fps on a millisecond clock fails 60 as 66, named once`, r.code === 1 && new RegExp(`FAIL\\s+steady66\\.mp4\\s+66 fps: ${says}`).test(r.out) && /360x640 \(9:16\), 66 fps, 0:04/.test(r.out) && !/67 fps/.test(r.out) && !/up to/.test(r.out), r.out);
  }
  // and from two gaps (codex's ninth review: three frames 10 ms apart, the last shown 33 ms, passed TikTok's API on
  // their 56.60 fps average, too few gaps for a burst)
  const three = clip('three10ms.mp4', [...picture('360x640', 30, 1), '-vf', 'settb=1/1000,setpts=N*10', '-frames:v', '3', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1000', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const threeAt = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', path.join(root, three)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim()).filter(Boolean).join(' ');
  expect('(the fixture: frames at 0, 10 and 20 ms, the last shown 33 ms)', threeAt === '0,10 10,10 20,33', threeAt);
  r = run(['check', tt, '--media', three, '--route', 'api']);
  expect("tiktok --route api: three frames 10 ms apart fail its posting API's 60 as 100 fps", r.code === 1 && /FAIL\s+three10ms\.mp4\s+100 fps: TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  // (the control: three frames of 60 fps on a 1/1024 s clock, 17 ticks apart, each shown 17, are 60: a regular
  // picture's gaps against as many at the limit, less its two ends' slack, never its average, 60.235 measured, 60 said;
  // codex's tenth review found shorts.ts failing them on the one and this passing them on the other)
  const trio = clip('trio1024.mp4', [...picture('360x640', 60, 1), '-frames:v', '3', ...h264, '-bf', '0', '-video_track_timescale', '1024', '-movflags', '+faststart']);
  const trioAt = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', path.join(root, trio)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim()).filter(Boolean).join(' ');
  expect('(the fixture: frames at 0, 17 and 34 ticks of 1/1024 s, each shown 17)', timeBase(trio) === '1/1024' && trioAt === '0,17 17,17 34,17', `${timeBase(trio)} ${trioAt}`);
  r = run(['check', tt, '--media', trio, '--route', 'api']);
  expect("tiktok --route api: three frames 17 ticks of 1/1024 s apart pass its posting API's 60, read as 60 fps", r.code === 0 && /(ok|note)\s+trio1024\.mp4\s+360x640 \(9:16\), 60 fps, 0:00/.test(r.out) && !/fps:/.test(r.out), r.out);
  // (and three frames that aren't regular, 10 then 33 ms apart: one gap short of the limit's by more than half a tick
  // is over it, the burst rule on what there is, where their average, 39 fps, passed)
  const uneven = clip('three-uneven.mp4', [...picture('360x640', 30, 1), '-vf', "settb=1/1000,setpts='if(eq(N,2),43,N*10)'", '-frames:v', '3', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1000', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const unevenAt = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts', '-of', 'csv=p=0', path.join(root, uneven)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim()).filter(Boolean).join(' ');
  expect('(the fixture: frames at 0, 10 and 43 ms)', unevenAt === '0 10 43', unevenAt);
  r = run(['check', tt, '--media', uneven, '--route', 'api']);
  expect("tiktok --route api: three frames 10 then 33 ms apart fail its posting API's 60, the 10 ms gap read as 100 fps", r.code === 1 && /FAIL\s+three-uneven\.mp4\s+\d+(\.\d\d)? fps on average, up to 100 fps \(frames 1 to 2, 0\.000 to 0\.010 s\): TikTok's posting API takes 23 to 60 fps/.test(r.out), r.out);
  // one rule for a rate over a limit (codex's eleventh review: a steady 60.5 fps, 36 frames on a millisecond clock,
  // failed X's API's 60 and passed once copied onto 1/90000 s, its least-squares line missing a regular fit by 0.004
  // ms, and so did a steady 61 begun at frame 11 of a millisecond grid; and 60 fps of a 120 fps file's even frames
  // with frame 5 kept too failed 60 on a millisecond clock, its times 0, 17, 33, 42, 50 ms read as a burst of 16, 9
  // and 8 ms, where the Facebook grid allowed the one frame): frames are over a limit when some stretch of them gets
  // ahead of a clock ticking at it by more than both its ends' rounding, one stray frame set aside
  const ptsOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number).sort((a, b) => a - b);
  const toClock = (f: string, hz: number) => clip(f.replace('.mp4', `-${hz}.mp4`), ['-i', path.join(root, f), '-c', 'copy', '-video_track_timescale', String(hz), '-movflags', '+faststart']);
  const s605short = clip('steady60_5-36.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=121/2:d=1', '-frames:v', '36', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const s61from11 = clip('steady61-from11.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=61:d=2', '-vf', "settb=1/1000,setpts='round((N+11)*1000/61)-180'", '-frames:v', '65', '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1000', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const [s605k90, s61k90, s60k90] = [toClock(s605short, 90000), toClock(s61from11, 90000), toClock(s60short, 90000)];
  const ms605 = Array.from({ length: 36 }, (_, k) => Math.round(k * 2000 / 121)), ms61 = Array.from({ length: 65 }, (_, k) => Math.round((k + 11) * 1000 / 61) - 180);
  expect('(the fixtures: 36 frames of a steady 60.5 fps and 65 of a steady 61 begun at frame 11, on a millisecond clock, each copied onto 1/90000 s, their times kept; the steady 60 for one second copied too)', timeBase(s605short) === '1/1000' && timeBase(s61from11) === '1/1000' && [s605k90, s61k90, s60k90].every((f) => timeBase(f) === '1/90000') && ptsOf(s605short).join(' ') === ms605.join(' ') && ptsOf(s605k90).join(' ') === ms605.map((x) => x * 90).join(' ') && ptsOf(s61from11).join(' ') === ms61.join(' ') && ptsOf(s61k90).join(' ') === ms61.map((x) => x * 90).join(' ') && counted(s60k90) === '60', [s605short, s605k90, s61from11, s61k90, s60k90].map((f) => `${timeBase(f)} ${ptsOf(f).slice(0, 6).join(',')}`).join('; '));
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    for (const [f, what] of [[s605short, 'a steady 60.5 fps, 36 frames on a millisecond clock'], [s605k90, 'the same copied onto 1/90000 s'], [s61from11, 'a steady 61 begun at frame 11 of a millisecond grid'], [s61k90, 'the same copied onto 1/90000 s']]) {
      r = run(['check', dir, '--media', f, '--route', 'api']);
      expect(`${label} --route api: ${what} fails 60, named by its own rate`, r.code === 1 && new RegExp(`FAIL\\s+${f.replace(/[.]/g, '\\.')}\\s+6[01](\\.\\d\\d)? fps: ${says}`).test(r.out) && !/up to/.test(r.out), r.out);
    }
  }
  // (and the controls: the steady 60 for one second copied onto 1/90000 s passes 60, and so do 60 fps of a 120 fps
  // file's even frames with frame 5 kept too, on 1/15360 s and on milliseconds: one stray frame set aside)
  const evenPlus5 = (hz: number) => clip(`even120-5-${hz}.mp4`, ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=120:d=4', '-vf', "select='not(mod(n\\,2))+eq(n\\,5)'", '-fps_mode', 'passthrough', ...h264, '-bf', '0', '-video_track_timescale', String(hz), '-movflags', '+faststart']);
  const [even15k, evenMs] = [evenPlus5(15360), evenPlus5(1000)];
  expect('(the fixtures: 241 frames, 120 fps footage\'s even ones and frame 5, on 1/15360 s and on milliseconds, the first at 0, 17, 33, 42, 50 and 67 ms)', timeBase(even15k) === '1/15360' && timeBase(evenMs) === '1/1000' && counted(even15k) === '241' && counted(evenMs) === '241' && ptsOf(even15k).slice(0, 6).join(' ') === '0 256 512 640 768 1024' && ptsOf(evenMs).slice(0, 6).join(' ') === '0 17 33 42 50 67', [even15k, evenMs].map((f) => `${timeBase(f)} ${counted(f)} ${ptsOf(f).slice(0, 6).join(',')}`).join('; '));
  for (const [dir, label] of [[xd, 'x'], [tt, 'tiktok']] as const) {
    for (const [f, what] of [[s60k90, 'the steady 60 for one second copied onto 1/90000 s'], [even15k, "a 120 fps file's even frames and frame 5 on 1/15360 s"], [evenMs, 'the same on a millisecond clock']]) {
      r = run(['check', dir, '--media', f, '--route', 'api']);
      expect(`${label} --route api: ${what} passes 60`, r.code === 0 && !/takes (23 to )?60 fps/.test(r.out) && !/^FAIL/m.test(r.out), r.out);
    }
  }
  // a regular picture is the grid that fits it best in the worst case, by a search no tie can turn the wrong way
  // (shorts.ts's and this script's copies run side by side on the same frames: a steady 60.5 fps, 243 frames on a
  // millisecond clock copied onto 1/15360 s, fits one within 0.522 ms, under its 0.533, where least squares missed by
  // 0.0001 and a bisection over the slopes of the frames' convex hull, an edge slope its two chains share, read 0.577:
  // "60.49 fps on average, up to 60.53 fps (frames 2 to 119...)" here, a regular 60.49 in shorts.ts)
  const s605long = clip('steady60_5-243.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=121/2:d=5', '-frames:v', '243', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const s605k15 = toClock(s605long, 15360), ms605long = Array.from({ length: 243 }, (_, k) => Math.round(k * 2000 / 121));
  expect('(the fixture: 243 frames of a steady 60.5 fps on a millisecond clock, copied onto 1/15360 s, their times kept)', timeBase(s605long) === '1/1000' && timeBase(s605k15) === '1/15360' && ptsOf(s605long).join(' ') === ms605long.join(' ') && ptsOf(s605k15).join(' ') === ms605long.map((x) => Math.round(x * 15.36)).join(' '), `${timeBase(s605k15)} ${ptsOf(s605k15).slice(0, 8).join(' ')}`);
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    r = run(['check', dir, '--media', s605k15, '--route', 'api']);
    expect(`${label} --route api: 243 frames of a steady 60.5 fps copied onto 1/15360 s fail 60 as a regular picture, named once by its own rate`, r.code === 1 && new RegExp(`FAIL\\s+steady60_5-243-15360\\.mp4\\s+60\\.\\d\\d fps: ${says}`).test(r.out) && /360x640 \(9:16\), 60\.\d\d fps, 0:04/.test(r.out) && !/up to/.test(r.out), r.out);
  }
  // a regular picture has no stray frame to set aside: its whole drift counts (codex's twelfth review: 45 frames of a
  // steady 60.3 fps, no B-frames, on a millisecond clock passed X's and TikTok's APIs' 60 and failed copied onto
  // 1/90000 s, the same times: setting a middle frame aside split its 4 ms drift in two, within the millisecond clock's
  // 2.001 ms and over the finer one's 1.012); one frame extra in a steady 60 still passes (above)
  const s603 = clip('steady60_3-45.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=603/10:d=1', '-frames:v', '45', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const s603k90 = toClock(s603, 90000), ms603 = Array.from({ length: 45 }, (_, k) => Math.round(k * 10000 / 603));
  expect('(the fixtures: 45 frames of a steady 60.3 fps on a millisecond clock, copied onto 1/90000 s, their times kept)', timeBase(s603) === '1/1000' && timeBase(s603k90) === '1/90000' && ptsOf(s603).join(' ') === ms603.join(' ') && ptsOf(s603k90).join(' ') === ms603.map((x) => x * 90).join(' '), `${ptsOf(s603).slice(0, 8).join(' ')}; ${ptsOf(s603k90).slice(0, 8).join(' ')}`);
  for (const [dir, label, says] of [[xd, 'x', "X's API takes 60 fps at most"], [tt, 'tiktok', "TikTok's posting API takes 23 to 60 fps"]] as const) {
    for (const [f, what] of [[s603, 'on a millisecond clock'], [s603k90, 'copied onto 1/90000 s']]) {
      r = run(['check', dir, '--media', f, '--route', 'api']);
      expect(`${label} --route api: 45 frames of a steady 60.3 fps ${what} fail 60, named by its own rate`, r.code === 1 && new RegExp(`FAIL\\s+${f.replace(/[.]/g, '\\.')}\\s+60\\.\\d\\d fps: ${says}`).test(r.out) && !/up to/.test(r.out), r.out);
    }
  }
  // equality is within, in whole numbers on the file's clock (codex's twelfth review: 24 frames on a 1/1000000 clock,
  // no B-frames, two stretches of three gaps 48,998 µs each, ahead of 60 by exactly 1,002 µs with one frame set aside:
  // shorts.ts passed them and this failed them, k x (1/L) and k/L in floating point); a tick more time at 300,929 and
  // 403,528 passes, a tick less fails
  const usClip = (name: string, rate: string, pts: number[]) => clip(name, ['-f', 'lavfi', '-i', `testsrc2=s=360x640:r=${rate}:d=10`, '-vf', `settb=1/1000000,setpts='${pts.reduceRight((acc, v, i) => `if(eq(N,${i}),${v},${acc})`, String(pts[pts.length - 1]))}'`, '-frames:v', String(pts.length), '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1000000', '-video_track_timescale', '1000000', ...h264, '-bf', '0', '-movflags', '+faststart']);
  const c2 = [0, 17537, 34873, 52212, 69654, 86867, 104607, 123598, 142924, 160933, 180501, 198216, 216522, 234343, 251931, 268298, 284664, 300929, 318796, 336663, 354530, 370897, 387263, 403528];
  const nudge = (by: number) => c2.map((x) => (x === 300929 || x === 403528 ? x + by : x));
  const [eq, eqPlus, eqMinus] = [usClip('eq1002.mp4', '60', c2), usClip('eq1002-plus.mp4', '60', nudge(1)), usClip('eq1002-minus.mp4', '60', nudge(-1))];
  expect("(the fixtures: codex's 24 times on a 1/1000000 clock, and with 300,929 and 403,528 a tick later and earlier)", [eq, eqPlus, eqMinus].every((f) => timeBase(f) === '1/1000000') && ptsOf(eq).join(' ') === c2.join(' ') && ptsOf(eqPlus).join(' ') === nudge(1).join(' ') && ptsOf(eqMinus).join(' ') === nudge(-1).join(' '), ptsOf(eq).join(' '));
  for (const [f, what] of [[eq, 'leading by exactly 1,002 µs'], [eqPlus, 'a tick less ahead']]) {
    r = run(['check', tt, '--media', f, '--route', 'api']);
    expect(`tiktok --route api: 24 frames on a 1/1000000 clock ${what} pass 60`, r.code === 0 && !/takes 23 to 60 fps/.test(r.out), r.out);
  }
  r = run(['check', tt, '--media', eqMinus, '--route', 'api']);
  expect('tiktok --route api: the same a tick more ahead (1,003 µs) fails 60, the only FAIL', r.code === 1 && /FAIL\s+eq1002-minus\.mp4\s+57 fps on average, up to 6\d fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\): TikTok's posting API takes 23 to 60 fps/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  // the frames are one per time shown, counted in ticks (codex's twelfth review: a second at 40 fps on a 1/1000000
  // clock with the frames at 50,000 and 100,000 ticks repeated a tick later failed 60 at 1,000,000 fps, float seconds
  // putting that tick just over 1e-6, where the same repeats at 250,000 and 300,000 passed; and 91 frames in 4 s at
  // 91/4, under TikTok's 23, passed as 92 with a repeat a tick after the first)
  const forty = Array.from({ length: 40 }, (_, k) => k * 25000), n91 = Array.from({ length: 91 }, (_, k) => Math.round(k * 4000000 / 91));
  const withRepeats = (base: number[], at: number[]) => [...base, ...at.map((x) => x + 1)].sort((a, b) => a - b);
  const [rep40, rep40late, rep91] = [usClip('repeat40.mp4', '40', withRepeats(forty, [50000, 100000])), usClip('repeat40-late.mp4', '40', withRepeats(forty, [250000, 300000])), usClip('repeat91.mp4', '91/4', withRepeats(n91, [0]))];
  expect('(the fixtures: 42 packets, 40 fps with two frames repeated a tick later, early and late; 92 packets, 91 frames in 4 s with one repeated a tick after the first)', counted(rep40) === '42' && counted(rep40late) === '42' && counted(rep91) === '92' && ptsOf(rep40).slice(0, 6).join(' ') === '0 25000 50000 50001 75000 100000' && ptsOf(rep91).slice(0, 3).join(' ') === '0 1 43956', [rep40, rep40late, rep91].map((f) => `${counted(f)}: ${ptsOf(f).slice(0, 6).join(' ')}`).join('; '));
  for (const f of [rep40, rep40late]) {
    const [api, hand] = [run(['check', tt, '--media', f, '--route', 'api']), run(['check', xd, '--media', f])];
    expect(`tiktok --route api and x by hand: 40 fps with two frames repeated a tick later ${f === rep40 ? 'early' : 'late'} is 40 fps, no FAIL, no million`, api.code === 0 && hand.code === 0 && new RegExp(`${f.replace(/[.]/g, '\\.')}\\s+360x640 \\(9:16\\), 40 fps, 0:01`).test(api.out) && !/1000000|1,000,000|up to/.test(api.out + hand.out), `${api.out}\n${hand.out}`);
  }
  r = run(['check', tt, '--media', rep91, '--route', 'api']);
  expect("tiktok --route api: 91 frames in 4 s with a repeat a tick after the first are 91, 22.75 fps, under its posting API's 23, the only FAIL", r.code === 1 && /FAIL\s+repeat91\.mp4\s+22\.75 fps: TikTok's posting API takes 23 to 60 fps/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  // a frame count is the packets counted, never a length times a nominal rate (one JPEG frame in Matroska, with 5 s
  // of sound, was 125 frames at 25 fps: a video)
  const one = clip('one.mkv', ['-f', 'lavfi', '-i', 'color=c=red:s=320x240:r=25:d=0.04', ...tone(5), '-map', '0:v', '-map', '1:a', '-c:v', 'mjpeg', ...aac]);
  r = run(['check', ys, '--media', one]);
  expect('youtube-shorts: one JPEG frame in Matroska with 5 s of sound is a still picture (its frames counted: 1)', counted(one) === '1' && r.code === 1 && /FAIL\s+one\.mkv\s+a still picture \(JPEG, 320x240\), not a video/.test(r.out), `${counted(one)}\n${r.out}`);

  // Instagram's publishing API takes an MP4 or MOV with no edit lists and its index at the front ("no edit lists,
  // moov atom at the front of the file"; a review found a burn output with two edit lists passing, and the index at
  // the end only warned): a FAIL on --route api, a note by hand
  const layout = (f: string) => {
    const b = readFileSync(path.join(root, f)), boxes: string[] = [];
    let moov: Buffer | undefined;
    for (let o = 0; o + 8 <= b.length;) {
      let n = b.readUInt32BE(o);
      const t = b.toString('latin1', o + 4, o + 8);
      if (n === 1) n = Number(b.readBigUInt64BE(o + 8)); else if (n === 0) n = b.length - o;
      if (n < 8) break;
      boxes.push(t);
      if (t === 'moov') moov = b.subarray(o, o + n);
      o += n;
    }
    return { moovLast: boxes.indexOf('moov') > boxes.indexOf('mdat'), elst: !!moov && moov.includes('elst') };
  };
  expect("(the fixtures: ffmpeg's default MP4 has edit lists; one made with -use_editlist 0 -bf 0 has none)", layout(good).elst && !layout(clean).elst, `${JSON.stringify(layout(good))} ${JSON.stringify(layout(clean))}`);
  r = run(['check', ig, '--media', good, '--route', 'api']);
  expect("instagram --route api: ffmpeg's default H.264/AAC MP4 fails on its edit lists, the fix burn's copy for the API or an encode that writes none", r.code === 1 && /FAIL\s+good\.mp4\s+edit lists in 2 tracks \(.*\): Instagram's publishing API takes an MP4 or MOV with none \(Instagram Graph API, IG User media, read [\d-]+\); shorts\.ts burn <file\.mp4> --no-edit-lists --out <name>\.<version>\.api\.mp4 writes a copy with none \(the shorts skill\); for any file: ffmpeg -i <in> .*-use_editlist 0/.test(r.out), r.out);
  r = run(['check', ig, '--media', good]);
  expect('instagram by hand: the same edit lists are a note naming --route api, exit 0', r.code === 0 && /note\s+good\.mp4\s+edit lists in 2 tracks .*a FAIL on --route api/.test(r.out), r.out);
  // (the clean clip passes that line: checked above, with no FAIL)
  // the encode the line gives keeps picture and sound in step and every sample (a review found -c copy -use_editlist 0
  // making a 4.00 s file 4.07, and the next one the sound's first 1,024 samples left out, a click there erased): a
  // white flash and a beep at 1 s, in an MP4 with B-frames; the whole copy starts 1,024 samples later (21 ms), so it
  // is that much longer
  const sync = clip('sync.mp4', ['-f', 'lavfi', '-i', 'color=c=black:s=360x640:r=30:d=4', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,1.1),sin(2*PI*1000*t),0)':s=48000:d=4", '-vf', "drawbox=x=0:y=0:w=360:h=640:color=white:t=fill:enable='between(n,30,32)'", '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', ...aac, ...front]);
  r = run(['check', ig, '--media', sync, '--route', 'api']);
  const given = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  /** Run a command a line gives, on `from` into `to`. */
  const runFix = (cmd: string, from: string, to: string) => !!cmd && Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', ...cmd.split(' ').slice(1).map((a) => a === '<in>' ? path.join(root, from) : a === '<out.mp4>' ? path.join(root, to) : a)], { stdout: 'pipe', stderr: 'pipe' }).exitCode === 0;
  /** When the flash shows and the beep starts (to the millisecond), and the file's length. */
  const marks = (f: string) => {
    const meta = (args: string[]) => Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, f), ...args, '-f', 'null', '-'], { stdout: 'pipe', stderr: 'pipe' }).stdout.toString();
    const first = (out: string, key: string, hit: (x: number) => boolean) => {
      let t = NaN;
      for (const l of out.split('\n')) {
        const p = /pts_time:([\d.]+)/.exec(l);
        if (p) t = +p[1];
        const k = l.indexOf(`${key}=`);
        if (k >= 0 && hit(parseFloat(l.slice(k + key.length + 1)))) return t;
      }
      return NaN;
    };
    const flash = first(meta(['-an', '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-']), 'lavfi.signalstats.YAVG', (y) => y > 100);
    const beep = first(meta(['-vn', '-af', 'asetnsamples=n=48,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.Peak_level:file=-']), 'lavfi.astats.Overall.Peak_level', (y) => y > -20);
    const length = +Bun.spawnSync(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
    return { flash, beep, length };
  };
  // (platforms.md gives the same encode)
  const mdEncode = (/`(ffmpeg -i in\.mp4 -af\s[\s\S]*?out\.mp4)`/.exec(allFile)?.[1] ?? '').replace(/\s+/g, ' ').replace('-i in.mp4', '-i <in>').replace(/ out\.mp4$/, ' <out.mp4>');
  expect("platforms.md: the encode with no edit list is the one check gives", !!given && mdEncode === given, `${mdEncode}\n${given}`);
  const fixedSync = runFix(given, sync, 'sync.fixed.mp4');
  const [was, now] = [marks(sync), fixedSync ? marks('sync.fixed.mp4') : undefined];
  r = fixedSync ? run(['check', ig, '--media', 'sync.fixed.mp4', '--route', 'api']) : r;
  /** Picture and sound in step in a copy: the sound's start against the flash as it was (to 2 ms), both a little later
   *  (AAC's 1,024 samples, 21 ms at 48 kHz, and no more than 25 ms), the copy as much longer (no more than 30 ms). */
  const inStep = (a: ReturnType<typeof marks>, b: ReturnType<typeof marks>) => Math.abs((b.beep - b.flash) - (a.beep - a.flash)) <= 0.002 && b.flash - a.flash >= -0.002 && b.flash - a.flash <= 0.025 && b.length - a.length >= -0.002 && b.length - a.length <= 0.03;
  expect("instagram --route api: the encode its edit-list line gives writes none, the flash and the beep still together (both 21 ms later, the copy as much longer), and passes", fixedSync && layout(sync).elst && !layout('sync.fixed.mp4').elst && Math.abs(was.flash - 1) <= 0.002 && Math.abs(was.beep - 1) <= 0.002 && inStep(was, now!) && r.code === 0, `${given}\n${JSON.stringify(was)} ${JSON.stringify(now)}\n${r.out}`);
  // sound that starts after the picture stays where it was against it (a review found that encode, atrim and asetpts,
  // moving a tone from 2.000 s to 1.021 against a 4 s picture whose 3 s of sound start at 1 s: -itsoffset 1)
  clip('pic4.mp4', ['-f', 'lavfi', '-i', 'color=c=black:s=360x640:r=30:d=4', '-vf', "drawbox=x=0:y=0:w=360:h=640:color=white:t=fill:enable='between(n,60,62)'", '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']);
  clip('tone3.wav', ['-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,1.5),sin(2*PI*1000*t),0)':s=48000:d=3"]);
  const delayed = clip('delayed.mp4', ['-i', path.join(root, 'pic4.mp4'), '-itsoffset', '1', '-i', path.join(root, 'tone3.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...aac, '-movflags', '+faststart']);
  r = run(['check', ig, '--media', delayed, '--route', 'api']);
  const delayedFix = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  const delayedFixed = r.code === 1 && r.out.match(/^FAIL/gm)?.length === 1 && /FAIL\s+delayed\.mp4\s+edit lists/.test(r.out) && runFix(delayedFix, delayed, 'delayed.fixed.mp4');
  const [dWas, dNow] = [marks(delayed), delayedFixed ? marks('delayed.fixed.mp4') : undefined];
  r = delayedFixed ? run(['check', ig, '--media', 'delayed.fixed.mp4', '--route', 'api']) : r;
  expect("instagram --route api: sound that starts 1 s into the picture fails on edit lists only, and the encode that line gives keeps its tone at 2.000 s against the flash, and passes", !!delayedFixed && Math.abs(dWas.flash - 2) <= 0.002 && Math.abs(dWas.beep - 2) <= 0.002 && inStep(dWas, dNow!) && !layout('delayed.fixed.mp4').elst && r.code === 0, `${delayedFix}\n${JSON.stringify(dWas)} ${JSON.stringify(dNow)}\n${r.out}`);
  // and a click in the first 21 ms stays, its true peak as it was (a review found it gone, -1.5 dBTP down to -14.3)
  const click = clip('click.mp4', ['-f', 'lavfi', '-i', 'color=c=black:s=360x640:r=30:d=4', '-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.002,0.018),0.84*sin(2*PI*1500*t),0)+if(between(t,1,1.1),0.5*sin(2*PI*1000*t),0)':s=48000:d=4", '-vf', "drawbox=x=0:y=0:w=360:h=640:color=white:t=fill:enable='between(n,30,32)'", '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', ...front]);
  /** A file's true peak (dBTP), as ebur128 measures it. */
  const truePeak = (f: string) => { const e = Bun.spawnSync(['ffmpeg', '-hide_banner', '-nostats', '-i', path.join(root, f), '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { stdout: 'pipe', stderr: 'pipe' }).stderr.toString(); const m = /True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(e); return m ? parseFloat(m[1]) : NaN; };
  r = run(['check', ig, '--media', click, '--route', 'api']);
  const clickFix = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  const clickFixed = runFix(clickFix, click, 'click.fixed.mp4');
  // (the click is the first sound: marks' "beep" is where it starts)
  const [cWas, cNow] = [marks(click), clickFixed ? marks('click.fixed.mp4') : undefined];
  const [pWas, pNow] = [truePeak(click), clickFixed ? truePeak('click.fixed.mp4') : NaN];
  expect('instagram --route api: a click at 2 to 18 ms survives the encode, its true peak within 1 dB, in step with the flash', clickFixed && Math.abs(cWas.beep - 0.002) <= 0.002 && inStep(cWas, cNow!) && pWas > -3 && Math.abs(pNow - pWas) <= 1, `${clickFix}\n${JSON.stringify(cWas)} ${JSON.stringify(cNow)} ${pWas} ${pNow}`);
  // the index at the end, in a file with no edit list: a FAIL on --route api, the only one, with a copy that moves it
  // and writes none; a note by hand
  const late = clip('late.mp4', [...picture('720x1280', 30, 4), ...tone(4), ...h264, ...aac, ...noEdits, '-shortest']);
  r = run(['check', ig, '--media', late, '--route', 'api']);
  const moveFix = /; (ffmpeg -i <in> -c copy .*? <out\.mp4>) moves it/.exec(r.out)?.[1] ?? '';
  expect("instagram --route api: the index at the end fails (its publishing API takes it at the front), the only FAIL", layout(late).moovLast && !layout(late).elst && r.code === 1 && /FAIL\s+late\.mp4\s+its index \(moov\) is at the end: .*Instagram's publishing API takes it at the front only \(Instagram Graph API, IG User media, read [\d-]+\); ffmpeg -i <in> -c copy -use_editlist 0 -movflags \+faststart <out\.mp4>/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  const moved = runFix(moveFix, late, 'late.moved.mp4');
  r = moved ? run(['check', ig, '--media', 'late.moved.mp4', '--route', 'api']) : r;
  expect('instagram --route api: the copy that line gives (platforms.md\'s too) has its index at the front and no edit list, and passes', moved && !layout('late.moved.mp4').moovLast && !layout('late.moved.mp4').elst && r.code === 0 && /`ffmpeg\s+-i in\.mp4 -c copy -use_editlist 0 -movflags \+faststart out\.mp4`/.test(allFile) && moveFix === 'ffmpeg -i <in> -c copy -use_editlist 0 -movflags +faststart <out.mp4>', `${moveFix}\n${r.out}`);
  r = run(['check', ig, '--media', late]);
  expect('instagram by hand: the same index at the end is a note, exit 0', r.code === 0 && /note\s+late\.mp4\s+its index \(moov\) is at the end: .*a FAIL on --route api/.test(r.out), r.out);

  // progressive scan: Instagram's publishing API and X take nothing else, and X square pixels only (a review found a
  // 720x480 H.264 High file with field order tt passing both, and pixels of 2:3 passing X); X's, like its 4:2:0 and
  // AAC-LC, FAIL on both routes
  const inter = clip('interlaced.mp4', [...picture('720x480', 30, 4), ...tone(4), '-vf', 'setfield=tff', '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-flags', '+ildct+ilme', '-x264-params', 'tff=1', '-pix_fmt', 'yuv420p', ...aac, ...noEdits, ...front]);
  const streamOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=profile,field_order,sample_aspect_ratio', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixture: 720x480 H.264 High, field order tt, square pixels)', streamOf(inter) === 'High,1:1,tt', streamOf(inter));
  r = run(['check', ig, '--media', inter, '--route', 'api']);
  const deint = /; (ffmpeg -i <in> -vf bwdif=mode=send_frame .*? <out\.mp4>) deinterlaces it/.exec(r.out)?.[1] ?? '';
  expect("instagram --route api: an interlaced file (tt) fails (its publishing API takes progressive scan only), the only FAIL, with a deinterlacing encode that writes no edit list", r.code === 1 && /FAIL\s+interlaced\.mp4\s+interlaced \(field order tt\): Instagram's publishing API takes progressive scan only \(Instagram Graph API, IG User media, read [\d-]+\); ffmpeg -i <in> -vf bwdif=mode=send_frame .*-use_editlist 0/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  r = run(['check', ig, '--media', inter]);
  expect('instagram by hand: the same interlaced file is a note naming --route api, exit 0', r.code === 0 && /note\s+interlaced\.mp4\s+interlaced \(field order tt\): Instagram's publishing API takes progressive scan only .*a FAIL on --route api/.test(r.out), r.out);
  for (const route of ['app', 'api']) {
    r = run(['check', xd, '--media', inter, '--route', route]);
    expect(`x --route ${route}: the same interlaced file fails (X takes progressive scan only), the only FAIL`, r.code === 1 && /FAIL\s+interlaced\.mp4\s+interlaced \(field order tt\): X takes progressive scan only \(X API, media best practices, read [\d-]+\); ffmpeg -i <in> -vf bwdif=mode=send_frame /.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
    r = run(['check', xd, '--media', ana, '--route', route]);
    expect(`x --route ${route}: pixels of 2:3 fail (X takes square pixels only), the only FAIL, with burn and an encode in square pixels at 480x480`, r.code === 1 && /FAIL\s+anamorphic\.mp4\s+pixels of 2:3, not square \(720x480 stored, shown 480x480\): X takes square pixels only, a pixel aspect of 1:1 \(X API, media best practices, read [\d-]+\); shorts\.ts burn <file\.mp4> --out <copy\.mp4> writes it in square pixels at the size it shows; for any file: ffmpeg -i <in> -vf scale=480:480,setsar=1 /.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  }
  // the fixes those lines give make a progressive file and square pixels, which pass
  const deinterlaced = runFix(deint, inter, 'interlaced.fixed.mp4');
  const squareFix = /for any file: (ffmpeg -i <in> -vf scale=\S+ .*? <out\.mp4>)/.exec(r.out)?.[1] ?? '';
  const squared = runFix(squareFix, ana, 'anamorphic.fixed.mp4');
  const [igFixed, xFixed, xSquare] = [run(['check', ig, '--media', 'interlaced.fixed.mp4', '--route', 'api']), run(['check', xd, '--media', 'interlaced.fixed.mp4', '--route', 'api']), run(['check', xd, '--media', 'anamorphic.fixed.mp4'])];
  expect('the deinterlaced copy (progressive) passes Instagram\'s publishing API and X; the square-pixel copy (480x480, 1:1) passes X', deinterlaced && squared && streamOf('interlaced.fixed.mp4') === 'High,1:1,progressive' && /^High,1:1,progressive$/.test(streamOf('anamorphic.fixed.mp4')) && igFixed.code === 0 && xFixed.code === 0 && xSquare.code === 0 && /480x480 \(1:1\)/.test(xSquare.out), `${streamOf('interlaced.fixed.mp4')} ${streamOf('anamorphic.fixed.mp4')}\n${igFixed.out}\n${xFixed.out}\n${xSquare.out}`);
  r = run(['check', xd, '--media', small, '--route', 'api']);
  expect('x --route api: a progressive file of square pixels says nothing of either', r.code === 0 && !/interlaced|pixels of/.test(r.out), r.out);
  // stored turned, an interlaced file's fix is burn alone (a review found the plain bwdif encode passing Instagram's
  // check on 90-degree footage, every frame still combed: ffmpeg turns it upright first, its fields then columns; burn
  // deinterlaces it as stored)
  const rotP = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-display_rotation', '90', '-i', path.join(root, inter), '-c', 'copy', '-use_editlist', '0', '-movflags', '+faststart', path.join(root, 'interlaced-turned.mp4')], { stdout: 'pipe', stderr: 'pipe' });
  if (rotP.exitCode === 0) {
    const turnOf = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=field_order:stream_side_data=rotation', '-of', 'csv=p=0', path.join(root, 'interlaced-turned.mp4')], { stdout: 'pipe' }).stdout.toString().replace(/\s+/g, ' ').trim();
    expect('(the fixture: the interlaced clip, tagged to turn 90 degrees)', /tt/.test(turnOf) && /90/.test(turnOf), turnOf);
    for (const [dir, label, route, burn] of [[ig, 'instagram', 'api', 'shorts\\.ts burn <file\\.mp4> --no-edit-lists --out <name>\\.<version>\\.api\\.mp4'], [xd, 'x', 'app', 'shorts\\.ts burn <file\\.mp4> --out <copy\\.mp4>']] as const) {
      r = run(['check', dir, '--media', 'interlaced-turned.mp4', '--route', route]);
      const line = r.out.split('\n').find((l) => /interlaced \(field order tt\):/.test(l)) ?? '';
      expect(`${label} --route ${route}: interlaced footage stored turned fails on its scan, the fix burn (deinterlacing as stored), no bwdif encode`, r.code === 1 && /^FAIL/.test(line) && new RegExp(`progressive scan only .*; ${burn} makes it progressive`).test(line) && /deinterlacing it as stored/.test(line) && !/ffmpeg -i <in> -vf bwdif/.test(line), r.out);
    }
  } else console.log(`skip  interlaced footage stored turned: this ffmpeg has no -display_rotation (${rotP.stderr.toString().trim().split('\n').pop()})`);

  // Threads' publishing API takes Instagram's layout and scan, and 100 Mbps of video at most ("no edit lists, moov atom
  // at the front of the file", "progressive scan", "VBR, 100 Mbps maximum"; a review found a file with edit lists, one
  // with its index at the end, an interlaced one and one of 115.8 Mbps all passing --route api): a FAIL there, the
  // only one, and a note by hand
  const heavy116 = clip('heavy116.mp4', [...picture('720x1280', 30, 2), ...tone(2), '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '118M', '-minrate', '118M', '-maxrate', '118M', '-bufsize', '59M', '-x264-params', 'nal-hrd=cbr', '-pix_fmt', 'yuv420p', ...aac, ...noEdits, ...front]);
  for (const [f, line] of [[good, /edit lists in 2 tracks \(.*\): Threads' publishing API takes an MP4 or MOV with none \(Threads API overview, read [\d-]+\)/], [late, /its index \(moov\) is at the end: .*Threads' publishing API takes it at the front only \(Threads API overview, read [\d-]+\)/], [inter, /interlaced \(field order tt\): Threads' publishing API takes progressive scan only \(Threads API overview, read [\d-]+\)/], [heavy116, /1\d\d\.\d Mbps of video \(its video stream's\): Threads' publishing API takes 100 Mbps at most \(Threads API overview, read [\d-]+\)/]] as const) {
    const [api, hand] = [run(['check', th, '--media', f, '--route', 'api']), run(['check', th, '--media', f])];
    const at = (out: string, level: string) => new RegExp(`${level}\\s+${f.replace('.', '\\.')}\\s+${line.source}`).test(out);
    expect(`threads --route api: ${f} fails on its publishing API's ${f === good ? 'no edit lists' : f === late ? 'index at the front' : f === inter ? 'progressive scan' : '100 Mbps'}, the only FAIL; by hand a note naming --route api`, api.code === 1 && at(api.out, 'FAIL') && api.out.match(/^FAIL/gm)?.length === 1 && !/no limits of Threads/.test(api.out) && hand.code === 0 && at(hand.out, 'note') && /a FAIL on --route api/.test(hand.out), `${api.out}\n${hand.out}`);
  }
  // (and burn's copy for the API, with no edit lists, is what the edit-list line gives there)
  r = run(['check', th, '--media', good, '--route', 'api']);
  expect("threads --route api: the edit-list line gives burn's copy for the API and the encode with none", /shorts\.ts burn <file\.mp4> --no-edit-lists --out <name>\.<version>\.api\.mp4 writes a copy with none/.test(r.out) && /ffmpeg -i <in> -af aresample=async=1:first_pts=0 .*-use_editlist 0/.test(r.out), r.out);

  // Facebook's Reels publishing API: 540x960 at least, a fixed frame rate, progressive scan, and sound in stereo at 48
  // kHz, 128 kbps or more (a review found 360x640, an interlaced file, a variable 27 fps average and 44.1 kHz mono at
  // 80 kbps all passing --route api): a FAIL there, a note by hand
  const fb360 = clip('fb360.mp4', [...picture('360x640', 30, 4), ...tone(4), ...h264, ...aac, ...front]);
  const fbInter = clip('fb-interlaced.mp4', [...picture('720x1280', 30, 4), ...tone(4), '-vf', 'setfield=tff', '-c:v', 'libx264', '-preset', 'veryfast', '-flags', '+ildct+ilme', '-x264-params', 'tff=1', '-pix_fmt', 'yuv420p', ...aac, ...front]);
  const vfr27 = twoRates('vfr27.mp4', 30, 24, 90000);
  const mono44 = clip('mono44.mp4', [...picture('720x1280', 30, 4), '-f', 'lavfi', '-i', 'sine=f=440:r=44100:d=4', ...h264, '-c:a', 'aac', '-ac', '1', '-b:a', '80k', ...front]);
  const audioOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=sample_rate,channels,bit_rate', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const avgRate = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixtures: an interlaced 720x1280, 30 fps then 24 averaging 27, 44.1 kHz mono at about 80 kbps)', streamOf(fbInter).endsWith(',tt') && avgRate(vfr27) === '27/1' && /^44100,1,(79|8[01])\d{3}$/.test(audioOf(mono44)), `${streamOf(fbInter)} ${avgRate(vfr27)} ${audioOf(mono44)}`);
  const fbm = post('videos/v/posts/facebook/media', { 'text.txt': 'ok' });
  const fbCases: [string, RegExp[]][] = [
    [fb360, [/360x640: Facebook's Reels publishing API takes 540x960 at least/]],
    [fbInter, [/interlaced \(field order tt\): Facebook's Reels publishing API takes progressive scan only/]],
    [vfr27, [/27 fps on average, up to 30 fps \(frames 1 to 61, 0\.000 to 2\.000 s\), a variable rate \(its frames 33\.3 ms to 41\.7 ms apart, 33\.3 ms most often\): Facebook's Reels publishing API takes a fixed frame rate/]],
    [mono44, [/44\.1 kHz audio: Facebook's Reels publishing API takes 48 kHz/, /mono audio: Facebook's Reels publishing API takes stereo/, /(79|80|81) kbps audio: Facebook's Reels publishing API takes 128 kbps or more/]],
  ];
  for (const [f, lines] of fbCases) {
    const [api, hand] = [run(['check', fbm, '--media', f, '--route', 'api']), run(['check', fbm, '--media', f])];
    const has = (out: string, level: string) => lines.every((l) => new RegExp(`${level}\\s+${f.replace('.', '\\.')}\\s+${l.source}`).test(out));
    expect(`facebook --route api: ${f} fails (${lines.length === 1 ? 'one FAIL' : `${lines.length} FAILs`}, the only ones); by hand notes naming --route api, exit 0`, api.code === 1 && has(api.out, 'FAIL') && api.out.match(/^FAIL/gm)?.length === lines.length && hand.code === 0 && has(hand.out, 'note') && /a FAIL on --route api/.test(hand.out), `${api.out}\n${hand.out}`);
  }
  // (the constant-rate copy its fix gives passes; audara's 720x1280 30 fps H.264/AAC clip passes)
  r = run(['check', fbm, '--media', vfr27, '--route', 'api']);
  const cfrFix = /; (ffmpeg -i <in> -vf fps=30 .*? <out\.mp4>) makes a constant 30 fps copy/.exec(r.out)?.[1] ?? '';
  const cfr = runFix(cfrFix, vfr27, 'vfr27.fixed.mp4');
  const [cfrFb, everyFb] = [cfr ? run(['check', fbm, '--media', 'vfr27.fixed.mp4', '--route', 'api']) : r, run(['check', fbm, '--media', every, '--route', 'api'])];
  expect('facebook --route api: the constant 30 fps copy the variable-rate line gives passes, and so does audara\'s 720x1280 clip', cfr && cfrFb.code === 0 && /30 fps, 0:04/.test(cfrFb.out) && everyFb.code === 0 && !/^FAIL/m.test(everyFb.out), `${cfrFix}\n${cfrFb.out}\n${everyFb.out}`);
  // (a steady 30 fps kept in milliseconds, as an MKV keeps it, copied into an MP4 on a finer clock: its intervals of 33
  // and 34 ms differ by more than a tick of that clock, but by no more than a millisecond, so it is a fixed rate)
  const msCopy = clip('rec.copy.mp4', ['-i', path.join(root, mkv), '-c', 'copy', '-movflags', '+faststart']);
  const msTicks = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base', '-of', 'csv=p=0', path.join(root, msCopy)], { stdout: 'pipe' }).stdout.toString().trim();
  r = run(['check', fbm, '--media', msCopy, '--route', 'api']);
  expect('facebook --route api: a steady 30 fps in milliseconds, copied from an MKV into an MP4 on a finer clock, is a fixed rate', msTicks !== '1/1000' && r.code === 0 && !/variable rate/.test(r.out), `${msTicks}\n${r.out}`);
  // its shapes: its error 1363040 takes 9:16 to 16:9, wider than its table's 9:16 (no strict 9:16): 16:9 a note, 2.39:1
  // a FAIL
  const fb169 = clip('fb169.mp4', [...picture('1280x720', 30, 4), ...tone(4), ...h264, ...aac, ...front]);
  const fbScope = clip('fb239.mp4', [...picture('1912x800', 30, 4), ...tone(4), ...h264, ...aac, ...front]);
  const [r169, r239] = [run(['check', fbm, '--media', fb169, '--route', 'api']), run(['check', fbm, '--media', fbScope, '--route', 'api'])];
  expect('facebook --route api: 16:9 passes with a note (its table 9:16, its error 1363040 up to 16:9); 2.39:1 fails', r169.code === 0 && /note\s+fb169\.mp4\s+16:9, not 9:16: the table of Facebook's Reels publishing API gives 9:16, its error 1363040 any shape from 9:16 to 16:9/.test(r169.out) && r239.code === 1 && /FAIL\s+fb239\.mp4\s+2\.39:1: Facebook's Reels publishing API takes shapes from 9:16 to 16:9 \(its error 1363040\)/.test(r239.out) && r239.out.match(/^FAIL/gm)?.length === 1, `${r169.out}\n${r239.out}`);
  // a silent track set to 192k averages a few kbps: its declared rate (the MP4's esds) is read too, so it passes
  const hush = clip('hush.mp4', [...picture('720x1280', 30, 4), '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo:d=4', ...h264, '-c:a', 'aac', '-b:a', '192k', ...front]);
  r = run(['check', fbm, '--media', hush, '--route', 'api']);
  expect("facebook --route api: a silent track set to 192 kbps passes (its declared rate), whatever it averages", +audioOf(hush).split(',')[2] < 128000 && r.code === 0 && !/kbps audio/.test(r.out), `${audioOf(hush)}\n${r.out}`);
  // and a MOV's declared rate, which ffmpeg keeps inside a wave box (mp4a > wave > esds, not mp4a > esds): a review
  // found the same AAC passing in an MP4 and failing in a MOV at 50 kbps (4 s at 24 fps, a second of tone padded to
  // four, stereo 48 kHz 192 kbps)
  const toneIn = (ext: string) => clip(`tone1s.${ext}`, [...picture('720x1280', 24, 4), '-f', 'lavfi', '-i', 'sine=f=440:r=48000:d=1', '-af', 'apad=whole_dur=4', ...h264, '-c:a', 'aac', '-ac', '2', '-ar', '48000', '-b:a', '192k', '-t', '4', '-movflags', '+faststart']);
  const [toneMp4, toneMov] = [toneIn('mp4'), toneIn('mov')];
  const brand = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-show_entries', 'format_tags=major_brand', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const wave = readFileSync(path.join(root, toneMov)).includes('wave');
  expect('(the fixtures: the same 192 kbps AAC averaging under 128 kbps, in an MP4 and in a MOV that keeps its esds in a wave box)', [toneMp4, toneMov].every((f) => +audioOf(f).split(',')[2] < 128000) && brand(toneMov) === 'qt' && wave, `${audioOf(toneMp4)} ${audioOf(toneMov)} ${brand(toneMov)} ${wave}`);
  for (const f of [toneMp4, toneMov]) {
    r = run(['check', fbm, '--media', f, '--route', 'api']);
    expect(`facebook --route api: a second of 192 kbps tone padded to four passes its 128 kbps in ${f.endsWith('mov') ? 'a MOV' : 'an MP4'} (its declared rate)`, r.code === 0 && !/kbps audio/.test(r.out), r.out);
  }
  // a fixed rate is one at most one frame disturbs (a review found 30 fps dropping frame 7 of every 15 for 4 s, 103
  // intervals of 33 ms and 8 of 67, passing as fixed: under a tenth of them): every frame on one grid, all but one
  // isolated frame early, late, extra or missing
  const fbVid = (name: string, more: string[]) => clip(name, [...picture('720x1280', 30, 4), ...tone(4), ...more, ...h264, ...aac, ...front]);
  const drop8 = fbVid('drop8.mp4', ['-vf', "select='not(eq(mod(n\\,15)\\,7))'", '-fps_mode', 'passthrough']);
  const drop1 = fbVid('drop1.mp4', ['-vf', "select='not(eq(n\\,60))'", '-fps_mode', 'passthrough']);
  // (frame 60 25 ms early, on a 1/1200 clock)
  const early1 = fbVid('early1.mp4', ['-vf', "settb=1/1200,setpts='if(eq(N,60),N*40-30,N*40)'", '-fps_mode', 'passthrough', '-enc_time_base:v', '1/1200', '-bf', '0']);
  const s30fine = fbVid('steady30-16k.mp4', ['-video_track_timescale', '16000']);
  /** How many intervals of each length a file's frames keep, in its clock's ticks ("512x103 1024x8"). */
  const tally = (f: string) => { const t = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number).sort((a, b) => a - b); const n = new Map<number, number>(); t.slice(1).forEach((x, i) => n.set(x - t[i], (n.get(x - t[i]) ?? 0) + 1)); return [...n].sort((a, b) => a[0] - b[0]).map(([g, c]) => `${g}x${c}`).join(' '); };
  expect('(the fixtures: 8 frames dropped, 103 intervals of 1/30 s and 8 of 2/30; one dropped; one 25 ms early; a steady 30 on a 1/16000 clock)', tally(drop8) === '512x103 1024x8' && tally(drop1) === '512x117 1024x1' && /^\d+x1 \d+x117 \d+x1$/.test(tally(early1)) && timeBase(s30fine) === '1/16000' && tally(s30fine) === '533x79 534x40', [drop8, drop1, early1, s30fine].map((f) => `${timeBase(f)} ${tally(f)}`).join('; '));
  const [dropApi, dropHand] = [run(['check', fbm, '--media', drop8, '--route', 'api']), run(['check', fbm, '--media', drop8])];
  expect("facebook --route api: a frame dropped every half second isn't a fixed rate, the only FAIL; by hand a note naming --route api", dropApi.code === 1 && /FAIL\s+drop8\.mp4\s+28 fps on average, up to 30 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\), a variable rate \(its frames 33\.3 ms to 66\.7 ms apart, 33\.3 ms most often\): Facebook's Reels publishing API takes a fixed frame rate/.test(dropApi.out) && dropApi.out.match(/^FAIL/gm)?.length === 1 && dropHand.code === 0 && /note\s+drop8\.mp4\s+.*a variable rate .*a FAIL on --route api/.test(dropHand.out), `${dropApi.out}\n${dropHand.out}`);
  const dropFix = /; (ffmpeg -i <in> -vf fps=30 .*? <out\.mp4>) makes a constant 30 fps copy/.exec(dropApi.out)?.[1] ?? '';
  const dropFixed = runFix(dropFix, drop8, 'drop8.fixed.mp4');
  r = dropFixed ? run(['check', fbm, '--media', 'drop8.fixed.mp4', '--route', 'api']) : dropApi;
  expect('facebook --route api: the constant 30 fps copy that line gives passes', dropFixed && r.code === 0 && !/variable rate/.test(r.out), `${dropFix}\n${r.out}`);
  for (const [f, what] of [[drop1, 'one frame dropped'], [early1, 'one frame 25 ms early'], [s30fine, 'a steady 30 on a 1/16000 clock']]) {
    r = run(['check', fbm, '--media', f, '--route', 'api']);
    expect(`facebook --route api: ${what} is a fixed rate still, no FAIL`, r.code === 0 && !/variable rate/.test(r.out), r.out);
  }
  // (and 30 fps then 24 still fails: above)
  // a fixed rate is judged against one grid (codex's ninth review: a steady 30 fps on a millisecond clock passed, but
  // the same copied onto a 1/16384 s clock with -c copy failed, 8 of its steps 17 ticks off the median; and 60 fps
  // then 57.14, 1,000 then 1,050 ticks of 1/60000 s, passed, each step under a millisecond off the median)
  const fbClip = (name: string, src: string[], more: string[]) => clip(name, [...src, ...tone(4), ...more, ...h264, ...aac, '-movflags', '+faststart']);
  const ms30 = fbClip('fb-ms30.mp4', picture('540x960', 30, 4), ['-video_track_timescale', '1000']);
  const ms30k = clip('fb-ms30-16k.mp4', ['-i', path.join(root, ms30), '-c', 'copy', '-video_track_timescale', '16384', '-movflags', '+faststart']);
  const ntsc = (clock: number) => fbClip(`fb-2997-${clock}.mp4`, ['-f', 'lavfi', '-i', 'testsrc2=s=540x960:r=30000/1001:d=4'], ['-video_track_timescale', String(clock)]);
  const [ntsc90k, ntscMs] = [ntsc(90000), ntsc(1000)];
  const r6057 = fbClip('fb-60-57.mp4', picture('540x960', 60, 4), ['-vf', "settb=1/60000,setpts='if(lte(N,120),N*1000,120000+(N-120)*1050)'", '-fps_mode', 'passthrough', '-enc_time_base:v', '1/60000', '-video_track_timescale', '60000', '-bf', '0']);
  expect('(the fixtures: a steady 30 on a millisecond clock and copied onto 1/16384 s; 29.97 on 1/90000 s and on milliseconds; 1,000 then 1,050 ticks of 1/60000 s)', timeBase(ms30) === '1/1000' && tally(ms30) === '33x79 34x40' && timeBase(ms30k) === '1/16384' && tally(ms30k) === '540x32 541x47 557x32 558x8' && tally(ntsc90k) === '3003x119' && timeBase(ntscMs) === '1/1000' && tally(ntscMs) === '33x75 34x44' && timeBase(r6057) === '1/60000' && tally(r6057) === '1000x120 1050x119', [ms30, ms30k, ntsc90k, ntscMs, r6057].map((f) => `${timeBase(f)} ${tally(f)}`).join('; '));
  for (const [f, what] of [[ms30, 'a steady 30 fps on a millisecond clock'], [ms30k, 'the same copied onto a 1/16384 s clock'], [ntsc90k, 'a steady 29.97 fps on a 1/90000 s clock'], [ntscMs, 'a steady 29.97 fps on a millisecond clock']]) {
    r = run(['check', fbm, '--media', f, '--route', 'api']);
    expect(`facebook --route api: ${what} is a fixed rate, no FAIL`, r.code === 0 && !/variable rate/.test(r.out) && /540x960 \(9:16\), (30|29\.97) fps, 0:04/.test(r.out), r.out);
  }
  r = run(['check', fbm, '--media', r6057, '--route', 'api']);
  expect("facebook --route api: 60 fps then 57.14 (1,000 then 1,050 ticks of 1/60000 s) isn't a fixed rate, the only FAIL", r.code === 1 && /FAIL\s+fb-60-57\.mp4\s+58\.5\d fps on average, up to 60 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\), a variable rate \(its frames 16\.7 ms to 17\.5 ms apart, 16\.7 ms most often\): Facebook's Reels publishing API takes a fixed frame rate/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  // (that grid is the regular picture's fit, the one that keeps the farthest frame nearest, by a search no tie can turn
  // the wrong way: a steady 23.976 fps, 108 frames on a millisecond clock copied onto QuickTime's 1/600 s, fits one
  // within 1.12 ms, under its 1.33, where a bisection over the slopes of the frames' convex hull, an edge slope its two
  // chains share, read 2.5 ms and failed it as a variable rate)
  const ntscMs45 = clip('fb-2398-ms.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=540x960:r=24000/1001:d=4.5', ...tone(4.5), ...h264, '-bf', '0', ...aac, '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const ntscQt = clip('fb-2398-600.mp4', ['-i', path.join(root, ntscMs45), '-c', 'copy', '-video_track_timescale', '600', '-movflags', '+faststart']);
  expect('(the fixture: 108 frames of a steady 23.976 fps on a millisecond clock copied onto 1/600 s, 24 to 26 ticks apart)', timeBase(ntscQt) === '1/600' && tally(ntscMs45) === '41x31 42x76' && tally(ntscQt) === '24x14 25x76 26x17', `${timeBase(ntscQt)} ${tally(ntscMs45)}; ${tally(ntscQt)}`);
  r = run(['check', fbm, '--media', ntscQt, '--route', 'api']);
  expect('facebook --route api: a steady 23.976 fps on a millisecond clock copied onto 1/600 s is a fixed rate, no FAIL', r.code === 0 && !/variable rate/.test(r.out) && /540x960 \(9:16\), 23\.98 fps, 0:05/.test(r.out), r.out);
  // the picture's end keeps the grid too (codex's tenth review: 120 frames at 30 fps on 1/15360 s, the last sample
  // stretched from 512 ticks to 15,872, passed at 24 fps over 5 s, while the same hold one frame earlier failed)
  const fb120 = clip('fb120.mp4', [...picture('540x960', 30, 4), ...tone(5), ...h264, '-bf', '0', '-video_track_timescale', '15360', '-c:a', 'aac', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart']);
  const resample = (name: string, setts: string) => clip(name, ['-i', path.join(root, fb120), '-c', 'copy', '-bsf:v', `setts=${setts}`, '-movflags', '+faststart']);
  const fbHold = resample('fb-hold.mp4', "duration='if(eq(N\\,119)\\,15872\\,DURATION)'");
  const fbHold118 = resample('fb-hold118.mp4', "duration='if(eq(N\\,118)\\,15872\\,DURATION)':pts='if(eq(N\\,119)\\,PTS+15360\\,PTS)':dts='if(eq(N\\,119)\\,DTS+15360\\,DTS)'");
  const fbShortEnd = resample('fb-short-end.mp4', "duration='if(eq(N\\,119)\\,128\\,DURATION)'");
  const lastTwo = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim()).filter(Boolean).slice(-2).join(' ');
  expect('(the fixtures: 120 frames 512 ticks of 1/15360 s apart, the last lasting 512, 15,872 or 128 ticks; the hold one frame earlier)', [fb120, fbHold, fbHold118, fbShortEnd].every((f) => timeBase(f) === '1/15360' && counted(f) === '120') && lastTwo(fb120) === '60416,512 60928,512' && lastTwo(fbHold) === '60416,512 60928,15872' && lastTwo(fbHold118) === '60416,15872 76288,512' && lastTwo(fbShortEnd) === '60416,512 60928,128', [fb120, fbHold, fbHold118, fbShortEnd].map((f) => `${timeBase(f)} ${counted(f)} ${lastTwo(f)}`).join('; '));
  const holdApi = run(['check', fbm, '--media', fbHold, '--route', 'api']);
  expect("facebook --route api: a last frame held 1.033 s isn't a fixed rate, the only FAIL, the hold said", holdApi.code === 1 && /FAIL\s+fb-hold\.mp4\s+24 fps on average, up to 30 fps, a variable rate \(its frames 33\.3 ms apart, its last shown 1033\.3 ms, the picture's end off its grid\): Facebook's Reels publishing API takes a fixed frame rate/.test(holdApi.out) && holdApi.out.match(/^FAIL/gm)?.length === 1, holdApi.out);
  const holdFix = /; (ffmpeg -i <in> -vf fps=30 .*? <out\.mp4>) makes a constant 30 fps copy/.exec(holdApi.out)?.[1] ?? '';
  const holdFixed = runFix(holdFix, fbHold, 'fb-hold.fixed.mp4');
  r = holdFixed ? run(['check', fbm, '--media', 'fb-hold.fixed.mp4', '--route', 'api']) : holdApi;
  expect('facebook --route api: the constant 30 fps copy that line gives passes, 5 s at 30 fps', holdFixed && r.code === 0 && /30 fps, 0:05/.test(r.out) && !/variable rate/.test(r.out), `${holdFix}\n${r.out}`);
  r = run(['check', fbm, '--media', fbHold118, '--route', 'api']);
  expect("facebook --route api: the same hold one frame earlier isn't a fixed rate either", r.code === 1 && /FAIL\s+fb-hold118\.mp4\s+24 fps on average, up to 30 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\), a variable rate \(its frames 33\.3 ms to 1033\.3 ms apart, 33\.3 ms most often\)/.test(r.out), r.out);
  for (const [f, what] of [[fb120, 'a last frame of 512 ticks'], [fbShortEnd, 'a last frame of 128 ticks, a short final sample']]) {
    r = run(['check', fbm, '--media', f, '--route', 'api']);
    expect(`facebook --route api: ${what} is a fixed rate, 30 fps, no FAIL`, r.code === 0 && !/variable rate/.test(r.out) && new RegExp(`${f.replace('.', '\\.')}\\s+540x960 \\(9:16\\), 30 fps, 0:05`).test(r.out), r.out);
  }
  // a grid is read with its frames in turn first, and a frame on the slot its neighbour has is the one frame allowed
  // (codex's tenth review: a steady 60 fps on a 1/100 s clock, steps of 10 and 20 ms, every frame within 3.4 ms of its
  // slot, failed, its median step 20 ms; and 30 fps on 1/15360 s with frame 60 a tick after frame 59 failed, where 20
  // ticks after passed)
  const fb100 = fbClip('fb-60-100.mp4', picture('540x960', 60, 4), ['-video_track_timescale', '100']);
  const nextTo = (name: string, ticks: number) => fbClip(name, picture('540x960', 30, 4), ['-vf', `settb=1/15360,setpts='if(eq(N,60),59*512+${ticks},N*512)'`, '-fps_mode', 'passthrough', '-enc_time_base:v', '1/15360', '-video_track_timescale', '15360', '-bf', '0']);
  const [tick1, tick20] = [nextTo('fb-next1.mp4', 1), nextTo('fb-next20.mp4', 20)];
  expect('(the fixtures: 60 fps on a 1/100 s clock, 80 steps of 1 tick and 159 of 2; frame 60 1 and 20 ticks of 1/15360 s after frame 59)', timeBase(fb100) === '1/100' && tally(fb100) === '1x80 2x159' && tally(tick1) === '1x1 512x117 1023x1' && tally(tick20) === '20x1 512x117 1004x1', [fb100, tick1, tick20].map((f) => `${timeBase(f)} ${tally(f)}`).join('; '));
  for (const [f, what, rate] of [[fb100, 'a steady 60 fps on a 1/100 s clock', 60], [tick1, 'frame 60 a tick after frame 59', 30], [tick20, 'frame 60 20 ticks after frame 59', 30]] as const) {
    r = run(['check', fbm, '--media', f, '--route', 'api']);
    expect(`facebook --route api: ${what} is a fixed rate, no FAIL`, r.code === 0 && !/variable rate/.test(r.out) && new RegExp(`${f.replace('.', '\\.')}\\s+540x960 \\(9:16\\), ${rate} fps, 0:04`).test(r.out), r.out);
  }
  // a place's lowest rate L is met by its frames over their time less both ends' rounding, and nothing more (codex's
  // eleventh review: 72 frames at 24000/1001, 3.003 s, passed Facebook's API's 24 on a millisecond clock and failed it
  // once copied onto 1/90000 s, a 0.01 fps allowance deciding it; its twelfth: the L x 1000/1001 that replaced it let
  // 22.98 fps through TikTok's 23, which has no NTSC version): a regular 23.976 is named against 24, a warning on both
  // clocks, not a FAIL, with a constant 30 fps copy; a true 24 passes, 23.9 fails, and so does 22.98 against 23
  const film = clip('fb-23976.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=540x960:r=24000/1001:d=4', ...tone(3.003), '-frames:v', '72', ...h264, '-bf', '0', ...aac, '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const film90k = clip('fb-23976-90000.mp4', ['-i', path.join(root, film), '-c', 'copy', '-video_track_timescale', '90000', '-movflags', '+faststart']);
  const [true24, slow239] = [fbClip('fb-24.mp4', picture('540x960', 24, 4), ['-bf', '0', '-video_track_timescale', '90000']), fbClip('fb-239.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=540x960:r=239/10:d=4'], ['-bf', '0', '-video_track_timescale', '90000'])];
  const lastEnd = (f: string) => { const p = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').map((l) => l.trim().split(',').map(Number)).filter((x) => x.length === 2); return p.reduce((m, [t, d]) => Math.max(m, t + d), 0); };
  expect('(the fixtures: 72 frames at 24000/1001 ending at 3.003 s, on a millisecond clock and copied onto 1/90000 s; 96 frames at 24 and at 23.9 on 1/90000 s)', timeBase(film) === '1/1000' && timeBase(film90k) === '1/90000' && counted(film) === '72' && counted(film90k) === '72' && lastEnd(film) === 3003 && lastEnd(film90k) === 3003 * 90 && counted(true24) === '96' && counted(slow239) === '96' && timeBase(slow239) === '1/90000', [film, film90k, true24, slow239].map((f) => `${timeBase(f)} ${counted(f)} ${lastEnd(f)}`).join('; '));
  for (const [f, what] of [[film, '72 frames at 23.976 fps on a millisecond clock'], [film90k, 'the same copied onto 1/90000 s']]) {
    const [api, hand] = [run(['check', fbm, '--media', f, '--route', 'api']), run(['check', fbm, '--media', f])];
    const named = (level: string) => new RegExp(`^${level}\\s+${f.replace(/[.]/g, '\\.')}\\s+23\\.976 fps, 24 by name: Facebook's Reels publishing API documents 24 to 60 fps \\(.*?\\) and doesn't say whether 23\\.976 counts(; a warning on --route api [^;]*; by hand, the app and the website give no such limit)?; a constant 30 fps copy is safe: ffmpeg -i <in> -vf fps=30 -c:v libx264 `, 'm');
    expect(`facebook --route api: ${what} is named, 23.976 against its 24, a warning with a constant 30 fps copy, no FAIL; by hand a note`, api.code === 0 && named('warn').test(api.out) && !/^FAIL/m.test(api.out) && hand.code === 0 && named('note').test(hand.out) && /a warning on --route api/.test(hand.out), `${api.out}\n${hand.out}`);
  }
  r = run(['check', fbm, '--media', true24, '--route', 'api']);
  expect('facebook --route api: a true 24 fps meets its 24, no line on its rate', r.code === 0 && !/fps:|by name/.test(r.out), r.out);
  r = run(['check', fbm, '--media', slow239, '--route', 'api']);
  expect("facebook --route api: 23.9 fps is under its 24, the only FAIL", r.code === 1 && /FAIL\s+fb-239\.mp4\s+23\.90 fps: Facebook's Reels publishing API takes 24 to 60 fps/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1 && !/by name/.test(r.out), r.out);
  // (and 92 frames at 1149/50, 22.98 fps over 4.003481 s on the 1/18384 s clock ffmpeg gives it, fail TikTok's 23:
  // the NTSC allowance let them through)
  const s2298 = clip('s2298.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=1149/50:d=5', '-frames:v', '92', ...h264, '-bf', '0', '-movflags', '+faststart']);
  const s2298Head = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base,duration', '-of', 'csv=p=0', path.join(root, s2298)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixture: 92 frames at 1149/50 on 1/18384 s, 4.003481 s)', counted(s2298) === '92' && s2298Head === '1/18384,4.003481', `${counted(s2298)} ${s2298Head}`);
  r = run(['check', tt, '--media', s2298, '--route', 'api']);
  expect("tiktok --route api: 22.98 fps fails its posting API's 23 (no NTSC allowance), the only FAIL", r.code === 1 && /FAIL\s+s2298\.mp4\s+22\.98 fps: TikTok's posting API takes 23 to 60 fps/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);

  // AAC's profile: X (both routes) and Facebook's Reels API take AAC-LC only (a review found a stream signalled as Main
  // in its ADTS headers passing both); ffmpeg's encoder writes LC only, so the fixture is LC with its headers set to Main
  clip('lc.aac', [...tone(4), '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-f', 'adts']);
  const adts = readFileSync(path.join(root, 'lc.aac'));
  // (each ADTS header's profile, its third byte's top two bits, set to 0: Main; then on by the frame's length)
  for (let o = 0, len = 7; o + 7 <= adts.length && len >= 7; o += len) { adts[o + 2] &= 0x3f; len = ((adts[o + 3] & 0x03) << 11) | (adts[o + 4] << 3) | (adts[o + 5] >> 5); }
  writeFileSync(path.join(root, 'main.aac'), adts);
  const aacMain = clip('aac-main.mp4', [...picture('720x1280', 30, 4), '-i', path.join(root, 'main.aac'), '-map', '0:v', '-map', '1:a', ...h264, '-c:a', 'copy', ...front]);
  const profileOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=profile', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const decodes = Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, aacMain), '-f', 'null', '-'], { stdout: 'pipe', stderr: 'pipe' }).exitCode === 0;
  expect('(the fixture: an AAC stream ffprobe reads as Main, which decodes)', profileOf(aacMain) === 'Main' && profileOf(every) === 'LC' && decodes, `${profileOf(aacMain)} ${profileOf(every)}`);
  for (const route of ['app', 'api']) {
    r = run(['check', xd, '--media', aacMain, '--route', route]);
    expect(`x --route ${route}: AAC Main fails (X takes AAC-LC only), the only FAIL`, r.code === 1 && /FAIL\s+aac-main\.mp4\s+AAC Main audio: X takes AAC-LC only/.test(r.out) && r.out.match(/^FAIL/gm)?.length === 1, r.out);
  }
  const [fbMain, fbMainHand] = [run(['check', fbm, '--media', aacMain, '--route', 'api']), run(['check', fbm, '--media', aacMain])];
  expect("facebook --route api: AAC Main fails (its Reels API takes AAC-LC), the only FAIL; by hand a note", fbMain.code === 1 && /FAIL\s+aac-main\.mp4\s+AAC Main audio: Facebook's Reels publishing API takes AAC-LC/.test(fbMain.out) && fbMain.out.match(/^FAIL/gm)?.length === 1 && fbMainHand.code === 0 && /note\s+aac-main\.mp4\s+AAC Main audio: .*a FAIL on --route api/.test(fbMainHand.out), `${fbMain.out}\n${fbMainHand.out}`);
  r = run(['check', ig, '--media', aacMain, '--route', 'api']);
  expect('instagram --route api: AAC Main is AAC, which its API names, no FAIL for its profile', !/AAC Main audio/.test(r.out), r.out);

  // a container change for Instagram's API: a copy with -c copy writes edit lists, which it refuses (a review found
  // the line's own -c copy -movflags +faststart for an H.264/AAC MKV failing the next check), so the line gives the
  // encode with none, and following it passes
  r = run(['check', ig, '--media', mkv, '--route', 'api']);
  const mkvFix = /FAIL\s+rec\.mkv\s+.*?(ffmpeg -i <in> .*? <out\.mp4>)/.exec(r.out)?.[1] ?? '';
  const mkvFixed = runFix(mkvFix, mkv, 'rec.fixed.mp4');
  const rMkv = mkvFixed ? run(['check', ig, '--media', 'rec.fixed.mp4', '--route', 'api']) : r;
  expect('instagram --route api: an H.264/AAC MKV fails on its container, and the encode the line gives makes an MP4 its API takes', r.code === 1 && /FAIL\s+rec\.mkv\s+Matroska \(MKV\) file: Instagram's publishing API takes MP4 or MOV/.test(r.out) && mkvFixed && !layout('rec.fixed.mp4').elst && rMkv.code === 0, `${mkvFix}\n${r.out}\n${rMkv.out}`);
  r = run(['check', ig, '--media', mkv]);
  expect('instagram by hand: the same MKV is a note, its fix the copy without encoding again (the app takes edit lists)', r.code === 0 && /note\s+rec\.mkv\s+Matroska \(MKV\) file: .*ffmpeg -i <in> -c copy -movflags \+faststart <out\.mp4>/.test(r.out), r.out);

  // a file over 1920 px wide for Instagram or Threads: the fix keeps its shape (shorts.ts burn refuses another)
  const sameShape = (size: string, w: number, h: number) => { const [a, b] = size.split('x').map(Number); return a <= 1920 && a % 2 === 0 && b % 2 === 0 && Math.abs(a / b - w / h) <= 0.01 * (w / h); };
  // (through Instagram's API, burn's copy for it, with no edit lists: --no-edit-lists, <name>.<version>.api.mp4)
  const fixSize = (out: string) => /--size (\d+x\d+)(?: --no-edit-lists --out <name>\.<version>\.api\.mp4| --out <copy\.mp4>) makes a copy of the same shape/.exec(out)?.[1] ?? '';
  for (const [size, want] of [['2560x1440', '1920x1080'], ['2400x1002', '1920x802'], ['2160x3840', '1080x1920']]) {
    const [w, h] = size.split('x').map(Number);
    const f = clip(`big-${size}.mp4`, [...picture(size, 30, 1), ...tone(1), ...h264, ...aac, ...front]);
    // (Instagram's 1920 is its publishing API's: a FAIL on --route api; Threads' holds by hand too)
    for (const dir of [ig, th]) {
      r = run(['check', dir, '--media', f, ...(dir === ig ? ['--route', 'api'] : [])]);
      expect(`${dir.split('/')[3]}${dir === ig ? ' --route api' : ''}: ${size} fails on width, and the fix is --size ${want}, the same shape`, r.code === 1 && new RegExp(`FAIL\\s+big-${size}\\.mp4\\s+${w} px wide`).test(r.out) && fixSize(r.out) === want && sameShape(fixSize(r.out), w, h), r.out);
    }
    // (a review found a 2160x3840 H.264 Reel failing --route app on the API's width alone)
    r = run(['check', ig, '--media', f, '--route', 'app']);
    expect(`instagram by hand: ${size} is a note on width naming --route api, the same fix, exit 0`, r.code === 0 && new RegExp(`note\\s+big-${size}\\.mp4\\s+${w} px wide: Instagram's publishing API takes 1920 at most .*a FAIL on --route api`).test(r.out) && fixSize(r.out) === want, r.out);
  }

  // the shapes Instagram's and Threads' publishing APIs take: "between 0.01:1 and 10:1" (a review found a 1920x128
  // file, 15:1, passing both): a FAIL on --route api, a note by hand; 9:16 and 16:9 pass, and so does 1:15, inside it
  const strip = clip('strip.mp4', [...picture('1920x128', 30, 4), ...tone(4), ...h264, ...aac, ...noEdits, ...front]);
  const tower = clip('tower.mp4', [...picture('128x1920', 30, 4), ...tone(4), ...h264, ...aac, ...noEdits, ...front]);
  const shapeLine = /0\.01:1 to 10:1/;
  for (const [dir, label, api] of [[ig, 'instagram', "Instagram's publishing API"], [th, 'threads', "Threads' publishing API"]] as const) {
    const [onApi, byHand] = [run(['check', dir, '--media', strip, '--route', 'api']), run(['check', dir, '--media', strip])];
    expect(`${label} --route api: 1920x128 (15:1) fails its API's 0.01:1 to 10:1, the only FAIL; by hand a note naming --route api`, onApi.code === 1 && new RegExp(`FAIL\\s+strip\\.mp4\\s+15\\.00:1: ${api} takes shapes from 0\\.01:1 to 10:1, width to height, and recommends 9:16`).test(onApi.out) && onApi.out.match(/^FAIL/gm)?.length === 1 && byHand.code === 0 && new RegExp(`note\\s+strip\\.mp4\\s+15\\.00:1: ${api} takes shapes from 0\\.01:1 to 10:1.*a FAIL on --route api`).test(byHand.out), `${onApi.out}\n${byHand.out}`);
    for (const [f, shape] of [[good, '9:16'], [wide, '16:9'], [tower, '1:15']]) {
      r = run(['check', dir, '--media', f, '--route', 'api']);
      expect(`${label} --route api: ${shape} is inside its shapes, no line on them`, !shapeLine.test(r.out) && /(ok|note)\s+\S+\.mp4\s+\d+x\d+ \(/.test(r.out), r.out);
    }
  }

  // the copy with no edit list starts 1,024 samples later, AAC's start-up delay, so it is that much longer and averages
  // its frames over that length (a review found a 4 s 23 fps master's copy at 22.88 fps, under Instagram's API's 23, and
  // a 5:00 master's at 5:00.021, which Threads' check called "5:00: over 5:00"): through those APIs check says what the
  // copy will be, the copy to make where that fails, and to check it again; a length over a limit by under a second is
  // said to the millisecond
  const m23 = clip('master23.mp4', [...picture('720x1280', 23, 4), ...tone(4), ...h264, ...aac, ...front]);
  r = run(['check', ig, '--media', m23, '--route', 'api']);
  const copyLine = r.out.split('\n').find((l) => /the copy with no edit list that a fix above makes/.test(l)) ?? '';
  const raise30 = /: (ffmpeg -i <in> -vf fps=30 .*? <out\.mp4>) makes that copy/.exec(copyLine)?.[1] ?? '';
  expect("instagram --route api: a 4 s 23 fps master fails on edit lists only, and check says its copy with none will be 4.021 s at 22.88 fps, under 23, and names a constant 30 fps copy with none, then a check again", r.code === 1 && r.out.match(/^FAIL/gm)?.length === 1 && /FAIL\s+master23\.mp4\s+edit lists/.test(r.out) && /^warn\s+master23\.mp4\s+the copy with no edit list that a fix above makes \(burn --no-edit-lists, or the encode\) will be 0:04\.021 long and average 22\.88 fps: .*1,024 samples later, AAC's start-up delay \(21 ms at 48 kHz\).*; 22\.88 fps is under the 23 fps Instagram's publishing API takes .*constant 30 fps/.test(copyLine) && /-use_editlist 0/.test(raise30) && /check the copy again/.test(copyLine), r.out);
  const raised = runFix(raise30, m23, 'master23.api.mp4');
  r = raised ? run(['check', ig, '--media', 'master23.api.mp4', '--route', 'api']) : r;
  expect('instagram --route api: the constant 30 fps copy that line names passes, no edit list in it', raised && !layout('master23.api.mp4').elst && r.code === 0, `${raise30}\n${r.out}`);
  // (5:00 of a small 24 fps picture: the copy's frames average 24 still)
  const m300 = clip('master300.mp4', [...picture('180x320', 24, 300), ...tone(300), ...h264, ...aac, ...front]);
  r = run(['check', th, '--media', m300, '--route', 'api']);
  const longLine = r.out.split('\n').find((l) => /the copy with no edit list that a fix above makes/.test(l)) ?? '';
  const cutCmd = /: (ffmpeg -t [\d.]+ -i <in> .*? <out\.mp4>) makes that copy/.exec(longLine)?.[1] ?? '';
  expect("threads --route api: a 5:00 master fails on edit lists only, and check says its copy will be 5:00.021, over 5:00 by 21 ms, and to cut a frame first, then a check again", r.code === 1 && r.out.match(/^FAIL/gm)?.length === 1 && /FAIL\s+master300\.mp4\s+edit lists/.test(r.out) && /^warn\s+master300\.mp4\s+.*will be 5:00\.021 long and average 24 fps: .*; 5:00\.021 is over the 5:00 Threads' publishing API takes by 21 ms .*, so cut at least that much first, a whole frame at least \(its first 7,199 frames, 299\.958 s\)/.test(longLine) && cutCmd.startsWith('ffmpeg -t 299.958 -i <in> -af aresample=async=1:first_pts=0 ') && /check the copy again/.test(longLine), r.out);
  // (the encode the edit-list line gives, as it is, runs 5:00.021 and fails, said to the millisecond; cut as the line
  // says, it passes)
  const plainFix = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  const [plain, cut] = [runFix(plainFix, m300, 'master300.api.mp4'), runFix(cutCmd, m300, 'master300.cut.mp4')];
  const [rPlain, rCut] = [plain ? run(['check', th, '--media', 'master300.api.mp4', '--route', 'api']) : r, cut ? run(['check', th, '--media', 'master300.cut.mp4', '--route', 'api']) : r];
  expect("threads --route api: the plain copy fails at 5:00.021 (not \"5:00: over 5:00\"), the copy cut as that line says passes", plain && cut && rPlain.code === 1 && /FAIL\s+master300\.api\.mp4\s+5:00\.021: over 5:00, the longest Threads video/.test(rPlain.out) && rCut.code === 0 && !layout('master300.cut.mp4').elst, `${rPlain.out}\n${rCut.out}`);
  // the copy's rate is its picture's, and its length each route's (codex's tenth review: 4 s of 30 fps picture with 6 s
  // of sound was said to average 19.93 fps, its frames over the sound's length, and a constant 30 fps copy offered, where
  // burn's copy and the encode's both average 29.84: burn's 4.021 s long, its picture's, the encode's 6.021, its sound's)
  const pic4 = clip('pic4-sound6.mp4', [...picture('360x640', 30, 4), ...tone(6), ...h264, ...aac, '-movflags', '+faststart']);
  r = run(['check', ig, '--media', pic4, '--route', 'api']);
  const routeLine = r.out.split('\n').find((l) => /the copy with no edit list that a fix above makes/.test(l)) ?? '';
  expect("instagram --route api: 4 s of 30 fps picture and 6 s of sound: its copy will average 29.84 fps, 4.021 s long from burn and 6.021 s from the encode, no constant-rate copy offered", r.code === 1 && r.out.match(/^FAIL/gm)?.length === 1 && /^note\s+pic4-sound6\.mp4\s+the copy with no edit list that a fix above makes will be 0:04\.021 long from burn --no-edit-lists \(its picture's length\) and 0:06\.021 from the encode \(its sound's, longer\), and average 29\.84 fps: ffmpeg starts it 1,024 samples later/.test(routeLine) && !/fps=30|under the 23|19\.93/.test(r.out), r.out);
  // (the encode the edit-list line gives writes what that says: 6.021 s, its frames averaging 29.84 fps)
  const pic4Fix = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  const pic4Made = runFix(pic4Fix, pic4, 'pic4-sound6.api.mp4');
  r = pic4Made ? run(['check', ig, '--media', 'pic4-sound6.api.mp4', '--route', 'api']) : r;
  expect("instagram --route api: the encode's copy is 6.021 s long, averages 29.84 fps and passes", pic4Made && r.code === 0 && /(ok|note)\s+pic4-sound6\.api\.mp4\s+360x640 \(9:16\), 29\.84 fps(?: on average, up to 30 fps \(frames [\d,]+ to [\d,]+, [\d.]+ to [\d.]+ s\))?, 0:06 \(6\.02 s\)/.test(r.out) && !layout('pic4-sound6.api.mp4').elst, `${pic4Fix}\n${r.out}`);
  // each copy's delay is 1,024 samples of its own sound (codex's eleventh review: 93 frames in 4 s with 16 kHz sound
  // were said to make a copy of 4.064 s at 22.88 fps by either route; burn writes its sound at 48 kHz, 4.021 s at 23.13
  // fps, which passes, while the encode keeps 16 kHz and fails): what each makes, and the warning for the encode's alone
  const k16 = clip('aac16k.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=93/4:d=4', '-f', 'lavfi', '-i', 'sine=f=440:r=16000:d=4', ...h264, '-c:a', 'aac', '-ac', '2', '-ar', '16000', '-b:a', '64k', ...front]);
  expect('(the fixture: 93 frames, its sound AAC at 16 kHz)', counted(k16) === '93' && audioOf(k16).startsWith('16000,2,'), `${counted(k16)} ${audioOf(k16)}`);
  r = run(['check', ig, '--media', k16, '--route', 'api']);
  const k16Line = r.out.split('\n').find((l) => /the copy with no edit list that a fix above makes/.test(l)) ?? '';
  const k16Raise = /: (ffmpeg -i <in> -vf fps=30 .*? <out\.mp4>) makes that copy/.exec(k16Line)?.[1] ?? '';
  expect("instagram --route api: 93 frames in 4 s with 16 kHz sound: burn's copy 4.021 s at 23.13 fps, the encode's 4.064 s at 22.88, each delay at its own rate, the encode's alone under 23, burn's or a constant 30 fps encode named", r.code === 1 && r.out.match(/^FAIL/gm)?.length === 1 && /FAIL\s+aac16k\.mp4\s+edit lists/.test(r.out) && /^warn\s+aac16k\.mp4\s+the copy with no edit list that a fix above makes will be 0:04\.021 long from burn --no-edit-lists \(its picture's length\) and 0:04\.064 from the encode \(its picture's\), and average 23\.13 fps from burn and 22\.88 fps from the encode: ffmpeg starts it 1,024 samples later, AAC's start-up delay \(21 ms at 48 kHz in burn's copy, which writes its sound at that rate, 64 ms at 16 kHz in the encode's, which keeps the file's\)/.test(k16Line) && /; the encode's 22\.88 fps is under the 23 fps Instagram's publishing API takes .*, burn's 23\.13 fps isn't: make it with burn --no-edit-lists, or by the encode at a constant 30 fps/.test(k16Line) && !/burn's 23\.13 fps is under/.test(k16Line) && /-use_editlist 0/.test(k16Raise), r.out);
  // (the encode the edit-list line gives, as it is, writes what that says: 22.88 fps, under 23)
  const k16Fix = /for any file: (ffmpeg -i <in> .*? <out\.mp4>) encodes it again with no edit list/.exec(r.out)?.[1] ?? '';
  const k16Made = runFix(k16Fix, k16, 'aac16k.api.mp4');
  r = k16Made ? run(['check', ig, '--media', 'aac16k.api.mp4', '--route', 'api']) : r;
  expect("instagram --route api: the encode's copy keeps 16 kHz and averages 22.88 fps, under 23, a FAIL", k16Made && audioOf('aac16k.api.mp4').startsWith('16000,') && r.code === 1 && /FAIL\s+aac16k\.api\.mp4\s+22\.88 fps.*: Instagram's publishing API takes 23 to 60 fps/.test(r.out) && !layout('aac16k.api.mp4').elst, `${k16Fix}\n${audioOf('aac16k.api.mp4')}\n${r.out}`);

  // a download cut short (codex's twelfth review: a second of 60 fps, no B-frames, on a millisecond clock, its index at
  // the front, cut just before the bytes of packet 48, still says 1.000 s and 60 frames; X's API passed it at 1.000 s
  // and 48 fps on average; and cut before packet 59, its last frame missing): a FAIL on every place and route, its
  // length and rates what its packets reach; the whole file passes X's API
  const whole60 = clip('whole60.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=60:d=1', ...h264, '-bf', '0', '-video_track_timescale', '1000', '-movflags', '+faststart']);
  const pos60 = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pos', '-of', 'csv=p=0', path.join(root, whole60)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map(Number);
  const bytes60 = readFileSync(path.join(root, whole60));
  const [cut48, cut59] = [48, 59].map((k) => { const name = `cut${k}.mp4`; writeFileSync(path.join(root, name), bytes60.subarray(0, pos60[k])); return name; });
  const saysOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration,nb_frames', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixtures: 60 frames, cut before packet 48 and before packet 59, each still saying 1 s and 60 frames, holding 48 and 59)', pos60.length === 60 && [whole60, cut48, cut59].every((f) => saysOf(f) === '1.000000,60') && counted(cut48) === '48' && counted(cut59) === '59', `${pos60.length} ${[whole60, cut48, cut59].map((f) => `${saysOf(f)} ${counted(f)}`).join('; ')}`);
  const places = ['youtube-shorts', 'instagram', 'tiktok', 'x', 'facebook', 'linkedin', 'threads', 'bluesky'].map((p) => post(`videos/v/posts/${p}/cut`, p === 'youtube-shorts' ? { 'title.txt': 'A title' } : { 'text.txt': 'ok' }));
  for (const [f, line] of [[cut48, /its stream says 1\.000 s \(60 frames at 60 fps\) and its packets hold 0\.800 s \(48 frames\): the file is short of what it says, its last frames missing \(a download cut short\?\): its length and frame rate here are what its packets hold; get the whole file again/], [cut59, /its stream says 1\.000 s \(60 frames at 60 fps\) and its packets hold 0\.98\d s \(59 frames\): the file is short of what it says, its last frame missing \(a download cut short\?\)/]] as const) {
    const missed: string[] = [];
    for (const dir of places) for (const route of ['app', 'api']) {
      const out = run(['check', dir, '--media', f, '--route', route]);
      if (!(out.code === 1 && new RegExp(`^FAIL\\s+${f.replace('.', '\\.')}\\s+${line.source}`, 'm').test(out.out))) missed.push(`${dir} --route ${route}:\n${out.out}`);
    }
    expect(`every place, both routes: ${f === cut48 ? 'a second of 60 fps cut before packet 48' : 'the same cut before packet 59, its last frame missing'} fails, the stream's 1 s against what its packets hold`, missed.length === 0, missed.join('\n'));
  }
  const [rCut48, rWhole60] = [run(['check', xd, '--media', cut48, '--route', 'api']), run(['check', xd, '--media', whole60, '--route', 'api'])];
  expect("x --route api: the cut file's length and rate are what its packets reach (0.80 s at 60 fps, not 1 s at 48), the only FAIL; the whole file passes", /cut48\.mp4\s+360x640 \(9:16\), 60 fps, 0:01 \(0\.80 s\)/.test(rCut48.out) && !/48 fps/.test(rCut48.out) && rCut48.out.match(/^FAIL/gm)?.length === 1 && rWhole60.code === 0 && /whole60\.mp4\s+360x640 \(9:16\), 60 fps, 0:01 \(1\.00 s\)/.test(rWhole60.out) && !/short of what it says/.test(rWhole60.out), `${rCut48.out}\n${rWhole60.out}`);
  // one rule for a download cut short, shorts.ts's cut, burn and check's too (shortOfStream): the stream's duration half
  // a frame or more past what its packets reach, in ticks of its clock, a frame the median gap between frames. The two
  // copies run side by side on the same packets cut short counted slots at different rates and disagreed: a steady 61
  // fps on a 1/90 s clock, its 31st and last frame cut away (0.500 s said, 0.489 held), passed here and was refused
  // there; 120 fps jittered by up to 3 ms on a millisecond clock, its last frame cut away, failed here and passed there.
  // And the rule against both: a steady 30 fps on a 1/75 s clock, its last frame of 2 ticks cut away, says 1 tick past
  // its last frame's whole slot (2.5 ticks rounded half up), 0.4 of a frame: no frame missing, where both failed it
  const atClock = (name: string, hz: number, rate: string, pts: number[]) => clip(name, ['-f', 'lavfi', '-i', `testsrc2=s=64x64:r=${rate}:d=10`, '-vf', `settb=1/${hz},setpts='${pts.reduceRight((acc, v, i) => `if(eq(N,${i}),${v},${acc})`, String(pts[pts.length - 1]))}'`, '-frames:v', String(pts.length), '-fps_mode', 'passthrough', '-enc_time_base:v', `1/${hz}`, '-video_track_timescale', String(hz), ...h264, '-bf', '0', '-movflags', '+faststart']);
  const packetsOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,duration,pos', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().split('\n').filter((l) => l.trim()).map((l) => l.trim().split(',').map(Number));
  const cutLast = (whole: string) => { const p = packetsOf(whole), name = whole.replace('-whole', ''); writeFileSync(path.join(root, name), readFileSync(path.join(root, whole)).subarray(0, p[p.length - 1]?.[2] ?? 0)); return name; };
  const jit = [0, -3, 2, -1, 3, -2, 0, 1, -3, 2, -2, 3, -1, 0, 2, -3, 1, -2, 3, 0, -1, 2, -3, 1, -2], j120 = jit.map((x, k) => Math.round(k * 1000 / 120) + x);
  const t75 = Array.from({ length: 41 }, (_, k) => Math.round(2.5 * k + 0.4));
  const c61 = cutLast(clip('c61-whole.mp4', [...picture('64x64', 61, 1), '-frames:v', '31', ...h264, '-bf', '0', '-video_track_timescale', '90', '-movflags', '+faststart']));
  const [jit120, tick75] = [cutLast(atClock('jit120-whole.mp4', 1000, '120', j120)), cutLast(atClock('t75-whole.mp4', 75, '75/2', t75))];
  const clockOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base,duration', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const lastOf = (f: string) => packetsOf(f).pop()?.slice(0, 2).join(',');
  expect('(the fixtures: 61 fps on 1/90 s, 30 of 31 frames held; 120 fps jittered on 1/1000 s, 24 of 25; 30 fps on 1/75 s, 40 of 41, the last cut away 2 ticks long; each stream still saying the whole length)',
    clockOf(c61) === '1/90,0.500000' && packetsOf(c61).length === 30 && lastOf('c61-whole.mp4') === '44,1' && clockOf(jit120) === '1/1000,0.206000' && packetsOf(jit120).map((p) => p[0]).join(' ') === j120.slice(0, 24).join(' ') && lastOf('jit120-whole.mp4') === '198,8'
    && clockOf(tick75) === '1/75,1.360000' && packetsOf(tick75).map((p) => p[0]).join(' ') === t75.slice(0, 40).join(' ') && lastOf('t75-whole.mp4') === '100,2', [c61, jit120, tick75].map((f) => `${clockOf(f)} ${packetsOf(f).length}: ${lastOf(f)} then ${lastOf(f.replace('.mp4', '-whole.mp4'))}`).join('; '));
  const [rc61, rj120, rt75] = [c61, jit120, tick75].map((f) => run(['check', xd, '--media', f]));
  expect('x: a steady 61 fps on a 1/90 s clock and 120 fps jittered on a millisecond clock, each with its last frame cut away, fail as a download cut short (the frames said and held), as shorts.ts reads them; a steady 30 fps on a 1/75 s clock whose stream says 1 tick past its last frame\'s whole slot does not',
    /FAIL\s+c61\.mp4\s+its stream says 0\.500 s \(31 frames at [\d.]+ fps\) and its packets hold 0\.489 s \(30 frames\): the file is short of what it says, its last frame missing/.test(rc61.out)
    && /FAIL\s+jit120\.mp4\s+its stream says 0\.206 s \(25 frames at [\d.]+ fps\) and its packets hold 0\.198 s \(24 frames\): the file is short of what it says, its last frame missing/.test(rj120.out)
    && !/short of what it says/.test(rt75.out) && /t75\.mp4\s+64x64/.test(rt75.out), `${rc61.out}\n${rj120.out}\n${rt75.out}`);
  // one packet left of many (a review found a download cut to its first packet, its index still saying 600 frames and
  // 20 s, passing: the rule read two frames at least): short where its index states more frames than the one it holds
  const w30 = clip('w30.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=2', ...h264, '-bf', '0', '-movflags', '+faststart']);
  writeFileSync(path.join(root, 'one30.mp4'), readFileSync(path.join(root, w30)).subarray(0, packetsOf(w30)[1]?.[2] ?? 0));
  expect('(the fixture: 60 frames at 30 fps on 1/15360 s, cut before packet 1, still saying 2 s and 60 frames, holding one packet of 512 ticks)', saysOf('one30.mp4') === '2.000000,60' && packetsOf('one30.mp4').map((p) => p.slice(0, 2).join(',')).join(' ') === '0,512', `${saysOf('one30.mp4')} ${packetsOf('one30.mp4').map((p) => p.join(',')).join(' ')}`);
  r = run(['check', xd, '--media', 'one30.mp4']);
  expect("x: one packet left of 60 fails as a download cut short, the stream's 2 s and 60 frames against the 0.033 s and 1 frame it holds", r.code === 1 && /FAIL\s+one30\.mp4\s+its stream says 2\.000 s \(60 frames at 30 fps\) and its packets hold 0\.033 s \(1 frame\): the file is short of what it says, its last frames missing \(a download cut short\?\)/.test(r.out), r.out);
  // (the rule as both scripts keep it, read from this file: one frame is short only where its container states more
  // and its packet gives a duration; a genuine one-frame video, stating one frame or none, never is)
  const shortRule = /\nfunction shortOfStream\([\s\S]*?\n\}\n/.exec(socialText)?.[0] ?? '';
  let shortOf: ((...a: unknown[]) => { held: number; missing: number } | null) | undefined;
  try { shortOf = new Function(`${new Bun.Transpiler({ loader: 'ts' }).transformSync(shortRule)}\nreturn shortOfStream;`)(); } catch {}
  const oneFrame = shortOf ? [
    shortOf([0], 33, 33, undefined, 20000, 600), // the review's: 600 frames and 20 s said, one 33 ms packet left
    shortOf([0], 512, 512, undefined, 307200, 600), // the same on 1/15360 s
    shortOf([0], 512, 512, undefined, 307200, 1), // one frame stated
    shortOf([0], 512, 512, undefined, 307200, 0), // none stated
    shortOf([0], 512, 0, undefined, 307200, 600), // its packet gives no duration
    shortOf([], 0, 0, undefined, 307200, 600), // no frame
  ] : [];
  expect("shortOfStream: one frame held of 600 stated over 20 s is short, 599 missing, the frames stated less the one held, on a millisecond clock as on 1/15360 s (by its packet's pace, 605 on the first); a genuine one-frame video, stating one frame or none, isn't, nor one whose packet gives no duration, nor a stream of none", oneFrame[0]?.held === 1 && oneFrame[0]?.missing === 599 && oneFrame[1]?.held === 1 && oneFrame[1]?.missing === 599 && oneFrame.length === 6 && oneFrame.slice(2).every((c) => c === null), `${JSON.stringify(oneFrame)}\n${shortRule.slice(0, 200)}`);
  // a video in a still picture's codec is read as any other (a review found Motion JPEG in a MOV left unread: its
  // header's 24 fps hid a 120 fps burst, and a copy of it cut short passed)
  const mjBurst = clip('mjburst.mov', [...picture('64x64', 120, 0.5), ...picture('64x64', 12, 4), '-filter_complex', '[0:v]settb=1/1440,setpts=PTS-STARTPTS[a];[1:v]settb=1/1440,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v]', '-map', '[v]', '-fps_mode', 'passthrough', '-c:v', 'mjpeg', '-q:v', '31', '-movflags', '+faststart']);
  writeFileSync(path.join(root, 'mjcut.mov'), readFileSync(path.join(root, mjBurst)).subarray(0, packetsOf(mjBurst)[100]?.[2] ?? 0));
  const mjHeader = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=codec_name,avg_frame_rate,duration,nb_frames', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  expect('(the fixtures: Motion JPEG in a MOV, 108 frames, its header saying 24 fps over 4.5 s; the same cut before packet 100, still saying so)', mjHeader(mjBurst) === 'mjpeg,24/1,4.500000,108' && mjHeader('mjcut.mov') === 'mjpeg,24/1,4.500000,108' && packetsOf('mjcut.mov').length === 100, `${mjHeader(mjBurst)}; ${mjHeader('mjcut.mov')}; ${packetsOf('mjcut.mov').length}`);
  const [rMj, rMjCut] = [run(['check', xd, '--media', mjBurst]), run(['check', xd, '--media', 'mjcut.mov'])];
  expect("x: Motion JPEG in a MOV is read as any other video: a 120 fps burst in its 24 fps average fails the web upload's 40 fps; the copy cut before packet 100 fails as a download cut short", rMj.code === 1 && /FAIL\s+mjburst\.mov\s+24 fps on average, up to 120 fps \(frames 1 to 61, 0\.000 to 0\.500 s\): X's web upload takes at most/.test(rMj.out) && !/short of what it says|still picture/.test(rMj.out) && rMjCut.code === 1 && /FAIL\s+mjcut\.mov\s+its stream says 4\.500 s \([\d,]+ frames at [\d.]+ fps\) and its packets hold [\d.]+ s \(100 frames\): the file is short of what it says, its last frames missing/.test(rMjCut.out), `${rMj.out}\n${rMjCut.out}`);
  // the copy's command has every fix the file needs, and its delay is read from what that command writes (codex's
  // twelfth review: 92 frames at 577/25 with 96 kHz AAC: the 48 kHz line, and the encode named for its shorter delay,
  // which kept 96 kHz; -ar 48000 alone made 22.96 fps, under 23; with -vf fps=30 too, 29.84, which passes)
  const k96 = clip('aac96k.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=577/25:d=5', '-f', 'lavfi', '-i', 'sine=f=440:r=96000:d=4', '-frames:v', '92', ...h264, '-c:a', 'aac', '-ac', '2', '-ar', '96000', '-b:a', '128k', '-movflags', '+faststart']);
  expect('(the fixture: 92 frames at 577/25, its sound AAC at 96 kHz)', counted(k96) === '92' && audioOf(k96).startsWith('96000,2,') && avgRate(k96) === '577/25', `${counted(k96)} ${audioOf(k96)} ${avgRate(k96)}`);
  r = run(['check', ig, '--media', k96, '--route', 'api']);
  const k96Line = r.out.split('\n').find((l) => /the copy with no edit list that a fix above makes/.test(l)) ?? '';
  const k96Cmd = /: (ffmpeg -i <in> .*? <out\.mp4>) makes that copy/.exec(k96Line)?.[1] ?? '';
  expect("instagram --route api: 92 frames at 23.08 fps with 96 kHz sound: the copy at 48 kHz averages 22.96 from either, so one command with -ar 48000 and -vf fps=30; the edit-list line's encode carries -ar 48000 too", r.code === 1 && /FAIL\s+aac96k\.mp4\s+96 kHz audio: Instagram's publishing API takes 48 kHz at most/.test(r.out) && /^warn\s+aac96k\.mp4\s+the copy with no edit list that a fix above makes \(burn --no-edit-lists, or the encode\) will be [\d:.]+ long and average 22\.96 fps: ffmpeg starts it 1,024 samples later, AAC's start-up delay \(21 ms at 48 kHz, which both write, the encode with -ar 48000\)/.test(k96Line) && /22\.96 fps is under the 23 fps Instagram's publishing API takes .*, so make it at a constant 30 fps/.test(k96Line) && / -vf fps=30 /.test(k96Cmd) && / -ar 48000 /.test(k96Cmd) && /-use_editlist 0/.test(k96Cmd) && /FAIL\s+aac96k\.mp4\s+edit lists .*for any file: ffmpeg -i <in> -af aresample=async=1:first_pts=0 -c:v libx264 -bf 0 -pix_fmt yuv420p -c:a aac -ar 48000 -b:a 192k /.test(r.out) && !/23\.0\d fps from the encode|make it by the encode/.test(r.out), r.out);
  const k96Made = runFix(k96Cmd, k96, 'aac96k.api.mp4');
  r = k96Made ? run(['check', ig, '--media', 'aac96k.api.mp4', '--route', 'api']) : r;
  expect("instagram --route api: that command's copy is 48 kHz, no edit list, 29.84 fps, and passes", k96Made && audioOf('aac96k.api.mp4').startsWith('48000,') && !layout('aac96k.api.mp4').elst && r.code === 0 && /aac96k\.api\.mp4\s+360x640 \(9:16\), 29\.84 fps/.test(r.out), `${k96Cmd}\n${r.out}`);

  // usage
  d = post('videos/v/posts/mastodon/en', { 'text.txt': 'hi' });
  r = run(['check', d]);
  expect('a folder named after no destination exits 2, naming the ones there are', r.code === 2 && /isn't a destination this checks \(youtube-shorts, instagram/.test(r.out), r.out);
  r = run(['check', d, '--destination', 'threads']);
  expect('--destination overrides the path, and says so', r.code === 0 && /Threads, en \(--destination; the path says mastodon\)/.test(r.out), r.out);
  d = post('elsewhere/en', { 'text.txt': 'hi' });
  r = run(['check', d]);
  expect('no posts/<destination>/ in the path exits 2 and asks for --destination', r.code === 2 && /pass --destination/.test(r.out), r.out);
  r = run(['check', 'videos/v/posts/x/nope']);
  expect('a missing folder exits 2', r.code === 2 && /no such folder/.test(r.out), r.out);
  r = run(['check', ig, '--at', '3']);
  expect('a cover option on check exits 2', r.code === 2 && /--at is for cover/.test(r.out), r.out);
  r = run(['check', ig, '--media', 'nope.mp4']);
  expect('a missing --media file exits 2', r.code === 2 && /no such file/.test(r.out), r.out);
  r = run(['check', ig, '--destination', 'myspace']);
  expect('an unknown --destination exits 2', r.code === 2 && /use one of/.test(r.out), r.out);
  r = run(['check', ig, '--media', good], { FFPROBE: path.join(root, 'no-ffprobe-here') });
  expect('FFPROBE is honoured (a wrong one exits 2 and says how to install ffmpeg)', r.code === 2 && /install ffmpeg/.test(r.out), r.out);
  r = run(['--help']);
  expect('--help prints the header, and only the header', r.code === 0 && /check: bun <skill>\/scripts\/social\.ts check/.test(r.out) && /LIMITS is what to update\.\s*$/.test(r.out) && !/Helpers|^---/m.test(r.out), r.out);

  // cover
  r = run(['cover', good, '--at', '2', '--out', 'out/v/cover.jpg', '--preview', 'out/v/cover-preview.png']);
  const cov = path.join(root, 'out', 'v', 'cover.jpg'), prev = path.join(root, 'out', 'v', 'cover-preview.png');
  const cs = existsSync(cov) ? imageSize(cov) : undefined;
  expect('cover: a 1080x1920 JPEG of the frame, under 8 MB', r.code === 0 && cs?.[0] === 1080 && cs?.[1] === 1920 && statSync(cov).size < 8_000_000 && /about quality 9\d/.test(r.out) && /the frame at 2\.00 s/.test(r.out), r.out);
  const ps = existsSync(prev) ? imageSize(prev) : undefined;
  expect('cover --preview: a PNG wider than the cover and its 3:4 crop together', !!ps && ps[0] > 1080 + 1080 && ps[1] >= 1920 && /1080x1440 from y 240 to 1680/.test(r.out), r.out);
  const png = clip('frame.png', ['-f', 'lavfi', '-i', 'testsrc2=s=1080x1350', '-frames:v', '1']);
  r = run(['cover', png, '--out', 'out/v/cover-png.jpg']);
  const ws = imageSize(path.join(root, 'out', 'v', 'cover-png.jpg'));
  expect('cover: a PNG is taken as it is, with a note that 4:5 is not 9:16', r.code === 0 && ws?.[0] === 1080 && ws?.[1] === 1350 && /4:5, not 9:16/.test(r.out), r.out);
  const pngBytes = readFileSync(path.join(root, png));
  r = run(['cover', png, '--out', 'out/v/c2.jpg', '--preview', png]);
  expect('cover: a --preview naming the source is refused and the source left as it was (exit 2)', r.code === 2 && Buffer.compare(readFileSync(path.join(root, png)), pngBytes) === 0 && !existsSync(path.join(root, 'out', 'v', 'c2.jpg')), r.out);
  for (const alias of [jpg, ...(process.platform === 'win32' ? [jpg.toUpperCase()] : [])]) {
    r = run(['cover', jpg, '--out', alias]);
    expect(`cover: --out naming the source (${alias === jpg ? 'as given' : 'in capitals'}) is refused and the source left as it was (exit 2)`, r.code === 2 && Buffer.compare(readFileSync(path.join(root, jpg)), jpgBytes) === 0, r.out);
  }
  // the same file by a hard link under another name (a review found --preview through one turning a 480x720 PNG into
  // the preview sheet)
  const lpng = clip('linked.png', ['-f', 'lavfi', '-i', 'testsrc2=s=480x720', '-frames:v', '1']), lpngBytes = readFileSync(path.join(root, lpng));
  let linked = '';
  try {
    linkSync(path.join(root, lpng), path.join(root, 'preview.png'));
    linkSync(path.join(root, jpg), path.join(root, 'still-link.jpg'));
  } catch (e) { linked = (e as Error).message; }
  if (!linked) {
    r = run(['cover', lpng, '--out', 'out/v/linked.jpg', '--preview', 'preview.png']);
    expect('cover: a --preview that is a hard link of the source is refused, the source keeping its bytes (exit 2)', r.code === 2 && /names the source or the cover/.test(r.out) && Buffer.compare(readFileSync(path.join(root, lpng)), lpngBytes) === 0, r.out);
    r = run(['cover', jpg, '--out', 'still-link.jpg']);
    expect('cover: an --out that is a hard link of the source is refused, the source keeping its bytes (exit 2)', r.code === 2 && /--out names the source/.test(r.out) && Buffer.compare(readFileSync(path.join(root, jpg)), jpgBytes) === 0, r.out);
    r = run(['cover', lpng, '--out', 'out/v/linked.jpg', '--preview', 'out/v/linked-preview.png']);
    expect('cover: a --preview of its own is written as before', r.code === 0 && existsSync(path.join(root, 'out', 'v', 'linked-preview.png')), r.out);
    // an output, or a file beside it at its .part name, that is a hard link to another file (an input of another run):
    // the cover and the preview are written as files made new under names of the run's own and renamed into place,
    // never through the link into that file (a review found shorts.ts writing through one; here --out and --preview
    // did), and the file at the .part name is left as it is
    const [otherJpg, otherPng, otherPart] = [clip('other.jpg', ['-f', 'lavfi', '-i', 'color=c=green:s=32x32', '-frames:v', '1']), clip('other.png', ['-f', 'lavfi', '-i', 'color=c=green:s=32x32', '-frames:v', '1']), clip('other-part.jpg', ['-f', 'lavfi', '-i', 'color=c=green:s=48x48', '-frames:v', '1'])];
    const otherBytes = [otherJpg, otherPng, otherPart].map((f) => readFileSync(path.join(root, f)));
    linkSync(path.join(root, otherJpg), path.join(root, 'out', 'v', 'hl.jpg'));
    linkSync(path.join(root, otherPng), path.join(root, 'out', 'v', 'hl.png'));
    linkSync(path.join(root, otherPart), path.join(root, 'out', 'v', 'stale.part.jpg'));
    const hl = run(['cover', good, '--at', '1', '--out', 'out/v/hl.jpg', '--preview', 'out/v/hl.png']);
    const stale = run(['cover', good, '--at', '1', '--out', 'out/v/stale.jpg']);
    const kept = [otherJpg, otherPng, otherPart].every((f, i) => Buffer.compare(readFileSync(path.join(root, f)), otherBytes[i]) === 0);
    const made = (f: string) => existsSync(path.join(root, 'out', 'v', f)) ? imageSize(path.join(root, 'out', 'v', f)) : undefined;
    const temporaries = () => readdirSync(path.join(root, 'out', 'v')).filter((f) => /\.[0-9a-f]{8}\.part\./.test(f));
    expect("cover: an --out and a --preview that are hard links to other files, and a file at the .part name that is one, leave those files' bytes as they were; the cover (1080x1920), the preview and the second cover are new files, the .part file still there, linked, and no file of the run's own left", hl.code === 0 && stale.code === 0 && kept && made('hl.jpg')?.[0] === 1080 && (made('hl.png')?.[0] ?? 0) > 1080 && made('stale.jpg')?.[0] === 1080 && made('stale.part.jpg')?.[0] === 48 && temporaries().length === 0, `${[otherJpg, otherPng, otherPart].map((f) => `${f} ${imageSize(path.join(root, f))}`).join('; ')}\n${temporaries().join(' ')}\n${hl.out}\n${stale.out}`);
  } else console.log(`skip  hard link cases: this file system refuses hard links (${linked})`);
  // a video of non-square pixels: its cover is drawn as it shows, in square pixels (a review found 720x480 of 2:3
  // pixels, shown square, made a 720x480 cover: a square in it came out 120x80)
  const anaBox = clip('ana-box.mp4', ['-f', 'lavfi', '-i', 'color=c=black:s=720x480:r=30:d=1', '-vf', 'drawbox=x=300:y=200:w=120:h=80:color=0x00FF00:t=fill,setsar=2/3', ...h264]);
  r = run(['cover', anaBox, '--out', 'out/v/ana.jpg', '--preview', 'out/v/ana-preview.png']);
  const anaSize = existsSync(path.join(root, 'out', 'v', 'ana.jpg')) ? imageSize(path.join(root, 'out', 'v', 'ana.jpg')) : undefined;
  const square = (b?: [number, number]) => !!b && Math.abs(b[0] - 80) <= 4 && Math.abs(b[1] - 80) <= 4;
  const anaCover = existsSync(path.join(root, 'out', 'v', 'ana.jpg')) ? greenBox('out/v/ana.jpg') : undefined;
  expect('cover: 720x480 of 2:3 pixels gives a 480x480 cover, its 80x80 square still square, and says so', r.code === 0 && anaSize?.[0] === 480 && anaSize?.[1] === 480 && square(anaCover) && /480x480 JPEG/.test(r.out) && /it stores 720x480 of 2:3 pixels/.test(r.out), `box ${anaCover}\n${r.out}`);
  const anaPreview = existsSync(path.join(root, 'out', 'v', 'ana-preview.png')) ? greenBox('out/v/ana-preview.png') : undefined;
  expect('cover --preview: the same square is square in the preview, at full size', square(anaPreview), `box ${anaPreview}\n${r.out}`);
  // a file of two video streams, neither the default: the cover is the frame of the one it reports, the first (a
  // review found a red 320x320 first stream reported and a blue frame of the 480x480 second written)
  clip('two.mkv', ['-f', 'lavfi', '-i', 'color=c=red:s=320x320:r=30:d=1', '-f', 'lavfi', '-i', 'color=c=blue:s=480x480:r=30:d=1', '-map', '0:v', '-map', '1:v', ...h264, '-disposition:v:0', '0', '-disposition:v:1', '0']);
  r = run(['cover', 'two.mkv', '--at', '0.5', '--out', 'out/v/two.jpg']);
  const twoSize = existsSync(path.join(root, 'out', 'v', 'two.jpg')) ? imageSize(path.join(root, 'out', 'v', 'two.jpg')) : undefined;
  const twoPx = twoSize ? [...Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, 'out', 'v', 'two.jpg'), '-vf', 'format=rgb24,crop=2:2:160:160', '-frames:v', '1', '-f', 'rawvideo', '-'], { stdout: 'pipe' }).stdout.subarray(0, 3)] : [];
  expect('cover: of two video streams, the first one\'s frame (red, 320x320), as it reports', r.code === 0 && /320x320 JPEG/.test(r.out) && twoSize?.[0] === 320 && twoSize?.[1] === 320 && twoPx[0] > 200 && twoPx[2] < 60, `${twoSize} ${twoPx.join(',')}\n${r.out}`);
  r = run(['cover', good, '--at', '9', '--out', 'out/v/late.jpg']);
  expect('cover: --at past the end exits 2', r.code === 2 && /the video lasts 5\.00 s/.test(r.out), r.out);
  // the frame on screen at --at (a review found a seek to --at itself passing the frame shown across it by: the next
  // one taken, and none at 5.99 s of a 6 s, 30 fps video): the last one shown at or before it, and when that starts
  const marked = clip('marks.mp4', ['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=1', '-vf', "drawbox=c=lime:t=fill:enable='eq(n,14)',drawbox=c=blue:t=fill:enable='eq(n,29)'", ...h264]);
  const centre = (file: string) => [...Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, file), '-vf', 'format=rgb24,crop=2:2:31:31', '-frames:v', '1', '-f', 'rawvideo', '-'], { stdout: 'pipe' }).stdout.subarray(0, 3)];
  const onScreen = ([['0.49', 1, 'the frame at 0.49 s of marks.mp4, shown from 0.467 s'], ['0.99', 2, 'the frame at 0.99 s of marks.mp4, shown from 0.967 s'], ['0.5', 0, 'the frame at 0.50 s of marks.mp4\n']] as const).map(([at, colour, says]) => {
    const out = `out/v/marks-${at}.jpg`, res = run(['cover', marked, '--at', at, '--out', out]);
    const px = existsSync(path.join(root, out)) ? centre(out) : [];
    return { at, ok: res.code === 0 && px.length === 3 && px[colour] > 200 && px.every((x, i) => i === colour || x < 60) && res.out.replace(/\r/g, '').includes(says), got: `${px.join(',')}: ${res.out}` };
  });
  expect("cover: the frame on screen at --at, the last shown at or before it: 0.49 s takes frame 14 (green, from 0.467 s), 0.99 s the last (blue, from 0.967 s), 0.5 s frame 15 (red, at 0.5 s itself), each saying when the frame starts where that isn't --at", onScreen.every((x) => x.ok), onScreen.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // --at within the picture, counted from its first frame (a review found the file's length bounding it: 30 frames
  // shown from 2 s of a file whose sound runs 0 to 3 s took their last at --at 1.5, half a second past them)
  const picLate = clip('pic-late.mp4', ['-itsoffset', '2', '-i', path.join(root, marked), ...tone(3), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...aac]);
  const startsOf = Bun.spawnSync(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,start_time:format=duration', '-of', 'csv=p=0', path.join(root, picLate)], { stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/).join(' ');
  const [inPic, pastPic] = [run(['cover', picLate, '--at', '0.99', '--out', 'out/v/pic-late.jpg']), run(['cover', picLate, '--at', '1.5', '--out', 'out/v/pic-past.jpg'])];
  expect("cover: 30 frames shown from 2 s of a 3 s file take --at 0.99 (their last, from 0.967 s) and refuse --at 1.5, saying the picture's 1 s from its first frame (exit 2)", /^video,2\.0+ audio,0\.0+ 3\.0+$/.test(startsOf) && inPic.code === 0 && /shown from 0\.967 s/.test(inPic.out) && pastPic.code === 2 && /--at 1\.5: the video lasts 1\.00 s, its picture from its first frame \(at 2\.00 s of the 3\.00 s file\)/.test(pastPic.out) && !existsSync(path.join(root, 'out', 'v', 'pic-past.jpg')), `${startsOf}\n${inPic.out}\n${pastPic.out}`);
  // --at at the picture's end exactly, compared in ticks (a review found seven frames at 20 fps on a 1/1000 s clock,
  // 350 ticks, taking --at 0.35: 350 x 0.001 is 0.35000000000000003 as a float): the end and a tick past it refused,
  // a tick before it the last frame, on a millisecond clock and a microsecond one
  const edgeClips = ['1000', '1000000'].map((hz) => clip(`end${hz}.mp4`, ['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=20:d=1', '-frames:v', '7', ...h264, '-bf', '0', '-video_track_timescale', hz]));
  const endOf = (f: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=time_base,duration,nb_frames', '-of', 'csv=p=0', path.join(root, f)], { stdout: 'pipe' }).stdout.toString().trim();
  const atEnd = ([[edgeClips[0], '0.349', 0], [edgeClips[0], '0.35', 2], [edgeClips[0], '0.351', 2], [edgeClips[0], '0:00.35', 2], [edgeClips[1], '0.349999', 0], [edgeClips[1], '0.35', 2], [edgeClips[1], '0.350001', 2]] as const).map(([f, at, code]) => {
    const res = run(['cover', f, '--at', at, '--out', `out/v/edge-${at.replace(':', '-')}.jpg`]);
    const ok = res.code === code && (code === 0 ? res.out.includes(`the frame at ${at} s of ${f}, shown from 0.300 s`) : /: the video lasts 0\.35 s\n/.test(res.out.replace(/\r/g, '')) && !existsSync(path.join(root, 'out', 'v', `edge-${at.replace(':', '-')}.jpg`)));
    return { at: `${f} ${at}`, ok, got: res.out };
  });
  expect("cover: seven frames at 20 fps end at 0.35 s exactly, on a 1/1000 s clock and on 1/1000000 s: --at 0.35 (and 0:00.35) and a tick past it are refused (exit 2), a tick before it takes the last frame, from 0.300 s, said to the decimals given", endOf(edgeClips[0]) === '1/1000,0.350000,7' && endOf(edgeClips[1]) === '1/1000000,0.350000,7' && atEnd.every((x) => x.ok), `${endOf(edgeClips[0])}; ${endOf(edgeClips[1])}\n${atEnd.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n')}`);
  // the frame taken by its own time, never by an offset from it (a review found a seek half a millisecond before the
  // frame reaching the frame before it: frames at 0, 0.5 and 1 ms on a 1 MHz clock, white, black and gray, and --at
  // 0.0009995 took the white one), and a frame a tick after the one before, on 1/90000 s: each the one on screen
  const closeClip = clip('close.mp4', ['-f', 'lavfi', '-i', 'color=c=gray:s=64x64:r=30:d=2', '-vf', "drawbox=c=white:t=fill:enable='eq(n,0)',drawbox=c=black:t=fill:enable='eq(n,1)',settb=1/1000000,setpts='if(lt(N,3),N*500,PTS)'", '-fps_mode', 'passthrough', '-enc_time_base', '1/1000000', '-video_track_timescale', '1000000', ...h264, '-bf', '0']);
  const oneTick = clip('tick.mp4', ['-f', 'lavfi', '-i', 'color=c=gray:s=64x64:r=30:d=2', '-vf', "drawbox=c=white:t=fill:enable='eq(n,0)',drawbox=c=black:t=fill:enable='eq(n,1)',settb=1/90000,setpts='if(lt(N,2),N,PTS)'", '-fps_mode', 'passthrough', '-enc_time_base', '1/90000', '-video_track_timescale', '90000', ...h264, '-bf', '0']);
  const shade = { white: (px: number[]) => px.every((x) => x > 200), black: (px: number[]) => px.every((x) => x < 60), gray: (px: number[]) => px.every((x) => x > 90 && x < 170) };
  const closeCases = ([[closeClip, '0.0009995', 'black', 'the frame at 0.0009995 s of close.mp4, shown from 0.0005 s\n'], [closeClip, '0.0005', 'black', 'the frame at 0.0005 s of close.mp4\n'], [closeClip, '0.0004995', 'white', 'the frame at 0.0004995 s of close.mp4, shown from 0.000 s\n'], [closeClip, '0.001', 'gray', 'the frame at 0.001 s of close.mp4\n'], [oneTick, '0.0000112', 'black', 'the frame at 0.0000112 s of tick.mp4, shown from 0.0000111 s\n'], [oneTick, '0.0000111', 'white', 'the frame at 0.0000111 s of tick.mp4, shown from 0.000 s\n']] as const).map(([f, at, want, says]) => {
    const out = `out/v/${f.replace('.mp4', '')}-${at}.jpg`, res = run(['cover', f, '--at', at, '--out', out]);
    const px = existsSync(path.join(root, out)) ? centre(out) : [];
    return { at: `${f} ${at}`, ok: res.code === 0 && px.length === 3 && shade[want](px) && res.out.replace(/\r/g, '').includes(says), got: `${px.join(',')}: ${res.out}` };
  });
  expect('cover: frames 0.5 ms apart on a 1 MHz clock (white, black, gray): --at 0.0009995 takes the black one, from 0.0005 s, as 0.0005 does, 0.0004995 the white and 0.001 the gray; a frame a tick after the one before on 1/90000 s is taken from its own tick', ptsOf(closeClip).slice(0, 3).join(' ') === '0 500 1000' && ptsOf(oneTick).slice(0, 3).join(' ') === '0 1 6000' && closeCases.every((x) => x.ok), `${ptsOf(closeClip).slice(0, 3)}; ${ptsOf(oneTick).slice(0, 3)}\n${closeCases.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n')}`);
  // --at said from its exact fraction, never through a float (a review found 0.34999999999999999 said as
  // 0.34999999999999998, and 101 decimals writing the cover, then failing, a float's toFixed taking 100 at most):
  // taken and said as given, and a time past the end refused, said as given, nothing written
  const manyOnes = `0.${'1'.repeat(101)}`;
  const typedAt = ([['0.34999999999999999', 0, `the frame at 0.34999999999999999 s of ${edgeClips[0]}, shown from 0.300 s\n`], [manyOnes, 0, `the frame at ${manyOnes} s of ${edgeClips[0]}, shown from 0.100 s\n`], ['0.35000000000000001', 2, '--at 0.35000000000000001: the video lasts 0.35 s\n']] as const).map(([at, code, says], i) => {
    const out = `out/v/typed-${i}.jpg`, res = run(['cover', edgeClips[0], '--at', at, '--out', out]);
    return { at, ok: res.code === code && res.out.replace(/\r/g, '').includes(says) && existsSync(path.join(root, out)) === (code === 0), got: `${res.code}: ${res.out}` };
  });
  expect('cover: --at 0.34999999999999999 and 0. with 101 ones are taken and said as typed, the frame from 0.300 and 0.100 s; --at 0.35000000000000001 is refused, said as typed, nothing written (exit 2)', typedAt.every((x) => x.ok), typedAt.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // a transparent video's frame at --at, on black (a neighbour found it black: the seek, half a millisecond early,
  // started the video after the black it is laid on, and the first frame out was the black alone)
  const seeThrough = clip('see-through.mov', ['-f', 'lavfi', '-i', 'color=c=red@0.0:s=64x64:r=30:d=1,format=rgba', '-vf', "drawbox=c=lime@1.0:t=fill:replace=1:enable='eq(n,14)'", '-c:v', 'png']);
  const seeCases = ([['0.49', (px: number[]) => px[0] < 60 && px[1] > 200 && px[2] < 60, 'shown from 0.467 s'], ['0.5', shade.black, 'the frame at 0.50 s of see-through.mov\n']] as const).map(([at, looks, says]) => {
    const out = `out/v/see-${at}.jpg`, res = run(['cover', seeThrough, '--at', at, '--out', out]);
    const px = existsSync(path.join(root, out)) ? centre(out) : [];
    return { at, ok: res.code === 0 && px.length === 3 && looks(px) && res.out.replace(/\r/g, '').includes(says) && /on black/.test(res.out), got: `${px.join(',')}: ${res.out}` };
  });
  expect('cover: a transparent video\'s frame 14, opaque green, is the cover at --at 0.49; at 0.5 its transparent frame 15 is black', seeCases.every((x) => x.ok), seeCases.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // an open GOP's leading frames (shown before their keyframe, decoded after it, from frames before it, so a seek to
  // that keyframe can't give them; a neighbour found the keyframe taken instead), each the frame taken: each frame's
  // top left corner is a gray by its number (40 + 40 x (n mod 5)), so the frame taken is told from its neighbours
  const openGop = clip('open-gop.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=3', '-vf', "geq=lum='if(lt(X,16)*lt(Y,16),40+40*mod(N,5),lum(X,Y))':cb='if(lt(X,16)*lt(Y,16),128,cb(X,Y))':cr='if(lt(X,16)*lt(Y,16),128,cr(X,Y))'", '-c:v', 'libx264', '-preset', 'medium', '-bf', '3', '-x264-params', 'keyint=10:min-keyint=10:open_gop=1:scenecut=0', '-pix_fmt', 'yuv420p']);
  const leading: number[] = [];
  let keyAt = -1;
  for (const line of Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,flags', '-of', 'csv=p=0', path.join(root, openGop)], { stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/)) {
    const [pts, flags] = line.split(',');
    if (flags?.includes('K')) keyAt = +pts;
    else if (keyAt >= 0 && +pts < keyAt) leading.push(+pts / 512);
  }
  const leadCases = leading.map((n) => {
    const out = `out/v/lead-${n}.jpg`, res = run(['cover', openGop, '--at', (n / 30 + 0.01).toFixed(3), '--out', out]);
    const grey = existsSync(path.join(root, out)) ? Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, out), '-vf', 'format=gray,crop=2:2:7:7', '-frames:v', '1', '-f', 'rawvideo', '-'], { stdout: 'pipe' }).stdout[0] : -1;
    return { n, ok: res.code === 0 && Math.abs(grey - (40 + 40 * (n % 5) - 16) * 255 / 219) <= 12, got: `${grey}: ${res.out}` };
  });
  expect('cover: an open GOP\'s leading frames, decoded after their keyframe from frames before it, are each the frame taken', timeBase(openGop) === '1/15360' && leading.length > 0 && leadCases.every((x) => x.ok), `${timeBase(openGop)} leading ${leading.join(' ')}\n${leadCases.filter((x) => !x.ok).map((x) => `${x.n}: ${x.got}`).join('\n')}`);
  // a stream whose packets give the time they are decoded, not when they show (an AVI with B-frames: its first frame,
  // decoded at 0, shows at tick 1; a review found the cover with no --at failing, "none decoded at its time", and every
  // later frame was taken a frame early): its frames read as the decoder gives them, white 0, green 14, blue 29
  const bAvi = clip('b-frames.avi', ['-f', 'lavfi', '-i', 'color=c=red:s=64x64:r=30:d=1', '-vf', "drawbox=c=white:t=fill:enable='eq(n,0)',drawbox=c=lime:t=fill:enable='eq(n,14)',drawbox=c=blue:t=fill:enable='eq(n,29)'", '-c:v', 'mpeg4', '-q:v', '2', '-bf', '2']);
  const aviPts = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts,dts', '-of', 'csv=p=0', path.join(root, bAvi)], { stdout: 'pipe' }).stdout.toString().trim().split(/\r?\n/)[0];
  const aviCases = ([[undefined, [255, 255, 255]], ['0.02', [255, 255, 255]], ['0.49', [0, 255, 0]], ['0.5', [255, 0, 0]], ['0.99', [0, 0, 255]]] as const).map(([at, want]) => {
    const out = `out/v/avi-${at ?? 'first'}.jpg`, res = run(['cover', bAvi, ...(at ? ['--at', at] : []), '--out', out]);
    const px = existsSync(path.join(root, out)) ? centre(out) : [];
    return { at: at ?? '(none)', ok: res.code === 0 && px.length === 3 && px.every((x, i) => Math.abs(x - want[i]) < 60), got: `${px.join(',')}: ${res.out}` };
  });
  expect('cover: an AVI with B-frames, its packets without a pts (the first at dts 0): no --at and 0.02 give its first frame, 0.49 frame 14, 0.5 frame 15, 0.99 its last', aviPts === 'N/A,0' && aviCases.every((x) => x.ok), `${aviPts}\n${aviCases.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n')}`);
  // a first frame its packets time but ffmpeg doesn't decode at that time (a stream copy starting on an open GOP's
  // leading frame: timestamp 0, the first frame decoded at 256 ticks of 1/10240 s; a review found the cover with no
  // --at and at 0.01 taken by no time, a picture that starts after 0.01): refused as shorts.ts refuses it, nothing
  // written, an MP4 of it advised; a time from that first decoded frame on is taken
  const gopMarker = "geq=lum='if(lt(X,16)*lt(Y,16),24+10*mod(N,20),lum(X,Y))':cb='if(lt(X,16)*lt(Y,16),128,cb(X,Y))':cr='if(lt(X,16)*lt(Y,16),128,cr(X,Y))'";
  const gopSource = clip('gop.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=64x64:r=30:d=2', '-vf', `${gopMarker},settb=1/40,setpts='floor(N*40/30)'`, '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'medium', '-bf', '3', '-x264-params', 'keyint=10:min-keyint=10:open_gop=1:scenecut=0', '-video_track_timescale', '40', '-pix_fmt', 'yuv420p']);
  const gopCopy = clip('gop-lead.mp4', ['-ss', '0.625', '-i', path.join(root, gopSource), '-c', 'copy']);
  const copyCases = ([[undefined, 1], ['0.01', 1], ['0.03', 0]] as const).map(([at, code]) => {
    const out = `out/v/gop-lead-${at ?? 'first'}.jpg`, res = run(['cover', gopCopy, ...(at ? ['--at', at] : []), '--out', out]);
    const ok = res.code === code && existsSync(path.join(root, out)) === (code === 0) && (code === 0 || /gop-lead\.mp4: its frame at 0\.000 s \(timestamp 0 in 1\/\d+ s\) isn't a frame ffmpeg decodes at that time[\s\S]*Nothing is written: make an MP4 of it first/.test(res.out));
    return { at: at ?? '(none)', ok, got: `${res.code}: ${res.out}` };
  });
  expect('cover: a stream copy starting on an open GOP\'s leading frame (timestamp 0, not decoded there): no --at and --at 0.01 are refused as shorts.ts refuses it, nothing written (exit 1); --at 0.03 takes the frame decoded at 0.025 s', copyCases.every((x) => x.ok), copyCases.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // --at within the picture's end as pictureEnd puts it, never rounded up to a whole tick (a review found 26 frames at
  // 50 fps on 1/60 s, ending at 31.2 ticks, 0.520 s as shorts.ts says, taking --at 0.530: the end was read as 32; 30
  // frames at 30 fps on 1/40 s, ending at 1 s, are checked against shorts.ts below)
  const gridFloor = clip('grid-floor.mp4', ['-f', 'lavfi', '-i', 'color=black:s=64x64:r=50', '-frames:v', '26', '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/60,setpts='floor(N*60/50)'", '-fps_mode', 'passthrough', '-enc_time_base', '1/60', '-c:v', 'libx264', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '60']);
  const endCases = ([['0.519', 0], ['0.52', 2], ['0.53', 2]] as const).map(([at, code]) => {
    const out = `out/v/grid-floor-${at}.jpg`, res = run(['cover', gridFloor, '--at', at, '--out', out]);
    return { at, ok: res.code === code && existsSync(path.join(root, out)) === (code === 0) && (code === 0 || new RegExp(`--at ${at.replace('.', '\\.')}: the video lasts 0\\.52 s`).test(res.out)), got: `${res.code}: ${res.out}` };
  });
  expect('cover: 26 frames at 50 fps on 1/60 s, each time rounded down, end at 0.520 s: --at 0.519 takes the last,0.52 and 0.53 are refused (exit 2)', endCases.every((x) => x.ok), endCases.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // and where that end falls between ticks, compared with it exactly, as N frames at their rate (a review found 26 frames
  // at 30 fps on 1/40 s, ending at 34 2/3 ticks, 26/30 s, read to a millionth of a tick: 0.86666667, past it, was taken,
  // and 25 frames' 0.83333333, before 25/30, refused)
  const thirdsOf = (frames: number) => clip(`c40b-${frames}.mp4`, ['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30', '-frames:v', String(frames), '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/40,setpts='floor(N*40/30)'", '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '40']);
  const [t25, t26] = [thirdsOf(25), thirdsOf(26)];
  const thirds = ([[t25, '0.83333333', 0], [t25, '0.83333334', 2], [t26, '0.8666666', 0], [t26, '0.86666667', 2]] as const).map(([f, at, code]) => {
    const out = `out/v/${f.replace('.mp4', '')}-${at}.jpg`, res = run(['cover', f, '--at', at, '--out', out]);
    return { at: `${f} ${at}`, ok: res.code === code && existsSync(path.join(root, out)) === (code === 0) && (code === 0 || /the video lasts 0\.8[37] s/.test(res.out)), got: `${res.code}: ${res.out}` };
  });
  expect('cover: 25 and 26 frames at 30 fps on 1/40 s end at 25/30 and 26/30 s exactly: 0.83333333 and 0.8666666 are taken, 0.83333334 and 0.86666667 refused (exit 2)', thirds.every((x) => x.ok), thirds.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // the same at a rate no stream field, whole rate or television rate gives, its period read from its frames (a review
  // found 26 frames at 12.5 fps on 1/60 s, their stream's rates 60/1 and 312/25, ending a hair past 2.08 s, and --at
  // 2.08 taken): 26 frames at 12.5 fps on 1/60 s end at 2.08 s, at 7.5 on 1/40 s at 26/7.5, at 23.976 on 1/90000 s
  // at 26 x 1001/24000, each time rounded down; a ten-billionth of a second before each is taken, each end refused
  const rateOf = (name: string, rate: string, hz: number, per: string) => clip(name, ['-f', 'lavfi', '-i', `color=black:s=64x64:r=${rate}`, '-frames:v', '26', '-vf', `geq=lum='16+7*N':cb=128:cr=128,settb=1/${hz},setpts='floor(N*${per})'`, '-fps_mode', 'passthrough', '-enc_time_base', `1/${hz}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', String(hz)]);
  const [r125, r75, r23] = [rateOf('r12.5.mp4', '12.5', 60, '60/12.5'), rateOf('r7.5.mp4', '7.5', 40, '40/7.5'), rateOf('r23.976.mp4', '24000/1001', 90000, '90000*1001/24000')];
  const offGrid = ([[r125, '2.0799999999', 0], [r125, '2.08', 2], [r75, '3.4666666666', 0], [r75, '3.4666666667', 2], [r23, '1.0844166666', 0], [r23, '1.0844166667', 2]] as const).map(([f, at, code]) => {
    const out = `out/v/${f.replace('.mp4', '')}-${at}.jpg`, res = run(['cover', f, '--at', at, '--out', out]);
    return { at: `${f} ${at}`, ok: res.code === code && existsSync(path.join(root, out)) === (code === 0) && (code === 0 || /the video lasts \d\.\d\d s/.test(res.out)), got: `${res.code}: ${res.out}` };
  });
  expect('cover: 26 frames at 12.5 fps on 1/60 s, 7.5 on 1/40 s and 23.976 on 1/90000 s end at 2.08 s, 26/7.5 and 26 x 1001/24000 s exactly: 2.0799999999, 3.4666666666 and 1.0844166666 are taken, 2.08, 3.4666666667 and 1.0844166667 refused (exit 2)', offGrid.every((x) => x.ok), offGrid.filter((x) => !x.ok).map((x) => `${x.at}: ${x.got}`).join('\n'));
  // what is already beside an output is left as it is (a review found shorts.ts removing a finished output named
  // story.part.json, its intermediate name, when writing story.json; the cover and the preview had the same name):
  // an earlier cover and preview named x.part.jpg and p.part.png keep their bytes when x.jpg and p.png are written, a
  // source the user named named.part.jpg is read as any other, and no file of the run's own is left
  const [earlyCover, earlyPreview] = ['out/v/x.part.jpg', 'out/v/p.part.png'];
  const first = run(['cover', good, '--at', '1', '--out', earlyCover, '--preview', earlyPreview]);
  const earlyBytes = [earlyCover, earlyPreview].map((f) => existsSync(path.join(root, f)) ? readFileSync(path.join(root, f)) : Buffer.alloc(0));
  const second = run(['cover', good, '--at', '2', '--out', 'out/v/x.jpg', '--preview', 'out/v/p.png']);
  const partSrc = clip('named.part.jpg', ['-f', 'lavfi', '-i', 'testsrc2=s=320x240', '-frames:v', '1']), partSrcBytes = readFileSync(path.join(root, partSrc));
  const fromPart = run(['cover', partSrc, '--out', 'named.jpg']);
  const leftOver = [...readdirSync(root), ...readdirSync(path.join(root, 'out', 'v'))].filter((f) => /\.[0-9a-f]{8}\.part\./.test(f));
  expect("cover: an earlier cover and preview named x.part.jpg and p.part.png keep their bytes when x.jpg and p.png are written; a source named named.part.jpg gives named.jpg (320x240), its bytes as they were; no file of the run's own left", first.code === 0 && second.code === 0 && earlyBytes.every((b, i) => b.length > 0 && existsSync(path.join(root, [earlyCover, earlyPreview][i])) && Buffer.compare(readFileSync(path.join(root, [earlyCover, earlyPreview][i])), b) === 0) && existsSync(path.join(root, 'out', 'v', 'x.jpg')) && existsSync(path.join(root, 'out', 'v', 'p.png')) && fromPart.code === 0 && imageSize(path.join(root, 'named.jpg'))?.[0] === 320 && Buffer.compare(readFileSync(path.join(root, partSrc)), partSrcBytes) === 0 && leftOver.length === 0, `${leftOver.join(' ')}\n${first.out}\n${second.out}\n${fromPart.out}`);
  // a folder where --out or --preview names a file: said before any work (it reached the rename, and said the file
  // might be open)
  mkdirSync(path.join(root, 'out', 'v', 'folder.jpg'), { recursive: true });
  mkdirSync(path.join(root, 'out', 'v', 'folder.png'), { recursive: true });
  const [toFolder, previewFolder] = [run(['cover', good, '--out', 'out/v/folder.jpg']), run(['cover', good, '--out', 'out/v/beside.jpg', '--preview', 'out/v/folder.png'])];
  expect('cover: a folder at --out or at --preview is refused before anything is written (exit 2)', toFolder.code === 2 && /--out out\/v\/folder\.jpg is a folder: name a file/.test(toFolder.out) && previewFolder.code === 2 && /--preview out\/v\/folder\.png is a folder: name a file/.test(previewFolder.out) && !existsSync(path.join(root, 'out', 'v', 'beside.jpg')) && readdirSync(path.join(root, 'out', 'v')).every((f) => !/\.[0-9a-f]{8}\.part\./.test(f)), `${toFolder.out}\n${previewFolder.out}`);
  // a name of 240 letters (a review found the run's own name for the file being written built on it, 258 characters,
  // past the 255 a file system allows a name, where the name itself, 244, is within it): written, nothing left
  const longStem = 'a'.repeat(240);
  const longRun = run(['cover', good, '--out', `out/v/${longStem}.jpg`, '--preview', `out/v/${longStem}.png`]);
  expect('cover: a cover and a preview named with 240 letters (244 characters with .jpg, within the 255 a name can have) are written, nothing of the run\'s own left', longRun.code === 0 && existsSync(path.join(root, 'out', 'v', `${longStem}.jpg`)) && existsSync(path.join(root, 'out', 'v', `${longStem}.png`)) && readdirSync(path.join(root, 'out', 'v')).every((f) => !/\.[0-9a-f]{8}\.part\./.test(f)), longRun.out);
  // a preview that can't be made where it is named, refused before anything is written, the cover there as it was (a
  // review found a preview named bad?.png, and one of 256 characters, refused only at its rename, once the cover had
  // been replaced): a name of 256 characters, a file where a folder would be, and on Windows a name with ? or a colon,
  // a device's name and a folder's ending in a dot
  const win = process.platform === 'win32', keptCover = path.join(root, 'out', 'v', 'kept.jpg');
  const ownLeft = () => readdirSync(path.join(root, 'out', 'v')).filter((f) => /\.[0-9a-f]{8}\.part\./.test(f));
  const badRuns = [`${'b'.repeat(252)}.png`, 'x.jpg/p.png', ...(win ? ['bad?.png', 'ok:ads.png', 'nul.png', 'x./p.png'] : [])].map((name) => {
    writeFileSync(keptCover, 'original');
    const res = run(['cover', partSrc, '--out', 'out/v/kept.jpg', '--preview', `out/v/${name}`]);
    return { name, ok: res.code === 2 && readFileSync(keptCover, 'utf8') === 'original' && /--preview out\/v\/.*(past the 255|is a file, not a folder|Windows can't give|device's name)/.test(res.out), got: res.out };
  });
  expect(`cover: a preview named with 256 characters or under a file${win ? ', or with ? or a colon, NUL, or a folder ending in a dot' : ''} is refused before anything is written, the cover as it was, nothing of the run's own left (exit 2)`, badRuns.every((x) => x.ok) && ownLeft().length === 0, `${ownLeft().join(' ')}\n${badRuns.filter((x) => !x.ok).map((x) => `${x.name.slice(0, 20)}: ${x.got}`).join('\n')}`);
  // one destination named as a folder of the other (a review found --preview cover.jpg/preview.png refused only once
  // a folder cover.jpg was made, and left there; the reverse too): refused before any folder is made
  const crossed = [['out/v/apart/cv.jpg', 'out/v/apart/cv.jpg/p.png'], ['out/v/apart/pv.png/cv.jpg', 'out/v/apart/pv.png']].map(([out, preview]) => {
    rmSync(path.join(root, 'out', 'v', 'apart'), { recursive: true, force: true });
    const res = run(['cover', partSrc, '--out', out, '--preview', preview]);
    return { out, ok: res.code === 2 && !existsSync(path.join(root, 'out', 'v', 'apart')) && /one names a folder the other needs/.test(res.out), got: `${res.code}: ${res.out}` };
  });
  expect('cover: --out x.jpg with --preview x.jpg/p.png, and --preview p.png with --out p.png/x.jpg, are refused before any folder is made (exit 2)', crossed.every((x) => x.ok), crossed.filter((x) => !x.ok).map((x) => `${x.out}: ${x.got}`).join('\n'));
  // the same through a junction, and a run that fails on one takes away only the folders it made (a review found, on
  // Windows, a recursive mkdir's answer, \\?\C:\..., read as another path, so a failed run took away every empty
  // folder above its own and a junction): alias, a junction to work, which holds a file: --out work/cv.jpg with
  // --preview alias/cv.jpg/p.png refused, the junction and the file left; gone, a junction to a folder not there:
  // --out keep/empty/new/c.jpg with --preview gone/p.png fails, keep/empty left as it was, new taken away
  const inV = (...p: string[]) => path.join(root, 'out', 'v', ...p);
  mkdirSync(inV('work'), { recursive: true });
  writeFileSync(inV('work', 'kept.txt'), 'kept');
  mkdirSync(inV('keep', 'empty'), { recursive: true });
  symlinkSync(inV('work'), inV('alias'), 'junction');
  symlinkSync(inV('nowhere'), inV('gone'), 'junction');
  const throughLink = run(['cover', partSrc, '--out', 'out/v/work/cv.jpg', '--preview', 'out/v/alias/cv.jpg/p.png']);
  const intoGone = run(['cover', partSrc, '--out', 'out/v/keep/empty/new/c.jpg', '--preview', 'out/v/gone/p.png']);
  const linkThere = (p: string) => { try { return lstatSync(p).isSymbolicLink(); } catch { return false; } };
  expect('cover: --out work/cv.jpg with --preview alias/cv.jpg/p.png, alias a junction to work, is refused, the junction and work\'s file left; one that fails in a junction to no folder takes away the folder it made and none of those that were there (exit 2)',
    throughLink.code === 2 && /one names a folder the other needs/.test(throughLink.out) && linkThere(inV('alias')) && readFileSync(inV('alias', 'kept.txt'), 'utf8') === 'kept' && !existsSync(inV('work', 'cv.jpg'))
      && intoGone.code === 2 && existsSync(inV('keep', 'empty')) && !existsSync(inV('keep', 'empty', 'new')) && linkThere(inV('gone')),
    `${throughLink.code}: ${throughLink.out}\n${intoGone.code}: ${intoGone.out}\n${['alias', 'keep/empty', 'keep/empty/new', 'gone'].map((p) => `${p}: ${existsSync(inV(p))}`).join(', ')}`);
  // where the preview can't be put in place once both are made (a file open elsewhere: held here by PowerShell
  // without leave to rename it, so Windows only), the cover is put back: a run that fails leaves both names as they were,
  // and the folders it made for them are taken away again
  if (win) {
    const [lockedPreview, ready] = [path.join(root, 'out', 'v', 'locked.png'), path.join(root, 'out', 'v', 'locked.txt')];
    writeFileSync(keptCover, 'original');
    writeFileSync(lockedPreview, 'old preview');
    const holder = Bun.spawn(['powershell', '-NoProfile', '-Command', `$f = [System.IO.File]::Open('${lockedPreview}', 'Open', 'Read', 'Read'); Set-Content -Path '${ready}' -Value ok; Start-Sleep 60; $f.Close()`], { stdout: 'ignore', stderr: 'ignore' });
    for (let i = 0; i < 300 && !existsSync(ready); i++) await Bun.sleep(100);
    const lockedRun = run(['cover', partSrc, '--out', 'out/v/kept.jpg', '--preview', 'out/v/locked.png']);
    const madeFor = run(['cover', partSrc, '--out', 'out/v/fresh/deep/c.jpg', '--preview', 'out/v/locked.png']);
    // (and in empty folders that were there, one of them past 260 characters, where Windows' long names begin: those
    // are left)
    const longDir = inV('there', 'a'.repeat(90), 'b'.repeat(90), 'c'.repeat(90));
    mkdirSync(longDir, { recursive: true });
    const inThere = run(['cover', partSrc, '--out', path.join(longDir, 'n1', 'n2', 'c.jpg'), '--preview', 'out/v/locked.png']);
    holder.kill();
    await holder.exited;
    expect('cover: where the preview can\'t be put in place (open elsewhere, on Windows), the cover is put back as it was and the preview left as it was, nothing of the run\'s own left (exit 2)', existsSync(ready) && lockedRun.code === 2 && /can't replace out[\\/]v[\\/]locked\.png/.test(lockedRun.out) && readFileSync(keptCover, 'utf8') === 'original' && readFileSync(lockedPreview, 'utf8') === 'old preview' && ownLeft().length === 0, `${ownLeft().join(' ')}\n${lockedRun.out}`);
    expect('cover: a run that fails so, its cover in folders it made (out/v/fresh/deep), takes those folders away again (exit 2)', existsSync(ready) && madeFor.code === 2 && /can't replace out[\\/]v[\\/]locked\.png/.test(madeFor.out) && !existsSync(path.join(root, 'out', 'v', 'fresh')) && ownLeft().length === 0, `${madeFor.code}: ${madeFor.out}`);
    expect(`cover: a run that fails so in empty folders that were there (the cover at a path of ${longDir.length + 13} characters) leaves them and takes away only the two it made (exit 2)`, longDir.length > 260 && inThere.code === 2 && existsSync(longDir) && !existsSync(path.join(longDir, 'n1')), `${inThere.code}: ${inThere.out}\n${['there', 'there/' + 'a'.repeat(90)].map((p) => `${p.slice(0, 10)}: ${existsSync(inV(p))}`).join(', ')}`);
  }
  r = run(['cover', good, '--out', 'out/v/cover.png']);
  expect('cover: --out must be a JPEG', r.code === 2 && /a cover is a JPEG/.test(r.out), r.out);
  r = run(['cover', png, '--at', '1', '--out', 'out/v/x.jpg']);
  expect('cover: --at on an image exits 2', r.code === 2 && /an image is its own frame/.test(r.out), r.out);
  r = run(['cover', good, '--at', '0:99', '--out', 'out/v/x.jpg']);
  expect('cover: "0:99" is not a time', r.code === 2 && /use seconds/.test(r.out), r.out);
  // one end for shorts.ts and cover, the rule both keep (pictureEnd): 30 frames at 30 fps on a 1/40 s clock, each time
  // rounded down, were 1.000 s in shorts.ts and 0.98 s here, which refused --at 0.99 (codex's seventeenth review); the
  // last frame is a cover up to the end shorts.ts reports, and not at it
  const c40 = clip('c40.mp4', ['-f', 'lavfi', '-i', 'color=black:s=64x64:r=30', '-frames:v', '30', '-vf', "geq=lum='16+7*N':cb=128:cr=128,settb=1/40,setpts='floor(N*40/30)'",
    '-fps_mode', 'passthrough', '-enc_time_base', '1/40', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-video_track_timescale', '40']);
  const shortsSays = Bun.spawnSync(['bun', path.join(REPO, 'skills', 'shorts', 'scripts', 'shorts.ts'), 'check', c40], { cwd: root, stdout: 'pipe', stderr: 'pipe' }).stdout.toString();
  const endAt = +(/length (\d+\.\d+) s \(30 frames\)/.exec(shortsSays)?.[1] ?? NaN);
  const lastCover = run(['cover', c40, '--at', (endAt - 0.001).toFixed(3), '--out', 'out/v/c40-last.jpg']), endCover = run(['cover', c40, '--at', endAt.toFixed(3), '--out', 'out/v/c40-end.jpg']);
  expect(`cover: the last frame is a cover up to the end shorts.ts reports (${endAt} s, 30 frames at 30 fps on a 1/40 s clock), and not at it`, endAt === 1 && lastCover.code === 0 && endCover.code === 2 && /lasts 1\.00 s/.test(endCover.out), `${shortsSays}\n${lastCover.out}\n${endCover.out}`);
  // colours: an orange frame encoded as render.ts encodes (BT.709) comes out orange, not shifted by the matrix
  const orange = clip('orange.mp4', ['-f', 'lavfi', '-i', 'color=c=0xFF8020:s=1080x1920:r=30:d=1', '-vf', 'format=rgb24,scale=out_color_matrix=bt709,setparams=color_primaries=bt709:color_trc=bt709', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '10', '-pix_fmt', 'yuv420p']);
  r = run(['cover', orange, '--out', 'out/v/orange.jpg']);
  const pixel = (file: string) => [...Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', path.join(root, file), '-vf', 'format=rgb24,crop=2:2:500:900', '-frames:v', '1', '-f', 'rawvideo', '-'], { stdout: 'pipe' }).stdout.subarray(0, 3)];
  const px = pixel('out/v/orange.jpg');
  expect('cover: a BT.709 frame keeps its colours (255,128,32 within JPEG rounding)', r.code === 0 && Math.abs(px[0] - 255) <= 8 && Math.abs(px[1] - 128) <= 8 && Math.abs(px[2] - 32) <= 8, `${px.join(',')}\n${r.out}`);
  const half = clip('half.png', ['-f', 'lavfi', '-i', 'color=c=0xFF8020@0.5:s=1080x1920:d=1,format=rgba', '-frames:v', '1']);
  r = run(['cover', half, '--out', 'out/v/half.jpg']);
  const hp = pixel('out/v/half.jpg');
  expect('cover: transparent pixels go on black, and it says so', r.code === 0 && Math.abs(hp[0] - 128) <= 10 && Math.abs(hp[1] - 64) <= 10 && /on black/.test(r.out), `${hp.join(',')}\n${r.out}`);
  // a picture too busy for 8 MB at the finest quality: the quality comes down until it fits
  const busy = clip('busy.png', ['-f', 'lavfi', '-i', 'color=gray:s=2520x4480,noise=alls=100:allf=u', '-frames:v', '1']);
  r = run(['cover', busy, '--out', 'out/v/busy.jpg', '--preview', 'out/v/busy-preview.png']);
  const bj = path.join(root, 'out', 'v', 'busy.jpg');
  const bsz = existsSync(bj) ? imageSize(bj) : undefined;
  expect('cover: a busy 2520x4480 picture is lowered under 8 MB, at its own size', r.code === 0 && statSync(bj).size < 8_000_000 && bsz?.[0] === 2520 && /ffmpeg -q:v ([3-9]|[12]\d|3[01])\)/.test(r.out), r.out);
  const bp = imageSize(path.join(root, 'out', 'v', 'busy-preview.png'));
  expect('cover --preview: a cover over 1920 px is drawn at 1080x1920', /drawn at 1080x1920/.test(r.out) && !!bp && bp[1] < 2200, r.out);
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
