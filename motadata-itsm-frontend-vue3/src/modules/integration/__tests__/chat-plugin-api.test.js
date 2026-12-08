import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

import { getChatPluginListApi, deleteChatPluginApi } from '../chat-plugin-api'

describe('chat-plugin-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getChatPluginListApi', () => {
    it('calls correct GET endpoint with pagination', async () => {
      Api.get.mockResolvedValueOnce([])
      await getChatPluginListApi(50, 0)
      expect(Api.get).toHaveBeenCalledWith('/pluginchatbots/list', {
        params: { offset: 0, size: 50 },
        notify: false,
      })
    })

    it('uses default size 1000', async () => {
      Api.get.mockResolvedValueOnce([])
      await getChatPluginListApi()
      expect(Api.get).toHaveBeenCalledWith('/pluginchatbots/list', {
        params: { offset: 0, size: 1000 },
        notify: false,
      })
    })

    it('maps string array to objects with name and generated id', async () => {
      Api.get.mockResolvedValueOnce(['plugin-a', 'plugin-b'])
      const result = await getChatPluginListApi()
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({ name: 'plugin-a', id: 'mock-id' })
      expect(result.total).toBe(2)
    })

    it('handles null response', async () => {
      Api.get.mockResolvedValueOnce(null)
      const result = await getChatPluginListApi()
      expect(result.items).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })

  describe('deleteChatPluginApi', () => {
    it('posts to /pluginchatbots/remove with plugin name', async () => {
      Api.post.mockResolvedValueOnce({})
      await deleteChatPluginApi('plugin-a')
      expect(Api.post).toHaveBeenCalledWith('/pluginchatbots/remove', { name: 'plugin-a' })
    })
  })
})
