import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/modules/it-infrastructure/it-infrastructure-api', () => ({
  getChatConfigApi: vi.fn(() =>
    Promise.resolve({ botSupport: false, greetingStoryId: null, fallbackStoryId: null })
  ),
  updateChatConfigApi: vi.fn(() =>
    Promise.resolve({ botSupport: true })
  ),
  getApplicableActionTypeDataApi: vi.fn(() =>
    Promise.resolve({ web: [1, 2], facebook_messenger: [3], whatsapp: [4] })
  ),
}))

import { shallowMount } from '@vue/test-utils'
import SettingsDrawer from '../settings-drawer.vue'
import {
  getChatConfigApi,
  updateChatConfigApi,
  getApplicableActionTypeDataApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'

const defaultProps = {
  items: [
    { id: 1, name: 'Flow A' },
    { id: 2, name: 'Flow B' },
  ],
}

describe('SettingsDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('trigger opens drawer and fetches config', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    wrapper.vm.trigger()
    vi.advanceTimersByTime(500)
    await Promise.resolve()
    expect(getChatConfigApi).toHaveBeenCalled()
    expect(getApplicableActionTypeDataApi).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls updateChatConfigApi and closes drawer', async () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.formData = { botSupport: true }
    wrapper.vm.handleSubmit()
    expect(updateChatConfigApi).toHaveBeenCalledWith({ botSupport: true })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('getValue maps facebook_messenger to messengerFallbackStoryId', () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.getValue('facebook_messenger')).toBe('messengerFallbackStoryId')
  })

  it('getValue maps whatsapp to whatsAppFallbackStoryId', () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.getValue('whatsapp')).toBe('whatsAppFallbackStoryId')
  })

  it('getValue maps google_chat to googleChatFallbackStoryId', () => {
    const wrapper = shallowMount(SettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.getValue('google_chat')).toBe('googleChatFallbackStoryId')
  })
})
