import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/utils/date', () => ({
  formatRelativeDate: () => 'Today',
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('@/components/ai/ai-gradient-icon.vue', () => ({
  default: {
    name: 'AiGradientIcon',
    props: ['name'],
    template: '<span class="stub-ai-icon" />',
  },
}))

vi.mock('../messages/AssistantMessage.vue', () => ({
  default: { name: 'AssistantMessage', props: ['message', 'showAvatar'], template: '<div />' },
}))
vi.mock('../messages/StreamingMessage.vue', () => ({
  default: {
    name: 'StreamingMessage',
    props: ['message', 'showAvatar'],
    template: '<div class="stub-streaming" />',
  },
}))
vi.mock('../messages/SystemMessage.vue', () => ({
  default: { name: 'SystemMessage', template: '<div />' },
}))
vi.mock('../messages/ToolCallMessage.vue', () => ({
  default: { name: 'ToolCallMessage', template: '<div />' },
}))
vi.mock('../messages/UserMessage.vue', () => ({
  default: { name: 'UserMessage', template: '<div />' },
}))
vi.mock('../messages/WelcomeMessage.vue', () => ({
  default: {
    name: 'WelcomeMessage',
    props: ['agent', 'isTeam'],
    template: '<div class="stub-welcome" />',
  },
}))
vi.mock('../messages/ToolCallGroup.vue', () => ({
  default: { name: 'ToolCallGroup', template: '<div />' },
}))
vi.mock('../messages/ToolResultMessage.vue', () => ({
  default: { name: 'ToolResultMessage', template: '<div />' },
}))
vi.mock('../messages/ElicitationMessage.vue', () => ({
  default: {
    name: 'ElicitationMessage',
    props: ['request'],
    template: '<div class="stub-elicitation" />',
  },
}))

import MessageList from '../MessageList.vue'

describe('MessageList', () => {
  function mountCmp(aiChatOverrides = {}) {
    const aiChat = createMockAiChat(aiChatOverrides)
    return mount(MessageList, {
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
        stubs: {
          Transition: { template: '<div><slot /></div>' },
          TransitionGroup: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows fallback welcome when no messages and no selectedAgent', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('chat_welcome_title')
    expect(wrapper.text()).toContain('chat_welcome_subtitle')
  })

  it('shows WelcomeMessage when selectedAgent exists and no messages', () => {
    const wrapper = mountCmp({
      selectedAgent: ref({ name: 'Bot', welcomeMessage: 'Hi', suggestedActions: [] }),
    })
    expect(wrapper.find('.stub-welcome').exists()).toBe(true)
  })

  it('does not show welcome when messages exist', () => {
    const wrapper = mountCmp({
      sortedMessages: ref([
        { id: '1', role: 'user', type: 'text', content: 'Hello', timestamp: Date.now() },
      ]),
    })
    expect(wrapper.text()).not.toContain('chat_welcome_title')
  })

  it('shows streaming message when isStreaming is true', () => {
    const wrapper = mountCmp({
      isStreaming: ref(true),
      currentStreamingMessage: ref({ content: 'typing...', id: 'stream-1' }),
    })
    expect(wrapper.find('.stub-streaming').exists()).toBe(true)
  })

  it('draws no reasoning group for an answered ask_user question, and the reply keeps the avatar', () => {
    const question = {
      id: 'r1',
      tool_execution: {
        tool_name: 'ask_user',
        user_feedback_schema: [{ question: 'Which module?' }],
      },
    }
    const wrapper = mountCmp({
      sortedMessages: ref([
        { id: '1', role: 'user', type: 'text', content: 'ask me', timestamp: 1 },
        {
          id: '2',
          role: 'assistant',
          type: 'paused_run',
          timestamp: 2,
          metadata: { requirements: [question], decisions: [{ id: 'r1' }] },
        },
        { id: '3', role: 'assistant', type: 'text', content: 'You picked Change.', timestamp: 3 },
      ]),
    })
    expect(wrapper.findComponent({ name: 'ToolCallGroup' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'AssistantMessage' }).props('showAvatar')).toBe(true)
  })
})
