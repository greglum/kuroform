# ADR 0002: Layered CSS and `light-dark()` Cascade Architecture

## Status

Accepted (2026-12-10)

## Context

In `v0.1.0`, `web/shelfwake.css` emitted 8 unlayered palette blocks totaling 17.8 KB for 23 roles. Because it lacked `@layer` isolation, component styles risked clashing with Tailwind v4 utilities, and nested dark-inside-light surface overrides failed when outer and inner specificity matched in the wrong source order. It also lacked an explicit `[data-contrast="more" | "normal"]` DOM attribute toggle.

## Decision

1. Wrap all generated web tokens in `@layer kuroform.tokens` and all opt-in UI primitives in `@layer kuroform.base` and `@layer kuroform.components`.
2. Use standard CSS `color-scheme` + `light-dark()` paired with `--_h` / `--_s` contrast space toggles so all 37 roles x 2 surfaces x 4 appearances compile into 2 compact surface blocks under 10 KB uncompressed (2.7 KB gzipped) while supporting arbitrary DOM nesting depth.
3. Enforce flat cards (`box-shadow: none`, `border-color: var(--border-strong)` on elevated cards) under `[data-surface="slate"]`.

## Consequences

Consumer unlayered styles and Tailwind v4 utilities always override Kuroform primitives without `!important`. Nested surface/theme/contrast containers resolve predictably, verified across all 8 combinations and nesting reversals in headless Chromium (`scripts/verify-browser.mjs`).
