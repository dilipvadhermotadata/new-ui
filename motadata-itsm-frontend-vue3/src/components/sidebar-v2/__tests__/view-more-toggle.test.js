import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ViewMoreToggle from '../view-more-toggle.vue'

const stubs = {
  MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
  MIcon: { props: ['name'], template: '<i :data-name="name" />' },
}

describe('ViewMoreToggle', () => {
  it('reads "view more" with a down chevron while collapsed', () => {
    const wrapper = mount(ViewMoreToggle, { global: { stubs } })
    expect(wrapper.text()).toContain('view_more')
    expect(wrapper.find('i').attributes('data-name')).toBe('lucide-chevron-down')
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('false')
  })

  it('reads "view less" with an up chevron while expanded', () => {
    const wrapper = mount(ViewMoreToggle, { props: { expanded: true }, global: { stubs } })
    expect(wrapper.text()).toContain('view_less')
    expect(wrapper.find('i').attributes('data-name')).toBe('lucide-chevron-up')
    expect(wrapper.find('button').attributes('aria-expanded')).toBe('true')
  })

  it('emits toggle on click', async () => {
    const wrapper = mount(ViewMoreToggle, { global: { stubs } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })
})
