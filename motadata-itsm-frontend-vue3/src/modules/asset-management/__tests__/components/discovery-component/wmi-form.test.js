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

import WmiForm from '@/modules/asset-management/components/discovery-component/wmi-form.vue'

describe('WmiForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WmiForm, {
      props: { modelValue: { userName: 'DOMAIN\\Admin', password: 'pass' } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.userName).toBe('DOMAIN\\Admin')
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { userName: 'new', password: 'new' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders with empty modelValue', () => {
    const w = shallowMount(WmiForm, {
      props: { modelValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})
