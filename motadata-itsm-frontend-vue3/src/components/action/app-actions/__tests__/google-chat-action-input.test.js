import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/components/data-picker/email-notification-picker.vue', () => ({
  default: {
    name: 'EmailNotificationPicker',
    props: ['moduleName', 'serviceCatalogId', 'useEmailNotificationTemplate', 'useEmailContent'],
    emits: ['selected'],
    template:
      '<div class="email-notification-picker"><slot name="trigger" :toggle="() => {}" /></div>',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['availableKeywords', 'moduleName', 'subModuleName', 'placement'],
    emits: ['selected', 'hide'],
    template: '<div class="keyword-selector" />',
    setup() {
      return { handleClose: vi.fn() }
    },
  },
}))

import GoogleChatActionInput from '../google-chat-action-input.vue'

describe('GoogleChatActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    useEmailContent: true,
  }

  it('renders without errors', () => {
    const wrapper = mount(GoogleChatActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads notifyEmails from modelValue', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { notifyEmails: ['a@b.com'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.notifyEmails).toEqual(['a@b.com'])
  })

  it('emits update:modelValue with notifyEmails when set', async () => {
    const wrapper = mount(GoogleChatActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.notifyEmails = ['x@y.com']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ notifyEmails: ['x@y.com'] })
  })

  it('reads groupIds from modelValue', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [10] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.groupIds).toEqual([10])
  })

  it('emits update:modelValue with groupIds when set', async () => {
    const wrapper = mount(GoogleChatActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.groupIds = [20]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ groupIds: [20] })
  })

  it('reads googleChatContent from modelValue', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { googleChatContent: 'Hello GChat' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.googleChatContent).toBe('Hello GChat')
  })

  it('emits update:modelValue with googleChatContent when set', async () => {
    const wrapper = mount(GoogleChatActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.googleChatContent = 'New content'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      googleChatContent: 'New content',
    })
  })

  it('emailsValidation requires when groupIds is empty', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.emailsValidation.required).toBe(true)
  })

  it('emailsValidation not required when groupIds has items', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [1] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.emailsValidation.required).toBe(false)
  })

  it('technicianGroupValidation requires when notifyEmails is empty', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, modelValue: { notifyEmails: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroupValidation.required).toBe(true)
  })

  it('does not render email section when useEmail is false', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, useEmail: false },
    })
    expect(wrapper.html()).not.toContain('mock-guid-notify-emails')
  })

  it('does not render technician group when useTechnicianGroup is false', () => {
    const wrapper = mount(GoogleChatActionInput, {
      props: { ...defaultProps, useTechnicianGroup: false },
    })
    expect(wrapper.find('#technician-group-picker').exists()).toBe(false)
  })

  it('handleSelectedEmailNotification emits googleChatContent from template', async () => {
    const wrapper = mount(GoogleChatActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.googleChatContentRenderCount
    state.handleSelectedEmailNotification({ googleChatContent: 'Template GChat' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      googleChatContent: 'Template GChat',
    })
    expect(state.googleChatContentRenderCount).toBe(initial + 1)
  })
})
