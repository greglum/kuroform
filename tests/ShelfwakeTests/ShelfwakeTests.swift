import SwiftUI
import XCTest
@testable import Shelfwake

#if canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif

final class ShelfwakeTests: XCTestCase {
    private func linearize(_ channel: Double) -> Double {
        channel <= 0.04045 ? channel / 12.92 : pow((channel + 0.055) / 1.055, 2.4)
    }

    private func luminance(_ rgb: ShelfwakeRGB) -> Double {
        0.2126 * linearize(rgb.red) + 0.7152 * linearize(rgb.green) + 0.0722 * linearize(rgb.blue)
    }

    private func contrast(_ a: ShelfwakeRGB, _ b: ShelfwakeRGB) -> Double {
        let la = luminance(a)
        let lb = luminance(b)
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    func testOceanicMatchesCanonicalPrimaryColors() {
        let light = ShelfwakePalette.oceanic.lightValues
        XCTAssertEqual(Int((light.background.red * 255).rounded()), 0xF7)
        XCTAssertEqual(Int((light.background.green * 255).rounded()), 0xF5)
        XCTAssertEqual(Int((light.background.blue * 255).rounded()), 0xED)
        XCTAssertEqual(Int((light.primary.red * 255).rounded()), 0x17)
        XCTAssertEqual(Int((light.primary.green * 255).rounded()), 0x63)
        XCTAssertEqual(Int((light.primary.blue * 255).rounded()), 0x59)

        let dark = ShelfwakePalette.oceanic.darkValues
        XCTAssertEqual(Int((dark.background.red * 255).rounded()), 0x09)
        XCTAssertEqual(Int((dark.background.green * 255).rounded()), 0x15)
        XCTAssertEqual(Int((dark.background.blue * 255).rounded()), 0x18)
        XCTAssertEqual(Int((dark.primary.red * 255).rounded()), 0x80)
        XCTAssertEqual(Int((dark.primary.green * 255).rounded()), 0xCE)
        XCTAssertEqual(Int((dark.primary.blue * 255).rounded()), 0xBC)
    }

    func testAllSurfaceModesMeetWcagContrast() {
        for surface in ShelfwakeSurface.allCases {
            let palette = ShelfwakePalette.palette(for: surface)
            let checks: [(ShelfwakeModeValues, Double, Double)] = [
                (palette.lightValues, 4.5, 3.0),
                (palette.darkValues, 4.5, 3.0),
                (palette.lightHighContrastValues, 7.0, 4.5),
                (palette.darkHighContrastValues, 7.0, 4.5),
            ]
            for (mode, textMin, controlMin) in checks {
                let grounds = [mode.background, mode.panel, mode.surface, mode.muted, mode.elevated]
                let inks = [mode.foreground, mode.mutedForeground, mode.primary, mode.accent, mode.success, mode.warning, mode.danger, mode.ai]
                for bg in grounds {
                    for fg in inks {
                        XCTAssertGreaterThanOrEqual(contrast(fg, bg), textMin)
                    }
                    XCTAssertGreaterThanOrEqual(contrast(mode.input, bg), controlMin)
                    XCTAssertGreaterThanOrEqual(contrast(mode.ring, bg), controlMin)
                }
                XCTAssertGreaterThanOrEqual(contrast(mode.primaryForeground, mode.primary), textMin)
                XCTAssertGreaterThanOrEqual(contrast(mode.accentForeground, mode.accent), textMin)
                XCTAssertGreaterThanOrEqual(contrast(mode.dangerForeground, mode.danger), textMin)
                XCTAssertGreaterThanOrEqual(contrast(mode.aiForeground, mode.ai), textMin)
            }
        }
    }

    func testMotionHelpersHonorReduceMotion() {
        XCTAssertNotNil(ShelfwakeMotion.calm(reduceMotion: false))
        XCTAssertNil(ShelfwakeMotion.calm(reduceMotion: true))
        XCTAssertNotNil(ShelfwakeMotion.completionSpring(reduceMotion: false))
        XCTAssertNotNil(ShelfwakeMotion.completionSpring(reduceMotion: true))
    }

    func testAllFourModeLookupsAndResolveRGBMatchValues() {
        let palette = ShelfwakePalette.oceanic
        XCTAssertEqual(palette.values(dark: false, highContrast: false).primary.red, palette.lightValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(palette.values(dark: true, highContrast: false).primary.red, palette.darkValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(palette.values(dark: false, highContrast: true).primary.red, palette.lightHighContrastValues.primary.red, accuracy: 0.0001)
        XCTAssertEqual(palette.values(dark: true, highContrast: true).primary.red, palette.darkHighContrastValues.primary.red, accuracy: 0.0001)

        let l = palette.lightValues.primary
        let d = palette.darkValues.primary
        let lhc = palette.lightHighContrastValues.primary
        let dhc = palette.darkHighContrastValues.primary
        XCTAssertEqual(ShelfwakePalette.resolveRGB(light: l, dark: d, lightHC: lhc, darkHC: dhc, isDark: false, isHighContrast: false).red, l.red, accuracy: 0.0001)
        XCTAssertEqual(ShelfwakePalette.resolveRGB(light: l, dark: d, lightHC: lhc, darkHC: dhc, isDark: true, isHighContrast: false).red, d.red, accuracy: 0.0001)
        XCTAssertEqual(ShelfwakePalette.resolveRGB(light: l, dark: d, lightHC: lhc, darkHC: dhc, isDark: false, isHighContrast: true).red, lhc.red, accuracy: 0.0001)
        XCTAssertEqual(ShelfwakePalette.resolveRGB(light: l, dark: d, lightHC: lhc, darkHC: dhc, isDark: true, isHighContrast: true).red, dhc.red, accuracy: 0.0001)

        let resolved = palette.color(\.primary, colorScheme: .dark, contrast: .increased)
        var env = EnvironmentValues()
        env.colorScheme = .dark
        let envResolved = resolved.resolve(in: env)
        XCTAssertEqual(Double(envResolved.red), dhc.red, accuracy: 0.01)
        XCTAssertEqual(Double(envResolved.green), dhc.green, accuracy: 0.01)
        XCTAssertEqual(Double(envResolved.blue), dhc.blue, accuracy: 0.01)
    }

    #if canImport(AppKit) && !targetEnvironment(macCatalyst)
    func testMacAppKitDynamicResolutionCoversAppearances() throws {
        let palette = ShelfwakePalette.oceanic
        let resolved = NSColor(palette.primary)
        let isSystemHC = NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
        let pairs: [(NSAppearance.Name, ShelfwakeRGB)] = [
            (.aqua, palette.values(dark: false, highContrast: isSystemHC).primary),
            (.darkAqua, palette.values(dark: true, highContrast: isSystemHC).primary),
        ]
        for (name, expected) in pairs {
            let appearance = try XCTUnwrap(NSAppearance(named: name))
            var out: NSColor?
            appearance.performAsCurrentDrawingAppearance {
                out = resolved.usingColorSpace(.sRGB)
            }
            let srgb = try XCTUnwrap(out)
            XCTAssertEqual(srgb.redComponent, expected.red, accuracy: 0.005)
            XCTAssertEqual(srgb.greenComponent, expected.green, accuracy: 0.005)
            XCTAssertEqual(srgb.blueComponent, expected.blue, accuracy: 0.005)
        }
    }
    #endif
}
