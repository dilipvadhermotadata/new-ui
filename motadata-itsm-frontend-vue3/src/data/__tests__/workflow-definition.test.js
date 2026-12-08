import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

vi.mock('@constants', () => ({
  default: {
    DISCOVERY: 'discovery',
  },
}))

import {
  transformWorkflowDefinitionForServer,
  transformWorkflowDefinition,
  transformWorkflowDefinitionForList,
} from '../workflow-definition'

describe('workflow-definition', () => {
  describe('transformWorkflowDefinition', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Workflow A',
        type: 'request',
        description: 'A workflow',
        tasksDetails: { tasks: [] },
        qualifierQualification: { groups: [{ id: 1 }] },
        updatebleOob: true,
        discoveryPatternType: 'network',
      }
      const result = transformWorkflowDefinition(input)
      expect(result).toEqual({
        id: 1,
        name: 'Workflow A',
        type: 'request',
        description: 'A workflow',
        tasksDetails: { tasks: [] },
        qualifications: {
          groups: [{ id: 1 }],
          qualTransformed: true,
        },
        canEdit: true,
        discoveryPatternType: 'network',
      })
    })
  })

  describe('transformWorkflowDefinitionForServer', () => {
    it('transforms with qualifications', () => {
      const input = {
        name: 'Workflow A',
        type: 'request',
        description: 'A workflow',
        tasksDetails: { tasks: [] },
        qualifications: { groups: [{ id: 1 }] },
      }
      const result = transformWorkflowDefinitionForServer(input)
      expect(result).toEqual({
        name: 'Workflow A',
        type: 'request',
        description: 'A workflow',
        tasksDetails: { tasks: [] },
        qualifierQualification: {
          groups: [{ id: 1 }],
          qualForServer: true,
        },
      })
    })

    it('omits qualifierQualification when no qualifications', () => {
      const input = {
        name: 'Workflow B',
        type: 'request',
      }
      const result = transformWorkflowDefinitionForServer(input)
      expect(result).not.toHaveProperty('qualifierQualification')
    })

    it('includes discoveryPatternType for discovery type', () => {
      const input = {
        name: 'Discovery WF',
        type: 'discovery',
        discoveryPatternType: 'network',
      }
      const result = transformWorkflowDefinitionForServer(input)
      expect(result.discoveryPatternType).toBe('network')
    })

    it('omits discoveryPatternType for non-discovery type', () => {
      const input = {
        name: 'Request WF',
        type: 'request',
        discoveryPatternType: 'network',
      }
      const result = transformWorkflowDefinitionForServer(input)
      expect(result).not.toHaveProperty('discoveryPatternType')
    })
  })

  describe('transformWorkflowDefinitionForList', () => {
    it('transforms list fields', () => {
      const input = {
        id: 1,
        name: 'Workflow A',
        description: 'A workflow',
        type: 'request',
        disabled: false,
        deleteableOob: true,
        discoveryPatternType: 'network',
        updatebleOob: true,
        createdTime: 1704067200000,
        updatedTime: 1704153600000,
      }
      const result = transformWorkflowDefinitionForList(input)
      expect(result).toEqual({
        name: 'Workflow A',
        id: 1,
        description: 'A workflow',
        type: 'request',
        enabled: true,
        canDelete: true,
        discoveryPatternType: 'network',
        canEdit: true,
        createdAt: 1704067200000,
        updatedAt: 1704153600000,
      })
    })

    it('inverts disabled to enabled', () => {
      const input = { disabled: true, deleteableOob: false, updatebleOob: false }
      const result = transformWorkflowDefinitionForList(input)
      expect(result.enabled).toBe(false)
    })
  })
})
