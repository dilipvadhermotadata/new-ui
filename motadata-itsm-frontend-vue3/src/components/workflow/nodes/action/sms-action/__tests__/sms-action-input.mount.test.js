import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'sms-mount-guid') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionInput from '../sms-action-input.vue'

const baseStubs = {
  KeywordSelector: {
    name: 'KeywordSelector',
    template: '<div><slot /><slot name="button" /></div>',
    props: ['availableKeywords', 'moduleName', 'subModuleName', 'onlyContactNoPlaceholder'],
    emits: ['select', 'selectorHide', 'is-open'],
    methods: { hide() {} },
  },
  ReferenceFieldSelector: {
    name: 'ReferenceFieldSelector',
    template: '<div />',
    props: [
      'modelValue',
      'placeholder',
      'isArray',
      'skipArrayTypeCheck',
      'valueType',
      'inputType',
      'drawerTitle',
    ],
  },
  SelectorCombo: {
    name: 'SelectorCombo',
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
    emits: ['update:modelValue', 'update:valueOriginType'],
  },
  FlotoTagsPicker: {
    name: 'FlotoTagsPicker',
    template: '<div><slot /><slot name="external-add-btn" /></div>',
    props: ['modelValue', 'type'],
    emits: ['update:modelValue'],
  },
  FlotoTechnicianGroupPicker: {
    name: 'FlotoTechnicianGroupPicker',
    template: '<div />',
    props: ['modelValue', 'asInput', 'multiple'],
    emits: ['update:modelValue'],
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    template: '<div><slot /><slot name="before-input" /></div>',
    props: ['id', 'label', 'vid', 'rules', 'modelValue', 'rows', 'placeholder', 'type', 'style'],
  },
}

function buildProvide(overrides = {}) {
  return {
    canvasContext: {
      ensurePickerData: vi.fn(),
      ...overrides,
    },
  }
}

function mount(propsOverrides = {}, provide = buildProvide()) {
  return mountWithPlugins(SmsActionInput, {
    props: {
      modelValue: {},
      useSmsContent: false,
      ...propsOverrides,
    },
    global: {
      stubs: baseStubs,
      provide,
    },
  })
}

