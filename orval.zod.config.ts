import path from 'node:path'
import process from 'node:process'
import { defineConfig } from 'orval'

const generatedDir = path.resolve(
  process.env.ORVAL_ZOD_OUTPUT_DIR ?? 'src/integrations/api/generated-zod',
)

export default defineConfig({
  backendZod: {
    input: {
      target: './openapi/backend.openapi.json',
    },
    output: {
      target: path.join(generatedDir, 'zod.ts'),
      client: 'zod',
      mode: 'single',
      clean: true,
      override: {
        zod: {
          version: 4,
          generateReusableSchemas: true,
          strict: {
            body: true,
            query: true,
            param: true,
            header: true,
            response: true,
          },
        },
      },
    },
  },
})
