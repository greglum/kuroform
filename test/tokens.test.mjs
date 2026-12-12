import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import {
  APPEARANCES,
  CONTRASTS,
  DENSITIES,
  SURFACES,
  THEMES,
  applyKuroformTheme,
  applyShelfwakeTheme,
  createKuroformInitScript,
  getKuroformPalette,
  readKuroformTheme,
  readShelfwakeTheme,
  resolveKuroformAppearance,
  tokens,
  watchKuroformSystem,
} from '../web/index.mjs'
import { contrastRatio, parseHex } from '../scripts/lib/color.mjs'
import {
  kuroformDesignLintPreset,
  kuroformRenderedAuditPreset,
  shelfwakeDesignLintPreset,
} from '../web/design-lint.preset.mjs'

const ROOT = resolve(import.meta.dirname, '..')

test('DTCG core, color, resolver, schema, and manifest match tokens/source.json', () => {
  const source = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))
  assert.deepEqual(tokens, source)
  const schema = JSON.parse(readFileSync(resolve(ROOT, 'tokens/schema.json'), 'utf8'))
  assert.equal(schema.additionalProperties, false)
  assert.ok(schema.required.includes('surfaces'))

  const core = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/core.tokens.json'), 'utf8'))
  assert.equal(core.space['4'].$type, 'dimension')
  assert.equal(core.space['4'].$value.value, 16)
  assert.equal(core.motion ?? undefined, undefined)
  assert.equal(core.duration.base.$type, 'duration')
  assert.equal(core.duration.base.$value.value, 180)
  assert.equal(core.cubicBezier.calm.$type, 'cubicBezier')
  for (const [k, entry] of Object.entries(core.typeScale)) {
    assert.ok(['px', 'rem'].includes(entry.$value.letterSpacing.unit), `typeScale.${k} must use px or rem`)
  }
  assert.equal(core.shadow.light.md.$type, 'shadow')
  assert.equal(core.shadow.dark.lg.$value[0].inset, true)
  assert.equal(core.scrim.dark.$type, 'color')

  const resolver = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/kuroform.resolver.json'), 'utf8'))
  assert.equal(resolver.version, '2025.10')
  assert.equal(Object.hasOwn(resolver.modifiers, 'surface'), false)
  assert.ok(resolver.modifiers.appearance.contexts['slate-light'])
  assert.ok(resolver.modifiers.appearance.contexts['slate-dark-hc'])
  assert.deepEqual(resolver.resolutionOrder, [{ $ref: '#/sets/core' }, { $ref: '#/modifiers/appearance' }])

  const oceanicLight = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/oceanic.light.tokens.json'), 'utf8'))
  assert.equal(oceanicLight.background.$type, 'color')
  assert.equal(oceanicLight.background.$value.hex, '#f7f5ed')
  assert.equal(oceanicLight['primary-subtle'].$type, 'color')
  assert.ok(oceanicLight.primary.$extensions['com.greglum.kuroform'].oklch)

  const manifest = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/manifest.json'), 'utf8'))
  assert.equal(manifest.roles.length, 37)
  assert.ok(manifest.accessibility.slate.darkHighContrast.minTextContrastWcag >= 7.0)
  assert.ok(manifest.accessibility.oceanic.light.apcaBodyOnSurface >= 90)

  const blend15 = (fgHex, bgHex) => {
    const fg = parseHex(fgHex)
    const bg = parseHex(bgHex)
    const hex = fg.map((v, i) => Math.round(v * 0.15 + bg[i] * 0.85).toString(16).padStart(2, '0')).join('')
    return `#${hex}`
  }
  for (const surface of SURFACES) {
    for (const mode of ['light', 'lightHighContrast']) {
      const palette = source.surfaces[surface][mode]
      for (const role of ['primary', 'accent', 'success', 'warning', 'danger']) {
        const ratio = contrastRatio(palette[role], blend15(palette[role], palette.muted))
        assert.ok(ratio >= 4.5, `${surface}.${mode}.${role} 15% tint on muted failed AA (${ratio.toFixed(2)})`)
      }
    }
  }
})

