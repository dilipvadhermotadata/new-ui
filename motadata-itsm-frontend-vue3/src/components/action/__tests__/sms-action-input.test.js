import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: [
      'availableKeywords',
      'moduleName',
      'subModuleName',
      'placement',
      'onlyContactNoPlaceholder',
    ],
    emits: ['selected', 'is-open'],
    template: '<div class="keyword-selector"><slot /></div>',
    setup() {
      return { hide: vi.fn(), handleClose: vi.fn() }
    },
  },
}))

import SmsActionInput from '../sms-action-input.vue'

describe('SmsActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    useSmsContent: true,
  }

  it('renders without errors', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads contactNumber from modelValue', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, modelValue: { contactNumber: ['+1234'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.contactNumber).toEqual(['+1234'])
  })

  it('emits update:modelValue with contactNumber when set', async () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.contactNumber = ['+9876']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ contactNumber: ['+9876'] })
  })

  it('reads content from modelValue (defaults to empty string)', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, modelValue: { content: 'Hello SMS' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.content).toBe('Hello SMS')
  })

  it('content defaults to empty string when not in modelValue', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.content).toBe('')
  })

  it('emits update:modelValue with content when set', async () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.content = 'New SMS content'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ content: 'New SMS content' })
  })

  it('reads technicianGroups from modelValue', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, modelValue: { technicianGroups: [5] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroups).toEqual([5])
  })

  it('emits update:modelValue with technicianGroups when set', async () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.technicianGroups = [99]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ technicianGroups: [99] })
  })

  it('smsValidation requires contactNumber when takeTechnicianGroup is false and groups empty', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, takeTechnicianGroup: false, modelValue: { technicianGroups: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.smsValidation.required).toBe(true)
  })

  it('smsValidation not required when takeTechnicianGroup is true and technicianGroups has items', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.smsValidation.required).toBe(false)
  })

  it('does not render contact number picker when takeSms is false', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, takeSms: false },
    })
    expect(wrapper.find('#mock-guid-contactNumber').exists()).toBe(false)
  })

  it('does not render technician group picker when takeTechnicianGroup is false', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, takeTechnicianGroup: false },
    })
    expect(wrapper.find('#technician-group-picker').exists()).toBe(false)
  })

  it('does not render sms content when useSmsContent is false', () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, useSmsContent: false },
    })
    expect(wrapper.find('#smsContent').exists()).toBe(false)
  })

  it('handles undefined modelValue gracefully', () => {
    const wrapper = mount(SmsActionInput, { props: { ...defaultProps, modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.content).toBe('')
    expect(state.contactNumber).toBeUndefined()
  })

  it('insertKeywordForContactNo emits contactNumber with keyword and hides popup', async () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, modelValue: { contactNumber: [] } },
    })
    const state = wrapper.vm.$.setupState
    const hideSpy = vi.fn()
    state.contactNoKeywordPopup = { hide: hideSpy }
    state.insertKeywordForContactNo({ keyword: '{{name}}' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue').at(-1)[0]
    expect(emitted.contactNumber).toContain('{{name}}')
    expect(hideSpy).toHaveBeenCalled()
  })

  it('insertKeywordForContactNo does not add duplicate keyword', async () => {
    const wrapper = mount(SmsActionInput, {
      props: { ...defaultProps, modelValue: { contactNumber: ['{{name}}'] } },
    })
    const state = wrapper.vm.$.setupState
    const hideSpy = vi.fn()
    state.contactNoKeywordPopup = { hide: hideSpy }
    state.insertKeywordForContactNo({ keyword: '{{name}}' })
    expect(hideSpy).not.toHaveBeenCalled()
  })

  it('insertKeywordForContent emits content with keyword when textarea found', async () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // Create fake smsContent textarea in DOM (querySelector('textarea#smsContent') path)
    const textarea = document.createElement('textarea')
    textarea.id = 'smsContent'
    textarea.value = 'hello world'
    document.body.appendChild(textarea)
    state.insertKeywordForContent({ keyword: '{{kw}}' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue').at(-1)[0]
    expect(emitted.content).toContain('{{kw}}')
    document.body.removeChild(textarea)
  })

  it('insertKeywordForContent does nothing when no textarea found', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const before = state.content
    state.insertKeywordForContent({ keyword: '{{kw}}' })
    expect(state.content).toBe(before)
  })

  it('contentKeywordPopupIsOpen closes contactNo popup when opened', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const handleClose = vi.fn()
    state.contactNoKeywordPopup = { handleClose }
    state.contentKeywordPopupIsOpen(true)
    expect(handleClose).toHaveBeenCalled()
  })

  it('contentKeywordPopupIsOpen does nothing when closed', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const handleClose = vi.fn()
    state.contactNoKeywordPopup = { handleClose }
    state.contentKeywordPopupIsOpen(false)
    expect(handleClose).not.toHaveBeenCalled()
  })

  it('contactNoKeywordPopupIsOpen closes content popup when opened', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const handleClose = vi.fn()
    state.contentKeywordPopup = { handleClose }
    state.contactNoKeywordPopupIsOpen(true)
    expect(handleClose).toHaveBeenCalled()
  })

  it('handleKeyDown prevents default and clicks button on space key', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const clickSpy = vi.fn()
    const fakeButton = { $el: { click: clickSpy } }
    const event = new KeyboardEvent('keydown', { key: ' ' })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    state.handleKeyDown(event, fakeButton)
    expect(preventDefaultSpy).toHaveBeenCalled()
    expect(clickSpy).toHaveBeenCalled()
  })

  it('handleKeyDown does nothing for non-space key', () => {
    const wrapper = mount(SmsActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const clickSpy = vi.fn()
    const fakeButton = { $el: { click: clickSpy } }
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    state.handleKeyDown(event, fakeButton)
    expect(clickSpy).not.toHaveBeenCalled()
  })
})
