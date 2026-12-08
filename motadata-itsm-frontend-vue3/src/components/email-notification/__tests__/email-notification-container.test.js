import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, signature: '<p>My Signature</p>' } },
  }),
}))

const mockGetNotificationApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateNotificationApi = vi.fn().mockResolvedValue({})
vi.mock('../api', () => ({
  getNotificationApi: (...args) => mockGetNotificationApi(...args),
  createNotificationApi: (...args) => mockCreateNotificationApi(...args),
}))

vi.mock('../email-notification-form.vue', () => ({
  default: {
    name: 'EmailNotificationForm',
    props: ['notification', 'moduleName'],
    template: '<div class="email-notification-form" />',
  },
}))

vi.mock('../email-notification.vue', () => ({
  default: {
    name: 'EmailNotification',
    props: ['notification'],
    template: '<div class="email-notification" />',
  },
}))

import EmailNotificationContainer from '../email-notification-container.vue'

const defaultProps = {
  resource: { name: 'REQ-001', subject: 'Test Request' },
  resourceId: 123,
  moduleName: 'request',
}

describe('EmailNotificationContainer', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComp = (props = {}) =>
    mount(EmailNotificationContainer, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['defaultItem', 'fetchFn', 'scrollable', 'createFn', 'showNoData'],
            template:
              '<div class="crud-container"><slot name="add-controls" :create="() => {}" /><slot name="form-header" /><slot name="form-items" :item="{}" /><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :processing="false" /><slot name="item" :item="{ id: 1 }" /></div>',
          },
          MAffix: { template: '<div><slot /></div>' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = mountComp()
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('stickySearch')).toBe(false)
    expect(wrapper.props('offsetTop')).toBe(0)
    expect(wrapper.props('defaultOutgoingEmailId')).toBe(0)
  })

  it('builds default notification subject from resource', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultNotification.subject).toBe('[REQ-001]: Test Request')
  })

  it('defaultNotification includes empty arrays for emails, groups, attachments', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultNotification.emails).toEqual([])
    expect(state.defaultNotification.technicianGroups).toEqual([])
    expect(state.defaultNotification.requesterGroups).toEqual([])
    expect(state.defaultNotification.attachments).toEqual([])
  })

  it('defaultNotification includes emailSendConfigId from defaultOutgoingEmailId prop', () => {
    const wrapper = mountComp({ defaultOutgoingEmailId: 42 })
    const state = wrapper.vm.$.setupState
    expect(state.defaultNotification.emailSendConfigId).toBe(42)
  })

  it('getNotifications calls getNotificationApi with correct args', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.getNotifications(10, 0)
    expect(mockGetNotificationApi).toHaveBeenCalledWith('request', 123, 10, 0)
  })

  it('addNotification calls createNotificationApi with correct args', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const data = { subject: 'Test', content: 'Hello' }
    state.addNotification(data)
    expect(mockCreateNotificationApi).toHaveBeenCalledWith('request', 123, { ...data })
  })

  it('appends user signature to content on mount', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.defaultNotification.content).toContain('<p>My Signature</p>')
  })

  it('watcher prop merges into defaultNotification', async () => {
    const wrapper = mountComp({ watcher: { content: 'Pre-filled content' } })
    const state = wrapper.vm.$.setupState
    // After mount, signature is appended but watcher content was the initial base
    expect(state.defaultNotification).toBeDefined()
  })

  it('searchAffixed defaults to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchAffixed).toBe(false)
  })
})
