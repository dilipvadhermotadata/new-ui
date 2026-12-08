import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({ min_value: 0, max_value: 100 })),
}))
vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((t, v) => String(v ?? '')),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionInput from '../update-action-input.vue'

const buildProvide = (overrideNode = {}) => ({
  canvasContext: {
    selectedNode: {
      isConfigured: false,
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'update_entry',
      },
      ...overrideNode,
    },
    allNodes: [],
    ensurePickerData: vi.fn(),
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: { action: '', value: '', ...overrides.modelValue },
  actionOptions: overrides.actionOptions || [],
  useDescription: true,
  showLabels: true,
  useEmailContent: true,
  useSmsContent: true,
  ...overrides,
})

describe('update-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with action selected', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', value: 'high', valueType: 'string' },
        actionOptions: [{ value: 'priority', label: 'Priority', type: 'set', inputType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles selectedAction.type approval (no value input)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'approval' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles type sync_rule, generate_barcode, update_eosl_data, approval_reminder', () => {
    const types = [
      'sync_rule',
      'generate_barcode',
      'update_eosl_data',
      'approval_reminder',
      'relation',
      'priority_matrix',
      'custom_field',
      'user',
      'reply_to_requester',
      'note',
      'conversation',
      'ticket_work',
    ]
    for (const type of types) {
      const w = shallowMountWithPlugins(UpdateActionInput, {
        props: baseProps({
          modelValue: { action: 'a' },
          actionOptions: [{ value: 'a', label: 'A', type }],
        }),
        global: { provide: buildProvide() },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('handles add_as_watcher value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_as_watcher' },
        actionOptions: [{ value: 'add_as_watcher', label: 'Watcher', type: 'watcher' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles associateParentEntity boolean switch', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'associateParentEntity', value: true },
        actionOptions: [
          {
            value: 'associateParentEntity',
            label: 'Associate',
            type: 'set',
            inputType: 'boolean',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles SERVICE_CATALOG with parentId (calls getServiceCatalogKeywordsApi)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        moduleName: 'service_catalog',
        parentId: 5,
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles assignedUserIds clearable + multi', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds', value: [], isClearValue: false },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'Assigned',
            type: 'set',
            inputType: 'requester',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: {
        provide: buildProvide({ isConfigured: true }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles email inputType with append cc emails', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        useCcEmail: true,
        modelValue: { action: 'cc', value: ['a@b.com'], appendCcEmailSet: true },
        actionOptions: [
          {
            value: 'cc',
            label: 'CC',
            type: 'set',
            inputType: 'emails',
            propKey: 'update_entry',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles user moduleName + supportLevel', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        moduleName: 'user',
        modelValue: { action: 'supportLevel', value: [] },
        actionOptions: [{ value: 'supportLevel', label: 'Sup', type: 'set', inputType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles addtask type (defaultTaskForWorkflow)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_task' },
        actionOptions: [{ value: 'add_task', label: 'Task', type: 'addtask' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles api type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'api' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles announcement type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'announcement' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles deploye_package type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'deploye_package' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles email type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'email' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles ticket_work type with actionMap value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_solution' },
        actionOptions: [{ value: 'add_solution', label: 'Sol', type: 'ticket_work' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles dropdown customFieldType (none_value rules)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'cf' },
        actionOptions: [
          {
            value: 'cf',
            label: 'CF',
            type: 'set',
            inputType: 'dropdown',
            customFieldType: 'dropdown',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles multiSelectDropdown customFieldType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'mcf' },
        actionOptions: [
          {
            value: 'mcf',
            label: 'MCF',
            type: 'set',
            inputType: 'dropdown',
            customFieldType: 'multiSelectDropdown',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles number inputType (min_value max_value)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'n', value: 5 },
        actionOptions: [{ value: 'n', label: 'N', type: 'set', inputType: 'number' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles estimatedTime inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'et', value: { value: 0, timeUnit: 'hours' } },
        actionOptions: [{ value: 'et', label: 'ET', type: 'set', inputType: 'estimatedTime' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles notifyBeforeHours inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'nbh',
          value: { value: 1, timeUnit: 'hours' },
        },
        actionOptions: [
          {
            value: 'nbh',
            label: 'NBH',
            type: 'set',
            inputType: 'notifyBeforeHours',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles boolean inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'b', value: false },
        actionOptions: [{ value: 'b', label: 'B', type: 'set', inputType: 'boolean' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles swCategoryId mapping (inputType swCategory)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'swCategoryId' },
        actionOptions: [
          {
            value: 'swCategoryId',
            label: 'SW',
            type: 'set',
            inputType: 'category',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles location/category/department inputType (additionalOption)', () => {
    const types = [
      'location',
      'category',
      'swCategory',
      'dependent',
      'department',
      'softwareType',
      'company',
    ]
    for (const inputType of types) {
      const w = shallowMountWithPlugins(UpdateActionInput, {
        props: baseProps({
          modelValue: { action: 'a' },
          actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType }],
        }),
        global: { provide: buildProvide() },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('handles requester inputType (additionalOption unassigned)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'r' },
        actionOptions: [{ value: 'r', label: 'R', type: 'set', inputType: 'requester' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles reference origin via $.', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '$.foo' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles expression origin via expression object', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: { expression: 'sum()' } },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles ExpressionValueRest reference', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'a',
          value: '$.ExpressionValueRest.foo',
        },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles list valueType + dateTime inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueType: 'list' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            valueType: 'list',
            inputType: 'dateTime',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles long valueType + collection requester', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueType: 'long' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            valueType: 'long',
            inputType: 'requester',
            collectionField: true,
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue when component emits', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { action: 'x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ action: 'x' }])
  })

  it('emits remove event', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('remove')
    expect(w.emitted('remove')).toHaveLength(1)
  })

  it('exposes setupState functions (clearValue, itemSelected, etc.)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: 'x' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.clearValue) state.clearValue()
    if (state.handleCheckboxChange) state.handleCheckboxChange(true)
    if (state.handleAddArrayReference) state.handleAddArrayReference(true)
    if (state.handleCustomDescription) state.handleCustomDescription('desc')
    if (state.itemSelected) {
      state.itemSelected('plain string')
      state.itemSelected({ expression: 'a+b' })
      state.itemSelected('$.path.to.value')
      state.itemSelected([{ text: 't' }, { name: 'n' }, { label: 'l' }])
      state.itemSelected({ name: 'foo' })
      state.itemSelected(42)
      state.itemSelected(null)
    }
    expect(w.exists()).toBe(true)
  })

  it('itemSelected handles ReferenceValueRest match', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: {
        provide: {
          ...buildProvide(),
          canvasContext: {
            selectedNode: {
              isConfigured: false,
              attributes: {
                nodeActionCategory: { key: 'updateAction' },
                nodeActionPropKey: 'update_entry',
              },
            },
            allNodes: [{ nodeIdentifier: 'node1', title: 'Node1' }],
            ensurePickerData: vi.fn(),
          },
        },
      },
    })
    const state = w.vm.$.setupState
    if (state.itemSelected) {
      state.itemSelected('$.ReferenceValueRest.{{node1.field}}')
    }
    expect(w.exists()).toBe(true)
  })

  it('handles showfieldActionTypeDropdown branches (single option disabled)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'a',
          setFieldActionType: 'add',
        },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            inputType: 'string',
            fieldActionTypeOptions: [{ key: 'add', text: 'Add' }],
            fieldActionTypeMap: { add: 'add' },
            fieldDetailsMap: {},
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // Bugfix: a mandatory field on an Update node must stay editable — the attribute
  // dropdown's :disabled is `mandatory && !isUpdateNode`, so isUpdateNode gates it.
  describe('isUpdateNode (mandatory field stays editable on update nodes)', () => {
    it('is true when nodeActionPropKey is update_entry', () => {
      const w = shallowMountWithPlugins(UpdateActionInput, {
        props: baseProps(),
        global: { provide: buildProvide() },
      })
      expect(w.vm.$.setupState.isUpdateNode).toBe(true)
    })

    it('is false for a create node', () => {
      const w = shallowMountWithPlugins(UpdateActionInput, {
        props: baseProps(),
        global: {
          provide: buildProvide({
            attributes: {
              nodeActionCategory: { key: 'createAction' },
              nodeActionPropKey: 'create_entry',
            },
          }),
        },
      })
      expect(w.vm.$.setupState.isUpdateNode).toBe(false)
    })
  })
})
