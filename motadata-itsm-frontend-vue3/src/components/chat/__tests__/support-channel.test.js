import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: () => true,
}))

vi.mock('lodash/reverse', () => ({
  default: (arr) => [...arr].reverse(),
}))

vi.mock('../chat-api', () => ({
  getRequesterChatSessionApi: vi.fn().mockResolvedValue({ status: 'ai_bot' }),
  createRequesterChatSessionApi: vi.fn().mockResolvedValue({ channel: {}, history: [] }),
  clearOldAndCreateNewChatSessionApi: vi.fn().mockResolvedValue({ channel: {}, history: [] }),
  guestUserChatWithTechnicianCreateNewChatSessionApi: vi.fn().mockResolvedValue({}),
}))

// Stub child components
vi.mock('../human-support-channel.vue', () => ({
  default: {
    name: 'HumanSupportChannel',
    props: ['guestUserChannel', 'socketPath'],
    template: '<div class="mock-human-support"></div>',
    methods: { handleShowBox: vi.fn() },
  },
}))

vi.mock('../ai-bot/ai-bot-support-channel.vue', () => ({
  default: {
    name: 'AIBotSupportChannel',
    props: ['ongoingChat', 'channel', 'historyMessages', 'missedChat', 'chatConfig'],
    emits: ['start-new-conversation'],
    template: '<div class="mock-ai-bot"></div>',
  },
}))

import SupportChannel from '../support-channel.vue'

const mountComp = (props = {}, chatConfigValue = {}) =>
  mount(SupportChannel, {
    props: {
      socketPath: '/chat/socket',
      ...props,
    },
    global: {
      provide: {
        chatConfig: ref(chatConfigValue),
      },
    },
  })

describe('SupportChannel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('chatBoxWidth defaults to 305', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatBoxWidth')).toBe(305)
  })

  it('isSupportChannelActive starts false when config not enabled', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isSupportChannelActive).toBe(false)
  })

  it('channel initializes as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.channel).toEqual({})
  })

  it('defaultMessages initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultMessages).toEqual([])
  })

  it('missedChat initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.missedChat).toBe(false)
  })

  it('aiBotSupport computed returns chatConfig.botSupport', () => {
    const wrapper = mountComp({}, { enabled: true, botSupport: true })
    const state = wrapper.vm.$.setupState
    expect(state.aiBotSupport).toBe(true)
  })

  it('humanChatSupport computed returns chatConfig.enabled', () => {
    const wrapper = mountComp({}, { enabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.humanChatSupport).toBe(true)
  })

  it('handleStartNewConversation updates channel and defaultMessages', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleStartNewConversation({
      channel: { id: 'ch1' },
      history: [{ id: 'm1' }, { id: 'm2' }],
    })
    expect(state.channel).toEqual({ id: 'ch1' })
    expect(state.defaultMessages).toEqual([{ id: 'm2' }, { id: 'm1' }])
  })

  it('exposes handleStartNewConversation, getCurrentChannel, handleTransferToTechnician', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.handleStartNewConversation).toBe('function')
    expect(typeof wrapper.vm.getCurrentChannel).toBe('function')
    expect(typeof wrapper.vm.handleTransferToTechnician).toBe('function')
  })

  it('becomes active when config is enabled', async () => {
    const wrapper = mountComp({}, { enabled: true })
    // After the watcher triggers buildContainer, isSupportChannelActive should be true
    const state = wrapper.vm.$.setupState
    expect(state.isSupportChannelActive).toBe(true)
  })
})
