# /// script
# requires-python = ">=3.11"
# dependencies = ["anyascii>=0.3,<1", "numpy>=2.0,<3", "scipy>=1.13,<2", "soundfile>=0.12,<1"]
# ///
"""dub.py, offline: uv run evals/tests/test_dub.py.

A small audara project (music, two effects on a word 0.1 s apart and one at a time its record rounds, all 3 dB down, a
three-paragraph English narration made by eleven.py against evals/mocks/elevenlabs.py, served in-process, and its
mix), dubbed. What it holds dub.py to: the free steps spend nothing, and the text to translate needs no mix;
nothing is paid for without an approved job, past its cap or past a language's share; the
rest of a language waits for its voice test to pass, and two failed tests stop it; a request billed without an
answer stays reserved, stops its language (only it) and is never sent again; a run that stopped mid-request is
settled the same way; a request billed then a later one refused keeps the first billed; a voice billed more per
character than reserved stops the job at the cap; a higher cap lifts a stop on a language's share but not one on a
possible charge; paid audio is never bought twice; sentences land on their original sentences and an anchored word
on its original word; a sentence too long for its place, or one running past the video's end, stays open and its
track is not "ready"; narration the video doesn't play (before 0 s, outside its block, or after a shorter
render's end) is neither dubbed nor subtitled; a track made before its inputs changed fails verify; the dub's music and effects (grouped ones,
a plan-wide effects_gain_db, and one whose gain ends up below what a plan may set, included) are the video's mix's, and the video's own mix.wav is untouched; mix.py refuses a mix with another
voice and nowhere else to go. A language's files are in languages/<code>/; a project from before 0.24.0, its
languages in youtube/<code>/, resumes and verifies where it is without buying anything again, a languages/<code>/
holding only subtitles doesn't hide it, and one with its own translation wins, the older copy named. Needs ffmpeg,
uv and bun (subtitles.ts); no network, no paid call. Two or three minutes."""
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
KEY = "eval-fake-key-0f3a9c"
VOICE = "lLMLgpFODM2KlxUSCdcI"  # the mock's "Graham", a professional voice in its account


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


dub = load("audara_dub", SK / "dub.py")


class EffectsAsMixedTest(unittest.TestCase):
    """The video's effects as a dub's plan repeats them, from records of each mix.py since the effects' gain was
    recorded: a hand setting from the plan exactly, a solved gain unrounded, and a record without set_db read back
    from its final gain less its cut and the plan's effects_gain_db (which the dub's plan applies again)."""

    def test_records_of_each_version(self):
        same = lambda f: f
        raw = {"effects_gain_db": -3, "effects": [{"file": "a.wav", "at": 1, "gain_db": -3.00501},
                                                  {"file": "b.wav", "at": 2}, {"file": "c.wav", "at": 3}]}
        # (a record whose set_db is rounded to 4 decimals, and a solved one whose final gain holds the trim, -9 dB)
        old = [{"time": 1, "gain_db": -6.01, "set_db": -3.005},
               {"time": 2, "gain_db": -9.0, "bound": "target"},
               {"time": 3, "gain_db": -13.437, "bound": "target, x0.6 (within 150 ms of another effect)"}]
        got = [e["gain_db"] for e in dub.effects_as_mixed(raw, old, same)]
        self.assertEqual(got[0], -3.00501)
        self.assertEqual(got[1], -6.0)
        self.assertAlmostEqual(got[2], -13.437 + 3 - 20 * np.log10(0.6), places=3)
        # (prerelease solved gains of -3.00501 and -3.00499 dB, each kept as set_db -3.005, final -6.01 and -6.00 with
        # the trim: one of them -3.005 can't give again; each is checked as mix.py makes it, gains multiplied, and
        # read back from the final gain where it doesn't)
        def mixed(db: float) -> float:  # (as mix.py: the setting, times the trim, in dB, to 2 decimals)
            return round(20 * np.log10(10 ** (db / 20) * 10 ** (raw["effects_gain_db"] / 20)), 2)
        for final in (-6.01, -6.0):
            pre = dub.effects_as_mixed({**raw, "effects": raw["effects"][1:2]},
                                       [{"time": 2, "gain_db": final, "set_db": -3.005, "bound": "peak cap"}], same)
            self.assertEqual(mixed(pre[0]["gain_db"]), final, (final, pre[0]["gain_db"]))
        new = [{"time": 1, "gain_db": -6.01, "set_db": -3.00501}, {"time": 2, "gain_db": -9.0, "set_db": -6.0000123}]
        self.assertEqual([e["gain_db"] for e in dub.effects_as_mixed({**raw, "effects": raw["effects"][:2]}, new, same)],
                         [-3.00501, -6.0000123])


def take_audio(d: Path, secs: float, sr: int = 48000) -> None:
    """A dub's take that sounds only where its words.json puts its words: a voice pauses between them, and placement
    cuts in those pauses (a tone without one would be cut inside its words)."""
    x = np.zeros(int(secs * sr), np.float32)
    tone = (0.1 * np.sin(2 * np.pi * 220 * np.arange(len(x)) / sr)).astype(np.float32)
    for l in json.loads((d / "data" / "words.json").read_text(encoding="utf-8"))["lines"]:
        for w in l["words"]:
            a, b = int(w["start"] * sr), int(w["end"] * sr)
            x[a:b] = tone[a:b]
    sf.write(str(d / "audio" / "narration.wav"), x, sr)


def subtitles(root: Path, video: str, code: str) -> subprocess.CompletedProcess:
    """soundtrack's subtitles.ts for the whole video in one language, run in its project."""
    return subprocess.run(["bun", str(SK / "subtitles.ts"), "--video", video, "--lang", code], cwd=root,
                          capture_output=True, text=True, encoding="utf-8", errors="replace")


SCRIPT = ["Our journey begins here, a hundred kilometers above the surface. This is the edge of space.",
          "The colors come from real satellite photos. The clouds are real too.",
          "Put it all together, and this is our planet."]
ES = ["Nuestro viaje empieza aquí, a cien kilómetros sobre la superficie. Este es el borde del espacio.",
      "Los colores vienen de fotos satelitales reales. Las nubes también son reales.",
      "Júntalo todo, y este es nuestro planeta."]
DE = ["Unsere Reise beginnt hier, hundert Kilometer über der Oberfläche. Das ist der Rand des Weltraums.",
      "Die Farben stammen von echten Satellitenfotos. TRIGGER_DROP Auch die Wolken sind echt.",
      "Alles zusammen, und das ist unser Planet."]
# a first paragraph far too long for the second sentence's place
FR = ["Notre voyage commence ici, à cent kilomètres au-dessus de la surface. " + "C'est le bord de l'espace, la "
      "limite que l'on utilise d'habitude pour dire où commence l'espace, très loin au-dessus des nuages, des "
      "montagnes, des océans et des villes, là où le ciel devient noir et où les étoiles brillent en plein jour.",
      "Les couleurs viennent de vraies photos satellites. Les nuages aussi sont réels.",
      "On assemble tout, et voici notre planète."]
IT = ["Il nostro viaggio comincia qui, a cento chilometri sopra la superficie. Questo è il bordo dello spazio.",
      "I colori vengono da vere foto satellitari. Anche le nuvole sono vere.",
      "Mettiamo tutto insieme, ed ecco il nostro pianeta."]
PT = ["Nossa viagem começa aqui, a cem quilômetros acima da superfície. Esta é a borda do espaço.",
      "As cores vêm de fotos de satélite de verdade. As nuvens também são reais.",
      "Junte tudo, e este é o nosso planeta."]
