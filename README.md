# Shelfwake

Portable coastal design system for React, plain CSS, Tailwind CSS v4, Tauri, and SwiftUI (macOS and iOS). Generated from one W3C DTCG 2025.10 token source with automated WCAG 2.2 AA and High Contrast (7:1) verification.

See [DESIGN.md](DESIGN.md) for the portable product and agent contract. To preview [specimen/index.html](specimen/index.html) over local HTTP (required for ES modules), run `python3 -m http.server 4173` in this repo and open `http://127.0.0.1:4173/specimen/`.

## What Ships in This Repo

- **Single token source:** `tokens/source.json` -> generates W3C DTCG color tokens (`tokens/dist/*.tokens.json`), CSS custom properties (`web/shelfwake.css`), Tailwind v4 `@theme inline` bridge (`web/tailwind.css`), typed ESM/TS exports (`web/tokens.mjs`), Apple Asset Catalog color sets (`Sources/Shelfwake/Resources/Shelfwake.xcassets`), and Swift 6 dynamic colors (`Sources/Shelfwake/Generated/ShelfwakePalette.swift`). Swift spacing, radii, and motion constants live in `Sources/Shelfwake/ShelfwakeMetrics.swift`.
- **Two surfaces, four appearances each:** `oceanic` (warm paper + deep coastal blue-green) and `slate` (cool blue-grey workbench), verified for Light, Dark, Light High Contrast, and Dark High Contrast.
- **Display typeface (`font/`):** `Shelfwake Title` v0.2 (Regular cut, WOFF2 + TTF + editable outlines) under SIL OFL 1.1.
- **Opt-in UI & lint layers:** Zero-dependency `web/components.css`, `@greglum/design-lint` preset (`@greglum/shelfwake/design-lint`), and thin SwiftUI helpers (`Shelfwake`).

## Quick Start: Web, React, and Tauri

Install directly from GitHub (or local path while developing):

```sh
pnpm add github:greglum/shelfwake#v0.1.0
```

Plain CSS / React / Tauri apps:

```ts
import '@greglum/shelfwake/shelfwake.css'
import '@greglum/shelfwake/components.css' // optional primitives
import '@greglum/shelfwake/font.css'       // optional Shelfwake Title display font
import { applyShelfwakeTheme } from '@greglum/shelfwake'

applyShelfwakeTheme(document.documentElement, {
  surface: 'slate',      // 'oceanic' (default) | 'slate'
  theme: 'system',       // 'light' | 'dark' | 'system'
  density: 'comfortable' // 'comfortable' | 'compact'
})
```

Tailwind CSS v4 apps (import after `@import "tailwindcss";`):

```css
@import "tailwindcss";
@import "@greglum/shelfwake/shelfwake.css";
@import "@greglum/shelfwake/tailwind.css";
```

Pair with [`@greglum/design-lint`](https://github.com/greglum/design-lint) in `design-usage.mjs`:

```js
import { createDesignLint } from '@greglum/design-lint'
import { shelfwakeDesignLintPreset } from '@greglum/shelfwake/design-lint'

export default createDesignLint(
  shelfwakeDesignLintPreset({
    button: '@/ui/button#Button',
    dialogFooter: '@/ui/dialog#DialogFooter',
  }),
)
```

## Quick Start: SwiftUI (macOS 15+ and iOS 18+)

Add the Swift Package in Xcode (`https://github.com/greglum/shelfwake.git`, from `0.1.0`) or `Package.swift` / XcodeGen:

```yaml
packages:
  Shelfwake:
    url: https://github.com/greglum/shelfwake.git
    from: 0.1.0
```

Use dynamic colors and lightweight modifiers while leaving native system navigation bars, toolbars, sheets, and Liquid Glass chrome untouched:

```swift
import SwiftUI
import Shelfwake

struct ExampleCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: ShelfwakeSpacing.xs) {
            Text("Weekly capacity")
                .font(.headline)
                .shelfwakeDisplayText()
            Text("32h scheduled")
                .shelfwakeMonospacedDigits()
                .foregroundStyle(Color.shelfwakeSlate.mutedForeground)
        }
        .shelfwakeCard()
        .shelfwakeTint()
        .shelfwakeSurface(.slate)
    }
}
```

## Build and Verify

Requires Node.js 22.13+ and Swift 6 (macOS):

```sh
./scripts/verify.sh
```

To regenerate all CSS, JSON, Asset Catalog, and Swift outputs after editing `tokens/source.json`:

```sh
node scripts/build.mjs
```

## License

- Code, tokens, stylesheets, and `DESIGN.md`: [MIT](LICENSE) (Copyright 2026 Greg Lum).
- `Shelfwake Title` typeface (`font/`): [SIL Open Font License 1.1](font/OFL.txt).
