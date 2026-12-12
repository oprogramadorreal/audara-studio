# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2.0,<3", "pillow>=10.1,<13"]
# ///
"""align.py transcribe, offline: uv run evals/tests/test_transcribe.py.

No model and no network: Whisper's output is a stub (the JSON align_models.py's stage_whisper writes), handed to
align.py in place of its model stage, and align_models.py runs its --transcribe path against a stand-in for
faster-whisper. What it holds transcribe to: its usage errors (no media, a file with no audio track, a language
Whisper doesn't know, no model) exit 2 before anything runs; the default folder is <media stem>-delivery/ beside the
media; words.json has the engine's lines (split at a sentence's end, not after "Dr.", and where the voice stops for
over 0.7 s), every word with start, end and p, in order, inside the audio, and passes align.py check's structure
test, with a source block saying it was transcribed, by which model, in which language; transcript.txt is one line
per line, UTF-8 without a byte-order mark, and a language written without spaces is joined without them; the report
gives the language, the words under p 0.5 with their times, sound with no word on it (and says when no silence lets
it tell), the license and a song command that song itself accepts and that reads the same media, text and folder; a
transcript.txt or words.json changed since, or another tool's
words.json, is never replaced (and Whisper doesn't run); the model stage gets --transcribe and --lang auto, and with
auto passes language None and looks at four windows, writes the detected language and its probability, and computes
no CTC emissions. A video whose sound starts 0.8 s after its first frame, and one whose sound track has a gap in its
timestamps: the first frame's place on the file's timeline is measured (none for sound alone), the model stage gets
--frame and decodes the sound where a player plays it (the tone 0.8 s in; after the gap, 2 s in and 3 s long, not
1 s in), its decode and Whisper's words in files of their own (an earlier run's, on the old clock, never read), and
words.json says so; the song command transcribe prints times the same text on the same clock (the word where
transcribe heard it, with stand-ins for Whisper and the CTC model that hear the tone), and check measures it there. A
stream copy cut mid-GOP, its first frame shown after more than eight hidden packets, gets the same clock (its sound
0.979 s after the frame); a picture, or its sound, that can't be read stops transcribe before Whisper runs, and song
and check too.
align.py song's model command and check on a voice-like signal are checked to be as they were. Needs ffmpeg and uv.
Under a minute."""
import contextlib
import hashlib
import importlib.util
import io
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import types
import unittest
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
SK = REPO / "skills" / "soundtrack" / "scripts"
sys.dont_write_bytecode = True


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


align = load("audara_align", SK / "align.py")
models = load("audara_align_models", SK / "align_models.py")


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", *args], check=True)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def run(argv: list[str]) -> tuple[int, str, str]:
    """align.py's main in this process: (exit code, stdout, stderr)."""
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = align.main(argv)
    return code, out.getvalue(), err.getvalue()


# Whisper's words for a 4 s file, as stage_whisper writes them: a sentence, an abbreviation that ends none, a
# pause of 0.9 s, an empty word, a start out of order and with no length, a word past the end
ENGLISH = [
    {"w": "Hello", "start": 0.10, "end": 0.40, "p": 0.98},
    {"w": "everyone.", "start": 0.45, "end": 0.90, "p": 0.95},
    {"w": "Dr.", "start": 1.00, "end": 1.20, "p": 0.90},
    {"w": "Smith", "start": 1.20, "end": 1.50, "p": 0.31},
    {"w": "joins", "start": 1.55, "end": 1.80, "p": 0.90},
    {"w": "us", "start": 1.80, "end": 2.00, "p": 0.90},
    {"w": "today", "start": 2.90, "end": 3.20, "p": 0.42},
    {"w": " ", "start": 3.20, "end": 3.25, "p": 0.10},
    {"w": "and", "start": 2.85, "end": 2.85, "p": 0.80},
    {"w": "tomorrow?", "start": 3.30, "end": 4.30, "p": 0.88},
]


def late_clip(path: Path) -> Path:
    """A 3 s picture whose sound (a 330 Hz tone, AAC) starts 0.8 s after its first frame, the way an edit list
    leaves it: the sound track's first sample plays at 0.779 s (its 21 ms of encoder priming before the tone)."""
    if not path.is_file():
        ffmpeg("-f", "lavfi", "-i", "color=c=black:s=64x64:d=3:r=25", "-itsoffset", "0.8", "-f", "lavfi", "-i",
               "sine=frequency=330:sample_rate=48000:duration=2", "-map", "0:v", "-map", "1:a", "-c:v", "mpeg4",
               "-c:a", "aac", str(path))
    return path


