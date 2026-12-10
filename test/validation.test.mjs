import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { validateSource } from '../scripts/lib/validate.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const BASE_SOURCE = JSON.parse(readFileSync(resolve(ROOT, 'tokens/source.json'), 'utf8'))
const cloneSource = () => structuredClone(BASE_SOURCE)

test('validateSource passes on canonical tokens/source.json', () => {
  assert.doesNotThrow(() => validateSource(cloneSource()))
})

test('validateSource rejects malformed hex literal', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.primary = '#12345'
  assert.throws(() => validateSource(s), /Invalid hex/)
})

test('validateSource rejects missing required color role', () => {
  const s = cloneSource()
  delete s.surfaces.slate.dark.aiSubtle
  assert.throws(() => validateSource(s), /Invalid hex.*aiSubtle/)
})

test('validateSource rejects failing AA body text contrast (< 4.5:1)', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.mutedForeground = '#9ca8a4'
  assert.throws(() => validateSource(s), /< 4\.5:1/)
})

test('validateSource rejects failing High Contrast AAA text contrast (< 7.0:1)', () => {
  const s = cloneSource()
  s.surfaces.slate.lightHighContrast.primary = '#3f7d77'
  assert.throws(() => validateSource(s), /< 7:1/)
})

test('validateSource rejects failing AA control border contrast (< 3.0:1)', () => {
  const s = cloneSource()
  s.surfaces.oceanic.light.input = '#e0e6e4'
  assert.throws(() => validateSource(s), /< 3:1/)
})

test('validateSource rejects failing hover button contrast (dangerForeground on dangerHover)', () => {
  const s = cloneSource()
  s.surfaces.slate.light.dangerHover = '#f2a19b'
  assert.throws(() => validateSource(s), /dangerForeground.*dangerHover/)
})

test('validateSource rejects failing subtle semantic surface contrast', () => {
  const s = cloneSource()
  s.surfaces.oceanic.dark.successSubtle = '#77c299'
  assert.throws(() => validateSource(s), /successSubtle/)
})

test('validateSource rejects failing visualization chart contrast', () => {
  const s = cloneSource()
  s.surfaces.slate.light.chart5 = '#dce3e6'
  assert.throws(() => validateSource(s), /chart5/)
})

test('validateSource rejects invalid cubic-bezier motion curve', () => {
  const s = cloneSource()
  s.motion.easeCalm = [0.22, 1]
  assert.throws(() => validateSource(s), /4 control points/)

  const outOfRange = cloneSource()
  outOfRange.motion.easeCalm = [1.1, 0, 0.36, 1]
  assert.throws(() => validateSource(outOfRange), /x1\/x2 must be in \[0, 1\]/)
})

test('validateSource rejects missing scale keys, wrong types, u16 overflows, and bad elevation', () => {
  const missingSpace = cloneSource()
  delete missingSpace.space['4']
  assert.throws(() => validateSource(missingSpace), /space\.4/)

  const stringFocus = cloneSource()
  stringFocus.border.focusWidth = '2'
  assert.throws(() => validateSource(stringFocus), /border\.focusWidth/)

  const zeroHairline = cloneSource()
  zeroHairline.border.hairline = 0
  assert.throws(() => validateSource(zeroHairline), /border\.hairline/)

  const hugeDuration = cloneSource()
  hugeDuration.motion.durationBaseMs = 65536
  assert.throws(() => validateSource(hugeDuration), /motion\.durationBaseMs/)

  const badShadow = cloneSource()
  badShadow.elevation.light.sm = '0 2px invalid'
  assert.throws(() => validateSource(badShadow), /Missing rgb/)

  const emptyShadowLayer = cloneSource()
  emptyShadowLayer.elevation.light.sm = '0 1px 2px rgb(0 0 0 / 0.1), '
  assert.throws(() => validateSource(emptyShadowLayer), /Empty layer/)

  const negBlurShadow = cloneSource()
  negBlurShadow.elevation.light.sm = '0 1px -2px rgb(0 0 0 / 0.1)'
  assert.throws(() => validateSource(negBlurShadow), /Negative shadow blur/)

  const zeroFont = cloneSource()
  zeroFont.density.comfortable.fontSizeBodyPx = 0
  assert.throws(() => validateSource(zeroFont), /density\.comfortable\.fontSizeBodyPx/)
})
