import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@constants', () => ({
  default: {
    TECHNICIAN: 'technician',
    REQUESTER: 'requester',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, fn) => arr.reduce((max, item) => (fn(item) > fn(max) ? item : max), arr[0])),
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns an array', () => {
    const cols = getAvailableColumnsForTable('technician', [], [])
    expect(Array.isArray(cols)).toBe(true)
  })

  it('returns columns for technician module', () => {
    const cols = getAvailableColumnsForTable('technician', [], [])
    expect(cols.length).toBeGreaterThan(0)
  })

  it('returns columns for requester module', () => {
    const cols = getAvailableColumnsForTable('requester', [], [])
    expect(cols.length).toBeGreaterThan(0)
  })

  it('always includes name column', () => {
    const cols = getAvailableColumnsForTable('technician', [], [])
    const nameCol = cols.find((c) => c.key === 'name')
    expect(nameCol).toBeDefined()
    expect(nameCol.disabled).toBe(true)
    expect(nameCol.default).toBe(true)
  })

  it('always includes email column', () => {
    const cols = getAvailableColumnsForTable('requester', [], [])
    const emailCol = cols.find((c) => c.key === 'email')
    expect(emailCol).toBeDefined()
    expect(emailCol.disabled).toBe(true)
  })

  it('includes vip column only for requester', () => {
    const techCols = getAvailableColumnsForTable('technician', [], [])
    const reqCols = getAvailableColumnsForTable('requester', [], [])
    expect(techCols.find((c) => c.key === 'vip')).toBeUndefined()
    expect(reqCols.find((c) => c.key === 'vip')).toBeDefined()
  })

  it('includes support_level column only for technician', () => {
    const techCols = getAvailableColumnsForTable('technician', [], [])
    const reqCols = getAvailableColumnsForTable('requester', [], [])
    expect(techCols.find((c) => c.key === 'usersupportLevel')).toBeDefined()
    expect(reqCols.find((c) => c.key === 'usersupportLevel')).toBeUndefined()
  })

  it('includes accessScopes column when not in disallowedColumns', () => {
    const cols = getAvailableColumnsForTable('technician', [], [])
    expect(cols.find((c) => c.key === 'accessScopes')).toBeDefined()
  })

  it('excludes accessScopes column when in disallowedColumns', () => {
    const cols = getAvailableColumnsForTable('technician', [], ['accessScopes'])
    expect(cols.find((c) => c.key === 'accessScopes')).toBeUndefined()
  })

  it('appends custom field columns', () => {
    const customFields = [{ id: 101, title: 'Custom Field 1', inputType: 'text', type: 'text' }]
    const cols = getAvailableColumnsForTable('technician', customFields, [])
    const customCol = cols.find((c) => c.key === '101')
    expect(customCol).toBeDefined()
    expect(customCol.name).toBe('Custom Field 1')
  })

  it('sets correct width for datetime custom fields', () => {
    const customFields = [
      { id: 202, title: 'DateTime Field', inputType: 'datetime', type: 'datetime' },
    ]
    const cols = getAvailableColumnsForTable('technician', customFields, [])
    const col = cols.find((c) => c.key === '202')
    expect(col.width).toBe('220px')
  })

  it('sets correct width for non-datetime custom fields', () => {
    const customFields = [{ id: 303, title: 'Text Field', inputType: 'text', type: 'text' }]
    const cols = getAvailableColumnsForTable('technician', customFields, [])
    const col = cols.find((c) => c.key === '303')
    expect(col.width).toBe('150px')
  })

  it('adds tree property for dependent type custom fields', () => {
    const customFields = [
      { id: 404, title: 'Dep Field', inputType: 'dependent', type: 'dependent', tree: [1, 2] },
    ]
    const cols = getAvailableColumnsForTable('technician', customFields, [])
    const col = cols.find((c) => c.key === '404')
    expect(col.tree).toEqual([1, 2])
  })

  it('returns a frozen array', () => {
    const cols = getAvailableColumnsForTable('technician', [], [])
    expect(Object.isFrozen(cols)).toBe(true)
  })

  it('handles undefined disallowedColumns', () => {
    const cols = getAvailableColumnsForTable('technician', [], undefined)
    expect(Array.isArray(cols)).toBe(true)
    expect(cols.length).toBeGreaterThan(0)
  })
})