test('CSS layers, shadcn bridge, SCSS, font assets, and 74 Asset Catalog colorsets exist', () => {
  const transitionRe = /transition(?:-property)?\s*:\s*all\b/i
  const css = readFileSync(resolve(ROOT, 'web/kuroform.css'), 'utf8')
  assert.match(css, /^@layer kuroform\.tokens,kuroform\.base,kuroform\.components;/m)
  assert.match(css, /light-dark\(/)
  assert.match(css, /\[data-surface="slate"\]/)
  assert.match(css, /\.dark\b/)
  assert.match(css, /--kf-card-radius:/)
  assert.match(css, /--kf-card-shadow:/)
  assert.match(css, /\[data-density="compact"\]/)
  assert.match(css, /prefers-contrast:\s*more/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.ok(!css.includes('!important'))
  assert.ok(!transitionRe.test(css))
  assert.ok(Buffer.byteLength(css, 'utf8') <= 11264, `web/kuroform.css must be <= 11264 bytes`)

  const comp = readFileSync(resolve(ROOT, 'web/components.css'), 'utf8')
  assert.match(comp, /@layer kuroform\.components/)
  assert.ok(!comp.includes('!important'))
  assert.ok(!transitionRe.test(comp))
  assert.ok(Buffer.byteLength(comp, 'utf8') <= 12288, `web/components.css must be <= 12288 bytes`)

  const tw = readFileSync(resolve(ROOT, 'web/tailwind.css'), 'utf8')
  assert.match(tw, /@theme inline/)
  assert.match(tw, /--color-primary:\s*var\(--primary\)/)
  assert.match(tw, /--radius-card:\s*var\(--kf-card-radius\)/)
  assert.match(tw, /--shadow-card:\s*var\(--kf-card-shadow\)/)
  assert.match(tw, /--color-card-elevated-border:\s*var\(--kf-card-elevated-border\)/)
  assert.match(tw, /--color-chart-5:\s*var\(--chart5\)/)
  assert.ok(!tw.includes('--color-chart4:'))

  assert.match(readFileSync(resolve(ROOT, 'web/shadcn.css'), 'utf8'), /--sidebar-primary:/)
  const compatCss = readFileSync(resolve(ROOT, 'web/compat/shelfwake.css'), 'utf8')
  assert.match(compatCss, /--sw-primary:/)
  assert.match(compatCss, /--sw-danger-foreground:/)
  assert.match(compatCss, /--sw-ai-foreground:/)
  assert.match(compatCss, /\[data-contrast\]/)
  assert.match(readFileSync(resolve(ROOT, 'web/tokens.scss'), 'utf8'), /\$kf-palettes:/)
  assert.match(readFileSync(resolve(ROOT, 'web/font.css'), 'utf8'), /Shelfwake Title Fallback/)

  assert.ok(existsSync(resolve(ROOT, 'font/shelfwake-title.woff2')))
  assert.ok(existsSync(resolve(ROOT, 'font/shelfwake-title.ttf')))
  assert.ok(existsSync(resolve(ROOT, 'font/character-map.json')))

  const xcDir = resolve(ROOT, 'Sources/Kuroform/Resources/Kuroform.xcassets')
  const colorsets = readdirSync(xcDir).filter((f) => f.endsWith('.colorset'))
  assert.equal(colorsets.length, 74)
})

test('Runtime helpers, FOUC init script security, and deprecated Shelfwake aliases behave cleanly', () => {
  assert.deepEqual(SURFACES, ['oceanic', 'slate'])
  assert.deepEqual(THEMES, ['light', 'dark', 'system'])
  assert.deepEqual(CONTRASTS, ['normal', 'more', 'system'])
  assert.deepEqual(DENSITIES, ['comfortable', 'compact'])
  assert.equal(APPEARANCES.length, 4)

  const attrs = new Map()
  const mockEl = {
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
    getAttribute: (k) => attrs.get(k) ?? null,
  }

  applyKuroformTheme(mockEl, { surface: 'slate', theme: 'dark', contrast: 'more', density: 'compact' })
  assert.deepEqual(readKuroformTheme(mockEl), {
    surface: 'slate',
    theme: 'dark',
    contrast: 'more',
    density: 'compact',
  })

  applyShelfwakeTheme(mockEl, { surface: 'oceanic', theme: 'system', contrast: 'system', density: 'comfortable' })
  assert.deepEqual(readShelfwakeTheme(mockEl), {
    surface: 'oceanic',
    theme: 'system',
    contrast: 'system',
    density: 'comfortable',
  })
  assert.equal(attrs.get('data-surface'), 'oceanic')

  applyKuroformTheme(mockEl, { surface: null, theme: '', contrast: null, density: '' })
  assert.equal(attrs.size, 0)
  assert.throws(() => applyKuroformTheme(mockEl, { surface: 'neon' }), RangeError)
  assert.throws(() => applyKuroformTheme(mockEl, { contrast: 'ultra' }), RangeError)

  assert.equal(resolveKuroformAppearance({ theme: 'system', contrast: 'system' }, { prefersDark: true, prefersHighContrast: true }), 'darkHighContrast')
  assert.equal(resolveKuroformAppearance({ theme: 'light', contrast: 'normal' }, { prefersDark: true, prefersHighContrast: true }), 'light')
  const frozenPalette = getKuroformPalette('slate', 'dark')
  assert.equal(frozenPalette.primary, '#6cd6cc')
  assert.equal(Object.isFrozen(frozenPalette), true)
  assert.throws(() => getKuroformPalette('neon', 'light'), RangeError)

  // watchKuroformSystem safely cleans up listeners
  let changeCalls = 0
  const listeners = []
  const mockWin = {
    matchMedia: () => ({
      matches: false,
      addEventListener: (_e, fn) => listeners.push(fn),
      removeEventListener: (_e, fn) => {
        const idx = listeners.indexOf(fn)
        if (idx !== -1) listeners.splice(idx, 1)
      },
    }),
  }
  const stop = watchKuroformSystem(() => changeCalls++, mockWin)
  assert.equal(listeners.length, 3)
  for (const fn of [...listeners]) fn()
  assert.equal(changeCalls, 3)
  stop()
  assert.equal(listeners.length, 0)

  // createKuroformInitScript validates inputs and sets attributes safely in sandbox
  assert.throws(() => createKuroformInitScript({ storageKey: 'bad";alert(1)//' }), RangeError)
  assert.throws(() => createKuroformInitScript({ storageKey: { toString: () => 'ok' } }), RangeError)
  assert.throws(() => createKuroformInitScript({ defaultSurface: 'neon' }), RangeError)
  const script = createKuroformInitScript({ defaultSurface: 'slate', defaultDensity: 'compact' })
  const sandboxAttrs = new Map()
  const runInit = (getter) => {
    sandboxAttrs.clear()
    vm.runInNewContext(script, {
      localStorage: { getItem: getter },
      document: {
        documentElement: {
          setAttribute: (k, v) => sandboxAttrs.set(k, v),
          removeAttribute: (k) => sandboxAttrs.delete(k),
        },
      },
    })
  }
  runInit(() => JSON.stringify({ theme: 'dark', contrast: 'more' }))
  assert.deepEqual(Object.fromEntries(sandboxAttrs), {
    'data-surface': 'slate',
    'data-theme': 'dark',
    'data-contrast': 'more',
    'data-density': 'compact',
  })
  runInit(() => {
    throw new Error('SecurityError')
  })
  assert.deepEqual(Object.fromEntries(sandboxAttrs), {
    'data-surface': 'slate',
    'data-density': 'compact',
  })
  runInit(() => 'null')
  assert.equal(sandboxAttrs.get('data-surface'), 'slate')
  runInit(() => '{broken json')
  assert.equal(sandboxAttrs.get('data-density'), 'compact')

  // syncDarkClass synchronizes .dark class cleanly on applyKuroformTheme, readKuroformTheme, and init script
  const classes = new Set()
  const darkMockEl = {
    ...mockEl,
    classList: {
      add: (...ks) => ks.forEach((k) => classes.add(k)),
      remove: (...ks) => ks.forEach((k) => classes.delete(k)),
      toggle: (k, force) => (force ? classes.add(k) : classes.delete(k)),
      contains: (k) => classes.has(k),
    },
  }
  applyKuroformTheme(darkMockEl, { surface: 'slate', theme: 'dark', syncDarkClass: true })
  assert.equal(classes.has('dark'), true)
  assert.equal(readKuroformTheme(darkMockEl).theme, 'dark')

  // Partial updates without `theme` preserve dark class from the element's current attributes
  applyKuroformTheme(darkMockEl, { density: 'compact', syncDarkClass: true })
  assert.equal(classes.has('dark'), true)
  assert.equal(readKuroformTheme(darkMockEl).theme, 'dark')

  applyKuroformTheme(darkMockEl, { surface: 'slate', theme: 'light', syncDarkClass: true })
  assert.equal(classes.has('dark'), false)

  // System dark mode sets .dark without losing `theme === 'system'` on readKuroformTheme, and clears when OS flips light
  const prevWindow = globalThis.window
  let systemDark = true
  globalThis.window = { matchMedia: () => ({ matches: systemDark }) }
  try {
    applyKuroformTheme(darkMockEl, { theme: 'system', syncDarkClass: true })
    assert.equal(classes.has('dark'), true)
    assert.equal(readKuroformTheme(darkMockEl).theme, 'system')

    systemDark = false
    applyKuroformTheme(darkMockEl, { syncDarkClass: true })
    assert.equal(classes.has('dark'), false)
    assert.equal(readKuroformTheme(darkMockEl).theme, 'system')
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }

  // watchKuroformSystem also supports legacy Safari addListener / removeListener
  const legacyListeners = []
  const legacyWin = {
    matchMedia: () => ({
      matches: true,
      addListener: (fn) => legacyListeners.push(fn),
      removeListener: (fn) => {
        const idx = legacyListeners.indexOf(fn)
        if (idx !== -1) legacyListeners.splice(idx, 1)
      },
    }),
  }
  const stopLegacy = watchKuroformSystem(() => {}, legacyWin)
  assert.equal(legacyListeners.length, 3)
  stopLegacy()
  assert.equal(legacyListeners.length, 0)

  assert.throws(() => createKuroformInitScript({ syncDarkClass: 'yes' }), RangeError)
  const syncInit = createKuroformInitScript({ defaultTheme: 'dark', syncDarkClass: true })
  const syncClasses = new Set()
  sandboxAttrs.clear()
  vm.runInNewContext(syncInit, {
    localStorage: { getItem: () => null },
    document: {
      documentElement: {
        setAttribute: (k, v) => sandboxAttrs.set(k, v),
        removeAttribute: (k) => sandboxAttrs.delete(k),
        classList: { toggle: (k, force) => (force ? syncClasses.add(k) : syncClasses.delete(k)) },
      },
    },
  })
  assert.equal(syncClasses.has('dark'), true)
})

test('design-lint source and rendered presets emit clean contracts without undefined keys', () => {
  const preset = kuroformDesignLintPreset({
    button: '@/ui/button#Button',
    dialogFooter: '@/ui/dialog#DialogFooter',
    cards: ['@/ui/card#Card'],
    allowAiIcons: ['@/ui/audit#Sparkles'],
  })
  assert.equal(preset.labels['@/ui/button#Button'].max, 35)
  assert.equal(preset.regions['@/ui/dialog#DialogFooter'].max, 1)
  assert.ok(preset.cardClasses.includes('kf-card'))
  assert.equal(Object.hasOwn(preset, 'utilityWaiverProp'), false)
  assert.equal(shelfwakeDesignLintPreset, kuroformDesignLintPreset)

  const rendered = kuroformRenderedAuditPreset()
  assert.equal(rendered.checkHeadingOrder, true)
  assert.equal(rendered.maxPillsPerCard.max, 3)
  assert.equal(rendered.regions[0].max, 1)
})

test('package.json has zero runtime deps and all exports exist on disk', () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@greglum/kuroform')
  assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0)
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    const paths = typeof target === 'string' ? [target] : Object.values(target)
    for (const rel of paths) {
      assert.ok(existsSync(resolve(ROOT, rel)), `Missing export target ${rel} for ${subpath}`)
    }
  }
})

