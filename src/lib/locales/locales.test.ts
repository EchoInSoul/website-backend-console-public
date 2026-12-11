import { describe, expect, test } from 'vitest'
import { SUPPORTED_LOCALES } from '../i18n'
import en from './en.json'
import zhCN from './zh-CN.json'

const resources: Record<string, unknown> = { 'zh-CN': zhCN, en }

function flattenValues(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') {
    return { [prefix]: value }
  }
  if (typeof value !== 'object' || value === null) {
    return {}
  }
  return Object.entries(value).reduce<Record<string, string>>(
    (result, [key, child]) => ({
      ...result,
      ...flattenValues(child, prefix ? `${prefix}.${key}` : key),
    }),
    {},
  )
}

function interpolationTokens(value: string): string[] {
  return [...value.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()
}

const baseline = flattenValues(zhCN)

describe('locale resources', () => {
  test('every supported locale has a resource file', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(resources[locale], `${locale} is missing`).toBeDefined()
    }
  })

  for (const locale of SUPPORTED_LOCALES.filter((item) => item !== 'zh-CN')) {
    test(`${locale} has the same keys as zh-CN`, () => {
      expect(Object.keys(flattenValues(resources[locale])).sort()).toEqual(
        Object.keys(baseline).sort(),
      )
    })

    test(`${locale} interpolation placeholders match zh-CN`, () => {
      const values = flattenValues(resources[locale])
      for (const [key, text] of Object.entries(baseline)) {
        expect(
          interpolationTokens(values[key] ?? ''),
          `${key} placeholders differ`,
        ).toEqual(interpolationTokens(text))
      }
    })
  }
})
