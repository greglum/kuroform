# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.69.1", "Brotli==1.2.0"]
# ///
"""Build the Shelfwake Title type specimen from original vector outlines."""

import argparse
import json
import unicodedata
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from fontTools.agl import UV2AGL
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph

SCRIPT = Path(__file__).resolve()
FAMILY = "Shelfwake Title"
PREFIX = "shelfwake"
OUTLINES = f"{PREFIX}-outlines.json"
SOURCE_ARCHIVE = f"{PREFIX}-source.zip"
TYPE_DIR = SCRIPT.parent
COPYRIGHT = "Copyright 2026 Greg Lum"
VERSION = "0.200"
STEM = f"{PREFIX}-title"
PS_NAME = f"{FAMILY.replace(' ', '')}-Regular"
# Fixed date in the OpenType epoch. A build never reads the wall clock.
FONT_TIMESTAMP = 3878755200
# The paths describe each combining mark relative to its attachment point.
# The last column bounds which precomposed forms we actually ship.
MARKS = (
    ("\u0300", "gravecomb", "M-86 130 H7 L72 0 H-6 Z", "AEIOUaeiou"),
    ("\u0301", "acutecomb", "M-72 0 L-7 130 H86 L6 0 Z", "ACEILNORSUYZaceilnorsuyz"),
    ("\u0302", "circumflexcomb", "M-111 0 L-32 113 H32 L111 0 H33 L0 45 L-33 0 Z", "AEIOUWYaeiouway"),
    (
        "\u0303",
        "tildecomb",
        "M-122 16 C-112 65 -86 91 -49 91 C-7 91 16 47 52 47 C68 47 78 58 85 79 L124 63 C114 16 89 -8 52 -8 C9 -8 -17 36 -49 36 C-65 36 -76 25 -84 1 Z",
        "AINOUainou",
    ),
    ("\u0304", "macroncomb", "M-96 0 V47 H96 L86 0 Z", "AEIOUaeiou"),
    (
        "\u0306",
        "brevecomb",
        "M-106 102 H-54 C-48 65 -29 45 0 45 C29 45 48 65 54 102 H106 C97 39 58 -4 0 -4 C-58 -4 -97 39 -106 102 Z",
        "AGUagu",
    ),
    ("\u0307", "dotaccentcomb", "M0 0 C-24 0 -42 17 -42 41 C-42 65 -24 82 0 82 C24 82 42 65 42 41 C42 17 24 0 0 0 Z", "CZcz"),
    (
        "\u0308",
        "dieresiscomb",
        "M-65 0 C-88 0 -106 17 -106 41 C-106 65 -88 82 -65 82 C-43 82 -25 65 -25 41 C-25 17 -43 0 -65 0 Z M65 0 C43 0 25 17 25 41 C25 65 43 82 65 82 C88 82 106 65 106 41 C106 17 88 0 65 0 Z",
        "AEIOUWXYaeiouwxy",
    ),
    (
        "\u030a",
        "ringcomb",
        "M0 -3 C-56 -3 -94 35 -94 85 C-94 136 -56 173 0 173 C56 173 94 136 94 85 C94 35 56 -3 0 -3 Z M0 32 C32 32 55 53 55 85 C55 117 32 138 0 138 C-32 138 -55 117 -55 85 C-55 53 -32 32 0 32 Z",
        "AUau",
    ),
    ("\u030c", "caroncomb", "M-111 107 H-35 L0 61 L35 107 H111 L32 0 H-32 Z", "CENRSZcenrsz"),
    ("\u0326", "commaaccentcomb", "M-44 -55 V35 H44 V-48 L8 -123 H-37 L-12 -55 Z", "STst"),
    (
        "\u0327",
        "cedillacomb",
        "M-14 25 H32 L7 -29 C48 -30 71 -50 71 -81 C71 -122 35 -147 -18 -147 H-72 L-61 -108 H-22 C5 -108 18 -98 18 -86 C18 -71 4 -65 -28 -65 H-55 Z",
        "CKLRSTcklrst",
    ),
)
DOTLESS = {"i": "ı", "j": "ȷ"}
TOP_X = {"A": 329, "E": 292, "I": 140, "O": 394, "U": 352, "a": 294, "e": 286, "i": 111, "j": 128, "n": 306}
KERNING = """
    pos @A V -43;
    pos @A W -33;
    pos @A Y -40;
    pos @A T -42;
    pos @A period -14;
    pos @A quotedblright -36;
    pos F @A -34;
    pos F period -48;
    pos K @O -18;
    pos L T -47;
    pos L V -37;
    pos L W -30;
    pos L Y -47;
    pos L quotedblright -30;
    pos @O T -16;
    pos @O V -12;
    pos @O Y -14;
    pos P @A -33;
    pos P period -49;
    pos R V -15;
    pos T @A -45;
    pos T @O -22;
    pos T period -48;
    pos V @A -43;
    pos V @O -12;
    pos V period -45;
    pos W @A -33;
    pos W @O -9;
    pos W period -35;
    pos Y @A -43;
    pos Y @O -21;
    pos Y period -42;
    pos quoteleft @A -26;
    pos quotedblleft @A -27;
    pos @A @v -18;
    pos @A @w -15;
    pos @A @y -18;
    pos F @a -37;
    pos F @e -23;
    pos F @o -28;
    pos F @r -16;
    pos F @u -19;
    pos L @y -40;
    pos P @a -21;
    pos P @o -23;
    pos T @a -61;
    pos T @c -56;
    pos T @e -56;
    pos T @o -60;
    pos T @r -29;
    pos T @u -29;
    pos T @w -34;
    pos T @y -34;
    pos V @a -42;
    pos V @e -38;
    pos V @o -42;
    pos V @u -22;
    pos W @a -30;
    pos W @e -24;
    pos W @o -33;
    pos Y @a -55;
    pos Y @e -52;
    pos Y @o -56;
    pos Y @u -35;
    pos @f period -32;
    pos @f quoteright 31;
    pos @r period -31;
    pos @v period -34;
    pos @w period -22;
    pos @y period -32;
"""


