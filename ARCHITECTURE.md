# Kuroform Architecture

Kuroform follows a strict single-source compilation architecture: [tokens/source.json](tokens/source.json) is the sole mutable definition of color palettes, spatial scales, radii, typography, motion, density, breakpoints, z-index, and elevation.

## Compilation Pipeline

```
tokens/source.json + tokens/schema.json
        |
        v  scripts/lib/validate.mjs (WCAG 2.2 AA/AAA + structural validation)
        |
        +--> scripts/emit-dtcg.mjs       --> tokens/dist/{core,*.tokens,kuroform.resolver,manifest}.json
        +--> scripts/emit-web.mjs        --> web/{kuroform,tailwind,shadcn}.css, web/compat/shelfwake.css, web/tokens.{scss,mjs,d.mts}
             (uses emit-web-types.mjs)
        +--> scripts/emit-swift.mjs      --> Sources/Kuroform/Generated/* + Kuroform.xcassets (74 colorsets)
        +--> scripts/emit-rust.mjs       --> crates/kuroform-tokens/src/generated_{palettes,scales}.rs
        +--> scripts/emit-docs.mjs       --> DESIGN.md color-role table
```

Running `node scripts/build.mjs --check` fails immediately on any byte-level drift between `tokens/source.json` and any of the 99 generated artifacts. Running `./scripts/verify.sh --strict` exercises schema validation, Node unit/hygiene tests, OpenType binary verification, `npm pack` strict TypeScript consumer checks, headless Chromium CDP probes, Swift tests + SwiftLint, Rust tests + strict Clippy, and `gitleaks`.

## Web CSS Layering and Nesting Model

- **Explicit CSS layers (`@layer`):** [web/kuroform.css](web/kuroform.css) and [web/components.css](web/components.css) declare `@layer kuroform.tokens, kuroform.base, kuroform.components`. Consumers using Tailwind CSS v4 pre-declare `@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;` before `@import "tailwindcss";` so utility classes override component rules without `!important`.
- **Native `light-dark()` + space toggles:** One unified rule sets all color roles using CSS `light-dark(light, dark)` combined with `--_k`/`--_o` (surface) and `--_h`/`--_s` (contrast) space toggles, plus `[data-contrast="system"]` and `[data-theme="system"]` subtree resets. This keeps `web/kuroform.css` at 10.7 KiB (`11,004` bytes uncompressed, `2,961` bytes gzipped) while preserving arbitrary nested `[data-surface]`, `[data-theme]`, and `[data-contrast]` overrides.
- **Flat workbench surfaces:** `[data-surface="slate"]` suppresses card elevation shadows (`box-shadow: none`) on both standard and elevated cards while stepping elevated card borders from `--border` to `--border-strong`. Card shadows are likewise omitted in Oceanic Dark so Web and SwiftUI share identical surface geometry.

## Multi-Stack Guarantees

- **SwiftUI (`Sources/Kuroform/`):** `KuroformPalette` resolves named Asset Catalog colorsets (`kf_*` and `kf_slate_*`) with an `NSAppearance` / `UITraitCollection` fallback and explicit `color(_:colorScheme:contrast:)` lookup. `.kuroformCard()` and `KuroformCardStyle` enforce flat `.slate` cards (`12pt` radius, `borderStrong` when elevated or high contrast), `20pt` `.oceanic` cards with light-mode-only subtle shadows, `1pt` continuous borders, and density-aware padding.
- **Rust (`crates/kuroform-tokens/`):** Compiles `#![no_std]` with `#![forbid(unsafe_code)]` (Rust 2024 edition, MSRV `1.85`), exporting zero-allocation `ColorToken` structs (`hex: u32` ready for `gpui::rgb(...)`, `rgb: [u8; 3]`, `srgb: [f32; 3]`, `hex_str: &'static str`), scale modules (`space`, `border`, `radius`, `motion`, `DensityMetrics`), `const fn palette(Surface, Appearance)` lookups, and pure-Rust WCAG luminance tests.
- **Shelfwake v0.1 compatibility:** `Sources/Shelfwake/ShelfwakeCompat.swift`, `web/compat/shelfwake.css`, and deprecated aliases in `web/index.mjs` bridge existing v0.1 consumers onto Kuroform v0.2 with compile-time deprecation guidance.
