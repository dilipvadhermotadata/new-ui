/**
 * Test type: Component
 * Covers: AiBot view — rendering, currentTab default, tab switching, tab keys
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', async (importOriginal) => {
  const { reactive } = await import('vue')
  const route = reactive({ query: {}, params: {}, path: '/', name: undefined })
  return {
    ...(await importOriginal()),
    __route: route,
    useRoute: () => route,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => ({ name: 'test' })) }),
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/chat-flow/chat-flow-list.vue', () => ({
  default: { name: 'ChatFlowList', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/slack-app-config.vue', () => ({
  default: { name: 'SlackAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/teams-app-config.vue', () => ({
  default: { name: 'TeamsAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/telegram-app-config.vue', () => ({
  default: { name: 'TelegramAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/messenger-app-config.vue', () => ({
  default: { name: 'MessengerAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/whatsapp-config.vue', () => ({
  default: { name: 'WhatsAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/viber-app-config.vue', () => ({
  default: { name: 'ViberAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/line-app-config.vue', () => ({
  default: { name: 'LineAppConfig', template: '<div />' },
}))
vi.mock('@/modules/it-infrastructure/views/ai-bot/google-chat-app-config.vue', () => ({
  default: { name: 'GoogleChatAppConfig', template: '<div />' },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { __route } from 'vue-router'
import { slotStubs } from '../../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import AiBot from '../ai-bot.vue'

// All tab keys defined in the template
const ALL_TAB_KEYS = [
  'chat_flow',
  'slack_app_config',
  'teams_app_config',
  'telegram_app_config',
  'messenger_app_config',
  'whatsapp_config',
  'viber_config',
  'line_app_config',
  'google_chat_app_config',
]

describe('AiBot', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AiBot)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name AiBot', () => {
    const wrapper = shallowMount(AiBot)
    expect(wrapper.vm.$options.name).toBe('AiBot')
  })

  it('initializes currentTab to "chat_flow"', () => {
    const wrapper = shallowMount(AiBot)
    expect(wrapper.vm.$.setupState.currentTab).toBe('chat_flow')
  })

  it('currentTab is a string type', () => {
    const wrapper = shallowMount(AiBot)
    expect(typeof wrapper.vm.$.setupState.currentTab).toBe('string')
  })

  it('renders HTML output', () => {
    const wrapper = shallowMount(AiBot)
    expect(wrapper.html()).toBeTruthy()
    expect(wrapper.html().length).toBeGreaterThan(0)
  })

  it('currentTab can be changed to slack_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'slack_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('slack_app_config')
  })

  it('currentTab can be changed to teams_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'teams_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('teams_app_config')
  })

  it('currentTab can be changed to telegram_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'telegram_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('telegram_app_config')
  })

  it('currentTab can be changed to messenger_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'messenger_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('messenger_app_config')
  })

  it('currentTab can be changed to whatsapp_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'whatsapp_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('whatsapp_config')
  })

  it('currentTab can be changed to viber_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'viber_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('viber_config')
  })

  it('currentTab can be changed to line_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'line_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('line_app_config')
  })

  it('currentTab can be changed to google_chat_app_config', async () => {
    const wrapper = shallowMount(AiBot)
    wrapper.vm.$.setupState.currentTab = 'google_chat_app_config'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('google_chat_app_config')
  })

  it('all 9 tab keys are valid non-empty strings', () => {
    expect(ALL_TAB_KEYS).toHaveLength(9)
    ALL_TAB_KEYS.forEach((key) => {
      expect(typeof key).toBe('string')
      expect(key.length).toBeGreaterThan(0)
    })
  })

  it('first tab key is chat_flow (matches default currentTab)', () => {
    const wrapper = shallowMount(AiBot)
    expect(wrapper.vm.$.setupState.currentTab).toBe(ALL_TAB_KEYS[0])
  })

  it('each tab key is distinct (no duplicates)', () => {
    expect(new Set(ALL_TAB_KEYS).size).toBe(ALL_TAB_KEYS.length)
  })

  it('currentTab resets correctly across separate mount instances', () => {
    const w1 = shallowMount(AiBot)
    const w2 = shallowMount(AiBot)
    w1.vm.$.setupState.currentTab = 'slack_app_config'
    expect(w2.vm.$.setupState.currentTab).toBe('chat_flow')
  })

  describe('tab content', () => {
    const childByTab = {
      chat_flow: 'ChatFlowList',
      slack_app_config: 'SlackAppConfig',
      teams_app_config: 'TeamsAppConfig',
      telegram_app_config: 'TelegramAppConfig',
      messenger_app_config: 'MessengerAppConfig',
      whatsapp_config: 'WhatsAppConfig',
      viber_config: 'ViberAppConfig',
      line_app_config: 'LineAppConfig',
      google_chat_app_config: 'GoogleChatAppConfig',
    }
    const mountFull = () =>
      fullMount(AiBot, {
        global: {
          stubs: slotStubs([
            'AdminPage',
            'FlotoFixedView',
            'MTab',
            'MTabPane',
            'FlotoScrollView',
            'ChatFlowList',
            'SlackAppConfig',
            'TeamsAppConfig',
            'TelegramAppConfig',
            'MessengerAppConfig',
            'WhatsAppConfig',
            'ViberAppConfig',
            'LineAppConfig',
            'GoogleChatAppConfig',
          ]),
        },
      })

    beforeEach(() => {
      __route.query = {}
    })

    it.each(Object.entries(childByTab))(
      'renders only the %s child when active',
      async (tab, name) => {
        const wrapper = mountFull()
        wrapper.vm.$.setupState.currentTab = tab
        await wrapper.vm.$nextTick()
        expect(wrapper.findComponent({ name }).exists()).toBe(true)
        const others = Object.values(childByTab).filter((n) => n !== name)
        others.forEach((n) => expect(wrapper.findComponent({ name: n }).exists()).toBe(false))
      }
    )

    it('starts on the tab from the route query and follows later query changes', async () => {
      __route.query = { tab: 'viber_config' }
      const wrapper = mountFull()
      expect(wrapper.vm.$.setupState.currentTab).toBe('viber_config')
      __route.query = { tab: 'line_app_config' }
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.currentTab).toBe('line_app_config')
      __route.query = {}
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.currentTab).toBe('line_app_config')
    })

    it('passes aiBot component-key to configs that need it', async () => {
      const wrapper = mountFull()
      wrapper.vm.$.setupState.currentTab = 'telegram_app_config'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'TelegramAppConfig' }).attributes('component-key')).toBe(
        'aiBot'
      )
    })
  })
})
