import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) =>
    args ? `${key}:${JSON.stringify(args)}` : key
  ),
  getRootPluaralTranslator: vi.fn(() => (key, count) =>
    count ? `${key}(${count})` : key
  ),
}))

vi.mock('@/data/status', () => ({
  transformStatus: vi.fn((data) => ({ ...data, transformed: true })),
  transformStatusForServer: vi.fn((data) => ({ ...data, forServer: true })),
}))

import {
  createStatusApi,
  removeStatusApi,
  updateStatusApi,
  updateStatusesApi,
} from '../status-api'
import { transformStatus, transformStatusForServer } from '@/data/status'

describe('status-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createStatusApi', () => {
    it('POSTs to "{moduleName}/status" with server-shaped payload and added_successfully message', async () => {
      Api.post.mockResolvedValueOnce({ id: 7, name: 'Open' })
      await createStatusApi('request', { name: 'Open' })

      expect(transformStatusForServer).toHaveBeenCalledWith({ name: 'Open' })
      expect(Api.post).toHaveBeenCalledTimes(1)
      const [url, body, options] = Api.post.mock.calls[0]
      expect(url).toBe('request/status')
      expect(body).toMatchObject({ forServer: true })
      expect(options.message).toContain('added_successfully')
      expect(options.message).toContain('status')
    })

    it('runs response through transformStatus', async () => {
      Api.post.mockResolvedValueOnce({ id: 7 })
      const result = await createStatusApi('request', { name: 'Open' })
      expect(transformStatus).toHaveBeenCalledWith({ id: 7 })
      expect(result).toMatchObject({ id: 7, transformed: true })
    })
  })

  describe('removeStatusApi', () => {
    it('DELETEs "{moduleName}/status/{id}" with removed_successfully message', async () => {
      Api.delete.mockResolvedValueOnce({})
      await removeStatusApi('change', { id: 42 })

      expect(Api.delete).toHaveBeenCalledTimes(1)
      const [url, options] = Api.delete.mock.calls[0]
      expect(url).toBe('change/status/42')
      expect(options.message).toContain('removed_successfully')
    })
  })

  describe('updateStatusApi', () => {
    it('PATCHes "{moduleName}/status/{id}" with server-shaped payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 9, name: 'Closed' })
      await updateStatusApi('problem', { id: 9, name: 'Closed' })

      expect(transformStatusForServer).toHaveBeenCalledWith({ id: 9, name: 'Closed' })
      const [url, body, options] = Api.patch.mock.calls[0]
      expect(url).toBe('problem/status/9')
      expect(body).toMatchObject({ forServer: true })
      expect(options.message).toContain('updated_successfully')
    })

    it('runs response through transformStatus', async () => {
      Api.patch.mockResolvedValueOnce({ id: 9 })
      const result = await updateStatusApi('problem', { id: 9 })
      expect(transformStatus).toHaveBeenCalledWith({ id: 9 })
      expect(result).toMatchObject({ id: 9, transformed: true })
    })
  })

  describe('updateStatusesApi', () => {
    it('PATCHes the bulk endpoint with id-keyed {name, objOrder} payload', async () => {
      Api.patch.mockResolvedValueOnce({})
      const data = [
        { id: 1, name: 'A', order: 1 },
        { id: 2, name: 'B', order: 2 },
      ]
      await updateStatusesApi('request', data)

      const [url, body] = Api.patch.mock.calls[0]
      expect(url).toBe('request/status/bulk/update')
      expect(body).toEqual({
        1: { name: 'A', objOrder: 1 },
        2: { name: 'B', objOrder: 2 },
      })
    })

    it('uses the pluralized translator for the message resource', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateStatusesApi('request', [{ id: 1, name: 'A', order: 1 }])

      const [, , options] = Api.patch.mock.calls[0]
      expect(options.message).toContain('updated_successfully')
      expect(options.message).toContain('status(2)')
    })

    it('handles an empty payload by sending an empty object', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateStatusesApi('request', [])

      const [, body] = Api.patch.mock.calls[0]
      expect(body).toEqual({})
    })
  })
})
