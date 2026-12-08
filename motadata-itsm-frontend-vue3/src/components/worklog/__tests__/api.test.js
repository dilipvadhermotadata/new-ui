import { describe, it, expect, vi } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({ id: 1 }),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/data/worklog', () => ({
  transformWorkLog: (d) => ({ ...d, transformed: true }),
  transformWorkLogForServer: (d) => d,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => false,
}))

import {
  getWorklogApi,
  getProjectWorklogApi,
  createWorklogApi,
  updateWorklogApi,
  updateWorklogStateApi,
  deleteWorklogApi,
} from '../api'
import api from '@/api'

describe('worklog/api', () => {
  it('getWorklogApi calls api.get and returns items/total', async () => {
    const result = await getWorklogApi('request', 1, 25, 0)
    expect(api.get).toHaveBeenCalledWith(
      'request/1/worklog/',
      expect.objectContaining({ params: { offset: 0, size: 25 } })
    )
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('getWorklogApi transforms items', async () => {
    api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getWorklogApi('request', 1, 25, 0)
    expect(result.items[0].transformed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('getProjectWorklogApi calls api.post', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const result = await getProjectWorklogApi('project', 1, 25, 0)
    expect(api.post).toHaveBeenCalledWith(
      'project/1/task/worklog/',
      {},
      expect.objectContaining({ params: { offset: 0, size: 25 } })
    )
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('createWorklogApi calls api.post and transforms result', async () => {
    api.post.mockResolvedValueOnce({ id: 5, description: 'test' })
    const result = await createWorklogApi('request', 1, { description: 'test' })
    expect(api.post).toHaveBeenCalled()
    expect(result.transformed).toBe(true)
  })

  it('updateWorklogApi calls api.patch', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    const result = await updateWorklogApi('request', 1, { id: 5, description: 'updated' })
    expect(api.patch).toHaveBeenCalledWith(
      'request/1/worklog/5',
      expect.objectContaining({ description: 'updated' }),
      expect.any(Object)
    )
    expect(result.transformed).toBe(true)
  })

  it('updateWorklogStateApi calls api.patch without transform', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    const result = await updateWorklogStateApi('request', 1, { id: 5, state: 'approved' })
    expect(api.patch).toHaveBeenCalledWith(
      'request/1/worklog/5',
      { state: 'approved' },
      expect.any(Object)
    )
    expect(result.transformed).toBe(true)
  })

  it('deleteWorklogApi calls api.delete', async () => {
    await deleteWorklogApi('request', 1, { id: 5 })
    expect(api.delete).toHaveBeenCalledWith(
      'request/1/worklog/5',
      expect.any(Object)
    )
  })
})
