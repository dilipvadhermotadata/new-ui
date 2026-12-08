import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

// Mock translators (used at module level in ticket-api.js)
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

// Mock auth utilities
vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

// Mock data transformers
vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((t) => ({ ...t, _transformed: 'list' })),
  transformTicketForDetail: vi.fn((t) => ({ ...t, _transformed: 'detail' })),
  transformTicketForServer: vi.fn((t) => ({ ...t, _transformed: 'server' })),
  transformTicketConversionForServer: vi.fn((t) => ({
    ...t,
    _transformed: 'conversion',
  })),
  transformSolutionForServer: vi.fn((t) => ({
    ...t,
    _transformed: 'solution',
  })),
  transformDiagnosisForServer: vi.fn((t) => ({
    ...t,
    _transformed: 'diagnosis',
  })),
}))

vi.mock('@/data/watcher', () => ({
  transformWatcher: vi.fn((w) => ({ ...w, _transformed: 'watcher' })),
  transformWatcherForServer: vi.fn((w) => ({
    ...w,
    _transformed: 'watcherServer',
  })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(),
  buildNameFilterQuery: vi.fn(),
}))

vi.mock('@/data/report', () => ({
  transformAvailableColumn: vi.fn((c) => ({
    ...c,
    _transformed: 'column',
  })),
  transformExportGridDataForServer: vi.fn((d) => ({
    ...d,
    _transformed: 'export',
  })),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    CMDB: 'cmdb',
  },
}))

// Import after all mocks
import {
  searchTicketsApi,
  getApi,
  getMergedRequestApi,
  updateApi,
  createApi,
  getActiveTicketsApi,
  createSplitRequestApi,
  sendFeedbackApi,
  bulkUpdateApi,
  bulkUpdateRequestSolutionApi,
  bulkUpdateProblemSolutionApi,
  bulkUpdateDiagnosisApi,
  archiveApi,
  bulkDeleteApi,
  mergeRequestApi,
  getRequestsForUserApi,
  bulkUnMarkAsSpamApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
  getTaskResourceDetailApi,
  getExportAvailableColumnsApi,
  exportDataApi,
  getRequestDataFromAPIFieldApi,
  getChangeScheduleConflictApi,
  getTicketsByStatusIdApi,
  getWatcherApi,
  updateWatcherApi,
  conversionApi,
} from '../../ticket-api.js'

import { isLoggedIn, isPortalLogin } from '@/utils/auth'
import { successToast } from '@ui'