test('Repository text hygiene: zero em dashes, secret refs, unsafe sinks, or broken doc links', () => {
  const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean)
  const textExts = new Set(['.md', '.mjs', '.mts', '.css', '.scss', '.html', '.swift', '.rs', '.py', '.yml', '.yaml', '.toml', '.sh'])
  const skipEmDash = new Set(['font/build-shelfwake-font.py', 'font/character-map.json', 'font/OFL.txt'])
  const secretUriRe = new RegExp('\\bop://[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+')

  for (const rel of tracked) {
    if (!existsSync(resolve(ROOT, rel))) continue
    const ext = rel.slice(rel.lastIndexOf('.'))
    if (!textExts.has(ext)) continue
    const content = readFileSync(resolve(ROOT, rel), 'utf8')
    if (!skipEmDash.has(rel)) {
      assert.ok(!content.includes('\u2014'), `${rel} must not contain em dashes`)
    }
    assert.ok(!secretUriRe.test(content), `${rel} must not contain secret vault paths`)
    if (rel.startsWith('web/') || rel.startsWith('specimen/')) {
      assert.ok(!content.includes('.innerHTML'), `${rel} must not use innerHTML`)
      assert.ok(!/\beval\s*\(/.test(content), `${rel} must not call eval()`)
    }
    if (ext === '.md') {
      const stripped = content.replace(/```[\s\S]*?```/g, '')
      for (const match of stripped.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
        const href = match[1].trim()
        if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) continue
        const target = resolve(dirname(resolve(ROOT, rel)), href)
        assert.ok(existsSync(target), `Broken relative link in ${rel}: ${href}`)
      }
    }
  }
})
