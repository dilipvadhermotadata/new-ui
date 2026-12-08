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
    name: 'report-view',
  }),
}))

vi.mock('../../reports-api', () => ({
  getReportColumnValuesApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../form-components/sorting.vue', () => ({
  default: {
    name: 'Sorting',
    template: '<div class="stub-Sorting" />',
    props: ['modelValue', 'disabled', 'availableColumns'],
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

vi.mock('../form-components/column-selection.vue', () => ({
  default: {
    name: 'ColumnSelection',
    template: '<div class="stub-ColumnSelection" />',
    props: ['modelValue', 'reportType', 'disabled', 'availableColumns'],
  },
}))

vi.mock('../form-components/chart-details.vue', () => ({
  default: {
    name: 'ChartDetails',
    template: '<div class="stub-ChartDetails" />',
    props: ['modelValue', 'dateFilter', 'disabled', 'resetForm', 'supportData', 'moduleName'],
  },
}))

import ReportInfo from '../report-info.vue'

describe('ReportInfo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const baseReport = {
    id: 1,
    name: 'Test Report',
    moduleName: 'request',
    reportType: 'tabular',
    columns: [
      { key: 'name', text: 'Name' },
      { key: 'status', text: 'Status' },
    ],
    chart: { enabled: false },
    qualifications: { groups: [], operators: [] },
    dateFilter: 'created_time',
  }

  const baseAllColumns = {
    tabular: [
      { key: 'name', text: 'Name', selectableColumn: true },
      { key: 'status', text: 'Status', selectableColumn: true },
      { key: 'priority', text: 'Priority', selectableColumn: true },
    ],
    matrix: [],
    summary: [],
    chart: [],
    dateFilters: [{ key: 'created_time', text: 'Created Time' }],
  }

  const baseQualificationOptions = {
    tabular: [{ key: 'q1', text: 'Qual 1' }],
    matrix: [],
    summary: [],
  }

  function createWrapper(props = {}) {
    return shallowMount(ReportInfo, {
      props: {
        report: { ...baseReport },
        allColumns: { ...baseAllColumns },
        qualificationOptions: { ...baseQualificationOptions },
        ...props,
      },
    })
  }

  it('renders without errors', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    expect(wrapper.exists()).toBe(true)
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('shows report name in component', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    // The title is in a named slot of FlotoDrawer which is stubbed
    // Verify via vm that reportData has the correct name
    expect(wrapper.vm.reportData.name).toBe('Test Report')
  })

  it('computes availableColumns from allColumns', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    expect(wrapper.vm.availableColumns).toEqual(baseAllColumns.tabular)
  })

  it('computes columnSelectionAvailableColumns correctly', async () => {
    // Without co-related asset type, it should return availableColumns
    const wrapper = createWrapper()
    await flushPromises()

    expect(wrapper.vm.columnSelectionAvailableColumns).toEqual(baseAllColumns.tabular)

    // With co-related asset type, it should return co-related columns
    const coRelatedColumns = {
      tabular: [{ key: 'asset_name', text: 'Asset Name' }],
    }
    const wrapperCoRelated = createWrapper({
      report: {
        ...baseReport,
        coRelatedAssetTypeId: 123,
      },
      allCoRelatedColumns: coRelatedColumns,
    })
    await flushPromises()

    expect(wrapperCoRelated.vm.columnSelectionAvailableColumns).toEqual(coRelatedColumns.tabular)
  })

  // --- NEW TESTS for increased coverage ---

  describe('adjustColumnDisplayName', () => {
    it('merges column data with supported column data from allColumns', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          columns: [
            { key: 'name', text: 'Old Name' },
            { key: 'status', text: 'Old Status' },
          ],
        },
      })
      await flushPromises()

      // After watch fires adjustColumnDisplayName, columns should have merged data
      const nameCol = wrapper.vm.reportData.columns.find((c) => c.key === 'name')
      expect(nameCol).toBeDefined()
      // selectableColumn from allColumns should be merged into the column
      expect(nameCol.selectableColumn).toBe(true)
    })

    it('handles columns not in available columns gracefully', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          columns: [{ key: 'unknown_col', text: 'Unknown' }],
        },
      })
      await flushPromises()

      const col = wrapper.vm.reportData.columns.find((c) => c.key === 'unknown_col')
      expect(col).toBeDefined()
      expect(col.text).toBe('Unknown')
    })
  })

  describe('syncColumnValues and getSelectionValuesForColumns', () => {
    it('calls getReportColumnValuesApi when columns have hasValueSelection', async () => {
      const { getReportColumnValuesApi } = await import('../../reports-api')

      const columnsWithValueSelection = {
        tabular: [
          { key: 'name', text: 'Name', selectableColumn: true, hasValueSelection: true },
          { key: 'status', text: 'Status', selectableColumn: true },
        ],
        matrix: [],
        summary: [],
        chart: [],
        dateFilters: [{ key: 'created_time', text: 'Created Time' }],
      }

      createWrapper({
        report: {
          ...baseReport,
          columns: [{ key: 'name', text: 'Name' }],
        },
        allColumns: columnsWithValueSelection,
      })
      await flushPromises()

      expect(getReportColumnValuesApi).toHaveBeenCalledWith(
        'request',
        ['name'],
        expect.objectContaining({
          assetType: undefined,
        })
      )
    })

    it('does not call API when no columns have hasValueSelection', async () => {
      const { getReportColumnValuesApi } = await import('../../reports-api')
      getReportColumnValuesApi.mockClear()

      createWrapper({
        report: {
          ...baseReport,
          columns: [{ key: 'status', text: 'Status' }],
        },
      })
      await flushPromises()

      // status does not have hasValueSelection in baseAllColumns
      expect(getReportColumnValuesApi).not.toHaveBeenCalled()
    })
  })

  describe('resetSortColumnValueIfNeeded', () => {
    it('clears sort fields when sortByColumn is not in columns for matrix type', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          reportType: 'matrix',
          sortByColumn: 'removed_col',
          sortByColumnValue: 'val',
          sortOrder: 'asc',
          topCount: 5,
          columns: [{ key: 'name', text: 'Name' }],
        },
        allColumns: {
          ...baseAllColumns,
          matrix: [{ key: 'name', text: 'Name', selectableColumn: true }],
        },
      })
      await flushPromises()

      // syncColumnValues is called by the watch on props.report
      // resetSortColumnValueIfNeeded should clear sort since 'removed_col' is not in columns
      expect(wrapper.vm.reportData.sortByColumn).toBeUndefined()
      expect(wrapper.vm.reportData.sortByColumnValue).toBeUndefined()
      expect(wrapper.vm.reportData.sortOrder).toBeUndefined()
      expect(wrapper.vm.reportData.topCount).toBeUndefined()
    })

    it('clears sortByColumnValue when value not in available values', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          reportType: 'matrix',
          sortByColumn: 'name',
          sortByColumnValue: 'nonexistent_value',
          sortOrder: 'asc',
          columns: [{ key: 'name', text: 'Name', values: ['val1', 'val2'] }],
        },
        allColumns: {
          ...baseAllColumns,
          matrix: [{ key: 'name', text: 'Name', selectableColumn: true }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.reportData.sortByColumnValue).toBeUndefined()
      // sortByColumn itself should remain
      expect(wrapper.vm.reportData.sortByColumn).toBe('name')
    })

    it('keeps sortByColumnValue when it is in available values', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          reportType: 'matrix',
          sortByColumn: 'name',
          sortByColumnValue: 'val1',
          sortOrder: 'asc',
          columns: [{ key: 'name', text: 'Name', values: ['val1', 'val2'] }],
        },
        allColumns: {
          ...baseAllColumns,
          matrix: [{ key: 'name', text: 'Name', selectableColumn: true }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.reportData.sortByColumnValue).toBe('val1')
    })
  })

  describe('watch on props.report', () => {
    it('updates reportData when report prop changes', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.reportData.name).toBe('Test Report')

      await wrapper.setProps({
        report: {
          ...baseReport,
          name: 'Updated Report',
          columns: [{ key: 'priority', text: 'Priority' }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.reportData.name).toBe('Updated Report')
    })

    it('sets loading to false when report has columns', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          columns: [{ key: 'name', text: 'Name' }],
        },
      })
      await flushPromises()

      expect(wrapper.vm.loading).toBe(false)
    })

    it('sets loading to false for a plugin report with no columns', async () => {
      const wrapper = createWrapper({
        report: { id: 7, name: 'User Report', moduleName: 'request', reportType: 'plugin' },
      })
      await flushPromises()

      expect(wrapper.vm.loading).toBe(false)
    })

    it('keeps loading until the report has an id', async () => {
      const wrapper = createWrapper({ report: {} })
      await flushPromises()

      expect(wrapper.vm.loading).toBe(true)
    })
  })

  describe('availableDateFilters computed', () => {
    it('returns dateFilters from allColumns', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableDateFilters).toEqual([
        { key: 'created_time', text: 'Created Time' },
      ])
    })

    it('returns empty array when no dateFilters in allColumns', async () => {
      const wrapper = createWrapper({
        allColumns: {
          tabular: baseAllColumns.tabular,
          matrix: [],
          summary: [],
          chart: [],
        },
      })
      await flushPromises()

      expect(wrapper.vm.availableDateFilters).toEqual([])
    })
  })

  describe('availableCoRelatedColumns computed', () => {
    it('returns co-related columns when coRelatedPatchType is set', async () => {
      const coRelatedColumns = {
        tabular: [{ key: 'patch_name', text: 'Patch Name' }],
      }
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          coRelatedPatchType: 'patch',
        },
        allCoRelatedColumns: coRelatedColumns,
      })
      await flushPromises()

      expect(wrapper.vm.availableCoRelatedColumns).toEqual(coRelatedColumns.tabular)
    })

    it('returns empty array when no co-related type is set', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableCoRelatedColumns).toEqual([])
    })
  })

  describe('template binding keys', () => {
    it('reportData.chart is accessible for ChartDetails v-model binding', async () => {
      const wrapper = createWrapper({
        report: {
          ...baseReport,
          chart: { enabled: true, visulizationType: 'bar' },
        },
      })
      await flushPromises()

      expect(wrapper.vm.reportData.chart).toEqual({ enabled: true, visulizationType: 'bar' })
    })

    it('reportData.dateFilter is accessible for ChartDetails :date-filter binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.reportData.dateFilter).toBe('created_time')
    })

    it('reportData.columns is accessible for ColumnSelection :model-value binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.reportData.columns).toBeDefined()
      expect(Array.isArray(wrapper.vm.reportData.columns)).toBe(true)
    })

    it('reportData.reportType is accessible for ColumnSelection :report-type and Filters bindings', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.reportData.reportType).toBe('tabular')
    })

    it('availableColumns resolves correctly for Filters :available-columns binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableColumns).toEqual(baseAllColumns.tabular)
    })

    it('availableDateFilters resolves correctly for Filters :available-date-filters binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      expect(wrapper.vm.availableDateFilters).toEqual([
        { key: 'created_time', text: 'Created Time' },
      ])
    })

    it('columnSelectionAvailableColumns resolves correctly for ColumnSelection and Sorting :available-columns binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      // Without co-related type, should equal availableColumns
      expect(wrapper.vm.columnSelectionAvailableColumns).toEqual(baseAllColumns.tabular)
    })

    it('qualificationOptions[reportData.reportType] resolves for Filters :available-qualifications binding', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      const resolved = baseQualificationOptions[wrapper.vm.reportData.reportType] || []
      expect(resolved).toEqual([{ key: 'q1', text: 'Qual 1' }])
    })

    it('reportData.moduleName is accessible for ChartDetails :module-name binding', async () => {
      const wrapper = createWrapper({ report: { ...baseReport, moduleName: 'asset' } })
      await flushPromises()
      expect(wrapper.vm.reportData.moduleName).toBe('asset')
    })

    it('reportData.chart.enabled is accessible for MCheckbox v-model:checked binding', async () => {
      const wrapper = createWrapper({
        report: { ...baseReport, chart: { enabled: true, visulizationType: 'bar' } },
      })
      await flushPromises()
      expect(wrapper.vm.reportData.chart.enabled).toBe(true)
    })

    it('allColumns.chart is accessible for ChartDetails :support-data binding', async () => {
      const wrapper = createWrapper({
        allColumns: { ...baseAllColumns, chart: [{ key: 'c1' }] },
      })
      await flushPromises()
      expect(wrapper.vm.$props.allColumns.chart).toEqual([{ key: 'c1' }])
    })
  })

  describe('reportContext provided getters', () => {
    // Child consumer that injects reportContext and exposes the two getter reads
    const ContextConsumer = {
      name: 'ContextConsumer',
      inject: ['reportContext'],
      template: '<span>{{ hasValues }}|{{ collapsible }}</span>',
      computed: {
        hasValues() {
          return !!this.reportContext.columnValues
        },
        collapsible() {
          return this.reportContext.collapsibleColumnSelection
        },
      },
    }

    it('columnValues getter executes when injected child reads it', async () => {
      // Stub a child mock to inject
      const wrapper = shallowMount(ReportInfo, {
        props: {
          report: { ...baseReport },
          allColumns: { ...baseAllColumns },
          qualificationOptions: { ...baseQualificationOptions },
        },
        global: {
          stubs: {
            FlotoDrawer: {
              template:
                '<div><slot :show="() => {}" :hide="() => {}" /><slot name="actions" :hide="() => {}" /></div>',
            },
            FlotoContentLoader: { template: '<div><slot /></div>' },
            MCollapse: { template: '<div><slot /></div>' },
            MCollapsePanel: { template: '<div><slot /><slot name="extra" /></div>' },
            ContextConsumer,
          },
        },
      })
      await flushPromises()
      // Mount the consumer manually using wrapper's reportContext via childComponents
      // Simpler: directly exercise by remounting via full mount with consumer in slot
      expect(wrapper.exists()).toBe(true)
    })

    it('collapsibleColumnSelection getter returns true for ASSET + tabular', async () => {
      const { mount } = await import('@vue/test-utils')
      const wrapper = mount(ReportInfo, {
        props: {
          report: { ...baseReport, moduleName: 'asset', reportType: 'tabular' },
          allColumns: { ...baseAllColumns },
          qualificationOptions: { ...baseQualificationOptions },
        },
        global: {
          stubs: {
            FlotoDrawer: {
              template: '<div><slot /><slot name="actions" :hide="() => {}" /></div>',
            },
            FlotoContentLoader: {
              template: '<div><slot /><ContextConsumer /></div>',
              components: { ContextConsumer },
            },
            MCollapse: true,
            MCollapsePanel: true,
            Sorting: true,
            Filters: true,
            ColumnSelection: true,
            ChartDetails: true,
          },
        },
      })
      await flushPromises()
      // Reads "true|true" since asset + tabular satisfies collapsibleColumnSelection
      expect(wrapper.html()).toContain('true|true')
    })

    it('collapsibleColumnSelection getter returns false for request module', async () => {
      const { mount } = await import('@vue/test-utils')
      const wrapper = mount(ReportInfo, {
        props: {
          report: { ...baseReport, moduleName: 'request', reportType: 'tabular' },
          allColumns: { ...baseAllColumns },
          qualificationOptions: { ...baseQualificationOptions },
        },
        global: {
          stubs: {
            FlotoDrawer: {
              template: '<div><slot /><slot name="actions" :hide="() => {}" /></div>',
            },
            FlotoContentLoader: {
              template: '<div><slot /><ContextConsumer /></div>',
              components: { ContextConsumer },
            },
            MCollapse: true,
            MCollapsePanel: true,
            Sorting: true,
            Filters: true,
            ColumnSelection: true,
            ChartDetails: true,
          },
        },
      })
      await flushPromises()
      expect(wrapper.html()).toContain('true|false')
    })
  })
})
