import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/urgency', () => ({
  transformUrgency: vi.fn((d) => ({ ...d, _t: 'urgency' })),
  transformUrgencyForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { createUrgencyApi, removeUrgencyApi, updateUrgencyApi, updateUrgenciesApi } from '../urgency-api'

describe('urgency-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createUrgencyApi posts to urgency and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    const result = await createUrgencyApi({ name: 'Critical' })
    expect(api.post).toHaveBeenCalledWith('urgency', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'urgency')
  })

  it('removeUrgencyApi deletes urgency/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeUrgencyApi({ id: 2 })
    expect(api.delete).toHaveBeenCalledWith('urgency/2', expect.any(Object))
  })

  it('updateUrgencyApi patches urgency/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    const result = await updateUrgencyApi({ id: 3, name: 'High' })
    expect(api.patch).toHaveBeenCalledWith('urgency/3', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'urgency')
  })

  it('updateUrgenciesApi bulk patches with objOrder', async () => {
    api.patch.mockResolvedValueOnce({})
    await updateUrgenciesApi([{ id: 1, name: 'Critical' }, { id: 2, name: 'High' }])
    expect(api.patch).toHaveBeenCalledWith('urgency/bulk/update', { 1: { name: 'Critical', objOrder: 1 }, 2: { name: 'High', objOrder: 2 } }, expect.any(Object))
  })
})
