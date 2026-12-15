import { describe, expect, it } from 'vitest'
import { hasNonCanonicalSearch, parseSearchPage } from '#/routes/-search-params'

describe('route search params helpers', () => {
  it('parses positive safe integer page values without an upper bound', () => {
    expect(parseSearchPage(1)).toBe(1)
    expect(parseSearchPage(999)).toBe(999)
    expect(parseSearchPage('42')).toBe(42)
    expect(parseSearchPage(' 7 ')).toBe(7)
  })

  it('falls back for invalid page values', () => {
    expect(parseSearchPage(0, 2)).toBe(2)
    expect(parseSearchPage(-1)).toBe(1)
    expect(parseSearchPage(1.5)).toBe(1)
    expect(parseSearchPage('abc')).toBe(1)
    expect(parseSearchPage('')).toBe(1)
    expect(parseSearchPage(Number.MAX_SAFE_INTEGER + 1)).toBe(1)
    expect(parseSearchPage(null)).toBe(1)
  })

  it('detects unknown, missing, and non-normalized search values', () => {
    expect(
      hasNonCanonicalSearch(
        { page: 2, search: 'neo' },
        { page: 2, search: 'neo' },
      ),
    ).toBe(false)
    expect(hasNonCanonicalSearch({ page: 0 }, { page: 1 })).toBe(true)
    expect(hasNonCanonicalSearch({ page: 1, unknown: '1' }, { page: 1 })).toBe(
      true,
    )
    expect(hasNonCanonicalSearch({ page: 1, search: '' }, { page: 1 })).toBe(
      true,
    )
  })
})
