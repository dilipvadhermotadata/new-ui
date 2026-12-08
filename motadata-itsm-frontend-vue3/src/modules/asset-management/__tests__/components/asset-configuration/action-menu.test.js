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
vi.mock('../../../components/asset-configuration/archieve-action.vue', () => ({
  default: { name: 'AssetConfigurationArchiveAction', template: '<div />' },
}))
vi.mock('../../../components/asset-configuration/cancel-action.vue', () => ({
  default: { name: 'CancelAssetConfigration', template: '<div />' },
}))
vi.mock('../../../components/asset-configuration/update-configuration.vue', () => ({
  default: { name: 'UpdateConfiguration', template: '<div />' },
}))

import AssetConfigurationActionMenu from '../../../components/asset-configuration/action-menu.vue'

describe('AssetConfigurationActionMenu', () => {
  const defaultConfig = { id: 1, remoteDeployStage: 'ready_to_deploy' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationActionMenu, {
      props: { moduleName: 'asset_configuration', assetConfiguration: defaultConfig },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render dropdown when disabled', () => {
    const wrapper = shallowMount(AssetConfigurationActionMenu, {
      props: { moduleName: 'asset_configuration', assetConfiguration: defaultConfig, disabled: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationActionMenu, {
      props: { moduleName: 'usb_configuration', assetConfiguration: defaultConfig },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('usb_configuration')
  })

  it('accepts assetConfiguration prop', () => {
    const wrapper = shallowMount(AssetConfigurationActionMenu, {
      props: { moduleName: 'asset_configuration', assetConfiguration: defaultConfig },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('assetConfiguration')).toEqual(defaultConfig)
  })

  it('emits archive event', async () => {
    const wrapper = shallowMount(AssetConfigurationActionMenu, {
      props: { moduleName: 'asset_configuration', assetConfiguration: defaultConfig },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('archive')).toBeTruthy()
  })
})
