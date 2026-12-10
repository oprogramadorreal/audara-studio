# /// script
# requires-python = ">=3.11"
# dependencies = ["httpx>=0.28,<1", "numpy>=2.0,<3"]
# ///
"""eleven.py's free checks, offline: uv run evals/tests/test_eleven_checks.py.

The effect screening against what a prompt asks for (a stomp isn't rejected as boomy, rain not as hissy, "no low rumble"
still counts a rumble against it); stt's report, the comparison before the transcript, and --recheck, which transcribes
a clip around each difference (priced and asked first, kept for a free re-run; the transcription is patched, nothing
is sent); and, on Windows, a narration.wav held open by a reader (as the preview's dev server holds the file it
plays) failing with the way out, the file as it was. Needs ffmpeg (as eleven.py does); no network, no paid call."""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

import numpy as np

REPO = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True  # (no __pycache__ beside the skill's scripts and the mock)


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


eleven = load("audara_eleven_checks", REPO / "skills/soundtrack/scripts/eleven.py")
SR = 44100
VOICE = "lLMLgpFODM2KlxUSCdcI"  # one of the mock's voices


def wav(path: Path, y: np.ndarray) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(eleven.wav_bytes(eleven.to_pcm16(y)))
    return path


def run(*args) -> tuple[int, dict]:
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(io.StringIO()):
        code = eleven.main([*args, "--json"])
    return code, json.loads(buf.getvalue())


def run_text(*args) -> tuple[int, str]:
    """The report as a person reads it, errors included (they go to stderr)."""
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        code = eleven.main(list(args))
    return code, buf.getvalue()


class AskedForTest(unittest.TestCase):
    def test_words_at_their_start_and_not_after_a_no(self):
        a = eleven.asked_for
        self.assertEqual(a("heavy robot stomp", eleven.BOOMY_WORDS), "stomp")
        self.assertEqual(a("stomps on a metal floor", eleven.BOOMY_WORDS), "stomps")
        self.assertEqual(a("distant rumbling", eleven.BOOMY_WORDS), "rumbling")
        self.assertIsNone(a("soft short whoosh, no low rumble", eleven.BOOMY_WORDS))
        self.assertIsNone(a("a light tap without a thud", eleven.BOOMY_WORDS))
        self.assertIsNone(a("a train passing", eleven.HISSY_WORDS))  # ("rain" inside a word doesn't count)
        self.assertEqual(a("steam hiss and no boom", eleven.HISSY_WORDS), "steam")
        self.assertIsNone(a("steam hiss and no boom", eleven.BOOMY_WORDS))
        self.assertEqual(a("no boom, then a heavy thud", eleven.BOOMY_WORDS), "thud")  # (a no holds to its clause)
        self.assertIsNone(a(None, eleven.BOOMY_WORDS))


class ScreenTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not shutil.which("ffmpeg"):
            raise unittest.SkipTest("ffmpeg not found")
        tmp = tempfile.TemporaryDirectory(prefix="audara-screen-test-", ignore_cleanup_errors=True)
        cls.addClassCleanup(tmp.cleanup)
        cls.tmp = Path(tmp.name)
        t = np.arange(int(0.6 * SR)) / SR
        env = np.exp(-t / 0.12) * np.minimum(1, t / 0.004)
        cls.thud = wav(cls.tmp / "thud.wav", (0.7 * env * np.sin(2 * np.pi * 55 * t)).astype(np.float32))
        rng = np.random.default_rng(3)
        n = rng.standard_normal(int(1.2 * SR))
        hi = np.real(np.fft.irfft(np.fft.rfft(n) * (np.fft.rfftfreq(len(n), 1 / SR) > 7000), len(n)))
        hi *= 0.3 / np.abs(hi).max() * np.minimum(1, np.arange(len(n)) / (0.01 * SR))
        cls.rain = wav(cls.tmp / "rain.wav", np.concatenate([np.zeros(int(0.05 * SR)), hi]).astype(np.float32))

    def test_a_low_sound_is_boomy_unless_asked_for(self):
        plain = eleven.screen(self.thud)
        self.assertIn("boomy", plain["flags"])
        asked = eleven.screen(self.thud, "heavy robot stomp")
        self.assertNotIn("boomy", asked["flags"])
        self.assertTrue(any("as \"stomp\" asks" in x for x in asked.get("notes", [])), asked)
        self.assertLess(asked["score"], plain["score"])
        self.assertIn("boomy", eleven.screen(self.thud, "soft short whoosh, no low rumble")["flags"])

    def test_a_high_noise_is_hissy_and_noise_like_unless_asked_for(self):
        plain = eleven.screen(self.rain)
        self.assertIn("hissy/clicky", plain["flags"])
        self.assertIn("noise-like", plain["flags"])
        asked = eleven.screen(self.rain, "light rain on a window")
        self.assertEqual(asked["flags"], [], asked)
        self.assertIn("hissy/clicky", eleven.screen(self.rain, "a train passing")["flags"])

    def test_screen_files_with_a_prompt(self):
        code, d = run("sfx", "heavy stomp", "--screen", str(self.thud))
        self.assertEqual(code, 0, d)
        self.assertEqual(d["ranked"][0]["flags"], [])
        code, d = run("sfx", "--screen", str(self.thud))
        self.assertIn("boomy", d["ranked"][0]["flags"])


class SttTest(unittest.TestCase):
    """stt on a --out folder whose whole-file transcript is already kept (free), then --recheck."""

    EXPECT = "Antes de pedir ajuda, ele parou e pensou no que pedir agora."

    def setUp(self):
        if not shutil.which("ffmpeg"):
            self.skipTest("ffmpeg not found")
        tmp = tempfile.TemporaryDirectory(prefix="audara-stt-test-", ignore_cleanup_errors=True)
        self.addCleanup(tmp.cleanup)
        self.out = Path(tmp.name)
        t = np.arange(int(6.0 * SR)) / SR
        self.audio = wav(self.out / "audio" / "take.wav", (0.2 * np.sin(2 * np.pi * 180 * t)).astype(np.float32))
        (self.out / "script.txt").write_text(self.EXPECT + "\n", encoding="utf-8")
        # the whole file's transcript drops the soft first word and reads the last "pedir" as "pediu"
        words, at = [], 1.0
        for wd in "de pedir ajuda, ele parou e pensou no que pediu agora.".split():
            words += [{"text": wd, "type": "word", "start": round(at, 3), "end": round(at + 0.3, 3)},
                      {"text": " ", "type": "spacing", "start": round(at + 0.3, 3), "end": round(at + 0.4, 3)}]
            at += 0.4
        asha = eleven.sha256_file(self.audio)
        cache = self.out / "out" / "stt" / f"take.{asha[:12]}.{eleven.STT_MODEL}.json"
        cache.parent.mkdir(parents=True)
        cache.write_text(json.dumps({"language_code": "por", "text": "de pedir ajuda, ele parou e pensou no que pediu "
                                     "agora.", "words": words}), encoding="utf-8")
        self.calls = []

    def stt(self, *extra):
        return ("stt", str(self.audio), "--expect", str(self.out / "script.txt"), "--out", str(self.out), *extra)

    def fake_transcribe(self, api, path, language, what):
        """A clip transcribed on its own reads what was said: the words of the script its span covers."""
        self.calls.append((path.name, language))
        y = eleven.decode(path)
        said = ["Antes", "de", "pedir"] if len(y) < 3.5 * SR else ["no", "que", "pedir", "agora."]
        return {"language_code": "por", "text": " ".join(said),
                "words": [{"text": w, "type": "word", "start": 0, "end": 0} for w in said]}

    def test_comparison_comes_before_the_transcript(self):
        code, text = run_text(*self.stt())
        self.assertEqual(code, 0, text)
        self.assertLess(text.index("Against"), text.index("Heard ("), text)
        self.assertIn('expected "Antes", heard ""', text)
        self.assertIn('expected "pedir", heard "pediu"', text)

    def test_recheck_prices_first_then_reads_each_clip_and_keeps_it(self):
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                patch.object(eleven, "transcribe", self.fake_transcribe):
            code, d = run(*self.stt("--recheck"))
            self.assertEqual(code, eleven.CONFIRM, d)
            self.assertEqual(d["estimate"]["clips"], 2, d)  # (0-2.5 s and 3.5-6.0 s: apart, so two)
            self.assertGreaterEqual(d["estimate"]["credits"], 2)  # (each request is charged at least a credit)
            self.assertEqual(self.calls, [])
            code, d = run(*self.stt("--recheck", "--yes"))
            self.assertEqual(code, 0, d)
            self.assertEqual(len(self.calls), 2)
            self.assertTrue(all(lang == "por" for _, lang in self.calls))  # (held to the language the whole file had)
            v = {r["expected"]: r["verdict"] for r in d["rechecks"]}
            self.assertEqual(v, {"Antes": "as written", "pedir": "as written"}, d["rechecks"])
            code, d = run(*self.stt("--recheck"))  # kept: no question, no call
            self.assertEqual(code, 0, d)
            self.assertEqual(len(self.calls), 2)
        self.assertFalse(list((self.out / "out" / "stt").glob("*.clip.wav")))

    def test_recheck_needs_an_expected_text(self):
        code, d = run("stt", str(self.audio), "--out", str(self.out), "--recheck")
        self.assertEqual(code, eleven.USAGE, d)


