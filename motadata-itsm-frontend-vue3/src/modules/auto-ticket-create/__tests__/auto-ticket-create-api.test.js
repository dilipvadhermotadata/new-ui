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

vi.mock('@/data/auto-ticket-create', () => ({
  transformAutoTicketCreate: vi.fn((d) => ({ ...d, transformed: true })),
  transformAutoTicketCreateForServer: vi.fn((d) => ({ ...d, forServer: true })),
  transformAutoTicketCreateForList: vi.fn((d) => ({ ...d, forList: true })),
}))

import api from '@/api'
import {
  getAutoTicketCreatesApi,
  createAutoTicketCreateApi,
  getAutoTicketCreateApi,
  updateAutoTicketCreateApi,
  deleteAutoTicketCreateApi,
  toggleEnableApi,
} from '../auto-ticket-create-api'
import {
  transformAutoTicketCreate,
  transformAutoTicketCreateForServer,
  transformAutoTicketCreateForList,
} from '@/data/auto-ticket-create'

describe('auto-ticket-create-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAutoTicketCreatesApi', () => {
    it('POSTs to /request/autoticketcreate/search/byqual with default size 1000 and offset 0', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAutoTicketCreatesApi()
      expect(api.post).toHaveBeenCalledWith(
        '/request/autoticketcreate/search/byqual',
        {},
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('passes through provided limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAutoTicketCreatesApi(50, 100)
      expect(api.post).toHaveBeenCalledWith(
        '/request/autoticketcreate/search/byqual',
        {},
        { params: { offset: 100, size: 50 }, notify: false }
      )
    })

    it('falls back to offset=0 when offset is 0/undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAutoTicketCreatesApi(25)
      expect(api.post).toHaveBeenCalledWith(
        '/request/autoticketcreate/search/byqual',
        {},
        { params: { offset: 0, size: 25 }, notify: false }
      )
    })

    it('maps each objectList entry through transformAutoTicketCreateForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getAutoTicketCreatesApi()
      expect(transformAutoTicketCreateForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0].forList).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAutoTicketCreatesApi()
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('createAutoTicketCreateApi', () => {
    it('POSTs to /request/autoticketcreate with server-transformed payload', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      await createAutoTicketCreateApi({ name: 'X' })
      expect(transformAutoTicketCreateForServer).toHaveBeenCalledWith({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/request/autoticketcreate',
        { name: 'X', forServer: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getAutoTicketCreateApi', () => {
    it('GETs /request/autoticketcreate/:id and transforms the response', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getAutoTicketCreateApi(7)
      expect(api.get).toHaveBeenCalledWith('/request/autoticketcreate/7')
      expect(transformAutoTicketCreate).toHaveBeenCalledWith({ id: 7 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateAutoTicketCreateApi', () => {
    it('PATCHes /request/autoticketcreate/:id with server-transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      await updateAutoTicketCreateApi({ id: 9, name: 'Updated' })
      expect(transformAutoTicketCreateForServer).toHaveBeenCalledWith({ id: 9, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/request/autoticketcreate/9',
        expect.objectContaining({ id: 9, name: 'Updated', forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('runs the response through transformAutoTicketCreate', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      const result = await updateAutoTicketCreateApi({ id: 9 })
      expect(transformAutoTicketCreate).toHaveBeenCalledWith({ id: 9 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteAutoTicketCreateApi', () => {
    it('DELETEs /request/autoticketcreate/:id with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteAutoTicketCreateApi(11)
      expect(api.delete).toHaveBeenCalledWith(
        '/request/autoticketcreate/11',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes /request/autoticketcreate/:id with raw data (not server-transformed)', async () => {
      api.patch.mockResolvedValueOnce({ id: 13, disabled: true })
      await toggleEnableApi(13, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/request/autoticketcreate/13',
        { disabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
      // Server transform must NOT run on toggle payload
      expect(transformAutoTicketCreateForServer).not.toHaveBeenCalled()
    })

    it('runs the response through transformAutoTicketCreateForList', async () => {
      api.patch.mockResolvedValueOnce({ id: 13, disabled: false })
      const result = await toggleEnableApi(13, { disabled: false })
      expect(transformAutoTicketCreateForList).toHaveBeenCalledWith({ id: 13, disabled: false })
      expect(result.forList).toBe(true)
    })
  })
})
