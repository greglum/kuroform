export { tokens } from './tokens.js'
export type { ShelfwakeColors, ShelfwakeSurfaceModes, ShelfwakeTokens } from './tokens.js'

export type ShelfwakeSurface = 'oceanic' | 'slate'
export type ShelfwakeTheme = 'light' | 'dark' | 'system'
export type ShelfwakeDensity = 'comfortable' | 'compact'

export interface ShelfwakeThemeOptions {
  surface?: ShelfwakeSurface
  theme?: ShelfwakeTheme
  density?: ShelfwakeDensity
}

export interface ShelfwakeThemeState {
  surface: ShelfwakeSurface
  theme: ShelfwakeTheme
  density: ShelfwakeDensity
}

export declare const SURFACES: readonly ShelfwakeSurface[]
export declare const THEMES: readonly ShelfwakeTheme[]
export declare const DENSITIES: readonly ShelfwakeDensity[]

export declare function applyShelfwakeTheme(
  target?: Element | null,
  options?: ShelfwakeThemeOptions,
): void

export declare function readShelfwakeTheme(target?: Element | null): ShelfwakeThemeState
