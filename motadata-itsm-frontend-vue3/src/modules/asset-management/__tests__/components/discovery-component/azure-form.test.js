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
vi.mock('@/modules/asset-management/components/discovery-component/credential-supported-picker.vue', () => ({
  default: { name: 'CredentialSupportedPicker', template: '<span/>' },
}))

import AzureForm from '@/modules/asset-management/components/discovery-component/azure-form.vue'

describe('AzureForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AzureForm, {
      props: {
        modelValue: {
          subscriptionId: 'sub-1',
          clientId: 'client-1',
          clientSecret: 'secret',
          tenantId: 'tenant-1',
          regions: [],
        },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.subscriptionId).toBe('sub-1')
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { subscriptionId: 'new' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders with empty modelValue', () => {
    const w = shallowMount(AzureForm, {
      props: { modelValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })

  it('accepts tenantId in modelValue', () => {
    expect(wrapper.vm.formValue.tenantId).toBe('tenant-1')
  })
})
