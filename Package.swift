// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Kuroform",
    platforms: [
        .macOS(.v15),
        .iOS(.v18)
    ],
    products: [
        .library(
            name: "Kuroform",
            targets: ["Kuroform"]
        ),
        .library(
            name: "Shelfwake",
            targets: ["Shelfwake"]
        )
    ],
    targets: [
        .target(
            name: "Kuroform",
            resources: [
                .process("Resources")
            ]
        ),
        .target(
            name: "Shelfwake",
            dependencies: ["Kuroform"]
        ),
        .testTarget(
            name: "KuroformTests",
            dependencies: ["Kuroform", "Shelfwake"]
        )
    ]
)
