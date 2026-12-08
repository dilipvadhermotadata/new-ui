import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Test User' },
  }),
}))

const mockClearOldAndCreateNewChatSessionApi = vi.fn()
vi.mock('../../chat-api', () => ({
  clearOldAndCreateNewChatSessionApi: (...args) =>
    mockClearOldAndCreateNewChatSessionApi(...args),
}))

vi.mock('../ai-bot-landing.vue', () => ({
  default: {
    name: 'AIBotLanding',
    template: '<div class="stub-landing"><slot /></div>',
    emits: ['start-chat', 'view-conversation'],
  },
}))

vi.mock('../ai-bot-chat-box.vue', () => ({
  default: {
    name: 'AIBotChatBox',
    template: '<div class="stub-chatbox"><slot /></div>',
    props: ['room', 'defaultUnreadCount', 'defaultVisible', 'canMinimize', 'defaultMessages', 'owner', 'chatConfig'],
    emits: ['on-minimize', 'back-to-landing', 'start-new-conversation'],
  },
}))

import AIBot from '../ai-bot.vue'

const mountComp = (props = {}) =>
  mount(AIBot, {
    props: {
      ongoingChat: false,
      channel: {},
      historyMessages: [],
      chatConfig: {},
      ...props,
    },
  })

describe('AIBot', () => {
  beforeEach(() => {
    mockClearOldAndCreateNewChatSessionApi.mockReset()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct prop defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('ongoingChat')).toBe(false)
    expect(wrapper.props('channel')).toEqual({})
    expect(wrapper.props('historyMessages')).toEqual([])
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('showChatBox initializes as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showChatBox).toBe(true)
  })

  it('room initializes from channel prop', () => {
    const channel = { id: 42, name: 'test-room' }
    const wrapper = mountComp({ channel })
    const state = wrapper.vm.$.setupState
    expect(state.room).toEqual(channel)
  })

  it('defaultMessages initializes from historyMessages prop', () => {
    const msgs = [{ id: 1, message: 'hi' }]
    const wrapper = mountComp({ historyMessages: msgs })
    const state = wrapper.vm.$.setupState
    expect(state.defaultMessages).toEqual(msgs)
  })

  it('renderCount initializes as 1', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('user computed returns user from auth store', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.user).toEqual({ id: 1, name: 'Test User' })
  })

  it('startChat sets showChatBox to true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showChatBox = false
    state.startChat()
    expect(state.showChatBox).toBe(true)
  })

  it('shows AIBotChatBox when showChatBox is true', () => {
    const wrapper = mountComp()
    expect(wrapper.findComponent({ name: 'AIBotChatBox' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AIBotLanding' }).exists()).toBe(false)
  })

  it('shows AIBotLanding when showChatBox is false', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showChatBox = false
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AIBotLanding' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AIBotChatBox' }).exists()).toBe(false)
  })

  it('handleStartNewConversation calls API and updates state', async () => {
    const apiData = {
      channel: { id: 99 },
      history: [{ id: 2, message: 'bot msg' }],
    }
    mockClearOldAndCreateNewChatSessionApi.mockResolvedValue(apiData)

    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleStartNewConversation()

    expect(mockClearOldAndCreateNewChatSessionApi).toHaveBeenCalled()
    expect(state.room).toEqual({ id: 99 })
    expect(state.showChatBox).toBe(true)
    expect(wrapper.emitted('start-new-conversation')).toBeTruthy()
    expect(wrapper.emitted('start-new-conversation')[0][0]).toEqual(apiData)
  })

  it('handleStartNewConversation handles API error gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockClearOldAndCreateNewChatSessionApi.mockRejectedValue(new Error('fail'))

    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleStartNewConversation()

    expect(consoleSpy).toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})
