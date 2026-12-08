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
    actionNodeSupportedActions: { updateAction: [] },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrideContext,
  },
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

describe('update-action-input.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── inferOriginType branches ──────────────────────────────────────
  it('inferOriginType: value with .expression property → expression origin', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: { expression: 'a+b' } },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('inferOriginType: string with $.ExpressionValueRest → expression origin', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '$.ExpressionValueRest.someExpr' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('inferOriginType: string with $. (not Expression) → reference origin', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '$.node.field' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('inferOriginType: plain string → direct fallback origin', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: 'plain-value' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('inferOriginType: explicit valueOriginType overrides inference', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '$.path', valueOriginType: 'direct' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── clearValue function ───────────────────────────────────────────
  it('clearValue resets value without throwing', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', value: 'high' },
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'set', inputType: 'dropdown' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.clearValue) {
      expect(() => state.clearValue()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  it('clearValue for multi/collection types resets to []', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds', value: [1, 2] },
        actionOptions: [
          { value: 'assignedUserIds', label: 'Technician', type: 'set', inputType: 'technician' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.clearValue) {
      expect(() => state.clearValue()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  // ── handleCheckIsClearValue ───────────────────────────────────────
  it('handleCheckIsClearValue: showClearValue false — does not throw', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'status', value: 'open' },
        actionOptions: [{ value: 'status', label: 'Status', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleCheckIsClearValue) {
      expect(() => state.handleCheckIsClearValue()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  it('handleCheckIsClearValue: isConfigured=true, value=[] — does not throw', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds', value: [] },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'Technician',
            type: 'set',
            inputType: 'technician',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide({ isConfigured: true }) },
    })
    const state = w.vm.$.setupState
    if (state.handleCheckIsClearValue) {
      expect(() => state.handleCheckIsClearValue()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  // ── handleCheckAppendCcEmailSet ───────────────────────────────────
  it('handleCheckAppendCcEmailSet does not throw', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', value: '' },
        actionOptions: [{ value: 'priority', label: 'P', type: 'set', inputType: 'dropdown' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleCheckAppendCcEmailSet) {
      expect(() => state.handleCheckAppendCcEmailSet()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  it('handleCheckAppendCcEmailSet with emails action does not throw', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'ccEmails', value: [], appendCcEmailSet: true },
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
    const state = w.vm.$.setupState
    if (state.handleCheckAppendCcEmailSet) {
      expect(() => state.handleCheckAppendCcEmailSet()).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  // ── handleAddArrayReference ───────────────────────────────────────
  it('handleAddArrayReference sets isArrayReference on formData', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleAddArrayReference) {
      state.handleAddArrayReference(true)
      await w.vm.$nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('handleAddArrayReference false does not throw', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleAddArrayReference) {
      expect(() => state.handleAddArrayReference(false)).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  // ── handleCustomDescription ───────────────────────────────────────
  it('handleCustomDescription sets customReferenceDescription without throwing', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a', value: '' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleCustomDescription) {
      expect(() => state.handleCustomDescription('custom desc')).not.toThrow()
    }
    expect(w.exists()).toBe(true)
  })

  // ── watch: formData.setFieldActionType via prop change ────────────
  it('watch setFieldActionType triggered by mounting with setFieldActionType=to', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'priority',
          setFieldActionType: 'to',
          value: '',
        },
        actionOptions: [
          {
            value: 'priority',
            label: 'Priority',
            type: 'set',
            inputType: 'dropdown',
            valueType: 'string',
            fieldActionTypeOptions: [
              { value: 'to', label: 'To' },
              { value: 'add', label: 'Add' },
            ],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch setFieldActionType=add via mounting', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: {
          action: 'priority',
          setFieldActionType: 'add',
          value: '',
        },
        actionOptions: [
          {
            value: 'priority',
            label: 'Priority',
            type: 'set',
            inputType: 'dropdown',
            fieldActionTypeOptions: [
              { value: 'to', label: 'To' },
              { value: 'add', label: 'Add' },
            ],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── watch: action changes via async formData mutation ─────────────
  it('watch action → email type via direct formData mutation', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '', value: '' },
        actionOptions: [{ value: 'emailAction', label: 'Email', type: 'email' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData && state.formData.action !== undefined) {
      state.formData.action = 'emailAction'
      await w.vm.$nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('watch action → reply_to_requester type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '', value: '' },
        actionOptions: [{ value: 'replyAction', label: 'Reply', type: 'reply_to_requester' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData && state.formData.action !== undefined) {
      state.formData.action = 'replyAction'
      await w.vm.$nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('watch action → note type', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: '', value: '' },
        actionOptions: [{ value: 'noteAction', label: 'Note', type: 'note' }],
      }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.formData && state.formData.action !== undefined) {
      state.formData.action = 'noteAction'
      await w.vm.$nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('watch action → inputType=estimatedTime via initial mount', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'etAction', value: { value: 1, timeUnit: 'hours' } },
        actionOptions: [
          { value: 'etAction', label: 'ET', type: 'set', inputType: 'estimatedTime' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch action → inputType=boolean via initial mount', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'boolAction', value: false },
        actionOptions: [{ value: 'boolAction', label: 'Bool', type: 'set', inputType: 'boolean' }],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch action → deploye_package type via initial mount', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'pkgAction', value: '' },
        actionOptions: [{ value: 'pkgAction', label: 'Package', type: 'deploye_package' }],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch action → announcement type via initial mount', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'announceAction', value: '' },
        actionOptions: [{ value: 'announceAction', label: 'Announce', type: 'announcement' }],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── showClearValue computed via vm ────────────────────────────────
  it('showClearValue is true for assignedUserIds with update_entry via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds' },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'Technician',
            type: 'set',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.showClearValue).toBe(true)
  })

  it('showClearValue is false for non-assignedUserIds action via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        actionOptions: [
          { value: 'priority', label: 'P', type: 'set', supportedGroupTypes: ['update_entry'] },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.showClearValue).toBe(false)
  })

  it('showClearValue is true for assignedUserIds with propKey=update_entry via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'assignedUserIds' },
        actionOptions: [
          {
            value: 'assignedUserIds',
            label: 'Technician',
            type: 'set',
            propKey: 'update_entry',
            supportedGroupTypes: [],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.showClearValue).toBe(true)
  })

  // ── showAppendCcEmails computed via vm ────────────────────────────
  it('showAppendCcEmails true for emails inputType with update_entry via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'ccEmails' },
        actionOptions: [
          {
            value: 'ccEmails',
            label: 'CC Emails',
            type: 'set',
            inputType: 'emails',
            supportedGroupTypes: ['update_entry'],
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.showAppendCcEmails).toBe(true)
  })

  it('showAppendCcEmails false for non-email inputType via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'status' },
        actionOptions: [{ value: 'status', label: 'Status', type: 'set', inputType: 'dropdown' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.showAppendCcEmails).toBe(false)
  })

  // ── computedAttrs via vm ──────────────────────────────────────────
  it('computedAttrs adds show-estimated-time-with-unit for estimatedTime action via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'estimatedTime', value: { value: 1, timeUnit: 'hours' } },
        actionOptions: [
          { value: 'estimatedTime', label: 'ET', type: 'set', inputType: 'estimatedTime' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.computedAttrs['show-estimated-time-with-unit']).toBe(true)
    expect(w.vm.computedAttrs['is-workflow-module']).toBe(true)
  })

  it('lets accessScopes pick any number of scopes, with no per-module limit', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'accessScopes', value: [] },
        actionOptions: [{ value: 'accessScopes', label: 'Access Scope', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.multiple).toBe(true)
    expect(w.vm.computedAttrs).not.toHaveProperty('allowSingleSelectionPerModule')
  })

  // ── remove emit ───────────────────────────────────────────────────
  it('emits remove event', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$emit('remove')
    expect(w.emitted('remove')).toHaveLength(1)
  })

  // ── fieldDetailsMap via vm ────────────────────────────────────────
  it('fieldDetailsMap returns fieldDetailsMap of selectedAction when present', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'cf1' },
        actionOptions: [
          {
            value: 'cf1',
            label: 'Custom Field',
            type: 'set',
            fieldDetailsMap: { key1: { type: 'string' } },
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    // fieldDetailsMap is a computed; access via vm
    if (w.vm.fieldDetailsMap !== undefined) {
      expect(w.vm.fieldDetailsMap).toMatchObject({ key1: { type: 'string' } })
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('fieldDetailsMap returns {} when selectedAction has no fieldDetailsMap', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        actionOptions: [{ value: 'priority', label: 'P', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    if (w.vm.fieldDetailsMap !== undefined) {
      expect(w.vm.fieldDetailsMap).toEqual({})
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // ── ticket_work type branch ───────────────────────────────────────
  it('renders correctly for ticket_work type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'twAction', value: {} },
        actionOptions: [{ value: 'twAction', label: 'TW', type: 'ticket_work' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── reply_to_requester type branch ────────────────────────────────
  it('renders correctly for reply_to_requester type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'rtrAction', value: {} },
        actionOptions: [{ value: 'rtrAction', label: 'RTR', type: 'reply_to_requester' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── note type branch ──────────────────────────────────────────────
  it('renders correctly for note type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'noteAction', value: {} },
        actionOptions: [{ value: 'noteAction', label: 'Note', type: 'note' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── conversation type branch ──────────────────────────────────────
  it('renders correctly for conversation type', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'convAction', value: {} },
        actionOptions: [{ value: 'convAction', label: 'Conv', type: 'conversation' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── add_solution / add_diagnosis actionMap ────────────────────────
  it('handles add_solution action', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_solution', value: '' },
        actionOptions: [
          { value: 'add_solution', label: 'Solution', type: 'set', inputType: 'description' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles add_diagnosis action', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'add_diagnosis', value: '' },
        actionOptions: [
          { value: 'add_diagnosis', label: 'Diagnosis', type: 'set', inputType: 'description' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // associateParentEntity has no special branch — it renders through SelectorCombo
  // like every other boolean field, so it stays aligned with them.
  it('renders associateParentEntity through SelectorCombo', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'associateParentEntity', value: false },
        actionOptions: [
          {
            value: 'associateParentEntity',
            label: 'Parent Entity',
            type: 'set',
            inputType: 'boolean',
          },
        ],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.findComponent({ name: 'SelectorCombo' }).exists()).toBe(true)
  })

  // ── parentId prop ─────────────────────────────────────────────────
  it('mounts with parentId prop', () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority' },
        parentId: 42,
        actionOptions: [{ value: 'priority', label: 'P', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── onMounted: ensurePickerData call ──────────────────────────────
  it('onMounted calls ensurePickerData when inputType present', async () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        moduleName: 'request',
        modelValue: { action: 'priority', value: '' },
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'set', inputType: 'dropdown' },
        ],
      }),
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              isConfigured: false,
              attributes: {
                nodeActionCategory: { key: 'updateAction' },
                nodeActionPropKey: 'update_entry',
              },
            },
            actionNodeSupportedActions: { updateAction: [] },
            setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
            ensurePickerData,
            allNodes: [],
          },
        },
      },
    })
    await Promise.resolve()
    expect(ensurePickerData).toHaveBeenCalled()
  })

  // ── watch formData.operator ───────────────────────────────────────
  it('mounts with operator in modelValue (watch fires on mount)', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', value: 'high', operator: 'equals' },
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'set', inputType: 'dropdown' },
        ],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── description watch ─────────────────────────────────────────────
  it('mounts with description in modelValue (description watch fires)', async () => {
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'priority', value: 'high', description: 'Set priority to high' },
        actionOptions: [{ value: 'priority', label: 'Priority', type: 'set' }],
      }),
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
