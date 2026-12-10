<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-hero-light.png" />
  <img alt="Kuroform Design System hero showing Oceanic Editorial and Slate Compact Workbench cards" src="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-hero-light.png" width="100%" />
</picture>

# Kuroform

**One validated design source compiled to Web CSS, Tailwind v4, shadcn/ui, SwiftUI, and `#![no_std]` Rust.**

[![CI](https://github.com/greglum/kuroform/actions/workflows/ci.yml/badge.svg)](https://github.com/greglum/kuroform/actions/workflows/ci.yml)
![Version v0.2.0](https://img.shields.io/badge/release-v0.2.0-176359?style=flat)
![Zero Runtime Deps](https://img.shields.io/badge/runtime_deps-0-1c5a90?style=flat)
![Core CSS 9.8 KiB](https://img.shields.io/badge/core_CSS-9.8_KiB_(2.7_gzip)-112923?style=flat)
![WCAG 2.2 AA & AAA](https://img.shields.io/badge/WCAG_2.2-AA_%26_AAA-1c6642?style=flat)
![License MIT + OFL 1.1](https://img.shields.io/badge/license-MIT_%2F_OFL_1.1-435e55?style=flat)

[Quick Start](#quick-start) · [Surfaces](#two-surfaces-four-appearances) · [Palette & Type](#typography-and-semantic-palette) · [Architecture](#single-source-architecture) · [Exports](#package-exports) · [Migration](#migrating-from-shelfwake-v01) · [Docs](#documentation)

</div>

Kuroform compiles [tokens/source.json](tokens/source.json) into **99 deterministic files** across W3C DTCG 2025.10, layered CSS (`@layer` + `light-dark()`), Tailwind CSS v4, shadcn/ui, SCSS, typed TypeScript ESM, Xcode Asset Catalogs, Swift 6 modifiers, and `#![no_std]` Rust. Every palette pair passes automated WCAG 2.2 AA (Light and Dark) and AAA High Contrast checks before an artifact is emitted.

---

## Interactive Specimen Tour

Cycle through Oceanic Light, Oceanic Dark, Slate Light Workbench, Slate Dark Workbench, Slate High Contrast AAA, and modal dialog focus states rendered with live Kuroform CSS:

<div align="center">
  <img alt="Animated tour cycling Kuroform across Oceanic Light, Oceanic Dark, Slate Light Compact, Slate Dark Compact, Slate High Contrast AAA, and modal dialog focus ring" src="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-tour.gif" width="100%" />
</div>

Inspect the interactive specimen locally without a build step:

```sh
python3 -m http.server 4173
# Open http://127.0.0.1:4173/specimen/
```

---

## Two Surfaces, Four Appearances

Kuroform pairs two distinct surface personalities across identical semantic token names and four resolved appearances (`light`, `dark`, `lightHighContrast`, `darkHighContrast`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-surfaces-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-surfaces-light.png" />
  <img alt="Side-by-side comparison of Oceanic Light, Oceanic Dark, Slate Light Workbench, and Slate Dark High Contrast AAA surfaces" src="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-surfaces-light.png" width="100%" />
</picture>

| Property | `oceanic` (default) | `slate` |
| --- | --- | --- |
| Best suited for | Editorial sites, journals, calm tools | Workbenches, tables, calendars, multi-pane apps |
| Canvas (`light` / `dark`) | Warm paper `#f7f5ed` / Deep teal `#091518` | Cool slate `#edf1f3` / Graphite slate `#131b20` |
| Card geometry | `20px` radius (`12pt` on compact controls) | `12px` radius, flat workbench cards |
| Card elevation | Light-mode shadow (`0` shadow in Dark) | Flat `1px solid var(--border)` (`borderStrong` when elevated) |
| Min WCAG text contrast | `5.43:1` Light · `6.50:1` Dark · `8.05:1` HC | `5.57:1` Light · `6.21:1` Dark · `8.19:1` HC |
| Activation | Default (`data-surface="oceanic"`) | `data-surface="slate"` / `.kuroformSurface(.slate)` / `Surface::Slate` |

---

## Typography and Semantic Palette

Kuroform bundles **Shelfwake Title v0.200** ([font/README.md](font/README.md), SIL OFL 1.1) for editorial headings at `32px+`, paired with metric-adjusted `'Shelfwake Title Fallback'`, `SF Pro` / system UI for controls, `Inter Variable` for long-form prose, and tabular monospaced figures (`.kf-num` / `.kuroformMonospacedDigits()`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-type-palette-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-type-palette-light.png" />
  <img alt="Shelfwake Title typography scale alongside key Oceanic and Slate semantic color swatches" src="https://github.com/greglum/kuroform/releases/download/v0.2.0/kuroform-type-palette-light.png" width="100%" />
</picture>

- **One primary action per region:** Teal (`primary`) marks the single primary button or active selection in a toolbar or dialog footer.
- **Role discipline across 37 tokens:** `accent` (`chart2`) carries secondary emphasis and links, `warning` (`chart3`) flags overruns, `danger` handles destructive actions and live recording, and `ai` (`chart4` violet) is reserved strictly for machine-authored mutations.
- **Full verified palette:** See the auto-generated 37-role hex matrix in [DESIGN.md](DESIGN.md#color-roles-wcag-aa--aaa-verified).

---

## Single-Source Architecture

All 99 generated artifacts compile in under 50 ms from [tokens/source.json](tokens/source.json) and pass schema, WCAG 2.2, and drift validation (`node scripts/build.mjs --check`).

```mermaid
flowchart LR
  SRC["tokens/source.json<br/>+ tokens/schema.json"] --> VAL["scripts/lib/validate.mjs<br/>Schema + WCAG AA/AAA + APCA"]
  VAL --> DTCG["emit-dtcg.mjs<br/>DTCG 2025.10 + Resolver + manifest"]
  VAL --> WEB["emit-web.mjs + emit-web-types.mjs<br/>9.8 KiB CSS + Tailwind + shadcn + SCSS + TS"]
  VAL --> SWIFT["emit-swift.mjs<br/>Swift 6 Palettes + 74 XCColorsets"]
  VAL --> RUST["emit-rust.mjs<br/>no_std Rust + GPUI hex/sRGB"]
  VAL --> DOCS["emit-docs.mjs<br/>DESIGN.md Color Table"]
```

- **Single token source (`tokens/`):** [tokens/source.json](tokens/source.json) and [tokens/schema.json](tokens/schema.json) emit [core.tokens.json](tokens/dist/core.tokens.json), eight surface/appearance files, [kuroform.resolver.json](tokens/dist/kuroform.resolver.json), and [manifest.json](tokens/dist/manifest.json).
- **Web Core (`web/`):** Layered CSS ([web/kuroform.css](web/kuroform.css) at `10,081` bytes uncompressed / `2,771` bytes gzipped), Tailwind v4 `@theme inline` ([web/tailwind.css](web/tailwind.css)), shadcn/ui variable bridge ([web/shadcn.css](web/shadcn.css)), opt-in primitives ([web/components.css](web/components.css)), SCSS ([web/tokens.scss](web/tokens.scss)), typed runtime ([web/index.mjs](web/index.mjs) + [web/index.d.mts](web/index.d.mts)), `@greglum/design-lint` presets ([web/design-lint.preset.mjs](web/design-lint.preset.mjs)), and Shelfwake v0.1 CSS compat ([web/compat/shelfwake.css](web/compat/shelfwake.css)).
- **SwiftUI (`Sources/Kuroform/` & `Sources/Shelfwake/`):** 74 Xcode Asset Catalog colorsets (`Kuroform.xcassets`), dynamic palettes (`KuroformPalette`), scales and density metrics (`KuroformMetrics`), SwiftUI modifiers (`.kuroformCard()`, `KuroformButtonStyle`, `KuroformBadge`), and the deprecated `Shelfwake` compatibility target.
- **Rust (`crates/kuroform-tokens/`):** `#![no_std]` and `#![forbid(unsafe_code)]` crate (Rust 2024 edition, MSRV `1.85`) offering `O(1)` `const fn palette(Surface, Appearance)` lookups (`hex: u32` ready for `gpui::rgb(...)`, `rgb: [u8; 3]`, `srgb: [f32; 3]`, and `hex_str`).
- **Display typeface (`font/`):** `Shelfwake Title` v0.200 (SIL OFL 1.1) shipping WOFF2, TTF, editable outlines, reproducible Python build script, and OpenType table check (`scripts/verify-font.py`).

---

## Quick Start

### Web, React, and Plain CSS

Install directly from the release tag (`Node >= 22.13.0`, zero runtime dependencies):

```sh
pnpm add github:greglum/kuroform#v0.2.0
```

Import the token layer, optional component primitives, and runtime helper ([docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md)):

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

<details>
<summary>Zero-FOUC SSR bootstrap script (`createKuroformInitScript`)</summary>

```ts
import { createKuroformInitScript } from '@greglum/kuroform'

const inlineHeadScript = createKuroformInitScript({
  storageKey: 'my-app-theme',
  defaultSurface: 'slate',
  defaultTheme: 'system',
  defaultContrast: 'system',
  defaultDensity: 'comfortable',
})
```

Validates `storageKey` against `^[a-zA-Z0-9._:-]{1,64}$` and serializes defaults safely via allowlists before first paint.

</details>

### Tailwind CSS v4 and shadcn/ui

Pre-declare the `@layer` cascade order before `@import "tailwindcss";` so Tailwind utility classes always override Kuroform component rules without `!important`:

```css
@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;
@import "tailwindcss";
@import "@greglum/kuroform/css";
@import "@greglum/kuroform/tailwind.css";
@import "@greglum/kuroform/shadcn.css";
```

In `shadcn.css`, `--accent` aliases `--muted` for menu and ghost hover states while Kuroform's editorial blue stays intact on `--kf-accent` and `--chart2` (`--chart-2`).

### SwiftUI (macOS 15+ and iOS 18+)

Add the Swift package in `Package.swift` ([docs/porting/swiftui.md](docs/porting/swiftui.md)):

```swift
dependencies: [
    .package(url: "https://github.com/greglum/kuroform.git", from: "0.2.0")
]
```

Apply surfaces, density, and dynamic palettes while leaving system bars and sheets untouched so macOS 26 / iOS 26 Liquid Glass behaves natively:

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

### Rust, GPUI, and Tauri

Add `kuroform-tokens` to `Cargo.toml` ([docs/porting/rust-gpui-tauri.md](docs/porting/rust-gpui-tauri.md)):

```toml
[dependencies]
kuroform-tokens = { git = "https://github.com/greglum/kuroform.git", tag = "v0.2.0" }
```

```rust
use kuroform_tokens::{palette, radius, space, Appearance, Surface};

let theme = palette(Surface::Slate, Appearance::Dark);
let bg_hex: u32 = theme.background.hex; // pass directly to gpui::rgb(theme.primary.hex)
let primary_srgb: [f32; 3] = theme.primary.srgb;
let card_radius_px: u16 = radius::LG;
let card_pad_px: u16 = space::S4;
```

### W3C DTCG 2025.10 and SCSS

Style Dictionary, Terrazzo, and Figma pipelines can read `@greglum/kuroform/tokens/resolver` (`version: "2025.10"`, validated against the official W3C DTCG Format and Resolver schemas), `@greglum/kuroform/tokens/manifest` (with precomputed WCAG + APCA Lc metrics), or `@greglum/kuroform/tokens.scss` (`$kf-*` variables and `$kf-palettes` map). See [docs/porting/dtcg-and-future-stacks.md](docs/porting/dtcg-and-future-stacks.md).

---

## Verified Contrast Metrics

Every surface and appearance mode is validated on every build (`tokens/dist/manifest.json`):

| Surface & Mode | Min Text WCAG | Min Control WCAG | APCA Body on Surface (Lc) | APCA Primary Button (Lc) |
| --- | --- | --- | --- | --- |
| `oceanic` Light | `5.43:1` | `3.79:1` | `100.7` | `-88.1` |
| `oceanic` Dark | `6.50:1` | `4.21:1` | `-97.4` | `67.5` |
| `oceanic` Light HC | `8.05:1` | `5.04:1` | `105.0` | `-97.3` |
| `oceanic` Dark HC | `9.40:1` | `6.53:1` | `-103.6` | `82.3` |
| `slate` Light | `5.57:1` | `4.01:1` | `102.6` | `-88.5` |
| `slate` Dark | `6.21:1` | `4.23:1` | `-92.7` | `71.2` |
| `slate` Light HC | `8.19:1` | `5.07:1` | `105.1` | `-97.0` |
| `slate` Dark HC | `9.01:1` | `6.02:1` | `-101.5` | `84.4` |

---

## Package Exports

<details>
<summary>All 23 public subpath exports from `@greglum/kuroform`</summary>

| Subpath | Target | Purpose |
| --- | --- | --- |
| `@greglum/kuroform` | `web/index.mjs` + `.d.mts` | Theme application, state reading, init script, palette & media helpers |
| `@greglum/kuroform/tokens` | `web/tokens.mjs` + `.d.mts` | Typed JS/TS mirror of `tokens/source.json` |
| `@greglum/kuroform/css` | `web/kuroform.css` | Core layered CSS variables + surface/theme/contrast/density switches |
| `@greglum/kuroform/kuroform.css` | `web/kuroform.css` | Alias for `@greglum/kuroform/css` |
| `@greglum/kuroform/tailwind.css` | `web/tailwind.css` | Tailwind CSS v4 `@theme inline` bridge |
| `@greglum/kuroform/shadcn.css` | `web/shadcn.css` | shadcn/ui CSS variable bridge preserving `--kf-accent` / `--chart2` |
| `@greglum/kuroform/components.css` | `web/components.css` | Opt-in cards, buttons, badges, fields, callouts, tables, modal dialogs |
| `@greglum/kuroform/font.css` | `web/font.css` | `@font-face` declarations for `Shelfwake Title` + metric-adjusted fallback |
| `@greglum/kuroform/tokens.scss` | `web/tokens.scss` | SCSS scale variables and `$kf-palettes` map |
| `@greglum/kuroform/compat/shelfwake.css` | `web/compat/shelfwake.css` | Deprecated v0.1 `--sw-*` and `[data-contrast]` CSS bridge |
| `@greglum/kuroform/shelfwake.css` | `web/compat/shelfwake.css` | Short alias for the Shelfwake v0.1 compat stylesheet |
| `@greglum/kuroform/design-lint` | `web/design-lint.preset.mjs` + `.d.mts` | Static JSX and rendered audit presets for `@greglum/design-lint` |
| `@greglum/kuroform/tokens/core` | `tokens/dist/core.tokens.json` | W3C DTCG 2025.10 non-color core tokens (scales, typography, shadows, scrims) |
| `@greglum/kuroform/tokens/resolver` | `tokens/dist/kuroform.resolver.json` | W3C DTCG 2025.10 8-context appearance resolver |
| `@greglum/kuroform/tokens/manifest` | `tokens/dist/manifest.json` | Schema-validated token snapshot + WCAG/APCA audit metrics |
| `@greglum/kuroform/tokens/oceanic/*` | `tokens/dist/oceanic.*.tokens.json` | Oceanic `light`, `dark`, `light-hc`, `dark-hc` DTCG color tokens |
| `@greglum/kuroform/tokens/slate/*` | `tokens/dist/slate.*.tokens.json` | Slate `light`, `dark`, `light-hc`, `dark-hc` DTCG color tokens |

</details>

---

## Migrating from Shelfwake v0.1

Existing Shelfwake v0.1 apps upgrade without breaking changes:

1. **Web CSS & JS:** Switch `@greglum/shelfwake` to `@greglum/kuroform`, and optionally import `@greglum/kuroform/compat/shelfwake.css` (all 23 `--sw-*` variables) alongside `@greglum/kuroform/components.css` (retaining `.sw-*`, `.sw-num`, and `.sw-display` selectors) while migrating to `--kf-*` and `.kf-*`.
2. **HTML attributes:** `[data-shelfwake-theme]` and `.design-theme-{light,dark}` remain supported alongside `[data-theme]`.
3. **SwiftUI:** Point your package URL at `https://github.com/greglum/kuroform.git` and import `Kuroform`, or keep linking the `Shelfwake` target temporarily with deprecation renames (including `ShelfwakeRadius` and the four-tuple `resolveRGB` overload).

---

## Verification Gate

Run the full multi-stack gate locally (`--strict` fails if Chromium, Swift, SwiftLint, Cargo, or gitleaks is missing; pass `--skip-tools` for fast Node-only token and font checks):

```sh
./scripts/verify.sh --strict
```

Checks enforced on every change: file line limits (`<= 400` target, `<= 500` cap), zero drift across 99 generated files, WCAG 2.2 AA/AAA contrast, 17 Node unit/negative/hygiene tests, OpenType binary/zip verification, `npm pack` + strict TypeScript (`NodeNext` and `Bundler`) consumer smoke tests, headless Chromium CDP cascade/forced-colors/axe checks, `swift test`, `swiftlint lint --strict`, `cargo test`, `cargo clippy --all-targets -- -D warnings`, and `gitleaks`.

---

## Documentation

| Document | Scope |
| --- | --- |
| [DESIGN.md](DESIGN.md) | Visual contract, surface discipline, typography/density specs, and verified 37-role hex table |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Single-source codegen pipeline, CSS `@layer` + space-toggle design, SwiftUI & Rust guarantees |
| [AGENTS.md](AGENTS.md) | Coding agent guardrails, directory ownership, and mandatory checks |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Local development workflow, quality bar, and release media policy |
| [SECURITY.md](SECURITY.md) | Trust boundaries, init-script sanitization, and vulnerability reporting |
| [CHANGELOG.md](CHANGELOG.md) | Release history from Shelfwake v0.1.0 through Kuroform v0.2.0 |
| [font/README.md](font/README.md) | `Shelfwake Title` specimen notes, glyph coverage, and reproducible build instructions |
| [docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md) | Web, React, Tailwind v4, shadcn/ui, SSR bootstrap, and design-lint setup |
| [docs/porting/swiftui.md](docs/porting/swiftui.md) | SwiftPM, XcodeGen, Dynamic Type, Liquid Glass rules, and `Shelfwake` migration |
| [docs/porting/rust-gpui-tauri.md](docs/porting/rust-gpui-tauri.md) | `#![no_std]` Cargo setup, `gpui::rgb`, scales, and Tauri WebView parity |
| [docs/porting/dtcg-and-future-stacks.md](docs/porting/dtcg-and-future-stacks.md) | W3C DTCG 2025.10 Resolver, SCSS `$kf-*` tokens, and custom emitters |
| ADRs: [0001](docs/adr/0001-kuroform-identity-and-shelfwake-compatibility.md) · [0002](docs/adr/0002-layered-css-and-light-dark-cascade.md) · [0003](docs/adr/0003-zero-dependency-multi-stack-codegen.md) | Brand identity, CSS `@layer` + `light-dark()` cascade, and zero-runtime-dependency codegen decisions |

---

## License

- **Code, tokens, stylesheets, and documentation:** [MIT](LICENSE) (Copyright 2026 Greg Lum)
- **`Shelfwake Title` typeface (`font/`):** [SIL Open Font License 1.1](font/OFL.txt)
