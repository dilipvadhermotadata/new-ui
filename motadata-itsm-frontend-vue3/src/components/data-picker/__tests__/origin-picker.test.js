import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { ASSET_NON_IT: 'asset_non_it' },
}))

vi.mock('../origin-options.js', () => ({
  OriginOptions: () => [
    { key: 'manual', text: 'Manual' },
    { key: 'discovery', text: 'Discovery' },
    { key: 'agent', text: 'Agent' },
    { key: 'poller', text: 'Poller' },
    { key: 'sccm', text: 'SCCM' },
    { key: 'csv', text: 'CSV' },
  ],
}))

import OriginPicker from '@components/data-picker/origin-picker.vue'

describe('OriginPicker', () => {
  const wrap = (props = {}) => mount(OriginPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('returns all options by default', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(6)
  })

  it('filters out discovery/agent/poller/sccm for ASSET_NON_IT', () => {
    const w = wrap({ moduleName: 'asset_non_it' })
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.key)).toEqual(['manual', 'csv'])
  })
})
