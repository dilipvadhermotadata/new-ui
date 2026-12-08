import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/webhook-endpoints', () => ({
  transformWbehookEndpointForList: vi.fn((d) => ({ ...d, _transformed: true })),
  transformWebhookEndpointForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'relational' })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

import {
  searchWebhookEndpointApi,
  createWebhookEndpointApi,
  updateWebhookEndpointApi,
  deleteWebhookEndpointApi,
  getWebhookAuthToken,
} from '../webhook-endpointa-api'

describe('webhook-endpointa-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('searchWebhookEndpointApi', () => {
    it('posts to correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchWebhookEndpointApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/webhook/config/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('uses default size 10 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchWebhookEndpointApi({})
      const [, , options] = Api.post.mock.calls[0]
      expect(options.params.size).toBe(10)
    })

    it('sends qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchWebhookEndpointApi({ name: 'hook' })
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('sends no qualDetails when filter.name is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchWebhookEndpointApi({})
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('transforms items and returns total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await searchWebhookEndpointApi({})
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(3)
    })
  })

  describe('createWebhookEndpointApi', () => {
    it('posts to /webhook/config and transforms response', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createWebhookEndpointApi({ name: 'hook' })
      expect(Api.post).toHaveBeenCalledWith(
        '/webhook/config',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateWebhookEndpointApi', () => {
    it('patches /webhook/config/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateWebhookEndpointApi({ id: 4, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/webhook/config/4',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('deleteWebhookEndpointApi', () => {
    it('deletes /webhook/config/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteWebhookEndpointApi(4)
      expect(Api.delete).toHaveBeenCalledWith('/webhook/config/4', expect.any(Object))
    })
  })

  describe('getWebhookAuthToken', () => {
    it('gets /webhook/generate/apikey and transforms response', async () => {
      Api.get.mockResolvedValueOnce({ token: 'abc' })
      const result = await getWebhookAuthToken()
      expect(Api.get).toHaveBeenCalledWith('/webhook/generate/apikey')
      expect(result._transformed).toBe(true)
    })
  })
})
