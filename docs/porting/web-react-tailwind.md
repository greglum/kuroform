# Porting Kuroform to Web, React, Tailwind v4, and shadcn/ui

## 1. Install

```sh
pnpm add github:greglum/kuroform#v0.2.0
```

## 2. Plain CSS / React / Tauri Frontend

Load tokens first, then optional primitives and display typeface:

```ts
import '@greglum/kuroform/css'
import '@greglum/kuroform/components.css'
import '@greglum/kuroform/font.css'
import { applyKuroformTheme, watchKuroformSystem } from '@greglum/kuroform'

applyKuroformTheme(document.documentElement, {
  surface: 'slate',
  theme: 'system',
  contrast: 'system',
  density: 'comfortable',
})

const stopWatching = watchKuroformSystem((media) => {
  // Optional callback when OS dark mode, high contrast, or reduced motion changes.
  void media
})
```

Additional helpers exposed from `@greglum/kuroform`:
- `readKuroformTheme(el?)` reads current `surface`, `theme`, `contrast`, and `density` state from DOM attributes (including legacy `[data-shelfwake-theme]` and `.design-theme-*`).
- `resolveKuroformAppearance(state, media)` returns `'light' | 'dark' | 'lightHighContrast' | 'darkHighContrast'`.
- `getKuroformPalette(surface, appearance)` returns a frozen 37-role hex map for Canvas/WebGL/PDF rendering.

## 3. SSR / FOUC-Free Bootstrap Script

Inject the generated inline script inside `<head>` before first paint:

```ts
import { createKuroformInitScript } from '@greglum/kuroform'

const initScript = createKuroformInitScript({
  storageKey: 'my-app-theme',
  defaultSurface: 'slate',
  defaultTheme: 'system',
  defaultContrast: 'system',
  defaultDensity: 'comfortable',
})
```

## 4. Tailwind CSS v4, React Aria, and shadcn/ui

Pre-declare `@layer` order before `@import "tailwindcss";` so Tailwind Preflight (`base`) loads before `kuroform.tokens` and `kuroform.base` (preserving `.kf-skip-link` and `.kf-sr-only` rules), while Tailwind `utilities` stay highest-priority with zero `!important`:

```css
@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;
@import "tailwindcss";
@import "@greglum/kuroform/css";
@import "@greglum/kuroform/tailwind.css";
@import "@greglum/kuroform/shadcn.css";
@import "@greglum/kuroform/font.css";

@custom-variant dark (&:is(.dark *));
```

Key integration points learned from production React + Tailwind + React Aria workbenches:

- **Default `:root` surface is `oceanic`:** When targeting `document.documentElement`, `applyKuroformTheme` and `createKuroformInitScript` omit `data-surface` when `surface === "oceanic"` and set `[data-surface="slate"]` only for `slate`. Do not target `:root` alone with `slate` overrides; match Kuroform's `[data-surface="slate"]` selector or read `readKuroformTheme(el)`.
- **`.dark` class synchronization:** Kuroform styles `.dark` natively alongside `[data-theme="dark"]` while letting nested `[data-theme="light"]` subtrees opt back into light mode. Pass `syncDarkClass: true` to `applyKuroformTheme` and `createKuroformInitScript` so Tailwind `@custom-variant dark (&:is(.dark *));` and components using `dark:` utilities stay synchronized. Do not place `.dark` and `[data-theme="light"]` on the same element (equal specificity favors `.dark`), and re-call `applyKuroformTheme(root, { syncDarkClass: true })` inside `watchKuroformSystem` so system mode clears `.dark` when OS appearance flips to light. If your app also nests `[data-theme="light"]` subtrees inside `.dark` and needs Tailwind `dark:` utilities to opt out there too, scope the variant as `@custom-variant dark (&:where(.dark, .dark *):not(:where([data-theme="light"], [data-theme="light"] *)));`.
- **Surface-adaptive geometry and density tokens:** `kuroform.css` exports `--kf-card-radius` (`20px` on `oceanic`, `12px` on `slate`), `--kf-tile-radius` (`12px` on `oceanic`, `8px` on `slate` for dense KPI/summary tiles), `--kf-card-shadow` (light-mode soft shadow on `oceanic`, transparent zero shadow `0 0 #0000` in dark mode and on `slate` so Tailwind v4 `ring-*` focus rings compose cleanly in comma-separated `box-shadow` lists), `--kf-card-elevated-shadow`, `--kf-card-elevated-border` (`--border` on `oceanic`, `--border-strong` on `slate`), `--kf-subtle-control-border` (`transparent` in normal contrast, `var(--border-strong)` in high contrast), plus density dimensions `--kf-control-height` (`36px` / `32px`), `--kf-table-head-height` (`40px` / `32px`), and `--kf-table-cell-pad-y` (`12px` / `8px`). `tailwind.css` exposes `rounded-card`, `rounded-tile`, `shadow-card`, `shadow-card-elevated`, `border-card-elevated-border`, `border-subtle-control-border`, `text-kf-accent` / `bg-kf-accent`, and `bg-scrim`. `components.css` also exposes `.kf-floating` for shared floating drawers, popovers, and panels. Keep `--radius` from `shadcn.css` (`12px`) for controls or override `--radius` in `@theme inline` if an app distinguishes control radius from `rounded-card`.
- **`--accent` vs `--kf-accent`:** In `shadcn.css`, `--accent` aliases `--muted` for menu/ghost hover backgrounds, while Kuroform's editorial emphasis color remains available on `--kf-accent` (`text-kf-accent`), `--accent-hover`, `--accent-subtle`, and `--chart2` (`--chart-2`). `.kf-badge-accent` and `.kf-callout-info` automatically prefer `--kf-accent` when present.
- **Z-index layering:** Kuroform defines `--kf-z-base` (`0`), `--kf-z-sticky` (`20`), `--kf-z-popover` (`40`), `--kf-z-modal` (`60`), and `--kf-z-toast` (`80`). Apps with stricter React Aria / lift-backdrop layering can define their own `:root` `--z-*` scale alongside `@layer base` without altering Kuroform's layers.
- **`watchKuroformSystem` and constrained storage:** `watchKuroformSystem` safely no-ops if `window.matchMedia` is absent (for example, in unit test environments). In sandboxed iframes or shared origins, guard `localStorage` reads and writes against `SecurityError` and use an app-specific key prefix when calling `createKuroformInitScript({ storageKey })`.

## 5. Design Lint Budgets

Wire both static JSX (`kuroformDesignLintPreset`) and browser rendered checks (`kuroformRenderedAuditPreset`) via `@greglum/kuroform/design-lint`:

```js
import { createDesignLint } from '@greglum/design-lint'
import { kuroformDesignLintPreset } from '@greglum/kuroform/design-lint'

export default createDesignLint(
  kuroformDesignLintPreset({
    button: '@/ui/button#Button',
    dialogFooter: '@/ui/dialog#DialogFooter',
    cards: ['@/ui/card#Card'],
  }),
)
```

## 6. Migrating from Shelfwake v0.1

To migrate an existing v0.1 app gradually, import `@greglum/kuroform/compat/shelfwake.css` (all 23 `--sw-*` custom properties + `[data-contrast]` support) alongside `@greglum/kuroform/components.css` (which retains `.sw-*`, `.sw-num`, and `.sw-display` selectors) while replacing `--sw-*` and `.sw-*` with `--kf-*` and `.kf-*`.
