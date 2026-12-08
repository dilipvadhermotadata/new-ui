import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key, n) => key),
}))

vi.mock('@constants', () => ({
  default: { PATCH: 'patch' },
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns columns filtered by moduleName', () => {
    const cols = getAvailableColumnsForTable('patch')
    expect(cols.length).toBeGreaterThan(0)
    cols.forEach((c) => expect(c.modules).toContain('patch'))
  })

  it('returns empty array for unknown module', () => {
    const cols = getAvailableColumnsForTable('unknown_module')
    expect(cols).toHaveLength(0)
  })

  it('result is frozen (immutable)', () => {
    const cols = getAvailableColumnsForTable('patch')
    expect(Object.isFrozen(cols)).toBe(true)
  })

  it('includes mandatory columns name and title', () => {
    const cols = getAvailableColumnsForTable('patch')
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('title')
  })

  it('name and title columns are disabled (always shown)', () => {
    const cols = getAvailableColumnsForTable('patch')
    const nameCol = cols.find((c) => c.key === 'name')
    const titleCol = cols.find((c) => c.key === 'title')
    expect(nameCol.disabled).toBe(true)
    expect(titleCol.disabled).toBe(true)
  })

  it('default columns have default: true', () => {
    const cols = getAvailableColumnsForTable('patch')
    const defaultCols = cols.filter((c) => c.default)
    expect(defaultCols.length).toBeGreaterThan(0)
  })

  it('every column has a key and name', () => {
    const cols = getAvailableColumnsForTable('patch')
    cols.forEach((c) => {
      expect(c.key).toBeDefined()
      expect(c.name).toBeDefined()
    })
  })
})
