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
    getWidgetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createWidgetApi: vi.fn().mockResolvedValue({ id: 1 }),
    updateWidgetApi: vi.fn().mockResolvedValue({ id: 1 }),
    deleteWidgetApi: vi.fn().mockResolvedValue({}),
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

import WidgetSelector from '../widget-selector.vue'

const dashboardContext = { availableModules: ['request', 'project'] }

describe('WidgetSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with searchTerm empty and currentModule = all', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.searchTerm).toBe('')
    expect(wrapper.vm.currentModule).toBe('all')
    expect(wrapper.vm.privacyFilter).toBeNull()
  })

  it('fetchWidgets calls getWidgetsApi with correct params', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getWidgetsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetsApi, createWidgetApi: vi.fn(), updateWidgetApi: vi.fn(), deleteWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.searchTerm = 'bar'
    wrapper.vm.currentModule = 'request'
    wrapper.vm.privacyFilter = 'predefined'
    await wrapper.vm.fetchWidgets(10, 0)

    expect(getWidgetsApi).toHaveBeenCalledWith(
      { name: 'bar', moduleName: 'request', privacyFilter: 'predefined' },
      10, 0
    )
  })

  it('fetchWidgets passes null when currentModule is all', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getWidgetsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetsApi, createWidgetApi: vi.fn(), updateWidgetApi: vi.fn(), deleteWidgetApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.fetchWidgets(10, 0)
    expect(getWidgetsApi).toHaveBeenCalledWith(
      { name: '', moduleName: null, privacyFilter: null },
      10, 0
    )
  })

  it('selectionChange filters out already-selected items', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      props: { defaultSelected: [1, 2] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectionChange([{ id: 1 }, { id: 4 }])
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ id: 4 }])
  })

  it('createWidget emits item-updated', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const createWidgetApi = vi.fn().mockResolvedValue({ id: 1, name: 'W' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetsApi: vi.fn(), createWidgetApi, updateWidgetApi: vi.fn(), deleteWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.createWidget({ name: 'W' })
    expect(wrapper.emitted('item-updated')[0][0]).toEqual({ id: 1, name: 'W' })
  })

  it('updateWidget emits item-updated', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateWidgetApi = vi.fn().mockResolvedValue({ id: 1, name: 'Updated' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetsApi: vi.fn(), createWidgetApi: vi.fn(), updateWidgetApi, deleteWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.updateWidget({ id: 1 })
    expect(wrapper.emitted('item-updated')[0][0]).toEqual({ id: 1, name: 'Updated' })
  })

  it('defaultWidget falls back to asset when no request or project', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
    })
    const wrapper = shallowMountWithPlugins(WidgetSelector, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.defaultWidget.moduleName).toBe('asset')
  })
})
