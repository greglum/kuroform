export interface KuroformDesignLintOptions {
  button?: string
  buttons?: readonly string[]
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

export interface KuroformDesignLintPreset {
  cards?: readonly string[]
  buttons?: readonly string[]
  cardClasses: readonly string[]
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

export interface KuroformRenderedAuditOptions {
  buttonSelector?: string
  regionSelector?: string
  primarySelector?: string
  cardSelector?: string
  pillSelector?: string
  maxLabelChars?: number
  maxPrimaryPerRegion?: number
  maxPillsPerCard?: number
  checkHeadingOrder?: boolean
}

export interface KuroformRenderedAuditPreset {
  labels: Array<{ selector: string; max: number }>
  regions: Array<{ name: string; selector: string; primary: string; max: number }>
  maxPillsPerCard: { cardSelector: string; pillSelector: string; max: number }
  checkHeadingOrder: boolean
}

export declare function kuroformDesignLintPreset(
  options?: KuroformDesignLintOptions,
): KuroformDesignLintPreset

export declare function kuroformRenderedAuditPreset(
  options?: KuroformRenderedAuditOptions,
): KuroformRenderedAuditPreset

/** @deprecated Use KuroformDesignLintOptions. */
export type ShelfwakeDesignLintOptions = KuroformDesignLintOptions
/** @deprecated Use KuroformDesignLintPreset. */
export type ShelfwakeDesignLintPreset = KuroformDesignLintPreset
/** @deprecated Use kuroformDesignLintPreset. */
export declare const shelfwakeDesignLintPreset: typeof kuroformDesignLintPreset
