import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_CONFIGURATION: 'asset_configuration' } }))
vi.mock('@/modules/asset-management/api/asset-configuration-api.js', () => ({
  getAssetConfigurationSupportedDataApi: vi.fn(() =>
    Promise.resolve([{ assetConfigurationType: 'USB_CONFIGURATION' }])
  ),
}))
vi.mock('@/modules/asset-management/views/asset-configuration/list.vue', () => ({
  default: { template: '<div />', name: 'AssetConfigurationList' },
}))

import AssetConfiguration from '../../../views/asset-configuration/asset-configuration.vue'

describe('AssetConfiguration view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(AssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('availableTabs starts as empty array', () => {
    const wrapper = shallowMount(AssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.availableTabs).toHaveLength(0)
  })

  it('currentTab starts as usb_configuration', () => {
    const wrapper = shallowMount(AssetConfiguration, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('usb_configuration')
  })
})
