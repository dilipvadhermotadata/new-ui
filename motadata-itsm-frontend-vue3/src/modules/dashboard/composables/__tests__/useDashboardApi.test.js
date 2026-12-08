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
  transformKpiForServer: vi.fn((d) => d),
  transformWidget: vi.fn((d) => ({ ...d, _widget: true })),
  transformWidgetForServer: vi.fn((d) => d),
  transformShortcut: vi.fn((d) => ({ ...d, _shortcut: true })),
  transformShortcutForServer: vi.fn((d) => d),
  transformDashboard: vi.fn((d) => ({ ...d, _dashboard: true })),
  transformDashboardForServer: vi.fn((d) => d),
  transformAllDashletsForServer: vi.fn((d) => d),
  transformWidgetTable: vi.fn((t) => t),
  transformManagedDashboard: vi.fn((d) => ({ ...d, _managed: true })),
  transformManagedDashboardList: vi.fn((d) => ({ ...d, _managedList: true })),
  transformManagedDashboardForServer: vi.fn((d) => d),
  transformCreateDashboard: vi.fn((d) => ({ ...d, _created: true })),
  transformCreateDashboardForServer: vi.fn((d) => d),
  transformDashboardPreference: vi.fn((d) => ({ ...d, _pref: true })),
  transformDashboardPreferenceForServer: vi.fn((d) => d),
  transformDashboardMetaForServer: vi.fn((d) => ({ meta: d.name })),
}))

vi.mock('@/data/report', () => ({
  transformReportSchedule: vi.fn((d) => ({ ...d, _schedule: true })),
  transformReportScheduleForServer: vi.fn((d) => d),
  transformAvailableColumn: vi.fn((d) => ({ ...d, _col: true })),
}))

vi.mock('@/data/approval', () => ({ transformMyApproval: vi.fn((d) => d) }))
vi.mock('@/data/task', () => ({ transformTask: vi.fn((d) => d) }))
vi.mock('@/data/ticket', () => ({ transformTicketForList: vi.fn((d) => d) }))
vi.mock('@/data/user', () => ({ transformUserSessions: vi.fn((d) => d) }))
vi.mock('@/data/admin-audit', () => ({ transformAdminAudit: vi.fn((d) => d) }))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  transformAvailableQualification: vi.fn((d) => d),
  buildModuleQuery: vi.fn((m) => ({ module: m })),
  buildUnaryQualificationStructure: vi.fn(() => ({})),
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  transformBinaryQualForServer: vi.fn(() => ({})),
}))

vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'id-1') }))
vi.mock('@motadata/ui', () => ({ errorToast: vi.fn(), successToast: vi.fn() }))

import { useDashboardApi } from '../useDashboardApi'
import { transformAllDashletsForServer } from '@/data/dashboard'
import { errorToast, successToast } from '@motadata/ui'

