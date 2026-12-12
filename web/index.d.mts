export { tokens } from './tokens.mjs'
export type {
  KuroformColors,
  KuroformDensitySpec,
  KuroformSurfaceModes,
  KuroformTokens,
  KuroformTypeScaleSpec,
} from './tokens.mjs'

export type KuroformSurface = 'oceanic' | 'slate'
export type KuroformTheme = 'light' | 'dark' | 'system'
export type KuroformContrast = 'normal' | 'more' | 'system'
export type KuroformDensity = 'comfortable' | 'compact'
export type KuroformAppearance = 'light' | 'dark' | 'lightHighContrast' | 'darkHighContrast'

export interface KuroformThemeOptions {
  surface?: KuroformSurface | null | ''
  theme?: KuroformTheme | null | ''
  contrast?: KuroformContrast | null | ''
  density?: KuroformDensity | null | ''
  syncDarkClass?: boolean
}

export interface KuroformThemeState {
  surface: KuroformSurface
  theme: KuroformTheme
  contrast: KuroformContrast
  density: KuroformDensity
}

export interface KuroformSystemMedia {
  prefersDark?: boolean
  prefersHighContrast?: boolean
  prefersReducedMotion?: boolean
}

export interface KuroformInitScriptOptions {
  storageKey?: string
  defaultSurface?: KuroformSurface
  defaultTheme?: KuroformTheme
  defaultContrast?: KuroformContrast
  defaultDensity?: KuroformDensity
  syncDarkClass?: boolean
}

export declare const SURFACES: readonly KuroformSurface[]
export declare const THEMES: readonly KuroformTheme[]
export declare const CONTRASTS: readonly KuroformContrast[]
export declare const DENSITIES: readonly KuroformDensity[]
export declare const APPEARANCES: readonly KuroformAppearance[]

export declare function applyKuroformTheme(
  target?: Element | null,
  options?: KuroformThemeOptions,
): void

export declare function readKuroformTheme(target?: Element | null): KuroformThemeState

export declare function resolveKuroformAppearance(
  state?: Partial<KuroformThemeState>,
  media?: KuroformSystemMedia,
): KuroformAppearance

export declare function getKuroformPalette(
  surface?: KuroformSurface,
  appearance?: KuroformAppearance,
): Readonly<import('./tokens.mjs').KuroformColors>

export declare function watchKuroformSystem(
  onChange: (media: Required<KuroformSystemMedia>) => void,
  win?: Pick<Window, 'matchMedia'> | null,
): () => void

export declare function createKuroformInitScript(
  options?: KuroformInitScriptOptions,
): string

/** @deprecated Use KuroformSurface. */
export type ShelfwakeSurface = KuroformSurface
/** @deprecated Use KuroformTheme. */
export type ShelfwakeTheme = KuroformTheme
/** @deprecated Use KuroformDensity. */
export type ShelfwakeDensity = KuroformDensity
/** @deprecated Use applyKuroformTheme. */
export declare const applyShelfwakeTheme: typeof applyKuroformTheme
/** @deprecated Use readKuroformTheme. */
export declare const readShelfwakeTheme: typeof readKuroformTheme
