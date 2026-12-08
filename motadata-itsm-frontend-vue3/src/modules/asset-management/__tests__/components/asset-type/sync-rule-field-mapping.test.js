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
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({ assetForm: { value: { fields: [] } } })),
}))
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields),
}))

import SyncRuleFieldMapping from '../../../components/asset-type/sync-rule-field-mapping.vue'

describe('SyncRuleFieldMapping', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SyncRuleFieldMapping, {
      props: { modelValue: [], moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(SyncRuleFieldMapping, {
      props: { modelValue: [{ source: 'a', destination: 'b' }], moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('modelValue')).toHaveLength(1)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(SyncRuleFieldMapping, {
      props: { modelValue: [], moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(SyncRuleFieldMapping, {
      props: { modelValue: [], moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('emits update:modelValue on change', () => {
    const wrapper = shallowMount(SyncRuleFieldMapping, {
      props: { modelValue: [], moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.fieldMapping = [{ source: 'x', destination: 'y' }]
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
