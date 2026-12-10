# /// script
# requires-python = ">=3.11"
# dependencies = ["httpx>=0.28,<1", "numpy>=2.0,<3"]
# ///
"""eleven.py's free checks, offline: uv run evals/tests/test_eleven_checks.py.

The effect screening against what a prompt asks for (a stomp isn't rejected as boomy, rain not as hissy, "no low rumble"
or "without rumble and hiss" still counts them against it); stt's report, the comparison before the transcript, and
--recheck, which transcribes a clip around each difference (priced and asked first, kept for a free re-run, used from
memory when it can't be kept, the file's channels kept, a word said twice found in its place, a clip that hears
neither reading deciding nothing, no clip for a word that can't be placed or that is the whole file, a long run of
differences cut into clips that never overlap; the transcription is patched, nothing is sent); and, on Windows, a narration.wav held open by a reader (as the preview's dev server holds the file it plays)
failing with the way out, the file as it was, and the next run paying for nothing. Needs ffmpeg (as eleven.py does); no network, no paid call."""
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
        self.assertEqual(a("soft short whoosh, no low rumble", eleven.BOOMY_WORDS), "")
        self.assertEqual(a("a light tap without a thud", eleven.BOOMY_WORDS), "")
        self.assertIsNone(a("a train passing", eleven.HISSY_WORDS))  # ("rain" inside a word doesn't count)
        self.assertEqual(a("steam hiss and no boom", eleven.HISSY_WORDS), "steam")
        self.assertEqual(a("steam hiss and no boom", eleven.BOOMY_WORDS), "")
        self.assertEqual(a("no music, then a heavy thud", eleven.BOOMY_WORDS), "thud")  # (a no holds to its clause)
        self.assertEqual(a("no boom, then a heavy thud", eleven.BOOMY_WORDS), "")  # (and a no outranks a yes)
        self.assertEqual(a("light rain without hiss", eleven.HISSY_WORDS), "")
        self.assertIsNone(a("light rain", eleven.BOOMY_WORDS))  # (none named: None; said no to: "")
        self.assertEqual(a("a tap without rumble and hiss", eleven.HISSY_WORDS), "")  # (through "and", "or", commas)
        self.assertEqual(a("a click, no boom, rumble or quake", eleven.BOOMY_WORDS), "")
        self.assertEqual(a("no music but rain on glass", eleven.HISSY_WORDS), "rain")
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
        refused = eleven.screen(self.rain, "a tap without rumble and hiss")
        self.assertEqual(refused["score"], plain["score"], refused)  # (counted against it as with no prompt)
        self.assertIn("noise-like", refused["flags"])
        # (a cymbal asks for high sound, and so for noise-like sound, unless the prompt says no to noise)
        self.assertEqual(eleven.screen(self.rain, "bright cymbal")["flags"], [])
        self.assertEqual(eleven.screen(self.rain, "bright cymbal without noise")["flags"], ["noise-like"])

    def test_screen_files_with_a_prompt(self):
        code, d = run("sfx", "heavy stomp", "--screen", str(self.thud))
        self.assertEqual(code, 0, d)
        self.assertEqual(d["ranked"][0]["flags"], [])
        code, d = run("sfx", "--screen", str(self.thud))
        self.assertIn("boomy", d["ranked"][0]["flags"])


def timed(words: str, at: float, step: float = 0.4) -> list[tuple[str, float]]:
    """Words said one every `step` seconds from `at`: (text, start)."""
    return [(wd, round(at + k * step, 3)) for k, wd in enumerate(words.split())]


