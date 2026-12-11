import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const expectedDir = path.join(root, 'src/integrations/api/generated')
const orvalBin = path.join(root, 'node_modules/orval/dist/bin/orval.mjs')

function normalizeGenerated(content) {
  // Orval derives the mutator import path from the output directory. A temporary
  // output location changes only that specifier, so normalize it before hashing.
  return content
    .replace(/\r\n/g, '\n')
    .replace(
      /(from\s+['"])[^'"]*orval-mutator[^'"]*(['"])/g,
      '$1<orval-mutator>$2',
    )
}

function collectFiles(dir) {
  const files = new Map()

  if (!existsSync(dir)) {
    return files
  }

  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name)

      if (entry.isDirectory()) {
        walk(absolute)
        continue
      }

      if (entry.isFile()) {
        const relative = path.relative(dir, absolute).split(path.sep).join('/')
        const normalized = normalizeGenerated(readFileSync(absolute, 'utf8'))
        const hash = createHash('sha256').update(normalized).digest('hex')
        files.set(relative, hash)
      }
    }
  }

  walk(dir)
  return files
}

if (!existsSync(expectedDir)) {
  console.error(
    `Missing generated directory: ${path.relative(root, expectedDir)}`,
  )
  process.exit(1)
}

if (!existsSync(orvalBin)) {
  console.error(`Missing Orval binary: ${path.relative(root, orvalBin)}`)
  process.exit(1)
}

const tempRoot = mkdtempSync(path.join(tmpdir(), 'console-api-check-'))
const actualDir = path.join(tempRoot, 'generated')
let exitCode = 0

try {
  const result = spawnSync(
    process.execPath,
    [orvalBin, '--config', './orval.config.ts'],
    {
      cwd: root,
      env: { ...process.env, ORVAL_OUTPUT_DIR: actualDir },
      stdio: 'inherit',
    },
  )

  if (result.status !== 0) {
    console.error('Orval generation failed.')
    exitCode = result.status ?? 1
  } else {
    const expected = collectFiles(expectedDir)
    const actual = collectFiles(actualDir)
    const problems = []

    for (const [relative, hash] of expected) {
      if (!actual.has(relative)) {
        problems.push(`missing: ${relative}`)
      } else if (actual.get(relative) !== hash) {
        problems.push(`changed: ${relative}`)
      }
    }

    for (const relative of actual.keys()) {
      if (!expected.has(relative)) {
        problems.push(`unexpected: ${relative}`)
      }
    }

    if (problems.length > 0) {
      console.error('API client is out of date. Run "pnpm api:generate".')
      for (const problem of problems.slice(0, 20)) {
        console.error(`- ${problem}`)
      }
      if (problems.length > 20) {
        console.error(`... and ${problems.length - 20} more`)
      }
      exitCode = 1
    } else {
      console.log(`API client is up to date (${expected.size} files).`)
    }
  }
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}

process.exit(exitCode)
