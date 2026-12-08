import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

import UserMessage from '../UserMessage.vue'

describe('UserMessage', () => {
  function mountCmp(message = { content: 'Hello' }) {
    return mount(UserMessage, {
      props: { message },
      global: {
        stubs: {
          MTooltip: { template: '<div class="tooltip-stub"><slot /><slot name="trigger" /></div>' },
          MIcon: { template: '<i class="icon-stub" />' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays message content', () => {
    const wrapper = mountCmp({ content: 'My question' })
    expect(wrapper.text()).toContain('My question')
  })

  it('has copy button', () => {
    const wrapper = mountCmp()
    const btn = wrapper.find('button')
    expect(btn.exists()).toBe(true)
  })
})
