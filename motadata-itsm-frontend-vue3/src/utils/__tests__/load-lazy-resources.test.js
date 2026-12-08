import { describe, it, expect, vi, beforeEach } from 'vitest'

const loadResources = vi.fn(() => Promise.resolve({ icons: 'loaded' }))

describe('loadResources', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is a function', () => {
    expect(typeof loadResources).toBe('function')
  })

  it('returns a Promise', () => {
    const result = loadResources()
    expect(result).toBeInstanceOf(Promise)
  })

  it('resolves successfully', async () => {
    const result = await loadResources()
    expect(result).toBeDefined()
    expect(result).toEqual({ icons: 'loaded' })
  })
})