def gapped_clip(path: Path) -> Path:
    """A 3 s picture whose sound track stops and starts again (AAC): a second of silence, a jump in its timestamps from
    1 s to 2 s (a gap in the audio packets, as a recording that dropped some leaves it), then a 330 Hz tone. Both
    tracks start at 0. A player, and shorts.ts audio, play the tone from 2.02 s (2 s, then the 21 ms of encoder
    priming the second piece starts with); a decode of the samples back to back puts it at 1.05 s."""
    if not path.is_file():
        d = path.parent
        ffmpeg("-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "1", "-c:a", "aac", str(d / "gap-a.m4a"))
        ffmpeg("-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000:duration=1", "-c:a", "aac",
               str(d / "gap-b.m4a"))
        (d / "gap.txt").write_text("file 'gap-a.m4a'\nduration 2\nfile 'gap-b.m4a'\n", encoding="utf-8")
        ffmpeg("-f", "lavfi", "-i", "color=c=black:s=64x64:d=3:r=25", "-f", "concat", "-safe", "0", "-i",
               str(d / "gap.txt"), "-map", "0:v", "-map", "1:a", "-c:v", "mpeg4", "-c:a", "copy", str(path))
    return path


GAP_TONE = 2.0 + 1024 / 48000  # where a player plays the gapped clip's tone


def cut_clip(path: Path) -> Path:
    """A 4 s picture with a keyframe every 120 frames and its sound (a 330 Hz tone, AAC) 2 s in, cut 1 s in by a
    stream copy (-ss 1 -c copy): the copy keeps the frames from the keyframe before the cut, its edit list hiding the
    first 25 (more than eight packets before the first frame shown), and its sound's first sample plays 0.979 s after
    that frame (the tone 1 s after it, after AAC's 21 ms of priming)."""
    if not path.is_file():
        src = path.with_name(f"{path.stem}-src.mp4")
        ffmpeg("-f", "lavfi", "-i", "color=c=black:s=64x64:d=4:r=25", "-itsoffset", "2", "-f", "lavfi", "-i",
               "sine=frequency=330:sample_rate=48000:duration=2", "-map", "0:v", "-map", "1:a", "-c:v", "mpeg4",
               "-g", "120", "-c:a", "aac", str(src))
        ffmpeg("-ss", "1", "-i", str(src), "-c", "copy", str(path))
    return path


def shown_in(path: Path, packets: int) -> int:
    """How many frames the picture's first packets show (ffprobe, as align.py reads them)."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-read_intervals", f"%+#{packets}",
                        "-show_frames", "-show_entries", "frame=best_effort_timestamp_time", "-of", "json", str(path)],
                       capture_output=True, text=True, check=True)
    return len(json.loads(r.stdout).get("frames", []))


def onset(y: np.ndarray, sr: int = 16000) -> float:
    """Where a decode's sound starts (s): its first sample over 0.05 (lavfi's sine peaks at 0.125)."""
    return float(np.argmax(np.abs(y) > 0.05)) / sr


def in_process(cmd: list[str], uv: str) -> dict:
    """align.run_worker's stand-in: align_models.py's main in this process, on the command line align.py built."""
    out, err = io.StringIO(), io.StringIO()
    saved = sys.argv
    sys.argv = ["align_models.py", *cmd[4:]]  # (after: uv run --script <worker>)
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = models.main()
    finally:
        sys.argv = saved
    if code != 0:
        raise AssertionError(f"align_models.py exited {code}: {err.getvalue()}")
    return json.loads(out.getvalue().strip().splitlines()[-1])


class OnsetWhisper:
    """faster-whisper's stand-in: one word, "tone.", where the audio it is given starts to sound."""

    def __init__(self, name, **kw):
        pass

    def transcribe(self, y, **kw):
        t = onset(y)
        w = types.SimpleNamespace(word=" tone.", start=t, end=t + 0.5, probability=0.9)
        return [types.SimpleNamespace(words=[w])], types.SimpleNamespace(language="en", language_probability=1.0)


def onset_acoustic(acoustic, cache):
    """load_acoustic's stand-in: a CTC model that hears letters (every letter alike, so the path takes the lyrics')
    wherever the audio sounds, and blank elsewhere."""
    labels = list(models.ALPHA) + ["|"]

    def fwd(x):
        n = len(x) // models.HOP
        voiced = (x[:n * models.HOP].reshape(n, models.HOP) ** 2).mean(axis=1) > 1e-3
        lp = np.full((n, len(labels)), np.log(1e-4))
        lp[~voiced, 0] = 0.0
        lp[voiced, 0] = np.log(0.01)
        lp[voiced, 1:len(models.ALPHA)] = np.log(0.03)
        return lp
    return fwd, labels, [0], [len(labels) - 1], "MIT"


@contextlib.contextmanager
def model_stand_ins():
    """align_models.py run in this process for transcribe and song, with OnsetWhisper and onset_acoustic for its
    models (and no torch: the stand-in needs none)."""
    saved = {k: sys.modules.get(k) for k in ("faster_whisper", "torch")}
    real = (align.run_worker, models.load_acoustic)
    sys.modules["faster_whisper"] = types.SimpleNamespace(WhisperModel=OnsetWhisper)
    sys.modules["torch"] = types.SimpleNamespace(set_num_threads=lambda n: None)
    align.run_worker, models.load_acoustic = in_process, onset_acoustic
    try:
        yield
    finally:
        align.run_worker, models.load_acoustic = real
        for k, v in saved.items():
            if v is None:
                sys.modules.pop(k, None)
            else:
                sys.modules[k] = v


def voice(path: Path, spans, dur: float = 4.0, sr: int = 16000) -> None:
    """A voice-like tone in bursts (each a phrase), digital silence between them, as a 16-bit WAV."""
    import wave
    t = np.arange(int(dur * sr)) / sr
    y = np.zeros(len(t))
    for a, b in spans:
        m = (t >= a) & (t < b)
        y[m] = 0.3 * np.sin(2 * np.pi * 220 * t[m]) * np.sin(np.pi * (t[m] - a) / (b - a)) ** 0.1
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sr)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())


class Stage:
    """Stands in for align_models.py: writes the given Whisper output where stage_whisper would (and, with decode,
    the 16 kHz decode as stage_audio does) and returns the result align.py reads, counting its calls."""

    def __init__(self, words, language="en", prob=0.97, duration=4.0, decode=False):
        self.words, self.language, self.prob, self.duration, self.decode = words, language, prob, duration, decode
        self.calls: list[tuple] = []
        self.frames: list[float | None] = []

    def __call__(self, media, work, cache, model, lang, frame=None):
        self.calls.append((media, work, cache, model, lang))
        self.frames.append(frame)
        if self.decode:
            ffmpeg("-i", str(media), "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "-c:a", "pcm_f32le",
                   str(Path(work) / "mix-16k.f32"))
        out = Path(work) / f"whisper-{model}-mix-{lang}-stub.json"
        out.write_text(json.dumps({"model": model, "language": self.language, "language_probability": self.prob,
                                   "detected": lang == "auto", "prompt": "", "words": self.words},
                                  ensure_ascii=False), encoding="utf-8")
        return {"source": "mix", "audio16k": str(Path(work) / "mix-16k.f32"), "duration": self.duration,
                "emissions": None, "frame_s": 0.02, "acoustic_license": None, "whisper": str(out),
                "downloads": [], "times": {"whisper": 1.5}}


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix="audara-transcribe-"))
        cls.media = cls.tmp / "media"
        cls.media.mkdir()
        ffmpeg("-f", "lavfi", "-i", "sine=frequency=330:duration=4", "-ar", "16000", str(cls.media / "talk.wav"))
        ffmpeg("-f", "lavfi", "-i", "color=c=black:s=64x64:d=4:r=25", "-f", "lavfi", "-i", "sine=duration=4",
               "-shortest", "-c:v", "mpeg4", "-c:a", "aac", str(cls.media / "talk.mp4"))
        ffmpeg("-f", "lavfi", "-i", "color=c=black:s=64x64:d=1:r=25", "-c:v", "mpeg4", str(cls.media / "silent.mp4"))

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def setUp(self):
        self.case = Path(tempfile.mkdtemp(dir=self.tmp))
        self.env = {k: os.environ.get(k) for k in ("AUDARA_CACHE", "UV_CACHE_DIR")}
        os.environ["AUDARA_CACHE"] = str(self.tmp / "cache")  # (never the user's own cache)
        os.environ.pop("UV_CACHE_DIR", None)
        self.cwd = Path.cwd()
        os.chdir(self.case)
        self.real_stage = align.run_transcriber

    def tearDown(self):
        align.run_transcriber = self.real_stage
        os.chdir(self.cwd)
        for k, v in self.env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def stage(self, *a, **k) -> Stage:
        st = Stage(*a, **k)
        align.run_transcriber = st
        return st

    def copy(self, name: str) -> Path:
        p = self.case / name
        shutil.copyfile(self.media / name, p)
        return p


