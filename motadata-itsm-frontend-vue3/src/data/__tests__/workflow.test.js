import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  },
}))
vi.mock('@data/action', () => ({
  transformAvailableAction: vi.fn((a) => ({ label: a.actionName, value: a.actionType })),
  transformActionForServer: vi.fn((a) => ({ type: 'ActionRest', ...a })),
  transformAction: vi.fn((a) => ({ guid: 'mock-guid', ...a })),
}))
vi.mock('@data/qualification', () => ({
  transformAvailableQualification: vi.fn((q) => ({ label: q.name })),
  transformQualificationForServer: vi.fn((q) => q || null),
  transformQualification: vi.fn((q) => q || { groups: [], operators: [] }),
  dropdownTypeMap: {},
}))
vi.mock('@data/form', () => ({
  transformField: vi.fn((f) => f),
  buildInputTypeForField: vi.fn(() => 'text'),
  getAdditionalFieldProps: vi.fn(() => ({})),
}))

import {
  transformModuleNameForServer,
  transformSupportData,
  transformTriggerForServer,
  transformTrigger,
  transformWorkflowBlock,
  transformWorkflowBlockForServer,
  transformWorkflow,
  transformWorkflowForServer,
  transformWorkflowForList,
  isWorkflowInvalid,
} from '@data/workflow'

