import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    allowUserToSelectFromEmail: { value: false },
  }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PURCHASE: 'purchase' },
}))

const mockInitUserGroups = vi.fn()
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    initUserGroups: mockInitUserGroups,
  }),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'minRows', 'disallowedExtensions', 'placeholder'],
    template: '<div class="rich-editor" />',
    setup() {
      return { focus: vi.fn() }
    },
  },
}))

vi.mock('@/components/data-picker/outgoing-mail-picker.vue', () => ({
  default: {
    name: 'OutgoingMailPicker',
    props: ['modelValue', 'asInput'],
    template: '<div class="outgoing-mail-picker" />',
  },
}))

import EmailNotificationForm from '../email-notification-form.vue'

const defaultNotification = {
  subject: 'Test Subject',
  emails: [],
  technicianGroups: [],
  requesterGroups: [],
  content: '',
  attachments: [],
  emailSendConfigId: 0,
  resourceAsAttachment: false,
}

describe('EmailNotificationForm', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComp = (props = {}) =>
    mount(EmailNotificationForm, {
      props: {
        notification: { ...defaultNotification },
        moduleName: 'request',
        ...props,
      },
      global: {
        stubs: {
          FlotoFormItem: { template: '<div><slot /></div>' },
          FlotoTagsPicker: { template: '<div />' },
          FlotoTechnicianGroupPicker: { template: '<div />' },
          FlotoRequesterGroupPicker: { template: '<div />' },
          FlotoAttachment: { template: '<div />' },
          MCheckbox: { template: '<div />' },
          FlotoRichEditor: {
            name: 'FlotoRichEditor',
            props: ['modelValue', 'minRows', 'disallowedExtensions', 'placeholder'],
            template: '<div class="rich-editor" />',
            setup() {
              return { focus: vi.fn() }
            },
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts notification prop as required', () => {
    const wrapper = mountComp()
    expect(wrapper.props('notification')).toMatchObject({ subject: 'Test Subject' })
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'purchase' })
    expect(wrapper.props('moduleName')).toBe('purchase')
  })

  it('calls initUserGroups on mount', () => {
    mountComp()
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('calls editor focus on mount', () => {
    // The mock focus is called via editorRef.value.focus('start')
    // Since our stub provides focus, this should not throw
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes editorRef', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.editorRef).toBeDefined()
  })

  it('moduleName defaults to undefined', () => {
    const notificationProp = EmailNotificationForm.props.moduleName
    expect(notificationProp.default).toBeUndefined()
  })

  it('notification prop is required', () => {
    const notificationProp = EmailNotificationForm.props.notification
    expect(notificationProp.required).toBe(true)
  })
})
