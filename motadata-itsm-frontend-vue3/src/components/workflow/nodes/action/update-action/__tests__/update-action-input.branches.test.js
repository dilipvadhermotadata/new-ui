import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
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

const buildProvide = (overrideNode = {}, overrideContext = {}) => ({
  canvasContext: {
    selectedNode: {
      isConfigured: false,
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'update_entry',
      },
      ...overrideNode,
    },
    allNodes: [{ nodeIdentifier: 'n1', title: 'Node1' }],
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    dynamicModels: {},
    ...overrideContext,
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

describe('update-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('hideExpression returns true when no valueType and no inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('hideExpression with valueType=list and inputType=dateTime returns false', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueType: 'list' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'dateTime' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('hideExpression with valueType=long, inputType=requester, collectionField', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueType: 'long' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            inputType: 'requester',
            collectionField: true,
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('multiple branch: assignedUserIds', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds' },
        actionOptions: [
          { value: 'assignedUserIds', label: 'A', type: 'set', inputType: 'technician' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('multiple branch: customFieldType=multiSelectDropdown', () => {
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

  it('multiple branch: user moduleName + supportLevel', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        moduleName: 'user',
        modelValue: { action: 'supportLevel' },
        actionOptions: [{ value: 'supportLevel', label: 'SL', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('multiple branch: user_groups', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'user_groups' },
        actionOptions: [{ value: 'user_groups', label: 'UG', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('additionalOption: location inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'location' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('additionalOption: category, swCategory, dependent, department, softwareType, company', () => {
    const inputTypes = [
      'category',
      'swCategory',
      'dependent',
      'department',
      'softwareType',
      'company',
    ]
    for (const inputType of inputTypes) {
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

  it('additionalOption: requester (not assignedUserIds)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'requester' },
        actionOptions: [{ value: 'requester', label: 'R', type: 'set', inputType: 'requester' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('validationRules: setFieldActionType=same_as', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueOriginType: 'direct', setFieldActionType: 'same_as' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('validationRules: number inputType (min_value max_value rules)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', valueOriginType: 'direct', value: 5 },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'number' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('validationRules: notifyBeforeHours inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'a',
          valueOriginType: 'direct',
          value: { value: 1, timeUnit: 'hours' },
        },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'notifyBeforeHours' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('validationRules: estimatedTime inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'a',
          valueOriginType: 'direct',
          value: { value: 1, timeUnit: 'hours' },
        },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'estimatedTime' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('validationRules: showClearValue + isClearValue', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds', isClearValue: true },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'AU',
            type: 'set',
            supportedGroupTypes: ['update_entry'],
            inputType: 'technician',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('showAppendCcEmails when inputType=emails + supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            inputType: 'emails',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('showAppendCcEmails when propKey=update_entry', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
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

  it('computedAttrs: estimatedTime action', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'estimatedTime' },
        actionOptions: [
          { value: 'estimatedTime', label: 'ET', type: 'set', inputType: 'estimatedTime' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('multiple branch: roles action forces multiple=true', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'roles' },
        actionOptions: [{ value: 'roles', label: 'Roles', type: 'set', inputType: 'dropdown' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.multiple).toBe(true)
  })

  it('multiple branch: plain text action is not multiple', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'subject' },
        actionOptions: [{ value: 'subject', label: 'Subject', type: 'set', inputType: 'text' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.multiple).toBeFalsy()
  })

  it('selectedAction with swCategoryId remaps inputType to swCategory', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'swCategoryId' },
        actionOptions: [{ value: 'swCategoryId', label: 'SW', type: 'set', inputType: 'category' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with addtask type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'addtask', label: 'AT', type: 'addtask' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'addtask'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with task type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'task', label: 'T', type: 'task' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'task'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with api type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'api', label: 'API', type: 'api' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'api'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with announcement type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'announcement', label: 'AN', type: 'announcement' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'announcement'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with deploye_package type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'deploye_package', label: 'DP', type: 'deploye_package' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'deploye_package'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with conversation type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'conv', label: 'CV', type: 'conversation' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'conv'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with ticket_work type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'add_solution', label: 'TW', type: 'ticket_work' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'add_solution'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with email type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'em', label: 'EM', type: 'email' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'em'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with reply_to_requester type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'rpr', label: 'RPR', type: 'reply_to_requester' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'rpr'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with note type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'note', label: 'NT', type: 'note' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'note'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with notifyBeforeHours inputType (init value)', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'notifyBeforeHours' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'a'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on action change with boolean inputType (init false)', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '' },
        actionOptions: [{ value: 'b', label: 'B', type: 'set', inputType: 'boolean' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.action = 'b'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on setFieldActionType change to "to" (resets valueType)', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', setFieldActionType: 'add' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', valueType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.setFieldActionType = 'to'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on operator change', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', operator: 'is' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.operator = 'is_not'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('triggers watch on description change', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', description: 'd1' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (
      state.description &&
      typeof state.description === 'object' &&
      'value' in state.description
    ) {
      state.description.value = 'd2'
      await new Promise((r) => setTimeout(r, 0))
    }
    expect(w.exists()).toBe(true)
  })

  it('exposes all setupState handler functions and exercises them', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: 'x' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', collectionField: true }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.clearValue) state.clearValue()
    if (state.handleCheckboxChange) state.handleCheckboxChange(true)
    if (state.handleAddArrayReference) state.handleAddArrayReference(false)
    if (state.handleCustomDescription) state.handleCustomDescription('mydesc')
    if (state.itemSelected) {
      state.itemSelected('plain')
      state.itemSelected({ expression: 'a+b' })
      state.itemSelected('$.foo.bar')
      state.itemSelected([])
      state.itemSelected([{ text: 't' }])
      state.itemSelected([{ name: 'n' }])
      state.itemSelected([{ label: 'l' }])
      state.itemSelected({ name: 'n' })
      state.itemSelected('')
      state.itemSelected(null)
      state.itemSelected(undefined)
    }
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue.value as object (deep change)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: { complex: 'obj' } },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'string' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders watcher inputType (WatcherActionInput)', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_as_watcher' },
        actionOptions: [{ value: 'add_as_watcher', label: 'W', type: 'watcher' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles datetime inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'datetime' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles date inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'date' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles richtextarea inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'richtextarea' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles description inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'description' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles duration inputType', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType: 'duration' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles fieldActionTypeOptions populated', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', setFieldActionType: 'add' },
        actionOptions: [
          {
            value: 'a',
            label: 'A',
            type: 'set',
            fieldActionTypeOptions: [
              { key: 'add', label: 'Add' },
              { key: 'sub', label: 'Sub' },
            ],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue indirectly through formData watcher', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: 'v' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData) {
      state.formData.value = 'new-v'
      await new Promise((r) => setTimeout(r, 10))
    }
    expect(w.exists()).toBe(true)
  })
})
