import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/auto-task-create', () => ({
  transformAutoTaskCreate: vi.fn((d) => ({ ...d, transformed: true })),
  transformAutoTaskCreateForServer: vi.fn((d) => ({ ...d, forServer: true })),
  transformAutoTaskCreateForList: vi.fn((d) => ({ ...d, forList: true })),
}))

import api from '@/api'
import {
  getAutoTaskCreatesApi,
  createAutoTaskCreateApi,
  getAutoTaskCreateApi,
  updateAutoTaskCreateApi,
  deleteAutoTaskCreateApi,
  toggleEnableApi,
} from '../auto-task-create-api'
import {
  transformAutoTaskCreate,
  transformAutoTaskCreateForServer,
  transformAutoTaskCreateForList,
} from '@/data/auto-task-create'

describe('auto-task-create-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAutoTaskCreatesApi', () => {
    it('POSTs to /task/AutoTaskCreate/search/byqual with default size 1000 and offset 0', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAutoTaskCreatesApi()
      expect(api.post).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/search/byqual',
        {},
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('passes through provided limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAutoTaskCreatesApi(50, 100)
      expect(api.post).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/search/byqual',
        {},
        { params: { offset: 100, size: 50 }, notify: false }
      )
    })

    it('maps each objectList entry through transformAutoTaskCreateForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getAutoTaskCreatesApi()
      expect(transformAutoTaskCreateForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0].forList).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAutoTaskCreatesApi()
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('createAutoTaskCreateApi', () => {
    it('POSTs to /task/AutoTaskCreate/ with server-transformed payload', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      await createAutoTaskCreateApi({ name: 'X' })
      expect(transformAutoTaskCreateForServer).toHaveBeenCalledWith({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/',
        { name: 'X', forServer: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getAutoTaskCreateApi', () => {
    it('GETs /task/AutoTaskCreate/:id and transforms the response', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getAutoTaskCreateApi(7)
      expect(api.get).toHaveBeenCalledWith('/task/AutoTaskCreate/7')
      expect(transformAutoTaskCreate).toHaveBeenCalledWith({ id: 7 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAutoTaskCreateApi', () => {
    it('PATCHes /task/AutoTaskCreate/:id with server-transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      await updateAutoTaskCreateApi({ id: 9, name: 'Updated' })
      expect(transformAutoTaskCreateForServer).toHaveBeenCalledWith({ id: 9, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/9',
        expect.objectContaining({ id: 9, name: 'Updated', forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('runs the response through transformAutoTaskCreate', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      const result = await updateAutoTaskCreateApi({ id: 9 })
      expect(transformAutoTaskCreate).toHaveBeenCalledWith({ id: 9 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteAutoTaskCreateApi', () => {
    it('DELETEs /task/AutoTaskCreate/:id with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAutoTaskCreateApi(11)
      expect(api.delete).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/11',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes /task/AutoTaskCreate/:id with raw data (not server-transformed)', async () => {
      api.patch.mockResolvedValueOnce({ id: 13, disabled: true })
      await toggleEnableApi(13, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/task/AutoTaskCreate/13',
        { disabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
      // Server transform must NOT run on toggle payload
      expect(transformAutoTaskCreateForServer).not.toHaveBeenCalled()
    })

    it('runs the response through transformAutoTaskCreateForList', async () => {
      api.patch.mockResolvedValueOnce({ id: 13, disabled: false })
      const result = await toggleEnableApi(13, { disabled: false })
      expect(transformAutoTaskCreateForList).toHaveBeenCalledWith({ id: 13, disabled: false })
      expect(result.forList).toBe(true)
    })
  })
})
