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
vi.mock('@/components/password-input.vue', () => ({ default: { name: 'PasswordInput', template: '<span/>' } }))

import SnmpV3Form from '@/modules/asset-management/components/discovery-component/snmp-v3-form.vue'

describe('SnmpV3Form', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SnmpV3Form, {
      props: { modelValue: { securityLevel: 'private_authentication', port: 161 } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.securityLevel).toBe('private_authentication')
  })

  it('securityLevelOptions has 3 entries', () => {
    expect(wrapper.vm.securityLevelOptions).toHaveLength(3)
  })

  it('authenticationProtocolOptions has multiple entries', () => {
    expect(wrapper.vm.authenticationProtocolOptions.length).toBeGreaterThan(5)
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { securityLevel: 'no_private_no_authentication', port: 162 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
