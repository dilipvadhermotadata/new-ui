import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('user-survey/helpers/table-columns', () => {
  const cols = getAvailableColumnsForTable()

  it('returns a frozen array (mutations are blocked)', () => {
    expect(Array.isArray(cols)).toBe(true)
    expect(Object.isFrozen(cols)).toBe(true)
  })

  it('returns at least the 17 table columns currently in the survey list', () => {
    expect(cols.length).toBe(17)
  })

  it('every column has the required shape (name, key, order, minWidth/width)', () => {
    cols.forEach((col) => {
      expect(typeof col.name).toBe('string')
      expect(typeof col.key).toBe('string')
      expect(typeof col.order).toBe('number')
      expect(col.minWidth).toBeDefined()
      expect(col.width).toBeDefined()
    })
  })

  it('column keys are unique', () => {
    const keys = cols.map((c) => c.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('three default columns are forced visible (id, displayName, surveyStatus)', () => {
    const defaults = cols.filter((c) => c.default).map((c) => c.key)
    expect(defaults).toEqual(expect.arrayContaining(['name', 'displayName', 'surveyStatus']))
  })

  it('id and displayName are disabled (cannot be hidden by user)', () => {
    expect(cols.find((c) => c.key === 'name').disabled).toBe(true)
    expect(cols.find((c) => c.key === 'displayName').disabled).toBe(true)
  })

  it('sortable columns include status, dates, owner createdBy timestamps', () => {
    const sortableKeys = cols.filter((c) => c.sortable).map((c) => c.key)
    expect(sortableKeys).toEqual(
      expect.arrayContaining([
        'surveyStatus',
        'surveyStartDate',
        'surveyEndDate',
        'createdTime',
        'updatedTime',
        'lastClosedTime',
        'createdById',
      ])
    )
  })

  it('order values are unique (no two columns share a position)', () => {
    const orders = cols.map((c) => c.order)
    expect(new Set(orders).size).toBe(orders.length)
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  it('marks the owner column sortable', () => {
    expect(getAvailableColumnsForTable().find((c) => c.key === 'owner').sortable).toBe(true)
  })
})
