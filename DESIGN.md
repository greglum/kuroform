# Shelfwake Design System

Portable coastal design system for web, React, Tauri, and SwiftUI (macOS and iOS) apps. All generated color outputs, CSS rules, TypeScript declarations, and Swift dynamic palettes compile from [tokens/source.json](tokens/source.json). Semantic token pairs are verified against WCAG 2.2 AA (4.5:1 text, 3:1 controls) in Light and Dark modes plus AAA High Contrast (7:1 text, 4.5:1 controls) in both increased-contrast variants. Swift layout constants live in `Sources/Shelfwake/ShelfwakeMetrics.swift`.

## One-Sentence Brief & Chrome Restraint

- Open each consuming app's `DESIGN.md` with one factual sentence that only that app can say. In the opening brief, name its register (`editorial`, `dense-workbench`, or `native-utility`) and the design defaults it rejects.
- Use badges and pills only for states that need human action (`carry`, `over`, `error`) or interactive filters. Show durations, counts, timestamps, and shortcut hints as muted text, with tabular figures for numbers.
- Ban tracked ALL-CAPS eyebrow kickers, decorative arrows glued into button labels (`→`), dashboard openers with four equally weighted KPIs, decorative side-border accents (`border-left: 3px`), nested cards (`.sw-card .sw-card`), and card hover-lift transforms.
- Reserve `--ai` violet for auditing machine-authored mutations, such as MCP edits or Ask approvals. Keep generic AI chrome neutral.
- Use at most three active radii per surface, with one each for controls, cards, and pills. Use flat cards with `1px solid var(--border)` on `slate` workbenches. Reserve drop shadows on `slate` for floating popovers and dialogs.
- Use `danger` or an app-verified WCAG AA contrast pair for live recording indicators. Verify AAA in high-contrast appearances.

## Point of View: Coastal Light, Engineered

- **Calm surfaces, clear hierarchy:** Warm-paper (`oceanic`) supports restrained card elevation. Blue-grey slate (`slate`) uses flat, bordered cards.
- **One primary action per region:** Deep teal (`--primary`) owns the primary call to action. Do not place multiple primary buttons in the same dialog footer or toolbar region.
- **Semantic color discipline:**
  - **Teal (`primary`):** primary actions, active selections, focus outlines (`ring`).
  - **Ocean Blue (`accent`):** secondary links, calendar blocks, informational charts.
  - **Amber (`warning`):** caution states, late items, capacity overruns.
  - **Red (`danger` / `destructive`):** destructive actions, failures, and live recording. Keep brand and category colors separate.
  - **Violet (`ai`):** audit cues for machine-authored mutations.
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
| `danger` | `#9f2d28` | `#ffaaa5` | `#a5261e` | `#ffb0b0` | Errors, destructive actions, live recording |
| `ai` | `#563eb0` | `#c6b5ff` | `#5941b2` | `#cbbaff` | Audit cues for machine-authored mutations |

## Typography, Spacing, and Density

- **Web stacks:** `Shelfwake Title` (SIL OFL 1.1, in `font/`) for editorial display headings at 32px+, `Inter` or system sans (`-apple-system`, `SF Pro Text`) for UI and prose, and `SF Mono` / `Menlo` for code and tabular counters.
- **Native Apple stacks:** `SF Pro` text styles (supporting Dynamic Type and Bold Text), `SF Pro Rounded` via `.shelfwakeDisplayText()` for display titles/counts, and `.shelfwakeMonospacedDigits()` on numeric alignments.
- **Spacing & Radii:** Use the 4pt base grid (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`). Choose one control radius (`4px` or `8px`) and one card radius (`12px` for workbenches, `20px` for native cards, or `28px` for editorial tiles). Use `9999px` for pills.
- **Density (`data-density`):** `comfortable` (default) and `compact` (`data-density="compact"` for dense desktop views).

## Platform Rules (Web and Apple Native)

- **Web & Tauri:** Import `@greglum/shelfwake/shelfwake.css` (and add `@greglum/shelfwake/tailwind.css` after `@import "tailwindcss";` when using Tailwind v4). Never hardcode raw hex values in components; consume semantic CSS variables, and use `--input` for required control outlines (>= 3:1). Pair with `@greglum/design-lint` using `@greglum/shelfwake/design-lint`. With `@greglum/design-lint` `v0.2.0+`, enable `no-arrow-in-button-label`, `no-banned-utility-classes`, `no-nested-cards`, `no-raw-color-literals`, and `no-non-ai-sparkles` under the `design-usage` plugin in your lint config (`v0.1.0` ships `max-label-length` and `max-primary-actions`).
- **SwiftUI (macOS 15+ / iOS 18+):** Use system bars, tab bars, toolbars, and sheets unchanged (preserving native Liquid Glass on system chrome). Apply `.shelfwakeSurface(.oceanic | .slate)`, `.shelfwakeCard()`, and `.shelfwakeTint()`. Never apply custom glass or blur effects directly onto content cards or list rows.
- **Accessibility:** Keyboard focus must stay visible (`--ring` with 2px offset), honor `prefers-reduced-motion` and `prefers-contrast: more` (and Apple `accessibilityReduceMotion` / `accessibilityContrast`), keep touch targets >= 44pt on mobile, and separate automated checks from human acceptance.

## Voice and Copy

- Plain, clear English with short sentences and sentence case on labels and buttons.
- Never use em dashes in UI copy or documentation (the `Shelfwake Title` display typeface keeps `U+2014` in its glyph map).
- State exact problems and next actions on errors; keep loading, empty, stale, and zero states visually distinct.
