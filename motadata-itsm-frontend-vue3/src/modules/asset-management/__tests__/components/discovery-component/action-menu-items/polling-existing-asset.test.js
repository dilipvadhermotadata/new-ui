import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: [] } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import PollingExistingAsset from '@/modules/asset-management/components/discovery-component/action-menu-items/polling-existing-asset.vue'

describe('PollingExistingAsset', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PollingExistingAsset, {
      props: { handleScanExistingAsset: vi.fn(() => Promise.resolve()) },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('currentConfirmMessage uses prop or default', () => {
    const w = shallowMount(PollingExistingAsset, {
      props: { handleScanExistingAsset: vi.fn(), confirmMessage: 'Custom msg' },
      global: { plugins: [createPinia()] },
    })
    expect(w.vm.currentConfirmMessage).toBe('Custom msg')
  })

  it('handleConfirmAction calls handleScanExistingAsset', async () => {
    const handleScanExistingAsset = vi.fn(() => Promise.resolve())
    const w = shallowMount(PollingExistingAsset, {
      props: { handleScanExistingAsset },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleScanExistingAsset).toHaveBeenCalled()
  })

  it('scanTypeIcon prop accepted', () => {
    const w = shallowMount(PollingExistingAsset, {
      props: { handleScanExistingAsset: vi.fn(), scanTypeIcon: 'wifi' },
      global: { plugins: [createPinia()] },
    })
    expect(w.props('scanTypeIcon')).toBe('wifi')
  })
})
