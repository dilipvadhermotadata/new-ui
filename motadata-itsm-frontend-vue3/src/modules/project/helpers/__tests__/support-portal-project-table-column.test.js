import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => `t:${k}`,
  getRootPluaralTranslator: () => (k) => `tc:${k}`,
}))

import { getAvailableColumnsForTable } from '../support-portal-project-table-column'

describe('getAvailableColumnsForTable (support portal)', () => {
  it('returns default columns for portal view', () => {
    const cols = getAvailableColumnsForTable([])
    expect(cols.length).toBeGreaterThan(0)
  })

  it('first column is name and is default + disabled', () => {
    const cols = getAvailableColumnsForTable([])
    expect(cols[0].key).toBe('name')
    expect(cols[0].default).toBe(true)
    expect(cols[0].disabled).toBe(true)
  })

  it('every column has name, key, and order', () => {
    const cols = getAvailableColumnsForTable([])
    for (const col of cols) {
      expect(col.name).toBeDefined()
      expect(col.key).toBeDefined()
      expect(col.order).toBeGreaterThan(0)
    }
  })

  it('appends custom fields after defaults', () => {
    const customFields = [
      { id: 100, title: 'Custom1', inputType: 'text', type: 'string' },
    ]
    const cols = getAvailableColumnsForTable(customFields)
    const customCol = cols.find((c) => c.key === '100')
    expect(customCol).toBeDefined()
    expect(customCol.name).toBe('Custom1')
    expect(customCol.default).toBe(false)
  })

  it('SystemFieldRest custom fields use paramName as key', () => {
    const customFields = [
      { id: 500, title: 'SysField', inputType: 'text', type: 'SystemFieldRest', paramName: 'sysField' },
    ]
    const cols = getAvailableColumnsForTable(customFields)
    const sysCol = cols.find((c) => c.key === 'sysField')
    expect(sysCol).toBeDefined()
  })

  it('result is frozen (immutable)', () => {
    const cols = getAvailableColumnsForTable([])
    expect(Object.isFrozen(cols)).toBe(true)
  })
})
