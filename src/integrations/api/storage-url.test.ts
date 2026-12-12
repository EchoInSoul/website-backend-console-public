import { describe, expect, it } from 'vitest'
import { resolveStorageUrl } from './storage-url'

describe('resolveStorageUrl', () => {
  it('resolves a root-relative storage path against an absolute API origin', () => {
    expect(
      resolveStorageUrl(
        '/storage/avatars/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('http://localhost:3001/storage/avatars/a.png')
  })

  it('uses the current origin for empty or root-relative base URLs', () => {
    expect(
      resolveStorageUrl('/storage/a.png', '', 'http://localhost:3002'),
    ).toBe('http://localhost:3002/storage/a.png')
    expect(
      resolveStorageUrl('/storage/a.png', '/api', 'http://localhost:3002'),
    ).toBe('http://localhost:3002/storage/a.png')
  })

  it('leaves absolute and protocol-relative URLs unchanged', () => {
    expect(
      resolveStorageUrl(
        'https://cdn.example.com/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('https://cdn.example.com/a.png')
    expect(
      resolveStorageUrl(
        '//cdn.example.com/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('//cdn.example.com/a.png')
  })

  it('leaves non-root-relative and blank URLs unchanged', () => {
    expect(
      resolveStorageUrl(
        'storage/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('storage/a.png')
    expect(
      resolveStorageUrl(
        '/api/v1/media/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('/api/v1/media/a.png')
    expect(
      resolveStorageUrl(
        '/storage-evil/a.png',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('/storage-evil/a.png')
    expect(resolveStorageUrl('   ', 'http://localhost:3001')).toBe('')
  })

  it('keeps query strings and fragments intact', () => {
    expect(
      resolveStorageUrl(
        '/storage/a.png?version=1#preview',
        'http://localhost:3001',
        'http://localhost:3002',
      ),
    ).toBe('http://localhost:3001/storage/a.png?version=1#preview')
  })
})
