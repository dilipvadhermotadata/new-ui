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

import VmwareForm from '@/modules/asset-management/components/discovery-component/vmware-form.vue'

describe('VmwareForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(VmwareForm, {
      props: { modelValue: { userName: 'root', password: 'pass', port: 443, timeout: 60 } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.port).toBe(443)
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { userName: 'admin', port: 443, timeout: 60 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders with empty modelValue', () => {
    const w = shallowMount(VmwareForm, {
      props: { modelValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})
