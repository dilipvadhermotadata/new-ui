import { describe, it, expect, vi } from 'vitest'

import { getAvailableColumnsForTable } from '../table-columns'

describe('getAvailableColumnsForTable (technician)', () => {
  const t = (k) => `t:${k}`
  const tc = (k) => `tc:${k}`

  it('returns 23 default columns with no custom fields', () => {
    const cols = getAvailableColumnsForTable([], { t, tc })
    expect(cols).toHaveLength(23)
  })

  it('first two columns (name, displayName) are default and disabled', () => {
    const cols = getAvailableColumnsForTable([], { t, tc })
    expect(cols[0].key).toBe('name')
    expect(cols[0].default).toBe(true)
    expect(cols[0].disabled).toBe(true)
    expect(cols[1].key).toBe('displayName')
    expect(cols[1].default).toBe(true)
    expect(cols[1].disabled).toBe(true)
  })

  it('every column has name, key, and order', () => {
    const cols = getAvailableColumnsForTable([], { t, tc })
    for (const col of cols) {
      expect(col.name).toBeDefined()
      expect(col.key).toBeDefined()
      expect(col.order).toBeGreaterThan(0)
    }
  })

  it('appends custom field columns after defaults', () => {
    const customFields = [
      { id: 100, title: 'Custom1', inputType: 'text', type: 'string' },
      { id: 101, title: 'Custom2', inputType: 'text', type: 'datetime' },
    ]
    const cols = getAvailableColumnsForTable(customFields, { t, tc })
    expect(cols).toHaveLength(25)
    expect(cols[23].key).toBe('100')
    expect(cols[23].name).toBe('Custom1')
    expect(cols[23].default).toBe(false)
    expect(cols[23].fieldType).toBe('text')
  })

  it('datetime custom fields get wider width (220px)', () => {
    const customFields = [{ id: 200, title: 'DateField', inputType: 'date', type: 'datetime' }]
    const cols = getAvailableColumnsForTable(customFields, { t, tc })
    const dateCol = cols.find((c) => c.key === '200')
    expect(dateCol.width).toBe('220px')
  })

  it('dependent custom fields include tree property', () => {
    const mockTree = { id: 1, children: [] }
    const customFields = [
      { id: 300, title: 'Dep', inputType: 'select', type: 'dependent', tree: mockTree },
    ]
    const cols = getAvailableColumnsForTable(customFields, { t, tc })
    const depCol = cols.find((c) => c.key === '300')
    expect(depCol.tree).toBe(mockTree)
  })

  it('uses identity functions when no translationFunctions provided', () => {
    const cols = getAvailableColumnsForTable([])
    expect(cols[0].name).toBe('name')
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  it('marks the technicianId column sortable', () => {
    const cols = getAvailableColumnsForTable([], { t: (k) => k, tc: (k) => k })
    expect(cols.find((c) => c.key === 'technicianId').sortable).toBe(true)
  })
})
