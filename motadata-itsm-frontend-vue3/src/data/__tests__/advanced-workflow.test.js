import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: {
    ASSET_MOVEMENT: 'asset_movement',
    CMDB: 'cmdb',
  },
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: {
    trigger: 'trigger',
    if_else: 'if_else',
    action: 'action',
    wait_node: 'wait_node',
    branch: 'branch',
    merge: 'merge',
    loop: 'loop',
  },
}))
vi.mock('@data/workflow-qualification', () => ({
  transformQualificationWithExpressions: vi.fn((condition) => condition),
  transformWorkflowQualificationFromServer: vi.fn((qual) => ({
    groups: [],
    operators: [],
  })),
  transformWorkflowQualificationForServer: vi.fn((qual) => qual),
  transformWaitUntilQualificationFromServer: vi.fn((qual) => ({
    groups: [],
    operators: [],
  })),
}))
vi.mock('@data/advanced-action', () => ({
  transformAction: vi.fn((action) => action),
  transformActionForServer: vi.fn((action) => action),
  transformExpressionForServer: vi.fn(() => ({})),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key, count) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@modules/advanced-workflow/config', () => ({
  default: { translationKey: 'advanced_workflow' },
}))

import {
  ENUM_FIELD_MAPPINGS,
  getDescription,
  transformWorkflowForServer,
  transformWorkFlowExecutionLog,
  transformWorkFlowExecutionLogDetail,
  tranformAppAction,
  tranformNotificationSupportedData,
  transformWorkflow,
  transformWorkflowForList,
  transformConnection,
  transformConnectionForServer,
  transformNodeForServer,
  transformNode,
  transformTriggerForServer,
  transformTrigger,
  transformTriggerNodeForServer,
  transformTriggerNode,
  transformIfElseNodeForServer,
  transformIfElseNode,
  transformBranchNodeForServer,
  transformBranchNode,
  transformBranchForServer,
  transformBranch,
  transformMergeNodeForServer,
  transformMergeNode,
  transformActionNodeForServer,
  transformActionNode,
  transformWaitNode,
  transformWaitNodeForServer,
  transformLoopNode,
  transformLoopNodeForServer,
  transformWorkflowHistory,
  transformExpressionFunction,
  transformExpressionFunctions,
  transformExpressionOperator,
  transformExpressionOperators,
  getActionDisplayName,
} from '@data/advanced-workflow'
import {
  transformActionForServer as mockTransformActionForServer,
  transformAction as mockTransformAction,
} from '@data/advanced-action'

