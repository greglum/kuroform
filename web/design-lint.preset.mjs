/**
 * Recommended usage and rendered audit presets for @greglum/design-lint.
 * Pass the preset to createDesignLint or collectRenderedUsage.
 */
export function kuroformDesignLintPreset({
  button,
  buttons,
  dialogFooter,
  variantProp = 'variant',
  primaryVariant = 'primary',
  maxLabelChars = 35,
  maxPrimaryPerRegion = 1,
  cards,
  cardClasses = ['kf-card', 'kf-card-elevated', 'sw-card', 'sw-card-elevated', 'rounded-xl', 'rounded-lg'],
  utilityWaiverProp,
  utilityWaiverClasses,
  allowAiIcons,
} = {}) {
  const config = { cardClasses }
  if (cards !== undefined) config.cards = cards
  if (utilityWaiverProp !== undefined) config.utilityWaiverProp = utilityWaiverProp
  if (utilityWaiverClasses !== undefined) config.utilityWaiverClasses = utilityWaiverClasses
  if (allowAiIcons !== undefined) config.allowAiIcons = allowAiIcons
  if (buttons !== undefined) config.buttons = buttons

  const regionActions = button ? [button] : buttons
  if (button) {
    config.labels = { [button]: { max: maxLabelChars } }
    config.actions = {
      [button]: { variantProp, primaryVariant, defaultVariant: primaryVariant },
    }
  }
  if (dialogFooter && regionActions?.length) {
    config.regions = {
      [dialogFooter]: {
        slot: 'children',
        actions: regionActions,
        max: maxPrimaryPerRegion,
        alternative: 'the quiet or secondary button variant',
      },
    }
  }
  return config
}

export function kuroformRenderedAuditPreset({
  buttonSelector = '.kf-btn, .sw-btn',
  regionSelector = 'dialog footer, .kf-dialog-footer',
  primarySelector = '.kf-btn-primary, .sw-btn-primary',
  cardSelector = '.kf-card, .kf-card-elevated, .sw-card, .sw-card-elevated',
  pillSelector = '.kf-badge, .sw-badge',
  maxLabelChars = 35,
  maxPrimaryPerRegion = 1,
  maxPillsPerCard = 3,
  checkHeadingOrder = true,
} = {}) {
  return {
    labels: [{ selector: buttonSelector, max: maxLabelChars }],
    regions: [
      {
        name: 'action-region',
        selector: regionSelector,
        primary: primarySelector,
        max: maxPrimaryPerRegion,
      },
    ],
    maxPillsPerCard: {
      cardSelector,
      pillSelector,
      max: maxPillsPerCard,
    },
    checkHeadingOrder,
  }
}

/** @deprecated Use kuroformDesignLintPreset. */
export const shelfwakeDesignLintPreset = kuroformDesignLintPreset
