import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: () => ({
    softwareTypeOptions: {
      value: [
        { key: 'os', text: 'Operating System' },
        { key: 'app', text: 'Application' },
      ],
    },
  }),
  useSoftwareTypeMethods: () => ({
    fetchSoftwareType: vi.fn(),
  }),
}))

import SoftwareTypePicker from '@components/data-picker/software-type-picker.vue'

describe('SoftwareTypePicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(SoftwareTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from store', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('has unassignedValue as 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })
})
