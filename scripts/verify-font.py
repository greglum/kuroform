#!/usr/bin/env python3
"""Pure-stdlib OpenType TTF & WOFF2 verifier and character-map generator for Shelfwake Title."""

import argparse
import hashlib
import json
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "font"
TTF_PATH = FONT_DIR / "shelfwake-title.ttf"
WOFF2_PATH = FONT_DIR / "shelfwake-title.woff2"
OUTLINES_PATH = FONT_DIR / "shelfwake-outlines.json"
CHARMAP_PATH = FONT_DIR / "character-map.json"
SOURCE_ZIP_PATH = FONT_DIR / "shelfwake-source.zip"

REQUIRED_CODEPOINTS = [
    *range(0x0041, 0x005B),           # A-Z
    *range(0x0061, 0x007B),           # a-z
    *range(0x0030, 0x003A),           # 0-9
    0x02BB,                           # Hawaiian okina
    0x0100, 0x0101, 0x0112, 0x0113,   # A/a/E/e macron
    0x012A, 0x012B, 0x014C, 0x014D,   # I/i/O/o macron
    0x016A, 0x016B,                   # U/u macron
    0x2014,                           # em dash retained in font glyph map
]


def read_sfnt_tables(data: bytes) -> dict[str, bytes]:
    sfnt_ver, num_tables = struct.unpack_from(">IH", data, 0)
    if sfnt_ver not in (0x00010000, 0x4F54544F):
        raise ValueError(f"Unsupported SFNT version: 0x{sfnt_ver:08x}")
    tables: dict[str, bytes] = {}
    for index in range(num_tables):
        offset = 12 + index * 16
        tag_bytes, _checksum, tbl_offset, length = struct.unpack_from(">4sIII", data, offset)
        tag = tag_bytes.decode("ascii")
        tables[tag] = data[tbl_offset : tbl_offset + length]
    return tables


def parse_cmap(cmap_data: bytes) -> list[int]:
    _ver, num_subtables = struct.unpack_from(">HH", cmap_data, 0)
    selected_offset = None
    selected_format = None
    for index in range(num_subtables):
        plat, enc, sub_offset = struct.unpack_from(">HHI", cmap_data, 4 + index * 8)
        fmt = struct.unpack_from(">H", cmap_data, sub_offset)[0]
        if (plat, enc) in ((3, 10), (0, 4)) and fmt == 12:
            selected_offset, selected_format = sub_offset, 12
            break
        if (plat, enc) in ((3, 1), (0, 3)) and fmt == 4 and selected_offset is None:
            selected_offset, selected_format = sub_offset, 4

    if selected_offset is None:
        raise ValueError("No supported Unicode cmap subtable (format 4 or 12) found")

    codepoints: set[int] = set()
    if selected_format == 12:
        num_groups = struct.unpack_from(">I", cmap_data, selected_offset + 12)[0]
        pos = selected_offset + 16
        for _ in range(num_groups):
            start_cp, end_cp, _glyph = struct.unpack_from(">III", cmap_data, pos)
            codepoints.update(range(start_cp, end_cp + 1))
            pos += 12
    else:
        seg_count = struct.unpack_from(">H", cmap_data, selected_offset + 6)[0] // 2
        end_codes = struct.unpack_from(f">{seg_count}H", cmap_data, selected_offset + 14)
        start_codes = struct.unpack_from(f">{seg_count}H", cmap_data, selected_offset + 16 + seg_count * 2)
        for start_cp, end_cp in zip(start_codes, end_codes):
            if start_cp == 0xFFFF and end_cp == 0xFFFF:
                continue
            codepoints.update(range(start_cp, end_cp + 1))
    return sorted(codepoints)


def parse_name(name_data: bytes) -> dict[int, str]:
    _fmt, count, str_offset = struct.unpack_from(">HHH", name_data, 0)
    names: dict[int, str] = {}
    for index in range(count):
        plat, _enc, _lang, name_id, length, offset = struct.unpack_from(">HHHHHH", name_data, 6 + index * 12)
        raw = name_data[str_offset + offset : str_offset + offset + length]
        if plat == 3 or plat == 0:
            decoded = raw.decode("utf-16-be", errors="replace")
        else:
            decoded = raw.decode("latin-1", errors="replace")
        names.setdefault(name_id, decoded)
    return names


