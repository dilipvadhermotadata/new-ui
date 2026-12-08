import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/api-integration', () => ({
  transformApiIntegration: vi.fn((d) => ({ ...d, _transformed: true })),
  transformApiIntegrationForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'relational' })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

import {
  getApiIntegrationApi,
  createApiIntegrationApi,
  updateApiIntegrationApi,
  deleteApiIntegrationApi,
  generateApiKeyApi,
} from '../api-integration-api'

describe('api-integration-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getApiIntegrationApi', () => {
    it('calls correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiIntegrationApi({}, 15, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/integration/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 15 } })
      )
    })

    it('includes qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiIntegrationApi({ name: 'my-int' })
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('sends no qualDetails when filter.name is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiIntegrationApi({})
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('transforms items and returns total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getApiIntegrationApi({})
      expect(result.total).toBe(5)
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  describe('createApiIntegrationApi', () => {
    it('posts to /integration', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createApiIntegrationApi({ name: 'new-int' })
      expect(Api.post).toHaveBeenCalledWith(
        '/integration',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateApiIntegrationApi', () => {
    it('patches /integration/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 9 })
      await updateApiIntegrationApi({ id: 9 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/integration/9',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteApiIntegrationApi', () => {
    it('deletes /integration/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteApiIntegrationApi(9)
      expect(Api.delete).toHaveBeenCalledWith('/integration/9', expect.any(Object))
    })
  })

  describe('generateApiKeyApi', () => {
    it('gets /generate/apikey/:id', async () => {
      Api.get.mockResolvedValueOnce({ key: 'abc123' })
      const result = await generateApiKeyApi(9)
      expect(Api.get).toHaveBeenCalledWith('/generate/apikey/9')
      expect(result.key).toBe('abc123')
    })
  })
})
