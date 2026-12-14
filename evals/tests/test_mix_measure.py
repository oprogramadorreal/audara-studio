# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2.0,<3", "scipy>=1.13,<2", "soundfile>=0.12,<1", "matplotlib>=3.8,<4"]
# ///
"""mix.py's voice-over-bed and music-join checks on synthetic stems built through a small mix.json, without network
or paid calls (needs ffmpeg on PATH): uv run evals/tests/test_mix_measure.py."""
import contextlib
import hashlib
import importlib.util
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

SCRIPT = Path(__file__).resolve().parents[2] / "skills/soundtrack/scripts/mix.py"
SUBS = SCRIPT.parent / "subtitles.ts"  # (the record read as subtitles read it, with bun on PATH)
spec = importlib.util.spec_from_file_location("audara_mix", SCRIPT)
mix = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = mix
spec.loader.exec_module(mix)

SR = 48_000
# Seven narration lines with 1 s pauses between them, and the length of the mix they give (the voice's end + 0.5 s).
LINES = [(0.8, 3.0), (4.0, 6.2), (7.2, 9.4), (10.4, 12.6), (13.6, 15.8), (16.8, 19.0), (20.0, 22.2)]
SYL, STEP = 0.16, 0.22  # a syllable's length and the step between syllables (about 4.5 a second, as speech)


def db(x: float) -> float:
    return 10 ** (x / 20)


def ramp(n: int) -> np.ndarray:
    return 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / max(1, n))


def voice(rng: np.random.Generator, n: int):
    """A voice-like signal: voiced syllables (a gliding 120 Hz pitch, harmonics shaped by three formants) with a
    short noise consonant before every other one, grouped two syllables to a word; silence between the lines.
    Returns the signal and data/words.json's lines."""
    x = np.zeros(n)
    lines = []
    hp = signal.butter(4, 2500, "highpass", fs=SR, output="sos")
    for li, (a, b) in enumerate(LINES):
        t, syl = a, []
        while t + SYL <= b + 1e-9:
            L = int(SYL * SR)
            tau = np.arange(L) / SR
            f0 = 120 + 18 * np.sin(2 * np.pi * 1.3 * (t + tau))
            ph = 2 * np.pi * np.cumsum(f0) / SR
            s = np.zeros(L)
            for k in range(1, 30):
                f = k * 120
                w = sum(g * np.exp(-0.5 * (np.log(f / c) / 0.18) ** 2)
                        for c, g in ((600, 1.0), (1200, 0.6), (2500, 0.3)))
                s += w * np.sin(k * ph)
            n0 = int(round(t * SR))
            x[n0:n0 + L] += s * np.sin(np.pi * tau / SYL) ** 2
            if len(syl) % 2 == 0:  # a consonant: 25 ms of bright noise as the syllable starts
                c = signal.sosfilt(hp, rng.standard_normal(int(0.025 * SR))) * 0.25
                x[n0:n0 + len(c)] += c * ramp(len(c))[::-1]
            syl.append((t, t + SYL))
            t += STEP
        words = [{"w": f"w{li}{k}", "start": round(syl[2 * k][0], 3),
                  "end": round(syl[min(2 * k + 1, len(syl) - 1)][1], 3)} for k in range((len(syl) + 1) // 2)]
        lines.append({"text": f"line {li} " + " ".join(w["w"] for w in words), "start": words[0]["start"],
                      "end": words[-1]["end"], "words": words})
    speaking = np.abs(x) > 0
    x *= db(-20) / np.sqrt(np.mean(x[speaking] ** 2))  # about -20 dBFS RMS while it speaks
    return x, lines


def pad(n: int, chord, rng: np.random.Generator, phase0: float = 0.0) -> np.ndarray:
    """A sustained chord with a slow swell and a little low-passed noise: a music bed."""
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + phase0 + i) / (1 + i * 0.3) for i, f in enumerate(chord))
    x = x * (1 + 0.15 * np.sin(2 * np.pi * 0.5 * t))
    x += signal.sosfilt(signal.butter(2, 2000, "lowpass", fs=SR, output="sos"), rng.standard_normal(n)) * 0.05
    return x / np.sqrt(np.mean(x ** 2)) * db(-18)


def drums(n: int, rng: np.random.Generator) -> np.ndarray:
    """A kick every 0.6 s (100 BPM) and a hat on the half beats: windows of 100 ms swing 10 dB or more."""
    x = np.zeros(n)
    k_len, h_len = int(0.25 * SR), int(0.02 * SR)
    tau = np.arange(k_len) / SR
    kick = np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-tau / 0.03)) / SR) * np.exp(-tau / 0.09)
    hat = signal.sosfilt(signal.butter(4, 6000, "highpass", fs=SR, output="sos"), rng.standard_normal(h_len))
    hat *= np.exp(-np.arange(h_len) / SR / 0.006)
    for t in np.arange(0, n / SR, 0.3):
        i = int(t * SR)
        src = kick if round(t / 0.3) % 2 == 0 else hat * 0.3
        j = min(n, i + len(src))
        x[i:j] += src[:j - i]
    return x * db(-8)


def envelope(n: int, points) -> np.ndarray:
    """A gain curve: (time, dB) points joined by 20 ms ramps; None is silence."""
    g = np.ones(n)
    for a, b, gain in points:
        i0, i1 = int(a * SR), int(b * SR)
        g[i0:i1] = 0.0 if gain is None else db(gain)
    return signal.convolve(g, np.ones(int(0.02 * SR)) / int(0.02 * SR), mode="same")


def crash(rng: np.random.Generator) -> np.ndarray:
    n = int(0.35 * SR)
    return rng.standard_normal(n) * np.exp(-np.arange(n) / SR / 0.08) * 0.5


def write(path: Path, x: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), np.clip(x, -1, 1).astype(np.float32), SR, subtype="PCM_24")


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def stereo(x: np.ndarray) -> np.ndarray:
    return np.stack([x, x], axis=1).astype(np.float32)


