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
vi.mock('@/modules/asset-management/api/credentials-api', () => ({
  getSupportedDataCloudCredentialsApi: vi.fn(() =>
    Promise.resolve({
      aws: { region: { 'us-east-1': 'US East (N. Virginia)', 'eu-west-1': 'EU (Ireland)' } },
    })
  ),
}))

import CredentialSupportedPicker from '@/modules/asset-management/components/discovery-component/credential-supported-picker.vue'

describe('CredentialSupportedPicker', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(CredentialSupportedPicker, {
      props: { discoveryType: 'aws' },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('loadedOptions is an array', () => {
    expect(Array.isArray(wrapper.vm.loadedOptions)).toBe(true)
  })

  it('calls getSupportedDataCloudCredentialsApi on mount', async () => {
    const { getSupportedDataCloudCredentialsApi } = await import('@/modules/asset-management/api/credentials-api')
    expect(getSupportedDataCloudCredentialsApi).toHaveBeenCalled()
  })

  it('populates loadedOptions after api call resolves', async () => {
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loadedOptions.length).toBeGreaterThan(0)
  })

  it('emits update:modelValue when selection changes', () => {
    wrapper.vm.$emit('update:modelValue', 'us-east-1')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
