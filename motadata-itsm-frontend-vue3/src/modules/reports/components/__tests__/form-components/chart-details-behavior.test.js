import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({ te: vi.fn(() => true), api: vi.fn(() => Promise.resolve({})) }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k, te: h.te }),
}))
vi.mock('../../../reports-api', () => ({
  getReportColumnValuesApi: (...a) => h.api(...a),
}))
vi.mock('../../form-components/value-selection.vue', () => ({
  default: {
    name: 'ValueSelection',
    props: ['modelValue', 'availableValues', 'disabled'],
    template: '<div class="value-selection" />',
  },
}))
vi.mock('@/components/switch-row.vue', () => ({
  default: {
    name: 'SwitchRow',
    props: ['checked', 'disabled'],
    emits: ['change'],
    template: '<div class="switch-row" />',
  },
}))

import ChartDetails from '../../form-components/chart-details.vue'

const col = (key, extra = {}) => ({
  key,
  text: key,
  groupBy: true,
  selectableColumn: true,
  aggregateFunctions: ['count'],
  hasValueSelection: false,
  ...extra,
})
const supportData = [
  col('status'),
  col('priority', { aggregateFunctions: ['count', 'sum'] }),
  col('created', { groupBy: false }),
  col('daily_report'),
  col('technician', { hasValueSelection: true }),
]
const coRelatedSupportData = [col('co_a', { aggregateFunctions: ['avg'] }), col('co_b')]

const drawer = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  template:
    '<div v-if="open" class="drawer"><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
}

let wrappers = []
const resetForm = vi.fn()

const mountChart = (props = {}, opts = {}) => {
  const w = shallowMount(ChartDetails, {
    props: {
      modelValue: { visulizationType: 'bar', topType: 'none', top: 0 },
      moduleName: 'request',
      resetForm,
      supportData,
      coRelatedSupportData,
      details: {},
      ...props,
    },
    global: {
      stubs: {
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
        FlotoDropdownPicker: {
          name: 'FlotoDropdownPicker',
          props: ['options', 'modelValue'],
          template: '<i />',
        },
        MRadioGroup: { name: 'MRadioGroup', props: ['options', 'modelValue'], template: '<i />' },
        MButton: { template: '<button><slot /></button>' },
        FlotoDrawer: drawer,
      },
    },
    ...opts,
  })
  wrappers.push(w)
  return w
}
const pickers = (w) => w.findAllComponents({ name: 'FlotoDropdownPicker' })
const xPicker = (w) => pickers(w)[0]
const fnPicker = (w) => pickers(w)[1]
const yPicker = (w) => pickers(w)[2]
const keys = (p) => p.props('options').map((o) => o.key)
const fire = async (w, ms = 500) => {
  vi.advanceTimersByTime(ms)
  await flushPromises()
}

beforeEach(() => {
  vi.useFakeTimers()
  resetForm.mockReset()
  h.api.mockReset()
  h.api.mockResolvedValue({})
  h.te.mockReturnValue(true)
})

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
})

describe('ChartDetails option sources', () => {
  it('x axis offers only groupBy columns and never the chosen y column', () => {
    const w = mountChart({ modelValue: { yAxisColumn: 'status' } })
    expect(keys(xPicker(w))).toEqual(['priority', 'daily_report', 'technician'])
  })

  it.each([
    ['chart.dateFilter', { modelValue: { dateFilter: 'noDate' } }],
    ['dateFilter prop', { dateFilter: 'noDate', modelValue: {} }],
  ])('noDate (%s) hides the period columns from the x axis', (_n, props) => {
    const w = mountChart(props)
    expect(keys(xPicker(w))).not.toContain('daily_report')
  })

  it('y function options are the unique aggregates of selectable columns', () => {
    const w = mountChart()
    expect(keys(fnPicker(w))).toEqual(['count', 'sum'])
    expect(fnPicker(w).props('options')[0].text).toBe('reportModule.count')
  })

  it('y column options need a function and exclude the x column', () => {
    expect(yPicker(mountChart()).props('options')).toEqual([])
    const w = mountChart({ modelValue: { yAxisFunction: 'sum', xAxisColumn: 'status' } })
    expect(keys(yPicker(w))).toEqual(['priority'])
  })

  it.each([
    ['coRelatedAssetTypeId', 1],
    ['coRelatedPatchType', 'os'],
    ['coRelatedVulnType', 'cve'],
  ])('%s switches all pickers to the co-related column set', (flag, value) => {
    const w = mountChart({
      details: { [flag]: value },
      modelValue: { yAxisFunction: 'avg', xAxisColumn: 'co_b', yAxisColumn: 'co_a' },
    })
    expect(keys(fnPicker(w))).toEqual(['avg', 'count'])
    expect(keys(yPicker(w))).toEqual(['co_a'])
  })

  it('falls back to empty lists when support data is null', () => {
    const w = mountChart({ supportData: null, coRelatedSupportData: null, details: {} })
    expect(keys(xPicker(w))).toEqual([])
    expect(keys(fnPicker(w))).toEqual([])
  })

  it.each([
    ['plain column', 'status', ['line', 'bar', 'column', 'pie']],
    ['value-selected column', 'technician', ['line', 'bar', 'column']],
  ])('visualization options for a %s', (_n, yAxisColumn, expected) => {
    const w = mountChart({ modelValue: { yAxisColumn } })
    const radio = w.findAllComponents({ name: 'MRadioGroup' })[0]
    expect(radio.props('options').map((o) => o.value)).toEqual(expected)
  })
})

