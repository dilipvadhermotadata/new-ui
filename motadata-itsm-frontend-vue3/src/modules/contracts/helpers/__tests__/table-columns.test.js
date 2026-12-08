import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('lodash/maxBy', () => ({ default: vi.fn(() => 17) }))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns frozen array', () => {
    const result = getAvailableColumnsForTable([])
    expect(Object.isFrozen(result)).toBe(true)
  })

  it('returns default columns when no custom fields', () => {
    const result = getAvailableColumnsForTable([])
    expect(result.length).toBeGreaterThanOrEqual(15)
  })

  it('first column is ID with key "name"', () => {
    const result = getAvailableColumnsForTable([])
    expect(result[0].key).toBe('name')
    expect(result[0].default).toBe(true)
    expect(result[0].disabled).toBe(true)
  })

  it('second column is displayName', () => {
    const result = getAvailableColumnsForTable([])
    expect(result[1].key).toBe('displayName')
    expect(result[1].default).toBe(true)
    expect(result[1].sortable).toBe(true)
  })

  it('includes all expected default column keys', () => {
    const result = getAvailableColumnsForTable([])
    const keys = result.map((c) => c.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'name',
        'displayName',
        'contractTypeId',
        'contractNumber',
        'activationStartTime',
        'activationEndTime',
        'contractStatus',
        'vendorId',
        'maintainceCost',
        'technicianId',
        'renewalDate',
        'departmentId',
        'tags',
        'createdById',
        'updatedTime',
        'updatedById',
      ])
    )
  })

  it('appends custom fields after default columns', () => {
    const customFields = [
      { id: 100, title: 'Custom1', inputType: 'text', type: 'text' },
      { id: 200, title: 'Custom2', inputType: 'dropdown', type: 'dropdown' },
    ]
    const result = getAvailableColumnsForTable(customFields)
    const customKeys = result.filter((c) => /^\d+$/.test(c.key))
    expect(customKeys).toHaveLength(2)
    expect(customKeys[0].key).toBe('100')
    expect(customKeys[0].name).toBe('Custom1')
    expect(customKeys[1].key).toBe('200')
  })

  it('sets wider width for datetime custom fields', () => {
    const customFields = [{ id: 300, title: 'Date Field', inputType: 'datetime', type: 'datetime' }]
    const result = getAvailableColumnsForTable(customFields)
    const dateField = result.find((c) => c.key === '300')
    expect(dateField.width).toBe('220px')
  })

  it('sets standard width for non-datetime custom fields', () => {
    const customFields = [{ id: 400, title: 'Text Field', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(customFields)
    const textField = result.find((c) => c.key === '400')
    expect(textField.width).toBe('150px')
  })

  it('includes tree property for dependent custom fields', () => {
    const customFields = [
      {
        id: 500,
        title: 'Dependent',
        inputType: 'dependent',
        type: 'dependent',
        tree: [{ id: 1, label: 'Root' }],
      },
    ]
    const result = getAvailableColumnsForTable(customFields)
    const depField = result.find((c) => c.key === '500')
    expect(depField.tree).toEqual([{ id: 1, label: 'Root' }])
  })

  it('custom fields have default=false', () => {
    const customFields = [{ id: 600, title: 'Field', inputType: 'text', type: 'text' }]
    const result = getAvailableColumnsForTable(customFields)
    const field = result.find((c) => c.key === '600')
    expect(field.default).toBe(false)
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  it('marks the technicianId column sortable', () => {
    expect(getAvailableColumnsForTable([]).find((c) => c.key === 'technicianId').sortable).toBe(
      true
    )
  })
})
