# Shelfwake Design System

Portable coastal design system for web, React, Tauri, and SwiftUI (macOS and iOS) apps. All generated color outputs, CSS rules, TypeScript declarations, and Swift dynamic palettes compile from [tokens/source.json](tokens/source.json). Semantic token pairs are verified against WCAG 2.2 AA (4.5:1 text, 3:1 controls) in Light and Dark modes plus AAA High Contrast (7:1 text, 4.5:1 controls) in both increased-contrast variants. Swift layout constants live in `Sources/Shelfwake/ShelfwakeMetrics.swift`.

## Point of View: Coastal Light, Engineered

- **Calm surfaces, clear hierarchy:** Quiet warm-paper (`oceanic`) or blue-grey slate (`slate`) grounds support elevated cards without visual noise.
- **One primary action per region:** Deep teal (`--primary`) owns the primary call to action. Do not place multiple primary buttons in the same dialog footer or toolbar region.
- **Semantic color discipline:**
  - **Teal (`primary`):** primary actions, active selections, focus outlines (`ring`).
  - **Ocean Blue (`accent`):** secondary links, calendar blocks, informational charts.
  - **Amber (`warning`):** caution states, late items, capacity overruns.
  - **Red (`danger` / `destructive`):** destructive actions and failures only. Never use red as a brand accent or decorative category color.
  - **Violet (`ai`):** reserved strictly for AI and agent-assisted badges or panels.
  - Never introduce pink, magenta, or neon glows.
- **Color is never the sole cue:** Pair every semantic tint with a visible label, icon, or shape.
- **Motion at specific moments:** Short `ease-out` / calm cubic-bezier transitions (`100ms` to `260ms`) explain user-triggered state changes and disable under `prefers-reduced-motion: reduce`.

## Two Curated Surfaces

1. **`oceanic` (default):** Warm paper light (`#f7f5ed`) with pale sea-glass muted tints (`#e2eeeb`) and deep coastal blue-green dark (`#091518` ground, `#112327` card). Suits editorial sites, journals, portfolios, and calm consumer tools.
2. **`slate` (`data-surface="slate"` on web, `.slate` via `ShelfwakeSurface.slate` in SwiftUI):** Cool blue-grey slate (`#edf1f3` light, `#131b20` dark) paired with agave teal (`#00655e` / `#6cd6cc`). Suits dense workbenches, calendars, tables, and multi-column desktop tools.

Both surfaces keep identical semantic roles and contrast guarantees across four appearances: `light`, `dark`, `lightHighContrast`, and `darkHighContrast`.

## Color Roles (WCAG AA + AAA Verified)

| Role | Oceanic Light | Oceanic Dark | Slate Light | Slate Dark | Job |
| --- | --- | --- | --- | --- | --- |
| `background` | `#f7f5ed` | `#091518` | `#edf1f3` | `#131b20` | Canvas background |
| `panel` | `#edeae0` | `#060f12` | `#e3e9ec` | `#0e1519` | Sidebars, shelves, chrome |
| `surface` | `#fbfdfc` | `#112327` | `#ffffff` | `#1c272e` | Cards, inputs, list containers |
| `muted` | `#e2eeeb` | `#183137` | `#e3e9ec` | `#24323b` | Quiet fills, hover states, chips |
| `elevated` | `#edf4f1` | `#162a2e` | `#f6f9fa` | `#273640` | Popovers, featured cards |
| `foreground` | `#112923` | `#eaf5f1` | `#17252b` | `#e5eef2` | Primary text and headings |
| `mutedForeground` | `#435e55` | `#aac1bc` | `#445a64` | `#a8bac4` | Secondary labels and metadata |
| `border` | `#bdcdc7` | `#37545a` | `#c8d5db` | `#3c4f5a` | Quiet structural hairlines |
| `input` | `#627b73` | `#75958f` | `#5d747f` | `#839aa6` | Control and field outlines (>= 3:1) |
| `primary` | `#176359` | `#80cebc` | `#00655e` | `#6cd6cc` | Primary buttons, active checks |
| `accent` | `#285779` | `#9fc4e0` | `#1c5a90` | `#98cdf5` | Secondary accents, calendar events |
| `ring` | `#1b7167` | `#8dd8ca` | `#087e76` | `#9eece4` | Keyboard focus ring |
| `success` | `#1c6642` | `#7dd9a8` | `#1e663d` | `#86dfa7` | Verified pass states |
| `warning` | `#854d00` | `#f2c15a` | `#854c00` | `#f5c451` | Overruns, carry counts, cautions |
| `danger` | `#9f2d28` | `#ffaaa5` | `#a5261e` | `#ffb0b0` | Errors and destructive actions |
| `ai` | `#563eb0` | `#c6b5ff` | `#5941b2` | `#cbbaff` | AI and agent-originated cues |

## Typography, Spacing, and Density

- **Web stacks:** `Shelfwake Title` (SIL OFL 1.1, in `font/`) for editorial display headings at 32px+, `Inter` or system sans (`-apple-system`, `SF Pro Text`) for UI and prose, and `SF Mono` / `Menlo` for code and tabular counters.
- **Native Apple stacks:** `SF Pro` text styles (supporting Dynamic Type and Bold Text), `SF Pro Rounded` via `.shelfwakeDisplayText()` for display titles/counts, and `.shelfwakeMonospacedDigits()` on numeric alignments.
- **Spacing & Radii:** 4pt base grid (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`). Radii: `4px` checkboxes, `8px` buttons/fields, `12px` workbench cards, `20px` native cards, `28px` editorial feature tiles, `9999px` pills.
- **Density (`data-density`):** `comfortable` (default) and `compact` (`data-density="compact"` for dense desktop views).

## Platform Rules (Web and Apple Native)

- **Web & Tauri:** Import `@greglum/shelfwake/shelfwake.css` (and add `@greglum/shelfwake/tailwind.css` after `@import "tailwindcss";` when using Tailwind v4). Never hardcode raw hex values in components; consume semantic CSS variables, and use `--input` for required control outlines (>= 3:1). Pair with `@greglum/design-lint` using `@greglum/shelfwake/design-lint`.
- **SwiftUI (macOS 15+ / iOS 18+):** Use system bars, tab bars, toolbars, and sheets unchanged (preserving native Liquid Glass on system chrome). Apply `.shelfwakeSurface(.oceanic | .slate)`, `.shelfwakeCard()`, and `.shelfwakeTint()`. Never apply custom glass or blur effects directly onto content cards or list rows.
- **Accessibility:** Keyboard focus must stay visible (`--ring` with 2px offset), honor `prefers-reduced-motion` and `prefers-contrast: more` (and Apple `accessibilityReduceMotion` / `accessibilityContrast`), keep touch targets >= 44pt on mobile, and separate automated checks from human acceptance.

## Voice and Copy

- Plain, clear English with short sentences and sentence case on labels and buttons.
- Never use em dashes in UI copy or documentation (the `Shelfwake Title` display typeface keeps `U+2014` in its glyph map).
- State exact problems and next actions on errors; keep loading, empty, stale, and zero states visually distinct.
