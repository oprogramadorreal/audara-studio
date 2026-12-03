# /// script
# requires-python = ">=3.11"
# dependencies = ["anyascii>=0.3,<1", "numpy>=2.0,<3", "scipy>=1.13,<2", "soundfile>=0.12,<1"]
# ///
"""dub.py, offline: uv run evals/tests/test_dub.py.

A small audara project (music, two effects on a word 0.1 s apart and one at a time its record rounds, a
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
render's end) is neither dubbed nor subtitled; a track made before its inputs changed fails verify; the dub's music and effects (grouped ones
included) are the video's mix's, and the video's own mix.wav is untouched; mix.py refuses a mix with another
voice and nowhere else to go. Needs ffmpeg and uv; no network, no paid call. Two or three minutes."""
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
                        # (a time its record rounds: a copy of the rounded time lands two samples away)
                        {"file": "audio/click.wav", "at": 2 + 1 / 60}]}), encoding="utf-8")
        cls.uv(SK / "mix.py", "build", "--video", "demo")
        cls.orig_mix = dub.sha256(v / "audio" / "mix.wav")
        for code, paras in (("es", ES), ("de", DE), ("fr", FR), ("it", IT), ("pt", PT)):
            (v / "youtube" / code).mkdir(parents=True)
            (v / "youtube" / code / "narration.txt").write_text("\n\n".join(paras) + "\n", encoding="utf-8")

    @classmethod
    def uv(cls, script: Path, *args, ok=(0,)) -> subprocess.CompletedProcess:
        r = subprocess.run(["uv", "run", "--quiet", str(script), *args], cwd=cls.root, env=cls.env, capture_output=True,
                           text=True, encoding="utf-8", errors="replace")
        if ok is not None and r.returncode not in ok:
            raise AssertionError(f"{script.name} {' '.join(args)} exited {r.returncode}:\n{r.stdout}\n{r.stderr}")
        return r

    def dub(self, *args, ok=(0,)) -> tuple[int, dict, str]:
        r = self.uv(SK / "dub.py", *args, "--json", ok=None)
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
        self.dub("mix", "--video", "demo", "--lang", "es")
        self.assertTrue((self.v / "youtube" / "es" / "mix.wav").is_file())
        self.assertEqual(dub.sha256(self.v / "audio" / "mix.wav"), self.orig_mix, "the video's own mix changed")
        drec = json.loads((self.v / "youtube" / "es" / "mix.wav.request.json").read_text(encoding="utf-8"))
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
        shutil.copytree(self.v, tight, ignore=shutil.ignore_patterns("dub", "youtube"))
        words = json.loads((tight / "data" / "words.json").read_text(encoding="utf-8"))
        end = words["lines"][-1]["end"]
        plan = json.loads((tight / "mix.json").read_text(encoding="utf-8"))
        plan["duration"] = round(end + 0.6, 2)
        (tight / "mix.json").write_text(json.dumps(plan), encoding="utf-8")
        self.uv(SK / "mix.py", "build", "--video", "tight")
        (tight / "youtube" / "es").mkdir(parents=True)
        (tight / "youtube" / "es" / "narration.txt").write_text("\n\n".join(TIGHT) + "\n", encoding="utf-8")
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
        dub.paid_stt = lambda v_, l_, args, what, secs: heard.append(args[1]) or {"transcript": new, "language": "xx"}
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
        self.assertAlmostEqual(sf.info(str(self.v / "youtube" / "es" / "mix.wav")).duration, 31.0, places=3)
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
        for p in (v / "audio", v / "data", v / "youtube" / "es", d / "audio", d / "data"):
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
        (v / "youtube" / "es" / "narration.txt").write_text("Inicio cortado. Final conservado.\n", encoding="utf-8")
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
        r = subprocess.run(["bun", str(REPO / "skills/youtube-package/scripts/youtube.ts"), "srt", "--video", "v",
                            "--lang", "es"], cwd=root, capture_output=True, text=True, encoding="utf-8")
        srt = (v / "youtube" / "es" / "subtitles.es.srt").read_text(encoding="utf-8")
        placed = json.loads((d / "data" / "words-placed.json").read_text(encoding="utf-8"))["lines"][0]["words"]
        self.assertIn("timed on its dubbed voice", r.stdout, r.stdout + r.stderr)
        self.assertNotIn("Inicio", srt)
        last = srt.strip().split("\n")[1].split(" --> ")[1]
        h, m, rest = last.split(":")
        self.assertGreaterEqual(int(h) * 3600 + int(m) * 60 + float(rest.replace(",", ".")), placed[-1]["end"] - 1e-3, srt)
        # a translation whose sentences don't match: the trimmed part can't be told apart, an open issue
        (v / "youtube" / "es" / "narration.txt").write_text("Inicio cortado y final conservado.\n", encoding="utf-8")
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
        for p in (v / "audio", v / "data", v / "youtube" / "es", d / "audio", d / "data"):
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
            "plan": {"voice": {"file": "audio/narration.wav", "from": 5, "at": 2, "dur": 2}},
            "resolved": {"duration": 10, "voice": [{"file": "videos/v/audio/narration.wav", "at": 2, "end": 4}],
                         "timing_data": {"words.json": {"layer": "voice", "shift_s": -3}}}})
        es = "Antes del bloque. Dentro del bloque. Después del bloque."
        (v / "youtube" / "es" / "narration.txt").write_text(es + "\n", encoding="utf-8")
        put(d / "data" / "words.json", {"lines": [{"text": es, "words": [
            {"w": w, "start": 0.5 + k * 0.5, "end": 0.9 + k * 0.5} for k, w in enumerate(es.split())]}]})
        take_audio(d, 6)
        srt = lambda code, f: (subprocess.run(["bun", str(REPO / "skills/youtube-package/scripts/youtube.ts"), "srt",
                                               "--video", "v", "--lang", code], cwd=root, capture_output=True, text=True,
                                              encoding="utf-8"), f.read_text(encoding="utf-8") if f.is_file() else "")
        # the video's own subtitles, and a translation's before any dub: only the sentence the block plays
        r, own = srt("en", v / "youtube" / "subtitles.en.srt")
        self.assertIn("Inside", own, r.stdout + r.stderr)
        self.assertNotIn("Before", own)
        self.assertNotIn("After", own)
        r, tr = srt("es", v / "youtube" / "es" / "subtitles.es.srt")
        self.assertIn("Dentro", tr, r.stdout + r.stderr)
        self.assertNotIn("Antes", tr)
        self.assertNotIn("Después", tr)
        self.assertIn("2 translated sentence(s) left out", r.stdout)
        # the dub: the sentence the block plays, where it plays
        rec = dub.cmd_place(argparse.Namespace(video="v", lang="es", force=False))
        self.assertEqual([p["text"] for p in rec["pieces"]], ["Dentro del bloque."])
        self.assertEqual(rec["pieces"][0]["target"], 2.5)
        self.assertEqual(rec["issues"], [])
        r, tr = srt("es", v / "youtube" / "es" / "subtitles.es.srt")
        self.assertIn("timed on its dubbed voice", r.stdout, r.stdout + r.stderr)
        self.assertNotIn("Antes", tr)
        self.assertNotIn("Después", tr)

    def test_17_nothing_after_a_shorter_renders_end(self):
        """A 10 s mix and a 5 s final render: a sentence at 6 s, which the video never plays, isn't dubbed (codex's
        sixth review). In-process, on a synthetic project."""
        import argparse
        root = self.tmp / "short"
        v = root / "videos" / "v"
        d = v / "dub" / "es"
        for p in (v / "audio", v / "data", v / "youtube" / "es", d / "audio", d / "data", root / "out" / "v"):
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
        (v / "youtube" / "es" / "narration.txt").write_text(es + "\n", encoding="utf-8")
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
        (v / "youtube" / "es" / "narration.txt").write_text("Hola.\n", encoding="utf-8")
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
        (v / "youtube" / "es" / "narration.txt").write_text("Hola mundo.\n", encoding="utf-8")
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
        self.assertIsNone(dub.pause_between(tone(3.0), 1.8, 2.6, (2.0, 2.2)))
        # a window cut by rounding still measures a frame
        self.assertGreater(dub.sounds_db(tone(3.0), 2.02, 2.03), -40)

        root = self.tmp / "drift"
        v = root / "videos" / "v"
        d = v / "dub" / "en"
        for p in (v / "audio", v / "data", v / "youtube" / "en", d / "audio", d / "data"):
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
        (v / "youtube" / "en" / "narration.txt").write_text(en + "\n", encoding="utf-8")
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
        self.assertTrue(any("doesn't pause" in n_ for n_ in rec["notes"]), rec["notes"])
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
        (v / "youtube" / "en" / "narration.txt").write_text("Software engineering.\n\nWhat a joke.\n", encoding="utf-8")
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
        (v / "youtube" / "en" / "narration.txt").write_text("Software. Engineering.\n\nWhat a joke.\n", encoding="utf-8")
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
        # loanwords in Latin letters heard in a text in another script; a wrong word, a number in digits (nothing here
        # reads it), extra speech or Turkish letters are not
        self.assertEqual(dub.similarity("यह कंप्यूटर है", "यह computer है"), 1.0)
        self.assertEqual(dub.similarity("আমার কম্পিউটার নতুন", "আমার computer নতুন"), 1.0)
        self.assertLess(dub.similarity("यह कंप्यूटर है", "यह किताब है"), 0.85)
        self.assertLess(dub.similarity("यह कंप्यूटर है", "यह banana है"), 0.85)  # (Latin, but not the word: codex)
        self.assertEqual(dub.similarity("আমার গেম চলে", "আমার game চলে"), 1.0)
        for wrong in ("cat", "carpet", "hamster"):  # (Latin words near enough to fool a looser bar: codex)
            self.assertLess(dub.similarity("यह कंप्यूटर है", f"यह {wrong} है"), 0.85, wrong)
        self.assertLess(dub.similarity("कंप्यूटर गेम", "computer banana"), 0.85)  # (a right word can't carry a wrong one)
        self.assertEqual(dub.similarity("আমি এআই চাই", "আমি AI চাই"), 1.0)  # (letters, where there's no consonant)
        self.assertEqual(dub.similarity("यह एआई है", "यह AI है"), 1.0)
        self.assertEqual(dub.similarity("হাই লেভেল", "high level"), 1.0)  # (ভ for v, as Bengali writes it: fable)
        self.assertLess(dub.similarity("यह किताब है", "यह table है"), 0.85)
        # runs of different lengths aligned word by word; numbers in names agree (codex)
        self.assertEqual(dub.similarity("मेरे पास कंप्यूटर ए आई है", "मेरे पास computer AI है"), 1.0)
        self.assertLess(dub.similarity("मेरे पास कंप्यूटर ए आई है", "मेरे पास computer 90 है"), 0.85)
        self.assertLess(dub.similarity("यह आईफोन15 है", "यह iPhone16 है"), 0.85)
        self.assertEqual(dub.similarity("यह आईफोन15 है", "यह iPhone15 है"), 1.0)
        self.assertEqual(dub.similarity("هذا آيفون١٥", "هذا iPhone١٥"), 1.0)  # (digits of any script: codex)
        # a number left out isn't credited to the word beside it; a written word heard as two is (codex)
        self.assertLess(dub.similarity("हमने दो कंप्यूटर खरीदे हैं", "हमने computer खरीदे हैं"), 0.85)
        self.assertEqual(dub.similarity("यह वेबपेज है", "यह web page है"), 1.0)
        self.assertEqual(dub.similarity("यह चैटबॉट है", "यह chat bot है"), 1.0)
        # the alignment that credits the most, in order: an added word isn't taken into a compound, letters' names are
        # read whatever the case, a number before a word stays uncredited, an earlier compound isn't skipped (codex)
        self.assertLess(dub.similarity("यह कंप्यूटर है", "यह no computer है"), 0.85)
        for ai in ("AI", "Ai", "ai"):
            self.assertEqual(dub.similarity("यह ए आई है", f"यह {ai} है"), 1.0, ai)
        self.assertLess(dub.similarity("दो सिम", "SIM"), 0.85)
        self.assertEqual(dub.similarity("गेम प्ले, लेवल डिज़ाइन, गेमप्ले लूप", "gameplay, level design, gameplay loop"), 1.0)
        # no smaller run would do, on either side: "two" isn't credited, or added unseen (codex)
        self.assertLess(dub.similarity("वे दो चैट बॉट हैं", "वे chatbot हैं"), 0.85)
        self.assertLess(dub.similarity("यह वेबपेज है", "यह web page two है"), 0.85)
        self.assertEqual(dub.similarity("यह वेब पेज है", "यह webpage है"), 1.0)  # (two written as one heard: fable)
        # a word between two isn't taken in ("web or page"); a name's first letter said by its name ("आई फोन 15" for
        # "iPhone15"); acronyms then compounds kept in step however far apart their lengths take them (codex)
        self.assertLess(dub.similarity("यह वेब या पेज है", "यह webpage है"), 0.85)
        self.assertLess(dub.similarity("यह वेबपेज है", "यह web or page है"), 0.85)
        self.assertEqual(dub.similarity("यह आई फोन 15 है", "यह iPhone15 है"), 1.0)
        self.assertLess(dub.similarity("यह आई फोन 15 है", "यह iPhone16 है"), 0.85)
        self.assertEqual(dub.similarity(" ".join(["ए आई"] * 12 + ["वेबपेज"] * 12),
                                        " ".join(["AI"] * 12 + ["web page"] * 12)), 1.0)
        # every pairing at any length: acronyms and compounds that move the alignment far from even, in a run of 300
        # written words, the size where a band around it once cut it off (codex)
        plain = ["कंप्यूटर", "सॉफ्टवेयर", "गेम", "लेवल", "वीडियो"] * 40
        self.assertEqual(dub.similarity(" ".join(["एच टी एम एल"] * 25 + ["वेबपेज"] * 25 + plain),
                                        " ".join(["HTML"] * 25 + ["web page"] * 25
                                                 + ["computer", "software", "game", "level", "video"] * 40)), 1.0)
        # a first letter by its name only with a consonant after it, punctuation aside, and its rest no longer than
        # needed (codex)
        self.assertLess(dub.similarity("यह सी कंपाइलर है", "यह compiler है"), 0.85)
        self.assertLess(dub.similarity("यह सी कोड है", 'यह "code" है'), 0.85)
        self.assertLess(dub.similarity("ई और मेल", "email"), 0.85)
        self.assertEqual(dub.similarity("यह ई मेल है", "यह email है"), 1.0)
        self.assertEqual(dub.similarity("यह आई पैड एयर है", "यह iPadAir है"), 1.0)
        # the rest of the word heard, not all of it, vowels breaking a tie; a symbol isn't said; a letter by its name
        self.assertLess(dub.similarity("यह सी क्ला इंट है", "यह client है"), 0.85)  # (codex)
        self.assertEqual(dub.similarity("यह ई इंक है", "यह eInk है"), 1.0)  # (codex)
        self.assertEqual(dub.similarity("यह जावा है", "यह Java™ है"), 1.0)  # (codex)
        self.assertEqual(dub.similarity("यह सी कोड है", "यह C code है"), 1.0)  # (fable)
        # a letter's name told from its neighbours (B, not P; Y; M, not N), and only a letter alone ("C.", not "C++");
        # a symbol that is said stays (codex)
        self.assertEqual(dub.similarity("बी दबाएँ", "B दबाएँ"), 1.0)
        self.assertLess(dub.similarity("बी दबाएँ", "P दबाएँ"), 0.85)
        self.assertEqual(dub.similarity("वाई दबाएँ", "Y दबाएँ"), 1.0)
        self.assertLess(dub.similarity("यह एम है", "यह N है"), 0.85)
        self.assertEqual(dub.similarity("यह सी है", "यह C. है"), 1.0)
        self.assertLess(dub.similarity("यह सी है", "यह C++ है"), 0.85)
        self.assertEqual(dub.similarity("यह ई इंक है", "यह eInk™ है"), 1.0)
        self.assertEqual(dub.similarity("यह मैट्रि क्स 2×2 है", "यह matrix2x2 है"), 1.0)
        self.assertLess(dub.similarity("यह मैट्रि क्स 2×2 है", "यह matrix22 है"), 0.85)
        # letters' names as other scripts write them; no name with a number; a letter beside its own script's
        # punctuation or in full width; a letter alone only by its name; a name with "+" or a decimal isn't one (codex)
        self.assertEqual(dub.similarity("سي دي", "CD"), 1.0)
        self.assertEqual(dub.similarity("एफ दबाएँ", "F दबाएँ"), 1.0)
        self.assertEqual(dub.similarity("ভি চাপুন", "V চাপুন"), 1.0)
        self.assertLess(dub.similarity("एम2 चुनें", "M चुनें"), 0.85)
        self.assertEqual(dub.similarity("दबाएँ सी।", "दबाएँ C।"), 1.0)
        self.assertEqual(dub.similarity("दबाएँ सी", "दबाएँ Ｃ"), 1.0)
        self.assertLess(dub.similarity("ई दबाएँ", "I दबाएँ"), 0.85)
        self.assertLess(dub.similarity("यह एच डी आर है", "यह HDR+ है"), 0.85)
        self.assertLess(dub.similarity("यह आई ओ एस 12 है", "यह iOS1.2 है"), 0.85)
        self.assertLess(dub.similarity("उसके दिल में", "उसके D में"), 0.85)  # ("दिल" is no letter's name: fable)
        # letters' names as each script writes them; a run of them heard only letter by letter, any length; no name with
        # a symbol or already in Latin letters (codex)
        for c in dub.NATIVE:
            for n in dub.NATIVE[c].split():
                if "-" not in n:  # (a name of two words is found as two: "нажми дабл-ю" below)
                    self.assertIn(c, dub.letter_named(n), n)
        self.assertEqual(dub.similarity("اضغط واي", "اضغط Y"), 1.0)
        self.assertLess(dub.similarity("اضغط واي", "اضغط V"), 0.85)
        self.assertEqual(dub.similarity("اضغط زد", "اضغط Z"), 1.0)
        self.assertLess(dub.similarity("यह वी पी एन है", "यह VPM है"), 0.85)
        self.assertLess(dub.similarity("यह पी डी एफ है", "यह PDF/A है"), 0.85)
        self.assertEqual(dub.similarity("एल जी बी टी क्यू आई ए", "LGBTQIA"), 1.0)
        self.assertLess(dub.similarity("सी++ सीखें", "C सीखें"), 0.85)
        self.assertLess(dub.similarity("ये AI मॉडल हैं", "ये I model हैं"), 0.85)
        # a name compared within its own script as written ("فاي" isn't "في", V; Russian "бы" isn't Arabic "بي"), an
        # invisible joiner or direction mark aside, a name of two words; symbols said heard too; a word already in Latin
        # letters heard as itself (codex)
        self.assertEqual(dub.similarity("واي فاي", "WiFi"), 1.0)
        self.assertLess(dub.similarity("واي فاي", "YV"), 0.85)
        self.assertLess(dub.similarity("если бы", "если P"), 0.85)
        self.assertEqual(dub.similarity("اضغط ڤي", "اضغط V"), 1.0)
        self.assertEqual(dub.similarity("दबाएँ डब्ल्" + chr(0x200D) + "यू", "दबाएँ W"), 1.0)
        self.assertEqual(dub.similarity("اضغط " + chr(0x200F) + "سي", "اضغط C"), 1.0)
        self.assertEqual(dub.similarity("нажми дабл-ю", "нажми W"), 1.0)
        self.assertLess(dub.similarity("اضغط إف", "اضغط F#"), 0.85)
        self.assertLess(dub.similarity("اضغط إف#", "اضغط F"), 0.85)
        self.assertLess(dub.similarity("VPN मॉडल", "VPM model"), 0.85)
        # (codex, as regressions) a capital letter; a nukta; a script the table hasn't; "C++" isn't "C"; the part in
        # Latin letters of a word heard as it is; an invisible mark on the heard side
        self.assertEqual(dub.similarity("Эй би си", "ABC"), 1.0)
        self.assertLess(dub.similarity("यह पी डी एफ़ है", "यह BDF है"), 0.85)
        self.assertEqual(dub.similarity("नज़र करें डी एफ़", "नज़र करें DF"), 1.0)
        self.assertEqual(dub.similarity("બી બી સી", "BBC"), 1.0)
        self.assertEqual(dub.similarity("לחץ סי", "לחץ C"), 1.0)
        self.assertLess(dub.similarity("C++ कोड", "C code"), 0.85)
        self.assertEqual(dub.similarity("Git हब खोलें", "GitHub खोलें"), 1.0)
        self.assertEqual(dub.similarity("आई Pad खोलें", "iPad खोलें"), 1.0)
        self.assertLess(dub.similarity("आई Pad खोलें", "iPod खोलें"), 0.85)
        self.assertEqual(dub.similarity("اضغط سي", "اضغط " + chr(0x200E) + "C"), 1.0)
        # (fable, as regressions) a word in Latin letters heard with other spacing, a number beside it as it is; a slash
        # isn't said
        self.assertEqual(dub.similarity("यह ChatGPT मॉडल है", "यह Chat GPT model है"), 1.0)
        self.assertEqual(dub.similarity("Wi-Fi नेटवर्क धीमा है", "WiFi network धीमा है"), 1.0)
        self.assertEqual(dub.similarity("GPT-4 मॉडल नया है", "GPT4 model नया है"), 1.0)
        self.assertLess(dub.similarity("GPT-4 मॉडल नया है", "GPT5 model नया है"), 0.85)
        self.assertEqual(dub.similarity("यह टीसीपी आईपी है", "यह TCP/IP है"), 1.0)
        # (codex) wrong takes that passed: a word dropped beside a word in Latin letters ("मत", don't), a spoken letter
        # dropped before one, Z for G, Hebrew V for B, a number's slash or point, an operator apart, F♯ for F
        self.assertLess(dub.similarity("Power पॉइंट मत खोलें", "PowerPoint खोलें"), 0.85)
        self.assertEqual(dub.similarity("Power पॉइंट खोलें", "PowerPoint खोलें"), 1.0)
        self.assertLess(dub.similarity("यह सी कंपाइलर Pro है", "यह CompilerPro है"), 0.85)
        self.assertLess(dub.similarity("ज़ी टीवी", "G TV"), 0.85)
        self.assertEqual(dub.similarity("בי בי סי", "BBC"), 1.0)
        self.assertLess(dub.similarity("בי בי סי", "VVC"), 0.85)
        self.assertLess(dub.similarity("1/2 कप", "12 cup"), 0.85)
        self.assertLess(dub.similarity("1.5 कप", "12 cup"), 0.85)
        self.assertLess(dub.similarity("C ++ कोड", "C code"), 0.85)
        self.assertEqual(dub.similarity("C ++ कोड", "C++ code"), 1.0)
        self.assertLess(dub.similarity("F♯ मेजर", "F major"), 0.85)
        self.assertEqual(dub.similarity("F♯ मेजर", "F# major"), 1.0)
        self.assertEqual(dub.similarity("Git हब खोलें", "GitHub™ खोलें"), 1.0)
        # (codex) more wrong takes that passed: a fraction, an Arabic decimal, a minus, a flat; a word in Latin letters
        # taken from the start of a heard word; a negating prefix dropped; Z heard as G in the same script; and a
        # loanword said twice inside a stretch heard in Latin letters
        self.assertLess(dub.similarity("½ कप डालें", "12 cup डालें"), 0.85)
        self.assertEqual(dub.similarity("½ कप डालें", "1/2 cup डालें"), 1.0)
        self.assertLess(dub.similarity("١٫٥ لتر", "١٥ liter"), 0.85)
        self.assertLess(dub.similarity("−12 डेसीबल", "12 decibel"), 0.85)
        self.assertEqual(dub.similarity("-12 डेसीबल", "-12 decibel"), 1.0)
        self.assertLess(dub.similarity("B♭ मेजर", "B major"), 0.85)
        self.assertLess(dub.similarity("स्क्रीन पर No नोटिफिकेशन्स लिखा है", "स्क्रीन पर Notifications लिखा है"), 0.85)
        self.assertLess(dub.similarity("ऐप अनइंस्टॉल करें", "ऐप install करें"), 0.85)
        self.assertEqual(dub.similarity("ऐप अनइंस्टॉल करें", "ऐप uninstall करें"), 1.0)
        self.assertLess(dub.similarity("आवाज़ अनम्यूट करें", "आवाज़ mute करें"), 0.85)
        self.assertLess(dub.similarity("ए टू ज़ी गाइड", "ए टू जी guide"), 0.85)
        self.assertEqual(dub.repeats([(0, "आज हम कंप्यूटर की गति मापते हैं")],
                                     [("आज हम computer computer की गति मापते हैं", None)], False)[0]["heard"], "computer")
        self.assertEqual(dub.repeats([(0, "आज हम कंप्यूटर की गति मापते हैं")], [("आज हम computer की गति मापते हैं", None)],
                                     False), [])
        # (fable) a number written another way costs nothing, as on main; one with a point is in Latin letters
        self.assertEqual(dub.similarity("10,000", "10000"), 1.0)
        self.assertEqual(dub.similarity("Em 1,5 s", "Em 1.5 s"), 1.0)
        self.assertGreaterEqual(dub.similarity("यह डेढ़ जीबी रैम है", "यह 1.5 GB RAM है"), 0.8)
        # (codex) more wrong takes: a number's marks inside a word, a leading point, a minus apart; a prefix swapped for
        # its opposite (though "d"/"ds" is noise: "design"); a word in Latin letters at either edge; repeats across
        # scripts, beside the text's own, and longer than four words; "tom tom" for "tomtom" isn't one
        self.assertLess(dub.similarity("अब 1.5लीटर पानी लें", "अब 1/5liter पानी लें"), 0.85)
        self.assertLess(dub.similarity(".5 लीटर लें", "5 liter लें"), 0.85)
        self.assertLess(dub.similarity("− 12 डेसीबल", "12 decibel"), 0.85)
        self.assertEqual(dub.similarity("− 12 डेसीबल", "-12 decibel"), 1.0)
        self.assertLess(dub.similarity("अब फ़ाइल एन्क्रिप्ट करें", "अब फ़ाइल decrypt करें"), 0.85)
        self.assertLess(dub.similarity("ऐप इनेबल करें", "ऐप disable करें"), 0.85)
        self.assertLess(dub.similarity("स्क्रीन पर No नोटिफिकेशन्स Dashboard दिखता है",
                                       "स्क्रीन पर NotificationsDashboard दिखता है"), 1.0)
        self.assertEqual(dub.similarity("यह i फोन है", "यह iPhone है"), 1.0)
        rep = lambda e, h: [x["heard"] for x in dub.repeats([(0, e)], [(h, None)], False)]
        self.assertEqual(rep("आज हम कंप्यूटर की गति मापते हैं", "आज हम computer कंप्यूटर की गति मापते हैं"), ["computer"])
        self.assertEqual(rep("कंप्यूटर टिक टिक", "computer computer tick tick"), ["computer"])
        self.assertEqual(rep("कंप्यूटर टिक टिक", "computer tick tick"), [])
        self.assertEqual(rep("ऑनलाइन कंप्यूटर साइंस डिग्री प्रोग्राम",
                             "online computer science degree program online computer science degree program"),
                         ["online computer science degree program"])
        self.assertEqual(rep("Play the tomtom now", "Play the tom tom now"), [])
        # (fable) within one script a sound written apart isn't said twice; the line it falls in; the word as heard
        self.assertEqual(rep("Hahaha", "Ha ha ha"), [])
        self.assertEqual([(x["line"], x["heard"]) for x in dub.repeats(
            [(0, "आज हम कंप्यूटर"), (1, "सर्वर चलाते हैं")], [("आज हम computer server server चलाते हैं", None)], False)],
            [(2, "server")])
        self.assertEqual(rep("आज हम कंप्यूटर की गति", "आज हम कंप्यूटर कंप्यूटर की गति"), ["कंप्यूटर"])
        # (codex) each word in Latin letters at an edge weighed alone; a minus before a point; a range; a whole number
        # and its fraction; a decimal comma a point; an acronym said twice, once in each script; a doubled word in
        # Latin letters beside one in Hindi; a Japanese repeat shown as written
        self.assertLess(dub.similarity("अब Show No नोटिफिकेशन्स चुनें", "अब ShowNotifications चुनें"), 0.85)
        self.assertLess(dub.similarity("−.5 डिग्री", ".5 degree"), 0.85)
        self.assertEqual(dub.similarity("− .5 डेसीबल", "-.5 decibel"), 1.0)
        self.assertLess(dub.similarity("3–5 मिनट रुकें", "35 minute रुकें"), 0.85)
        self.assertLess(dub.similarity("1½ कप लें", "11/2 cup लें"), 0.85)
        self.assertEqual(dub.similarity("1,5литра", "1.5liter"), 1.0)
        self.assertEqual(rep("सर्वर से वी पी एन जोड़ें", "सर्वर से VPN वी पी एन जोड़ें"), ["VPN"])
        self.assertEqual(rep("मेरी कंप्यूटर सेटिंग्स देखो", "मेरी computer computer सेटिंग देखो"), ["computer"])
        self.assertEqual([x["heard"] for x in dub.repeats([(0, "ゲームです")], [("ゲームゲームです", None)], True)], ["ゲーム"])
        # (fable) a hyphen apart is a dash, not a minus; across scripts the text's words as written, a word joined in the
        # text heard in two, a number the text says twice
        self.assertEqual(dub.similarity("यह कमरा - 12 सर्वर वाला है", "यह कमरा 12 server वाला है"), 1.0)
        self.assertEqual(dub.similarity("1,5लीटर", "1.5liter"), 1.0)
        for e, h in (("यह सो सो है", "यह so so है"), ("बायबाय", "bye bye"), ("हाहाहा", "ha ha ha"), ("बाईस बाईस", "22 22")):
            self.assertEqual(rep(e, h), [], h)
        self.assertEqual(rep("यह साइंस है", "यह science साइंस है"), ["science"])
        # (codex) a three-place decimal and a product kept; a joined word stands for the copies it sounds like, no
        # more; a number pairs with the text's own where it falls; a repeat across a stretch's edge; one in the other
        # script beside a word in Latin letters; an acronym beside letters' names of two words
        self.assertLess(dub.similarity(".125किलो", "125kilo"), 0.85)
        self.assertLess(dub.similarity("23.976फ्रेम", "23976frame"), 0.85)
        self.assertLess(dub.similarity("3×5 मैट्रिक्स", "35 matrix"), 0.85)
        self.assertEqual(dub.similarity("3×5 मैट्रिक्स", "3x5 matrix"), 1.0)
        self.assertEqual(rep("बायबाय", "bye bye bye"), ["bye"])
        self.assertEqual(rep("हाहाहा", "ha ha ha"), [])
        self.assertEqual(rep("टुक टुक नंबर बाईस", "tuktuk number 22 22"), ["22"])
        self.assertEqual(rep("VPN सर्वर", "VPN VPN server"), ["VPN"])
        self.assertEqual(rep("VPN वीपीएन", "VPN VPN"), [])
        self.assertEqual(rep("मेरा computer नया है", "मेरा computer कंप्यूटर नया है"), ["कंप्यूटर"])
        self.assertEqual(rep("формат дабл-ю эй ви", "формат WAV дабл-ю эй ви"), ["WAV"])
        # (fable, a regression from main) without a loanword credited, characters decide, as on main: one long word
        # wrong in seven fails
        self.assertLess(dub.similarity("Eu quero muito aprender programação hoje mesmo",
                                       "Eu quero muito aprender culinária hoje mesmo"), 0.85)
        self.assertLess(dub.similarity("वह आज अपने विश्वविद्यालय में पढ़ने जा रहा है", "वह आज अपने घर में पढ़ने जा रहा है"), 0.85)
        # (fable) "web web" is said twice, "okay okay" for "ओके ओके" isn't; ranges with any dash; ज़ is z
        self.assertEqual(rep("यह वेब है", "यह web web है"), ["web"])
        self.assertEqual(rep("ओके ओके", "okay okay"), [])
        self.assertEqual(dub.similarity("3–5 मिनट रुकें", "3-5 minute रुकें"), 1.0)
        self.assertEqual(dub.similarity("यह यूज़र है", "यह user है"), 1.0)
        # (codex) division, percent and a range's dash kept; a number's place not a repeat its words already have; a
        # repeat across an edge by its marks and by the heard words it takes; joined words one after another
        self.assertLess(dub.similarity("6÷2 सेकंड रुकें", "62 second रुकें"), 0.85)
        self.assertLess(dub.similarity("5% कैशबैक मिलेगा", "5 cashback मिलेगा"), 0.85)
        self.assertLess(dub.similarity("3–5मिलीमीटर", "3x5millimeter"), 0.85)
        self.assertEqual(dub.similarity("3–5मिलीमीटर", "3–5millimeter"), 1.0)
        self.assertEqual(rep("टुक टुक बाईस", "tuktuk 22 22"), ["22"])
        self.assertEqual(rep("Bel Air एयरपोर्ट", "Bel Air air port"), [])
        self.assertEqual(rep("संख्या 1.5, 15 हैं", "numbers 1.5, 15 हैं"), [])
        self.assertEqual(rep("बायबाय बायबाय", "bye bye bye bye"), [])
        self.assertEqual(rep("बायबाय बायबाय", "bye bye bye bye bye"), ["bye"])
        # (fable) two numbers a dash joins are two numbers: a range heard apart, a year and a count, a date
        self.assertEqual(dub.similarity("यह 10 - 12 मॉडल हैं", "यह 10 12 model हैं"), 1.0)
        self.assertEqual(dub.similarity("साल 2024 - 15 सर्वर लगे", "साल 2024 15 server लगे"), 1.0)
        # (codex, a regression from main) a word in Latin letters heard as it is doesn't turn a line to words: a word
        # dropped there fails as on main; Arabic ٪ is %; four "ha" for "हाहाहाहा"
        self.assertLess(dub.similarity("В PowerPoint автосохранение по умолчанию уже включено",
                                       "В Power Point по умолчанию уже включено"), 0.85)
        self.assertLess(dub.similarity("احصل على ٥٪ كاشباك", "احصل على ٥ cashback"), 0.85)
        self.assertEqual(rep("हाहाहाहा", "ha ha ha ha"), [])
        # (codex) a name heard twice with other spacing; a copy beside a stretch whose text is in Latin letters; a digit
        # of any script by its value; a capital X between digits
        self.assertEqual(rep("আমি RPG Maker দিয়ে গেম বানাই", "আমি RPGMaker RPGMaker দিয়ে গেম বানাই"), ["RPGMaker"])
        self.assertEqual(rep("আমি RPG Maker দিয়ে গেম বানাই", "আমি RPGMaker দিয়ে গেম বানাই"), [])
        self.assertEqual(rep("এটা AI-native টুল", "এটা AI AI নেটিভ টুল"), ["AI"])
        self.assertEqual(rep("এটা AI-native টুল", "এটা AI নেটিভ টুল"), [])
        self.assertEqual(dub.similarity("२ मिनट रुकें", "2 minute रुकें"), 1.0)
        self.assertEqual(dub.similarity("3×5मिलीमीटर", "3X5millimeter"), 1.0)
        # (codex) a stutter in either script beside a stretch heard with other spacing; a copy a compound needs isn't
        # one; digits by their value in the comparison by characters too
        self.assertEqual(rep("আমি RPG Maker দিয়ে গেম বানাই", "আমি RPGMaker দিয়ে দিয়ে গেম বানাই"), ["দিয়ে"])
        self.assertEqual(rep("Bel Air Airport", "Bel Air air पोर्ट"), [])
        self.assertEqual(rep("Haha that is funny", "Ha ha ha ha that is funny"), [])  # (a laugh stretched: fable)
        # (a line without loanwords is compared by characters as on main, digits as written: "123456" for "١٢٣٤٥٦" is
        # refused there, as on main, and recorded; a wrong number is refused too)
        self.assertLess(dub.similarity("١٢٣٤٥٦", "1234556"), 0.85)
        # (codex) the right "123456" for "١٢٣٤٥٦" on a line without loanwords is refused as on main (recorded); a name of a
        # sound said twice isn't a laugh; the word beside a copy decides where the whole can't
        self.assertLess(dub.similarity("١٢٣٤٥٦", "123456"), 0.85)
        self.assertEqual(rep("Choose Bora Bora for the next stop", "Choose BoraBora BoraBora for the next stop"), ["BoraBora"])
        self.assertEqual(rep("Bel Air Airport Terminal 2", "Bel Air air पोर्ट टर्मि नल टू"), [])
        # (codex) every number with its marks before digits are read by value; the compound beside a copy, not one word
        self.assertLess(dub.similarity("السعر ١٫٢٥ دينار", "السعر 12.5 دينار"), 0.85)
        self.assertLess(dub.similarity("(-١٫٥)", "1.5"), 0.85)
        self.assertEqual(dub.similarity("तापमान (-१.५) डिग्री है", "तापमान (-1.5) degree है"), 1.0)
        self.assertLess(dub.similarity("तापमान (-१.५) डिग्री है", "तापमान 1.5 degree है"), 0.85)
        self.assertEqual(rep("यह Forest Park Parkway Exit 2 है", "यह Forest Park Park पार्कवे एग्ज़ि ट टू है"), ["Park"])
        # (codex) a minus before a currency sign; a vowel mark ends a word before a hyphen; the span that makes a word
        # best by its letters, the same with a copy and without ("back back बैक अप" for "backup")
        self.assertLess(dub.similarity("बैलेंस -₹500 है", "balance ₹500 है"), 0.85)
        self.assertEqual(dub.similarity("बैलेंस -₹500 है", "balance -₹500 है"), 1.0)
        self.assertEqual(dub.similarity("यूएसबी-3 पोर्ट चुनें", "USB-3 port चुनें"), 1.0)
        self.assertEqual(rep("यह Roll back backup 2 है", "यह Roll back back बैक अप टू है"), ["back"])
        self.assertEqual(rep("यह Roll back backup 2 है", "यह Roll back बैक अप टू है"), [])
        # (codex) a minus with a currency sign apart, or after a prefix; a doubled word in any script beside a stretch
        # heard otherwise; the words before a stretch said again fused into it; a letter then digits by value; a copy
        # that starts the name beside it
        self.assertLess(dub.similarity("बैलेंस -₹" + chr(0xA0) + "500 है", "balance ₹" + chr(0xA0) + "500 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस US$-500 है", "balance US$500 है"), 0.85)
        self.assertEqual(dub.similarity("बैलेंस US$-500 है", "balance US$-500 है"), 1.0)
        self.assertEqual(rep("এটা AI-native কোম্পানি তৈরি করে", "এটা AI নেটিভ কোম্পানি কোম্পানি তৈরি করে"), ["কোম্পানি"])
        self.assertEqual(rep("You can add add-ons from the settings menu", "You can add add addons from the settings menu"),
                         ["add"])
        self.assertEqual(rep("You can add add-ons from the settings menu", "You can add addons from the settings menu"), [])
        self.assertEqual(dub.similarity("बी-12 टैबलेट लें", "B12 tablet लें"), 1.0)
        self.assertEqual(rep("यह Look up Upwork है", "यह Look up up वर्क है"), [])
        self.assertEqual(rep("मुझे लगता है ये है सही", "मुझे लगता है यह है सही"), [])  # (joined with their vowel signs)
        # (codex) one number after a spoken letter, a single digit too; an amount's currency and invisible marks aside,
        # its sign kept; an accent of Latin set aside where vowel signs are kept; a copy excused only where the words
        # beside it don't make the name alone; vowel signs tell doubled words apart
        self.assertLess(dub.similarity("विटामिन बी-1, 2 और 6 लें", "vitamin B12 और 6 लें"), 0.85)
        self.assertEqual(dub.similarity("बी-6 टैबलेट लें", "B6 tablet लें"), 1.0)
        self.assertLess(dub.similarity("बैलेंस -R$ 50,00 है", "balance R$ 50,00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस − ₹500 है", "balance ₹500 है"), 0.85)
        self.assertLess(dub.similarity("الرصيد " + chr(0x200F) + "-١٢٣ جنيه", "الرصيد 123 جنيه"), 0.85)
        self.assertEqual(rep("Une boîte « AI-native » pour tous", "Une boîte boîte à Inative pour tous"), ["boîte"])
        self.assertEqual(rep("यह Bring back backpack 2 है", "यह Bring back back back पैक टू है"), ["back"])
        self.assertEqual(rep("ब्रांड Kit Kat है", "ब्रांड किट कैट है"), [])
        # (fable) a copy is the name's only where the word beside it is the rest of the name more than all of it; a laugh
        # one syllable longer isn't a word said again
        self.assertEqual(rep("यह Go Google है", "यह Go Go गूगल है"), ["Go"])
        self.assertEqual(rep("Ha haha", "Ha hahaha"), [])
        # (codex) no crash with no word beside a copy; a cell isn't an amount; a minus in a list; a currency code; an
        # explicit plus; a laugh rule only for its own syllable; an acronym's doubled letter heard by name
        self.assertEqual(rep("आप Zoom खोलें", "आप आप खोलें"), ["आप"])
        self.assertLess(dub.similarity("सेल $B$12 चुनें", "cell $D$12 चुनें"), 0.85)
        self.assertEqual(dub.similarity("बैलेंस +₹500 -₹50 है", "balance +₹500 -₹50 है"), 1.0)
        self.assertLess(dub.similarity("बैलेंस +₹500 -₹50 है", "balance +₹500 ₹50 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस -CHF 50.00 है", "balance CHF 50.00 है"), 0.85)
        self.assertEqual(dub.similarity("बैलेंस +₹500 है", "balance +500 है"), 1.0)
        self.assertEqual(rep("You can find it on Ali Baba", "You can find it on Ali Alibaba"), ["Ali"])
        self.assertEqual(rep("ईमेल में BCC डालें", "ईमेल में बी सी सी डालें"), [])
        self.assertEqual(dub.similarity("यह कमरा - ₹500 सर्वर है", "यह कमरा ₹500 server है"), 1.0)  # (a dash apart: fable)
        self.assertEqual(dub.similarity("GPT-4 मॉडल नया है", "GPT4 model नया है"), 1.0)  # (a name, not a currency code)
        # (codex) a sign beside a currency moved onto its number, nothing taken away: cells keep their columns, a code
        # before a minus keeps it; a doubled letter's name excused only where the letters around it spell the acronym
        self.assertLess(dub.similarity("सेल $B12 चुनें", "cell $D12 चुनें"), 0.85)
        self.assertLess(dub.similarity("सेल B$12 चुनें", "cell D$12 चुनें"), 0.85)
        self.assertLess(dub.similarity("बैलेंस CHF-50.00 है", "balance CHF 50.00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस -Ksh 50.00 है", "balance Ksh 50.00 है"), 0.85)
        self.assertEqual(dub.similarity("बैलेंस US$+500 है", "balance US$+500 है"), 1.0)
        self.assertEqual(rep("DNS address सेट करें", "डी डी एन एस address सेट करें"), ["डी"])
        self.assertEqual(rep("USB SSD लगाएं", "यू एस एस बी एस एस डी लगाएं"), ["एस"])
        self.assertEqual(rep("ईमेल में B.C.C. डालें", "ईमेल में बी सी सी डालें"), [])
        self.assertEqual(rep("साइट www पर है", "साइट डब्ल्यू डब्ल्यू डब्ल्यू पर है"), [])  # (any case, a number after: fable)
        self.assertEqual(rep("यह CSS3 है", "यह सी एस एस 3 है"), [])
        # (codex) a sign on any code or prefix first; a letter's name excused only by an acronym's ordered spelling, its
        # whole spelling then accounted for, names of two words and title case too
        self.assertLess(dub.similarity("बैलेंस -NZD 50.00 है", "balance NZD 50.00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस -CA$50.00 है", "balance CA$50.00 है"), 0.85)
        self.assertEqual(rep("यह VPN सेट करें", "यह वी वी पी एन सेट करें"), ["वी"])
        self.assertEqual(rep("यह CCITT है", "यह सी सी आई टी टी है"), [])
        self.assertEqual(rep("ईमेल में Bcc डालें", "ईमेल में बी सी सी डालें"), [])
        self.assertEqual(rep("формат WCC", "формат дабл ю си си"), [])
        # (fable) a word of the text that letters' names make, joined, as Hindi and Bengali write an acronym
        self.assertEqual(rep("वह आईआईटी में पढ़ता है", "वह आई आई टी में पढ़ता है"), [])
        self.assertEqual(rep("वह आईआईटी में पढ़ता है", "वह आई आई आई टी में पढ़ता है"), ["आई"])
        # (codex) a sign on one capital or before cents after a code; each heard letter of a run in some spelling, a
        # pair of words used whole, a run of any length ("J P G P G"), a name of two words among them (WWDC)
        self.assertLess(dub.similarity("बैलेंस -R 50,00 है", "balance R 50,00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस NZD-50.00 है", "balance NZD 50.00 है"), 0.85)
        self.assertEqual(rep("USB SSD लगाएं", "यू एस बी एस एस डी एस एस डी लगाएं"), ["एस"])
        self.assertEqual(rep("फ़ाइल JPG है", "फ़ाइल जे पी जी पी जी है"), ["पी जी"])
        self.assertEqual(rep("SSD, DVD दोनों", "एस एस डी डी वी डी दोनों"), [])
        self.assertEqual(rep("событие WWDC", "событие дабл ю дабл ю ди си"), [])
        self.assertEqual(rep("पोर्ट USB-B है", "पोर्ट यू एस बी बी है"), [])
        # (codex) an option's dash isn't a sign; known codes only, before a sign; acronyms in written order; the scan one
        # word on after a spelling; letters' names no spelling takes are a repeat whatever the text says twice
        self.assertLess(dub.similarity("कमांड grep -A 3 चलाएं", "command grep -A -3 चलाएं"), 0.85)
        self.assertLess(dub.similarity("बैलेंस -S/ 50.00 है", "balance S/ 50.00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस KWD-50.000 है", "balance KWD 50.000 है"), 0.85)
        self.assertEqual(rep("PCI, PC दोनों", "पी सी, पी सी आई, पी सी दोनों"), ["पी सी"])
        self.assertEqual(rep("IP, IPv6 दोनों", "आई पी, आई पी वी पी वी 6 दोनों"), ["पी वी"])
        self.assertEqual(rep("USB, USB-C दोनों", "यू यू एस बी, यू एस बी सी दोनों"), ["यू"])
        # (codex) a symbol moves a sign on any amount, a known code only on one with cents, so options and versions keep
        # theirs; a cell's minus after "="; acronyms of one run next to each other in the text, all of them in the order
        # heard
        self.assertLess(dub.similarity("बैलेंस -Q 50.00 है", "balance Q 50.00 है"), 0.85)
        self.assertLess(dub.similarity("बैलेंस TWD-50.00 है", "balance TWD 50.00 है"), 0.85)
        self.assertLess(dub.similarity("सेल में =-B12 डालें", "cell में =B12 डालें"), 0.85)
        self.assertEqual(dub.similarity("यह PHP-8.3 है", "यह PHP 8.3 है"), 1.0)
        self.assertLess(dub.similarity("कमांड grep -EA 3 चलाएं", "command grep -EA -3 चलाएं"), 0.85)
        self.assertLess(dub.similarity("कमांड chmod -R 755 चलाएं", "command chmod -R -755 चलाएं"), 0.85)
        self.assertEqual(rep("USB-C, USB दोनों", "यू एस बी, यू एस बी सी, यू एस बी दोनों"), ["यू एस बी"])
        self.assertEqual(rep("IP, IPv6, SSL दोनों", "आई पी, आई पी वी 6, एस एस एल दोनों"), [])
        self.assertEqual(rep("यह Bel Air Airport Terminal 2 है", "यह Bel Air air air पोर्ट टर्मि नल टू है"), ["air"])
        self.assertEqual(rep("Huehue", "hue hue hue hue"), [])
        # (codex) the numbers as the words read them: a range, a minus apart, a percent; the Arabic thousands mark aside;
        # the best span with and without a copy each on its own
        self.assertLess(dub.similarity("३-५ दिन", "35 दिन"), 0.85)
        self.assertLess(dub.similarity("− ١٠", "10"), 0.85)
        self.assertLess(dub.similarity("ছাড় ৫০%", "ছাড় 50"), 0.85)
        self.assertEqual(rep("यह Open OpenAI window 2 है", "यह Open Open एआई विंडो टू है"), [])
        # (fable) words decide where a stretch credits more than its words in Latin letters alone would, so an
        # uncredited one beside a loanword doesn't turn the line back to characters
        tail = " और यह बहुत अच्छा है जो सब लोग पसंद करते हैं"
        self.assertGreaterEqual(dub.similarity("यह OK मॉडल है" + tail, "यह Okay model है" + tail), 0.85)
        self.assertLess(dub.similarity("3–5 मिनट रुकें", "35 minute रुकें"), 0.85)
        # a run where every word sounds like every other: found a few rows at a time, not all held at once (codex)
        self.assertEqual(dub.loanwords(["кетаб"] * 400, ["ketab"] * 400), (400, 400))
        # a whole passage of loanwords heard in Latin letters: no stack to run out of (codex: 550 words raised)
        self.assertEqual(dub.similarity(" ".join(["कंप्यूटर", "सॉफ्टवेयर", "गेम", "लेवल", "वीडियो"] * 110),
                                        " ".join(["computer", "software", "game", "level", "video"] * 110)), 1.0)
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
