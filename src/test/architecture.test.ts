import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const eslintBin = path.join(root, 'node_modules/eslint/bin/eslint.js')
const configPath = path.join(root, 'tests/architecture/eslint.config.mjs')
const fixturesRoot = path.join(root, 'tests/architecture/fixtures')
const ruleId = 'import/no-restricted-paths'
const generatedImportRuleId = 'console-architecture/no-generated-deep-imports'
// Each case launches a separate ESLint process; keep the larger timeout local.
const ARCHITECTURE_GUARD_TEST_TIMEOUT_MS = 15_000

type LintMessage = {
  ruleId: string | null
  message: string
}

type LintResult = {
  filePath: string
  messages: LintMessage[]
}

function lintFixtures(files: string[]) {
  const result = spawnSync(
    process.execPath,
    [
      eslintBin,
      '--config',
      configPath,
      '--no-config-lookup',
      '--format',
      'json',
      ...files.map((file) => path.join(fixturesRoot, file)),
    ],
    { cwd: root, encoding: 'utf8' },
  )

  const output = result.stdout.trim()

  if (!output) {
    throw new Error(
      `Architecture fixture lint produced no JSON output. stderr: ${result.stderr}`,
    )
  }

  return JSON.parse(output) as LintResult[]
}

function architectureErrors(
  results: LintResult[],
  file: string,
  targetRuleId = ruleId,
) {
  const result = results.find(
    (item) =>
      path.relative(fixturesRoot, item.filePath).split(path.sep).join('/') ===
      file,
  )

  if (!result) {
    throw new Error(`Missing lint result for ${file}`)
  }

  return result.messages.filter((message) => message.ruleId === targetRuleId)
}

describe('architecture guard', () => {
  it(
    'allows confirmed public, route page entry, and same-feature imports',
    () => {
      const results = lintFixtures([
        'src/app/layouts/auth-layout.ts',
        'src/app/providers/app-providers.ts',
        'src/components/ui/button.ts',
        'src/features/auth/index.ts',
        'src/features/auth/pages/index.ts',
        'src/features/auth/pages/login-page.ts',
        'src/features/projects/index.ts',
        'src/features/account/sessions/pages/index.ts',
        'src/routes/login.ts',
        'src/routes/top-level-pages-public.ts',
        'src/routes/nested-pages-public.ts',
        'src/features/auth/components/login-form.ts',
      ])

      for (const file of [
        'src/app/layouts/auth-layout.ts',
        'src/app/providers/app-providers.ts',
        'src/components/ui/button.ts',
        'src/features/auth/index.ts',
        'src/features/auth/pages/index.ts',
        'src/features/auth/pages/login-page.ts',
        'src/features/projects/index.ts',
        'src/features/account/sessions/pages/index.ts',
        'src/routes/login.ts',
        'src/routes/top-level-pages-public.ts',
        'src/routes/nested-pages-public.ts',
        'src/features/auth/components/login-form.ts',
      ]) {
        expect(architectureErrors(results, file), file).toHaveLength(0)
      }
    },
    ARCHITECTURE_GUARD_TEST_TIMEOUT_MS,
  )

  it(
    'allows generated API imports only through the public entry or Feature api adapters',
    () => {
      const allowed = [
        'src/features/auth/api/generated-client.ts',
        'src/features/auth/api/public-api-types.ts',
        'src/features/auth/components/allowed-public-api.ts',
        'src/routes/allowed-public-api.ts',
      ]
      const results = lintFixtures(allowed)

      for (const file of allowed) {
        expect(
          architectureErrors(results, file, generatedImportRuleId),
          file,
        ).toHaveLength(0)
      }
    },
    ARCHITECTURE_GUARD_TEST_TIMEOUT_MS,
  )

  it(
    'rejects generated API deep imports from non-api Feature code, routes and generated-zod',
    () => {
      const cases = [
        'src/features/auth/components/forbidden-generated.ts',
        'src/features/auth/schemas/forbidden-generated-zod.ts',
        'src/features/auth/lib/forbidden-generated-relative.ts',
        'src/features/auth/api/forbidden-generated-zod.ts',
        'src/routes/forbidden-generated.ts',
      ]
      const results = lintFixtures(cases)

      for (const file of cases) {
        expect(
          architectureErrors(results, file, generatedImportRuleId).length,
          `${file} should violate ${generatedImportRuleId}`,
        ).toBeGreaterThan(0)
      }
    },
    ARCHITECTURE_GUARD_TEST_TIMEOUT_MS,
  )

  it(
    'rejects forbidden deep, cross-feature page entry, reverse, and integration imports',
    () => {
      const cases = [
        'src/routes/deep-feature.ts',
        'src/routes/nested-pages-deep.ts',
        'src/features/auth/components/cross-feature.ts',
        'src/features/auth/components/forbidden-pages-entry.ts',
        'src/features/projects/components/forbidden-auth-pages-entry.ts',
        'src/features/auth/components/cross-relative.ts',
        'src/features/auth/components/forbidden-export.ts',
        'src/features/auth/components/forbidden-named-export.ts',
        'src/features/auth/components/forbidden-type.ts',
        'src/features/auth/components/forbidden-dynamic.ts',
        'src/features/auth/components/forbidden-i18n.ts',
        'src/features/auth/components/forbidden-theme.ts',
        'src/features/auth/components/forbidden-app.ts',
        'src/features/auth/components/forbidden-route.ts',
        'src/components/shared/forbidden-feature.ts',
        'src/components/shared/forbidden-integration.ts',
        'src/lib/forbidden-feature.ts',
        'src/hooks/forbidden-feature.ts',
        'src/integrations/api/forbidden-feature.ts',
        'src/integrations/api/forbidden-route.ts',
        'src/app/layouts/forbidden-feature.ts',
      ]
      const results = lintFixtures(cases)

      for (const file of cases) {
        const errors = architectureErrors(results, file)
        expect(
          errors.length,
          `${file} should violate ${ruleId}`,
        ).toBeGreaterThan(0)
      }
    },
    ARCHITECTURE_GUARD_TEST_TIMEOUT_MS,
  )
})
