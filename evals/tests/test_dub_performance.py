# /// script
# requires-python = ">=3.11"
# dependencies = ["anyascii>=0.3,<1", "numpy>=2.0,<3", "pillow>=10.1,<13", "scipy>=1.13,<2", "soundfile>=0.12,<1"]
# ///
"""What dub.py gives an agent to direct a dub with, offline: uv run evals/tests/test_dub_performance.py.

LookTest, on small projects made here (tones for voices, a test pattern for the picture): `look` finds, on the sound,
a voice that stops while the original goes on, a pause in the wrong place between ends that match, and a pause inside
a sentence timed as one word; it raises none of them as an issue; it reads a dialogue made by a project's own tool,
with no job; it takes frames only from a video as long as this one, and draws sound and frames on one clock up to its
end. A word anchored to a moment of the picture is
never heard before it, whether it is cut out, moves with its sentence or is read faster, and what can't be moved, or
is left out of the video with its sentence, is an open issue.

ScriptTest, against evals/mocks/elevenlabs.py, served in-process: a dub's own script (dub.txt) buys only what it
changes and is what the dub's subtitles say, the translation staying what the original voice's subtitles say; takes
come back compared; the paragraph the voice was tested on is rewritten with no second test; a take, new words or a
test that would leave no room to check the track is refused without stopping the language; verify says when the subtitles aren't the placed voice's. MockTest: the mock transcribes the audio it is sent. Needs ffmpeg, uv and bun; no paid call. About a
minute."""
import argparse
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

import numpy as np
import soundfile as sf

REPO = Path(__file__).resolve().parents[2]
SK = REPO / "skills" / "soundtrack" / "scripts"
sys.dont_write_bytecode = True
SR = 48000


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


dub = load("audara_dub_performance", SK / "dub.py")


def put(p: Path, o) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(o, ensure_ascii=False), encoding="utf-8")


def sound(spans, total: float) -> np.ndarray:
    x = np.zeros(int(total * SR), np.float32)
    tone = (0.1 * np.sin(2 * np.pi * 220 * np.arange(len(x)) / SR)).astype(np.float32)
    for a, b in spans:
        x[int(a * SR):int(b * SR)] = tone[int(a * SR):int(b * SR)]
    return x


def timed(text: str, spans) -> list[dict]:
    """The text's words, each at its span."""
    ws = text.split()
    assert len(ws) == len(spans), (ws, spans)
    return [{"w": w, "start": a, "end": b} for w, (a, b) in zip(ws, spans)]


@unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
class LookTest(unittest.TestCase):
    LEN = 14.0

    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="audara-look-", ignore_cleanup_errors=True)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.v = self.root / "videos" / "v"
        cwd = os.getcwd()
        os.chdir(self.root)
        self.addCleanup(os.chdir, cwd)

    def original(self, lines: list[tuple[str, list]], who=()) -> None:
        """A video whose narration says each line's words at their spans, mixed and recorded as mix.py does."""
        v = self.v
        (v / "audio").mkdir(parents=True)
        sf.write(str(v / "audio" / "narration.wav"), sound([s for _, sp in lines for s in sp], self.LEN), SR)
        sf.write(str(v / "audio" / "mix.wav"), np.zeros((int(self.LEN * SR), 2), np.float32), SR)
        put(v / "video.json", {"fps": 30, "duration": self.LEN, "audio": "audio/mix.wav"})
        put(v / "data" / "words.json", {"lines": [
            {"text": t, "words": timed(t, sp), **({"who": who[i]} if who else {})} for i, (t, sp) in enumerate(lines)]})
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": "audio/narration.wav"},
            "resolved": {"duration": self.LEN, "voice": [{"file": "videos/v/audio/narration.wav", "at": 0, "end": self.LEN}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": 0}}}})

    def take(self, code: str, lines: list[tuple[str, list]], anchors: str = "", spans=None) -> dict:
        """A dub's take that says each line's words at their spans (in the take), placed."""
        d = self.v / "dub" / code
        text = "\n\n".join(t for t, _ in lines) + "\n"
        (self.v / "languages" / code).mkdir(parents=True, exist_ok=True)
        (self.v / "languages" / code / "narration.txt").write_text(text, encoding="utf-8")
        (d / "audio").mkdir(parents=True, exist_ok=True)
        sf.write(str(d / "audio" / "narration.wav"), sound(spans or [s for _, sp in lines for s in sp], self.LEN), SR)
        put(d / "data" / "words.json", {"lines": [{"text": t, "words": timed(t, sp)} for t, sp in lines]})
        (d / "anchors.tsv").write_text(anchors, encoding="utf-8")
        return dub.cmd_place(argparse.Namespace(video="v", lang=code, force=True))

    def look(self, **kw) -> dict:
        a = {"video": "v", "lang": None, "lines": None, "t_from": None, "t_to": None, "every": dub.LOOK_EVERY, "picture": None}
        return dub.cmd_look(argparse.Namespace(**{**a, **kw}))

    def film(self, name: str, secs: float) -> None:
        out = self.root / "out" / "v"
        out.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"testsrc=s=160x90:r=30:d={secs}",
                        "-pix_fmt", "yuv420p", str(out / name)], check=True)

    def test_a_voice_that_stops_early_is_shown_and_never_an_issue(self):
        self.original([("Um dois tres quatro.", [(1, 2), (2, 3), (3, 4), (4, 5)]), ("Fim.", [(8, 9)])])
        rec = self.take("en", [("One two.", [(0.2, 1.2), (1.2, 2.2)]), ("End.", [(3, 4)])])
        self.assertEqual(rec["issues"], [])
        r = self.look(lang="en")
        f = r["lines"][0]
        self.assertAlmostEqual(f["ends"], -2.0, delta=0.05)
        self.assertAlmostEqual(f["quiet"][0], 3.0, delta=0.05)
        self.assertAlmostEqual(f["quiet"][1], 5.0, delta=0.05)
        self.assertEqual(r["furthest"][0], 1)
        self.assertLess(dub.differs(r["lines"][1]), 0.1)
        self.assertEqual(dub.read_json(self.v / "dub" / "en" / "placement.json")["issues"], [])
        # (drawn with no picture, it is measured, not seen)
        looked = dub.read_json(self.v / "dub" / "en" / "look.json")
        self.assertEqual((looked["drawn"], looked["voice_sha256"]), ([], dub.sha256(self.v / "dub/en/audio/voice.wav")))
        self.assertTrue(any("no picture" in n for n in r["notes"]) and r["picture"] is None and r["sheets"], r)

    def test_ends_that_match_dont_hide_a_pause_in_the_wrong_place(self):
        self.original([("Olha agora isto.", [(1, 2), (4, 5), (5, 6)])])  # speaks, waits two seconds, speaks
        self.take("en", [("Look at this.", [(0, 1), (1, 2), (4, 5)])])  # says most of it before the wait
        f = self.look(lang="en")["lines"][0]
        self.assertLess(max(abs(f["starts"]), abs(f["ends"])), 0.05)
        self.assertAlmostEqual(f["over"][0], 2.0, delta=0.05)  # speaks where the original waits
        self.assertAlmostEqual(f["quiet"][0], 4.0, delta=0.05)  # and is quiet where it goes on
        self.assertGreater(dub.differs(f), 0.9)

    def test_a_sentence_timed_as_one_word_is_measured_on_its_sound(self):
        self.original([("Um dois tres.", [(1, 2.5), (2.5, 4), (4, 5.5)])])
        ja = "そこまでいかなくてもバランスが完全に崩れてしまうかもしれません。"
        self.take("ja", [(ja, [(0, 4.5)])], spans=[(0, 1.5), (3.0, 4.5)])  # its one word covers a pause
        r = self.look(lang="ja", lines="1")
        self.assertEqual(len(r["lines"][0]["dub"]), 2)
        self.assertAlmostEqual(r["lines"][0]["quiet"][0], 2.5, delta=0.05)
        self.assertTrue(any("timed as one" in n for n in r["notes"]), r["notes"])

    def test_a_projects_own_dialogue_is_seen_with_no_job(self):
        self.original([("Oi.", [(1, 2)]), ("Tudo bem?", [(3, 3.5), (3.5, 4)])], who=("ana", "bruno"))
        d = self.v / "dub" / "es"
        (d / "audio").mkdir(parents=True)
        sf.write(str(d / "audio" / "voice.wav"), sound([(1, 2), (3, 3.4)], self.LEN), SR)
        put(d / "data" / "words-placed.json", {"lines": [{"text": "Hola.", "words": timed("Hola.", [(1, 2)])},
                                                         {"text": "Bien?", "words": timed("Bien?", [(3, 3.4)])}]})
        r = self.look(lang="es")
        self.assertEqual([f["who"] for f in r["lines"]], ["ana", "bruno"])
        self.assertAlmostEqual(r["lines"][1]["ends"], -0.6, delta=0.05)

    def test_frames_come_from_a_video_as_long_as_this_one(self):
        self.original([("Um.", [(1, 2)]), ("Dois.", [(6, 7)])])
        self.film("v-draft.mp4", self.LEN + 2)  # an older cut
        r = self.look()
        self.assertTrue(r["picture"] is None and any("as long as the video" in n for n in r["notes"]), r)
        self.film("v-draft-2.mp4", self.LEN)
        r = self.look()  # the original alone: every line, before anything is translated
        self.assertEqual((r["picture"], r["shown"]), ("out/v/v-draft-2.mp4", [1, 2]))
        self.assertTrue(all((self.root / s).is_file() for s in r["sheets"]) and r["sheets"])
        self.assertGreater(len(list((self.root / "out/v/dub/frames").glob("*/*.jpg"))), 5)
        self.take("en", [("One.", [(0, 1)]), ("Two.", [(2, 3)])])
        self.look(lang="en", lines="2")
        self.assertEqual(dub.read_json(self.v / "dub/en/look.json")["drawn"], [2])
        self.look(lang="en", lines="1")
        self.assertEqual(dub.read_json(self.v / "dub/en/look.json")["drawn"], [1, 2])
        r = self.look(lang="en", t_from="5.5", t_to="7.5", every=0.25)
        self.assertEqual(r["shown"], [2])
        for bad in ({"lines": "3"}, {"lines": "2-1"}, {"t_from": "9", "t_to": "8"}, {"every": 0.0}):
            with self.assertRaises(dub.Fail):
                self.look(lang="en", **bad)

    def test_what_was_looked_at_is_this_voice_on_this_picture(self):
        self.film("v.mp4", self.LEN)
        self.original([("Um.", [(1, 2)]), ("Dois.", [(6, 7)])])
        self.take("en", [("One.", [(0, 1)]), ("Two.", [(2, 3)])])
        v = dub.Video("v")
        lang, state = dub.Lang(v, "en"), lambda: dub.looked_at(v, dub.Lang(v, "en"), dub.Original(v))
        self.assertIsNone(state())
        other = self.root / "out/v/dub/frames/not-ours"
        other.mkdir(parents=True)
        self.look(lang="en", lines="2")
        self.assertEqual(state(), [2])
        (lang.v.root / "out/v/v.mp4").unlink()  # (the same voice, another render)
        self.film("v.mp4", self.LEN - 0.04)
        self.assertIsNone(state())
        self.look(lang="en", lines="1")
        self.assertEqual(state(), [1])
        self.assertEqual(sorted(len(x.name) for x in other.parent.iterdir()), [8, 12])  # its old frames, nobody else's

    def test_both_voices_spans_and_the_videos_clock(self):
        self.original([("Um.", [(1, 2)]), ("Agora isto.", [(7, 8), (8, 9)])])
        d = self.v / "dub" / "en"
        (d / "audio").mkdir(parents=True)
        sf.write(str(d / "audio" / "voice.wav"), sound([(1, 2), (4, 5), (8, 9)], self.LEN), SR)
        put(d / "data" / "words-placed.json", {"lines": [{"text": "One.", "words": timed("One.", [(1, 2)])},
                                                         {"text": "Now this.", "words": timed("Now this.", [(4, 5), (8, 9)])}]})
        r = self.look(lang="en", t_from="3.5", t_to="5.5")  # (it speaks there, long before the original's line)
        self.assertEqual(r["shown"], [2])
        self.assertFalse(any("CLOCK" in n for n in r["notes"]))
        put(self.v / "video.json", {"fps": 30, "duration": self.LEN + 2, "audio": [{"file": "audio/mix.wav", "at": 2, "from": 0, "dur": self.LEN}]})
        self.assertTrue(any("2.00 s later" in n for n in self.look(lang="en")["notes"]))

    def test_pace_is_what_is_said_against_that_speakers_own(self):
        o = [{"start": i * 2.0, "end": i * 2.0 + 1, "who": who, "words": [{"w": "Sim", "start": i * 2.0, "end": i * 2.0 + 1}]}
             for i, who in enumerate(("ana", "ana", "bruno", "bruno"))]
        d = [{**l, "words": [{**l["words"][0], "w": w, "spoken": sp}]} for l, w, sp in zip(o, ("Yes", "Yes", "Certainly", "Certainly"),
             ("[realizing something, slowly] Yes", "Yes", "Certainly", "Certainly"))]
        self.assertEqual([f["pace"] for f in dub.voices(o, None, d, None)], [1.0] * 4)

    def heard_at(self, word: str, code: str = "en") -> float:
        doc = dub.read_json(self.v / "dub" / code / "data" / "words-placed.json")
        return next(w["start"] for l in doc["lines"] for w in l["words"] if w["w"].startswith(word))

    def test_a_strip_keeps_one_clock_to_the_videos_end(self):
        from PIL import Image
        self.film("v.mp4", self.LEN)
        self.original([("Um dois.", [(1, 2), (2, 3)]), ("Tres.", [(4, 5)]), ("Fim agora.", [(11, 12), (12.5, 13)])])
        r = self.look(lines="1-2")
        with Image.open(self.root / r["sheets"][0]) as im:
            one = im.height
        r = self.look(lines="3")
        with Image.open(self.root / r["sheets"][0]) as im:
            self.assertEqual(im.height, one)  # (two neighbours take the one row a line alone takes)
            y = 26 + 20 + 112 + 20 - 4  # inside the level's band, under a 200 x 112 frame
            at = lambda t: 8 + int((t - 10.6) / 12 * 1600)  # noqa: E731 (the row runs on from 10.6 s, past the end)
            blue = lambda t: im.getpixel((at(t), y))[2] - im.getpixel((at(t), y))[0] > 60  # noqa: E731
            self.assertEqual([blue(t) for t in (11.1, 11.9, 12.25, 12.6, 12.9, 13.3, 16, 20)],
                             [True, True, False, True, True, False, False, False])
            self.assertEqual(im.convert("L").getpixel((at(16), 26 + 20 + 50)), 255)  # no frame past the end

    def test_a_stretch_is_drawn_whole_and_ends_with_the_video(self):
        from PIL import Image
        self.film("v-draft.mp4", self.LEN)
        self.original([("Um.", [(1, 2)]), ("Dois tres.", [(11, 11.5), (12.05, 12.42)]), ("Fim.", [(12.7, 13.5)])])
        height = lambda r: Image.open(self.root / r["sheets"][0]).height  # noqa: E731
        one = height(self.look(t_from="0", t_to="12"))
        self.assertGreater(height(self.look(t_from="0", t_to="12.5")), one)  # (half a second is said past the first row)
        self.film("v.mp4", 12.0)  # the final render ends before the mix does: what is said after it isn't in the video
        r = self.look(t_from="10.6")
        self.assertEqual([len(f["original"]) for f in r["lines"]], [1, 1, 0])
        with Image.open(self.root / r["sheets"][0]) as im:
            blue = lambda t: im.getpixel((8 + int((t - 10.6) / 12 * 1600), 26 + 20 + 112 + 20 - 4))  # noqa: E731
            self.assertEqual([blue(t)[2] - blue(t)[0] > 60 for t in (11.25, 12.2, 13)], [True, False, False])

    def test_a_word_waits_for_the_picture(self):
        self.original([("Este aqui modelo.", [(1, 2), (2, 3), (3, 4)]), ("Fim.", [(9, 10)])])
        # a pause before it: cut out and heard on its moment, the words before it where the line starts
        rec = self.take("en", [("Here it is.", [(0, 0.5), (1.0, 1.5), (1.5, 2.0)]), ("End.", [(3, 4)])], "1\t@4.5\tit\n")
        self.assertEqual(rec["issues"], [])
        self.assertAlmostEqual(self.heard_at("Here"), 1.0, delta=0.01)
        self.assertAlmostEqual(self.heard_at("it"), 4.5, delta=0.01)
        # m:ss, and no pause: the whole sentence moves with it
        rec = self.take("en", [("Here it is.", [(0, 0.5), (0.5, 1.0), (1.0, 1.5)]), ("End.", [(3, 4)])], "1\t@0:04.5\tit\n")
        self.assertEqual(rec["issues"], [])
        self.assertAlmostEqual(self.heard_at("it"), 4.5, delta=0.01)

    def test_a_faster_read_doesnt_bring_it_forward(self):
        # the word sits 3 s into a sentence read faster to end in time: at 1.08x it would be heard 0.2 s early
        self.original([("Este aqui modelo.", [(1, 2), (2, 3), (3, 4)]), ("Fim.", [(6.0, 7)])])
        rec = self.take("en", [("Here it is.", [(0, 1.5), (1.5, 3.0), (3.0, 5.0)]), ("End.", [(6, 7)])], "1\t@4\tis\n")
        self.assertGreater(rec["pieces"][0]["tempo"], 1.0)
        self.assertGreaterEqual(self.heard_at("is"), 4 - 0.01)
        # nor does the 0.25 s a sentence may start early by
        rec = self.take("en", [("Here it is.", [(0, 0.5), (0.5, 1.0), (1.0, 5.2)]), ("End.", [(6, 7)])], "1\t@1\tHere\n")
        self.assertEqual(rec["pieces"][0]["lead"], 0)
        self.assertGreaterEqual(self.heard_at("Here"), 1.0)

    def test_an_anchored_word_left_out_with_a_sentence_is_said(self):
        # the final render ends after the name; the adapted line says the name in its second sentence, which goes with
        # the one the video doesn't play
        self.film("v.mp4", 4.0)
        self.original([("Quem vence e Ana. Parabens!", [(1, 1.4), (1.4, 1.8), (1.8, 2), (2, 3), (5, 6)])])
        said = [("The winner is... Ana, congratulations!", [(0, 0.3), (0.3, 0.7), (0.7, 1), (1.6, 2), (2, 3)])]
        for anchor in ("1\t@2\tAna\n", "1\tAna\tAna\n"):
            rec = self.take("en", said, anchor)
            self.assertTrue(any("isn't in the dub" in x for x in rec["issues"]), rec["issues"])
            self.assertTrue(any("Ana, congratulations!" in x for x in rec["notes"]), rec["notes"])
        rec = self.take("en", said, "1\t@5\tAna\n")  # (nor is its moment in the video)
        self.assertEqual(rec["issues"], [])
        rec = self.take("en", [("The winner is Ana. Congratulations!", [(0, 0.3), (0.3, 0.7), (0.7, 1), (1, 2), (3, 4)])],
                        "1\t@2\tAna\n")
        self.assertEqual(rec["issues"], [])
        self.assertAlmostEqual(self.heard_at("Ana"), 2, delta=0.02)

    def test_what_cant_wait_is_said(self):
        # two sentences said in one breath: the second can't be moved alone, and is heard before its moment
        self.original([("Um dois. Tres.", [(1, 2), (2, 3), (5, 6)]), ("Fim.", [(9, 10)])])
        rec = self.take("en", [("One two. Three.", [(0, 1), (1, 2), (2, 3)]), ("End.", [(5, 6)])], "1\t@5\tThree\n")
        self.assertTrue(any("before the moment it waits for" in x for x in rec["issues"]), rec["issues"])
        # a word inside a run timed as one: where it is heard isn't known, and it isn't claimed
        rec = self.take("ja", [("これは模型です。", [(0, 2)]), ("終わり。", [(5, 6)])], "1\t@4\t模型\n")
        self.assertTrue(any("timed as one" in x for x in rec["issues"]), rec["issues"])
        self.assertEqual(rec["anchors"], [])


@unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
class MockTest(unittest.TestCase):
    def test_the_mock_transcribes_what_it_is_sent(self):
        """What a session's runs rest on: a second language, a sentence moved, read faster and at another level, one cut."""
        mock = load("audara_mock_elevenlabs_listen", REPO / "evals/mocks/elevenlabs.py")
        said = {}
        for i, t in enumerate(("Nuestro viaje empieza aquí. Este es el borde del espacio.", "Unsere Reise beginnt hier. Das ist der Rand.")):
            y, _, words = mock.synth_tts(t, i)
            mock.keep_said(y, words)
            said[t[:2]] = y, words
        de, words = said["Un"]
        cut = int((words[3][2] + words[4][1]) / 2 * mock.SR)  # (in the pause between its two sentences)
        faster = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(mock.SR), "-ac", "1", "-i", "-", "-af",
                                 "atempo=1.06", "-f", "f32le", "-"], input=de[cut:].tobytes(), capture_output=True, check=True)
        track = np.zeros(9 * mock.SR, np.float32)
        for at, x in ((1.0, 0.4 * np.frombuffer(faster.stdout, np.float32)), (5.0, de[:cut])):  # (the second one first)
            track[int(at * mock.SR):int(at * mock.SR) + len(x)] += x
        got = mock.listen(track)
        self.assertEqual(" ".join(w for w, _, _ in got), "Das ist der Rand. Unsere Reise beginnt hier.")
        self.assertAlmostEqual(got[4][1], 5.0 + words[0][1], delta=0.03)
        self.assertEqual(mock.listen(np.zeros(mock.SR, np.float32)), [])
        self.assertEqual(mock.detect("Sie zittert über tausend Mal pro Sekunde, jede Sekunde."), "deu")
        self.assertEqual(mock.listen(mock.synth_tts("Etwas ganz anderes steht hier.", 9)[0]), [])


