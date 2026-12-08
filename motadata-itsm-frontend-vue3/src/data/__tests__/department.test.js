import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  transformDepartment,
  transformDepartmentForServer,
  transformDepartmentRecursive,
  transformNameWithArchive,
} from '@data/department'

describe('department.js', () => {
  describe('transformNameWithArchive', () => {
    it('returns plain name when not archived', () => {
      const result = transformNameWithArchive({ name: 'IT', removed: false })
      expect(result.nameWithArchive).toBe('IT')
    })

    it('appends (archived) when item is removed', () => {
      const result = transformNameWithArchive({ name: 'IT', removed: true })
      expect(result.nameWithArchive).toBe('IT (archived)')
    })
  })

  describe('transformDepartment', () => {
    it('transforms server department to client format', () => {
      const dept = {
        id: 1,
        parentId: 0,
        name: 'Engineering',
        objOrder: 2,
        disabled: false,
        removed: false,
        description: 'Engineering department',
        departmentHead: 5,
        departmentHeadName: 'John',
        deleteableOob: true,
        updatebleOob: true,
      }

      const result = transformDepartment(dept)

      expect(result).toMatchObject({
        id: 1,
        parentId: 0,
        value: 1,
        label: 'Engineering',
        order: 2,
        name: 'Engineering',
        disabled: false,
        archived: false,
        description: 'Engineering department',
        departmentHead: 5,
        departmentHeadName: 'John',
        canDelete: true,
        canEdit: true,
        children: [],
      })
    })

    it('shows (archived) suffix for removed departments', () => {
      const dept = { id: 1, name: 'Old Dept', removed: true }
      const result = transformDepartment(dept)
      expect(result.name).toBe('Old Dept (archived)')
      expect(result.label).toBe('Old Dept (archived)')
    })
  })

  describe('transformDepartmentForServer', () => {
    it('transforms client department to server format', () => {
      const result = transformDepartmentForServer({
        parentId: 0,
        name: 'Engineering',
        description: 'Eng dept',
        departmentHead: 5,
        departmentHeadName: 'John',
      })

      expect(result).toEqual({
        parentId: 0,
        name: 'Engineering',
        description: 'Eng dept',
        departmentHead: 5,
        departmentHeadName: 'John',
      })
    })
  })

  describe('transformDepartmentRecursive', () => {
    it('transforms a nested department tree', () => {
      const tree = [
        {
          node: { id: 1, name: 'Root', objOrder: 1 },
          childrens: [
            {
              node: { id: 2, name: 'Child', objOrder: 1 },
              childrens: [],
            },
          ],
        },
      ]

      const result = transformDepartmentRecursive(tree)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
      expect(result[0].children).toHaveLength(1)
      expect(result[0].children[0].id).toBe(2)
    })
  })
})
