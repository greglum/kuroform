export interface ShelfwakeDesignLintOptions {
  button?: string
  dialogFooter?: string
  variantProp?: string
  primaryVariant?: string
  maxLabelChars?: number
  maxPrimaryPerRegion?: number
  cards?: readonly string[]
  cardClasses?: readonly string[]
  utilityWaiverProp?: string
  utilityWaiverClasses?: readonly string[]
  allowAiIcons?: readonly string[]
}

export interface ShelfwakeDesignLintPreset {
  cards?: readonly string[]
  cardClasses?: readonly string[]
  utilityWaiverProp?: string
  utilityWaiverClasses?: readonly string[]
  allowAiIcons?: readonly string[]
  labels?: Record<string, { max: number }>
  actions?: Record<string, { variantProp: string; primaryVariant: string; defaultVariant: string }>
  regions?: Record<
    string,
    { slot: string; actions: string[]; max: number; alternative: string }
  >
}

export declare function shelfwakeDesignLintPreset(
  options?: ShelfwakeDesignLintOptions,
): ShelfwakeDesignLintPreset
