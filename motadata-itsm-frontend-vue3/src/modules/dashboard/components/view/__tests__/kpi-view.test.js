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
    getKpiPreviewApi: vi.fn().mockResolvedValue({ value: 42, kpi: { id: 1, name: 'Test KPI' } }),
    updateKpiApi: vi.fn().mockResolvedValue({}),
  })),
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
import { isCxoTechnician } from '@/utils/auth'
import KpiView from '../kpi-view.vue'

const defaultDashlet = { id: 10, name: 'KPI One' }
const defaultFilters = { timeType: 'today' }

describe('KpiView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn() })
    vi.mocked(isCxoTechnician).mockReturnValue(false)
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiPreviewApi: vi.fn().mockResolvedValue({ value: 42, kpi: { id: 1, name: 'Test KPI' } }),
      updateKpiApi: vi.fn().mockResolvedValue({}),
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses props.value directly and skips API when value prop is defined', async () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, value: 99 },
    })
    const { getKpiPreviewApi } = vi.mocked(useDashboardApi)()
    await wrapper.vm.$nextTick()
    expect(getKpiPreviewApi).not.toHaveBeenCalled()
    expect(wrapper.vm.kpiValue).toBe(99)
    // value-prop path must clear the loader, else the KPI skeleton spins forever
    // (regression: governance analytics tab passing :value kept showing the loader)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('getData calls getKpiPreviewApi and sets kpiValue', async () => {
    const getKpiPreviewApi = vi
      .fn()
      .mockResolvedValue({ value: 42, kpi: { id: 1, name: 'Test KPI' } })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiPreviewApi, updateKpiApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await wrapper.vm.getData()
    expect(getKpiPreviewApi).toHaveBeenCalledWith(defaultDashlet.id, defaultFilters)
    expect(wrapper.vm.kpiValue).toBe(42)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('getData sets error on API failure', async () => {
    const err = new Error('api fail')
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiPreviewApi: vi.fn().mockRejectedValue(err),
      updateKpiApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    await wrapper.vm.getData()
    expect(wrapper.vm.error).toBe(err)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('shouldShowViewIcon is false when disabled=true', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: true },
    })
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('shouldShowViewIcon is true when not disabled and no error', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: false },
    })
    expect(wrapper.vm.shouldShowViewIcon).toBe(true)
  })

  it('kpiAppliedColor returns color when kpiValue exceeds threshold', async () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.kpiValue = 100
    wrapper.vm.kpi = { colorConfig: [{ thresholdValue: 50, color: 'red', label: 'High' }] }
    expect(wrapper.vm.kpiAppliedColor.style.color).toBe('red')
    expect(wrapper.vm.kpiAppliedColor.tooltip).toBe('High')
  })

  it('kpiAppliedColor returns empty style when no colorConfig', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.kpi = {}
    expect(wrapper.vm.kpiAppliedColor.style).toEqual({})
  })

  it('handleViewKpiWidget navigates when serverQualifications present', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.kpi = { id: 1, serverQualifications: { groups: [] } }
    await wrapper.vm.handleViewKpiWidget()
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'dashboard.view-kpi-widget' })
    )
  })

  it('handleViewKpiWidget does nothing when serverQualifications is null', async () => {
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.kpi = { serverQualifications: null }
    await wrapper.vm.handleViewKpiWidget()
    expect(push).not.toHaveBeenCalled()
  })

  it('handleViewKpiWidget returns early when isCxoTechnician', async () => {
    vi.mocked(isCxoTechnician).mockReturnValue(true)
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters },
    })
    wrapper.vm.kpi = { serverQualifications: { groups: [] } }
    await wrapper.vm.handleViewKpiWidget()
    expect(push).not.toHaveBeenCalled()
  })

  it('showKpiForm emits edit with a clone of the kpi and the value already shown', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, dashboardCanManage: true },
    })
    wrapper.vm.kpi = { id: 5, name: 'Test KPI', canEdit: true }
    wrapper.vm.$.setupState.kpiValue = 42
    wrapper.vm.$.setupState.showKpiForm()
    const [{ item, preview }] = wrapper.emitted('edit')[0]
    expect(item).toEqual({ id: 5, name: 'Test KPI', type: 'kpi', canEdit: true })
    expect(item).not.toBe(wrapper.vm.kpi)
    expect(preview).toBe(42)
  })

  it('showKpiForm folds the board permission into canEdit', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, dashboardCanManage: false },
    })
    wrapper.vm.kpi = { id: 1, name: 'Old', canEdit: true }
    wrapper.vm.$.setupState.showKpiForm()
    expect(wrapper.emitted('edit')[0][0].item).toEqual({ id: 1, name: 'Old', type: 'kpi', canEdit: false })
  })


  it('kpiCanEdit is true when kpi.canEdit and dashboardCanManage', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, dashboardCanManage: true },
    })
    wrapper.vm.kpi = { canEdit: true }
    expect(wrapper.vm.kpiCanEdit).toBe(true)
  })

  it('kpiCanEdit is false when dashboardCanManage is false', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, dashboardCanManage: false },
    })
    wrapper.vm.kpi = { canEdit: true }
    expect(wrapper.vm.kpiCanEdit).toBe(false)
  })

  it('shouldShowViewIcon is false when error has 403 status', () => {
    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: defaultFilters, disabled: false },
    })
    wrapper.vm.error = { response: { status: 403 } }
    expect(wrapper.vm.shouldShowViewIcon).toBe(false)
  })

  it('filters watch triggers getData', async () => {
    const getKpiPreviewApi = vi.fn().mockResolvedValue({ value: 5, kpi: { id: 1 } })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiPreviewApi, updateKpiApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiView, {
      props: { dashlet: defaultDashlet, filters: { timeType: 'today' } },
    })
    const callsBefore = getKpiPreviewApi.mock.calls.length
    await wrapper.setProps({ filters: { timeType: 'yesterday' } })
    await vi.waitFor(() => expect(getKpiPreviewApi.mock.calls.length).toBeGreaterThan(callsBefore))
  })
})