describe('ChartDetails layout', () => {
  it('hides the visualization picker when the parent owns it', () => {
    expect(mountChart().find('#visualization-radio, [id="visualization-radio"]').exists()).toBe(
      true
    )
    const w = mountChart({ hideVisualization: true })
    expect(w.findAllComponents({ name: 'MRadioGroup' })).toHaveLength(1)
  })

  it.each([
    [false, true, 0],
    [true, true, 2],
    [true, false, 1],
  ])('grouped=%s, axes translation=%s shows %s section headings', (grouped, hasAxes, count) => {
    h.te.mockReturnValue(hasAxes)
    const w = mountChart({ grouped })
    expect(w.findAll('h6')).toHaveLength(count)
  })

  it.each([
    ['none', false],
    ['asc', true],
    ['desc', true],
  ])('top value input for topType=%s: %s', (topType, shown) => {
    const w = mountChart({ modelValue: { topType } })
    expect(
      w.findAllComponents({ name: 'FlotoFormItem' }).some((f) => f.attributes('id') === 'top-value')
    ).toBe(shown)
  })

  it('renders the display-extra slot only when provided', () => {
    expect(mountChart().find('.extra').exists()).toBe(false)
    const w = mountChart({}, { slots: { 'display-extra': '<i class="extra" />' } })
    expect(w.find('.extra').exists()).toBe(true)
  })
})

describe('ChartDetails emitted values', () => {
  it.each([
    ['xAxisColumn', 0, 'status'],
    ['yAxisColumn', 2, 'priority'],
  ])('picking %s emits the merged model', async (key, idx, value) => {
    const model = { visulizationType: 'bar', topType: 'none' }
    const w = mountChart({ modelValue: model })
    await pickers(w)[idx].vm.$emit('update:modelValue', value)
    expect(w.emitted('update:model-value')[0][0]).toEqual({ ...model, [key]: value })
  })

  it('changing the visualization emits it', async () => {
    const w = mountChart()
    await w.findAllComponents({ name: 'MRadioGroup' })[0].vm.$emit('update:modelValue', 'column')
    expect(w.emitted('update:model-value')[0][0].visulizationType).toBe('column')
  })

  it('changing the sort order emits topType', async () => {
    const w = mountChart()
    await w.findAllComponents({ name: 'MRadioGroup' })[1].vm.$emit('update:modelValue', 'desc')
    expect(w.emitted('update:model-value')[0][0].topType).toBe('desc')
  })

  it('toggling exclude-zero emits excludeZeroValue', async () => {
    const w = mountChart({ modelValue: { topType: 'none', excludeZeroValue: false } })
    await w.findComponent({ name: 'SwitchRow' }).vm.$emit('change', true)
    expect(w.emitted('update:model-value')[0][0]).toMatchObject({ excludeZeroValue: true })
  })
})

