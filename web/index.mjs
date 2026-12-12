import { tokens } from './tokens.mjs'

export { tokens }

export const SURFACES = Object.freeze(['oceanic', 'slate'])
export const THEMES = Object.freeze(['light', 'dark', 'system'])
export const CONTRASTS = Object.freeze(['normal', 'more', 'system'])
export const DENSITIES = Object.freeze(['comfortable', 'compact'])
export const APPEARANCES = Object.freeze(['light', 'dark', 'lightHighContrast', 'darkHighContrast'])

const STORAGE_KEY_PATTERN = /^[a-zA-Z0-9._:-]{1,64}$/
const SCRIPT_ESCAPE_MAP = { '<': '\\u003C', '>': '\\u003E', '/': '\\u002F', '\u2028': '\\u2028', '\u2029': '\\u2029' }

function isRootElement(el) {
  return typeof document !== 'undefined' && el === document.documentElement
}

function setOrClear(el, attr, value, defaultVal, validValues, label, isRoot) {
  if (value === undefined) return
  if (value === null || value === '' || (isRoot && value === defaultVal)) {
    el.removeAttribute(attr)
  } else if (validValues.includes(value)) {
    el.setAttribute(attr, value)
  } else {
    throw new RangeError(`Unsupported Kuroform ${label}: ${String(value)}`)
  }
}

export function applyKuroformTheme(target, options = {}) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) return
  const isRoot = target == null || isRootElement(el)
  const { surface, theme, contrast, density, syncDarkClass = false } = options
  if (typeof syncDarkClass !== 'boolean') {
    throw new RangeError(`Unsupported Kuroform syncDarkClass: ${String(syncDarkClass)}`)
  }
  setOrClear(el, 'data-surface', surface, 'oceanic', SURFACES, 'surface', isRoot)
  if (theme !== undefined) {
    el.removeAttribute('data-kuroform-theme')
    el.removeAttribute('data-shelfwake-theme')
    el.classList?.remove('design-theme-light', 'design-theme-dark')
  }
  setOrClear(el, 'data-theme', theme, 'system', THEMES, 'theme', isRoot)
  setOrClear(el, 'data-contrast', contrast, 'system', CONTRASTS, 'contrast', isRoot)
  setOrClear(el, 'data-density', density, 'comfortable', DENSITIES, 'density', isRoot)
  if (syncDarkClass && el.classList) {
    const effectiveTheme = theme === undefined ? readKuroformTheme(el).theme : theme
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = effectiveTheme === 'dark' || (effectiveTheme !== 'light' && prefersDark)
    el.classList.toggle('dark', isDark)
  }
}

export function readKuroformTheme(target) {
  const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (!el) {
    return { surface: 'oceanic', theme: 'system', contrast: 'system', density: 'comfortable' }
  }
  const rawSurface = el.getAttribute('data-surface')
  const rawTheme =
    el.getAttribute('data-theme') ??
    el.getAttribute('data-kuroform-theme') ??
    el.getAttribute('data-shelfwake-theme') ??
    (el.classList?.contains('design-theme-dark')
      ? 'dark'
      : el.classList?.contains('design-theme-light')
        ? 'light'
        : null)
  const rawContrast = el.getAttribute('data-contrast')
  const rawDensity = el.getAttribute('data-density')
  return {
    surface: rawSurface === 'slate' ? 'slate' : 'oceanic',
    theme: rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system',
    contrast: rawContrast === 'normal' || rawContrast === 'more' ? rawContrast : 'system',
    density: rawDensity === 'compact' ? 'compact' : 'comfortable',
  }
}

export function resolveKuroformAppearance(state = {}, media = {}) {
  const theme = state.theme ?? 'system'
  const contrast = state.contrast ?? 'system'
  const isDark = theme === 'dark' || (theme !== 'light' && Boolean(media.prefersDark))
  const isHC = contrast === 'more' || (contrast !== 'normal' && Boolean(media.prefersHighContrast))
  if (isDark && isHC) return 'darkHighContrast'
  if (!isDark && isHC) return 'lightHighContrast'
  if (isDark) return 'dark'
  return 'light'
}

