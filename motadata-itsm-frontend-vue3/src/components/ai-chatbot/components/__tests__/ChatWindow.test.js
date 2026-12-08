import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('../../utils/websocket-helpers', () => ({
  sendAgentInitToWebSocket: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../ChatBody.vue', () => ({
  default: {
    name: 'ChatBody',
    props: ['showSessionHistory', 'isStreaming'],
    template: '<div class="stub-chat-body" />',
  },
}))

vi.mock('../ChatHeader.vue', () => ({
  default: {
    name: 'ChatHeader',
    props: ['title', 'isMinimized', 'isStreaming', 'isPanelMode'],
    template: '<div class="stub-chat-header" />',
  },
}))

import ChatWindow from '../ChatWindow.vue'

describe('ChatWindow', () => {
  function mountCmp(props = {}, aiChatOverrides = {}) {
    const aiChat = createMockAiChat({
      isOpen: ref(true),
      ...aiChatOverrides,
    })
    return mount(ChatWindow, {
      props,
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
        stubs: {
          Teleport: { template: '<div class="stub-teleport"><slot /></div>' },
          Transition: { template: '<div class="stub-transition"><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows chat window when isOpen is true', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.stub-chat-header').exists()).toBe(true)
    expect(wrapper.find('.stub-chat-body').exists()).toBe(true)
  })

  it('does not show chat window when isOpen is false', () => {
    const wrapper = mountCmp({}, { isOpen: ref(false) })
    expect(wrapper.find('.stub-chat-header').exists()).toBe(false)
  })

  it('accepts title prop', () => {
    const wrapper = mountCmp({ title: 'Test Bot' })
    expect(wrapper.exists()).toBe(true)
  })
})
