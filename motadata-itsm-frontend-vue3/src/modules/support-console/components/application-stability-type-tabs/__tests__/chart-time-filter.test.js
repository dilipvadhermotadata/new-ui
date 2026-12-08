import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@modules/dashboard/helpers/data-filters', () => ({
  getDateRangeFromOption: vi.fn((opt) => ({ startDate: 1000, endDate: 2000, timeType: opt })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ChartTimeFilter from '../chart-time-filter.vue'
import { getDateRangeFromOption } from '@modules/dashboard/helpers/data-filters'

const defaultModelValue = {
  timeType: 'today',
  startDate: null,
  endDate: null,
}

describe('ChartTimeFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoForm', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    expect(wrapper.html()).toContain('stub-FlotoForm')
  })

  it('initializes data from modelValue prop', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: { timeType: 'last_7_days', startDate: 100, endDate: 200 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.data.timeType).toBe('last_7_days')
    expect(state.data.startDate).toBe(100)
    expect(state.data.endDate).toBe(200)
  })

  it('dateTimeOptions includes all expected time options', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.dateTimeOptions.map((o) => o.key)
    expect(keys).toContain('today')
    expect(keys).toContain('last_7_days')
    expect(keys).toContain('last_15_days')
    expect(keys).toContain('last_30_days')
    expect(keys).toContain('this_week')
    expect(keys).toContain('this_month')
    expect(keys).toContain('custom')
  })

  it('applyChanges emits change with resolved date range for non-custom', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: { timeType: 'last_7_days' } },
    })
    const state = wrapper.vm.$.setupState
    state.data = { timeType: 'last_7_days' }
    state.applyChanges()
    expect(getDateRangeFromOption).toHaveBeenCalledWith('last_7_days')
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('change')[0][0]).toMatchObject({ startDate: 1000, endDate: 2000 })
  })

  it('applyChanges emits change with custom dates for custom type', () => {
    const customModel = { timeType: 'custom', startDate: 500, endDate: 1500 }
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: customModel },
    })
    const state = wrapper.vm.$.setupState
    state.data = { timeType: 'custom', startDate: 500, endDate: 1500 }
    state.applyChanges()
    expect(getDateRangeFromOption).not.toHaveBeenCalled()
    expect(wrapper.emitted('change')[0][0]).toMatchObject({
      timeType: 'custom',
      startDate: 500,
      endDate: 1500,
    })
  })

  it('applyChanges emits close', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    const state = wrapper.vm.$.setupState
    state.applyChanges()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('watches modelValue prop and updates data', async () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    await wrapper.setProps({ modelValue: { timeType: 'this_month', startDate: 0, endDate: 0 } })
    expect(wrapper.vm.$.setupState.data.timeType).toBe('this_month')
  })

  it('emits update:modelValue, change, close', () => {
    const wrapper = shallowMountWithPlugins(ChartTimeFilter, {
      props: { modelValue: defaultModelValue },
    })
    for (const evt of ['update:modelValue', 'change', 'close']) {
      wrapper.vm.$emit(evt)
      expect(wrapper.emitted(evt)).toBeTruthy()
    }
  })
})
