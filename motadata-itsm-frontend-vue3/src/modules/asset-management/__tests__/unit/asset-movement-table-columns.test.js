import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { getAvailableColumnsForTable } from '../../helpers/asset-movement-table-columns'

describe('getAvailableColumnsForTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns an array', () => {
    expect(Array.isArray(getAvailableColumnsForTable())).toBe(true)
  })

  it('returns frozen array', () => {
    const result = getAvailableColumnsForTable()
    expect(Object.isFrozen(result)).toBe(true)
  })

  it('returns at least 10 columns', () => {
    expect(getAvailableColumnsForTable().length).toBeGreaterThanOrEqual(10)
  })

  it('each column has name and key properties', () => {
    getAvailableColumnsForTable().forEach((col) => {
      expect(col).toHaveProperty('name')
      expect(col).toHaveProperty('key')
    })
  })

  it('first column is the ID column', () => {
    const cols = getAvailableColumnsForTable()
    expect(cols[0].key).toBe('name')
    expect(cols[0].disabled).toBe(true)
    expect(cols[0].default).toBe(true)
  })

  it('columns include status, movementType, and requesterId', () => {
    const cols = getAvailableColumnsForTable()
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('status')
    expect(keys).toContain('movementType')
    expect(keys).toContain('requesterId')
  })

  it('columns have order property', () => {
    getAvailableColumnsForTable().forEach((col) => {
      expect(col).toHaveProperty('order')
    })
  })

  it('columns have minWidth property', () => {
    getAvailableColumnsForTable().forEach((col) => {
      expect(col).toHaveProperty('minWidth')
    })
  })
})
