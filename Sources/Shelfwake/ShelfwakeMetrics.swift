import SwiftUI

public enum ShelfwakeSurface: String, CaseIterable, Sendable {
    case oceanic
    case slate
}

public enum ShelfwakeSpacing {
    public static let xxs: CGFloat = 4
    public static let xs: CGFloat = 8
    public static let sm: CGFloat = 12
    public static let md: CGFloat = 16
    public static let lg: CGFloat = 20
    public static let xl: CGFloat = 24
    public static let xxl: CGFloat = 32
}

public enum ShelfwakeRadius {
    public static let xs: CGFloat = 4
    public static let sm: CGFloat = 6
    public static let md: CGFloat = 8
    public static let lg: CGFloat = 12
    public static let card: CGFloat = 20
    public static let editorial: CGFloat = 28
}

public enum ShelfwakeMotion {
    public static let instant: TimeInterval = 0.10
    public static let fast: TimeInterval = 0.12
    public static let base: TimeInterval = 0.18
    public static let slow: TimeInterval = 0.26

    public static func calm(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : .easeOut(duration: base)
    }

    public static func completionSpring(reduceMotion: Bool) -> Animation? {
        reduceMotion ? .easeOut(duration: fast) : .spring(duration: 0.30, bounce: 0.15)
    }
}
