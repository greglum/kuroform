# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

### Added
- Exposed surface-adaptive card CSS variables (`--kf-card-radius`, `--kf-card-shadow`, `--kf-card-elevated-shadow`, `--kf-card-elevated-border`) in `web/kuroform.css` and Tailwind theme utilities (`rounded-card`, `shadow-card`, `shadow-card-elevated`, `border-card-elevated-border`) in `web/tailwind.css`.
- Added native `.dark` class selector support in `web/kuroform.css`, `web/shadcn.css`, and `web/compat/shelfwake.css`, plus opt-in `syncDarkClass` in `applyKuroformTheme` and `createKuroformInitScript` while keeping `readKuroformTheme` attribute-faithful.
- Documented Tailwind CSS v4 integration lessons (`:root` defaulting to `oceanic`, `.dark` synchronization and nested light opt-out, `--kf-card-*`, `--accent` vs `--kf-accent`, z-index scales, `watchKuroformSystem`, and sandboxed `localStorage`) in [docs/porting/web-react-tailwind.md](docs/porting/web-react-tailwind.md).

### Fixed
- Separated `slate` light (`panel: #e3e9ec`, `muted: #d6dfe4`) and light high-contrast (`panel: #e5ebee`, `muted: #d7e1e6`) fills so hover/chip surfaces remain visually distinct inside Slate sidebars.
- Calibrated `slate` light semantic inks (`primary`, `accent`, `success`, `warning`, `danger`) so 10% and 15% tinted badges/chips over `muted` clear WCAG AA (`>= 4.5:1`).
- Emitted `0 0 #0000` instead of `none` for flat `--kf-card-shadow` and `--kf-card-elevated-shadow` so Tailwind v4 comma-separated `box-shadow` focus rings are preserved alongside flat cards.
- Guarded `watchKuroformSystem` listener registration for constrained test/WebView environments and added legacy `addListener`/`removeListener` fallback for Safari.

## [0.2.0] - 2026-12-10

### Added
- Rebranded primary package and native libraries to **Kuroform** (`@greglum/kuroform`, Swift module `Kuroform`, Rust crate `kuroform-tokens`), aligned with the Kuro application suite while keeping **Shelfwake Title** as the bundled editorial display typeface.
- Added deprecated **Shelfwake v0.1 compatibility layer** (`Shelfwake` Swift target forwarding to `Kuroform`, `web/compat/shelfwake.css`, and deprecated `applyShelfwakeTheme` / `readShelfwakeTheme` / `shelfwakeDesignLintPreset` exports).
- Expanded `tokens/source.json` from 23 to 37 WCAG-verified color roles per mode (`accentHover`, `dangerHover`, `primarySubtle`, `accentSubtle`, `successSubtle`, `warningSubtle`, `dangerSubtle`, `aiSubtle`, `borderStrong`, `chart1..5`), plus formal `space`, `radius`, `border`, `density`, `typography.scale`, `motion`, `elevation`, `breakpoints`, and `zIndex` tokens.
- Added JSON Schema ([tokens/schema.json](tokens/schema.json)), complete W3C DTCG 2025.10 core tokens (`core.tokens.json`), DTCG Resolver (`kuroform.resolver.json`), SCSS variables (`web/tokens.scss`), shadcn/ui bridge (`web/shadcn.css`), and WCAG + APCA Lc manifest (`tokens/dist/manifest.json`).
- Added zero-dependency `#![no_std]` Rust token crate (`crates/kuroform-tokens`) ready for GPUI, Tauri, and CLI tools.
- Added `createKuroformInitScript` (XSS-safe FOUC prevention), `resolveKuroformAppearance`, `getKuroformPalette`, `watchKuroformSystem`, and `kuroformRenderedAuditPreset`.
- Added OpenType binary verification (`scripts/verify-font.py` + `font/character-map.json`), headless Chromium CDP verification (`scripts/verify-browser.mjs`), consumer packaging smoke tests (`scripts/verify-pack.mjs`), and negative boundary validation tests (`test/validation.test.mjs`).
- Added governance docs ([AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md)), stack porting guides (`docs/porting/`), and ADRs (`docs/adr/`).

### Fixed
- Resolved Linux CI case-sensitivity failure by separating lowercase Node `test/` from uppercase SwiftPM `Tests/KuroformTests/`.
- Replaced unlayered `web/shelfwake.css` (17.8 KB) with layered `@layer` + `light-dark()` `web/kuroform.css` (9.8 KiB uncompressed, 2.7 KiB gzipped), fixing 3-level nested surface/contrast/system cascades and preserving full `kuro-fetch` `ShelfwakeCompat` parity (`ShelfwakeRadius`, `.sw-num`, `.sw-display`, and four-tuple `resolveRGB`).
- Enforced official W3C DTCG 2025.10 Format and Resolver schema compliance (`px` typography letter spacing and 8-context `appearance` resolver), single-source elevation shadows across CSS and DTCG, and `--kf-accent` / `--chart2` isolation in `web/shadcn.css`.
- Fixed Slate and Oceanic Dark card shadows in `web/components.css` and `Sources/Kuroform/KuroformModifiers.swift` so Slate cards stay flat with 1px/1pt structural borders (`borderStrong` when elevated).
- Decomposed monolithic `scripts/build.mjs` into focused modules (`scripts/lib/*` and `scripts/emit-*.mjs`), pinned `typescript@5.8.3` in `package-lock.json` for strict CI checks, and auto-synced the color table in [DESIGN.md](DESIGN.md).

## [0.1.0] - 2026-12-08

- Initial Shelfwake portable React and SwiftUI design system release.
