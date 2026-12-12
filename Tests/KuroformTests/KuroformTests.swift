import SwiftUI
import XCTest
@testable import Kuroform
@testable import Shelfwake

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif

final class KuroformTests: XCTestCase {
    private func linearize(_ channel: Double) -> Double {
        channel <= 0.04045 ? channel / 12.92 : pow((channel + 0.055) / 1.055, 2.4)
    }

    private func luminance(_ rgb: KuroformRGB) -> Double {
        0.2126 * linearize(rgb.red) + 0.7152 * linearize(rgb.green) + 0.0722 * linearize(rgb.blue)
    }

    private func contrast(_ lhs: KuroformRGB, _ rhs: KuroformRGB) -> Double {
        let lumA = luminance(lhs)
        let lumB = luminance(rhs)
        return (max(lumA, lumB) + 0.05) / (min(lumA, lumB) + 0.05)
    }

    func testOceanicMatchesCanonicalPrimaryColors() {
        let light = KuroformPalette.oceanic.lightValues
        XCTAssertEqual(Int((light.background.red * 255).rounded()), 0xF7)
        XCTAssertEqual(Int((light.background.green * 255).rounded()), 0xF5)
        XCTAssertEqual(Int((light.background.blue * 255).rounded()), 0xED)
        XCTAssertEqual(Int((light.primary.red * 255).rounded()), 0x17)
        XCTAssertEqual(Int((light.primary.green * 255).rounded()), 0x63)
        XCTAssertEqual(Int((light.primary.blue * 255).rounded()), 0x59)

        let dark = KuroformPalette.oceanic.darkValues
        XCTAssertEqual(Int((dark.background.red * 255).rounded()), 0x09)
        XCTAssertEqual(Int((dark.background.green * 255).rounded()), 0x15)
        XCTAssertEqual(Int((dark.background.blue * 255).rounded()), 0x18)
        XCTAssertEqual(Int((dark.primary.red * 255).rounded()), 0x80)
        XCTAssertEqual(Int((dark.primary.green * 255).rounded()), 0xCE)
        XCTAssertEqual(Int((dark.primary.blue * 255).rounded()), 0xBC)
    }

    private struct ContrastCheck {
        let mode: KuroformModeValues
        let textMin: Double
        let controlMin: Double
        let isHighContrast: Bool
    }

    func testAllSurfaceModesAndAllRolesMeetWcagContrast() {
        for surface in KuroformSurface.allCases {
            let palette = KuroformPalette.palette(for: surface)
            let checks = [
                ContrastCheck(mode: palette.lightValues, textMin: 4.5, controlMin: 3.0, isHighContrast: false),
                ContrastCheck(mode: palette.darkValues, textMin: 4.5, controlMin: 3.0, isHighContrast: false),
                ContrastCheck(
                    mode: palette.lightHighContrastValues,
                    textMin: 7.0,
                    controlMin: 4.5,
                    isHighContrast: true
                ),
                ContrastCheck(
                    mode: palette.darkHighContrastValues,
                    textMin: 7.0,
                    controlMin: 4.5,
                    isHighContrast: true
                )
            ]
            for check in checks {
                let mode = check.mode
                let grounds = [mode.background, mode.panel, mode.surface, mode.muted, mode.elevated]
                let inks = [
                    mode.foreground, mode.mutedForeground, mode.primary,
                    mode.accent, mode.success, mode.warning, mode.danger, mode.ai
                ]
                for ground in grounds {
                    for ink in inks {
                        XCTAssertGreaterThanOrEqual(contrast(ink, ground), check.textMin)
                    }
                    XCTAssertGreaterThanOrEqual(contrast(mode.input, ground), check.controlMin)
                    XCTAssertGreaterThanOrEqual(contrast(mode.ring, ground), check.controlMin)
                }
                if check.isHighContrast {
                    XCTAssertGreaterThanOrEqual(contrast(mode.borderStrong, mode.surface), check.controlMin)
                    XCTAssertGreaterThanOrEqual(contrast(mode.borderStrong, mode.background), check.controlMin)
                }
                assertSemanticPairsAndSubtle(mode: mode, textMin: check.textMin, controlMin: check.controlMin)
            }
        }
    }

