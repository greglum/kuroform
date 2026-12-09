import SwiftUI

private struct ShelfwakeSurfaceKey: EnvironmentKey {
    static let defaultValue: ShelfwakeSurface = .oceanic
}

public extension EnvironmentValues {
    var shelfwakeSurface: ShelfwakeSurface {
        get { self[ShelfwakeSurfaceKey.self] }
        set { self[ShelfwakeSurfaceKey.self] = newValue }
    }
}

public extension ShelfwakePalette {
    static func palette(for surface: ShelfwakeSurface) -> ShelfwakePalette {
        switch surface {
        case .oceanic: .oceanic
        case .slate: .slate
        }
    }
}

public extension Color {
    static var shelfwake: ShelfwakePalette { .oceanic }
    static var shelfwakeSlate: ShelfwakePalette { .slate }
}

private struct ShelfwakeCardModifier: ViewModifier {
    @Environment(\.shelfwakeSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    let elevated: Bool
    let cornerRadius: CGFloat

    func body(content: Content) -> some View {
        let palette = ShelfwakePalette.palette(for: surface)
        let fill = palette.color(elevated ? \.elevated : \.surface, colorScheme: colorScheme, contrast: contrast)
        content
            .padding(ShelfwakeSpacing.md)
            .background(fill, in: RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .shadow(
                color: colorScheme == .light ? Color.black.opacity(0.04) : .clear,
                radius: colorScheme == .light ? 8 : 0,
                y: colorScheme == .light ? 2 : 0
            )
    }
}

private struct ShelfwakeTintModifier: ViewModifier {
    @Environment(\.shelfwakeSurface) private var surface
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast

    func body(content: Content) -> some View {
        let palette = ShelfwakePalette.palette(for: surface)
        content.tint(palette.color(\.primary, colorScheme: colorScheme, contrast: contrast))
    }
}

public extension View {
    func shelfwakeSurface(_ surface: ShelfwakeSurface) -> some View {
        environment(\.shelfwakeSurface, surface)
    }

    func shelfwakeCard(elevated: Bool = false, cornerRadius: CGFloat = ShelfwakeRadius.card) -> some View {
        modifier(ShelfwakeCardModifier(elevated: elevated, cornerRadius: cornerRadius))
    }

    func shelfwakeMonospacedDigits() -> some View {
        monospacedDigit()
    }

    func shelfwakeDisplayText() -> some View {
        fontDesign(.rounded)
    }

    func shelfwakeTint() -> some View {
        modifier(ShelfwakeTintModifier())
    }
}