class JoinsTest(unittest.TestCase):
    """music_joins on arrays, without ffmpeg: what a stop meant in the plan carries, and what drums don't fake."""

    def setUp(self):
        self.rng = np.random.default_rng(11)
        self.n = 10 * SR
        self.active = np.zeros(1000, bool)  # the voice speaks from 1 s to 9 s (100 Hz frames)
        self.active[100:900] = True

    def joins(self, m: np.ndarray, points):
        x = mix.Power(stereo(m))
        return {p["t"]: p for p in mix.music_joins(x, x, self.active, points, self.n / SR, len(points))["points"]}

    def test_the_return_after_a_stop_is_as_meant_as_the_stop(self):
        m = pad(self.n, (110, 220, 330), self.rng)
        m[3 * SR:5 * SR] = 0  # a stop at 3 s, back at 5 s at full level
        for intended, status in (("a planned silence", "intended"), (None, "listed")):
            with self.subTest(intended=intended):
                pts = self.joins(m, [{"t": 3.0, "kind": "join", "source": "test", "intended": intended}])
                self.assertEqual(sorted(pts), [3.0, 5.0])
                self.assertEqual(pts[5.0]["kind"], "music back")
                self.assertIn("a surge", " ".join(pts[5.0]["findings"]))
                self.assertEqual((pts[3.0]["status"], pts[5.0]["status"]), (status, status))

    def test_an_intended_join_anywhere_in_a_silence_covers_its_stop_and_return(self):
        m = pad(self.n, (110, 220, 330), self.rng)
        m[3 * SR:5 * SR] = 0  # a silence from 3 s to 5 s; the join sits in its middle, 1 s from either end
        pts = self.joins(m, [{"t": 4.0, "kind": "join", "source": "test", "intended": "a planned silence"}])
        self.assertEqual(sorted(pts), [4.0, 5.0], json.dumps(list(pts.values()), indent=1))
        self.assertEqual(pts[4.0]["stop_at"], 3.0)
        self.assertEqual((pts[4.0]["status"], pts[5.0]["status"]), ("intended", "intended"))
        # The same join with no intent leaves the stop and the hard return listed, and is clear itself.
        pts = self.joins(m, [{"t": 4.0, "kind": "join", "source": "test", "intended": None}])
        self.assertEqual({t: p["status"] for t, p in pts.items()}, {3.0: "listed", 4.0: "clear", 5.0: "listed"})

    def test_a_return_listed_in_the_plan_is_as_meant_as_the_stop(self):
        # music.joins lists the stop and the return, the reason on the stop only: the return's surge stayed listed,
        # while the same return found on its own (not in the plan) was intended.
        m = pad(self.n, (110, 220, 330), self.rng)
        m[3 * SR:5 * SR] = 0  # a stop at 3 s, back at 5 s at full level
        for stop, back, active, want in (("a planned silence", None, self.active, ("intended", "intended")),
                                         ("a planned silence", None, None, ("clear", "intended")),  # (no voice)
                                         ("a planned silence", "on the downbeat", self.active, ("intended", "intended")),
                                         (None, None, self.active, ("listed", "listed"))):
            with self.subTest(stop=stop, back=back, voice=active is not None):
                x = mix.Power(stereo(m))
                rows = mix.music_joins(x, x, active, [{"t": 3.0, "kind": "join", "source": "test", "intended": stop},
                                                      {"t": 5.0, "kind": "join", "source": "test", "intended": back}],
                                       self.n / SR, 2)
                pts = {p["t"]: p for p in rows["points"]}
                self.assertEqual(sorted(pts), [3.0, 5.0], json.dumps(rows["points"], indent=1))
                self.assertIn("a surge", " ".join(pts[5.0]["findings"]))
                self.assertEqual((pts[3.0]["status"], pts[5.0]["status"]), want)
                self.assertEqual(pts[5.0].get("intended"), back or stop)
                self.assertEqual(rows["listed"], 2 if stop is None else 0)

    def test_drums_alone_read_as_no_hole_and_no_surge(self):
        m = pad(self.n, (110, 220, 330), self.rng) * 0.3 + drums(self.n, self.rng)
        pts = self.joins(m, [{"t": t, "kind": "join", "source": "test", "intended": None} for t in (2.0, 4.05, 6.3)])
        self.assertEqual([p for p in pts.values() if p["findings"]], [], json.dumps(list(pts.values()), indent=1))

    def test_the_two_joins_the_devlogs_measured_after_the_notes(self):
        t = np.arange(self.n) / SR
        bridge = pad(self.n, (110, 220, 330), self.rng) * db(-17 + 18)  # (pad() sits at -18 dBFS RMS)
        loud = pad(self.n, (98, 196, 294, 392), self.rng, 0.4) * db(-8.5 + 18)
        x = np.clip((t - 5.0) / 0.03, 0, 1)  # a 30 ms crossfade from a quiet bridge into a loud section at 5 s
        pts = self.joins(bridge * np.cos(x * np.pi / 2) + loud * np.sin(x * np.pi / 2),
                         [{"t": 5.0, "kind": "join", "source": "test", "intended": None}])
        self.assertIn("a surge", " ".join(pts[5.0]["findings"]))
        self.assertAlmostEqual(pts[5.0]["step_db"], 8.5, delta=1.0)
        # The old track fades out from 0.5 s before the cut to 0.5 s after it; the next one sits at -31 dBFS for
        # 0.3 s, then comes up 10 dB over 0.6 s, to the old one's level (that project gain-matched its tracks).
        old = pad(self.n, (110, 220, 330), self.rng) * db(-21 + 18) * np.clip((5.5 - t) / 1.0, 0, 1)
        new = pad(self.n, (98, 196, 294, 392), self.rng, 0.4) * db(-31 + 18) * np.where(
            t < 5.0, 0, db(np.clip((t - 5.3) / 0.6, 0, 1) * 10))
        pts = self.joins(old + new, [{"t": 5.0, "kind": "join", "source": "test", "intended": None}])
        self.assertIn("a hole", " ".join(pts[5.0]["findings"]), pts[5.0])

    def test_a_drum_groove_that_steps_up_at_the_join_surges(self):
        t = np.arange(self.n) / SR
        m = (pad(self.n, (110, 220, 330), self.rng) * 0.3 + drums(self.n, self.rng)) * db(np.where(t < 5.0, -8, 0))
        pts = self.joins(m, [{"t": 5.0, "kind": "join", "source": "test", "intended": None}])
        self.assertIn("a surge", " ".join(pts[5.0]["findings"]), pts[5.0])

    def test_a_rise_before_the_join_is_not_a_surge_there(self):
        # Up 8 dB over 0.6 s from 3.3 s (a duck's release in a long pause), then a hard 8 dB step at 6 s.
        t = np.arange(self.n) / SR
        g = np.interp(t, [0, 3.3, 3.9, 6.0, 6.001, 10], [-8, -8, 0, 0, 8, 8])
        m = pad(self.n, (110, 220, 330), self.rng) * 10 ** (g / 20) * 0.3
        pts = self.joins(m, [{"t": t, "kind": "join", "source": "test", "intended": None} for t in (4.0, 6.0)])
        self.assertEqual(pts[4.0]["findings"], [], pts[4.0])
        self.assertIn("a surge", " ".join(pts[6.0]["findings"]))