class SttTest(unittest.TestCase):
    """stt on a --out folder whose whole-file transcript is already kept (free), then --recheck. The clips are
    transcribed by a stand-in that hears what `truth` says was said in the clip's span, with times from the clip's
    start, as the API gives them (nothing is sent)."""

    EXPECT = "Antes de pedir ajuda, ele parou e pensou no que pedir agora."

    def setUp(self):
        if not shutil.which("ffmpeg"):
            self.skipTest("ffmpeg not found")
        tmp = tempfile.TemporaryDirectory(prefix="audara-stt-test-", ignore_cleanup_errors=True)
        self.addCleanup(tmp.cleanup)
        self.out = Path(tmp.name)
        self.calls = []

    def prepare(self, expect: str, whole: list[tuple[str, float]], truth: list[tuple[str, float]], secs: float):
        """A take of `secs` s, stereo with its channels in opposite phase (mixed down, it cancels), the script, and
        the whole file's transcript (`whole`) kept as a paid run would have kept it."""
        self.truth = truth
        t = np.arange(int(secs * SR)) / SR
        x = (0.2 * np.sin(2 * np.pi * 180 * t)).astype(np.float32)
        self.audio = self.out / "audio" / "take.wav"
        self.audio.parent.mkdir(parents=True, exist_ok=True)
        self.audio.write_bytes(eleven.wav_bytes(eleven.to_pcm16(np.stack([x, -x], axis=1))))
        (self.out / "script.txt").write_text(expect + "\n", encoding="utf-8")
        words = []
        for wd, at in whole:
            words += [{"text": wd, "type": "word", "start": at, "end": round(at + 0.3, 3)},
                      {"text": " ", "type": "spacing", "start": round(at + 0.3, 3), "end": round(at + 0.4, 3)}]
        asha = eleven.sha256_file(self.audio)
        cache = self.out / "out" / "stt" / f"take.{asha[:12]}.{eleven.STT_MODEL}.json"
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps({"language_code": "por", "text": " ".join(wd for wd, _ in whole),
                                     "words": words}), encoding="utf-8")

    def stt(self, *extra):
        return ("stt", str(self.audio), "--expect", str(self.out / "script.txt"), "--out", str(self.out), *extra)

    def fake_transcribe(self, api, path, language, what):
        """A clip transcribed on its own hears what was said in its span, timed from its start."""
        import re
        import wave
        c0 = float(re.search(r"at ([\d.]+) s", what).group(1))
        with wave.open(str(path)) as wf:
            ch, n = wf.getnchannels(), wf.getnframes()
            pcm = np.frombuffer(wf.readframes(n), "<i2").reshape(-1, ch)
        self.calls.append((ch, int(np.abs(pcm).max()), language))
        said = [(wd, at - c0) for wd, at in self.truth if c0 <= at and at + 0.3 <= c0 + n / SR + 0.01]
        return {"language_code": "por", "text": " ".join(wd for wd, _ in said),
                "words": [{"text": wd, "type": "word", "start": round(at, 3), "end": round(at + 0.3, 3)}
                          for wd, at in said]}

    def portuguese(self):
        # the whole file's transcript drops the soft first word and reads the last "pedir" as "pediu"
        said = timed(self.EXPECT, 0.6)
        self.prepare(self.EXPECT, [(("pediu" if wd == "pedir" and at > 4 else wd), at) for wd, at in said[1:]],
                     said, 6.0)

    def test_comparison_comes_before_the_transcript(self):
        self.portuguese()
        code, text = run_text(*self.stt())
        self.assertEqual(code, 0, text)
        self.assertLess(text.index("Against"), text.index("Heard ("), text)
        self.assertIn('expected "Antes", heard ""', text)
        self.assertIn('expected "pedir", heard "pediu"', text)

    def test_recheck_prices_first_then_reads_each_clip_and_keeps_it(self):
        self.portuguese()
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                patch.object(eleven, "transcribe", self.fake_transcribe):
            code, d = run(*self.stt("--recheck"))
            self.assertEqual(code, eleven.CONFIRM, d)
            self.assertEqual(d["estimate"]["clips"], 2, d)  # (0-2.5 s and 3.1-6.0 s: apart, so two)
            self.assertGreaterEqual(d["estimate"]["credits"], 2)  # (each request is charged at least a credit)
            self.assertEqual(self.calls, [])
            code, d = run(*self.stt("--recheck", "--yes"))
            self.assertEqual(code, 0, d)
            self.assertEqual(len(self.calls), 2)
            for ch, peak, lang in self.calls:  # (the file's two channels, not a mix-down that cancels)
                self.assertEqual((ch, lang), (2, "por"))  # (held to the language the whole file had)
                self.assertGreater(peak, 1000)
            v = {r["expected"]: r["verdict"] for r in d["rechecks"]}
            self.assertEqual(v, {"Antes": "as written", "pedir": "as written"}, d["rechecks"])
            code, d = run(*self.stt("--recheck"))  # kept: no question, no call
            self.assertEqual(code, 0, d)
            self.assertEqual(len(self.calls), 2)
        self.assertFalse(list((self.out / "out" / "stt").glob("*.clip*")))

    def test_a_word_said_twice_is_found_in_its_place(self):
        # "go" said once only, though the script has it twice: the clip hears "lets now go home" too, whose "go" is
        # the other one; the clip of a take that does say both hears the first as written
        expect = "Lets go now go home and rest."
        for said, verdict in (("Lets now go home and rest.", "same"), (expect, "as written")):
            with self.subTest(said=said):
                self.calls.clear()
                truth = timed(said, 1.0)  # (the whole file heard the take with its first "go" left out)
                self.prepare(expect, truth if said != expect else truth[:1] + truth[2:], truth, 9.0)
                with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                        patch.object(eleven, "transcribe", self.fake_transcribe), \
                        patch.object(eleven, "keep_transcript", lambda path, j: None):  # (a cache write that fails)
                    code, d = run(*self.stt("--recheck", "--yes"))
                self.assertEqual(code, 0, d)
                self.assertEqual(len(self.calls), 1)
                self.assertEqual([(r["expected"], r["verdict"]) for r in d["rechecks"]], [("go", verdict)], d)

    def test_a_phrase_said_twice_is_read_at_its_own_time(self):
        # "go left now" twice, a word every quarter second; the whole file heard "right" in the first. A clip that
        # hears "straight" there, or "no straight" (its only "go ... now" the second, 0.75 s later), isn't credited
        # by the second "left": "other". A clip that hears both as written reads the first as written. And an extra
        # "straight" heard in "go home now" where the clip hears "go home home now" isn't read as left out: the
        # "home" after it is at the whole file's time for "home", the one before it isn't.
        expect = "Go left now, go left now."
        for script, whole, said, verdict in (
                (expect, "Go right now, go left now.", "Go straight now, go left now.", "other"),
                (expect, "Go right now, go left now.", "No straight now, go left now.", "other"),
                (expect, "Go right now, go left now.", expect, "as written"),
                ("Go home now.", "Go straight home now.", "Go home home now.", "other")):
            with self.subTest(said=said):
                self.calls.clear()
                self.prepare(script, timed(whole, 1.0, 0.25), timed(said, 1.0, 0.25), 9.0)
                with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                        patch.object(eleven, "transcribe", self.fake_transcribe), \
                        patch.object(eleven, "keep_transcript", lambda path, j: None):  # (each said its own way)
                    code, d = run(*self.stt("--recheck", "--yes"))
                self.assertEqual(code, 0, d)
                self.assertEqual([r["verdict"] for r in d["rechecks"]], [verdict], d["rechecks"])

    def test_a_last_word_is_read_at_its_own_time(self):
        # The script's last word, "home", heard "slow" at 3.60 s in a take whose music runs on after it: the clip
        # hears "home" earlier, at 2.65 s, and "straight" at 3.60 s. The "home" after "go" isn't where the whole file
        # heard the difference: "other". A clip that hears "home" at 3.60 s reads it as written.
        whole = [("We", 2.0), ("go", 2.3), ("slow", 3.6)]
        for truth, verdict in (([("We", 2.0), ("go", 2.3), ("home", 2.65), ("straight", 3.6)], "other"),
                               ([("We", 2.0), ("go", 2.3), ("home", 3.6)], "as written")):
            with self.subTest(truth=truth):
                self.calls.clear()
                self.prepare("We go home.", whole, truth, 9.0)
                with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                        patch.object(eleven, "transcribe", self.fake_transcribe), \
                        patch.object(eleven, "keep_transcript", lambda path, j: None):
                    code, d = run(*self.stt("--recheck", "--yes"))
                self.assertEqual(code, 0, d)
                self.assertEqual([r["verdict"] for r in d["rechecks"]], [verdict], d["rechecks"])

    def test_a_clip_that_hears_neither_reading_decides_nothing(self):
        # an extra word heard ("um") where the clip hears another ("er"), and a word dropped ("will") where the clip
        # hears another in its place ("might"): neither reading has evidence, so "other", not a verdict by default
        might = timed("We might stop here.", 2.0)  # (the whole file heard it with "might" left out)
        for expect, whole, truth in (("We stop here.", timed("We um stop here.", 2.0), timed("We er stop here.", 2.0)),
                                     ("We will stop here.", might[:1] + might[2:], might)):
            with self.subTest(expect=expect):
                self.calls.clear()
                self.prepare(expect, whole, truth, 9.0)
                with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                        patch.object(eleven, "transcribe", self.fake_transcribe):
                    code, d = run(*self.stt("--recheck", "--yes"))
                self.assertEqual(code, 0, d)
                self.assertEqual([r["verdict"] for r in d["rechecks"]], ["other"], d["rechecks"])

    def test_a_word_too_far_to_place_is_not_bought(self):
        # the first word dropped after a minute of music: it lies anywhere in that minute
        expect = "Antes de pedir ajuda."
        self.prepare(expect, timed("de pedir ajuda.", 60.0), timed(expect, 59.6), 62.0)
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                patch.object(eleven, "transcribe", self.fake_transcribe):
            code, text = run_text(*self.stt("--recheck", "--yes"))
            jcode, d = run(*self.stt("--recheck", "--yes"))
        self.assertEqual(code, 0, text)
        self.assertEqual(self.calls, [])
        self.assertIn("too long to place it in a clip", text)
        self.assertEqual(jcode, 0, d)  # (and in the JSON, with its reason)
        self.assertEqual([(r["expected"], r["verdict"]) for r in d["rechecks"]], [("Antes", "not rechecked")])
        self.assertIn("too long to place it in a clip", d["rechecks"][0]["why"])

    def test_a_clip_that_would_be_the_whole_file_is_not_bought(self):
        expect = "Antes de pedir ajuda."
        self.prepare(expect, timed("de pedir ajuda.", 0.5), timed(expect, 0.1), 2.0)
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "eval-fake-key-0f3a9c"}), \
                patch.object(eleven, "transcribe", self.fake_transcribe):
            code, text = run_text(*self.stt("--recheck", "--yes"))
            jcode, d = run(*self.stt("--recheck", "--yes"))
        self.assertEqual(code, 0, text)
        self.assertEqual(self.calls, [])
        self.assertIn("would be the whole recording", text)
        self.assertEqual([r["verdict"] for r in d["rechecks"]], ["not rechecked"], d)

    def test_recheck_needs_an_expected_text(self):
        self.portuguese()
        code, d = run("stt", str(self.audio), "--out", str(self.out), "--recheck")
        self.assertEqual(code, eleven.USAGE, d)


