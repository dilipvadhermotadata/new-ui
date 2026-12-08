import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import {
  transformSyncRule,
  transformSyncRuleForList,
  transformSyncRuleForServer,
} from '../sync-rule'

describe('sync-rule', () => {
  describe('transformSyncRule', () => {
    it('transforms all fields with actions', () => {
      const input = {
        id: 1,
        name: 'Sync CI to Asset',
        assetCiTypeId: 10,
        description: 'Syncs CI data',
        shouldPerformAssetCiCreation: true,
        shouldPerformAssetCiFieldMapping: true,
        qualification: { groups: [{ id: 1 }] },
        disabled: false,
        refId: 5,
        syncRuleActions: [
          {
            id: 1,
            actionOrder: 1,
            fieldMapping: { name: 'assetName', ip: 'ipAddress' },
            qualification: { groups: [{ id: 2 }] },
          },
        ],
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1704067200000,
      }
      const result = transformSyncRule(input)
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.parentId).toBe(5)
      expect(result.qualifications.qualTransformed).toBe(true)
      expect(result.syncRuleActions).toHaveLength(1)
      expect(result.syncRuleActions[0].guid).toBe('gen-id')
      expect(result.syncRuleActions[0].order).toBe(1)
      expect(result.syncRuleActions[0].fieldMapping).toHaveLength(2)
      expect(result.canUpdate).toBe(true)
      expect(result.canDelete).toBe(false)
    })

    it('omits parentId when no refId', () => {
      const input = {
        qualification: null,
        syncRuleActions: [],
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformSyncRule(input)
      expect(result).not.toHaveProperty('parentId')
    })
  })

  describe('transformSyncRuleForList', () => {
    it('transforms list fields', () => {
      const input = {
        id: 1,
        name: 'Rule',
        assetCiTypeId: 10,
        disabled: false,
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1704067200000,
      }
      const result = transformSyncRuleForList(input)
      expect(result.enabled).toBe(true)
      expect(result.canUpdate).toBe(true)
      expect(result.canDelete).toBe(false)
    })
  })

  describe('transformSyncRuleForServer', () => {
    it('transforms for server with actions', () => {
      const input = {
        id: 1,
        name: 'Sync Rule',
        assetCiTypeId: 10,
        description: 'desc',
        enabled: true,
        shouldPerformAssetCiCreation: true,
        shouldPerformAssetCiFieldMapping: true,
        qualifications: { groups: [{ id: 1 }] },
        syncRuleActions: [
          {
            id: 1,
            order: 1,
            fieldMapping: [
              { source: 'name', destination: 'assetName' },
            ],
            qualifications: { groups: [{ id: 2 }] },
          },
        ],
      }
      const result = transformSyncRuleForServer(input)
      expect(result.disabled).toBe(false)
      expect(result.qualification.qualForServer).toBe(true)
      expect(result.syncRuleActions[0].actionOrder).toBe(1)
      expect(result.syncRuleActions[0].fieldMapping).toEqual({
        name: 'assetName',
      })
    })

    it('omits qualification when no qualifications', () => {
      const input = {
        id: 1,
        name: 'Rule',
        enabled: true,
        syncRuleActions: [],
      }
      const result = transformSyncRuleForServer(input)
      expect(result).not.toHaveProperty('qualification')
    })

    it('returns empty syncRuleActions when none provided', () => {
      const input = { id: 1, enabled: true }
      const result = transformSyncRuleForServer(input)
      expect(result.syncRuleActions).toEqual([])
    })

    it('omits action qualification when action has no qualifications', () => {
      const input = {
        id: 1,
        name: 'Rule',
        enabled: true,
        syncRuleActions: [
          {
            id: 1,
            order: 1,
            fieldMapping: [{ source: 'name', destination: 'assetName' }],
            // no qualifications field
          },
        ],
      }
      const result = transformSyncRuleForServer(input)
      expect(result.syncRuleActions[0]).not.toHaveProperty('qualification')
    })
  })

  describe('transformSyncRule - edge cases', () => {
    it('defaults description to empty string when absent', () => {
      const result = transformSyncRule({
        qualification: null,
        syncRuleActions: [],
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.description).toBe('')
    })

    it('handles action without id field', () => {
      const result = transformSyncRule({
        qualification: null,
        syncRuleActions: [
          {
            actionOrder: 2,
            fieldMapping: { key: 'val' },
            qualification: {},
          },
        ],
        deleteableOob: false,
        updatebleOob: false,
      })
      const action = result.syncRuleActions[0]
      expect(action).not.toHaveProperty('id')
      expect(action.order).toBe(2)
      expect(action.fieldMapping).toHaveLength(1)
    })

    it('handles empty fieldMapping object in syncRuleActions', () => {
      const result = transformSyncRule({
        qualification: null,
        syncRuleActions: [
          {
            actionOrder: 1,
            fieldMapping: {},
            qualification: {},
          },
        ],
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.syncRuleActions[0].fieldMapping).toEqual([])
    })

    it('handles disabled sync rule', () => {
      const result = transformSyncRule({
        disabled: true,
        qualification: null,
        syncRuleActions: [],
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.enabled).toBe(false)
    })
  })
})
