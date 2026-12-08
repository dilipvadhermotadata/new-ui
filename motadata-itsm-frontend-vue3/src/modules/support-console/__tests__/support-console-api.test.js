import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
}))

import api from '@api'
import { reindexApi, updateLogInfoApi, getLogInfoApi } from '../support-console-api'

describe('support-console-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('reindexApi', () => {
    it('POSTs to /reindex with the payload', async () => {
      api.post.mockResolvedValueOnce({})
      await reindexApi({ models: ['ticket'] })
      expect(api.post).toHaveBeenCalledWith(
        '/reindex',
        { models: ['ticket'] },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updateLogInfoApi', () => {
    it('GETs /log/setLogLevel with level param', async () => {
      api.get.mockResolvedValueOnce({})
      await updateLogInfoApi({ level: 'DEBUG' })
      expect(api.get).toHaveBeenCalledWith(
        '/log/setLogLevel',
        expect.objectContaining({ params: { level: 'DEBUG' } })
      )
    })
  })

  describe('getLogInfoApi', () => {
    it('GETs /log/info silently (notify: false)', async () => {
      api.get.mockResolvedValueOnce([])
      await getLogInfoApi()
      expect(api.get).toHaveBeenCalledWith('/log/info', { notify: false })
    })

    it('extracts the ServiceLogger level from the response', async () => {
      api.get.mockResolvedValueOnce([
        { 'com.flotomate.common.logger.ServiceLogger': 'INFO' },
        { 'other.Logger': 'WARN' },
      ])
      const result = await getLogInfoApi()
      expect(result).toEqual({ level: 'INFO' })
    })

    it('returns an undefined level when ServiceLogger is missing', async () => {
      api.get.mockResolvedValueOnce([{ 'other.Logger': 'WARN' }])
      const result = await getLogInfoApi()
      expect(result.level).toBeUndefined()
    })

    it('handles an empty array response', async () => {
      api.get.mockResolvedValueOnce([])
      const result = await getLogInfoApi()
      expect(result).toEqual({ level: undefined })
    })
  })
})
