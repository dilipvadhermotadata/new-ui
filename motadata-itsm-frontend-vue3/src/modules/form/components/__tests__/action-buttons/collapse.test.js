import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mount } from '@vue/test-utils'
import CollapseButton from '../../action-buttons/collapse.vue'

describe('CollapseButton', () => {
  it('renders without errors', () => {
    const wrapper = mount(CollapseButton, {
      global: {
        stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' }, MIcon: true },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits click event when button is clicked', async () => {
    const wrapper = mount(CollapseButton, {
      global: {
        stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' }, MIcon: true },
      },
    })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click').length).toBe(1)
  })

  it('renders a button element', () => {
    const wrapper = mount(CollapseButton, {
      global: {
        stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' }, MIcon: true },
      },
    })
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('button has type="button"', () => {
    const wrapper = mount(CollapseButton, {
      global: {
        stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' }, MIcon: true },
      },
    })
    expect(wrapper.find('button').attributes('type')).toBe('button')
  })
})
