import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, fn) => {
    let max = -Infinity
    arr.forEach((item) => {
      const val = typeof fn === 'function' ? fn(item) : item[fn]
      if (val > max) max = val
    })
    return max
  }),
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns default columns with correct keys', () => {
    const result = getAvailableColumnsForTable([])
    const keys = result.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('statusId')
    expect(keys).toContain('orderNumber')
    expect(keys).toContain('technicianId')
    expect(keys).toContain('vendorId')
    expect(keys).toContain('totalCost')
    expect(keys).toContain('createdAt')
    expect(keys).toContain('tags')
  })

  it('default columns have required fields', () => {
    const result = getAvailableColumnsForTable([])
    result.forEach((col) => {
      expect(col).toHaveProperty('name')
      expect(col).toHaveProperty('key')
      expect(col).toHaveProperty('order')
    })
  })

  it('has 27 default columns', () => {
    const result = getAvailableColumnsForTable([])
    expect(result).toHaveLength(27)
  })

  it('appends custom fields after defaults', () => {
    const customFields = [{ id: 100, title: 'Custom1', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(customFields)
    expect(result).toHaveLength(28)
    expect(result[27].key).toBe('100')
    expect(result[27].name).toBe('Custom1')
  })

  it('custom datetime fields get wider width', () => {
    const customFields = [{ id: 200, title: 'Date Field', inputType: 'datetime', type: 'datetime' }]
    const result = getAvailableColumnsForTable(customFields)
    const customCol = result.find((c) => c.key === '200')
    expect(customCol.width).toBe('220px')
  })

  it('custom dependent fields include tree', () => {
    const customFields = [
      {
        id: 300,
        title: 'Dept',
        inputType: 'dependent',
        type: 'dependent',
        tree: [{ id: 1, name: 'Root' }],
      },
    ]
    const result = getAvailableColumnsForTable(customFields)
    const customCol = result.find((c) => c.key === '300')
    expect(customCol.tree).toEqual([{ id: 1, name: 'Root' }])
  })

  it('returns a frozen array', () => {
    const result = getAvailableColumnsForTable([])
    expect(Object.isFrozen(result)).toBe(true)
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  it.each(['requesterId', 'technicianId'])('marks %s sortable', (key) => {
    expect(getAvailableColumnsForTable([]).find((c) => c.key === key).sortable).toBe(true)
  })
})
