// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Shelfwake",
    platforms: [
        .macOS(.v15),
        .iOS(.v18),
    ],
    products: [
        .library(
            name: "Shelfwake",
            targets: ["Shelfwake"]
        )
    ],
    targets: [
        .target(
            name: "Shelfwake",
            resources: [
                .process("Resources")
            ]
        ),
        .testTarget(
            name: "ShelfwakeTests",
            dependencies: ["Shelfwake"]
        ),
    ]
)
