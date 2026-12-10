import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const localTsc = resolve(ROOT, 'node_modules/.bin/tsc')
const tscBin = existsSync(localTsc) ? localTsc : 'tsc'
const scratch = mkdtempSync(resolve(tmpdir(), 'kuroform-pack-smoke-'))

try {
  // 1. Create tarball via npm pack into isolated scratch dir
  const tgzName = execFileSync('npm', ['pack', '--pack-destination', scratch], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .at(-1)
  const tgzPath = resolve(scratch, tgzName)
  assert.ok(existsSync(tgzPath), `Tarball not created: ${tgzPath}`)
  const tgzBytes = readFileSync(tgzPath).byteLength
  assert.ok(tgzBytes <= 204800, `Tarball size ${tgzBytes} bytes exceeds 200 KB budget`)

  // 2. Unpack into consumer node_modules/@greglum/kuroform
  const consumerDir = resolve(scratch, 'consumer')
  const pkgInstallDir = resolve(consumerDir, 'node_modules/@greglum/kuroform')
  mkdirSync(pkgInstallDir, { recursive: true })
  execFileSync('tar', ['-xzf', tgzPath, '-C', pkgInstallDir, '--strip-components=1'])

  writeFileSync(
    resolve(consumerDir, 'package.json'),
    JSON.stringify({ name: 'consumer-smoke', private: true, type: 'module' }, null, 2),
  )

  // 3. Test ESM runtime imports from unpacked tarball
  writeFileSync(
    resolve(consumerDir, 'smoke.mjs'),
    `import assert from 'node:assert/strict';
import { applyKuroformTheme, createKuroformInitScript, getKuroformPalette, tokens } from '@greglum/kuroform';
import { kuroformDesignLintPreset, kuroformRenderedAuditPreset } from '@greglum/kuroform/design-lint';

assert.equal(tokens.meta.name, 'Kuroform');
assert.equal(getKuroformPalette('slate', 'dark').primary, '#6cd6cc');
assert.ok(createKuroformInitScript().includes('kuroform-theme'));
assert.equal(kuroformDesignLintPreset({ button: '@/ui/btn#Btn' }).labels['@/ui/btn#Btn'].max, 35);
assert.equal(kuroformRenderedAuditPreset().checkHeadingOrder, true);
assert.equal(typeof applyKuroformTheme, 'function');
console.log('ESM_PACK_SMOKE_PASS');
`,
  )
  const esmOut = execFileSync('node', [resolve(consumerDir, 'smoke.mjs')], {
    cwd: consumerDir,
    encoding: 'utf8',
  })
  assert.match(esmOut, /ESM_PACK_SMOKE_PASS/)

  // 4. Verify all subpath targets in package.json#exports exist inside unpacked tarball
  const unpackedPkg = JSON.parse(readFileSync(resolve(pkgInstallDir, 'package.json'), 'utf8'))
  for (const [subpath, target] of Object.entries(unpackedPkg.exports)) {
    const paths = typeof target === 'string' ? [target] : Object.values(target)
    for (const rel of paths) {
      assert.ok(existsSync(resolve(pkgInstallDir, rel)), `Missing in unpacked tarball for ${subpath}: ${rel}`)
    }
    if (typeof target === 'string' && relEndsWithJson(target)) {
      execFileSync(
        'node',
        ['-e', `import { createRequire } from 'node:module'; createRequire(import.meta.url)(${JSON.stringify(`@greglum/kuroform${subpath.slice(1)}`)});`],
        { cwd: consumerDir, stdio: 'pipe' },
      )
    }
  }
  function relEndsWithJson(p) {
    return p.endsWith('.json')
  }

  // 5. Strict TypeScript checks under BOTH NodeNext and Bundler moduleResolution + negative type test
  writeFileSync(
    resolve(consumerDir, 'smoke.ts'),
    `import {
  applyKuroformTheme,
  createKuroformInitScript,
  getKuroformPalette,
  resolveKuroformAppearance,
  tokens,
  type KuroformThemeState,
} from '@greglum/kuroform';
import {
  kuroformDesignLintPreset,
  kuroformRenderedAuditPreset,
} from '@greglum/kuroform/design-lint';

const state: KuroformThemeState = {
  surface: 'slate',
  theme: 'dark',
  contrast: 'more',
  density: 'compact',
};
applyKuroformTheme(null, state);
const app = resolveKuroformAppearance(state, { prefersDark: true, prefersHighContrast: false });
const palette = getKuroformPalette(state.surface, app);
const primary: string = palette.primary;
const init: string = createKuroformInitScript({ defaultSurface: state.surface });
const preset = kuroformDesignLintPreset({ button: '@/ui/button#Button' });
const rendered = kuroformRenderedAuditPreset();
void primary; void init; void preset; void rendered; void tokens.meta.version;
`,
  )

  for (const mode of ['NodeNext', 'Bundler']) {
    const moduleMode = mode === 'NodeNext' ? 'NodeNext' : 'ESNext'
    execFileSync(
      tscBin,
      [
        '--noEmit',
        '--strict',
        '--target',
        'ES2022',
        '--module',
        moduleMode,
        '--moduleResolution',
        mode,
        resolve(consumerDir, 'smoke.ts'),
      ],
      { cwd: consumerDir, stdio: 'pipe' },
    )
  }

  writeFileSync(
    resolve(consumerDir, 'invalid.ts'),
    `import { getKuroformPalette } from '@greglum/kuroform';\ngetKuroformPalette('neon' as const, 'light');\n`,
  )
  assert.throws(
    () =>
      execFileSync(
        tscBin,
        ['--noEmit', '--strict', '--target', 'ES2022', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', resolve(consumerDir, 'invalid.ts')],
        { cwd: consumerDir, stdio: 'pipe' },
      ),
    'Negative TypeScript surface check must fail strict compilation',
  )

  console.log(
    JSON.stringify({
      status: 'PASS',
      tarballBytes: tgzBytes,
      esmSmoke: 'PASS',
      tscStrictNodeNext: 'PASS',
      tscStrictBundler: 'PASS',
    }),
  )
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
