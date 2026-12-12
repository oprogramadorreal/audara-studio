# Captions

Captions burned into a short: what they say, how they look, where they sit, and how they are drawn. Read
2026-12-11 (the sources are at the end).

Contents: Burned or a file · What they say · The look · Where they sit · Every script · Drawing them · Sources

## Burned or a file

Burned in by default, for every destination. Instagram, TikTok and Threads take no caption file at all, and
many watch muted (over 30% of the viewers TikTok surveyed); YouTube documents subtitle files for Shorts but not that its swipe player shows them;
X takes one only in its web composer. Burned captions are accessible captions (WCAG accepts open captions)
and look the same everywhere.

- **The SRT stays beside it** (`shorts/<name>/<version>.srt`): it is the text, the timing and the start of any
  other language.
- **Never a caption file in the same language on a burned video:** the viewer who turns captions on sees
  two. Where the platform adds its own automatic captions (YouTube, Instagram, TikTok), the upload steps say
  how to turn them off or leave them off.
- **A clean copy** (no captions) when they ask, when the place takes caption files and they want them
  selectable (X on the web, LinkedIn on a computer), or when one file carries several languages (a YouTube
  Short with subtitle and audio tracks in many languages).

## What they say

The narration word for word, as soundtrack's subtitles.ts times it with `--vertical`: two lines at most, about
18 Latin characters a line (Japanese, Chinese and Korean 10), a phrase at a time, never one word at a time
(eye-tracking studies find phrases read faster). Each caption shows while it is said, from 5/6 s to 7 s. Words
on screen that matter while nobody speaks get notes (soundtrack's references/languages.md).

## The look

- **Legible over any picture, at phone size:** white words (Netflix's guides set white) with something dark
  behind their edges. A dark outline (about 5 px at 1080 wide) keeps the most picture; a dark box behind each
  line (`captions --box`, about 16 px around it) gives the most contrast (Ofcom: a solid black background
  gives the best), for a picture that is busy or bright where they sit; `captions` says which it wrote. The
  size is what the box holds: about 64 px at 1080x1920 puts `--vertical`'s 18 characters in its 660 px.
- **The channel's typeface** when it covers the script (docs/CHANNEL.md, docs/STYLE.md), else a Noto face of
  the same weight. A house style that sets captions (a Nutlight short) follows that style.
- **The words of a scene** (a title, a label) and the captions never overlap: one of them moves.

## Where they sit

Every short-form app draws its buttons and text over the bottom and the right of the picture. On 1080x1920
the area clear on all of them at caption height is about x 120 to 780 and y 288 to 1248: Google's ad guide
leaves 288 at the top, 672 at the bottom and 192 at the right; Meta's 14%, 35% and 6%; TikTok's 240, 660 and
120 a side, with its buttons from x 780 downward from y 840. Captions sit at the bottom of that box, centred
on x 450, at most 660 px wide with their outline or box: `captions` moves its margins in by the outline's
width (or the box's), so the ink stays inside x 120 to 780 and above y 1248, and measures the drawn lines with
it. Other 9:16 sizes scale it; a square or 4:5 frame takes the same numbers as fractions (the sides and the
type of its width, 120/1080, 300/1080 and 64/1080; the bottom of its height, 672/1920), and a landscape frame
its own (type 5% of the height, 7% up, 10% in from the sides). These are the platforms' ad guides, the closest
thing they publish: `sheet --guides` draws them on frames to look, not as rules, TikTok's buttons filled.

## Every script

- **Fonts:** pass the folder of font files the captions use (`--fontsdir`); a missing glyph otherwise falls
  back silently to another face. Look at one frame of each language before encoding the rest: missing
  characters (boxes), a line too long for the box, words in the wrong order.
- **Arabic, Hebrew, Persian, Urdu:** written right to left; `captions --lang` sets what libass needs (its
  Encoding -1) so punctuation lands on the right side.
- **Hindi, Bengali and other Indic scripts:** a font that covers them (Noto Sans Devanagari, Bengali); never
  a style tag inside a word, which breaks its shaping.
- **Japanese, Chinese, Thai, Khmer, Lao, Burmese:** no spaces, so the burn can't wrap them: the SRT's own line breaks are kept, and
  `--vertical` made them short enough. A line drawn past the box is named: one with no space to break at, or
  (in a spaced script) a word wider than the box.

## Drawing them

`shorts.ts captions <srt> --lang <code> --out <ass>` writes an ASS file at the frame's own size (so a size in it
is a size on screen; an SRT styled through ffmpeg is laid out at 384x288 and comes out far larger), and
`shorts.ts burn` draws it with ffmpeg's libass. A cue that ends before or where it starts, or starts before the
one before it, is refused (exit 1, the cue named, nothing written), never dropped; so is one that ASS's
hundredths of a second leave with no time (0.001 to 0.004 s). The text is drawn as written: in an SRT only its
formatting tags (`<b>`, `<i>`, `<u>`, `<s>`, `<font>`) are tags, so `x < 3 and y > 0` stays whole (everything
between `<` and `>` was once dropped), and a backslash or a brace in it never becomes an ASS command. `burn` checks ffmpeg has it first (Homebrew's plain `ffmpeg`
hasn't since January 2026: `brew install ffmpeg-full`, and `FFMPEG` pointing at it).

The engine could draw captions itself, with the browser's text layout; it doesn't, so one path serves audara
videos and any MP4 alike, and a caption change never means rendering the picture again.

## Sources

Read 2026-12-11. YouTube Help: adding subtitle files (support.google.com/youtube/answer/2734796), automatic
captions (answer/6373554). Instagram Help: captions on reels. TikTok Help: auto captions. X Help: captions
in the web composer (help.x.com/en/using-x/upload-caption-srt-file). W3C WCAG technique G93 (open captions).
Google Ads vertical video safe zone; Meta's Reels safe zone (14/35/6%); TikTok's ad safe-zone templates. BBC
subtitle guidelines (9:16 line height, number of lines); Netflix Timed Text Style Guide (white, a sans serif, two
lines); Ofcom's guideline on providing access services (a solid black background gives the best contrast). libass and FFmpeg documentation (ASS styles,
ScaledBorderAndShadow, fontsdir, Encoding).
