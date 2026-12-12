# Kuroform Design System

Kuroform is an enterprise portable coastal design system for Web, React, Tailwind CSS v4, shadcn/ui, Tauri, Rust/GPUI, and SwiftUI (macOS and iOS). Every color token, DTCG export, CSS rule, Tailwind bridge, shadcn bridge, SCSS map, TypeScript declaration, Swift dynamic palette, Xcode Asset Catalog, and `no_std` Rust constant compiles from [tokens/source.json](tokens/source.json). Semantic token pairs pass automated WCAG 2.2 AA (4.5:1 text, 3:1 controls and charts) in Light and Dark modes plus AAA High Contrast (7:1 text, 4.5:1 controls and charts) in both increased-contrast variants, with advisory APCA Lc values emitted in [tokens/dist/manifest.json](tokens/dist/manifest.json).

## One-Sentence Brief and Chrome Restraint

- Open each consuming app's `DESIGN.md` with one factual sentence that only that app can say. Name its register (`editorial`, `dense-workbench`, or `native-utility`) and the design defaults it rejects.
- Use badges and pills only for states that need human action (`carry`, `over`, `error`) or interactive filters. Render durations, counts, timestamps, and shortcut hints as muted text with tabular numerals (`.kf-num` / `.kuroformMonospacedDigits()`).
- Ban tracked ALL-CAPS eyebrow kickers, decorative arrows glued into button labels, dashboard openers with four equally weighted KPIs, decorative side-border accents (`border-left: 3px`), nested cards (`.kf-card .kf-card`), and card hover-lift transforms.
- Reserve `ai` violet (`#563eb0` / `#c6b5ff`) strictly for auditing machine-authored mutations, such as MCP edits or Ask approvals. Keep generic assistant chrome neutral.
- Keep geometry disciplined per surface: one control radius (`8px` / `4px`), one tile radius (`--kf-tile-radius`: `8px` on `slate`, `12px` on `oceanic`), one card radius (`12px` on `slate` workbenches, `20px` on `oceanic` or native cards, `28px` for editorial cards), and `9999px` for pills. Keep `slate` cards flat with `1px solid var(--border)` (`0` shadow on standard or elevated cards); reserve shadows on `slate` solely for floating popovers, drawers, and dialogs (`.kf-floating`).
- Keep workbench navigation sidebars quiet (`~232px` wide, hairline `--border`, `panel` ground, zero active-tab left accent bars) and start primary tables, boards, or timelines promptly above the fold without tall multi-row KPI openers. Give primary identifier columns spare table width, make pinned horizontal grids visibly scrollable, and stack multi-lane boards to one lane on narrow viewports.
- Use `--kf-subtle-control-border` (`transparent` in normal contrast, `var(--border-strong)` in high contrast) on soft secondary controls so high-contrast boundaries stay sharp without adding visual noise in default mode.
- Use `danger` or an app-verified WCAG AA contrast pair for live recording indicators. Verify AAA in high-contrast appearances.

## Point of View: Coastal Light, Engineered

- **Calm surfaces, clear hierarchy:** Warm-paper (`oceanic`) supports restrained card elevation in light mode only (`0` shadow in Oceanic Dark). Cool blue-grey (`slate`) keeps all cards flat with clean 1px hairlines (`borderStrong` on elevated cards).
- **One primary action per region:** Deep teal (`primary`) owns the primary call to action. Never place multiple primary buttons inside one dialog footer or toolbar region.
- **Semantic color discipline:**
  - **Teal (`primary`):** primary actions, active selections, focus outlines (`ring`).
  - **Ocean Blue (`accent`):** secondary emphasis, links, calendar blocks, informational charts (`chart2`).
  - **Amber (`warning`):** caution states, late items, capacity overruns (`chart3`).
  - **Red (`danger` / `destructive`):** destructive actions, failures, live recording.
  - **Violet (`ai`):** audit cues for machine-authored mutations (`chart4`).
  - Never introduce pink, magenta, or neon glows.
- **Color is never the sole cue:** Pair every semantic tint with a visible label, icon, or distinct geometry.
- **Motion at specific moments:** Short `ease-calm` / `ease-out` transitions (`100ms` to `260ms`) explain user-triggered state changes and drop to `0ms` under `prefers-reduced-motion: reduce` (or Swift `accessibilityReduceMotion`).

## Two curated surfaces

