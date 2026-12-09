/**
 * Recommended usage preset for @greglum/design-lint.
 * Spread or pass options to createDesignLint({ ...shelfwakeDesignLintPreset({ button: '...' }) }).
 */
export function shelfwakeDesignLintPreset({
  button,
  dialogFooter,
  variantProp = 'variant',
  primaryVariant = 'primary',
  maxLabelChars = 35,
  maxPrimaryPerRegion = 1,
} = {}) {
  const config = {}
  if (button) {
    config.labels = { [button]: { max: maxLabelChars } }
    config.actions = {
      [button]: { variantProp, primaryVariant, defaultVariant: primaryVariant },
    }
    if (dialogFooter) {
      config.regions = {
        [dialogFooter]: {
          slot: 'children',
          actions: [button],
          max: maxPrimaryPerRegion,
          alternative: 'the quiet or secondary button variant',
        },
      }
    }
  }
  return config
}
