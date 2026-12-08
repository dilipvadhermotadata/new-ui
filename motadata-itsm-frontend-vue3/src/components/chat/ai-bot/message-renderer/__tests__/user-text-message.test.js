import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import UserTextMessage from '../user-text-message.vue'

const defaultProps = {
  message: { message: '<p>User typed this</p>' },
}

const mountComp = (props = {}) =>
  mount(UserTextMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UserTextMessage', () => {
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

  it('renders message HTML via v-html', () => {
    const wrapper = mountComp({ message: { message: '<em>Hi</em>' } })
    expect(wrapper.find('.content').element.innerHTML).toContain('<em>Hi</em>')
  })

  it('provides bot-avatar slot', () => {
    const wrapper = mount(UserTextMessage, {
      props: defaultProps,
      slots: { 'bot-avatar': '<span class="bot-av">B</span>' },
    })
    expect(wrapper.find('.bot-av').exists()).toBe(true)
  })

  it('provides sender-avatar slot', () => {
    const wrapper = mount(UserTextMessage, {
      props: defaultProps,
      slots: { 'sender-avatar': '<span class="sender-av">S</span>' },
    })
    expect(wrapper.find('.sender-av').exists()).toBe(true)
  })
})
