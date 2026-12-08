import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@/data/credentials', () => ({
  transformCredentials: vi.fn((d) => ({ ...d, transformed: true })),
  transformCredentialsForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// credentials-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getCredentialsApi,
  createCredentialsApi,
  updateCredentialsApi,
  deleteCredentialsApi,
  getSupportedDataCloudCredentialsApi,
  testCredentialsApi,
} from '../../api/credentials-api'

describe('credentials-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getCredentialsApi', () => {
    it('posts to /credential/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/credential/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformCredentials', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCredentialsApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/credential/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('builds qualifications when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ name: 'SSH' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('does not build qualifications when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getCredentialsApi({}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeUndefined()
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createCredentialsApi', () => {
    it('posts to /credential', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createCredentialsApi({ name: 'SSH' })
      expect(api.post).toHaveBeenCalledWith('/credential', expect.any(Object), expect.any(Object))
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createCredentialsApi({ name: 'SSH' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateCredentialsApi', () => {
    it('patches to /credential/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateCredentialsApi({ id: 3, name: 'WMI' })
      expect(api.patch).toHaveBeenCalledWith(
        '/credential/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateCredentialsApi({ id: 3 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteCredentialsApi', () => {
    it('deletes to /credential/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteCredentialsApi(9)
      expect(api.delete).toHaveBeenCalledWith('/credential/9', expect.any(Object))
    })
  })

  describe('getSupportedDataCloudCredentialsApi', () => {
    it('gets /credential/supportedData', async () => {
      api.get.mockResolvedValueOnce({ data: [] })
      await getSupportedDataCloudCredentialsApi()
      expect(api.get).toHaveBeenCalledWith('/credential/supportedData')
    })
  })

  describe('testCredentialsApi', () => {
    it('posts to /credential/test', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      await testCredentialsApi({ credentialRest: { type: 'SSH' }, ipAddress: '10.0.0.1' })
      expect(api.post).toHaveBeenCalledWith(
        '/credential/test',
        expect.objectContaining({ ipAddress: '10.0.0.1' })
      )
    })

    it('includes transformed credentialRest in payload', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      await testCredentialsApi({ credentialRest: { type: 'SSH' }, ipAddress: '10.0.0.1' })
      const payload = api.post.mock.calls[0][1]
      expect(payload).toHaveProperty('credentialRest')
      expect(payload.credentialRest.server).toBe(true)
    })

    it('forwards pollerId in the payload', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      await testCredentialsApi({
        credentialRest: { type: 'SNMP' },
        ipAddress: '10.0.0.5',
        pollerId: 17,
      })
      const payload = api.post.mock.calls[0][1]
      expect(payload).toHaveProperty('pollerId', 17)
    })

    it('sends no per-request timeout so the client default (120s) applies', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      await testCredentialsApi({
        credentialRest: { type: 'SSH' },
        ipAddress: '10.0.0.1',
        pollerId: 1,
      })
      expect(api.post.mock.calls[0][2]).toBeUndefined()
    })
  })
})
