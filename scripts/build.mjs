import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildSwiftOutputs } from './emit-swift.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SOURCE_PATH = resolve(ROOT, 'tokens', 'source.json')
const ROLES = [
  'background',
  'panel',
  'surface',
  'muted',
  'elevated',
  'foreground',
  'mutedForeground',
  'border',
  'input',
  'primary',
  'primaryHover',
  'primaryForeground',
  'accent',
  'accentForeground',
  'ring',
  'success',
  'successForeground',
  'warning',
  'warningForeground',
  'danger',
  'dangerForeground',
  'ai',
  'aiForeground',
]
const MODES = ['light', 'dark', 'lightHighContrast', 'darkHighContrast']
const MODE_FILE_SLUGS = {
  light: 'light',
  dark: 'dark',
  lightHighContrast: 'light-hc',
  darkHighContrast: 'dark-hc',
}

const toKebab = (s) => s.replace(/([A-Z])/g, '-$1').toLowerCase()
const srgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
const luminance = (hex) => {
  const [r, g, b] = srgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

function validateSource(source) {
  for (const [surfaceName, modes] of Object.entries(source.surfaces)) {
    for (const mode of MODES) {
      const palette = modes[mode]
      assert.ok(palette, `Missing ${surfaceName}.${mode}`)
      for (const role of ROLES) {
        assert.match(palette[role] ?? '', /^#[0-9a-f]{6}$/i, `Invalid hex for ${surfaceName}.${mode}.${role}`)
      }
      const hc = mode.includes('HighContrast')
      const textMin = hc ? 7.0 : 4.5
      const ctrlMin = hc ? 4.5 : 3.0
      for (const bg of ['background', 'panel', 'surface', 'muted', 'elevated']) {
        for (const fg of ['foreground', 'mutedForeground', 'primary', 'accent', 'success', 'warning', 'danger', 'ai']) {
          const ratio = contrast(palette[fg], palette[bg])
          assert.ok(
            ratio >= textMin,
            `${surfaceName}.${mode}: ${fg} (${palette[fg]}) on ${bg} (${palette[bg]}) is ${ratio.toFixed(2)}:1 < ${textMin}:1`,
          )
        }
        for (const ctrl of ['input', 'ring']) {
          const ratio = contrast(palette[ctrl], palette[bg])
          assert.ok(
            ratio >= ctrlMin,
            `${surfaceName}.${mode}: ${ctrl} (${palette[ctrl]}) on ${bg} (${palette[bg]}) is ${ratio.toFixed(2)}:1 < ${ctrlMin}:1`,
          )
        }
      }
      for (const [fg, bg] of [
        ['primaryForeground', 'primary'],
        ['primaryForeground', 'primaryHover'],
        ['accentForeground', 'accent'],
        ['successForeground', 'success'],
        ['warningForeground', 'warning'],
        ['dangerForeground', 'danger'],
        ['aiForeground', 'ai'],
      ]) {
        const ratio = contrast(palette[fg], palette[bg])
        assert.ok(
          ratio >= textMin,
          `${surfaceName}.${mode}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1 < ${textMin}:1`,
        )
      }
    }
  }
}

function buildDtcgTokens(source) {
  const files = new Map()
  for (const [surfaceName, modes] of Object.entries(source.surfaces)) {
    for (const mode of MODES) {
      const doc = {}
      for (const role of ROLES) {
        const hex = modes[mode][role]
        doc[toKebab(role)] = {
          $type: 'color',
          $value: { colorSpace: 'srgb', components: srgb(hex), hex },
        }
      }
      files.set(`tokens/dist/${surfaceName}.${MODE_FILE_SLUGS[mode]}.tokens.json`, JSON.stringify(doc, null, 2) + '\n')
    }
  }
  return files
}

function formatColorVars(palette) {
  const groups = [
    ['background', 'panel', 'surface', 'muted', 'elevated'],
    ['foreground', 'mutedForeground', 'border', 'input', 'ring'],
    ['primary', 'primaryHover', 'primaryForeground'],
    ['accent', 'accentForeground'],
    ['success', 'successForeground', 'warning', 'warningForeground'],
    ['danger', 'dangerForeground', 'ai', 'aiForeground'],
  ]
  return groups
    .map((g) => '  ' + g.map((r) => `--sw-${toKebab(r)}: ${palette[r]};`).join(' '))
    .join('\n')
}

function buildSemanticAliases() {
  const aliases = [
    ['background', 'background'],
    ['panel', 'panel'],
    ['surface', 'surface'],
    ['card', 'surface'],
    ['muted', 'muted'],
    ['elevated', 'elevated'],
    ['foreground', 'foreground'],
    ['muted-foreground', 'muted-foreground'],
    ['border', 'border'],
    ['input', 'input'],
    ['primary', 'primary'],
    ['primary-hover', 'primary-hover'],
    ['primary-foreground', 'primary-foreground'],
    ['accent', 'accent'],
    ['accent-foreground', 'accent-foreground'],
    ['ring', 'ring'],
    ['success', 'success'],
    ['success-foreground', 'success-foreground'],
    ['warning', 'warning'],
    ['warning-foreground', 'warning-foreground'],
    ['danger', 'danger'],
    ['danger-foreground', 'danger-foreground'],
    ['destructive', 'danger'],
    ['destructive-foreground', 'danger-foreground'],
    ['ai', 'ai'],
    ['ai-foreground', 'ai-foreground'],
  ]
  return aliases.map(([alias, role]) => `  --${alias}: var(--sw-${role});`).join('\n')
}

function buildCss(source) {
  const o = source.surfaces.oceanic
  const s = source.surfaces.slate
  const { space, radius, motion, typography } = source
  const LIGHT = ':is([data-theme="light"], [data-shelfwake-theme="light"], .design-theme-light)'
  const DARK = ':is([data-theme="dark"], [data-shelfwake-theme="dark"], .design-theme-dark)'
  const lightShadows = [
    '  --sw-shadow-sm: 0 1px 2px rgb(17 41 35 / 0.04), 0 2px 8px -2px rgb(17 41 35 / 0.05);',
    '  --sw-shadow-md: 0 2px 4px rgb(17 41 35 / 0.05), 0 12px 32px -12px rgb(17 41 35 / 0.14);',
  ].join('\n')
  const darkShadows = [
    '  --sw-shadow-sm: inset 0 1px 0 rgb(255 255 255 / 0.05), 0 2px 6px -2px rgb(0 0 0 / 0.45);',
    '  --sw-shadow-md: inset 0 1px 0 rgb(255 255 255 / 0.07), 0 14px 32px -12px rgb(0 0 0 / 0.65);',
  ].join('\n')

  const scaleLines = [
    ...Object.entries(space).map(([k, v]) => `  --sw-space-${k}: ${v}px;`),
    ...Object.entries(radius).map(([k, v]) => `  --sw-radius-${k}: ${v}px;`),
    `  --sw-duration-instant: ${motion.durationInstantMs}ms;`,
    `  --sw-duration-fast: ${motion.durationFastMs}ms;`,
    `  --sw-duration-base: ${motion.durationBaseMs}ms;`,
    `  --sw-duration-slow: ${motion.durationSlowMs}ms;`,
    `  --sw-ease-calm: ${motion.easeCalm};`,
    `  --sw-ease-out: ${motion.easeOut};`,
    `  --sw-font-display: ${typography.display};`,
    `  --sw-font-ui: ${typography.ui};`,
    `  --sw-font-prose: ${typography.prose};`,
    `  --sw-font-mono: ${typography.mono};`,
    '  --sw-font-size-body: 14px;',
    '  --sw-row-pad-y: 5px;',
    '  --sw-card-pad: 14px;',
  ].join('\n')

  return [
    '/* Generated by scripts/build.mjs from tokens/source.json. Do not hand-edit. */',
    ':root, [data-surface], [data-theme], [data-shelfwake-theme], .design-theme-light, .design-theme-dark {',
    buildSemanticAliases(),
    '}',
    ':root {',
    scaleLines,
    lightShadows,
    '}',
    '[data-density="compact"] {',
    '  --sw-font-size-body: 13px;',
    '  --sw-row-pad-y: 3px;',
    '  --sw-card-pad: 10px;',
    '}',
    '@media (prefers-color-scheme: dark) {',
    `  :root:where(:not(${LIGHT})) {`,
    darkShadows,
    '  }',
    '}',
    `${DARK} {`,
    darkShadows,
    '}',
    `${LIGHT} {`,
    lightShadows,
    '}',
    `/* Oceanic surface (default) */`,
    ':root, [data-surface="oceanic"] {',
    '  color-scheme: light;',
    formatColorVars(o.light),
    '}',
    '@media (prefers-color-scheme: dark) {',
    `  :root:where(:not(${LIGHT})), [data-surface="oceanic"]:where(:not(${LIGHT})) {`,
    '    color-scheme: dark;',
    formatColorVars(o.dark),
    '  }',
    '}',
    `${DARK}, ${DARK} [data-surface="oceanic"]:where(:not(${LIGHT})) {`,
    '  color-scheme: dark;',
    formatColorVars(o.dark),
    '}',
    `${LIGHT}, ${LIGHT} [data-surface="oceanic"]:where(:not(${DARK})), [data-surface="oceanic"]${LIGHT} {`,
    '  color-scheme: light;',
    formatColorVars(o.light),
    '}',
    '@media (prefers-contrast: more) {',
    '  :root, [data-surface="oceanic"] {',
    '    color-scheme: light;',
    formatColorVars(o.lightHighContrast),
    '  }',
    '  @media (prefers-color-scheme: dark) {',
    `    :root:where(:not(${LIGHT})), [data-surface="oceanic"]:where(:not(${LIGHT})) {`,
    '      color-scheme: dark;',
    formatColorVars(o.darkHighContrast),
    '    }',
    '  }',
    `  ${DARK}, ${DARK} [data-surface="oceanic"]:where(:not(${LIGHT})) {`,
    '    color-scheme: dark;',
    formatColorVars(o.darkHighContrast),
    '  }',
    `  ${LIGHT}, ${LIGHT} [data-surface="oceanic"]:where(:not(${DARK})), [data-surface="oceanic"]${LIGHT} {`,
    '    color-scheme: light;',
    formatColorVars(o.lightHighContrast),
    '  }',
    '}',
    '/* Slate surface */',
    '[data-surface="slate"] {',
    '  color-scheme: light;',
    formatColorVars(s.light),
    '}',
    '@media (prefers-color-scheme: dark) {',
    `  [data-surface="slate"]:where(:not(${LIGHT})) {`,
    '    color-scheme: dark;',
    formatColorVars(s.dark),
    '  }',
    '}',
    `[data-surface="slate"]${DARK}, ${DARK} [data-surface="slate"]:where(:not(${LIGHT})), [data-surface="slate"] ${DARK}:where(:not([data-surface="oceanic"])) {`,
    '  color-scheme: dark;',
    formatColorVars(s.dark),
    '}',
    `[data-surface="slate"]${LIGHT}, ${LIGHT} [data-surface="slate"]:where(:not(${DARK})), [data-surface="slate"] ${LIGHT}:where(:not([data-surface="oceanic"])) {`,
    '  color-scheme: light;',
    formatColorVars(s.light),
    '}',
    '@media (prefers-contrast: more) {',
    '  [data-surface="slate"] {',
    '    color-scheme: light;',
    formatColorVars(s.lightHighContrast),
    '  }',
    '  @media (prefers-color-scheme: dark) {',
    `    [data-surface="slate"]:where(:not(${LIGHT})) {`,
    '      color-scheme: dark;',
    formatColorVars(s.darkHighContrast),
    '    }',
    '  }',
    `  [data-surface="slate"]${DARK}, ${DARK} [data-surface="slate"]:where(:not(${LIGHT})), [data-surface="slate"] ${DARK}:where(:not([data-surface="oceanic"])) {`,
    '    color-scheme: dark;',
    formatColorVars(s.darkHighContrast),
    '  }',
    `  [data-surface="slate"]${LIGHT}, ${LIGHT} [data-surface="slate"]:where(:not(${DARK})), [data-surface="slate"] ${LIGHT}:where(:not([data-surface="oceanic"])) {`,
    '    color-scheme: light;',
    formatColorVars(s.lightHighContrast),
    '  }',
    '}',
    '@media (prefers-reduced-motion: reduce) {',
    '  :root {',
    '    --sw-duration-instant: 0ms;',
    '    --sw-duration-fast: 0ms;',
    '    --sw-duration-base: 0ms;',
    '    --sw-duration-slow: 0ms;',
    '  }',
    '}',
    '',
  ].join('\n')
}

function buildTailwindCss() {
  return `/* Generated by scripts/build.mjs. Import after \`@import "tailwindcss";\`. */
@theme inline {
  --color-background: var(--background);
  --color-panel: var(--panel);
  --color-surface: var(--surface);
  --color-card: var(--card);
  --color-muted: var(--muted);
  --color-elevated: var(--elevated);
  --color-foreground: var(--foreground);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-primary-foreground: var(--primary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-ring: var(--ring);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-danger: var(--danger);
  --color-danger-foreground: var(--danger-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-ai: var(--ai);
  --color-ai-foreground: var(--ai-foreground);

  --radius-xs: var(--sw-radius-xs);
  --radius-sm: var(--sw-radius-sm);
  --radius-md: var(--sw-radius-md);
  --radius-lg: var(--sw-radius-lg);
  --radius-xl: var(--sw-radius-xl);
  --radius-editorial: var(--sw-radius-editorial);
  --radius-pill: var(--sw-radius-pill);

  --font-display: var(--sw-font-display);
  --font-sans: var(--sw-font-ui);
  --font-prose: var(--sw-font-prose);
  --font-mono: var(--sw-font-mono);
}
`
}

function buildJsTokens(source) {
  const mjs = `// Generated by scripts/build.mjs from tokens/source.json. Do not hand-edit.
export const tokens = ${JSON.stringify(source, null, 2)}
`
  const colorFields = ROLES.map((r) => `  ${r}: string`).join('\n')
  const dts = `// Generated by scripts/build.mjs from tokens/source.json. Do not hand-edit.
export interface ShelfwakeColors {
${colorFields}
}

export interface ShelfwakeSurfaceModes {
  light: ShelfwakeColors
  dark: ShelfwakeColors
  lightHighContrast: ShelfwakeColors
  darkHighContrast: ShelfwakeColors
}

export interface ShelfwakeTokens {
  space: Record<'1' | '2' | '3' | '4' | '5' | '6' | '8' | '10' | '12' | '16', number>
  radius: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'editorial' | 'pill', number>
  motion: {
    durationInstantMs: number
    durationFastMs: number
    durationBaseMs: number
    durationSlowMs: number
    easeCalm: string
    easeOut: string
  }
  typography: Record<'display' | 'ui' | 'prose' | 'mono', string>
  surfaces: {
    oceanic: ShelfwakeSurfaceModes
    slate: ShelfwakeSurfaceModes
  }
}

export declare const tokens: ShelfwakeTokens
`
  return { mjs, dts }
}

const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
validateSource(source)

const files = new Map()
for (const [rel, content] of buildDtcgTokens(source)) files.set(rel, content)
files.set('web/shelfwake.css', buildCss(source))
files.set('web/tailwind.css', buildTailwindCss())
const jsTokens = buildJsTokens(source)
files.set('web/tokens.mjs', jsTokens.mjs)
files.set('web/tokens.d.ts', jsTokens.dts)
for (const [rel, content] of buildSwiftOutputs(source, ROLES)) files.set(rel, content)

const args = process.argv.slice(2)
const checkMode = args.includes('--check')
if (args.some((a) => a !== '--check')) {
  console.error('Usage: node scripts/build.mjs [--check]')
  process.exit(1)
}

let drift = 0
for (const [rel, expected] of files) {
  const abs = resolve(ROOT, rel)
  if (checkMode) {
    if (!existsSync(abs) || readFileSync(abs, 'utf8') !== expected) {
      console.error(`DRIFT: ${rel}`)
      drift++
    }
  } else {
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, expected, 'utf8')
  }
}

if (checkMode) {
  if (drift > 0) {
    console.error(`Found ${drift} drifted file(s). Run: node scripts/build.mjs`)
    process.exit(1)
  }
  console.log(`PASS: ${files.size} generated files match tokens/source.json and pass WCAG AA/AAA contrast checks.`)
} else {
  console.log(`Generated ${files.size} files from tokens/source.json (all WCAG AA/AAA contrast checks passed).`)
}
