import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('../AgentTeamPicker.vue', () => ({
  default: {
    name: 'AgentTeamPicker',
    props: ['modelValue', 'selectedType'],
    template: '<div class="stub-agent-picker" />',
  },
}))

import ChatInput from '../ChatInput.vue'

describe('ChatInput', () => {
  function mountCmp(props = {}, aiChatOverrides = {}) {
    const aiChat = createMockAiChat({
      selectedAgentUuid: ref('test-uuid'),
      agentInitReady: ref(true),
      ...aiChatOverrides,
    })
    return mount(ChatInput, {
      props,
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a textarea', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('shows AI warning message', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('ai_warning_message')
  })

  it('textarea is disabled when disabled prop is true', () => {
    const wrapper = mountCmp({ disabled: true })
    expect(wrapper.find('textarea').element.disabled).toBe(true)
  })

  it('textarea is disabled when isStreaming is true', () => {
    const wrapper = mountCmp({ isStreaming: true })
    expect(wrapper.find('textarea').element.disabled).toBe(true)
  })

  it('renders AgentTeamPicker', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('.stub-agent-picker').exists()).toBe(true)
  })

  it('exposes focus method', () => {
    const wrapper = mountCmp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.focus).toBe('function')
  })

  it('does not show char count by default', () => {
    const wrapper = mountCmp()
    // char count div only shows when showCharCount && message.length > 0
    expect(wrapper.findAll('.text-right').length).toBe(0)
  })

  it('emits send with message text on Enter key', async () => {
    const wrapper = mountCmp()
    const textarea = wrapper.find('textarea')
    await textarea.setValue('Hello AI')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: false })
    expect(wrapper.emitted('send')).toBeTruthy()
    expect(wrapper.emitted('send')[0][0]).toBe('Hello AI')
  })

  it('does not emit send on Shift+Enter', async () => {
    const wrapper = mountCmp()
    const textarea = wrapper.find('textarea')
    await textarea.setValue('Hello AI')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(wrapper.emitted('send')).toBeFalsy()
  })

  it('emits stop when handleAction called while streaming', () => {
    const wrapper = mountCmp({ isStreaming: true })
    const state = wrapper.vm.$.setupState
    state.handleAction()
    expect(wrapper.emitted('stop')).toBeTruthy()
  })

  it('sends message when handleAction called without streaming', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.message = 'Test message'
    state.handleAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('send')).toBeTruthy()
  })

  it('does not send empty message', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.message = '   '
    state.sendMessage()
    expect(wrapper.emitted('send')).toBeFalsy()
  })

  it('clears message after send', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.message = 'Hello'
    state.sendMessage()
    await wrapper.vm.$nextTick()
    expect(state.message).toBe('')
  })

  it('does not send when disabled', () => {
    const wrapper = mountCmp({ disabled: true })
    const state = wrapper.vm.$.setupState
    state.message = 'Hello'
    state.sendMessage()
    expect(wrapper.emitted('send')).toBeFalsy()
  })

  it('sendBtnClass is bg-secondary-red when streaming', () => {
    const wrapper = mountCmp({ isStreaming: true })
    const state = wrapper.vm.$.setupState
    expect(state.sendBtnClass).toContain('bg-secondary-red')
  })

  it('sendBtnClass is send-btn-active when message and agent set', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.message = 'Hello'
    await wrapper.vm.$nextTick()
    expect(state.sendBtnClass).toContain('send-btn-active')
  })

  it('sendBtnClass is bg-neutral-lighter when no message', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.message = ''
    await wrapper.vm.$nextTick()
    expect(state.sendBtnClass).toContain('bg-neutral-lighter')
  })

  it('handleAgentChange calls setSelectedAgent and startNewSession', async () => {
    const setSelectedAgent = vi.fn()
    const startNewSession = vi.fn()
    const wrapper = mountCmp({}, { setSelectedAgent, startNewSession })
    const state = wrapper.vm.$.setupState
    await state.handleAgentChange({ uuid: 'u1', type: 'agent', item: { name: 'Agent 1' } })
    expect(setSelectedAgent).toHaveBeenCalledWith({ name: 'Agent 1' })
    expect(startNewSession).toHaveBeenCalled()
  })

  it('shows char count when showCharCount is true and message is non-empty', async () => {
    const wrapper = mountCmp({ showCharCount: true })
    const state = wrapper.vm.$.setupState
    state.message = 'Hello'
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('Hello'.length.toString())
  })

  it('selectedAgentUuid setter calls setSelectedAgentUuid', () => {
    const setSelectedAgentUuid = vi.fn()
    const wrapper = mountCmp({}, { setSelectedAgentUuid })
    const state = wrapper.vm.$.setupState
    state.selectedAgentUuid = 'new-uuid'
    expect(setSelectedAgentUuid).toHaveBeenCalledWith('new-uuid')
  })

  it('selectedType setter calls setSelectedType', () => {
    const setSelectedType = vi.fn()
    const wrapper = mountCmp({}, { setSelectedType })
    const state = wrapper.vm.$.setupState
    state.selectedType = 'team'
    expect(setSelectedType).toHaveBeenCalledWith('team')
  })
})
