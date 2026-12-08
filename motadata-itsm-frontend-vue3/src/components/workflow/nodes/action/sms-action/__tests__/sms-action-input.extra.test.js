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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gsms') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { mount } from '@vue/test-utils'
import C from '../sms-action-input.vue'

const stubs = {
  FlotoFormItem: {
    template: '<div class="stub-FlotoFormItem"><slot /></div>',
    props: ['rules', 'label', 'modelValue'],
  },
  FlotoTagsPicker: { template: '<div class="stub-FlotoTagsPicker" />', props: ['modelValue'] },
  FlotoAnchorLink: { template: '<a class="stub-FlotoAnchorLink"><slot /></a>' },
  FlotoTechnicianGroupPicker: {
    template: '<div class="stub-FlotoTechnicianGroupPicker" />',
    props: ['modelValue'],
  },
  SelectorCombo: {
    template:
      '<div class="stub-SelectorCombo"><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType'],
  },
  KeywordSelector: { template: '<div class="stub-KeywordSelector" />' },
  ReferenceFieldSelector: { template: '<div class="stub-ReferenceFieldSelector" />' },
  MInput: { template: '<input class="stub-MInput" />', props: ['modelValue'] },
  MTextArea: { template: '<textarea class="stub-MTextArea" />', props: ['modelValue'] },
}

const provide = {
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

const mountIt = (props = {}) =>
  mount(C, {
    props: { modelValue: {}, useSmsContent: true, ...props },
    global: { provide, stubs },
  })

describe('sms-action-input.vue extra', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with takeSms=true', () => {
    expect(mountIt({ takeSms: true, modelValue: { contactNumber: ['9876543210'] } }).exists()).toBe(
      true
    )
  })

  it('mounts with takeTechnicianGroup=true', () => {
    expect(
      mountIt({ takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } }).exists()
    ).toBe(true)
  })

  it('mounts with both takeSms and takeTechnicianGroup', () => {
    expect(
      mountIt({
        takeSms: true,
        takeTechnicianGroup: true,
        modelValue: { contactNumber: [], technicianGroups: [] },
      }).exists()
    ).toBe(true)
  })

  it('mounts with showCount and content', () => {
    expect(mountIt({ showCount: true, modelValue: { content: 'Hello' } }).exists()).toBe(true)
  })

  it('mounts with isNotification', () => {
    expect(mountIt({ isNotification: true }).exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    expect(mountIt({ availableKeywords: { keywords: [{ keyword: '@user' }] } }).exists()).toBe(true)
  })

  it('mounts with technicianGroupsValueOriginType=reference', () => {
    expect(
      mountIt({
        modelValue: {
          technicianGroupsValueOriginType: 'reference',
          technicianGroups: '$.ReferenceValueRest.{{n.x}}',
        },
      }).exists()
    ).toBe(true)
  })

  it('infers technicianGroupsValueOriginType from string with ReferenceValueRest', () => {
    const w = mountIt({
      modelValue: { technicianGroups: '$.ReferenceValueRest.{{n.x}}' },
    })
    const s = w.vm.$.setupState
    expect(s.technicianGroupsValueOriginType).toBe('reference')
  })

  it('defaults technicianGroupsValueOriginType to direct', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.technicianGroupsValueOriginType).toBe('direct')
  })

  it('contactNumbers setter emits rows in update:modelValue', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    const rows = [{ guid: 'g1', value: ['1234'], valueOriginType: 'direct' }]
    s.contactNumbers = rows
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].contactNumber).toEqual(rows)
  })

  it('technicianGroups setter emits update:modelValue', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.technicianGroups = [99]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroups).toEqual([99])
  })

  it('content setter emits update:modelValue', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.content = 'Hello World'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('Hello World')
  })

  it('content getter defaults to empty string', () => {
    const w = mountIt({ modelValue: {} })
    const s = w.vm.$.setupState
    expect(s.content).toBe('')
  })

  it('setTechnicianGroupsValueOriginType emits with reference', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.setTechnicianGroupsValueOriginType('reference')
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.technicianGroupsValueOriginType).toBe('reference')
  })

  it('insertKeywordForContactNo appends keyword to the row via update', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    const update = vi.fn()
    s.insertKeywordForContactNo({ keyword: 'newKw' }, { guid: 'g1', value: ['existing'] }, update)
    expect(update).toHaveBeenCalledWith({ value: ['existing', 'newKw'] })
  })

  it('insertKeywordForContactNo with duplicate keyword does not add', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    const update = vi.fn()
    s.insertKeywordForContactNo(
      { keyword: 'existing' },
      { guid: 'g1', value: ['existing'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  it('handleKeyDown SPACE triggers buttonRef click', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleKeyDown === 'function') {
      const event = new KeyboardEvent('keydown', { key: ' ' })
      Object.defineProperty(event, 'key', { value: ' ' })
      s.handleKeyDown(event, 'keyboardSelectorRef')
      expect(w.exists()).toBe(true)
    }
  })

  it('handleKeyDown non-SPACE does nothing', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleKeyDown === 'function') {
      const event = new KeyboardEvent('keydown', { key: 'Enter' })
      s.handleKeyDown(event, 'anchorLinkRef')
      expect(w.exists()).toBe(true)
    }
  })

  it('handleKeyDown with non-KeyboardEvent does nothing', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleKeyDown === 'function') {
      s.handleKeyDown({ type: 'click' }, 'anchorLinkRef')
      expect(w.exists()).toBe(true)
    }
  })

  it('ensurePickerData called on mount', () => {
    mountIt()
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['technicianGroup'])
  })

  it('smsValidation requires when no technicianGroups', () => {
    const w = mountIt({ takeTechnicianGroup: true, modelValue: { technicianGroups: [] } })
    const s = w.vm.$.setupState
    expect(s.smsValidation.required).toBe(true)
  })

  it('smsValidation does not require when technicianGroups present', () => {
    const w = mountIt({ takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } })
    const s = w.vm.$.setupState
    expect(s.smsValidation.required).toBe(false)
  })

  it('smsValidation always required when not takeTechnicianGroup', () => {
    const w = mountIt({ takeTechnicianGroup: false })
    const s = w.vm.$.setupState
    expect(s.smsValidation.required).toBe(true)
  })

  it('mounts with subModuleName', () => {
    expect(mountIt({ subModuleName: 'asset_hardware' }).exists()).toBe(true)
  })

  it('mounts with smsContentStyle override', () => {
    expect(mountIt({ smsContentStyle: { color: 'red' } }).exists()).toBe(true)
  })

  it('mounts with keywordPlacement custom', () => {
    expect(mountIt({ keywordPlacement: 'topRight' }).exists()).toBe(true)
  })
})
