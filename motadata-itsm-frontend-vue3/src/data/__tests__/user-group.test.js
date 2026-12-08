import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

import {
  transformUserGroup,
  transformUserGroupForList,
  transformGroupForCrud,
  transformGroupForServer,
  transformTechnicianGroupPickerOptions,
} from '../user-group'

describe('user-group', () => {
  describe('transformUserGroup', () => {
    it('spreads group with disabled and archived', () => {
      const input = {
        id: 1,
        name: 'IT Group',
        disabled: false,
        removed: true,
      }
      const result = transformUserGroup(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('IT Group')
      expect(result.disabled).toBe(false)
      expect(result.archived).toBe(true)
    })
  })

  describe('transformUserGroupForList', () => {
    it('transforms list fields', () => {
      const input = {
        id: 1,
        name: 'IT Group',
        description: 'IT department',
        users: [1, 2, 3],
        deleteableOob: true,
        removed: false,
      }
      const result = transformUserGroupForList(input)
      expect(result).toEqual({
        id: 1,
        name: 'IT Group',
        description: 'IT department',
        users: [1, 2, 3],
        accessScopes: [],
        canDelete: true,
        archived: false,
      })
    })
  })

  describe('transformGroupForCrud', () => {
    it('reads the scopes a technician group holds', () => {
      expect(transformGroupForCrud({ accessScopeConfigs: [3, 4] }).accessScopes).toEqual([3, 4])
    })

    it('transforms for CRUD with qualification', () => {
      const input = {
        id: 1,
        name: 'IT Group',
        description: 'IT department',
        bizHourId: 5,
        users: [1, 2],
        autoAssignment: 'round_robin',
        qualification: { groups: [{ id: 1 }] },
      }
      const result = transformGroupForCrud(input)
      expect(result).toEqual({
        id: 1,
        name: 'IT Group',
        description: 'IT department',
        businessHour: 5,
        users: [1, 2],
        accessScopes: [],
        autoAssignment: 'round_robin',
        qualifications: {
          groups: [{ id: 1 }],
          qualTransformed: true,
        },
      })
    })

    it('maps bizHourId to businessHour', () => {
      const input = { bizHourId: 10, qualification: {} }
      const result = transformGroupForCrud(input)
      expect(result.businessHour).toBe(10)
    })
  })

  describe('transformGroupForServer', () => {
    it('transforms for server with qualifications', () => {
      const input = {
        name: 'IT Group',
        description: 'IT department',
        businessHour: 5,
        users: [1, 2],
        autoAssignment: 'round_robin',
        qualifications: { groups: [{ id: 1 }] },
      }
      const result = transformGroupForServer(input)
      expect(result).toEqual({
        name: 'IT Group',
        description: 'IT department',
        bizHourId: 5,
        users: [1, 2],
        autoAssignment: 'round_robin',
        qualification: {
          groups: [{ id: 1 }],
          qualForServer: true,
        },
      })
    })

    it('sets bizHourId to 0 when businessHour is undefined', () => {
      const input = { name: 'Test' }
      const result = transformGroupForServer(input)
      expect(result.bizHourId).toBe(0)
    })

    it('omits qualification when no qualifications', () => {
      const input = { name: 'Test', businessHour: 1 }
      const result = transformGroupForServer(input)
      expect(result).not.toHaveProperty('qualification')
    })
  })

  describe('transformTechnicianGroupPickerOptions', () => {
    it('transforms for picker dropdown', () => {
      const input = { id: 1, name: 'IT Group' }
      const result = transformTechnicianGroupPickerOptions(input)
      expect(result).toEqual({
        key: 1,
        value: 'IT Group',
        name: 'IT Group',
      })
    })
  })
})
