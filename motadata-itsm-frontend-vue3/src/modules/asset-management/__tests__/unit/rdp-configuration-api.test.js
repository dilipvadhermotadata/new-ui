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

vi.mock('@data/rdp-configuration', () => ({
  transformRdpConfiguration: vi.fn((d) => d),
  transformRdpConfigurationForServer: vi.fn((d) => d),
  transformRdpAgents: vi.fn((d) => d),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import Api from '@api'
import {
  getRdpConfigurationApi,
  updateRdpConfigurationApi,
  rdpConfigurationApi,
  getReloadCertificateApi,
  getReloadSessionApi,
  getRdpRecordingFoldersApi,
  getRdpAgentsApi,
  deleteRdpAgentsApi,
  restoreRdpAgentsApi,
} from '../../api/rdp-configuration-api'

import api from '@api'

describe('rdp-configuration API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRdpConfigurationApi', () => {
    it('GETs /asset/rdpsetting and transforms response', async () => {
      api.get.mockResolvedValueOnce({ port: 3389 })
      const result = await getRdpConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/asset/rdpsetting')
      expect(result).toHaveProperty('port', 3389)
    })
  })

  describe('updateRdpConfigurationApi', () => {
    it('patches /asset/rdpsetting and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ port: 3390 })
      const result = await updateRdpConfigurationApi({ port: 3390 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/rdpsetting',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('port', 3390)
    })
  })

  describe('rdpConfigurationApi', () => {
    it('posts to /rdp/fixRdp with transformed data', async () => {
      api.post.mockResolvedValueOnce({})
      await rdpConfigurationApi({ host: 'rdp.example.com' })
      expect(api.post).toHaveBeenCalledWith(
        '/rdp/fixRdp',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getReloadCertificateApi', () => {
    it('GETs /rdp/reloadCertificate', async () => {
      api.get.mockResolvedValueOnce({})
      await getReloadCertificateApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/reloadCertificate', expect.any(Object))
    })
  })

  describe('getReloadSessionApi', () => {
    it('GETs /rdp/updatemaxusersessions', async () => {
      api.get.mockResolvedValueOnce({})
      await getReloadSessionApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/updatemaxusersessions', expect.any(Object))
    })
  })

  describe('getRdpRecordingFoldersApi', () => {
    it('GETs /rdp/recordings/folder', async () => {
      api.get.mockResolvedValueOnce(['/recordings/folder1'])
      const result = await getRdpRecordingFoldersApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/recordings/folder')
      expect(result).toEqual(['/recordings/folder1'])
    })
  })

  describe('getRdpAgentsApi', () => {
    it('posts to /rdpagent/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getRdpAgentsApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/rdpagent/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 2)
    })

    it('pushes deletedQuery when archived filter is present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRdpAgentsApi({}, { archived: true }, 10, 0)
      expect(api.post).toHaveBeenCalled()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRdpAgentsApi({}, {}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })
  })

  describe('deleteRdpAgentsApi', () => {
    it('calls DELETE /rdpagent/bulk/delete and returns failed array', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await deleteRdpAgentsApi([1], true)
      expect(api.delete).toHaveBeenCalledWith('/rdpagent/bulk/delete', expect.any(Object))
      expect(result).toHaveProperty('failed')
      expect(Array.isArray(result.failed)).toBe(true)
    })

    it('handles empty successIds', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [], failerIds: {} })
      const result = await deleteRdpAgentsApi([1], false)
      expect(result.failed).toEqual([])
    })

    it('maps failerIds to failed array', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { '10': { userMessage: 'Cannot delete' } },
      })
      const result = await deleteRdpAgentsApi([10], true)
      expect(result.failed).toEqual([{ id: 10, message: 'Cannot delete' }])
    })
  })

  describe('restoreRdpAgentsApi', () => {
    it('patches /rdpagent/bulk/restore with objectIds and returns failed', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [5], failerIds: {} })
      const result = await restoreRdpAgentsApi([5])
      expect(api.patch).toHaveBeenCalledWith('/rdpagent/bulk/restore', { objectIds: [5] })
      expect(result).toHaveProperty('failed')
    })
  })
})