describe('ChartDetails watchers', () => {
  it('resets top to 0 when the sort order changes', async () => {
    const w = mountChart({ modelValue: { topType: 'none', top: 5 } })
    await w.setProps({ modelValue: { topType: 'asc', top: 5 } })
    expect(resetForm).toHaveBeenCalledWith({ topType: 'asc', top: 0 })
  })

  it('clears dependent selections when the y function changes', async () => {
    const w = mountChart({
      modelValue: { yAxisFunction: 'count', yAxisColumn: 'status', columnValues: [1] },
    })
    await w.setProps({
      modelValue: { yAxisFunction: 'sum', yAxisColumn: 'status', columnValues: [1] },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        yAxisFunction: 'sum',
        columnValues: undefined,
        yAxisColumn: undefined,
      })
    )
  })

  it('loading a saved widget fetches y values without resetting its selections', async () => {
    mountChart({ modelValue: { yAxisColumn: 'technician', visulizationType: 'pie' } })
    await fire(wrappers[0])
    expect(h.api).toHaveBeenCalledWith('request', ['technician'], expect.any(Object))
    // pie is only coerced on an actual user pick
    expect(resetForm.mock.calls.every(([v]) => v.visulizationType === 'pie')).toBe(true)
  })

  it('picking a value-selected column drops a pie chart to a line and fetches its values', async () => {
    const w = mountChart({
      modelValue: { yAxisColumn: 'status', visulizationType: 'pie', columnValues: [1] },
    })
    await w.setProps({
      modelValue: { yAxisColumn: 'technician', visulizationType: 'pie', columnValues: [1] },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        yAxisColumn: 'technician',
        columnValues: undefined,
        sortByColumnValue: undefined,
      })
    )
    await fire(w)
    expect(resetForm).toHaveBeenLastCalledWith(
      expect.objectContaining({ visulizationType: 'line' })
    )
    expect(h.api).toHaveBeenLastCalledWith('request', ['technician'], expect.any(Object))
  })

  it('sends the module and co-related filters to the values API', async () => {
    const details = {
      assetTypeId: 3,
      patchType: 'p',
      agentType: 'a',
      remoteDeploymentType: 'r',
      vulnType: 'v',
    }
    mountChart({ details, modelValue: { yAxisColumn: 'technician' } })
    await fire(wrappers[0])
    expect(h.api).toHaveBeenCalledWith('request', ['technician'], {
      assetType: 3,
      patchType: 'p',
      agentType: 'a',
      remoteDeploymentType: 'r',
      vulnType: 'v',
    })
  })

  it('does not call the API when no column is selected', async () => {
    const w = mountChart()
    await fire(w)
    expect(h.api).not.toHaveBeenCalled()
  })

  it('reuses fetched values instead of calling the API again', async () => {
    h.api.mockResolvedValue({ technician: [{ key: 1, text: 'A' }] })
    const w = mountChart({ modelValue: { yAxisColumn: 'technician' } })
    await fire(w)
    await w.setProps({ details: { assetTypeId: 1 } })
    await w.setProps({ details: { assetTypeId: 2 } })
    await fire(w)
    expect(h.api).toHaveBeenCalledTimes(1)
  })

  it('clears every selection when the asset type changes after the first load', async () => {
    const w = mountChart({ details: { assetTypeId: 1 }, modelValue: { yAxisColumn: 'status' } })
    await w.setProps({ details: { assetTypeId: 2 } })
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

  it('does not wipe selections when the asset type is first assigned', async () => {
    const w = mountChart({ details: {}, modelValue: { yAxisColumn: 'status' } })
    resetForm.mockClear()
    await w.setProps({ details: { assetTypeId: 2 } })
    expect(resetForm).not.toHaveBeenCalledWith(expect.objectContaining({ yAxisColumn: undefined }))
  })

  it.each([
    ['coRelatedAssetTypeId', 1, 2],
    ['coRelatedPatchType', 'a', 'b'],
    ['coRelatedVulnType', 'x', 'y'],
  ])('changing %s resets selections and refetches both value lists', async (flag, from, to) => {
    const w = mountChart({
      details: { [flag]: from },
      modelValue: { xAxisColumn: 'co_b', yAxisColumn: 'co_a' },
    })
    await fire(w)
    resetForm.mockClear()
    await w.setProps({ details: { [flag]: to } })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ yAxisColumn: undefined, xAxisColumn: undefined })
    )
  })

  it('x column change clears its values and fetches for value-selected columns', async () => {
    const data = [col('region', { hasValueSelection: true })]
    h.api.mockResolvedValue({ region: [{ key: 'n' }] })
    const w = mountChart({ supportData: data, modelValue: { xAxisColumn: 'old' } })
    await w.setProps({ modelValue: { xAxisColumn: 'region', xColumnValues: ['n'] } })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ xAxisColumn: 'region', xColumnValues: undefined })
    )
    await fire(w)
    expect(h.api).toHaveBeenCalledWith('request', ['region'], expect.any(Object))
  })
})

