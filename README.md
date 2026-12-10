# Kuroform

Enterprise portable coastal design system for Web, React, Tailwind CSS v4, shadcn/ui, Tauri, Rust/GPUI, and SwiftUI (macOS 15+ and iOS 18+). Generated from one [tokens/source.json](tokens/source.json) manifest with automated WCAG 2.2 AA and High Contrast (AAA 7:1) verification, CSS `@layer` cascade isolation, and headless Chromium DOM checks.

See [DESIGN.md](DESIGN.md) for the portable product contract and [ARCHITECTURE.md](ARCHITECTURE.md) for the compilation model. To inspect [specimen/index.html](specimen/index.html) locally, run `python3 -m http.server 4173` in this repository and open `http://127.0.0.1:4173/specimen/`.

## What Ships

- **Single validated token source (`tokens/`):** [tokens/source.json](tokens/source.json) validated against [tokens/schema.json](tokens/schema.json) compiles 37 color roles plus spacing, radii, typography, motion, elevation, density, breakpoints, and z-index into:
  - Complete **W3C DTCG 2025.10** outputs (`tokens/dist/core.tokens.json`, eight surface/mode files, [kuroform.resolver.json](tokens/dist/kuroform.resolver.json), and [manifest.json](tokens/dist/manifest.json) with WCAG + APCA Lc metrics).
  - **Web Core (`web/`):** Layered CSS (`web/kuroform.css` using `@layer` and `light-dark()`), Tailwind CSS v4 `@theme inline` (`web/tailwind.css`), shadcn/ui variable bridge (`web/shadcn.css`), opt-in CSS primitives (`web/components.css`), SCSS variables (`web/tokens.scss`), typed ESM/TS runtime with FOUC init script (`web/index.mjs` + `web/index.d.mts`), `@greglum/design-lint` source and rendered audit presets (`web/design-lint.preset.mjs`), and deprecated Shelfwake v0.1 CSS/JS compatibility shims (`web/compat/shelfwake.css`).
  - **Enterprise UI (`Sources/Kuroform/` & `Sources/Shelfwake/`):** 74 Xcode Asset Catalog colorsets (`Kuroform.xcassets`), Swift 6 dynamic palettes (`KuroformPalette`), generated scales/density (`KuroformMetrics`), SwiftUI modifiers (`.kuroformCard()`, `KuroformButtonStyle`, `KuroformBadge`), and the deprecated `Shelfwake` compatibility library target.
  - **Rust (`crates/kuroform-tokens/`):** Zero-dependency `#![no_std]` and `#![forbid(unsafe_code)]` crate providing O(1) `const fn` palette lookups (`hex: u32`, `rgb: [u8; 3]`, `srgb: [f32; 3]`) for GPUI, Tauri, and CLI tools.
- **Bundled display typeface (`font/`):** `Shelfwake Title` v0.200 (SIL OFL 1.1) with WOFF2, TTF, editable outlines, reproducible build script, and OpenType table verifier (`scripts/verify-font.py`).

## Quick Start: Web, React, Tailwind v4, and shadcn/ui

See [docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md) for the complete porting guide.

```ts
import '@greglum/kuroform/css'
import '@greglum/kuroform/components.css' // optional layered primitives
import '@greglum/kuroform/font.css'       // optional Shelfwake Title display font
import { applyKuroformTheme } from '@greglum/kuroform'

applyKuroformTheme(document.documentElement, {
  surface: 'slate',      // 'oceanic' (default) | 'slate'
  theme: 'system',       // 'light' | 'dark' | 'system'
  contrast: 'system',    // 'normal' | 'more' | 'system'
  density: 'comfortable' // 'comfortable' | 'compact'
})
```

Tailwind CSS v4 + shadcn/ui apps (declare `@layer` order before `@import "tailwindcss";` so utilities always override component rules cleanly):

```css
@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;
@import "tailwindcss";
@import "@greglum/kuroform/css";
@import "@greglum/kuroform/tailwind.css";
@import "@greglum/kuroform/shadcn.css";
```

## Quick Start: SwiftUI (macOS 15+ and iOS 18+)

See [docs/porting/swiftui.md](docs/porting/swiftui.md) for SwiftPM, XcodeGen, and liquid-glass rules. Existing `Shelfwake` v0.1 consumers can import `Kuroform` directly or keep `Shelfwake` temporarily via its deprecated shim.

```swift
import SwiftUI
import Kuroform

struct CapacityCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: KuroformSpacing.xs) {
            Text("Weekly capacity")
                .font(.headline)
                .kuroformDisplayText()
            Text("32h scheduled")
                .kuroformMonospacedDigits()
                .foregroundStyle(Color.kuroformSlate.mutedForeground)
        }
        .kuroformCard()
        .kuroformTint()
        .kuroformSurface(.slate)
    }
}
```

## Quick Start: Rust / GPUI / Tauri

See [docs/porting/rust-gpui-tauri.md](docs/porting/rust-gpui-tauri.md) for GPUI and Tauri integration.

```rust
use kuroform_tokens::{palette, Appearance, Surface};

let theme = palette(Surface::Slate, Appearance::Dark);
let bg_hex: u32 = theme.background.hex;
let primary_srgb: [f32; 3] = theme.primary.srgb;
```

## Migrating from Shelfwake v0.1

1. Update package dependency `@greglum/shelfwake` -> `@greglum/kuroform` (or import `@greglum/kuroform/compat/shelfwake.css` for `--sw-*` variables alongside `@greglum/kuroform/components.css` for `.sw-*` selectors).
2. Update Swift product imports `Shelfwake` -> `Kuroform` (the `Shelfwake` library target remains available with deprecation renames to guide migration).
3. Replace `[data-shelfwake-theme]` with `[data-theme]` (both remain supported in `kuroform.css`).

## Verification and Documentation

Run the full multi-stack quality gate:

```sh
./scripts/verify.sh --strict
```

- [DESIGN.md](DESIGN.md): Visual contract and verified color table.
- [ARCHITECTURE.md](ARCHITECTURE.md): Codegen pipeline and CSS cascade architecture.
- [AGENTS.md](AGENTS.md): Repository rules for coding agents.
- [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md): Contribution workflow and security policy.
- [CHANGELOG.md](CHANGELOG.md): Release history.

## License

- Code, tokens, stylesheets, and documentation: [MIT](LICENSE) (Copyright 2026 Greg Lum).
- `Shelfwake Title` typeface (`font/`): [SIL Open Font License 1.1](font/OFL.txt).