1. **`oceanic` (default):** Warm paper light (`#f7f5ed`) with pale sea-glass muted tints (`#dcebe7`) and deep coastal blue-green dark (`#091518` ground, `#112327` card). Suits editorial sites, journals, portfolios, and calm consumer tools.
2. **`slate` (`data-surface="slate"` on web, `.kuroformSurface(.slate)` in SwiftUI, `Surface::Slate` in Rust):** Cool blue-grey slate (`#edf1f3` light, `#131b20` dark) paired with agave teal (`#00655e` / `#6cd6cc`). Suits dense workbenches, calendars, data tables, and multi-column desktop tools.

Both surfaces guarantee identical semantic token names and WCAG AA + AAA contrast guarantees across four appearances: `light`, `dark`, `lightHighContrast`, and `darkHighContrast`.

## Color Roles (WCAG AA + AAA Verified)

<!-- generated:color-table:start -->

| Role | Oceanic Light | Oceanic Dark | Slate Light | Slate Dark | Job |
| --- | --- | --- | --- | --- | --- |
| `background` | `#f7f5ed` | `#091518` | `#edf1f3` | `#131b20` | Canvas background |
| `panel` | `#edeae0` | `#060f12` | `#e3e9ec` | `#0e1519` | Sidebars, shelves, chrome |
| `surface` | `#fbfdfc` | `#112327` | `#ffffff` | `#1c272e` | Cards, inputs, list containers |
| `muted` | `#dcebe7` | `#183137` | `#d6dfe4` | `#24323b` | Quiet fills, hover states, chips |
| `elevated` | `#edf4f1` | `#162a2e` | `#f6f9fa` | `#273640` | Popovers, featured cards |
| `foreground` | `#112923` | `#eaf5f1` | `#17252b` | `#e5eef2` | Primary text and headings |
| `mutedForeground` | `#435e55` | `#aac1bc` | `#445a64` | `#a8bac4` | Secondary labels and metadata |
| `border` | `#bdcdc7` | `#37545a` | `#c8d5db` | `#3c4f5a` | Quiet structural hairlines |
| `borderStrong` | `#768a84` | `#556f74` | `#78868c` | `#63747d` | High-contrast structural borders |
| `input` | `#627b73` | `#75958f` | `#5d747f` | `#839aa6` | Control and field outlines (>= 3:1) |
| `primary` | `#176359` | `#80cebc` | `#005a53` | `#6cd6cc` | Primary buttons, active checks |
| `primaryHover` | `#114b44` | `#a5e1d3` | `#02443f` | `#9be8e0` | Hover fill for primary controls |
| `primaryForeground` | `#f8fffc` | `#09201b` | `#ffffff` | `#0b1a19` | Text and icons on primary fills |
| `accent` | `#285779` | `#9fc4e0` | `#175183` | `#98cdf5` | Secondary accents, calendar events |
| `accentHover` | `#234d6a` | `#abcbe4` | `#114069` | `#a4d3f6` | Hover fill for accent controls |
| `accentForeground` | `#fbfdfc` | `#09201b` | `#ffffff` | `#0b1721` | Text and icons on accent fills |
| `ring` | `#1b7167` | `#8dd8ca` | `#087e76` | `#9eece4` | Keyboard focus ring |
| `success` | `#1c6642` | `#7dd9a8` | `#1a5d36` | `#86dfa7` | Verified pass states |
| `successForeground` | `#f8fffc` | `#09201b` | `#ffffff` | `#0b1a12` | Text and icons on solid success fills |
| `warning` | `#7f4900` | `#f2c15a` | `#784400` | `#f5c451` | Overruns, carry counts, cautions |
| `warningForeground` | `#fffdf9` | `#1c1300` | `#ffffff` | `#1a1200` | Text and icons on solid warning fills |
| `danger` | `#9f2d28` | `#ffaaa5` | `#982119` | `#ffb0b0` | Errors, destructive actions, live recording |
| `dangerHover` | `#8c2823` | `#ffb4b0` | `#7d1912` | `#ffb9b9` | Hover fill for danger controls |
| `dangerForeground` | `#fffafa` | `#240706` | `#ffffff` | `#240808` | Text and icons on solid danger fills |
| `ai` | `#563eb0` | `#c6b5ff` | `#5941b2` | `#cbbaff` | Audit cues for machine-authored mutations |
| `aiForeground` | `#fcfaff` | `#130b2e` | `#ffffff` | `#130b2e` | Text and icons on solid AI fills |
| `primarySubtle` | `#dbe7e5` | `#213b3c` | `#dbe9e8` | `#274044` | Tinted surface for primary callouts/badges |
| `accentSubtle` | `#dde6ea` | `#253a41` | `#dfe8ef` | `#2d3e4a` | Tinted surface for informational callouts/badges |
| `successSubtle` | `#dce8e2` | `#203c39` | `#e0eae4` | `#2b413f` | Tinted surface for verified callouts/badges |
| `warningSubtle` | `#eae4d9` | `#31392e` | `#eee6db` | `#3a3d33` | Tinted surface for caution callouts/badges |
| `dangerSubtle` | `#eee0de` | `#323639` | `#f2e1e0` | `#3c3a40` | Tinted surface for error callouts/badges |
| `aiSubtle` | `#e4e2f1` | `#2a3745` | `#e8e4f4` | `#353c4b` | Tinted surface for AI audit callouts/badges |
| `chart1` | `#176359` | `#80cebc` | `#005a53` | `#6cd6cc` | Primary visualization series |
| `chart2` | `#285779` | `#9fc4e0` | `#175183` | `#98cdf5` | Secondary visualization series |
| `chart3` | `#7f4900` | `#f2c15a` | `#784400` | `#f5c451` | Warning visualization series |
| `chart4` | `#563eb0` | `#c6b5ff` | `#5941b2` | `#cbbaff` | Agent-attributed visualization series |
| `chart5` | `#6c4b23` | `#dba872` | `#6c4b23` | `#dba872` | Warm coastal contrast series |