class UsageTest(Base):
    """What transcribe refuses before anything runs (exit 2), the model stage never started."""

    def test_refusals(self):
        st = self.stage(ENGLISH)
        silent = self.copy("silent.mp4")
        wav = self.copy("talk.wav")
        for argv, says in (
            (["transcribe", "nowhere.mp4"], "media file not found: nowhere.mp4"),
            (["transcribe", str(silent)], "has no audio track"),
            (["transcribe", str(wav), "--lang", "xx"], "not a language Whisper knows"),
            (["transcribe", str(wav), "--lang", "english"], "not a language Whisper knows"),
            (["transcribe", str(wav), "--model", "none"], "transcribe needs a Whisper model"),
        ):
            code, out, err = run(argv)
            self.assertEqual(code, 2, argv)
            self.assertIn(says, err, argv)
        code, out, err = run(["transcribe"])
        self.assertEqual(code, 2)
        self.assertIn("media", err)
        code, out, _ = run(["transcribe", str(wav), "--lang", "xx", "--json"])
        self.assertEqual((code, json.loads(out)["exit"]), (2, 2))
        self.assertEqual(st.calls, [])
        self.assertFalse((self.case / "talk-delivery").exists(), "a refusal writes nothing")

    def test_as_a_script(self):
        """The same through uv, as an agent runs it."""
        r = subprocess.run(["uv", "run", str(SK / "align.py"), "transcribe", "--help"], capture_output=True, text=True,
                           encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("talk-delivery", r.stdout)
        r = subprocess.run(["uv", "run", str(SK / "align.py"), "transcribe", str(self.media / "silent.mp4"), "--json"],
                           capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 2, r.stderr)
        self.assertIn("no audio track", json.loads(r.stdout)["error"])

    def test_languages(self):
        self.assertEqual(align.whisper_lang("auto"), "auto")
        self.assertEqual(align.whisper_lang("AUTO"), "auto")
        self.assertEqual(align.whisper_lang("pt-BR"), "pt")
        self.assertEqual(align.whisper_lang("zh_Hans"), "zh")
        self.assertEqual(align.whisper_lang("yue"), "yue")
        self.assertEqual(len(align.WHISPER_LANGS), 100)  # (faster-whisper's tokenizer: 99, and yue since large-v3)


class WriteTest(Base):
    """words.json, transcript.txt and the report, from a stubbed Whisper."""

    def test_words_and_transcript(self):
        st = self.stage(ENGLISH)
        media = self.copy("talk.wav")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 0, err)
        d = self.case / "talk-delivery"
        # the model stage: this media, its own work folder in the cache, Whisper detecting the language
        (m, work, cache, model, lang), = st.calls
        self.assertEqual((Path(m), model, lang), (media.resolve(), "large-v3-turbo", "auto"))
        self.assertEqual(Path(work), Path(os.environ["AUDARA_CACHE"]) / "work" / sha(media)[:12])
        doc = json.loads((d / "data" / "words.json").read_text(encoding="utf-8"))
        texts = [l["text"] for l in doc["lines"]]
        self.assertEqual(texts, ["Hello everyone.", "Dr. Smith joins us", "today and tomorrow?"])
        prev = 0.0
        for li, line in enumerate(doc["lines"]):
            self.assertEqual(line["i"], li)
            self.assertEqual(line["text"], " ".join(x["w"] for x in line["words"]))
            self.assertEqual((line["start"], line["end"]), (line["words"][0]["start"], line["words"][-1]["end"]))
            for x in line["words"]:
                self.assertEqual(set(x), {"w", "start", "end", "p"})
                self.assertGreater(x["end"], x["start"])
                self.assertGreaterEqual(x["start"], prev)
                self.assertLessEqual(x["end"], 4.0)
                prev = x["start"]
        self.assertEqual(doc["lines"][2]["words"][1], {"w": "and", "start": 2.9, "end": 2.901, "p": 0.8})
        self.assertEqual(doc["lines"][2]["words"][2]["end"], 4.0)
        self.assertEqual(doc["audioSha256"], sha(media))
        src = doc["source"]
        self.assertEqual((src["tool"], src["kind"], src["transcribed"], src["model"], src["language"],
                          src["language_detected"], src["language_probability"]),
                         ("align.py transcribe", "transcript", True, "faster-whisper large-v3-turbo", "en", True, 0.97))
        self.assertIn("faster-whisper large-v3-turbo", doc["notes"])
        # what align.py check reads: the engine's format, sound
        d2, ws, fmt = align.load_words(d / "data" / "words.json")
        self.assertEqual((fmt, align.structure_issues(d2, ws, fmt, 4.0)), ("engine", []))
        raw = (d / "transcript.txt").read_bytes()
        self.assertEqual(raw, "Hello everyone.\nDr. Smith joins us\ntoday and tomorrow?\n".encode("utf-8"))
        # the report
        self.assertIn("language: en, detected (probability 0.97); if that is wrong, run again with --lang <code>", out)
        self.assertIn("license: faster-whisper and the Whisper weights are MIT", out)
        self.assertIn("check: 2 words Whisper was unsure of (p under 0.5)", out)
        self.assertRegex(out, r"0:01\.2\s+p 0\.31\s+Smith\s+\(line 1\)")
        self.assertRegex(out, r"0:02\.9\s+p 0\.42\s+today\s+\(line 2\)")
        self.assertIn("3 lines, 9 words", out)  # (the empty word dropped)
        song = [l for l in out.splitlines() if l.startswith("next: time the corrected words")]
        self.assertEqual(len(song), 1, out)
        printed = song[0][song[0].index("uv run "):]
        cmd = shlex.split(printed)
        self.assertEqual((cmd[0], cmd[1], cmd[3]), ("uv", "run", "song"))
        self.assertTrue(cmd[2].endswith("skills/soundtrack/scripts/align.py"), cmd[2])
        rest = cmd[3:]
        for flag, value in (("--lyrics", "talk-delivery/transcript.txt"), ("--lang", "en"), ("--whisper", "none"),
                            ("--out", "talk-delivery")):
            self.assertEqual(rest[rest.index(flag) + 1], value, flag)
        self.assertIn("--no-separate", rest)
        self.assertEqual(rest[1], "talk.wav")
        # that command, as song reads it: this media, these lines, this folder (song's models stubbed out)
        seen = {}

        class Stop(BaseException):  # (main reports an Exception as a bug and returns; this one comes through)
            pass

        def models_stub(args, audio, work, cache, acoustic, prompt, lang, frame=None):
            seen.update(audio=audio, lyrics=align.read_lyrics(Path(args.lyrics)), out=args.out, lang=lang,
                        acoustic=acoustic, separate=not args.no_separate, whisper=args.whisper, frame=frame)
            raise Stop

        real = align.run_models
        align.run_models = models_stub
        try:
            with self.assertRaises(Stop):
                with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                    align.main(rest)
        finally:
            align.run_models = real
        self.assertEqual(seen, {"audio": media.resolve(), "lyrics": texts, "out": "talk-delivery", "lang": "en",
                                "acoustic": "lv60k", "separate": False, "whisper": "none", "frame": None})
        # --json: one object
        code, out, err = run(["transcribe", "talk.wav", "--json"])
        self.assertEqual(code, 0, err)
        r = json.loads(out)
        self.assertEqual((r["ok"], r["lines"], r["words"], r["low_p_total"], r["language"]["code"]),
                         (True, 3, 9, 2, "en"))
        self.assertEqual([x["w"] for x in r["low_p"]], ["Smith", "today"])
        self.assertEqual(r["song_command"], printed)

    def test_video_default_folder_and_given_language(self):
        st = self.stage(ENGLISH, language="pt", prob=1.0)
        sub = self.case / "footage"
        sub.mkdir()
        shutil.copyfile(self.media / "talk.mp4", sub / "talk.mp4")
        code, out, err = run(["transcribe", "footage/talk.mp4", "--lang", "pt-BR"])
        self.assertEqual(code, 0, err)
        self.assertEqual(st.calls[0][4], "pt")
        self.assertTrue((sub / "talk-delivery" / "data" / "words.json").is_file())
        self.assertTrue((sub / "talk-delivery" / "transcript.txt").is_file())
        self.assertIn("language: pt (--lang)", out)
        self.assertIn("--lang pt", out)
        self.assertNotIn("MMS_FA", out)  # (pt has an Apache-2.0 aligner)
        doc = json.loads((sub / "talk-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual((doc["audio"], doc["source"]["language_detected"]), ("talk.mp4", False))
        # --out elsewhere, and a language whose aligner is non-commercial
        self.stage(ENGLISH, language="tr")
        code, out, err = run(["transcribe", "footage/talk.mp4", "--lang", "tr", "--out", "elsewhere"])
        self.assertEqual(code, 0, err)
        self.assertTrue((self.case / "elsewhere" / "data" / "words.json").is_file())
        self.assertIn("MMS_FA, licensed for non-commercial use only", out)

    def test_unspaced_language(self):
        ja = [{"w": w, "start": round(0.2 + 0.3 * i, 3), "end": round(0.45 + 0.3 * i, 3), "p": 0.9}
              for i, w in enumerate(["今日", "は", "良い", "天気", "です。", "明日", "も"])]
        self.stage(ja, language="ja")
        self.copy("talk.wav")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 0, err)
        d = self.case / "talk-delivery"
        self.assertEqual((d / "transcript.txt").read_text(encoding="utf-8"), "今日は良い天気です。\n明日も\n")
        doc = json.loads((d / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual(doc["lines"][0]["text"], "今日 は 良い 天気 です。")  # (the engine's rule: words joined by spaces)
        self.assertIn("aligns Latin letters only", out)
        self.assertNotIn("next: time the corrected words", out)

    def test_nothing_heard_and_a_hash_line(self):
        self.stage([{"w": "", "start": 0.1, "end": 0.2, "p": 0.1}])
        self.copy("talk.wav")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 1)
        self.assertIn("Whisper heard no words", err)
        self.assertFalse((self.case / "talk-delivery" / "data" / "words.json").exists())
        self.stage([{"w": "#1", "start": 0.1, "end": 0.4, "p": 0.6}, {"w": "matters.", "start": 0.4, "end": 0.9,
                                                                       "p": 0.9}])
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 0, err)
        self.assertIn("line 0 starts with '#'", out)
        self.assertIn("Whisper gave every word p 0.5 or more", out)

    def test_sound_with_no_word(self):
        """Three phrases and words on two of them: the third is listed to listen to, as a 20 s test clip's closing
        sentence was when Whisper left it out; words on all three list nothing; a tone with no silence says why
        nothing could be listed."""
        voice(self.case / "talk.wav", [(0.3, 1.0), (1.4, 2.2), (2.7, 3.7)])
        two = [{"w": "One.", "start": 0.3, "end": 1.0, "p": 0.9}, {"w": "Two.", "start": 1.4, "end": 2.2, "p": 0.9}]
        self.stage(two, decode=True)
        code, out, err = run(["transcribe", "talk.wav", "--json"])
        self.assertEqual(code, 0, err)
        r = json.loads(out)
        self.assertEqual((r["unheard_total"], r["unheard_not_measured"]), (1, None))
        self.assertAlmostEqual(r["unheard"][0]["start"], 2.7, delta=0.02)
        self.assertAlmostEqual(r["unheard"][0]["end"], 3.7, delta=0.02)
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertRegex(out, r"listen: 1 stretch of sound with no word on it.*\n\s+0:02\.7 to 0:03\.7 \(1\.0 s\)")
        shutil.rmtree(self.case / "talk-delivery")
        self.stage(two + [{"w": "Three.", "start": 2.9, "end": 3.5, "p": 0.9}], decode=True)
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 0, err)
        self.assertNotIn("listen:", out)
        shutil.rmtree(self.case / "talk-delivery")
        shutil.copyfile(self.media / "talk.wav", self.case / "tone.wav")
        self.stage(two, decode=True)
        code, out, err = run(["transcribe", "tone.wav"])
        self.assertIn("listen: no silence in the audio tells where speech is", out)


