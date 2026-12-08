import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { post: vi.fn(), delete: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k, getRootPluaralTranslator: () => (k) => k }))
vi.mock('@data/task', () => ({
  transformTaskType: vi.fn((d) => ({ ...d, _t: 'tasktype' })),
  transformTaskTypeForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { createTaskType, removeTaskType, updateTaskType, updateTaskTypes } from '../task-type-api'

describe('task-type-api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createTaskType posts to /tasktype and transforms', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    const result = await createTaskType({ name: 'Bug Fix' })
    expect(api.post).toHaveBeenCalledWith('/tasktype', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'tasktype')
  })

  it('removeTaskType deletes /tasktype/{id}', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeTaskType({ id: 2 })
    expect(api.delete).toHaveBeenCalledWith('/tasktype/2', expect.any(Object))
  })

  it('updateTaskType patches /tasktype/{id} and transforms', async () => {
    api.patch.mockResolvedValueOnce({ id: 3 })
    const result = await updateTaskType({ id: 3, name: 'Review' })
    expect(api.patch).toHaveBeenCalledWith('/tasktype/3', expect.any(Object), expect.any(Object))
    expect(result).toHaveProperty('_t', 'tasktype')
  })

  it('updateTaskTypes bulk patches with order from array position', async () => {
    api.patch.mockResolvedValueOnce({})
    await updateTaskTypes([{ id: 10, name: 'A', order: 1 }, { id: 20, name: 'B', order: 2 }])
    expect(api.patch).toHaveBeenCalledWith('/tasktype/bulk/update', { 10: { name: 'A', objOrder: 1 }, 20: { name: 'B', objOrder: 2 } }, expect.any(Object))
  })
})
