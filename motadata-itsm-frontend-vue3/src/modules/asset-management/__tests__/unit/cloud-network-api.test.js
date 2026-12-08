import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@/data/cloud-network', () => ({
  transformCloudNetwork: vi.fn((d) => ({ ...d, transformed: true })),
  transformCloudNetworkForServer: vi.fn((d) => ({ ...d, server: true })),
}))

import Api from '@api'
import {
  getCloudNetworkApi,
  createCloudNetworkApi,
  updateCloudNetworkApi,
  deleteCloudNetworkApi,
  runNowDiscoveryApi,
} from '../../api/cloud-network-api'

describe('cloud-network API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getCloudNetworkApi posts to /network/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getCloudNetworkApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith('/network/search/byqual', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('createCloudNetworkApi posts to /network', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createCloudNetworkApi('aws', { name: 'Test' })
    expect(Api.post).toHaveBeenCalledWith('/network', expect.any(Object), expect.any(Object))
  })

  it('updateCloudNetworkApi patches /network/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 2 })
    await updateCloudNetworkApi('azure', { id: 2, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/network/2', expect.any(Object), expect.any(Object))
  })

  it('deleteCloudNetworkApi deletes /network/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteCloudNetworkApi('aws', 4)
    expect(Api.delete).toHaveBeenCalledWith('/network/4', expect.any(Object))
  })

  it('runNowDiscoveryApi posts to /network/:id/runnow/:scanPurpose', async () => {
    Api.post.mockResolvedValueOnce({ id: 3 })
    await runNowDiscoveryApi('aws', 3, 'discover_new_asset')
    expect(Api.post).toHaveBeenCalledWith(
      '/network/3/runnow/discover_new_asset',
      expect.objectContaining({ addAssetInCmdb: false }),
      expect.any(Object)
    )
  })
})
