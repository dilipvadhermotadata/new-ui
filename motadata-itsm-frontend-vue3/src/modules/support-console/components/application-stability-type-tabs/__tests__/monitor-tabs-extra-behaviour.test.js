import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api, range } = vi.hoisted(() => ({
  api: { monitor: null, cache: null, clear: null },
  range: { fn: null },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/filters/bytes', () => ({ default: (v, u) => `${v}${u}` }))
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: (...a) => api.monitor(...a),
  getCacheInfoApi: (...a) => api.cache(...a),
  clearCacheInfoApi: (...a) => api.clear(...a),
}))
vi.mock('@modules/dashboard/helpers/data-filters', () => ({
  getDateRangeFromOption: (...a) => range.fn(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import { fetchingCrudStub } from '@tests/helpers/fetching-crud'
import ServiceopsTab from '../serviceops-tab.vue'
import CacheInfoTab from '../cache-info-tab.vue'
import ChartTimeFilter from '../chart-time-filter.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})
const track = (w) => {
  wrappers.push(w)
  return w
}
const cell = (w, row, col) => w.find(`[data-row="${row}"] [data-col="${col}"]`)

const drawer = (name) =>
  defineComponent({
    name,
    props: ['resource'],
    emits: ['hide', 'view-chart'],
    setup: (p) => () =>
      h('div', { class: 'drawer' }, p.resource ? p.resource.name || 'open' : 'closed'),
  })

describe('ServiceopsTab', () => {
  const row = {
    id: 'r1',
    diskIO: 12,
    hostname: 'host-a',
    freeMemory: 1,
    totalMemory: 2,
    freeDiskSize: 3,
    totalDiskSize: 4,
    userCpuPercentage: 11,
    idealCpuPercentage: 70,
    systemCpuPercentage: 9,
  }
  const mountIt = async (rows = [row]) => {
    api.monitor = vi.fn().mockResolvedValue({ items: rows, total: rows.length })
    const crud = fetchingCrudStub()
    const w = track(
      mountWithPlugins(ServiceopsTab, {
        props: { type: 'serviceops' },
        global: {
          stubs: {
            FlotoCrudContainer: crud.stub,
            MTooltip: slotStub('MTooltip'),
            ServiceopsServicesDrawer: drawer('ServiceopsServicesDrawer'),
          },
        },
      })
    )
    await flushPromises()
    return { w, crud }
  }

  it('shows hostname and sizes formatted in MB', async () => {
    const { w } = await mountIt()
    expect(cell(w, 0, 'hostname').text()).toBe('host-a')
    expect(cell(w, 0, 'freeMemory').text()).toBe('1mb')
    expect(cell(w, 0, 'totalDiskSize').text()).toBe('4mb')
    expect(cell(w, 0, 'diskIO').text()).toBe('12mb')
  })

  it('falls back to a placeholder for a missing hostname', async () => {
    const { w } = await mountIt([{ id: 'x' }])
    expect(cell(w, 0, 'hostname').text()).toBe('---')
    expect(cell(w, 0, 'id').exists()).toBe(false)
  })

  it.each([
    ['diskIO', true],
    ['freeMemory', true],
    ['totalMemory', true],
    ['freeDiskSize', true],
    ['totalDiskSize', true],
    ['userCpuPercentage', undefined],
    ['idealCpuPercentage', undefined],
    ['systemCpuPercentage', undefined],
  ])('clicking the %s value requests its chart', async (field, isMemory) => {
    const { w } = await mountIt()
    await cell(w, 0, field).find('a').trigger('click')
    const expected = { systemMonitoringType: 'serviceops', field }
    if (isMemory) expected.isMemory = true
    expect(w.emitted('view-chart')[0][0]).toEqual(expected)
  })

  it.each(['userCpuPercentage', 'idealCpuPercentage', 'systemCpuPercentage'])(
    'shows %s with a percent sign, or a plain 0% when empty',
    async (field) => {
      const { w } = await mountIt([row, { id: 'r2' }])
      expect(cell(w, 0, field).text()).toBe(`${row[field]}%`)
      expect(cell(w, 1, field).text()).toBe('0%')
      expect(cell(w, 1, field).find('a').exists()).toBe(false)
    }
  )

  it('opens the services drawer for the row and re-emits its chart requests', async () => {
    const { w } = await mountIt([{ ...row, name: 'row-name' }])
    await cell(w, 0, 'action').find('.stub-MButton').trigger('click')
    expect(w.find('.drawer').text()).toBe('row-name')
    w.findComponent({ name: 'ServiceopsServicesDrawer' }).vm.$emit('view-chart', { field: 'cpu' })
    expect(w.emitted('view-chart')[0][0]).toEqual({ field: 'cpu' })
    w.findComponent({ name: 'ServiceopsServicesDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })

  it('fetches latest-only by default, full history after toggling, and refreshes', async () => {
    vi.useFakeTimers()
    const { w, crud } = await mountIt()
    expect(api.monitor).toHaveBeenCalledWith('serviceops', 1, 0)
    await w.find('[data-slot="trigger"] .stub-MButton').trigger('click')
    expect(crud.refresh).toHaveBeenCalledTimes(1)
    api.monitor.mockClear()
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(api.monitor).toHaveBeenCalledWith('serviceops', 10, 0)
  })
})

describe('CacheInfoTab', () => {
  const rows = [
    { name: 'users', memoryCostInKb: 128, count: 4, localMapStatsJson: '{"hits":1}' },
    { name: '' },
  ]
  const mountIt = async () => {
    api.cache = vi.fn().mockResolvedValue({ items: rows })
    api.clear = vi.fn().mockResolvedValue({})
    const crud = fetchingCrudStub()
    const w = track(
      mountWithPlugins(CacheInfoTab, {
        props: { type: 'cache_info' },
        global: {
          stubs: {
            FlotoCrudContainer: crud.stub,
            MTooltip: slotStub('MTooltip'),
            ViewStatsDrawer: drawer('ViewStatsDrawer'),
          },
        },
      })
    )
    await flushPromises()
    return { w, crud }
  }

  it('shows name and memory cost with placeholder and 0 KB fallbacks', async () => {
    const { w } = await mountIt()
    expect(cell(w, 0, 'name').text()).toBe('users')
    expect(cell(w, 0, 'memoryCostInKb').text()).toBe('128 KB')
    expect(cell(w, 1, 'name').text()).toBe('---')
    expect(cell(w, 1, 'memoryCostInKb').text()).toBe('0 KB')
  })

  it('clears the named cache then refreshes the list', async () => {
    const { w, crud } = await mountIt()
    const clearBtn = cell(w, 0, 'action')
      .findAll('.stub-MButton')
      .find((b) => b.text() === 'clear_cache')
    await clearBtn.trigger('click')
    expect(api.clear).toHaveBeenCalledWith('users')
    await flushPromises()
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it('opens the stats drawer for the row and closes it on hide', async () => {
    const { w } = await mountIt()
    const viewBtn = cell(w, 0, 'action')
      .findAll('.stub-MButton')
      .find((b) => b.text() === 'view_stats')
    await viewBtn.trigger('click')
    expect(w.find('.drawer').text()).toBe('users')
    w.findComponent({ name: 'ViewStatsDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.find('.drawer').text()).toBe('closed')
  })

  it('the refresh button reloads the list', async () => {
    const { w, crud } = await mountIt()
    await w.find('[data-slot="trigger"] .stub-MButton').trigger('click')
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it('refresh tolerates an unmounted list', async () => {
    const { w } = await mountIt()
    w.vm.$.setupState.listRef = null
    expect(() => w.vm.$.setupState.refresh()).not.toThrow()
  })
})

describe('ChartTimeFilter', () => {
  const mountIt = (modelValue) => {
    range.fn = vi.fn(() => ({ startDate: 10, endDate: 20 }))
    return track(
      mountWithPlugins(ChartTimeFilter, {
        props: { modelValue },
        global: { stubs: { FlotoForm: slotStub('FlotoForm') } },
      })
    )
  }
  const form = (w) => w.findComponent({ name: 'FlotoForm' })

  it('hides the date pickers unless the range is custom', () => {
    const w = mountIt({ timeType: 'today' })
    expect(w.findAll('.stub-FlotoDatePicker')).toHaveLength(0)
  })

  it('shows the start and end pickers for a custom range and writes picks back', async () => {
    const model = { timeType: 'custom', startDate: 1, endDate: 9 }
    const w = mountIt(model)
    const pickers = w.findAllComponents({ name: 'FlotoDatePicker' })
    expect(pickers).toHaveLength(2)
    pickers[0].vm.$emit('update:modelValue', 3)
    pickers[1].vm.$emit('update:modelValue', 8)
    await w.vm.$nextTick()
    form(w).vm.$emit('submit')
    expect(w.emitted('change')[0][0]).toEqual({ timeType: 'custom', startDate: 3, endDate: 8 })
    expect(range.fn).not.toHaveBeenCalled()
  })

  it('switching to custom reveals the pickers', async () => {
    const w = mountIt({ timeType: 'today' })
    w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'custom')
    await w.vm.$nextTick()
    expect(w.findAll('.stub-FlotoDatePicker')).toHaveLength(2)
  })

  it('applies a preset by resolving its date range, then closes', () => {
    const w = mountIt({ timeType: 'last_7_days', startDate: 1, endDate: 2 })
    form(w).vm.$emit('submit')
    expect(range.fn).toHaveBeenCalledWith('last_7_days')
    expect(w.emitted('change')[0][0]).toEqual({
      timeType: 'last_7_days',
      startDate: 10,
      endDate: 20,
    })
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('keeps the old dates when a preset has no resolvable range', () => {
    const w = mountIt({ timeType: 'today', startDate: 1, endDate: 2 })
    range.fn.mockReturnValue(undefined)
    form(w).vm.$emit('submit')
    expect(w.emitted('change')[0][0]).toEqual({ timeType: 'today', startDate: 1, endDate: 2 })
  })

  it('the apply button submits the form', async () => {
    const w = mountIt({ timeType: 'today' })
    const submit = vi.fn()
    w.vm.$.setupState.formRef = { submit }
    await w.find('#apply-btn, .stub-MButton').trigger('click')
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('resyncs when the parent model changes', async () => {
    const w = mountIt({ timeType: 'today' })
    await w.setProps({ modelValue: { timeType: 'custom', startDate: 5, endDate: 6 } })
    expect(w.findAll('.stub-FlotoDatePicker')).toHaveLength(2)
  })

  it('falls back to document.body outside a modal', () => {
    const w = mountIt({ timeType: 'today' })
    expect(w.vm.$.setupState.getPopupContainer()).toBe(document.body)
  })
})
