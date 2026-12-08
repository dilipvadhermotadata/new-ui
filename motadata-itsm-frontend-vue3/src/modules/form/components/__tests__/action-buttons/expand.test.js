import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mount } from '@vue/test-utils'
import ExpandButton from '../../action-buttons/expand.vue'

const stubs = { MTooltip: { template: '<div><slot name="trigger" /></div>' }, MIcon: true }

describe('ExpandButton', () => {
  it('renders without errors', () => {
    const wrapper = mount(ExpandButton, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits click event when button is clicked', async () => {
    const wrapper = mount(ExpandButton, { global: { stubs } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click').length).toBe(1)
  })

  it('renders a button element', () => {
    const wrapper = mount(ExpandButton, { global: { stubs } })
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('button has type="button"', () => {
    const wrapper = mount(ExpandButton, { global: { stubs } })
    expect(wrapper.find('button').attributes('type')).toBe('button')
  })
})
