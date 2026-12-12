//! Zero-dependency, `#![no_std]` design tokens for the Kuroform design system.
#![no_std]
#![forbid(unsafe_code)]

pub mod generated_palettes;
pub mod generated_scales;

pub use generated_palettes::{OCEANIC, SLATE};
pub use generated_scales::{
    DENSITY_COMFORTABLE, DENSITY_COMPACT, DensityMetrics, border, motion, radius, space,
};

/// Single sRGB color token with hex integer (GPUI `gpui::rgb(token.hex)` ready), CSS string, and channels.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ColorToken {
    pub name: &'static str,
    pub hex_str: &'static str,
    pub hex: u32,
    pub rgb: [u8; 3],
    pub srgb: [f32; 3],
}

/// Complete 37-role semantic palette for one surface appearance mode.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Palette {
    pub background: ColorToken,
    pub panel: ColorToken,
    pub surface: ColorToken,
    pub muted: ColorToken,
    pub elevated: ColorToken,
    pub foreground: ColorToken,
    pub muted_foreground: ColorToken,
    pub border: ColorToken,
    pub border_strong: ColorToken,
    pub input: ColorToken,
    pub primary: ColorToken,
    pub primary_hover: ColorToken,
    pub primary_foreground: ColorToken,
    pub primary_subtle: ColorToken,
    pub accent: ColorToken,
    pub accent_hover: ColorToken,
    pub accent_foreground: ColorToken,
    pub accent_subtle: ColorToken,
    pub ring: ColorToken,
    pub success: ColorToken,
    pub success_foreground: ColorToken,
    pub success_subtle: ColorToken,
    pub warning: ColorToken,
    pub warning_foreground: ColorToken,
    pub warning_subtle: ColorToken,
    pub danger: ColorToken,
    pub danger_hover: ColorToken,
    pub danger_foreground: ColorToken,
    pub danger_subtle: ColorToken,
    pub ai: ColorToken,
    pub ai_foreground: ColorToken,
    pub ai_subtle: ColorToken,
    pub chart1: ColorToken,
    pub chart2: ColorToken,
    pub chart3: ColorToken,
    pub chart4: ColorToken,
    pub chart5: ColorToken,
}

/// Four-appearance palette bundle for a single surface (`Oceanic` or `Slate`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SurfaceSet {
    pub light: Palette,
    pub dark: Palette,
    pub light_high_contrast: Palette,
    pub dark_high_contrast: Palette,
}

/// Curated Kuroform surface identity.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Surface {
    Oceanic,
    Slate,
}

/// Supported luminance and accessibility contrast modes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Appearance {
    Light,
    Dark,
    LightHighContrast,
    DarkHighContrast,
}

/// Returns the four-mode set for a surface in `O(1)` time.
#[must_use]
pub const fn surface_set(surface: Surface) -> &'static SurfaceSet {
    match surface {
        Surface::Oceanic => &OCEANIC,
        Surface::Slate => &SLATE,
    }
}

/// Returns the exact semantic palette for a `(Surface, Appearance)` pair in `O(1)` time.
#[must_use]
pub const fn palette(surface: Surface, appearance: Appearance) -> &'static Palette {
    let set = surface_set(surface);
    match appearance {
        Appearance::Light => &set.light,
        Appearance::Dark => &set.dark,
        Appearance::LightHighContrast => &set.light_high_contrast,
        Appearance::DarkHighContrast => &set.dark_high_contrast,
    }
}

fn linearize(channel: f64) -> f64 {
    if channel <= 0.04045 {
        channel / 12.92
    } else {
        let base = (channel + 0.055) / 1.055;
        // Approximate base^2.4 via range-reduced natural log and 28-term exp series in pure no_std.
        pow_2_4(base)
    }
}

// High-precision e^(2.4 * ln(x)) in pure `#![no_std]` arithmetic without `std::f64::powf`.
fn pow_2_4(value: f64) -> f64 {
    if value <= 0.0 {
        return 0.0;
    }
    let mut mantissa = value;
    let mut exponent = 0_i32;
    while mantissa >= 2.0 {
        mantissa *= 0.5;
        exponent += 1;
    }
    while mantissa < 1.0 {
        mantissa *= 2.0;
        exponent -= 1;
    }
    let ratio = (mantissa - 1.0) / (mantissa + 1.0);
    let ratio_sq = ratio * ratio;
    let mut ln_sum = ratio;
    let mut ln_term = ratio;
    let mut odd_denom = 3_u32;
    while odd_denom <= 23 {
        ln_term *= ratio_sq;
        ln_sum += ln_term / f64::from(odd_denom);
        odd_denom += 2;
    }
    let ln_value = 2.0 * ln_sum + f64::from(exponent) * core::f64::consts::LN_2;
    let scaled = 2.4 * ln_value;
    let mut exp_sum = 1.0;
    let mut exp_term = 1.0;
    let mut step = 1_u32;
    while step <= 28 {
        exp_term *= scaled / f64::from(step);
        exp_sum += exp_term;
        step += 1;
    }
    exp_sum
}