def verify_woff2_header(woff2_bytes: bytes) -> None:
    if len(woff2_bytes) < 48:
        raise ValueError("shelfwake-title.woff2 truncated before 48-byte WOFF2 header")
    sig, flavor, length, num_tables, _reserved, total_sfnt = struct.unpack_from(">4sIIHHI", woff2_bytes, 0)
    if sig != b"wOF2":
        raise ValueError("shelfwake-title.woff2 missing WOFF2 magic header")
    if flavor not in (0x00010000, 0x4F54544F):
        raise ValueError(f"Unsupported WOFF2 SFNT flavor: 0x{flavor:08x}")
    if length != len(woff2_bytes):
        raise ValueError(f"WOFF2 header length {length} != actual {len(woff2_bytes)}")
    if num_tables < 8 or total_sfnt < 1024:
        raise ValueError("WOFF2 table directory or totalSfntSize implausible")


def verify_source_archive() -> None:
    if not SOURCE_ZIP_PATH.exists():
        raise ValueError(f"Missing {SOURCE_ZIP_PATH}")
    expected = ("build-shelfwake-font.py", "shelfwake-outlines.json", "OFL.txt", "README.md")
    with ZipFile(SOURCE_ZIP_PATH, "r") as archive:
        if sorted(archive.namelist()) != sorted(expected):
            raise ValueError(f"Unexpected entries in {SOURCE_ZIP_PATH.name}: {archive.namelist()}")
        for name in expected:
            disk_bytes = (FONT_DIR / name).read_bytes()
            if archive.read(name) != disk_bytes:
                raise ValueError(f"{SOURCE_ZIP_PATH.name}:{name} drifted from font/{name}")


def build_font_report() -> dict:
    ttf_bytes = TTF_PATH.read_bytes()
    woff2_bytes = WOFF2_PATH.read_bytes()
    verify_woff2_header(woff2_bytes)
    verify_source_archive()

    tables = read_sfnt_tables(ttf_bytes)
    for required_tag in ("head", "name", "cmap", "OS/2", "maxp", "hhea", "hmtx", "glyf"):
        if required_tag not in tables:
            raise ValueError(f"Missing OpenType table: {required_tag}")

    units_per_em = struct.unpack_from(">H", tables["head"], 18)[0]
    num_glyphs = struct.unpack_from(">H", tables["maxp"], 4)[0]
    codepoints = parse_cmap(tables["cmap"])
    cp_set = set(codepoints)
    for req in REQUIRED_CODEPOINTS:
        if req not in cp_set:
            raise ValueError(f"Missing required codepoint U+{req:04X}")

    names = parse_name(tables["name"])
    family = names.get(1, "")
    if family != "Shelfwake Title":
        raise ValueError(f"Unexpected font family name: {family!r}")
    if "SIL OPEN FONT LICENSE Version 1.1" not in names.get(13, ""):
        raise ValueError("Embedded OpenType name ID 13 missing SIL OFL 1.1")
    license_label = "SIL Open Font License 1.1"

    outlines = json.loads(OUTLINES_PATH.read_text(encoding="utf-8"))

    return {
        "family": family,
        "subfamily": names.get(2, "Regular"),
        "version": names.get(5, ""),
        "license": license_label,
        "unitsPerEm": units_per_em,
        "glyphCount": num_glyphs,
        "baseOutlineCount": len(outlines),
        "codepointCount": len(codepoints),
        "ttfSha256": hashlib.sha256(ttf_bytes).hexdigest(),
        "woff2Sha256": hashlib.sha256(woff2_bytes).hexdigest(),
        "woff2SizeBytes": len(woff2_bytes),
        "ttfSizeBytes": len(ttf_bytes),
        "codepoints": [f"U+{cp:04X}" for cp in codepoints],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--write", action="store_true", help="Write font/character-map.json")
    group.add_argument("--check", action="store_true", help="Verify binary tables and character-map.json")
    args = parser.parse_args()

    report = build_font_report()
    serialized = json.dumps(report, indent=2) + "\n"

    if args.write:
        CHARMAP_PATH.write_text(serialized, encoding="utf-8")
        print(f"Wrote {CHARMAP_PATH} ({report['codepointCount']} codepoints, {report['glyphCount']} glyphs)")
        return 0

    if not CHARMAP_PATH.exists():
        print(f"MISSING: {CHARMAP_PATH}. Run python3 scripts/verify-font.py --write", file=sys.stderr)
        return 1

    existing = CHARMAP_PATH.read_text(encoding="utf-8")
    if existing != serialized:
        print("DRIFT: font/character-map.json differs from inspected binary font tables", file=sys.stderr)
        return 1

    print(
        f"PASS: Shelfwake Title ({report['version']}, {report['codepointCount']} codepoints, "
        f"{report['glyphCount']} glyphs, TTF + WOFF2 verified)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
