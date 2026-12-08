import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import FieldRow from '@/components/detail-field-row/field-row.vue'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'

const Value = { template: '<span class="val">v</span>' }

describe('FieldRow — required marker', () => {
  it('renders an asterisk after the label when required', () => {
    const wrapper = mount(FieldRow, { props: { label: 'Department', required: true } })
    // The `*` itself is CSS content from the shared .field-lable-required class.
    expect(wrapper.find('.field-row-required').classes()).toContain('field-lable-required')
  })

  it('renders no asterisk by default', () => {
    const wrapper = mount(FieldRow, { props: { label: 'Department' } })
    expect(wrapper.find('.field-row-required').exists()).toBe(false)
  })
})

describe('PinnableFieldRow — required marker', () => {
  it('forwards required to FieldRow in the compact variant', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Assignee', component: Value, variant: 'compact', required: true },
    })
    expect(wrapper.findComponent(FieldRow).props('required')).toBe(true)
    expect(wrapper.find('.field-row-required').exists()).toBe(true)
  })

  it('renders the asterisk beside the label in the boxed variant', () => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Assignee', component: Value, required: true },
    })
    expect(wrapper.find('.sidebar-v2-field-row-label .field-lable-required').exists()).toBe(true)
  })

  it.each(['compact', 'boxed'])('shows no asterisk by default in %s variant', (variant) => {
    const wrapper = mount(PinnableFieldRow, {
      props: { label: 'Assignee', component: Value, variant },
    })
    expect(wrapper.find('.field-lable-required').exists()).toBe(false)
  })
})
