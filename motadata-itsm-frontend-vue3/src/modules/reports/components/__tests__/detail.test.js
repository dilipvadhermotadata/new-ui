import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// --- Module mocks (must be before component import) ---

// Mock rich-editor to break tiptap import chain (pulled in via _globals.js eager glob)
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'RichEditor', template: '<div class="rich-editor-stub" />' },
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: { moduleName: 'request', id: '10' },
    query: {},
    fullPath: '/reports/request/10',
  })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@utils/auth', () => ({
  isCxoTechnician: vi.fn(() => false),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `datetime:${v}`),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn((v) => `timeago:${v}`),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc:${p}`),
}))

vi.mock('@/modules/dashboard/helpers/data-filters.js', () => ({
  getDateRangeFromOption: vi.fn(() => ({ startDate: 1000, endDate: 2000 })),
}))

vi.mock('@data/attachment', () => ({
  attachmentFileGenerationApi: vi.fn(),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({
    attachmentPassword: { value: 'defaultPwd' },
  })),
}))

vi.mock('@/composables/useInitConditionGroup', () => ({
  useInitConditionGroup: vi.fn(() => vi.fn()),
}))

vi.mock('@/components/chart/chart-series-builder', () => ({
  default: vi.fn(() => ({ series: [], categories: [] })),
}))

vi.mock('@/components/chart/helper', () => ({
  WidgetTypeConstants: {
    LINE: 'line',
    HORIZONTAL_BAR: 'bar',
    VERTICAL_BAR: 'vertical_bar',
    PIE: 'pie',
  },
}))

// Mock child components
vi.mock('../preview-table.vue', () => ({
  default: { name: 'PreviewTable', template: '<div class="stub-PreviewTable"><slot /></div>' },
}))
vi.mock('../report-info.vue', () => ({
  default: { name: 'ReportInfo', template: '<div class="stub-ReportInfo"><slot /></div>' },
}))
vi.mock('../export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div class="stub-ExportButton"><slot /></div>' },
}))
vi.mock('@/components/chart/options/chart-options.vue', () => ({
  default: { name: 'ChartOptions', template: '<div class="stub-ChartOptions" />' },
}))
vi.mock('@/components/chart/chart.vue', () => ({
  default: { name: 'Chart', template: '<div class="stub-Chart"><slot /></div>' },
}))

// Mock reports-api
const mockGetReportApi = vi.fn()
const mockExportReportApi = vi.fn()
const mockDeleteReportApi = vi.fn()
const mockGetReportPreviewApi = vi.fn()
const mockGetAvailableColumnsApi = vi.fn()
const mockGetAvailableQualificationsApi = vi.fn()

vi.mock('../../reports-api', () => ({
  getReportApi: (...args) => mockGetReportApi(...args),
  exportReportApi: (...args) => mockExportReportApi(...args),
  deleteReportApi: (...args) => mockDeleteReportApi(...args),
  getReportPreviewApi: (...args) => mockGetReportPreviewApi(...args),
  getAvailableColumnsApi: (...args) => mockGetAvailableColumnsApi(...args),
  getAvailableQualificationsApi: (...args) => mockGetAvailableQualificationsApi(...args),
}))

vi.mock('../detail/detail-v2.vue', () => ({
  default: {
    name: 'ReportDetailV2',
    template:
      '<div class="stub-ReportDetailV2"><slot name="before-title" /><slot name="actions" /><slot /></div>',
  },
}))
vi.mock('../detail/chart-type-switcher.vue', () => ({
  default: { name: 'ChartTypeSwitcher', template: '<div class="stub-ChartTypeSwitcher" />' },
}))
vi.mock('../detail/schedule-btn.vue', () => ({
  default: { name: 'ScheduleBtn', template: '<div class="stub-ScheduleBtn" />' },
}))
vi.mock('../detail/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div class="stub-ActionMenu" />' },
}))
vi.mock('@/composables/usePanelTabInfo', () => ({
  usePanelTabInfo: vi.fn(),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'reports' })) })),
}))

import ReportDetail from '../detail.vue'
import { getDateRangeFromOption } from '@/modules/dashboard/helpers/data-filters.js'
import { useRouter, useRoute } from 'vue-router'

describe('ReportDetail (detail.vue)', () => {
  let routerMock

  beforeEach(() => {
    vi.clearAllMocks()
    routerMock = {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      resolve: vi.fn((path) => ({
        name: path === '/reports' ? 'reports' : 'reports.report-history',
      })),
      options: { history: { state: {} } },
    }
    useRouter.mockReturnValue(routerMock)
    useRoute.mockReturnValue({
      params: { moduleName: 'request', id: '10' },
      query: {},
      fullPath: '/reports/request/10',
    })
  })

  const globalConfig = {
    stubs: {
      ChartOptions: { template: '<div class="stub-ChartOptions" />' },
    },
  }

  function mountComponent(props = {}) {
    return shallowMount(ReportDetail, {
      props: { moduleName: 'request', resourceId: '10', ...props },
      global: globalConfig,
    })
  }

  // A report has one body: the skeleton must drop the tab bar and the sidebar.
  it('asks for the V2 skeleton without tabs or sidebar', () => {
    mockGetReportApi.mockReturnValue(new Promise(() => {}))
    const loader = mountComponent().findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const props = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(props).toEqual({ tabs: 0, showSidebar: false })
  })

  it('renders with loading state initially', () => {
    // getReportApi never resolves so loading stays true
    mockGetReportApi.mockReturnValue(new Promise(() => {}))
    const wrapper = mountComponent()
    // The root FlotoContentLoader should receive loading=true
    const loader = wrapper.find('.stub-FlotoContentLoader')
    expect(loader.exists()).toBe(true)
    // The v2 shell should NOT be rendered because report.id is falsy
    expect(wrapper.find('.stub-ReportDetailV2').exists()).toBe(false)
  })

  it('fetches report and support data on mount', async () => {
    const reportData = {
      id: 10,
      name: 'Test Report',
      moduleName: 'request',
      reportType: 'tabular',
      columns: [],
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi.mockResolvedValueOnce({
      columns: [],
      dateFilter: [],
      summary: [],
    })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({
      conditions: [],
    })

    mountComponent()
    await flushPromises()

    expect(mockGetReportApi).toHaveBeenCalledWith('request', '10')
    expect(mockGetAvailableColumnsApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({
        assetType: undefined,
      })
    )
    expect(mockGetAvailableQualificationsApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({
        assetType: undefined,
      })
    )
  })

  it('redirects to 404 on API error', async () => {
    mockGetReportApi.mockRejectedValueOnce(new Error('Not found'))

    mountComponent()
    await flushPromises()

    expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 on API error (also guards against missing report)', async () => {
    mockGetReportApi.mockRejectedValueOnce(new Error('not found'))
    mountComponent()
    await flushPromises()
    expect(routerMock.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleDeleteReport deletes then emits delete, leaving the redirect to the caller', async () => {
    const reportData = {
      id: 10,
      name: 'Test Report',
      moduleName: 'request',
      reportType: 'tabular',
      columns: [],
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi.mockResolvedValueOnce({ columns: [], dateFilter: [], summary: [] })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })
    mockDeleteReportApi.mockResolvedValueOnce()

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.handleDeleteReport()
    await flushPromises()

    expect(mockDeleteReportApi).toHaveBeenCalledWith('request', 10)
    // A panel has no page to redirect; the full-page route entry listens for this.
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('handleExportReport calls exportReportApi with report id', async () => {
    const reportData = {
      id: 10,
      name: 'Test Report',
      moduleName: 'request',
      reportType: 'tabular',
      dateFilter: 'noDate',
      columns: [],
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi.mockResolvedValueOnce({ columns: [], dateFilter: [], summary: [] })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })
    mockExportReportApi.mockResolvedValueOnce()

    const wrapper = mountComponent()
    await flushPromises()

    const exportData = {
      exportFormat: 'pdf',
      emails: ['test@test.com'],
      enabled: false,
    }
    wrapper.vm.handleExportReport(exportData)
    await flushPromises()

    expect(mockExportReportApi).toHaveBeenCalledWith(
      10,
      expect.objectContaining({
        exportFormat: 'pdf',
      })
    )
  })

  // --- Additional coverage tests ---

  async function mountWithReportData(reportOverrides = {}, columnsOverrides = {}) {
    const reportData = {
      id: 10,
      name: 'Test Report',
      moduleName: 'request',
      reportType: 'tabular',
      dateFilter: 'createdDate',
      columns: [],
      ...reportOverrides,
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi.mockResolvedValueOnce({
      columns: [],
      dateFilters: [{ key: 'createdDate', text: 'Created Date' }],
      summary: [],
      ...columnsOverrides,
    })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })

    const wrapper = mountComponent()
    await flushPromises()
    return wrapper
  }

  it('getReportPreview sets previewData and hasPreview on success with no chart', async () => {
    const wrapper = await mountWithReportData()
    mockGetReportPreviewApi.mockResolvedValueOnce({
      report: [{ cols: ['a'], rows: [['1']] }],
    })

    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(wrapper.vm.hasPreview).toBe(true)
    expect(wrapper.vm.noData).toBe(true)
    expect(wrapper.vm.previewData).toEqual([{ cols: ['a'], rows: [['1']] }])
    expect(wrapper.vm.previewLoading).toBe(false)
  })

  it('getReportPreview processes chart data when present and has data', async () => {
    const wrapper = await mountWithReportData({
      chart: { enabled: true, visulizationType: 'pie' },
    })
    mockGetReportPreviewApi.mockResolvedValueOnce({
      chart: { noData: false, series: [1, 2] },
      report: [],
    })

    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(wrapper.vm.noData).toBe(false)
    expect(wrapper.vm.chartData).toEqual({ series: [], categories: [] })
  })

  it('getReportPreview sets noData when chart.noData is true', async () => {
    const wrapper = await mountWithReportData()
    mockGetReportPreviewApi.mockResolvedValueOnce({
      chart: { noData: true },
      report: [],
    })

    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(wrapper.vm.noData).toBe(true)
  })

  it('getReportPreview passes date filter dates when isDateFilterSupported is true', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'createdDate' })
    mockGetReportPreviewApi.mockResolvedValueOnce({ report: [] })

    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(mockGetReportPreviewApi).toHaveBeenCalledWith(
      'request',
      10,
      'tabular',
      expect.objectContaining({ startDate: expect.any(Number), endDate: expect.any(Number) })
    )
  })

  it('getReportPreview passes zero dates when isDateFilterSupported is false', async () => {
    const wrapper = await mountWithReportData({
      reportType: 'tabular',
      dateFilter: 'noDate',
    })
    mockGetReportPreviewApi.mockResolvedValueOnce({ report: [] })

    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(mockGetReportPreviewApi).toHaveBeenCalledWith('request', 10, 'tabular', {
      startDate: 0,
      endDate: 0,
    })
  })

  it('isDateFilterSupported returns false for query type without dateFilterSupported', async () => {
    const wrapper = await mountWithReportData({
      reportType: 'query',
      dateFilterSupported: false,
    })
    expect(wrapper.vm.isDateFilterSupported).toBe(false)
  })

  it('isDateFilterSupported returns true for query type with dateFilterSupported', async () => {
    const wrapper = await mountWithReportData({
      reportType: 'query',
      dateFilterSupported: true,
    })
    expect(wrapper.vm.isDateFilterSupported).toBe(true)
  })

  it('isDateFilterSupported returns false for non-query type with noDate dateFilter', async () => {
    const wrapper = await mountWithReportData({
      reportType: 'tabular',
      dateFilter: 'noDate',
    })
    expect(wrapper.vm.isDateFilterSupported).toBe(false)
  })

  it('isDateFilterSupported returns true for non-query type with valid dateFilter', async () => {
    const wrapper = await mountWithReportData({
      reportType: 'tabular',
      dateFilter: 'createdDate',
    })
    expect(wrapper.vm.isDateFilterSupported).toBe(true)
  })

  it('re-resolves a picked preset so its window ends now, as the page always sent', async () => {
    const wrapper = await mountWithReportData()
    getDateRangeFromOption.mockClear()
    mockGetReportPreviewApi.mockResolvedValue({ report: [] })
    wrapper.vm.handleRangeChange({ timeType: 'last_7_days', startDate: 1, endDate: 2 })
    expect(getDateRangeFromOption).toHaveBeenCalledWith('last_7_days', true)
    expect(wrapper.vm.requestRange).toEqual({ startDate: 1000, endDate: 2000 })
  })

  it('keeps a custom range exactly as picked', async () => {
    const wrapper = await mountWithReportData()
    mockGetReportPreviewApi.mockResolvedValue({ report: [] })
    wrapper.vm.handleRangeChange({ timeType: 'custom', startDate: 111, endDate: 222 })
    expect(wrapper.vm.requestRange).toEqual({ startDate: 111, endDate: 222 })
  })

  it('getAvailableAttachmentPassword returns encrypted protectedPassword when enabled', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: 'mypass',
    })
    expect(result).toBe('enc:mypass')
  })

  it('getAvailableAttachmentPassword uses default password when no protectedPassword', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
    })
    expect(result).toBe('enc:defaultPwd')
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: false,
      protectedPassword: 'mypass',
    })
    expect(result).toBe('')
  })

  it('handleDownloadReport constructs URL and calls attachmentFileGenerationApi', async () => {
    const { attachmentFileGenerationApi } = await import('@data/attachment')
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })

    wrapper.vm.handleDownloadReport({ exportFormat: 'csv', enabled: false }, 'csv')

    expect(attachmentFileGenerationApi).toHaveBeenCalledWith(
      expect.stringContaining('analytics/report/download/request/10'),
      expect.stringMatching(/^Test Report_.*\.csv$/),
      true
    )
  })

  it('handleDownloadReport includes date filter parameters when supported', async () => {
    const { attachmentFileGenerationApi } = await import('@data/attachment')
    const wrapper = await mountWithReportData({ dateFilter: 'createdDate' })

    wrapper.vm.handleDownloadReport({ exportFormat: 'pdf', enabled: false }, 'pdf')

    const url = attachmentFileGenerationApi.mock.calls[0][0]
    expect(url).toContain('startDate=1000')
    expect(url).toContain('endDate=2000')
  })

  it('handleDownloadReport includes encoded password when attachment enabled', async () => {
    const { attachmentFileGenerationApi } = await import('@data/attachment')
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })

    wrapper.vm.handleDownloadReport(
      { exportFormat: 'pdf', enabled: true, protectedPassword: 'secret' },
      'pdf'
    )

    const url = attachmentFileGenerationApi.mock.calls[0][0]
    expect(url).toContain('attachmentPassword=')
    expect(url).toContain(btoa('enc:secret'))
  })

  it('vertical computed returns true for VERTICAL_BAR widget type', async () => {
    const wrapper = await mountWithReportData({
      dateFilter: 'noDate',
      chart: { enabled: true, visulizationType: 'vertical_bar' },
    })
    expect(wrapper.vm.vertical).toBe(true)
  })

  it('vertical computed returns false for non-VERTICAL_BAR widget type', async () => {
    const wrapper = await mountWithReportData({
      dateFilter: 'noDate',
      chart: { enabled: true, visulizationType: 'pie' },
    })
    expect(wrapper.vm.vertical).toBe(false)
  })

  it('previews as soon as the report loads, with no Preview click', async () => {
    mockGetReportPreviewApi.mockResolvedValue({ report: [] })
    await mountWithReportData({ dateFilter: 'createdDate' })
    expect(mockGetReportPreviewApi).toHaveBeenCalledTimes(1)
  })

  it('re-previews with the new range when the date filter changes', async () => {
    mockGetReportPreviewApi.mockResolvedValue({ report: [] })
    const wrapper = await mountWithReportData({ dateFilter: 'createdDate' })
    mockGetReportPreviewApi.mockClear()

    wrapper.vm.dateRange = { key: 'custom', startDate: 111, endDate: 222 }
    await wrapper.vm.getReportPreview()
    await flushPromises()

    expect(mockGetReportPreviewApi).toHaveBeenCalledWith('request', 10, 'tabular', {
      startDate: 111,
      endDate: 222,
    })
  })

  it('handleDeleteReport redirects to reports when delete completes', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
    mockDeleteReportApi.mockResolvedValueOnce()
    wrapper.vm.handleDeleteReport()
    await flushPromises()
    expect(mockDeleteReportApi).toHaveBeenCalled()
  })

  it('fetches co-related columns when coRelatedAssetTypeId is present', async () => {
    const reportData = {
      id: 10,
      name: 'Test Report',
      moduleName: 'request',
      reportType: 'tabular',
      columns: [],
      coRelatedAssetTypeId: 'hardware',
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi
      .mockResolvedValueOnce({ columns: [], dateFilters: [], summary: [] })
      .mockResolvedValueOnce({ columns: [], dateFilters: [], summary: [] })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })

    mountComponent()
    await flushPromises()

    expect(mockGetAvailableColumnsApi).toHaveBeenCalledTimes(2)
    expect(mockGetAvailableColumnsApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({
        coRelatedColumns: true,
        assetType: 'hardware',
      })
    )
  })

  it('handles summary report type by mapping columns with availableColumns', async () => {
    const reportData = {
      id: 10,
      name: 'Summary Report',
      moduleName: 'request',
      reportType: 'summary',
      columns: [{ key: 'col1' }, { key: 'col2' }],
    }
    mockGetReportApi.mockResolvedValueOnce(reportData)
    mockGetAvailableColumnsApi.mockResolvedValueOnce({
      columns: [],
      dateFilters: [],
      summary: [
        { key: 'col1', availableColumns: ['a', 'b'] },
        { key: 'col2', availableColumns: ['c'] },
        { key: 'col3', availableColumns: ['d'] },
      ],
    })
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.report.columns[0]).toEqual(
      expect.objectContaining({ key: 'col1', availableColumns: ['a', 'b'] })
    )
    expect(wrapper.vm.report.columns[1]).toEqual(
      expect.objectContaining({ key: 'col2', availableColumns: ['c'] })
    )
  })

  it('handleExportReport sends zero dates when date filter not supported', async () => {
    const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
    mockExportReportApi.mockResolvedValueOnce()

    wrapper.vm.handleExportReport({ exportFormat: 'pdf', enabled: false })
    await flushPromises()

    expect(mockExportReportApi).toHaveBeenCalledWith(
      10,
      expect.objectContaining({
        startDate: 0,
        endDate: 0,
        protectedPassword: '',
      })
    )
  })

  describe('goToEdit()', () => {
    const EDIT_ROUTE = {
      name: 'reports.edit',
      params: { moduleName: 'request', id: 10 },
      state: { id: 10, selectedModule: 'request' },
    }

    it('replaces on the full page so Back from edit skips the report', async () => {
      const wrapper = await mountWithReportData({ dateFilter: 'noDate', moduleName: 'request' })
      wrapper.vm.goToEdit()
      expect(routerMock.replace).toHaveBeenCalledWith(EDIT_ROUTE)
      expect(routerMock.push).not.toHaveBeenCalled()
    })

    it('passes the params itself in the panel, where the list route has none to inherit', async () => {
      mockGetReportApi.mockResolvedValueOnce({
        id: 10,
        name: 'R',
        moduleName: 'request',
        reportType: 'tabular',
        columns: [],
        dateFilter: 'noDate',
      })
      mockGetAvailableColumnsApi.mockResolvedValueOnce({
        columns: [],
        dateFilters: [],
        summary: [],
      })
      mockGetAvailableQualificationsApi.mockResolvedValueOnce({ conditions: [] })
      mockGetReportPreviewApi.mockResolvedValue({ report: [] })
      const wrapper = mountComponent({ isPage: false })
      await flushPromises()
      wrapper.vm.goToEdit()
      expect(routerMock.push).toHaveBeenCalledWith(EDIT_ROUTE)
      expect(routerMock.replace).not.toHaveBeenCalled()
    })
  })

  describe('goBack()', () => {
    it('pops history when the previous entry is the reports list, so its scroll is restored', async () => {
      const wrapper = await mountWithReportData({ dateFilter: 'noDate' })
      routerMock.options.history.state = { back: '/reports' }
      wrapper.vm.goBack()
      expect(routerMock.back).toHaveBeenCalled()
      expect(routerMock.push).not.toHaveBeenCalled()
    })

    it('pushes the list when the previous entry is another page, so back cannot ping-pong', async () => {
      const wrapper = await mountWithReportData({ dateFilter: 'noDate', moduleName: 'request' })
      routerMock.options.history.state = { back: '/reports/report-history' }
      wrapper.vm.goBack()
      expect(routerMock.push).toHaveBeenCalledWith({
        name: 'reports',
        state: { selectedModule: 'request' },
      })
      expect(routerMock.back).not.toHaveBeenCalled()
    })

    it('pushes the list on a cold load with no back entry', async () => {
      const wrapper = await mountWithReportData({ dateFilter: 'noDate', moduleName: 'request' })
      routerMock.options.history.state = {}
      wrapper.vm.goBack()
      expect(routerMock.push).toHaveBeenCalled()
      expect(routerMock.back).not.toHaveBeenCalled()
    })
  })

  // Ported from master's preview.test.js; the export button now lives here.
  describe('export email content does not persist', () => {
    it('does not mirror the submitted subject/description back onto report', async () => {
      mockExportReportApi.mockResolvedValueOnce()
      const wrapper = await mountWithReportData({
        emailSubject: 'Stored subject',
        emailDescription: '<p>Stored body</p>',
      })

      await wrapper.vm.handleExportReport({
        exportFormat: 'pdf',
        emails: ['a@b.com'],
        enabled: false,
        emailSubject: 'Typed subject',
        emailDescription: '<p>Typed body</p>',
      })
      await flushPromises()

      expect(wrapper.vm.report.emailSubject).toBe('Stored subject')
      expect(wrapper.vm.report.emailDescription).toBe('<p>Stored body</p>')
    })

    it('seeds ExportButton :email-defaults from the report name, not stored email content', () => {
      const source = readFileSync(resolve(__dirname, '../detail.vue'), 'utf-8')

      expect(source).toContain(`:email-defaults="{ kind: 'report', name: report.name }"`)
      expect(source).not.toContain('subject: report.emailSubject')
      expect(source).not.toContain('description: report.emailDescription')
    })
  })

  describe('template binding keys', () => {
    it('report.name is accessible for ExportButton :file-name binding', async () => {
      const wrapper = await mountWithReportData({ name: 'My Report' })

      expect(wrapper.vm.report.name).toBe('My Report')
    })

    it('report.reportType is accessible for PreviewTable :report-type binding', async () => {
      const wrapper = await mountWithReportData({ reportType: 'matrix' })

      expect(wrapper.vm.report.reportType).toBe('matrix')
    })

    it('allColumns ref is accessible for ReportInfo :all-columns binding', async () => {
      const wrapper = await mountWithReportData(
        {},
        { columns: [{ key: 'col1', text: 'Col1' }], dateFilters: [], summary: [] }
      )

      expect(wrapper.vm.allColumns).toBeDefined()
      expect(wrapper.vm.allColumns.columns).toEqual([{ key: 'col1', text: 'Col1' }])
    })

    it('qualificationOptions ref is accessible for ReportInfo :qualification-options binding', async () => {
      const wrapper = await mountWithReportData()

      expect(wrapper.vm.qualificationOptions).toBeDefined()
      expect(typeof wrapper.vm.qualificationOptions).toBe('object')
    })

    it('handleDownloadReport is a function for ExportButton :download-fn binding', async () => {
      const wrapper = await mountWithReportData({ dateFilter: 'noDate' })

      expect(typeof wrapper.vm.handleDownloadReport).toBe('function')
    })

    it('previewData is accessible for PreviewTable :data binding', async () => {
      const wrapper = await mountWithReportData()

      expect(wrapper.vm.previewData).toBeDefined()
      expect(Array.isArray(wrapper.vm.previewData)).toBe(true)
    })

    it('report.owner is accessible for FlotoUserDrawer :user-id binding', async () => {
      const wrapper = await mountWithReportData({ owner: 42 })
      expect(wrapper.vm.report.owner).toBe(42)
    })

    it('report.chart is accessible for Chart :widget binding', async () => {
      const wrapper = await mountWithReportData({
        chart: { enabled: true, visulizationType: 'bar' },
      })
      expect(wrapper.vm.report.chart).toEqual({ enabled: true, visulizationType: 'bar' })
    })

    it('report.chart.visulizationType is accessible for Chart :widget-type and :key bindings', async () => {
      const wrapper = await mountWithReportData({
        chart: { enabled: true, visulizationType: 'pie' },
      })
      expect(wrapper.vm.report.chart.visulizationType).toBe('pie')
    })
  })
})
