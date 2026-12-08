import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/priority', () => ({
  transformPriority: vi.fn((d) => ({ ...d, _t: 'priority' })),
  transformPriorityForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { createPriorityApi, removePriorityApi, updatePriorityApi, updatePrioritiesApi } from '../priority-api'

describe('priority-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createPriorityApi posts to priority and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    const result = await createPriorityApi({ name: 'High' })
    expect(api.post).toHaveBeenCalledWith('priority', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'priority')
  })

  it('removePriorityApi deletes priority/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removePriorityApi({ id: 2 })
    expect(api.delete).toHaveBeenCalledWith('priority/2', expect.any(Object))
  })

  it('updatePriorityApi patches priority/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    const result = await updatePriorityApi({ id: 3, name: 'Medium' })
    expect(api.patch).toHaveBeenCalledWith('priority/3', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'priority')
  })

  it('updatePrioritiesApi bulk patches with objOrder', async () => {
    api.patch.mockResolvedValueOnce({})
    await updatePrioritiesApi([{ id: 1, name: 'P1' }, { id: 2, name: 'P2' }])
    expect(api.patch).toHaveBeenCalledWith('priority/bulk/update', { 1: { name: 'P1', objOrder: 1 }, 2: { name: 'P2', objOrder: 2 } }, expect.any(Object))
  })
})
