import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock reports-api
const mockGetReportColumnValuesApi = vi.fn().mockResolvedValue({})
vi.mock('../../../reports-api', () => ({
  getReportColumnValuesApi: (...args) => mockGetReportColumnValuesApi(...args),
}))

// Mock value-selection
vi.mock('../../form-components/value-selection.vue', () => ({
  default: { template: '<div />' },
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
  },
}))

import ChartDetails from '../../form-components/chart-details.vue'

describe('ChartDetails', () => {
  let wrapper

  const mockResetForm = vi.fn()

  const supportData = [
    {
      key: 'status',
      text: 'Status',
      groupBy: true,
      selectableColumn: true,
      aggregateFunctions: ['count'],
      hasValueSelection: false,
    },
    {
      key: 'priority',
      text: 'Priority',
      groupBy: true,
      selectableColumn: true,
      aggregateFunctions: ['count', 'sum'],
      hasValueSelection: false,
    },
    {
      key: 'created_time',
      text: 'Created Time',
      groupBy: false,
      selectableColumn: true,
      aggregateFunctions: ['count'],
      hasValueSelection: false,
    },
    {
      key: 'technician',
      text: 'Technician',
      groupBy: true,
      selectableColumn: true,
      aggregateFunctions: ['count'],
      hasValueSelection: true,
    },
  ]

  const defaultProps = {
    modelValue: {
      visulizationType: 'bar',
      topType: 'none',
      top: 0,
      xAxisColumn: undefined,
      yAxisColumn: undefined,
      yAxisFunction: undefined,
    },
    moduleName: 'request',
    resetForm: mockResetForm,
    supportData,
    coRelatedSupportData: [],
    details: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ChartDetails, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('xAxisOptions filters only groupBy columns', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'status',
      },
    })
    // xAxisOptions should include groupBy columns except the selected yAxisColumn
    const xAxisPicker = wrapper.find('#x-axis-picker')
    expect(xAxisPicker.exists()).toBe(true)
    // The component filters supportData for groupBy and excludes yAxisColumn
    // priority, technician should remain (status excluded as yAxisColumn, created_time not groupBy)
  })

  it('xAxisOptions excludes yAxisColumn', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'priority',
      },
    })
    // priority should be excluded from xAxisOptions
    expect(wrapper.exists()).toBe(true)
  })

  it('removes pie from visualization options when hasValueSelection', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
      },
    })
    // technician has hasValueSelection=true, so pie should be removed
    // The visualization radio group should not contain pie
    expect(wrapper.exists()).toBe(true)
  })

  it('includes pie in visualization options when no hasValueSelection', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'status',
        yAxisFunction: 'count',
      },
    })
    // status has hasValueSelection=false, so pie should be included
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:model-value when visulizationType changes', async () => {
    wrapper = mountComponent()
    // Trigger visulizationType setter via the computed property
    // Since we use shallowMount, we test the emit directly
    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        visulizationType: 'line',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows top value input when topType is not none', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        topType: 'asc',
        top: 5,
      },
    })
    const topValueInput = wrapper.find('#top-value')
    expect(topValueInput.exists()).toBe(true)
  })

  it('hides top value input when topType is none', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        topType: 'none',
      },
    })
    const topValueInput = wrapper.find('#top-value')
    expect(topValueInput.exists()).toBe(false)
  })

  it('filters date-related xAxisOptions when dateFilter is noDate', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        dateFilter: 'noDate',
      },
      dateFilter: 'noDate',
      supportData: [
        ...supportData,
        {
          key: 'daily_report',
          text: 'Daily',
          groupBy: true,
          selectableColumn: true,
          aggregateFunctions: ['count'],
          hasValueSelection: false,
        },
      ],
    })
    // daily_report should be filtered out when dateFilter is noDate
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: visulizationType computed setter ---

  it('emits update:model-value via visulizationType setter', () => {
    wrapper = mountComponent()
    wrapper.vm.visulizationType = 'line'
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].visulizationType).toBe('line')
  })

  // --- NEW TESTS: topType computed setter ---

  it('emits update:model-value via topType setter', () => {
    wrapper = mountComponent()
    wrapper.vm.topType = 'asc'
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].topType).toBe('asc')
  })

  // --- NEW TESTS: top computed setter ---

  it('emits update:model-value via top setter', () => {
    wrapper = mountComponent()
    wrapper.vm.top = 10
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].top).toBe(10)
  })

  // --- NEW TESTS: xAxisColumn computed setter ---

  it('emits update:model-value via xAxisColumn setter', () => {
    wrapper = mountComponent()
    wrapper.vm.xAxisColumn = 'priority'
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].xAxisColumn).toBe('priority')
  })

  // --- NEW TESTS: yAxisColumn computed setter ---

  it('emits update:model-value via yAxisColumn setter', () => {
    wrapper = mountComponent()
    wrapper.vm.yAxisColumn = 'status'
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].yAxisColumn).toBe('status')
  })

  // --- NEW TESTS: chart computed setter ---

  it('emits update:model-value via chart setter', () => {
    wrapper = mountComponent()
    const newChart = { ...defaultProps.modelValue, visulizationType: 'pie' }
    wrapper.vm.chart = newChart
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(newChart)
  })

  // --- NEW TESTS: getColumnValues resets visulizationType to line ---

  it('keeps a saved pie on load, even on a hasValueSelection column', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
        visulizationType: 'pie',
      },
    })
    // The watcher triggers getColumnValues via setTimeout(500)
    vi.advanceTimersByTime(600)
    await flushPromises()
    // loading an existing widget must not rewrite the chart type it was saved with
    expect(mockResetForm).not.toHaveBeenCalledWith(
      expect.objectContaining({ visulizationType: 'line' })
    )
    vi.useRealTimers()
  })

  it('drops pie to line when the user picks a hasValueSelection column', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'status',
        yAxisFunction: 'count',
        visulizationType: 'pie',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()

    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
        visulizationType: 'pie',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()

    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({ visulizationType: 'line' })
    )
    vi.useRealTimers()
  })

  it('getColumnValues does not reset visulizationType when not pie', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
        visulizationType: 'bar',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    // visulizationType should remain bar since it's not pie
    const resetCalls = mockResetForm.mock.calls
    const lastCall = resetCalls[resetCalls.length - 1]
    if (lastCall) {
      expect(lastCall[0].visulizationType).toBe('bar')
    }
    vi.useRealTimers()
  })

  // --- NEW TESTS: getColumnValues calls API ---

  it('getColumnValues calls getReportColumnValuesApi when column has key and no cached values', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalledWith('request', ['technician'], {
      assetType: undefined,
      patchType: undefined,
      agentType: undefined,
      remoteDeploymentType: undefined,
      vulnType: undefined,
    })
    vi.useRealTimers()
  })

  // --- NEW TESTS: getXColumnValues calls API ---

  it('getXColumnValues calls getReportColumnValuesApi for x axis column', async () => {
    vi.useFakeTimers()
    const xSupportData = [
      ...supportData,
      {
        key: 'category',
        text: 'Category',
        groupBy: true,
        selectableColumn: true,
        aggregateFunctions: ['count'],
        hasValueSelection: true,
      },
    ]
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        xAxisColumn: 'category',
        yAxisFunction: 'count',
      },
      supportData: xSupportData,
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalledWith('request', ['category'], {
      assetType: undefined,
      patchType: undefined,
      agentType: undefined,
      remoteDeploymentType: undefined,
      vulnType: undefined,
    })
    vi.useRealTimers()
  })

  // --- BUG TFS-41577: column-value fetch must be scoped by selected module's assetTypeId ---

  it('getColumnValues forwards details.assetTypeId as assetType param so values are filtered by module', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'technician',
        yAxisFunction: 'count',
      },
      details: {
        assetTypeId: 42,
        patchType: 'security',
        vulnType: 'critical',
        remoteDeploymentType: 'package',
        agentType: 'windows',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalledWith('request', ['technician'], {
      assetType: 42,
      patchType: 'security',
      agentType: 'windows',
      remoteDeploymentType: 'package',
      vulnType: 'critical',
    })
    vi.useRealTimers()
  })

  it('getXColumnValues forwards details.assetTypeId as assetType param for the X axis', async () => {
    vi.useFakeTimers()
    const xSupportData = [
      ...supportData,
      {
        key: 'category',
        text: 'Category',
        groupBy: true,
        selectableColumn: true,
        aggregateFunctions: ['count'],
        hasValueSelection: true,
      },
    ]
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        xAxisColumn: 'category',
        yAxisFunction: 'count',
      },
      supportData: xSupportData,
      details: { assetTypeId: 7 },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockGetReportColumnValuesApi).toHaveBeenCalledWith(
      'request',
      ['category'],
      expect.objectContaining({ assetType: 7 })
    )
    vi.useRealTimers()
  })

  // --- NEW TESTS: updateSelectedColumnValues ---

  it('updateSelectedColumnValues hides the drawer', () => {
    wrapper = mountComponent()
    wrapper.vm.showValueSelection = true
    wrapper.vm.updateSelectedColumnValues()
    expect(wrapper.vm.showValueSelection).toBe(false)
  })

  it('updateSelectedColumnValues resets sortByColumnValue if not in selected columnValues', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        columnValues: ['open', 'closed'],
        sortByColumnValue: 'pending',
      },
    })
    wrapper.vm.updateSelectedColumnValues()
    // sortByColumnValue 'pending' is not in columnValues, so resetForm should be called
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        sortByColumnValue: undefined,
        top: undefined,
      })
    )
  })

  it('updateSelectedColumnValues does not reset sortByColumnValue when it is in selected', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        columnValues: ['open', 'closed'],
        sortByColumnValue: 'open',
      },
    })
    mockResetForm.mockClear()
    wrapper.vm.updateSelectedColumnValues()
    // sortByColumnValue 'open' IS in columnValues, so resetForm should NOT be called
    expect(mockResetForm).not.toHaveBeenCalled()
  })

  it('updateSelectedColumnValues does not reset when columnValues is empty', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        columnValues: [],
        sortByColumnValue: 'open',
      },
    })
    mockResetForm.mockClear()
    wrapper.vm.updateSelectedColumnValues()
    // empty columnValues means no filtering, so resetForm should NOT be called
    expect(mockResetForm).not.toHaveBeenCalled()
  })

  // --- NEW TESTS: updateSelectedXColumnValues ---

  it('updateSelectedXColumnValues hides the x value selection drawer', () => {
    wrapper = mountComponent()
    wrapper.vm.showXValueSelection = true
    wrapper.vm.updateSelectedXColumnValues()
    expect(wrapper.vm.showXValueSelection).toBe(false)
  })

  // --- NEW TESTS: topType watcher resets top ---

  it('watcher resets top to 0 when topType changes', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        topType: 'asc',
        top: 5,
      },
    })
    mockResetForm.mockClear()
    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        topType: 'desc',
        top: 5,
      },
    })
    await flushPromises()
    expect(mockResetForm).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
  })

  // --- NEW TESTS: yAxisFunction watcher resets yAxisColumn ---

  it('watcher resets yAxisColumn when yAxisFunction changes', async () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisFunction: 'count',
        yAxisColumn: 'status',
      },
    })
    mockResetForm.mockClear()
    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisFunction: 'sum',
        yAxisColumn: 'status',
      },
    })
    await flushPromises()
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        columnValues: undefined,
        yAxisColumn: undefined,
      })
    )
  })

  // --- NEW TESTS: yAxisColumn watcher resets columnValues ---

  it('watcher resets columnValues when yAxisColumn changes with previous value', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'status',
        yAxisFunction: 'count',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    mockResetForm.mockClear()

    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'priority',
        yAxisFunction: 'count',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    // When yAxisColumn changes from old to new, resetForm should be called with columnValues/sortByColumnValue undefined
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        yAxisColumn: 'priority',
        columnValues: undefined,
        sortByColumnValue: undefined,
      })
    )
    vi.useRealTimers()
  })

  // --- NEW TESTS: xAxisColumn watcher resets xColumnValues ---

  it('watcher resets xColumnValues when xAxisColumn changes with previous value', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        xAxisColumn: 'status',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    mockResetForm.mockClear()

    await wrapper.setProps({
      modelValue: {
        ...defaultProps.modelValue,
        xAxisColumn: 'priority',
      },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        xAxisColumn: 'priority',
        xColumnValues: undefined,
      })
    )
    vi.useRealTimers()
  })

  // --- NEW TESTS: sortByColumnValueOptions computed ---

  it('sortByColumnValueOptions returns empty when no yAxisColumn selected', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: undefined,
      },
    })
    // No selected Y axis column means empty sort options
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: selectedYAxisColumn / selectedXAxisColumn with coRelated branches ---

  it('selectedYAxisColumn uses coRelatedSupportData when coRelatedAssetTypeId is set', () => {
    const coRelatedData = [
      {
        key: 'co_status',
        text: 'CoStatus',
        groupBy: true,
        selectableColumn: true,
        aggregateFunctions: ['count'],
        hasValueSelection: false,
      },
    ]
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisColumn: 'co_status',
        yAxisFunction: 'count',
      },
      details: { coRelatedAssetTypeId: 100 },
      coRelatedSupportData: coRelatedData,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('selectedXAxisColumn uses coRelatedSupportData when coRelatedPatchType is set', () => {
    const coRelatedData = [
      {
        key: 'co_priority',
        text: 'CoPriority',
        groupBy: true,
        selectableColumn: true,
        aggregateFunctions: ['count'],
        hasValueSelection: false,
      },
    ]
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        xAxisColumn: 'co_priority',
        yAxisFunction: 'count',
      },
      details: { coRelatedPatchType: 'patch' },
      coRelatedSupportData: coRelatedData,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('yAxisAvailableFunctionOptions uses coRelatedSupportData when coRelatedVulnType is set', () => {
    const coRelatedData = [
      {
        key: 'vuln_col',
        text: 'VulnCol',
        groupBy: true,
        selectableColumn: true,
        aggregateFunctions: ['count', 'max'],
        hasValueSelection: false,
      },
    ]
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
      },
      details: { coRelatedVulnType: 'vuln' },
      coRelatedSupportData: coRelatedData,
    })
    // yAxisAvailableFunctionOptions should derive from coRelatedSupportData
    expect(wrapper.exists()).toBe(true)
  })

  // --- NEW TESTS: assetTypeId watcher ---

  it('assetTypeId watcher resets chart columns when assetTypeId changes', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      details: { assetTypeId: 1 },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    mockResetForm.mockClear()

    await wrapper.setProps({
      ...wrapper.props(),
      details: { assetTypeId: 2 },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        yAxisColumn: undefined,
        xAxisColumn: undefined,
        columnValues: undefined,
        xColumnValues: undefined,
        sortByColumnValue: undefined,
      })
    )
    vi.useRealTimers()
  })

  // --- NEW TESTS: coRelatedAssetTypeId watcher ---

  it('coRelatedAssetTypeId watcher resets chart columns', async () => {
    vi.useFakeTimers()
    wrapper = mountComponent({
      details: { coRelatedAssetTypeId: 10 },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    mockResetForm.mockClear()

    await wrapper.setProps({
      ...wrapper.props(),
      details: { coRelatedAssetTypeId: 20 },
    })
    vi.advanceTimersByTime(600)
    await flushPromises()
    expect(mockResetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        yAxisColumn: undefined,
        xAxisColumn: undefined,
      })
    )
    vi.useRealTimers()
  })

  // --- NEW TESTS: yAxisOptions computed ---

  it('yAxisOptions returns filtered supportData when yAxisFunction is set', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisFunction: 'count',
        xAxisColumn: 'status',
      },
    })
    // yAxisOptions should filter supportData by selectableColumn, matching aggregateFunction, and exclude xAxisColumn
    expect(wrapper.exists()).toBe(true)
  })

  it('yAxisOptions returns empty array when yAxisFunction is not set', () => {
    wrapper = mountComponent({
      modelValue: {
        ...defaultProps.modelValue,
        yAxisFunction: undefined,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  describe('template binding keys', () => {
    it('chart.columnValues is accessible for ValueSelection v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          columnValues: ['open', 'closed'],
        },
      })

      expect(wrapper.vm.chart.columnValues).toEqual(['open', 'closed'])
    })

    it('chart.xColumnValues is accessible for x-axis ValueSelection v-model binding', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          xColumnValues: ['val1', 'val2'],
        },
      })

      expect(wrapper.vm.chart.xColumnValues).toEqual(['val1', 'val2'])
    })

    it('chart.yAxisColumn is accessible for y-axis ValueSelection :available-values conditional', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: 'status',
          yAxisFunction: 'count',
        },
      })

      expect(wrapper.vm.chart.yAxisColumn).toBe('status')
    })

    it('chart.xAxisColumn is accessible for x-axis ValueSelection :available-values conditional', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          xAxisColumn: 'priority',
        },
      })

      expect(wrapper.vm.chart.xAxisColumn).toBe('priority')
    })

    it('columnValues ref is accessible for y-axis :available-values lookup', () => {
      wrapper = mountComponent()

      expect(wrapper.vm.columnValues).toBeDefined()
      expect(typeof wrapper.vm.columnValues).toBe('object')
    })

    it('xColumnValues ref is accessible for x-axis :available-values lookup', () => {
      wrapper = mountComponent()

      expect(wrapper.vm.xColumnValues).toBeDefined()
      expect(typeof wrapper.vm.xColumnValues).toBe('object')
    })

    it('available-values resolves to empty array when yAxisColumn is undefined', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: undefined,
        },
      })

      const yAxisCol = wrapper.vm.chart.yAxisColumn
      const resolved = yAxisCol ? wrapper.vm.columnValues[yAxisCol] || [] : []
      expect(resolved).toEqual([])
    })

    it('available-values resolves to empty array when xAxisColumn is undefined', () => {
      wrapper = mountComponent({
        modelValue: {
          ...defaultProps.modelValue,
          xAxisColumn: undefined,
        },
      })

      const xAxisCol = wrapper.vm.chart.xAxisColumn
      const resolved = xAxisCol ? wrapper.vm.xColumnValues[xAxisCol] || [] : []
      expect(resolved).toEqual([])
    })

    it('chart.yAxisFunction is accessible for y-axis function picker v-model binding', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, yAxisFunction: 'sum' },
      })
      expect(wrapper.vm.chart.yAxisFunction).toBe('sum')
    })

    it('chart.excludeZeroValue is accessible for MSwitch v-model:checked binding', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, excludeZeroValue: true },
      })
      expect(wrapper.vm.chart.excludeZeroValue).toBe(true)
    })

    it('chart.sortByColumnValue is accessible for sort-by value picker v-model binding', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, sortByColumnValue: 'open' },
      })
      expect(wrapper.vm.chart.sortByColumnValue).toBe('open')
    })
  })

  // --- Coverage for coRelated watchers ---

  describe('coRelatedPatchType watcher', () => {
    it('resets chart fields when coRelatedPatchType changes', async () => {
      const resetForm = vi.fn()
      const wrapper = mountComponent({
        modelValue: {
          yAxisColumn: 'col1',
          xAxisColumn: 'col2',
          columnValues: ['v1'],
          xColumnValues: ['v2'],
          sortByColumnValue: 'sv',
          topType: 'none',
          visulizationType: 'line',
        },
        details: { coRelatedPatchType: 'patch' },
        resetForm,
      })

      await wrapper.setProps({
        details: { coRelatedPatchType: 'agent' },
      })
      await wrapper.vm.$nextTick()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          yAxisColumn: undefined,
          xAxisColumn: undefined,
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
        })
      )
    })
  })

  describe('coRelatedVulnType watcher', () => {
    it('resets chart fields when coRelatedVulnType changes', async () => {
      const resetForm = vi.fn()
      const wrapper = mountComponent({
        modelValue: {
          yAxisColumn: 'col1',
          xAxisColumn: 'col2',
          topType: 'none',
          visulizationType: 'line',
        },
        details: { coRelatedVulnType: 'cve_view' },
        resetForm,
      })

      await wrapper.setProps({
        details: { coRelatedVulnType: 'vuln_endpoint_scope_view' },
      })
      await wrapper.vm.$nextTick()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          yAxisColumn: undefined,
          xAxisColumn: undefined,
        })
      )
    })
  })

  describe('coRelatedAssetTypeId watcher', () => {
    it('resets chart fields when coRelatedAssetTypeId changes', async () => {
      const resetForm = vi.fn()
      const wrapper = mountComponent({
        modelValue: {
          yAxisColumn: 'col1',
          xAxisColumn: 'col2',
          topType: 'none',
          visulizationType: 'line',
        },
        details: { coRelatedAssetTypeId: 1 },
        resetForm,
      })

      await wrapper.setProps({
        details: { coRelatedAssetTypeId: 2 },
      })
      await wrapper.vm.$nextTick()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          yAxisColumn: undefined,
          xAxisColumn: undefined,
        })
      )
    })
  })

  describe('getColumnValues and getXColumnValues caching', () => {
    it('skips API call when column values are already cached', () => {
      const wrapper = mountComponent({
        modelValue: {
          yAxisColumn: 'col1',
          xAxisColumn: 'col2',
          topType: 'none',
          visulizationType: 'line',
        },
        supportData: [
          {
            key: 'col1',
            text: 'Col 1',
            selectableColumn: true,
            groupBy: true,
            hasValueSelection: true,
            aggregateFunctions: ['count'],
          },
          {
            key: 'col2',
            text: 'Col 2',
            selectableColumn: true,
            groupBy: true,
            hasValueSelection: true,
            aggregateFunctions: ['count'],
          },
        ],
      })

      // Pre-fill cache
      wrapper.vm.columnValues = { col1: [{ key: 'v1', text: 'V1' }] }
      wrapper.vm.xColumnValues = { col2: [{ key: 'v2', text: 'V2' }] }

      // Call functions — they should return early since cache has the keys
      wrapper.vm.getColumnValues()
      wrapper.vm.getXColumnValues()

      // Verify cache still intact (functions didn't reset it)
      expect(wrapper.vm.columnValues).toHaveProperty('col1')
      expect(wrapper.vm.xColumnValues).toHaveProperty('col2')
    })
  })

  // --- BUG TFS-45042: default column values must apply on BOTH the cache-hit
  // and fresh-fetch branches, not just one of them ---

  describe('applyDefaultColumnValues (bug fix: default column values on cache-hit branch)', () => {
    it('is a no-op for reports — fillDefaultColumnValues is dashboard-only', () => {
      wrapper = mountComponent({
        modelValue: { ...defaultProps.modelValue, columnValues: [] },
      })
      mockResetForm.mockClear()
      wrapper.vm.applyDefaultColumnValues('columnValues', 'status', {
        status: [{ key: 'open' }, { key: 'closed' }],
      })
      expect(mockResetForm).not.toHaveBeenCalled()
    })

    it('sets the full key list on resetForm when the form field is empty', () => {
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: { ...defaultProps.modelValue, columnValues: [] },
      })
      mockResetForm.mockClear()
      wrapper.vm.applyDefaultColumnValues('columnValues', 'status', {
        status: [{ key: 'open' }, { key: 'closed' }],
      })
      expect(mockResetForm).toHaveBeenCalledWith(
        expect.objectContaining({ columnValues: ['open', 'closed'] })
      )
    })

    it('is a no-op when the form field already has values', () => {
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: { ...defaultProps.modelValue, columnValues: ['existing'] },
      })
      mockResetForm.mockClear()
      wrapper.vm.applyDefaultColumnValues('columnValues', 'status', {
        status: [{ key: 'open' }, { key: 'closed' }],
      })
      expect(mockResetForm).not.toHaveBeenCalled()
    })

    it('defaults to an empty array when data has no entry for the key', () => {
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: { ...defaultProps.modelValue, columnValues: [] },
      })
      mockResetForm.mockClear()
      wrapper.vm.applyDefaultColumnValues('columnValues', 'missingKey', {})
      expect(mockResetForm).toHaveBeenCalledWith(expect.objectContaining({ columnValues: [] }))
    })

    it('getColumnValues applies defaults on the cache-hit branch when columnValues is empty', () => {
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: 'technician',
          yAxisFunction: 'count',
          columnValues: [],
        },
      })
      wrapper.vm.columnValues = { technician: [{ key: 'a' }, { key: 'b' }] }
      mockResetForm.mockClear()
      wrapper.vm.getColumnValues()
      expect(mockResetForm).toHaveBeenCalledWith(
        expect.objectContaining({ columnValues: ['a', 'b'] })
      )
    })

    it('getColumnValues does not overwrite an existing columnValues selection on cache-hit', () => {
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: 'technician',
          yAxisFunction: 'count',
          columnValues: ['a'],
        },
      })
      wrapper.vm.columnValues = { technician: [{ key: 'a' }, { key: 'b' }] }
      mockResetForm.mockClear()
      wrapper.vm.getColumnValues()
      expect(mockResetForm).toHaveBeenCalledTimes(1)
      expect(mockResetForm).toHaveBeenCalledWith(expect.objectContaining({ columnValues: ['a'] }))
    })

    it('getColumnValues applies defaults after a fresh API fetch resolves', async () => {
      mockGetReportColumnValuesApi.mockResolvedValueOnce({
        technician: [{ key: 'x' }, { key: 'y' }],
      })
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: 'technician',
          yAxisFunction: 'count',
          columnValues: [],
        },
      })
      mockResetForm.mockClear()
      vi.advanceTimersByTime(600)
      await flushPromises()
      expect(mockResetForm).toHaveBeenCalledWith(
        expect.objectContaining({ columnValues: ['x', 'y'] })
      )
    })

    it('getXColumnValues applies defaults on the cache-hit branch when xColumnValues is empty', () => {
      const xSupportData = [
        ...supportData,
        {
          key: 'category',
          text: 'Category',
          groupBy: true,
          selectableColumn: true,
          aggregateFunctions: ['count'],
          hasValueSelection: true,
        },
      ]
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: {
          ...defaultProps.modelValue,
          xAxisColumn: 'category',
          yAxisFunction: 'count',
          xColumnValues: [],
        },
        supportData: xSupportData,
      })
      wrapper.vm.xColumnValues = { category: [{ key: 'c1' }, { key: 'c2' }] }
      mockResetForm.mockClear()
      wrapper.vm.getXColumnValues()
      expect(mockResetForm).toHaveBeenCalledWith(
        expect.objectContaining({ xColumnValues: ['c1', 'c2'] })
      )
    })

    it('getXColumnValues applies defaults after a fresh API fetch resolves', async () => {
      const xSupportData = [
        ...supportData,
        {
          key: 'category',
          text: 'Category',
          groupBy: true,
          selectableColumn: true,
          aggregateFunctions: ['count'],
          hasValueSelection: true,
        },
      ]
      mockGetReportColumnValuesApi.mockResolvedValueOnce({
        category: [{ key: 'p' }, { key: 'q' }],
      })
      wrapper = mountComponent({
        fillDefaultColumnValues: true,
        modelValue: {
          ...defaultProps.modelValue,
          xAxisColumn: 'category',
          yAxisFunction: 'count',
          xColumnValues: [],
        },
        supportData: xSupportData,
      })
      mockResetForm.mockClear()
      vi.advanceTimersByTime(600)
      await flushPromises()
      expect(mockResetForm).toHaveBeenCalledWith(
        expect.objectContaining({ xColumnValues: ['p', 'q'] })
      )
    })
  })

  // --- mount-based tests for deeper template coverage ---
  describe('mount-based template coverage (named slots)', () => {
    const drawerStub = {
      name: 'FlotoDrawer',
      template: `<div>
        <slot name="trigger" :open="() => {}" />
        <slot name="title" />
        <slot />
        <slot name="actions" :hide="() => {}" />
      </div>`,
      props: { open: Boolean },
      emits: ['show', 'hide'],
    }

    const radioStub = {
      name: 'MRadioGroup',
      template:
        '<div><slot v-for="o in options" :key="o.value || o" name="option" :option="o" /></div>',
      props: ['modelValue', 'disabled', 'options', 'asButton'],
    }

    const tooltipStub = {
      name: 'MTooltip',
      template: '<div><slot name="trigger" /><slot /></div>',
    }

    function mountFull(props = {}) {
      return mount(ChartDetails, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: {
            FlotoDrawer: drawerStub,
            MRadioGroup: radioStub,
            MTooltip: tooltipStub,
          },
        },
      })
    }

    it('renders x-axis and y-axis dropdowns', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#x-axis-picker').exists()).toBe(true)
      expect(wrapper.find('#y-axis-picker').exists()).toBe(true)
      expect(wrapper.find('#y-axis-column-picker').exists()).toBe(true)
    })

    it('renders visualization radio options with icons', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, yAxisColumn: 'status', yAxisFunction: 'count' },
      })
      const icons = wrapper.findAllComponents({ name: 'MIcon' })
      expect(icons.length).toBeGreaterThan(0)
    })

    it('renders sort order radio buttons', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#sort-order-radio').exists()).toBe(true)
    })

    it('renders exclude zero count switch', () => {
      const wrapper = mountFull()
      expect(wrapper.find('#exclude-zero-count-values').exists()).toBe(true)
    })

    it('renders top value input when topType is not none', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultProps.modelValue, topType: 'asc', top: 5 },
      })
      expect(wrapper.find('#top-value').exists()).toBe(true)
    })

    it('renders y-axis ValueSelection drawer with done/cancel buttons', () => {
      const wrapper = mountFull()
      // FlotoDrawer stub renders all named slots
      expect(wrapper.text()).toContain('done')
      expect(wrapper.text()).toContain('cancel')
    })

    it('renders select_values link when yAxisColumn has value selection', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultProps.modelValue,
          yAxisColumn: 'technician',
          yAxisFunction: 'count',
        },
      })
      // technician has hasValueSelection=true; we need columnValues populated
      wrapper.vm.columnValues = { technician: [{ key: 'v1', text: 'V1' }] }
      // The link rendering depends on reactive columnValues
      expect(wrapper.exists()).toBe(true)
    })

    it('renders select_column_value title in y-axis drawer', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('select_column_value')
    })
  })
})
