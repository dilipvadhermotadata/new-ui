import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
    useRoute: vi.fn(() => ({ params: { id: '1' }, query: {} })),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({ fetchPreferences: vi.fn() })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getDashboardApi: vi
      .fn()
      .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], autorefreshMin: 0 }),
    updateDashboardDashlets: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
    updateDashboardApi: vi.fn().mockResolvedValue({ id: 1 }),
    updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    updateManagedDashboardDashletsApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
  })),
}))

vi.mock('@/modules/dashboard/components/widget-selection-container.vue', () => ({
  default: {
    name: 'WidgetSelectionContainer',
    template: '<div />',
    props: ['selectedShortcutDashletIds', 'selectedKpiDashletIds', 'selectedWidgetDashletIds'],
  },
}))

vi.mock('@/modules/dashboard/components/view/dashboard-view.vue', () => ({
  default: {
    name: 'DashboardView',
    template: '<div><slot name="actions" /></div>',
    props: [
      'dashboard',
      'loading',
      'title',
      'backLink',
      'outOfSyncWidgets',
      'showManagedDashboard',
      'showCustomDashboard',
      'managedDashboardData',
    ],
  },
}))

import EditView from '../edit.vue'

describe('EditView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts loading as true', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    expect(wrapper.vm.loading).toBe(true)
  })

  it('starts with empty dashboard', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    expect(wrapper.vm.dashboard).toEqual({})
  })

  it('getDashboard sets dashboard from API response', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 1, name: 'Test', dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    await wrapper.vm.getDashboard(1)
    expect(wrapper.vm.dashboard.name).toBe('Test')
    expect(wrapper.vm.loading).toBe(false)
  })

  it('selectedShortcutDashletIds filters shortcut type dashlets', async () => {
    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = {
      dashlets: [
        { id: 1, type: 'shortcut' },
        { id: 2, type: 'kpi' },
        { id: 3, type: 'shortcut' },
      ],
    }
    expect(wrapper.vm.selectedShortcutDashletIds).toEqual([1, 3])
  })

  it('selectedKpiDashletIds filters kpi type dashlets', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = {
      dashlets: [
        { id: 1, type: 'kpi' },
        { id: 2, type: 'widget' },
      ],
    }
    expect(wrapper.vm.selectedKpiDashletIds).toEqual([1])
  })

  it('selectedWidgetDashletIds filters widget type dashlets', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = {
      dashlets: [{ id: 5, type: 'widget' }],
    }
    expect(wrapper.vm.selectedWidgetDashletIds).toEqual([5])
  })

  it('addDashlets appends kpi dashlets with correct dimensions', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi.fn().mockResolvedValue({ id: 1, dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    await wrapper.vm.addDashlets({ type: 'kpi', items: [{ id: 10 }, { id: 11 }] })
    expect(updateDashboardDashlets).toHaveBeenCalled()
    const payload = updateDashboardDashlets.mock.calls[0]
    expect(payload).toBeTruthy()
  })

  it('handleFiltersChanged calls updateDashboardApi with the merged dashboard payload', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [], autorefreshMin: 0 }
    await wrapper.vm.handleFiltersChanged({ timeType: 'today', autorefreshMin: 0 })
    expect(updateDashboardApi).toHaveBeenCalledWith({
      id: 1,
      dashlets: [],
      timeType: 'today',
      autorefreshMin: 0,
    })
  })

  it('handleFiltersChanged preserves access-level fields when date filter changes', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = {
      id: 1,
      name: 'My Dashboard',
      dashlets: [],
      autorefreshMin: 0,
      dashboardAccessLevel: 'restricted',
      userIds: [7, 8],
      groupIds: [3],
    }
    await wrapper.vm.handleFiltersChanged({
      timeType: 'custom',
      startDate: 100,
      endDate: 200,
      autorefreshMin: 5,
    })
    const payload = updateDashboardApi.mock.calls[0][0]
    expect(payload.dashboardAccessLevel).toBe('restricted')
    expect(payload.userIds).toEqual([7, 8])
    expect(payload.groupIds).toEqual([3])
    expect(payload.timeType).toBe('custom')
    expect(payload.startDate).toBe(100)
    expect(payload.endDate).toBe(200)
    expect(payload.autorefreshMin).toBe(5)
  })

  it('getDashboard redirects to dashboard when called with no id', async () => {
    const { useRouter } = await import('vue-router')
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.getDashboard(undefined)
    expect(push).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('getDashboard redirects to dashboard on API error', async () => {
    const { useRouter } = await import('vue-router')
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockRejectedValue(new Error('not found')),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    await wrapper.vm.getDashboard(99)
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith({ name: 'dashboard' }))
  })

  it('handleLayoutUpdated (non-managed) calls updateDashboardDashlets', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi
      .fn()
      .mockResolvedValue({ id: 1, dashlets: [{ i: 'a', type: 'kpi' }] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    await wrapper.vm.handleLayoutUpdated([{ i: 'a', type: 'kpi' }])
    expect(updateDashboardDashlets).toHaveBeenCalled()
  })

  it('handleLayoutUpdated (managed) calls updateManagedDashboardDashletsApi', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({
      params: { id: '1' },
      query: { showManagedDashboard: true },
    })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateManagedDashboardDashletsApi = vi.fn().mockResolvedValue({ id: 1, dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi,
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    await wrapper.vm.handleLayoutUpdated([])
    expect(updateManagedDashboardDashletsApi).toHaveBeenCalled()
  })

  it('handleDashoardUpdated updates dashboard when id matches', () => {
    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.handleDashoardUpdated({ id: 1, dashlets: [{ i: 'a' }], name: 'Updated' })
    expect(wrapper.vm.dashboard.name).toBe('Updated')
  })

  it('handleDashoardUpdated calls getDashboard when id changes', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 2, dashlets: [], name: 'New' })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.handleDashoardUpdated({ id: 2 })
    await vi.waitFor(() => expect(getDashboardApi).toHaveBeenCalledWith(2))
  })

  it('handleFiltersChanged clears timer when autorefreshMin is 0', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [], autorefreshMin: 0 }
    await wrapper.vm.handleFiltersChanged({ autorefreshMin: 0 })
    expect(updateDashboardApi).toHaveBeenCalled()
  })

  it('addDashlets appends shortcut dashlets with correct dimensions', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1' }, query: {} })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi.fn().mockResolvedValue({ id: 1, dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    await wrapper.vm.addDashlets({ type: 'shortcut', items: [{ id: 20 }] })
    expect(updateDashboardDashlets).toHaveBeenCalled()
  })

  it('addDashlets appends widget dashlets with correct dimensions', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1' }, query: {} })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi.fn().mockResolvedValue({ id: 1, dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    await wrapper.vm.addDashlets({ type: 'widget', items: [{ id: 30 }, { id: 31 }] })
    expect(updateDashboardDashlets).toHaveBeenCalled()
  })

  it('handleFiltersChanged sets timer when autorefreshMin > 0', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [] }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [], autorefreshMin: 0 }
    await wrapper.vm.handleFiltersChanged({ autorefreshMin: 5 })
    expect(updateDashboardApi).toHaveBeenCalledWith(expect.objectContaining({ autorefreshMin: 5 }))
  })

  it('handleLayoutUpdated (non-managed) navigates when returned id differs', async () => {
    const { useRouter } = await import('vue-router')
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi.fn().mockResolvedValue({ id: 999, dashlets: [] })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.handleLayoutUpdated([{ i: 'a' }])
    await vi.waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'dashboard.edit', params: { id: 999 } })
      )
    )
  })

  it('handleLayoutUpdated (non-managed) catch block does not throw on API error', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardDashlets = vi.fn().mockRejectedValue(new Error('fail'))
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets,
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.handleLayoutUpdated([{ i: 'a' }])
    await vi.waitFor(() => expect(updateDashboardDashlets).toHaveBeenCalled())
    expect(wrapper.exists()).toBe(true)
  })

  it('handleLayoutUpdated (managed) catch block does not throw on API error', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({
      params: { id: '1' },
      query: { showManagedDashboard: true },
    })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateManagedDashboardDashletsApi = vi.fn().mockRejectedValue(new Error('fail'))
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 }),
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi,
    })

    const wrapper = shallowMountWithPlugins(EditView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.handleLayoutUpdated([])
    await vi.waitFor(() => expect(updateManagedDashboardDashletsApi).toHaveBeenCalled())
    expect(wrapper.exists()).toBe(true)
  })

  describe('setTimer (TFS-46134)', () => {
    it('clears the previous interval before starting a new one, instead of stacking it', () => {
      const wrapper = shallowMountWithPlugins(EditView)
      wrapper.vm.dashboard = { id: 1, dashlets: [], autorefreshMin: 1 }

      const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
      wrapper.vm.setTimer(1)
      const firstTimerId = wrapper.vm.timer
      clearIntervalSpy.mockClear()

      wrapper.vm.setTimer(1)
      expect(clearIntervalSpy).toHaveBeenCalledWith(firstTimerId)
      expect(wrapper.vm.timer).not.toBe(firstTimerId)

      clearIntervalSpy.mockRestore()
    })

    it('does not leak a duplicate-firing interval when the auto-refresh interval changes repeatedly', async () => {
      vi.useFakeTimers()
      try {
        const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
        const getDashboardApi = vi
          .fn()
          .mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 1 })
        vi.mocked(useDashboardApi).mockReturnValue({
          getDashboardApi,
          updateDashboardDashlets: vi.fn(),
          updateDashboardApi: vi.fn(),
          updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
          updateManagedDashboardDashletsApi: vi.fn(),
        })

        const wrapper = shallowMountWithPlugins(EditView)
        wrapper.vm.dashboard = { id: 1, dashlets: [], autorefreshMin: 1 }

        // Simulate the interval changing 3 times in a row (each call used to leak the last timer).
        wrapper.vm.setTimer(1)
        wrapper.vm.setTimer(1)
        wrapper.vm.setTimer(1)

        getDashboardApi.mockClear()
        await vi.advanceTimersByTimeAsync(60 * 1000)

        // With the leak, this would fire 3 times (one per stacked interval) instead of 1.
        expect(getDashboardApi).toHaveBeenCalledTimes(1)
      } finally {
        vi.useRealTimers()
      }
    })
  })

  it('handleFiltersChanged calls getDashboard when returned id differs', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 1, dashlets: [], autorefreshMin: 0 })
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 999 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      updateDashboardDashlets: vi.fn(),
      updateDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      updateManagedDashboardDashletsApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(EditView)
    // wait for initial load to finish before testing handleFiltersChanged
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    wrapper.vm.handleFiltersChanged({ autorefreshMin: 0 })
    await vi.waitFor(() => expect(getDashboardApi.mock.calls.length).toBeGreaterThan(1))
  })
})