describe('sms-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default props', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('calls canvasContext.ensurePickerData on mount with technicianGroup', () => {
    const ensurePickerData = vi.fn()
    mount({}, { canvasContext: { ensurePickerData } })
    expect(ensurePickerData).toHaveBeenCalledWith(['technicianGroup'])
  })

  it('does not throw when canvasContext is undefined (no inject)', () => {
    const w = mountWithPlugins(SmsActionInput, {
      props: { modelValue: {} },
      global: { stubs: baseStubs, provide: {} },
    })
    expect(w.exists()).toBe(true)
  })

  // ── technicianGroupsValueOriginType computed ────────────────────────────
  it('technicianGroupsValueOriginType returns direct by default', () => {
    const w = mount({ modelValue: {} })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns from explicit prop', () => {
    const w = mount({ modelValue: { technicianGroupsValueOriginType: 'reference' } })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns reference for $.ReferenceValueRest string', () => {
    const w = mount({ modelValue: { technicianGroups: '$.ReferenceValueRest.foo' } })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns direct for non-reference string', () => {
    const w = mount({ modelValue: { technicianGroups: 'plain' } })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  // ── smsValidation computed ──────────────────────────────────────────────
  it('smsValidation required=true when takeTechnicianGroup=false and groups empty', () => {
    const w = mount({ takeSms: true, takeTechnicianGroup: false, modelValue: {} })
    expect(w.vm.$.setupState.smsValidation.required).toBe(true)
  })

  it('smsValidation required=false when takeTechnicianGroup=true and groups filled', () => {
    const w = mount({
      takeTechnicianGroup: true,
      modelValue: { technicianGroups: [1, 2] },
    })
    const val = w.vm.$.setupState.smsValidation
    expect(val.required).toBe(false)
  })

  it('smsValidation required=true when technicianGroups array is empty', () => {
    const w = mount({
      takeTechnicianGroup: true,
      modelValue: { technicianGroups: [] },
    })
    expect(w.vm.$.setupState.smsValidation.required).toBe(true)
  })

  it('smsValidation max is always 15', () => {
    const w = mount()
    expect(w.vm.$.setupState.smsValidation.max).toBe(15)
  })

  // ── contactNumbers rows model ────────────────────────────────────────────
  it('contactNumbers getter wraps legacy flat array into a direct row', () => {
    const w = mount({ modelValue: { contactNumber: ['123'] } })
    expect(w.vm.$.setupState.contactNumbers).toEqual([
      expect.objectContaining({ value: ['123'], valueOriginType: 'direct' }),
    ])
  })

  it('contactNumbers setter emits rows in update:modelValue', async () => {
    const w = mount({ modelValue: { contactNumber: [] } })
    const rows = [{ guid: 'g1', value: ['9876543210'], valueOriginType: 'direct' }]
    w.vm.$.setupState.contactNumbers = rows
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].contactNumber).toEqual(rows)
  })

  // ── technicianGroups computed setter ─────────────────────────────────────
  it('technicianGroups getter returns modelValue.technicianGroups', () => {
    const w = mount({ modelValue: { technicianGroups: [5, 6] } })
    expect(w.vm.$.setupState.technicianGroups).toEqual([5, 6])
  })

  it('technicianGroups computed setter emits update:modelValue', async () => {
    const w = mount({ modelValue: { technicianGroups: [] } })
    w.vm.$.setupState.technicianGroups = [10, 20]
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroups).toEqual([10, 20])
  })

  // ── content computed setter ───────────────────────────────────────────────
  it('content getter returns modelValue.content or empty string', () => {
    const w = mount({ modelValue: { content: 'hello' } })
    expect(w.vm.$.setupState.content).toBe('hello')
  })

  it('content getter returns empty string when content undefined', () => {
    const w = mount({ modelValue: {} })
    expect(w.vm.$.setupState.content).toBe('')
  })

  it('content computed setter emits update:modelValue', async () => {
    const w = mount({ modelValue: { content: 'old' } })
    w.vm.$.setupState.content = 'new content'
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('new content')
  })

  // ── setTechnicianGroupsValueOriginType ───────────────────────────────────
  it('setTechnicianGroupsValueOriginType emits update:modelValue with type', () => {
    const w = mount({ modelValue: {} })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroupsValueOriginType).toBe(
      'reference'
    )
  })

  it('setTechnicianGroupsValueOriginType preserves existing modelValue fields', () => {
    const w = mount({ modelValue: { content: 'existing' } })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('direct')
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.content).toBe('existing')
    expect(payload.technicianGroupsValueOriginType).toBe('direct')
  })

  // ── handleKeyDown ────────────────────────────────────────────────────────
  it('handleKeyDown with Space key prevents default and clicks the currentTarget', () => {
    const w = mount({ takeSms: true, moduleName: 'request', modelValue: {} })
    const state = w.vm.$.setupState
    const mockClick = vi.fn()
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true })
    Object.defineProperty(event, 'currentTarget', { value: { click: mockClick } })
    vi.spyOn(event, 'preventDefault')
    state.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(mockClick).toHaveBeenCalled()
  })

  it('handleKeyDown with non-Space key does nothing', () => {
    const w = mount()
    const state = w.vm.$.setupState
    const mockClick = vi.fn()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    Object.defineProperty(event, 'currentTarget', { value: { click: mockClick } })
    state.handleKeyDown(event)
    expect(mockClick).not.toHaveBeenCalled()
  })

  it('handleKeyDown with no currentTarget does not throw', () => {
    const w = mount()
    const state = w.vm.$.setupState
    const event = new KeyboardEvent('keydown', { key: ' ' })
    expect(() => state.handleKeyDown(event)).not.toThrow()
  })

  it('handleKeyDown with non-KeyboardEvent does nothing', () => {
    const w = mount()
    const state = w.vm.$.setupState
    expect(() => state.handleKeyDown({})).not.toThrow()
  })

  // ── insertKeywordForContactNo ─────────────────────────────────────────────
  it('insertKeywordForContactNo adds keyword to the row and hides its popup', () => {
    const w = mount({ modelValue: { contactNumber: [] } })
    const state = w.vm.$.setupState
    const hideMock = vi.fn()
    const update = vi.fn()
    state.contactNoKeywordPopupRefs.g1 = { hide: hideMock }
    state.insertKeywordForContactNo({ keyword: '+1234567890' }, { guid: 'g1', value: [] }, update)
    expect(update).toHaveBeenCalledWith({ value: ['+1234567890'] })
    expect(hideMock).toHaveBeenCalled()
  })

  it('insertKeywordForContactNo does not add duplicate keyword', () => {
    const w = mount({ modelValue: {} })
    const state = w.vm.$.setupState
    const update = vi.fn()
    state.insertKeywordForContactNo(
      { keyword: '+1234567890' },
      { guid: 'g1', value: ['+1234567890'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  it('insertKeywordForContactNo handles a row with null value', () => {
    const w = mount({ modelValue: {} })
    const state = w.vm.$.setupState
    const update = vi.fn()
    state.insertKeywordForContactNo({ keyword: 'kw1' }, { guid: 'g1', value: null }, update)
    expect(update).toHaveBeenCalledWith({ value: ['kw1'] })
  })

  // ── mounts with feature flags ─────────────────────────────────────────────
  it('mounts with takeSms=true', () => {
    const w = mount({ takeSms: true, modelValue: { contactNumber: [] } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeTechnicianGroup=true', () => {
    const w = mount({ takeTechnicianGroup: true, modelValue: { technicianGroups: [] } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useSmsContent=true', () => {
    const w = mount({ useSmsContent: true, modelValue: { content: 'msg' } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isNotification=true', () => {
    const w = mount({ useSmsContent: true, isNotification: true, modelValue: { content: 'n' } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showCount=true', () => {
    const w = mount({ useSmsContent: true, showCount: true, modelValue: { content: 'Hello!' } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with smsContentStyle prop', () => {
    const w = mount({ useSmsContent: true, smsContentStyle: { height: '200px' }, modelValue: {} })
    expect(w.exists()).toBe(true)
  })
})
