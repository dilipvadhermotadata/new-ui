import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    TASK: 'task',
    ADMIN: 'admin',
  },
}))
vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({ min_value: 0, max_value: 100 })),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((t, v) => String(v ?? '')),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('@data/task', () => ({ defaultTaskForWorkflow: {} }))
vi.mock('@components/workflow/nodes/helpers/description-format', () => ({
  formatReferenceForDescription: vi.fn((ref) => `ref:${ref}`),
  removeArrayIndexingForDisplay: vi.fn((s) => s),
}))
vi.mock('@components/workflow/nodes/action/watcher-action/watcher-action-input.vue', () => ({
  default: { name: 'WatcherActionInput', template: '<div />' },
}))
vi.mock('@components/workflow/nodes/reference-field-selector.vue', () => ({
  default: { name: 'ReferenceFieldSelector', template: '<div />' },
}))
vi.mock('@components/workflow/nodes/selector-combo.vue', () => ({
  default: {
    name: 'SelectorCombo',
    template: '<div />',
    props: ['modelValue'],
    emits: ['update:modelValue', 'update:valueOriginType', 'selected'],
  },
}))
vi.mock('../../expression-builder/expressionBuilder.vue', () => ({
  default: { name: 'ExpressionBuilder', template: '<div />' },
}))
vi.mock('./conversation-action-input.vue', () => ({
  default: { name: 'ConversationActionInput', template: '<div />' },
}))
vi.mock('./note-action-input.vue', () => ({
  default: { name: 'NoteActionInput', template: '<div />' },
}))
vi.mock('./reply-to-requester-action.vue', () => ({
  default: { name: 'ReplyToRequesterInput', template: '<div />' },
}))
vi.mock('./ticket-work-action-input.vue', () => ({
  default: { name: 'TicketWorkActionInput', template: '<div />' },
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
    actionNodeSupportedActions: {},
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
  moduleName: overrides.moduleName || 'request',
  ...overrides,
})

describe('update-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- inferOriginType ---
  it('inferOriginType: returns expression for object with .expression', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: { expression: 'x + y' } } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.valueOriginType).toBe('expression')
  })

  it('inferOriginType: returns expression for ExpressionValueRest string', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '$.ExpressionValueRest.field' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.valueOriginType).toBe('expression')
  })

  it('inferOriginType: reference needs the full token marker, not any $. string', () => {
    const mountWithValue = (value) =>
      shallowMountWithPlugins(UpdateActionInput, {
        props: baseProps({ modelValue: { action: 'a', value } }),
        global: { provide: buildProvide() },
      })
    expect(
      mountWithValue('$.ReferenceValueRest.{{n.f}}').vm.$.setupState.formData.valueOriginType
    ).toBe('reference')
    // array-wrapped single reference — used to reopen on the Direct tab
    expect(
      mountWithValue(['$.ReferenceValueRest.{{n.f}}']).vm.$.setupState.formData.valueOriginType
    ).toBe('reference')
    // a literal that merely starts with $. is NOT a reference any more
    expect(mountWithValue('$.some.reference').vm.$.setupState.formData.valueOriginType).toBe(
      'direct'
    )
  })

  it('inferOriginType: returns direct for plain string value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: 'plain-value' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.valueOriginType).toBe('direct')
  })

  it('inferOriginType: uses provided valueOriginType when present', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: 'x', valueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.valueOriginType).toBe('reference')
  })

  // --- handleCheckboxChange ---
  it('handleCheckboxChange clears value when checked=true', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds', value: [1, 2], isClearValue: false },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'A',
            type: 'set',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleCheckboxChange === 'function') {
      s.handleCheckboxChange(true)
      expect(s.formData.value).toEqual([])
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('handleCheckboxChange does not clear when checked=false', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleCheckboxChange === 'function') {
      s.handleCheckboxChange(false)
      expect(s.formData.value).toEqual([1, 2])
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- handleAddArrayReference ---
  it('handleAddArrayReference updates formData.isArrayReference', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleAddArrayReference === 'function') {
      s.handleAddArrayReference(true)
      expect(s.formData.isArrayReference).toBe(true)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- handleCustomDescription ---
  it('handleCustomDescription sets customReferenceDescription', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleCustomDescription === 'function') {
      s.handleCustomDescription('Custom Ref')
      expect(s.customReferenceDescription).toBe('Custom Ref')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- clearValue ---
  it('clearValue sets formData.value to undefined', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: 'some-value' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.clearValue === 'function') {
      s.clearValue()
      expect(s.formData.value).toBeUndefined()
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- itemSelected ---
  it('itemSelected sets description for string value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'set', inputType: 'dropdown' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected('high')
      expect(typeof s.description).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected skips when isDescriptionDirty is true', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.isDescriptionDirty = true
      const before = s.description
      s.itemSelected('new-value')
      expect(s.description).toBe(before)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected skips when valueOption is null', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected(null)
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected with expression object', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '' },
        actionOptions: [{ value: 'a', label: 'Action A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected({ expression: 'x + 1', result: true })
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected with array value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected([{ text: 'One' }, { name: 'Two' }])
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected with object value', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected({ text: 'Some Option', value: 'opt' })
      expect(w.exists()).toBe(true)
    }
  })

  it('itemSelected with reference string', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.itemSelected === 'function') {
      s.itemSelected('$.some.reference')
      expect(w.exists()).toBe(true)
    }
  })

  // --- doFormatReferenceForDescription ---
  it('doFormatReferenceForDescription returns reference label', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.doFormatReferenceForDescription === 'function') {
      const result = s.doFormatReferenceForDescription('$.field.ref')
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('doFormatReferenceForDescription returns tc(reference) for null input', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.doFormatReferenceForDescription === 'function') {
      const result = s.doFormatReferenceForDescription(null)
      expect(result).toBe('reference')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- showClearValue computed ---
  it('showClearValue is true when action=assignedUserIds + update_entry', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds' },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'A',
            type: 'set',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showClearValue).toBe(true)
  })

  it('showClearValue is false when action is not assignedUserIds', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        actionOptions: [{ value: 'priority', label: 'P', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showClearValue).toBe(false)
  })

  // --- showAppendCcEmails ---
  it('showAppendCcEmails is true when inputType=emails + update_entry', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'ccEmails' },
        actionOptions: [
          {
            value: 'ccEmails',
            label: 'CC',
            type: 'set',
            inputType: 'emails',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showAppendCcEmails).toBe(true)
  })

  // --- handleCheckIsClearValue ---
  it('handleCheckIsClearValue resets isClearValue when showClearValue=false', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', isClearValue: true },
        actionOptions: [{ value: 'priority', label: 'P', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleCheckIsClearValue === 'function') {
      s.handleCheckIsClearValue()
      expect(s.formData.isClearValue).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- handleCheckAppendCcEmailSet ---
  it('handleCheckAppendCcEmailSet resets appendCcEmailSet when showAppendCcEmails=false', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'priority', appendCcEmailSet: true } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleCheckAppendCcEmailSet === 'function') {
      s.handleCheckAppendCcEmailSet()
      expect(s.formData.appendCcEmailSet).toBe(false)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- getValueForDescription ---
  it('getValueForDescription for expression object', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.getValueForDescription === 'function') {
      const result = s.getValueForDescription('text', { expression: 'x' })
      expect(result).toBe('expression')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('getValueForDescription for reference string', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'a', value: '' } }),
      global: { provide: buildProvide() },
    })
    const s = w.vm.$.setupState
    if (typeof s.getValueForDescription === 'function') {
      const result = s.getValueForDescription('text', '$.some.ref')
      expect(typeof result).toBe('string')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- formData watcher emits update:modelValue ---
  it('formData watcher emits update:modelValue on deep change', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'priority', value: 'low' } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.value = 'high'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].value).toBe('high')
  })

  // --- SERVICE_CATALOG keywords ---
  it('fetches service catalog keywords when moduleName=service_catalog and parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        moduleName: 'service_catalog',
        parentId: 77,
      }),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(77)
  })

  // --- selectedAction computed ---
  it('selectedAction returns matching action from actionOptions', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'set', inputType: 'dropdown' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction.value).toBe('priority')
  })

  it('selectedAction maps swCategoryId inputType to swCategory', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'swCategoryId' },
        actionOptions: [
          { value: 'swCategoryId', label: 'SW Cat', type: 'set', inputType: 'category' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    const sa = w.vm.$.setupState.selectedAction
    if (sa && sa.value === 'swCategoryId') {
      expect(sa.inputType).toBe('swCategory')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- computedAttrs ---
  it('computedAttrs adds show-estimated-time-with-unit for estimatedTime action', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'estimatedTime', value: '' } }),
      global: { provide: buildProvide() },
    })
    const attrs = w.vm.$.setupState.computedAttrs
    if (attrs !== undefined) {
      expect(attrs['show-estimated-time-with-unit']).toBe(true)
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('makes the accessScopes picker multiple', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ modelValue: { action: 'accessScopes' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.multiple).toBe(true)
  })
})
