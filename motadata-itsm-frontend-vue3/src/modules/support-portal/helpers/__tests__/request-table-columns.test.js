import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

import { getAvailableColumnsForTable } from '../request-table-columns'

describe('request-table-columns - getAvailableColumnsForTable', () => {
  describe('default columns', () => {
    it('returns a frozen array', () => {
      const result = getAvailableColumnsForTable([], [])
      expect(Object.isFrozen(result)).toBe(true)
    })

    it('includes subject column as default and disabled with order 1', () => {
      const result = getAvailableColumnsForTable([], [])
      const subject = result.find((c) => c.key === 'subject')
      expect(subject).toBeDefined()
      expect(subject.default).toBe(true)
      expect(subject.disabled).toBe(true)
      expect(subject.order).toBe(1)
    })

    it('includes createdBy column as default', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'createdBy')
      expect(col).toBeDefined()
      expect(col.default).toBe(true)
    })

    it('includes createdAt column as default', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'createdAt')
      expect(col).toBeDefined()
      expect(col.default).toBe(true)
    })

    it('gives createdAt enough minWidth/width to fit a full formatted datetime', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'createdAt')
      expect(col.minWidth).toBe('200px')
      expect(col.width).toBe('220px')
    })

    it('includes lastResolvedTime as non-default', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'lastResolvedTime')
      expect(col).toBeDefined()
      expect(col.default).toBe(false)
    })

    it('gives lastResolvedTime enough minWidth to fit a full formatted datetime', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'lastResolvedTime')
      expect(col.minWidth).toBe('200px')
    })

    it('includes lastClosedTime as non-default', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'lastClosedTime')
      expect(col).toBeDefined()
      expect(col.default).toBe(false)
    })

    it('gives lastClosedTime enough minWidth to fit a full formatted datetime', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'lastClosedTime')
      expect(col.minWidth).toBe('200px')
    })

    it('includes requesterId as non-default', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'requesterId')
      expect(col).toBeDefined()
      expect(col.default).toBe(false)
    })

    it('columns have minWidth and width properties', () => {
      const result = getAvailableColumnsForTable([], [])
      const subject = result.find((c) => c.key === 'subject')
      expect(subject.minWidth).toBeDefined()
      expect(subject.width).toBeDefined()
    })
  })

  describe('disallowed columns', () => {
    it('excludes approvalStatus when in disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], ['approvalStatus'])
      const col = result.find((c) => c.key === 'approvalStatus')
      expect(col).toBeUndefined()
    })

    it('includes approvalStatus when not in disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'approvalStatus')
      expect(col).toBeDefined()
    })

    it('excludes dueBy when in disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], ['dueBy'])
      const col = result.find((c) => c.key === 'dueBy')
      expect(col).toBeUndefined()
    })

    it('includes dueBy when not in disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'dueBy')
      expect(col).toBeDefined()
    })

    it('gives dueBy enough minWidth to fit a full formatted datetime', () => {
      const result = getAvailableColumnsForTable([], [])
      const col = result.find((c) => c.key === 'dueBy')
      expect(col.minWidth).toBe('200px')
    })

    it('excludes digitalSignatureApprovalStatus when in disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], ['digitalSignatureApprovalStatus'])
      expect(result.find((c) => c.key === 'digitalSignatureApprovalStatus')).toBeUndefined()
    })

    it.each([[[]], [['approvalStatus', 'dueBy']], [null], [undefined]])(
      'offers digitalSignatureApprovalStatus when not disallowed (disallowed=%p)',
      (disallowed) => {
        const result = getAvailableColumnsForTable([], disallowed)
        const col = result.find((c) => c.key === 'digitalSignatureApprovalStatus')
        expect(col).toBeDefined()
        // Opt-in via the column selector, like every other non-core column.
        expect(col.default).toBe(false)
        expect(col.disabled).toBeUndefined()
      }
    )

    it('handles null disallowedColumns - includes approvalStatus and dueBy', () => {
      const result = getAvailableColumnsForTable([], null)
      expect(result.find((c) => c.key === 'approvalStatus')).toBeDefined()
      expect(result.find((c) => c.key === 'dueBy')).toBeDefined()
    })

    it('handles undefined disallowedColumns', () => {
      const result = getAvailableColumnsForTable([], undefined)
      expect(result.length).toBeGreaterThan(0)
    })

    it('excludes both approvalStatus and dueBy when both are disallowed', () => {
      const result = getAvailableColumnsForTable([], ['approvalStatus', 'dueBy'])
      expect(result.find((c) => c.key === 'approvalStatus')).toBeUndefined()
      expect(result.find((c) => c.key === 'dueBy')).toBeUndefined()
    })
  })

  describe('custom fields', () => {
    it('appends custom fields after default columns', () => {
      const customFields = [{ id: 100, title: 'Custom1', type: 'text', inputType: 'text' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const custom = result.find((c) => c.key === '100')
      expect(custom).toBeDefined()
      expect(custom.name).toBe('Custom1')
      expect(custom.default).toBe(false)
      expect(custom.fieldType).toBe('text')
    })

    it('uses paramName as key for SystemFieldRest type', () => {
      const customFields = [
        { id: 200, title: 'System', type: 'SystemFieldRest', paramName: 'sysField', inputType: 'dropdown' },
      ]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === 'sysField')
      expect(col).toBeDefined()
    })

    it('uses string id as key for non-SystemFieldRest types', () => {
      const customFields = [{ id: 300, title: 'Custom', type: 'text', inputType: 'text' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '300')
      expect(col).toBeDefined()
    })

    it('sets 220px width for datetime fields', () => {
      const customFields = [{ id: 400, title: 'Date', type: 'datetime', inputType: 'datetime' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '400')
      expect(col.width).toBe('220px')
    })

    it('sets 200px minWidth for datetime fields so full values do not clip', () => {
      const customFields = [{ id: 401, title: 'Date', type: 'datetime', inputType: 'datetime' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '401')
      expect(col.minWidth).toBe('200px')
    })

    it('sets 150px width for non-datetime fields', () => {
      const customFields = [{ id: 500, title: 'Text', type: 'text', inputType: 'text' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '500')
      expect(col.width).toBe('150px')
    })

    it('includes tree property for dependent fields', () => {
      const customFields = [
        { id: 600, title: 'Dept', type: 'dependent', inputType: 'dependent', tree: { nodes: [] } },
      ]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '600')
      expect(col.tree).toEqual({ nodes: [] })
    })

    it('does not include tree property for non-dependent fields', () => {
      const customFields = [{ id: 601, title: 'Text', type: 'text', inputType: 'text' }]
      const result = getAvailableColumnsForTable(customFields, [])
      const col = result.find((c) => c.key === '601')
      expect(col.tree).toBeUndefined()
    })

    it('includes field reference in custom column', () => {
      const field = { id: 700, title: 'Ref', type: 'text', inputType: 'text' }
      const result = getAvailableColumnsForTable([field], [])
      const col = result.find((c) => c.key === '700')
      expect(col.field).toBe(field)
    })

    it('assigns incrementing order to multiple custom fields', () => {
      const customFields = [
        { id: 100, title: 'A', type: 'text', inputType: 'text' },
        { id: 101, title: 'B', type: 'text', inputType: 'text' },
      ]
      const result = getAvailableColumnsForTable(customFields, [])
      const a = result.find((c) => c.key === '100')
      const b = result.find((c) => c.key === '101')
      expect(b.order).toBe(a.order + 1)
    })

    it('handles empty custom fields array', () => {
      const result = getAvailableColumnsForTable([], [])
      // Only default columns (subject, createdBy, createdAt, lastResolvedTime,
      // lastClosedTime, requesterId, approvalStatus, dueBy)
      expect(result.length).toBeGreaterThanOrEqual(7)
    })
  })
})
