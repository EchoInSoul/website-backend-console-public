//  @ts-check

import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { tanstackConfig } from '@tanstack/eslint-config'
import {
  createArchitectureZones,
  generatedImportPlugin,
} from '../../eslint.architecture.js'

const fixtureRoot = path.dirname(fileURLToPath(import.meta.url))
const fixtureSourceRoot = path.join(fixtureRoot, 'fixtures')

export default [
  ...tanstackConfig,
  {
    files: ['**/*.ts'],
    settings: {
      'import-x/parsers': {
        '@typescript-eslint/parser': ['.ts'],
      },
      'import-x/resolver': {
        typescript: {
          project: path.join(fixtureSourceRoot, 'tsconfig.json'),
        },
      },
    },
    languageOptions: {
      parserOptions: {
        project: path.join(fixtureSourceRoot, 'tsconfig.json'),
        tsconfigRootDir: fixtureSourceRoot,
      },
    },
    plugins: {
      'console-architecture': generatedImportPlugin,
    },
    rules: {
      'console-architecture/no-generated-deep-imports': 'error',
      'import/no-restricted-paths': [
        'error',
        {
          basePath: fixtureSourceRoot,
          zones: createArchitectureZones(['auth', 'projects']),
        },
      ],
    },
  },
]