describe('ChartDetails dashboard default column values', () => {
  const data = [col('technician', { hasValueSelection: true })]
  const values = { technician: [{ key: 1 }, { key: 2 }] }

  it.each([
    ['y', { yAxisColumn: 'technician' }, 'columnValues'],
    ['x', { xAxisColumn: 'technician' }, 'xColumnValues'],
  ])('fills %s values with every key when enabled', async (_a, model, field) => {
    h.api.mockResolvedValue(values)
    const w = mountChart({ supportData: data, fillDefaultColumnValues: true, modelValue: model })
    await fire(w)
    expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ [field]: [1, 2] }))
    w.unmount()
  })

  it('leaves values untouched when the flag is off', async () => {
    h.api.mockResolvedValue(values)
    const w = mountChart({ supportData: data, modelValue: { yAxisColumn: 'technician' } })
    await fire(w)
    expect(resetForm.mock.calls.some(([v]) => v.columnValues)).toBe(false)
  })

  it('keeps an existing selection', async () => {
    h.api.mockResolvedValue(values)
    const w = mountChart({
      supportData: data,
      fillDefaultColumnValues: true,
      modelValue: { yAxisColumn: 'technician', columnValues: [2] },
    })
    await fire(w)
    expect(resetForm.mock.calls.some(([v]) => v.columnValues && v.columnValues.length === 2)).toBe(
      false
    )
  })
})

describe('ChartDetails value selection drawers', () => {
  const data = [col('technician', { hasValueSelection: true })]
  const loaded = async (props = {}) => {
    h.api.mockResolvedValue({
      technician: [
        { key: 1, text: 'A' },
        { key: 2, text: 'B' },
      ],
    })
    const w = mountChart({
      supportData: data,
      modelValue: {
        yAxisColumn: 'technician',
        xAxisColumn: 'technician',
        topType: 'asc',
        ...props.model,
      },
      ...props.rest,
    })
    await fire(w)
    return w
  }

  it.each([
    [false, 'select_values'],
    [true, 'view_values'],
  ])('disabled=%s labels the link %s and opens the y drawer', async (disabled, label) => {
    const w = await loaded({ rest: { disabled } })
    const link = w.findAll('a.float-right')[1]
    expect(link.text()).toBe(label)
    await link.trigger('click')
    const vs = w.findComponent({ name: 'ValueSelection' })
    expect(vs.props('availableValues')).toEqual([
      { key: 1, text: 'A' },
      { key: 2, text: 'B' },
    ])
    expect(vs.props('disabled')).toBe(disabled)
    expect(w.find('#done-btn').exists()).toBe(!disabled)
  })

  it('hides the link until values exist', () => {
    const w = mountChart({ supportData: data, modelValue: { yAxisColumn: 'technician' } })
    expect(w.find('a.float-right').exists()).toBe(false)
  })

  it('opens the x drawer with the x values', async () => {
    const w = await loaded()
    await w.findAll('a.float-right')[0].trigger('click')
    expect(w.findComponent({ name: 'ValueSelection' }).props('availableValues')).toHaveLength(2)
  })

  it('Done on the x drawer closes it', async () => {
    const w = await loaded()
    await w.findAll('a.float-right')[0].trigger('click')
    await w.find('#done-btn').trigger('click')
    expect(w.findComponent({ name: 'ValueSelection' }).exists()).toBe(false)
  })

  it('Done on the y drawer drops a sort value that is no longer selected', async () => {
    const w = await loaded({ model: { columnValues: [1], sortByColumnValue: 2, top: 4 } })
    resetForm.mockClear()
    await w.findAll('a.float-right')[1].trigger('click')
    await w.find('#done-btn').trigger('click')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ sortByColumnValue: undefined, top: undefined })
    )
  })

  it('Done keeps a sort value that is still selected', async () => {
    const w = await loaded({ model: { columnValues: [1, 2], sortByColumnValue: 2 } })
    resetForm.mockClear()
    await w.findAll('a.float-right')[1].trigger('click')
    await w.find('#done-btn').trigger('click')
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('Cancel closes the drawer without resetting', async () => {
    const w = await loaded()
    resetForm.mockClear()
    await w.findAll('a.float-right')[1].trigger('click')
    await w.find('#close-cancel-btn').trigger('click')
    expect(w.findComponent({ name: 'ValueSelection' }).exists()).toBe(false)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it.each([
    ['no selection yet', undefined, [1, 2]],
    ['a narrowed selection', [2], [2]],
  ])('sort-by value picker lists %s', async (_n, columnValues, expected) => {
    const w = await loaded({ model: { columnValues } })
    const picker = pickers(w).find((p) =>
      p.props('options').some((o) => o.key === 1 || o.key === 2)
    )
    expect(keys(picker)).toEqual(expected)
  })

  it('omits the sort-by value picker when sorting is off', async () => {
    const w = await loaded({ model: { topType: 'none' } })
    expect(pickers(w)).toHaveLength(3)
  })
})
