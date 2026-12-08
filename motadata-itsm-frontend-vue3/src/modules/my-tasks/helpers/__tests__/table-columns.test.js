import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

import { getAvailableColumnsForTable } from '../table-columns.js'

describe('getAvailableColumnsForTable', () => {
  it('returns a frozen array', () => {
    const result = getAvailableColumnsForTable([])
    expect(Object.isFrozen(result)).toBe(true)
  })

  it('returns 10 default columns when no custom fields', () => {
    const result = getAvailableColumnsForTable([])
    expect(result).toHaveLength(10)
  })

  it('first column is subject with disabled=true', () => {
    const result = getAvailableColumnsForTable([])
    const subject = result.find((c) => c.key === 'subject')
    expect(subject).toBeDefined()
    expect(subject.disabled).toBe(true)
  })

  it('subject column has minWidth 300px', () => {
    const result = getAvailableColumnsForTable([])
    const col = result.find((c) => c.key === 'subject')
    expect(col.minWidth).toBe('300px')
  })

  it('reference column is second and not disabled', () => {
    const result = getAvailableColumnsForTable([])
    const col = result.find((c) => c.key === 'reference')
    expect(col).toBeDefined()
    expect(col.disabled).toBe(false)
  })

  it('taskTypeId column exists', () => {
    const result = getAvailableColumnsForTable([])
    expect(result.find((c) => c.key === 'taskTypeId')).toBeDefined()
  })

  it('technicianId column is sortable', () => {
    const result = getAvailableColumnsForTable([])
    const col = result.find((c) => c.key === 'technicianId')
    expect(col.sortable).toBe(true)
  })

  it('statusId column is sortable', () => {
    const result = getAvailableColumnsForTable([])
    const col = result.find((c) => c.key === 'statusId')
    expect(col.sortable).toBe(true)
  })

  it('priorityId column is sortable', () => {
    const result = getAvailableColumnsForTable([])
    const col = result.find((c) => c.key === 'priorityId')
    expect(col.sortable).toBe(true)
  })

  it('appends custom fields after default columns', () => {
    const custom = [{ id: 101, title: 'My Field', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(custom)
    expect(result).toHaveLength(11)
    const customCol = result.find((c) => c.key === '101')
    expect(customCol).toBeDefined()
    expect(customCol.name).toBe('My Field')
  })

  it('custom datetime field gets wider width', () => {
    const custom = [{ id: 200, title: 'Created', inputType: 'datetime', type: 'datetime' }]
    const result = getAvailableColumnsForTable(custom)
    const col = result.find((c) => c.key === '200')
    expect(col.width).toBe('220px')
  })

  it('non-datetime custom field gets 150px width', () => {
    const custom = [{ id: 300, title: 'Notes', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(custom)
    const col = result.find((c) => c.key === '300')
    expect(col.width).toBe('150px')
  })

  it('dependent custom field has tree property', () => {
    const tree = { nodes: [] }
    const custom = [{ id: 400, title: 'Dep', inputType: 'dependent', type: 'dependent', tree }]
    const result = getAvailableColumnsForTable(custom)
    const col = result.find((c) => c.key === '400')
    expect(col.tree).toEqual(tree)
  })

  it('non-dependent custom field has no tree property', () => {
    const custom = [{ id: 500, title: 'Text', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(custom)
    const col = result.find((c) => c.key === '500')
    expect(col.tree).toBeUndefined()
  })

  it('custom field default is false', () => {
    const custom = [{ id: 600, title: 'X', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(custom)
    const col = result.find((c) => c.key === '600')
    expect(col.default).toBe(false)
  })

  it('all default columns have class text-ellipsis', () => {
    const result = getAvailableColumnsForTable([])
    result.slice(0, 10).forEach((col) => {
      expect(col.class).toBe('text-ellipsis')
    })
  })

  it('multiple custom fields all appended', () => {
    const custom = [
      { id: 1, title: 'A', inputType: 'text', type: 'text' },
      { id: 2, title: 'B', inputType: 'text', type: 'text' },
    ]
    const result = getAvailableColumnsForTable(custom)
    expect(result).toHaveLength(12)
  })
})
