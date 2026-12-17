//  @ts-check

import path from 'node:path'

function normalizePath(value) {
  return value.replace(/\\/g, '/')
}

function findSourceRoot(filename) {
  const normalized = normalizePath(filename)
  const marker = '/src/'
  const index = normalized.lastIndexOf(marker)
  return index === -1 ? null : normalized.slice(0, index + marker.length)
}

function resolveImportSource(filename, source) {
  const sourceRoot = findSourceRoot(filename)

  if (!sourceRoot) {
    return null
  }

  if (source.startsWith('#/')) {
    return normalizePath(`${sourceRoot}${source.slice(2)}`)
  }

  if (source.startsWith('.')) {
    return normalizePath(path.resolve(path.dirname(filename), source))
  }

  return null
}

function isInsideDirectory(resolved, directory) {
  return resolved === directory || resolved.startsWith(`${directory}/`)
}

function isTestFile(filename) {
  const normalized = normalizePath(filename)
  return (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(normalized) ||
    normalized.includes('/src/test/')
  )
}

function classifyImporter(filename) {
  const sourceRoot = findSourceRoot(filename)

  if (!sourceRoot) {
    return null
  }

  const normalized = normalizePath(filename)
  const relative = normalized.slice(sourceRoot.length)

  if (relative.startsWith('features/')) {
    const segments = relative.split('/')
    const isApiAdapter = segments.slice(1, -1).includes('api')

    return {
      sourceRoot,
      kind: isApiAdapter ? 'feature-api' : 'feature',
    }
  }

  if (relative.startsWith('routes/')) {
    return { sourceRoot, kind: 'route' }
  }

  return null
}

/** @type {import('eslint').ESLint.Plugin} */
export const generatedImportPlugin = {
  rules: {
    'no-generated-deep-imports': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Feature and route production code must import generated API contracts through the public #/integrations/api entry.',
        },
        schema: [],
        messages: {
          forbidden:
            'Deep imports into the generated API directory are forbidden here. Import types, enums and schemas from "#/integrations/api" (or call generated request functions only from a Feature api/ adapter).',
          forbiddenZod:
            'Deep imports into generated-zod are forbidden. Import generated Zod schemas from "#/integrations/api".',
        },
      },
      create(context) {
        const filename = context.filename ?? context.getFilename()

        if (isTestFile(filename)) {
          return {}
        }

        const importer = classifyImporter(filename)

        if (!importer) {
          return {}
        }

        const generatedDir = `${importer.sourceRoot}integrations/api/generated`
        const generatedZodDir = `${importer.sourceRoot}integrations/api/generated-zod`

        function checkSource(source, node) {
          if (typeof source !== 'string') {
            return
          }

          const resolved = resolveImportSource(filename, source)

          if (!resolved) {
            return
          }

          if (isInsideDirectory(resolved, generatedZodDir)) {
            context.report({ node, messageId: 'forbiddenZod' })
            return
          }

          if (
            isInsideDirectory(resolved, generatedDir) &&
            importer.kind !== 'feature-api'
          ) {
            context.report({ node, messageId: 'forbidden' })
          }
        }

        return {
          ImportDeclaration(node) {
            checkSource(node.source?.value, node)
          },
          ExportNamedDeclaration(node) {
            checkSource(node.source?.value, node)
          },
          ExportAllDeclaration(node) {
            checkSource(node.source?.value, node)
          },
          ImportExpression(node) {
            if (node.source?.type === 'Literal') {
              checkSource(node.source.value, node)
            }
          },
        }
      },
    },
  },
}

/**
 * Builds the import boundary zones for the Architecture Guard.
 *
 * Keep the rules in one place so the application config and the fixture test
 * config cannot drift apart.
 *
 * @param {readonly string[]} featureNames
 */
export function createArchitectureZones(featureNames) {
  const features = [...new Set(featureNames)].sort()
  // `features/*/*/index.ts` would also match top-level page entries such as
  // `features/auth/pages/index.ts`, so nested Feature groups are enumerated.
  // Add a new nested group pattern here when one is introduced.
  const featurePublicIndexes = [
    './src/features/*/index.ts',
    './src/features/account/*/index.ts',
    './src/features/admin/*/index.ts',
  ]
  const routePublicIndexes = [
    ...featurePublicIndexes,
    './src/features/*/pages/index.ts',
    './src/features/*/*/pages/index.ts',
  ]

  const featureZones = features.map((feature) => ({
    target: `./src/features/${feature}`,
    from: './src/features/*/**',
    except: [`./src/features/${feature}/**`, ...featurePublicIndexes],
    message: `Feature "${feature}" may only import another Feature through its public index.ts; pages/index.ts is route-only.`,
  }))

  return [
    {
      target: './src/routes',
      from: './src/features/*/**',
      except: routePublicIndexes,
      message:
        'Routes may only import a Feature public index.ts or a pages/index.ts entry; deep Feature imports are forbidden.',
    },
    {
      target: './src/integrations',
      from: './src/features',
      message: 'Integrations must not import Features.',
    },
    {
      target: './src/integrations',
      from: './src/routes',
      message: 'Integrations must not import route UI.',
    },
    {
      target: './src/components/ui',
      from: './src/features',
      message: 'components/ui must not import Features.',
    },
    {
      target: './src/components/shared',
      from: './src/features',
      message: 'components/shared must not import Features.',
    },
    {
      target: './src/components/shared',
      from: './src/integrations',
      message:
        'components/shared must not import integrations; pass external state through props.',
    },
    {
      target: './src/lib',
      from: './src/features',
      message: 'lib must not import Features.',
    },
    {
      target: './src/hooks',
      from: './src/features',
      message: 'hooks must not import Features.',
    },
    {
      target: './src/app',
      from: './src/features',
      message: 'app must not import Features; compose them in routes.',
    },
    {
      target: './src/features',
      from: './src/app',
      message: 'Features must not import app.',
    },
    {
      target: './src/features',
      from: './src/routes',
      message: 'Features must not import routes.',
    },
    {
      target: './src/features',
      from: './src/integrations/theme',
      message: 'Features must not import integrations/theme by default.',
    },
    {
      target: './src/features',
      from: './src/integrations/i18n',
      except: ['./use-locale.ts'],
      message: 'Features may only import integrations/i18n/use-locale.',
    },
    ...featureZones,
  ]
}
