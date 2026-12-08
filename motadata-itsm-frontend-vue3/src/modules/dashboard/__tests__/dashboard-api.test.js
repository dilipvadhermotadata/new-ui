import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/dashboard', () => ({
  transformKpi: vi.fn((d) => ({ ...d, _kpi: true })),
  transformKpiForServer: vi.fn((d) => ({ ...d, _kpiServer: true })),
  transformWidget: vi.fn((d) => ({ ...d, _widget: true })),
  transformWidgetForServer: vi.fn((d) => ({ ...d, _widgetServer: true })),
  transformShortcut: vi.fn((d) => ({ ...d, _shortcut: true })),
  transformShortcutForServer: vi.fn((d) => ({ ...d, _shortcutServer: true })),
  transformDashboard: vi.fn((d) => ({ ...d, _dashboard: true })),
  transformDashboardForServer: vi.fn((d) => ({ ...d, _dashboardServer: true })),
  transformAllDashletsForServer: vi.fn((d) => ({ dashlets: d })),
  transformWidgetTable: vi.fn((t, e) => ({ table: t, excludeZero: e })),
  transformManagedDashboard: vi.fn((d) => ({ ...d, _managed: true })),
  transformManagedDashboardList: vi.fn((d) => ({ ...d, _managedList: true })),
  transformManagedDashboardForServer: vi.fn((d) => ({ ...d, _managedServer: true })),
  transformCreateDashboard: vi.fn((d) => ({ ...d, _created: true })),
  transformCreateDashboardForServer: vi.fn((d) => ({ ...d, _createServer: true })),
  transformDashboardPreference: vi.fn((d) => ({ ...d, _pref: true })),
  transformDashboardPreferenceForServer: vi.fn((d) => ({ ...d, _prefServer: true })),
}))

vi.mock('@/data/report', () => ({
  transformReportSchedule: vi.fn((d) => ({ ...d, _schedule: true })),
  transformReportScheduleForServer: vi.fn((d) => ({ ...d, _scheduleServer: true })),
  transformAvailableColumn: vi.fn((d) => ({ ...d, _col: true })),
}))

vi.mock('@/data/approval', () => ({
  transformMyApproval: vi.fn((d) => ({ ...d, _approval: true })),
}))

vi.mock('@/data/task', () => ({
  transformTask: vi.fn((d) => ({ ...d, _task: true })),
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((d) => ({ ...d, _ticket: true })),
}))

vi.mock('@/data/user', () => ({
  transformUserSessions: vi.fn((d) => ({ ...d, _session: true })),
}))

