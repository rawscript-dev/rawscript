/**
 * packages/cli/build.mjs — bundles the CLI into a single executable ESM file.
 */
import * as esbuild from 'esbuild'
import { mkdirSync, readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const here = path.dirname(fileURLToPath(import.meta.url))
mkdirSync(path.join(here, 'dist'), { recursive: true })

// Single source of truth for `rawscript --version`. Injected at build time so
// it can never drift from the published version the way a literal did in 0.3.0.
const { version } = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf-8'))

await esbuild.build({
  entryPoints: [path.join(here, 'src/index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node18',
  outfile: path.join(here, 'dist/cli.mjs'),
  define: { __CLI_VERSION__: JSON.stringify(version) },
  banner: { js: '#!/usr/bin/env node' },
  external: ['esbuild', 'commander', 'typescript', '@rawscript/runtime'],
})

console.log('✓ CLI built to dist/cli.mjs')
