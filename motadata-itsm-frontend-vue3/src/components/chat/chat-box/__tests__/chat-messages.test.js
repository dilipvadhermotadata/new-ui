import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    loggedIn: true,
    isPortalLogin: false,
  }),
}))

vi.mock('../../chat-api', () => ({
  getChatHistoryApi: vi.fn().mockResolvedValue({ messages: [], total: 0 }),
}))

// Stub Message child component
vi.mock('../message.vue', () => ({
  default: {
    name: 'Message',
    props: [
      'message',
      'attachments',
      'senderId',
      'participant',
      'requester',
      'isMyMessage',
      'date',
      'chatConfig',
    ],
    template: '<div class="mock-message">{{ message?.message }}</div>',
  },
}))

import ChatMessages from '../chat-messages.vue'

const defaultProps = {
  owner: { id: 1, name: 'Owner' },
  room: { id: 'room1' },
}

const mountComp = (props = {}) =>
  mount(ChatMessages, {
    props: { ...defaultProps, ...props },
  })

describe('ChatMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('chatLimit defaults to 50', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatLimit')).toBe(50)
  })

  it('defaultMessages defaults to empty array', () => {
    const wrapper = mountComp()
    expect(wrapper.props('defaultMessages')).toEqual([])
  })

  it('chatConfig defaults to empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('showNoData defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('showNoData')).toBe(false)
  })

  it('messages initializes from defaultMessages', () => {
    const wrapper = mountComp({
      defaultMessages: [{ id: 'd1', message: 'hi' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.messages).toEqual([{ id: 'd1', message: 'hi' }])
  })

  it('loadingHistory settles to false after mount', async () => {
    const wrapper = mountComp()
    await vi.waitFor(() => {
      const state = wrapper.vm.$.setupState
      expect(state.loadingHistory).toBe(false)
    })
  })

  it('hasMoreMessages initializes as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.hasMoreMessages).toBe(true)
  })

  it('exposes getMessages, resetScrollToBottom, and scrollToBottom', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.getMessages).toBe('function')
    expect(typeof wrapper.vm.resetScrollToBottom).toBe('function')
    expect(typeof wrapper.vm.scrollToBottom).toBe('function')
  })

  it('getMessages returns current messages list', () => {
    const wrapper = mountComp({
      defaultMessages: [{ id: 'd1', message: 'hi' }],
    })
    expect(wrapper.vm.getMessages()).toEqual([{ id: 'd1', message: 'hi' }])
  })

  it('eventPrefix defaults to empty string', () => {
    const wrapper = mountComp()
    expect(wrapper.props('eventPrefix')).toBe('')
  })
})