    private func assertSemanticPairsAndSubtle(mode: KuroformModeValues, textMin: Double, controlMin: Double) {
        let solidPairs: [(KuroformRGB, KuroformRGB)] = [
            (mode.primaryForeground, mode.primary),
            (mode.primaryForeground, mode.primaryHover),
            (mode.accentForeground, mode.accent),
            (mode.accentForeground, mode.accentHover),
            (mode.successForeground, mode.success),
            (mode.warningForeground, mode.warning),
            (mode.dangerForeground, mode.danger),
            (mode.dangerForeground, mode.dangerHover),
            (mode.aiForeground, mode.ai)
        ]
        for (fg, bg) in solidPairs {
            XCTAssertGreaterThanOrEqual(contrast(fg, bg), textMin)
        }
        let subtlePairs: [(KuroformRGB, KuroformRGB)] = [
            (mode.primary, mode.primarySubtle),
            (mode.accent, mode.accentSubtle),
            (mode.success, mode.successSubtle),
            (mode.warning, mode.warningSubtle),
            (mode.danger, mode.dangerSubtle),
            (mode.ai, mode.aiSubtle)
        ]
        for (ink, subtleBg) in subtlePairs {
            XCTAssertGreaterThanOrEqual(contrast(mode.foreground, subtleBg), textMin)
            XCTAssertGreaterThanOrEqual(contrast(ink, subtleBg), textMin)
        }
        let charts = [mode.chart1, mode.chart2, mode.chart3, mode.chart4, mode.chart5]
        for chart in charts {
            XCTAssertGreaterThanOrEqual(contrast(chart, mode.background), controlMin)
            XCTAssertGreaterThanOrEqual(contrast(chart, mode.surface), controlMin)
        }
    }

    func testMetricsDensityAndCardContract() {
        XCTAssertEqual(KuroformDensity.comfortable.cardPadding, 16)
        XCTAssertEqual(KuroformDensity.compact.cardPadding, 12)
        XCTAssertEqual(KuroformDensity.comfortable.bodyFontSize, 14)
        XCTAssertEqual(KuroformDensity.compact.bodyFontSize, 13)
        XCTAssertEqual(KuroformDensity.comfortable.controlHeight, 36)
        XCTAssertEqual(KuroformDensity.compact.controlHeight, 32)
        XCTAssertEqual(KuroformDensity.comfortable.tableHeadHeight, 40)
        XCTAssertEqual(KuroformDensity.compact.tableHeadHeight, 32)
        XCTAssertEqual(KuroformDensity.comfortable.tableCellVerticalPadding, 12)
        XCTAssertEqual(KuroformDensity.compact.tableCellVerticalPadding, 8)
        XCTAssertEqual(KuroformSpacing.md, 16)
        XCTAssertEqual(KuroformSpacing.space10, 40)
        XCTAssertEqual(KuroformBorder.hairline, 1)
        XCTAssertEqual(KuroformCardStyle.cornerRadius(for: .oceanic), KuroformRadius.card)
        XCTAssertEqual(KuroformCardStyle.cornerRadius(for: .slate), KuroformRadius.workbenchCard)
        XCTAssertTrue(KuroformCardStyle.showsShadow(surface: .oceanic, colorScheme: .light))
        XCTAssertFalse(KuroformCardStyle.showsShadow(surface: .oceanic, colorScheme: .dark))
        XCTAssertFalse(KuroformCardStyle.showsShadow(surface: .slate, colorScheme: .light))
        XCTAssertFalse(KuroformCardStyle.showsShadow(surface: .slate, colorScheme: .dark))
        XCTAssertFalse(KuroformCardStyle.usesStrongBorder(surface: .oceanic, contrast: .standard, elevated: true))
        XCTAssertTrue(KuroformCardStyle.usesStrongBorder(surface: .slate, contrast: .standard, elevated: true))
        XCTAssertFalse(KuroformCardStyle.usesStrongBorder(surface: .slate, contrast: .standard, elevated: false))
        XCTAssertTrue(KuroformCardStyle.usesStrongBorder(surface: .oceanic, contrast: .increased, elevated: false))
    }

    func testMotionHelpersHonorReduceMotion() {
        XCTAssertNotNil(KuroformMotion.calm(reduceMotion: false))
        XCTAssertNil(KuroformMotion.calm(reduceMotion: true))
        XCTAssertNotNil(KuroformMotion.completionSpring(reduceMotion: false))
        XCTAssertNil(KuroformMotion.completionSpring(reduceMotion: true))
    }

