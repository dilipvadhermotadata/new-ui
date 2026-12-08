import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/qualification', () => ({
  transformAvailableQualification: vi.fn((q) => ({
    ...q,
    _transformed: 'qual',
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', value: name })),
  buildUnaryQualificationStructure: vi.fn((field, value, source) => ({
    field,
    value,
    source,
  })),
}))

vi.mock('@data/report', () => ({
  transformReportForServer: vi.fn((d) => ({ ...d, _forServer: 'report' })),
  transformTabularReportPreview: vi.fn((d) => ({
    ...d,
    _transformed: 'tabular',
  })),
  transformMatrixReportPreview: vi.fn((d) => ({
    ...d,
    _transformed: 'matrix',
  })),
  transformSummaryReportPreview: vi.fn((d) => ({
    ...d,
    _transformed: 'summary',
  })),
  transformReport: vi.fn((d) => ({ ...d, _transformed: 'report' })),
  transformReportForList: vi.fn((d) => ({
    ...d,
    _transformed: 'reportList',
  })),
  transformReportSchedule: vi.fn((d) => ({
    ...d,
    _transformed: 'schedule',
  })),
  transformReportScheduleForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'schedule',
  })),
  transformAvailableColumn: vi.fn((c) => ({
    ...c,
    _transformed: 'column',
  })),
  transformReportHistory: vi.fn((d) => ({
    ...d,
    _transformed: 'history',
  })),
  transformReportAudit: vi.fn((d) => ({ ...d, _transformed: 'audit' })),
  transformDownloadForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'download',
  })),
}))

vi.mock('@data/dashboard', () => ({
  transformWidgetTable: vi.fn((d) => ({ ...d, _transformed: 'widget' })),
}))

vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
}))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    infoNotification: vi.fn(),
  }),
}))

vi.mock('../config', () => ({
  default: {
    name: 'reports',
    translationKey: 'reports-module',
  },
}))

import api from '@api'
import { isPortalLogin } from '@utils/auth'
import {
  getAvailableColumnsApi,
  getAvailableQualificationsApi,
  getReportsApi,
  createReportApi,
  updateReportApi,
  getReportApi,
  deleteReportApi,
  getReportColumnValuesApi,
  getReportPreviewApi,
  getReportPreviewOnlyApi,
  exportReportApi,
  createReportScheduleApi,
  updateReportScheduleApi,
  deleteReportScheduleApi,
  getReportSchedulesApi,
  toggleScheduleEnableApi,
  getReportHistoryApi,
  getReportAuditApi,
  getReportSettingApi,
  reportSettingUpdateApi,
  downloadApi,
  downloadDetailTabApi,
} from '../reports-api.js'
import { showFileGenerationNotification } from '@utils/notification-helpers'
import { errorToast } from '@motadata/ui'

