# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0", "fonttools==4.69.1"]
# ///
"""Offline thumbnail regressions. Run with uv run evals/tests/test_yellow_pixel.py."""
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

SKILL = Path(__file__).resolve().parents[2] / "skills/youtube-package"
EXAMPLE = SKILL / "assets/yellow-pixel/example.png"


class YellowPixel(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.source = self.root / "thumbnail-4.pixel.txt"
        self.png = self.root / "thumbnail-4.png"

    def draw(self, text, error=None):
        self.source.write_text(text, encoding="utf-8")
        result = subprocess.run([sys.executable, SKILL / "scripts/yellow_pixel.py", self.source],
                                cwd=self.root, capture_output=True, encoding="utf-8")
        self.assertEqual(result.returncode, 2 if error else 0, result.stderr)
        if error:
            self.assertIn(error, result.stderr)

    def test_example(self):
        with Image.open(EXAMPLE) as expected:
            self.assertEqual(expected.size, (1280, 720))
            self.assertEqual(expected.mode, "RGB")
            self.assertEqual({rgb for _, rgb in expected.getcolors()}, {(0, 0, 0), (255, 222, 64)})
            for text in (EXAMPLE.with_suffix(".pixel.txt").read_text(encoding="utf-8"), "Voce\u0302 viu?\n\n"):
                self.draw(text)
                with Image.open(self.png) as image:
                    self.assertEqual(image.tobytes(), expected.tobytes())

    def test_lines_and_replacement(self):
        first = self.root / "thumbnail-1.png"
        first.write_bytes(b"keep")
        self.png.hardlink_to(first)
        self.draw("um\nmundo!")
        self.assertEqual(first.read_bytes(), b"keep")
        with Image.open(self.png) as image:
            left, top, right, bottom = image.getbbox()
            self.assertEqual((left + right, top + bottom), image.size)
            # A four-cell gap at 12x between two independently centered lines.
            rows = image.getprojection()[1][top:bottom]
            self.assertEqual(rows.count(0), 48)
        self.assertEqual(set(self.root.iterdir()), {first, self.png, self.source})

    def test_duration_badge(self):
        for text, scale in [("ABC\nDEF\n1234567890", 10), ("1234567890\nDEF\nABC", 12)]:
            self.draw(text)
            with Image.open(self.png) as image:
                self.assertIsNone(image.crop((1024, 554, 1280, 720)).getbbox())
                left, _, right, _ = image.getbbox()
                self.assertEqual(right - left, 78 * scale)

    def test_bad_input_leaves_previous_png(self):
        self.png.write_bytes(b"previous")
        for text, error in [("", "visible"), ("a\n \nb", "visible"), ("🙂", "U+1F642"),
                            ("שלום", "unsupported"), ("w" * 160, "fit")]:
            self.draw(text, error)
            self.assertEqual(self.png.read_bytes(), b"previous")
        self.source.unlink()
        self.source.hardlink_to(self.png)
        self.draw("same", "same file")
        self.assertEqual(self.png.read_bytes(), b"same")


if __name__ == "__main__":
    unittest.main()
