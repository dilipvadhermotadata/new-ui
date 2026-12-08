import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  baselineStatusOtions: () => [
    { key: 'compliant', text: 'Compliant' },
    { key: 'non_compliant', text: 'Non Compliant' },
  ],
}))

import BaselineStatusPicker from '@components/data-picker/baseline-status-picker.vue'

describe('BaselineStatusPicker', () => {
  const wrap = () => mount(BaselineStatusPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from baselineStatusOtions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain compliant key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('compliant')
  })

  it('options contain non_compliant key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('non_compliant')
  })

  it('first option text is Compliant', () => {
    expect(wrap().vm.$.setupState.options[0].text).toBe('Compliant')
  })
})