vi.mock('@/data/admin-audit', () => ({
  transformAdminAudit: vi.fn((d) => ({ ...d, _audit: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ name })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  transformAvailableQualification: vi.fn((d) => ({ ...d, _qual: true })),
  buildModuleQuery: vi.fn((m) => ({ module: m })),
  buildUnaryQualificationStructure: vi.fn((f, op, src) => ({ unary: { f, op, src } })),
  buildRelationalQualificationStructure: vi.fn((f, op, v, t, src) => ({
    rel: { f, op, v, t, src },
  })),
  transformBinaryQualForServer: vi.fn((a, b, op) => ({ binary: { a, b, op } })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@ui', () => ({
  errorToast: vi.fn(),
}))

import {
  getSupportDataApi,
  getAvailableQualificationsApi,
  getManagedDashboardListApi,
  getManagedDashboardApi,
  getDashboardApi,
  dashboardRemoveSearchApi,
  getDashboardPreferenceApi,
  updateDashboardPreferenceApi,
  updateManagedDashboardApi,
  updateManagedDashboardDashletsApi,
  toggleEnableApi,
  bulkUpdateManagedDashboardApi,
  updateDashboardApi,
  updateDashboardDashlets,
  getDashboardListApi,
  exportDashboardApi,
  createDashboardApi,
  cloneDashboardApi,
  copyManagedDashboardApi,
  getDashboardHistoryApi,
  getKpisApi,
  createKpiApi,
  getKpiApi,
  updateKpiApi,
  deleteKpiApi,
  getKpiPreviewApi,
  getWidgetsApi,
  createWidgetApi,
  getWidgetApi,
  updateWidgetApi,
  deleteWidgetApi,
  getWidgetPreviewApi,
  downloadWidgetApi,
  getShortcutsApi,
  createShortcutApi,
  getShortcutApi,
  updateShortcutApi,
  deleteShortcutApi,
  getShortcutPreviewApi,
  createDashboardScheduleApi,
  updateDashboardScheduleApi,
  deleteDashboardScheduleApi,
  getDashboardSchedulesApi,
} from '../dashboard-api'

describe('dashboard-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Support Data ──────────────────────────────────────────────────────
  describe('getSupportDataApi', () => {
    it('calls correct URL and transforms response', async () => {
      Api.get.mockResolvedValueOnce({
        dateFilter: [{ id: 1 }],
        widget: [{ id: 2 }],
      })
      const result = await getSupportDataApi('request')
      expect(Api.get).toHaveBeenCalledWith(
        '/analytics/dashboard/request/supportedData',
        expect.any(Object)
      )
      expect(result.dateFilters).toHaveLength(1)
      expect(result.widget).toHaveLength(1)
    })
  })

  describe('getAvailableQualificationsApi', () => {
    it('calls correct URL and maps qualifications', async () => {
      Api.get.mockResolvedValueOnce([{ id: 1 }])
      const result = await getAvailableQualificationsApi('incident')
      expect(Api.get).toHaveBeenCalledWith(
        'analytics/dashboard/incident/supportedQual',
        expect.any(Object)
      )
      expect(result).toHaveLength(1)
    })

    it('handles null response', async () => {
      Api.get.mockResolvedValueOnce(null)
      const result = await getAvailableQualificationsApi('incident')
      expect(result).toEqual([])
    })
  })

  // ── Dashboard CRUD ────────────────────────────────────────────────────
  describe('getManagedDashboardListApi', () => {
    it('calls search endpoint and transforms list', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await getManagedDashboardListApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith('analytics/dashboard/search/byqual', expect.any(Object))
      expect(result).toHaveLength(1)
      expect(result[0]._managedList).toBe(true)
    })

    it('handles empty objectList', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null })
      const result = await getManagedDashboardListApi()
      expect(result).toEqual([])
    })
  })

  describe('getDashboardApi', () => {
    it('calls correct URL and transforms dashboard', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getDashboardApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/1')
      expect(result._dashboard).toBe(true)
    })
  })

  describe('dashboardRemoveSearchApi', () => {
    it('calls delete on correct URL', async () => {
      Api.delete.mockResolvedValueOnce({})
      await dashboardRemoveSearchApi(5)
      expect(Api.delete).toHaveBeenCalledWith('analytics/dashboard/5', expect.any(Object))
    })
  })

  describe('getDashboardPreferenceApi', () => {
    it('calls preference endpoint and transforms', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getDashboardPreferenceApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/preference/1')
      expect(result._pref).toBe(true)
    })
  })

  describe('updateDashboardPreferenceApi', () => {
    it('calls patch on preference endpoint', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateDashboardPreferenceApi(1, { theme: 'dark' })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/preference/1',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getManagedDashboardApi', () => {
    it('builds qualifications when filter has name', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getManagedDashboardApi({ name: 'test' }, 10, 0)
      expect(Api.post).toHaveBeenCalled()
      expect(result.total).toBe(1)
      expect(result.items[0]._managed).toBe(true)
    })

    it('uses flat qual for empty filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getManagedDashboardApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('updateManagedDashboardApi', () => {
    it('calls patch with transformed data', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateManagedDashboardApi({ id: 1, name: 'test' })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._managed).toBe(true)
    })
  })

  describe('updateManagedDashboardDashletsApi', () => {
    it('patches template with dashlets', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateManagedDashboardDashletsApi({ id: 1, dashlets: [] })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._dashboard).toBe(true)
    })
  })

  describe('toggleEnableApi', () => {
    it('patches template and transforms managed dashboard', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await toggleEnableApi(1, { disabled: false })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/1',
        { disabled: false },
        expect.any(Object)
      )
      expect(result._managed).toBe(true)
    })
  })

  describe('bulkUpdateManagedDashboardApi', () => {
    it('builds payload and patches bulk update', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkUpdateManagedDashboardApi('dashboard', [
        { id: 1, order: 1 },
        { id: 2, order: 2 },
      ])
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/bulk/update',
        { 1: { objOrder: 1 }, 2: { objOrder: 2 } },
        expect.any(Object)
      )
    })
  })

  describe('updateDashboardApi', () => {
    it('patches dashboard and transforms result', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateDashboardApi({ id: 1 }, true)
      expect(Api.patch).toHaveBeenCalledWith(
        '/analytics/dashboard/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._dashboard).toBe(true)
    })
  })

  describe('updateDashboardDashlets', () => {
    it('patches dashboard with dashlets', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateDashboardDashlets('id', [], 42)
      expect(Api.patch).toHaveBeenCalledWith(
        '/analytics/dashboard/42',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._dashboard).toBe(true)
    })
  })

  describe('getDashboardListApi', () => {
    it('posts with oobType filter when provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDashboardListApi({ oobType: 'is_not_null' }, 10, 0)
      expect(Api.post).toHaveBeenCalled()
      expect(result.items).toHaveLength(1)
    })

    it('posts without qualDetails when no oobType', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getDashboardListApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('exportDashboardApi', () => {
    it('posts to export endpoint', async () => {
      Api.post.mockResolvedValueOnce({})
      await exportDashboardApi(1, {
        emails: ['a@b.com'],
        startDate: 0,
        endDate: 0,
        type: 'pdf',
        enabled: true,
        protectedPassword: '',
        exportFormat: 'pdf',
      })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/dashboard/1/export',
        expect.objectContaining({ emailAddresses: ['a@b.com'] }),
        expect.any(Object)
      )
    })
  })

  describe('createDashboardApi', () => {
    it('posts and transforms created dashboard', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createDashboardApi({ name: 'new' })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/dashboard',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._created).toBe(true)
    })
  })

  describe('copyManagedDashboardApi', () => {
    it('calls clone endpoint with success message and maps to managed dashboard', async () => {
      Api.get.mockResolvedValueOnce({ id: 2 })
      const result = await copyManagedDashboardApi({ id: 1 })
      expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/clone/1', {}, expect.any(Object))
      expect(result._managed).toBe(true)
    })
  })

  describe('cloneDashboardApi', () => {
    it('calls clone endpoint', async () => {
      Api.get.mockResolvedValueOnce({ id: 2 })
      await cloneDashboardApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/clone/1')
    })
  })

  describe('getDashboardHistoryApi', () => {
    it('posts to history endpoint and transforms', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDashboardHistoryApi({ filter: 'x' }, 20, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/dashboardactivity',
        { filter: 'x' },
        expect.any(Object)
      )
      expect(result.items[0]._audit).toBe(true)
    })
  })

  // ── KPI ───────────────────────────────────────────────────────────────
  describe('getKpisApi', () => {
    it('posts byqual with qualDetails when filters present', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getKpisApi(
        { name: 'test', moduleName: null, privacyFilter: null },
        10,
        0
      )
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/kpi/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.items[0]._kpi).toBe(true)
    })

    it('posts without qualDetails when no filters', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getKpisApi({ moduleName: null, privacyFilter: null }, 10, 0)
      expect(result.total).toBe(0)
    })
  })

  describe('createKpiApi', () => {
    it('posts to kpi endpoint and transforms', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createKpiApi({ name: 'kpi' })
      expect(Api.post).toHaveBeenCalledWith('analytics/kpi', expect.any(Object), expect.any(Object))
      expect(result._kpi).toBe(true)
    })
  })

  describe('getKpiApi', () => {
    it('gets kpi by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getKpiApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/kpi/1')
      expect(result._kpi).toBe(true)
    })
  })

  describe('updateKpiApi', () => {
    it('patches kpi and transforms', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateKpiApi({ id: 1, name: 'updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/kpi/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._kpi).toBe(true)
    })
  })

  describe('deleteKpiApi', () => {
    it('deletes kpi by id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteKpiApi({ id: 1 })
      expect(Api.delete).toHaveBeenCalledWith('analytics/kpi/1', expect.any(Object))
    })
  })

  describe('getKpiPreviewApi', () => {
    it('posts preview and transforms kpi', async () => {
      Api.post.mockResolvedValueOnce({
        value: 42,
        kpi: { id: 1 },
        qual: { q: 1 },
      })
      const result = await getKpiPreviewApi(1, { startDate: 0, endDate: 100 })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/kpi/preview/1',
        { startDate: 0, endDate: 100 },
        expect.any(Object)
      )
      expect(result.value).toBe(42)
      expect(result.kpi._kpi).toBe(true)
    })
  })

  // ── Widget ────────────────────────────────────────────────────────────
  describe('createWidgetApi', () => {
    it('posts to widget endpoint', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createWidgetApi({ name: 'w' })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/widget',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._widget).toBe(true)
    })
  })

  describe('getWidgetApi', () => {
    it('gets widget by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getWidgetApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/widget/1')
      expect(result._widget).toBe(true)
    })
  })

  describe('updateWidgetApi', () => {
    it('patches widget', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateWidgetApi({ id: 1 })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/widget/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._widget).toBe(true)
    })
  })

  describe('deleteWidgetApi', () => {
    it('deletes widget by id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteWidgetApi({ id: 1 })
      expect(Api.delete).toHaveBeenCalledWith('analytics/widget/1', expect.any(Object))
    })
  })

  describe('getWidgetPreviewApi', () => {
    it('posts preview and transforms widget + table', async () => {
      Api.post.mockResolvedValueOnce({
        widget: { id: 1, excludeZeroValue: false },
        table: { qual: { q: 1 }, rows: [] },
      })
      const result = await getWidgetPreviewApi(1, { startDate: 0, endDate: 100 })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/widget/preview/1',
        { startDate: 0, endDate: 100 },
        expect.any(Object)
      )
      expect(result.widget._widget).toBe(true)
    })

    // This copy is the superseded read path (widget-view uses the useDashboardApi
    // composable version). The drillDownSupported wiring was intentionally reverted
    // here — assert it stays absent so it is not re-added by mistake.
    it('does not thread drillDownSupported into the widget', async () => {
      Api.post.mockResolvedValueOnce({
        widget: { id: 1, excludeZeroValue: false },
        table: { qual: { q: 1 }, rows: [] },
        drillDownSupported: false,
      })
      const result = await getWidgetPreviewApi(1, { startDate: 0, endDate: 100 })
      expect(result.widget).not.toHaveProperty('drillDownSupported')
    })
  })

  describe('downloadWidgetApi', () => {
    it('posts to download endpoint with blob type', async () => {
      Api.post.mockResolvedValueOnce(new Blob())
      await downloadWidgetApi({ startDate: 0, endDate: 100 }, 1, 'xlsx')
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/widget/download/1',
        { startDate: 0, endDate: 100 },
        expect.objectContaining({ responseType: 'blob' })
      )
    })
  })

  // ── Shortcut ──────────────────────────────────────────────────────────
  describe('createShortcutApi', () => {
    it('posts shortcut and transforms', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createShortcutApi({ name: 'sc' })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/shortcut',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._shortcut).toBe(true)
    })
  })

  describe('getShortcutApi', () => {
    it('gets shortcut by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 1 })
      const result = await getShortcutApi(1)
      expect(Api.get).toHaveBeenCalledWith('analytics/shortcut/1')
      expect(result._shortcut).toBe(true)
    })
  })

  describe('updateShortcutApi', () => {
    it('patches shortcut', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateShortcutApi({ id: 1 })
      expect(result._shortcut).toBe(true)
    })
  })

  describe('deleteShortcutApi', () => {
    it('deletes shortcut by id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteShortcutApi({ id: 1 })
      expect(Api.delete).toHaveBeenCalledWith('analytics/shortcut/1', expect.any(Object))
    })
  })

  describe('getShortcutPreviewApi', () => {
    it('transforms approval type items', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1 }],
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(
        1,
        'approval',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(result.items[0]._approval).toBe(true)
      expect(result.shortcutDetails._shortcut).toBe(true)
    })

    it('transforms task type items', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1 }],
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(1, 'task', { startDate: 0, endDate: 100 }, 10, 0)
      expect(result.items[0]._task).toBe(true)
    })

    it('transforms request type items', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1 }],
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(
        1,
        'request',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(result.items[0]._ticket).toBe(true)
    })

    it('transforms online_technician type items', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1 }],
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(
        1,
        'online_technician',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(result.items[0]._session).toBe(true)
    })

    it('returns raw items for unknown type', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1, foo: 'bar' }],
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(
        1,
        'unknown',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(result.items[0].foo).toBe('bar')
    })

    it('returns total from backend totalCount', async () => {
      Api.get.mockResolvedValueOnce({
        previewData: [],
        totalCount: 0,
        shortcutRest: { id: 1 },
      })
      const result = await getShortcutPreviewApi(
        1,
        'approval',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(result.total).toBe(0)

      Api.get.mockResolvedValueOnce({
        previewData: [{ id: 1 }],
        totalCount: 42,
        shortcutRest: { id: 1 },
      })
      const paged = await getShortcutPreviewApi(
        1,
        'approval',
        { startDate: 0, endDate: 100 },
        10,
        0
      )
      expect(paged.total).toBe(42)
    })
  })

  // ── Schedule ──────────────────────────────────────────────────────────
  describe('createDashboardScheduleApi', () => {
    it('posts to schedule endpoint', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createDashboardScheduleApi(5, { name: 's' })
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/dashboard/5/scheduler',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._schedule).toBe(true)
    })
  })

  describe('updateDashboardScheduleApi', () => {
    it('patches schedule', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateDashboardScheduleApi(5, { id: 1, name: 's' })
      expect(Api.patch).toHaveBeenCalledWith(
        'analytics/dashboard/5/scheduler/1',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result._schedule).toBe(true)
    })
  })

  describe('deleteDashboardScheduleApi', () => {
    it('deletes schedule', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteDashboardScheduleApi(5, 1)
      expect(Api.delete).toHaveBeenCalledWith(
        'analytics/dashboard/5/scheduler/1',
        expect.any(Object)
      )
    })
  })

  describe('getDashboardSchedulesApi', () => {
    it('searches schedules by qual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getDashboardSchedulesApi({ name: 'test' }, 5, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        'analytics/dashboard/5/scheduler/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result.items[0]._schedule).toBe(true)
    })

    it('handles no name filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getDashboardSchedulesApi({}, 5, 10, 0)
      expect(result.total).toBe(0)
    })
  })

  // ── Privacy filter (buildPrivacyFilter private) ───────────────────────
  describe('getWidgetsApi privacy filter', () => {
    it('handles predefined privacy filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWidgetsApi({ privacyFilter: 'predefined' }, 10, 0)
      expect(Api.post).toHaveBeenCalled()
    })

    it('handles created_by_me privacy filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWidgetsApi({ privacyFilter: 'created_by_me' }, 10, 0)
      expect(Api.post).toHaveBeenCalled()
    })

    it('handles shared_with_me privacy filter', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWidgetsApi({ privacyFilter: 'shared_with_me' }, 10, 0)
      expect(Api.post).toHaveBeenCalled()
    })
  })
})
