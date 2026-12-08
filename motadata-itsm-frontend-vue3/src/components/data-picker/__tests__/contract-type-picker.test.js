import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/contract-type', () => ({
  useContractTypeComputed: () => ({
    contractTypeOptions: {
      value: [
        { key: 'lease', text: 'Lease', id: 1 },
        { key: 'maintenance', text: 'Maintenance', id: 2 },
      ],
    },
  }),
  useContractTypeMethods: () => ({
    fetchContractTypes: vi.fn(),
  }),
}))

import ContractTypePicker from '@components/data-picker/contract-type-picker.vue'

describe('ContractTypePicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(ContractTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from store', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('emits update:modelValue on handleUpdate', () => {
    const w = wrap()
    w.vm.$.setupState.handleUpdate('lease')
    expect(w.emitted('update:modelValue')[0][0]).toBe('lease')
  })

  it('emits change on handleUpdate', () => {
    const w = wrap()
    w.vm.$.setupState.handleUpdate('maintenance')
    expect(w.emitted('change')[0][0]).toBe('maintenance')
  })

  it('has unassignedValue as 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })
})