describe('reports-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getAvailableColumnsApi ──
  describe('getAvailableColumnsApi', () => {
    it('calls GET analytics/report/moduleName/supportedData', async () => {
      api.get.mockResolvedValueOnce({
        columns: [{ name: 'col1' }],
        dateFilter: [{ name: 'date1' }],
        summary: [
          {
            sectionTitle: 'Section',
            sectionKey: 'sec',
            reportColumns: [{ name: 'sumCol' }],
          },
        ],
      })
      const result = await getAvailableColumnsApi('request')
      expect(api.get).toHaveBeenCalledWith(
        'analytics/report/request/supportedData',
        expect.any(Object)
      )
      expect(result.columns).toHaveLength(1)
      expect(result.columns[0]._transformed).toBe('column')
      expect(result.summary).toHaveLength(1)
      expect(result.summary[0].text).toBe('Section')
      expect(result.summary[0].key).toBe('sec')
      expect(result.dateFilters).toHaveLength(1)
    })

    it('passes additional URL params', async () => {
      api.get.mockResolvedValueOnce({
        dateFilter: [],
        summary: [],
      })
      await getAvailableColumnsApi('request', { extra: 'param' })
      expect(api.get).toHaveBeenCalledWith('analytics/report/request/supportedData', {
        params: { extra: 'param' },
      })
    })
  })

  // ── getAvailableQualificationsApi ──
  describe('getAvailableQualificationsApi', () => {
    it('calls GET analytics/report/moduleName/supportedQual', async () => {
      api.get.mockResolvedValueOnce({
        quals: [{ id: 1 }],
      })
      const result = await getAvailableQualificationsApi('request')
      expect(api.get).toHaveBeenCalledWith(
        'analytics/report/request/supportedQual',
        expect.any(Object)
      )
      expect(result.quals).toHaveLength(1)
      expect(result.quals[0]._transformed).toBe('qual')
    })
  })

  // ── getReportsApi ──
  describe('getReportsApi', () => {
    it('calls POST analytics/report/moduleName/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getReportsApi({ moduleName: 'request' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('reportList')
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filterFactor has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReportsApi({ moduleName: 'request', name: 'test' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filterFactor has oobType', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReportsApi({ moduleName: 'request', oobType: 'system' }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('appends the search bar qualifications after the oobType filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchQual = { type: 'RelationalQualificationRest', leftOperand: { key: 'type' } }
      await getReportsApi({ moduleName: 'request', oobType: 'is_null', quals: [searchQual] }, 10, 0)
      const { quals } = api.post.mock.calls[0][1].qualDetails
      expect(quals).toHaveLength(2)
      expect(quals[1]).toBe(searchQual)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReportsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })
  })

  // ── createReportApi ──
  describe('createReportApi', () => {
    it('calls POST analytics/report/moduleName', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createReportApi({ moduleName: 'request', name: 'New Report' })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request',
        expect.objectContaining({ _forServer: 'report' }),
        expect.any(Object)
      )
    })
  })

  // ── updateReportApi ──
  describe('updateReportApi', () => {
    it('calls PATCH analytics/report/moduleName/id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateReportApi({
        moduleName: 'request',
        id: 1,
        name: 'Updated',
      })
      expect(api.patch).toHaveBeenCalledWith(
        'analytics/report/request/1',
        expect.objectContaining({ _forServer: 'report' }),
        expect.any(Object)
      )
    })
  })

  // ── getReportApi ──
  describe('getReportApi', () => {
    it('calls GET analytics/report/moduleName/id', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Report' })
      const result = await getReportApi('request', 1)
      expect(api.get).toHaveBeenCalledWith('analytics/report/request/1')
      expect(result._transformed).toBe('report')
    })
  })

  // ── deleteReportApi ──
  describe('deleteReportApi', () => {
    it('calls DELETE analytics/report/moduleName/id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteReportApi('request', 1)
      expect(api.delete).toHaveBeenCalledWith('analytics/report/request/1', expect.any(Object))
    })
  })

  // ── getReportColumnValuesApi ──
  describe('getReportColumnValuesApi', () => {
    it('calls POST analytics/report/moduleName/columnvalue', async () => {
      api.post.mockResolvedValueOnce({
        status: [
          { id: 1, value: 'Open' },
          { id: 2, value: 'Closed' },
        ],
        priority: [],
      })
      const result = await getReportColumnValuesApi('request', ['status'])
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/columnvalue',
        ['status'],
        expect.objectContaining({ notify: false })
      )
      expect(result.status).toEqual([
        { text: 'Open', key: 1 },
        { text: 'Closed', key: 2 },
      ])
      expect(result.priority).toBeUndefined()
    })

    it('passes additional URL params', async () => {
      api.post.mockResolvedValueOnce({})
      await getReportColumnValuesApi('request', ['status'], {
        extra: 'param',
      })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/columnvalue',
        ['status'],
        expect.objectContaining({
          params: { extra: 'param' },
        })
      )
    })
  })

  // ── getReportPreviewApi ──
  describe('getReportPreviewApi', () => {
    it('uses tabular transformer for non-matrix type', async () => {
      api.post.mockResolvedValueOnce({
        chart: { type: 'bar' },
        reports: [{ id: 1 }],
      })
      const result = await getReportPreviewApi('request', 1, 'tabular', {
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/1/preview',
        { startDate: '2025-01-01', endDate: '2025-12-31' },
        expect.objectContaining({ timeout: 0 })
      )
      expect(result.chart._transformed).toBe('widget')
      expect(result.report).toHaveLength(1)
      expect(result.report[0]._transformed).toBe('tabular')
    })

    it('uses matrix transformer for matrix type', async () => {
      api.post.mockResolvedValueOnce({
        chart: null,
        reports: [{ id: 1 }],
      })
      const result = await getReportPreviewApi('request', 1, 'matrix', {
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      })
      expect(result.chart).toBeNull()
      expect(result.report).toHaveLength(1)
      expect(result.report[0]._transformed).toBe('matrix')
    })

    it('uses summary transformer for summary type', async () => {
      api.post.mockResolvedValueOnce({
        chart: null,
        reports: [{ id: 1 }],
      })
      const result = await getReportPreviewApi('request', 1, 'summary', {
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      })
      expect(result.report._transformed).toBe('summary')
    })
  })

  // ── getReportPreviewOnlyApi ──
  describe('getReportPreviewOnlyApi', () => {
    it('calls POST with public URL', async () => {
      api.post.mockResolvedValueOnce({ data: 'chart' })
      const query = {
        moduleName: 'request',
        reportId: '1',
        userId: 'user1',
        token: 'abc123',
      }
      const result = await getReportPreviewOnlyApi('analytics', query)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/public/analytics/request/1/chart?userId=user1&token=abc123',
        query,
        expect.objectContaining({ timeout: 0 })
      )
      expect(result._transformed).toBe('widget')
    })
  })

  // ── exportReportApi ──
  describe('exportReportApi', () => {
    it('calls POST analytics/report/id/export', async () => {
      api.post.mockResolvedValueOnce({})
      await exportReportApi(1, {
        emails: ['a@b.com'],
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        type: 'pdf',
        enabled: true,
        exportFormat: 'pdf',
        protectedPassword: 'pass',
      })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/1/export',
        {
          emailAddresses: ['a@b.com'],
          startDate: '2025-01-01',
          endDate: '2025-12-31',
          type: 'pdf',
          enabled: true,
          attachmentPassword: 'pass',
        },
        expect.objectContaining({
          params: { exporttype: 'pdf' },
        })
      )
    })
  })

  // ── Schedule APIs ──
  describe('createReportScheduleApi', () => {
    it('calls POST analytics/report/moduleName/id/scheduler', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createReportScheduleApi(
        { moduleName: 'request', id: 1 },
        { name: 'Schedule' }
      )
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler',
        expect.objectContaining({ _forServer: 'schedule' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('schedule')
    })
  })

  describe('updateReportScheduleApi', () => {
    it('calls PATCH analytics/report/moduleName/id/scheduler/scheduleId', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateReportScheduleApi(
        { moduleName: 'request', id: 1 },
        { id: 5, name: 'Updated' }
      )
      expect(api.patch).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler/5',
        expect.objectContaining({ _forServer: 'schedule' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('schedule')
    })
  })

  describe('deleteReportScheduleApi', () => {
    it('calls DELETE analytics/report/moduleName/id/scheduler/scheduleId', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteReportScheduleApi({ moduleName: 'request', id: 1 }, 5)
      expect(api.delete).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler/5',
        expect.any(Object)
      )
    })
  })

  describe('getReportSchedulesApi', () => {
    it('calls POST analytics/report/moduleName/id/scheduler/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getReportSchedulesApi({}, { moduleName: 'request', id: 1 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('schedule')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails when name filter is present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReportSchedulesApi({ name: 'test' }, { moduleName: 'request', id: 1 }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })
  })

  // ── toggleScheduleEnableApi ──
  describe('toggleScheduleEnableApi', () => {
    it('calls PATCH analytics/report/moduleName/id/scheduler', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, enabled: true })
      const result = await toggleScheduleEnableApi('request', 1, {
        enabled: true,
      })
      expect(api.patch).toHaveBeenCalledWith(
        'analytics/report/request/1/scheduler',
        { enabled: true },
        expect.any(Object)
      )
      expect(result._transformed).toBe('reportList')
    })
  })

  // ── getReportHistoryApi ──
  describe('getReportHistoryApi', () => {
    it('calls POST analytics/reporthistory/moduleName/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getReportHistoryApi('request', null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/reporthistory/request/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('history')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails when searchCriteria has quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReportHistoryApi('request', { quals: [{ field: 'name', value: 'test' }] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'analytics/reporthistory/request/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })
  })

  describe('getReportAuditApi', () => {
    it('posts to the audit endpoint with defaults and transforms items', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getReportAuditApi(5, null)
      expect(api.post).toHaveBeenCalledWith(
        'report/5/audit/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
      expect(result.items[0]._transformed).toBe('audit')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails and honours limit/offset', async () => {
      api.post.mockResolvedValueOnce({})
      const result = await getReportAuditApi(5, { quals: [{ field: 'a' }] }, 10, 20)
      expect(api.post).toHaveBeenCalledWith(
        'report/5/audit/search/byqual',
        { qualDetails: { quals: [{ field: 'a' }] } },
        expect.objectContaining({ params: { offset: 20, size: 10 } })
      )
      expect(result.items).toEqual([])
    })
  })

  // ── getReportSettingApi ──
  describe('getReportSettingApi', () => {
    it('calls GET analytics/reportSetting', async () => {
      api.get.mockResolvedValueOnce({ setting: 'value' })
      const result = await getReportSettingApi()
      expect(api.get).toHaveBeenCalledWith('analytics/reportSetting')
    })
  })

  // ── reportSettingUpdateApi ──
  describe('reportSettingUpdateApi', () => {
    it('calls PATCH analytics/reportSetting', async () => {
      api.patch.mockResolvedValueOnce({})
      await reportSettingUpdateApi({ key: 'val' })
      expect(api.patch).toHaveBeenCalledWith(
        'analytics/reportSetting',
        { key: 'val' },
        expect.any(Object)
      )
    })
  })

  // ── downloadApi ──
  describe('downloadApi', () => {
    it('calls POST analytics/download/moduleName/list for non-portal', async () => {
      isPortalLogin.mockReturnValue(false)
      api.post.mockResolvedValueOnce({ referenceId: '123' })
      await downloadApi('request', { format: 'csv' })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/download/request/list',
        expect.objectContaining({ _forServer: 'download' }),
        expect.objectContaining({ params: {} })
      )
      expect(showFileGenerationNotification).toHaveBeenCalled()
    })

    it('calls POST analytics/cportal/download/moduleName/list for portal', async () => {
      isPortalLogin.mockReturnValue(true)
      api.post.mockResolvedValueOnce(new Blob())
      await downloadApi('request', { format: 'csv' })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/cportal/download/request/list',
        expect.objectContaining({ _forServer: 'download' }),
        expect.objectContaining({
          timeout: 0,
          responseType: 'blob',
          notify: false,
        })
      )
    })

    it('passes sort_by param for non-portal downloads', async () => {
      isPortalLogin.mockReturnValue(false)
      api.post.mockResolvedValueOnce({})
      await downloadApi('request', {}, 'name')
      expect(api.post).toHaveBeenCalledWith('analytics/download/request/list', expect.any(Object), {
        params: { sort_by: 'name' },
      })
    })

    it('shows a toast on 429 for non-portal downloads', async () => {
      isPortalLogin.mockReturnValue(false)
      api.post.mockRejectedValueOnce({ response: { status: 429 } })
      await downloadApi('request', {})
      expect(errorToast).toHaveBeenCalledWith('too_many_download_process_requests')
    })

    it('shows the server message on 500 for portal downloads', async () => {
      isPortalLogin.mockReturnValue(true)
      api.post.mockRejectedValueOnce({
        // jsdom's Blob has no text(); every supported browser does.
        response: {
          status: 500,
          data: Object.assign(new Blob(), {
            text: () => Promise.resolve(JSON.stringify({ userMessage: 'boom' })),
          }),
        },
      })
      await downloadApi('request', {})
      await vi.waitFor(() => expect(errorToast).toHaveBeenCalledWith('boom'))
    })

    it('ignores other error statuses', async () => {
      isPortalLogin.mockReturnValue(false)
      api.post.mockRejectedValueOnce({})
      await downloadApi('request', {})
      expect(errorToast).not.toHaveBeenCalled()
    })
  })

  describe('downloadDetailTabApi errors', () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
    const reject500 = (data) => api.post.mockRejectedValueOnce({ response: { status: 500, data } })
    // jsdom's Blob has no text(); every supported browser does.
    const blobOf = (body) => Object.assign(new Blob([body]), { text: () => Promise.resolve(body) })

    it('leaves a parsed JSON 500 to the interceptor and rethrows', async () => {
      const error = { response: { status: 500, data: { userMessage: 'boom' } } }
      api.post.mockRejectedValueOnce(error)
      await expect(downloadDetailTabApi('asset_hardware', {})).rejects.toBe(error)
      await flush()
      expect(errorToast).not.toHaveBeenCalled()
    })

    it('decodes the userMessage of a blob 500', async () => {
      reject500(blobOf(JSON.stringify({ userMessage: 'boom' })))
      await expect(downloadDetailTabApi('asset_hardware', {})).rejects.toBeTruthy()
      await flush()
      expect(errorToast).toHaveBeenCalledWith('boom')
    })

    it('falls back to a translated message for a malformed blob 500', async () => {
      reject500(blobOf('not json'))
      await expect(downloadDetailTabApi('asset_hardware', {})).rejects.toBeTruthy()
      await flush()
      expect(errorToast).toHaveBeenCalledWith('unable_to_connect_server')
    })
  })
})