def outline(path: str) -> Glyph:
    pen = TTGlyphPen(None)
    parse_path(path, Cu2QuPen(pen, max_err=0.8))
    return pen.glyph()


def glyph_name(char: str) -> str:
    return UV2AGL.get(ord(char), f"uni{ord(char):04X}")


def mark_on_top(mark: str) -> bool:
    return unicodedata.combining(mark) == 230


def composites() -> dict[str, tuple[str, str, str]]:
    accents = {}
    for mark, name, _, bases in MARKS:
        for base in bases:
            char = unicodedata.normalize("NFC", base + mark)
            if len(char) == 1:
                accents[char] = base, name, mark
    return accents


def mark_anchor(base: str, width: int, on_top: bool) -> tuple[int, int]:
    if not on_top:
        return TOP_X.get(base, width // 2), 0
    if base.isupper():
        y = 755
    elif base in "bdfhklt":
        y = 729
    else:
        y = 549
    return TOP_X.get(base, width // 2), y


def font_features(definitions: dict[str, tuple[int, str]], accents: dict[str, tuple[str, str, str]]) -> str:
    mark_classes = "\n".join(
        f"markClass {name} <anchor 0 0> @{'Above' if mark_on_top(mark) else 'Below'}Marks;" for mark, name, _, _ in MARKS
    )
    bases = []
    for char, (width, _) in definitions.items():
        if not char.isalpha():
            continue
        above_x, above_y = mark_anchor(char, width, True)
        below_x, below_y = mark_anchor(char, width, False)
        bases.append(
            f"pos base {glyph_name(char)} <anchor {above_x} {above_y}> mark @AboveMarks"
            f" <anchor {below_x} {below_y}> mark @BelowMarks;"
        )
    kerning_classes = []
    for char in "AOaceforuvwy":
        members = [glyph_name(char), *(glyph_name(accent) for accent, (base, *_rest) in accents.items() if base == char)]
        kerning_classes.append(f"@{char} = [{' '.join(members)}];")
    return f"""
        languagesystem DFLT dflt;
        languagesystem latn dflt;
        {mark_classes}
        feature ccmp {{
            sub i' @AboveMarks by {glyph_name("ı")};
            sub j' @AboveMarks by {glyph_name("ȷ")};
        }} ccmp;
        feature mark {{ {" ".join(bases)} }} mark;
        {" ".join(kerning_classes)}
        feature kern {{ {KERNING} }} kern;
    """


def build() -> TTFont:
    definitions = json.loads((TYPE_DIR / OUTLINES).read_text(encoding="utf-8"))
    accents = composites()
    cmap = {
        0x20: "space",
        0xA0: "nbspace",
        **{ord(char): glyph_name(char) for char in (*definitions, *accents)},
        **{ord(char): name for char, name, _, _ in MARKS},
    }
    glyphs = {
        ".notdef": outline("M52 -40 V700 H528 V-40 Z M128 36 H452 V624 H128 Z"),
        "space": outline(""),
        "nbspace": outline(""),
        **{name: outline(path) for _, name, path, _ in MARKS},
    }
    widths = {".notdef": 580, "space": 275, "nbspace": 275, **{name: 0 for _, name, _, _ in MARKS}}
    for char, (width, path) in definitions.items():
        name = cmap[ord(char)]
        glyphs[name] = outline(path)
        widths[name] = width

    for char, (base, mark_name, mark) in accents.items():
        name = cmap[ord(char)]
        base_name = cmap[ord(base)]
        on_top = mark_on_top(mark)
        outline_base = cmap[ord(DOTLESS.get(base, base))] if on_top else base_name
        anchor_x, anchor_y = mark_anchor(base, widths[base_name], on_top)
        pen = TTGlyphPen(glyphs)
        pen.addComponent(outline_base, (1, 0, 0, 1, 0, 0))
        pen.addComponent(mark_name, (1, 0, 0, 1, anchor_x, anchor_y))
        glyphs[name] = pen.glyph()
        widths[name] = widths[base_name]

    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({name: (widths[name], getattr(glyph, "xMin", 0)) for name, glyph in glyphs.items()})
    builder.setupHorizontalHeader(ascent=940, descent=-215)
    builder.setupNameTable(
        {
            "copyright": COPYRIGHT,
            "familyName": FAMILY,
            "styleName": "Regular",
            "uniqueFontIdentifier": f"{VERSION};GLUM;{PS_NAME}",
            "fullName": f"{FAMILY} Regular",
            "psName": PS_NAME,
            "version": f"Version {VERSION}",
            "licenseDescription": (TYPE_DIR / "OFL.txt").read_text(encoding="utf-8"),
            "licenseInfoURL": "https://openfontlicense.org/open-font-license-official-text/",
        },
    )
    builder.setupOS2(
        version=4,
        achVendID="GLUM",
        fsSelection=0xC0,
        sTypoAscender=940,
        sTypoDescender=-215,
        usWinAscent=940,
        usWinDescent=215,
        sCapHeight=700,
        sxHeight=496,
        usWeightClass=400,
        usWidthClass=5,
    )
    builder.setupPost()
    builder.setupHead(created=FONT_TIMESTAMP, modified=FONT_TIMESTAMP, fontRevision=float(VERSION))
    builder.font.recalcTimestamp = False

    addOpenTypeFeaturesFromString(builder.font, font_features(definitions, accents))
    return builder.font


def export(output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    font = build()
    for suffix, flavor in (("ttf", None), ("woff2", "woff2")):
        font.flavor = flavor
        font.save(output / f"{STEM}.{suffix}")
    with ZipFile(output / SOURCE_ARCHIVE, "w") as bundle:
        for path in (SCRIPT, *(TYPE_DIR / name for name in (OUTLINES, "OFL.txt", "README.md"))):
            # Keep the source download reproducible, including zip metadata.
            entry = ZipInfo(path.name, date_time=(2026, 11, 29, 0, 0, 0))
            entry.external_attr = 0o644 << 16
            bundle.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    print(f"Wrote {STEM}.ttf, {STEM}.woff2 and {SOURCE_ARCHIVE} to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=TYPE_DIR)
    export(parser.parse_args().output)
