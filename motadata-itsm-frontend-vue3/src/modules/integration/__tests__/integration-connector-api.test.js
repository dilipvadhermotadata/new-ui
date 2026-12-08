import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/rdp-configuration', () => ({
  transformRdpAgents: vi.fn((d) => ({ ...d, _transformed: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'relational' })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))
vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

import {
  getIntegrationConnectorsApi,
  deleteIntegrationConnectorApi,
  restoreIntegrationConnectorApi,
} from '../integration-connector-api'

describe('integration-connector-api', () => {
  beforeEach(() => { vi.clearAllMocks() })

  describe('getIntegrationConnectorsApi', () => {
    it('posts to correct endpoint with pagination', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getIntegrationConnectorsApi({}, {}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/integration-connector/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('adds archived filter when filters.archived is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getIntegrationConnectorsApi({}, { archived: true })
      const [, body] = Api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('transforms items', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getIntegrationConnectorsApi({}, {})
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  describe('deleteIntegrationConnectorApi', () => {
    it('calls bulk delete endpoint', async () => {
      Api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await deleteIntegrationConnectorApi([1], true)
      expect(Api.delete).toHaveBeenCalledWith(
        '/integration-connector/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1] } })
      )
      expect(result.failed).toHaveLength(0)
    })

    it('returns failed ids', async () => {
      Api.delete.mockResolvedValueOnce({ successIds: [], failerIds: { 2: { userMessage: 'err' } } })
      const result = await deleteIntegrationConnectorApi([2], true)
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0]).toEqual({ id: 2, message: 'err' })
    })
  })

  describe('restoreIntegrationConnectorApi', () => {
    it('patches bulk restore endpoint', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [3], failerIds: {} })
      const result = await restoreIntegrationConnectorApi([3])
      expect(Api.patch).toHaveBeenCalledWith('/integration-connector/bulk/restore', { objectIds: [3] })
      expect(result.failed).toHaveLength(0)
    })
  })
})
