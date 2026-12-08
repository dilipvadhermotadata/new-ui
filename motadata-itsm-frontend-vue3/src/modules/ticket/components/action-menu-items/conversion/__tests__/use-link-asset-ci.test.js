import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

const mockGetServiceCatalogApi = vi.fn()
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

const availableModules = ref(['asset', 'cmdb'])
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

import { useLinkAssetCi } from '../use-link-asset-ci'

beforeEach(() => {
  mockGetServiceCatalogApi.mockReset()
  availableModules.value = ['asset', 'cmdb']
})

describe('useLinkAssetCi', () => {
  it('shows both buttons when target SR enables both toggles and both modules are licensed', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const id = ref(10)
    const { showAssetLinkButton, showCiLinkButton } = useLinkAssetCi(() => id.value)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith(10)
    expect(showAssetLinkButton.value).toBe(true)
    expect(showCiLinkButton.value).toBe(true)
  })

  it('hides a button when the matching target SR toggle is OFF', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: false,
    })
    const { showAssetLinkButton, showCiLinkButton } = useLinkAssetCi(() => 5)
    await flushPromises()
    expect(showAssetLinkButton.value).toBe(true)
    expect(showCiLinkButton.value).toBe(false)
  })

  it('hides the asset button when the Asset module is not licensed even if the toggle is ON', async () => {
    availableModules.value = ['cmdb']
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const { showAssetLinkButton, showCiLinkButton } = useLinkAssetCi(() => 5)
    await flushPromises()
    expect(showAssetLinkButton.value).toBe(false)
    expect(showCiLinkButton.value).toBe(true)
  })

  it('does not fetch config and hides both buttons when there is no target service id', async () => {
    const { showAssetLinkButton, showCiLinkButton } = useLinkAssetCi(() => undefined)
    await flushPromises()
    expect(mockGetServiceCatalogApi).not.toHaveBeenCalled()
    expect(showAssetLinkButton.value).toBe(false)
    expect(showCiLinkButton.value).toBe(false)
  })

  it('maps selected assets/CIs to "id:model" payload strings', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const { selectedAssets, selectedCi, assetLinkIds, ciLinkIds } = useLinkAssetCi(() => 5)
    await flushPromises()
    selectedAssets.value = [{ id: 1, model: 'asset_hardware' }]
    selectedCi.value = [{ id: 2, model: 'cmdb' }]
    await nextTick()
    expect(assetLinkIds.value).toEqual(['1:asset_hardware'])
    expect(ciLinkIds.value).toEqual(['2:cmdb'])
  })

  it('resets the selection when the target service id changes', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({
      allowRequesterToLinkMyAsset: true,
      allowRequesterToLinkMyCi: true,
    })
    const id = ref(5)
    const { selectedAssets, assetLinkIds } = useLinkAssetCi(() => id.value)
    await flushPromises()
    selectedAssets.value = [{ id: 1, model: 'asset_hardware' }]
    await nextTick()
    expect(assetLinkIds.value).toEqual(['1:asset_hardware'])
    id.value = 6
    await flushPromises()
    expect(assetLinkIds.value).toEqual([])
  })

  it('falls back to hidden buttons when the config fetch fails', async () => {
    mockGetServiceCatalogApi.mockRejectedValue(new Error('boom'))
    const { showAssetLinkButton, showCiLinkButton } = useLinkAssetCi(() => 5)
    await flushPromises()
    expect(showAssetLinkButton.value).toBe(false)
    expect(showCiLinkButton.value).toBe(false)
  })
})