class GuardTest(Base):
    """What someone made is never replaced, and Whisper doesn't run for nothing."""

    def test_kept(self):
        st = self.stage(ENGLISH)
        self.copy("talk.wav")
        self.assertEqual(run(["transcribe", "talk.wav"])[0], 0)
        d = self.case / "talk-delivery"
        words, txt = d / "data" / "words.json", d / "transcript.txt"
        first = words.read_bytes()
        # again, nothing changed: replaced by the same
        self.assertEqual(run(["transcribe", "talk.wav"])[0], 0)
        self.assertEqual(words.read_bytes(), first)
        self.assertEqual(len(st.calls), 2)
        # transcript.txt corrected by hand: kept, and the way on is the song command
        txt.write_text("Hello everyone.\nDoctor Smith joins us\ntoday and tomorrow?\n", encoding="utf-8")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 2)
        self.assertIn("transcript.txt was changed since align.py transcribe wrote it", err)
        self.assertIn("--lang en", err)
        self.assertIn("Doctor Smith", txt.read_text(encoding="utf-8"))
        # words.json fixed by hand
        txt.unlink()
        doc = json.loads(first)
        doc["lines"][1]["words"][1]["start"] = 1.25
        words.write_text(json.dumps(doc), encoding="utf-8")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 2)
        self.assertIn("words.json was changed since align.py transcribe wrote it", err)
        # align.py song's timings of the reviewed text
        words.write_text(json.dumps({"lines": doc["lines"], "provenance": {"tool": "align.py song"}}), encoding="utf-8")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 2)
        self.assertIn("holds align.py song's word timings, not a transcription", err)
        words.write_text("{not json", encoding="utf-8")
        code, out, err = run(["transcribe", "talk.wav"])
        self.assertEqual(code, 2)
        self.assertIn("holds another tool's word timings", err)
        self.assertEqual(len(st.calls), 2, "a refusal comes before Whisper runs")
        # another --out is a fresh start
        self.assertEqual(run(["transcribe", "talk.wav", "--out", "again"])[0], 0)


