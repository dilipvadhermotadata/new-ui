import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: [] } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({ default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/polling-existing-asset.vue', () => ({ default: { name: 'PollingExistingAsset', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu-items/discover-new-asset.vue', () => ({ default: { name: 'DiscoverNewAsset', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/schedule/schedule-drawer.vue', () => ({ default: { name: 'ScheduleDrawer', template: '<span/>' } }))
vi.mock('@/modules/asset-management/components/discovery-component/chrome-os-scan-form.vue', () => ({ default: { name: 'ChromeOsScanForm', template: '<span/>' } }))
vi.mock('@/modules/asset-management/api/chrome-os-scan-api', () => ({
  createChromeOsScanApi: vi.fn(() => Promise.resolve({})),
  runNowDiscoveryApi: vi.fn(() => Promise.resolve()),
  getChromeOsScanApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  updateChromeOsScanApi: vi.fn(() => Promise.resolve({})),
  deleteChromeOsScanApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import ChromeOsScanList from '@/modules/asset-management/components/discovery-component/chrome-os-scan-list.vue'

describe('ChromeOsScanList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ChromeOsScanList, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm defaults to empty string', () => {
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('bulkUpdateErrors defaults to null', () => {
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('tableColumns has expected columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('actions')
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const errors = [{ id: 1, message: 'Error' }]
    wrapper.vm.handleBulkUpdateErrors(errors)
    expect(wrapper.vm.bulkUpdateErrors).toEqual(errors)
  })
})
