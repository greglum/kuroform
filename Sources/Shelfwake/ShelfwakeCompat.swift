import SwiftUI
@_exported import Kuroform

@available(*, deprecated, renamed: "KuroformSurface")
public typealias ShelfwakeSurface = KuroformSurface

@available(*, deprecated, renamed: "KuroformPalette")
public typealias ShelfwakePalette = KuroformPalette

@available(*, deprecated, renamed: "KuroformModeValues")
public typealias ShelfwakeModeValues = KuroformModeValues

@available(*, deprecated, renamed: "KuroformModeSet")
public typealias ShelfwakeModeSet = KuroformModeSet

@available(*, deprecated, renamed: "KuroformRGB")
public typealias ShelfwakeRGB = KuroformRGB

@available(*, deprecated, renamed: "KuroformSpacing")
public typealias ShelfwakeSpacing = KuroformSpacing

@available(*, deprecated, renamed: "KuroformRadius")
public typealias ShelfwakeRadius = KuroformRadius

@available(*, deprecated, renamed: "KuroformMotion")
public typealias ShelfwakeMotion = KuroformMotion

public extension KuroformRadius {
    @available(*, deprecated, renamed: "controlXs")
    static var xs: CGFloat { controlXs }

    @available(*, deprecated, renamed: "controlSm")
    static var sm: CGFloat { controlSm }

    @available(*, deprecated, renamed: "control")
    static var md: CGFloat { control }

    @available(*, deprecated, renamed: "workbenchCard")
    static var lg: CGFloat { workbenchCard }
}

public extension KuroformModeValues {
    @available(*, deprecated, message: "Use the 37-role KuroformModeValues initializer.")
    init(
        background: KuroformRGB,
        panel: KuroformRGB,
        surface: KuroformRGB,
        muted: KuroformRGB,
        elevated: KuroformRGB,
        foreground: KuroformRGB,
        mutedForeground: KuroformRGB,
        border: KuroformRGB,
        input: KuroformRGB,
        primary: KuroformRGB,
        primaryHover: KuroformRGB,
        primaryForeground: KuroformRGB,
        accent: KuroformRGB,
        accentForeground: KuroformRGB,
        ring: KuroformRGB,
        success: KuroformRGB,
        successForeground: KuroformRGB,
        warning: KuroformRGB,
        warningForeground: KuroformRGB,
        danger: KuroformRGB,
        dangerForeground: KuroformRGB,
        ai: KuroformRGB,
        aiForeground: KuroformRGB
    ) {
        self.init(
            background: background,
            panel: panel,
            surface: surface,
            muted: muted,
            elevated: elevated,
            foreground: foreground,
            mutedForeground: mutedForeground,
            border: border,
            borderStrong: input,
            input: input,
            primary: primary,
            primaryHover: primaryHover,
            primaryForeground: primaryForeground,
            primarySubtle: muted,
            accent: accent,
            accentHover: accent,
            accentForeground: accentForeground,
            accentSubtle: muted,
            ring: ring,
            success: success,
            successForeground: successForeground,
            successSubtle: muted,
            warning: warning,
            warningForeground: warningForeground,
            warningSubtle: muted,
            danger: danger,
            dangerHover: danger,
            dangerForeground: dangerForeground,
            dangerSubtle: muted,
            ai: ai,
            aiForeground: aiForeground,
            aiSubtle: muted,
            chart1: primary,
            chart2: accent,
            chart3: warning,
            chart4: ai,
            chart5: success
        )
    }
}

public extension KuroformPalette {
    @available(*, deprecated, message: "Use init(surfacePrefix:modes:) with KuroformModeSet.")
    init(
        surfacePrefix: String? = nil,
        light: KuroformModeValues,
        dark: KuroformModeValues,
        lightHighContrast: KuroformModeValues,
        darkHighContrast: KuroformModeValues
    ) {
        self.init(
            surfacePrefix: surfacePrefix,
            modes: KuroformModeSet(
                light: light,
                dark: dark,
                lightHighContrast: lightHighContrast,
                darkHighContrast: darkHighContrast
            )
        )
    }

    @available(*, deprecated, message: "Use resolveRGB(modes:keyPath:isDark:isHighContrast:).")
    // swiftlint:disable:next function_parameter_count
    static func resolveRGB(
        light: KuroformRGB,
        dark: KuroformRGB,
        lightHC: KuroformRGB,
        darkHC: KuroformRGB,
        isDark: Bool,
        isHighContrast: Bool
    ) -> KuroformRGB {
        switch (isDark, isHighContrast) {
        case (true, true): darkHC
        case (false, true): lightHC
        case (true, false): dark
        case (false, false): light
        }
    }
}

public extension EnvironmentValues {
    @available(*, deprecated, renamed: "kuroformSurface")
    var shelfwakeSurface: KuroformSurface {
        get { kuroformSurface }
        set { kuroformSurface = newValue }
    }
}

public extension Color {
    @available(*, deprecated, renamed: "kuroform")
    static var shelfwake: KuroformPalette { .oceanic }

    @available(*, deprecated, renamed: "kuroformSlate")
    static var shelfwakeSlate: KuroformPalette { .slate }
}

public extension View {
    @available(*, deprecated, renamed: "kuroformSurface(_:)")
    func shelfwakeSurface(_ surface: KuroformSurface) -> some View {
        kuroformSurface(surface)
    }

    @available(*, deprecated, renamed: "kuroformCard(elevated:cornerRadius:)")
    func shelfwakeCard(elevated: Bool = false, cornerRadius: CGFloat? = nil) -> some View {
        kuroformCard(elevated: elevated, cornerRadius: cornerRadius)
    }

    @available(*, deprecated, renamed: "kuroformMonospacedDigits()")
    func shelfwakeMonospacedDigits() -> some View {
        kuroformMonospacedDigits()
    }

    @available(*, deprecated, renamed: "kuroformDisplayText()")
    func shelfwakeDisplayText() -> some View {
        kuroformDisplayText()
    }

    @available(*, deprecated, renamed: "kuroformTint()")
    func shelfwakeTint() -> some View {
        kuroformTint()
    }
}
