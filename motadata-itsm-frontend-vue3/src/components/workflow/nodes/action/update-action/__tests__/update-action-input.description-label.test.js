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
  getValidationRulesForEstimatedTime: vi.fn(() => ({})),
}))
// Mirrors the real util: dropdown keys and picker ids come back untouched (which is what
// leaked "custom_scope" into the description), while numeric fields format themselves.
vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((type, v) =>
    type === 'date' ? 'Mon, Nov 14, 2023' : String(v ?? '')
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionInput from '../update-action-input.vue'

const provide = {
  canvasContext: {
    selectedNode: {
      isConfigured: false,
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'update_entry',
      },
    },
    allNodes: [],
    ensurePickerData: vi.fn(),
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

const mount = (action) =>
  shallowMountWithPlugins(UpdateActionInput, {
    props: {
      modelValue: { action: action.value, value: '', valueOriginType: 'direct' },
      actionOptions: [action],
      useDescription: true,
      showLabels: true,
      useEmailContent: false,
      useSmsContent: false,
    },
    global: { provide },
  })

const lastDescription = (w) => {
  const events = w.emitted('update:modelValue') || []
  return events[events.length - 1][0].description
}

describe('update-action-input description labels', () => {
  beforeEach(() => vi.clearAllMocks())

  it('resolves a static option key to its label instead of printing the raw key', async () => {
    const w = mount({
      value: 'accessLevel',
      label: 'Scope',
      type: 'set',
      inputType: 'dropdown',
      options: [
        { key: 'all_scope', text: 'All' },
        { key: 'custom_scope', text: 'Custom' },
      ],
    })

    w.vm.$.setupState.formData.value = 'custom_scope'
    await w.vm.$nextTick()

    expect(lastDescription(w)).toContain('Custom')
    expect(lastDescription(w)).not.toContain('custom_scope')
  })

  it('uses the picked option label for id-valued pickers (drawer/filter selection)', async () => {
    const w = mount({
      value: 'requesterId',
      label: 'Requester',
      type: 'set',
      inputType: 'requester',
    })

    // A drawer pick emits `selected` with the chosen item, then the id lands in v-model.
    w.vm.$.setupState.itemSelected({ id: 7, text: 'John Doe' })
    w.vm.$.setupState.formData.value = 7
    await w.vm.$nextTick()

    expect(lastDescription(w)).toContain('John Doe')
    expect(lastDescription(w)).not.toContain('7')
  })

  it('remounts the value input on a picked id so the picker re-announces its selection', async () => {
    const w = mount({
      value: 'requesterId',
      label: 'Requester',
      type: 'set',
      inputType: 'requester',
    })
    const before = w.vm.$.setupState.valueInputKey

    w.vm.$.setupState.formData.value = 8
    await w.vm.$nextTick()

    expect(w.vm.$.setupState.valueInputKey).not.toBe(before)
    expect(w.vm.$.setupState.valueInputKey).toContain('8')
  })

  it('keeps the key stable for typed numbers so the field does not lose focus', async () => {
    const w = mount({ value: 'slaHours', label: 'SLA Hours', type: 'set', inputType: 'number' })
    const before = w.vm.$.setupState.valueInputKey

    w.vm.$.setupState.formData.value = 8
    await w.vm.$nextTick()

    expect(w.vm.$.setupState.valueInputKey).toBe(before)
  })

  it('keeps the key stable for numeric fields that describe themselves', async () => {
    const w = mount({ value: 'dueBy', label: 'Due By', type: 'set', inputType: 'date' })
    const before = w.vm.$.setupState.valueInputKey

    w.vm.$.setupState.formData.value = 1699999999999
    await w.vm.$nextTick()

    expect(w.vm.$.setupState.valueInputKey).toBe(before)
  })

  it('drops the captured label even when the description is not rebuilt', async () => {
    // `timePicker` is outside the watcher's inputType list and matches its `*picker*`
    // bail-out, so this change rebuilds nothing — the label must still be consumed.
    const w = mount({ value: 'window', label: 'Window', type: 'set', inputType: 'timePicker' })

    w.vm.$.setupState.itemSelected({ id: 7, text: 'John Doe' })
    w.vm.$.setupState.formData.value = undefined
    await w.vm.$nextTick()

    expect(w.vm.$.setupState.displayValueText).toBeUndefined()
  })

  it('drops the captured label once consumed so a later typed value is not stale', async () => {
    const w = mount({
      value: 'subject',
      label: 'Subject',
      type: 'set',
      inputType: 'text',
    })

    w.vm.$.setupState.itemSelected({ id: 7, text: 'John Doe' })
    w.vm.$.setupState.formData.value = 7
    await w.vm.$nextTick()
    w.vm.$.setupState.formData.value = 'typed text'
    await w.vm.$nextTick()

    expect(lastDescription(w)).toContain('typed text')
    expect(lastDescription(w)).not.toContain('John Doe')
  })

  // Array attribute ← single field reference is stored array-wrapped
  // (["$.ReferenceValueRest.{{…}}"]) — the description must resolve it as a
  // reference, not print the raw token.
  it('resolves an array-wrapped reference instead of printing the raw token', async () => {
    const w = mount({
      value: 'ccEmailSet',
      label: 'Cc Emails',
      type: 'set',
      inputType: 'emails',
      collectionField: true,
      valueType: 'string',
    })

    w.vm.$.setupState.formData.value = ['$.ReferenceValueRest.{{n1.technicianId.email}}']
    await w.vm.$nextTick()

    expect(lastDescription(w)).not.toContain('$.ReferenceValueRest')
    expect(lastDescription(w)).toContain('n1 > technicianId > email')
  })
})
