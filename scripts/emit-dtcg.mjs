import {
  apcaContrast,
  contrastRatio,
  hexToOklch,
  parseCssRgbColor,
  parseCssShadowList,
  srgbChannels,
  toKebab,
} from './lib/color.mjs'
import { MODES, MODE_FILE_SLUGS, ROLES, SURFACES, collectContrastMetrics } from './lib/validate.mjs'

const ROLE_DESCRIPTIONS = {
  background: 'Primary canvas background',
  panel: 'Sidebars, shelves, and recessed chrome',
  surface: 'Cards, inputs, dialogs, and list containers',
  muted: 'Quiet fills, chip surfaces, and subtle hover backgrounds',
  elevated: 'Floating popovers, elevated surfaces, and callouts',
  foreground: 'Primary body copy and headings',
  mutedForeground: 'Secondary labels, durations, and metadata',
  border: 'Quiet 1px structural hairlines',
  borderStrong: 'Reinforced structural border for high contrast and active dividers',
  input: 'Control and input field borders meeting non-text contrast',
  primary: 'Primary actions and active selection state',
  primaryHover: 'Hover state for primary interactive fills',
  primaryForeground: 'Text and icons on primary fills',
  primarySubtle: 'Tinted surface supporting primary ink and foreground copy',
  accent: 'Secondary emphasis, links, calendar blocks, and informational graphics',
  accentHover: 'Hover state for accent interactive fills',
  accentForeground: 'Text and icons on accent fills',
  accentSubtle: 'Tinted surface for informational banners and callouts',
  ring: 'Keyboard focus indicator outline',
  success: 'Verified pass states and positive completion cues',
  successForeground: 'Text and icons on solid success fills',
  successSubtle: 'Tinted surface for success callouts and subtle badges',
  warning: 'Caution states, carry counts, and schedule overruns',
  warningForeground: 'Text and icons on solid warning fills',
  warningSubtle: 'Tinted surface for warning callouts and subtle badges',
  danger: 'Destructive actions, errors, and live recording indicators',
  dangerHover: 'Hover state for destructive buttons',
  dangerForeground: 'Text and icons on solid danger fills',
  dangerSubtle: 'Tinted surface for error alerts and subtle badges',
  ai: 'Audit cues strictly reserved for machine-authored mutations',
  aiForeground: 'Text and icons on solid AI audit fills',
  aiSubtle: 'Tinted surface for agent attribution callouts and badges',
  chart1: 'Primary series in coastal visualizations',
  chart2: 'Secondary series in coastal visualizations',
  chart3: 'Caution or threshold series in visualizations',
  chart4: 'Agent-attributed series in visualizations',
  chart5: 'Warm contrast series for categorical charts',
}

function splitCssFamily(value) {
  return value.split(',').map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
}