class RecheckWindowsTest(unittest.TestCase):
    """The clips --recheck buys: merged where they overlap, a long run of differences cut so no clip passes
    RECHECK_MAX_S and none overlaps another (together, never more than the file)."""

    def test_long_chain_is_cut(self):
        diffs = [{"span": [float(t), float(t) + 0.3]} for t in np.arange(2.0, 30.0, 2.0)]
        wins, long = eleven.recheck_windows(diffs, 32.0)
        self.assertEqual(long, [])
        self.assertGreater(len(wins), 1)
        self.assertEqual(sorted(k for c in wins for k in c[2]), list(range(len(diffs))))
        for c in wins:
            self.assertLessEqual(c[1] - c[0], eleven.RECHECK_MAX_S + 1e-9, wins)
            for k in c[2]:
                self.assertTrue(c[0] <= diffs[k]["span"][0] and diffs[k]["span"][1] <= c[1], (c, diffs[k]))
        for x, y in zip(wins, wins[1:]):
            self.assertLessEqual(x[1], y[0] + 1e-9, wins)
        self.assertLessEqual(sum(c[1] - c[0] for c in wins), 32.0)

    def test_apart_and_close(self):
        wins, long = eleven.recheck_windows([{"span": [1.0, 1.2]}, {"span": [2.0, 2.3]}, {"span": [9.0, 9.4]},
                                             {"span": [12.0, 20.0]}], 30.0)
        self.assertEqual([(round(c[0], 3), round(c[1], 3), c[2]) for c in wins],
                         [(0.0, 3.8, [0, 1]), (7.5, 10.9, [2])])
        self.assertEqual(long, [3])  # (its own clip would be 11 s)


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
            paid = lambda: sum(json.loads(x)["paid"] for x in mock.LOG.read_text(encoding="utf-8").splitlines())
            script.write_text("A first line, said once.\n\nAnd a second one now.\n", encoding="utf-8")
            with wav_path.open("rb"):
                code, text = run_text("tts", str(script), "--out", str(out), "--voice", VOICE, "--yes")
            self.assertEqual(code, eleven.ERROR, text)
            self.assertIn("preview --stop", text)
            self.assertEqual(wav_path.read_bytes(), before)
            spent = paid()
            code, d = run("tts", str(script), "--out", str(out), "--voice", VOICE, "--yes")  # released: no new take
            self.assertEqual(code, 0, d)
            self.assertNotEqual(wav_path.read_bytes(), before)
            self.assertEqual(paid(), spent)  # (the takes the failed run paid for are the ones used)

if __name__ == "__main__":
    unittest.main()
