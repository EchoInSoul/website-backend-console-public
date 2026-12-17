//  @ts-check

import { readdirSync } from 'node:fs'
import { tanstackConfig } from '@tanstack/eslint-config'
import reactHooks from 'eslint-plugin-react-hooks'
import {
  createArchitectureZones,
  generatedImportPlugin,
} from './eslint.architecture.js'

const featureNames = readdirSync(new URL('./src/features', import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

export default [
  {
    ignores: [
      'eslint.config.js',
      'eslint.architecture.js',
      'prettier.config.js',
      'src/routeTree.gen.ts',
      'src/integrations/api/generated',
      'src/integrations/api/generated-zod',
      'tests/architecture',
      'dist',
      'coverage',
      '.output',
      '.tanstack',
    ],
  },
  ...tanstackConfig,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    settings: {
      'import-x/parsers': {
        '@typescript-eslint/parser': ['.ts', '.tsx'],
      },
      'import-x/resolver': {
        typescript: { project: './tsconfig.json' },
      },
    },
    languageOptions: {
      parserOptions: {
        project: false,
        projectService: true,
      },
    },
    rules: {
      'import/no-cycle': 'error',
      'import/order': 'warn',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-misused-promises': 'warn',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
        },
      ],
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      'console-architecture': generatedImportPlugin,
    },
    rules: {
      'console-architecture/no-generated-deep-imports': 'error',
      'import/no-restricted-paths': [
        'error',
        { zones: createArchitectureZones(featureNames) },
      ],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}'],
    rules: {
      'console-architecture/no-generated-deep-imports': 'off',
      'import/no-restricted-paths': 'off',
    },
  },
]
