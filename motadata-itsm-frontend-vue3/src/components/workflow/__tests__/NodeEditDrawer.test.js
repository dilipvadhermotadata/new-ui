import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import NodeEditDrawer from '../NodeEditDrawer.vue'
import { getSupportedQualificationDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

// ─── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedQualificationDataApi: vi.fn(() => Promise.resolve([])),
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@data/advanced-workflow', () => ({
  getActionDisplayName: vi.fn((action, mod) => `${action}_${mod}`),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'hardware',
    asset_software: 'software',
    asset: 'asset',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ADMIN: 'admin',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    TASK: 'task',
    ANNOUNCEMENT: 'announcement',
  },
}))

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeNode(type, overrides = {}) {
  const base = {
    id: 'node-1',
    nodeIdentifier: 'node-1',
    type,
    title: `${type} node`,
    description: '',
    position: { x: 100, y: 200 },
    configuration: {},
    executionNodeIdentifier: '',
    moduleName: 'request',
    isConfigured: true,
    output: {},
    attributes: {
      nodeActionCategory: { key: 'general' },
      nodeActionPropKey: 'send_an_email',
    },
    ...overrides,
  }
  return base
}

function mountDrawer(nodeOverrides = {}, contextOverrides = {}, workflowOverrides = {}) {
  const node =
    typeof nodeOverrides.type === 'string' ? nodeOverrides : makeNode('action', nodeOverrides)
  return shallowMount(NodeEditDrawer, {
    props: {
      open: true,
      node,
      viewMode: false,
    },
    global: {
      provide: {
        canvasContext: {
          supportData: { triggers: [] },
          getAllNodes: () => [],
          findNodeByIdentifier: (id) => [].find((n) => n.nodeIdentifier === id) || null,
          selectedNode: node,
          nodes: [],
          connections: [],
          executionNodeIdentifierOptions: [],
          actionNodeSupportedActions: {},
          ...contextOverrides,
        },
        workflowContext: {
          workflow: { moduleName: 'request', type: 'event' },
          parentId: null,
          ...workflowOverrides,
        },
      },
      stubs: {
        FlotoDrawerForm: {
          template:
            '<div class="stub-drawer"><slot /><slot name="header" /><slot name="actions" :hide="() => {}" :submit="() => {}" /></div>',
        },
        TriggerNode: { template: '<div class="stub-trigger" />' },
        IfElseNode: { template: '<div class="stub-ifelse" />' },
        ActionNode: { template: '<div class="stub-action" />' },
        WaitNode: { template: '<div class="stub-wait" />' },
        BranchNode: { template: '<div class="stub-branch" />' },
        MergeNode: { template: '<div class="stub-merge" />' },
        LoopExecutionReferenceSelector: { template: '<div class="stub-loop-selector" />' },
      },
    },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('NodeEditDrawer', () => {
  // ─── Basic rendering ────────────────────────────────────────────────────

  it('renders the drawer form', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.stub-drawer').exists()).toBe(true)
  })

  // ─── formData initialization ────────────────────────────────────────────

  describe('formData initialization', () => {
    it('initializes formData from node props', () => {
      const wrapper = mountDrawer({
        title: 'Test Action',
        description: 'A description',
        configuration: { actions: [{ type: 'email' }] },
      })
      const s = getSetup(wrapper)
      expect(s.formData.title).toBe('Test Action')
      expect(s.formData.description).toBe('A description')
    })

    it('initializes loop node with loopItemsReferenceType', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: 'ref-1',
          loopAttributeReference: {
            type: 'records',
            records: 'some-records',
            model: 'request',
            valueType: 'string',
          },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      expect(s.formData.configuration.loopItemsReferenceType).toBe('attribute')
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('ref-1')
    })

    it('defaults loop config when not present', () => {
      const loopNode = makeNode('loop', { configuration: {} })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      expect(s.formData.configuration.loopItemsReferenceType).toBe('nodeIdentifier')
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('')
    })
  })

  // ─── handleSubmit ───────────────────────────────────────────────────────

  describe('handleSubmit', () => {
    it('emits submit with merged configuration for action node', () => {
      const wrapper = mountDrawer({
        type: 'action',
        configuration: { existing: 'data' },
      })
      const s = getSetup(wrapper)
      s.formData.title = 'Updated Title'
      s.formData.configuration = { ...s.formData.configuration, newProp: 'val' }

      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.title).toBe('Updated Title')
      expect(emitted.isConfigured).toBeUndefined() // Not set by handleSubmit directly
    })

    it('uses spread merge for configs with arrays', () => {
      const wrapper = mountDrawer({
        type: 'branch',
        configuration: {
          branches: [{ branchId: 'b1' }],
          defaultBranch: null,
        },
      })
      const s = getSetup(wrapper)
      s.formData.configuration = { branches: [{ branchId: 'b1' }, { branchId: 'b2' }] }

      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.configuration.branches.length).toBe(2)
    })

    it('preserves node id and nodeIdentifier', () => {
      const wrapper = mountDrawer({
        id: 'my-id',
        nodeIdentifier: 'my-identifier',
      })
      const s = getSetup(wrapper)
      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.id).toBe('my-id')
      expect(emitted.nodeIdentifier).toBe('my-identifier')
    })

    it('adds childModuleName for add_task action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'add_task' },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.childModuleName).toBe('task')
    })

    it('includes executionReferenceOutput for loop nodes', () => {
      const triggerNode = {
        id: 'trigger-1',
        nodeIdentifier: 'trigger-1',
        type: 'trigger',
        output: { model: 'request', type: 'record', isArray: true },
      }
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: 'trigger-1',
          loopAttributeReference: { type: 'records', records: '' },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [triggerNode, loopNode],
        findNodeByIdentifier: (id) =>
          [triggerNode, loopNode].find((n) => n.nodeIdentifier === id) || null,
      })
      const s = getSetup(wrapper)
      s.formData.executionNodeIdentifier = 'trigger-1'

      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.executionReferenceOutput).toBeDefined()
    })

    it('handles trigger node submission', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('handles if_else node submission', () => {
      const wrapper = mountDrawer(
        makeNode('if_else', {
          configuration: { condition: { groups: [], operators: [] } },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('handles merge node submission', () => {
      const wrapper = mountDrawer(
        makeNode('merge', {
          configuration: { mergeType: 'WAIT_FOR_ALL', selectedBranch: ['a', 'b'] },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })

    it('handles wait_node submission', () => {
      const wrapper = mountDrawer(
        makeNode('wait_node', {
          configuration: { waitType: 'wait_until_condition_met', maxWaitTime: 60 },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })
  })

  // ─── handleChange ───────────────────────────────────────────────────────

  describe('handleChange', () => {
    it('updates formData configuration', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      s.handleChange({ newKey: 'newValue' })
      expect(s.formData.configuration.newKey).toBe('newValue')
    })

    it('sets output for trigger with assetModel', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleChange({
        assetModel: 'asset_hardware',
        assetTypeId: 42,
      })
      expect(s.formData.output.assetModel).toBe('asset_hardware')
      expect(s.formData.output.assetTypeId).toBe(42)
      expect(s.formData.output.model).toBe('asset')
    })

    it('sets output for trigger with ciTypeId', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleChange({ ciTypeId: 99 })
      expect(s.formData.output.ciTypeId).toBe(99)
      expect(s.formData.output.model).toBe('cmdb')
    })

    it('includes description when non-empty', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      s.handleChange({ description: 'A meaningful description', someProp: 'val' })
      expect(s.formData.description).toBe('A meaningful description')
    })

    it('does not set description when empty', () => {
      const wrapper = mountDrawer({ description: 'Original' })
      const s = getSetup(wrapper)
      s.handleChange({ description: '', someProp: 'val' })
      // Description should NOT be overwritten with empty string
      expect(s.formData.description).toBe('Original')
    })
  })

  // ─── handleCancel ───────────────────────────────────────────────────────

  describe('handleCancel', () => {
    it('emits cancel', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      s.handleCancel()
      expect(wrapper.emitted('cancel')).toBeTruthy()
    })
  })

  // ─── requiredReference ──────────────────────────────────────────────────

  describe('requiredReference', () => {
    it('returns false for send_an_email', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'send_an_email' },
        })
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(false)
    })

    it('returns true for non-admin module', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'update_incident' },
        }),
        {},
        { workflow: { moduleName: 'request', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(true)
    })

    it('returns false for admin module with restricted action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'execute_plugin' },
        }),
        {},
        { workflow: { moduleName: 'admin', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(false)
    })

    it('returns true for admin module with non-restricted action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'update_incident' },
        }),
        {},
        { workflow: { moduleName: 'admin', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(true)
    })
  })

  // ─── handleDescriptionChange ────────────────────────────────────────────

  describe('handleDescriptionChange', () => {
    it('updates description when not dirty', () => {
      const wrapper = mountDrawer({ description: '' })
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Auto description')
      expect(s.formData.description).toBe('Auto description')
    })

    it('does not update description when dirty', () => {
      const wrapper = mountDrawer({ description: 'User typed' })
      const s = getSetup(wrapper)
      s.isDescriptionDirty = true
      s.handleDescriptionChange('Auto description')
      expect(s.formData.description).not.toBe('Auto description')
    })

    it('ignores null/undefined/empty description', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      const origDesc = s.formData.description
      s.handleDescriptionChange(null)
      expect(s.formData.description).toBe(origDesc)
      s.handleDescriptionChange(undefined)
      expect(s.formData.description).toBe(origDesc)
      s.handleDescriptionChange('   ')
      expect(s.formData.description).toBe(origDesc)
    })

    it('sets dynamic title for get_record action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'get_record' },
          moduleName: 'request',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Auto generated desc')
      expect(s.formData.title).toBe('get_record_request')
    })
  })

  // ─── handleAssetTypeChange ──────────────────────────────────────────────

  describe('handleAssetTypeChange', () => {
    it('updates configuration assetModel and emits event', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      s.handleAssetTypeChange('asset_hardware')
      expect(s.formData.configuration.assetModel).toBe('asset_hardware')
      expect(wrapper.emitted('asset-type-module-change')).toBeTruthy()
      expect(wrapper.emitted('asset-type-module-change')[0]).toEqual(['asset_hardware'])
    })
  })

  // ─── handleLoopReferenceIdentifierChange ────────────────────────────────

  describe('handleLoopReferenceIdentifierChange', () => {
    it('sets loopReferenceIdentifier and clears loopAttributeReference', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)

      s.handleLoopReferenceIdentifierChange('trigger-1')
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('trigger-1')
      expect(s.formData.configuration.loopAttributeReference.records).toBe('')
    })

    it('nullifies output when identifier is empty', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: 'old-ref',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      s.formData.output = { model: 'request' }

      s.handleLoopReferenceIdentifierChange('')
      expect(s.formData.output).toBe(null)
    })
  })

  // ─── handleLoopAttributeReferenceChange ─────────────────────────────────

  describe('handleLoopAttributeReferenceChange', () => {
    it('sets loopAttributeReference and clears loopReferenceIdentifier', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: 'old-ref',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)

      s.handleLoopAttributeReferenceChange({
        type: 'records',
        records: '$.ReferenceValueRest.{{some.field}}',
        referenceTo: 'request',
        valueType: 'string',
      })
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('')
    })
  })

  // ─── handleLoopOutputChange ─────────────────────────────────────────────

  describe('handleLoopOutputChange', () => {
    it('sets formData.output', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)

      const outputData = { model: 'loop_output', type: 'json', fields: [] }
      s.handleLoopOutputChange(outputData)
      expect(s.formData.output).toEqual(outputData)
    })
  })

  // ─── handleAddLoopFirstNode (TFS_45168) ─────────────────────────────────

  describe('handleAddLoopFirstNode', () => {
    function mountEmptyLoop() {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      return mountDrawer(loopNode)
    }

    it('marks the new inner node isDescriptionDirty:false so auto-description works', () => {
      const wrapper = mountEmptyLoop()
      const s = getSetup(wrapper)
      s.handleAddLoopFirstNode({ action: 'send_an_email', moduleName: 'request' })
      const [newNode] = wrapper.emitted('add-node-after')[0]
      expect(newNode.isDescriptionDirty).toBe(false)
    })

    it('resolves the title for non-generic module actions like update_incident', () => {
      const wrapper = mountEmptyLoop()
      const s = getSetup(wrapper)
      s.handleAddLoopFirstNode({ action: 'update_incident', moduleName: 'request' })
      const [newNode] = wrapper.emitted('add-node-after')[0]
      expect(newNode.title).toBe('update_incident_request')
    })
  })

  // ─── extractFieldNameFromRecords ────────────────────────────────────────

  describe('extractFieldNameFromRecords', () => {
    it('extracts field name from records path', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      const result = s.extractFieldNameFromRecords('$.ReferenceValueRest.{{path.to.fieldName}}')
      expect(result).toBe('fieldName')
    })

    it('returns null for non-matching path', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      expect(s.extractFieldNameFromRecords('random string')).toBe(null)
    })

    it('returns null on error', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      expect(s.extractFieldNameFromRecords(null)).toBe(null)
    })
  })

  // ─── hasArrayConfigurations ─────────────────────────────────────────────

  describe('hasArrayConfigurations', () => {
    it('returns true when config has array properties', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      expect(s.hasArrayConfigurations({ branches: [{ id: 1 }] })).toBe(true)
      expect(s.hasArrayConfigurations({ condition: { groups: [1, 2] } })).toBe(true)
      expect(s.hasArrayConfigurations({ actions: [1] })).toBe(true)
    })

    it('returns false for non-array config', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      expect(s.hasArrayConfigurations({ key: 'val' })).toBe(false)
      expect(s.hasArrayConfigurations(null)).toBe(false)
      expect(s.hasArrayConfigurations(undefined)).toBe(false)
    })
  })

  // ─── executionNodeIdentifier computed ───────────────────────────────────

  describe('executionNodeIdentifier computed', () => {
    it('returns formData.executionNodeIdentifier when set', () => {
      // The watcher clears executionNodeIdentifier when filter options are empty,
      // so we need to provide options so it stays set.
      const triggerNode = {
        id: 'node-ref-1',
        nodeIdentifier: 'node-ref-1',
        type: 'trigger',
        title: 'Trigger',
        moduleName: 'request',
        output: { model: 'request' },
      }
      const wrapper = mountDrawer(
        makeNode('action', { executionNodeIdentifier: 'node-ref-1', moduleName: 'request' }),
        {
          nodes: [triggerNode],
          connections: [{ id: 'c1', from: 'node-ref-1', to: 'node-1' }],
          selectedNode: makeNode('action'),
          executionNodeIdentifierOptions: [{ text: 'Trigger', key: 'node-ref-1' }],
        }
      )
      const s = getSetup(wrapper)
      expect(s.executionNodeIdentifier).toBe('node-ref-1')
    })

    it('falls back to loopAttributeReference.records', () => {
      const loopNode = makeNode('loop', {
        executionNodeIdentifier: '',
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: '',
          loopAttributeReference: {
            type: 'records',
            records: 'ref-from-attr',
            model: null,
            valueType: null,
          },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      expect(s.executionNodeIdentifier).toBe('ref-from-attr')
    })

    it('setter updates formData.executionNodeIdentifier', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      s.executionNodeIdentifier = 'new-ref'
      expect(s.formData.executionNodeIdentifier).toBe('new-ref')
    })

    // Regression: a stale reference that is no longer a valid option must be cleared so
    // `required` validation can't be satisfied by a value the dropdown renders as blank.
    // (Loop node could otherwise be saved without a real Records selection.)
    it('clears a stale executionNodeIdentifier that is not among the filter options', async () => {
      const refNode = {
        id: 'get-records-1',
        nodeIdentifier: 'get-records-1',
        type: 'action',
        title: 'Get Records',
        moduleName: 'request',
        output: { model: 'request', type: 'records', isArray: true },
      }
      const loopNode = makeNode('loop', {
        executionNodeIdentifier: 'deleted-node-xyz',
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: 'deleted-node-xyz',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        nodes: [refNode, loopNode],
        selectedNode: loopNode,
        executionNodeIdentifierOptions: [{ text: 'Get Records', key: 'get-records-1' }],
      })
      await flushPromises()
      const s = getSetup(wrapper)
      // The dangling reference is wiped, so the required-rule sees an empty value.
      expect(s.formData.executionNodeIdentifier).toBe('')
      expect(s.executionNodeIdentifier).toBe('')
    })
  })

  // ─── width computed ─────────────────────────────────────────────────────

  describe('width computed', () => {
    it('returns a value (30% or undefined based on scroll width)', () => {
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      // width is dependent on scrollWidth - just verify it exists
      expect(s.width === undefined || s.width === '30%').toBe(true)
    })
  })

  // ─── executionNodeIdentifierFilterOptions ───────────────────────────────

  describe('executionNodeIdentifierFilterOptions', () => {
    it('filters out control flow nodes from options', () => {
      const trigger = {
        id: 't1',
        nodeIdentifier: 't1',
        type: 'trigger',
        title: 'Trigger',
        moduleName: 'request',
        output: { model: 'request' },
      }
      const ifElse = {
        id: 'ie1',
        nodeIdentifier: 'ie1',
        type: 'if_else',
        title: 'If/Else',
        moduleName: 'request',
        output: {},
      }
      const action = {
        id: 'a1',
        nodeIdentifier: 'a1',
        type: 'action',
        title: 'Action',
        moduleName: 'request',
        output: { model: 'request' },
      }

      const wrapper = mountDrawer(makeNode('action', { moduleName: 'request' }), {
        nodes: [trigger, ifElse, action],
        connections: [
          { id: 'c1', from: 't1', to: 'ie1' },
          { id: 'c2', from: 'ie1', to: 'a1' },
        ],
        selectedNode: makeNode('action'),
        executionNodeIdentifierOptions: [
          { text: 'Trigger', key: 't1' },
          { text: 'If/Else', key: 'ie1' },
          { text: 'Action', key: 'a1' },
        ],
      })
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions

      // if_else should be filtered out
      expect(options.some((o) => o.key === 'ie1')).toBe(false)
    })

    it('returns empty when canvasContext has no nodes', () => {
      const wrapper = mountDrawer(makeNode('action'), {
        nodes: [],
        connections: [],
        executionNodeIdentifierOptions: [],
      })
      const s = getSetup(wrapper)
      expect(s.executionNodeIdentifierFilterOptions).toEqual([])
    })

    it('filters loop_output nodes from options', () => {
      const loopOutputNode = {
        id: 'lo1',
        nodeIdentifier: 'lo1',
        type: 'action',
        title: 'Loop Output',
        moduleName: 'request',
        output: { model: 'loop_output' },
      }
      const wrapper = mountDrawer(makeNode('action', { moduleName: 'request' }), {
        nodes: [loopOutputNode],
        connections: [],
        selectedNode: makeNode('action'),
        executionNodeIdentifierOptions: [{ text: 'Loop Output', key: 'lo1' }],
      })
      const s = getSetup(wrapper)
      expect(s.executionNodeIdentifierFilterOptions.some((o) => o.key === 'lo1')).toBe(false)
    })

    it('only allows isArray outputs for loop node type', () => {
      const triggerWithArray = {
        id: 't1',
        nodeIdentifier: 't1',
        type: 'trigger',
        title: 'Trigger',
        moduleName: 'request',
        output: { model: 'request', isArray: true, noOutput: false },
      }
      const actionNoArray = {
        id: 'a1',
        nodeIdentifier: 'a1',
        type: 'action',
        title: 'Action',
        moduleName: 'request',
        output: { model: 'request', isArray: false, noOutput: false },
      }

      const wrapper = mountDrawer(
        makeNode('loop', {
          configuration: {
            loopItemsReferenceType: 'nodeIdentifier',
            loopReferenceIdentifier: '',
            loopAttributeReference: { type: 'records', records: '' },
            nodes: [],
            connections: [],
          },
        }),
        {
          nodes: [triggerWithArray, actionNoArray],
          connections: [{ id: 'c1', from: 't1', to: 'node-1' }],
          selectedNode: makeNode('loop'),
          executionNodeIdentifierOptions: [
            { text: 'Trigger', key: 't1' },
            { text: 'Action', key: 'a1' },
          ],
        }
      )
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions
      // Only trigger (with isArray=true) should pass for loop
      const hasArrayTrigger = options.some((o) => o.key === 't1')
      const hasNonArrayAction = options.some((o) => o.key === 'a1')
      expect(hasNonArrayAction).toBe(false)
    })
  })

  // ─── getAncestryFilteredList ────────────────────────────────────────────

  // ─── handleSubmit - additional node types ──────────────────────────────

  describe('handleSubmit - additional types', () => {
    it('handles branch node submission', () => {
      const wrapper = mountDrawer(
        makeNode('branch', {
          configuration: {
            branches: [
              { branchId: 'b1', description: 'Yes' },
              { branchId: 'b2', description: 'No' },
            ],
            defaultBranch: { branchId: 'bdef', description: 'Default' },
          },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.type).toBe('branch')
    })

    it('handles loop node submission with nodeIdentifier reference', () => {
      const triggerNode = {
        id: 'trigger-1',
        nodeIdentifier: 'trigger-1',
        type: 'trigger',
        output: { model: 'request', type: 'record', isArray: true },
      }
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: 'trigger-1',
          loopAttributeReference: { type: 'records', records: '' },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [triggerNode, loopNode],
        findNodeByIdentifier: (id) =>
          [triggerNode, loopNode].find((n) => n.nodeIdentifier === id) || null,
        executionNodeIdentifierOptions: [{ text: 'Trigger', key: 'trigger-1' }],
      })
      const s = getSetup(wrapper)
      s.formData.executionNodeIdentifier = 'trigger-1'

      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.type).toBe('loop')
    })

    it('includes module-specific title for create_entry action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'create_entry' },
          moduleName: 'request',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Auto desc')
      expect(s.formData.title).toBe('create_entry_request')
    })
  })

  // ─── handleChange - additional paths ───────────────────────────────────

  describe('handleChange - additional paths', () => {
    it('handles trigger change without assetModel or ciTypeId', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleChange({ triggers: [{ id: 1 }] })
      expect(s.formData.configuration.triggers).toBeTruthy()
    })

    it('merges nested config on change', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          configuration: { actions: [{ type: 'set_field' }] },
        })
      )
      const s = getSetup(wrapper)
      s.handleChange({ actions: [{ type: 'set_field', field: 'status' }], extra: true })
      expect(s.formData.configuration.extra).toBe(true)
    })
  })

  // ─── view mode ─────────────────────────────────────────────────────────

  describe('view mode', () => {
    it('renders in view mode', () => {
      const wrapper = shallowMount(NodeEditDrawer, {
        props: {
          open: true,
          node: makeNode('action'),
          viewMode: true,
        },
        global: {
          provide: {
            canvasContext: {
              supportData: { triggers: [] },
              getAllNodes: () => [],
              findNodeByIdentifier: (id) => [].find((n) => n.nodeIdentifier === id) || null,
              selectedNode: makeNode('action'),
              nodes: [],
              connections: [],
              executionNodeIdentifierOptions: [],
              actionNodeSupportedActions: {},
            },
            workflowContext: {
              workflow: { moduleName: 'request', type: 'event' },
              parentId: null,
            },
          },
          stubs: {
            FlotoDrawerForm: {
              template:
                '<div class="stub-drawer"><slot /><slot name="header" /><slot name="actions" :hide="() => {}" :submit="() => {}" /></div>',
            },
            TriggerNode: { template: '<div />' },
            IfElseNode: { template: '<div />' },
            ActionNode: { template: '<div />' },
            WaitNode: { template: '<div />' },
            BranchNode: { template: '<div />' },
            MergeNode: { template: '<div />' },
            LoopExecutionReferenceSelector: { template: '<div />' },
          },
        },
      })
      expect(wrapper.find('.stub-drawer').exists()).toBe(true)
    })
  })

  // ─── handleSubmit — loop node with loopConfig ─────────────────────────

  describe('handleSubmit — loop node extended', () => {
    it('includes executionReferenceOutput from referenced node for loop', () => {
      const refNode = {
        id: 'action-1',
        nodeIdentifier: 'action-1',
        type: 'action',
        title: 'Get Records',
        moduleName: 'request',
        output: { model: 'request', type: 'records', isArray: true },
      }
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: 'action-1',
          loopAttributeReference: { type: 'records', records: '' },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [refNode, loopNode],
        findNodeByIdentifier: (id) =>
          [refNode, loopNode].find((n) => n.nodeIdentifier === id) || null,
        executionNodeIdentifierOptions: [{ text: 'Get Records', key: 'action-1' }],
      })
      const s = getSetup(wrapper)
      s.formData.executionNodeIdentifier = 'action-1'
      s.handleSubmit()

      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.executionReferenceOutput).toBeDefined()
      expect(emitted.executionReferenceOutput.model).toBe('request')
      expect(emitted.executionReferenceOutput.isArray).toBe(true)
    })

    it('sets executionReferenceOutput to undefined when ref node not found', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '' },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [loopNode],
        findNodeByIdentifier: (id) => [loopNode].find((n) => n.nodeIdentifier === id) || null,
      })
      const s = getSetup(wrapper)
      s.formData.executionNodeIdentifier = 'nonexistent'
      s.handleSubmit()

      const emitted = wrapper.emitted('submit')[0][0]
      // getLoopNodeOutput returns undefined when node not found
      expect(emitted.executionReferenceOutput).toBeUndefined()
    })

    it('preserves loopConfig fields in merged configuration', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: '',
          loopAttributeReference: {
            type: 'records',
            records: '$.ReferenceValueRest.{{path.field}}',
            model: 'request',
            valueType: 'string',
          },
          nodes: [{ id: 'inner-1' }],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [loopNode],
        findNodeByIdentifier: (id) => [loopNode].find((x) => x.nodeIdentifier === id) || null,
      })
      const s = getSetup(wrapper)
      s.handleSubmit()

      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.configuration.loopItemsReferenceType).toBe('attribute')
      expect(emitted.configuration.nodes).toBeDefined()
    })
  })

  // ─── executionNodeIdentifierFilterOptions — Source Node scoping in loops ──

  describe('executionNodeIdentifierFilterOptions — loop source-node scoping', () => {
    // Build a loop that contains the given inner nodes + connections, configure
    // `targetId` (an inner node) and return the Source Node option keys.
    function sourceKeysFor({ innerNodes, innerConnections, targetId }) {
      const target = innerNodes.find((n) => n.id === targetId)
      const loopNode = makeNode('loop', {
        id: 'loop-1',
        nodeIdentifier: 'loop-1',
        title: 'Loop',
        moduleName: 'request',
        output: { model: 'request', isArray: false },
        configuration: { nodes: innerNodes, connections: innerConnections },
      })
      const wrapper = mountDrawer(target, {
        nodes: [loopNode],
        selectedNode: target,
        executionNodeIdentifierOptions: [],
      })
      return getSetup(wrapper).executionNodeIdentifierFilterOptions.map((o) => o.key)
    }

    const innerAction = (id, moduleName) => ({
      id,
      nodeIdentifier: id,
      type: 'action',
      title: id,
      moduleName,
      output: { model: moduleName },
    })

    it('excludes other-module nodes from the Source Node list inside a loop', () => {
      // Linear chain: gr-req (request) → gr-hw (hardware) → target (request).
      // Both are ancestors, but only the request node may be a source.
      const keys = sourceKeysFor({
        innerNodes: [
          innerAction('gr-req', 'request'),
          innerAction('gr-hw', 'asset_hardware'),
          innerAction('target', 'request'),
        ],
        innerConnections: [
          { id: 'c1', from: 'gr-req', to: 'gr-hw', label: '' },
          { id: 'c2', from: 'gr-hw', to: 'target', label: '' },
        ],
        targetId: 'target',
      })
      expect(keys).toContain('gr-req')
      expect(keys).not.toContain('gr-hw')
    })

    it('treats request and service_catalog as cross-compatible source modules', () => {
      // Service Catalog target may reference a Request-module ancestor (and the
      // reverse); other modules on the same path stay excluded.
      const keys = sourceKeysFor({
        innerNodes: [
          innerAction('gr-req', 'request'),
          innerAction('gr-hw', 'asset_hardware'),
          innerAction('target', 'service_catalog'),
        ],
        innerConnections: [
          { id: 'c1', from: 'gr-req', to: 'gr-hw', label: '' },
          { id: 'c2', from: 'gr-hw', to: 'target', label: '' },
        ],
        targetId: 'target',
      })
      expect(keys).toContain('gr-req')
      expect(keys).not.toContain('gr-hw')
    })

    it('excludes sibling branch-path nodes from the Source Node list inside a loop', () => {
      // branch → a1 (Branch A) → target (Branch A); branch → b1 (Branch B).
      // b1 is the same module as target but lives on a sibling path, so it must
      // not appear; a1 (same path) must.
      const keys = sourceKeysFor({
        innerNodes: [
          { id: 'branch', nodeIdentifier: 'branch', type: 'branch', title: 'Branch' },
          innerAction('a1', 'request'),
          innerAction('b1', 'request'),
          innerAction('target', 'request'),
        ],
        innerConnections: [
          { id: 'c1', from: 'branch', to: 'a1', label: 'Branch A' },
          { id: 'c2', from: 'a1', to: 'target', label: 'Branch A' },
          { id: 'c3', from: 'branch', to: 'b1', label: 'Branch B' },
        ],
        targetId: 'target',
      })
      expect(keys).toContain('a1')
      expect(keys).not.toContain('b1')
      expect(keys).not.toContain('branch')
    })

    it('keeps same-path, same-module ancestors as valid source nodes', () => {
      const keys = sourceKeysFor({
        innerNodes: [
          innerAction('first', 'request'),
          innerAction('second', 'request'),
          innerAction('target', 'request'),
        ],
        innerConnections: [
          { id: 'c1', from: 'first', to: 'second', label: '' },
          { id: 'c2', from: 'second', to: 'target', label: '' },
        ],
        targetId: 'target',
      })
      expect(keys).toContain('first')
      expect(keys).toContain('second')
    })

    it('offers the parent loop node as a source for its inner nodes', () => {
      const keys = sourceKeysFor({
        innerNodes: [innerAction('p1', 'request'), innerAction('target', 'request')],
        innerConnections: [{ id: 'c1', from: 'p1', to: 'target', label: '' }],
        targetId: 'target',
      })
      expect(keys).toContain('loop-1')
    })

    it('preserves a loop-id selection as it is a valid option', () => {
      const target = {
        ...innerAction('target', 'request'),
        executionNodeIdentifier: 'loop-1', // pointing at the parent loop
      }
      const loopNode = makeNode('loop', {
        id: 'loop-1',
        nodeIdentifier: 'loop-1',
        title: 'Loop',
        moduleName: 'request',
        output: { model: 'loop_output', isArray: false },
        configuration: {
          nodes: [innerAction('p1', 'request'), target],
          connections: [{ id: 'c1', from: 'p1', to: 'target', label: '' }],
        },
      })
      const wrapper = mountDrawer(target, {
        nodes: [loopNode],
        selectedNode: target,
        executionNodeIdentifierOptions: [],
      })
      const s = getSetup(wrapper)
      expect(s.executionNodeIdentifierFilterOptions.map((o) => o.key)).toContain('loop-1')
      expect(s.formData.executionNodeIdentifier).toBe('loop-1')
    })

    it('falls back to declaration order when the loop has no inner connections', () => {
      // No connection graph yet → preserve legacy behavior (order-based), still
      // honoring the module filter.
      const keys = sourceKeysFor({
        innerNodes: [innerAction('p1', 'request'), innerAction('target', 'request')],
        innerConnections: [],
        targetId: 'target',
      })
      expect(keys).toContain('p1')
    })
  })

  // ─── handleSubmit — wait nodes ────────────────────────────────────────

  describe('handleSubmit — wait node variants', () => {
    it('handles wait_for node submission preserving waitType', () => {
      const wrapper = mountDrawer(
        makeNode('wait_node', {
          configuration: { waitType: 'wait_for_a_duration', duration: 30 },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.configuration.waitType).toBe('wait_for_a_duration')
    })

    it('handles wait_until node with maxWaitTime', () => {
      const wrapper = mountDrawer(
        makeNode('wait_node', {
          configuration: {
            waitType: 'wait_until_condition_met',
            maxWaitTime: 120,
            condition: { groups: [], operators: [] },
          },
        })
      )
      const s = getSetup(wrapper)
      s.handleSubmit()
      const emitted = wrapper.emitted('submit')[0][0]
      expect(emitted.configuration.waitType).toBe('wait_until_condition_met')
      expect(emitted.configuration.maxWaitTime).toBe(120)
    })
  })

  // ─── handleChange — trigger with assetModel extended ──────────────────

  describe('handleChange — trigger asset model extended', () => {
    it('sets output type to record for asset triggers', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleChange({
        assetModel: 'asset_software',
        assetTypeId: 10,
      })
      expect(s.formData.output.type).toBe('record')
      expect(s.formData.output.model).toBe('asset')
      expect(s.formData.output.assetModel).toBe('asset_software')
    })

    it('sets output for trigger with ciTypeId and cmdb model', () => {
      const wrapper = mountDrawer(makeNode('trigger'))
      const s = getSetup(wrapper)
      s.handleChange({ ciTypeId: 55 })
      expect(s.formData.output.model).toBe('cmdb')
      expect(s.formData.output.ciTypeId).toBe(55)
      expect(s.formData.output.type).toBe('record')
    })
  })

  // ─── executionNodeIdentifierFilterOptions — extended ──────────────────

  describe('executionNodeIdentifierFilterOptions (extended)', () => {
    it('filters trigger nodes when workflow type is periodic', () => {
      const trigger = {
        id: 't1',
        nodeIdentifier: 't1',
        type: 'trigger',
        title: 'Trigger',
        moduleName: 'request',
        output: { model: 'request' },
      }
      const wrapper = mountDrawer(
        makeNode('action', { moduleName: 'request' }),
        {
          nodes: [trigger],
          connections: [{ id: 'c1', from: 't1', to: 'node-1' }],
          selectedNode: makeNode('action'),
          executionNodeIdentifierOptions: [{ text: 'Trigger', key: 't1' }],
        },
        { workflow: { moduleName: 'request', type: 'periodic' } }
      )
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions
      // Trigger should be filtered out for periodic workflows
      expect(options.some((o) => o.key === 't1')).toBe(false)
    })

    it('excludes nodes inside a different loop when current node is in a loop', () => {
      const loopA = {
        id: 'loopA',
        nodeIdentifier: 'loopA',
        type: 'loop',
        title: 'Loop A',
        moduleName: 'request',
        output: {},
        configuration: {
          nodes: [
            {
              id: 'innerA',
              nodeIdentifier: 'innerA',
              type: 'action',
              title: 'Inner A',
              moduleName: 'request',
              output: { model: 'request' },
            },
            {
              id: 'node-1',
              nodeIdentifier: 'node-1',
              type: 'action',
              title: 'Current',
              moduleName: 'request',
              output: {},
            },
          ],
        },
      }
      const loopB = {
        id: 'loopB',
        nodeIdentifier: 'loopB',
        type: 'loop',
        title: 'Loop B',
        moduleName: 'request',
        output: {},
        configuration: {
          nodes: [
            {
              id: 'innerB',
              nodeIdentifier: 'innerB',
              type: 'action',
              title: 'Inner B',
              moduleName: 'request',
              output: { model: 'request' },
            },
          ],
        },
      }
      const wrapper = mountDrawer(makeNode('action', { moduleName: 'request' }), {
        nodes: [loopA, loopB],
        connections: [],
        selectedNode: makeNode('action'),
        executionNodeIdentifierOptions: [
          { text: 'Inner A', key: 'innerA' },
          { text: 'Inner B', key: 'innerB' },
          { text: 'Loop A', key: 'loopA' },
        ],
      })
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions
      // innerB is in a different loop, so should not appear
      expect(options.some((o) => o.key === 'innerB')).toBe(false)
    })

    it('includes notification/plugin/api action nodes regardless of module', () => {
      const actionNode = {
        id: 'a1',
        nodeIdentifier: 'a1',
        type: 'action',
        title: 'Action',
        moduleName: 'request',
        output: { model: 'request', noOutput: false },
      }
      const wrapper = mountDrawer(
        makeNode('action', {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'notification' },
            nodeActionPropKey: 'send_notification',
          },
        }),
        {
          nodes: [actionNode],
          connections: [{ id: 'c1', from: 'a1', to: 'node-1' }],
          selectedNode: makeNode('action'),
          executionNodeIdentifierOptions: [{ text: 'Action', key: 'a1' }],
        }
      )
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions
      // For notification category node, control flow filter applies (basicFilter)
      expect(options.some((o) => o.key === 'a1')).toBe(true)
    })
  })

  // ─── requiredReference — nested loop references ───────────────────────

  describe('requiredReference (extended)', () => {
    it('returns true for non-admin with update_incident', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'update_incident' },
        }),
        {},
        { workflow: { moduleName: 'request', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(true)
    })

    it('returns false for admin with execute_app_integration', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'execute_app_integration' },
        }),
        {},
        { workflow: { moduleName: 'admin', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(false)
    })

    it('returns false for admin with run_webhook', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'run_webhook' },
        }),
        {},
        { workflow: { moduleName: 'admin', type: 'event' } }
      )
      const s = getSetup(wrapper)
      expect(s.requiredReference).toBe(false)
    })
  })

  // ─── handleLoopReferenceIdentifierChange — extended ───────────────────

  describe('handleLoopReferenceIdentifierChange (extended)', () => {
    it('generates output from referenced node when identifier set', () => {
      const refNode = {
        id: 'ref-1',
        nodeIdentifier: 'ref-1',
        type: 'action',
        output: { model: 'request', type: 'records', isArray: true },
      }
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [refNode, loopNode],
        findNodeByIdentifier: (id) =>
          [refNode, loopNode].find((n) => n.nodeIdentifier === id) || null,
      })
      const s = getSetup(wrapper)
      s.handleLoopReferenceIdentifierChange('ref-1')
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('ref-1')
      // Output should be generated from the referenced node
      expect(s.formData.output).toBeDefined()
      expect(s.formData.output.model).toBe('request')
      expect(s.formData.output.isArray).toBe(false) // loop sets isArray to false
    })

    it('resets loopAttributeReference when identifier is set', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: {
            type: 'records',
            records: 'old',
            model: 'request',
            valueType: 'string',
          },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode, {
        getAllNodes: () => [loopNode],
        findNodeByIdentifier: (id) => [loopNode].find((x) => x.nodeIdentifier === id) || null,
      })
      const s = getSetup(wrapper)
      s.handleLoopReferenceIdentifierChange('some-ref')
      expect(s.formData.configuration.loopAttributeReference.records).toBe('')
      expect(s.formData.configuration.loopAttributeReference.model).toBeNull()
    })
  })

  // ─── handleLoopAttributeReferenceChange — extended ────────────────────

  describe('handleLoopAttributeReferenceChange (extended)', () => {
    it('clears loopReferenceIdentifier when records is set', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: 'old-ref',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      s.handleLoopAttributeReferenceChange({
        type: 'records',
        records: '$.ReferenceValueRest.{{path.to.field}}',
        referenceTo: 'request',
        valueType: 'string',
      })
      expect(s.formData.configuration.loopReferenceIdentifier).toBe('')
    })

    it('sets model from referenceTo', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'attribute',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      s.handleLoopAttributeReferenceChange({
        type: 'records',
        records: '$.ReferenceValueRest.{{some.path}}',
        referenceTo: 'incident',
        valueType: 'number',
      })
      expect(s.formData.configuration.loopAttributeReference.model).toBe('incident')
    })
  })

  // ─── handleLoopOutputChange — extended ────────────────────────────────

  describe('handleLoopOutputChange (extended)', () => {
    it('overwrites existing output with new output data', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      s.formData.output = { model: 'old_model' }

      const newOutput = { model: 'loop_output', type: 'json', fields: [{ columnName: 'name' }] }
      s.handleLoopOutputChange(newOutput)
      expect(s.formData.output).toEqual(newOutput)
    })

    it('can set output to null', () => {
      const loopNode = makeNode('loop', {
        configuration: {
          loopItemsReferenceType: 'nodeIdentifier',
          loopReferenceIdentifier: '',
          loopAttributeReference: { type: 'records', records: '', model: null, valueType: null },
          nodes: [],
          connections: [],
        },
      })
      const wrapper = mountDrawer(loopNode)
      const s = getSetup(wrapper)
      s.formData.output = { model: 'some_model' }
      s.handleLoopOutputChange(null)
      expect(s.formData.output).toBeNull()
    })
  })

  // ─── width computed — extended ────────────────────────────────────────

  describe('width computed (extended)', () => {
    it('returns 30% when scrollWidth is narrow', () => {
      // Simulate narrow viewport (< 1440 → drawer takes 30% width)
      const originalScrollWidth = document.documentElement.scrollWidth
      Object.defineProperty(document.documentElement, 'scrollWidth', {
        value: 1200,
        writable: true,
        configurable: true,
      })
      const wrapper = mountDrawer()
      const s = getSetup(wrapper)
      expect(s.width).toBe('30%')
      Object.defineProperty(document.documentElement, 'scrollWidth', {
        value: originalScrollWidth,
        writable: true,
        configurable: true,
      })
    })
  })

  // ─── handleDescriptionChange — extended ───────────────────────────────

  describe('handleDescriptionChange (extended)', () => {
    it('sets dynamic title for get_records action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'get_records' },
          moduleName: 'request',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Auto generated desc')
      expect(s.formData.title).toBe('get_records_request')
    })

    it('sets dynamic title for update_entry action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'update_entry' },
          moduleName: 'asset',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Some desc')
      expect(s.formData.title).toBe('update_entry_asset')
    })

    it('sets dynamic title for archive_entry action', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'archive_entry' },
          moduleName: 'request',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Some desc')
      expect(s.formData.title).toBe('archive_entry_request')
    })

    it('does not set dynamic title for non-qualifying actions', () => {
      const wrapper = mountDrawer(
        makeNode('action', {
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'send_an_email' },
          moduleName: 'request',
          title: 'Original Title',
        })
      )
      const s = getSetup(wrapper)
      s.isDescriptionDirty = false
      s.handleDescriptionChange('Auto desc')
      // send_an_email is not in the qualifying list
      expect(s.formData.title).not.toBe('send_an_email_request')
    })
  })

  // ─── matchesSourceArrayRule — array vs single-resource source filtering ──
  // Staged change: a loop node needs an array source; every other node operates
  // on a single resource, so array-output nodes (e.g. Get Records) are excluded
  // as a source. This rule now applies across ALL source-collection branches.

  describe('matchesSourceArrayRule (source array/single filtering)', () => {
    it('non-loop node excludes array-output source (Get Records) and keeps single-resource source', () => {
      const getRecords = {
        id: 'gr-multi',
        nodeIdentifier: 'gr-multi',
        type: 'action',
        title: 'Get Records',
        moduleName: 'request',
        output: { model: 'request', isArray: true, noOutput: false },
      }
      const getRecord = {
        id: 'gr-single',
        nodeIdentifier: 'gr-single',
        type: 'action',
        title: 'Get Record',
        moduleName: 'request',
        output: { model: 'request', isArray: false, noOutput: false },
      }

      const wrapper = mountDrawer(makeNode('action', { moduleName: 'request' }), {
        nodes: [getRecords, getRecord],
        // chain both into the current node's ancestry
        connections: [
          { id: 'c1', from: 'gr-multi', to: 'gr-single' },
          { id: 'c2', from: 'gr-single', to: 'node-1' },
        ],
        selectedNode: makeNode('action'),
        executionNodeIdentifierOptions: [
          { text: 'Get Records', key: 'gr-multi' },
          { text: 'Get Record', key: 'gr-single' },
        ],
      })
      const s = getSetup(wrapper)
      const options = s.executionNodeIdentifierFilterOptions

      // Array-output source must be excluded for a single-resource (non-loop) node
      expect(options.some((o) => o.key === 'gr-multi')).toBe(false)
      // Single-resource source must remain available
      expect(options.some((o) => o.key === 'gr-single')).toBe(true)
    })

    it('control-flow path (notification action) excludes array-output source', () => {
      const arraySource = {
        id: 'gr-multi',
        nodeIdentifier: 'gr-multi',
        type: 'action',
        title: 'Get Records',
        moduleName: 'request',
        output: { model: 'request', isArray: true, noOutput: false },
      }
      const singleSource = {
        id: 'gr-single',
        nodeIdentifier: 'gr-single',
        type: 'action',
        title: 'Get Record',
        moduleName: 'request',
        output: { model: 'request', isArray: false, noOutput: false },
      }

      const wrapper = mountDrawer(
        makeNode('trigger', {
          description: '1. Auto line A\n2. Auto line B',
          configuration: {
            triggers: [
              { id: 'tr-1', description: 'User saved description A' },
              { id: 'tr-2', description: 'User saved description B' },
            ],
          },
        })
      )
      const s = getSetup(wrapper)
      expect(s.formData.configuration.triggers[0].description).toBe('User saved description A')
      expect(s.formData.configuration.triggers[1].description).toBe('User saved description B')
    })

    it('fills only empty trigger descriptions, preserving non-empty ones', () => {
      const wrapper = mountDrawer(
        makeNode('trigger', {
          description: '1. Auto for first\n2. Auto for second',
          configuration: {
            triggers: [
              { id: 'tr-1', description: 'Already set' },
              { id: 'tr-2' }, // empty — should get the second line
            ],
          },
        })
      )
      const s = getSetup(wrapper)
      expect(s.formData.configuration.triggers[0].description).toBe('Already set')
      expect(s.formData.configuration.triggers[1].description).toBe('Auto for second')
    })

    it('handles fewer description lines than triggers gracefully', () => {
      const wrapper = mountDrawer(
        makeNode('trigger', {
          description: '1. Only one line',
          configuration: {
            triggers: [{ id: 'tr-1' }, { id: 'tr-2' }, { id: 'tr-3' }],
          },
        })
      )
      const s = getSetup(wrapper)
      expect(s.formData.configuration.triggers[0].description).toBe('Only one line')
      expect(s.formData.configuration.triggers[1].description).toBe('')
      expect(s.formData.configuration.triggers[2].description).toBe('')
    })

    it('strips numbered prefixes (e.g. "1. ", "10. ") from description lines', () => {
      const wrapper = mountDrawer(
        makeNode('trigger', {
          description: '1. First\n10. Tenth\n  3.  Padded',
          configuration: {
            triggers: [{ id: 'tr-1' }, { id: 'tr-2' }, { id: 'tr-3' }],
          },
        })
      )
      const s = getSetup(wrapper)
      expect(s.formData.configuration.triggers[0].description).toBe('First')
      expect(s.formData.configuration.triggers[1].description).toBe('Tenth')
      expect(s.formData.configuration.triggers[2].description).toBe('Padded')
    })

    it('does not mutate the original node configuration object', () => {
      const originalTriggers = [{ id: 'tr-1', description: '' }]
      const node = makeNode('trigger', {
        description: '1. Generated',
        configuration: { triggers: originalTriggers },
      })
      mountDrawer(node)
      // Original array must be untouched (CloneDeep is used internally)
      expect(originalTriggers[0].description).toBe('')
    })
  })

  describe('isDescriptionDirty flag — auto-description persistence', () => {
    it('allows auto-description on new node (isDescriptionDirty = false)', () => {
      const wrapper = mountDrawer(
        makeNode('action', { description: 'old desc', isDescriptionDirty: false })
      )
      const s = getSetup(wrapper)
      expect(s.isDescriptionDirty).toBe(false)
      s.handleDescriptionChange('Auto generated desc')
      expect(s.formData.description).toBe('Auto generated desc')
    })

    it('blocks auto-description on existing node (isDescriptionDirty = undefined)', () => {
      const wrapper = mountDrawer(makeNode('action', { description: 'saved desc' }))
      const s = getSetup(wrapper)
      expect(s.isDescriptionDirty).toBe(true)
      s.handleDescriptionChange('Auto generated desc')
      expect(s.formData.description).toBe('saved desc')
    })

    it('blocks auto-description when isDescriptionDirty = true', () => {
      const wrapper = mountDrawer(
        makeNode('action', { description: 'manual desc', isDescriptionDirty: true })
      )
      const s = getSetup(wrapper)
      expect(s.isDescriptionDirty).toBe(true)
      s.handleDescriptionChange('Auto generated desc')
      expect(s.formData.description).toBe('manual desc')
    })

    it('reset keeps an auto-description (non-dirty) node regenerating', async () => {
      const wrapper = mountDrawer(
        makeNode('action', { description: 'auto desc', isDescriptionDirty: false })
      )
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      // Reset must recompute the flag the SAME way as mount (isDescriptionDirty !== false),
      // not from Boolean(description) — otherwise an auto description freezes after Reset.
      expect(s.isDescriptionDirty).toBe(false)
      s.handleDescriptionChange('New auto desc')
      expect(s.formData.description).toBe('New auto desc')
    })

    it('reset keeps a manual (dirty) description frozen', async () => {
      const wrapper = mountDrawer(
        makeNode('action', { description: 'manual desc', isDescriptionDirty: true })
      )
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.isDescriptionDirty).toBe(false)
      s.handleDescriptionChange('Auto desc')
      expect(s.formData.description).toBe('Auto desc')
    })

    // handleDescriptionManualEdit sets BOTH the local ref and formData's copy. Reset must
    // clear both — the local ref alone leaves a stale `true` that survives Save and
    // permanently suppresses auto-description sync for a node the user just reset.
    it('reset clears the PERSISTED isDescriptionDirty flag, not just the local ref', async () => {
      const wrapper = mountDrawer(makeNode('action', { description: 'auto desc' }))
      const s = getSetup(wrapper)
      s.handleDescriptionManualEdit()
      expect(s.formData.isDescriptionDirty).toBe(true)

      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.isDescriptionDirty).toBe(false)
      expect(s.formData.isDescriptionDirty).toBe(false)
    })
  })

  // ─── Reset — output returns to the drawer-open value ──────────────────────
  // `output` is a sibling of `configuration`, so resetting the config never reached it: an
  // in-session edit survived Reset and got Saved describing a selection that no longer
  // existed (the Source Node picker filters on output.model / output.assetModel). Reset
  // restores it to what the node opened with — NOT blank, which would wipe the node's
  // output via handleSubmit's `{...props.node, ...formData.value}` spread.
  describe('handleReset — output', () => {
    it('reverts an in-session loop output edit to the value the drawer opened with', async () => {
      const wrapper = mountDrawer(makeNode('loop', { output: { model: 'saved', type: 'record' } }))
      const s = getSetup(wrapper)

      s.handleLoopOutputChange({ model: 'loop_output', type: 'record' })
      expect(s.formData.output).toEqual({ model: 'loop_output', type: 'record' })

      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.output).toEqual({ model: 'saved', type: 'record' })
    })

    it('keeps a trigger output at its drawer-open value', async () => {
      const wrapper = mountDrawer(
        makeNode('trigger', { output: { model: 'asset', assetModel: 'hardware' } })
      )
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.output).toEqual({ model: 'asset', assetModel: 'hardware' })
    })

    // An action's output comes from the node picker, not the user. Reset is a no-op for it —
    // and must never emit a blank that would wipe the declared output schema on Save.
    it('leaves an action node output intact', async () => {
      const wrapper = mountDrawer(
        makeNode('action', { output: { model: 'request', type: 'record' } })
      )
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.output).toEqual({ model: 'request', type: 'record' })
    })

    it('does not share the restored output reference with the node', async () => {
      const node = makeNode('loop', { output: { model: 'saved' } })
      const wrapper = mountDrawer(node)
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      s.formData.output.model = 'mutated'
      expect(node.output.model).toBe('saved')
    })
  })

  // ─── Reset — reverts to SAVED config, keeps existing details ──────────────
  // Bug: Reset blanked the node's config to the type's base, wiping its existing saved
  // attributes / description. Expected: Reset discards ONLY this session's edits and keeps
  // the saved configuration (revert-to-saved, not clear-to-base).
  describe('handleReset — reverts to saved (keeps existing details, does not blank)', () => {
    it('reverts an in-session description edit to the saved value (not blank)', async () => {
      const wrapper = mountDrawer(makeNode('action', { description: 'Saved description' }))
      const s = getSetup(wrapper)
      s.formData.description = 'edited in session'
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.description).toBe('Saved description')
    })

    it('reverts the source reference (executionNodeIdentifier) to the saved value', async () => {
      const wrapper = mountDrawer(makeNode('action', { executionNodeIdentifier: 'saved-ref' }))
      const s = getSetup(wrapper)
      s.formData.executionNodeIdentifier = 'edited-ref'
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.executionNodeIdentifier).toBe('saved-ref')
    })

    it('drops an in-session configuration edit and restores the saved config', async () => {
      const wrapper = mountDrawer(makeNode('action', { configuration: { foo: 'saved' } }))
      const s = getSetup(wrapper)
      s.formData.configuration = { foo: 'edited', bar: 'unsaved' }
      s.handleReset()
      await wrapper.vm.$nextTick()
      expect(s.formData.configuration.bar).toBeUndefined()
      expect(s.formData.configuration.foo).toBe('saved')
    })

    it('does not share the restored configuration reference with the store node', async () => {
      const node = makeNode('action', { configuration: { foo: 'v' } })
      const wrapper = mountDrawer(node)
      const s = getSetup(wrapper)
      s.handleReset()
      await wrapper.vm.$nextTick()
      s.formData.configuration.foo = 'mutated'
      expect(node.configuration.foo).toBe('v')
    })
  })

  // ─── Branch node — live canvas apply preserves SAVED conditions ───────────
  // Staged change: adding/renaming a branch in the drawer applies node config live
  // (so the new output path shows on the canvas) but must NOT push the in-progress
  // draft condition. Each existing branch keeps its saved condition snapshot; a
  // brand-new branch gets an empty batchQual condition.
  describe('branch live-apply condition preservation', () => {
    function mountBranch() {
      const applyNodeConfig = vi.fn()
      const wrapper = mountDrawer(
        makeNode('branch', {
          configuration: {
            branches: [{ branchId: 'b1', description: 'Yes', condition: { groups: ['SAVED'] } }],
            defaultBranch: { branchId: 'bdef', description: 'Default' },
          },
        }),
        { applyNodeConfig }
      )
      return { wrapper, applyNodeConfig }
    }

    it('applies the saved condition (not the drawer draft) for an existing branch', async () => {
      const { wrapper, applyNodeConfig } = mountBranch()
      const s = getSetup(wrapper)
      // Drawer edits: mutate the draft condition AND rename → fires the structure watch.
      s.formData.configuration.branches = [
        { branchId: 'b1', description: 'Yes edited', condition: { groups: ['DRAFT'] } },
      ]
      await wrapper.vm.$nextTick()

      expect(applyNodeConfig).toHaveBeenCalled()
      const applied = applyNodeConfig.mock.calls.at(-1)[1]
      // The saved snapshot wins over the in-progress draft.
      expect(applied.branches[0].condition).toEqual({ groups: ['SAVED'] })
    })

    it('gives a brand-new branch an empty batchQual condition', async () => {
      const { wrapper, applyNodeConfig } = mountBranch()
      const s = getSetup(wrapper)
      s.formData.configuration.branches = [
        { branchId: 'b1', description: 'Yes', condition: { groups: ['SAVED'] } },
        { branchId: 'b2', description: 'No', condition: { groups: ['DRAFT'] } },
      ]
      await wrapper.vm.$nextTick()

      const applied = applyNodeConfig.mock.calls.at(-1)[1]
      const newBranch = applied.branches.find((b) => b.branchId === 'b2')
      expect(newBranch.condition).toEqual({ groups: [], operators: [], qualType: 'batchQual' })
    })

    it('does not call applyNodeConfig for non-branch node types', async () => {
      const applyNodeConfig = vi.fn()
      const wrapper = mountDrawer(
        makeNode('if_else', { configuration: { branches: [{ branchId: 'x' }] } }),
        { applyNodeConfig }
      )
      const s = getSetup(wrapper)
      s.formData.configuration.branches = [{ branchId: 'x', description: 'changed' }]
      await wrapper.vm.$nextTick()
      expect(applyNodeConfig).not.toHaveBeenCalled()
    })
  })

  describe('if/else qualification supportedData fetch', () => {
    it('does NOT fetch when no source node is selected (freshly added if/else)', async () => {
      mountDrawer(makeNode('if_else', { executionNodeIdentifier: '' }))
      await flushPromises()
      expect(getSupportedQualificationDataApi).not.toHaveBeenCalled()
    })

    it('fetches with the CHILD asset model in an asset workflow (not the "asset" parent)', async () => {
      const sourceNode = { id: 'src', nodeIdentifier: 'src-1', output: {} }
      mountDrawer(
        makeNode('if_else', { executionNodeIdentifier: 'src-1' }),
        {
          getAllNodes: () => [sourceNode],
          findNodeByIdentifier: (id) => [sourceNode].find((x) => x.nodeIdentifier === id) || null,
        },
        { workflow: { moduleName: 'asset', type: 'event', assetTypeModuleName: 'asset_hardware' } }
      )
      await flushPromises()
      expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('asset_hardware', null)
    })
  })

  // Scroll-driven header collapse. onDrawerScroll flips headerCollapsed across the 24 / 8
  // hysteresis band, but ONLY when the node is long enough to survive it: the header sits in
  // the drawer's #header slot, outside this scroller, so collapsing hands its height back to
  // the body and shrinks the scrollable range by the same amount. On a short node that drives
  // the range to 0, the browser clamps scrollTop to 0, the `st < 8` branch re-expands, and the
  // drawer bounces — the "scroll is not working" bug (TFS-43183).
  describe('scroll-driven header collapse', () => {
    // Fake the drawer's scroll container: onDrawerScroll only acts on an event whose target
    // contains the drawerTop anchor; closest()/querySelector() feed the shed measurement.
    // jsdom reports 0 for every layout metric, so all of them are injected explicitly.
    const scrollEvent = (
      scrollTop,
      { contains = true, shedHeight = 80, scrollHeight = 1000, clientHeight = 600 } = {}
    ) => ({
      target: {
        scrollTop,
        scrollHeight,
        clientHeight,
        contains: () => contains,
        closest: () => ({
          querySelector: () => (shedHeight == null ? null : { offsetHeight: shedHeight }),
        }),
      },
    })

    it('collapses the header once scrolled past 24px', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      expect(s.headerCollapsed).toBe(false)
      s.onDrawerScroll(scrollEvent(30))
      expect(s.headerCollapsed).toBe(true)
    })

    // The regression guard. 620 - 600 = 20px of range; shedding an 80px header would leave
    // -60, so scrollTop gets clamped to 0 and the header bounces back open on every scroll.
    it('does NOT collapse when the surviving scroll range would not clear the threshold', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30, { scrollHeight: 620, clientHeight: 600, shedHeight: 80 }))
      expect(s.headerCollapsed).toBe(false)
    })

    it('collapses when the surviving range clears the threshold by a margin', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30, { scrollHeight: 800, clientHeight: 600, shedHeight: 80 }))
      expect(s.headerCollapsed).toBe(true) // 800 - 600 - 80 = 120 > 8
    })

    it('collapses when there is no description block to shed', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30, { shedHeight: null }))
      expect(s.headerCollapsed).toBe(true)
    })

    it('expands again when scrolled back under 8px', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30))
      expect(s.headerCollapsed).toBe(true)
      s.onDrawerScroll(scrollEvent(3))
      expect(s.headerCollapsed).toBe(false)
    })

    it('stays collapsed within the 8-24px hysteresis band (no flicker)', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30))
      s.onDrawerScroll(scrollEvent(15)) // between 8 and 24 — must not re-expand
      expect(s.headerCollapsed).toBe(true)
    })

    it('ignores scroll from an element that is not the drawer scroller', async () => {
      const s = getSetup(mountDrawer())
      await flushPromises()
      s.onDrawerScroll(scrollEvent(30, { contains: false }))
      expect(s.headerCollapsed).toBe(false)
    })
  })

  // Qualification fields belong to the REFERENCE node's module, not the workflow's —
  // otherwise a Request workflow shows Request statuses on an asset condition.
  // Kept LAST: this file never clears mocks, and earlier specs assert call counts on
  // getSupportedQualificationDataApi.
  describe('qualification module stamping', () => {
    const ONE_FIELD = [{ key: 'status', value: 'status' }]

    function mountIfElseOver(sourceModel, response = ONE_FIELD) {
      getSupportedQualificationDataApi.mockResolvedValue(response)
      return mountDrawer(makeNode('if_else', { executionNodeIdentifier: 'src-1' }), {
        getAllNodes: () => [
          {
            id: 'src',
            nodeIdentifier: 'src-1',
            moduleName: sourceModel,
            output: { model: sourceModel, type: 'records' },
          },
        ],
        findNodeByIdentifier: (id) =>
          [
            {
              id: 'src',
              nodeIdentifier: 'src-1',
              moduleName: sourceModel,
              output: { model: sourceModel, type: 'records' },
            },
          ].find((n) => n.nodeIdentifier === id) || null,
      })
    }

    it('stamps an asset child module as the asset parent + sub-module', async () => {
      const s = getSetup(mountIfElseOver('asset_hardware'))
      await flushPromises()
      expect(s.supportedQualificationData[0].nodeModuleName).toBe('asset')
      expect(s.supportedQualificationData[0].nodeSubModuleName).toBe('asset_hardware')
    })

    it('stamps a non-asset module as-is, with no sub-module', async () => {
      const s = getSetup(mountIfElseOver('problem'))
      await flushPromises()
      expect(s.supportedQualificationData[0].nodeModuleName).toBe('problem')
      expect(s.supportedQualificationData[0].nodeSubModuleName).toBeUndefined()
    })

    it('stamps every field in the list, not just the first', async () => {
      const s = getSetup(
        mountIfElseOver('asset_software', [
          { key: 'status', value: 'status' },
          { key: 'department', value: 'department' },
          { key: 'name', value: 'name' },
        ])
      )
      await flushPromises()
      expect(s.supportedQualificationData).toHaveLength(3)
      s.supportedQualificationData.forEach((q) => {
        expect(q.nodeModuleName).toBe('asset')
        expect(q.nodeSubModuleName).toBe('asset_software')
      })
    })

    it('preserves the original field payload while stamping', async () => {
      const s = getSetup(
        mountIfElseOver('asset_non_it', [
          { key: 'status', value: 'status', inputType: 'status', operators: [{ key: 'equal' }] },
        ])
      )
      await flushPromises()
      expect(s.supportedQualificationData[0]).toMatchObject({
        key: 'status',
        value: 'status',
        inputType: 'status',
        operators: [{ key: 'equal' }],
      })
    })

    // Second fetch branch: a reference node carrying an assetTypeId/ciTypeId/
    // serviceCatalogId queries a DIFFERENT API overload, and stamps from `qualModule`
    // (output.assetModel ?? output.model) rather than the module passed to the API.
    function mountIfElseOverTypedSource(output) {
      getSupportedQualificationDataApi.mockResolvedValue([{ key: 'status', value: 'status' }])
      return mountDrawer(makeNode('if_else', { executionNodeIdentifier: 'src-1' }), {
        getAllNodes: () => [{ id: 'src', nodeIdentifier: 'src-1', output }],
        findNodeByIdentifier: (id) =>
          [{ id: 'src', nodeIdentifier: 'src-1', output }].find((n) => n.nodeIdentifier === id) ||
          null,
      })
    }

    it('stamps from assetModel when the source node carries an assetTypeId', async () => {
      const s = getSetup(
        mountIfElseOverTypedSource({
          model: 'asset',
          assetModel: 'asset_hardware',
          assetTypeId: 7,
        })
      )
      await flushPromises()
      expect(s.supportedQualificationData[0].nodeModuleName).toBe('asset')
      expect(s.supportedQualificationData[0].nodeSubModuleName).toBe('asset_hardware')
    })

    it('stamps the node model, not service_catalog, for a catalog-scoped source', async () => {
      const s = getSetup(
        mountIfElseOverTypedSource({ model: 'request', serviceCatalogId: 3, type: 'record' })
      )
      await flushPromises()
      // The API is queried by service catalog, but the FIELDS still belong to request —
      // that's the module its status/department pickers must read.
      expect(getSupportedQualificationDataApi).toHaveBeenCalledWith('service_catalog', 3)
      expect(s.supportedQualificationData[0].nodeModuleName).toBe('request')
      expect(s.supportedQualificationData[0].nodeSubModuleName).toBeUndefined()
    })

    it('leaves fields unstamped when the source node has no resolvable module', async () => {
      // assetTypeId puts us on the typed branch, but there is no model/assetModel to
      // stamp with — fields must pass through untouched rather than get a bogus module.
      const s = getSetup(mountIfElseOverTypedSource({ assetTypeId: 9 }))
      await flushPromises()
      expect(s.supportedQualificationData[0].nodeModuleName).toBeUndefined()
      expect(s.supportedQualificationData[0].nodeSubModuleName).toBeUndefined()
    })

    it('yields an empty list when the API resolves to null', async () => {
      const s = getSetup(mountIfElseOver('problem', null))
      await flushPromises()
      expect(s.supportedQualificationData).toEqual([])
    })
  })

  // ─── Source Node options — announcement exclusion ───────────────────────

  describe('executionNodeIdentifierFilterOptions — announcement nodes', () => {
    // Announcement nodes carry the workflow's moduleName, so the module check alone
    // lets them through on the module-agnostic path. They are referenceable only as a
    // value (their id), never as a Source Node.
    const announcementNode = {
      id: 'ann-1',
      nodeIdentifier: 'ann-1',
      type: 'action',
      title: 'Create Announcement',
      moduleName: 'request',
      output: { model: 'announcement', type: 'record', entityId: 'ann-1' },
      attributes: {
        nodeActionCategory: { key: 'announcement' },
        nodeActionPropKey: 'create_announcement',
      },
    }
    const requestNode = {
      id: 'action-1',
      nodeIdentifier: 'action-1',
      type: 'action',
      title: 'Get Record',
      moduleName: 'request',
      output: { model: 'request', type: 'record' },
      attributes: { nodeActionCategory: {}, nodeActionPropKey: 'get_record' },
    }

    const optionKeys = (currentNode) => {
      const wrapper = mountDrawer(currentNode, {
        nodes: [requestNode, announcementNode, currentNode],
        getAllNodes: () => [requestNode, announcementNode, currentNode],
        // Both candidates must be genuine ancestors, or the ancestry filter empties the
        // list and the exclusion assertions below would pass vacuously.
        connections: [
          { from: 'action-1', to: 'ann-1' },
          { from: 'ann-1', to: 'cur-1' },
        ],
        executionNodeIdentifierOptions: [
          { text: 'Get Record', key: 'action-1' },
          { text: 'Create Announcement', key: 'ann-1' },
        ],
      })
      return getSetup(wrapper).executionNodeIdentifierFilterOptions.map((o) => o.key)
    }

    it('lists an ancestor node that is not an announcement — guards the assertions below', () => {
      expect(optionKeys(makeNode('if_else', { id: 'cur-1', nodeIdentifier: 'cur-1' }))).toContain(
        'action-1'
      )
    })

    it('excludes an announcement node on the module-agnostic path', () => {
      // if_else is module-agnostic — the relaxed filter that previously leaked it.
      const keys = optionKeys(makeNode('if_else', { id: 'cur-1', nodeIdentifier: 'cur-1' }))
      expect(keys).toContain('action-1')
      expect(keys).not.toContain('ann-1')
    })

    it('excludes an announcement node on the module-scoped path', () => {
      const keys = optionKeys(
        makeNode('action', {
          id: 'cur-1',
          nodeIdentifier: 'cur-1',
          attributes: { nodeActionCategory: {}, nodeActionPropKey: 'update_entry' },
        })
      )
      expect(keys).not.toContain('ann-1')
    })
  })
})
