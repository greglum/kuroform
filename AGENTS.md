# Kuroform Agent Guide

Kuroform (`@greglum/kuroform`, Swift `Kuroform`, Rust `kuroform-tokens`) is a zero-runtime-dependency coastal design system compiled from one source of truth.

## Single Source of Truth

1. Edit semantic colors, scales, density, typography, motion, or elevation ONLY in [tokens/source.json](tokens/source.json) (validated by [tokens/schema.json](tokens/schema.json)).
2. Regenerate all derived artifacts (DTCG, CSS, Tailwind, shadcn, SCSS, JS/TS, Xcode Asset Catalog, Swift files, Rust crate, and the [DESIGN.md](DESIGN.md) color table) with `node scripts/build.mjs`.
3. Never hand-edit generated files under `tokens/dist/`, `Sources/Kuroform/Generated/`, `Sources/Kuroform/Resources/`, `crates/kuroform-tokens/src/generated_*.rs`, `web/kuroform.css`, `web/tailwind.css`, `web/shadcn.css`, `web/tokens.*`, or `web/compat/`.

## Directory Ownership

- `scripts/`: Modular build emitters (`lib/color.mjs`, `lib/validate.mjs`, `lib/cdp.mjs`, `emit-dtcg.mjs`, `emit-web.mjs`, `emit-web-types.mjs`, `emit-swift.mjs`, `emit-rust.mjs`, `emit-docs.mjs`, `build.mjs`), browser CDP check (`verify-browser.mjs`), font table verifier (`verify-font.py`), consumer packaging smoke check (`verify-pack.mjs`), and verification runner (`verify.sh`).
- `web/`: Public runtime (`index.mjs`, `index.d.mts`), layered primitives (`components.css`), font face (`font.css`), and `@greglum/design-lint` presets (`design-lint.preset.mjs`, `design-lint.preset.d.mts`).
- `Sources/Kuroform/` & `Sources/Shelfwake/`: Swift 6 modifiers/styles and deprecated `Shelfwake` compatibility target.
- `crates/kuroform-tokens/`: `#![no_std]` + `#![forbid(unsafe_code)]` Rust token crate.
- `test/` & `Tests/KuroformTests/`: Case-safe test directories (lowercase `test/` for Node, uppercase `Tests/` for SwiftPM) for Linux/macOS parity.

## Mandatory verification gate

Run `./scripts/verify.sh --strict` before finishing any task (pass `--skip-tools` when only Node/font checks apply). It enforces file line limits (`<= 400` code target, `<= 500` cap for `tokens/source.json`), zero codegen drift, WCAG AA/AAA checks, fast Node unit/negative tests, font binary checks, headless Chromium DOM/a11y checks (`$CHROME_PATH`), `npm pack` + strict TypeScript consumer checks (`NodeNext` and `Bundler`), `swift test`, `swiftlint lint --strict`, `cargo test`, `cargo clippy --all-targets -- -D warnings`, and `gitleaks`.

## Non-Negotiable Rules

- Never introduce runtime dependencies in `package.json`, `Package.swift`, or `Cargo.toml` (`devDependencies` holds only lockfile-pinned `typescript` for strict typecheck verification).
- Keep CSS inside `@layer kuroform.tokens, kuroform.base, kuroform.components` with zero `!important` and zero `transition: all`.
- Never use em dashes (`\u2014`) in source code or documentation, and never commit secrets or 1Password (`op` URI scheme) vault references.
