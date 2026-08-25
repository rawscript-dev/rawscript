/**
 * check-versions.mjs — fail if the release version is not identical everywhere.
 *
 * Every place the version appears must agree, and some are easy to forget:
 *   package.json                      (monorepo root, private)
 *   packages/runtime/package.json     (published as "@rawscript/runtime")
 *   packages/cli/package.json         (published as "@rawscript/cli")
 *   packages/cli/dist/cli.mjs         `rawscript --version` (only when built;
 *                                     0.3.0 shipped reporting 0.2.0 from a
 *                                     hardcoded literal, now injected by
 *                                     build.mjs — this catches a regression)
 *   packages/runtime/src/version.ts   RAWSCRIPT_VERSION — baked into both
 *                                     bundles and compared in the page<->SW
 *                                     handshake. A stale value here makes the
 *                                     runtime reset caches against itself.
 *
 * Usage:  node scripts/check-versions.mjs [expected-version]
 */
import fs, { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => JSON.parse(readFileSync(path.join(root, p), 'utf8')).version

const versionTs = readFileSync(path.join(root, 'packages/runtime/src/version.ts'), 'utf8')
const match = versionTs.match(/RAWSCRIPT_VERSION\s*=\s*'([^']+)'/)
if (!match) {
  console.error('check-versions: could not find RAWSCRIPT_VERSION in version.ts')
  process.exit(1)
}

const found = {
  'package.json': read('package.json'),
  'packages/runtime/package.json': read('packages/runtime/package.json'),
  'packages/cli/package.json': read('packages/cli/package.json'),
  'packages/runtime/src/version.ts': match[1],
}

// Only present after a build. publish.yml builds before calling this, so in CI
// this always runs; locally it is skipped on a clean checkout.
const builtCli = 'packages/cli/dist/cli.mjs'
if (fs.existsSync(path.join(root, builtCli))) {
  const src = readFileSync(path.join(root, builtCli), 'utf8')
  const i = src.indexOf('.version("')
  const j = i < 0 ? -1 : src.indexOf('"', i + 10)
  found[builtCli] = i < 0 || j < 0 ? '(not found)' : src.slice(i + 10, j)
}

const expected = process.argv[2] ?? found['package.json']
const bad = Object.entries(found).filter(([, v]) => v !== expected)

for (const [file, v] of Object.entries(found)) {
  console.log(`${v === expected ? 'ok  ' : 'BAD '} ${v.padEnd(10)} ${file}`)
}

if (bad.length) {
  console.error(`\ncheck-versions: expected ${expected} everywhere; ${bad.length} file(s) disagree.`)
  process.exit(1)
}
console.log(`\ncheck-versions: all ${Object.keys(found).length} locations agree on ${expected}`)
