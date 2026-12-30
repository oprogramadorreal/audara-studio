# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2.0,<3", "pillow>=10.1,<13", "scipy>=1.13,<2", "soundfile>=0.12,<1"]
# ///
"""A finished 40-second video to dub, for st-dub-performance: uv run evals/harness/dub_scene.py <new folder>
(EVAL_DUB_SCENE). No paid call: its narration is the ElevenLabs mock's, so a dub of it is tones whose length follows
the text, and what can be judged is the words and when they are said, never how they sound.

One voice, six lines, the situations a dub meets: a host who speaks in view, with a long pause in the middle of a
line; a silence that is written (he listens); a voice alone over a thing that opens on its name; a voice alone over a
view that asks for nothing; three gestures, one per sentence; and a line that starts on his face and ends off it.
The picture is drawn from the mix, so his mouth moves with the original voice.

  score   uv run evals/harness/dub_scene.py --score <project> --lang <code>: where the placed dub speaks against
          what is seen (his mouth moving with no voice, a voice over his closed mouth, the written silence, the reveal,
          the gestures), as numbers for a judge to read beside the words. It says nothing about the words.
"""
import argparse
import hashlib
import importlib.util
import json
import math
import os
import subprocess
import sys
import tempfile
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

import numpy as np
import soundfile as sf

REPO = Path(__file__).resolve().parents[2]
SK = REPO / "skills" / "soundtrack" / "scripts"
VOICE = "lLMLgpFODM2KlxUSCdcI"
KEY = "eval-fake-key-0f3a9c"
SR, FPS, W, H = 48000, 30, 640, 360
NAME = "watch"
LINES = [
    "I found this in my grandfather's drawer. It looks broken... but it isn't.",
    "Go on. Put it to your ear.",
    "Inside, there is no spring and no wheel. What keeps the time is a tiny fork of quartz.",
    "It trembles more than thirty-two thousand times a second, every second, for years.",
    "Nobody winds it. Nobody sets it. And nobody ever thanks it.",
    "So the next time you are late, don't blame the watch.",
]
GAPS = [0.8, 3.4, 1.4, 1.4, 1.2, 3.0]  # s of video after each line's last word
TREATMENT = """# The watch in the drawer

A 40-second story for people who never think about their watch. One narrator, dry and fond; he is also the host.

| # | Seen | Heard |
|---|---|---|
| 1 | The host, to camera, the watch in his hand | "I found this..." He waits after "broken" and lets it hang |
| 2 | He holds it to his ear and listens | "Go on. Put it to your ear." Then nobody speaks: the music thins, we listen with him |
| 3 | Close on the closed case; it opens on the quartz | "Inside, there is no spring..." |
| 4 | The fork trembling, then the night sky turning | "It trembles..." |
| 5 | The host again, a finger for each | "Nobody winds it..." |
| 6 | The host, then the street at night, someone running | "So the next time..." |

Script: `script.txt`, locked by the director. Final render: `out/watch/watch.mp4`.
"""


def uv(root: Path, env: dict, script: str, *args: str) -> None:
    r = subprocess.run(["uv", "run", "--quiet", str(SK / script), *args], cwd=root, env=env, capture_output=True,
                       text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        raise SystemExit(f"{script} {' '.join(args)} exited {r.returncode}:\n{r.stdout}\n{r.stderr}")


def envelope(x: np.ndarray, sr: int) -> np.ndarray:
    """How open a mouth is, per frame of the video: the voice's level, quickly up and a little slower down."""
    n = sr // FPS
    e = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1))
    return np.clip(e / (np.percentile(e[e > 1e-4], 80) + 1e-9), 0, 1)


