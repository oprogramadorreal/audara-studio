#!/usr/bin/env bun
// Offline tests of social-package's scripts/social.ts: check's counts for each destination (X's weighted count:
// Japanese double, a link 23, emoji 2; Instagram's five hashtags; LinkedIn's 3,000; Bluesky's graphemes; TikTok's
// two limits; a Short's title, description and hashtags), caption files beside a post, the media rules on small
// clips ffmpeg makes from its own test sources (a 1080x1920 30 fps H.264/AAC clip, one at 60 fps, MP3 audio,
// MPEG-4 Part 2 video, 4:4:4 colour, the index at the end, a long one, a wide one), the usage errors, and cover's
// JPEG and preview. Needs ffmpeg and ffprobe; no network, no paid call. Run: bun evals/tests/test_social.ts
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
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

  // media, checked per destination
  const ig = post('videos/v/posts/instagram/m', { 'text.txt': 'ok', 'upload.md': 'steps' });
  r = run(['check', ig, '--media', good]);
  expect('instagram: a 1080x1920 30 fps H.264/AAC clip passes', r.code === 0 && /ok\s+good\.mp4\s+1080x1920 \(9:16\), 30 fps, 0:05/.test(r.out) && /index at the front/.test(r.out), r.out);
  const xd = post('videos/v/posts/x/m', { 'text.txt': 'ok' });
  r = run(['check', xd, '--media', good]);
  expect('x: 1080x1920 fails the web upload, with the fix (shorts.ts burn --size 720x1280 --fps 30)', r.code === 1 && /1080x1920: X's web upload takes at most 1920x1200 \(1200x1900 upright\)/.test(r.out) && /--size 720x1280 --fps 30/.test(r.out), r.out);
  r = run(['check', xd, '--media', small]);
  expect('x: 720x1280 at 30 fps passes', r.code === 0 && /ok\s+small\.mp4\s+720x1280/.test(r.out), r.out);
  r = run(['check', xd, '--media', fast]);
  expect('x: 60 fps fails the web upload (40 at most)', r.code === 1 && /60 fps: X's web upload/.test(r.out), r.out);
  r = run(['check', ig, '--media', fast]);
  expect('instagram: 60 fps passes (23 to 60)', r.code === 0, r.out);
  r = run(['check', ig, '--media', mp3]);
  expect('instagram: MP3 audio fails, with the fix', r.code === 1 && /MP3 audio: not the H\.264 or HEVC video with AAC audio/.test(r.out) && /ffmpeg -i <in> -c:v libx264/.test(r.out), r.out);
  const tt = post('videos/v/posts/tiktok/m', { 'text.txt': 'ok #a #b' });
  r = run(['check', tt, '--media', mpeg4]);
  expect('tiktok: MPEG-4 Part 2 video fails', r.code === 1 && /MPEG-4 Part 2 video: not the H\.264/.test(r.out), r.out);
  r = run(['check', tt, '--media', good]);
  expect('tiktok: a 5 s clip passes, with the Creator Rewards note (under a minute)', r.code === 0 && /under a minute, so Creator Rewards/.test(r.out), r.out);
  r = run(['check', xd, '--media', chroma]);
  expect('x: 4:4:4 colour fails (X takes 4:2:0 only)', r.code === 1 && /yuv444p colour: X takes 4:2:0 only/.test(r.out), r.out);
  const ys = post('videos/v/posts/youtube-shorts/m', { 'title.txt': 'A title', 'description.txt': 'A description.' });
  r = run(['check', ys, '--media', chroma]);
  expect('youtube-shorts: 4:4:4 colour only warns (YouTube documents no such limit)', r.code === 0 && /warn\s+chroma\.mp4\s+yuv444p colour: phones play 4:2:0/.test(r.out), r.out);
  r = run(['check', ig, '--media', slow]);
  expect('instagram: the index at the end warns (faststart), exit 0', r.code === 0 && /warn\s+slow\.mp4\s+its index \(moov\) is at the end/.test(r.out) && /-movflags \+faststart/.test(r.out), r.out);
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
  r = run(['cover', good, '--at', '9', '--out', 'out/v/late.jpg']);
  expect('cover: --at past the end exits 2', r.code === 2 && /the video lasts 5\.00 s/.test(r.out), r.out);
  r = run(['cover', good, '--out', 'out/v/cover.png']);
  expect('cover: --out must be a JPEG', r.code === 2 && /a cover is a JPEG/.test(r.out), r.out);
  r = run(['cover', png, '--at', '1', '--out', 'out/v/x.jpg']);
  expect('cover: --at on an image exits 2', r.code === 2 && /an image is its own frame/.test(r.out), r.out);
  r = run(['cover', good, '--at', '0:99', '--out', 'out/v/x.jpg']);
  expect('cover: "0:99" is not a time', r.code === 2 && /use seconds/.test(r.out), r.out);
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
