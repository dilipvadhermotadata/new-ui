import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/recursive', () => ({
  transformRecursive: vi.fn((options, fn) => options.map(fn)),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'generated-id'),
}))

import {
  transformDependentFieldOptions,
  transformDependentFieldOptionsForServer,
  transformDependentFieldOptionsRecursive,
  dependentFieldOptionKeys,
} from '../dependent-field-options'

describe('dependent-field-options', () => {
  describe('dependentFieldOptionKeys', () => {
    it('is an array of keys from default transform', () => {
      expect(Array.isArray(dependentFieldOptionKeys)).toBe(true)
      expect(dependentFieldOptionKeys).toContain('id')
      expect(dependentFieldOptionKeys).toContain('value')
      expect(dependentFieldOptionKeys).toContain('order')
      expect(dependentFieldOptionKeys).toContain('name')
      expect(dependentFieldOptionKeys).toContain('parentId')
      expect(dependentFieldOptionKeys).toContain('fieldId')
      expect(dependentFieldOptionKeys).toContain('children')
      expect(dependentFieldOptionKeys).toContain('canDelete')
      expect(dependentFieldOptionKeys).toContain('archived')
      expect(dependentFieldOptionKeys).toContain('canEdit')
    })

    it('has exactly the expected number of keys', () => {
      expect(dependentFieldOptionKeys).toHaveLength(10)
    })
  })

  describe('transformDependentFieldOptions', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        objOrder: 3,
        name: 'Option A',
        parentId: 10,
        fieldId: 5,
        deleteableOob: true,
        removed: false,
        updatebleOob: true,
      }
      const result = transformDependentFieldOptions(input)
      expect(result).toEqual({
        id: 1,
        value: 1,
        order: 3,
        name: 'Option A',
        parentId: 10,
        fieldId: 5,
        children: [],
        canDelete: true,
        archived: false,
        canEdit: true,
      })
    })

    it('uses generateId when option has no id', () => {
      const result = transformDependentFieldOptions({})
      expect(result.id).toBe('generated-id')
    })

    it('uses parentId parameter when option has no parentId', () => {
      const result = transformDependentFieldOptions({}, 99)
      expect(result.parentId).toBe(99)
    })

    it('prefers option.parentId over parentId parameter', () => {
      const result = transformDependentFieldOptions({ parentId: 50 }, 99)
      expect(result.parentId).toBe(50)
    })

    it('always initializes children as empty array', () => {
      const result = transformDependentFieldOptions({ children: [1, 2, 3] })
      expect(result.children).toEqual([])
    })

    it('sets value equal to id', () => {
      const result = transformDependentFieldOptions({ id: 42 })
      expect(result.value).toBe(42)
    })

    it('handles all undefined fields', () => {
      const result = transformDependentFieldOptions()
      expect(result.id).toBe('generated-id')
      expect(result.name).toBeUndefined()
      expect(result.order).toBeUndefined()
      expect(result.fieldId).toBeUndefined()
      expect(result.canDelete).toBeUndefined()
      expect(result.archived).toBeUndefined()
      expect(result.canEdit).toBeUndefined()
    })
  })

  describe('transformDependentFieldOptionsForServer', () => {
    it('transforms for server with numeric id', () => {
      const input = {
        id: '123',
        order: 3,
        name: 'Option A',
        parentId: '10',
        fieldId: 5,
      }
      const result = transformDependentFieldOptionsForServer(input)
      expect(result).toEqual({
        id: '123',
        objOrder: 3,
        name: 'Option A',
        parentId: '10',
        fieldId: 5,
        children: [],
      })
    })

    it('sets id to 0 for non-numeric id', () => {
      const input = {
        id: 'generated-id',
        name: 'New',
        parentId: '5',
      }
      const result = transformDependentFieldOptionsForServer(input)
      expect(result.id).toBe(0)
    })

    it('sets parentId to 0 for non-numeric parentId', () => {
      const input = {
        id: '1',
        name: 'New',
        parentId: 'generated-id',
      }
      const result = transformDependentFieldOptionsForServer(input)
      expect(result.parentId).toBe(0)
    })

    it('returns default with empty object', () => {
      const result = transformDependentFieldOptionsForServer()
      expect(result.id).toBe(0)
      expect(result.parentId).toBe(0)
      expect(result.children).toEqual([])
    })

    it('keeps numeric string ids as-is', () => {
      const result = transformDependentFieldOptionsForServer({ id: '456', parentId: '789' })
      expect(result.id).toBe('456')
      expect(result.parentId).toBe('789')
    })

    it('maps order to objOrder', () => {
      const result = transformDependentFieldOptionsForServer({ id: '1', order: 5 })
      expect(result.objOrder).toBe(5)
    })
  })

  describe('transformDependentFieldOptionsRecursive', () => {
    it('delegates to transformRecursive', async () => {
      const { transformRecursive } = await import('@data/recursive')
      const options = [{ id: 1, name: 'A' }]
      transformDependentFieldOptionsRecursive(options)
      expect(transformRecursive).toHaveBeenCalledWith(
        options,
        transformDependentFieldOptions
      )
    })
  })
})
