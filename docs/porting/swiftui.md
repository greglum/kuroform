# Porting Kuroform to SwiftUI (macOS 15+ and iOS 18+)

## 1. Add the Swift Package

In `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/greglum/kuroform.git", from: "0.2.0")
]
```

Or in XcodeGen `project.yml`:

```yaml
packages:
  Kuroform:
    url: https://github.com/greglum/kuroform.git
    from: 0.2.0
```

Link product `Kuroform` (or keep `Shelfwake` temporarily during incremental v0.1 migration; it preserves `ShelfwakeRadius` `.xs`/`.sm`/`.md`/`.lg` and the four-tuple `resolveRGB` overload).

## 2. Apply Surfaces, Density, and Cards

Preserve native system navigation bars, toolbars, tab bars, and sheets so automatic Liquid Glass on macOS 26 / iOS 26 (when built with Xcode 26; deployment minimum remains macOS 15+ / iOS 18+) behaves natively. Apply Kuroform surfaces and cards to content surfaces, and use native SwiftUI typography (Dynamic Type via `.font(.body)`, `.font(.headline)`) and native `TextField` controls:

```swift
import SwiftUI
import Kuroform

struct PlannerPanel: View {
    var body: some View {
        VStack(alignment: .leading, spacing: KuroformSpacing.sm) {
            Text("Weekly Objective")
                .font(.headline)
                .kuroformDisplayText()

            Text("32h scheduled")
                .kuroformMonospacedDigits()
                .foregroundStyle(Color.kuroformSlate.mutedForeground)

            HStack(spacing: KuroformSpacing.xs) {
                Button("Save") {}
                    .buttonStyle(KuroformButtonStyle(role: .primary))
                Button("Cancel") {}
                    .buttonStyle(KuroformButtonStyle(role: .secondary))
            }

            KuroformBadge("Verified", tone: .success)
        }
        .kuroformCard()
        .kuroformTint()
        .kuroformSurface(.slate)
        .kuroformDensity(.compact)
    }
}
```

## 3. High-Contrast, Metrics, and Motion

- Asset Catalog colorsets (`kf_*` and `kf_slate_*`) adapt automatically to Light, Dark, and macOS/iOS Increased Contrast.
- Use `KuroformPalette.slate.color(\.primary, colorScheme: colorScheme, contrast: contrast)` when rendering custom Canvas or CoreGraphics layers inside SwiftUI.
- Layout and motion metrics live on `KuroformSpacing` (4pt scale including `space10`), `KuroformBorder`, `KuroformRadius`, `KuroformDensity` (`bodyFontSize`, `cardPadding`, `rowVerticalPadding`, `controlVerticalPadding`, `controlHorizontalPadding`), and `KuroformMotion.calm(reduceMotion:)` / `completionSpring(reduceMotion:)`.
- `.kuroformCard()` applies a 1pt continuous border (`borderStrong` on elevated `.slate` cards or under `.increased` contrast), `20pt` radius with light-mode shadow on `.oceanic`, and `12pt` radius with zero drop shadows on `.slate` and `.oceanic` Dark.
