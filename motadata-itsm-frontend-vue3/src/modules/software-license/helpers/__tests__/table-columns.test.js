/**
 * Test type: Unit (pure helper)
 * Covers: getAvailableColumnsForTable — default columns + custom field merging
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable', () => {
  it('returns 12 default columns when no custom fields provided', () => {
    const cols = getAvailableColumnsForTable()
    expect(cols).toHaveLength(12)
  })

  it('returns 12 default columns when custom fields is empty array', () => {
    const cols = getAvailableColumnsForTable([])
    expect(cols).toHaveLength(12)
  })

  it('returns frozen array', () => {
    const cols = getAvailableColumnsForTable()
    expect(Object.isFrozen(cols)).toBe(true)
  })

  it('includes id, displayName, productId, licenceTypeId in default columns', () => {
    const cols = getAvailableColumnsForTable()
    const keys = cols.map((c) => c.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'name',
        'displayName',
        'productId',
        'licenceTypeId',
        'purchaseCount',
        'allocationCount',
        'totalInstallation',
        'expiryDate',
      ])
    )
  })

  it('marks the original default columns as default: true', () => {
    const cols = getAvailableColumnsForTable()
    cols.slice(0, 8).forEach((c) => expect(c.default).toBe(true))
  })

  it('offers location, department, vendor and company as optional columns', () => {
    const cols = getAvailableColumnsForTable()
    const added = cols.slice(8)
    expect(added.map((c) => c.key)).toEqual(['locationId', 'departmentId', 'vendorId', 'companyId'])
    expect(added.map((c) => c.name)).toEqual(['location', 'department', 'vendor', 'company'])
    added.forEach((c) => {
      expect(c.default).toBe(false)
      expect(c.disabled).toBe(false)
    })
    expect(added.map((c) => c.order)).toEqual([9, 10, 11, 12])
  })

  it('appends custom fields after default columns', () => {
    const customFields = [{ id: 100, title: 'Custom Field', inputType: 'text', type: 'text' }]
    const cols = getAvailableColumnsForTable(customFields)
    expect(cols).toHaveLength(13)
    expect(cols[12].key).toBe('100')
    expect(cols[12].name).toBe('Custom Field')
    expect(cols[12].default).toBe(false)
    expect(cols[12].order).toBe(13)
  })

  it('uses wide width for datetime custom fields', () => {
    const customFields = [{ id: 1, title: 'D', inputType: 'datetime', type: 'datetime' }]
    const cols = getAvailableColumnsForTable(customFields)
    expect(cols[12].width).toBe('220px')
  })

  it('attaches tree property for dependent custom fields', () => {
    const tree = { x: 1 }
    const customFields = [{ id: 1, title: 'Dep', inputType: 'dropdown', type: 'dependent', tree }]
    const cols = getAvailableColumnsForTable(customFields)
    expect(cols[12].tree).toBe(tree)
  })

  it('orders custom fields sequentially after the highest default order', () => {
    const customFields = [
      { id: 1, title: 'A', inputType: 'text', type: 'text' },
      { id: 2, title: 'B', inputType: 'text', type: 'text' },
    ]
    const cols = getAvailableColumnsForTable(customFields)
    expect(cols[12].order).toBe(13)
    expect(cols[13].order).toBe(14)
  })
})