function buildCoreTokens(source) {
  const space = {}
  for (const [k, v] of Object.entries(source.space)) {
    space[k] = { $type: 'dimension', $value: { value: v, unit: 'px' } }
  }
  const radius = {}
  for (const [k, v] of Object.entries(source.radius)) {
    radius[k] = { $type: 'dimension', $value: { value: v, unit: 'px' } }
  }
  const border = {}
  for (const [k, v] of Object.entries(source.border)) {
    border[toKebab(k)] = { $type: 'dimension', $value: { value: v, unit: 'px' } }
  }
  const fontFamily = {
    display: { $type: 'fontFamily', $value: splitCssFamily(source.typography.display) },
    ui: { $type: 'fontFamily', $value: splitCssFamily(source.typography.ui) },
    prose: { $type: 'fontFamily', $value: splitCssFamily(source.typography.prose) },
    mono: { $type: 'fontFamily', $value: splitCssFamily(source.typography.mono) },
  }
  const fontWeight = {}
  for (const [k, v] of Object.entries(source.typography.weights)) {
    fontWeight[k] = { $type: 'fontWeight', $value: v }
  }
  const regularScale = new Set(['xs', 'sm', 'base', 'display'])
  const typeScale = {}
  for (const [k, entry] of Object.entries(source.typography.scale)) {
    const lsPx = Number(((entry.letterSpacingEm ?? 0) * entry.sizePx).toFixed(3))
    typeScale[k] = {
      $type: 'typography',
      $value: {
        fontFamily: k === 'display' ? '{fontFamily.display}' : '{fontFamily.ui}',
        fontSize: { value: entry.sizePx, unit: 'px' },
        fontWeight: regularScale.has(k) ? '{fontWeight.regular}' : '{fontWeight.semibold}',
        lineHeight: entry.lineHeight,
        letterSpacing: { value: lsPx, unit: 'px' },
      },
    }
  }
  const duration = {
    instant: { $type: 'duration', $value: { value: source.motion.durationInstantMs, unit: 'ms' } },
    fast: { $type: 'duration', $value: { value: source.motion.durationFastMs, unit: 'ms' } },
    base: { $type: 'duration', $value: { value: source.motion.durationBaseMs, unit: 'ms' } },
    slow: { $type: 'duration', $value: { value: source.motion.durationSlowMs, unit: 'ms' } },
  }
  const cubicBezier = {
    calm: { $type: 'cubicBezier', $value: source.motion.easeCalm },
    out: { $type: 'cubicBezier', $value: source.motion.easeOut },
  }
  const density = {}
  for (const [mode, entry] of Object.entries(source.density)) {
    density[mode] = {}
    for (const [k, v] of Object.entries(entry)) {
      density[mode][toKebab(k)] = { $type: 'dimension', $value: { value: v, unit: 'px' } }
    }
  }
  const breakpoint = {}
  for (const [k, v] of Object.entries(source.breakpoints)) {
    breakpoint[k] = { $type: 'dimension', $value: { value: v, unit: 'px' } }
  }
  const zIndex = {}
  for (const [k, v] of Object.entries(source.zIndex)) {
    zIndex[k] = { $type: 'number', $value: v }
  }
  const toDtcgColor = (c) => ({
    colorSpace: 'srgb',
    components: [c.r / 255, c.g / 255, c.b / 255],
    alpha: c.alpha,
  })
  const toDtcgShadow = (cssShadow, description) => ({
    $type: 'shadow',
    $description: description,
    $value: parseCssShadowList(cssShadow).map((layer) => ({
      color: toDtcgColor(layer.color),
      offsetX: { value: layer.x, unit: 'px' },
      offsetY: { value: layer.y, unit: 'px' },
      blur: { value: layer.blur, unit: 'px' },
      spread: { value: layer.spread, unit: 'px' },
      ...(layer.inset ? { inset: true } : {}),
    })),
  })

  const shadow = {
    light: {
      sm: toDtcgShadow(source.elevation.light.sm, 'Light mode small card elevation (Oceanic only; Slate stays flat)'),
      md: toDtcgShadow(source.elevation.light.md, 'Light mode medium elevation for popovers and Oceanic elevated cards'),
      lg: toDtcgShadow(source.elevation.light.lg, 'Light mode modal and dialog elevation'),
    },
    dark: {
      sm: toDtcgShadow(source.elevation.dark.sm, 'Dark mode small inset hairline and ambient depth (never on cards)'),
      md: toDtcgShadow(source.elevation.dark.md, 'Dark mode medium elevation for popovers'),
      lg: toDtcgShadow(source.elevation.dark.lg, 'Dark mode modal and dialog elevation'),
    },
  }
  const scrim = {
    light: { $type: 'color', $value: toDtcgColor(parseCssRgbColor(source.elevation.light.scrim)) },
    dark: { $type: 'color', $value: toDtcgColor(parseCssRgbColor(source.elevation.dark.scrim)) },
  }

  return {
    $description: 'Kuroform core scale, typography, motion, density, and layout tokens (W3C DTCG 2025.10)',
    space,
    radius,
    border,
    fontFamily,
    fontWeight,
    typeScale,
    duration,
    cubicBezier,
    density,
    breakpoint,
    zIndex,
    shadow,
    scrim,
  }
}

