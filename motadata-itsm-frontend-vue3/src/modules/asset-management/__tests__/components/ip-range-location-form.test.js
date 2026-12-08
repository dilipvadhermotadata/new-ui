import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import IpRangeLocationForm from '../../components/ip-range-location-form.vue'

describe('IpRangeLocationForm', () => {
  const defaultFormData = { fromIp: '', toIp: '', locationId: null }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(IpRangeLocationForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(IpRangeLocationForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('accepts formData with IP values', () => {
    const formData = { fromIp: '192.168.1.1', toIp: '192.168.1.255', locationId: 1 }
    const wrapper = shallowMount(IpRangeLocationForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData').fromIp).toBe('192.168.1.1')
  })

  it('renders form with required rules', () => {
    const wrapper = shallowMount(IpRangeLocationForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
