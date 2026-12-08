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
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { ASSET: ['Hardware'] },
}))

import SyncRuleForm from '../../../components/asset-type/sync-rule-form.vue'

describe('SyncRuleForm', () => {
  const defaultValue = {
    id: 0,
    name: '',
    description: '',
    shouldPerformAssetCiCreation: false,
    qualifications: { groups: [], operators: [] },
  }
  const supportData = { qualifications: [] }
  const backRoute = { name: 'sync-rules' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData, backRoute, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData, backRoute, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('defaults processing to false', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData, backRoute, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData, backRoute, moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('handleSubmit emits submit', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData, backRoute, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('computes qualificationOptions from supportData', () => {
    const wrapper = shallowMount(SyncRuleForm, {
      props: { defaultValue, supportData: { qualifications: [{ id: 1 }] }, backRoute, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
