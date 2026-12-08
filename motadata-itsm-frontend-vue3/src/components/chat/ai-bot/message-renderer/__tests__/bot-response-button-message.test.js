import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import BotResponseButtonMessage from '../bot-response-button-message.vue'

const defaultProps = {
  message: { displayName: 'Click Me' },
}

const mountComp = (props = {}) =>
  mount(BotResponseButtonMessage, {
    props: { ...defaultProps, ...props },
  })

describe('BotResponseButtonMessage', () => {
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

  it('does not apply my-message class when isMyMessage is false', () => {
    const wrapper = mountComp({ isMyMessage: false })
    expect(wrapper.find('.content').classes()).not.toContain('my-message')
  })

  it('renders displayName inside the button stub', () => {
    const wrapper = mountComp({ message: { displayName: 'Test Button' } })
    expect(wrapper.text()).toContain('Test Button')
  })

  it('provides bot-avatar slot', () => {
    const wrapper = mount(BotResponseButtonMessage, {
      props: defaultProps,
      slots: { 'bot-avatar': '<span class="bot-av">B</span>' },
    })
    expect(wrapper.find('.bot-av').exists()).toBe(true)
  })

  it('provides sender-avatar slot', () => {
    const wrapper = mount(BotResponseButtonMessage, {
      props: defaultProps,
      slots: { 'sender-avatar': '<span class="sender-av">S</span>' },
    })
    expect(wrapper.find('.sender-av').exists()).toBe(true)
  })
})