class VoiceOverBedTest(unittest.TestCase):
    def test_music_in_a_clear_line_can_fall_away(self):
        # The dip is quieter than the rest of the line, louder than the silence outside it.
        m = 0.1 * np.sin(2 * np.pi * 440 * np.arange(12 * SR) / SR)
        m[:SR] = m[11 * SR:] = 0
        m[4 * SR:7 * SR] *= db(-12)
        km = mix.KEnergy(stereo(m), phone=False)
        row = mix.music_in_line(km, 1, 11)
        self.assertEqual(row["music_quiet_at"], 4)
        self.assertAlmostEqual(row["music_median_lufs"] - row["music_quiet_lufs"], 12, delta=0.1)
        self.assertEqual(mix.music_in_line(km, 0.8, 1), {"music_median_lufs": mix.SILENT})
        self.assertEqual(mix.music_in_line(km, 5, 5.2), {"music_median_lufs": row["music_quiet_lufs"]})

    def test_lines_over_silence_leave_the_video_median_to_the_others(self):
        # Six lines, music under the first two only, 12 LU under the voice: nothing is listed (a median over all six
        # would be the 40 LU of silence, and the two with music would read 28 LU closer than it).
        n = 14 * SR
        rng = np.random.default_rng(5)
        v = np.zeros(n)
        spans = [(0.5 + 2 * k, 2.0 + 2 * k) for k in range(6)]
        for a, b in spans:
            v[int(a * SR):int(b * SR)] = rng.standard_normal(int(b * SR) - int(a * SR)) * 0.1
        bed = pad(n, (110, 220, 330), rng)
        bed[int(4.2 * SR):] = 0
        active = np.zeros(n // 480, bool)
        for a, b in spans:
            active[int(a * 100):int(b * 100)] = True
        kv = mix.KEnergy(stereo(v))
        act_b = mix.frames_to_blocks(active, len(kv.cnt))
        first = act_b & (np.arange(len(act_b)) < 4200)  # the two lines with music
        bed *= 10 ** ((kv.masked(first) - 12 - mix.KEnergy(stereo(bed)).masked(first)) / 20)  # 12 LU under the voice
        kb = mix.KEnergy(stereo(bed))
        lines = [{"i": k, "start": a, "end": b, "text": f"line {k}"} for k, (a, b) in enumerate(spans)]
        out = mix.voice_over_bed(kv, kb, act_b, lines, [], "test", mix.UNDER_VOICE_LU)
        meds = [x["median_lu"] for x in out["lines"]]
        self.assertLess(max(meds[:2]), mix.VOB_CLEAR_LU)  # (the music sits within the bars' reach there)
        self.assertEqual(meds[2:], [mix.VOB_CAP_LU] * 4)
        self.assertAlmostEqual(out["video_median_lu"], float(np.median(meds[:2])), places=1)
        self.assertEqual(out["listed"], 0, json.dumps(out["lines"], indent=1))

    def steady(self, lines, target=mix.UNDER_VOICE_LU):
        """voice_over_bed on lines given as (start, end, margin): white noise as the voice, over a steady low-passed
        noise bed `margin` LU under it (None: silence under the line; False: no voice in the line either)."""
        rng = np.random.default_rng(9)
        n = int((max(b for _, b, _ in lines) + 0.5) * SR)
        v, bed = np.zeros(n), np.zeros(n)
        noise = signal.sosfilt(signal.butter(2, 4000, "lowpass", fs=SR, output="sos"), rng.standard_normal(n))
        active = np.zeros(n // 480, bool)
        for a, b, margin in lines:
            i0, i1 = int(a * SR), int(b * SR)
            if margin is False:
                continue
            v[i0:i1] = rng.standard_normal(i1 - i0) * 0.1
            active[int(a * 100):int(b * 100)] = True
            if margin is not None:
                lv = mix.KEnergy(stereo(v[i0:i1]), phone=False).lufs(0, (i1 - i0) / SR)
                lb = mix.KEnergy(stereo(noise[i0:i1]), phone=False).lufs(0, (i1 - i0) / SR)
                bed[i0:i1] = noise[i0:i1] * 10 ** ((lv - margin - lb) / 20)
        kv = mix.KEnergy(stereo(v))
        rows = [{"i": k, "start": a, "end": b, "text": f"line {k}"} for k, (a, b, _) in enumerate(lines)]
        return mix.voice_over_bed(kv, mix.KEnergy(stereo(bed)), mix.frames_to_blocks(active, len(kv.cnt)), rows,
                                  [], "test", target)

    def test_lines_over_room_tone_leave_the_video_median_to_the_others(self):
        # Three lines at the default 12 LU over music, four over room tone (-52 dBFS against a -20 voice, about
        # 30 LU): counted in, the room tone made a median of 30 and listed the three as 18 LU closer than it.
        out = self.steady([(0.5 + 2 * k, 2.0 + 2 * k, 12 if k < 3 else 30) for k in range(7)])
        self.assertAlmostEqual(out["video_median_lu"], 12, delta=0.3)
        self.assertEqual(out["listed"], 0, json.dumps(out["lines"], indent=1))

    def test_a_line_at_the_plans_under_voice_is_not_listed_against_the_median(self):
        # Three lines at 14.6 LU and one at 10.3, 4.3 LU closer: listed under the default 12 LU, not when the plan
        # sets under_voice to 10 (the line sits where the plan put the music).
        lines = [(0.5 + 2 * k, 2.0 + 2 * k, 14.6 if k < 3 else 10.3) for k in range(4)]
        for target, listed in ((mix.UNDER_VOICE_LU, [3]), (10.0, [])):
            with self.subTest(target=target):
                out = self.steady(lines, target)
                self.assertEqual([x["i"] for x in out["lines"] if x["findings"]], listed,
                                 json.dumps(out["lines"], indent=1))

    def test_a_plan_under_12_lu_moves_the_median_bar(self):
        # Four lines at 8.5 LU, all alike (nothing for the median-line rule): under the default 12 LU they sit under
        # the 10 LU bar and are listed; a plan that asks for 9 (one director's) moves the bar to 7 and says once
        # that 9 is under 10; a plan at 11 moves it to 9 and lists them, with no word about the recommendation.
        lines = [(0.5 + 2 * k, 2.0 + 2 * k, 8.5) for k in range(4)]
        for target, bar, listed, under_rec in ((mix.UNDER_VOICE_LU, 10.0, 4, False), (9.0, 7.0, 0, True),
                                               (11.0, 9.0, 4, False)):
            with self.subTest(target=target):
                out = self.steady(lines, target)
                self.assertEqual(out["bars"]["median_lu"], bar)
                self.assertEqual(out["listed"], listed, json.dumps(out["lines"], indent=1))
                if bar == mix.VOB_MEDIAN_LU:
                    self.assertIsNone(out["plan_note"])
                else:
                    self.assertIn(f"under {bar:g} LU", out["plan_note"])
                    self.assertEqual("recommended between commentary and music" in out["plan_note"], under_rec)

    def test_speech_no_line_reaches_is_measured_by_region(self):
        # Speech at 1-3 s, 5-7 s and 9-11 s; words.json times the first two (their speech runs 0.2 s past each
        # line's end, as a decay does). The third went unmeasured; the tails stay the lines'.
        active = np.zeros(1200, bool)
        for a, b in ((100, 320), (500, 720), (900, 1100)):
            active[a:b] = True
        doc = {"lines": [{"text": "one", "start": 1.0, "end": 3.0}, {"text": "two", "start": 5.0, "end": 7.0}]}
        layers = [("voice", "in/voice.wav", 0.0, 12.0)]
        rows, _, by, regs = mix.voice_lines(doc, 0.0, active, 12.0, True, layers)
        self.assertEqual([(x.get("region", False), x["start"], x["end"]) for x in rows],
                         [(False, 1.0, 3.0), (False, 5.0, 7.0), (True, 9.0, 11.0)])
        self.assertEqual(by, "data/words.json lines and voice regions")
        self.assertEqual(regs, [{"voice": "voice", "file": "in/voice.wav", "lines": 2, "regions": 1,
                                 "from": 9.0, "to": 11.0}])
        # Lines that reach all of the speech leave nothing to measure by region.
        doc["lines"].append({"text": "three", "start": 9.0, "end": 11.0})
        rows, _, by, regs = mix.voice_lines(doc, 0.0, active, 12.0, True, layers)
        self.assertEqual((len(rows), by, regs), (3, "data/words.json lines", []))

    def test_another_voice_just_after_a_line_is_measured(self):
        # Voice A's timed line ends at 3.0 s and voice B, which no line times, answers at 3.1-3.5 s: the pause kept
        # around A's line (0.5 s) took B's remark too, so it was measured neither by line nor by region.
        active = np.zeros(600, bool)
        active[100:300] = True  # A's line, 1-3 s
        active[310:350] = True  # B's remark, 3.1-3.5 s
        doc = {"lines": [{"text": "one", "start": 1.0, "end": 3.0}]}
        layers = [("voice[0]", "in/a.wav", 0.0, 3.05), ("voice[1]", "in/b.wav", 3.1, 3.6)]
        rows, _, by, regs = mix.voice_lines(doc, 0.0, active, 6.0, True, layers)
        self.assertEqual([(x.get("region", False), x["start"], x["end"], x.get("voice")) for x in rows],
                         [(False, 1.0, 3.0, None), (True, 3.1, 3.5, "voice[1]")])
        self.assertEqual(regs[0]["voice"], "voice[1]")
        # A's own decay within the pause stays its line's.
        active[300:304] = True
        rows, _, _, _ = mix.voice_lines(doc, 0.0, active, 6.0, True, layers)
        self.assertEqual(len([x for x in rows if x.get("region")]), 1)

    def test_a_line_shorter_than_a_window_is_not_measured(self):
        # A 40 ms line with no speech in it, just before the next one: its window reached into that line, and it
        # read -120 LUFS for the voice and a median 95 LU under zero, into the video's median.
        out = self.steady([(0.5, 2.0, 12), (2.46, 2.50, False), (2.50, 4.0, 12), (4.5, 4.56, 12)])
        self.assertEqual([x["i"] for x in out["lines"]], [0, 2], json.dumps(out["lines"], indent=1))
        self.assertEqual(out["unmeasured"], 2)
        self.assertEqual(out["listed"], 0)
        self.assertAlmostEqual(out["video_median_lu"], 12, delta=0.3)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "needs ffmpeg and ffprobe on PATH")
class MixMeasureTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="audara-mix-test-")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        os.environ["MPLCONFIGDIR"] = str(self.root / "mpl")  # (matplotlib's font cache stays in the temp folder)
        self.rng = np.random.default_rng(20261104)
        self.n_voice = int(23.0 * SR)

    def project(self, name: str, music: np.ndarray | None, plan_music: dict, effects=(), words=True) -> Path:
        """A folder outside any project: in/ holds the stems, data/words.json the narration's timing, mix.json the
        plan (built with --out, as a video made elsewhere is). No music array: a plan with no music."""
        d = self.root / name
        v, lines = voice(np.random.default_rng(7), self.n_voice)
        write(d / "in" / "voice.wav", v)
        if music is not None:
            write(d / "in" / "music.wav", music)
        write(d / "in" / "crash.wav", crash(np.random.default_rng(3)))
        if words:
            (d / "data").mkdir(parents=True, exist_ok=True)
            (d / "data" / "words.json").write_text(json.dumps({
                "lines": lines, "audioSha256": sha(d / "in" / "voice.wav"),
                "source": {"kind": "narration", "audio": "in/voice.wav"}}), encoding="utf-8")
        plan = {"voice": "in/voice.wav", "effects": list(effects)}
        if music is not None:
            plan["music"] = {"file": "in/music.wav", **plan_music}
        (d / "mix.json").write_text(json.dumps(plan), encoding="utf-8")
        return d

    def build(self, d: Path, *extra: str):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = mix.main(["build", "--plan", str(d / "mix.json"), "--out", str(d), *extra])
        self.assertEqual(code, 0, err.getvalue() + out.getvalue())
        report = json.loads((d / "out" / "mix-report.json").read_text(encoding="utf-8"))
        return report, out.getvalue()

    def test_planned_problems_are_listed_and_the_intended_ones_are_not(self):
        n = int(21.0 * SR)  # the music ends at 21 s, under the last line (marked intended_end on the music)
        m = pad(n, (110, 220, 261.6, 329.6, 440), self.rng) * envelope(n, [
            (3.40, 3.75, -18),  # a hole at a splice (3.5 s)
            (6.70, 9.90, 10),  # a surge into a loud section (6.7 s), back down at 9.9 s
            (12.0, 13.2, None),  # a stop under the voice (line 3 runs to 12.6 s), not in the plan
            (17.5, 19.5, None),  # a silence the plan marks as intended
        ])
        back = int(19.5 * SR), int(20.7 * SR)  # it comes back from the silence over a 1.2 s fade-in
        m[back[0]:back[1]] *= np.linspace(0, 1, back[1] - back[0])
        m[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
        d = self.project("planned", m, {
            "intended_end": "the music ends before the last line, to leave it bare",
            "joins": [{"at": 3.5, "note": "splice"}, 6.7, "0:09.9",
                      {"at": 17.5, "intended": "the music drops out under the punchline"},
                      {"word": "w60", "offset": -0.5}]},  # (the return, half a second before line 6's first word)
            effects=[{"file": "in/crash.wav", "at": 14.6, "gain_db": 0}])
        rep, printed = self.build(d)

        vob = rep["voice_over_bed"]
        self.assertEqual(vob["by"], "data/words.json lines")
        listed = {x["i"]: x for x in vob["lines"] if x["findings"]}
        self.assertEqual(sorted(listed), [2, 4], json.dumps(vob["lines"], indent=1))
        # The crash covers a word, but leaves the music measurement alone.
        stem, _ = sf.read(d / "audio" / "music-only.wav")
        km = mix.KEnergy(stem, phone=False)
        levels = [km.lufs(13.6 + t, 14 + t) for t in np.arange(0, 1.8, 0.1)]
        self.assertEqual(listed[4]["music_median_lufs"], mix.r(np.median(levels)))
        self.assertNotIn("music_quiet_at", listed[4])
        self.assertLess(listed[2]["median_lu"], mix.VOB_MEDIAN_LU)  # the loud section under line 2
        self.assertLess(listed[4]["worst_lu"], mix.VOB_WORST_LU)  # the crash over one word of line 4
        self.assertGreaterEqual(listed[4]["median_lu"], mix.VOB_MEDIAN_LU)  # ...not averaged into the line
        self.assertAlmostEqual(listed[4]["worst_at"], 14.6, delta=0.15)
        self.assertTrue(listed[4].get("worst_word"))
        self.assertRegex(listed[4]["worst_from"][0]["what"], r"^fx0 \S*crash\.wav$")  # what covers it, loudest first
        self.assertGreater(listed[4]["worst_from"][0]["lu"], -mix.VOB_WORST_LU)
        self.assertEqual(listed[2]["worst_from"][0]["what"], "music", listed[2])  # (listed on median: what plays
        # in its loudest 100 ms all the same)
        self.assertTrue(listed[2]["text"].startswith("line 2"))

        pts = {round(p["t"], 1): p for p in rep["music_joins"]["points"]}
        back = [t for t, p in pts.items() if p["kind"] == "music back"]
        self.assertEqual(len(back), 1, json.dumps(list(pts.values()), indent=1))
        self.assertAlmostEqual(back[0], 13.2, delta=0.11)  # (the 100 ms window where the music sounds again)
        pts[13.2] = pts.pop(back[0])
        self.assertEqual(sorted(pts), [3.5, 6.7, 9.9, 12.0, 13.2, 17.5, 19.5, 21.0],
                         json.dumps(list(pts.values()), indent=1))
        self.assertEqual(pts[3.5]["status"], "listed")
        self.assertIn("a hole", " ".join(pts[3.5]["findings"]))
        self.assertEqual(pts[6.7]["status"], "listed")
        self.assertIn("a surge", " ".join(pts[6.7]["findings"]))
        self.assertEqual(pts[12.0]["kind"], "stop")
        self.assertEqual(pts[12.0]["status"], "listed")
        self.assertTrue(pts[12.0]["voice_after_stop"])
        self.assertEqual(pts[13.2]["kind"], "music back")  # its hard return under the narration
        self.assertEqual(pts[13.2]["status"], "listed")
        self.assertIn("a surge", " ".join(pts[13.2]["findings"]))
        for t in (17.5, 21.0):
            self.assertEqual(pts[t]["status"], "intended", pts[t])
            self.assertIn("stops", " ".join(pts[t]["findings"]))
        self.assertEqual(pts[9.9]["status"], "clear", pts[9.9])  # a step down is no hole and no surge
        self.assertEqual(pts[19.5]["status"], "clear", pts[19.5])  # a 1.2 s fade-in back is no surge
        self.assertEqual(pts[19.5]["source"], 'music.joins[4] (word "w60" -0.500 s)')
        self.assertEqual(rep["music_joins"]["listed"], 4)
        self.assertEqual(rep["music_joins"]["intended"], 2)
        prof = pts[3.5]["profile"]
        self.assertEqual(len(prof["bed_dbfs"]), 30)
        self.assertEqual(prof["from_s"], 2.0)

        self.assertIn("voice over the bed", printed)
        self.assertIn("music joins", printed)
        self.assertIn("intended (the music drops out under the punchline)", printed)
        self.assertIn("measurements, not a judgement of how it sounds", printed)
        rec = json.loads((d / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        self.assertEqual(rec["music_joins"]["listed"], 4)
        self.assertEqual(rec["voice_over_bed"]["listed"], 2)

        # An unchanged plan is up to date and prints the same lists from the record.
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(mix.main(["build", "--plan", str(d / "mix.json"), "--out", str(d)]), 0)
        self.assertIn("is up to date", out.getvalue())
        self.assertIn("a surge", out.getvalue())

        # measure gets only the finished file: it says these checks need the plan, and adds no keys for them.
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(mix.main(["measure", str(d / "audio" / "mix.wav"), "--out", str(d), "--json"]), 0)
        meas = json.loads(out.getvalue())
        self.assertIn(mix.MEASURE_NO_STEMS, meas["notes"])
        self.assertNotIn("voice_over_bed", meas)
        self.assertNotIn("music_joins", meas)

    def test_a_clean_mix_lists_nothing(self):
        # Two chords joined by a 50 ms equal-power crossfade at 9.9 s (listed in the plan), with drums whose 100 ms
        # windows swing 10 dB and more, and an effect the solver levels over line 4.
        n = int(23.5 * SR)
        a = pad(n, (110, 220, 261.6, 329.6, 440), self.rng) + drums(n, self.rng)
        b = pad(n, (87.3, 174.6, 220, 261.6, 349.2), self.rng, 0.7) + drums(n, self.rng)
        x0, xf = int(9.875 * SR), int(0.05 * SR)
        w = np.zeros(n)
        w[x0:x0 + xf] = np.linspace(0, 1, xf)
        w[x0 + xf:] = 1
        m = a * np.cos(w * np.pi / 2) + b * np.sin(w * np.pi / 2)
        effects = [{"file": "in/crash.wav", "at": 14.6}]
        for words in (True, False):
            with self.subTest(words=words):
                d = self.project(f"clean-{words}", m, {"joins": [{"at": 9.9, "note": "into the next chord"}]},
                                 effects=effects, words=words)
                rep, printed = self.build(d)
                vob = rep["voice_over_bed"]
                self.assertEqual(vob["by"].startswith("data/words.json"), words)
                self.assertEqual(len(vob["lines"]), len(LINES))
                self.assertEqual([x for x in vob["lines"] if x["findings"]], [], json.dumps(vob["lines"], indent=1))
                self.assertGreater(vob["video_median_lu"], mix.VOB_MEDIAN_LU)
                joins = rep["music_joins"]
                self.assertEqual([p for p in joins["points"] if p["status"] != "clear"], [],
                                 json.dumps(joins["points"], indent=1))
                self.assertEqual([p["t"] for p in joins["points"]], [9.9])  # (the music plays to the end of the mix)
                self.assertIn("none under the bars", printed)
                self.assertIn("nothing listed", printed)
                fxm = rep["effects_over_music"]  # the effect the solver levels stays under the music
                self.assertEqual((fxm["listed"], fxm["lines_listed"]), (0, 0), json.dumps(fxm, indent=1))
                self.assertIn("none over it", printed)

    def test_effects_against_the_music(self):
        # A pad with a rest from 17.0 to 19.2 s. A crash the solver levels (4.5 s); a held two-tone hum set by hand
        # far over the music (8.0 s), the same at one of the plan's hits (12.0 s: its first second is the hit's,
        # the next counts); a crash set loud in the rest (17.8 s) and one at a hit (6.6 s); a hop whose landing
        # comes 0.6 s after a faint scuff, solved (2.0 s) and set by hand (20.4 s); and two pairs 0.1 s apart, the
        # second of one pair softened as it stacks (16.0, 16.1 s), of the other left whole ("cluster": false).
        n = int(23.5 * SR)
        m = pad(n, (110, 220, 261.6, 329.6, 440), self.rng) * envelope(n, [(17.0, 19.2, None)])
        t = np.arange(int(2.0 * SR)) / SR
        hum = (0.35 * np.sin(2 * np.pi * 300 * t) + 0.35 * np.sin(2 * np.pi * 600 * t)) * np.minimum(1, np.minimum(
            t, t[-1] - t) / 0.02)
        hop = np.zeros(int(1.0 * SR))
        for at, amp, ln in ((0.0, 0.06, 0.04), (0.6, 0.6, 0.25)):  # the scuff, then the landing
            k = np.arange(int(ln * SR)) / SR
            hop[int(at * SR):int(at * SR) + len(k)] += amp * np.sin(2 * np.pi * 90 * k) * np.exp(-k / (ln / 3))
        fx = [{"file": "in/crash.wav", "at": 4.5},
              {"file": "in/hum.wav", "at": 8.0, "gain_db": 0},
              {"file": "in/hum.wav", "at": 12.0, "gain_db": 0},
              {"file": "in/crash.wav", "at": 17.8, "gain_db": 0},
              {"file": "in/hop.wav", "at": 2.0},
              {"file": "in/crash.wav", "at": 16.0}, {"file": "in/crash.wav", "at": 16.1},
              {"file": "in/crash.wav", "at": 22.5}, {"file": "in/crash.wav", "at": 22.6, "cluster": False},
              {"file": "in/crash.wav", "at": 6.6, "gain_db": 0}, {"file": "in/hop.wav", "at": 20.4, "gain_db": 0},
              {"file": "in/crash.wav", "at": 30.0}]  # (past the plan's duration: nothing of it sounds)
        d = self.project("fx-music", m, {}, effects=fx)
        write(d / "in" / "hum.wav", hum)
        write(d / "in" / "hop.wav", hop)
        plan = json.loads((d / "mix.json").read_text(encoding="utf-8"))
        plan["duration"] = 24.0
        (d / "mix.json").write_text(json.dumps({**plan, "hits": [12.0, 6.6]}), encoding="utf-8")
        rep, printed = self.build(d)
        self.assertRegex(printed, r"fx11 \S*crash\.wav: outside the mix")
        self.assertIn("effects[11] lies past the end of the mix: none of it sounds", printed)
        self.assertNotIn("effects[11] is still sounding", printed)
        fxm = rep["effects_over_music"]
        e = fxm["effects"]
        self.assertTrue(e[1]["listed"], e[1])  # the held hum, over the music for most of its 2 s
        self.assertGreater(e[1]["over_music_lu"], 3)
        self.assertGreaterEqual(e[1]["over_s"], 1.5)
        self.assertAlmostEqual(e[1]["at"], 9.0, delta=1.1)
        self.assertTrue(e[2]["listed"], e[2])  # the same at a hit, past its first second
        self.assertEqual(e[2]["at_hit"], 12.0)
        self.assertGreaterEqual(e[2]["at"], 13.0 - 0.01)
        self.assertRegex(printed, r"fx2 \S*hum\.wav \(at 12\.00 s\).*outside its hit at 12\.00 s and the 1 s after it")
        self.assertFalse(e[9]["listed"], e[9])  # a short crash at a hit: all of it the hit's
        self.assertEqual(e[9]["at_hit"], 6.6)
        self.assertFalse(e[3]["listed"])  # alone in the music's rest
        self.assertTrue(e[3]["over_rest"], e[3])
        self.assertNotIn("over_music_lu", e[3])
        self.assertFalse(e[0]["listed"], e[0])  # a short hit at the solver's default stays under the music
        self.assertLess(e[0]["over_music_lu"], 0)
        self.assertEqual(fxm["listed"], sum(x["listed"] for x in e))
        lines = {x["i"]: x for x in fxm["lines"]}
        self.assertTrue(lines[2]["listed"], lines[2])  # the hum's line
        for i in (1, 3):  # (the crash at a hit and the hit's hum, in their first second, are left out per line)
            self.assertFalse(lines.get(i, {}).get("listed", False), lines.get(i))
        self.assertTrue(lines[4]["listed"], lines[4])  # the hit's hum past its first second, in part of line 4
        self.assertLess(lines[4]["near_share"], 0.5)
        self.assertRegex(printed, r"line 4 .*in the \d+% of the line where they come near it")
        self.assertIn("effects against the music", printed)
        self.assertRegex(printed, r"fx1 \S*hum\.wav \(at 8\.00 s\): \d+\.\d LU over the music, over it for")

        # what plays in a line's loudest 100 ms above 300 Hz: on line 2, the hum
        vlines = {x["i"]: x for x in rep["voice_over_bed"]["lines"]}
        self.assertRegex(vlines[2]["worst_from"][0]["what"], r"^fx1 \S*hum\.wav$", vlines[2])
        self.assertIn("playing in its loudest 100 ms", printed)

        rec = json.loads((d / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        rows = rec["resolved"]["effects"]
        self.assertIn("x0.6", rows[6]["bound"])  # stacked on the one 0.1 s before
        self.assertNotIn("x0.6", rows[8]["bound"])  # "cluster": false
        self.assertIn("late_peak", rows[4], rows[4])  # the hop's landing, past the 0.4 s its level is solved over
        self.assertAlmostEqual(rows[4]["late_peak"]["after_onset_s"], 0.6, delta=0.05)
        self.assertTrue(any("its loudest moment comes 0.6" in x for x in rec["notes"]), rec["notes"])
        self.assertNotIn("late_peak", rows[0])
        self.assertIn("late_peak", rows[10], rows[10])  # the hop set by hand: its lift reads its first 0.4 s
        self.assertTrue(any("not as weak as that lift reads" in x for x in rec["notes"]), rec["notes"])
        fresh = self.build_json(d, "--force")  # (build --json carries the report, fresh and up to date)
        self.assertEqual(fresh["effects_over_music"]["listed"], fxm["listed"])
        self.assertEqual(self.cached_json(d)["effects_over_music"]["listed"], fxm["listed"])
        self.assertEqual(rec["stem_checks"], mix.STEM_CHECKS)

        # effects_gain_db: every effect 30 dB down, solved or set by hand, the stacking cut kept; the hum then under
        (d / "mix.json").write_text(json.dumps({**plan, "hits": [12.0], "effects_gain_db": -30}), encoding="utf-8")
        rep2, printed2 = self.build(d)
        rows2 = json.loads((d / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))["resolved"]["effects"]
        for a, b in zip(rows, rows2):
            self.assertAlmostEqual(b["gain_db"], a["gain_db"] - 30, delta=0.02)
            self.assertIn("effects_gain_db -30", b["bound"])
        self.assertFalse(rep2["effects_over_music"]["effects"][1]["listed"])
        self.assertIn("effects_gain_db", printed2)

    def test_a_hit_leaves_out_only_its_own_moment(self):
        # A 3 s riser set loud, its loudest moment put on a hit at 4.0 s: its lead-in over the music, from 1 s,
        # counts, for the effect and for line 0 (0.8-3.0 s); a crash set loud on a hit at 9.9 s, between lines, is
        # all the hit's and isn't listed.
        n = int(23.5 * SR)
        m = pad(n, (110, 220, 261.6, 329.6, 440), self.rng)
        t = np.arange(int(3.0 * SR)) / SR
        riser = self.rng.standard_normal(len(t)) * (t / t[-1]) ** 2 * 0.5
        d = self.project("hit-lead-in", m, {}, effects=[{"file": "in/riser.wav", "at": 4.0, "align": "peak", "gain_db": 0},
                                                         {"file": "in/crash.wav", "at": 9.9, "gain_db": 0}])
        write(d / "in" / "riser.wav", riser)
        plan = json.loads((d / "mix.json").read_text(encoding="utf-8"))
        (d / "mix.json").write_text(json.dumps({**plan, "hits": [4.0, 9.9]}), encoding="utf-8")
        rep, printed = self.build(d)
        e = rep["effects_over_music"]["effects"]
        self.assertTrue(e[0]["listed"], e[0])
        self.assertLess(e[0]["at"], 4.0)
        self.assertRegex(printed, r"fx0 \S*riser\.wav .*outside its hit at 4\.00 s")
        self.assertFalse(e[1]["listed"], e[1])
        lines = {x["i"]: x for x in rep["effects_over_music"]["lines"]}
        self.assertTrue(lines[0]["listed"], lines[0])

    def test_the_nearest_hit_counts_whatever_the_order(self):
        # A cue at 10.20 s with a second burst 0.84 s later, at the plan's hit at 10.2 and near one at 10.0: both
        # bursts are the 10.2 hit's whichever hit is listed first (the first within reach had left the second burst
        # out of it), for the effect and for line 3 (10.40-12.54 s); with no other effect, the summary says nothing
        # was measured outside the hits.
        m = pad(int(23.5 * SR), (110, 220, 261.6, 329.6, 440), self.rng)
        burst = np.zeros(int(1.0 * SR))
        for a0 in (0.0, 0.84):
            burst[int(a0 * SR):int((a0 + 0.12) * SR)] = self.rng.standard_normal(int(0.12 * SR)) * 0.5
        for k, hits in enumerate(([10.0, 10.2], [10.2, 10.0])):
            with self.subTest(hits=hits):
                d = self.project(f"hit-order-{k}", m, {}, effects=[{"file": "in/burst.wav", "at": 10.2, "gain_db": 0}])
                write(d / "in" / "burst.wav", burst)
                plan = json.loads((d / "mix.json").read_text(encoding="utf-8"))
                (d / "mix.json").write_text(json.dumps({**plan, "hits": hits}), encoding="utf-8")
                rep, printed = self.build(d)
                e = rep["effects_over_music"]["effects"]
                self.assertEqual(e[0].get("at_hit"), 10.2, e[0])
                self.assertFalse(e[0]["listed"], e[0])
                self.assertNotIn(3, [x["i"] for x in rep["effects_over_music"]["lines"] if x["listed"]])
                self.assertIn("none measured outside the plan's hits (each to a second after it)", printed)
        # Frames 240 and 242 at 24 fps as hits and the cue at 241, 2,000 samples from each: the earlier, from the
        # cue's own sample (its time in the record, 10.0417 s, is nearer the later), so its second burst, past the
        # earlier hit's second, is listed.
        d = self.project("hit-frames", m, {}, effects=[{"file": "in/burst.wav", "at": 241 / 24, "gain_db": 0}])
        write(d / "in" / "burst.wav", burst)
        plan = json.loads((d / "mix.json").read_text(encoding="utf-8"))
        (d / "mix.json").write_text(json.dumps({**plan, "hits": [242 / 24, 240 / 24]}), encoding="utf-8")
        rep, _ = self.build(d)
        e = rep["effects_over_music"]["effects"]
        self.assertEqual(e[0].get("at_hit"), 10.0, e[0])
        self.assertTrue(e[0]["listed"], e[0])

    def test_an_effect_between_two_hits_takes_the_earlier(self):
        # 10.3 s is 4,800 samples from both 10.2 and 10.4 (floats put 10.4 nearer); listed either way
        at = lambda t: int(round(t * SR))
        for hits in ([10.2, 10.4], [10.4, 10.2]):
            self.assertEqual(mix.nearest_hit(at(10.3), hits), 10.2)
        self.assertEqual(mix.nearest_hit(at(10.2), [10.0, 10.2]), 10.2)
        self.assertEqual(mix.nearest_hit(at(10.2), [10.2, 10.0]), 10.2)
        self.assertIsNone(mix.nearest_hit(at(10.6), [10.2, 10.0]))  # (past FXM_HIT_S of both)

    def test_a_short_line_is_measured_on_its_own_windows(self):
        # A line from 0.00 to 0.13 s and an effect that starts at 0.36 s: the line's windows, centred in it, end by
        # 0.33 s, so the effect is in none of them (a window moved onto the first whole 400 ms had it in all).
        fx = np.zeros((int(2.0 * SR), 2))
        fx[int(0.36 * SR):int(1.0 * SR)] = self.rng.standard_normal((int(1.0 * SR) - int(0.36 * SR), 2)) * 0.3
        music = pad(int(2.0 * SR), (110, 220, 330), self.rng)[:, None] * db(-6) * np.ones((1, 2))
        kf, km = mix.KEnergy(fx, phone=False), mix.KEnergy(music, phone=False)
        rows = mix.lines_over_music(kf, km, [{"i": 0, "start": 0.0, "end": 0.13, "text": "a"},
                                             {"i": 1, "start": 0.5, "end": 0.9, "text": "b"}], km.integrated() - 20)
        by = {x["i"]: x for x in rows}
        self.assertNotIn(0, by, rows)
        self.assertTrue(by[1]["listed"], rows)

    def test_a_voice_file_words_json_does_not_time_is_measured_by_region(self):
        # Voice A with data/words.json timed to it, then voice B with none, the music only under B's first three
        # lines and at its file level: once the lines matched A, only they were measured, and B went unchecked.
        n = int(9.6 * SR)  # the music from 23.0 s to 32.6 s (B's third line ends at 32.4 s)
        m = pad(n, (110, 220, 261.6, 329.6, 440), self.rng)
        m[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
        d = self.project("two-voices", m, {"at": 23.0, "gain_db": 0, "duck": False})
        vb, b_lines = voice(np.random.default_rng(8), self.n_voice)  # (its lines are for the test, not written)
        write(d / "in" / "voice-b.wav", vb)
        plan = json.loads((d / "mix.json").read_text(encoding="utf-8"))
        plan["voice"] = [{"file": "in/voice.wav", "at": 0}, {"file": "in/voice-b.wav", "at": 23.0}]
        (d / "mix.json").write_text(json.dumps(plan), encoding="utf-8")
        rep, printed = self.build(d)

        vob = rep["voice_over_bed"]
        self.assertEqual(vob["by"], "data/words.json lines and voice regions")
        lines = [x for x in vob["lines"] if not x.get("region")]
        regions = [x for x in vob["lines"] if x.get("region")]
        self.assertEqual(len(lines), len(LINES))  # A's, over silence: none listed
        self.assertEqual([x["i"] for x in lines if x["findings"]], [], json.dumps(lines, indent=1))
        self.assertEqual(len(regions), len(LINES), json.dumps(regions, indent=1))  # B's seven, by region
        for x, line in zip(regions, b_lines):  # (the VAD's 50 ms window reaches 25 ms past the sound)
            self.assertEqual(x["voice"], "voice[1]")
            self.assertAlmostEqual(x["start"], 23.0 + line["start"], delta=0.05)
            self.assertAlmostEqual(x["end"], 23.0 + line["end"], delta=0.05)
        self.assertEqual([x["i"] for x in regions if x["findings"]], [0, 1, 2], json.dumps(regions, indent=1))
        for x in regions[:3]:
            self.assertLess(x["median_lu"], mix.VOB_MEDIAN_LU)
        (g,) = vob["by_region"]
        self.assertEqual((g["voice"], g["lines"], g["regions"]), ("voice[1]", 0, len(LINES)))
        self.assertTrue(g["file"].endswith("in/voice-b.wav"), g)
        self.assertIn("by region, where no data/words.json line reaches: voice[1] ", printed)
        self.assertIn("voice region 0 of voice[1]", printed)
        # The record keeps them, and an up-to-date run prints them from it.
        rec = json.loads((d / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        self.assertEqual(rec["voice_over_bed"]["listed"], 3)
        _, again = self.build(d)
        self.assertIn("is up to date", again)
        self.assertIn("voice region 0 of voice[1]", again)

    def test_no_line_with_a_bed_under_it_builds_and_rebuilds(self):
        # Every line over silence (the 40 LU cap) left no median line, and printing it crashed the build after its
        # files were written, then every up-to-date run of the same plan from the record.
        for name, music in (("voice-only", None),
                            ("music-before-the-voice", pad(int(0.6 * SR), (110, 220, 330), self.rng))):
            with self.subTest(name=name):
                d = self.project(name, music, {}, words=True)
                rep, printed = self.build(d)
                vob = rep["voice_over_bed"]
                self.assertEqual(len(vob["lines"]), len(LINES))
                self.assertIsNone(vob["video_median_lu"])
                for line in vob["lines"]:
                    if music is None:
                        self.assertNotIn("music_median_lufs", line)
                    else:
                        self.assertEqual(line["music_median_lufs"], mix.SILENT)
                self.assertEqual(vob["listed"], 0, json.dumps(vob["lines"], indent=1))
                self.assertIn("no line has music or effects within 15 LU of the voice", printed)
                _, again = self.build(d)
                self.assertIn("is up to date", again)
                self.assertIn("no line has music or effects within 15 LU of the voice", again)
                if music is None:
                    self.assertIsNone(rep["music_joins"])
                else:  # (the music stops 0.2 s before the first line: listed, as a stop under the voice)
                    self.assertEqual([(p["kind"], p["status"]) for p in rep["music_joins"]["points"]],
                                     [("music ends", "listed")])

    def test_the_music_start_and_end_take_their_own_intent(self):
        # The music comes in hard at 3.3 s, in the pause after the first line, and stops at 19.3 s, before the last
        # line. intended_start excuses the entrance's surge and leaves the stop under the voice listed.
        m = pad(int(16.0 * SR), (110, 220, 261.6, 329.6, 440), self.rng)
        m[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
        d = self.project("ends", m, {"at": 3.3, "intended_start": "the music comes in hard after the first line"})
        rep, printed = self.build(d)
        pts = {p["kind"]: p for p in rep["music_joins"]["points"]}
        self.assertEqual(sorted(pts), ["music ends", "music starts"], json.dumps(list(pts.values()), indent=1))
        self.assertIn("a surge", " ".join(pts["music starts"]["findings"]))
        self.assertEqual(pts["music starts"]["status"], "intended")
        self.assertTrue(pts["music ends"]["voice_after_stop"])
        self.assertEqual(pts["music ends"]["status"], "listed")
        # No music.joins: the note on joins inside the music prints on the music file's first build, not again,
        # while the joins line says on every build that none are declared.
        self.assertIn(rep["music_joins"]["inside_the_music"], printed)
        rep, printed = self.build(d, "--force")
        self.assertIn("inside_the_music", rep["music_joins"])
        self.assertNotIn(rep["music_joins"]["inside_the_music"], printed)
        self.assertIn("none declared inside the music file", printed)

    def test_a_mix_built_before_the_checks_upgrades_without_new_audio(self):
        # A project mixed by a release without these checks: its record has none of them. The next build is up to
        # date (the audio is the same) and says --force measures them; --force builds the same bytes and, being the
        # first build to measure joins, prints the note on joins inside the music although the music is unchanged;
        # after that it is up to date and current. A record from an older version of the checks says so too.
        m = pad(int(16.0 * SR), (110, 220, 261.6, 329.6, 440), self.rng)
        d = self.project("upgrade", m, {"at": 3.3})
        self.build(d)
        rec_path = d / "audio" / "mix.wav.request.json"
        mix_sha = mix.sha256(d / "audio" / "mix.wav")
        rec = json.loads(rec_path.read_text(encoding="utf-8"))
        for k in ("voice_over_bed", "effects_over_music", "music_joins", "stem_checks"):
            rec.pop(k, None)
        rec_path.write_text(json.dumps(rec), encoding="utf-8")
        _, printed = self.build(d)
        self.assertIn("is up to date", printed)
        self.assertIn("predates the voice-over-bed and music-join checks", printed)
        old = self.cached_json(d)
        self.assertEqual(old["stem_checks"]["status"], "missing")  # (--json says it too)
        self.assertIsNone(old["effects_over_music"])  # (nothing measured: null, as the other checks)
        rep, printed = self.build(d, "--force")
        self.assertEqual(mix.sha256(d / "audio" / "mix.wav"), mix_sha)
        self.assertIn(rep["music_joins"]["inside_the_music"], printed)
        rec = json.loads(rec_path.read_text(encoding="utf-8"))
        self.assertEqual(rec["stem_checks"], mix.STEM_CHECKS)
        _, printed = self.build(d)
        self.assertIn("is up to date", printed)
        self.assertNotIn("older version of the checks", printed)
        self.assertEqual(self.cached_json(d)["stem_checks"]["status"], "current")
        rec["stem_checks"] = mix.STEM_CHECKS - 1
        rec_path.write_text(json.dumps(rec), encoding="utf-8")
        _, printed = self.build(d)
        self.assertIn("is up to date", printed)
        self.assertIn("older version of the checks", printed)
        sc = self.cached_json(d)["stem_checks"]
        self.assertEqual((sc["status"], sc["version"], sc["current"]), ("older", mix.STEM_CHECKS - 1, mix.STEM_CHECKS))
        self.assertIn("--force measures them again", sc["note"])

    def build_json(self, d: Path, *extra: str) -> dict:
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(mix.main(["build", "--plan", str(d / "mix.json"), "--out", str(d), "--json", *extra]), 0)
        return json.loads(out.getvalue())

    def cached_json(self, d: Path) -> dict:
        """mix.py build --json on an up-to-date plan: what an agent reading JSON gets."""
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(mix.main(["build", "--plan", str(d / "mix.json"), "--out", str(d), "--json"]), 0)
        res = json.loads(out.getvalue())
        self.assertEqual(res["status"], "up to date")
        return res

    def test_plan_mistakes_are_usage_errors(self):
        n = int(23.0 * SR)
        m = pad(n, (110, 220, 330), self.rng)
        for music, msg in (({"joins": [{"at": 3, "intended": True}]}, "intended takes the reason"),
                           ({"joins": [{"at": 3, "intendd": "x"}]}, 'did you mean "intended"'),
                           ({"joins": [{"note": "no time"}]}, "needs exactly one of"),
                           ({"joins": {"at": 3}}, "music.joins must be a list"),
                           ({"intended": "x"}, '"intended_start" (its entrance) or "intended_end" (its end)'),
                           ({"intended_end": ""}, "music.intended_end takes the reason")):
            with self.subTest(msg=msg):
                d = self.project("bad", m, music, words=False)
                err, out = io.StringIO(), io.StringIO()
                with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                    code = mix.main(["build", "--plan", str(d / "mix.json"), "--out", str(d)])
                self.assertEqual(code, mix.EXIT_USAGE)
                self.assertIn(msg, err.getvalue())


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "needs ffmpeg and ffprobe on PATH")
class WhereTheRecordPlaysEachFileTest(unittest.TestCase):
    """The record says where the mix plays each file (a voice block's and the music's file, at, from, end), so
    soundtrack's heard.ts, which subtitles.ts reads, finds words timed on a file in every block of it, only inside
    the stretch each plays (codex's sixth review of a998689). With bun on PATH, subtitles.ts reads the real record."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="audara-mix-record-")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        os.environ["MPLCONFIGDIR"] = str(self.root / "mpl")
        self.addCleanup(os.chdir, os.getcwd())

    def build(self, name: str, plan: dict, audio, duration: float) -> tuple[Path, dict, str]:
        """videos/<name>/ in a project: a recording whose words sound at 0.2-0.8 s ("First.") and 3.2-3.8 s
        ("Second."), data/words.json timed on it, a music file, the plan, video.json playing `audio`; built."""
        v = self.root / "videos" / name
        n, t = 5 * SR, np.arange(5 * SR) / SR
        x = np.zeros(n)
        for a, b in ((0.2, 0.8), (3.2, 3.8)):
            i0, i1 = int(a * SR), int(b * SR)
            x[i0:i1] = 0.3 * np.sin(2 * np.pi * 220 * t[i0:i1]) * np.sin(np.pi * np.arange(i1 - i0) / (i1 - i0))
        write(v / "audio" / "take.wav", x)
        write(v / "audio" / "music.wav", pad(n, (110, 220, 330), np.random.default_rng(5)))
        (v / "data").mkdir(parents=True, exist_ok=True)
        (v / "data" / "words.json").write_text(json.dumps({
            "audio": "take.wav", "audioSha256": sha(v / "audio" / "take.wav"),
            "lines": [{"text": w, "start": a, "end": b, "words": [{"w": w, "start": a, "end": b}]}
                      for w, a, b in (("First.", 0.2, 0.8), ("Second.", 3.2, 3.8))]}), encoding="utf-8")
        (v / "mix.json").write_text(json.dumps(plan), encoding="utf-8")
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": duration, "audio": audio}), encoding="utf-8")
        os.chdir(self.root)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = mix.main(["build", "--video", name])
        self.assertEqual(code, 0, err.getvalue() + out.getvalue())
        return v, json.loads((v / "audio" / "mix.wav.request.json").read_text(encoding="utf-8")), out.getvalue()

    def cues(self, name: str) -> list[str] | None:
        """subtitles.ts's cues for the video, "text@start" each; None without bun."""
        if not shutil.which("bun"):
            return None
        r = subprocess.run(["bun", str(SUBS), "--video", name, "--lang", "en"], cwd=self.root, capture_output=True,
                           text=True, encoding="utf-8", errors="replace")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        f = self.root / "videos" / name / "languages" / "en" / "subtitles.en.srt"
        body = f.read_text(encoding="utf-8") if f.is_file() else ""
        return [f"{m.group(2)}@{m.group(1)}" for m in re.finditer(r"^(\S+) --> \S+\n(.+)$", body, re.M)]

    def test_each_voice_block_records_where_in_its_file_it_starts(self):
        # One recording used twice, a second at 0 from 0 and a second at 4 from 3: both rows say where in the file
        # they start, by the path the inputs give its sha256 under; both uses are heard.
        v, rec, _ = self.build("twice", {"voice": [{"file": "audio/take.wav", "at": 0, "dur": 1},
                                                   {"file": "audio/take.wav", "at": 4, "from": 3, "dur": 1}],
                                         "duration": 6}, "audio/mix.wav", 6)
        rows = rec["resolved"]["voice"]
        self.assertEqual([(r["at"], r.get("from"), r["end"]) for r in rows], [(0, 0, 1), (4, 3, 5)], rows)
        self.assertEqual({r["file"] for r in rows}, {"videos/twice/audio/take.wav"})
        self.assertIn("videos/twice/audio/take.wav", rec["inputs"])
        self.assertEqual(rec["resolved"]["timing_data"]["words.json"]["layer"], "voice[0]")
        both = ["First.@00:00:00,200", "Second.@00:00:04,200"]
        self.assertIn(self.cues("twice"), (None, both))
        # A record from before (no "from" on its voice rows) stays up to date, byte for byte (dub.py's sources hash
        # the record: nothing reads as changed), and its blocks take their from from its plan.
        path = v / "audio" / "mix.wav.request.json"
        for r in rec["resolved"]["voice"]:
            r.pop("from")
        path.write_text(json.dumps(rec, indent=1), encoding="utf-8")
        before = path.read_bytes()
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(mix.main(["build", "--video", "twice"]), 0)
        self.assertIn("is up to date", out.getvalue())
        self.assertEqual(path.read_bytes(), before)
        self.assertIn(self.cues("twice"), (None, both))

    def test_blocks_that_carry_on_one_another_record_their_samples(self):
        # codex's seventh review of ec9d1e6 (4): the recording at 10/30 s from 0 for 10/30 s, then at 20/30 s from
        # 10/30 s for 1 s: both 16,000 samples later at 48 kHz, though their seconds round to 0.333 and 0.334 s. The
        # rows keep their samples, so "First." (0.2-0.8 s), across the seam, is heard once, at 0.533 s.
        v, rec, _ = self.build("seam", {"voice": [{"file": "audio/take.wav", "at": 10 / 30, "dur": 10 / 30},
                                                  {"file": "audio/take.wav", "at": 20 / 30, "from": 10 / 30, "dur": 1}],
                                        "duration": 3}, "audio/mix.wav", 3)
        rows = rec["resolved"]["voice"]
        self.assertEqual([(r["at"], r["from"], r["end"]) for r in rows], [(0.333, 0, 0.667), (0.667, 0.333, 1.667)], rows)
        self.assertEqual([(r["at_samples"], r["from_samples"], r["end_samples"], r["sample_rate"]) for r in rows],
                         [(16000, 0, 32000, SR), (32000, 16000, 80000, SR)], rows)
        once = ["First.@00:00:00,533"]
        self.assertIn(self.cues("seam"), (None, once))
        # A record from before the samples stays up to date, byte for byte, and its blocks are placed by its plan's
        # times to a sample, as mix.py read them: the word once still (rows with "from", and rows from before it).
        path = v / "audio" / "mix.wav.request.json"
        for strip in (("at_samples", "from_samples", "end_samples", "sample_rate"), ("from",)):
            for r in rec["resolved"]["voice"]:
                for k in strip:
                    r.pop(k)
            path.write_text(json.dumps(rec, indent=1), encoding="utf-8")
            before = path.read_bytes()
            out = io.StringIO()
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(mix.main(["build", "--video", "seam"]), 0)
            self.assertIn("is up to date", out.getvalue())
            self.assertEqual(path.read_bytes(), before)
            self.assertIn(self.cues("seam"), (None, once))
        # The music row keeps its samples too.
        _, rec2, _ = self.build("seam-music", {"music": {"file": "audio/take.wav", "at": 10 / 30, "from": 10 / 30, "gain_db": 0},
                                               "duration": 3}, "audio/mix.wav", 3)
        mu = rec2["resolved"]["music"]
        self.assertEqual((mu["at_samples"], mu["from_samples"], mu["sample_rate"]), (16000, 16000, SR), mu)
        self.assertEqual(mu["end_samples"], 3 * SR, mu)  # (the mix's end: its file plays on past it)

    def test_the_music_row_bounds_words_timed_on_the_music(self):
        # The recording as music, trimmed (at 4 from 3 for 1 s): the lyric the trim cut isn't heard.
        _, rec, _ = self.build("song", {"music": {"file": "audio/take.wav", "at": 4, "from": 3, "dur": 1, "gain_db": 0},
                                        "duration": 6}, "audio/mix.wav", 6)
        self.assertEqual(rec["resolved"]["timing_data"]["words.json"]["layer"], "music")
        mu = rec["resolved"]["music"]
        self.assertEqual((mu["file"], mu["at"], mu["from"], mu["end"]), ("videos/song/audio/take.wav", 4, 3, 5))
        self.assertIn(self.cues("song"), (None, ["Second.@00:00:04,200"]))

    def test_a_path_the_words_name_finds_where_the_mix_placed_that_file(self):
        # codex's eighth review of 6436061 (2): the words name audio/take.wav, the file there, with no audioSha256 (so
        # mix.py names no layer for them), and the mix places take.wav at 0.5 s: "Hello." (0.2-0.8 s in take.wav)
        # sounds at 0.7 s. The sha256 the record kept for that path (the file's, unchanged) stands for theirs, so
        # subtitles.ts has the cue at 0.700, the mix alone and
        # beside a later raw segment of take.wav trimmed from 1 s (none of the words in it), and youtube.ts check --full
        # asks for subtitles for that video (it once put the cue at 0.200, then none, and passed without them).
        v = self.root / "videos" / "path"
        t = np.arange(int(1.5 * SR)) / SR
        x = np.zeros(len(t))
        i0, i1 = int(0.2 * SR), int(0.8 * SR)
        x[i0:i1] = 0.3 * np.sin(2 * np.pi * 220 * t[i0:i1]) * np.sin(np.pi * np.arange(i1 - i0) / (i1 - i0))
        write(v / "audio" / "take.wav", x)
        (v / "data").mkdir(parents=True, exist_ok=True)
        (v / "data" / "words.json").write_text(json.dumps({"audio": "audio/take.wav", "lines": [
            {"text": "Hello.", "start": 0.2, "end": 0.8, "words": [{"w": "Hello.", "start": 0.2, "end": 0.8}]}]}), encoding="utf-8")
        (v / "mix.json").write_text(json.dumps({"voice": [{"file": "audio/take.wav", "at": 0.5}], "duration": 2.5}), encoding="utf-8")
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": 2.5, "audio": "audio/mix.wav"}), encoding="utf-8")
        os.chdir(self.root)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = mix.main(["build", "--video", "path"])
        self.assertEqual(code, 0, err.getvalue() + out.getvalue())
        rec = json.loads((v / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        self.assertIsNone(rec["resolved"]["timing_data"]["words.json"]["layer"])
        self.assertEqual(rec["inputs"].get("videos/path/audio/take.wav"), sha(v / "audio" / "take.wav"))
        self.assertEqual(rec["resolved"]["voice"][0]["at_samples"], SR // 2)
        self.assertIn(self.cues("path"), (None, ["Hello.@00:00:00,700"]))
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": 3.5, "audio": [
            {"file": "audio/mix.wav", "at": 0, "from": 0, "dur": 2.5}, {"file": "audio/take.wav", "at": 3, "from": 1, "dur": 0.5}]}), encoding="utf-8")
        self.assertIn(self.cues("path"), (None, ["Hello.@00:00:00,700"]))
        if shutil.which("bun"):
            (v / "languages" / "en" / "subtitles.en.srt").unlink()
            (v / "youtube").mkdir(exist_ok=True)
            for f, body in (("title.txt", "A take\n"), ("description.txt", "About a take.\n"), ("tags.txt", "take\n")):
                (v / "youtube" / f).write_text(body, encoding="utf-8")
            yt = SCRIPT.parents[2] / "youtube-package" / "scripts" / "youtube.ts"
            r = subprocess.run(["bun", str(yt), "check", "--video", "path", "--full"], cwd=self.root, capture_output=True, text=True,
                               encoding="utf-8", errors="replace", env={**os.environ, "CHROME_PATH": str(self.root / "no-chrome.exe")})
            self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
            self.assertRegex(r.stdout, r"FAIL\s+package\s+no subtitles", r.stdout + r.stderr)

    def test_the_record_keeps_the_take_the_words_name_when_it_moves(self):
        # codex's ninth review of 8f7dec2 (2): the words name audio/take.wav with no audioSha256 and the mix places it
        # at 0.5 s, where the mix has its sound (the word, 0.2-0.8 s in take.wav, at 0.7-1.3 s in mix.wav). The record
        # holds (made from these words, the mix it made), so the sha256 it kept for that path is theirs, whatever is
        # there now: the take renamed away, the cue stays at 0.700, and so with another recording in its place (both
        # once moved it to 0.200); the mix played from 0.9 s holds the word's last 0.4 s, a cue from 0.000, and
        # youtube.ts check --full asks for subtitles (it once found none and passed without them).
        v = self.root / "videos" / "moved"
        t = np.arange(int(1.5 * SR)) / SR
        x = np.zeros(len(t))
        i0, i1 = int(0.2 * SR), int(0.8 * SR)
        x[i0:i1] = 0.3 * np.sin(2 * np.pi * 220 * t[i0:i1]) * np.sin(np.pi * np.arange(i1 - i0) / (i1 - i0))
        write(v / "audio" / "take.wav", x)
        (v / "data").mkdir(parents=True, exist_ok=True)
        (v / "data" / "words.json").write_text(json.dumps({"audio": "audio/take.wav", "lines": [
            {"text": "Hello.", "start": 0.2, "end": 0.8, "words": [{"w": "Hello.", "start": 0.2, "end": 0.8}]}]}), encoding="utf-8")
        (v / "mix.json").write_text(json.dumps({"voice": [{"file": "audio/take.wav", "at": 0.5}], "duration": 2.5}), encoding="utf-8")
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": 2.5, "audio": "audio/mix.wav"}), encoding="utf-8")
        os.chdir(self.root)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = mix.main(["build", "--video", "moved"])
        self.assertEqual(code, 0, err.getvalue() + out.getvalue())
        m, sr = sf.read(str(v / "audio" / "mix.wav"), always_2d=True)
        rms = lambda a, b: float(np.sqrt(np.mean(m[int(a * sr):int(b * sr)] ** 2)))
        self.assertGreater(rms(0.8, 1.2), 100 * max(rms(0.2, 0.6), 1e-6), "the mix has the word at 0.7-1.3 s")
        rec = json.loads((v / "audio" / "mix.wav.request.json").read_text(encoding="utf-8"))
        self.assertIsNone(rec["resolved"]["timing_data"]["words.json"]["layer"])
        self.assertEqual(rec["inputs"].get("videos/moved/audio/take.wav"), sha(v / "audio" / "take.wav"))
        self.assertIn(self.cues("moved"), (None, ["Hello.@00:00:00,700"]))
        (v / "audio" / "take.wav").rename(v / "audio" / "take-old.wav")
        self.assertIn(self.cues("moved"), (None, ["Hello.@00:00:00,700"]))
        y = np.zeros(len(t))
        y[int(1.0 * SR):int(1.4 * SR)] = 0.2 * np.sin(2 * np.pi * 330 * t[int(1.0 * SR):int(1.4 * SR)])
        write(v / "audio" / "take.wav", y)
        self.assertNotEqual(sha(v / "audio" / "take.wav"), rec["inputs"]["videos/moved/audio/take.wav"])
        self.assertIn(self.cues("moved"), (None, ["Hello.@00:00:00,700"]))
        (v / "video.json").write_text(json.dumps({"fps": 30, "duration": 1.6, "audio": [
            {"file": "audio/mix.wav", "at": 0, "from": 0.9, "dur": 1.6}]}), encoding="utf-8")
        self.assertIn(self.cues("moved"), (None, ["Hello.@00:00:00,000"]))
        if shutil.which("bun"):
            (v / "languages" / "en" / "subtitles.en.srt").unlink()
            (v / "youtube").mkdir(exist_ok=True)
            for f, body in (("title.txt", "A take\n"), ("description.txt", "About a take.\n"), ("tags.txt", "take\n")):
                (v / "youtube" / f).write_text(body, encoding="utf-8")
            yt = SCRIPT.parents[2] / "youtube-package" / "scripts" / "youtube.ts"
            r = subprocess.run(["bun", str(yt), "check", "--video", "moved", "--full"], cwd=self.root, capture_output=True, text=True,
                               encoding="utf-8", errors="replace", env={**os.environ, "CHROME_PATH": str(self.root / "no-chrome.exe")})
            self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
            self.assertRegex(r.stdout, r"FAIL\s+package\s+no subtitles", r.stdout + r.stderr)

    def test_a_mix_that_never_played_the_words_file_holds_none_of_them(self):
        # A music-only mix reads data/words.json (its record hashes it, layer null); the video plays its first 2 s,
        # then the recording itself at 3 s: the words are heard there only.
        _, rec, _ = self.build("music-only", {"music": {"file": "audio/music.wav", "gain_db": 0}, "duration": 5},
                               [{"file": "audio/mix.wav", "at": 0, "from": 0, "dur": 2}, {"file": "audio/take.wav", "at": 3}], 8)
        self.assertIn("videos/music-only/data/words.json", rec["data"])
        self.assertIsNone(rec["resolved"]["timing_data"]["words.json"]["layer"])
        self.assertIn(self.cues("music-only"), (None, ["First.@00:00:03,200", "Second.@00:00:06,200"]))


if __name__ == "__main__":
    unittest.main()
