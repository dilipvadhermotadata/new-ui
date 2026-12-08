import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

vi.mock('../action', () => ({
  transformAction: vi.fn((a) => ({ ...a, actionTransformed: true })),
  transformActionForServer: vi.fn((a) => ({
    ...a,
    actionForServer: true,
  })),
}))

import {
  transformScenario,
  transformScenarioForServer,
  transformScenarioForList,
} from '../scenario'

describe('scenario', () => {
  describe('transformScenario', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Auto Assign',
        refModel: 'request',
        refId: 5,
        description: 'Auto assign scenario',
        blocks: [
          {
            qualification: { groups: [{ id: 1 }], operators: ['and'] },
            ifActionSet: [{ type: 'assign', value: 10 }],
          },
        ],
        groupIds: [1, 2],
        userIds: [3, 4],
      }
      const result = transformScenario(input)
      expect(result).toEqual({
        id: 1,
        name: 'Auto Assign',
        moduleName: 'request',
        parentId: 5,
        description: 'Auto assign scenario',
        qualifications: {
          groups: [{ id: 1 }],
          operators: ['and'],
          qualTransformed: true,
        },
        actions: [{ type: 'assign', value: 10, actionTransformed: true }],
        technicianGroups: [1, 2],
        technicians: [3, 4],
      })
    })

    it('omits parentId when refId is falsy', () => {
      const input = {
        id: 2,
        blocks: [{ qualification: null, ifActionSet: [] }],
      }
      const result = transformScenario(input)
      expect(result).not.toHaveProperty('parentId')
    })

    it('uses default qualification when block has none', () => {
      const input = {
        id: 3,
        blocks: [{ qualification: null }],
      }
      const result = transformScenario(input)
      expect(result.qualifications.groups).toEqual([])
      expect(result.qualifications.operators).toEqual([])
    })

    it('defaults groupIds and userIds to empty arrays', () => {
      const input = {
        id: 4,
        blocks: [{}],
      }
      const result = transformScenario(input)
      expect(result.technicianGroups).toEqual([])
      expect(result.technicians).toEqual([])
    })
  })

  describe('transformScenarioForServer', () => {
    it('transforms for server with qualifications and actions', () => {
      const input = {
        name: 'Auto Assign',
        description: 'desc',
        qualifications: { groups: [{ id: 1 }] },
        actions: [{ type: 'assign' }],
        technicianGroups: [1, 2],
        technicians: [3, 4],
      }
      const result = transformScenarioForServer(input)
      expect(result).toEqual({
        name: 'Auto Assign',
        description: 'desc',
        blocks: [
          {
            qualification: { groups: [{ id: 1 }], qualForServer: true },
            ifActionSet: [{ type: 'assign', actionForServer: true }],
          },
        ],
        groupIds: [1, 2],
        userIds: [3, 4],
      })
    })

    it('omits qualification from block when not provided', () => {
      const input = {
        name: 'Test',
        actions: [{ type: 'notify' }],
      }
      const result = transformScenarioForServer(input)
      expect(result.blocks[0]).not.toHaveProperty('qualification')
      expect(result.blocks[0].ifActionSet).toHaveLength(1)
    })

    it('omits actions from block when not provided', () => {
      const input = {
        name: 'Test',
        qualifications: { groups: [] },
      }
      const result = transformScenarioForServer(input)
      expect(result.blocks[0]).not.toHaveProperty('ifActionSet')
      expect(result.blocks[0]).toHaveProperty('qualification')
    })
  })

  describe('transformScenarioForList', () => {
    it('transforms list fields', () => {
      const input = {
        id: 1,
        refModel: 'request',
        refId: 5,
        name: 'Auto Assign',
        description: 'desc',
        deleteableOob: true,
        disabled: false,
      }
      const result = transformScenarioForList(input)
      expect(result).toEqual({
        id: 1,
        moduleName: 'request',
        parentId: 5,
        name: 'Auto Assign',
        description: 'desc',
        canDelete: true,
        enabled: true,
      })
    })

    it('omits parentId when refId is falsy', () => {
      const input = { id: 2, disabled: true, deleteableOob: false }
      const result = transformScenarioForList(input)
      expect(result).not.toHaveProperty('parentId')
      expect(result.enabled).toBe(false)
    })
  })
})
