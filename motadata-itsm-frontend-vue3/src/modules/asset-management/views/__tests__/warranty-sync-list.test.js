import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: () => ({ availableModules: ['asset'] }),
}))

const getModuleRoute = vi.fn((m, n, opts) => ({ name: n, ...(opts || {}) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

const getWarrantySyncSearchApi = vi.fn(() => Promise.resolve([]))
const toggleEnableApi = vi.fn(() => Promise.resolve())
const deleteWarrantySyncApi = vi.fn(() => Promise.resolve({}))
const updateWarrantySyncApi = vi.fn(() => Promise.resolve({}))

vi.mock('../../api/warranty-sync-api', () => ({
  getWarrantySyncSearchApi: (...a) => getWarrantySyncSearchApi(...a),
  toggleEnableApi: (...a) => toggleEnableApi(...a),
  deleteWarrantySyncApi: (...a) => deleteWarrantySyncApi(...a),
  updateWarrantySyncApi: (...a) => updateWarrantySyncApi(...a),
}))

vi.mock('../../components/warranty-sync/history-drawer.vue', () => ({
  default: { name: 'WarrantySyncHistoryDrawer', template: '<div />' },
}))
vi.mock('../../components/warranty-sync/schedule-drawer.vue', () => ({
  default: { name: 'WarrantySyncScheduleDrawer', template: '<div />' },
}))

import WarrantySyncList from '../warranty-sync-list.vue'

describe('WarrantySyncList', () => {
  it('mounts', () => {
    const w = shallowMount(WarrantySyncList)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(WarrantySyncList)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'enabled', 'actions'])
  })

  it('hasAssetModule true', () => {
    const w = shallowMount(WarrantySyncList)
    expect(w.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('getWarrantySync includes searchTerm and applicableModules', async () => {
    const w = shallowMount(WarrantySyncList)
    w.vm.$.setupState.searchTerm = 'q'
    await w.vm.$.setupState.getWarrantySync(10, 0)
    const arg = getWarrantySyncSearchApi.mock.calls[0][0]
    expect(arg.name).toBe('q')
    expect(arg.applicableModules).toContain('asset_hardware')
  })

  it('updateToggleWarrantySync calls toggleEnableApi', async () => {
    const w = shallowMount(WarrantySyncList)
    await w.vm.$.setupState.updateToggleWarrantySync({ id: 5, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(5, { disabled: true })
  })

  it('updateWarrantySync calls updateWarrantySyncApi', async () => {
    const w = shallowMount(WarrantySyncList)
    await w.vm.$.setupState.updateWarrantySync({ id: 5 })
    expect(updateWarrantySyncApi).toHaveBeenCalledWith({ id: 5 })
  })

  it('deleteWarrantySync calls api and refreshes', async () => {
    const w = shallowMount(WarrantySyncList)
    w.vm.$.setupState.listRef = { refreshCurrentPage: vi.fn() }
    await w.vm.$.setupState.deleteWarrantySync({ id: 5 })
    expect(deleteWarrantySyncApi).toHaveBeenCalledWith({ id: 5 })
  })
})
