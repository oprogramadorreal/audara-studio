# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0", "fonttools==4.69.1"]
# ///
"""Draw a yellow pixel thumbnail from thumbnail-N.pixel.txt beside it. Each line stays a line."""
import argparse
from io import BytesIO
import lzma
from pathlib import Path
import sys
from tempfile import NamedTemporaryFile
import unicodedata

from fontTools.ttLib import TTFont
from PIL import Image, ImageChops, ImageDraw, ImageFont

FONT = Path(__file__).resolve().parents[1] / "assets/yellow-pixel/unifont-18.0.01.otf.xz"
YELLOW = (255, 222, 64)
GAP = 4  # between lines, in the font's own pixels


def raster(line: str, font: ImageFont.FreeTypeFont) -> Image.Image:
    left, top, right, bottom = font.getbbox(line)
    mask = Image.new("1", (right - left + 4, bottom - top + 4))
    draw = ImageDraw.Draw(mask)
    draw.fontmode = "1"
    draw.text((2 - left, 2 - top), line, font=font, fill=255)
    # Text-mode bold grows each pixel one place to its right, leaving single-pixel gaps open.
    grow = ImageChops.offset(mask, 1, 0)
    gap = ImageChops.offset(mask, -1, 0)
    bold = ImageChops.logical_or(mask, ImageChops.logical_and(grow, ImageChops.invert(gap)))
    box = bold.getbbox()
    if not box:
        raise ValueError("each line needs visible text")
    return bold.crop(box)


def render(text: str) -> tuple[Image.Image, int]:
    lines = unicodedata.normalize("NFC", text.rstrip("\r\n")).splitlines()
    if not lines or any(not line.strip() for line in lines):
        raise ValueError("each line needs visible text")
    data = lzma.decompress(FONT.read_bytes())
    with TTFont(BytesIO(data)) as face:
        cmap = face.getBestCmap()
        for char in "".join(lines):
            if (ord(char) not in cmap or unicodedata.category(char)[0] in "CM"
                    or unicodedata.bidirectional(char) in ("R", "AL", "AN")):
                raise ValueError(f"unsupported character U+{ord(char):04X} in this fixed-cell style")
    font = ImageFont.truetype(BytesIO(data), 16, layout_engine=ImageFont.Layout.BASIC)
    rows = [raster(line, font) for line in lines]
    height = sum(row.height for row in rows) + GAP * (len(rows) - 1)
    max_scale = min(12, 1120 // max(row.width for row in rows), 520 // height)
    for scale in range(max_scale, 0, -1):
        image = Image.new("RGB", (1280, 720), "black")
        y = (image.height - height * scale) // 2
        for row in rows:
            mask = row.resize((row.width * scale, row.height * scale), Image.Resampling.NEAREST)
            x = (image.width - mask.width) // 2
            image.paste(YELLOW, (x, y, x + mask.width, y + mask.height), mask)
            y += mask.height + GAP * scale
        # The duration badge (art.md, youtube.ts). Test the ink so a short last line keeps its size.
        if not image.crop((1024, 554, 1280, 720)).getbbox():
            return image, scale
    raise ValueError("text will not fit the available space at 1280x720, try different line breaks")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="UTF-8 text, e.g. youtube/thumbnail-1.pixel.txt")
    source = parser.parse_args().source
    if not source.name.endswith(".pixel.txt"):
        parser.error("expected a .pixel.txt file")
    output = source.with_name(source.name.removesuffix(".pixel.txt") + ".png")
    try:
        if output.exists() and output.samefile(source):
            parser.error("the PNG and its source are the same file")
        image, scale = render(source.read_text(encoding="utf-8-sig"))
        # Replace the directory entry, so another name for an old thumbnail keeps its bytes.
        temp = NamedTemporaryFile(dir=output.parent, delete=False)
        path = Path(temp.name)
        try:
            with temp:
                image.save(temp, format="PNG")
            path.replace(output)
        finally:
            path.unlink(missing_ok=True)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(f"{output} (1280x720, {scale}x, a 16 px cell reads at {16 * scale * 168 / 1280:.1f} px at 168 wide)")


if __name__ == "__main__":
    main()
