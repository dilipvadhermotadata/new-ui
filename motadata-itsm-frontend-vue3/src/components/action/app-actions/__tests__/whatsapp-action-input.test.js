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
    props: ['moduleName', 'serviceCatalogId'],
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

import WhatsAppActionInput from '../whatsapp-action-input.vue'

describe('WhatsAppActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    useEmailContent: true,
  }

  it('renders without errors', () => {
    const wrapper = mount(WhatsAppActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads notifyNumbers from modelValue', () => {
    const wrapper = mount(WhatsAppActionInput, {
      props: { ...defaultProps, modelValue: { notifyNumbers: ['+1234567890'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.notifyNumbers).toEqual(['+1234567890'])
  })

  it('emits update:modelValue with notifyNumbers when set', async () => {
    const wrapper = mount(WhatsAppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.notifyNumbers = ['+9876543210']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      notifyNumbers: ['+9876543210'],
    })
  })

  it('reads groupIds from modelValue', () => {
    const wrapper = mount(WhatsAppActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [7] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.groupIds).toEqual([7])
  })

  it('emits update:modelValue with groupIds when set', async () => {
    const wrapper = mount(WhatsAppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.groupIds = [8]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ groupIds: [8] })
  })

  it('reads whatsAppContent from modelValue', () => {
    const wrapper = mount(WhatsAppActionInput, {
      props: { ...defaultProps, modelValue: { whatsAppContent: 'Hello WhatsApp' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.whatsAppContent).toBe('Hello WhatsApp')
  })

  it('emits update:modelValue with whatsAppContent when set', async () => {
    const wrapper = mount(WhatsAppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.whatsAppContent = 'New WA content'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      whatsAppContent: 'New WA content',
    })
  })

  it('contactNumberValidation requires when groupIds is empty', () => {
    const wrapper = mount(WhatsAppActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.contactNumberValidation.required).toBe(true)
  })

  it('technicianGroupValidation requires when notifyNumbers is empty', () => {
    const wrapper = mount(WhatsAppActionInput, {
      props: { ...defaultProps, modelValue: { notifyNumbers: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroupValidation.required).toBe(true)
  })

  it('does not render contact number picker when useEmail is false', () => {
    const wrapper = mount(WhatsAppActionInput, { props: { ...defaultProps, useEmail: false } })
    expect(wrapper.find('#mock-guid-contact-no').exists()).toBe(false)
  })

  it('handleSelectedEmailNotification emits whatsAppContent from template', async () => {
    const wrapper = mount(WhatsAppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.whatsAppContentRenderCount
    state.handleSelectedEmailNotification({ whatsAppContent: 'Template WA' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      whatsAppContent: 'Template WA',
    })
    expect(state.whatsAppContentRenderCount).toBe(initial + 1)
  })
})