# a last paragraph that can't end before the end of a video cut close after the narration
TIGHT = ES[:2] + ["Júntalo todo, y este es nuestro planeta, el único que conocemos, con sus océanos, sus nubes, sus "
                  "montañas y sus ciudades encendidas en la noche."]


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("uv"), "needs ffmpeg and uv")
class DubTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="audara-dub-test-", ignore_cleanup_errors=True)
        cls.addClassCleanup(tmp.cleanup)
        cls.tmp = Path(tmp.name)
        cls.mock = mock = load("audara_mock_elevenlabs_dub", REPO / "evals/mocks/elevenlabs.py")
        mock.WORK, mock.LOG = cls.tmp / "mock", cls.tmp / "mock" / "log.jsonl"
        mock.LOG.parent.mkdir(parents=True)
        os.environ["MOCK_KEY"] = KEY
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), mock.H)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)
        cls.env = {**os.environ, "ELEVENLABS_API_KEY": KEY, "PYTHONIOENCODING": "utf-8",
                   "ELEVENLABS_BASE_URL": f"http://127.0.0.1:{cls.server.server_address[1]}"}
        cls.root = root = cls.tmp / "proj"
        v = cls.v = root / "videos" / "demo"
        (v / "audio").mkdir(parents=True)
        (v / "data").mkdir()
        sr, dur = 48000, 30.0
        t = np.arange(int(dur * sr)) / sr
        music = 0.12 * (np.sin(2 * np.pi * 220 * t) + 0.5 * np.sin(2 * np.pi * 330 * t))
        music *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t) ** 2
        sf.write(v / "audio" / "music.wav", np.stack([music, music], 1).astype(np.float32), sr, subtype="PCM_16")
        k = np.arange(int(0.25 * sr)) / sr
        sf.write(v / "audio" / "click.wav", (0.6 * np.exp(-k * 25) * np.sin(2 * np.pi * 1800 * k)).astype(np.float32), sr)
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": dur, "audio": None}), encoding="utf-8")
        (v / "script.txt").write_text("\n\n".join(SCRIPT) + "\n", encoding="utf-8")
        cls.uv(SK / "eleven.py", "tts", "videos/demo/script.txt", "--video", "demo", "--voice", VOICE, "--yes")
        (v / "mix.json").write_text(json.dumps({
            "kind": "calm", "voice": "audio/narration.wav",
            "music": {"file": "audio/music.wav", "under_voice": 14, "fade_out": 2},
            "effects": [{"file": "audio/click.wav", "word": "clouds"},
                        {"file": "audio/click.wav", "word": "clouds", "offset": 0.1},
                        # (set by hand near the floor a plan may set, then cut as close to another and by
                        # effects_gain_db: it ends up past that floor, and the dub still repeats it)
                        {"file": "audio/click.wav", "word": "clouds", "offset": 0.05, "gain_db": -79},
                        # (a level set by hand past the record's two decimals: the dub repeats it, not its rounding)
                        {"file": "audio/click.wav", "at": 5.0, "gain_db": -3.00501},
                        # (a time its record rounds: a copy of the rounded time lands two samples away)
                        {"file": "audio/click.wav", "at": 2 + 1 / 60}],
            "effects_gain_db": -3}), encoding="utf-8")  # (applied once: the dub's plan has the gains it ended up with)
        cls.uv(SK / "mix.py", "build", "--video", "demo")
        cls.orig_mix = dub.sha256(v / "audio" / "mix.wav")
        for code, paras in (("es", ES), ("de", DE), ("fr", FR), ("it", IT), ("pt", PT)):
            (v / "languages" / code).mkdir(parents=True)
            (v / "languages" / code / "narration.txt").write_text("\n\n".join(paras) + "\n", encoding="utf-8")

    @classmethod
    def uv(cls, script: Path, *args, ok=(0,), cwd: Path | None = None) -> subprocess.CompletedProcess:
        r = subprocess.run(["uv", "run", "--quiet", str(script), *args], cwd=cwd or cls.root, env=cls.env,
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        if ok is not None and r.returncode not in ok:
            raise AssertionError(f"{script.name} {' '.join(args)} exited {r.returncode}:\n{r.stdout}\n{r.stderr}")
        return r

    def dub(self, *args, ok=(0,), cwd: Path | None = None) -> tuple[int, dict, str]:
        r = self.uv(SK / "dub.py", *args, "--json", ok=None, cwd=cwd)
        try:
            j = json.loads(r.stdout.strip().splitlines()[-1])
        except (ValueError, IndexError):
            j = {}
        if ok is not None:
            self.assertIn(r.returncode, ok, f"dub.py {' '.join(args)}: {r.stdout}\n{r.stderr}")
        return r.returncode, j, r.stderr

    def paid(self) -> int:
        """Text-to-speech and transcription requests the mock took as billed."""
        if not self.mock.LOG.is_file():
            return 0
        n = 0
        for line in self.mock.LOG.read_text(encoding="utf-8").splitlines():
            x = json.loads(line)
            if x.get("paid") and x.get("status") == 200:
                n += 1
        return n

    def job(self) -> dict:
        return json.loads((self.v / "dub" / "job.json").read_text(encoding="utf-8"))

    def pilot(self, code: str, block: int, heard: str) -> dict:
        """The voice test, block `block` made and heard (the mock's transcriber hears what it is given here)."""
        self.dub("speak", "--video", "demo", "--lang", code, "--test", str(block))
        self.mock.STATE["tts_texts"][:] = [heard]
        return self.dub("hear", "--video", "demo", "--lang", code, "--test", str(block), ok=(0, 5))[1]

    # ------------------------------------------------------------------------------------------- units

    def test_01_sentences_and_models(self):
        w = lambda s: [{"w": x} for x in s.split()]
        self.assertEqual(len(dub.sentences(w("Am 8. April war es so. Dann kam Dr. Who."))), 2)
        self.assertEqual(len(dub.sentences(w("これは月です。 あれは地球です。"))), 2)
        self.assertEqual(len(dub.sentences(w("هذا هو القمر؟ نعم."))), 2)
        self.assertEqual(len(dub.sentences(w("यह चाँद है। वह धरती है।"))), 2)
        self.assertEqual(len(dub.sentences(w("Ich bin nur ein... Programmierer..."))), 2)
        words = w("the clouds and the clouds again")
        self.assertEqual(dub.find_seq(words, "clouds", 2), 4)
        self.assertEqual(dub.find_seq(words, "the clouds", 1), 0)
        self.assertIsNone(dub.find_seq(words, "rain", 1))
        self.assertEqual(dub.model_for("bn", "eleven_multilingual_v2"), "eleven_v4")
        self.assertEqual(dub.model_for("vi", "eleven_multilingual_v2"), "eleven_v4")
        self.assertEqual(dub.model_for("es-419", "eleven_multilingual_v2"), "eleven_multilingual_v2")
        self.assertEqual(dub.model_for("bn", "eleven_v3"), "eleven_v3")
        # what failed without its audio counts as spent unless the server answered no, or nothing was sent
        self.assertTrue(dub.surely_not_billed(1, {"error": "text-to-speech for 02 failed: HTTP 402 insufficient_credits"}))
        self.assertTrue(dub.surely_not_billed(1, {"error": "text-to-speech for 02 failed: HTTP 404 voice_not_found"}))
        self.assertTrue(dub.surely_not_billed(4, {"error": "needs --yes"}))
        self.assertFalse(dub.surely_not_billed(1, {"error": "no answer from https://api.elevenlabs.io in time. If the "
                                                            "request reached ElevenLabs it may have been billed"}))
        self.assertFalse(dub.surely_not_billed(1, {"error": "failed: HTTP 502 bad gateway"}))
        self.assertFalse(dub.surely_not_billed(1, {"error": "Traceback (most recent call last): ..."}))
        # a transcriber's language code against the language: every code it may use, and none it can't tell
        for base, heard in (("sv", "swe"), ("ro", "ron"), ("cs", "ces"), ("he", "heb"), ("ms", "msa"), ("de", "ger"),
                            ("zh", "cmn"), ("es", "es"), ("bn", "ben"), ("vi", "vie")):
            self.assertTrue(dub.same_language(heard, base), (base, heard))
        self.assertFalse(dub.same_language("eng", "es"))
        self.assertIsNone(dub.same_language("qqq", "es"))
        self.assertIsNone(dub.same_language(None, "es"))
        # a cap holds only where the rate is stated: a voice the account owns, or ElevenLabs' premade
        self.assertTrue(dub.voice_ok({"is_owner": True, "category": "professional"})[0])
        self.assertTrue(dub.voice_ok({"is_owner": False, "category": "premade"})[0])
        self.assertFalse(dub.voice_ok({"is_owner": False, "category": "professional"})[0])
        self.assertFalse(dub.voice_ok(None)[0])
        job = {"cap": 1000, "languages": {"a": {"estimate": 300}, "b": {"estimate": 100}}}
        dub.share_out(job)
        self.assertEqual((job["languages"]["a"]["share"], job["languages"]["b"]["share"]), (750.0, 250.0))

    # ------------------------------------------------------------------------------------------- free steps

    def test_02_free_steps_spend_nothing(self):
        before = self.paid()
        code, j, _ = self.dub("source", "--video", "demo")
        self.assertEqual(j["lines"], 3)
        code, j, _ = self.dub("plan", "--video", "demo", "--langs", "es,de,fr,it,bn", "--from", "en")
        rows = {r["lang"]: r for r in j["rows"]}
        self.assertTrue(rows["es"]["exact"] and not rows["bn"]["exact"])
        self.assertEqual(rows["bn"]["model"], "eleven_v4")
        self.assertGreater(j["cap_suggested"], j["estimate"] - 1)
        self.assertFalse((self.v / "dub" / "job.json").exists(), "a plan without --approve wrote the job")
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "es", ok=(4,))
        self.assertIn("no approved job", j["message"])
        two = self.tmp / "two.txt"
        two.write_text("First paragraph.\n\nSecond paragraph.\n", encoding="utf-8")
        r = self.uv(SK / "eleven.py", "tts", str(two), "--out", str(self.tmp / "two"), "--voice", VOICE, "--model",
                    "eleven_v4", "--language", "bn", "--json", ok=(4,))
        self.assertIn("--language bn", " ".join(json.loads(r.stdout)["next"]) if isinstance(json.loads(r.stdout)["next"], list)
                      else json.loads(r.stdout)["next"])
        self.assertEqual(self.paid(), before, "a free step reached a paid endpoint")

    def test_03_mix_with_another_voice_needs_somewhere_else(self):
        plan = self.v / "mix-other.json"
        plan.write_text(json.dumps({"voice": "audio/narration.wav", "voice_words": "data/words.json",
                                    "music": {"file": "audio/music.wav", "gain_db": -6}}), encoding="utf-8")
        r = self.uv(SK / "mix.py", "build", "--video", "demo", "--plan", "mix-other.json", ok=(2,))
        self.assertIn("--to", r.stderr + r.stdout)
        r = self.uv(SK / "mix.py", "build", "--video", "demo", "--plan", "mix-other.json", "--to", "videos/demo/audio",
                    ok=(2,))
        self.assertIn("own audio folder", r.stderr + r.stdout)
        plan.unlink()
        self.assertEqual(dub.sha256(self.v / "audio" / "mix.wav"), self.orig_mix)

    # ------------------------------------------------------------------------------------------- the job

    def test_04_cap_refuses_before_sending(self):
        before = self.paid()
        self.dub("plan", "--video", "demo", "--langs", "es,de,fr,it,pt", "--from", "en", "--approve", "yes, up to 50",
                 "--cap", "50")
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "es", "--test", "1", ok=(5,))
        self.assertIn("approved", j["message"])
        self.assertEqual(self.paid(), before)
        self.assertEqual(self.job()["ledger"], [])
        # the director's second yes, a higher cap: the job's scope and history follow
        self.dub("plan", "--video", "demo", "--langs", "es,de,fr,it,pt", "--from", "en", "--approve",
                 "yes, all five, up to 6000 credits", "--cap", "6000")
        job = self.job()
        self.assertEqual((job["cap"], len(job["history"])), (6000, 2))
        self.assertEqual(job["voice"]["id"], VOICE)
        self.assertTrue(job["voice"]["rate_known"])  # (the mock's Graham is the account's own)

    def test_05_spanish_end_to_end(self):
        before = self.paid()
        self.dub("speak", "--video", "demo", "--lang", "es", "--test", "2")
        self.assertEqual(self.paid(), before + 1)
        led = [e for e in self.job()["ledger"] if e["lang"] == "es"]
        self.assertEqual([(e["status"], e["what"]) for e in led], [("done", "es block 2")])
        self.assertEqual(led[0]["billed"], len(ES[1]))  # the mock's character-cost header
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "es", ok=(5,))  # the rest waits for the test
        self.assertIn("voice test", j["message"])
        self.assertEqual(self.paid(), before + 1)
        self.mock.STATE["tts_texts"][:] = [ES[1]]
        code, pil, _ = self.dub("hear", "--video", "demo", "--lang", "es", "--test", "2")
        self.assertTrue(pil["pass"] and pil["same_language"], pil)
        self.assertEqual(self.paid(), before + 2)
        # a test heard before the repeat check existed doesn't unlock the rest: heard again (free), it does (codex)
        pf = self.v / "dub" / "es" / "pilot.json"
        old = json.loads(pf.read_text(encoding="utf-8"))
        pf.write_text(json.dumps({k: x for k, x in old.items() if k != "repeats"}), encoding="utf-8")
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "es", ok=(5,))
        self.assertIn("voice test", j["message"])
        self.dub("hear", "--video", "demo", "--lang", "es", "--test", "2")
        self.assertEqual(self.paid(), before + 2)
        self.dub("speak", "--video", "demo", "--lang", "es")
        self.assertEqual(self.paid(), before + 4)
        self.dub("speak", "--video", "demo", "--lang", "es")  # made again: nothing bought twice
        self.assertEqual(self.paid(), before + 4)
        (self.v / "dub" / "es" / "anchors.tsv").write_text("2\tclouds\tnubes\n", encoding="utf-8")
        code, rec, _ = self.dub("place", "--video", "demo", "--lang", "es")
        self.assertEqual(rec["issues"], [])
        a = rec["anchors"][0]
        self.assertLessEqual(abs(a["off"]), dub.ANCHOR_TOL)
        orig = json.loads((self.v / "data" / "words.json").read_text(encoding="utf-8"))["lines"]
        for p in rec["pieces"]:
            if p["why"] == "sentence":
                self.assertTrue(-dub.LEAD_MAX - 1e-6 <= p["start"] - p["target"] <= dub.SLIP_MAX + 1e-6, p)
        self.assertAlmostEqual(sf.info(str(self.v / "dub" / "es" / "audio" / "voice.wav")).duration, 30.0, places=2)
        placed = json.loads((self.v / "dub" / "es" / "data" / "words-placed.json").read_text(encoding="utf-8"))
        self.assertEqual([l["sourceText"] for l in placed["lines"]], [l["text"] for l in orig])
        code, m, _ = self.dub("mix", "--video", "demo", "--lang", "es")
        self.assertEqual(m["mix"], "videos/demo/languages/es/mix.wav")
        self.assertTrue((self.v / "languages" / "es" / "mix.wav").is_file())
        self.assertFalse((self.v / "youtube").exists(), "a new project's dub wrote into youtube/")
        self.assertEqual(dub.sha256(self.v / "audio" / "mix.wav"), self.orig_mix, "the video's own mix changed")
        drec = json.loads((self.v / "languages" / "es" / "mix.wav.request.json").read_text(encoding="utf-8"))
        orec = json.loads((self.v / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        self.assertEqual([(e["file"], e["gain_db"]) for e in drec["resolved"]["effects"]],
                         [(e["file"], e["gain_db"]) for e in orec["resolved"]["effects"]])
        for d_, o_ in zip(drec["resolved"]["effects"], orec["resolved"]["effects"]):
            self.assertLessEqual(abs(d_["placed_at"] - o_["placed_at"]), dub.FX_TOL, (d_, o_))
        self.assertEqual(drec["resolved"]["music"]["gain_db"], orec["resolved"]["music"]["gain_db"])
        self.mock.STATE["tts_texts"][:] = ES  # (the mock's transcriber hears what it is given)
        before = self.paid()
        code, h, _ = self.dub("hear", "--video", "demo", "--lang", "es")
        self.assertGreater(h["similarity"], 0.85)
        self.assertEqual(self.paid(), before + 1)
        self.dub("hear", "--video", "demo", "--lang", "es")  # the same voice: its transcript is kept, free
        self.assertEqual(self.paid(), before + 1)
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es")
        row = v["rows"][0]
        self.assertEqual(row["status"], "ready", row)
        self.assertEqual(row["fails"], [])
        # an anchor added after the mix: the track no longer comes from what is there, and verify says so
        anchors = self.v / "dub" / "es" / "anchors.tsv"
        anchors.write_text("2\tclouds\tnubes\n3\tplanet\tnubes\n", encoding="utf-8")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es", ok=(1,))
        self.assertEqual(v["rows"][0]["status"], "failed")
        self.assertTrue(any("anchors" in f for f in v["rows"][0]["fails"]), v["rows"][0])
        anchors.write_text("2\tclouds\tnubes\n", encoding="utf-8")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es")
        self.assertEqual(v["rows"][0]["status"], "ready")
        # a respelling added after the mix: the narration made no longer says what it would now
        (self.v / "dub" / "es" / "say.tsv").write_text("nubes\tnú-bes\n", encoding="utf-8")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es", ok=(1,))
        self.assertTrue(any("say" in f for f in v["rows"][0]["fails"]), v["rows"][0])
        (self.v / "dub" / "es" / "say.tsv").unlink()
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es")
        self.assertEqual(v["rows"][0]["status"], "ready")

    def test_05b_a_project_from_before_languages_resumes_where_it_is(self):
        """A project from before 0.24.0 keeps its languages in youtube/<code>/: the project above copied, the Spanish
        dub's translation and track moved there, its job, ledger and paid takes as they are. It resumes and verifies
        where it is, buying nothing again; a languages/es/ holding only subtitles doesn't hide it; one holding its own
        translation wins, the older copy is named, and the track is made there, still buying nothing."""
        old = self.tmp / "legacy"
        shutil.copytree(self.root, old)
        v = old / "videos" / "demo"
        (v / "youtube").mkdir()
        for d in sorted((v / "languages").iterdir()):
            shutil.move(str(d), str(v / "youtube" / d.name))
        (v / "languages").rmdir()
        self.assertTrue((v / "youtube" / "es" / "mix.wav").is_file())
        self.assertTrue(any(e["lang"] == "es" and e["status"] == "done" for e in self.job()["ledger"]))
        before = self.paid()
        code, s, _ = self.dub("status", "--video", "demo", cwd=old)
        self.assertEqual({r["lang"]: r["next"] for r in s["rows"]}["es"], "verify", s["rows"])
        self.dub("speak", "--video", "demo", "--lang", "es", cwd=old)  # (every block is there)
        self.dub("place", "--video", "demo", "--lang", "es", cwd=old)
        code, m, _ = self.dub("mix", "--video", "demo", "--lang", "es", cwd=old)
        self.assertEqual(m["mix"], "videos/demo/youtube/es/mix.wav")
        self.dub("hear", "--video", "demo", "--lang", "es", cwd=old)
        code, ver, err = self.dub("verify", "--video", "demo", "--langs", "es", cwd=old)
        self.assertEqual((ver["rows"][0]["status"], ver["rows"][0]["file"]), ("ready", "videos/demo/youtube/es/mix.wav"),
                         ver["rows"][0])
        self.assertNotIn("older copy", err)
        r = subtitles(old, "demo", "es")
        self.assertIn("timed on its dubbed voice", r.stdout, r.stdout + r.stderr)
        self.assertTrue((v / "youtube" / "es" / "subtitles.es.srt").is_file())
        self.assertFalse((v / "languages").exists(), "a project from before languages/ was written there")
        self.assertEqual(self.paid(), before, "the older layout bought something again")
        # a languages/es/ holding only subtitles (a short's, say) doesn't hide the translation and track in youtube/es/;
        # verify finds the track there with no job naming it
        (v / "languages" / "es").mkdir(parents=True)
        (v / "languages" / "es" / "subtitles.es.srt").write_text("1\n00:00:01,000 --> 00:00:02,000\nHola.\n",
                                                                 encoding="utf-8")
        cwd = os.getcwd()
        os.chdir(old)
        self.addCleanup(os.chdir, cwd)
        lang = dub.Lang(dub.Video("demo"), "es")
        self.assertEqual((lang.pkg, lang.legacy), (v / "youtube" / "es", True))
        self.assertEqual(dub.dubbed(dub.Video("demo")), {"es"})
        job = v / "dub" / "job.json"
        job.rename(job.with_name("job.away.json"))
        try:
            code, ver, err = self.dub("verify", "--video", "demo", cwd=old)
        finally:
            job.with_name("job.away.json").rename(job)
        self.assertEqual({r["lang"]: (r["status"], r.get("file")) for r in ver["rows"]},
                         {"es": ("ready", "videos/demo/youtube/es/mix.wav")}, ver["rows"])
        # a translation of its own in languages/es/ (the same text): it is read and written now, the older copy named
        # once a run, and the track made there from the paid takes, buying nothing
        shutil.copy(v / "youtube" / "es" / "narration.txt", v / "languages" / "es" / "narration.txt")
        code, s, err = self.dub("status", "--video", "demo", cwd=old)
        self.assertEqual(err.count("is an older copy of"), 1, err)
        self.assertIn("videos/demo/youtube/es/narration.txt is an older copy of videos/demo/languages/es/narration.txt, "
                      "the same text", err)
        self.assertIn("dub.py mix writes languages/es/mix.wav", err)
        self.assertIn("no track yet", {r["lang"]: r["next"] for r in s["rows"]}["es"], s["rows"])
        code, m, _ = self.dub("mix", "--video", "demo", "--lang", "es", cwd=old)
        self.assertEqual(m["mix"], "videos/demo/languages/es/mix.wav")
        code, ver, _ = self.dub("verify", "--video", "demo", "--langs", "es", cwd=old)
        self.assertEqual((ver["rows"][0]["status"], ver["rows"][0]["file"]), ("ready", "videos/demo/languages/es/mix.wav"),
                         ver["rows"][0])
        self.assertEqual(self.paid(), before, "a translation moved to languages/ bought something again")
        # the two texts apart: said so, and the changed paragraph is speak's (paid, inside the job), not done here
        (v / "languages" / "es" / "narration.txt").write_text("\n\n".join(ES[:2] + ["Júntalo todo: este es nuestro "
                                                                                     "planeta."]) + "\n", encoding="utf-8")
        code, s, err = self.dub("status", "--video", "demo", cwd=old)
        self.assertIn("videos/demo/youtube/es/narration.txt is an older copy of videos/demo/languages/es/narration.txt, "
                      "and its text differs", err)
        self.assertIn("speak", {r["lang"]: r["next"] for r in s["rows"]}["es"], s["rows"])
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "es", cwd=old, ok=(2,))
        self.assertIn("hold different translations; nothing is spoken (paid)", j.get("message", ""), j)
        self.assertEqual(self.paid(), before)

    def test_06_billed_without_an_answer_stops_only_its_language(self):
        self.assertTrue(self.pilot("de", 1, DE[0])["pass"])
        before = self.paid()
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "de", ok=(5,))
        self.assertIn("may have been billed", j["message"])
        led = [e for e in self.job()["ledger"] if e["lang"] == "de"]
        self.assertEqual([e["status"] for e in led], ["done", "done", "possibly charged"])  # (test, its check, block 2)
        self.assertTrue(self.job()["languages"]["de"]["stopped"])
        dropped = self.paid() - before
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "de", ok=(5,))
        self.assertEqual(self.paid() - before, dropped, "a possibly charged request was sent again")
        tot = dub.ledger_totals(self.job(), "de")
        self.assertEqual(tot["possibly"], led[2]["max"])
        code, s, _ = self.dub("status", "--video", "demo")
        st = {r["lang"]: r for r in s["rows"]}
        self.assertIn("STOPPED", " ".join(st["de"]["state"]))
        self.assertNotIn("STOPPED", " ".join(st["es"]["state"]))

    def test_07_a_run_stopped_mid_request_is_settled(self):
        job = self.job()
        job["ledger"].append({"id": 99, "lang": "it", "what": "it block 1", "kind": "tts", "max": 120,
                              "status": "pending", "at": dub.now()})
        (self.v / "dub" / "job.json").write_text(json.dumps(job), encoding="utf-8")
        before = self.paid()
        self.dub("status", "--video", "demo")
        job = self.job()
        self.assertEqual(job["ledger"][-1]["status"], "possibly charged")
        self.assertTrue(job["languages"]["it"]["stopped"])
        self.dub("speak", "--video", "demo", "--lang", "it", ok=(5,))
        self.assertEqual(self.paid(), before)

    def test_08_a_share_spent_stops_its_language_until_a_higher_cap(self):
        job = self.job()
        job["languages"]["fr"]["share"] = 30  # less than a paragraph costs
        (self.v / "dub" / "job.json").write_text(json.dumps(job), encoding="utf-8")
        before = self.paid()
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "fr", "--test", "1", ok=(5,))
        self.assertIn("share", j["message"])
        self.assertEqual(self.paid(), before)
        self.dub("speak", "--video", "demo", "--lang", "fr", "--test", "1", ok=(5,))  # stopped now
        # the director's yes to a higher cap: the share's stop lifts, a possible charge's doesn't
        self.dub("plan", "--video", "demo", "--from", "en", "--approve", "yes, go on, up to 8000", "--cap", "8000")
        job = self.job()
        self.assertEqual(job["languages"]["fr"]["stopped"], [])
        self.assertTrue(job["languages"]["de"]["stopped"] and job["languages"]["it"]["stopped"])
        self.assertGreater(job["languages"]["fr"]["share"], 30)
        # a yes to fewer languages, then to more again: German's possible charge still stops it
        self.dub("plan", "--video", "demo", "--langs", "es,fr", "--from", "en", "--approve", "only these two", "--cap", "8000")
        self.assertEqual(self.job()["scope"], ["es", "fr"])
        self.dub("speak", "--video", "demo", "--lang", "de", "--test", "1", ok=(5,))  # outside the yes
        self.dub("plan", "--video", "demo", "--langs", "es,de,fr,it,pt", "--from", "en", "--approve", "all five again",
                 "--cap", "8000")
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "de", "--test", "1", ok=(5,))
        self.assertIn("may have been billed", j["message"])

    def test_09_a_sentence_too_long_stays_open(self):
        self.assertTrue(self.pilot("fr", 1, FR[0])["pass"])
        self.dub("speak", "--video", "demo", "--lang", "fr")
        code, rec, _ = self.dub("place", "--video", "demo", "--lang", "fr")
        self.assertTrue(any("too long" in x for x in rec["issues"]), rec["issues"])
        self.assertTrue(any(p.get("misfit") for p in rec["pieces"]))
        self.dub("mix", "--video", "demo", "--lang", "fr")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "fr,es")
        st = {r["lang"]: r["status"] for r in v["rows"]}
        self.assertEqual(st, {"fr": "incomplete", "es": "ready"})

    def test_10_a_voice_test_failing_twice_stops_its_language(self):
        before = self.paid()
        r = self.pilot("pt", 1, "something else entirely, said in another way")
        self.assertFalse(r["pass"])
        code, j, _ = self.dub("speak", "--video", "demo", "--lang", "pt", ok=(5,))  # nothing more is bought
        self.assertIn("voice test", j["message"])
        self.dub("speak", "--video", "demo", "--lang", "pt", "--block", "1", "--takes", "2")
        self.dub("speak", "--video", "demo", "--lang", "pt", "--block", "1", "--pick", "2")
        self.mock.STATE["tts_texts"][:] = ["still not what it should say"]
        code, j, _ = self.dub("hear", "--video", "demo", "--lang", "pt", "--test", "1", ok=(5,))
        self.assertIn("failed twice", j["message"])
        self.assertEqual([x["kind"] for x in self.job()["languages"]["pt"]["stopped"]], ["pilot"])
        self.assertEqual(self.paid() - before, 4)  # the test, its check, the second take, its check

    def test_11_ledger_from_what_arrived(self):
        """run_paid in-process, eleven.py replaced: a take billed then one refused, a voice dearer than reserved, a
        crash with nothing on disk."""
        cwd = os.getcwd()
        os.chdir(self.root)
        self.addCleanup(os.chdir, cwd)
        v = dub.Video("demo")
        lang = dub.Lang(v, "nl")
        tdir = lang.blocks / "takes"
        tdir.mkdir(parents=True, exist_ok=True)
        files = [(v.rel(tdir / "01-a.t2.mp3"), 100), (v.rel(tdir / "01-a.t3.mp3"), 100)]
        real = dub.eleven
        self.addCleanup(setattr, dub, "eleven", real)

        def fake(made: list[tuple[str, int]], rc: int, msg: str):
            def run(args, v_):
                for f, cost in made:
                    p = v_.root / f
                    p.write_bytes(b"audio")
                    p.with_name(p.stem + ".request.json").write_text(json.dumps(
                        {"generated": dub.now(), "response": {"character_cost": str(cost)}}), encoding="utf-8")
                return rc, ({"error": msg} if msg else {})
            return run

        def job(cap: int, rate: float | None) -> dict:
            j = {"cap": cap, "languages": {"nl": {"share": cap}}, "ledger": [], "voice": {"id": VOICE}, "settings": {}}
            if rate:
                j["rate"] = {"credits_per_char": rate}
            j["languages"]["nl"]["model"] = "eleven_multilingual_v2"
            return j

        jpath = self.tmp / "ledger-job.json"
        v.job_path = jpath
        # a take billed, then one refused for credits: the first stays billed
        dub.eleven = fake([(files[0][0], 100)], 1, "text-to-speech for 01 take 3 failed: HTTP 402 insufficient_credits")
        j = job(1000, 1.0)
        e = dub.reserve(v, j, "nl", "nl block 1: 2 more take(s)", "tts", 200)
        with self.assertRaises(dub.Fail) as cm:
            dub.run_paid(v, j, lang, e, [], files)
        self.assertEqual(cm.exception.code, dub.SCOPE)
        self.assertEqual((e["status"], e["billed"]), ("done", 100.0))
        self.assertEqual(dub.ledger_totals(j)["committed"], 100.0)
        # a bill past the list rate (which ElevenLabs states for the voices a job takes): the job stops at the cap
        for f, _ in files:
            (v.root / f).unlink(missing_ok=True)
            (v.root / f).with_name(Path(f).stem + '.request.json').unlink(missing_ok=True)
        dub.eleven = fake([(files[0][0], 200)], 0, "")
        j = job(150, 1.0)
        e = dub.reserve(v, j, "nl", "nl block 1", "tts", 100)
        with self.assertRaises(dub.Fail) as cm:
            dub.run_paid(v, j, lang, e, [], files[:1])
        self.assertIn("more per character than reserved", cm.exception.msg)
        self.assertEqual(j["rate"]["credits_per_char"], 2.0)
        self.assertEqual([x["kind"] for x in dub.stops(j)], ["cap"])
        self.assertEqual(dub.char_rate(j), 2.0)
        self.assertEqual(dub.char_rate(job(1000, None)), 1.0)  # (the list rate, for a voice billed nowhere yet)
        # a crash with nothing on disk: possibly charged, the language stopped
        for f, _ in files:
            (v.root / f).unlink(missing_ok=True)
            (v.root / f).with_name(Path(f).stem + '.request.json').unlink(missing_ok=True)
        dub.eleven = fake([], 1, "Traceback (most recent call last): KeyError")
        j = job(1000, 1.0)
        e = dub.reserve(v, j, "nl", "nl block 1", "tts", 100)
        with self.assertRaises(dub.Fail):
            dub.run_paid(v, j, lang, e, [], files[:1])
        self.assertEqual(e["status"], "possibly charged")
        self.assertEqual([x["kind"] for x in dub.stops(j["languages"]["nl"])], ["charge"])

    def test_12_speech_past_the_videos_end_stays_open(self):
        tight = self.root / "videos" / "tight"
        shutil.copytree(self.v, tight, ignore=shutil.ignore_patterns("dub", "youtube", "languages"))
        words = json.loads((tight / "data" / "words.json").read_text(encoding="utf-8"))
        end = words["lines"][-1]["end"]
        plan = json.loads((tight / "mix.json").read_text(encoding="utf-8"))
        plan["duration"] = round(end + 0.6, 2)
        (tight / "mix.json").write_text(json.dumps(plan), encoding="utf-8")
        self.uv(SK / "mix.py", "build", "--video", "tight")
        (tight / "languages" / "es").mkdir(parents=True)
        (tight / "languages" / "es" / "narration.txt").write_text("\n\n".join(TIGHT) + "\n", encoding="utf-8")
        self.dub("plan", "--video", "tight", "--langs", "es", "--from", "en", "--approve", "yes", "--cap", "3000")
        self.dub("speak", "--video", "tight", "--lang", "es", "--test", "1")
        self.mock.STATE["tts_texts"][:] = [TIGHT[0]]
        self.dub("hear", "--video", "tight", "--lang", "es", "--test", "1")
        self.dub("speak", "--video", "tight", "--lang", "es")
        code, rec, _ = self.dub("place", "--video", "tight", "--lang", "es")
        self.assertTrue(any("video" in x and ("end" in x or "room" in x) for x in rec["issues"]), rec["issues"])
        placed = json.loads((tight / "dub" / "es" / "data" / "words-placed.json").read_text(encoding="utf-8"))
        self.assertTrue(rec["issues"] or all(w["end"] <= plan["duration"] for l in placed["lines"] for w in l["words"]))

    def test_13_the_voice_test_is_the_paragraph_as_it_reads_now(self):
        """hear --test in-process, the transcription replaced: a paragraph rewritten leaves its old take beside the new
        one, and the test is the new one's."""
        cwd = os.getcwd()
        os.chdir(self.root)
        self.addCleanup(os.chdir, cwd)
        real = dub.paid_stt
        self.addCleanup(setattr, dub, "paid_stt", real)
        v = dub.Video("demo")
        lang = dub.Lang(v, "xx")
        lang.blocks.mkdir(parents=True, exist_ok=True)
        lang.pkg.mkdir(parents=True, exist_ok=True)
        old, new = "Old words for the second paragraph.", "New words, rewritten, for the second paragraph."
        lang.narration_txt.write_text(f"One.\n\n{new}\n\nThree.\n", encoding="utf-8")
        for name, text, at in (("02-new-words-rewritten-for.mp3", new, "2026-11-17T12:00:01Z"),
                               ("02-old-words-for-the.mp3", old, "2026-11-17T12:00:00Z")):
            subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "lavfi", "-i", "sine=f=220:d=0.5",
                            str(lang.blocks / name)], check=True)
            (lang.blocks / name).with_suffix(".request.json").write_text(json.dumps(
                {"shown_text": text, "generated": at, "request": {"path": f"/v1/text-to-speech/{VOICE}/with-timestamps",
                                                                   "body": {"text": text, "model_id": "eleven_multilingual_v2"}}}),
                encoding="utf-8")
        heard = []
        dub.paid_stt = lambda v_, l_, args, what, secs, test: heard.append(args[1]) or {"transcript": new, "language": "xx"}
        res = dub.hear_pilot(v, lang, 2)
        self.assertTrue(heard[0].endswith("02-new-words-rewritten-for.mp3"), heard)
        self.assertTrue(res["pass"] and res["text"] == new, res)
        lang.narration_txt.write_text("One.\n\nNewer still.\n\nThree.\n", encoding="utf-8")
        with self.assertRaises(dub.Fail):  # no take of the paragraph as it reads now
            dub.hear_pilot(v, lang, 2)

    def test_14_a_track_as_long_as_the_final_render(self):
        render = self.root / "out" / "demo" / "demo.mp4"
        render.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "lavfi", "-i", "color=s=16x16:r=30:d=31",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(render)], check=True)
        self.addCleanup(render.unlink)
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es", ok=(1,))  # made before the render
        self.assertTrue(any("not current" in f for f in v["rows"][0]["fails"]), v["rows"][0])
        code, rec, _ = self.dub("place", "--video", "demo", "--lang", "es")
        self.assertEqual(rec["duration"], 31.0)
        self.dub("mix", "--video", "demo", "--lang", "es")
        self.mock.STATE["tts_texts"][:] = ES
        self.dub("hear", "--video", "demo", "--lang", "es")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es")
        self.assertEqual((v["rows"][0]["status"], v["duration"]), ("ready", 31.0), v["rows"][0])
        self.assertAlmostEqual(sf.info(str(self.v / "languages" / "es" / "mix.wav")).duration, 31.0, places=3)
        # a render shorter than the mix: the track is cut with it, the music's end compared where both play
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "lavfi", "-i", "color=s=16x16:r=30:d=29",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(render)], check=True)
        self.dub("place", "--video", "demo", "--lang", "es")
        self.dub("mix", "--video", "demo", "--lang", "es")
        self.dub("hear", "--video", "demo", "--lang", "es")
        code, v, _ = self.dub("verify", "--video", "demo", "--langs", "es")
        self.assertEqual((v["rows"][0]["status"], v["duration"]), ("ready", 29.0), v["rows"][0])

    def test_15_a_sentence_the_mix_trims_isnt_dubbed(self):
        """place in-process on a synthetic project: a line whose first sentence its mix places before 0 s."""
        root = self.tmp / "trim"
        v = root / "videos" / "v"
        d = v / "dub" / "es"
        for p in (v / "audio", v / "data", v / "languages" / "es", d / "audio", d / "data"):
            p.mkdir(parents=True, exist_ok=True)
        sr = 48000
        tone = lambda s: (0.1 * np.sin(2 * np.pi * 220 * np.arange(int(s * sr)) / sr)).astype(np.float32)
        sf.write(str(v / "audio" / "narration.wav"), tone(10), sr)
        sf.write(str(v / "audio" / "mix.wav"), np.column_stack([tone(10)] * 2), sr)
        put = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False), encoding="utf-8")
        put(v / "video.json", {"fps": 30, "duration": 10, "audio": "audio/mix.wav"})
        put(v / "data" / "words.json", {"lines": [{"text": "Cut opening. Kept ending.", "words": [
            {"w": "Cut", "start": 1, "end": 1.2}, {"w": "opening.", "start": 1.3, "end": 1.5},
            {"w": "Kept", "start": 6, "end": 6.2}, {"w": "ending.", "start": 6.3, "end": 6.5}]}]})
        put(d / "data" / "words.json", {"lines": [{"text": "Inicio cortado. Final conservado.", "words": [
            {"w": "Inicio", "start": 0.5, "end": 0.7}, {"w": "cortado.", "start": 0.8, "end": 1.0},
            {"w": "Final", "start": 3, "end": 3.2}, {"w": "conservado.", "start": 3.3, "end": 3.5}]}]})
        take_audio(d, 5)
        (v / "languages" / "es" / "narration.txt").write_text("Inicio cortado. Final conservado.\n", encoding="utf-8")
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": {"file": "audio/narration.wav", "from": 5}},
            "resolved": {"duration": 10, "timing_data": {"words.json": {"shift_s": -5}}}})
        cwd = os.getcwd()
        os.chdir(root)
        self.addCleanup(os.chdir, cwd)
        import argparse
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Final conservado."])
        self.assertEqual(rec["issues"], [])
        self.assertEqual(rec["inputs"]["tool"], dub.sha256(Path(dub.__file__)))  # (a new dub.py places again)
        # its subtitles are timed on the dubbed voice, the trimmed sentence left out (codex's third review)
        r = subtitles(root, "v", "es")
        srt = (v / "languages" / "es" / "subtitles.es.srt").read_text(encoding="utf-8")
        placed = json.loads((d / "data" / "words-placed.json").read_text(encoding="utf-8"))["lines"][0]["words"]
        self.assertIn("timed on its dubbed voice", r.stdout, r.stdout + r.stderr)
        self.assertNotIn("Inicio", srt)
        last = srt.strip().split("\n")[1].split(" --> ")[1]
        h, m, rest = last.split(":")
        self.assertGreaterEqual(int(h) * 3600 + int(m) * 60 + float(rest.replace(",", ".")), placed[-1]["end"] - 1e-3, srt)
        # a translation whose sentences don't match: the trimmed part can't be told apart, an open issue
        (v / "languages" / "es" / "narration.txt").write_text("Inicio cortado y final conservado.\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": "Inicio cortado y final conservado.", "words": [
            {"w": w, "start": 0.5 + k * 0.5, "end": 0.9 + k * 0.5} for k, w in
            enumerate("Inicio cortado y final conservado.".split())]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertTrue(any("can't be left out" in x for x in rec["issues"]), rec["issues"])

    def test_16_only_what_the_voice_block_plays(self):
        """A voice block {"from": 5, "at": 2, "dur": 2} plays 2 s of its file: what the narration says before and after
        that is in neither the dub nor the subtitles (codex's fifth review). In-process, on a synthetic project."""
        import argparse
        root = self.tmp / "block"
        v = root / "videos" / "v"
        d = v / "dub" / "es"
        for p in (v / "audio", v / "data", v / "languages" / "es", d / "audio", d / "data"):
            p.mkdir(parents=True, exist_ok=True)
        sr = 48000
        tone = lambda s: (0.1 * np.sin(2 * np.pi * 220 * np.arange(int(s * sr)) / sr)).astype(np.float32)
        put = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False), encoding="utf-8")
        put(v / "video.json", {"fps": 30, "duration": 10, "audio": "audio/mix.wav"})
        sents = [("Before", "block.", 4.0), ("Inside", "block.", 5.5), ("After", "block.", 8.0)]
        put(v / "data" / "words.json", {"lines": [{"text": "Before block. Inside block. After block.", "words": [
            w for a, b, t in sents for w in ({"w": a, "start": t, "end": t + 0.2}, {"w": b, "start": t + 0.25, "end": t + 0.45})]}]})
        cwd = os.getcwd()
        os.chdir(root)
        self.addCleanup(os.chdir, cwd)
        # the text to translate needs only the words: no mix built yet
        src = dub.cmd_source(argparse.Namespace(video="v", out=None))
        self.assertEqual((src["lines"], src["sentences"]), (1, [3]))
        sf.write(str(v / "audio" / "narration.wav"), tone(10), sr)
        sf.write(str(v / "audio" / "mix.wav"), np.column_stack([tone(10)] * 2), sr)
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "data": {"videos/v/data/words.json": dub.sha256(v / "data" / "words.json")},
            "plan": {"voice": {"file": "audio/narration.wav", "from": 5, "at": 2, "dur": 2}},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 2, "end": 4}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": -3}}}})
        es = "Antes del bloque. Dentro del bloque. Después del bloque."
        (v / "languages" / "es" / "narration.txt").write_text(es + "\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": es, "words": [
            {"w": w, "start": 0.5 + k * 0.5, "end": 0.9 + k * 0.5} for k, w in enumerate(es.split())]}]})
        take_audio(d, 6)
        srt = lambda code, f: (subtitles(root, "v", code), f.read_text(encoding="utf-8") if f.is_file() else "")
        # the video's own subtitles, and a translation's before any dub: only the sentence the block plays
        r, own = srt("en", v / "languages" / "en" / "subtitles.en.srt")
        self.assertIn("Inside", own, r.stdout + r.stderr)
        self.assertNotIn("Before", own)
        self.assertNotIn("After", own)
        r, tr = srt("es", v / "languages" / "es" / "subtitles.es.srt")
        self.assertIn("Dentro", tr, r.stdout + r.stderr)
        self.assertNotIn("Antes", tr)
        self.assertNotIn("Después", tr)
        self.assertIn("2 translated sentence(s) left out", r.stdout)
        # the dub: the sentence the block plays, where it plays
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Dentro del bloque."])
        self.assertEqual(rec["pieces"][0]["target"], 2.5)
        self.assertEqual(rec["issues"], [])
        r, tr = srt("es", v / "languages" / "es" / "subtitles.es.srt")
        self.assertIn("timed on its dubbed voice", r.stdout, r.stdout + r.stderr)
        self.assertNotIn("Antes", tr)
        self.assertNotIn("Después", tr)

    def test_17_gain_changes_in_one_narration(self):
        # A single recording split into gain regions, 16,000 samples late throughout despite the rounded seconds.
        a = {"file": "voice.wav", "sample_rate": 48000, "at": 0.333, "from": 0, "end": 0.667,
             "at_samples": 16000, "from_samples": 0, "end_samples": 32000}
        b = {**a, "at": 0.667, "from": 0.333, "end": 1, "gain_db": 1,
             "at_samples": 32000, "from_samples": 16000, "end_samples": 48000}
        c = {**a, "at": 1, "from": 0.667, "end": 2, "gain_db": -1,
             "at_samples": 48000, "from_samples": 32000, "end_samples": 96000}
        window = lambda rows: dub.voice_window({"voice": rows}, "voice[0]")
        self.assertEqual(window([a, b, c]), (1 / 3, 2))
        self.assertEqual(window([b, c, a]), (1 / 3, 2))
        # Independent rounding in the mixer can shift a seam and a block's clock by one sample.
        self.assertEqual(window([a, {**b, "at_samples": 32001}, c]), (1 / 3, 2))
        self.assertEqual(window([a, {**b, "end_samples": 47999}, c]), (1 / 3, 2))
        self.assertEqual(window([c, {**a, "end_samples": 32480}, b]), (1 / 3, 2))
        self.assertEqual(window([c, a]), (1, 2))
        # A replay, a 10 ms gap and an old record lacking sample positions all stop the window.
        for change in ({"file": "other.wav"}, {"from_samples": 0}, {"sample_rate": 44100},
                       {"at_samples": 32480, "from_samples": 16480}, {"at_samples": None}):
            self.assertEqual(window([a, {**b, **change}, c]), (1 / 3, 2 / 3), change)
        self.assertEqual(window([{"at": 0.333, "end": 0.667}, b]), (0.333, 0.667))

    def test_17_nothing_after_a_shorter_renders_end(self):
        """A 10 s mix and a 5 s final render: a sentence at 6 s, which the video never plays, isn't dubbed (codex's
        sixth review). In-process, on a synthetic project."""
        import argparse
        root = self.tmp / "short"
        v = root / "videos" / "v"
        d = v / "dub" / "es"
        for p in (v / "audio", v / "data", v / "languages" / "es", d / "audio", d / "data", root / "out" / "v"):
            p.mkdir(parents=True, exist_ok=True)
        sr = 48000
        tone = lambda s: (0.1 * np.sin(2 * np.pi * 220 * np.arange(int(s * sr)) / sr)).astype(np.float32)
        put = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False), encoding="utf-8")
        sf.write(str(v / "audio" / "narration.wav"), tone(10), sr)
        sf.write(str(v / "audio" / "mix.wav"), np.column_stack([tone(10)] * 2), sr)
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "lavfi", "-i", "color=s=16x16:r=30:d=5",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(root / "out" / "v" / "v.mp4")], check=True)
        put(v / "video.json", {"fps": 30, "duration": 10, "audio": "audio/mix.wav"})
        put(v / "data" / "words.json", {"lines": [{"text": "Kept opening. Late ending.", "words": [
            {"w": "Kept", "start": 1, "end": 1.2}, {"w": "opening.", "start": 1.3, "end": 1.5},
            {"w": "Late", "start": 6, "end": 6.2}, {"w": "ending.", "start": 6.3, "end": 6.5}]}]})
        es = "Inicio conservado. Final tardío."
        (v / "languages" / "es" / "narration.txt").write_text(es + "\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": es, "words": [
            {"w": w, "start": 0.5 + k * 0.5, "end": 0.9 + k * 0.5} for k, w in enumerate(es.split())]}]})
        take_audio(d, 5)
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": "audio/narration.wav"},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 0, "end": 10}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": 0}}}})
        cwd = os.getcwd()
        os.chdir(root)
        self.addCleanup(os.chdir, cwd)
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual(rec["duration"], 5.0)
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Inicio conservado."])
        self.assertEqual(rec["issues"], [])
        # the estimate counts the whole narration all the same: speak makes the translation whole (codex's seventh
        # review: the cap it suggested had shrunk with the render)
        self.assertEqual(dub.Original(dub.Video("v")).chars(), len("Kept opening. Late ending."))
        # a voice block placed after the render's end (at 5.1 s in a 5 s video): nothing is heard, so nothing is
        # placed, not even a word that crosses the block's start (codex's ninth review)
        put(v / "data" / "words.json", {"lines": [{"text": "Hello.", "words": [{"w": "Hello.", "start": 0, "end": 1}]}]})
        (v / "languages" / "es" / "narration.txt").write_text("Hola.\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": "Hola.", "words": [{"w": "Hola.", "start": 0.5, "end": 0.9}]}]})
        take_audio(d, 5)
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": {"file": "audio/narration.wav", "from": 0.5, "at": 5.1, "dur": 2}},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 5.1, "end": 7.1}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": 4.6}}}})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual((rec["pieces"], rec["issues"]), ([], []), rec)
        # nor one that plays only a pause inside a sentence: 0.3-0.5 s of "Hello" (0-0.2) "world." (0.8-1.0), no word of
        # it heard, so "Hola mundo." isn't dubbed (codex's twelfth review)
        put(v / "data" / "words.json", {"lines": [{"text": "Hello world.", "words": [
            {"w": "Hello", "start": 0, "end": 0.2}, {"w": "world.", "start": 0.8, "end": 1}]}]})
        (v / "languages" / "es" / "narration.txt").write_text("Hola mundo.\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": "Hola mundo.", "words": [
            {"w": "Hola", "start": 0.5, "end": 0.8}, {"w": "mundo.", "start": 0.9, "end": 1.3}]}]})
        take_audio(d, 5)
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": {"file": "audio/narration.wav", "from": 0.3, "at": 0, "dur": 0.2}},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 0, "end": 0.2}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": -0.3}}}})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual((rec["pieces"], rec["issues"]), ([], []), rec)

    def test_18_cuts_in_the_sound_and_words_said_twice(self):
        """A dub of a dialogue (2026-12-02): a scoff moved the voice service's word times 0.4 s, and a cut at them
        clipped "Computer"; a short tagged line was said twice, which a 99% similarity passed. Cuts now go in the
        pause measured on the sound, the one the word times' own gap overlaps (not a comma's or a word's), a piece
        keeps the sound around its words, words heard twice are found line by line and put on the line they were
        heard in, loanwords the transcriber writes in Latin letters count as heard but wrong or extra words don't, a
        say map's tags aren't expected, and a narration with two speakers isn't dubbed in one voice. In-process, on
        synthetic projects (codex's and fable's reviews)."""
        import argparse
        sr = 48000
        tone = lambda s: (0.1 * np.sin(2 * np.pi * 220 * np.arange(int(round(s * sr))) / sr)).astype(np.float32)

        def sound(spans, total):
            x, full = np.zeros(int(total * sr), np.float32), tone(total)
            for a, b in spans:
                x[int(a * sr):int(b * sr)] = full[int(a * sr):int(b * sr)]
            return x

        # the pause the word times' gap overlaps, not the quieter or longer one beside it
        x = sound([(0.0, 1.5), (1.65, 2.0), (2.4, 3.4)], 3.6)  # a word's pause at 1.50-1.65, the sentences' at 2.0-2.4
        self.assertEqual(dub.pause_between(x, 1.4, 3.0, (2.0, 2.4)), (2.0, 2.4))
        x = sound([(0.0, 1.0), (1.15, 1.6), (1.9, 2.6)], 2.8)  # "One two, three. Four five.": a comma's 0.15 s, a stop's 0.3
        self.assertEqual(dub.pause_between(x, 1.0, 2.2, (1.6, 1.9)), (1.6, 1.9))
        # word times 0.4 s late: no pause overlaps their gap, so the nearest
        x = sound([(0.0, 2.0), (2.4, 3.6)], 4.0)
        self.assertEqual(dub.pause_between(x, 1.8, 3.4, (2.4, 2.8)), (2.0, 2.4))
        # A long pause still corrects drift when it misses the gap entirely. A short stop cannot.
        for length, expected in [(0.25, (2.0, 2.25)), (0.24, None)]:
            x = sound([(0.8, 2.0), (2.0 + length, 3.6)], 3.6)
            self.assertEqual(dub.pause_between(x, 1.8, 3.4, (2.4, 2.8), ends=(0.8, 3.6)), expected)
        self.assertIsNone(dub.pause_between(tone(3.0), 1.8, 2.6, (2.0, 2.2)))
        # a window cut by rounding still measures a frame
        self.assertGreater(dub.sounds_db(tone(3.0), 2.02, 2.03), -40)

        root = self.tmp / "drift"
        v = root / "videos" / "v"
        d = v / "dub" / "en"
        for p in (v / "audio", v / "data", v / "languages" / "en", d / "audio", d / "data"):
            p.mkdir(parents=True, exist_ok=True)
        put = lambda p, o: p.write_text(json.dumps(o, ensure_ascii=False), encoding="utf-8")
        sf.write(str(v / "audio" / "narration.wav"), tone(10), sr)
        sf.write(str(v / "audio" / "mix.wav"), np.column_stack([tone(10)] * 2), sr)
        put(v / "video.json", {"fps": 30, "duration": 10, "audio": "audio/mix.wav"})
        put(v / "data" / "words.json", {"lines": [{"text": "Engenharia de software. Ciência da computação.", "words": [
            {"w": "Engenharia", "start": 1.0, "end": 1.5}, {"w": "de", "start": 1.55, "end": 1.65},
            {"w": "software.", "start": 1.7, "end": 2.2}, {"w": "Ciência", "start": 3.0, "end": 3.4},
            {"w": "da", "start": 3.45, "end": 3.55}, {"w": "computação.", "start": 3.6, "end": 4.2}]}]})
        put(v / "audio" / "mix.wav.request.json", {
            "outputs": {"mix.wav": dub.sha256(v / "audio" / "mix.wav")}, "plan_file": "videos/v/mix.json",
            "plan": {"voice": "audio/narration.wav"},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 0, "end": 10}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": 0}}}})
        en = "Software engineering. Computer science."
        (v / "languages" / "en" / "narration.txt").write_text(en + "\n", encoding="utf-8")
        cwd = os.getcwd()
        os.chdir(root)
        self.addCleanup(os.chdir, cwd)

        def place(spans, words):
            sf.write(str(d / "audio" / "narration.wav"), sound(spans, 4.5), sr)
            put(d / "data" / "words.json", {"lines": [{"text": en, "words": [
                {"w": w, "start": a, "end": b} for w, (a, b) in zip(en.split(), words)]}]})
            return dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))

        # a scoff, apart from the words by a breath of silence; "Software engineering." 0.8-2.0, a pause, "Computer
        # science." 2.4-3.6, a pause inside it ("Computer | science") at 2.9-3.05. The word times leave the scoff
        # out and put the second sentence 0.4 s late, inside "Computer"
        rec = place([(0.3, 0.6), (0.8, 2.0), (2.4, 2.9), (3.05, 3.6)],
                    [(1.2, 1.7), (1.75, 2.0), (2.8, 3.3), (3.45, 4.0)])
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Software engineering.", "Computer science."], rec)
        first, second = rec["pieces"]
        self.assertLessEqual(first["src"][3], 2.4)  # the first piece ends before "Computer" starts
        self.assertLessEqual(second["src"][0], 2.4)  # the second starts with all of it
        self.assertGreaterEqual(second["src"][0], 2.0)
        self.assertLessEqual(first["src"][0], 0.3)  # the scoff before the words is kept with them
        self.assertEqual(rec["issues"], [], rec)
        placed = json.loads((d / "data" / "words-placed.json").read_text(encoding="utf-8"))["lines"][0]["words"]
        self.assertAlmostEqual(next(w for w in placed if w["w"] == "Computer")["start"], 3.0, delta=0.05)
        vo, _ = sf.read(str(d / "audio" / "voice.wav"), dtype="float32")  # (and it sounds there: codex)
        onset = 2.6 + int(np.argmax(dub.frame_db(vo, int(2.6 * sr), int(3.6 * sr)) > -40)) * 0.01
        self.assertAlmostEqual(onset, 3.0, delta=0.03)
        # word times that end early: "engineering." said to 2.0, timed to 1.6; the first piece keeps all of it
        rec = place([(0.8, 2.0), (2.1, 3.3)], [(0.8, 1.3), (1.35, 1.6), (2.1, 2.7), (2.75, 3.3)])
        self.assertGreaterEqual(rec["pieces"][0]["src"][3], 2.0, rec)
        self.assertLessEqual(rec["pieces"][1]["src"][0], 2.1, rec)
        self.assertEqual(rec["issues"], [], rec)
        # A short sentence break beside a longer stop inside a word on either side. The word must play
        # whole on its own side of the edit, even though a cut in that stop would pass the edge check.
        times = [(0.8, 1.3), (1.35, 2.0), (2.046, 2.75), (2.8, 3.3)]
        for spans in ([(0.8, 2.012), (2.044, 2.5), (2.57, 3.3)],
                      [(0.8, 1.77), (1.85, 2.012), (2.044, 3.3)]):
            rec = place(spans, times)
            first, second = rec["pieces"]
            self.assertEqual(rec["issues"], [], rec)
            self.assertTrue(2.012 <= first["src"][3] <= second["src"][0] <= 2.044, rec)
            vo, _ = sf.read(str(d / "audio" / "voice.wav"), dtype="float32")
            self.assertLess(dub.sounds_db(vo, 2.3, 2.95), -70)
            self.assertGreater(dub.sounds_db(vo, 3.01, 3.05), -40)
            self.assertEqual(second["start"], 3.0)
        # No quiet at the boundary. Joining avoids splitting the word, but loses the picture cue.
        rec = place([(0.8, 2.23), (2.3, 3.3)], times)
        self.assertEqual([p["text"] for p in rec["pieces"]], [en], rec)
        self.assertEqual(rec["issues"], [], rec)
        self.assertTrue(any("Computer" in s and "0.75 s early" in s for s in rec["sync_review"]), rec)
        # An explicit picture anchor still blocks a miss, even when there's nowhere safe to cut.
        (d / "anchors.tsv").write_text("1\tCiência\tComputer\n", encoding="utf-8")
        rec = place([(0.8, 2.23), (2.3, 3.3)], times)
        self.assertTrue(any("anchor" in s and "Computer" in s for s in rec["issues"]), rec)
        (d / "anchors.tsv").unlink()
        # word times right, a comma-like pause inside the first sentence: the cut stays in the sentences' pause
        rec = place([(0.8, 1.55), (1.7, 2.0), (2.4, 3.6)], [(0.8, 1.55), (1.7, 2.0), (2.4, 3.0), (3.05, 3.6)])
        self.assertEqual(rec["pieces"][0]["src"][2], 2.0, rec)
        self.assertGreaterEqual(rec["pieces"][0]["src"][3], 2.0)
        self.assertLessEqual(rec["pieces"][1]["src"][0], 2.4)
        self.assertEqual(rec["issues"], [], rec)
        # a breath before a word timed right: the word stays on its time and the breath isn't cut in two (codex)
        rec = place([(0.8, 1.2), (1.3, 1.6), (1.73, 2.6)], [(0.8, 1.0), (1.05, 1.2), (1.73, 2.2), (2.25, 2.6)])
        placed = json.loads((d / "data" / "words-placed.json").read_text(encoding="utf-8"))["lines"][0]["words"]
        self.assertAlmostEqual(next(w for w in placed if w["w"] == "Computer")["start"], 3.0, delta=0.02)
        self.assertEqual(rec["issues"], [], rec)
        # the same with 20 ms of quiet between the breath and the word: the word still stays on its time (codex)
        place([(0.8, 1.2), (1.3, 1.71), (1.73, 2.6)], [(0.8, 1.0), (1.05, 1.2), (1.73, 2.2), (2.25, 2.6)])
        placed = json.loads((d / "data" / "words-placed.json").read_text(encoding="utf-8"))["lines"][0]["words"]
        self.assertAlmostEqual(next(w for w in placed if w["w"] == "Computer")["start"], 3.0, delta=0.02)
        # speech running on past a meeting point that falls inside a frame: kept to there, the rest of the frame too
        x = sound([(0.5, 1.2)], 2.0)
        self.assertAlmostEqual(dub.sound_edges(x, 0.0, 0.5, 1.0, 1.125, -60.0)[1], 1.125, places=3)
        # a sound before the first words longer than the video leaves before them: trimmed, and an open issue
        rec = place([(0.0, 2.0), (2.4, 3.6)], [(1.2, 1.7), (1.75, 2.0), (2.4, 3.0), (3.05, 3.6)])
        self.assertGreaterEqual(rec["pieces"][0]["src"][0], 0.19, rec)
        self.assertTrue(any("doesn't fit its place" in i for i in rec["issues"]), rec["issues"])
        # no pause between the sentences: placed whole, from the line's start, with a note
        rec = place([(0.4, 3.6)], [(1.2, 1.7), (1.75, 2.4), (2.8, 3.3), (3.45, 4.0)])
        self.assertEqual([p["text"] for p in rec["pieces"]], [en], rec)
        self.assertTrue(any("no safe pause" in n_ for n_ in rec["notes"]), rec["notes"])
        self.assertIn("0.40 s early", rec["sync_review"][0])
        self.assertEqual(rec["issues"], [], rec)
        # the same, run together, with the only pause between two words of the first sentence (its own word times say
        # so): kept together, not cut there with "engineering" moved to the second (codex's review of the PR)
        rec = place([(0.8, 1.45), (1.6, 3.0)], [(0.8, 1.45), (1.6, 2.0), (2.0, 2.5), (2.55, 3.0)])
        self.assertEqual([p["text"] for p in rec["pieces"]], [en], rec)
        self.assertEqual(rec["issues"], [], rec)
        # word times late enough that the first sentence's own word gap sits on the real pause, with another pause
        # inside the second sentence: unsure which is theirs, the line stays whole, not cut inside "Computer science"
        rec = place([(0.8, 2.0), (2.4, 2.9), (3.05, 3.6)], [(1.2, 2.1), (2.3, 2.6), (2.8, 3.3), (3.45, 4.0)])
        self.assertEqual([p["text"] for p in rec["pieces"]], [en], rec)
        self.assertEqual(rec["issues"], [], rec)

        # two lines, the second opening on a scoff after 0.4 s of silence: halfway between their word times falls in
        # the scoff, but they meet in the pause, so the scoff opens the second piece whole (fable's second review)
        put(v / "data" / "words.json", {"lines": [
            {"text": "Engenharia de software.", "words": [{"w": "Engenharia", "start": 1.0, "end": 1.5},
                                                         {"w": "de", "start": 1.55, "end": 1.65},
                                                         {"w": "software.", "start": 1.7, "end": 2.2}]},
            {"text": "Que piada.", "words": [{"w": "Que", "start": 3.0, "end": 3.3}, {"w": "piada.", "start": 3.35, "end": 3.8}]}]})
        (v / "languages" / "en" / "narration.txt").write_text("Software engineering.\n\nWhat a joke.\n", encoding="utf-8")
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.8, 2.0), (2.4, 2.9), (2.9, 3.8)], 4.5), sr)
        put(d / "data" / "words.json", {"lines": [
            {"text": "Software engineering.", "words": [{"w": "Software", "start": 0.8, "end": 1.4},
                                                       {"w": "engineering.", "start": 1.45, "end": 2.0}]},
            {"text": "What a joke.", "words": [{"w": "What", "start": 3.0, "end": 3.2}, {"w": "a", "start": 3.25, "end": 3.3},
                                               {"w": "joke.", "start": 3.35, "end": 3.8}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertEqual(rec["issues"], [], rec)
        self.assertLessEqual(rec["pieces"][1]["src"][0], 2.4, rec)  # the scoff, all of it, before "What"
        self.assertLessEqual(rec["pieces"][0]["src"][3], 2.4, rec)
        # the same two lines 0.4 s apart in the original, the first's voice running 0.5 s past its timed words and the
        # second's breath 0.3 s before its own: they would overlap, so they meet halfway between their words, and the
        # speech that cuts off is an open issue (codex's second review: 400 ms overlapped, no issue)
        put(v / "data" / "words.json", {"lines": [
            {"text": "Engenharia de software.", "words": [{"w": "Engenharia", "start": 1.0, "end": 1.2},
                                                         {"w": "de", "start": 1.25, "end": 1.3},
                                                         {"w": "software.", "start": 1.35, "end": 1.5}]},
            {"text": "Que piada.", "words": [{"w": "Que", "start": 1.9, "end": 2.1}, {"w": "piada.", "start": 2.15, "end": 2.4}]}]})
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.5), (2.0, 2.8)], 4.5), sr)
        put(d / "data" / "words.json", {"lines": [
            {"text": "Software engineering.", "words": [{"w": "Software", "start": 0.5, "end": 0.7},
                                                       {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "words": [{"w": "What", "start": 2.3, "end": 2.45}, {"w": "a", "start": 2.5, "end": 2.55},
                                               {"w": "joke.", "start": 2.6, "end": 2.8}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        p0, p1 = rec["pieces"]
        end0 = p0["start"] + (p0["src"][3] - p0["src"][1]) / p0["tempo"]
        start1 = p1["start"] - (p1["src"][1] - p1["src"][0]) / p1["tempo"]
        self.assertLessEqual(end0, start1 + 1e-3, rec)
        self.assertTrue(any("doesn't fit its place" in i for i in rec["issues"]), rec["issues"])
        # an overlap of only the quiet after the first line's words: the quiet is given up, not the second line's
        # breath (codex's third look: 100 ms of a word cut where the sounds overlapped by 14 ms)
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.91, 2.8)], 4.5), sr)
        put(d / "data" / "words.json", {"lines": [
            {"text": "Software engineering.", "words": [{"w": "Software", "start": 0.5, "end": 0.7},
                                                       {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "words": [{"w": "What", "start": 2.3, "end": 2.45}, {"w": "a", "start": 2.5, "end": 2.55},
                                               {"w": "joke.", "start": 2.6, "end": 2.8}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertEqual(rec["issues"], [], rec)
        self.assertAlmostEqual(rec["pieces"][1]["src"][0], 1.91, places=2)
        # a line opening on a short scoff with a longer quiet after it: the scoff stays with its line (codex, fable)
        put(v / "data" / "words.json", {"lines": [
            {"text": "Engenharia de software.", "words": [{"w": "Engenharia", "start": 1.0, "end": 1.2},
                                                         {"w": "de", "start": 1.25, "end": 1.3},
                                                         {"w": "software.", "start": 1.35, "end": 1.5}]},
            {"text": "Que piada.", "words": [{"w": "Que", "start": 3.0, "end": 3.2}, {"w": "piada.", "start": 3.25, "end": 3.5}]}]})
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.2, 1.35), (1.9, 2.4)], 4.5), sr)
        put(d / "data" / "words.json", {"spokenPerWord": True, "lines": [
            {"text": "Software engineering.", "span": [0.45, 1.05], "words": [{"w": "Software", "start": 0.5, "end": 0.7},
                                                                            {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "span": [1.15, 2.45], "words": [{"w": "What", "start": 1.9, "end": 2.05},
                                                                   {"w": "a", "start": 2.1, "end": 2.15},
                                                                   {"w": "joke.", "start": 2.2, "end": 2.4}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertEqual(rec["issues"], [], rec)
        self.assertLessEqual(rec["pieces"][0]["src"][3], 1.2, rec)
        self.assertLessEqual(rec["pieces"][1]["src"][0], 1.2, rec)
        # a chuckle ending the first recording, and the second line's first word time pulled back into it: each line
        # keeps to its own recording, so the chuckle plays once, with its line (codex's fifth look: it played twice)
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.2, 1.45), (2.56, 3.3)], 4.5), sr)
        put(d / "data" / "words.json", {"spokenPerWord": True, "lines": [
            {"text": "Software engineering.", "span": [0.45, 1.6], "words": [{"w": "Software", "start": 0.5, "end": 0.7},
                                                                           {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "span": [2.5, 3.4], "words": [{"w": "What", "start": 1.78, "end": 2.7},
                                                                 {"w": "a", "start": 2.75, "end": 2.8},
                                                                 {"w": "joke.", "start": 2.85, "end": 3.3}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertGreaterEqual(rec["pieces"][0]["src"][3], 1.44, rec)  # the chuckle with its own line
        self.assertGreaterEqual(rec["pieces"][1]["src"][0], 2.5, rec)  # and not again with the next
        self.assertEqual(rec["issues"], [], rec)
        # two recordings 0.05 s apart, their silent padding overlapping: they still meet between their spans, and the
        # chuckle ending the first stays with it (codex's sixth look: it was dropped)
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.2, 1.43), (1.52, 2.5)], 4.5), sr)
        put(d / "data" / "words.json", {"spokenPerWord": True, "lines": [
            {"text": "Software engineering.", "span": [0.45, 1.5], "words": [{"w": "Software", "start": 0.5, "end": 0.7},
                                                                           {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "span": [1.45, 2.6], "words": [{"w": "What", "start": 1.52, "end": 1.9},
                                                                  {"w": "a", "start": 1.95, "end": 2.0},
                                                                  {"w": "joke.", "start": 2.05, "end": 2.5}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertGreaterEqual(rec["pieces"][0]["src"][3], 1.43, rec)
        self.assertLessEqual(rec["pieces"][0]["src"][3], 1.48, rec)
        self.assertGreaterEqual(rec["pieces"][1]["src"][0], 1.47, rec)
        # 0.03 s apart, where the middle of their overlapping air falls inside the next line: with where each sound
        # starts and ends (eleven.py writes it), they meet between the sounds (fable's and codex's seventh looks)
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.2, 1.43), (1.46, 2.5)], 4.5), sr)
        put(d / "data" / "words.json", {"spokenPerWord": True, "lines": [
            {"text": "Software engineering.", "span": [0.45, 1.58], "sound": [0.5, 1.43],
             "words": [{"w": "Software", "start": 0.5, "end": 0.7}, {"w": "engineering.", "start": 0.75, "end": 1.0}]},
            {"text": "What a joke.", "span": [1.41, 2.6], "sound": [1.46, 2.5],
             "words": [{"w": "What", "start": 1.46, "end": 1.9}, {"w": "a", "start": 1.95, "end": 2.0},
                       {"w": "joke.", "start": 2.05, "end": 2.5}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertGreaterEqual(rec["pieces"][0]["src"][3], 1.43, rec)
        self.assertLessEqual(rec["pieces"][0]["src"][3], 1.46, rec)
        self.assertGreaterEqual(rec["pieces"][1]["src"][0], 1.43, rec)
        self.assertEqual(rec["issues"], [], rec)
        # a sentence whose start was timed inside the one before: moved onto its pause, it may not run past its own
        # recording into the next line's (codex's sixth look: 128 ms of the next line played twice)
        put(v / "data" / "words.json", {"lines": [
            {"text": "Engenharia. Software.", "words": [{"w": "Engenharia.", "start": 1.0, "end": 1.3},
                                                        {"w": "Software.", "start": 1.5, "end": 1.9}]},
            {"text": "Que piada.", "words": [{"w": "Que", "start": 3.0, "end": 3.2}, {"w": "piada.", "start": 3.25, "end": 3.5}]}]})
        (v / "languages" / "en" / "narration.txt").write_text("Software. Engineering.\n\nWhat a joke.\n", encoding="utf-8")
        sf.write(str(d / "audio" / "narration.wav"), sound([(0.5, 1.0), (1.4, 2.0), (2.45, 3.3)], 4.5), sr)
        put(d / "data" / "words.json", {"spokenPerWord": True, "lines": [
            {"text": "Software. Engineering.", "span": [0.45, 2.05], "words": [{"w": "Software.", "start": 0.5, "end": 0.8},
                                                                            {"w": "Engineering.", "start": 0.82, "end": 1.9}]},
            {"text": "What a joke.", "span": [2.4, 3.4], "words": [{"w": "What", "start": 2.45, "end": 2.7},
                                                                 {"w": "a", "start": 2.75, "end": 2.8},
                                                                 {"w": "joke.", "start": 2.85, "end": 3.3}]}]})
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="en", force=False))
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Software.", "Engineering.", "What a joke."], rec)
        self.assertLessEqual(rec["pieces"][1]["src"][3], 2.05, rec)
        self.assertGreaterEqual(rec["pieces"][2]["src"][0], 2.4, rec)
        # words said twice, line by line: a phrase, one word, a stutter, Chinese; the line they were heard in; not a
        # number or a name heard another way, nor a word the text says twice
        lines = [(0, "Agora eu consigo fazer tudo."), (1, "Hmm, hold on."), (2, "Ok.")]
        heard = lambda s: [(w, float(k)) for k, w in enumerate(s.split())]
        reps = dub.repeats(lines, heard("Agora eu consigo fazer tudo. Hmm, hold on. Hmm, hold on. Ok, ok."), False)
        self.assertEqual([(r["line"], r["heard"]) for r in reps], [(2, "Hmm hold on"), (3, "ok")])  # (as heard)
        self.assertEqual(dub.repeats(lines, heard("Agora eu con- consigo fazer tudo. Hmm, hold on. Ok."), False)[0]["line"], 1)
        # the repeat said before its own words, and longer text after it than before: by its time, and without
        lines = [(0, "Good evening."), (1, "Hold on, now, I think we should talk about it.")]
        h = heard("Good evening. Hold Hold on, now, I think we should talk about it.")
        self.assertEqual(dub.repeats(lines, h, False, {0: (0.0, 1.5), 1: (1.8, 12.0)})[0]["line"], 2)
        self.assertEqual(dub.repeats(lines, h, False)[0]["line"], 2)
        self.assertEqual(dub.repeats([(0, "Eram noventa, não dez, não.")], heard("Eram 90, não dez, não."), False), [])
        self.assertEqual(dub.repeats([(0, "Não, não. Pera aí.")], heard("Não, não. Pera aí."), False), [])
        self.assertEqual(dub.repeats([(0, "嗯，等一下。")], [("嗯，等一下。嗯，等一下。", 1.0)], True)[0]["line"], 1)
        self.assertEqual(dub.repeats([(0, "好。")], [("好好。", 1.0)], True)[0]["heard"], "好")
        self.assertEqual(dub.repeats([(0, "嗯，等一下。")], [("嗯，等一下。", 1.0)], True), [])
        # loanwords in Latin letters heard in a text in another script, as transcribers write them in Hindi and
        # Bengali: credited where they sound like the text's word, a word written joined heard as two, a word heard
        # apart from its suffix (a real Bengali take); not a wrong word, even in Latin letters, a Latin word of the
        # text heard as another (a real Hindi take: "vibe" as "Wife"), a number in digits, or a word said twice
        self.assertEqual(dub.similarity("यह कंप्यूटर है", "यह computer है"), 1.0)
        self.assertEqual(dub.similarity("আমার কম্পিউটার নতুন", "আমার computer নতুন"), 1.0)
        self.assertEqual(dub.similarity("হাই লেভেল", "high level"), 1.0)  # (ভ for v, as Bengali writes it: fable)
        self.assertEqual(dub.similarity("यह एआई है", "यह AI है"), 1.0)
        self.assertEqual(dub.similarity("यह वेबपेज है", "यह web page है"), 1.0)
        self.assertGreaterEqual(dub.similarity("আমি অ্যাবস্ট্রাকশনের স্তরে নেমে সব নিজেই ঠিক করতে পারি।",
                                               "আমি abstraction এর স্তরে নেমে সব নিজেই ঠিক করতে পারি"), 0.85)
        self.assertLess(dub.similarity("यह कंप्यूटर है", "यह किताब है"), 0.85)
        for wrong in ("banana", "carpet"):  # (Latin, but not the word, or near it: codex)
            self.assertLess(dub.similarity("यह कंप्यूटर है", f"यह {wrong} है"), 0.85, wrong)
        self.assertLess(dub.similarity("कंप्यूटर गेम", "computer banana"), 0.85)  # (a right word can't carry a wrong one)
        self.assertLess(dub.similarity("यह आईफोन15 है", "यह iPhone16 है"), 0.85)
        self.assertLess(dub.similarity("vibe डॉक्टर पर भरोसा करोगे?", "Wife doctor पर भरोसा करोगे?"), 0.85)
        self.assertLess(dub.similarity("हमने दो कंप्यूटर खरीदे हैं", "हमने computer खरीदे हैं"), 0.85)
        self.assertLess(dub.similarity("यह कंप्यूटर है", "यह computer computer है"), 0.85)
        # an English contraction is English, not a loanword; a false start isn't a word heard as two (codex)
        self.assertLess(dub.similarity("Since we’re on math, can I take Pythagoras too?",  # (a real English line)
                                       "Since we are on math, can I take too?"), 0.85)
        self.assertLess(dub.similarity("मैं प्रोग्रामर हूं", "मैं pro programmer हूं"), 0.85)
        self.assertEqual(dub.similarity("यह कोडबेस है", "यह code base है"), 1.0)  # (three real Hindi takes)
        # a Latin name of the text heard respaced doesn't turn the line to words, where a dropped word shows (fable)
        self.assertLess(dub.similarity("в PowerPoint презентацию", "в Power Point"), 0.85)
        # words said twice where the text isn't in Latin letters, or told apart by a vowel sign: "computer computer"
        # for "कंप्यूटर", "हां, हां" and "না, না" (real Hindi and Bengali takes), a stutter (a real Vietnamese take);
        # not a word the text says twice, nor a laugh or a word the text writes joined and the transcript apart
        rep = lambda e, h, un=False: [r["heard"] for r in dub.repeats([(0, e)], [(h, None)], un)]
        self.assertEqual(rep("यह कंप्यूटर है", "यह computer computer है"), ["computer"])
        self.assertEqual(rep("VPN सर्वर", "VPN VPN server"), ["VPN"])
        self.assertEqual(rep("हाँ, बिल्कुल।", "हां, हां बिल्कुल।"), ["हां"])
        self.assertEqual(rep("না।", "না, না।"), ["না"])
        self.assertEqual(rep("Ừm, khoan đã.", "Ừm, kho-khoan đã."), ["kho"])
        self.assertEqual(rep("今じゃ、全部一人でできる。", "今じゃ、今じゃ全部一人でできる。", True), ["今じゃ"])  # (as written)
        # a whole line said twice without spaces; a word said twice where the rest sounds right (codex)
        self.assertEqual(rep("俺はプロンプトの技を極めた！", "俺はプロンプトの技を極めた！俺はプロンプトの技を極めた！", True),
                         ["俺はプロンプトの技を極めた"])
        self.assertEqual(rep("আমি এদের কম্পিউটার দেখি", "আমি এদের এদের computer দেখি"), ["এদের"])
        self.assertEqual(rep("सॉफ़्टवेयर पर चलता है", "software पर पर चलता है"), ["पर"])
        self.assertEqual(rep("यह कंप्यूटर साइंस है", "यह computer science science है"), ["science"])
        self.assertEqual(rep("बायबाय", "bye bye bye"), ["bye"])
        self.assertEqual(rep("আবোলতাবোল কথা", "আবোল আবোল তাবোল কথা"), ["আবোল"])  # (only a word said again: codex)
        self.assertEqual(rep("यह अच्छा C कंपाइलर है", "यह अच्छा C C compiler है"), ["C"])
        for e, h in (("टिक टिक", "tick tick"), ("ओके ओके", "okay okay"), ("हाहाहा", "ha ha ha"), ("बायबाय", "bye bye"),
                     ("यह कंप्यूटर साइंस है", "यह computer science है")):
            self.assertEqual(rep(e, h), [], h)
        # a side with a few sounding frames in silence: its level from those frames, so the pause is still found
        x = sound([(0.4, 1.0), (1.96, 2.0)], 3.0)
        self.assertEqual(dub.pause_between(x, 0.4, 2.6, (1.0, 1.96)), (1.0, 1.96))
        # a nasal mark written "m", a soft c (fable: the real "software engineering... computer science..." paragraph
        # scored 0.71 in Hindi without them)
        self.assertEqual(dub.similarity("सॉफ्टवेयर इंजीनियरिंग कंप्यूटर साइंस", "software engineering computer science"), 1.0)
        # a pause after the second sentence leaves it no speech of its own: not theirs; two word times that meet inside
        # a pause are on it, even beside a word's own pause (codex)
        x = sound([(0.8, 2.0), (2.4, 3.0), (3.55, 3.8)], 4.0)
        self.assertEqual(dub.pause_between(x, 2.5, 3.4, (3.1, 3.3)), (3.0, 3.55))
        self.assertIsNone(dub.pause_between(x, 2.5, 3.4, (3.1, 3.3), ends=(0.8, 3.4)))
        self.assertEqual(dub.pause_between(x, 1.8, 3.4, (2.0, 2.4), ends=(0.8, 3.4)), (2.0, 2.4))
        x = sound([(0.8, 1.3), (1.45, 1.85), (2.15, 3.0)], 3.5)
        self.assertEqual(dub.pause_between(x, 1.0, 2.6, (2.0, 2.0), inner=[(1.3, 1.45)]), (1.85, 2.15))
        # a line said twice and the next line silent: each line against what was heard in its own time (codex)
        self.assertEqual([r["line"] for r in dub.repeats([(0, "Go."), (1, "Go.")], [("Go.", 0.2), ("Go.", 0.6)], False,
                                                          {0: (0.0, 1.0), 1: (5.0, 6.0)})], [1])
        # a phrase of eight words said twice, and a word of one letter (codex)
        long_ = "I came here to see the beautiful mountains."
        self.assertEqual(len(dub.repeats([(0, long_)], heard(long_ + " " + long_), False)), 1)
        self.assertEqual(dub.repeats([(0, "I can do this.")], heard("I I can do this."), False)[0]["heard"], "I")
        self.assertLess(dub.similarity("There are twelve apples", "There are 90 apples"), 0.85)
        self.assertLess(dub.similarity("yes we can do it", "yes 1 2 3 4"), 0.85)
        self.assertLess(dub.similarity("kısa yazı", "uzun film"), 0.85)
        self.assertLess(dub.similarity("Hold on.", "Hold on. And then a whole other sentence nobody wrote."), 0.85)
        # a say map's tag on a several-word entry, before it or inside it: the words said once, the tag not expected
        ws = [{"w": "Agora", "spoken": "[smug, boasting] Agora eu consigo"}, {"w": "eu"}, {"w": "consigo"},
              {"w": "tudo", "spoken": "túdo"}]
        self.assertEqual(dub.said(ws), "Agora eu consigo túdo")  # (eleven.py's own check: test_eleven_pitch.py)
        ws = [{"w": "do"}, {"w": "not", "spoken": "do not [whispers] stop"}, {"w": "stop"}]
        self.assertEqual(dub.said(ws), "do not stop")
        self.assertEqual(dub.said([{"w": "York.", "spoken": "York City."}, {"w": "City"}, {"w": "life"}], True),
                         "York City. City life")  # ("New York" said "New York City" before "City life": codex)
        ws = [{"w": "I"}, {"w": "know"}, {"w": "I", "spoken": "I know I [whispers] do"}, {"w": "do"}]
        self.assertEqual(dub.said(ws), "I know I do")
        # a number in digits for a word in another script isn't credited: nothing here reads it
        self.assertLess(dub.similarity("मेरी उम्र बारह साल है", "मेरी उम्र 90 साल है"), 0.85)
        self.assertLess(dub.similarity("मेरे पास बारह कंप्यूटर हैं", "मेरे पास 90 computers हैं"), 0.85)  # (beside a loanword)
        # a transcript whose word list is empty is still checked, from its text
        (root / "out").mkdir(exist_ok=True)
        put(root / "out" / "empty.json", {"text": "go go", "words": []})
        hw = dub.heard_words(dub.Video("v"), {"cache": "out/empty.json", "transcript": "go go"})
        self.assertEqual(dub.repeats([(0, "go")], hw, False)[0]["heard"], "go")

        # two speakers: plan refuses before pricing every line in one voice
        doc = json.loads((v / "data" / "words.json").read_text(encoding="utf-8"))
        doc["lines"] = [{**doc["lines"][0], "who": "host"}, {**doc["lines"][0], "who": "guest"}]
        put(v / "data" / "words.json", doc)
        with self.assertRaises(dub.Fail) as cm:
            dub.cmd_plan(argparse.Namespace(video="v", langs="en", voice=None, model=None, source_lang="pt",
                                            approve=None, cap=None))
        self.assertIn("2 speakers (guest, host)", str(cm.exception))
        # two voices' records and one speaker: the voice named takes its own settings
        doc["lines"] = doc["lines"][:1]
        put(v / "data" / "words.json", doc)
        for name, vid, stab in (("a", "voiceA", 0.3), ("b", "voiceB", 0.7)):
            (v / "audio" / name / "narration").mkdir(parents=True, exist_ok=True)
            put(v / "audio" / name / "narration" / "narration.json",
                {"voice_id": vid, "model_id": "eleven_v3", "voice_settings": {"stability": stab}})
        o = dub.Original(dub.Video("v"))
        self.assertEqual(o.speakers()[1], ["voiceA", "voiceB"])
        self.assertEqual(o.narration_cfg("voiceB")[0]["voice_settings"]["stability"], 0.7)
        # the account's rate on that voice and model, not another model's receipts (codex)
        for name, model, cost in (("01-a", "eleven_v3", 100), ("02-b", "eleven_flash_v2_5", 50)):
            put(v / "audio" / "b" / "narration" / f"{name}.request.json",
                {"request": {"path": "/v1/text-to-speech/voiceB/with-timestamps",
                             "body": {"text": "x" * 100, "model_id": model}}, "response": {"character_cost": cost}})
        cfg_b = v / "audio" / "b" / "narration" / "narration.json"
        self.assertEqual(o.billed_rate(cfg_b, "voiceB", "eleven_v3")[0], 1.0)
        self.assertEqual(o.billed_rate(cfg_b, "voiceB")[0], 0.75)
        for name, rid in (("01-a", "r1"), ("02-b", "r2")):
            f_ = v / "audio" / "b" / "narration" / f"{name}.request.json"
            rec_ = json.loads(f_.read_text(encoding="utf-8"))
            rec_["response"]["request_id"] = rid
            put(f_, rec_)
            if rid == "r2":
                (v / "audio" / "b" / "narration" / "takes").mkdir(exist_ok=True)
                put(v / "audio" / "b" / "narration" / "takes" / "02-b-take1.request.json", rec_)
        self.assertEqual(o.billed_rate(cfg_b, "voiceB")[0], 0.75)  # (a picked take's copy counted once: codex)
        with self.assertRaises(dub.Fail) as cm:
            dub.cmd_plan(argparse.Namespace(video="v", langs="en", voice=None, model=None, source_lang="pt",
                                            approve=None, cap=None))
        self.assertIn("records name 2 voices", str(cm.exception))


if __name__ == "__main__":
    unittest.main(verbosity=2)
