import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/ip-address-restriction', () => ({
  transformIpAddressRestriction: vi.fn((d) => ({ ...d, _t: 'ip' })),
  transformIpAddressRestrictionForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import {
  getIpAddressRestrictionApi,
  createIpAddressRestrictionApi,
  updateIpAddressRestrictionApi,
  deleteIpAddressRestrictionApi,
} from '../ip-address-restriction-api'

describe('ip-address-restriction-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getIpAddressRestrictionApi posts to /ipAddressRestriction/search/byqual', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getIpAddressRestrictionApi()
    expect(api.post).toHaveBeenCalledWith('/ipAddressRestriction/search/byqual', {}, expect.objectContaining({ params: { size: 1000, offset: 0 } }))
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getIpAddressRestrictionApi uses custom limit and offset', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await getIpAddressRestrictionApi(20, 40)
    expect(api.post).toHaveBeenCalledWith(expect.any(String), {}, expect.objectContaining({ params: { size: 20, offset: 40 } }))
  })

  it('createIpAddressRestrictionApi posts to /ipAddressRestriction and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 5 })
    const result = await createIpAddressRestrictionApi({ ipRange: '10.0.0.0/8' })
    expect(api.post).toHaveBeenCalledWith('/ipAddressRestriction', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'ip')
  })

  it('updateIpAddressRestrictionApi patches /ipAddressRestriction/{id}', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    const result = await updateIpAddressRestrictionApi({ id: 5, ipRange: '192.168.0.0/16' })
    expect(api.patch).toHaveBeenCalledWith('/ipAddressRestriction/5', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'ip')
  })

  it('deleteIpAddressRestrictionApi deletes /ipAddressRestriction/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await deleteIpAddressRestrictionApi(9)
    expect(api.delete).toHaveBeenCalledWith('/ipAddressRestriction/9', expect.any(Object))
  })
})
