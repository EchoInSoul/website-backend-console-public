//  @ts-check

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
