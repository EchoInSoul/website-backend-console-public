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
import { describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const orvalBin = path.join(root, 'node_modules/orval/dist/bin/orval.mjs')
const workspaceAxiosDir = path.join(root, 'src/integrations/api/generated')
const workspaceZodDir = path.join(root, 'src/integrations/api/generated-zod')

function runOrval(config: string, axiosDir: string, zodDir: string) {
  const result = spawnSync(process.execPath, [orvalBin, '--config', config], {
    cwd: root,
    env: {
      ...process.env,
      ORVAL_OUTPUT_DIR: axiosDir,
      ORVAL_ZOD_OUTPUT_DIR: zodDir,
    },
    encoding: 'utf8',
  })

  if (result.status !== 0) {
    throw new Error(
      `Orval generation failed (${config}): ${result.stderr || result.stdout}`,
    )
  }
}

function snapshot(dir: string) {
  const files = new Map<string, string>()

  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name)

      if (entry.isDirectory()) {
        walk(absolute)
        continue
      }

      const relative = path.relative(dir, absolute).split(path.sep).join('/')
      const hash = createHash('sha256')
        .update(readFileSync(absolute))
        .digest('hex')
      files.set(relative, hash)
    }
  }

  walk(dir)
  return files
}

describe('API generation isolation', () => {
  it('keeps Axios and Zod outputs isolated in both directions', () => {
    const tempRoot = mkdtempSync(
      path.join(tmpdir(), 'console-orval-isolation-'),
    )
    const workspaceAxiosBefore = snapshot(workspaceAxiosDir)
    const workspaceZodBefore = snapshot(workspaceZodDir)

    try {
      const axiosDir = path.join(tempRoot, 'axios')
      const zodDir = path.join(tempRoot, 'zod')

      runOrval('./orval.config.ts', axiosDir, path.join(tempRoot, 'unused-zod'))
      const axiosBeforeZod = snapshot(axiosDir)
      expect(axiosBeforeZod.size).toBeGreaterThan(0)

      runOrval(
        './orval.zod.config.ts',
        path.join(tempRoot, 'unused-axios'),
        zodDir,
      )
      expect(snapshot(axiosDir)).toEqual(axiosBeforeZod)
      expect(snapshot(zodDir).size).toBe(1)

      const zodBeforeAxios = snapshot(zodDir)
      const secondAxiosDir = path.join(tempRoot, 'axios-2')
      runOrval(
        './orval.config.ts',
        secondAxiosDir,
        path.join(tempRoot, 'unused-zod-2'),
      )
      expect(snapshot(zodDir)).toEqual(zodBeforeAxios)

      expect(snapshot(workspaceAxiosDir)).toEqual(workspaceAxiosBefore)
      expect(snapshot(workspaceZodDir)).toEqual(workspaceZodBefore)
      expect(existsSync(path.join(zodDir, 'zod.ts'))).toBe(true)
    } finally {
      rmSync(tempRoot, { recursive: true, force: true })
    }
  }, 30_000)
})