/// Computes WCAG 2.2 relative luminance for a `ColorToken`.
#[must_use]
pub fn relative_luminance(token: ColorToken) -> f64 {
    let r = linearize(f64::from(token.rgb[0]) / 255.0);
    let g = linearize(f64::from(token.rgb[1]) / 255.0);
    let b = linearize(f64::from(token.rgb[2]) / 255.0);
    0.2126 * r + 0.7152 * g + 0.0722 * b
}

/// Computes WCAG 2.2 contrast ratio between two `ColorToken` entries (`1.0`..`21.0`).
#[must_use]
pub fn contrast_ratio(lhs: ColorToken, rhs: ColorToken) -> f64 {
    let l1 = relative_luminance(lhs);
    let l2 = relative_luminance(rhs);
    let (hi, lo) = if l1 > l2 { (l1, l2) } else { (l2, l1) };
    (hi + 0.05) / (lo + 0.05)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn canonical_colors_and_hex_channels_match() {
        let light = palette(Surface::Oceanic, Appearance::Light);
        assert_eq!(light.background.hex, 0x00F7_F5ED);
        assert_eq!(light.background.rgb, [0xF7, 0xF5, 0xED]);
        assert_eq!(light.primary.hex, 0x0017_6359);
        assert_eq!(palette(Surface::Slate, Appearance::Dark).primary.hex, 0x006C_D6CC);
    }

    #[test]
    fn all_eight_modes_meet_wcag_aa_and_aaa_high_contrast() {
        let surfaces = [Surface::Oceanic, Surface::Slate];
        let modes = [
            (Appearance::Light, 4.5, 3.0, false),
            (Appearance::Dark, 4.5, 3.0, false),
            (Appearance::LightHighContrast, 7.0, 4.5, true),
            (Appearance::DarkHighContrast, 7.0, 4.5, true),
        ];
        for surface in surfaces {
            for (appearance, text_min, ctrl_min, is_hc) in modes {
                let p = palette(surface, appearance);
                let grounds = [p.background, p.panel, p.surface, p.muted, p.elevated];
                let inks = [
                    p.foreground,
                    p.muted_foreground,
                    p.primary,
                    p.accent,
                    p.success,
                    p.warning,
                    p.danger,
                    p.ai,
                ];
                for bg in grounds {
                    for fg in inks {
                        assert!(contrast_ratio(fg, bg) >= text_min);
                    }
                    assert!(contrast_ratio(p.input, bg) >= ctrl_min);
                    assert!(contrast_ratio(p.ring, bg) >= ctrl_min);
                }
                if is_hc {
                    assert!(contrast_ratio(p.border_strong, p.surface) >= ctrl_min);
                }
                for (fg, bg) in [
                    (p.primary_foreground, p.primary),
                    (p.primary_foreground, p.primary_hover),
                    (p.accent_foreground, p.accent),
                    (p.accent_foreground, p.accent_hover),
                    (p.success_foreground, p.success),
                    (p.warning_foreground, p.warning),
                    (p.danger_foreground, p.danger),
                    (p.danger_foreground, p.danger_hover),
                    (p.ai_foreground, p.ai),
                ] {
                    assert!(contrast_ratio(fg, bg) >= text_min);
                }
                for (ink, subtle) in [
                    (p.primary, p.primary_subtle),
                    (p.accent, p.accent_subtle),
                    (p.success, p.success_subtle),
                    (p.warning, p.warning_subtle),
                    (p.danger, p.danger_subtle),
                    (p.ai, p.ai_subtle),
                ] {
                    assert!(contrast_ratio(p.foreground, subtle) >= text_min);
                    assert!(contrast_ratio(ink, subtle) >= text_min);
                }
                for chart in [p.chart1, p.chart2, p.chart3, p.chart4, p.chart5] {
                    assert!(contrast_ratio(chart, p.background) >= ctrl_min);
                    assert!(contrast_ratio(chart, p.surface) >= ctrl_min);
                }
            }
        }
    }

    #[test]
    fn scale_and_density_constants_match_contract() {
        assert_eq!(space::S4, 16);
        assert_eq!(space::S10, 40);
        assert_eq!(border::HAIRLINE, 1);
        assert_eq!(radius::LG, 12);
        assert_eq!(DENSITY_COMFORTABLE.card_pad_px, 16);
        assert_eq!(DENSITY_COMPACT.card_pad_px, 12);
        assert_eq!(DENSITY_COMFORTABLE.control_height_px, 36);
        assert_eq!(DENSITY_COMPACT.control_height_px, 32);
        assert_eq!(DENSITY_COMFORTABLE.table_head_height_px, 40);
        assert_eq!(DENSITY_COMPACT.table_head_height_px, 32);
        assert_eq!(DENSITY_COMFORTABLE.table_cell_pad_y_px, 12);
        assert_eq!(DENSITY_COMPACT.table_cell_pad_y_px, 8);
        assert_eq!(motion::DURATION_BASE_MS, 180);
    }
}