function buildResolver() {
  return {
    name: 'Kuroform Design Tokens Resolver',
    version: '2025.10',
    description: 'Resolves Kuroform surface, color scheme, and contrast combinations into concrete DTCG tokens.',
    sets: {
      core: {
        sources: [{ $ref: './core.tokens.json' }],
      },
      oceanicLight: { sources: [{ $ref: './oceanic.light.tokens.json' }] },
      oceanicDark: { sources: [{ $ref: './oceanic.dark.tokens.json' }] },
      oceanicLightHc: { sources: [{ $ref: './oceanic.light-hc.tokens.json' }] },
      oceanicDarkHc: { sources: [{ $ref: './oceanic.dark-hc.tokens.json' }] },
      slateLight: { sources: [{ $ref: './slate.light.tokens.json' }] },
      slateDark: { sources: [{ $ref: './slate.dark.tokens.json' }] },
      slateLightHc: { sources: [{ $ref: './slate.light-hc.tokens.json' }] },
      slateDarkHc: { sources: [{ $ref: './slate.dark-hc.tokens.json' }] },
    },
    modifiers: {
      appearance: {
        description: 'Explicit surface, color scheme, and contrast combination.',
        default: 'oceanic-light',
        contexts: {
          'oceanic-light': [{ $ref: '#/sets/oceanicLight' }],
          'oceanic-dark': [{ $ref: '#/sets/oceanicDark' }],
          'oceanic-light-hc': [{ $ref: '#/sets/oceanicLightHc' }],
          'oceanic-dark-hc': [{ $ref: '#/sets/oceanicDarkHc' }],
          'slate-light': [{ $ref: '#/sets/slateLight' }],
          'slate-dark': [{ $ref: '#/sets/slateDark' }],
          'slate-light-hc': [{ $ref: '#/sets/slateLightHc' }],
          'slate-dark-hc': [{ $ref: '#/sets/slateDarkHc' }],
        },
      },
    },
    resolutionOrder: [
      { $ref: '#/sets/core' },
      { $ref: '#/modifiers/appearance' },
    ],
  }
}

function buildManifest(source) {
  const accessibility = {}
  for (const surface of SURFACES) {
    accessibility[surface] = {}
    for (const mode of MODES) {
      const p = source.surfaces[surface][mode]
      const metrics = collectContrastMetrics(p, mode.includes('HighContrast'))
      accessibility[surface][mode] = {
        minTextContrastWcag: metrics.minTextContrastWcag,
        minControlContrastWcag: metrics.minControlContrastWcag,
        apcaBodyOnSurface: apcaContrast(p.foreground, p.surface),
        apcaMutedOnSurface: apcaContrast(p.mutedForeground, p.surface),
        apcaPrimaryButton: apcaContrast(p.primaryForeground, p.primary),
      }
    }
  }
  return {
    meta: source.meta,
    roles: ROLES,
    surfaces: SURFACES,
    modes: MODES,
    accessibility,
    tokens: source,
  }
}

export function buildDtcgOutputs(source) {
  const files = new Map()
  files.set('tokens/dist/core.tokens.json', JSON.stringify(buildCoreTokens(source), null, 2) + '\n')
  files.set('tokens/dist/kuroform.resolver.json', JSON.stringify(buildResolver(), null, 2) + '\n')
  files.set('tokens/dist/manifest.json', JSON.stringify(buildManifest(source), null, 2) + '\n')

  for (const surfaceName of SURFACES) {
    const modes = source.surfaces[surfaceName]
    for (const mode of MODES) {
      const doc = {}
      for (const role of ROLES) {
        const hex = modes[mode][role]
        doc[toKebab(role)] = {
          $type: 'color',
          $description: ROLE_DESCRIPTIONS[role],
          $value: {
            colorSpace: 'srgb',
            components: srgbChannels(hex),
            hex,
          },
          $extensions: {
            'com.greglum.kuroform': {
              oklch: hexToOklch(hex),
            },
          },
        }
      }
      files.set(
        `tokens/dist/${surfaceName}.${MODE_FILE_SLUGS[mode]}.tokens.json`,
        JSON.stringify(doc, null, 2) + '\n',
      )
    }
  }
  return files
}
