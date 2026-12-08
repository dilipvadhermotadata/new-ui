import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/integration', () => ({
  transformIntegration: vi.fn((d) => ({ ...d, _transformed: true })),
  transformIntegrationForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformAppIntegration: vi.fn((d) => ({ ...d, _appTransformed: true })),
  transformAppIntegrationForServer: vi.fn((d) => ({ ...d, _appServer: true })),
}))

import {
  getIntegrationsApi,
  createIntegrationApi,
  updateIntegrationApi,
  deleteIntegrationApi,
  getAppIntegrationsApi,
  createAppIntegrationApi,
  updateAppIntegrationApi,
  deleteAppIntegrationApi,
} from '../integration-api'

describe('integration-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getIntegrationsApi', () => {
    it('calls correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getIntegrationsApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/integrationbase/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getIntegrationsApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/integrationbase/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('transforms items and returns total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getIntegrationsApi({})
      expect(result.total).toBe(1)
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  describe('createIntegrationApi', () => {
    it('posts to correct endpoint and transforms response', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createIntegrationApi({ name: 'test' })
      expect(Api.post).toHaveBeenCalledWith(
        '/integrationbase',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateIntegrationApi', () => {
    it('patches correct endpoint with id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateIntegrationApi({ id: 5, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/integrationbase/5',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteIntegrationApi', () => {
    it('deletes correct endpoint', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteIntegrationApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/integrationbase/5', expect.any(Object))
    })
  })

  describe('getAppIntegrationsApi', () => {
    it('calls correct endpoint', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAppIntegrationsApi({}, 20, 5)
      expect(Api.post).toHaveBeenCalledWith(
        '/app/integration/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 5, size: 20 } })
      )
    })

    it('transforms app items', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
      const result = await getAppIntegrationsApi({})
      expect(result.items[0]._appTransformed).toBe(true)
    })
  })

  describe('createAppIntegrationApi', () => {
    it('posts to /app/integration', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createAppIntegrationApi({ name: 'app' })
      expect(Api.post).toHaveBeenCalledWith(
        '/app/integration',
        expect.objectContaining({ _appServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updateAppIntegrationApi', () => {
    it('patches /app/integration/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateAppIntegrationApi({ id: 3 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/app/integration/3',
        expect.objectContaining({ _appServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteAppIntegrationApi', () => {
    it('deletes /app/integration/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteAppIntegrationApi(3)
      expect(Api.delete).toHaveBeenCalledWith('/app/integration/3', expect.any(Object))
    })
  })
})
