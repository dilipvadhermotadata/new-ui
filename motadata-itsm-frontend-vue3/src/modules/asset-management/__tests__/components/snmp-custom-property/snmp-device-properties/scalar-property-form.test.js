import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import ScalarPropertyForm from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/scalar-property-form.vue'

describe('ScalarPropertyForm', () => {
  const formData = { oidLablel: '', oid: '' }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ScalarPropertyForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required formData prop', () => {
    expect(wrapper.props('formData')).toEqual(formData)
  })

  it('renders two FlotoFormItem components for display name and oid', () => {
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThanOrEqual(2)
  })
})