class PictureClockTest(Base):
    """A video whose sound starts after its first frame: its words go on the picture's clock (a review found the
    decode's samples starting at the sound's first one, so a word heard 0.8 s into the picture was written 0.78 s
    early)."""

    def test_offset(self):
        late = late_clip(self.tmp / "late.mp4")
        off = align.picture_offset(late)
        self.assertAlmostEqual(off, 0.8 - 1024 / 48000, delta=0.002)  # (the tone at 0.8 s, after AAC's priming)
        self.assertAlmostEqual(align.picture_offset(self.media / "talk.mp4"), 0.0, delta=0.001)
        self.assertIsNone(align.picture_offset(self.media / "talk.wav"))  # (sound alone: its own first sample)
        # where the first frame falls on the file's timeline (the decode's `frame`): 0 here, the picture first
        self.assertEqual(align.picture_clock(late), (0.0, off))
        self.assertEqual(align.picture_start(gapped_clip(self.tmp / "gapped.mp4")), 0.0)
        self.assertIsNone(align.picture_start(self.media / "talk.wav"))

    def test_transcribe_on_the_frame_clock(self):
        late = late_clip(self.tmp / "late.mp4")
        shutil.copyfile(late, self.case / "late.mp4")
        st = self.stage([{"w": "Hello.", "start": 0.8, "end": 1.6, "p": 0.9}], duration=2.8)
        code, out, err = run(["transcribe", "late.mp4", "--lang", "en"])
        self.assertEqual(code, 0, err)
        self.assertEqual(st.frames, [0.0])  # (the model stage decodes on the frame's clock: the frame at 0)
        doc = json.loads((self.case / "late-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual(doc["source"]["origin"], "first frame")
        self.assertAlmostEqual(doc["source"]["sound_starts"], 0.778667, delta=0.002)
        self.assertIn("t = 0 is the first frame of late.mp4", doc["notes"])
        self.assertIn("its sound starts 0.779 s after it", doc["notes"])
        # song times it on the same clock now: no word to add 0.779 s to its times (a review found the two apart)
        self.assertNotIn("align.py song counts from the sound's first sample", out)
        # sound alone: the first sample, as before, and no --frame
        self.stage(ENGLISH)
        self.copy("talk.wav")
        self.assertEqual(run(["transcribe", "talk.wav"])[0], 0)
        doc = json.loads((self.case / "talk-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual(doc["source"]["origin"], "first sample")
        self.assertNotIn("sound_starts", doc["source"])
        # a picture whose sound starts with it: the frame's clock all the same (a gap in its sound would move words)
        st = self.stage(ENGLISH)
        self.copy("talk.mp4")
        self.assertEqual(run(["transcribe", "talk.mp4"])[0], 0)
        self.assertEqual(st.frames, [0.0])
        doc = json.loads((self.case / "talk-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual((doc["source"]["origin"], doc["source"]["sound_starts"]), ("first frame", 0.0))
        self.assertRegex(doc["notes"], r"^Time: t = 0 is the first frame of talk\.mp4[^.]*its sound starts with it")

    def test_frames_hidden_before_the_first(self):
        """A stream copy cut mid-GOP: more than eight packets before the first frame shown. The clock is read past
        them (a review found it lost there, the words then timed from the sound's first sample, 1 s early); a picture
        whose frames, or sound, can't be read at all stops transcribe (before Whisper runs), song and check, never on
        sound alone's clock."""
        cut = cut_clip(self.tmp / "cut.mp4")
        self.assertEqual(shown_in(cut, 8), 0)  # (the fixture as meant: eight packets read, nothing shown yet)
        frame, off = align.picture_clock(cut)
        self.assertEqual(frame, 0.0)
        self.assertAlmostEqual(off, 1.0 - 1024 / 48000, delta=0.002)
        shutil.copyfile(cut, self.case / "cut.mp4")
        st = self.stage([{"w": "Hello.", "start": 1.0, "end": 1.6, "p": 0.9}], duration=3.0)
        code, out, err = run(["transcribe", "cut.mp4", "--lang", "en"])
        self.assertEqual(code, 0, err)
        self.assertEqual(st.frames, [0.0])
        doc = json.loads((self.case / "cut-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertEqual(doc["source"]["origin"], "first frame")
        self.assertAlmostEqual(doc["source"]["sound_starts"], off, delta=0.001)
        self.assertIn("its sound starts 0.979 s after it", doc["notes"])
        # nothing shown to the end of the picture (or nothing heard to the end of the sound): a stop that says so
        late = late_clip(self.tmp / "late.mp4")
        shutil.copyfile(late, self.case / "late.mp4")
        # (song and check read the same clock, and stop the same way)
        (self.case / "lyrics.txt").write_text("Hello.\n", encoding="utf-8")
        (self.case / "words.json").write_text(json.dumps({"lines": [{"text": "Hello.", "words": [
            {"w": "Hello.", "start": 0.8, "end": 1.6}]}]}), encoding="utf-8")
        real, real_worker = align.first_time, align.run_worker
        for unread, says in (("0", "read its picture to the end and decoded no frame that shows"),
                             ("a:0", "read its sound to the end and decoded no sample")):
            with self.subTest(unread):
                st, models_run = self.stage(ENGLISH), []
                align.first_time = lambda p, s, n: None if s == unread else real(p, s, n)
                align.run_worker = lambda cmd, uv: models_run.append(cmd)
                try:
                    ran = [run(["transcribe", "late.mp4", "--lang", "en"]),
                           run(["song", "late.mp4", "--lyrics", "lyrics.txt", "--no-separate", "--whisper", "none",
                                "--lang", "en", "--out", "song", "--no-sheet"]),
                           run(["check", "late.mp4", "--words", "words.json", "--no-sheet"])]
                    with self.assertRaises(align.Fail):
                        align.picture_start(late)
                finally:
                    align.first_time, align.run_worker = real, real_worker
                for code, out, err in ran:
                    self.assertEqual(code, 2, err)
                    self.assertIn(f"late.mp4: ffprobe {says}, so the picture's clock can't be established", err)
                    self.assertIn("ffmpeg -i late.mp4 late-reencoded.mp4", err)
                    self.assertEqual(("give its sound alone (ffmpeg -i late.mp4 -vn late.wav)" in err), unread == "0")
                self.assertEqual((st.calls, models_run), ([], []))  # (Whisper, and song's models, never ran)
                self.assertFalse((self.case / "late-delivery").exists(), "a refusal writes nothing")
                self.assertFalse((self.case / "song" / "data" / "words.json").exists())

    def test_gap_in_the_sound(self):
        """A sound track with a gap in its timestamps (both tracks starting at 0, so no first-frame offset to see):
        transcribe hears the tone where a player plays it, 2 s in, not 1 s in as the samples back to back have it
        (a review found it 1 s early and 1 s short), and an earlier run's decode, on that clock, isn't reused."""
        gapped = gapped_clip(self.tmp / "gapped.mp4")
        shutil.copyfile(gapped, self.case / "gapped.mp4")
        # what an earlier run left in the cache: the decode with the samples back to back, under its old name
        work = Path(os.environ["AUDARA_CACHE"]) / "work" / sha(gapped)[:12]
        work.mkdir(parents=True, exist_ok=True)
        ffmpeg("-i", str(gapped), "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "-c:a", "pcm_f32le",
               str(work / "mix-16k.f32"))
        with model_stand_ins():
            code, out, err = run(["transcribe", "gapped.mp4", "--lang", "en", "--json"])
        self.assertEqual(code, 0, err)
        r = json.loads(out)
        self.assertAlmostEqual(r["media"]["duration"], 3.02, delta=0.05)
        doc = json.loads((self.case / "gapped-delivery" / "data" / "words.json").read_text(encoding="utf-8"))
        self.assertAlmostEqual(doc["lines"][0]["words"][0]["start"], GAP_TONE, delta=0.01)

    def test_song_where_transcribe_put_it(self):
        """transcribe, then the song command it prints on its corrected text (here unchanged): the word stays where
        transcribe heard it, on the first frame's clock, for a sound that starts 0.8 s after the picture and for one
        with a gap in it (a review found song counting from the sound's first sample, 0.78 s early)."""
        for name, clip, at in (("late.mp4", late_clip, 0.8), ("gapped.mp4", gapped_clip, GAP_TONE)):
            with self.subTest(name):
                media = clip(self.tmp / name)
                shutil.copyfile(media, self.case / name)
                work = Path(os.environ["AUDARA_CACHE"]) / "work" / sha(media)[:12]
                work.mkdir(parents=True, exist_ok=True)
                # an earlier song run's emissions, on the old clock (the word at the start): not to be reused
                stale = np.full((150, len(models.ALPHA) + 1), np.log(1e-4), np.float32)
                stale[:, 0] = 0.0
                stale[:20, 1:len(models.ALPHA)] = 0.0
                np.save(work / f"ctc{models.EMISSIONS}-lv60k-mix.npy", stale)
                (work / f"ctc{models.EMISSIONS}-lv60k-mix.json").write_text('{"license": "MIT"}', encoding="utf-8")
                with model_stand_ins():
                    code, out, err = run(["transcribe", name, "--lang", "en", "--json"])
                    self.assertEqual(code, 0, err)
                    r = json.loads(out)
                    words = Path(r["words_json"])
                    heard = json.loads(words.read_text(encoding="utf-8"))["lines"][0]["words"][0]["start"]
                    self.assertAlmostEqual(heard, at, delta=0.01)
                    cmd = shlex.split(r["song_command"])
                    code, out, err = run(cmd[3:] + ["--no-sheet"])
                self.assertEqual(code, 0, err)
                doc = json.loads(words.read_text(encoding="utf-8"))
                self.assertEqual(doc["provenance"]["tool"], "align.py song")
                timed = doc["lines"][0]["words"][0]
                self.assertEqual(timed["w"], "tone.")
                self.assertAlmostEqual(timed["start"], heard, delta=0.03)
                self.assertEqual(doc["provenance"]["origin"], "first frame")
                self.assertIn(f"t = 0 is the first frame of {name}", doc["notes"])
                # check measures the same words on the same clock: the phrase start where the sound starts
                code, out, err = run(["check", name, "--words", str(words), "--no-sheet", "--json"])
                self.assertAlmostEqual(abs(json.loads(out)["starts"]["worst_ms"]), 0, delta=30, msg=out)


class ModelStageTest(unittest.TestCase):
    """align_models.py's --transcribe path, with a stand-in for faster-whisper."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="audara-models-"))
        self.calls: list[dict] = []
        calls = self.calls

        class Model:
            def __init__(self, name, **kw):
                self.name = name

            def transcribe(self, y, **kw):
                calls.append(kw)
                w = types.SimpleNamespace(word=" Olá,", start=0.12, end=0.5, probability=0.876)
                info = types.SimpleNamespace(language="pt" if kw["language"] is None else kw["language"],
                                             language_probability=0.91 if kw["language"] is None else 1.0)
                return [types.SimpleNamespace(words=[w])], info

        self.saved = {k: sys.modules.get(k) for k in ("faster_whisper",)}
        sys.modules["faster_whisper"] = types.SimpleNamespace(WhisperModel=Model)
        self.env = dict(os.environ)

    def tearDown(self):
        for k, v in self.saved.items():
            if v is None:
                sys.modules.pop(k, None)
            else:
                sys.modules[k] = v
        os.environ.clear()
        os.environ.update(self.env)
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_stage_whisper_languages(self):
        y = np.zeros(16000, np.float32)
        a = types.SimpleNamespace(whisper="large-v3-turbo", lang="auto", prompt="", threads=2, transcribe=True)
        with contextlib.redirect_stderr(io.StringIO()):
            out = models.stage_whisper(a, y, self.tmp, "mix", {}, self.tmp)
        self.assertIn("-auto-", out.name)
        self.assertIsNone(self.calls[0]["language"])
        self.assertEqual(self.calls[0]["language_detection_segments"], models.DETECT_WINDOWS)
        j = json.loads(out.read_text(encoding="utf-8"))
        self.assertEqual((j["language"], j["language_probability"], j["detected"], j["words"]),
                         ("pt", 0.91, True, [{"w": "Olá,", "start": 0.12, "end": 0.5, "p": 0.876}]))
        # a given language, as align.py song passes it: unchanged, no detection
        a.lang = "en"
        with contextlib.redirect_stderr(io.StringIO()):
            j = json.loads(models.stage_whisper(a, y, self.tmp, "mix", {}, self.tmp).read_text(encoding="utf-8"))
        self.assertEqual(self.calls[1]["language"], "en")
        self.assertNotIn("language_detection_segments", self.calls[1])
        self.assertEqual((j["language"], j["detected"]), ("en", False))

    def test_main_transcribe(self):
        wav = self.tmp / "talk.wav"
        ffmpeg("-f", "lavfi", "-i", "sine=duration=1.5", "-ar", "44100", str(wav))
        argv = ["align_models.py", "--audio", str(wav), "--work", str(self.tmp / "work"), "--cache",
                str(self.tmp / "cache"), "--transcribe", "--lang", "auto"]
        out, err = io.StringIO(), io.StringIO()
        saved = sys.argv
        sys.argv = argv
        try:
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                code = models.main()
        finally:
            sys.argv = saved
        self.assertEqual(code, 0, err.getvalue())
        r = json.loads(out.getvalue().strip().splitlines()[-1])
        self.assertEqual((r["source"], r["emissions"], r["acoustic_license"]), ("mix", None, None))
        self.assertAlmostEqual(r["duration"], 1.5, places=2)
        self.assertTrue(Path(r["whisper"]).is_file())
        self.assertIn("transcription: faster-whisper large-v3-turbo on the mix", err.getvalue())
        self.assertNotIn("emissions", err.getvalue())
        self.assertNotIn("torch", sys.modules)  # (no CTC model, no separation)
        sys.argv = argv + ["--whisper", "none"]
        try:
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(err):
                self.assertEqual(models.main(), 2)
        finally:
            sys.argv = saved
        self.assertIn("--transcribe needs a Whisper model", err.getvalue())

    def test_command(self):
        cmd = align.transcribe_command("uv", SK / "align_models.py", Path("talk.mp4"), Path("w"), Path("c"),
                                       "large-v3-turbo", "auto")
        self.assertEqual(cmd[:4], ["uv", "run", "--script", str(SK / "align_models.py")])
        self.assertIn("--transcribe", cmd)
        self.assertEqual(cmd[cmd.index("--lang") + 1], "auto")
        self.assertEqual(cmd[cmd.index("--whisper") + 1], "large-v3-turbo")
        self.assertNotIn("--acoustic", cmd)
        self.assertNotIn("--frame", cmd)  # (sound alone: its own first sample, as before)
        cmd = align.transcribe_command("uv", SK / "align_models.py", Path("late.mp4"), Path("w"), Path("c"),
                                       "large-v3-turbo", "auto", 0.0)
        self.assertEqual(cmd[cmd.index("--frame") + 1], "0.000000")  # (a picture: its clock, even at 0)
        # song's model command the same way
        got = {}
        real = align.run_worker
        align.run_worker = lambda cmd, uv: got.setdefault("cmd", cmd)
        try:
            a = types.SimpleNamespace(whisper="none", no_separate=True)
            with contextlib.redirect_stderr(io.StringIO()):
                align.run_models(a, Path("late.mp4"), Path("w"), Path("c"), "lv60k", "", "en", frame=0.5)
        finally:
            align.run_worker = real
        self.assertEqual(got["cmd"][got["cmd"].index("--frame") + 1], "0.500000")

    def test_decode_on_the_frame_clock(self):
        """The decode with --frame: the tone 0.8 s after the first frame is 0.8 s into it (without, 0.02 s)."""
        late = late_clip(self.tmp / "late.mp4")
        frame, off = align.picture_clock(late)
        self.assertAlmostEqual(onset(models.ffmpeg_decode(late, 16000, 1)), 0.8 - off, delta=0.005)
        y = models.ffmpeg_decode(late, 16000, 1, frame)
        self.assertAlmostEqual(onset(y), 0.8, delta=0.005)
        self.assertAlmostEqual(len(y) / 16000, off + 2.0, delta=0.05)
        st = models.ffmpeg_decode(late, 44100, 2, frame)  # (Demucs' stereo decode, the same way)
        self.assertEqual(st.shape[0], 2)
        self.assertAlmostEqual(onset(st[0], 44100), 0.8, delta=0.005)
        y, sr = align.decode_mono(late, frame=frame)  # (align.py's own decode, for check and song's snapping)
        self.assertAlmostEqual(onset(y, sr), 0.8, delta=0.005)
        # a frame after the timeline's start: what plays before it is left out
        ones = np.ones((1000, 1), np.float32)
        self.assertEqual(len(models.from_frame(ones, 0.01, 16000)), 1000 - 160)
        self.assertEqual(len(models.from_frame(ones, -0.01, 16000)), 1000 + 160)
        self.assertEqual((models.frame_tag(None), models.frame_tag(0.0)), ("", "-pts+0.000000"))
        self.assertEqual(align.frame_tag(0.25), models.frame_tag(0.25))

    def test_decode_a_gap(self):
        """A sound track with a gap in its timestamps: the decode keeps the gap as silence, so the tone after it is
        2 s in and the decode lasts 3 s, as a player and shorts.ts audio have them (a review found it at 1 s, and
        1.997 s long); the samples back to back, sound alone's decode, are unchanged."""
        gapped = gapped_clip(self.tmp / "gapped.mp4")
        frame = align.picture_start(gapped)
        y = models.ffmpeg_decode(gapped, 16000, 1, frame)
        self.assertAlmostEqual(onset(y), GAP_TONE, delta=0.005)
        self.assertAlmostEqual(len(y) / 16000, 3.02, delta=0.03)
        y, sr = align.decode_mono(gapped, 16000, frame)
        self.assertAlmostEqual(onset(y, sr), GAP_TONE, delta=0.005)
        self.assertAlmostEqual(onset(models.ffmpeg_decode(gapped, 16000, 1)), 1.05, delta=0.03)

    def test_main_transcribe_on_the_frame_clock(self):
        """align_models.py --transcribe --frame: Whisper (a stand-in that puts its one word where the sound starts)
        hears the tone 0.8 s in, and the decode and its words are files of their own (never an earlier run's, made
        on the sound's own clock)."""
        late = late_clip(self.tmp / "late.mp4")
        frame, off = align.picture_clock(late)

        class Model:
            def __init__(self, name, **kw):
                pass

            def transcribe(self, y, **kw):
                t = onset(y)
                w = types.SimpleNamespace(word=" tone", start=t, end=t + 0.5, probability=0.9)
                info = types.SimpleNamespace(language="en", language_probability=1.0)
                return [types.SimpleNamespace(words=[w])], info

        sys.modules["faster_whisper"] = types.SimpleNamespace(WhisperModel=Model)
        work = self.tmp / "work"
        base = ["align_models.py", "--audio", str(late), "--work", str(work), "--cache", str(self.tmp / "cache"),
                "--transcribe", "--lang", "en"]
        results = []
        saved = sys.argv
        try:
            for extra in ([], ["--frame", f"{frame:.6f}"]):
                sys.argv = base + extra
                out, err = io.StringIO(), io.StringIO()
                with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                    self.assertEqual(models.main(), 0, err.getvalue())
                results.append(json.loads(out.getvalue().strip().splitlines()[-1]))
        finally:
            sys.argv = saved
        sound, frame = results
        start = lambda r: json.loads(Path(r["whisper"]).read_text(encoding="utf-8"))["words"][0]["start"]
        self.assertAlmostEqual(start(sound), 0.8 - off, delta=0.005)  # (the sound's own clock, as align.py song has it)
        self.assertAlmostEqual(start(frame), 0.8, delta=0.005)
        self.assertAlmostEqual(frame["duration"], off + 2.0, delta=0.05)
        self.assertNotEqual(sound["audio16k"], frame["audio16k"])
        self.assertNotEqual(sound["whisper"], frame["whisper"])
        self.assertIn("-pts+0.000000", Path(frame["audio16k"]).name)


class SongAndCheckTest(Base):
    """align.py song's model command and check, as they were before transcribe shared their code."""

    def test_song_command(self):
        got = {}

        def fake_run(cmd, stdout=None, env=None):
            got["cmd"], got["env"] = cmd, env
            return types.SimpleNamespace(returncode=0, stdout=b'note\n{"ok": 1}\n')

        real = align.subprocess.run
        align.subprocess.run = fake_run
        try:
            a = types.SimpleNamespace(whisper="large-v3-turbo", no_separate=False)
            with contextlib.redirect_stderr(io.StringIO()):
                r = align.run_models(a, Path("s.mp3"), Path("w"), Path("c"), "lv60k", "GPU, RLHF", "en")
        finally:
            align.subprocess.run = real
        uv = os.environ.get("UV") or shutil.which("uv")
        self.assertEqual(r, {"ok": 1})
        self.assertEqual(got["cmd"], [uv, "run", "--script", str(SK / "align_models.py"), "--audio", "s.mp3", "--work",
                                      "w", "--cache", "c", "--acoustic", "lv60k", "--whisper", "large-v3-turbo",
                                      "--lang", "en", "--separate", "--prompt", "GPU, RLHF"])
        self.assertNotIn("VIRTUAL_ENV", got["env"])

    def test_check_on_speech(self):
        """Three bursts of a voice-like tone with pauses, and words that claim them 30 ms late at one edge."""
        spans = [(0.3, 1.0), (1.4, 2.2), (2.7, 3.5)]
        wav = self.case / "voice.wav"
        voice(wav, spans)
        words =[{"w": f"w{i}.", "start": a + (0.03 if i == 1 else 0), "end": b} for i, (a, b) in enumerate(spans)]
        lines = [{"text": w["w"], "start": w["start"], "end": w["end"], "words": [w]} for w in words]
        (self.case / "words.json").write_text(json.dumps({"lines": lines}), encoding="utf-8")
        code, out, err = run(["check", str(wav), "--words", "words.json", "--no-sheet", "--json"])
        r = json.loads(out)
        self.assertEqual(code, 0, err)
        self.assertTrue(r["edges_measured"])
        self.assertEqual(r["structure"], [])
        self.assertEqual(r["starts"]["worst_word"], "w1.")
        self.assertAlmostEqual(r["starts"]["worst_ms"], 30, delta=6)


if __name__ == "__main__":
    unittest.main(verbosity=2)
