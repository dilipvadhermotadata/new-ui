import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware', ASSET: 'asset', CMDB: 'cmdb' },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset', 'cmdb'] } }),
}))

vi.mock('@/filters/datetime.js', () => ({ default: (x) => `dt:${x}` }))

vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />' },
}))

vi.mock('../action-menu-items/polling-existing-asset.vue', () => ({
  default: { name: 'PollingExistingAsset', template: '<div />' },
}))
vi.mock('../action-menu-items/discover-new-asset.vue', () => ({
  default: { name: 'DiscoverNewAsset', template: '<div />' },
}))
vi.mock('../action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />' },
}))
vi.mock('../schedule/schedule-drawer.vue', () => ({
  default: { name: 'ScheduleDrawer', template: '<div />' },
}))
vi.mock('../chrome-os-scan-form.vue', () => ({
  default: { name: 'ChromeOsScanForm', template: '<div />' },
}))

const createChromeOsScanApi = vi.fn(() => Promise.resolve({ id: 1 }))
const runNowDiscoveryApi = vi.fn(() => Promise.resolve())
const getChromeOsScanApi = vi.fn(() => Promise.resolve([]))
const updateChromeOsScanApi = vi.fn(() => Promise.resolve({ id: 1 }))
const deleteChromeOsScanApi = vi.fn(() => Promise.resolve())

vi.mock('../../../api/chrome-os-scan-api', () => ({
  createChromeOsScanApi: (...a) => createChromeOsScanApi(...a),
  runNowDiscoveryApi: (...a) => runNowDiscoveryApi(...a),
  getChromeOsScanApi: (...a) => getChromeOsScanApi(...a),
  updateChromeOsScanApi: (...a) => updateChromeOsScanApi(...a),
  deleteChromeOsScanApi: (...a) => deleteChromeOsScanApi(...a),
}))

vi.mock('../../../helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn((a, c) => (a && c ? 'asset_ci' : a ? 'asset' : 'ci')),
}))

import ChromeOsScanList from '../chrome-os-scan-list.vue'

describe('ChromeOsScanList', () => {
  it('mounts', () => {
    const w = shallowMount(ChromeOsScanList)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(ChromeOsScanList)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'discoveryScan', 'pollingScan', 'createdBy', 'actions'])
  })

  it('hasAssetModule and hasCmdbModule computed', () => {
    const w = shallowMount(ChromeOsScanList)
    expect(w.vm.$.setupState.hasAssetModule).toBe(true)
    expect(w.vm.$.setupState.hasCmdbModule).toBe(true)
    expect(w.vm.$.setupState.assetCiTitle).toBe('asset_ci')
  })

  it('getChromeOsScan with searchTerm', async () => {
    const w = shallowMount(ChromeOsScanList)
    w.vm.$.setupState.searchTerm = 'q'
    await w.vm.$.setupState.getChromeOsScan(10, 0)
    expect(getChromeOsScanApi).toHaveBeenCalledWith({ name: 'q' }, 10, 0)
  })

  it('getChromeOsScan without searchTerm', async () => {
    getChromeOsScanApi.mockClear()
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.getChromeOsScan(5, 0)
    expect(getChromeOsScanApi).toHaveBeenCalledWith({}, 5, 0)
  })

  it('deleteChromeOsScan calls api', async () => {
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.deleteChromeOsScan({ id: 7 })
    expect(deleteChromeOsScanApi).toHaveBeenCalledWith(7)
  })

  it('createChromeOsScan adds enabled flag', async () => {
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.createChromeOsScan({ name: 'x' })
    expect(createChromeOsScanApi).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }))
  })

  it('updateChromeOsScan calls api', async () => {
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.updateChromeOsScan({ id: 1 })
    expect(updateChromeOsScanApi).toHaveBeenCalled()
  })

  it('handleScanNewAsset calls runNowDiscoveryApi', async () => {
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.handleScanNewAsset({ id: 1 }, 'purpose')
    expect(runNowDiscoveryApi).toHaveBeenCalledWith(1, 'scan_new_asset', 'purpose')
  })

  it('handleScanExistingAsset calls runNowDiscoveryApi', async () => {
    const w = shallowMount(ChromeOsScanList)
    await w.vm.$.setupState.handleScanExistingAsset({ id: 1 }, null, 'update_existing_asset')
    expect(runNowDiscoveryApi).toHaveBeenCalledWith(1, 'update_existing_asset')
  })

  it('refresh delegates to list.refresh', () => {
    const w = shallowMount(ChromeOsScanList)
    const r = vi.fn()
    w.vm.$.setupState.list = { refresh: r }
    w.vm.$.setupState.refresh()
    expect(r).toHaveBeenCalled()
  })

  it('handleBulkUpdateErrors stores errors', () => {
    const w = shallowMount(ChromeOsScanList)
    w.vm.$.setupState.handleBulkUpdateErrors([{ id: 1 }])
    expect(w.vm.$.setupState.bulkUpdateErrors).toEqual([{ id: 1 }])
  })
})
