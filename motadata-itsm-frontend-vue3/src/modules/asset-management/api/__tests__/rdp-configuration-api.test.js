import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/rdp-configuration', () => ({
  transformRdpConfiguration: vi.fn((d) => ({ ...d, _transformed: true })),
  transformRdpConfigurationForServer: vi.fn((d) => ({ ...d, _server: true })),
  transformRdpAgents: vi.fn((d) => ({ ...d, _agent: true })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))
vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
}))

import api from '@api'
import { successToast } from '@motadata/ui'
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
} from '../rdp-configuration-api'

describe('rdp-configuration-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRdpConfigurationApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue({ id: 1 })
      await getRdpConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/asset/rdpsetting')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getRdpConfigurationApi()
      expect(result._transformed).toBe(true)
    })
  })

  describe('updateRdpConfigurationApi', () => {
    it('calls api.patch with correct URL', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      await updateRdpConfigurationApi({ enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/rdpsetting',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 1 })
      const result = await updateRdpConfigurationApi({ enabled: true })
      expect(result._transformed).toBe(true)
    })
  })

  describe('rdpConfigurationApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({})
      await rdpConfigurationApi({ port: 3389 })
      expect(api.post).toHaveBeenCalledWith(
        '/rdp/fixRdp',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getReloadCertificateApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue({})
      await getReloadCertificateApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/reloadCertificate', expect.any(Object))
    })
  })

  describe('getReloadSessionApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue({})
      await getReloadSessionApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/updatemaxusersessions', expect.any(Object))
    })
  })

  describe('getRdpRecordingFoldersApi', () => {
    it('calls api.get with correct URL', async () => {
      api.get.mockResolvedValue([])
      await getRdpRecordingFoldersApi()
      expect(api.get).toHaveBeenCalledWith('/rdp/recordings/folder')
    })
  })

  describe('getRdpAgentsApi', () => {
    it('calls api.post with correct URL', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRdpAgentsApi(null, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/rdpagent/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('returns transformed agent items and total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getRdpAgentsApi(null, {}, 10, 0)
      expect(result.total).toBe(2)
      expect(result.items[0]._agent).toBe(true)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRdpAgentsApi(null, {}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/rdpagent/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })
  })

  describe('deleteRdpAgentsApi', () => {
    it('calls api.delete with correct URL', async () => {
      api.delete.mockResolvedValue({ successIds: [], failerIds: {} })
      await deleteRdpAgentsApi([1, 2], true)
      expect(api.delete).toHaveBeenCalledWith(
        '/rdpagent/bulk/delete',
        expect.objectContaining({
          data: { objectIds: [1, 2] },
          params: { isPermanentDelete: true },
        })
      )
    })

    it('returns failed items from failerIds', async () => {
      api.delete.mockResolvedValue({ successIds: [], failerIds: { 5: { userMessage: 'Cannot delete' } } })
      const result = await deleteRdpAgentsApi([5], true)
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0].id).toBe(5)
      expect(result.failed[0].message).toBe('Cannot delete')
    })

    it('calls successToast when there are successIds on permanent delete', async () => {
      api.delete.mockResolvedValue({ successIds: [1, 2], failerIds: {} })
      await deleteRdpAgentsApi([1, 2], true)
      expect(successToast).toHaveBeenCalled()
    })

    it('calls successToast on archive (isPermanentDelete = false)', async () => {
      api.delete.mockResolvedValue({ successIds: [1], failerIds: {} })
      await deleteRdpAgentsApi([1], false)
      expect(successToast).toHaveBeenCalled()
    })

    it('calls successToast when isPermanentDelete is undefined', async () => {
      api.delete.mockResolvedValue({ successIds: [1], failerIds: {} })
      await deleteRdpAgentsApi([1], undefined)
      expect(successToast).toHaveBeenCalled()
    })
  })

  describe('restoreRdpAgentsApi', () => {
    it('calls api.patch with correct URL and body', async () => {
      api.patch.mockResolvedValue({ successIds: [], failerIds: {} })
      await restoreRdpAgentsApi([3, 4])
      expect(api.patch).toHaveBeenCalledWith(
        '/rdpagent/bulk/restore',
        { objectIds: [3, 4] }
      )
    })

    it('returns failed items from failerIds', async () => {
      api.patch.mockResolvedValue({
        successIds: [],
        failerIds: { 3: { userMessage: 'Cannot restore' } },
      })
      const result = await restoreRdpAgentsApi([3])
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0].id).toBe(3)
      expect(result.failed[0].message).toBe('Cannot restore')
    })

    it('calls successToast when there are successIds', async () => {
      api.patch.mockResolvedValue({ successIds: [3, 4], failerIds: {} })
      await restoreRdpAgentsApi([3, 4])
      expect(successToast).toHaveBeenCalled()
    })
  })
})
