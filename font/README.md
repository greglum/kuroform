# Shelfwake Title

Shelfwake Title is an original display face for editorial headings. Flat edges steady
the broad curves. The open C and G, angled bar ends, and swept Q tail set the
capitals apart. The lowercase has a tall x-height, an open e, and a curved l to
distinguish it from i. Start at 32 px for headlines and use a reading face for
long prose.

Version 0.2 includes uppercase and lowercase letters, proportional figures,
headline punctuation, Hawaiian ʻokina and vowels with kahakō, and selected
Latin diacritics as used in names such as São Paulo or Dončić. It ships one
Regular cut. The character map records exact coverage.

The original outlines are editable SVG path data in `shelfwake-outlines.json`.
The paths were drawn for this project from new geometry with coding assistance.
The build script turns them into TrueType and WOFF2 and adds metrics, kerning,
and mark placement.

- Install `shelfwake-title.ttf` on your desktop.
- Self-host `shelfwake-title.woff2` with an `@font-face` rule for
  `Shelfwake Title`, weight 400 and normal style. Pair it with a fallback.
- Unzip `shelfwake-source.zip`, then run
  `uv run --script build-shelfwake-font.py --output ./build` to rebuild the
  font. The script pins FontTools and Brotli.

Copyright 2026 Greg Lum. The font and its source are available under the
[SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/).
The accompanying `OFL.txt` contains the full license.
