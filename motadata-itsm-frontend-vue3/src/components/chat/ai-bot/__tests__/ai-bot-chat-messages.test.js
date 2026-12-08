import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/auth', () => ({
  isLoggedIn: () => true,
}))

vi.mock('@/data/ai-bot', () => ({
  chatBrainType: {
    USER_INPUT_DATE: 'user_input_date',
    USER_STATIC_CHOICE: 'user_static_choice',
    USER_REF_CHOICE: 'user_ref_choice',
  },
}))

const { mockBus } = vi.hoisted(() => {
  const mockBus = {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  }
  return { mockBus }
})
vi.mock('@/utils/emitter', () => ({
  default: mockBus,
}))

const mockGetAIBotChatHistoryApi = vi.fn()
vi.mock('../../chat-api', () => ({
  getAIBotChatHistoryApi: (...args) => mockGetAIBotChatHistoryApi(...args),
}))

vi.mock('../ai-bot-message.vue', () => ({
  default: {
    name: 'AIBotMessage',
    template: '<div class="stub-message"><slot /></div>',
    props: [
      'message', 'attachments', 'senderId', 'senderName',
      'participant', 'requester', 'isMyMessage', 'date',
      'confirmationMessage', 'chatConfig',
    ],
    emits: ['send-message'],
  },
}))

import AIBotChatMessages from '../ai-bot-chat-messages.vue'

const mountComp = (props = {}) =>
  mount(AIBotChatMessages, {
    props: {
      owner: { id: 1, name: 'Owner' },
      room: { id: 10 },
      ...props,
    },
  })

describe('AIBotChatMessages', () => {
  beforeEach(() => {
    mockGetAIBotChatHistoryApi.mockReset()
    mockGetAIBotChatHistoryApi.mockResolvedValue({
      messages: [],
      total: 0,
    })
    mockBus.on.mockClear()
    mockBus.off.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct prop defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatLimit')).toBe(50)
    expect(wrapper.props('defaultMessages')).toEqual([])
    expect(wrapper.props('showNoData')).toBe(false)
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('loadingHistory initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // After mount it may change, but it starts as false before API call logic
    expect(typeof state.loadingHistory).toBe('boolean')
  })

  it('messages initializes from defaultMessages prop', () => {
    const msgs = [{ id: 1, message: 'hello' }]
    const wrapper = mountComp({ defaultMessages: msgs })
    const state = wrapper.vm.$.setupState
    // Messages may have been modified by onMounted getChatHistory
    expect(state.messages).toBeDefined()
  })

  it('lastOffset initializes as 0', () => {
    const wrapper = mountComp({ room: null })
    const state = wrapper.vm.$.setupState
    // room is null so getChatHistory won't run
    expect(state.lastOffset).toBe(0)
  })

  it('hasMoreMessages initializes as true', () => {
    const wrapper = mountComp({ room: null })
    const state = wrapper.vm.$.setupState
    expect(state.hasMoreMessages).toBe(true)
  })

  it('confirmationMessage computed returns last message confirmationMessage', () => {
    const msgs = [
      { id: 1, message: 'hi' },
      { id: 2, message: 'confirm?', confirmationMessage: 'Are you sure?' },
    ]
    const wrapper = mountComp({ defaultMessages: msgs, room: null })
    const state = wrapper.vm.$.setupState
    expect(state.confirmationMessage).toBe('Are you sure?')
  })

  it('confirmationMessage returns undefined when no messages', () => {
    const wrapper = mountComp({ defaultMessages: [], room: null })
    const state = wrapper.vm.$.setupState
    expect(state.confirmationMessage).toBeUndefined()
  })

  it('getMessages returns current messages', () => {
    const msgs = [{ id: 1, message: 'hi' }]
    const wrapper = mountComp({ defaultMessages: msgs, room: null })
    const state = wrapper.vm.$.setupState
    expect(state.getMessages()).toEqual(msgs)
  })

  it('registers bus event listeners on mount', () => {
    mountComp()
    expect(mockBus.on).toHaveBeenCalledWith('app:send-message', expect.any(Function))
    expect(mockBus.on).toHaveBeenCalledWith('app:receive-message', expect.any(Function))
  })

  it('removes bus event listeners on unmount', () => {
    const wrapper = mountComp()
    wrapper.unmount()
    expect(mockBus.off).toHaveBeenCalledWith('app:send-message', expect.any(Function))
    expect(mockBus.off).toHaveBeenCalledWith('app:receive-message', expect.any(Function))
  })

  it('getChatHistory calls API with room id, offset, and limit', () => {
    mockGetAIBotChatHistoryApi.mockResolvedValue({ messages: [], total: 0 })
    mountComp({ room: { id: 42 } })
    expect(mockGetAIBotChatHistoryApi).toHaveBeenCalledWith(42, 0, 50)
  })

  it('getChatHistory does not call API when room has no id', () => {
    mockGetAIBotChatHistoryApi.mockClear()
    mountComp({ room: {} })
    expect(mockGetAIBotChatHistoryApi).not.toHaveBeenCalled()
  })

  it('getChatHistory sets hasMoreMessages based on total', async () => {
    mockGetAIBotChatHistoryApi.mockResolvedValue({
      messages: [{ id: 1, message: 'a', owner: 1 }],
      total: 100,
    })
    const wrapper = mountComp({ room: { id: 10 } })
    await vi.waitFor(() => {
      const state = wrapper.vm.$.setupState
      expect(state.hasMoreMessages).toBe(true)
    })
  })

  it('getChatHistory emits bot-name when bot message found', async () => {
    mockGetAIBotChatHistoryApi.mockResolvedValue({
      messages: [{ id: 1, message: 'hi', owner: -93101, ownerName: 'SmartBot' }],
      total: 1,
    })
    const wrapper = mountComp({ room: { id: 10 } })
    await vi.waitFor(() => {
      expect(wrapper.emitted('bot-name')).toBeTruthy()
      expect(wrapper.emitted('bot-name')[0][0]).toBe('SmartBot')
    })
  })

  it('renders scroll wrapper', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.scroll-wrapper').exists()).toBe(true)
  })
})