describe('ticket-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── searchTicketsApi ──
  describe('searchTicketsApi', () => {
    it('calls POST /moduleName/search/byqual with qualifications', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchTicketsApi('request', { field: 'value' }, 10, 0, 'name')
      expect(Api.post).toHaveBeenCalledWith(
        '/request/search/byqual',
        { qualDetails: { field: 'value' } },
        expect.objectContaining({
          params: { offset: 0, size: 10, sort_by: 'name' },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('detail')
      expect(result.total).toBe(1)
    })

    it('sends empty body when no qualifications', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('request', null, undefined, undefined, null)
      expect(Api.post).toHaveBeenCalledWith(
        '/request/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('defaults offset to 0 and size to 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchTicketsApi('request')
      expect(Api.post).toHaveBeenCalledWith(
        '/request/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })
  })

  // ── getApi ──
  describe('getApi', () => {
    it('calls GET /moduleName/id', async () => {
      Api.get.mockResolvedValueOnce({ id: 1, subject: 'Test' })
      const result = await getApi('request', 42, false)
      expect(Api.get).toHaveBeenCalledWith('/request/42')
      expect(result._transformed).toBe('detail')
    })

    it('uses /cportal prefix when isPublic is true', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      await getApi('request', 42, true)
      expect(Api.get).toHaveBeenCalledWith('/cportal/request/42')
    })
  })

  // ── getMergedRequestApi ──
  describe('getMergedRequestApi', () => {
    it('calls GET /cportal/moduleName/mergedrequestdetail/id', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getMergedRequestApi('request', 10)
      expect(Api.get).toHaveBeenCalledWith('/cportal/request/mergedrequestdetail/10')
      expect(result._transformed).toBe('detail')
    })
  })

  // ── updateApi ──
  describe('updateApi', () => {
    it('calls PATCH /moduleName/id with transformed data', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateApi('request', { id: 1, subject: 'Updated' }, false)
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/1',
        expect.objectContaining({ _transformed: 'server' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('detail')
    })

    it('uses /cportal prefix when isPublic is true', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi('request', { id: 1 }, true)
      expect(Api.patch).toHaveBeenCalledWith(
        '/cportal/request/1',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── createApi ──
  describe('createApi', () => {
    it('calls POST /moduleName with transformed data', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createApi('request', { subject: 'New' }, false)
      expect(Api.post).toHaveBeenCalledWith(
        '/request',
        expect.objectContaining({
          _transformed: 'server',
          captchaInfo: {},
        }),
        expect.any(Object)
      )
    })

    it('uses /cportal prefix when isPublic and logged in', async () => {
      isLoggedIn.mockReturnValue(true)
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createApi('request', { subject: 'New' }, true)
      expect(Api.post).toHaveBeenCalledWith(
        '/cportal/request',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses /public prefix when isPublic and not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createApi('request', { subject: 'New' }, true)
      expect(Api.post).toHaveBeenCalledWith(
        '/public/request',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('passes additionalParams as captchaInfo', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createApi('request', {}, false, { token: 'abc' })
      expect(Api.post).toHaveBeenCalledWith(
        '/request',
        expect.objectContaining({ captchaInfo: { token: 'abc' } }),
        expect.any(Object)
      )
    })
  })

  // ── getActiveTicketsApi ──
  describe('getActiveTicketsApi', () => {
    it('calls POST with correct path pattern', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getActiveTicketsApi('request', 'asset', 5, 'request', null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/request/asset/5/request/activeTickets',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })
  })

  // ── createSplitRequestApi ──
  describe('createSplitRequestApi', () => {
    it('calls POST /moduleName/split/parentId', async () => {
      Api.post.mockResolvedValueOnce({ id: 2 })
      await createSplitRequestApi('request', { subject: 'Split' }, 1)
      expect(Api.post).toHaveBeenCalledWith(
        '/request/split/1',
        expect.objectContaining({ _transformed: 'server' }),
        expect.any(Object)
      )
    })
  })

  // ── sendFeedbackApi ──
  describe('sendFeedbackApi', () => {
    it('calls GET /request/id/sendfeedback', async () => {
      Api.get.mockResolvedValueOnce({})
      await sendFeedbackApi(42)
      expect(Api.get).toHaveBeenCalledWith('/request/42/sendfeedback', expect.any(Object))
    })
  })

  // ── bulkUpdateApi ──
  describe('bulkUpdateApi', () => {
    it('calls PATCH /moduleName/bulk/update with correct payload', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkUpdateApi('request', [1, 2], { status: 'open' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/bulk/update',
        {
          objectIds: [1, 2],
          updateMap: expect.objectContaining({ _transformed: 'server' }),
        },
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'Permission denied' } },
      })
      const result = await bulkUpdateApi('request', [3], { status: 'closed' })
      expect(result.failed).toEqual([{ id: 3, message: 'Permission denied' }])
    })

    it('does not show toast when no successIds', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: {},
      })
      await bulkUpdateApi('request', [], {})
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  // ── bulkUpdateRequestSolutionApi ──
  describe('bulkUpdateRequestSolutionApi', () => {
    it('calls PATCH /request/work/bulk/update', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await bulkUpdateRequestSolutionApi([1], { solution: 'fix' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/work/bulk/update',
        {
          objectIds: [1],
          updateMap: expect.objectContaining({ _transformed: 'solution' }),
        },
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })
  })

  // ── bulkUpdateProblemSolutionApi ──
  describe('bulkUpdateProblemSolutionApi', () => {
    it('calls PATCH /problem/work/bulk/update', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkUpdateProblemSolutionApi([1], { solution: 'root cause' })
      expect(Api.patch).toHaveBeenCalledWith('/problem/work/bulk/update', expect.any(Object), {
        notify: false,
      })
    })
  })

  // ── bulkUpdateDiagnosisApi ──
  describe('bulkUpdateDiagnosisApi', () => {
    it('calls PATCH /request/work/bulk/update with transformed diagnosis payload for request module', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUpdateDiagnosisApi('request', [1, 2], {
        diagnosis: 'root cause text',
        diagnosisFileAttachments: [{ id: 9 }],
      })
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/work/bulk/update',
        {
          objectIds: [1, 2],
          updateMap: expect.objectContaining({ _transformed: 'diagnosis' }),
        },
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('calls PATCH /problem/work/bulk/update for problem module', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [3], failerIds: {} })
      await bulkUpdateDiagnosisApi('problem', [3], {
        diagnosis: 'rca',
        diagnosisFileAttachments: [],
      })
      expect(Api.patch).toHaveBeenCalledWith('/problem/work/bulk/update', expect.any(Object), {
        notify: false,
      })
    })

    it('returns failed entries when the server reports failerIds', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'no permission' } },
      })
      const result = await bulkUpdateDiagnosisApi('request', [5], {
        diagnosis: 'x',
      })
      expect(result.failed).toEqual([{ id: 5, message: 'no permission' }])
    })
  })

  // ── archiveApi ──
  describe('archiveApi', () => {
    it('calls DELETE /moduleName/delete/id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await archiveApi('request', 42)
      expect(Api.delete).toHaveBeenCalledWith('/request/delete/42', expect.any(Object))
    })
  })

  // ── bulkDeleteApi ──
  describe('bulkDeleteApi', () => {
    it('calls DELETE /moduleName/bulk/delete with ids', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkDeleteApi('request', [1, 2])
      expect(Api.delete).toHaveBeenCalledWith('/request/bulk/delete', {
        data: { objectIds: [1, 2] },
      })
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items on partial failure', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'In use' } },
      })
      const result = await bulkDeleteApi('request', [1, 2])
      expect(result.failed).toEqual([{ id: 2, message: 'In use' }])
    })
  })

  // ── mergeRequestApi ──
  describe('mergeRequestApi', () => {
    it('calls POST request/merge with correct payload', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await mergeRequestApi(1, [2, 3], 'primary note', 'secondary note', null)
      expect(Api.post).toHaveBeenCalledWith(
        'request/merge',
        {
          primaryTicketId: 1,
          mergeTicketIds: [2, 3],
          primaryComment: 'primary note',
          secondaryComment: 'secondary note',
        },
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('includes noteData when provided', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'p', 's', {
        notes: 'some notes',
        noteAttachments: [{ id: 1 }],
      })
      expect(Api.post).toHaveBeenCalledWith(
        'request/merge',
        expect.objectContaining({
          notes: 'some notes',
          noteAttachments: [{ id: 1 }],
        }),
        { notify: false }
      )
    })

    it('does not include empty noteAttachments', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'p', 's', {
        notes: 'notes',
        noteAttachments: [],
      })
      const callPayload = Api.post.mock.calls[0][1]
      expect(callPayload.noteAttachments).toBeUndefined()
    })

    it('shows success even when no successIds and no failerIds', async () => {
      Api.post.mockResolvedValueOnce({})
      await mergeRequestApi(1, [2], 'p', 's', null)
      expect(successToast).toHaveBeenCalled()
    })
  })

  // ── getRequestsForUserApi ──
  describe('getRequestsForUserApi', () => {
    it('calls GET /request/history/userId', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getRequestsForUserApi(5, 10, 0)
      expect(Api.get).toHaveBeenCalledWith('/request/history/5', {
        params: { offset: 0, size: 10 },
      })
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('list')
      expect(result.total).toBe(1)
    })
  })

  // ── bulkUnMarkAsSpamApi ──
  describe('bulkUnMarkAsSpamApi', () => {
    it('calls POST /request/bulk/unspam', async () => {
      Api.post.mockResolvedValueOnce({})
      await bulkUnMarkAsSpamApi([1, 2])
      expect(Api.post).toHaveBeenCalledWith(
        '/request/bulk/unspam',
        { objectIds: [1, 2] },
        expect.any(Object)
      )
    })
  })

  // ── bulkUnarchiveApi ──
  describe('bulkUnarchiveApi', () => {
    it('calls PATCH /moduleName/bulk/unarchive and returns { failed: [] } on success', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi('request', [1, 2])
      expect(Api.patch).toHaveBeenCalledWith('/request/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      Api.patch.mockResolvedValueOnce({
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

  // ── bulkPermanentDeleteApi ──
  describe('bulkPermanentDeleteApi', () => {
    it('calls DELETE /moduleName/bulk/permanentdelete and returns { failed: [] } on success', async () => {
      Api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi('request', [1, 2])
      expect(Api.delete).toHaveBeenCalledWith('/request/bulk/permanentdelete', {
        data: { objectIds: [1, 2] },
      })
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      Api.delete.mockResolvedValueOnce({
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

  // ── getTaskResourceDetailApi ──
  describe('getTaskResourceDetailApi', () => {
    it('calls GET moduleName/ref/task/id for technician', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getTaskResourceDetailApi('request', 42)
      expect(Api.get).toHaveBeenCalledWith('request/ref/task/42')
      expect(result._transformed).toBe('detail')
    })

    it('uses cportal prefix for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      Api.get.mockResolvedValueOnce({ id: 1 })
      await getTaskResourceDetailApi('request', 42)
      expect(Api.get).toHaveBeenCalledWith('cportal/request/ref/task/42')
    })
  })

  // ── getExportAvailableColumnsApi ──
  describe('getExportAvailableColumnsApi', () => {
    it('calls GET /analytics/export/moduleName/supporteddata', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.get.mockResolvedValueOnce({
        exportColumns: [{ name: 'col1' }],
      })
      const result = await getExportAvailableColumnsApi('request')
      expect(Api.get).toHaveBeenCalledWith(
        '/analytics/export/request/supporteddata',
        expect.any(Object)
      )
      expect(result.exportColumns).toHaveLength(1)
      expect(result.exportColumns[0]._transformed).toBe('column')
    })

    it('uses /cportal path for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      Api.get.mockResolvedValueOnce({ exportColumns: [] })
      await getExportAvailableColumnsApi('request')
      expect(Api.get).toHaveBeenCalledWith(
        '/analytics/cportal/export/request/supporteddata',
        expect.any(Object)
      )
    })
  })

  // ── exportDataApi ──
  describe('exportDataApi', () => {
    it('calls POST /analytics/export/griddata with transformed data', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'request' })
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.objectContaining({ _transformed: 'export' }),
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses custom message when provided', async () => {
      isPortalLogin.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'request' }, 'Custom message')
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.any(Object),
        expect.objectContaining({ message: 'Custom message' }),
        expect.any(Object)
      )
    })
  })

  // ── getRequestDataFromAPIFieldApi ──
  describe('getRequestDataFromAPIFieldApi', () => {
    it('calls POST /public/apifield/request/fieldId', async () => {
      Api.post.mockResolvedValueOnce({
        id: 1,
        requester: 'John',
        apiResponseMessage: 'ok',
        apiSuccess: true,
      })
      const result = await getRequestDataFromAPIFieldApi({ name: 'Test' }, 5)
      expect(Api.post).toHaveBeenCalledWith(
        '/public/apifield/request/5',
        { name: 'Test' },
        { notify: false }
      )
      expect(result.apiResponseMessage).toBe('ok')
      expect(result.apiSuccess).toBe(true)
      expect(result._transformed).toBe('detail')
    })
  })

  // ── getChangeScheduleConflictApi ──
  describe('getChangeScheduleConflictApi', () => {
    it('calls POST /moduleName/scheduleconflict', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getChangeScheduleConflictApi(
        'change',
        { startDate: '2025-01-01' },
        10,
        0
      )
      expect(Api.post).toHaveBeenCalledWith(
        '/change/scheduleconflict',
        { startDate: '2025-01-01' },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // ── getTicketsByStatusIdApi ──
  describe('getTicketsByStatusIdApi', () => {
    it('calls POST /moduleName/search/byqual/statusId', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getTicketsByStatusIdApi(100, 'request', null, 10, 0, 'name')
      expect(Api.post).toHaveBeenCalledWith(
        '/request/search/byqual/100',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10, sort_by: 'name' },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  // ── getWatcherApi ──
  describe('getWatcherApi', () => {
    it('calls GET moduleName/id/watchers', async () => {
      Api.get.mockResolvedValueOnce({ users: [] })
      const result = await getWatcherApi('request', 42)
      expect(Api.get).toHaveBeenCalledWith('request/42/watchers')
      expect(result._transformed).toBe('watcher')
    })
  })

  // ── updateWatcherApi ──
  describe('updateWatcherApi', () => {
    it('calls PATCH moduleName/id/watchers with transformed data', async () => {
      Api.patch.mockResolvedValueOnce({ users: [1] })
      const result = await updateWatcherApi('request', { id: 42, users: [1, 2] }, false)
      expect(Api.patch).toHaveBeenCalledWith(
        'request/42/watchers',
        expect.objectContaining({ _transformed: 'watcherServer' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('watcher')
    })
  })

  // ── conversionApi ──
  describe('conversionApi', () => {
    it('calls POST moduleName/id/conversion', async () => {
      Api.post.mockResolvedValueOnce({ id: 99 })
      const result = await conversionApi('request', 42, { field: 'value' }, 'request', 'problem')
      expect(Api.post).toHaveBeenCalledWith(
        'request/42/conversion',
        expect.objectContaining({ _transformed: 'conversion' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('detail')
    })
  })
})