@unittest.skipUnless(os.name == "nt", "a file open for reading can be replaced on POSIX")
class HeldOpenTest(unittest.TestCase):
    """tts against evals/mocks/elevenlabs.py: a narration.wav open for reading (the preview playing it) can't be
    replaced on Windows. The run stops saying how to get out (the takes kept), and the file is as it was."""

    def test_narration_held_open(self):
        if not shutil.which("ffmpeg"):
            self.skipTest("ffmpeg not found")
        tmp = tempfile.TemporaryDirectory(prefix="audara-held-test-", ignore_cleanup_errors=True)
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        mock = load("audara_mock_elevenlabs_held", REPO / "evals/mocks/elevenlabs.py")
        mock.WORK, mock.LOG = root / "mock", root / "mock" / "log.jsonl"
        mock.LOG.parent.mkdir(parents=True)
        server = ThreadingHTTPServer(("127.0.0.1", 0), mock.H)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        env = {"MOCK_KEY": "eval-fake-key-0f3a9c", "ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c",
               "ELEVENLABS_BASE_URL": f"http://127.0.0.1:{server.server_address[1]}"}
        out, script = root / "proj", root / "script.txt"
        script.write_text("A first line, said once.\n", encoding="utf-8")
        with patch.dict(os.environ, env):
            code, d = run("tts", str(script), "--out", str(out), "--voice", VOICE, "--yes")
            self.assertEqual(code, 0, d)
            wav_path = out / "audio" / "narration.wav"
            before = wav_path.read_bytes()
            script.write_text("A first line, said once.\n\nAnd a second one now.\n", encoding="utf-8")
            with wav_path.open("rb"):
                code, text = run_text("tts", str(script), "--out", str(out), "--voice", VOICE, "--yes")
            self.assertEqual(code, eleven.ERROR, text)
            self.assertIn("preview --stop", text)
            self.assertEqual(wav_path.read_bytes(), before)
            code, d = run("tts", str(script), "--out", str(out), "--voice", VOICE, "--yes")  # released: no new take
            self.assertEqual(code, 0, d)
            self.assertNotEqual(wav_path.read_bytes(), before)

if __name__ == "__main__":
    unittest.main()
