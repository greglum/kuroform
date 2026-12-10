import SwiftUI

private struct KuroformSurfaceKey: EnvironmentKey {
    static let defaultValue: KuroformSurface = .oceanic
}

private struct KuroformDensityKey: EnvironmentKey {
    static let defaultValue: KuroformDensity = .comfortable
}

public extension EnvironmentValues {
    var kuroformSurface: KuroformSurface {
        get { self[KuroformSurfaceKey.self] }
        set { self[KuroformSurfaceKey.self] = newValue }
    }

    var kuroformDensity: KuroformDensity {
        get { self[KuroformDensityKey.self] }
        set { self[KuroformDensityKey.self] = newValue }
    }
}

public extension KuroformPalette {
    static func palette(for surface: KuroformSurface) -> KuroformPalette {
        switch surface {
        case .oceanic: .oceanic
        case .slate: .slate
        }
    }
}

public extension Color {
    static var kuroform: KuroformPalette { .oceanic }
    static var kuroformSlate: KuroformPalette { .slate }
}

/// Pure, testable card layout and surface contract rules shared by Kuroform views.
public enum KuroformCardStyle {
    public static func cornerRadius(for surface: KuroformSurface, override: CGFloat? = nil) -> CGFloat {
        if let override { return override }
        switch surface {
        case .oceanic: return KuroformRadius.card
        case .slate: return KuroformRadius.workbenchCard
        }
    }

    public static func showsShadow(surface: KuroformSurface, colorScheme: ColorScheme) -> Bool {
        surface == .oceanic && colorScheme == .light
    }

    public static func padding(for density: KuroformDensity) -> CGFloat {
        density.cardPadding
    }

    public static func usesStrongBorder(
        surface: KuroformSurface,
        contrast: ColorSchemeContrast,
        elevated: Bool
    ) -> Bool {
        contrast == .increased || (surface == .slate && elevated)
    }
}

public enum KuroformButtonRole: Sendable {
    case primary
    case secondary
    case quiet
    case danger
}

public enum KuroformBadgeTone: Sendable {
    case neutral
    case primary
    case accent
    case success
    case warning
    case danger
    case ai
}

private struct KuroformCardModifier: ViewModifier {
    @Environment(\.kuroformSurface) private var surface
    @Environment(\.kuroformDensity) private var density
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    let elevated: Bool
    let cornerRadius: CGFloat?

    func body(content: Content) -> some View {
        let palette = KuroformPalette.palette(for: surface)
        let radius = KuroformCardStyle.cornerRadius(for: surface, override: cornerRadius)
        let fill = palette.color(elevated ? \.elevated : \.surface, colorScheme: colorScheme, contrast: contrast)
        let strokeKey: KeyPath<KuroformModeValues, KuroformRGB> = KuroformCardStyle.usesStrongBorder(
            surface: surface,
            contrast: contrast,
            elevated: elevated
        ) ? \.borderStrong : \.border
        let strokeColor = palette.color(strokeKey, colorScheme: colorScheme, contrast: contrast)
        let hasShadow = KuroformCardStyle.showsShadow(surface: surface, colorScheme: colorScheme)
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)

        content
            .padding(KuroformCardStyle.padding(for: density))
            .background(fill, in: shape)
            .overlay(shape.strokeBorder(strokeColor, lineWidth: KuroformBorder.hairline))
            .shadow(
                color: hasShadow ? Color.black.opacity(elevated ? 0.08 : 0.04) : .clear,
                radius: hasShadow ? (elevated ? 12 : 8) : 0,
                y: hasShadow ? (elevated ? 4 : 2) : 0
            )
    }
}

private struct KuroformTintModifier: ViewModifier {
    @Environment(\.kuroformSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast

    func body(content: Content) -> some View {
        let palette = KuroformPalette.palette(for: surface)
        content.tint(palette.color(\.primary, colorScheme: colorScheme, contrast: contrast))
    }
}

public struct KuroformButtonStyle: ButtonStyle {
    @Environment(\.kuroformSurface) private var surface
    @Environment(\.kuroformDensity) private var density
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var isEnabled
    public let role: KuroformButtonRole

    public init(role: KuroformButtonRole = .secondary) {
        self.role = role
    }

    public func makeBody(configuration: Configuration) -> some View {
        let palette = KuroformPalette.palette(for: surface)
        let colors = resolvedColors(palette: palette, isPressed: configuration.isPressed)
        let shape = RoundedRectangle(cornerRadius: KuroformRadius.control, style: .continuous)

        return configuration.label
            .font(.body.weight(.medium))
            .padding(.vertical, density.controlVerticalPadding)
            .padding(.horizontal, density.controlHorizontalPadding)
            .foregroundStyle(colors.foreground)
            .background(colors.background, in: shape)
            .overlay(shape.strokeBorder(colors.border, lineWidth: KuroformBorder.hairline))
            .opacity(isEnabled ? 1 : 0.55)
    }

