import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/chrome-os-scan', () => ({
  transformChromeOsScanForServer: vi.fn((d) => ({ ...d, server: true })),
  tansformChromeOsScan: vi.fn((d) => ({ ...d, transformed: true })),
}))

import Api from '@api'
import {
  createChromeOsScanApi,
  getChromeOsScanApi,
  updateChromeOsScanApi,
  runNowDiscoveryApi,
  deleteChromeOsScanApi,
} from '../../api/chrome-os-scan-api'

describe('chrome-os-scan API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getChromeOsScanApi posts to /network/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getChromeOsScanApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith('/network/search/byqual', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('createChromeOsScanApi posts to /network', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createChromeOsScanApi({ name: 'Chrome' })
    expect(Api.post).toHaveBeenCalledWith('/network', expect.any(Object), expect.any(Object))
  })

  it('updateChromeOsScanApi patches /network/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    await updateChromeOsScanApi({ id: 3, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/network/3', expect.any(Object), expect.any(Object))
  })

  it('runNowDiscoveryApi posts to /network/:id/runnow/:scanPurpose', async () => {
    Api.post.mockResolvedValueOnce({ id: 5 })
    await runNowDiscoveryApi(5, 'discover_new_asset')
    expect(Api.post).toHaveBeenCalledWith(
      '/network/5/runnow/discover_new_asset',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('deleteChromeOsScanApi deletes /network/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteChromeOsScanApi(7)
    expect(Api.delete).toHaveBeenCalledWith('/network/7', expect.any(Object))
  })
})
