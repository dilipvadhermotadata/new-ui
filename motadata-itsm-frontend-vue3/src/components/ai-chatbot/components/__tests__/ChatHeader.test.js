import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/components/ai/ai-gradient-icon.vue', () => ({
  default: {
    name: 'AiGradientIcon',
    props: ['name'],
    template: '<span class="stub-ai-icon" />',
  },
}))

import ChatHeader from '../ChatHeader.vue'

describe('ChatHeader', () => {
  function mountCmp(props = {}) {
    return mount(ChatHeader, {
      props,
      global: {
        stubs: {
          MTooltip: { template: '<div class="tooltip-stub"><slot /><slot name="trigger" /></div>' },
          MButton: {
            template: '<button class="m-button-stub" @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MIcon: { template: '<i class="icon-stub" />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays default title from translation key', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('serviceops_ai')
  })

  it('displays custom title when provided', () => {
    const wrapper = mountCmp({ title: 'My Bot' })
    expect(wrapper.text()).toContain('My Bot')
  })

  it('emits new-chat when new chat button is clicked', async () => {
    const wrapper = mountCmp()
    const buttons = wrapper.findAll('.m-button-stub')
    // First button is new chat
    await buttons[0].trigger('click')
    expect(wrapper.emitted('new-chat')).toBeTruthy()
  })

  it('emits toggle-history when history button is clicked', async () => {
    const wrapper = mountCmp()
    const buttons = wrapper.findAll('.m-button-stub')
    // Second button is history
    await buttons[1].trigger('click')
    expect(wrapper.emitted('toggle-history')).toBeTruthy()
  })

  it('emits close when close button is clicked', async () => {
    const wrapper = mountCmp()
    const buttons = wrapper.findAll('.m-button-stub')
    // Third button is close
    await buttons[2].trigger('click')
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('shows tooltip texts', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('new_chat')
    expect(wrapper.text()).toContain('chat_history')
    expect(wrapper.text()).toContain('close')
  })

  it('accepts isStreaming prop', () => {
    const wrapper = mountCmp({ isStreaming: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts isPanelMode prop', () => {
    const wrapper = mountCmp({ isPanelMode: true })
    expect(wrapper.exists()).toBe(true)
  })
})
