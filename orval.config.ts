import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'orval'

const generatedDir = path.resolve(
  process.env.ORVAL_OUTPUT_DIR ?? 'src/integrations/api/generated',
)

export default defineConfig({
  backend: {
    input: {
      target: './openapi/backend.openapi.json',
    },
    output: {
      target: path.join(generatedDir, 'backend.ts'),
      schemas: path.join(generatedDir, 'model'),
      client: 'axios-functions',
      mode: 'tags-split',
      clean: true,
      override: {
        mutator: {
          path: './src/integrations/api/orval-mutator.ts',
          name: 'customInstance',
        },
      },
    },
  },
})
