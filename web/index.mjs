export { tokens } from './tokens.mjs'

export const SURFACES = ['oceanic', 'slate']
export const THEMES = ['light', 'dark', 'system']
export const DENSITIES = ['comfortable', 'compact']

export function applyShelfwakeTheme(target, options = {}) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) return
  const { surface, theme, density } = options
  if (surface !== undefined) {
    if (surface === 'oceanic' || !surface) {
      el.removeAttribute('data-surface')
    } else if (SURFACES.includes(surface)) {
      el.setAttribute('data-surface', surface)
    } else {
      throw new RangeError(`Unsupported Shelfwake surface: ${surface}`)
    }
  }
  if (theme !== undefined) {
    if (theme === 'system' || !theme) {
      el.removeAttribute('data-theme')
    } else if (theme === 'light' || theme === 'dark') {
      el.setAttribute('data-theme', theme)
    } else {
      throw new RangeError(`Unsupported Shelfwake theme: ${theme}`)
    }
  }
  if (density !== undefined) {
    if (density === 'comfortable' || !density) {
      el.removeAttribute('data-density')
    } else if (density === 'compact') {
      el.setAttribute('data-density', density)
    } else {
      throw new RangeError(`Unsupported Shelfwake density: ${density}`)
    }
  }
}

export function readShelfwakeTheme(target) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) return { surface: 'oceanic', theme: 'system', density: 'comfortable' }
  const rawSurface = el.getAttribute('data-surface')
  const rawTheme = el.getAttribute('data-theme')
  const rawDensity = el.getAttribute('data-density')
  return {
    surface: rawSurface === 'slate' ? 'slate' : 'oceanic',
    theme: rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system',
    density: rawDensity === 'compact' ? 'compact' : 'comfortable',
  }
}
