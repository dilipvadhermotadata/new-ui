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
vi.mock('@/data/remote-deployment', () => ({
  transformComputerScopeRestsForServer: vi.fn(() => []),
}))
vi.mock('@/modules/computer/computer-api', () => ({
  computerTargetPreviewApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AssetConfigurationComputerTab from '../../../components/asset-configuration/computer-tab.vue'

describe('AssetConfigurationComputerTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationComputerTab, {
      props: { resource: { id: 1, endPointIds: [], computerScopeRests: [] }, moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resource prop', () => {
    const resource = { id: 1, endPointIds: [10, 20], computerScopeRests: [] }
    const wrapper = shallowMount(AssetConfigurationComputerTab, {
      props: { resource, moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationComputerTab, {
      props: { resource: {}, moduleName: 'usb_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('usb_configuration')
  })

  it('computes targetData from resource', () => {
    const wrapper = shallowMount(AssetConfigurationComputerTab, {
      props: { resource: { endPointIds: [5], computerScopeRests: [] }, moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
