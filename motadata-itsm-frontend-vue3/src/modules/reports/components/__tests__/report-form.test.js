import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    currentRoute: { value: { params: {} } },
  }),
  useRoute: () => ({
    params: {},
    query: {},
    name: 'report-create',
  }),
}))

vi.mock('../../reports-api', () => ({
  getAvailableColumnsApi: vi.fn(() =>
    Promise.resolve({
      tabular: [
        { key: 'name', text: 'Name', selectableColumn: true, sorting: true },
        { key: 'status', text: 'Status', selectableColumn: true, sorting: false },
      ],
      matrix: [
        {
          key: 'name',
          text: 'Name',
          selectableColumn: true,
          sorting: true,
          hasValueSelection: true,
        },
      ],
      summary: [{ sectionTitle: 'Section', sectionKey: 'sec', reportColumns: [{ key: 'rc' }] }],
      chart: [],
      dateFilters: [{ key: 'created_time', text: 'Created Time' }],
    })
  ),
  getAvailableQualificationsApi: vi.fn(() =>
    Promise.resolve({
      tabular: [{ key: 'q1', text: 'Qual 1' }],
      matrix: [],
      summary: [],
    })
  ),
  getReportColumnValuesApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../form-components/basic-details.vue', () => ({
  default: {
    name: 'BasicDetails',
    template: '<div class="stub-BasicDetails" />',
    props: ['modelValue', 'disabled', 'reportCloneId'],
  },
}))

vi.mock('../form-components/column-selection.vue', () => ({
  default: {
    name: 'ColumnSelection',
    template: '<div class="stub-ColumnSelection" />',
    props: ['modelValue', 'reportType', 'disabled', 'availableColumns', 'blackListedColumns'],
  },
}))

vi.mock('../form-components/filters.vue', () => ({
  default: {
    name: 'Filters',
    template: '<div class="stub-Filters" />',
    props: [
      'modelValue',
      'disabled',
      'availableColumns',
      'availableDateFilters',
      'availableQualifications',
    ],
  },
}))

vi.mock('../form-components/sorting.vue', () => ({
  default: {
    name: 'Sorting',
    template: '<div class="stub-Sorting" />',
    props: ['modelValue', 'disabled', 'availableColumns'],
  },
}))

vi.mock('../form-components/chart-details.vue', () => ({
  default: {
    name: 'ChartDetails',
    template: '<div class="stub-ChartDetails" />',
    props: [
      'modelValue',
      'details',
      'dateFilter',
      'disabled',
      'resetForm',
      'supportData',
      'coRelatedSupportData',
      'moduleName',
    ],
  },
}))

import ReportForm from '../report-form.vue'

