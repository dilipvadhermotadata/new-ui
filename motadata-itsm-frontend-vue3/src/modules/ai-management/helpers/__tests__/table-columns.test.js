import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('ai-management/helpers/table-columns', () => {
  const columns = getAvailableColumnsForTable()

  it('returns a non-empty array of column definitions', () => {
    expect(Array.isArray(columns)).toBe(true)
    expect(columns.length).toBeGreaterThan(0)
  })

  it('every column has the required shape', () => {
    columns.forEach((col) => {
      expect(col).toHaveProperty('name')
      expect(col).toHaveProperty('key')
      expect(typeof col.key).toBe('string')
      expect(col.key.length).toBeGreaterThan(0)
      expect(typeof col.name).toBe('string')
      expect('default' in col).toBe(true)
      expect(typeof col.default).toBe('boolean')
      expect('order' in col).toBe(true)
      expect(typeof col.order).toBe('number')
    })
  })

  it('contains the canonical agent columns by key', () => {
    const keys = columns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
    expect(keys).toContain('status')
    expect(keys).toContain('createdById')
    expect(keys).toContain('createdTime')
  })

  it('marks the name column as disabled (cannot be hidden) and not sortable', () => {
    const nameCol = columns.find((c) => c.key === 'name')
    expect(nameCol.disabled).toBe(true)
    expect(nameCol.sortable).toBe(false)
    expect(nameCol.default).toBe(true)
  })

  it('keeps the actions column wide enough for the inline action icons', () => {
    // 3 x 24px icon buttons (min-w-24 = 96px on the menu) + 16px cell padding.
    const actions = columns.find((c) => c.key === 'actions')
    expect(parseInt(actions.minWidth, 10)).toBeGreaterThanOrEqual(112)
    expect(parseInt(actions.width, 10)).toBeGreaterThanOrEqual(112)
  })

  it('every column key is unique', () => {
    const keys = columns.map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('every order is a positive number', () => {
    columns.forEach((c) => expect(c.order).toBeGreaterThan(0))
  })
})
