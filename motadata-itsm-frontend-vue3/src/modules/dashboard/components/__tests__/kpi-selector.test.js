import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'project'] },
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getKpisApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createKpiApi: vi.fn().mockResolvedValue({ id: 1, name: 'kpi' }),
    updateKpiApi: vi.fn().mockResolvedValue({ id: 1, name: 'updated' }),
    deleteKpiApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/components/widget-form.vue', () => ({
  default: { name: 'WidgetForm', template: '<div />', props: ['widgetType', 'value', 'resetForm', 'disabled'] },
}))

vi.mock('@/modules/dashboard/components/privacy-filter.vue', () => ({
  default: { name: 'PrivacyFilter', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROJECT: 'project', ASSET: 'asset' },
}))

import KpiSelector from '../kpi-selector.vue'

const dashboardContext = { availableModules: ['request', 'project'] }

describe('KpiSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with empty searchTerm', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('starts with currentModule = all', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.currentModule).toBe('all')
  })

  it('fetchKpis calls getKpisApi with correct params', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getKpisApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpisApi,
      createKpiApi: vi.fn(),
      updateKpiApi: vi.fn(),
      deleteKpiApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.searchTerm = 'test'
    wrapper.vm.currentModule = 'request'
    wrapper.vm.privacyFilter = 'predefined'
    await wrapper.vm.fetchKpis(10, 0)

    expect(getKpisApi).toHaveBeenCalledWith(
      { name: 'test', privacyFilter: 'predefined', moduleName: 'request' },
      10, 0
    )
  })

  it('fetchKpis maps "all" module to 0', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getKpisApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpisApi, createKpiApi: vi.fn(), updateKpiApi: vi.fn(), deleteKpiApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.fetchKpis(10, 0)
    expect(getKpisApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 0, privacyFilter: 0 }),
      10, 0
    )
  })

  it('selectionChange filters out already-selected items', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      props: { defaultSelected: [1, 2] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectionChange([{ id: 1 }, { id: 3 }])
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ id: 3 }])
  })

  it('selectionChange emits all items when none pre-selected', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectionChange([{ id: 5 }, { id: 6 }])
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ id: 5 }, { id: 6 }])
  })

  it('updateKpi emits item-updated with response', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateKpiApi = vi.fn().mockResolvedValue({ id: 1, name: 'updated' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpisApi: vi.fn(), createKpiApi: vi.fn(), updateKpiApi, deleteKpiApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.updateKpi({ id: 1, name: 'updated' })
    expect(wrapper.emitted('item-updated')[0][0]).toEqual({ id: 1, name: 'updated' })
  })

  it('defaultKpi uses request module when available', () => {
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.defaultKpi.moduleName).toBe('request')
  })

  it('defaultKpi uses project when request not available', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['project'] },
    })
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.defaultKpi.moduleName).toBe('project')
  })

  it('defaultKpi falls back to asset when neither request nor project', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
    })
    const wrapper = shallowMountWithPlugins(KpiSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.defaultKpi.moduleName).toBe('asset')
  })
})
