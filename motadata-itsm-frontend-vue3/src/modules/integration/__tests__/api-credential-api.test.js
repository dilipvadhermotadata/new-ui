import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/api-credential', () => ({
  transformApiCredential: vi.fn((d) => ({ ...d, _transformed: true })),
  transformApiCredentialForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'relational' })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

import {
  getApiCredentialsApi,
  createApiCredentialApi,
  updateApiCredentialApi,
  deleteApiCredentialApi,
} from '../api-credential-api'

describe('api-credential-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getApiCredentialsApi', () => {
    it('calls correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiCredentialsApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/apicredential/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('sends qualDetails when filter.name is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiCredentialsApi({ name: 'test' })
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('sends qualDetails when filter.enabled is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiCredentialsApi({ enabled: true })
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('sends no qualDetails when filter is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApiCredentialsApi({})
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('transforms items and returns total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getApiCredentialsApi({})
      expect(result.total).toBe(1)
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  describe('createApiCredentialApi', () => {
    it('posts to /apicredential and transforms response', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createApiCredentialApi({ name: 'cred' })
      expect(Api.post).toHaveBeenCalledWith(
        '/apicredential',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateApiCredentialApi', () => {
    it('patches /apicredential/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      await updateApiCredentialApi({ id: 7, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/apicredential/7',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteApiCredentialApi', () => {
    it('deletes /apicredential/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteApiCredentialApi(7)
      expect(Api.delete).toHaveBeenCalledWith('/apicredential/7', expect.any(Object))
    })
  })
})
