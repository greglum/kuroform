import SwiftUI
import XCTest
@testable import Kuroform
@testable import Shelfwake

final class KuroformCompatTests: XCTestCase {
    @MainActor
    @available(*, deprecated)
    func testShelfwakeCompatAliasesRemainCompatible() {
        XCTAssertEqual(Color.shelfwakeSlate.lightValues.primary.green, Color.kuroformSlate.lightValues.primary.green)
        XCTAssertEqual(Color.shelfwake.lightValues.primary.red, Color.kuroform.lightValues.primary.red)
        XCTAssertEqual(ShelfwakeRadius.xs, 4)
        XCTAssertEqual(ShelfwakeRadius.sm, 6)
        XCTAssertEqual(ShelfwakeRadius.md, 8)
        XCTAssertEqual(ShelfwakeRadius.lg, 12)
        let kelp = ShelfwakePalette.resolveRGB(
            light: (red: 0.48, green: 0.27, blue: 0.17),
            dark: (red: 0.90, green: 0.66, blue: 0.54),
            lightHC: (red: 0.36, green: 0.19, blue: 0.11),
            darkHC: (red: 0.95, green: 0.76, blue: 0.66),
            isDark: true,
            isHighContrast: false
        )
        XCTAssertEqual(kelp.red, 0.90, accuracy: 0.001)

        let v1Mode = legacySampleMode()
        let v1Modes = ShelfwakeModeSet(
            light: v1Mode,
            dark: v1Mode,
            lightHighContrast: v1Mode,
            darkHighContrast: v1Mode
        )
        let legacyPalette = ShelfwakePalette(
            light: v1Modes.light,
            dark: v1Modes.dark,
            lightHighContrast: v1Modes.lightHighContrast,
            darkHighContrast: v1Modes.darkHighContrast
        )
        XCTAssertEqual(legacyPalette.lightValues.primary.red, 0.1, accuracy: 0.001)
        XCTAssertNotNil(Text("Compat").shelfwakeCard().shelfwakeSurface(.slate))
    }

    @available(*, deprecated)
    private func legacySampleMode() -> ShelfwakeModeValues {
        let sample: ShelfwakeRGB = (0.1, 0.2, 0.3)
        return ShelfwakeModeValues(
            background: sample, panel: sample, surface: sample, muted: sample, elevated: sample,
            foreground: sample, mutedForeground: sample, border: sample, input: sample,
            primary: sample, primaryHover: sample, primaryForeground: sample,
            accent: sample, accentForeground: sample, ring: sample,
            success: sample, successForeground: sample, warning: sample, warningForeground: sample,
            danger: sample, dangerForeground: sample, ai: sample, aiForeground: sample
        )
    }
}
