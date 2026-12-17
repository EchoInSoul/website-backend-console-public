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
const orvalBin = path.join(root, 'node_modules/orval/dist/bin/orval.mjs')

const targets = [
  {
    label: 'API client and models',
    expectedDir: path.join(root, 'src/integrations/api/generated'),
    config: './orval.config.ts',
    tempName: 'generated',
  },
  {
    label: 'API Zod schemas',
    expectedDir: path.join(root, 'src/integrations/api/generated-zod'),
    config: './orval.zod.config.ts',
    tempName: 'generated-zod',
  },
]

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

function compareDirectory(label, expectedDir, actualDir) {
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
    console.error(`${label} is out of date. Run "pnpm api:generate".`)
    for (const problem of problems.slice(0, 20)) {
      console.error(`- ${problem}`)
    }
    if (problems.length > 20) {
      console.error(`... and ${problems.length - 20} more`)
    }
    return false
  }

  console.log(`${label} is up to date (${expected.size} files).`)
  return true
}

if (!existsSync(orvalBin)) {
  console.error(`Missing Orval binary: ${path.relative(root, orvalBin)}`)
  process.exit(1)
}

for (const target of targets) {
  if (!existsSync(target.expectedDir)) {
    console.error(
      `Missing generated directory: ${path.relative(root, target.expectedDir)}`,
    )
    process.exit(1)
  }
}

const tempRoot = mkdtempSync(path.join(tmpdir(), 'console-api-check-'))
let exitCode = 0

try {
  for (const target of targets) {
    const actualDir = path.join(tempRoot, target.tempName)
    const env = {
      ...process.env,
      ORVAL_OUTPUT_DIR: path.join(tempRoot, 'generated'),
      ORVAL_ZOD_OUTPUT_DIR: path.join(tempRoot, 'generated-zod'),
      [target.tempName === 'generated'
        ? 'ORVAL_OUTPUT_DIR'
        : 'ORVAL_ZOD_OUTPUT_DIR']: actualDir,
    }
    const result = spawnSync(
      process.execPath,
      [orvalBin, '--config', target.config],
      {
        cwd: root,
        env,
        stdio: 'inherit',
      },
    )

    if (result.status !== 0) {
      console.error(`${target.label} generation failed.`)
      exitCode = result.status ?? 1
      continue
    }

    if (!compareDirectory(target.label, target.expectedDir, actualDir)) {
      exitCode = 1
    }
  }
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}

process.exit(exitCode)
