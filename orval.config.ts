import { defineConfig } from 'orval'

export default defineConfig({
  backend: {
    input: {
      target: './openapi/backend.openapi.json',
    },
    output: {
      target: './src/integrations/api/generated/backend.ts',
      schemas: './src/integrations/api/generated/model',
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
