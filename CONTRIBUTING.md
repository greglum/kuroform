# Contributing to Kuroform

Thank you for maintaining and extending Kuroform. Keep every change faithful to a single source of truth across Web, SwiftUI, and Rust.

## Making Changes

1. Update tokens in [tokens/source.json](tokens/source.json) instead of editing generated files directly.
2. Run `node scripts/build.mjs` to regenerate all DTCG, CSS, SCSS, TypeScript, Xcode Asset Catalog, Swift, Rust, and documentation outputs.
3. Host README screenshots and animated tours on the corresponding GitHub Release instead of committing raster or video files into git history.
4. Run the full multi-stack verification script before opening or updating a PR (pass `--skip-tools` for fast Node/font checks):

```sh
./scripts/verify.sh --strict
```

## Quality Standards

- **Zero runtime dependencies:** Do not add runtime dependencies to `package.json`, `Package.swift`, or `crates/kuroform-tokens/Cargo.toml` (`devDependencies` holds only lockfile-pinned `typescript` for strict typecheck verification).
- **File size discipline:** Keep hand-authored source files under 400 lines (hard gate at 500 lines) and preserve single-owner module boundaries under `scripts/`.
- **Tool checks:** Ensure `tsc --strict` via `verify-pack.mjs`, `swiftlint lint --strict`, and `cargo clippy --all-targets -- -D warnings` exit cleanly with zero warnings.
- **Documentation hygiene:** Write plain English without em dashes (`\u2014`), verify every relative Markdown link resolves, and follow existing [DESIGN.md](DESIGN.md) contracts.
- **No AI trailers:** Never add `Co-Authored-By` trailers for AI assistants in commit messages.
