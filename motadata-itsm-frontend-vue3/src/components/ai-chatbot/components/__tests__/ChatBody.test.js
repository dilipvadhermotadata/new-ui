import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../ChatInput.vue', () => ({
  default: {
    name: 'ChatInput',
    props: ['disabled', 'isStreaming'],
    template: '<div class="stub-chat-input" />',
  },
}))

vi.mock('../MessageList.vue', () => ({
  default: {
    name: 'MessageList',
    template: '<div class="stub-message-list" />',
  },
}))

vi.mock('../SessionHistory.vue', () => ({
  default: {
    name: 'SessionHistory',
    props: ['visible'],
    template: '<div class="stub-session-history" />',
  },
}))

import ChatBody from '../ChatBody.vue'

describe('ChatBody', () => {
  function mountCmp(props = {}) {
    const aiChat = createMockAiChat()
    return mount(ChatBody, {
      props,
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
        stubs: {
          Transition: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MessageList', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.stub-message-list').exists()).toBe(true)
  })

  it('renders ChatInput', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.stub-chat-input').exists()).toBe(true)
  })

  it('does not show session history by default', () => {
    const wrapper = mountCmp({ showSessionHistory: false })
    expect(wrapper.find('.stub-session-history').exists()).toBe(false)
  })

  it('shows session history when prop is true', () => {
    const wrapper = mountCmp({ showSessionHistory: true })
    expect(wrapper.find('.stub-session-history').exists()).toBe(true)
  })

  it('exposes focus method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.focus).toBe('function')
  })
})