<!-- generated:color-table:end -->

## Typography, Spacing, and Density

- **Web stacks:** [Shelfwake Title](font/README.md) (SIL OFL 1.1, WOFF2 + TTF) for editorial display headings at 32px+ (paired with metric-adjusted `'Shelfwake Title Fallback'`), system UI (`-apple-system`, `SF Pro Text`) for controls, `Inter Variable` / system sans for prose, and `SF Mono` / `Menlo` for code and tabular numbers.
- **Apple native stacks:** `SF Pro` text styles (Dynamic Type and Bold Text), `SF Pro Rounded` via `.kuroformDisplayText()`, and `.kuroformMonospacedDigits()`.
- **Spacing & Radii:** 4pt base grid (`0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`). Type scale ranges from `xs` (`12px`) through `display` (`44px`).
- **Density (`data-density` / `KuroformDensity`):** `comfortable` (default: `14px` body, `16px` card padding, `5px` table row padding, `7px 14px` control padding, `36px` control height, `40px` table header height, `12px` table cell vertical padding) and `compact` (`13px` body, `12px` card padding, `3px` row padding, `5px 10px` control padding, `32px` control height, `32px` table header height, `8px` table cell vertical padding). Keep coarse-pointer touch targets `>= 44px` on mobile viewports in both densities.

## Platform Rules (Web, Apple Native, and Rust)

- **Web, React, Tailwind v4, shadcn/ui:** Import `@greglum/kuroform/css` (`@layer kuroform.tokens, kuroform.base, kuroform.components`). With Tailwind v4, declare `@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;` before `@import "tailwindcss";`, then import `@greglum/kuroform/tailwind.css` and optionally `@greglum/kuroform/shadcn.css`. Enforce usage budgets with `@greglum/kuroform/design-lint`.
- **SwiftUI (macOS 15+ / iOS 18+):** Leave native system bars, toolbars, and sheets untouched (preserving automatic Liquid Glass on macOS 26 / iOS 26 when built with Xcode 26). Apply `.kuroformSurface(.oceanic | .slate)`, `.kuroformDensity(.comfortable | .compact)`, `.kuroformCard()`, `.kuroformTint()`, `KuroformButtonStyle`, and `KuroformBadge`, paired with native Dynamic Type text styles and native `TextField`. Never apply custom blur directly onto content cards or list rows.
- **Rust / GPUI (`kuroform-tokens`):** Consume `#![no_std]` `kuroform_tokens::palette(Surface::Slate, Appearance::Dark)` with zero runtime allocations (`hex: u32` and `srgb: [f32; 3]`).
- **Accessibility:** Keyboard focus uses `2px` `--ring` with `2px` offset, supports `prefers-reduced-motion`, `prefers-contrast: more` plus explicit `[data-contrast="more" | "normal" | "system"]`, `@media (forced-colors: active)`, `>= 44px` coarse-pointer targets, and `320px` reflow.

## Voice and Copy

- Plain, clear English with short sentences and sentence case on labels and buttons.
- Never use em dashes in UI copy or documentation (`Shelfwake Title` keeps `U+2014` in its glyph map for editorial typography only).
- State exact problems and next actions on errors; keep loading, empty, stale, and zero states visually distinct.