export function getKuroformPalette(surface = 'oceanic', appearance = 'light') {
  if (!SURFACES.includes(surface)) {
    throw new RangeError(`Unsupported Kuroform surface: ${String(surface)}`)
  }
  if (!APPEARANCES.includes(appearance)) {
    throw new RangeError(`Unsupported Kuroform appearance: ${String(appearance)}`)
  }
  return Object.freeze({ ...tokens.surfaces[surface][appearance] })
}

export function watchKuroformSystem(onChange, win = typeof window !== 'undefined' ? window : null) {
  if (!win || typeof win.matchMedia !== 'function') return () => {}
  const darkMq = win.matchMedia('(prefers-color-scheme: dark)')
  const contrastMq = win.matchMedia('(prefers-contrast: more)')
  const motionMq = win.matchMedia('(prefers-reduced-motion: reduce)')
  const notify = () =>
    onChange({
      prefersDark: darkMq.matches,
      prefersHighContrast: contrastMq.matches,
      prefersReducedMotion: motionMq.matches,
    })
  const attach = (mq) =>
    mq?.addEventListener ? mq.addEventListener('change', notify) : mq?.addListener?.(notify)
  const detach = (mq) =>
    mq?.removeEventListener ? mq.removeEventListener('change', notify) : mq?.removeListener?.(notify)
  attach(darkMq)
  attach(contrastMq)
  attach(motionMq)
  return () => {
    detach(darkMq)
    detach(contrastMq)
    detach(motionMq)
  }
}

export function createKuroformInitScript({
  storageKey = 'kuroform-theme',
  defaultSurface = 'oceanic',
  defaultTheme = 'system',
  defaultContrast = 'system',
  defaultDensity = 'comfortable',
  syncDarkClass = false,
} = {}) {
  if (typeof storageKey !== 'string' || !STORAGE_KEY_PATTERN.test(storageKey)) {
    throw new RangeError(`Invalid storageKey: ${String(storageKey)}`)
  }
  if (!SURFACES.includes(defaultSurface)) {
    throw new RangeError(`Unsupported defaultSurface: ${String(defaultSurface)}`)
  }
  if (!THEMES.includes(defaultTheme)) {
    throw new RangeError(`Unsupported defaultTheme: ${String(defaultTheme)}`)
  }
  if (!CONTRASTS.includes(defaultContrast)) {
    throw new RangeError(`Unsupported defaultContrast: ${String(defaultContrast)}`)
  }
  if (!DENSITIES.includes(defaultDensity)) {
    throw new RangeError(`Unsupported defaultDensity: ${String(defaultDensity)}`)
  }
  if (typeof syncDarkClass !== 'boolean') {
    throw new RangeError(`Unsupported syncDarkClass: ${String(syncDarkClass)}`)
  }
  const cfg = JSON.stringify({
    storageKey,
    defaultSurface,
    defaultTheme,
    defaultContrast,
    defaultDensity,
    syncDarkClass,
  }).replace(/[<>/\u2028\u2029]/g, (ch) => SCRIPT_ESCAPE_MAP[ch])
  return `(() => {var c=${cfg};var d=document.documentElement;var s={};try{var raw=localStorage.getItem(c.storageKey);var p=raw?JSON.parse(raw):null;if(p&&typeof p==='object')s=p;}catch(_){}var sf=s.surface==='slate'||s.surface==='oceanic'?s.surface:c.defaultSurface;var th=s.theme==='light'||s.theme==='dark'||s.theme==='system'?s.theme:c.defaultTheme;var ct=s.contrast==='normal'||s.contrast==='more'||s.contrast==='system'?s.contrast:c.defaultContrast;var dn=s.density==='compact'||s.density==='comfortable'?s.density:c.defaultDensity;if(sf==='slate')d.setAttribute('data-surface','slate');else d.removeAttribute('data-surface');if(th!=='system')d.setAttribute('data-theme',th);else d.removeAttribute('data-theme');if(ct!=='system')d.setAttribute('data-contrast',ct);else d.removeAttribute('data-contrast');if(dn==='compact')d.setAttribute('data-density','compact');else d.removeAttribute('data-density');if(c.syncDarkClass&&d.classList){var dk=th==='dark'||(th==='system'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches);d.classList.toggle('dark',dk);}})();`
}

/** @deprecated Use applyKuroformTheme. */
export const applyShelfwakeTheme = applyKuroformTheme

/** @deprecated Use readKuroformTheme. */
export const readShelfwakeTheme = readKuroformTheme