SCRIPT = ["Our journey begins here, a hundred kilometers above the surface. This is the edge of space.",
          "Put it all together, and this is our planet."]
ES = ["Nuestro viaje empieza aquí, a cien kilómetros sobre la superficie. Este es el borde del espacio.",
      "Júntalo todo, y este es nuestro planeta."]
SPOKEN = [ES[0], "Ahora júntalo todo: ahí lo tienes, nuestro planeta."]
TESTED = "Aquí empieza nuestro viaje, a cien kilómetros sobre la superficie. Este es el borde del espacio."
KEY, VOICE = "eval-fake-key-0f3a9c", "lLMLgpFODM2KlxUSCdcI"


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("uv") and shutil.which("bun"), "needs ffmpeg, uv and bun")
class ScriptTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="audara-dub-script-", ignore_cleanup_errors=True)
        cls.addClassCleanup(tmp.cleanup)
        cls.tmp = Path(tmp.name)
        cls.mock = mock = load("audara_mock_elevenlabs_performance", REPO / "evals/mocks/elevenlabs.py")
        mock.WORK, mock.LOG = cls.tmp / "mock", cls.tmp / "mock" / "log.jsonl"
        mock.LOG.parent.mkdir(parents=True)
        os.environ["MOCK_KEY"] = KEY
        server = ThreadingHTTPServer(("127.0.0.1", 0), mock.H)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.env = {**os.environ, "ELEVENLABS_API_KEY": KEY, "PYTHONIOENCODING": "utf-8",
                   "ELEVENLABS_BASE_URL": f"http://127.0.0.1:{server.server_address[1]}"}
        cls.root = cls.tmp / "proj"
        v = cls.v = cls.root / "videos" / "demo"
        (v / "audio").mkdir(parents=True)
        t = np.arange(24 * SR) / SR
        music = (0.1 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)
        sf.write(v / "audio" / "music.wav", np.stack([music, music], 1), SR, subtype="PCM_16")
        put(v / "video.json", {"fps": 30, "duration": 24, "audio": "audio/mix.wav"})
        (v / "script.txt").write_text("\n\n".join(SCRIPT) + "\n", encoding="utf-8")
        cls.run_(["uv", "run", "--quiet", str(SK / "eleven.py"), "tts", "videos/demo/script.txt", "--video", "demo",
                  "--voice", VOICE, "--yes"])
        put(v / "mix.json", {"kind": "calm", "voice": "audio/narration.wav",
                             "music": {"file": "audio/music.wav", "under_voice": 14, "fade_out": 2}})
        cls.run_(["uv", "run", "--quiet", str(SK / "mix.py"), "build", "--video", "demo"])
        (v / "languages" / "es").mkdir(parents=True)
        (v / "languages" / "es" / "narration.txt").write_text("\n\n".join(ES) + "\n", encoding="utf-8")

    @classmethod
    def run_(cls, args: list[str], ok=(0,)) -> subprocess.CompletedProcess:
        r = subprocess.run(args, cwd=cls.root, env=cls.env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if ok is not None and r.returncode not in ok:
            raise AssertionError(f"{args[:6]} exited {r.returncode}:\n{r.stdout}\n{r.stderr}")
        return r

    def dub(self, *args, ok=(0,)) -> dict:
        r = self.run_(["uv", "run", "--quiet", str(SK / "dub.py"), args[0], "--video", "demo", *args[1:], "--json"], ok)
        return {**json.loads(r.stdout.strip().splitlines()[-1]), "said": r.stderr}

    def subs(self, *args) -> str:
        self.run_(["bun", str(SK / "subtitles.ts"), "--video", "demo", "--lang", "es", *args])
        f = Path(args[args.index("--out") + 1]) if "--out" in args else self.v / "languages/es/subtitles.es.srt"
        return " ".join((f if f.is_absolute() else self.root / f).read_text(encoding="utf-8").split())

    def paid(self) -> int:
        return sum(1 for l in self.mock.LOG.read_text(encoding="utf-8").splitlines()
                   if json.loads(l).get("paid") and json.loads(l).get("status") == 200)

    def verified(self, *want) -> dict:
        row = self.dub("verify", "--langs", "es", ok=(0, 1))["rows"][0]
        for part in want:
            self.assertTrue(any(part in x for x in row["diagnostics"] + row["checked"]), (part, row))
        return row

    def test_a_dubs_own_script(self):
        self.dub("plan", "--from", "en", "--langs", "es", "--approve", "yes", "--cap", "4000")
        self.dub("speak", "--lang", "es", "--test", "1")
        self.mock.STATE["tts_texts"][:] = [ES[0]]
        self.assertTrue(self.dub("hear", "--lang", "es", "--test", "1")["pass"])
        self.dub("speak", "--lang", "es")
        self.dub("place", "--lang", "es")
        self.dub("mix", "--lang", "es")
        self.assertIn("Júntalo todo, y este", self.subs())
        self.verified("not seen against the picture", "its subtitles say what the placed voice says")
        translation = (self.v / "languages/es/narration.txt").read_bytes()

        # the dub departs from the translation in one paragraph: only that one is bought
        own = self.v / "dub/es/dub.txt"
        own.write_text(SPOKEN[0] + "\n", encoding="utf-8")
        self.assertIn("one paragraph per line", self.dub("speak", "--lang", "es", ok=(2,))["message"])
        own.write_text("\n\n".join(SPOKEN) + "\n", encoding="utf-8")
        self.assertIn("speak", self.dub("status")["rows"][0]["next"])
        before = self.paid()
        self.dub("speak", "--lang", "es")
        self.assertEqual(self.paid(), before + 1)
        self.dub("place", "--lang", "es")
        self.dub("mix", "--lang", "es")
        self.assertIn("look", self.dub("status")["rows"][0]["next"])  # (before the paid transcription)
        self.dub("look", "--lang", "es")
        self.assertTrue(self.dub("status")["rows"][0]["next"].startswith("hear"))
        # the subtitles made before it are named, then follow the script; the original voice's keep the translation
        row = self.verified("isn't what subtitles.ts writes for the voice as placed now", "look had no picture to draw")
        self.assertEqual(row["fails"], [])
        self.assertIn("ahí lo tienes", self.subs())
        self.verified("its subtitles say what the placed voice says")
        self.assertIn("ahí lo tienes", self.subs("--on", "dub", "--out", "out/demo/dub.srt"))
        over = self.subs("--on", "original", "--out", "out/demo/original.srt")
        self.assertIn("Júntalo todo, y este", over)
        self.assertNotIn("ahí lo tienes", over)
        self.assertEqual((self.v / "languages/es/narration.txt").read_bytes(), translation)
        r = self.run_(["bun", str(SK / "subtitles.ts"), "--video", "demo", "--lang", "es", "--out", "videos/demo/dub/es/dub.txt"], None)
        self.assertNotEqual(r.returncode, 0)  # (never written over)
        # a short of the dub is cut from the voice placed from it
        r = self.run_(["bun", str(REPO / "skills/shorts/scripts/shorts.ts"), "snap", "--video", "demo", "--lang", "es",
                       "--from", "1", "--to", "6"])
        self.assertIn("dub/es/dub.txt", r.stdout)

        # the paragraph the voice was tested on is directed again like any other: no second test to pay
        spoken = [TESTED, SPOKEN[1]]
        own.write_text("\n\n".join(spoken) + "\n", encoding="utf-8")
        self.assertTrue(self.dub("status")["rows"][0]["next"].startswith("speak"))
        before = self.paid()
        self.dub("speak", "--lang", "es")
        self.assertEqual(self.paid(), before + 1)

        # takes come back compared, the kept one among them, made or already there
        before = self.paid()
        for bought in (1, 0):
            j = self.dub("speak", "--lang", "es", "--block", "2", "--takes", "2")
            self.assertEqual(self.paid(), before + 1)
            self.assertEqual([x["take"] for x in j["takes_report"]], [1, 2])
            self.assertEqual([bool(x.get("block_file")) for x in j["takes_report"]], [True, False])
            self.assertGreater(j["original_s"], 1)
            self.assertIn("(kept now)", j["said"])
        # the same words in another take: placed at other times, the subtitles are out of date
        self.dub("speak", "--lang", "es", "--block", "2", "--pick", "2")
        (self.v / "dub/es/anchors.tsv").write_text("2\t@11\tplaneta\n", encoding="utf-8")
        self.dub("place", "--lang", "es")
        self.dub("mix", "--lang", "es")
        self.verified("isn't what subtitles.ts writes", "not seen against the picture")

        # one more take that would leave nothing to check the track with: refused, and the language goes on
        jf = self.v / "dub/job.json"
        job = json.loads(jf.read_text(encoding="utf-8"))
        spent = sum(float(e.get("billed") or 0) for e in job["ledger"])
        job["languages"]["es"]["share"] = spent + 140  # (the transcription is 132: 24 s at 330 a minute)
        put(jf, job)
        before = self.paid()
        self.assertIn("not made", self.dub("speak", "--lang", "es", "--block", "2", "--takes", "3", ok=(5,))["message"])
        self.assertEqual(self.paid(), before)
        # nor other words, while the ones it has can still be checked
        own.write_text(spoken[0] + "\n\nY ahora júntalo todo: ahí lo tienes, nuestro planeta.\n", encoding="utf-8")
        self.assertIn("not made", self.dub("speak", "--lang", "es", ok=(5,))["message"])
        self.verified("it can't be made for the placed voice")  # (never passed over for the original's voice)
        # nor the tested paragraph's, by either door, nor a test of what is there already
        own.write_text("\n\n".join([TESTED.replace("cien", "unos cien"), SPOKEN[1]]) + "\n", encoding="utf-8")
        for args in ((), ("--test", "1")):
            self.assertIn("not made", self.dub("speak", "--lang", "es", *args, ok=(5,))["message"])
        self.assertIn("not made", self.dub("hear", "--lang", "es", "--test", "2", ok=(5,))["message"])
        own.write_text("\n\n".join(spoken) + "\n", encoding="utf-8")
        self.assertEqual(self.paid(), before)
        self.assertFalse(json.loads(jf.read_text(encoding="utf-8"))["languages"]["es"]["stopped"])
        self.mock.STATE["tts_texts"][:] = spoken
        self.assertGreater(self.dub("hear", "--lang", "es")["similarity"], 0.85)


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):  # (what dub.py says in Japanese, on a console that has none)
        stream.reconfigure(encoding="utf-8", errors="replace")
    unittest.main(verbosity=2)
