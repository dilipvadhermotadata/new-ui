import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

const mockGetMessengerAppConfigSettingsApi = vi.fn()
const mockUpdateMessengerAppConfigSettingsApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getMessengerAppConfigSettingsApi: (...args) => mockGetMessengerAppConfigSettingsApi(...args),
  updateMessengerAppConfigSettingsApi: (...args) =>
    mockUpdateMessengerAppConfigSettingsApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MessengerAppConfigSettingsDrawer from '../messenger-app-config-settings-drawer.vue'

describe('MessengerAppConfigSettingsDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockGetMessengerAppConfigSettingsApi.mockResolvedValue({ accessToken: 'token-abc' })
    mockUpdateMessengerAppConfigSettingsApi.mockResolvedValue({ accessToken: 'updated-token' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name MessengerAppConfigSettingsDrawer', () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    expect(wrapper.vm.$options.name).toBe('MessengerAppConfigSettingsDrawer')
  })

  it('initializes isDrawerOpen to false', () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('trigger() calls getMessengerAppConfigSettingsApi and sets formData', async () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    wrapper.vm.$.setupState.trigger()
    await flushPromises()
    expect(mockGetMessengerAppConfigSettingsApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.formData).toEqual({ accessToken: 'token-abc' })
  })

  it('trigger() opens drawer after timeout', async () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('cancelAction() closes the drawer', () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.cancelAction()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleSubmit() calls updateMessengerAppConfigSettingsApi and closes drawer once the save resolves', async () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateMessengerAppConfigSettingsApi).toHaveBeenCalledWith(
      wrapper.vm.$.setupState.formData
    )
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleSubmit() updates formData with response', async () => {
    const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData).toEqual({ accessToken: 'updated-token' })
  })

  describe('processing state / no premature close (TFS-46134)', () => {
    it('sets processing true immediately and keeps the drawer open until the save resolves', async () => {
      const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
      wrapper.vm.$.setupState.isDrawerOpen = true
      wrapper.vm.$.setupState.handleSubmit()

      expect(wrapper.vm.$.setupState.processing).toBe(true)
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)

      await flushPromises()

      expect(wrapper.vm.$.setupState.processing).toBe(false)
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })

    it('clears processing even when the save fails, without throwing', async () => {
      mockUpdateMessengerAppConfigSettingsApi.mockRejectedValueOnce(new Error('save failed'))
      const wrapper = shallowMount(MessengerAppConfigSettingsDrawer)
      wrapper.vm.$.setupState.isDrawerOpen = true

      await expect(wrapper.vm.$.setupState.handleSubmit()).rejects.toThrow('save failed')

      expect(wrapper.vm.$.setupState.processing).toBe(false)
      // Drawer stays open on failure so the user can retry — only a successful save closes it.
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
    })
  })
})