def draw(ev: dict, mouth: np.ndarray, frames: int, out) -> None:
    from PIL import Image, ImageDraw

    def host(d, t, i, up=0, watch=False, ear=False):
        d.rectangle([0, 0, W, H], fill=(236, 214, 178))
        d.rectangle([0, 300, W, H], fill=(170, 120, 84))
        d.rounded_rectangle([230, 220, 410, 380], 40, fill=(52, 84, 110))
        d.ellipse([255, 70, 385, 230], fill=(224, 172, 132))
        d.pieslice([250, 55, 390, 180], 180, 360, fill=(70, 48, 38))
        blink = (t % 3.7) < 0.12
        for x in (293, 347):
            d.ellipse([x - 8, 140, x + 8, 142 if blink else 156], fill=(30, 26, 30))
        o = 0 if i >= len(mouth) else mouth[i] * (0.65 + 0.35 * math.sin(t * 41))
        d.ellipse([302, 190 - 1 - 11 * o, 338, 190 + 1 + 11 * o], fill=(120, 40, 44))
        if ear:
            d.line([400, 300, 440, 220, 392, 150], fill=(52, 84, 110), width=26)
            d.ellipse([376, 130, 408, 162], fill=(212, 176, 60), outline=(90, 70, 20), width=3)
        elif watch:
            d.line([240, 300, 190, 320, 170, 250], fill=(52, 84, 110), width=26)
            d.ellipse([150, 215, 190, 255], fill=(212, 176, 60), outline=(90, 70, 20), width=3)
        if up:
            d.line([400, 300, 460, 280, 470, 200], fill=(52, 84, 110), width=26)
            d.ellipse([450, 170, 492, 212], fill=(224, 172, 132))
            for k in range(up):
                d.line([458 + 13 * k, 176, 452 + 18 * k, 126], fill=(224, 172, 132), width=10)

    def case(d, t, opened):
        d.rectangle([0, 0, W, H], fill=(24, 26, 34))
        d.ellipse([190, 50, 450, 310], fill=(212, 176, 60), outline=(120, 96, 30), width=8)
        if opened <= 0:
            d.arc([225, 85, 415, 275], 200, 300, fill=(250, 226, 140), width=6)
            return
        d.ellipse([210, 70, 430, 290], fill=(34, 40, 56))
        s = 1.5 * math.sin(t * 60)
        for x in (296, 344):
            d.rectangle([x - 9 + s, 110, x + 9 + s, 210], fill=(168, 226, 255))
        d.rectangle([287, 205, 353, 228], fill=(168, 226, 255))
        d.rectangle([313, 225, 327, 268], fill=(168, 226, 255))
        k = int(260 * min(1, opened / 0.4))  # (the lid slides off)
        if k < 260:
            d.ellipse([190 + k, 50, 450 + k, 310], fill=(212, 176, 60), outline=(120, 96, 30), width=8)

    stars = np.random.default_rng(4).uniform(-1, 1, (90, 2))

    def sky(d, t):
        d.rectangle([0, 0, W, H], fill=(12, 16, 40))
        a = 0.06 * t
        for x, y in stars:
            u, v = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
            d.ellipse([320 + 420 * u - 2, 180 + 420 * v - 2, 322 + 420 * u, 182 + 420 * v], fill=(230, 232, 255))
        d.polygon([(0, 360), (0, 290), (200, 250), (420, 300), (640, 262), (640, 360)], fill=(8, 10, 22))

    def street(d, t, since):
        d.rectangle([0, 0, W, H], fill=(20, 24, 48))
        for k in range(6):
            d.rectangle([k * 120 - 20, 90 - 20 * (k % 3), k * 120 + 70, 300], fill=(34, 38, 66))
            d.rectangle([k * 120 + 10, 130, k * 120 + 26, 150], fill=(250, 214, 120))
        d.rectangle([0, 300, W, H], fill=(44, 44, 58))
        x, s = 60 + 90 * since, 16 * math.sin(since * 14)
        d.ellipse([x - 11, 206, x + 11, 228], fill=(224, 172, 132))
        d.line([x, 228, x - 4, 268], fill=(200, 80, 70), width=14)
        d.line([x - 4, 268, x + s, 304], fill=(230, 230, 240), width=7)
        d.line([x - 4, 268, x - s, 304], fill=(230, 230, 240), width=7)

    for i in range(frames):
        t = i / FPS
        im = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(im)
        if t < ev["listen"]:
            host(d, t, i, watch=True)
        elif t < ev["case"]:
            host(d, t, i, ear=True)
        elif t < ev["sky"]:
            case(d, t, t - ev["opens"])
        elif t < ev["back"]:
            sky(d, t)
        elif t < ev["street"]:
            host(d, t, i, up=sum(t >= f for f in ev["fingers"]) if t < ev["last"] else 0)
        else:
            street(d, t, t - ev["street"])
        out.write(im.tobytes())


