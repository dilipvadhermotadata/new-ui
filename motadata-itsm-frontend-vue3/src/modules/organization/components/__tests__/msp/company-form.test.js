import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { MSP_COMPANY: 'msp_company' },
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ formFields: { value: [] } }),
}))

import CompanyForm from '../../msp/company-form.vue'

function mount(props = {}) {
  return shallowMount(CompanyForm, {
    props: {
      formData: { displayName: 'Test Co', domains: [], fieldValueDetails: {} },
      resetForm: vi.fn(),
      ...props,
    },
  })
}

describe('CompanyForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('customFields is empty when formFields is empty', () => {
    const wrapper = mount()
    expect(wrapper.vm.customFields).toEqual([])
  })
})
