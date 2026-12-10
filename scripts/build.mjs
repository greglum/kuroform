import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildDocsOutputs } from './emit-docs.mjs'
import { buildDtcgOutputs } from './emit-dtcg.mjs'
import { buildRustOutputs } from './emit-rust.mjs'
import { buildSwiftOutputs } from './emit-swift.mjs'
import { buildWebOutputs } from './emit-web.mjs'
import { validateSource } from './lib/validate.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SOURCE_PATH = resolve(ROOT, 'tokens', 'source.json')

const args = process.argv.slice(2)
const checkMode = args.includes('--check')
if (args.some((arg) => arg !== '--check')) {
  console.error('Usage: node scripts/build.mjs [--check]')
  process.exit(1)
}

const source = JSON.parse(readFileSync(SOURCE_PATH, 'utf8'))
validateSource(source)

const files = new Map()
for (const emitter of [buildDtcgOutputs, buildWebOutputs, buildSwiftOutputs, buildRustOutputs]) {
  for (const [rel, content] of emitter(source)) {
    files.set(rel, content)
  }
}
for (const [rel, content] of buildDocsOutputs(ROOT, source)) {
  files.set(rel, content)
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
  console.log(
    `PASS: ${files.size} generated files match tokens/source.json and pass WCAG AA/AAA contrast checks.`,
  )
} else {
  console.log(
    `Generated ${files.size} files from tokens/source.json (all WCAG AA/AAA contrast checks passed).`,
  )
}
