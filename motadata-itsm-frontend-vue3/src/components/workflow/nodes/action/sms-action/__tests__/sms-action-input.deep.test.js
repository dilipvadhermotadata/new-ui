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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'sms-guid') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionInput from '../sms-action-input.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useSmsContent: true,
  ...overrides,
})

describe('sms-action-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- technicianGroupsValueOriginType ---

  it('technicianGroupsValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { technicianGroupsValueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { technicianGroups: '$.ReferenceValueRest.group' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  // --- setTechnicianGroupsValueOriginType ---

  it('setTechnicianGroupsValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { content: 'hi' } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      technicianGroupsValueOriginType: 'reference',
    })
  })

  // --- smsValidation ---

  it('smsValidation required=true when takeTechnicianGroup=false', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeTechnicianGroup: false, modelValue: { technicianGroups: [] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.smsValidation.required).toBe(true)
  })

  it('smsValidation required=true when technicianGroups empty even if takeTechnicianGroup=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeTechnicianGroup: true, modelValue: { technicianGroups: [] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.smsValidation.required).toBe(true)
  })

  it('smsValidation required=false when technicianGroups has items and takeTechnicianGroup=true', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.smsValidation.required).toBe(false)
  })

  it('smsValidation always has max:15', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.smsValidation.max).toBe(15)
  })

  // --- contactNumber computed ---

  it('contactNumbers getter wraps a legacy flat array into a direct row', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { contactNumber: ['+123'] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.contactNumbers).toEqual([
      expect.objectContaining({ value: ['+123'], valueOriginType: 'direct' }),
    ])
  })

  it('contactNumbers setter emits rows under contactNumber', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const rows = [{ guid: 'g1', value: ['+999'], valueOriginType: 'direct' }]
    w.vm.$.setupState.contactNumbers = rows
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ contactNumber: rows })
  })

  // --- technicianGroups computed ---

  it('technicianGroups getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [2, 3] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([2, 3])
  })

  it('technicianGroups setter emits update', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianGroups = [5]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicianGroups: [5] })
  })

  // --- content computed ---

  it('content getter returns empty string when modelValue.content undefined', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.content).toBe('')
  })

  it('content getter returns modelValue.content', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { content: 'Hello SMS' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.content).toBe('Hello SMS')
  })

  it('content setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.content = 'New message'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ content: 'New message' })
  })

  // --- handleKeyDown ---

  it('handleKeyDown with Space key clicks the event currentTarget', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockClick = vi.fn()
    const event = new KeyboardEvent('keydown', { key: ' ' })
    Object.defineProperty(event, 'currentTarget', { value: { click: mockClick } })
    w.vm.$.setupState.handleKeyDown(event)
    expect(mockClick).toHaveBeenCalled()
  })

  it('handleKeyDown with non-Space key does nothing', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockClick = vi.fn()
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    Object.defineProperty(event, 'currentTarget', { value: { click: mockClick } })
    w.vm.$.setupState.handleKeyDown(event)
    expect(mockClick).not.toHaveBeenCalled()
  })

  it('handleKeyDown with no currentTarget does not throw', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const event = new KeyboardEvent('keydown', { key: ' ' })
    expect(() => w.vm.$.setupState.handleKeyDown(event)).not.toThrow()
  })

  // --- insertKeywordForContactNo ---

  it('insertKeywordForContactNo appends keyword to the row via update and hides its popup', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const mockPopup = { hide: vi.fn() }
    const update = vi.fn()
    w.vm.$.setupState.contactNoKeywordPopupRefs.g1 = mockPopup
    w.vm.$.setupState.insertKeywordForContactNo(
      { keyword: '+222' },
      { guid: 'g1', value: ['+111'] },
      update
    )
    expect(update).toHaveBeenCalledWith({ value: ['+111', '+222'] })
    expect(mockPopup.hide).toHaveBeenCalled()
  })

  it('insertKeywordForContactNo does not add duplicate keyword', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForContactNo(
      { keyword: '+111' },
      { guid: 'g1', value: ['+111'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  it('insertKeywordForContactNo handles a row without value', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForContactNo({ keyword: '+333' }, { guid: 'g1' }, update)
    expect(update).toHaveBeenCalledWith({ value: ['+333'] })
  })

  // --- insertKeywordForContent ---

  it('insertKeywordForContent does nothing when no textarea', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { content: 'Hello' } }),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.insertKeywordForContent({ keyword: 'KW' })).not.toThrow()
  })

  it('insertKeywordForContent inserts keyword when textarea present', async () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps({ modelValue: { content: 'hello world' } }),
      global: { provide: buildProvide() },
    })
    const textarea = document.createElement('textarea')
    textarea.value = 'hello world'
    textarea.selectionStart = 5
    const container = document.createElement('div')
    container.id = 'smsContent'
    container.appendChild(textarea)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForContent({ keyword: 'KW' })
    await nextTick()

    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    document.body.removeChild(container)
  })

  // --- contentKeywordSelectorHide ---

  it('contentKeywordSelectorHide focuses textarea when present', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const textarea = document.createElement('textarea')
    const focused = vi.fn()
    textarea.focus = focused
    const container = document.createElement('div')
    container.id = 'smsContent'
    container.appendChild(textarea)
    document.body.appendChild(container)

    w.vm.$.setupState.contentKeywordSelectorHide()
    expect(focused).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  it('contentKeywordSelectorHide does nothing when no textarea', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.contentKeywordSelectorHide()).not.toThrow()
  })

  // --- contentKeywordPopupIsOpen / contactNoKeywordPopupIsOpen ---

  it('contentKeywordPopupIsOpen closes contact-number row popups when open', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockContactPopup = { handleClose: vi.fn() }
    w.vm.$.setupState.contactNoKeywordPopupRefs.g1 = mockContactPopup
    w.vm.$.setupState.contentKeywordPopupIsOpen(true)
    expect(mockContactPopup.handleClose).toHaveBeenCalled()
  })

  it('contactNoKeywordPopupIsOpen closes other row popups but not its own', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const ownClose = vi.fn()
    const otherClose = vi.fn()
    w.vm.$.setupState.contactNoKeywordPopupRefs.g1 = { handleClose: ownClose }
    w.vm.$.setupState.contactNoKeywordPopupRefs.g2 = { handleClose: otherClose }
    w.vm.$.setupState.contactNoKeywordPopupIsOpen(true, 'g1')
    expect(otherClose).toHaveBeenCalled()
    expect(ownClose).not.toHaveBeenCalled()
  })

  it('contentKeywordPopupIsOpen does nothing when not open', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockContactPopup = { handleClose: vi.fn() }
    w.vm.$.setupState.contactNoKeywordPopupRef = mockContactPopup
    w.vm.$.setupState.contentKeywordPopupIsOpen(false)
    expect(mockContactPopup.handleClose).not.toHaveBeenCalled()
  })

  it('contactNoKeywordPopupIsOpen closes contentKeywordPopup when open', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockContentPopup = { handleClose: vi.fn() }
    w.vm.$.setupState.contentKeywordPopupRef = mockContentPopup
    w.vm.$.setupState.contactNoKeywordPopupIsOpen(true)
    expect(mockContentPopup.handleClose).toHaveBeenCalled()
  })

  it('contactNoKeywordPopupIsOpen does nothing when not open', () => {
    const w = shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const mockContentPopup = { handleClose: vi.fn() }
    w.vm.$.setupState.contentKeywordPopupRef = mockContentPopup
    w.vm.$.setupState.contactNoKeywordPopupIsOpen(false)
    expect(mockContentPopup.handleClose).not.toHaveBeenCalled()
  })

  // --- onMounted ensurePickerData ---

  it('onMounted calls ensurePickerData with technicianGroup', () => {
    const provide = buildProvide()
    shallowMountWithPlugins(SmsActionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['technicianGroup'])
  })

  it('does not throw when canvasContext.ensurePickerData is absent', () => {
    const provide = {
      canvasContext: { selectedNode: { moduleName: 'request' } },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    expect(() =>
      shallowMountWithPlugins(SmsActionInput, {
        props: baseProps(),
        global: { provide },
      })
    ).not.toThrow()
  })
})
