/**
 * Recommended usage preset for @greglum/design-lint.
 * Pass the preset to createDesignLint and enable the rules in your linter config.
 */
export function shelfwakeDesignLintPreset({
  button,
  dialogFooter,
  variantProp = 'variant',
  primaryVariant = 'primary',
  maxLabelChars = 35,
  maxPrimaryPerRegion = 1,
  cards,
  cardClasses = ['sw-card', 'sw-card-elevated', 'rounded-card'],
  utilityWaiverProp,
  utilityWaiverClasses,
  allowAiIcons,
} = {}) {
  const config = { cards, cardClasses, utilityWaiverProp, utilityWaiverClasses, allowAiIcons }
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
