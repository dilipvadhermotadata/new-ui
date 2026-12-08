import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockEmitter } = vi.hoisted(() => ({
  mockEmitter: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/utils/emitter', () => ({
  default: mockEmitter,
}))

import UtilityTransferChatMessage from '../utility-transfer-chat-message.vue'

const defaultProps = {
  message: { message: '<p>Transferring...</p>' },
}

const mountComp = (props = {}) =>
  mount(UtilityTransferChatMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UtilityTransferChatMessage', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isMyMessage defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('isMyMessage')).toBe(false)
  })

  it('applies my-message class when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.content').classes()).toContain('my-message')
  })

  it('renders message HTML via v-html', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.content').element.innerHTML).toContain(
      '<p>Transferring...</p>'
    )
  })

  it('emits app:transfer-chat on mount', () => {
    mountComp()
    expect(mockEmitter.emit).toHaveBeenCalledWith('app:transfer-chat')
  })

  it('provides bot-avatar slot', () => {
    const wrapper = mount(UtilityTransferChatMessage, {
      props: defaultProps,
      slots: { 'bot-avatar': '<span class="bot-av">B</span>' },
    })
    expect(wrapper.find('.bot-av').exists()).toBe(true)
  })

  it('provides sender-avatar slot', () => {
    const wrapper = mount(UtilityTransferChatMessage, {
      props: defaultProps,
      slots: { 'sender-avatar': '<span class="sender-av">S</span>' },
    })
    expect(wrapper.find('.sender-av').exists()).toBe(true)
  })
})
