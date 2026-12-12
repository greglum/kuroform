import assert from 'node:assert/strict'
import { contrastRatio, parseCssRgbColor, parseCssShadowList } from './color.mjs'

export const SURFACES = ['oceanic', 'slate']
export const MODES = ['light', 'dark', 'lightHighContrast', 'darkHighContrast']
export const MODE_FILE_SLUGS = {
  light: 'light',
  dark: 'dark',
  lightHighContrast: 'light-hc',
  darkHighContrast: 'dark-hc',
}

export const ROLES = [
  'background',
  'panel',
  'surface',
  'muted',
  'elevated',
  'foreground',
  'mutedForeground',
  'border',
  'borderStrong',
  'input',
  'primary',
  'primaryHover',
  'primaryForeground',
  'primarySubtle',
  'accent',
  'accentHover',
  'accentForeground',
  'accentSubtle',
  'ring',
  'success',
  'successForeground',
  'successSubtle',
  'warning',
  'warningForeground',
  'warningSubtle',
  'danger',
  'dangerHover',
  'dangerForeground',
  'dangerSubtle',
  'ai',
  'aiForeground',
  'aiSubtle',
  'chart1',
  'chart2',
  'chart3',
  'chart4',
  'chart5',
]

const GROUNDS = ['background', 'panel', 'surface', 'muted', 'elevated']
const INK_ROLES = [
  'foreground',
  'mutedForeground',
  'primary',
  'accent',
  'success',
  'warning',
  'danger',
  'ai',
]
const CONTROL_ROLES = ['input', 'ring']
const CHART_ROLES = ['chart1', 'chart2', 'chart3', 'chart4', 'chart5']
const PAIR_ROLES = [
  ['primaryForeground', 'primary'],
  ['primaryForeground', 'primaryHover'],
  ['accentForeground', 'accent'],
  ['accentForeground', 'accentHover'],
  ['successForeground', 'success'],
  ['warningForeground', 'warning'],
  ['dangerForeground', 'danger'],
  ['dangerForeground', 'dangerHover'],
  ['aiForeground', 'ai'],
]
const SUBTLE_PAIRS = [
  ['primary', 'primarySubtle'],
  ['accent', 'accentSubtle'],
  ['success', 'successSubtle'],
  ['warning', 'warningSubtle'],
  ['danger', 'dangerSubtle'],
  ['ai', 'aiSubtle'],
]

const SPACE_KEYS = ['0', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16']
const RADIUS_KEYS = ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'editorial', 'pill']
const SCALE_KEYS = ['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', 'display']
const BREAKPOINT_KEYS = ['sm', 'md', 'lg', 'xl']
const ZINDEX_KEYS = ['base', 'sticky', 'popover', 'modal', 'toast']

function assertU16(value, label, min = 0) {
  assert.ok(
    Number.isInteger(value) && value >= min && value <= 65535,
    `${label} must be an integer in ${min}..65535`,
  )
}

function validateNonColorTokens(source) {
  assert.ok(source && typeof source === 'object', 'Token source must be an object')
  assert.ok(source.meta && typeof source.meta === 'object', 'Missing meta section')
  assert.match(source.meta.version ?? '', /^\d+\.\d+\.\d+$/, 'meta.version must be semver')
  assert.match(source.meta.prefix ?? '', /^[a-z][a-z0-9-]*$/, 'meta.prefix must be lowercase slug')

  for (const key of SPACE_KEYS) assertU16(source.space?.[key], `space.${key}`)
  for (const key of RADIUS_KEYS) assertU16(source.radius?.[key], `radius.${key}`)
  assertU16(source.border?.hairline, 'border.hairline', 1)
  assertU16(source.border?.focusWidth, 'border.focusWidth', 2)
  assertU16(source.border?.focusOffset, 'border.focusOffset', 0)

  const densityMins = [
    ['fontSizeBodyPx', 10],
    ['rowPadYPx', 0],
    ['cardPadPx', 4],
    ['controlPadYPx', 2],
    ['controlPadXPx', 4],
    ['controlHeightPx', 24],
    ['tableHeadHeightPx', 20],
    ['tableCellPadYPx', 2],
  ]
  for (const density of ['comfortable', 'compact']) {
    const entry = source.density?.[density]
    assert.ok(entry, `Missing density.${density}`)
    for (const [field, min] of densityMins) {
      assertU16(entry[field], `density.${density}.${field}`, min)
    }
  }

  const typo = source.typography
  assert.ok(typo && typeof typo === 'object', 'Missing typography section')
  for (const familyKey of ['display', 'ui', 'prose', 'mono']) {
    assert.ok(typeof typo[familyKey] === 'string' && typo[familyKey].trim().length > 0, `typography.${familyKey} must be non-empty string`)
  }
  for (const weightKey of ['regular', 'medium', 'semibold', 'bold']) {
    const w = typo.weights?.[weightKey]
    assert.ok(Number.isInteger(w) && w >= 100 && w <= 900, `typography.weights.${weightKey} must be integer in 100..900`)
  }
  for (const scaleKey of SCALE_KEYS) {
    const entry = typo.scale?.[scaleKey]
    assert.ok(entry && typeof entry === 'object', `Missing typography.scale.${scaleKey}`)
    assert.ok(typeof entry.sizePx === 'number' && Number.isFinite(entry.sizePx) && entry.sizePx > 0, `typography.scale.${scaleKey}.sizePx must be > 0`)
    assert.ok(typeof entry.lineHeight === 'number' && Number.isFinite(entry.lineHeight) && entry.lineHeight > 0, `typography.scale.${scaleKey}.lineHeight must be > 0`)
    if (entry.letterSpacingEm !== undefined) {
      assert.ok(typeof entry.letterSpacingEm === 'number' && Number.isFinite(entry.letterSpacingEm), `typography.scale.${scaleKey}.letterSpacingEm must be finite`)
    }
  }

  for (const key of ['durationInstantMs', 'durationFastMs', 'durationBaseMs', 'durationSlowMs']) {
    assertU16(source.motion?.[key], `motion.${key}`)
  }
  for (const easeKey of ['easeCalm', 'easeOut']) {
    const curve = source.motion?.[easeKey]
    assert.ok(Array.isArray(curve) && curve.length === 4, `motion.${easeKey} must have 4 control points`)
    for (const num of curve) assert.ok(typeof num === 'number' && Number.isFinite(num), `Invalid point in ${easeKey}`)
    assert.ok(curve[0] >= 0 && curve[0] <= 1 && curve[2] >= 0 && curve[2] <= 1, `motion.${easeKey} x1/x2 must be in [0, 1]`)
  }

  for (const mode of ['light', 'dark']) {
    const elev = source.elevation?.[mode]
    assert.ok(elev && elev.sm && elev.md && elev.lg && elev.scrim, `Missing elevation.${mode} layers`)
    parseCssShadowList(elev.sm)
    parseCssShadowList(elev.md)
    parseCssShadowList(elev.lg)
    parseCssRgbColor(elev.scrim)
  }

  for (const bp of BREAKPOINT_KEYS) assertU16(source.breakpoints?.[bp], `breakpoints.${bp}`, 1)
  for (const z of ZINDEX_KEYS) assertU16(source.zIndex?.[z], `zIndex.${z}`, 0)
}

