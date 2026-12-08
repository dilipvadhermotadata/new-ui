import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/impact', () => ({
  transformImpact: vi.fn((d) => ({ ...d, _t: 'impact' })),
  transformImpactForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { createImpactApi, removeImpactApi, updateImpactApi, updateImpactsApi } from '../impact-api'

describe('impact-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createImpactApi posts to impact and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    const result = await createImpactApi({ name: 'High' })
    expect(api.post).toHaveBeenCalledWith('impact', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'impact')
  })

  it('removeImpactApi deletes impact/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeImpactApi({ id: 2 })
    expect(api.delete).toHaveBeenCalledWith('impact/2', expect.any(Object))
  })

  it('updateImpactApi patches impact/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    const result = await updateImpactApi({ id: 3, name: 'Medium' })
    expect(api.patch).toHaveBeenCalledWith('impact/3', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'impact')
  })

  it('updateImpactsApi bulk patches with objOrder', async () => {
    api.patch.mockResolvedValueOnce({})
    await updateImpactsApi([{ id: 1, name: 'High' }, { id: 2, name: 'Low' }])
    expect(api.patch).toHaveBeenCalledWith('impact/bulk/update', { 1: { name: 'High', objOrder: 1 }, 2: { name: 'Low', objOrder: 2 } }, expect.any(Object))
  })
})
