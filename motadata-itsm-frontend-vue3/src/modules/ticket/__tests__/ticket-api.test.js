import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((t) => ({ ...t, transformedForList: true })),
  transformTicketForDetail: vi.fn((t) => ({ ...t, transformedForDetail: true })),
  transformTicketForServer: vi.fn((t) => ({ ...t, transformedForServer: true })),
  transformTicketConversionForServer: vi.fn((t) => ({ ...t })),
  transformSolutionForServer: vi.fn((t) => ({ ...t, solutionTransformed: true })),
}))

vi.mock('@/data/watcher', () => ({
  transformWatcher: vi.fn((w) => ({ ...w })),
  transformWatcherForServer: vi.fn((w) => ({ ...w })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildNameFilterQuery: vi.fn((n) => ({ nameQuery: n })),
}))

vi.mock('@/data/report', () => ({
  transformAvailableColumn: vi.fn((c) => ({ ...c, columnTransformed: true })),
  transformExportGridDataForServer: vi.fn((d) => ({ ...d, exportTransformed: true })),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CMDB: 'cmdb',
    CVE_VIEW: 'cve_view',
    VULN_PATCH_CVE_VIEW: 'vuln_patch_cve_view',
  },
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

import api from '@/api'
import {
  searchTicketsApi,
  getApi,
  getMergedRequestApi,
  updateApi,
  createApi,
  bulkUpdateApi,
  archiveApi,
  bulkDeleteApi,
  mergeRequestApi,
  getRequestsForUserApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
  getTaskResourceDetailApi,
  getExportAvailableColumnsApi,
  exportDataApi,
  getChangeScheduleConflictApi,
  sendFeedbackApi,
  getTicketsByStatusIdApi,
} from '../ticket-api.js'
import { successToast } from '@ui'
import {
  transformTicketForDetail,
  transformTicketForList,
  transformTicketForServer,
  transformSolutionForServer,
} from '@/data/ticket'
import { isPortalLogin } from '@/utils/auth'

describe('ticket-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchTicketsApi', () => {
    it('posts to correct search endpoint', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('request', null, 50, 0, null)
      expect(api.post).toHaveBeenCalledWith(
        '/request/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 50 }) })
      )
    })

    it('returns items and total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchTicketsApi('request', null, 50, 0, null)
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
      expect(transformTicketForDetail).toHaveBeenCalled()
    })

    it('includes qualDetails when qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('incident', { qual: 'test' }, 10, 0, null)
      expect(api.post).toHaveBeenCalledWith(
        '/incident/search/byqual',
        expect.objectContaining({ qualDetails: { qual: 'test' } }),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('request', null, undefined, 0, null)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('adds sort_by param when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('request', null, 10, 0, 'createdAt')
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'createdAt' }) })
      )
    })
  })

  describe('getApi', () => {
    it('calls GET with correct URL (non-public)', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getApi('request', 42, false)
      expect(api.get).toHaveBeenCalledWith('/request/42')
    })

    it('calls GET with cportal prefix for public', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getApi('request', 42, true)
      expect(api.get).toHaveBeenCalledWith('/cportal/request/42')
    })

    it('transforms response with transformTicketForDetail', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      await getApi('request', 1, false)
      expect(transformTicketForDetail).toHaveBeenCalledWith({ id: 1 })
    })
  })

  describe('getMergedRequestApi', () => {
    it('calls GET on cportal mergedrequestdetail endpoint', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      await getMergedRequestApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('/cportal/request/mergedrequestdetail/5')
    })
  })

  describe('updateApi', () => {
    it('calls PATCH with correct URL and transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi('incident', { id: 1, status: 'open' }, false)
      expect(api.patch).toHaveBeenCalledWith(
        '/incident/1',
        expect.objectContaining({ transformedForServer: true }),
        expect.any(Object)
      )
      expect(transformTicketForServer).toHaveBeenCalledWith({ status: 'open' })
    })

    it('uses cportal prefix for public update', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi('request', { id: 1 }, true)
      expect(api.patch).toHaveBeenCalledWith(
        '/cportal/request/1',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('createApi', () => {
    it('posts to module endpoint for logged-in user', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createApi('incident', { subject: 'Test' }, false)
      expect(api.post).toHaveBeenCalledWith(
        '/incident',
        expect.objectContaining({ transformedForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('bulkUpdateApi', () => {
    it('calls PATCH on bulk update endpoint', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      await bulkUpdateApi('request', [1, 2], { status: 'closed' })
      expect(api.patch).toHaveBeenCalledWith(
        '/request/bulk/update',
        expect.objectContaining({ objectIds: [1, 2] }),
        expect.any(Object)
      )
    })

    it('returns failed entries from response', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'locked' } },
      })
      const result = await bulkUpdateApi('request', [3], { status: 'closed' })
      expect(result.failed).toEqual([{ id: 3, message: 'locked' }])
    })
  })

  describe('archiveApi', () => {
    it('calls DELETE with correct URL', async () => {
      api.delete.mockResolvedValueOnce({})
      await archiveApi('incident', 7)
      expect(api.delete).toHaveBeenCalledWith('/incident/delete/7', expect.any(Object))
    })
  })

  describe('bulkDeleteApi', () => {
    it('calls DELETE on bulk delete endpoint', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkDeleteApi('request', [1])
      expect(api.delete).toHaveBeenCalledWith(
        '/request/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1] } })
      )
    })
  })

  describe('mergeRequestApi', () => {
    it('posts to request/merge endpoint', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'primary note', 'secondary note', null)
      expect(api.post).toHaveBeenCalledWith(
        'request/merge',
        expect.objectContaining({
          primaryTicketId: 1,
          mergeTicketIds: [2],
        }),
        expect.any(Object)
      )
    })

    it('includes noteData in payload when provided', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'p', 's', { notes: 'some note', noteAttachments: [] })
      expect(api.post).toHaveBeenCalledWith(
        'request/merge',
        expect.objectContaining({ notes: 'some note' }),
        expect.any(Object)
      )
    })
  })

  describe('getRequestsForUserApi', () => {
    it('calls GET on request history endpoint', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRequestsForUserApi(10, 25, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/request/history/10',
        expect.objectContaining({ params: { offset: 0, size: 25 } })
      )
    })

    it('transforms items with transformTicketForList', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getRequestsForUserApi(10, 10, 0)
      expect(transformTicketForList).toHaveBeenCalled()
      expect(result.items).toHaveLength(1)
      expect(result.items[0].transformedForList).toBe(true)
    })
  })

  describe('sendFeedbackApi', () => {
    it('calls GET on sendfeedback endpoint', async () => {
      api.get.mockResolvedValueOnce({})
      await sendFeedbackApi(5)
      expect(api.get).toHaveBeenCalledWith('/request/5/sendfeedback', expect.any(Object))
    })
  })

  describe('getExportAvailableColumnsApi', () => {
    it('calls GET on analytics export supporteddata endpoint', async () => {
      api.get.mockResolvedValueOnce({ exportColumns: [] })
      isPortalLogin.mockReturnValueOnce(false)
      await getExportAvailableColumnsApi('request')
      expect(api.get).toHaveBeenCalledWith(
        '/analytics/export/request/supporteddata',
        expect.any(Object)
      )
    })
  })

  describe('getTicketsByStatusIdApi', () => {
    it('posts to status-specific search endpoint', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTicketsByStatusIdApi(3, 'request', null, 10, 0, null)
      expect(api.post).toHaveBeenCalledWith(
        '/request/search/byqual/3',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 10 }) })
      )
    })
  })

  describe('bulkPermanentDeleteApi', () => {
    it('calls DELETE on bulk permanentdelete endpoint and returns { failed: [] } on success', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi('request', [1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/request/bulk/permanentdelete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'X' }, 2: { userMessage: 'Y' } },
      })
      const result = await bulkPermanentDeleteApi('request', [1, 2])
      expect(result.failed).toEqual([
        { id: 1, message: 'X' },
        { id: 2, message: 'Y' },
      ])
    })
  })

  describe('bulkUnarchiveApi', () => {
    it('calls PATCH on bulk unarchive endpoint and returns { failed: [] } on success', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi('request', [1, 2])
      expect(api.patch).toHaveBeenCalledWith('/request/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'X' }, 2: { userMessage: 'Y' } },
      })
      const result = await bulkUnarchiveApi('request', [1, 2])
      expect(result.failed).toEqual([
        { id: 1, message: 'X' },
        { id: 2, message: 'Y' },
      ])
    })
  })

  describe('getTaskResourceDetailApi', () => {
    it('calls GET on correct ref/task endpoint (non-portal)', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      isPortalLogin.mockReturnValueOnce(false)
      await getTaskResourceDetailApi('request', 5, false)
      expect(api.get).toHaveBeenCalledWith('request/ref/task/5')
    })

    it('uses cportal prefix when isPortalLogin is true', async () => {
      api.get.mockResolvedValueOnce({ id: 1 })
      isPortalLogin.mockReturnValueOnce(true)
      await getTaskResourceDetailApi('request', 5, false)
      expect(api.get).toHaveBeenCalledWith('cportal/request/ref/task/5')
    })
  })
})