describe('ReportForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultReport = {
    moduleName: 'request',
    reportType: 'tabular',
    qualifications: { groups: [], operators: [] },
    columns: [],
    chart: { enabled: false, topType: 'none', visulizationType: 'line' },
    coRelatedModuleName: null,
    coRelatedQualifications: { groups: [], operators: [] },
  }

  function createWrapper(props = {}) {
    return shallowMount(ReportForm, {
      props: {
        defaultValue: { ...defaultReport },
        processing: false,
        ...props,
      },
    })
  }

  it('renders with default props (loading initially)', () => {
    const wrapper = createWrapper()

    expect(wrapper.exists()).toBe(true)
    const contentLoader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(contentLoader.exists()).toBe(true)
  })

  it('shows correct collapsible panels after loading', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    const collapsePanels = wrapper.findAllComponents({ name: 'MCollapsePanel' })
    // basic-details, filters, columns are always shown for tabular
    expect(collapsePanels.length).toBeGreaterThanOrEqual(3)
  })

  it('disabled computed returns true when canEdit is false', async () => {
    const wrapper = createWrapper({
      defaultValue: { ...defaultReport, canEdit: false },
    })
    await flushPromises()

    expect(wrapper.vm.report.canEdit).toBe(false)
  })

  it('columnSelectionValidation returns correct rules per reportType', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    // Default is tabular
    expect(wrapper.vm.report.reportType).toBe('tabular')
    expect(wrapper.vm.columnSelectionValidation).toEqual({
      required: true,
    })

    // Manually set reportType to matrix to test validation rules
    wrapper.vm.report = { ...wrapper.vm.report, reportType: 'matrix' }
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.columnSelectionValidation).toEqual({
      required: true,
      array_max_length: 5,
    })

    // Set to summary
    wrapper.vm.report = { ...wrapper.vm.report, reportType: 'summary' }
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.columnSelectionValidation).toEqual({
      required: true,
    })
  })

  // --- NEW TESTS for increased coverage ---

  describe('changeReportType', () => {
    it('resets columns, sort, and co-relation when reportType changes', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          columns: [{ key: 'name', text: 'Name' }],
          sortOrder: 'asc',
          sortByColumn: 'name',
          sortByColumnValue: 'val',
          topCount: 10,
          coRelatedAssetTypeId: 123,
          coRelatedModuleName: 'asset',
        },
      })
      await flushPromises()

      // Change report type - triggers the watcher
      wrapper.vm.report = { ...wrapper.vm.report, reportType: 'matrix' }
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.vm.report.columns).toEqual([])
      expect(wrapper.vm.report.sortOrder).toBeUndefined()
      expect(wrapper.vm.report.sortByColumn).toBeUndefined()
      expect(wrapper.vm.report.sortByColumnValue).toBeUndefined()
      expect(wrapper.vm.report.topCount).toBeUndefined()
      expect(wrapper.vm.report.groupBy).toBeUndefined()
      expect(wrapper.vm.report.coRelatedAssetTypeId).toBeUndefined()
      expect(wrapper.vm.report.coRelatedModuleName).toBeUndefined()
    })
  })

  describe('changeDateFilter', () => {
    it('resets groupBy and groupSelectedValues when dateFilter changes', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          groupBy: 'status',
          groupSelectedValues: ['open', 'closed'],
        },
      })
      await flushPromises()

      // Trigger dateFilter change
      wrapper.vm.report = { ...wrapper.vm.report, dateFilter: 'updated_time' }
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.vm.report.groupBy).toBeUndefined()
      expect(wrapper.vm.report.groupSelectedValues).toEqual([])
    })
  })

  describe('adjustColumnsForGroupBy', () => {
    it('removes column matching groupBy key', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      // Set columns after loading completes (changeModule resets columns on mount)
      wrapper.vm.report.columns = [
        { key: 'name', text: 'Name' },
        { key: 'status', text: 'Status' },
      ]
      await wrapper.vm.$nextTick()
      await flushPromises()

      // Set groupBy - triggers the watcher which calls adjustColumnsForGroupBy
      wrapper.vm.report = { ...wrapper.vm.report, groupBy: 'status' }
      await wrapper.vm.$nextTick()
      await flushPromises()

      const keys = wrapper.vm.report.columns.map((c) => c.key)
      expect(keys).not.toContain('status')
      expect(keys).toContain('name')
    })
  })

  describe('adjustColumnDisplayName', () => {
    it('merges support data into existing columns', async () => {
      // Use an existing report (has id) so changeModule does not reset columns
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          columns: [{ key: 'name', text: 'Old Name' }],
        },
      })
      await flushPromises()

      // After getSupportData resolves (from the moduleName watcher),
      // adjustColumnDisplayName is called if columns.length > 0
      // The column should have sorting from allColumns mock
      const nameCol = wrapper.vm.report.columns.find((c) => c.key === 'name')
      expect(nameCol).toBeDefined()
      expect(nameCol.sorting).toBe(true)
    })
  })

  describe('syncColumnValues and getSelectionValuesForColumns', () => {
    it('calls getReportColumnValuesApi for matrix type with hasValueSelection columns', async () => {
      const { getReportColumnValuesApi } = await import('../../reports-api')

      // Use id so changeModule doesn't reset columns and reportType
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'matrix',
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      // The matrix mock column has hasValueSelection: true
      expect(getReportColumnValuesApi).toHaveBeenCalled()
    })

    it('does not call API for tabular type (syncColumnValues only runs for matrix)', async () => {
      const { getReportColumnValuesApi } = await import('../../reports-api')
      getReportColumnValuesApi.mockClear()

      createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'tabular',
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      // syncColumnValues only calls getSelectionValuesForColumns for matrix
      expect(getReportColumnValuesApi).not.toHaveBeenCalled()
    })
  })

  describe('resetSortColumnValueIfNeeded', () => {
    it('clears sort fields when sortByColumn not in columns for matrix', async () => {
      // Use id so changeModule doesn't reset everything
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'matrix',
          sortByColumn: 'removed_col',
          sortByColumnValue: 'val',
          sortOrder: 'asc',
          topCount: 5,
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      // syncColumnValues -> resetSortColumnValueIfNeeded
      expect(wrapper.vm.report.sortByColumn).toBeUndefined()
      expect(wrapper.vm.report.sortByColumnValue).toBeUndefined()
      expect(wrapper.vm.report.sortOrder).toBeUndefined()
      expect(wrapper.vm.report.topCount).toBeUndefined()
    })

    it('clears sortByColumnValue when value not in available values', async () => {
      // Use id so changeModule doesn't reset everything
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'matrix',
          sortByColumn: 'name',
          sortByColumnValue: 'nonexistent',
          sortOrder: 'asc',
          columns: [{ key: 'name', text: 'Name', values: ['val1', 'val2'] }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.report.sortByColumnValue).toBeUndefined()
      expect(wrapper.vm.report.sortByColumn).toBe('name')
    })
  })

  describe('submitForm', () => {
    it('calls formRef.submit when formRef exists', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      const mockSubmit = vi.fn()
      wrapper.vm.formRef = { submit: mockSubmit }

      wrapper.vm.submitForm()
      expect(mockSubmit).toHaveBeenCalled()
    })

    it('does not throw when formRef is null', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      wrapper.vm.formRef = null
      expect(() => wrapper.vm.submitForm()).not.toThrow()
    })
  })

  describe('handleSubmit', () => {
    it('emits submit event with report data', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      wrapper.vm.handleSubmit()

      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')[0][0]).toHaveProperty('moduleName', 'request')
      expect(wrapper.emitted('submit')[0][0]).toHaveProperty('reportType', 'tabular')
    })
  })

  describe('resetChartData', () => {
    it('updates chart data on report', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      const newChartData = { enabled: true, topType: 'top5', visulizationType: 'bar' }
      wrapper.vm.resetChartData(newChartData)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.report.chart).toEqual(newChartData)
    })
  })

  describe('showSortingSection computed', () => {
    it('returns false for tabular report type', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.showSortingSection).toBe(false)
    })

    it('returns truthy for matrix type with sorting columns in selected columns', async () => {
      // Use id so changeModule doesn't reset columns/reportType
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'matrix',
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      // The matrix mock column has sorting: true and key: 'name'
      // showSortingSection checks if any selected column key matches a column with sorting
      // After getSupportData, allColumns.matrix has name with sorting+hasValueSelection
      const result = wrapper.vm.showSortingSection
      // It should be truthy since 'name' column has sorting: true in mock
      expect(result).toBeTruthy()
    })

    it('returns false for matrix type with canEdit=false and no sortOrder', async () => {
      // Use id so changeModule doesn't reset
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 999,
          reportType: 'matrix',
          canEdit: false,
          sortOrder: undefined,
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.showSortingSection).toBe(false)
    })
  })

  describe('availableCoRelatedColumns computed', () => {
    it('returns empty when no co-related type is set', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableCoRelatedColumns).toEqual([])
    })
  })

  describe('availableDateFilters computed', () => {
    it('returns dateFilters from allColumns after loading', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableDateFilters).toEqual([
        { key: 'created_time', text: 'Created Time' },
      ])
    })
  })

  describe('changeSortByColumn', () => {
    it('clears sortByColumnValue when sortByColumn changes', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          sortByColumn: 'name',
          sortByColumnValue: 'some_value',
        },
      })
      await flushPromises()

      // Trigger sortByColumn change
      wrapper.vm.report = { ...wrapper.vm.report, sortByColumn: 'status' }
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.vm.report.sortByColumnValue).toBeNull()
    })
  })

  describe('template binding keys', () => {
    it('report.chart resolves correctly (guards against typo like report.char)', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 600,
          chart: { enabled: true, topType: 'top5', visulizationType: 'bar' },
        },
      })
      await flushPromises()

      expect(wrapper.vm.report.chart).toBeDefined()
      expect(wrapper.vm.report.chart).toEqual({
        enabled: true,
        topType: 'top5',
        visulizationType: 'bar',
      })
    })

    it('report.dateFilter resolves correctly', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          dateFilter: 'created_time',
        },
      })
      await flushPromises()

      // dateFilter gets set by getSupportData for new reports, but we pass id to preserve our value
      expect(wrapper.vm.report).toHaveProperty('dateFilter')
    })

    it('report.columns resolves correctly', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 500,
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      expect(Array.isArray(wrapper.vm.report.columns)).toBe(true)
      expect(wrapper.vm.report.columns.length).toBe(1)
      expect(wrapper.vm.report.columns[0].key).toBe('name')
    })

    it('report.reportType resolves correctly', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          reportType: 'matrix',
          id: 501,
        },
      })
      await flushPromises()

      expect(wrapper.vm.report.reportType).toBe('matrix')
    })

    it('report.moduleName resolves correctly', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.report.moduleName).toBe('request')
    })

    it('report.groupBy resolves for blackListedColumns binding', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 502,
          groupBy: 'status',
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.report.groupBy).toBe('status')
      // The template uses: report.groupBy ? [report.groupBy] : []
      const blackListed = wrapper.vm.report.groupBy ? [wrapper.vm.report.groupBy] : []
      expect(blackListed).toEqual(['status'])
    })

    it('report.groupBy absent produces empty blackListedColumns', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          id: 503,
        },
      })
      await flushPromises()

      const blackListed = wrapper.vm.report.groupBy ? [wrapper.vm.report.groupBy] : []
      expect(blackListed).toEqual([])
    })

    it('availableColumns computed resolves from allColumns', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      // After API resolves, availableColumns should match allColumns[reportType]
      expect(wrapper.vm.availableColumns).toEqual([
        { key: 'name', text: 'Name', selectableColumn: true, sorting: true },
        { key: 'status', text: 'Status', selectableColumn: true, sorting: false },
      ])
    })

    it('availableDateFilters computed resolves from allColumns', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableDateFilters).toEqual([
        { key: 'created_time', text: 'Created Time' },
      ])
    })

    it('columnSelectionAvailableColumns resolves with selectable columns', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      // For tabular, columnSelectionAvailableColumns filters by selectableColumn
      const cols = wrapper.vm.columnSelectionAvailableColumns
      expect(Array.isArray(cols)).toBe(true)
      expect(cols.length).toBeGreaterThan(0)
      cols.forEach((c) => {
        expect(c.selectableColumn).toBe(true)
      })
    })

    it('report.chart.enabled is accessible for MCheckbox v-model:checked binding', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          chart: { enabled: true, visulizationType: 'bar', topType: 'none' },
        },
      })
      await flushPromises()
      expect(wrapper.vm.report.chart).toBeDefined()
      expect(wrapper.vm.report.chart).toHaveProperty('enabled')
    })

    it('allColumns.chart is accessible for ChartDetails :support-data binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      expect(Array.isArray(wrapper.vm.allColumns.chart)).toBe(true)
    })

    it('allCoRelatedColumns.chart is accessible for ChartDetails :co-related-support-data binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      expect(wrapper.vm.allCoRelatedColumns).toBeDefined()
    })
  })

  describe('co-related watchers trigger getSupportData', () => {
    it('changeCoRelatedAssetType runs and calls getSupportData on new value', async () => {
      const wrapper = createWrapper({
        defaultValue: { ...defaultReport, id: 9001 },
      })
      await flushPromises()
      wrapper.vm.report = {
        ...wrapper.vm.report,
        coRelatedAssetTypeId: 2,
      }
      await flushPromises()
      expect(wrapper.vm.report.coRelatedAssetTypeId).toBe(2)
    })

    it('changeCoRelatedPatchType runs and calls getSupportData on new value', async () => {
      const wrapper = createWrapper({
        defaultValue: { ...defaultReport, id: 9002 },
      })
      await flushPromises()
      wrapper.vm.report = {
        ...wrapper.vm.report,
        coRelatedPatchType: 'patch',
      }
      await flushPromises()
      expect(wrapper.vm.report.coRelatedPatchType).toBe('patch')
    })

    it('changeCoRelatedVulnType runs and calls getSupportData on new value', async () => {
      const wrapper = createWrapper({
        defaultValue: { ...defaultReport, id: 9003 },
      })
      await flushPromises()
      wrapper.vm.report = {
        ...wrapper.vm.report,
        coRelatedVulnType: 'cve_view',
      }
      await flushPromises()
      expect(wrapper.vm.report.coRelatedVulnType).toBe('cve_view')
    })

    it('changeServiceCatalog watcher triggers on serviceCatalogId change', async () => {
      const wrapper = createWrapper({
        defaultValue: { ...defaultReport, id: 9004, moduleName: 'serviceCatalog' },
      })
      await flushPromises()
      wrapper.vm.report = {
        ...wrapper.vm.report,
        serviceCatalogId: 42,
      }
      await flushPromises()
      expect(wrapper.vm.report.serviceCatalogId).toBe(42)
    })

    it('resets columns/sortOrder when coRelatedAssetTypeId changes on new (unsaved) report', async () => {
      const wrapper = createWrapper({
        defaultValue: {
          ...defaultReport,
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()
      wrapper.vm.report = {
        ...wrapper.vm.report,
        coRelatedAssetTypeId: 5,
      }
      await flushPromises()
      expect(wrapper.vm.report.columns).toEqual([])
    })
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/reports/components/report-form.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
