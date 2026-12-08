import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => 'Thu, Sep 10, 2026 04:07 AM') }))

import ScanDateValue from '@/modules/computer/components/detail/sidebar-v2/scan-date-value.vue'

const tooltipStub = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="tooltip"><slot name="trigger" /><div class="tip"><slot /></div></div>',
  },
}

function mountValue(props = {}) {
  return shallowMount(ScanDateValue, {
    props: { scanType: 'PATCH', ...props },
    global: { stubs: tooltipStub },
  })
}

describe('ScanDateValue', () => {
  // The status pill squeezes the date into an ellipsis, so the tooltip is the
  // only place the full value is readable.
  it('shows the full date in a tooltip', () => {
    const wrapper = mountValue({ timestamp: 1789000000000, status: 'completed' })
    expect(wrapper.find('.truncate').text()).toBe('Thu, Sep 10, 2026 04:07 AM')
    expect(wrapper.find('.tip').text()).toBe('Thu, Sep 10, 2026 04:07 AM')
  })

  it('renders --- with no tooltip when the endpoint was never scanned', () => {
    const wrapper = mountValue({ timestamp: null })
    expect(wrapper.find('.tooltip').exists()).toBe(false)
    expect(wrapper.text()).toContain('---')
  })
})