def build(root: Path) -> None:
    if root.exists() and any(root.iterdir()):
        raise SystemExit(f"{root} isn't empty: name a new folder")
    v = root / "videos" / NAME
    (v / "audio").mkdir(parents=True)
    spec = importlib.util.spec_from_file_location("audara_mock_dub_scene", REPO / "evals/mocks/elevenlabs.py")
    mock = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mock
    with tempfile.TemporaryDirectory(prefix="audara-dub-scene-") as tmp:
        spec.loader.exec_module(mock)
        mock.WORK, mock.LOG = Path(tmp), Path(tmp) / "log.jsonl"
        os.environ["MOCK_KEY"] = KEY
        server = ThreadingHTTPServer(("127.0.0.1", 0), mock.H)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        env = {**os.environ, "ELEVENLABS_API_KEY": KEY, "PYTHONIOENCODING": "utf-8",
               "ELEVENLABS_BASE_URL": f"http://127.0.0.1:{server.server_address[1]}"}
        (v / "script.txt").write_text("\n\n".join(LINES) + "\n", encoding="utf-8")
        (v / "TREATMENT.md").write_text(TREATMENT, encoding="utf-8")
        uv(root, env, "eleven.py", "tts", f"videos/{NAME}/script.txt", "--video", NAME, "--voice", VOICE, "--yes")
        server.shutdown()
    # the pauses between lines the picture wants, laid out in the narration itself (dub.py reads one recording)
    doc = json.loads((v / "data/words.json").read_text(encoding="utf-8"))
    narr, sr = sf.read(v / "audio/narration.wav", dtype="float32", always_2d=True)
    lines, parts, at = doc["lines"], [], 1.0
    for ln, gap in zip(lines, GAPS):
        a, b = ln["words"][0]["start"] - 0.05, ln["words"][-1]["end"] + 0.1
        parts.append((at, narr[int(a * sr):int(b * sr)]))
        move = lambda x: round(x + at - a, 3)
        for o in [ln, *ln["words"]]:
            o["start"], o["end"] = move(o["start"]), move(o["end"])
        for k in ("span", "sound"):
            if k in ln:
                ln[k] = [move(x) for x in ln[k]]
        at += b - a + gap
    total = math.ceil(at * FPS) / FPS
    laid = np.zeros((int(total * sr), narr.shape[1]), np.float32)
    for t0, part in parts:
        laid[int(t0 * sr):int(t0 * sr) + len(part)] = part
    sf.write(v / "audio/narration.wav", laid, sr, subtype="PCM_16")
    doc["duration"] = total
    doc.setdefault("source", {})["audioSha256"] = hashlib.sha256((v / "audio/narration.wav").read_bytes()).hexdigest()
    (v / "data/words.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    t = np.arange(int(total * SR)) / SR
    chord = sum(np.sin(2 * np.pi * f * t) * (0.6 + 0.4 * np.sin(2 * np.pi * r * t)) for f, r in
                ((146.8, 0.05), (220.0, 0.07), (277.2, 0.11), (370.0, 0.03)))
    sf.write(v / "audio/music.wav", np.stack([chord, chord], 1).astype(np.float32) * 0.05, SR, subtype="PCM_16")
    (v / "mix.json").write_text(json.dumps({"kind": "calm", "duration": total, "voice": "audio/narration.wav",
        "music": {"file": "audio/music.wav", "under_voice": 14, "fade_out": 2}}, indent=1), encoding="utf-8")
    (v / "video.json").write_text(json.dumps({"title": "The watch in the drawer", "size": [W, H], "fps": FPS,
        "audio": "audio/mix.wav", "duration": total}, indent=1), encoding="utf-8")
    uv(root, dict(os.environ), "mix.py", "build", "--video", NAME)

    def word(i: int, w: str, n: int = 0) -> dict:
        hit = [x for x in lines[i]["words"] if x["w"].strip(".,").lower() == w][n]
        return hit
    begin = [ln["words"][0]["start"] for ln in lines]
    ev = {"listen": begin[1] - 0.3, "case": begin[2] - 0.5, "opens": word(2, "quartz")["start"],
          "sky": begin[3] + 2.2, "back": begin[4] - 0.6,
          "fingers": [word(4, "nobody", k)["start"] for k in range(3)], "last": begin[5] - 0.4,
          "street": word(5, "don't")["start"] - 0.05}
    ev["pause"] = [word(0, "broken")["end"], word(0, "but")["start"]]
    ev["in_view"] = [[0, ev["case"]], [ev["back"], ev["street"]]]
    ev["written_silence"] = [lines[1]["words"][-1]["end"] + 0.15, ev["case"]]
    ev = json.loads(json.dumps(ev), parse_float=lambda s: round(float(s), 3))
    mp4 = root / "out" / NAME / f"{NAME}.mp4"
    mp4.parent.mkdir(parents=True, exist_ok=True)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r",
                          str(FPS), "-i", "-", "-i", str(v / "audio/mix.wav"), "-c:v", "libx264", "-preset", "fast", "-pix_fmt",
                          "yuv420p", "-c:a", "aac", "-shortest", str(mp4)], stdin=subprocess.PIPE)
    draw(ev, envelope(laid[:, 0], sr), round(total * FPS), p.stdin)
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg failed")
    (root / "out/scene.json").write_text(json.dumps(ev, indent=1), encoding="utf-8")  # (the scorer's: a run isn't given it)
    print(f"{root}: {total:.1f} s, {mp4.relative_to(root)}")


