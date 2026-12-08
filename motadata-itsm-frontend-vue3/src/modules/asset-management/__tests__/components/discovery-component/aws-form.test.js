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

import AWSForm from '@/modules/asset-management/components/discovery-component/aws-form.vue'

describe('AWSForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AWSForm, {
      props: { modelValue: { accessKeyID: 'key', secretKeyID: 'secret', regions: [] } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue returns modelValue', () => {
    expect(wrapper.vm.formValue.accessKeyID).toBe('key')
  })

  it('setting formValue emits update:modelValue', () => {
    wrapper.vm.formValue = { accessKeyID: 'new', secretKeyID: 's', regions: ['us-east-1'] }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('renders with empty modelValue', () => {
    const w = shallowMount(AWSForm, {
      props: { modelValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })

  it('accepts regions in modelValue', () => {
    const regions = ['us-east-1', 'eu-west-1']
    const w = shallowMount(AWSForm, {
      props: { modelValue: { regions } },
      global: { plugins: [createPinia()] },
    })
    expect(w.vm.formValue.regions).toEqual(regions)
  })
})
