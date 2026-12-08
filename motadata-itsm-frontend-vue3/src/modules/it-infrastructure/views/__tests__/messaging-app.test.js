import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('./ai-bot/telegram-app-config.vue', () => ({
  default: { name: 'TelegramAppConfig', template: '<div />' },
}))

vi.mock('./ai-bot/messaging-app-whatsapp-app-config.vue', () => ({
  default: { name: 'MessagingAppWhatsAppConfig', template: '<div />' },
}))

vi.mock('./ai-bot/messenger-app-config.vue', () => ({
  default: { name: 'MessengerAppConfig', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MessagingApp from '../messaging-app.vue'

const stubs = {
  AdminPage: true,
  FlotoFixedView: true,
  MTab: true,
  MTabPane: true,
  FlotoScrollView: true,
  TelegramAppConfig: true,
  MessagingAppWhatsAppConfig: true,
  MessengerAppConfig: true,
}

describe('MessagingApp', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MessagingApp, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults currentTab to telegram', () => {
    const wrapper = shallowMount(MessagingApp, { global: { stubs } })
    expect(wrapper.vm.currentTab).toBe('telegram')
  })

  it('contains AdminPage wrapper', () => {
    const wrapper = shallowMount(MessagingApp, { global: { stubs } })
    expect(wrapper.html()).toContain('admin-page-stub')
  })

  it('contains FlotoFixedView', () => {
    const wrapper = shallowMount(MessagingApp, { global: { stubs } })
    expect(wrapper.html()).toContain('floto-fixed-view-stub')
  })
})
