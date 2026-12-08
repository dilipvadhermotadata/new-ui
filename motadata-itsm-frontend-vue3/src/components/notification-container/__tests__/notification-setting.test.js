import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
  },
}))

const mockAuthStore = {
  loggedIn: true,
  user: { id: 1 },
  isPortalLogin: false,
}
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'problem', 'change'] },
  }),
}))

const mockUpdatePreference = vi.fn().mockResolvedValue({})
const mockPreferenceStore = {
  webNotificationPrefs: ['notification_type_1'],
  showUiNotification: true,
  updatePreference: mockUpdatePreference,
}
vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => mockPreferenceStore,
}))

const mockGetSupportedNotificationsApi = vi.fn().mockResolvedValue({
  request: [{ webNotificationType: 'request_created', name: 'Request Created' }],
  support_portal: [{ webNotificationType: 'portal_request', name: 'Portal Request' }],
})

vi.mock('../notification-support-api', () => ({
  getSupportedNotificationsApi: () => mockGetSupportedNotificationsApi(),
}))

import NotificationSetting from '../notification-setting.vue'

const mountComp = () => mount(NotificationSetting)

describe('NotificationSetting', () => {
  beforeEach(() => {
    mockGetSupportedNotificationsApi.mockClear()
    mockUpdatePreference.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('availableNotification initializes from webNotificationPrefs on mount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.availableNotification).toContain('notification_type_1')
  })

  it('handleOpenDrawer opens drawer and fetches notifications', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleOpenDrawer()
    expect(state.isOpen).toBe(true)
    expect(mockGetSupportedNotificationsApi).toHaveBeenCalled()
  })

  it('getSupportedNotifications updates allNotifications', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getSupportedNotifications()
    expect(state.allNotifications).toHaveProperty('request')
    expect(state.allNotifications.request).toHaveLength(1)
  })

  it('columnGroups filters out support_portal when not portal login', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getSupportedNotifications()
    expect(state.columnGroups).not.toContain('support_portal')
    expect(state.columnGroups).toContain('request')
  })

  it('columnGroups shows only support_portal when portal login', async () => {
    mockAuthStore.isPortalLogin = true
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getSupportedNotifications()
    expect(state.columnGroups).toContain('support_portal')
    expect(state.columnGroups).not.toContain('request')
    mockAuthStore.isPortalLogin = false
  })

  it('changeSelectedColumn adds notification type when selected', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.availableNotification = []
    state.changeSelectedColumn(true, { webNotificationType: 'new_type' })
    expect(state.availableNotification).toContain('new_type')
  })

  it('changeSelectedColumn removes notification type when deselected', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.availableNotification = ['type_a', 'type_b']
    state.changeSelectedColumn(false, { webNotificationType: 'type_a' })
    expect(state.availableNotification).not.toContain('type_a')
    expect(state.availableNotification).toContain('type_b')
  })

  it('handleSubmit calls updatePreference with availableNotification', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.availableNotification = ['type_1', 'type_2']
    await state.handleSubmit()
    expect(mockUpdatePreference).toHaveBeenCalledWith({
      webNotificationPrefs: ['type_1', 'type_2'],
    })
  })

  it('handleSubmit closes drawer after update', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    await state.handleSubmit()
    expect(state.isOpen).toBe(false)
  })

  it('handleToggleNotifications calls updatePreference with toggled value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleToggleNotifications()
    expect(mockUpdatePreference).toHaveBeenCalledWith({
      showUiNotification: false,
    })
  })

  it('hasRequestModule is true when request in availableModules', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.hasRequestModule).toBe(true)
  })

  it('hasReleaseModule is false when release not in availableModules', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.hasReleaseModule).toBe(false)
  })

  it('reports problem, change and asset module licence flags', () => {
    const state = mountComp().vm.$.setupState
    expect(state.hasProblemModule).toBe(true)
    expect(state.hasChangeModule).toBe(true)
    expect(state.hasAssetModule).toBe(false)
  })

  describe('rendered drawer', () => {
    const stubs = {
      FlotoDrawer: {
        name: 'FlotoDrawer',
        props: ['open'],
        emits: ['hide'],
        template:
          '<div class="drawer"><slot name="trigger" /><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
      },
      MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      FlotoAnchorLink: {
        name: 'FlotoAnchorLink',
        emits: ['click'],
        template: '<a class="anchor" @click="$emit(\'click\')"><slot /></a>',
      },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        template: '<button @click="$emit(\'click\')"><slot /></button>',
      },
    }
    const mountDrawer = () => mount(NotificationSetting, { global: { stubs } })

    beforeEach(() => {
      mockAuthStore.isPortalLogin = false
      mockPreferenceStore.webNotificationPrefs = ['request_created']
    })

    it('clicking the cog opens the drawer and lists the notification checkboxes', async () => {
      const wrapper = mountDrawer()
      await wrapper.find('.anchor').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Request Created'))
      expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
      expect(wrapper.text()).not.toContain('Portal Request')
      const box = wrapper.findComponent({ name: 'MCheckbox' })
      expect(box.attributes('checked')).toBe('true')
    })

    it('shows only the portal group for a portal login', async () => {
      mockAuthStore.isPortalLogin = true
      const wrapper = mountDrawer()
      await wrapper.find('.anchor').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Portal Request'))
      expect(wrapper.text()).not.toContain('Request Created')
    })

    it('checkbox change toggles the notification and update persists the selection', async () => {
      const wrapper = mountDrawer()
      await wrapper.find('.anchor').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Request Created'))
      wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', false)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.availableNotification).toEqual([])
      wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
      await wrapper.vm.$nextTick()
      await wrapper.findAll('button')[0].trigger('click')
      expect(mockUpdatePreference).toHaveBeenCalledWith({
        webNotificationPrefs: ['request_created'],
      })
      await vi.waitFor(() => expect(wrapper.vm.$.setupState.isOpen).toBe(false))
    })

    it('close button hides the drawer', async () => {
      const wrapper = mountDrawer()
      await wrapper.find('.anchor').trigger('click')
      await wrapper.findAll('button')[1].trigger('click')
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    })

    it('the switch toggles the on-screen notification preference', async () => {
      const wrapper = mountDrawer()
      const sw = wrapper.findComponent({ name: 'MSwitch' })
      expect(sw.attributes('checked')).toBe('true')
      sw.vm.$emit('change')
      expect(mockUpdatePreference).toHaveBeenCalledWith({ showUiNotification: false })
    })
  })
})
