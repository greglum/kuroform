import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { applyShelfwakeTheme, readShelfwakeTheme, tokens } from '../web/index.mjs'
import { shelfwakeDesignLintPreset } from '../web/design-lint.preset.mjs'

const ROOT = resolve(import.meta.dirname, '..')

test('DTCG exports exist and match source.json oceanic & slate hex values', () => {
  const source = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))
  assert.deepEqual(tokens, source)

  const oceanicLight = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/oceanic.light.tokens.json'), 'utf8'))
  assert.equal(oceanicLight.background.$type, 'color')
  assert.equal(oceanicLight.background.$value.hex, '#f7f5ed')
  assert.equal(oceanicLight.primary.$value.hex, '#176359')

  const oceanicDark = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/oceanic.dark.tokens.json'), 'utf8'))
  assert.equal(oceanicDark.background.$value.hex, '#091518')
  assert.equal(oceanicDark.primary.$value.hex, '#80cebc')

  const slateLight = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/slate.light.tokens.json'), 'utf8'))
  assert.equal(slateLight.primary.$value.hex, '#00655e')
})

test('CSS, Tailwind bridge, font assets, and Asset Catalog files are present', () => {
  const css = readFileSync(resolve(ROOT, 'web/shelfwake.css'), 'utf8')
  assert.match(css, /\[data-surface="slate"\]/)
  assert.match(css, /\[data-density="compact"\]/)
  assert.match(css, /prefers-contrast:\s*more/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)

  const tw = readFileSync(resolve(ROOT, 'web/tailwind.css'), 'utf8')
  assert.match(tw, /@theme inline/)
  assert.match(tw, /--color-primary:\s*var\(--primary\)/)

  assert.ok(existsSync(resolve(ROOT, 'font/shelfwake-title.woff2')))
  assert.ok(existsSync(resolve(ROOT, 'font/shelfwake-title.ttf')))

  const xcDir = resolve(ROOT, 'Sources/Shelfwake/Resources/Shelfwake.xcassets')
  const colorsets = readdirSync(xcDir).filter((f) => f.endsWith('.colorset'))
  assert.equal(colorsets.length, 46)
})

test('applyShelfwakeTheme and readShelfwakeTheme manage DOM attributes cleanly', () => {
  const attrs = new Map()
  const mockEl = {
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
    getAttribute: (k) => attrs.get(k) ?? null,
  }

  applyShelfwakeTheme(mockEl, { surface: 'slate', theme: 'dark', density: 'compact' })
  assert.deepEqual(readShelfwakeTheme(mockEl), {
    surface: 'slate',
    theme: 'dark',
    density: 'compact',
  })

  applyShelfwakeTheme(mockEl, { surface: 'oceanic', theme: 'system', density: 'comfortable' })
  assert.deepEqual(readShelfwakeTheme(mockEl), {
    surface: 'oceanic',
    theme: 'system',
    density: 'comfortable',
  })
  assert.equal(attrs.size, 0)
  assert.throws(() => applyShelfwakeTheme(mockEl, { surface: 'neon' }), RangeError)
})

test('design-lint preset retains action budgets and supplies card and waiver contracts', () => {
  const preset = shelfwakeDesignLintPreset({
    button: '@/ui/button#Button',
    dialogFooter: '@/ui/dialog#DialogFooter',
    cards: ['@/ui/card#Card'],
    allowAiIcons: ['@/ui/audit#Sparkles'],
  })
  assert.equal(preset.labels['@/ui/button#Button'].max, 35)
  assert.equal(preset.regions['@/ui/dialog#DialogFooter'].max, 1)
  assert.deepEqual(preset.cards, ['@/ui/card#Card'])
  assert.deepEqual(preset.cardClasses, ['sw-card', 'sw-card-elevated', 'rounded-card'])
  assert.deepEqual(preset.allowAiIcons, ['@/ui/audit#Sparkles'])
})

test('every package.json export target exists on disk', () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    const paths = typeof target === 'string' ? [target] : Object.values(target)
    for (const rel of paths) {
      assert.ok(existsSync(resolve(ROOT, rel)), `Missing export target ${rel} for ${subpath}`)
    }
  }
})

test('public repository keeps docs and sources clean of em dashes and secret refs', () => {
  const files = [
    'README.md',
    'DESIGN.md',
    'LICENSE',
    'specimen/index.html',
    'web/index.mjs',
    'web/index.d.ts',
    'web/components.css',
    'web/design-lint.preset.mjs',
    'web/design-lint.preset.d.ts',
    'Sources/Shelfwake/ShelfwakeMetrics.swift',
    'Sources/Shelfwake/ShelfwakeModifiers.swift',
    'Tests/ShelfwakeTests/ShelfwakeTests.swift',
  ]
  for (const rel of files) {
    const content = readFileSync(resolve(ROOT, rel), 'utf8')
    assert.ok(!content.includes('\u2014'), `${rel} must not contain em dashes`)
    assert.ok(!content.includes('op://'), `${rel} must not contain secret vault paths`)
  }
})
