import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn() })),
    useRoute: vi.fn(() => ({ params: {} })),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

// Dashboard widgets are virtualized: getData() only fires once the widget
// scrolls into view (hasBeenVisible). The real IntersectionObserver never
// fires in jsdom, so emulate it firing right after mount — the observer
// itself is unit-tested separately in composables/__tests__/useLazyVisibility.
vi.mock('@/composables/useLazyVisibility', async () => {
  const { ref } = await vi.importActual('vue')
  return {
    useLazyVisibility: () => {
      const hasBeenVisible = ref(false)
      Promise.resolve().then(() => {
        hasBeenVisible.value = true
      })
      return { isVisible: hasBeenVisible, hasBeenVisible }
    },
  }
})

vi.mock('@/utils/auth', () => ({
  isCxoTechnician: vi.fn(() => false),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getWidgetPreviewApi: vi.fn().mockResolvedValue({
      widget: { id: 1, name: 'W', visulizationType: 'line', canEdit: true },
      data: { noData: false, series: [] },
    }),
    updateWidgetApi: vi.fn().mockResolvedValue({ id: 1, name: 'W Updated' }),
    downloadWidgetApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/components/chart/helper', () => ({
  WidgetTypeConstants: { PIE: 'pie', VERTICAL_BAR: 'verticalBar', LINE: 'line' },
}))

vi.mock('@/components/chart/chart-series-builder', () => ({
  default: vi.fn(() => null),
}))

vi.mock('@/modules/dashboard/components/widget-form.vue', () => ({
  default: {
    name: 'WidgetForm',
    template: '<div />',
    props: ['widgetType', 'value', 'resetForm', 'disabled'],
  },
}))

import { useRouter } from 'vue-router'
import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import WidgetView from '../widget-view.vue'

const defaultDashlet = { id: 5, name: 'Widget One' }
const defaultFilters = { timeType: 'today' }

describe('WidgetView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn() })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetPreviewApi: vi.fn().mockResolvedValue({
        widget: { id: 5, name: 'W', visulizationType: 'line', canEdit: true },
        data: { noData: false, series: [] },
      }),
      updateWidgetApi: vi.fn().mockResolvedValue({ id: 5, name: 'W Updated' }),
      downloadWidgetApi: vi.fn().mockResolvedValue({}),
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('getData calls getWidgetPreviewApi on mount', async () => {
    const getWidgetPreviewApi = vi.fn().mockResolvedValue({
      widget: { id: 5, name: 'W', visulizationType: 'line' },
      data: { noData: true },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetPreviewApi,
      updateWidgetApi: vi.fn(),
      downloadWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(getWidgetPreviewApi).toHaveBeenCalledWith(defaultDashlet.id, defaultFilters)
  })

  it('getData uses fetchPreviewFn when provided', async () => {
    const fetchPreviewFn = vi.fn().mockResolvedValue({
      widget: { id: 5, name: 'W', visulizationType: 'line' },
      data: { noData: true },
    })
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, fetchPreviewFn },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(fetchPreviewFn).toHaveBeenCalledWith(defaultDashlet.id, defaultFilters)
  })

  it('sets noData=true when API response has noData flag', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetPreviewApi: vi.fn().mockResolvedValue({
        widget: { id: 5, name: 'W', visulizationType: 'line' },
        data: { noData: true },
      }),
      updateWidgetApi: vi.fn(),
      downloadWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.noData).toBe(true)
  })

  it('sets error on API failure', async () => {
    const err = new Error('network')
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetPreviewApi: vi.fn().mockRejectedValue(err),
      updateWidgetApi: vi.fn(),
      downloadWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(wrapper.vm.error).toBe(err)
  })

  it('shouldShowViewIcon is false when disabled=true', () => {
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('viewWidgetData navigates when disabled and serverQualifications present', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    wrapper.vm.widget = { id: 5, serverQualifications: { groups: [] } }
    await wrapper.vm.viewWidgetData()
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'dashboard.view-kpi-widget' })
    )
  })

  it('viewWidgetData does nothing when not disabled', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: false },
    })
    wrapper.vm.widget = { id: 5, serverQualifications: { groups: [] } }
    await wrapper.vm.viewWidgetData()
    expect(push).not.toHaveBeenCalled()
  })

  it('shouldShowViewIcon is false when error has 403 status', () => {
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: false },
    })
    wrapper.vm.error = { response: { status: 403, data: {} } }
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('showWidgetForm emits edit with a clone of the widget and its drawn chart', async () => {
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    wrapper.vm.showWidgetForm()
    const [{ item, preview }] = wrapper.emitted('edit')[0]
    expect(item).toBeTruthy()
    expect(item).not.toBe(wrapper.vm.widget)
    expect(preview).toBe(wrapper.vm.chartData)
  })


  it('chartPointClicked stores qualification and navigates', () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.chartPointClicked({ data: { groups: [] }, label: 'Open' })
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'dashboard.view-kpi-widget',
        query: { label: 'Open' },
      })
    )
  })

  it('isOutOfSync watch triggers getData when true', async () => {
    const getWidgetPreviewApi = vi.fn().mockResolvedValue({
      widget: { id: 5, visulizationType: 'line' },
      data: { noData: true },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getWidgetPreviewApi,
      updateWidgetApi: vi.fn(),
      downloadWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, isOutOfSync: false },
    })
    const callsBefore = getWidgetPreviewApi.mock.calls.length
    await wrapper.setProps({ isOutOfSync: true })
    await vi.waitFor(() =>
      expect(getWidgetPreviewApi.mock.calls.length).toBeGreaterThan(callsBefore)
    )
  })

  it('widgetCanEdit is true when widget.canEdit and dashboardCanManage', async () => {
    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, dashboardCanManage: true },
    })
    wrapper.vm.widget = { canEdit: true }
    expect(wrapper.vm.widgetCanEdit).toBe(true)
  })

  it('viewWidgetData does nothing when serverQualifications is null', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    wrapper.vm.widget = { id: 5, serverQualifications: null }
    await wrapper.vm.viewWidgetData()
    expect(push).not.toHaveBeenCalled()
  })

  it('viewWidgetData does nothing when drillDownSupported is false', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    wrapper.vm.widget = {
      id: 5,
      serverQualifications: { groups: [] },
      drillDownSupported: false,
    }
    await wrapper.vm.viewWidgetData()
    expect(push).not.toHaveBeenCalled()
  })

  it('viewWidgetData navigates when drillDownSupported is not false', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(WidgetView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    wrapper.vm.widget = {
      id: 5,
      serverQualifications: { groups: [] },
      drillDownSupported: true,
    }
    await wrapper.vm.viewWidgetData()
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'dashboard.view-kpi-widget' })
    )
  })
})
