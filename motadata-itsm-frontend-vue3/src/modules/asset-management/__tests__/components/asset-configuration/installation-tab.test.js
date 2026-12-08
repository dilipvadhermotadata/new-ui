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
vi.mock('@constants', () => ({
  default: { ASSET_CONFIGURATION: 'asset_configuration' },
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))

import AssetConfigurationInstallationTab from '../../../components/asset-configuration/installation-tab.vue'

describe('AssetConfigurationInstallationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationInstallationTab, {
      props: { resourceId: 1 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resourceId prop', () => {
    const wrapper = shallowMount(AssetConfigurationInstallationTab, {
      props: { resourceId: 42 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('accepts resource prop', () => {
    const resource = { id: 1, name: 'Config' }
    const wrapper = shallowMount(AssetConfigurationInstallationTab, {
      props: { resourceId: 1, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationInstallationTab, {
      props: { resourceId: 1, moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })
})
