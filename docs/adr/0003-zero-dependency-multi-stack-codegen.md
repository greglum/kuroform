# ADR 0003: Zero-Dependency Multi-Stack Codegen

## Status

Accepted (2026-12-10)

## Context

Consuming repositories span React/Tailwind/Tauri frontends, Apple SwiftUI desktop/mobile apps, and Pure Rust / GPUI workbenches. Pulling in external token transformers (Style Dictionary, Node build plugins, third-party Swift/Rust packages) introduces supply-chain exposure, version drift, and build fragility.

## Decision

Maintain a zero-runtime-dependency, single-source code generator in `scripts/` using only Node.js 22+ built-ins (`scripts/build.mjs`, `scripts/lib/*`, `scripts/emit-*.mjs`). Emit native idiomatic artifacts for every stack (DTCG 2025.10 + Resolver, layered CSS/Tailwind/shadcn/SCSS, TypeScript ESM + `.d.mts`, Swift 6 + Xcode Asset Catalogs, `#![no_std]` Rust crate) verified by a deterministic `./scripts/verify.sh --strict` gate. (`typescript` sits in `devDependencies` and `package-lock.json` solely for strict consumer typecheck verification during CI and `verify-pack.mjs`.)

## Consequences

Every package (`@greglum/kuroform`, Swift `Kuroform`, Rust `kuroform-tokens`) installs with zero third-party runtime dependencies, reproducible byte-identical outputs, and sub-50ms codegen validation.
