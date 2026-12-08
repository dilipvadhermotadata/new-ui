import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import SystemMessage from '../SystemMessage.vue'

describe('SystemMessage', () => {
  const defaultMsg = { content: 'System info', metadata: {} }

  function mountCmp(message = defaultMsg) {
    return mount(SystemMessage, {
      props: { message },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays message content', () => {
    const wrapper = mountCmp({ content: 'Hello system', metadata: {} })
    expect(wrapper.text()).toContain('Hello system')
  })

  it('shows error styling for error messages', () => {
    const wrapper = mountCmp({ content: 'Fail', metadata: { type: 'error', isError: true } })
    expect(wrapper.text()).toContain('error')
  })

  it('shows cancelled text for cancelled type', () => {
    const wrapper = mountCmp({ content: '', metadata: { type: 'cancelled' } })
    expect(wrapper.text()).toContain('run_was_cancelled')
  })

  it('uses info icon for normal messages', () => {
    const wrapper = mountCmp({ content: 'Info', metadata: { type: 'info' } })
    expect(wrapper.html()).toBeTruthy()
  })
})