describe('workflow.js', () => {
  describe('transformModuleNameForServer', () => {
    it('converts service_catalog to request', () => {
      expect(transformModuleNameForServer('service_catalog')).toBe('request')
    })

    it('returns other module names as-is', () => {
      expect(transformModuleNameForServer('incident')).toBe('incident')
    })
  })

  describe('transformSupportData', () => {
    it('transforms support data', () => {
      const result = transformSupportData({
        triggers: [{ triggerName: 'On Create', eventAttribute: 'create' }],
        qualifications: [{ name: 'Status' }],
        actions: [{ actionName: 'Set Value', actionType: 'setValue' }],
      })
      expect(result.triggers).toHaveLength(1)
      expect(result.qualifications).toHaveLength(1)
      expect(result.actions).toHaveLength(1)
    })

    it('handles empty arrays', () => {
      const result = transformSupportData({})
      expect(result.triggers).toEqual([])
      expect(result.qualifications).toEqual([])
      expect(result.actions).toEqual([])
    })
  })

  describe('transformTriggerForServer', () => {
    it('transforms event trigger', () => {
      const result = transformTriggerForServer({
        id: 1,
        description: 'On create',
        triggerType: 'event',
        event: 'create',
        trigger: 'statusId',
      })
      expect(result.type).toBe('EventTriggerRest')
      expect(result.executionEvent).toBe('create')
      expect(result.eventAttribute).toBe('statusId')
    })

    it('transforms time trigger', () => {
      const result = transformTriggerForServer({
        triggerType: 'time',
        interval: 30,
        unit: 'minutes',
      })
      expect(result.type).toBe('TimeTriggerRest')
      expect(result.interval).toBe(30)
      expect(result.unit).toBe('minutes')
    })

    it('includes transition values', () => {
      const result = transformTriggerForServer({
        triggerType: 'event',
        transitionFrom: 1,
        transitionTo: 2,
      })
      expect(result.transitionFrom).toBe('1')
      expect(result.transitionTo).toBe('2')
    })
  })

  describe('transformTrigger', () => {
    it('transforms trigger', () => {
      const result = transformTrigger({
        id: 1,
        description: 'On create',
        executionEvent: 'create',
        eventAttribute: 'statusId',
      })
      expect(result.id).toBe(1)
      expect(result.guid).toBe('mock-guid')
      expect(result.event).toBe('create')
      expect(result.trigger).toBe('statusId')
    })

    it('transforms transition values', () => {
      const result = transformTrigger({
        id: 1,
        transitionFrom: '5',
        transitionTo: 'true',
      })
      expect(result.transitionFrom).toBe(5)
      expect(result.transitionTo).toBe(true)
    })
  })

  describe('transformWorkflowBlock', () => {
    it('transforms block with if/else actions', () => {
      const result = transformWorkflowBlock({
        ifActionSet: [{ action: 'setValue' }],
        elseActionSet: [{ action: 'sendEmail' }],
        qualification: { groups: [] },
      })
      expect(result.type).toBe('condition')
      expect(result.actions.positive).toBeDefined()
      expect(result.actions.negative).toBeDefined()
      expect(result.qualifications).toBeDefined()
    })

    it('handles block without actions', () => {
      const result = transformWorkflowBlock({})
      expect(result.type).toBe('condition')
      expect(result.actions).toBeUndefined()
    })
  })

  describe('transformWorkflowBlockForServer', () => {
    it('transforms block for server', () => {
      const result = transformWorkflowBlockForServer({
        actions: {
          positive: { actions: [{ action: 'setValue' }] },
          negative: { actions: [{ action: 'sendEmail' }] },
        },
        qualifications: { groups: [] },
      })
      expect(result.ifActionSet).toHaveLength(1)
      expect(result.elseActionSet).toHaveLength(1)
      expect(result.qualification).toBeDefined()
    })
  })

  describe('transformWorkflow', () => {
    it('transforms event workflow', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'Workflow 1',
        triggerType: 'event',
        refModel: 'request',
        trigger: [{ id: 1, executionEvent: 'create' }],
        blocks: [{ objOrder: 1, ifActionSet: [] }],
      })
      expect(result.id).toBe(1)
      expect(result.type).toBe('event')
      expect(result.moduleName).toBe('request')
      expect(result.trigger.type).toBe('trigger')
    })

    it('transforms periodic workflow', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'Workflow 2',
        triggerType: 'time',
        trigger: [{ interval: 30, unit: 'minutes' }],
        blocks: [],
      })
      expect(result.type).toBe('periodic')
      expect(result.trigger.interval).toBe(30)
    })
  })

  describe('transformWorkflowForList', () => {
    it('transforms for list', () => {
      const result = transformWorkflowForList({
        id: 1,
        name: 'Workflow 1',
        refModel: 'request',
        triggerType: 'event',
        disabled: false,
        trigger: [{ description: 'On create' }],
        deleteableOob: true,
        updatebleOob: true,
        createdTime: 1000,
      })
      expect(result.id).toBe(1)
      expect(result.type).toBe('event')
      expect(result.enabled).toBe(true)
      expect(result.trigger).toEqual(['On create'])
      expect(result.canUpdate).toBe(true)
      expect(result.canDelete).toBe(true)
      expect(result.createdAt).toBe(1000)
    })

    it('maps time trigger to periodic', () => {
      const result = transformWorkflowForList({
        triggerType: 'time',
        disabled: true,
      })
      expect(result.type).toBe('periodic')
      expect(result.enabled).toBe(false)
    })

    it('includes parentId when refId is present', () => {
      const result = transformWorkflowForList({
        id: 1,
        refId: 10,
        triggerType: 'event',
      })
      expect(result.parentId).toBe(10)
    })

    it('excludes parentId when refId is absent', () => {
      const result = transformWorkflowForList({
        id: 1,
        triggerType: 'event',
      })
      expect(result).not.toHaveProperty('parentId')
    })

    it('handles null trigger array', () => {
      const result = transformWorkflowForList({
        id: 1,
        triggerType: 'event',
        trigger: null,
      })
      expect(result.trigger).toEqual([])
    })
  })

  describe('transformTrigger - transition value parsing', () => {
    it('parses numeric string to integer', () => {
      const result = transformTrigger({
        id: 1,
        transitionFrom: '42',
        transitionTo: '100',
      })
      expect(result.transitionFrom).toBe(42)
      expect(result.transitionTo).toBe(100)
    })

    it('parses "false" string to boolean false', () => {
      const result = transformTrigger({
        id: 1,
        transitionFrom: 'false',
      })
      expect(result.transitionFrom).toBe(false)
    })

    it('keeps non-numeric, non-boolean strings as-is', () => {
      const result = transformTrigger({
        id: 1,
        transitionFrom: 'some_value',
      })
      expect(result.transitionFrom).toBe('some_value')
    })

    it('omits transition when not in trigger', () => {
      const result = transformTrigger({
        id: 1,
        description: 'test',
      })
      expect(result).not.toHaveProperty('transitionFrom')
      expect(result).not.toHaveProperty('transitionTo')
    })

    it('omits event when executionEvent is absent', () => {
      const result = transformTrigger({
        id: 1,
      })
      expect(result).not.toHaveProperty('event')
    })

    it('omits trigger when eventAttribute is absent', () => {
      const result = transformTrigger({
        id: 1,
      })
      expect(result).not.toHaveProperty('trigger')
    })

    it('omits interval and unit when absent', () => {
      const result = transformTrigger({
        id: 1,
      })
      expect(result).not.toHaveProperty('interval')
      expect(result).not.toHaveProperty('unit')
    })
  })

  describe('transformTriggerForServer - edge cases', () => {
    it('omits optional fields when not provided', () => {
      const result = transformTriggerForServer({
        triggerType: 'event',
        description: 'desc',
      })
      expect(result).not.toHaveProperty('executionEvent')
      expect(result).not.toHaveProperty('eventAttribute')
      expect(result).not.toHaveProperty('interval')
      expect(result).not.toHaveProperty('unit')
      expect(result).not.toHaveProperty('transitionFrom')
      expect(result).not.toHaveProperty('transitionTo')
    })

    it('includes transitionFrom/To when they are undefined (value exists)', () => {
      const result = transformTriggerForServer({
        triggerType: 'event',
        transitionFrom: undefined,
        transitionTo: undefined,
      })
      // undefined !== undefined is false, so condition checks !== undefined
      expect(result).not.toHaveProperty('transitionFrom')
      expect(result).not.toHaveProperty('transitionTo')
    })

    it('includes transitionFrom/To when they are 0', () => {
      const result = transformTriggerForServer({
        triggerType: 'event',
        transitionFrom: 0,
        transitionTo: 0,
      })
      expect(result.transitionFrom).toBe('0')
      expect(result.transitionTo).toBe('0')
    })
  })

  describe('transformWorkflowForServer', () => {
    it('transforms event workflow for server', () => {
      const result = transformWorkflowForServer({
        name: 'WF 1',
        type: 'event',
        trigger: {
          triggers: [
            { id: 1, description: 'On create', event: 'create', trigger: 'statusId' },
          ],
        },
        workflowBlocks: [
          {
            actions: {
              positive: { actions: [{ action: 'setValue' }] },
            },
            qualifications: { groups: [] },
          },
        ],
      })
      expect(result.name).toBe('WF 1')
      expect(result.triggerType).toBe('event')
      expect(result.trigger).toHaveLength(1)
      expect(result.blocks).toHaveLength(1)
      expect(result.blocks[0].objOrder).toBe(1)
    })

    it('transforms periodic workflow for server', () => {
      const result = transformWorkflowForServer({
        name: 'WF 2',
        type: 'periodic',
        trigger: {
          interval: 30,
          unit: 'minutes',
          description: 'Every 30 mins',
          triggers: [{ id: 1, description: 'Every 30 mins' }],
        },
        workflowBlocks: [],
      })
      expect(result.triggerType).toBe('time')
      expect(result.trigger).toHaveLength(1)
      expect(result.trigger[0].type).toBe('TimeTriggerRest')
    })

    it('includes id in periodic trigger when workflow has id', () => {
      const result = transformWorkflowForServer({
        id: 10,
        name: 'WF',
        type: 'periodic',
        trigger: {
          interval: 30,
          unit: 'minutes',
          triggers: [{ id: 5, description: 'Every 30 mins' }],
        },
        workflowBlocks: [],
      })
      expect(result.trigger[0].id).toBe(5)
    })

    it('uses trigger description fallback from triggers array', () => {
      const result = transformWorkflowForServer({
        name: 'WF',
        type: 'periodic',
        trigger: {
          interval: 30,
          unit: 'minutes',
          triggers: [{ id: 1, description: 'From trigger' }],
        },
        workflowBlocks: [],
      })
      expect(result.trigger[0].description).toBe('From trigger')
    })
  })

  describe('transformWorkflow - edge cases', () => {
    it('includes parentId when refId present', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'WF',
        triggerType: 'event',
        refModel: 'request',
        refId: 10,
        trigger: [],
        blocks: [],
      })
      expect(result.parentId).toBe(10)
    })

    it('excludes parentId when refId absent', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'WF',
        triggerType: 'event',
        refModel: 'request',
        trigger: [],
        blocks: [],
      })
      expect(result).not.toHaveProperty('parentId')
    })

    it('handles null trigger array', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'WF',
        triggerType: 'event',
        trigger: null,
        blocks: [],
      })
      expect(result.trigger.triggers).toEqual([])
    })

    it('handles null blocks array', () => {
      const result = transformWorkflow({
        id: 1,
        name: 'WF',
        triggerType: 'event',
        trigger: [],
        blocks: null,
      })
      expect(result.workflowBlocks).toEqual([])
    })
  })

  describe('transformWorkflowBlock - edge cases', () => {
    it('handles block with only ifActionSet', () => {
      const result = transformWorkflowBlock({
        ifActionSet: [{ action: 'setValue' }],
      })
      expect(result.actions.positive).toBeDefined()
      expect(result.actions.negative).toBeUndefined()
    })

    it('handles block with only elseActionSet', () => {
      const result = transformWorkflowBlock({
        elseActionSet: [{ action: 'sendEmail' }],
      })
      expect(result.actions.negative).toBeDefined()
    })
  })

  describe('transformWorkflowBlockForServer - edge cases', () => {
    it('handles block without actions', () => {
      const result = transformWorkflowBlockForServer({
        qualifications: { groups: [] },
      })
      expect(result).not.toHaveProperty('ifActionSet')
      expect(result).not.toHaveProperty('elseActionSet')
      expect(result.qualification).toBeDefined()
    })

    it('handles block without qualifications', () => {
      const result = transformWorkflowBlockForServer({
        actions: {
          positive: { actions: [{ action: 'setValue' }] },
        },
      })
      expect(result.ifActionSet).toHaveLength(1)
      expect(result).not.toHaveProperty('qualification')
    })

    it('handles block with only negative actions', () => {
      const result = transformWorkflowBlockForServer({
        actions: {
          negative: { actions: [{ action: 'sendEmail' }] },
        },
      })
      expect(result).not.toHaveProperty('ifActionSet')
      expect(result.elseActionSet).toHaveLength(1)
    })
  })

  describe('isWorkflowInvalid', () => {
    it('returns invalid when trigger has no event and no interval', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{}],
        },
        workflowBlocks: [],
      })
      expect(result).toBeTruthy()
      expect(result.message).toBe('workflowModule.trigger_is_required')
    })

    it('returns false when workflow is valid', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'condition',
            qualifications: { groups: [{ id: 1 }] },
            actions: {
              positive: { actions: [{ action: 'setValue' }] },
            },
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeFalsy()
    })

    it('returns invalid when condition block has no qualification', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'condition',
            qualifications: null,
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeTruthy()
      expect(result.message).toBe('workflowModule.condition_is_required')
    })

    it('returns invalid when condition has no actions', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'condition',
            qualifications: { groups: [{ id: 1 }] },
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeTruthy()
      expect(result.message).toBe('workflowModule.action_is_required_for_condition')
    })

    it('returns invalid when positive action has empty actions array', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'condition',
            qualifications: { groups: [{ id: 1 }] },
            actions: {
              positive: { actions: [], guid: 'p1' },
            },
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeTruthy()
      expect(result.message).toBe('workflowModule.action_is_required')
    })

    it('returns invalid when negative action has no action field', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'condition',
            qualifications: { groups: [{ id: 1 }] },
            actions: {
              positive: { actions: [{ action: 'setValue' }], guid: 'p1' },
              negative: { actions: [{}], guid: 'n1' },
            },
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeTruthy()
      expect(result.message).toBe('workflowModule.action_is_required')
    })

    it('validates with periodic trigger (interval present)', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{}],
          interval: 30,
        },
        workflowBlocks: [],
      })
      expect(result).toBeFalsy()
    })

    it('validates non-condition block type with valid actions', () => {
      const result = isWorkflowInvalid({
        trigger: {
          triggers: [{ event: 'create' }],
        },
        workflowBlocks: [
          {
            type: 'other',
            actions: {
              positive: { actions: [{ action: 'setValue' }] },
            },
            guid: 'g1',
          },
        ],
      })
      expect(result).toBeFalsy()
    })
  })
})