describe('advanced-workflow.js', () => {
  describe('ENUM_FIELD_MAPPINGS', () => {
    // Exact-shape assertion: a removed or renamed key silently changes the
    // enumName sent to the server (advanced-action.js transformEnumValueForServer).
    it('has expected mappings', () => {
      expect(ENUM_FIELD_MAPPINGS).toEqual({
        assetCondition: 'AssetCondition',
        digitalSignatureStatus: 'DigitalSignatureStatus',
        geoLocationPreferenceType: 'GeoLocationPreferenceType',
        iTSMUserType: 'ITSMUserType',
        licenseType: 'LicenseType',
        natureOfProblem: 'NatureOfProblem',
        requestType: 'RequestType',
        supportLevel: 'SupportLevel',
      })
    })
  })

  describe('getDescription', () => {
    it('returns trigger node description', () => {
      const workflow = {
        nodes: [
          { type: 'trigger', description: 'on create' },
          { type: 'action', description: 'set field' },
        ],
      }
      expect(getDescription(workflow)).toBe('on create')
    })

    it('returns undefined when no trigger', () => {
      expect(getDescription({ nodes: [] })).toBeUndefined()
    })
  })

  describe('transformWorkflowForServer', () => {
    it('transforms event workflow', () => {
      const workflow = {
        name: 'Test',
        type: 'event',
        nodes: [
          {
            guid: 'g1',
            id: 1,
            name: 'Trigger',
            type: 'trigger',
            title: 'Trigger',
            description: 'desc',
            position: { x: 0, y: 0 },
            configuration: { triggers: [], type: 'event' },
          },
        ],
        connections: [],
        workflowVersionStatus: 'draft',
        version: 1,
        uuid: 'u1',
      }
      const result = transformWorkflowForServer(workflow)
      expect(result.name).toBe('Test')
      expect(result.triggerType).toBe('event')
      expect(result.description).toBe('desc')
      expect(result.graph.nodes).toHaveLength(1)
      expect(result.graph.connections).toHaveLength(0)
    })

    it('transforms periodic workflow', () => {
      const workflow = {
        name: 'Periodic',
        type: 'periodic',
        nodes: [
          {
            type: 'trigger',
            description: 'daily',
            guid: 'g',
            id: 1,
            name: 'T',
            title: 'T',
            position: {},
            configuration: { triggers: [], type: 'periodic' },
          },
        ],
        connections: [],
        workflowVersionStatus: 'published',
        version: 2,
        uuid: 'u2',
      }
      const result = transformWorkflowForServer(workflow)
      expect(result.triggerType).toBe('time')
    })

    it('stamps newUiLayout: true on the trigger node (not the top-level payload)', () => {
      const result = transformWorkflowForServer({
        name: 'W',
        type: 'event',
        nodes: [
          {
            type: 'trigger',
            description: 'd',
            guid: 'g',
            id: 1,
            name: 'T',
            title: 'T',
            position: { x: 0, y: 0 },
            configuration: { triggers: [], type: 'event' },
          },
        ],
        connections: [],
      })
      expect(result.newUiLayout).toBeUndefined() // NOT at the top level
      const trigger = result.graph.nodes.find((n) => n.type === 'trigger')
      expect(trigger.newUiLayout).toBe(true) // flagged on the trigger node
    })
  })

  describe('transformWorkFlowExecutionLog', () => {
    it('maps all log fields', () => {
      const log = {
        id: 1,
        name: 'Log1',
        startTime: 100,
        endTime: 200,
        duration: 100,
        status: 'completed',
        workflowVersion: 1,
        executedBy: 'admin',
        targetName: 'ticket-1',
      }
      const result = transformWorkFlowExecutionLog(log)
      expect(result).toEqual(log)
    })
  })

  describe('transformWorkFlowExecutionLogDetail', () => {
    it('maps all detail fields', () => {
      const detail = {
        id: 1,
        startTime: 100,
        endTime: 200,
        executionDuration: 100,
        status: 'success',
        nodeName: 'Node1',
        nodeType: 'action',
        nodeId: 'n1',
        outputData: {},
        inputData: {},
        errorMessage: null,
        currentIteration: 1,
        totalIterations: 5,
        parentNodeId: null,
        executionHistoryType: 'main',
        workflowInstanceId: 'wf1',
      }
      const result = transformWorkFlowExecutionLogDetail(detail)
      expect(result.duration).toBe(100)
      expect(result.executionDuration).toBe(100)
      expect(result.nodeName).toBe('Node1')
    })
  })

  describe('tranformAppAction', () => {
    it('transforms app action', () => {
      const result = tranformAppAction({
        displayName: 'Set Status',
        type: 'field',
        fieldName: 'statusId',
      })
      expect(result).toEqual({ text: 'Set Status', type: 'field', key: 'statusId' })
    })
  })

  describe('tranformNotificationSupportedData', () => {
    it('transforms notification data', () => {
      const result = tranformNotificationSupportedData({
        fieldName: 'email',
        type: 'email',
        appActionDetails: [
          { actionDetails: [{ displayName: 'Send', type: 'send', fieldName: 'send_email' }] },
        ],
      })
      expect(result.fieldName).toBe('email')
      expect(result.appActions).toHaveLength(1)
      expect(result.appActions[0].text).toBe('Send')
    })
  })

  describe('transformWorkflow', () => {
    it('transforms workflow from server', () => {
      const serverWorkflow = {
        id: 1,
        name: 'WF1',
        triggerType: 'event',
        description: 'desc',
        refModel: 'request',
        graph: {
          nodes: [
            {
              id: 'n1',
              name: 'Trigger',
              type: 'trigger',
              title: 'Trigger',
              position: { x: 0, y: 0 },
              nodeIdentifier: 'ni1',
              config: { triggerType: 'event', triggers: [] },
            },
          ],
          connections: [],
        },
        workflowVersionStatus: 'draft',
        version: 1,
        uuid: 'u1',
      }
      const result = transformWorkflow(serverWorkflow)
      expect(result.id).toBe(1)
      expect(result.type).toBe('event')
      expect(result.moduleName).toBe('request')
      expect(result.nodes).toHaveLength(1)
    })

    it('handles time trigger type', () => {
      const wf = {
        id: 2,
        name: 'WF2',
        triggerType: 'time',
        graph: { nodes: [], connections: [] },
        workflowVersionStatus: 'draft',
        version: 1,
        uuid: 'u2',
      }
      expect(transformWorkflow(wf).type).toBe('periodic')
    })

    it('includes parentId when refId present', () => {
      const wf = {
        id: 3,
        name: 'WF3',
        triggerType: 'event',
        refId: 42,
        graph: { nodes: [], connections: [] },
        workflowVersionStatus: 'draft',
        version: 1,
        uuid: 'u3',
      }
      expect(transformWorkflow(wf).parentId).toBe(42)
    })

    it('reads newUiLayout off the trigger node (true only when the flag is set)', () => {
      const triggerNode = (flag) => ({
        id: 'n1',
        type: 'trigger',
        title: 'Trigger',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        config: { triggerType: 'event', triggers: [] },
        ...(flag !== undefined ? { newUiLayout: flag } : {}),
      })
      const build = (node) => ({
        id: 9,
        name: 'W',
        triggerType: 'event',
        graph: { nodes: [node], connections: [] },
      })
      expect(transformWorkflow(build(triggerNode(true))).newUiLayout).toBe(true)
      expect(transformWorkflow(build(triggerNode(undefined))).newUiLayout).toBe(false)
    })
  })

  describe('transformWorkflowForList', () => {
    it('transforms for list view', () => {
      const wf = {
        name: 'WF1',
        description: 'desc',
        refModel: 'request',
        id: 1,
        triggerType: 'event',
        disabled: false,
        trigger: [{ description: 'on create' }],
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1000,
        version: 1,
        workflowVersionStatus: 'published',
      }
      const result = transformWorkflowForList(wf)
      expect(result.type).toBe('event')
      expect(result.enabled).toBe(true)
      expect(result.trigger).toEqual(['on create'])
      expect(result.canUpdate).toBe(true)
      expect(result.canDelete).toBe(false)
    })

    it('handles periodic type', () => {
      const wf = {
        name: 'P',
        id: 2,
        triggerType: 'time',
        disabled: true,
        trigger: [],
        deleteableOob: true,
        updatebleOob: true,
        createdTime: 2000,
        version: 1,
        workflowVersionStatus: 'draft',
      }
      const result = transformWorkflowForList(wf)
      expect(result.type).toBe('periodic')
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformConnection / transformConnectionForServer', () => {
    it('transforms connection from server format', () => {
      const conn = {
        type: 'default',
        sourceNode: 'n1',
        targetNode: 'n2',
        label: 'true',
        reference: '',
        id: 'c1',
        sourcePos: {},
        targetPos: {},
      }
      const result = transformConnection(conn)
      expect(result.from).toBe('n1')
      expect(result.to).toBe('n2')
      expect(result.guid).toBe('mock-guid')
    })

    it('transforms connection for server', () => {
      const conn = {
        type: 'default',
        from: 'n1',
        to: 'n2',
        label: 'true',
        reference: '',
        guid: 'g1',
        id: 'c1',
        sourcePos: {},
        targetPos: {},
      }
      const result = transformConnectionForServer(conn)
      expect(result.sourceNode).toBe('n1')
      expect(result.targetNode).toBe('n2')
    })

    it('preserves branchId', () => {
      const conn = {
        type: 'default',
        from: 'n1',
        to: 'n2',
        label: '',
        reference: '',
        guid: 'g',
        id: 'c',
        sourcePos: {},
        targetPos: {},
        branchId: 'b1',
      }
      expect(transformConnection(conn).branchId).toBe('b1')
      expect(transformConnectionForServer(conn).branchId).toBe('b1')
    })
  })

  describe('transformTrigger / transformTriggerForServer', () => {
    it('transforms trigger from server', () => {
      const trigger = {
        id: 't1',
        type: 'event',
        eventType: 'on_create',
        eventAttribute: 'status',
        from: '1',
        to: '2',
      }
      const result = transformTrigger(trigger)
      expect(result.event).toBe('on_create')
      expect(result.trigger).toBe('status')
      expect(result.transitionFrom).toBe(1)
      expect(result.transitionTo).toBe(2)
    })

    it('transforms boolean transition values', () => {
      const trigger = { id: 't1', from: 'true', to: 'false' }
      const result = transformTrigger(trigger)
      expect(result.transitionFrom).toBe(true)
      expect(result.transitionTo).toBe(false)
    })

    it('transforms string transition values', () => {
      const trigger = { id: 't1', from: 'open', to: 'closed' }
      const result = transformTrigger(trigger)
      expect(result.transitionFrom).toBe('open')
      expect(result.transitionTo).toBe('closed')
    })

    it('transforms trigger for server', () => {
      const trigger = {
        triggerType: 'event',
        description: 'desc',
        id: 't1',
        event: 'on_create',
        trigger: 'status',
        transitionFrom: 1,
        transitionTo: 2,
      }
      const result = transformTriggerForServer(trigger)
      expect(result.type).toBe('event')
      expect(result.eventType).toBe('on_create')
      expect(result.eventAttribute).toBe('status')
      expect(result.from).toBe('1')
      expect(result.to).toBe('2')
    })

    it('time trigger includes all fields', () => {
      const trigger = {
        triggerType: 'time',
        description: 'daily',
        flotoSchedule: { cron: '* * * * *' },
        someExtraField: 'x',
      }
      const result = transformTriggerForServer(trigger)
      expect(result.type).toBe('time')
      expect(result.someExtraField).toBe('x')
    })
  })

  describe('transformTriggerNode / transformTriggerNodeForServer', () => {
    it('transforms trigger node from server', () => {
      const config = {
        triggerType: 'event',
        triggers: [{ id: 't1', eventType: 'on_create' }],
        unit: 'minutes',
        assetModel: 'laptop',
      }
      const result = transformTriggerNode(config)
      expect(result.type).toBe('event')
      expect(result.triggers).toHaveLength(1)
      expect(result.assetModel).toBe('laptop')
    })

    it('transforms trigger node for server', () => {
      const config = {
        type: 'event',
        triggers: [{ triggerType: 'event', description: 'desc' }],
        assetTypeId: 5,
      }
      const result = transformTriggerNodeForServer(config)
      expect(result.triggerType).toBe('event')
      expect(result.assetTypeId).toBe(5)
    })
  })

  describe('transformIfElseNode / transformIfElseNodeForServer', () => {
    it('transforms qualification conditionType for server', () => {
      const config = {
        conditionType: 'qualification',
        condition: { groups: [], operators: [] },
      }
      const result = transformIfElseNodeForServer(config)
      expect(result.conditionType).toBe('qualification')
    })

    it('transforms expression conditionType for server', () => {
      const config = {
        conditionType: 'expression',
        expression: { expression: '#fn()', outputType: 'boolean' },
      }
      const result = transformIfElseNodeForServer(config)
      expect(result.conditionType).toBe('expression')
      expect(result.expression).toBeDefined()
      expect(result.expressions).toBeDefined()
    })

    it('transforms expression string for server', () => {
      const config = {
        conditionType: 'expression',
        expression: 'simple expression',
      }
      const result = transformIfElseNodeForServer(config)
      expect(result.expressions).toBeDefined()
    })

    it('transforms if-else node from server (qualification)', () => {
      const config = {
        conditionType: 'qualification',
        condition: { quals: [] },
        expressions: {},
      }
      const result = transformIfElseNode(config)
      expect(result.conditionType).toBe('qualification')
    })

    it('transforms if-else node from server (expression with object ref)', () => {
      const uuid = 'test-uuid'
      const config = {
        conditionType: 'expression',
        expression: { type: 'BooleanValueRest', value: `$.ExpressionValueRest.${uuid}` },
        expressions: {
          [uuid]: { expression: '#fn()', outputType: 'boolean' },
        },
      }
      const result = transformIfElseNode(config)
      expect(result.expression.expression).toBe('#fn()')
    })

    it('transforms if-else node from server (expression with string ref)', () => {
      const uuid = 'test-uuid-2'
      const config = {
        conditionType: 'expression',
        expression: `$.ExpressionValueRest.${uuid}`,
        expressions: {
          [uuid]: { expression: '#fn2()', outputType: 'string', variableMetadata: { v: 1 } },
        },
      }
      const result = transformIfElseNode(config)
      expect(result.expression.expression).toBe('#fn2()')
      expect(result.expression.variableMetadata).toEqual({ v: 1 })
    })

    it('backward compat: direct expression', () => {
      const config = {
        conditionType: 'expression',
        expression: { expression: 'direct' },
      }
      const result = transformIfElseNode(config)
      expect(result.expression).toEqual({ expression: 'direct' })
    })
  })

  describe('transformBranchNode / transformBranchNodeForServer', () => {
    it('transforms branch node from server', () => {
      const config = {
        branches: [
          {
            branchId: 'b1',
            description: 'Branch 1',
            conditionType: 'qualification',
            condition: {},
          },
        ],
        defaultBranch: 'b1',
        expressions: {},
      }
      const result = transformBranchNode(config)
      expect(result.branches).toHaveLength(1)
      expect(result.defaultBranch).toBe('b1')
    })

    it('transforms branch node for server', () => {
      const config = {
        branches: [
          {
            branchId: 'b1',
            description: 'Branch 1',
            conditionType: 'qualification',
            condition: { groups: [] },
          },
        ],
        defaultBranch: 'b1',
      }
      const result = transformBranchNodeForServer(config)
      expect(result.branches).toHaveLength(1)
    })
  })

  describe('transformBranch / transformBranchForServer', () => {
    it('transforms branch with qualification condition', () => {
      const branch = {
        branchId: 'b1',
        description: 'B1',
        conditionType: 'qualification',
        condition: { quals: [] },
        expressions: {},
      }
      const result = transformBranch(branch)
      expect(result.branchId).toBe('b1')
      expect(result.condition).toBeDefined()
    })

    it('transforms branch with expression condition (object ref)', () => {
      const uuid = 'expr-uuid'
      const branch = {
        branchId: 'b2',
        description: 'B2',
        conditionType: 'expression',
        expression: { type: 'BooleanValueRest', value: `$.ExpressionValueRest.${uuid}` },
        expressions: {
          [uuid]: { expression: '#test()', outputType: 'boolean', variableMetadata: { v: 1 } },
        },
      }
      const result = transformBranch(branch)
      expect(result.expression.expression).toBe('#test()')
      expect(result.expression.variableMetadata).toEqual({ v: 1 })
    })

    it('transforms branch for server with expression', () => {
      const branch = {
        branchId: 'b3',
        description: 'B3',
        conditionType: 'expression',
        expression: { expression: '#fn()', outputType: 'boolean' },
      }
      const result = transformBranchForServer(branch)
      expect(result.expression).toBeDefined()
      expect(result.expressions).toBeDefined()
    })

    it('backward compat: direct expression in branch', () => {
      const branch = {
        branchId: 'b4',
        description: 'B4',
        conditionType: 'expression',
        expression: { expression: 'direct' },
      }
      const result = transformBranch(branch)
      expect(result.expression).toEqual({ expression: 'direct' })
    })
  })

  describe('transformMergeNode / transformMergeNodeForServer', () => {
    it('transforms merge node from server (direct)', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        selectedBranch: ['b1'],
      }
      const result = transformMergeNode(config)
      expect(result.mergeType).toBe('WAIT_FOR_ALL')
      expect(result.durationValueOriginType).toBe('direct')
    })

    it('transforms merge node from server (expression)', () => {
      const uuid = 'merge-expr'
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: `$.ExpressionValueRest.${uuid}`,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        durationValueOriginType: 'expression',
        selectedBranch: [],
        expressions: { [uuid]: { expression: '#dur()', outputType: 'string' } },
      }
      const result = transformMergeNode(config)
      expect(result.maxWaitTime.expression).toBe('#dur()')
    })

    it('transforms merge node for server with expression', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: { expression: '#dur()', outputType: 'string' },
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        durationValueOriginType: 'expression',
        selectedBranch: [],
      }
      const result = transformMergeNodeForServer(config)
      expect(typeof result.maxWaitTime).toBe('string')
      expect(result.expressions).toBeDefined()
    })

    it('includes businessHours when maxWaitBasedOn is business_hours', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'business_hours',
        businessHours: 'default',
        selectedBranch: [],
      }
      const result = transformMergeNodeForServer(config)
      expect(result.businessHours).toBe('default')
    })
  })

  describe('transformActionNode / transformActionNodeForServer', () => {
    it('transforms action node from server', () => {
      const config = {
        actions: [{ key: 'statusId', value: 1 }],
        actionType: 'set_field_value',
        expressions: {},
      }
      const result = transformActionNode(config)
      expect(result.actions).toHaveLength(1)
      expect(result.actionType).toBe('set_field_value')
    })

    it('transforms action node for server', () => {
      const config = {
        actions: [{ key: 'statusId', value: 1 }],
        actionType: 'set_field_value',
        serviceCatalogId: 10,
      }
      const result = transformActionNodeForServer(config)
      expect(result.actionType).toBe('set_field_value')
      expect(result.serviceCatalogId).toBe(10)
    })

    it('handles empty actions', () => {
      const config = { actionType: 'set_field_value' }
      const result = transformActionNode(config)
      expect(result.actions).toEqual([])
    })

    // Bug 41295: get_record/get_records actions carry their qualification
    // expressions on the action payload. transformActionNodeForServer must
    // lift them to the config-level `expressions` and strip them from the action.
    it('lifts per-action qualification expressions to config level (for server)', () => {
      mockTransformActionForServer.mockImplementationOnce((action) => ({
        actionType: action.actionType,
        qualification: { groups: [], operators: [] },
        expressions: { 'expr-1': { expression: 'nowMillis()', outputType: 'long' } },
      }))

      const config = {
        actions: [{ actionType: 'get_records' }],
        actionType: 'get_records',
      }
      const result = transformActionNodeForServer(config)

      expect(result.expressions['expr-1']).toEqual({
        expression: 'nowMillis()',
        outputType: 'long',
      })
      // expressions must NOT remain on the individual action.
      expect(result.actions[0].expressions).toBeUndefined()
    })

    // Bug 41295 (reverse): when the server returns expressions inside an action,
    // transformActionNode must merge them with the config-level expressions
    // before handing them to transformAction.
    it('merges action-level expressions with config expressions (from server)', () => {
      mockTransformAction.mockImplementationOnce((action, expressions) => ({
        action,
        expressions,
      }))

      const config = {
        actions: [
          {
            actionType: 'get_records',
            expressions: { 'expr-2': { expression: 'nowMillis()', outputType: 'long' } },
          },
        ],
        actionType: 'get_records',
        expressions: { 'expr-cfg': { expression: 'today()', outputType: 'long' } },
      }
      const result = transformActionNode(config)

      expect(result.actions[0].expressions).toEqual({
        'expr-cfg': { expression: 'today()', outputType: 'long' },
        'expr-2': { expression: 'nowMillis()', outputType: 'long' },
      })
    })
  })

  describe('transformWaitNode / transformWaitNodeForServer', () => {
    it('transforms time-based wait node', () => {
      const config = {
        duration: 5,
        unit: 'minutes',
        type: 'wait_for_time',
        waitType: 'time',
        timeField: null,
        maxWaitBasedOn: 'clock',
      }
      const result = transformWaitNode(config)
      expect(result.waitType).toBe('time')
      expect(result.duration).toBe(5)
    })

    it('transforms condition-based wait node', () => {
      const config = {
        type: 'wait_until',
        waitType: 'wait_until_condition_met',
        condition: { quals: [] },
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
      }
      const result = transformWaitNode(config)
      expect(result.waitType).toBe('wait_until_condition_met')
      expect(result.condition).toBeDefined()
    })

    it('transforms wait node for server (time)', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for_time',
        duration: 5,
        unit: 'minutes',
        timeField: null,
        durationValueOriginType: 'direct',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.waitType).toBe('time')
      expect(result.duration).toBe(5)
    })

    it('transforms wait node for server (condition with expression maxWaitTime)', () => {
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        condition: { groups: [{ operands: [] }], operators: [] },
        maxWaitTime: { expression: '#dur()', outputType: 'string' },
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'expression',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.expressions).toBeDefined()
      expect(typeof result.maxWaitTime).toBe('string')
    })

    it('handles expression maxWaitTime from server', () => {
      const uuid = 'wait-expr'
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        maxWaitTime: `$.ExpressionValueRest.${uuid}`,
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'expression',
        expressions: {
          [uuid]: { expression: '#dur()', outputType: 'string', variableMetadata: { v: 1 } },
        },
      }
      const result = transformWaitNode(config)
      expect(result.maxWaitTime.expression).toBe('#dur()')
      expect(result.maxWaitTime.variableMetadata).toEqual({ v: 1 })
    })
  })

  describe('transformLoopNode / transformLoopNodeForServer', () => {
    it('transforms loop node from server', () => {
      const config = {
        nodes: [],
        type: 'for_each',
        connections: [],
        conditionType: 'qualification',
        maxIterations: 100,
        untilCondition: null,
        isLoopExpanded: true,
      }
      const result = transformLoopNode(config)
      expect(result.type).toBe('for_each')
      expect(result.maxIterations).toBe(100)
      expect(result.isLoopExpanded).toBe(true)
    })

    it('transforms loop node for server', () => {
      const config = {
        nodes: [],
        type: 'for_each',
        connections: [],
        conditionType: 'qualification',
        maxIterations: 100,
        untilCondition: null,
        isLoopExpanded: false,
      }
      const result = transformLoopNodeForServer(config)
      expect(result.type).toBe('for_each')
      expect(result.isLoopExpanded).toBe(false)
    })

    it('filters loopback connections', () => {
      const config = {
        nodes: [],
        type: 'for_each',
        connections: [
          { id: 'conn-loopback', from: 'a', to: 'b', type: 'default' },
          {
            id: 'conn-1',
            from: 'a',
            to: 'b',
            type: 'default',
            label: '',
            reference: '',
            guid: 'g',
            sourcePos: {},
            targetPos: {},
          },
        ],
        conditionType: 'qualification',
        maxIterations: 100,
      }
      const result = transformLoopNode(config)
      expect(result.connections).toHaveLength(1)
    })

    it('handles expression conditionType in loop', () => {
      const uuid = 'loop-expr'
      const config = {
        nodes: [],
        type: 'until',
        connections: [],
        conditionType: 'expression',
        expression: { type: 'BooleanValueRest', value: `$.ExpressionValueRest.${uuid}` },
        expressions: { [uuid]: { expression: '#cond()', outputType: 'boolean' } },
        maxIterations: 50,
      }
      const result = transformLoopNode(config)
      expect(result.expression.expression).toBe('#cond()')
    })
  })

  describe('transformWorkflowHistory', () => {
    it('transforms history entry', () => {
      const history = {
        id: 1,
        version: 2,
        updatedById: 100,
        updatedTime: 3000,
        workflowVersionStatus: 'published',
      }
      const result = transformWorkflowHistory(history)
      expect(result.updatedBy).toBe(100)
      expect(result.version).toBe(2)
    })
  })

  describe('transformExpressionFunction', () => {
    it('transforms function definition', () => {
      const func = {
        name: 'charAt',
        syntax: 'charAt(str, idx)',
        description: 'Returns char',
        category: 'String',
        example: 'charAt("abc", 0)',
        parameters: [{ name: 'str', type: 'string' }],
        returnType: 'string',
      }
      const result = transformExpressionFunction(func)
      expect(result.name).toBe('charAt')
      expect(result.returnType).toBe('string')
    })

    it('maps displayName from the api definition', () => {
      const func = { name: 'charAt', displayName: 'Char At' }
      expect(transformExpressionFunction(func).displayName).toBe('Char At')
    })

    it('leaves displayName undefined when the api omits it', () => {
      const func = { name: 'fn' }
      expect(transformExpressionFunction(func).displayName).toBeUndefined()
    })

    it('defaults returnType to any', () => {
      const func = { name: 'fn', syntax: '', description: '', category: '' }
      expect(transformExpressionFunction(func).returnType).toBe('any')
    })

    // The detail panel shows each example WITH its result and a human-readable output
    // type — both were dropped by the transformer (the plural `examples` array and
    // `returns`), which is why the result never showed and Output Type read "integer".
    it('preserves the examples array (method + return) from the api', () => {
      const func = {
        name: 'addDays',
        examples: [
          { method: 'addDays("2023-08-11", 5)', return: '"2023-08-16"' },
          { method: 'addDays("2023-08-11", -3)', return: '"2023-08-08"' },
        ],
      }
      const result = transformExpressionFunction(func)
      expect(result.examples).toHaveLength(2)
      expect(result.examples[0]).toEqual({
        method: 'addDays("2023-08-11", 5)',
        return: '"2023-08-16"',
      })
    })

    it('preserves the human-readable returns (output type)', () => {
      const func = { name: 'addDays', returns: 'Text (Date)', returnType: 'string' }
      const result = transformExpressionFunction(func)
      expect(result.returns).toBe('Text (Date)')
      expect(result.returnType).toBe('string')
    })
  })

  describe('transformExpressionFunctions', () => {
    it('transforms functions and operators', () => {
      const data = {
        functions: {
          String: [{ name: 'charAt', syntax: '', description: '', category: 'String' }],
        },
        operators: {
          Logical: ['&&', '||'],
        },
        outputTypes: ['string', 'number'],
      }
      const result = transformExpressionFunctions(data)
      expect(result.functions.String).toHaveLength(1)
      expect(result.operators.Logical).toEqual(['&&', '||'])
      expect(result.outputTypes).toEqual(['string', 'number'])
    })

    it('handles empty data', () => {
      const result = transformExpressionFunctions({})
      expect(result.functions).toEqual({})
      expect(result.operators).toEqual({})
      expect(result.outputTypes).toEqual([])
    })

    it('handles full operator objects', () => {
      const data = {
        functions: {},
        operators: {
          Compare: [
            {
              symbol: '==',
              name: 'equals',
              description: '',
              category: 'Compare',
              precedence: 1,
              associativity: 'left',
            },
          ],
        },
      }
      const result = transformExpressionFunctions(data)
      expect(result.operators.Compare[0].symbol).toBe('==')
    })
  })

  describe('transformExpressionOperator', () => {
    it('transforms operator', () => {
      const op = { symbol: '==', name: 'equals', description: 'Equal', category: 'Compare' }
      const result = transformExpressionOperator(op)
      expect(result.precedence).toBe(0)
      expect(result.associativity).toBe('left')
    })
  })

  describe('transformExpressionOperators', () => {
    it('transforms operators list', () => {
      const data = {
        operators: [{ symbol: '&&', name: 'and', description: '', category: 'Logical' }],
        categories: ['Logical'],
      }
      const result = transformExpressionOperators(data)
      expect(result.operators).toHaveLength(1)
      expect(result.categories).toEqual(['Logical'])
    })

    it('handles missing data', () => {
      const result = transformExpressionOperators({})
      expect(result.operators).toEqual([])
      expect(result.categories).toEqual(['Logical', 'Compare'])
    })
  })

  describe('getActionDisplayName', () => {
    it('returns translated action name for get_record', () => {
      const result = getActionDisplayName('get_record', 'request')
      expect(result).toBe('get_module')
    })

    it('returns translated action name for get_records', () => {
      const result = getActionDisplayName('get_records', 'request')
      expect(result).toBe('get_module')
    })

    it('returns translated name for create_entry', () => {
      const result = getActionDisplayName('create_entry', 'request')
      expect(typeof result).toBe('string')
    })

    it('returns module translator for other actions', () => {
      const result = getActionDisplayName('send_email', 'request')
      expect(result).toBe('send_email')
    })

    it('handles asset_movement module', () => {
      const result = getActionDisplayName('get_record', 'asset_movement')
      expect(result).toBe('get_asset_movement')
    })

    it('handles cmdb module', () => {
      const result = getActionDisplayName('get_record', 'cmdb')
      expect(result).toBe('get_ci')
    })

    it('handles cmdb create_entry', () => {
      const result = getActionDisplayName('create_entry', 'cmdb')
      expect(result).toBe('create_ci')
    })
  })

  describe('transformNode / transformNodeForServer', () => {
    it('transforms action node', () => {
      const node = {
        id: 'n1',
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: { x: 10, y: 20 },
        nodeIdentifier: 'ni1',
        config: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNode(node)
      expect(result.id).toBe('n1')
      expect(result.type).toBe('action')
      expect(result.configuration.actionType).toBe('set_field_value')
    })

    it('transforms node for server', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: { x: 10, y: 20 },
        nodeIdentifier: 'ni1',
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNodeForServer(node)
      expect(result.guid).toBe('g1')
      expect(result.config).toBeDefined()
    })

    it('handles loop node type', () => {
      const node = {
        id: 'loop1',
        name: 'Loop',
        type: 'loop',
        title: 'Loop',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-loop',
        config: {
          nodes: [],
          connections: [],
          type: 'for_each',
          conditionType: 'qualification',
          maxIterations: 100,
        },
        loopItemsReferenceType: 'variable',
      }
      const result = transformNode(node)
      expect(result.type).toBe('loop')
    })

    it('transforms trigger node', () => {
      const node = {
        id: 't1',
        name: 'Trigger',
        type: 'trigger',
        title: 'Trigger',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-t1',
        config: { triggerType: 'event', triggers: [{ id: 1, eventType: 'on_create' }] },
      }
      const result = transformNode(node)
      expect(result.type).toBe('trigger')
      expect(result.configuration.type).toBe('event')
    })

    it('transforms if_else node', () => {
      const node = {
        id: 'ie1',
        name: 'If/Else',
        type: 'if_else',
        title: 'If/Else',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-ie1',
        config: { conditionType: 'qualification', condition: {} },
      }
      const result = transformNode(node)
      expect(result.type).toBe('if_else')
    })

    it('transforms wait_node', () => {
      const node = {
        id: 'wn1',
        name: 'Wait',
        type: 'wait_node',
        title: 'Wait',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-wn1',
        config: { waitType: 'time', duration: 5, unit: 'minutes' },
      }
      const result = transformNode(node)
      expect(result.type).toBe('wait_node')
    })

    it('transforms branch node', () => {
      const node = {
        id: 'b1',
        name: 'Branch',
        type: 'branch',
        title: 'Branch',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-b1',
        config: { branches: [], defaultBranch: null },
      }
      const result = transformNode(node)
      expect(result.type).toBe('branch')
    })

    it('transforms merge node', () => {
      const node = {
        id: 'm1',
        name: 'Merge',
        type: 'merge',
        title: 'Merge',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni-m1',
        config: { mergeType: 'WAIT_FOR_ALL', selectedBranch: [] },
      }
      const result = transformNode(node)
      expect(result.type).toBe('merge')
    })

    it('transforms node for server - trigger type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'T',
        type: 'trigger',
        title: 'T',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: { type: 'event', triggers: [] },
      }
      const result = transformNodeForServer(node)
      expect(result.config.triggerType).toBeDefined()
    })

    it('transforms node for server - if_else type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'IE',
        type: 'if_else',
        title: 'IE',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: { conditionType: 'qualification', condition: {} },
      }
      const result = transformNodeForServer(node)
      expect(result.config).toBeDefined()
    })

    it('transforms node for server - wait_node type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'W',
        type: 'wait_node',
        title: 'W',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: { waitType: 'time', duration: 5, unit: 'minutes' },
      }
      const result = transformNodeForServer(node)
      expect(result.config).toBeDefined()
    })

    it('transforms node for server - branch type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'B',
        type: 'branch',
        title: 'B',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: { branches: [], defaultBranch: null },
      }
      const result = transformNodeForServer(node)
      expect(result.config).toBeDefined()
    })

    it('transforms node for server - merge type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'M',
        type: 'merge',
        title: 'M',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: { mergeType: 'WAIT_FOR_ALL', selectedBranch: [] },
      }
      const result = transformNodeForServer(node)
      expect(result.config).toBeDefined()
    })

    it('transforms node for server - loop type', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'L',
        type: 'loop',
        title: 'L',
        position: { x: 0, y: 0 },
        nodeIdentifier: 'ni1',
        configuration: {
          nodes: [],
          connections: [],
          type: 'for_each',
          conditionType: 'qualification',
        },
      }
      const result = transformNodeForServer(node)
      expect(result.config).toBeDefined()
    })
  })

  // ─── Additional edge cases ─────────────────────────────────────────────

  describe('transformConnection edge cases', () => {
    it('uses from/to format when sourceNode/targetNode missing', () => {
      const conn = { type: 'default', from: 'a', to: 'b', label: '', reference: '', id: 'c' }
      const result = transformConnection(conn)
      expect(result.from).toBe('a')
      expect(result.to).toBe('b')
    })

    it('does not include branchId when missing', () => {
      const conn = { type: 'default', from: 'a', to: 'b', label: '', reference: '', id: 'c' }
      const result = transformConnection(conn)
      expect(result.branchId).toBeUndefined()
    })
  })

  describe('transformWorkflowForServer edge cases', () => {
    it('returns undefined description when no trigger', () => {
      const workflow = {
        name: 'WF',
        type: 'event',
        nodes: [],
        connections: [],
        workflowVersionStatus: 'draft',
        version: 1,
        uuid: 'u',
      }
      const result = transformWorkflowForServer(workflow)
      expect(result.description).toBeUndefined()
    })
  })

  describe('getActionDisplayName edge cases', () => {
    it('handles update_entry', () => {
      const result = getActionDisplayName('update_entry', 'request')
      expect(typeof result).toBe('string')
    })

    it('handles archive_entry', () => {
      const result = getActionDisplayName('archive_entry', 'request')
      expect(typeof result).toBe('string')
    })
  })

  describe('transformWorkflowForList edge cases', () => {
    it('handles missing refId (no parentId)', () => {
      const wf = {
        name: 'WF',
        id: 1,
        triggerType: 'event',
        disabled: false,
        trigger: [],
        deleteableOob: true,
        updatebleOob: true,
        createdTime: 0,
        version: 1,
        workflowVersionStatus: 'draft',
      }
      const result = transformWorkflowForList(wf)
      expect(result.parentId).toBeUndefined()
    })

    it('includes parentId when refId present', () => {
      const wf = {
        name: 'WF',
        id: 1,
        refId: 42,
        triggerType: 'event',
        disabled: false,
        trigger: [],
        deleteableOob: true,
        updatebleOob: true,
        createdTime: 0,
        version: 1,
        workflowVersionStatus: 'draft',
      }
      const result = transformWorkflowForList(wf)
      expect(result.parentId).toBe(42)
    })
  })

  // ─── Additional coverage: transformLoopNodeForServer ──────────────────

  describe('transformLoopNodeForServer edge cases', () => {
    it('adds loopback connections when parentLoopNodeId is provided', () => {
      const config = {
        nodes: [
          {
            guid: 'g1',
            id: 'inner1',
            name: 'A',
            type: 'action',
            title: 'A',
            position: {},
            nodeIdentifier: 'ni1',
            configuration: { actions: [], actionType: 'set_field_value' },
          },
        ],
        connections: [],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
      }
      const result = transformLoopNodeForServer(config, 'parent-loop-1')
      // Should have 2 loopback connections (parent-to-first and last-to-parent)
      expect(result.connections.length).toBeGreaterThanOrEqual(2)
    })

    it('handles expression conditionType in loop for server', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'until',
        conditionType: 'expression',
        expression: 'someCondition',
        maxIterations: 50,
      }
      const result = transformLoopNodeForServer(config)
      expect(result.expression).toContain('$.ExpressionValueRest.')
      expect(result.expressions).toBeDefined()
    })

    it('handles qualification conditionType with condition', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'until',
        conditionType: 'qualification',
        condition: { groups: [], operators: [] },
        maxIterations: 50,
      }
      const result = transformLoopNodeForServer(config)
      expect(result.conditionType).toBe('qualification')
    })

    it('preserves canvasSize when present', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
        canvasSize: { width: 500, height: 300 },
      }
      const result = transformLoopNodeForServer(config)
      expect(result.canvasSize).toEqual({ width: 500, height: 300 })
    })

    it('removes loopback connections before adding new ones', () => {
      const config = {
        nodes: [
          {
            guid: 'g1',
            id: 'inner1',
            name: 'A',
            type: 'action',
            title: 'A',
            position: {},
            nodeIdentifier: 'ni1',
            configuration: { actions: [], actionType: 'set_field_value' },
          },
        ],
        connections: [
          {
            id: 'conn-loopback-old',
            from: 'x',
            to: 'y',
            type: 'default',
            label: '',
            reference: '',
            guid: 'g',
            sourcePos: {},
            targetPos: {},
          },
        ],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
      }
      const result = transformLoopNodeForServer(config, 'parent-loop-1')
      // Old loopback should be removed, only new ones remain
      const loopbackConns = result.connections.filter((c) => c.id && c.id.includes('loopback'))
      expect(loopbackConns.length).toBeGreaterThanOrEqual(2)
    })

    it('defaults isLoopExpanded to false when not specified', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
      }
      const result = transformLoopNodeForServer(config)
      expect(result.isLoopExpanded).toBe(false)
    })
  })

  // ─── Additional coverage: transformLoopNode ───────────────────────────

  describe('transformLoopNode edge cases', () => {
    it('handles qualification conditionType with condition from server', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'until',
        conditionType: 'qualification',
        condition: { quals: [] },
        expressions: {},
        maxIterations: 50,
      }
      const result = transformLoopNode(config)
      expect(result.condition).toBeDefined()
    })

    it('handles backward compatible direct expression', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'until',
        conditionType: 'expression',
        expression: { expression: 'directValue' },
        maxIterations: 50,
      }
      const result = transformLoopNode(config)
      expect(result.expression).toEqual({ expression: 'directValue' })
    })

    it('handles expression with string ref (legacy format)', () => {
      const uuid = 'loop-legacy-expr'
      const config = {
        nodes: [],
        connections: [],
        type: 'until',
        conditionType: 'expression',
        expression: `$.ExpressionValueRest.${uuid}`,
        expressions: { [uuid]: { expression: '#cond()', outputType: 'boolean' } },
        maxIterations: 50,
      }
      const result = transformLoopNode(config)
      expect(result.expression.expression).toBe('#cond()')
      expect(result.expression.outputType).toBe('boolean')
    })

    it('preserves canvasSize', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
        canvasSize: { width: 800, height: 600 },
      }
      const result = transformLoopNode(config)
      expect(result.canvasSize).toEqual({ width: 800, height: 600 })
    })

    it('defaults isLoopExpanded to false', () => {
      const config = {
        nodes: [],
        connections: [],
        type: 'for_each',
        conditionType: 'qualification',
        maxIterations: 10,
      }
      const result = transformLoopNode(config)
      expect(result.isLoopExpanded).toBe(false)
    })
  })

  // ─── Additional coverage: transformWaitNodeForServer ──────────────────

  describe('transformWaitNodeForServer edge cases', () => {
    it('includes businessHoursType when executeOn is business_hours and businessHoursType is set', () => {
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        condition: { groups: [{ operands: [] }], operators: [] },
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'direct',
        executeOn: 'business_hours',
        businessHours: 'default',
        businessHoursType: 'service_catalogue',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.maxWaitBasedOn).toBe('business_hours')
      expect(result.businessHours).toBe('default')
      expect(result.businessHoursType).toBe('service_catalogue')
    })

    it('omits time fields when waitType is condition-based', () => {
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'direct',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.duration).toBeUndefined()
      expect(result.unit).toBeUndefined()
      expect(result.timeField).toBeUndefined()
    })

    it('includes time fields for non-condition type', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for_time',
        duration: 5,
        unit: 'minutes',
        timeField: null,
        durationValueOriginType: 'direct',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.duration).toBe(5)
      expect(result.unit).toBe('minutes')
    })

    it('defaults waitType to time', () => {
      const config = {
        type: 'wait_for_time',
        duration: 5,
        unit: 'minutes',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.waitType).toBe('time')
    })

    it('includes executeOn and businessHours for wait_for type', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for',
        duration: 5,
        unit: 'hours',
        durationValueOriginType: 'direct',
        executeOn: 'business_hours',
        businessHours: 'default',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.executeOn).toBe('business_hours')
      expect(result.businessHours).toBe('default')
    })

    it('omits executeOn for non wait_for types', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for_time',
        duration: 5,
        unit: 'hours',
        durationValueOriginType: 'direct',
        executeOn: 'business_hours',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.executeOn).toBeUndefined()
    })

    it('includes executeOn without businessHours for wait_for when not business_hours', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for',
        duration: 2,
        unit: 'days',
        durationValueOriginType: 'direct',
        executeOn: 'calendar_hours',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.executeOn).toBe('calendar_hours')
      expect(result.businessHours).toBeUndefined()
    })

    it('handles expression variableMetadata for maxWaitTime', () => {
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        maxWaitTime: {
          expression: '#dur()',
          outputType: 'string',
          variableMetadata: { src: 'node1' },
        },
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'expression',
      }
      const result = transformWaitNodeForServer(config)
      expect(result.expressions).toBeDefined()
      const exprKey = Object.keys(result.expressions)[0]
      expect(result.expressions[exprKey].variableMetadata).toEqual({ src: 'node1' })
    })
  })

  // ─── Additional coverage: transformWaitNode edge cases ────────────────

  describe('transformWaitNode edge cases', () => {
    it('defaults waitType to time when not provided', () => {
      const config = {
        duration: 5,
        unit: 'minutes',
        type: 'wait_for_time',
      }
      const result = transformWaitNode(config)
      expect(result.waitType).toBe('time')
    })

    it('includes businessHours when maxWaitBasedOn is business_hours', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for_time',
        maxWaitBasedOn: 'business_hours',
        businessHours: 'custom',
        duration: 5,
        unit: 'minutes',
      }
      const result = transformWaitNode(config)
      expect(result.businessHours).toBe('custom')
    })

    it('defaults durationValueOriginType to direct', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for_time',
        duration: 5,
        unit: 'minutes',
      }
      const result = transformWaitNode(config)
      expect(result.durationValueOriginType).toBe('direct')
    })

    it('includes variableMetadata for expression maxWaitTime from server', () => {
      const uuid = 'wait-expr-meta'
      const config = {
        waitType: 'wait_until_condition_met',
        type: 'wait_until',
        maxWaitTime: `$.ExpressionValueRest.${uuid}`,
        maxWaitTimeUnit: 'minutes',
        maxWaitTimeValueOriginType: 'expression',
        expressions: {
          [uuid]: {
            expression: '#dur()',
            outputType: 'string',
            variableMetadata: { src: 'node1' },
          },
        },
      }
      const result = transformWaitNode(config)
      expect(result.maxWaitTime.expression).toBe('#dur()')
      expect(result.maxWaitTime.variableMetadata).toEqual({ src: 'node1' })
    })

    it('falls back to executeOn field when maxWaitBasedOn is absent (legacy data)', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for',
        duration: 5,
        unit: 'hours',
        executeOn: 'calendar_hours',
      }
      const result = transformWaitNode(config)
      expect(result.executeOn).toBe('calendar_hours')
    })

    it('prefers maxWaitBasedOn over executeOn when both present', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for',
        duration: 5,
        unit: 'hours',
        maxWaitBasedOn: 'business_hours',
        executeOn: 'calendar_hours',
        businessHours: 'default',
      }
      const result = transformWaitNode(config)
      expect(result.executeOn).toBe('business_hours')
      expect(result.businessHours).toBe('default')
    })

    it('includes businessHours when legacy executeOn is business_hours', () => {
      const config = {
        waitType: 'time',
        type: 'wait_for',
        duration: 3,
        unit: 'days',
        executeOn: 'business_hours',
        businessHours: 'custom',
      }
      const result = transformWaitNode(config)
      expect(result.executeOn).toBe('business_hours')
      expect(result.businessHours).toBe('custom')
    })
  })

  // ─── Additional coverage: transformActionNodeForServer edge cases ─────

  describe('transformActionNodeForServer edge cases', () => {
    it('includes assetTypeId when present', () => {
      const config = {
        actions: [],
        actionType: 'set_field_value',
        assetTypeId: 10,
      }
      const result = transformActionNodeForServer(config)
      expect(result.assetTypeId).toBe(10)
    })

    it('includes ciTypeId when present', () => {
      const config = {
        actions: [],
        actionType: 'set_field_value',
        ciTypeId: 20,
      }
      const result = transformActionNodeForServer(config)
      expect(result.ciTypeId).toBe(20)
    })

    it('includes userType when present', () => {
      const config = {
        actions: [],
        actionType: 'set_field_value',
        userType: 'technician',
      }
      const result = transformActionNodeForServer(config)
      expect(result.userType).toBe('technician')
    })

    it('collects expressions from actions', () => {
      const config = {
        actions: [{ key: 'statusId', value: 1 }],
        actionType: 'set_field_value',
      }
      const result = transformActionNodeForServer(config)
      expect(result.expressions).toBeDefined()
    })
  })

  // ─── Additional coverage: transformActionNode edge cases ──────────────

  describe('transformActionNode edge cases', () => {
    it('includes assetTypeId', () => {
      const config = { actions: [], actionType: 'set_field_value', assetTypeId: 10 }
      const result = transformActionNode(config)
      expect(result.assetTypeId).toBe(10)
    })

    it('includes ciTypeId', () => {
      const config = { actions: [], actionType: 'set_field_value', ciTypeId: 20 }
      const result = transformActionNode(config)
      expect(result.ciTypeId).toBe(20)
    })

    it('includes userType', () => {
      const config = { actions: [], actionType: 'set_field_value', userType: 'requester' }
      const result = transformActionNode(config)
      expect(result.userType).toBe('requester')
    })
  })

  // ─── Additional coverage: transformBranchForServer edge cases ─────────

  describe('transformBranchForServer edge cases', () => {
    it('handles qualification branch with no condition', () => {
      const branch = {
        branchId: 'b5',
        description: 'B5',
        conditionType: 'qualification',
      }
      const result = transformBranchForServer(branch)
      expect(result.branchId).toBe('b5')
      expect(result.condition).toBeUndefined()
    })

    it('handles expression with string expression (backward compat)', () => {
      const branch = {
        branchId: 'b6',
        description: 'B6',
        conditionType: 'expression',
        expression: 'simple string expr',
      }
      const result = transformBranchForServer(branch)
      expect(result.expressions).toBeDefined()
      const key = Object.keys(result.expressions)[0]
      expect(result.expressions[key].expression).toBe('simple string expr')
    })

    it('includes outputType in expression when available', () => {
      const branch = {
        branchId: 'b7',
        description: 'B7',
        conditionType: 'expression',
        expression: { expression: '#fn()', outputType: 'boolean' },
      }
      const result = transformBranchForServer(branch)
      const key = Object.keys(result.expressions)[0]
      expect(result.expressions[key].outputType).toBe('boolean')
    })
  })

  // ─── Additional coverage: transformBranch edge cases ──────────────────

  describe('transformBranch edge cases', () => {
    it('handles branch with expression string ref (legacy)', () => {
      const uuid = 'legacy-branch-expr'
      const branch = {
        branchId: 'b8',
        description: 'B8',
        conditionType: 'expression',
        expression: `$.ExpressionValueRest.${uuid}`,
        expressions: {
          [uuid]: { expression: '#legacyFn()', outputType: 'string', variableMetadata: { v: 2 } },
        },
      }
      const result = transformBranch(branch)
      expect(result.expression.expression).toBe('#legacyFn()')
      expect(result.expression.variableMetadata).toEqual({ v: 2 })
    })

    it('handles expression without matching uuid', () => {
      const branch = {
        branchId: 'b9',
        description: 'B9',
        conditionType: 'expression',
        expression: { type: 'BooleanValueRest', value: '$.ExpressionValueRest.nonexistent' },
        expressions: {},
      }
      const result = transformBranch(branch)
      // expression should not be set since uuid does not match
      expect(result.expression).toBeUndefined()
    })

    it('handles branch with no expression and no expressions map', () => {
      const branch = {
        branchId: 'b10',
        description: 'B10',
        conditionType: 'expression',
      }
      const result = transformBranch(branch)
      expect(result.expression).toBeUndefined()
    })
  })

  // ─── Additional coverage: transformIfElseNodeForServer expression edge cases

  describe('transformIfElseNodeForServer edge cases', () => {
    it('handles expression with variableMetadata', () => {
      const config = {
        conditionType: 'expression',
        expression: { expression: '#fn()', outputType: 'boolean', variableMetadata: { v: 1 } },
      }
      const result = transformIfElseNodeForServer(config)
      const key = Object.keys(result.expressions)[0]
      expect(result.expressions[key].variableMetadata).toEqual({ v: 1 })
    })

    it('handles null expression', () => {
      const config = {
        conditionType: 'expression',
        expression: null,
      }
      const result = transformIfElseNodeForServer(config)
      expect(result.expressions).toEqual({})
    })
  })

  // ─── Additional coverage: transformIfElseNode edge cases ──────────────

  describe('transformIfElseNode edge cases', () => {
    it('handles expression with no matching uuid', () => {
      const config = {
        conditionType: 'expression',
        expression: { type: 'BooleanValueRest', value: '$.ExpressionValueRest.nonexistent' },
        expressions: {},
      }
      const result = transformIfElseNode(config)
      // Should not set expression since uuid does not match
      expect(result.expression).toBeUndefined()
    })

    it('handles no expression at all', () => {
      const config = {
        conditionType: 'expression',
      }
      const result = transformIfElseNode(config)
      expect(result.expression).toBeUndefined()
    })
  })

  // ─── Additional coverage: transformMergeNodeForServer edge cases ──────

  describe('transformMergeNodeForServer edge cases', () => {
    it('includes variableMetadata for expression maxWaitTime', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: { expression: '#dur()', outputType: 'string', variableMetadata: { v: 1 } },
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        durationValueOriginType: 'expression',
        selectedBranch: [],
      }
      const result = transformMergeNodeForServer(config)
      const key = Object.keys(result.expressions)[0]
      expect(result.expressions[key].variableMetadata).toEqual({ v: 1 })
    })

    it('includes businessHourValueOriginType', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        durationValueOriginType: 'direct',
        businessHourValueOriginType: 'reference',
        selectedBranch: [],
      }
      const result = transformMergeNodeForServer(config)
      expect(result.businessHourValueOriginType).toBe('reference')
    })
  })

  // ─── Additional coverage: transformMergeNode edge cases ───────────────

  describe('transformMergeNode edge cases', () => {
    it('defaults businessHourValueOriginType to direct', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        selectedBranch: [],
      }
      const result = transformMergeNode(config)
      expect(result.businessHourValueOriginType).toBe('direct')
    })

    it('includes variableMetadata in maxWaitTime expression from server', () => {
      const uuid = 'merge-expr-meta'
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: `$.ExpressionValueRest.${uuid}`,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        durationValueOriginType: 'expression',
        selectedBranch: [],
        expressions: {
          [uuid]: { expression: '#dur()', outputType: 'string', variableMetadata: { src: 'n1' } },
        },
      }
      const result = transformMergeNode(config)
      expect(result.maxWaitTime.variableMetadata).toEqual({ src: 'n1' })
    })

    it('does not transform maxWaitTime when not expression type', () => {
      const config = {
        mergeType: 'WAIT_FOR_ALL',
        maxWaitTime: 10,
        maxWaitTimeUnit: 'minutes',
        maxWaitBasedOn: 'clock',
        selectedBranch: [],
      }
      const result = transformMergeNode(config)
      expect(result.maxWaitTime).toBe(10)
    })
  })

  // ─── Additional coverage: transformTriggerForServer edge cases ────────

  describe('transformTriggerForServer edge cases', () => {
    it('omits eventType when event is undefined', () => {
      const trigger = { triggerType: 'event', description: 'desc' }
      const result = transformTriggerForServer(trigger)
      expect(result.eventType).toBeUndefined()
    })

    it('omits from/to when transition values are undefined', () => {
      const trigger = { triggerType: 'event', description: 'desc' }
      const result = transformTriggerForServer(trigger)
      expect(result.from).toBeUndefined()
      expect(result.to).toBeUndefined()
    })

    it('preserves flotoSchedule for time triggers', () => {
      const trigger = {
        triggerType: 'time',
        description: 'daily',
        flotoSchedule: { cron: '0 0 * * *' },
      }
      const result = transformTriggerForServer(trigger)
      expect(result.flotoSchedule).toEqual({ cron: '0 0 * * *' })
    })
  })

  // ─── Additional coverage: transformTrigger edge cases ─────────────────

  describe('transformTrigger edge cases', () => {
    it('preserves flotoSchedule', () => {
      const trigger = { id: 't1', flotoSchedule: { cron: '0 0 * * *' } }
      const result = transformTrigger(trigger)
      expect(result.flotoSchedule).toEqual({ cron: '0 0 * * *' })
    })

    it('omits event when eventType is missing', () => {
      const trigger = { id: 't1' }
      const result = transformTrigger(trigger)
      expect(result.event).toBeUndefined()
    })

    it('omits trigger when eventAttribute is missing', () => {
      const trigger = { id: 't1' }
      const result = transformTrigger(trigger)
      expect(result.trigger).toBeUndefined()
    })
  })

  // ─── Additional coverage: transformTriggerNode edge cases ─────────────

  describe('transformTriggerNode edge cases', () => {
    it('handles time type', () => {
      const config = {
        triggerType: 'time',
        triggers: [],
        unit: 'hours',
      }
      const result = transformTriggerNode(config)
      expect(result.type).toBe('periodic')
    })

    it('includes ciTypeId when present', () => {
      const config = {
        triggerType: 'event',
        triggers: [],
        ciTypeId: 15,
      }
      const result = transformTriggerNode(config)
      expect(result.ciTypeId).toBe(15)
    })
  })

  // ─── Additional coverage: transformTriggerNodeForServer edge cases ────

  describe('transformTriggerNodeForServer edge cases', () => {
    it('handles periodic type', () => {
      const config = {
        type: 'periodic',
        triggers: [],
      }
      const result = transformTriggerNodeForServer(config)
      expect(result.triggerType).toBe('time')
    })

    it('includes ciTypeId when present', () => {
      const config = {
        type: 'event',
        triggers: [],
        ciTypeId: 25,
      }
      const result = transformTriggerNodeForServer(config)
      expect(result.ciTypeId).toBe(25)
    })
  })

  // ─── Additional coverage: transformNode with nodeIdentifier fallback ──

  describe('transformNode edge cases', () => {
    it('falls back to nodeIdentifier when id is missing', () => {
      const node = {
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni-fallback',
        config: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNode(node)
      expect(result.id).toBe('ni-fallback')
    })

    it('preserves isNestedNode flag', () => {
      const node = {
        id: 'n1',
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        isNestedNode: true,
        config: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNode(node)
      expect(result.isNestedNode).toBe(true)
    })

    it('preserves isConfigured flag or defaults to true', () => {
      const node = {
        id: 'n1',
        type: 'action',
        position: {},
        nodeIdentifier: 'ni1',
        isConfigured: false,
        config: { actions: [], actionType: 'set_field_value' },
      }

      const unconfiguredResult = transformNode(node)
      expect(unconfiguredResult.isConfigured).toBe(false)

      const configuredNode = { ...node, isConfigured: true }
      const configuredResult = transformNode(configuredNode)
      expect(configuredResult.isConfigured).toBe(true)

      const undefinedNode = { ...node }
      delete undefinedNode.isConfigured
      const undefinedResult = transformNode(undefinedNode)
      expect(undefinedResult.isConfigured).toBe(true)
    })

    it('transformNode preserves isDescriptionDirty = false (new node)', () => {
      const node = {
        id: 'n1',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        isDescriptionDirty: false,
        config: { actions: [], actionType: 'set_field_value' },
      }
      expect(transformNode(node).isDescriptionDirty).toBe(false)
    })

    it('transformNode preserves isDescriptionDirty = true (manually edited)', () => {
      const node = {
        id: 'n1',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        isDescriptionDirty: true,
        config: { actions: [], actionType: 'set_field_value' },
      }
      expect(transformNode(node).isDescriptionDirty).toBe(true)
    })

    it('transformNode passes through isDescriptionDirty = undefined for existing nodes', () => {
      const node = {
        id: 'n1',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        config: { actions: [], actionType: 'set_field_value' },
      }
      expect(transformNode(node).isDescriptionDirty).toBeUndefined()
    })

    it('transformNodeForServer includes isDescriptionDirty in payload', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        isDescriptionDirty: false,
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      expect(transformNodeForServer(node).isDescriptionDirty).toBe(false)
    })

    it('transformNodeForServer sends isDescriptionDirty = true when user manually edited', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        isDescriptionDirty: true,
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      expect(transformNodeForServer(node).isDescriptionDirty).toBe(true)
    })

    it('preserves parentNodeId', () => {
      const node = {
        id: 'n1',
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        parentNodeId: 'loop-1',
        config: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNode(node)
      expect(result.parentNodeId).toBe('loop-1')
    })

    it('preserves childModuleName', () => {
      const node = {
        id: 'n1',
        name: 'Action',
        type: 'action',
        title: 'Set Field',
        position: {},
        nodeIdentifier: 'ni1',
        childModuleName: 'problem',
        config: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNode(node)
      expect(result.childModuleName).toBe('problem')
    })
  })

  // ─── Additional coverage: transformNodeForServer edge cases ───────────

  describe('transformNodeForServer edge cases', () => {
    it('preserves isNestedNode defaults', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'A',
        type: 'action',
        title: 'A',
        position: {},
        nodeIdentifier: 'ni1',
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNodeForServer(node)
      expect(result.isNestedNode).toBe(false)
      expect(result.parentNodeId).toBeNull()
    })

    it('preserves executionNodeIdentifier', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'A',
        type: 'action',
        title: 'A',
        position: {},
        nodeIdentifier: 'ni1',
        executionNodeIdentifier: 'exec-ni1',
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNodeForServer(node)
      expect(result.executionNodeIdentifier).toBe('exec-ni1')
    })

    it('preserves output and attributes', () => {
      const node = {
        guid: 'g1',
        id: 'n1',
        name: 'A',
        type: 'action',
        title: 'A',
        position: {},
        nodeIdentifier: 'ni1',
        output: { model: 'request' },
        attributes: { nodeActionCategory: { key: 'request' } },
        configuration: { actions: [], actionType: 'set_field_value' },
      }
      const result = transformNodeForServer(node)
      expect(result.output).toEqual({ model: 'request' })
      expect(result.attributes.nodeActionCategory.key).toBe('request')
    })
  })

  // ─── Additional coverage: transformBranchNodeForServer with expressions

  describe('transformBranchNodeForServer edge cases', () => {
    it('collects expressions from multiple branches', () => {
      const config = {
        branches: [
          {
            branchId: 'b1',
            description: 'B1',
            conditionType: 'expression',
            expression: { expression: '#fn1()', outputType: 'boolean' },
          },
          {
            branchId: 'b2',
            description: 'B2',
            conditionType: 'expression',
            expression: { expression: '#fn2()', outputType: 'boolean' },
          },
        ],
        defaultBranch: 'b1',
      }
      const result = transformBranchNodeForServer(config)
      expect(result.expressions).toBeDefined()
      expect(Object.keys(result.expressions).length).toBeGreaterThanOrEqual(1)
    })

    it('handles empty branches', () => {
      const config = {
        branches: [],
        defaultBranch: null,
      }
      const result = transformBranchNodeForServer(config)
      expect(result.branches).toEqual([])
    })
  })
})
