import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { contrastRatio } from '../scripts/lib/color.mjs'
import { SURFACES, tokens } from '../web/index.mjs'
import { tokens as exportedTokens } from '../web/tokens.mjs'

const ROOT = resolve(import.meta.dirname, '..')

test('workbench density metrics, radii, subtle border, and bridge exports stay in sync', () => {
  assert.equal(tokens.density.comfortable.controlHeightPx, 36)
  assert.equal(tokens.density.compact.controlHeightPx, 32)
  assert.equal(tokens.density.comfortable.tableHeadHeightPx, 40)
  assert.equal(tokens.density.compact.tableHeadHeightPx, 32)
  assert.equal(tokens.density.comfortable.tableCellPadYPx, 12)
  assert.equal(tokens.density.compact.tableCellPadYPx, 8)
  assert.equal(exportedTokens.density.compact.controlHeightPx, 32)

  const core = JSON.parse(readFileSync(resolve(ROOT, 'tokens/dist/core.tokens.json'), 'utf8'))
  assert.equal(core.density.comfortable['control-height-px'].$value.value, 36)
  assert.equal(core.density.comfortable['table-head-height-px'].$value.value, 40)
  assert.equal(core.density.compact['table-cell-pad-y-px'].$value.value, 8)

  const scss = readFileSync(resolve(ROOT, 'web/tokens.scss'), 'utf8')
  assert.match(scss, /\$kf-density-comfortable-control-height-px:\s*36px;/)
  assert.match(scss, /\$kf-density-compact-table-head-height-px:\s*32px;/)
  assert.match(scss, /\$kf-density-compact-table-cell-pad-y-px:\s*8px;/)

  const dts = readFileSync(resolve(ROOT, 'web/tokens.d.mts'), 'utf8')
  for (const field of ['controlHeightPx', 'tableHeadHeightPx', 'tableCellPadYPx']) {
    assert.match(dts, new RegExp(`^\\s+${field}:\\s*number$`, 'm'))
  }

  const css = readFileSync(resolve(ROOT, 'web/kuroform.css'), 'utf8')
  for (const tokenName of [
    '--kf-control-height:',
    '--kf-table-head-height:',
    '--kf-table-cell-pad-y:',
    '--kf-tile-radius:',
    '--kf-subtle-control-border:',
  ]) {
    assert.ok(css.includes(tokenName), `web/kuroform.css missing ${tokenName}`)
  }
  assert.ok(!css.includes('box-shadow:none') && !css.includes('--kf-card-shadow:none'), 'flat shadows must use 0 0 #0000')
  assert.ok(Buffer.byteLength(css, 'utf8') <= 11264, `web/kuroform.css exceeds 11264 bytes`)

  const comp = readFileSync(resolve(ROOT, 'web/components.css'), 'utf8')
  assert.match(comp, /\.kf-badge-accent\s*\{[^}]*var\(--kf-accent,\s*var\(--accent\)\)/)
  assert.match(comp, /\.kf-callout-info\s*\{[^}]*var\(--kf-accent,\s*var\(--accent\)\)/)
  assert.match(comp, /\.kf-floating\s*\{[^}]*var\(--elevated\)[^}]*var\(--border-strong\)[^}]*var\(--kf-shadow-lg\)/)

  const tw = readFileSync(resolve(ROOT, 'web/tailwind.css'), 'utf8')
  for (const twVar of [
    '--color-kf-accent:',
    '--color-scrim:',
    '--radius-tile:',
    '--color-subtle-control-border:',
  ]) {
    assert.ok(tw.includes(twVar), `web/tailwind.css missing ${twVar}`)
  }
})

test('muted and panel fills separate cleanly across all surfaces', () => {
  for (const surface of SURFACES) {
    for (const mode of ['light', 'lightHighContrast', 'dark', 'darkHighContrast']) {
      const p = tokens.surfaces[surface][mode]
      assert.notEqual(p.muted.toLowerCase(), p.panel.toLowerCase(), `${surface}.${mode} muted must differ from panel`)
      assert.notEqual(p.muted.toLowerCase(), p.surface.toLowerCase(), `${surface}.${mode} muted must differ from surface`)
      const panelVsMuted = contrastRatio(p.muted, p.panel)
      assert.ok(panelVsMuted >= 1.02, `${surface}.${mode} muted/panel separation too close (${panelVsMuted.toFixed(3)})`)
    }
  }
})
