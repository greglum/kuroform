# Porting Kuroform to Rust, GPUI, and Tauri

## 1. Add the Crate

In `Cargo.toml` (path dependency or git dependency):

```toml
[dependencies]
kuroform-tokens = { git = "https://github.com/greglum/kuroform.git", tag = "v0.2.0" }
# Or for monorepo / local sibling checkouts:
# kuroform-tokens = { path = "../kuroform/crates/kuroform-tokens" }
```

`kuroform-tokens` is `#![no_std]`, enforces `#![forbid(unsafe_code)]`, and pulls in zero third-party crates.

## 2. GPUI Integration

Every `ColorToken` exposes `hex: u32` (`0x00RRGGBB`, matching `gpui::rgb(u32)`), `rgb: [u8; 3]`, `srgb: [f32; 3]`, and `hex_str: &'static str`:

```rust
use kuroform_tokens::{palette, Appearance, Surface, space, radius};

pub struct GpuiTheme {
    pub background: u32,
    pub surface: u32,
    pub foreground: u32,
    pub border: u32,
    pub primary: u32,
    pub card_radius_px: u16,
    pub card_pad_px: u16,
}

impl GpuiTheme {
    pub const fn slate_dark() -> Self {
        let p = palette(Surface::Slate, Appearance::Dark);
        Self {
            background: p.background.hex,
            surface: p.surface.hex,
            foreground: p.foreground.hex,
            border: p.border.hex,
            primary: p.primary.hex,
            card_radius_px: radius::LG,
            card_pad_px: space::S4,
        }
    }
}
```

## 3. Tauri Desktop Apps

1. Use `kuroform-tokens` in `src-tauri` for native tray menus, window background colors before WebView paint, or terminal/export palettes.
2. Import `@greglum/kuroform/css` and `@greglum/kuroform/components.css` in the WebView frontend so native and web surfaces share identical sRGB hex values.