export function collectContrastMetrics(palette, isHC) {
  const textMin = isHC ? 7.0 : 4.5
  const ctrlMin = isHC ? 4.5 : 3.0
  const textEntries = []
  const controlEntries = []

  for (const bg of GROUNDS) {
    for (const fg of INK_ROLES) textEntries.push({ fg, bg, ratio: contrastRatio(palette[fg], palette[bg]) })
    for (const ctrl of CONTROL_ROLES) controlEntries.push({ fg: ctrl, bg, ratio: contrastRatio(palette[ctrl], palette[bg]) })
  }
  if (isHC) {
    for (const bg of ['background', 'panel', 'surface']) {
      controlEntries.push({ fg: 'borderStrong', bg, ratio: contrastRatio(palette.borderStrong, palette[bg]) })
    }
  }
  for (const [fg, bg] of PAIR_ROLES) {
    textEntries.push({ fg, bg, ratio: contrastRatio(palette[fg], palette[bg]) })
  }
  for (const [ink, subtleBg] of SUBTLE_PAIRS) {
    for (const fg of ['foreground', ink]) {
      textEntries.push({ fg, bg: subtleBg, ratio: contrastRatio(palette[fg], palette[subtleBg]) })
    }
  }
  for (const chartRole of CHART_ROLES) {
    for (const bg of ['background', 'surface']) {
      controlEntries.push({ fg: chartRole, bg, ratio: contrastRatio(palette[chartRole], palette[bg]) })
    }
  }

  return {
    textMin,
    ctrlMin,
    minTextContrastWcag: Number(Math.min(...textEntries.map((e) => e.ratio)).toFixed(2)),
    minControlContrastWcag: Number(Math.min(...controlEntries.map((e) => e.ratio)).toFixed(2)),
    textEntries,
    controlEntries,
  }
}

export function validateSource(source) {
  validateNonColorTokens(source)
  assert.ok(source.surfaces && typeof source.surfaces === 'object', 'Missing surfaces map')

  for (const surfaceName of SURFACES) {
    const modes = source.surfaces[surfaceName]
    assert.ok(modes, `Missing surface: ${surfaceName}`)
    for (const mode of MODES) {
      const palette = modes[mode]
      assert.ok(palette, `Missing ${surfaceName}.${mode}`)
      for (const role of ROLES) {
        assert.match(
          palette[role] ?? '',
          /^#[0-9a-f]{6}$/i,
          `Invalid hex for ${surfaceName}.${mode}.${role}: ${palette[role]}`,
        )
      }
      const isHC = mode.includes('HighContrast')
      const metrics = collectContrastMetrics(palette, isHC)
      for (const entry of metrics.textEntries) {
        assert.ok(
          entry.ratio >= metrics.textMin,
          `${surfaceName}.${mode}: ${entry.fg} (${palette[entry.fg]}) on ${entry.bg} (${palette[entry.bg]}) is ${entry.ratio.toFixed(2)}:1 < ${metrics.textMin}:1`,
        )
      }
      for (const entry of metrics.controlEntries) {
        assert.ok(
          entry.ratio >= metrics.ctrlMin,
          `${surfaceName}.${mode}: ${entry.fg} (${palette[entry.fg]}) on ${entry.bg} (${palette[entry.bg]}) is ${entry.ratio.toFixed(2)}:1 < ${metrics.ctrlMin}:1`,
        )
      }
    }
  }
}
