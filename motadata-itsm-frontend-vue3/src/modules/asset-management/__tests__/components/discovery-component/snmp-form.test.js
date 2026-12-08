import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import SnmpForm from '@/modules/asset-management/components/discovery-component/snmp-form.vue'

describe('SnmpForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SnmpForm, {
      props: { modelValue: { communityString: 'public', port: 161 } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.communityString).toBe('public')
    expect(wrapper.vm.formValue.port).toBe(161)
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { communityString: 'private', port: 162 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders with empty modelValue', () => {
    const w = shallowMount(SnmpForm, {
      props: { modelValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})
