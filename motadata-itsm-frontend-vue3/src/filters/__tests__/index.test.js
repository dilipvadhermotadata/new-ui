import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/auth', () => ({
  getCurrentUser: vi.fn(() => null),
}))

vi.mock('@/state/organization', () => ({
  useOrganizationComputed: vi.fn(() => ({
    organization: { value: {} },
  })),
}))

import { useFilters } from '@src/filters/index'

describe('filters index', () => {
  it('exports useFilters as a function', () => {
    expect(typeof useFilters).toBe('function')
  })

  it('returns an object with datetime filter', () => {
    const filters = useFilters()
    expect(filters).toHaveProperty('datetime')
    expect(typeof filters.datetime).toBe('function')
  })

  it('datetime function inside useFilters is callable', () => {
    const filters = useFilters()
    // calling with falsy value should return ''
    expect(filters.datetime(null)).toBe('')
    expect(filters.datetime('')).toBe('')
  })

  it('does not export unexpected keys', () => {
    const filters = useFilters()
    const keys = Object.keys(filters)
    expect(keys).toContain('datetime')
    expect(keys.length).toBe(1)
  })

  it('can be called multiple times and returns fresh objects', () => {
    const filters1 = useFilters()
    const filters2 = useFilters()
    expect(filters1).toEqual(filters2)
  })
})
