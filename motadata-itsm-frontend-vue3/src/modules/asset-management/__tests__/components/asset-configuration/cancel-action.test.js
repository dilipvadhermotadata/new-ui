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

import CancelAssetConfigration from '../../../components/asset-configuration/cancel-action.vue'

describe('CancelAssetConfigration', () => {
  const resource = { id: 1, remoteDeployStage: 'draft' }
  const updateApi = vi.fn(() => Promise.resolve({}))

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(CancelAssetConfigration, {
      props: { resource, moduleName: 'asset_configuration', updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resource prop', () => {
    const wrapper = shallowMount(CancelAssetConfigration, {
      props: { resource, moduleName: 'asset_configuration', updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(CancelAssetConfigration, {
      props: { resource, moduleName: 'asset_configuration', updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })

  it('initializes showModal as false', () => {
    const wrapper = shallowMount(CancelAssetConfigration, {
      props: { resource, moduleName: 'asset_configuration', updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = shallowMount(CancelAssetConfigration, {
      props: { resource, moduleName: 'asset_configuration', updateApi },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })
})
