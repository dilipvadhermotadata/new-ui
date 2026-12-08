import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// vi.mock factories hoist above module scope, so the shared spy registry has to
// hoist with them.
const { api, mk } = vi.hoisted(() => {
  const registry = {}
  return {
    api: registry,
    mk: (name) => (registry[name] = vi.fn(() => Promise.resolve({ items: [] }))),
  }
})

vi.mock('@/modules/asset-management/api/manufacturer-catalog-api', () => ({
  getManufacturerCatalogsApi: mk('manufacturer'),
}))
vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: mk('product'),
}))
vi.mock('@/modules/asset-management/api/asset-group-api', () => ({
  getAssetGroupsApi: mk('assetGroup'),
}))
vi.mock('@/modules/contracts/contracts-api', () => ({ getContractsApi: mk('contract') }))
vi.mock('@/modules/patch-management/patch-management-api', () => ({
  getComputerGroupsApi: mk('computerGroup'),
}))
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: mk('remoteOffice'),
}))
vi.mock('@/modules/packages/packages-api', () => ({ packagesSearchByApi: mk('packages') }))
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: mk('vendor'),
}))

import { useManufacturerStore } from '../manufacturer/manufacturerStore'
import { useProductStore } from '../product/productStore'
import { useAssetGroupStore } from '../asset-group/assetGroupStore'
import { useContractStore } from '../contract/contractStore'
import { useComputerGroupStore } from '../computer-group/computerGroupStore'
import { useRemoteOfficeStore } from '../remote-office/remoteOfficeStore'
import { usePackagesStore } from '../packages/packagesStore'
import { useVendorStore } from '../vendor/vendorStore'

const UNSCOPED = [
  ['manufacturer', useManufacturerStore],
  ['product', useProductStore],
  ['contract', useContractStore],
  ['computerGroup', useComputerGroupStore],
  ['remoteOffice', useRemoteOfficeStore],
  ['packages', usePackagesStore],
  ['vendor', useVendorStore],
]

describe('lookup store wiring', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it.each(UNSCOPED)('%s search passes (filter, limit, 0, params)', async (key, useStore) => {
    const store = useStore()
    store.invalidate()

    await store.search({ displayName: 'x' }, 100)

    expect(api[key]).toHaveBeenCalledWith({ displayName: 'x' }, 100, 0, {})
  })

  it.each(UNSCOPED)('%s resolveIds asks for archived rows by id', async (key, useStore) => {
    const store = useStore()
    store.invalidate()

    await store.resolveIds([4])

    expect(api[key]).toHaveBeenCalledWith({ ids: [4] }, 1, 0, { archived: true })
  })

  // The only entity with a non-default page filter.
  it('vendor loads its page with the empty-displayName filter', async () => {
    const store = useVendorStore()
    store.invalidate()

    await store.loadPage()

    expect(api.vendor).toHaveBeenCalledWith({ displayName: '' }, 1000, 0, {})
  })

  // The only entity whose api takes its scope first.
  it('assetGroup puts moduleName ahead of the filter', async () => {
    const store = useAssetGroupStore()
    store.invalidate()

    await store.search({ name: 'x' }, 100, 'asset')
    await store.resolveIds([9], 'asset')

    expect(api.assetGroup).toHaveBeenNthCalledWith(1, 'asset', { name: 'x' }, 100, 0, {})
    expect(api.assetGroup).toHaveBeenNthCalledWith(2, 'asset', { ids: [9] }, 1, 0, {
      archived: true,
    })
  })

  it('computerGroup forwards per-instance params on both paths', async () => {
    const store = useComputerGroupStore()
    store.invalidate()
    const params = { moduleName: 'patch' }

    await store.search({ name: 'x' }, 100, 'patch', params)
    await store.resolveIds([9], 'patch', params)

    expect(api.computerGroup).toHaveBeenNthCalledWith(1, { name: 'x' }, 100, 0, params)
    expect(api.computerGroup).toHaveBeenNthCalledWith(2, { ids: [9] }, 1, 0, {
      archived: true,
      ...params,
    })
  })
})
