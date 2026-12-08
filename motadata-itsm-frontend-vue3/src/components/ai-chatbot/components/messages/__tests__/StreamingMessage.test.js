import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../../../utils/markdown', () => ({
  renderMarkdownSimple: (c) => `<p>${c}</p>`,
}))

import StreamingMessage from '../StreamingMessage.vue'

describe('StreamingMessage', () => {
  function mountCmp(props = {}) {
    return mount(StreamingMessage, {
      props: {
        message: { content: 'streaming text', id: 's1' },
        ...props,
      },
      global: {
        stubs: {
          AiGradientIcon: { template: '<span />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows avatar when showAvatar is true', () => {
    const wrapper = mountCmp({ showAvatar: true })
    expect(wrapper.html()).toContain('ask-ai')
  })

  it('hides avatar when showAvatar is false', () => {
    const wrapper = mountCmp({ showAvatar: false })
    // Avatar container not shown, spacer with margin shown
    expect(wrapper.find('.ml-\\[19px\\]').exists()).toBe(true)
  })

  it('shows typing indicator when no content', () => {
    const wrapper = mountCmp({ message: { content: '', id: 's1' } })
    expect(wrapper.text()).toContain('analyzing')
  })

  it('renders markdown content', () => {
    const wrapper = mountCmp({ message: { content: 'hello', id: 's1' } })
    expect(wrapper.html()).toContain('<p>hello</p>')
  })

  it('shows cursor when there is content', () => {
    const wrapper = mountCmp({ message: { content: 'text', id: 's1' } })
    expect(wrapper.find('.cursor').exists()).toBe(true)
  })
})
