import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'

const Value = { template: '<span class="val">v</span>' }

// The global MTooltip stub only renders its default slot, so the trigger icon
// itself is invisible; the tooltip's text is what proves the wiring.
function mountRow(props = {}) {
  return mount(PinnableFieldRow, {
    props: { label: 'Field', component: Value, ...props },
  })
}

describe('PinnableFieldRow — label tooltip', () => {
  it.each(['compact', 'boxed'])('renders the info tooltip text in %s variant', (variant) => {
    const wrapper = mountRow({ variant, labelTooltip: 'why this matters' })
    expect(wrapper.text()).toContain('why this matters')
  })

  it.each(['compact', 'boxed'])('renders no info tooltip by default in %s variant', (variant) => {
    const wrapper = mountRow({ variant })
    const tooltips = wrapper.findAllComponents({ name: 'MTooltip' })
    expect(tooltips).toHaveLength(1) // only the pin tooltip
    expect(wrapper.text()).toContain('pin_field')
  })
})