describe('useDashboardApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns an object with all expected API functions', () => {
    const api = useDashboardApi()
    const expected = [
      'getSupportDataApi',
      'getAvailableQualificationsApi',
      'getManagedDashboardListApi',
      'getDashboardApi',
      'dashboardRemoveSearchApi',
      'getDashboardPreferenceApi',
      'updateDashboardPreferenceApi',
      'getManagedDashboardApi',
      'updateManagedDashboardDashletsApi',
      'updateManagedDashboardApi',
      'toggleEnableApi',
      'bulkUpdateManagedDashboardApi',
      'updateDashboardApi',
      'updateDashboardDashlets',
      'getDashboardListApi',
      'exportDashboardApi',
      'createDashboardApi',
      'cloneDashboardApi',
      'copyManagedDashboardApi',
      'getDashboardHistoryApi',
      'getKpisApi',
      'createKpiApi',
      'getKpiApi',
      'updateKpiApi',
      'deleteKpiApi',
      'getKpiPreviewApi',
      'getWidgetsApi',
      'createWidgetApi',
      'getWidgetApi',
      'updateWidgetApi',
      'deleteWidgetApi',
      'getWidgetPreviewApi',
      'downloadWidgetApi',
      'getShortcutsApi',
      'createShortcutApi',
      'getShortcutApi',
      'updateShortcutApi',
      'deleteShortcutApi',
      'getShortcutPreviewApi',
      'createDashboardScheduleApi',
      'updateDashboardScheduleApi',
      'deleteDashboardScheduleApi',
      'getDashboardSchedulesApi',
    ]
    expected.forEach((fn) => {
      expect(typeof api[fn]).toBe('function')
    })
  })

  it('getDashboardApi calls correct endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 1 })
    const { getDashboardApi } = useDashboardApi()
    const result = await getDashboardApi(1)
    expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/1')
    expect(result._dashboard).toBe(true)
  })

  it('getKpiApi calls correct endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 1 })
    const { getKpiApi } = useDashboardApi()
    const result = await getKpiApi(1)
    expect(Api.get).toHaveBeenCalledWith('analytics/kpi/1')
    expect(result._kpi).toBe(true)
  })

  it('getWidgetApi calls correct endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 1 })
    const { getWidgetApi } = useDashboardApi()
    const result = await getWidgetApi(1)
    expect(Api.get).toHaveBeenCalledWith('analytics/widget/1')
    expect(result._widget).toBe(true)
  })

  it('getShortcutApi calls correct endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 1 })
    const { getShortcutApi } = useDashboardApi()
    const result = await getShortcutApi(1)
    expect(Api.get).toHaveBeenCalledWith('analytics/shortcut/1')
    expect(result._shortcut).toBe(true)
  })

  it('getManagedDashboardListApi transforms objectList', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
    const { getManagedDashboardListApi } = useDashboardApi()
    const result = await getManagedDashboardListApi(10, 0)
    expect(result[0]._managedList).toBe(true)
  })

  it('getDashboardPreferenceApi transforms preference', async () => {
    Api.get.mockResolvedValueOnce({ theme: 'dark' })
    const { getDashboardPreferenceApi } = useDashboardApi()
    const result = await getDashboardPreferenceApi(1)
    expect(result._pref).toBe(true)
  })

  it('getSupportDataApi transforms dateFilters and widget arrays', async () => {
    Api.get.mockResolvedValueOnce({
      dateFilter: [{ id: 1 }],
      widget: [{ id: 2 }],
    })
    const { getSupportDataApi } = useDashboardApi()
    const result = await getSupportDataApi('request')
    expect(result.dateFilters[0]._col).toBe(true)
    expect(result.widget[0]._col).toBe(true)
  })

  it('getAvailableQualificationsApi maps each item', async () => {
    Api.get.mockResolvedValueOnce([{ field: 'status' }])
    const { getAvailableQualificationsApi } = useDashboardApi()
    const result = await getAvailableQualificationsApi('request', { assetType: 1 })
    expect(Api.get).toHaveBeenCalledWith(
      'analytics/dashboard/request/supportedQual',
      expect.anything()
    )
    expect(Array.isArray(result)).toBe(true)
  })

  it('getAvailableQualificationsApi handles null response', async () => {
    Api.get.mockResolvedValueOnce(null)
    const { getAvailableQualificationsApi } = useDashboardApi()
    const result = await getAvailableQualificationsApi('request')
    expect(result).toEqual([])
  })

  it('dashboardRemoveSearchApi calls delete endpoint', async () => {
    Api.delete.mockResolvedValueOnce({})
    const { dashboardRemoveSearchApi } = useDashboardApi()
    await dashboardRemoveSearchApi(5)
    expect(Api.delete).toHaveBeenCalledWith('analytics/dashboard/5', expect.anything())
  })

  it('updateDashboardPreferenceApi calls patch endpoint', async () => {
    Api.patch.mockResolvedValueOnce({})
    const { updateDashboardPreferenceApi } = useDashboardApi()
    await updateDashboardPreferenceApi(3, { autorefreshMin: 5 })
    expect(Api.patch).toHaveBeenCalledWith(
      'analytics/dashboard/preference/3',
      expect.anything(),
      expect.anything()
    )
  })

  it('getManagedDashboardApi with filters builds qualifications', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
    const { getManagedDashboardApi } = useDashboardApi()
    const result = await getManagedDashboardApi({ name: 'test', enabled: true }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/dashboard/search/byqual',
      expect.anything(),
      expect.anything()
    )
    expect(result.items[0]._managed).toBe(true)
    expect(result.total).toBe(1)
  })

  it('getManagedDashboardApi without filters uses type-only qualification', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getManagedDashboardApi } = useDashboardApi()
    const result = await getManagedDashboardApi({}, 10, 0)
    expect(result.items).toEqual([])
  })

  it('updateManagedDashboardDashletsApi calls patch and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 7, dashlets: [] })
    const { updateManagedDashboardDashletsApi } = useDashboardApi()
    const result = await updateManagedDashboardDashletsApi({ id: 7, dashlets: [] })
    expect(Api.patch).toHaveBeenCalledWith(
      'analytics/dashboard/7',
      expect.anything(),
      expect.anything()
    )
    expect(result._dashboard).toBe(true)
  })

  it('updateManagedDashboardApi transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 7 })
    const { updateManagedDashboardApi } = useDashboardApi()
    const result = await updateManagedDashboardApi({ id: 7, name: 'Dash' })
    expect(result._managed).toBe(true)
  })

  it('toggleEnableApi patches template and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    const { toggleEnableApi } = useDashboardApi()
    const result = await toggleEnableApi(3, { disabled: true })
    expect(Api.patch).toHaveBeenCalledWith(
      'analytics/dashboard/3',
      { disabled: true },
      expect.anything()
    )
    expect(result._managed).toBe(true)
  })

  it('copyManagedDashboardApi calls clone endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 99 })
    const { copyManagedDashboardApi } = useDashboardApi()
    const result = await copyManagedDashboardApi({ id: 4 })
    expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/clone/4', {}, expect.anything())
    expect(result._managed).toBe(true)
  })

  it('bulkUpdateManagedDashboardApi builds payload from items', async () => {
    Api.patch.mockResolvedValueOnce({})
    const { bulkUpdateManagedDashboardApi } = useDashboardApi()
    await bulkUpdateManagedDashboardApi('dashboard', [
      { id: 1, order: 2 },
      { id: 3, order: 4 },
    ])
    expect(Api.patch).toHaveBeenCalledWith(
      'analytics/dashboard/bulk/update',
      { 1: { objOrder: 2 }, 3: { objOrder: 4 } },
      expect.anything()
    )
  })

  it('updateDashboardApi calls patch with notify message when notify=true', async () => {
    Api.patch.mockResolvedValueOnce({ id: 1 })
    const { updateDashboardApi } = useDashboardApi()
    const result = await updateDashboardApi({ id: 1, name: 'x' }, true)
    expect(Api.patch).toHaveBeenCalledWith(
      '/analytics/dashboard/1',
      expect.anything(),
      expect.objectContaining({ message: expect.any(String) })
    )
    expect(result._dashboard).toBe(true)
  })

  it('updateDashboardApi omits message when notify=false', async () => {
    Api.patch.mockResolvedValueOnce({ id: 1 })
    const { updateDashboardApi } = useDashboardApi()
    await updateDashboardApi({ id: 1, name: 'x' }, false)
    const callArgs = Api.patch.mock.calls[0][2]
    expect(callArgs.message).toBeUndefined()
  })

  it('updateDashboardDashlets calls patch on correct dashboard id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 2 })
    const { updateDashboardDashlets } = useDashboardApi()
    const result = await updateDashboardDashlets(1, [], 2)
    expect(Api.patch).toHaveBeenCalledWith(
      '/analytics/dashboard/2',
      expect.anything(),
      expect.anything()
    )
    expect(result._dashboard).toBe(true)
  })

  it('getDashboardListApi with oobType sends qualification', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const { getDashboardListApi } = useDashboardApi()
    const result = await getDashboardListApi({ oobType: 'is_not_null' }, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getDashboardListApi without oobType sends undefined qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getDashboardListApi } = useDashboardApi()
    const result = await getDashboardListApi({}, 10, 0)
    expect(result.items).toEqual([])
  })

  it('exportDashboardApi posts export payload', async () => {
    Api.post.mockResolvedValueOnce({})
    const { exportDashboardApi } = useDashboardApi()
    await exportDashboardApi(1, {
      emails: ['a@b.com'],
      startDate: 0,
      endDate: 1,
      type: 'pdf',
      enabled: true,
      protectedPassword: 'pw',
      exportFormat: 'pdf',
    })
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/dashboard/1/export',
      expect.objectContaining({ emailAddresses: ['a@b.com'] }),
      expect.anything()
    )
  })

  it('createDashboardApi transforms response', async () => {
    Api.post.mockResolvedValueOnce({ id: 10 })
    const { createDashboardApi } = useDashboardApi()
    const result = await createDashboardApi({ name: 'New' })
    expect(result._created).toBe(true)
  })

  it('cloneDashboardApi calls clone endpoint', async () => {
    Api.get.mockResolvedValueOnce({ id: 11 })
    const { cloneDashboardApi } = useDashboardApi()
    await cloneDashboardApi(5)
    expect(Api.get).toHaveBeenCalledWith('analytics/dashboard/clone/5')
  })

  it('getDashboardHistoryApi transforms objectList', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const { getDashboardHistoryApi } = useDashboardApi()
    const result = await getDashboardHistoryApi({}, 10, 0)
    expect(result.total).toBe(1)
  })

  it('getKpisApi without filters sends undefined qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const { getKpisApi } = useDashboardApi()
    const result = await getKpisApi({}, 10, 0)
    expect(result.items[0]._kpi).toBe(true)
  })

  it('getKpisApi with name filter builds qualification', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getKpisApi } = useDashboardApi()
    await getKpisApi({ name: 'test', moduleName: 'request', privacyFilter: 'predefined' }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/kpi/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.anything()
    )
  })

  it('createKpiApi posts and transforms result', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    const { createKpiApi } = useDashboardApi()
    const result = await createKpiApi({ name: 'kpi' })
    expect(result._kpi).toBe(true)
  })

  it('updateKpiApi patches and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 1 })
    const { updateKpiApi } = useDashboardApi()
    const result = await updateKpiApi({ id: 1, name: 'kpi' })
    expect(Api.patch).toHaveBeenCalledWith('analytics/kpi/1', expect.anything(), expect.anything())
    expect(result._kpi).toBe(true)
  })

  it('deleteKpiApi calls delete on correct id', async () => {
    Api.delete.mockResolvedValueOnce({})
    const { deleteKpiApi } = useDashboardApi()
    await deleteKpiApi({ id: 5 })
    expect(Api.delete).toHaveBeenCalledWith('analytics/kpi/5', expect.anything())
  })

  it('getKpiPreviewApi posts and returns value + kpi', async () => {
    Api.post.mockResolvedValueOnce({ value: 42, kpi: { id: 1 }, qual: {} })
    const { getKpiPreviewApi } = useDashboardApi()
    const result = await getKpiPreviewApi(1, { startDate: 0, endDate: 1 })
    expect(result.value).toBe(42)
    expect(result.kpi._kpi).toBe(true)
  })

  it('getWidgetsApi without filters sends undefined qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
    const { getWidgetsApi } = useDashboardApi()
    const result = await getWidgetsApi({}, 10, 0)
    expect(result.items[0]._widget).toBe(true)
  })

  it('getWidgetsApi with privacy filter builds qualification', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getWidgetsApi } = useDashboardApi()
    await getWidgetsApi({ privacyFilter: 'created_by_me', name: 'test' }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/widget/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.anything()
    )
  })

  it('createWidgetApi posts and transforms result', async () => {
    Api.post.mockResolvedValueOnce({ id: 3 })
    const { createWidgetApi } = useDashboardApi()
    const result = await createWidgetApi({ name: 'w' })
    expect(result._widget).toBe(true)
  })

  it('updateWidgetApi patches and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    const { updateWidgetApi } = useDashboardApi()
    const result = await updateWidgetApi({ id: 3, name: 'w' })
    expect(result._widget).toBe(true)
  })

  it('deleteWidgetApi calls delete', async () => {
    Api.delete.mockResolvedValueOnce({})
    const { deleteWidgetApi } = useDashboardApi()
    await deleteWidgetApi({ id: 3 })
    expect(Api.delete).toHaveBeenCalledWith('analytics/widget/3', expect.anything())
  })

  it('getWidgetPreviewApi returns widget and data', async () => {
    Api.post.mockResolvedValueOnce({ widget: { id: 1 }, table: { qual: {}, data: [] } })
    const { getWidgetPreviewApi } = useDashboardApi()
    const result = await getWidgetPreviewApi(1, { startDate: 0, endDate: 1 })
    expect(result.widget._widget).toBe(true)
  })

  it('getWidgetPreviewApi threads response drillDownSupported into transformWidget', async () => {
    Api.post.mockResolvedValueOnce({
      widget: { id: 1 },
      table: { qual: {}, data: [] },
      drillDownSupported: false,
    })
    const { getWidgetPreviewApi } = useDashboardApi()
    const result = await getWidgetPreviewApi(1, { startDate: 0, endDate: 1 })
    expect(result.widget.drillDownSupported).toBe(false)
  })

  it('downloadWidgetApi posts to download endpoint', async () => {
    Api.post.mockResolvedValueOnce(new Blob())
    const { downloadWidgetApi } = useDashboardApi()
    await downloadWidgetApi({ startDate: 0, endDate: 1 }, 1, 'csv')
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/widget/download/1',
      expect.anything(),
      expect.objectContaining({ responseType: 'blob' })
    )
  })

  it('getShortcutsApi without filters sends undefined qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 4 }], totalCount: 1 })
    const { getShortcutsApi } = useDashboardApi()
    const result = await getShortcutsApi({}, 10, 0)
    expect(result.items[0]._shortcut).toBe(true)
  })

  it('getShortcutsApi with shared_with_me privacy filter', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getShortcutsApi } = useDashboardApi()
    await getShortcutsApi({ privacyFilter: 'shared_with_me', moduleName: 'request' }, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/shortcut/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.anything()
    )
  })

  it('createShortcutApi posts and transforms result', async () => {
    Api.post.mockResolvedValueOnce({ id: 4 })
    const { createShortcutApi } = useDashboardApi()
    const result = await createShortcutApi({ name: 's' })
    expect(result._shortcut).toBe(true)
  })

  it('updateShortcutApi patches and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 4 })
    const { updateShortcutApi } = useDashboardApi()
    const result = await updateShortcutApi({ id: 4, name: 's' })
    expect(result._shortcut).toBe(true)
  })

  it('deleteShortcutApi calls delete', async () => {
    Api.delete.mockResolvedValueOnce({})
    const { deleteShortcutApi } = useDashboardApi()
    await deleteShortcutApi({ id: 4 })
    expect(Api.delete).toHaveBeenCalledWith('analytics/shortcut/4', expect.anything())
  })

  it('getShortcutPreviewApi returns total from backend totalCount', async () => {
    Api.get.mockResolvedValueOnce({
      previewData: [{ id: 1 }],
      totalCount: 42,
      shortcutRest: { id: 4 },
    })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(4, undefined, { startDate: 0, endDate: 1 }, 10, 20)
    expect(result.total).toBe(42)
    expect(Api.get).toHaveBeenCalledWith(
      'analytics/dashboard/shortcut/preview',
      expect.objectContaining({ params: expect.objectContaining({ size: 10, offset: 20 }) })
    )
  })

  it('getShortcutPreviewApi defaults size to 1000 and offset to 0', async () => {
    Api.get.mockResolvedValueOnce({ previewData: [], totalCount: 0, shortcutRest: { id: 4 } })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(4, undefined, { startDate: 0, endDate: 1 })
    expect(result.total).toBe(0)
    expect(Api.get).toHaveBeenCalledWith(
      'analytics/dashboard/shortcut/preview',
      expect.objectContaining({ params: expect.objectContaining({ size: 1000, offset: 0 }) })
    )
  })

  it('getShortcutPreviewApi transforms approval type items', async () => {
    Api.get.mockResolvedValueOnce({ previewData: [{ id: 1 }], shortcutRest: { id: 4 } })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(
      4,
      'approval',
      { startDate: 0, endDate: 1 },
      10,
      0,
      true
    )
    expect(result.items).toHaveLength(1)
    expect(result.shortcutDetails._shortcut).toBe(true)
  })

  it('getShortcutPreviewApi transforms task type items', async () => {
    Api.get.mockResolvedValueOnce({ previewData: [{ id: 1 }], shortcutRest: { id: 4 } })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(
      4,
      'task',
      { startDate: 0, endDate: 1 },
      10,
      0,
      false
    )
    expect(result.items).toHaveLength(1)
  })

  it('getShortcutPreviewApi transforms request type items', async () => {
    Api.get.mockResolvedValueOnce({ previewData: [{ id: 1 }], shortcutRest: { id: 4 } })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(
      4,
      'request',
      { startDate: 0, endDate: 1 },
      10,
      0,
      false
    )
    expect(result.items).toHaveLength(1)
  })

  it('getShortcutPreviewApi transforms online_technician type items', async () => {
    Api.get.mockResolvedValueOnce({ previewData: [{ id: 1 }], shortcutRest: { id: 4 } })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(
      4,
      'online_technician',
      { startDate: 0, endDate: 1 },
      10,
      0,
      false
    )
    expect(result.items).toHaveLength(1)
  })

  it('getShortcutPreviewApi passes through unknown types', async () => {
    Api.get.mockResolvedValueOnce({
      previewData: [{ id: 1, custom: true }],
      shortcutRest: { id: 4 },
    })
    const { getShortcutPreviewApi } = useDashboardApi()
    const result = await getShortcutPreviewApi(
      4,
      'other',
      { startDate: 0, endDate: 1 },
      10,
      0,
      false
    )
    expect(result.items[0].custom).toBe(true)
  })

  it('createDashboardScheduleApi posts and transforms result', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    const { createDashboardScheduleApi } = useDashboardApi()
    const result = await createDashboardScheduleApi(5, { name: 'sched' })
    expect(Api.post).toHaveBeenCalledWith(
      'analytics/dashboard/5/scheduler',
      expect.anything(),
      expect.anything()
    )
    expect(result._schedule).toBe(true)
  })

  it('updateDashboardScheduleApi patches and transforms result', async () => {
    Api.patch.mockResolvedValueOnce({ id: 1 })
    const { updateDashboardScheduleApi } = useDashboardApi()
    const result = await updateDashboardScheduleApi(5, { id: 1, name: 'sched' })
    expect(Api.patch).toHaveBeenCalledWith(
      'analytics/dashboard/5/scheduler/1',
      expect.anything(),
      expect.anything()
    )
    expect(result._schedule).toBe(true)
  })

  it('deleteDashboardScheduleApi calls delete with correct path', async () => {
    Api.delete.mockResolvedValueOnce({})
    const { deleteDashboardScheduleApi } = useDashboardApi()
    await deleteDashboardScheduleApi(5, 1)
    expect(Api.delete).toHaveBeenCalledWith('analytics/dashboard/5/scheduler/1', expect.anything())
  })

  it('getDashboardSchedulesApi with name filter builds qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const { getDashboardSchedulesApi } = useDashboardApi()
    const result = await getDashboardSchedulesApi({ name: 'test' }, 5, 10, 0)
    expect(result.items[0]._schedule).toBe(true)
    expect(result.total).toBe(1)
  })

  it('getDashboardSchedulesApi without name sends undefined qualDetails', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const { getDashboardSchedulesApi } = useDashboardApi()
    const result = await getDashboardSchedulesApi({}, 5, 10, 0)
    expect(result.items).toEqual([])
  })

  describe('dashboard redesign contract', () => {
    it('archives a board with a plain DELETE and purges it with permanent=true', async () => {
      Api.delete.mockResolvedValue({})
      const { dashboardRemoveSearchApi, deleteDashboardForeverApi } = useDashboardApi()

      await dashboardRemoveSearchApi(5)
      expect(Api.delete.mock.calls.at(-1)[1].params).toBeUndefined()

      await deleteDashboardForeverApi(5)
      expect(Api.delete).toHaveBeenLastCalledWith(
        'analytics/dashboard/5',
        expect.objectContaining({ params: { permanent: true } })
      )
    })

    it.each([
      ['restoreDashboardsApi', 'dashboard'],
      ['restoreWidgetsApi', 'widget'],
      ['restoreKpisApi', 'kpi'],
      ['restoreShortcutsApi', 'shortcut'],
    ])('%s unarchives through bulk/unarchive and reports failures', async (fn, resource) => {
      Api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: [2] })

      const result = await useDashboardApi()[fn]([1, 2])

      expect(Api.patch).toHaveBeenCalledWith(
        `analytics/${resource}/bulk/unarchive`,
        { objectIds: [1, 2] },
        expect.objectContaining({ notify: false })
      )
      expect(result).toEqual({ successIds: [1], failerIds: [2] })
      expect(successToast).toHaveBeenCalled()
      expect(errorToast).toHaveBeenCalled()
    })

    it.each([
      ['deleteWidgetApi', 'widget'],
      ['deleteKpiApi', 'kpi'],
      ['deleteShortcutApi', 'shortcut'],
    ])('%s archives by default and deletes for good on request', async (fn, resource) => {
      Api.delete.mockResolvedValue({})
      const remove = useDashboardApi()[fn]

      await remove({ id: 4 })
      expect(Api.delete.mock.calls.at(-1)).toEqual([
        `analytics/${resource}/4`,
        expect.not.objectContaining({ params: expect.anything() }),
      ])

      await remove({ id: 4 }, { permanent: true })
      expect(Api.delete).toHaveBeenLastCalledWith(
        `analytics/${resource}/4`,
        expect.objectContaining({ params: { permanent: true } })
      )
    })

    it('reads, creates, renames and deletes dashboard categories', async () => {
      const {
        getDashboardCategoriesApi,
        createDashboardCategoryApi,
        updateDashboardCategoryApi,
        deleteDashboardCategoryApi,
      } = useDashboardApi()

      Api.get.mockResolvedValueOnce([{ node: { id: 1, name: 'Ops' }, children: [] }])
      expect(await getDashboardCategoriesApi()).toEqual([{ id: 1, name: 'Ops' }])

      Api.post.mockResolvedValueOnce({ id: 3, name: 'New' })
      await createDashboardCategoryApi('New')
      expect(Api.post).toHaveBeenCalledWith(
        'dashboard/category',
        expect.objectContaining({ name: 'New' }),
        expect.anything()
      )

      Api.patch.mockResolvedValueOnce({})
      await updateDashboardCategoryApi(3, 'Renamed')
      expect(Api.patch).toHaveBeenCalledWith(
        'dashboard/category/3',
        expect.objectContaining({ name: 'Renamed' }),
        expect.anything()
      )

      Api.delete.mockResolvedValueOnce({})
      await deleteDashboardCategoryApi(3)
      expect(Api.delete).toHaveBeenCalledWith('dashboard/category/3', expect.anything())
    })

    it('patches board details on /dashboard/{id}, not the template route', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      const { updateDashboardMetaApi } = useDashboardApi()

      await updateDashboardMetaApi({ id: 7, name: 'NOC' })

      expect(Api.patch).toHaveBeenCalledWith(
        '/analytics/dashboard/7',
        { meta: 'NOC' },
        expect.anything()
      )
    })

    it('sends sections in the same PATCH as the tiles', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      const { updateDashboardDashlets } = useDashboardApi()
      const sections = [{ guid: 's1', name: 'A', objOrder: 1 }]

      await updateDashboardDashlets(7, [], 7, sections)

      expect(transformAllDashletsForServer).toHaveBeenCalledWith([], sections)
    })
  })
})
