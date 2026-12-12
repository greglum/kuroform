# ADR 0002: Layered CSS and `light-dark()` Cascade Architecture

## Status

Accepted (2026-12-10)

## Context

In `v0.1.0`, `web/shelfwake.css` emitted 8 unlayered palette blocks totaling 17.8 KB for 23 roles. Because it lacked `@layer` isolation, component styles risked clashing with Tailwind v4 utilities, and nested dark-inside-light surface overrides failed when outer and inner specificity matched in the wrong source order. It also lacked an explicit `[data-contrast="more" | "normal" | "system"]` DOM attribute toggle.

## Decision

1. Wrap all generated web tokens in `@layer kuroform.tokens` and all opt-in UI primitives in `@layer kuroform.base` and `@layer kuroform.components`.
2. Use standard CSS `color-scheme` + `light-dark()` paired with `--_k` / `--_o` surface space toggles, `--_l` / `--_d` theme space toggles (matching `[data-theme]` and `.dark`), and `--_h` / `--_s` contrast space toggles so all 37 roles x 2 surfaces x 4 appearances plus `--kf-card-*` surface-adaptive card tokens compile into one unified rule under 11 KiB uncompressed while supporting arbitrary DOM nesting depth.
3. Enforce flat cards (`box-shadow: none`, `border-color: var(--border-strong)` on elevated cards) under `[data-surface="slate"]`, and omit card drop shadows in Oceanic Dark so Web and SwiftUI match.

## Consequences

Consumers using Tailwind CSS v4 pre-declare `@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;` before `@import "tailwindcss";` so utility classes and unlayered consumer styles override Kuroform primitives without `!important`. Nested surface/theme/contrast containers resolve predictably, verified across all 8 combinations and multi-level nesting reversals in headless Chromium (`scripts/verify-browser.mjs`).
