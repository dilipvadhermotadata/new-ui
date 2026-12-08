import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ConnectionError from '../connection-error.vue'

describe('ConnectionError', () => {
  it('renders without errors', () => {
    const wrapper = mount(ConnectionError)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays connection_error text', () => {
    const wrapper = mount(ConnectionError)
    expect(wrapper.text()).toContain('connection_error')
  })

  it('has error-container class', () => {
    const wrapper = mount(ConnectionError)
    expect(wrapper.find('.error-container').exists()).toBe(true)
  })
})
