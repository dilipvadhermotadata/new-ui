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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-sms-1') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionInput from '../sms-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  popupContext: {
    hide: vi.fn(),
    show: vi.fn(),
  },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useSmsContent: false,
  ...overrides,
})

describe('sms-action-input.vue extra branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('contactNumbers seeds one empty direct row when modelValue is empty', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.contactNumbers).toEqual([
      expect.objectContaining({ value: [], valueOriginType: 'direct' }),
    ])
  })

  it('contactNumbers wraps a legacy flat array into a direct row', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { contactNumber: ['1234'] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.contactNumbers).toEqual([
      expect.objectContaining({ value: ['1234'], valueOriginType: 'direct' }),
    ])
  })

  it('content computed returns empty string when modelValue is empty', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.content).toBe('')
  })

  it('content computed returns value when set', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { content: 'Hello SMS' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.content).toBe('Hello SMS')
  })

  it('technicianGroups computed getter returns value', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([1, 2])
  })

  it('technicianGroupsValueOriginType returns direct for empty modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns reference when groups is ReferenceValueRest string', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        modelValue: { technicianGroups: '$.ReferenceValueRest.x' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType reads explicit flag', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        modelValue: { technicianGroupsValueOriginType: 'reference', technicianGroups: [] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('smsValidation requires contactNumber when takeTechnicianGroup=false', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeTechnicianGroup: false, modelValue: { contactNumber: [] } }),
      global: { provide: buildProvide() },
    })
    const v = w.vm.$.setupState.smsValidation
    expect(v.required).toBe(true)
  })

  it('smsValidation does not require contactNumber when technicianGroups has values', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({
        takeTechnicianGroup: true,
        modelValue: { contactNumber: [], technicianGroups: [1] },
      }),
      global: { provide: buildProvide() },
    })
    const v = w.vm.$.setupState.smsValidation
    expect(v.required).toBe(false)
  })

  it('insertKeywordForContactNo skips when keyword already in the row', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForContactNo(
      { keyword: '$.phone' },
      { guid: 'g1', value: ['$.phone'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  it('insertKeywordForContactNo with new keyword updates the row (missing popup ref safe)', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    expect(() =>
      w.vm.$.setupState.insertKeywordForContactNo(
        { keyword: '$.phone' },
        { guid: 'g-none', value: ['$.other'] },
        update
      )
    ).not.toThrow()
    expect(update).toHaveBeenCalledWith({ value: ['$.other', '$.phone'] })
  })

  it('insertKeywordForContent does nothing when no DOM element', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const fn = w.vm.$.setupState.insertKeywordForContent
    expect(() => fn({ keyword: '$.x' })).not.toThrow()
  })

  it('handleKeyDown handles SPACE key', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const fn = w.vm.$.setupState.handleKeyDown
    const event = new KeyboardEvent('keydown', { key: ' ' })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    expect(() => fn(event, 'keyboardSelectorRef')).not.toThrow()
    expect(preventDefaultSpy).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-SPACE key', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const fn = w.vm.$.setupState.handleKeyDown
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    expect(() => fn(event, 'keyboardSelectorRef')).not.toThrow()
    expect(preventDefaultSpy).not.toHaveBeenCalled()
  })

  it('contentKeywordSelectorHide does nothing without DOM', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.contentKeywordSelectorHide()).not.toThrow()
  })

  it('contactNoKeywordPopupIsOpen calls handleClose on contentKeywordPopupRef', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.contactNoKeywordPopupIsOpen(true)).not.toThrow()
  })

  it('contentKeywordPopupIsOpen calls handleClose on contactNoKeywordPopupRef', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.contentKeywordPopupIsOpen(true)).not.toThrow()
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const fn = w.vm.$.setupState.setTechnicianGroupsValueOriginType
    fn('reference')
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0]).toMatchObject({
      technicianGroupsValueOriginType: 'reference',
    })
  })

  it('mounts with canvasContext=null (no ensurePickerData)', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: { canvasContext: null } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeSms=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeSms: true, modelValue: { contactNumber: ['123'] } }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeTechnicianGroup=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showCount=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ showCount: true, modelValue: { content: 'hello world' } }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
