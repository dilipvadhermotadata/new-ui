import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({ link: '/detail/1' })),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({}),
}))

import UtilityPluginMessage from '../utility-plugin-message.vue'

const defaultProps = {
  message: {
    message: '<p>Plugin result</p>',
    options: [
      {
        leftHeaderLink: { text: 'REQ-1', model: 'request', id: 1 },
        rightHeaderLink: null,
        response: [{ key: 'Status', text: 'Open' }],
      },
    ],
  },
}

const mountComp = (props = {}) =>
  mount(UtilityPluginMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UtilityPluginMessage', () => {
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

  it('renders message HTML when provided', () => {
    const wrapper = mountComp()
    expect(wrapper.html()).toContain('<p>Plugin result</p>')
  })

  it('renders response key-value pairs', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Status:')
    expect(wrapper.html()).toContain('Open')
  })

  it('renders leftHeaderLink text', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('REQ-1')
  })

  it('renders options without header links', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        options: [
          {
            leftHeaderLink: null,
            rightHeaderLink: null,
            response: [{ key: 'Name', text: 'Test' }],
          },
        ],
      },
    })
    expect(wrapper.text()).toContain('Name:')
  })

  it('provides bot-avatar and sender-avatar slots', () => {
    const wrapper = mount(UtilityPluginMessage, {
      props: defaultProps,
      slots: {
        'bot-avatar': '<span class="bot-av">B</span>',
        'sender-avatar': '<span class="sender-av">S</span>',
      },
    })
    expect(wrapper.find('.bot-av').exists()).toBe(true)
    expect(wrapper.find('.sender-av').exists()).toBe(true)
  })
})