    private func resolvedColors(
        palette: KuroformPalette,
        isPressed: Bool
    ) -> (background: Color, foreground: Color, border: Color) {
        let resolve = { (path: KeyPath<KuroformModeValues, KuroformRGB>) in
            palette.color(path, colorScheme: colorScheme, contrast: contrast)
        }
        switch role {
        case .primary:
            let bg = resolve(isPressed ? \.primaryHover : \.primary)
            return (bg, resolve(\.primaryForeground), bg)
        case .secondary:
            let bg = resolve(isPressed ? \.muted : \.surface)
            return (bg, resolve(\.foreground), resolve(\.input))
        case .quiet:
            let bg = isPressed ? resolve(\.muted) : Color.clear
            return (bg, resolve(\.mutedForeground), Color.clear)
        case .danger:
            let bg = resolve(isPressed ? \.dangerHover : \.danger)
            return (bg, resolve(\.dangerForeground), bg)
        }
    }
}

public struct KuroformBadge: View {
    @Environment(\.kuroformSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    private let text: String
    private let tone: KuroformBadgeTone
    private let solid: Bool

    public init(_ text: String, tone: KuroformBadgeTone = .neutral, solid: Bool = false) {
        self.text = text
        self.tone = tone
        self.solid = solid
    }

    public var body: some View {
        let palette = KuroformPalette.palette(for: surface)
        let pair = badgePair(palette: palette)
        Text(text)
            .font(.caption.weight(.medium))
            .padding(.vertical, 3)
            .padding(.horizontal, 8)
            .foregroundStyle(pair.foreground)
            .background(pair.background, in: Capsule())
    }

    private func badgePair(palette: KuroformPalette) -> (background: Color, foreground: Color) {
        let keys = badgeKeyPaths()
        return (
            palette.color(keys.bg, colorScheme: colorScheme, contrast: contrast),
            palette.color(keys.fg, colorScheme: colorScheme, contrast: contrast)
        )
    }

    private func badgeKeyPaths() -> (
        bg: KeyPath<KuroformModeValues, KuroformRGB>,
        fg: KeyPath<KuroformModeValues, KuroformRGB>
    ) {
        if tone == .neutral { return (\.muted, \.foreground) }
        return solid ? solidBadgePaths() : subtleBadgePaths()
    }

    private func solidBadgePaths() -> (
        bg: KeyPath<KuroformModeValues, KuroformRGB>,
        fg: KeyPath<KuroformModeValues, KuroformRGB>
    ) {
        switch tone {
        case .neutral: return (\.muted, \.foreground)
        case .primary: return (\.primary, \.primaryForeground)
        case .accent: return (\.accent, \.accentForeground)
        case .success: return (\.success, \.successForeground)
        case .warning: return (\.warning, \.warningForeground)
        case .danger: return (\.danger, \.dangerForeground)
        case .ai: return (\.ai, \.aiForeground)
        }
    }

    private func subtleBadgePaths() -> (
        bg: KeyPath<KuroformModeValues, KuroformRGB>,
        fg: KeyPath<KuroformModeValues, KuroformRGB>
    ) {
        switch tone {
        case .neutral: return (\.muted, \.foreground)
        case .primary: return (\.primarySubtle, \.primary)
        case .accent: return (\.accentSubtle, \.accent)
        case .success: return (\.successSubtle, \.success)
        case .warning: return (\.warningSubtle, \.warning)
        case .danger: return (\.dangerSubtle, \.danger)
        case .ai: return (\.aiSubtle, \.ai)
        }
    }
}

public extension View {
    func kuroformSurface(_ surface: KuroformSurface) -> some View {
        environment(\.kuroformSurface, surface)
    }

    func kuroformDensity(_ density: KuroformDensity) -> some View {
        environment(\.kuroformDensity, density)
    }

    func kuroformCard(elevated: Bool = false, cornerRadius: CGFloat? = nil) -> some View {
        modifier(KuroformCardModifier(elevated: elevated, cornerRadius: cornerRadius))
    }

    func kuroformMonospacedDigits() -> some View {
        monospacedDigit()
    }

    func kuroformDisplayText() -> some View {
        fontDesign(.rounded)
    }

    func kuroformTint() -> some View {
        modifier(KuroformTintModifier())
    }
}