    func testFourModeLookupsAndShelfwakeCompatAliases() {
        let palette = KuroformPalette.oceanic
        let light = palette.values(dark: false, highContrast: false)
        let dark = palette.values(dark: true, highContrast: false)
        let lightHC = palette.values(dark: false, highContrast: true)
        let darkHC = palette.values(dark: true, highContrast: true)
        XCTAssertEqual(light.primary.red, palette.lightValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(dark.primary.red, palette.darkValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(lightHC.primary.red, palette.lightHighContrastValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(darkHC.primary.red, palette.darkHighContrastValues.primary.red, accuracy: 0.0001)

        let modes = KuroformModeSet(light: light, dark: dark, lightHighContrast: lightHC, darkHighContrast: darkHC)
        let resolvedHC = KuroformPalette.resolveRGB(
            modes: modes,
            keyPath: \.primary,
            isDark: true,
            isHighContrast: true
        )
        XCTAssertEqual(resolvedHC.red, darkHC.primary.red, accuracy: 0.0001)

        let resolved = palette.color(\.primary, colorScheme: .dark, contrast: .increased)
        var env = EnvironmentValues()
        env.colorScheme = .dark
        let envResolved = resolved.resolve(in: env)
        XCTAssertEqual(Double(envResolved.red), darkHC.primary.red, accuracy: 0.01)
    }

    func testCustomPaletteUsesModesWithoutAssetCollision() {
        let slate = KuroformPalette.slate
        let modes = KuroformModeSet(
            light: slate.lightValues,
            dark: slate.darkValues,
            lightHighContrast: slate.lightHighContrastValues,
            darkHighContrast: slate.darkHighContrastValues
        )
        let custom = KuroformPalette(modes: modes)
        let darkEnv = {
            var env = EnvironmentValues()
            env.colorScheme = .dark
            return env
        }()
        let viaProp = custom.primary.resolve(in: darkEnv)
        let viaExplicit = custom.color(\.primary, colorScheme: .dark, contrast: .standard).resolve(in: darkEnv)
        XCTAssertEqual(Double(viaProp.red), Double(viaExplicit.red), accuracy: 0.005)
        XCTAssertEqual(Double(viaProp.green), Double(viaExplicit.green), accuracy: 0.005)
        XCTAssertEqual(Double(viaProp.blue), Double(viaExplicit.blue), accuracy: 0.005)
    }
}

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
final class KuroformMacAppKitTests: XCTestCase {
    private func assertColorsetAvailable(_ name: String) {
        if NSColor(named: NSColor.Name(name), bundle: KuroformPalette.resourceBundle) != nil {
            return
        }
        // CLI swift test builds without actool may bundle raw .xcassets rather than Assets.car.
        let xcassets = KuroformPalette.resourceBundle.url(forResource: "Kuroform", withExtension: "xcassets")
        let contents = xcassets?
            .appendingPathComponent("\(name).colorset")
            .appendingPathComponent("Contents.json")
        XCTAssertTrue(
            contents.map { FileManager.default.fileExists(atPath: $0.path) } ?? false,
            "Missing colorset resource \(name) in Kuroform bundle"
        )
    }

    func testMacAppKitAssetLookupAndFallbackResolveCleanly() throws {
        assertColorsetAvailable("kf_primary")
        assertColorsetAvailable("kf_slate_primary")

        let oceanic = KuroformPalette.oceanic
        let slate = KuroformPalette.slate
        let customFallback = KuroformPalette(
            modes: KuroformModeSet(
                light: slate.lightValues,
                dark: slate.darkValues,
                lightHighContrast: slate.lightHighContrastValues,
                darkHighContrast: slate.darkHighContrastValues
            )
        )
        let hc = NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
        for (color, expected) in [
            (oceanic.primary, oceanic.values(dark: false, highContrast: hc).primary),
            (slate.primary, slate.values(dark: false, highContrast: hc).primary),
            (customFallback.primary, slate.values(dark: false, highContrast: hc).primary)
        ] {
            try assertAppKitColor(color, appearanceName: .aqua, expected: expected)
        }
        for (color, expected) in [
            (oceanic.primary, oceanic.values(dark: true, highContrast: hc).primary),
            (slate.primary, slate.values(dark: true, highContrast: hc).primary),
            (customFallback.primary, slate.values(dark: true, highContrast: hc).primary)
        ] {
            try assertAppKitColor(color, appearanceName: .darkAqua, expected: expected)
        }
        let env = EnvironmentValues()
        for (cs, ct, exp) in [
            (ColorScheme.light, ColorSchemeContrast.standard, slate.lightValues.primary),
            (.dark, .standard, slate.darkValues.primary),
            (.light, .increased, slate.lightHighContrastValues.primary),
            (.dark, .increased, slate.darkHighContrastValues.primary)
        ] {
            let r = slate.color(\.primary, colorScheme: cs, contrast: ct).resolve(in: env)
            XCTAssertEqual(Double(r.red), exp.red, accuracy: 0.005)
            XCTAssertEqual(Double(r.green), exp.green, accuracy: 0.005)
            XCTAssertEqual(Double(r.blue), exp.blue, accuracy: 0.005)
        }
    }

    private func assertAppKitColor(
        _ color: Color,
        appearanceName: NSAppearance.Name,
        expected: KuroformRGB
    ) throws {
        let appearance = try XCTUnwrap(NSAppearance(named: appearanceName))
        var out: NSColor?
        appearance.performAsCurrentDrawingAppearance {
            out = NSColor(color).usingColorSpace(.sRGB)
        }
        let srgb = try XCTUnwrap(out)
        XCTAssertEqual(srgb.redComponent, expected.red, accuracy: 0.005)
        XCTAssertEqual(srgb.greenComponent, expected.green, accuracy: 0.005)
        XCTAssertEqual(srgb.blueComponent, expected.blue, accuracy: 0.005)
    }
}
#endif