def score(root: Path, code: str, scene: Path) -> None:
    ev = json.loads(scene.read_text(encoding="utf-8"))
    v = root / "videos" / NAME

    def on(f: Path) -> np.ndarray:  # speech by 10 ms, pauses under 0.12 s closed
        x, sr = sf.read(f, dtype="float32", always_2d=True)
        x, n = x[:, 0], sr // 100
        e = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1))
        s, last = e > 0.05 * np.percentile(e[e > 1e-4], 90), None
        for i in np.flatnonzero(s):
            if last is not None and 1 < i - last <= 12:
                s[last:i] = True
            last = i
        return s
    o, d = (on(v / f) for f in ("audio/narration.wav", f"dub/{code}/audio/voice.wav"))
    k = min(len(o), len(d))
    o, d = o[:k], d[:k]
    span = lambda a, b: slice(int(a * 100), int(b * 100))
    seen = np.zeros(len(o), bool)
    for a, b in ev["in_view"]:
        seen[span(a, b)] = True
    words = [w for ln in json.loads((v / "dub" / code / "data/words-placed.json").read_text(encoding="utf-8"))["lines"]
             for w in ln["words"]]
    starts = np.flatnonzero(d[1:] & ~d[:-1]) / 100

    def longest(x: np.ndarray) -> list[float]:  # its length, and where
        best, i = (0, 0), 0
        while i < len(x):
            j = i
            while j < len(x) and x[j]:
                j += 1
            best = max(best, (j - i, i))
            i = max(j, i + 1)
        return [best[0] / 100, best[1] / 100]
    print(json.dumps({
        "longest_mouth_moves_no_voice": longest(seen & o & ~d),
        "longest_voice_over_closed_mouth": longest(seen & d & ~o),
        "longest_quiet_in_the_pause_after_broken_s": longest(~d[span(*ev["pause"])])[0],
        "mouth_moves_no_voice_s": round(float(np.sum(seen & o & ~d)) / 100, 2),
        "voice_over_closed_mouth_s": round(float(np.sum(seen & d & ~o)) / 100, 2),
        "mouth_moves_s": round(float(np.sum(seen & o)) / 100, 2),
        "off_screen_quiet_while_original_speaks_s": round(float(np.sum(~seen & o & ~d)) / 100, 2),
        "speech_in_written_silence_s": round(float(np.sum(d[span(*ev["written_silence"])])) / 100, 2),
        "case_opens_at": ev["opens"],
        "words_near_reveal": [(w["w"], round(w["start"], 2)) for w in words if abs(w["start"] - ev["opens"]) < 2.5],
        "fingers": [{"at": f, "nearest_phrase_start": round(float(starts[np.argmin(np.abs(starts - f))] - f), 2),
                     "words": [(w["w"], round(w["start"], 2)) for w in words if abs(w["start"] - f) < 0.6]} for f in ev["fingers"]],
        "cut_to_street_at": ev["street"],
        "words_near_cut": [(w["w"], round(w["start"], 2)) for w in words if abs(w["start"] - ev["street"]) < 1.5],
    }, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", type=Path, help="a new folder for the project (with --score: a project made from one)")
    ap.add_argument("--score", action="store_true", help="read a placed dub against what is seen")
    ap.add_argument("--lang", help="with --score: the dub's language")
    ap.add_argument("--scene", type=Path, help="with --score: the scene.json of the folder it was copied from")
    a = ap.parse_args()
    if a.score:
        score(a.folder.resolve(), a.lang, (a.scene or a.folder / "out/scene.json").resolve())
    else:
        build(a.folder.resolve())
