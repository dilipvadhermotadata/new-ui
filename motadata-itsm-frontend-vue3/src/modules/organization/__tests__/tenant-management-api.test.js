import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
vi.mock('@/utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((f, op, val) => ({ f, op, val })),
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q })),
}))
vi.mock('@/data/tenant-management', () => ({
  transformTenant: vi.fn((d) => ({ ...d, _t: 'tenant' })),
  transformTenantForCreate: vi.fn((d) => ({ ...d, _create: true })),
  transformTenantForUpdate: vi.fn((d) => ({ ...d, _update: true })),
  transformCount: vi.fn((d) => ({ count: d })),
}))

import api from '@api'
import {
  getTenantApi,
  createTenantApi,
  updateTenantApi,
  enableDisableTenantApi,
  updateSubdomainApi,
  getCountsApi,
} from '../tenant-management-api'

describe('tenant-management-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getTenantApi', () => {
    it('posts to /tenant/search/byqual without filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getTenantApi()
      expect(api.post).toHaveBeenCalledWith('/tenant/search/byqual', expect.any(Object), expect.any(Object))
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('applies name filter when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getTenantApi({ name: 'Acme' })
      expect(result.items).toHaveLength(1)
    })
  })

  it('createTenantApi posts to /tenant/create and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 5 })
    const result = await createTenantApi({ name: 'Acme Corp' })
    expect(api.post).toHaveBeenCalledWith('/tenant/create', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'tenant')
  })

  it('updateTenantApi patches /tenant/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    const result = await updateTenantApi({ id: 5, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith('/tenant/5', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'tenant')
  })

  it('enableDisableTenantApi patches /tenant/{id}/disable with inverted enabled', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    await enableDisableTenantApi({ id: 3, enabled: true })
    expect(api.patch).toHaveBeenCalledWith('/tenant/3/disable', { disabled: false }, expect.any(Object))
  })

  it('updateSubdomainApi patches /tenant/{id}/update/subdomain', async () => {
    api.patch.mockResolvedValueOnce({ id: 2 })
    await updateSubdomainApi({ id: 2, subdomain: 'acme' })
    expect(api.patch).toHaveBeenCalledWith('/tenant/2/update/subdomain', { subdomain: 'acme' }, expect.any(Object))
  })

  it('getCountsApi gets /tenant/license/count and transforms', async () => {
    api.get.mockResolvedValueOnce(42)
    const result = await getCountsApi()
    expect(api.get).toHaveBeenCalledWith('/tenant/license/count')
    expect(result).toEqual({ count: 42 })
  })
})
