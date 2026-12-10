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

## 4. Tailwind CSS v4 and shadcn/ui

Pre-declare `@layer` order before `@import "tailwindcss";` so Tailwind utilities always beat Kuroform component classes with zero `!important`:

```css
@layer theme, base, kuroform.tokens, kuroform.base, kuroform.components, components, utilities;
@import "tailwindcss";
@import "@greglum/kuroform/css";
@import "@greglum/kuroform/tailwind.css";
@import "@greglum/kuroform/shadcn.css";
```

In `shadcn.css`, `--accent` aliases `--muted` for menu/ghost hover backgrounds while Kuroform's editorial emphasis color remains available on `--kf-accent` and `--chart2` (`--chart-2`).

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
