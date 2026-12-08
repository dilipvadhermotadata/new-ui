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
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: { asset_hardware: 'computer' } }))

import DiscoveryPreferenceRuleForm from '@/modules/asset-management/components/discovery-preference-rule/discovery-preference-rule-form.vue'

describe('DiscoveryPreferenceRuleForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryPreferenceRuleForm, {
      props: {
        formData: { name: '', assetTypeId: null, ciTypeId: null, preference: '' },
        creationPreferenceOptions: [{ text: 'Asset', value: 'asset' }, { text: 'CI', value: 'cmdb' }],
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').name).toBe('')
  })

  it('accepts creationPreferenceOptions prop', () => {
    expect(wrapper.props('creationPreferenceOptions').length).toBe(2)
  })

  it('disabled defaults to false', () => {
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('renders FlotoFormItem for name field', () => {
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThan(0)
  })
})
