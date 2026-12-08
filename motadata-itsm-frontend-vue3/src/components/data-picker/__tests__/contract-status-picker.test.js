import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ContractStatusPicker from '@components/data-picker/contract-status-picker.vue'

describe('ContractStatusPicker', () => {
  const wrap = () => mount(ContractStatusPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has 4 status options', () => {
    const options = wrap().vm.$.setupState.options
    expect(options).toHaveLength(4)
  })

  it('includes expected status keys', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toEqual(['not_started', 'active', 'expired', 'cancelled'])
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })
})
