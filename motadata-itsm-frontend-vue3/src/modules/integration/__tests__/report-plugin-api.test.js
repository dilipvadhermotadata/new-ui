import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

import { getReportPluginListApi, deleteReportPluginApi } from '../report-plugin-api'

describe('report-plugin-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getReportPluginListApi', () => {
    it('calls correct GET endpoint with pagination', async () => {
      Api.get.mockResolvedValueOnce([])
      await getReportPluginListApi(50, 0)
      expect(Api.get).toHaveBeenCalledWith('/analytics/pluginreports/list', {
        params: { offset: 0, size: 50 },
        notify: false,
      })
    })

    it('uses default size 1000', async () => {
      Api.get.mockResolvedValueOnce([])
      await getReportPluginListApi()
      const [, opts] = Api.get.mock.calls[0]
      expect(opts.params.size).toBe(1000)
    })

    it('maps string array to objects with name and generated id', async () => {
      Api.get.mockResolvedValueOnce(['report-a', 'report-b'])
      const result = await getReportPluginListApi()
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({ name: 'report-a', id: 'mock-id' })
      expect(result.total).toBe(2)
    })

    it('handles null response', async () => {
      Api.get.mockResolvedValueOnce(null)
      const result = await getReportPluginListApi()
      expect(result.items).toHaveLength(0)
    })
  })

  describe('deleteReportPluginApi', () => {
    it('posts to /analytics/pluginreports/remove with plugin name', async () => {
      Api.post.mockResolvedValueOnce({})
      await deleteReportPluginApi('report-a')
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/pluginreports/remove',
        { name: 'report-a' },
        expect.any(Object)
      )
    })
  })
})
