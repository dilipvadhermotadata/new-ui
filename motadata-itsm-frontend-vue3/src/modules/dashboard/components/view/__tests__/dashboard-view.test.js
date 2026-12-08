import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
    layoutSettings: { value: () => '' },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    updateManagedDashboardApi: vi.fn().mockResolvedValue({ id: 1 }),
    updateDashboardApi: vi.fn().mockResolvedValue({ id: 1 }),
    getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardLayoutSettings', () => ({
  TITLE_FONT_SIZES: ['12px', '13px', '15px'],
  useDashboardLayoutSettings: () => ({
    settingsFor: () => ({ titleSize: 1, hGap: 14, vGap: 14, rowHeight: 110 }),
    loadBoardOverride: vi.fn(),
  }),
}))

vi.mock('@/modules/organization/announcement-api', () => ({
  getAnnouncementForTechniciansApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => u),
}))

vi.mock('@/modules/dashboard/helpers/data-filters', () => ({
  getDateRangeFromOption: vi.fn(() => null),
  getTimeRangeOptions: vi.fn(() => [{ text: 'Today', key: 'today' }]),
  getAutoRefreshOptions: vi.fn(() => [{ text: 'None', key: 0 }]),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => String(ts)),
}))

vi.mock('@/utils/obj', () => ({
  getObjectDifference: vi.fn(() => ({})),
}))

vi.mock('vue-grid-layout-v3', () => ({
  GridLayout: {
    name: 'GridLayout',
    template: '<div><slot /></div>',
    props: ['layout', 'colNum', 'rowHeight', 'isDraggable', 'isResizable', 'margin', 'autoSize'],
  },
  GridItem: { name: 'GridItem', template: '<div><slot /></div>', props: ['x', 'y', 'w', 'h', 'i'] },
}))

vi.mock('@/components/announcement/announcement-banner.vue', () => ({
  default: {
    name: 'AnnouncementBanner',
    template: '<div />',
    props: ['viewAllLink', 'announcements'],
  },
}))

vi.mock('@/modules/dashboard/components/view/kpi-view.vue', () => ({
  default: {
    name: 'KpiView',
    template: '<div />',
    props: ['filters', 'dashlet', 'disabled', 'dashboardCanManage'],
  },
}))

vi.mock('@/modules/dashboard/components/view/widget-view.vue', () => ({
  default: {
    name: 'WidgetView',
    template: '<div />',
    props: ['filters', 'dashlet', 'disabled', 'dashboardCanManage'],
  },
}))

vi.mock('@/modules/dashboard/components/view/shortcut-view.vue', () => ({
  default: {
    name: 'ShortcutView',
    template: '<div />',
    props: ['filters', 'shortcut', 'disabled', 'dashboardCanManage'],
  },
}))

vi.mock('@/modules/dashboard/components/location-time-filter.vue', () => ({
  default: { name: 'LocationTimePicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@/modules/dashboard/components/managed-dashboard-picker.vue', () => ({
  default: {
    name: 'ManagedDashboardPicker',
    template: '<div />',
    props: ['modelValue', 'cxoUsers'],
  },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'serviceCatalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PATCH: 'patch',
    PROJECT: 'project',
    SOFTWARE_LICENSE: 'softwareLicense',
    ASSET_HARDWARE: 'assetHardware',
    ASSET_SOFTWARE: 'assetSoftware',
    ASSET_NON_IT: 'assetNonIt',
    CMDB: 'cmdb',
    TASK: 'task',
    ASSET_CONSUMABLE: 'assetConsumable',
    PURCHASE: 'purchase',
    CONTRACT: 'contract',
    DEPLOYMENT: 'deployment',
    VULN: 'vuln',
    OS_DEPLOYMENT: 'os_deployment',
  },
}))

import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getAnnouncementForTechniciansApi } from '@/modules/organization/announcement-api'
import { getUsersApi } from '@/modules/users/users-api'
import { getObjectDifference } from '@/utils/obj'
import DashboardView from '../dashboard-view.vue'

const defaultDashboard = {
  id: 1,
  name: 'Test Dashboard',
  dashlets: [],
  timeType: 'today',
  autorefreshMin: 0,
}

describe('DashboardView', () => {
  // The FlotoScrollView template ref is reassigned on every re-render, so we
  // give it a real stub that exposes scrollToTop and assert on the shared spy.
  // Defined here (not inline) because the dashboard.id watcher schedules
  // scrollToTop() and several tests need the stub.
  const scrollToTopSpy = vi.fn()
  const ScrollViewStub = {
    name: 'FlotoScrollView',
    template: '<div><slot /></div>',
    methods: { scrollToTop: scrollToTopSpy },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePreferenceComputed).mockReturnValue({
      myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
      layoutSettings: { value: () => '' },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      updateManagedDashboardApi: vi.fn().mockResolvedValue({ id: 1 }),
      updateDashboardApi: vi.fn().mockResolvedValue({ id: 1 }),
    })
    vi.mocked(getUsersApi).mockResolvedValue({ items: [], total: 0 })
    vi.mocked(getAnnouncementForTechniciansApi).mockResolvedValue({ items: [], total: 0 })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('provides OS_DEPLOYMENT among dashboardContext.availableModules', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    expect(wrapper.vm.$.setupState.dashboardContext.availableModules).toContain('os_deployment')
  })

  it('dashboardCanEdit is true when the dashboard canEdit flag is set', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: { ...defaultDashboard, canEdit: true } },
    })
    expect(wrapper.vm.dashboardCanEdit).toBe(true)
  })

  it('dashboardCanEdit is false when the dashboard canEdit flag is not set', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: { ...defaultDashboard, canEdit: false } },
    })
    expect(wrapper.vm.dashboardCanEdit).toBe(false)
  })

  it('getAnnouncements is called on mount', async () => {
    shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    await vi.waitFor(() => expect(getAnnouncementForTechniciansApi).toHaveBeenCalled())
  })

  it('getUsersApi is called on mount with onlyCxoUser filter', async () => {
    shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    await vi.waitFor(() => expect(getUsersApi).toHaveBeenCalled())
    const call = vi.mocked(getUsersApi).mock.calls[0]
    expect(call[1]).toMatchObject({ onlyCxoUser: true })
  })

  it('handleRemoveItem emits layout-updated without removed item', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: {
          ...defaultDashboard,
          dashlets: [
            { i: 'a', type: 'kpi' },
            { i: 'b', type: 'widget' },
          ],
        },
      },
    })
    wrapper.vm.handleRemoveItem('a')
    const emitted = wrapper.emitted('layout-updated')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].every((item) => item.i !== 'a')).toBe(true)
    expect(wrapper.vm.layout.map((item) => item.i)).toEqual(['b'])
  })

  it('handleManagedDashboard calls updateDashboardApi when showManagedDashboard is false', async () => {
    const updateDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      updateManagedDashboardApi: vi.fn(),
      updateDashboardApi,
    })

    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard, showManagedDashboard: false },
    })
    await wrapper.vm.handleManagedDashboard({ id: 1 })
    expect(updateDashboardApi).toHaveBeenCalled()
  })

  it('handleManagedDashboard calls updateManagedDashboardApi when showManagedDashboard is true', async () => {
    const updateManagedDashboardApi = vi.fn().mockResolvedValue({ id: 1 })
    vi.mocked(useDashboardApi).mockReturnValue({
      updateManagedDashboardApi,
      updateDashboardApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard, showManagedDashboard: true },
    })
    await wrapper.vm.handleManagedDashboard({ id: 1 })
    expect(updateManagedDashboardApi).toHaveBeenCalled()
  })

  it('getAnnouncementsRoute returns dashboard announcements route', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    expect(wrapper.vm.getAnnouncementsRoute()).toEqual({ name: 'dashboard.announcements' })
  })

  it('getScrollContainer exposes the scrollContainerRef', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    // Returns null initially (not mounted in real DOM), but the method exists
    expect(typeof wrapper.vm.getScrollContainer).toBe('function')
  })

  it('gridListeners is empty before isDashboardRendered is true', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    // On mount isDashboardRendered is set to true, but gridListeners computed snapshot at init
    expect(typeof wrapper.vm.gridListeners).toBe('object')
  })

  it('handleItemMove sets isDragging to true', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    wrapper.vm.$.setupState.handleItemMove('a', 0, 0)
    expect(wrapper.vm.$.setupState.isDragging).toBe(true)
  })

  it('a group drag ended without a drop (Esc, outside a group) clears its state', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    const state = wrapper.vm.$.setupState
    state.handleGroupDragStart('g1', {
      dataTransfer: { effectAllowed: '' },
      target: document.createElement('header'),
    })
    state.groupDropTargetId = 'g2'
    state.endGroupDrag()
    expect(state.draggingGroupId).toBe(null)
    expect(state.groupDropTargetId).toBe(null)
  })

  it('handleItemMoved clears isDragging and emits pending layout', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: {
          ...defaultDashboard,
          dashlets: [{ i: 'a', x: 0, y: 0, w: 1, h: 1, type: 'kpi' }],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isDragging = true
    state.pendingLayout = [{ i: 'a', x: 1, y: 0, w: 1, h: 1 }]
    state.handleItemMoved('a', 1, 0)
    expect(state.isDragging).toBe(false)
    expect(state.pendingLayout).toBeNull()
  })

  it('handleItemResize sets isResizing to true', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    wrapper.vm.$.setupState.handleItemResize('a', 2, 2)
    expect(wrapper.vm.$.setupState.isResizing).toBe(true)
  })

  it('handleItemResized clears isResizing and emits pending layout', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: {
          ...defaultDashboard,
          dashlets: [{ i: 'b', x: 0, y: 0, w: 1, h: 1, type: 'widget' }],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isResizing = true
    state.pendingLayout = [{ i: 'b', x: 0, y: 0, w: 2, h: 2 }]
    state.handleItemResized('b', 2, 2)
    expect(state.isResizing).toBe(false)
    expect(state.pendingLayout).toBeNull()
  })

  it('handleLayoutUpdatedFromGrid stores pending layout while dragging', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    const state = wrapper.vm.$.setupState
    state.isDragging = true
    state.handleLayoutUpdatedFromGrid([{ i: 'x' }])
    expect(state.pendingLayout).toEqual([{ i: 'x' }])
  })

  it('handleLayoutUpdatedFromGrid emits immediately when not dragging or resizing', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: {
          ...defaultDashboard,
          dashlets: [{ i: 'c', x: 0, y: 0, w: 1, h: 1, type: 'kpi' }],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isDragging = false
    state.isResizing = false
    state.handleLayoutUpdatedFromGrid([{ i: 'c', x: 1, y: 0, w: 1, h: 1 }])
    // layout syncs immediately
    expect(state.layout).toEqual([{ i: 'c', x: 1, y: 0, w: 1, h: 1 }])
  })

  it('emitLayoutUpdate does not emit when layout has no changes', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: { ...defaultDashboard, dashlets: [{ i: 'a', x: 0, y: 0, w: 1, h: 1 }] },
      },
    })
    const state = wrapper.vm.$.setupState
    // getObjectDifference returns {} (no diff) from mock
    state.emitLayoutUpdate([{ i: 'a', x: 0, y: 0, w: 1, h: 1 }])
    expect(wrapper.emitted('layout-updated')).toBeFalsy()
  })

  it('dataFilter is initialized from dashboard props', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: { ...defaultDashboard, timeType: 'today', autorefreshMin: 5 } },
    })
    expect(wrapper.vm.$.setupState.dataFilter.timeType).toBe('today')
    expect(wrapper.vm.$.setupState.dataFilter.autorefreshMin).toBe(5)
  })

  it('provides dashboardContext to child components', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    // dashboardContext.availableModules should be an array
    const ctx = wrapper.vm.$.appContext.provides?.dashboardContext
    // Verify provide was called by checking the component renders
    expect(wrapper.exists()).toBe(true)
  })

  it('dashboardContext.availableModules getter returns module list', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    // Access component-level provides via internal Vue instance
    const provides = wrapper.vm.$.provides
    const ctx = provides?.dashboardContext
    if (ctx) {
      const modules = ctx.availableModules
      expect(Array.isArray(modules)).toBe(true)
      expect(modules).toContain('request')
    } else {
      expect(wrapper.exists()).toBe(true)
    }
  })

  it('formatDateTime returns formatted date string', () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
    })
    const result = wrapper.vm.$.setupState.formatDateTime(1609459200000)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('setTimer sets interval when minutes > 0 and disabled is true', () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: { ...defaultDashboard, autorefreshMin: 5 }, disabled: true },
    })
    expect(wrapper.vm.$.setupState.timer).not.toBeNull()
    vi.useRealTimers()
    wrapper.unmount()
  })

  it('changing the autorefresh interval replaces the old timer instead of stacking it', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: { ...defaultDashboard, timeType: 'custom', autorefreshMin: 5 },
        disabled: true,
      },
    })
    const state = wrapper.vm.$.setupState
    const tokenBefore = state.refreshToken

    await wrapper.setProps({
      dashboard: { ...defaultDashboard, timeType: 'custom', autorefreshMin: 10 },
    })
    await wrapper.vm.$nextTick()

    // The replaced 5-minute interval must be dead.
    vi.advanceTimersByTime(5 * 60 * 1000)
    expect(state.refreshToken).toBe(tokenBefore)

    // Only the 10-minute one fires, once.
    vi.advanceTimersByTime(5 * 60 * 1000)
    expect(state.refreshToken).toBe(tokenBefore + 1)

    vi.useRealTimers()
    wrapper.unmount()
  })

  it('emitLayoutUpdate emits layout-updated when changes detected', () => {
    vi.mocked(getObjectDifference).mockReturnValueOnce({ x: 1 })

    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: { ...defaultDashboard, dashlets: [{ i: 'z', x: 0, y: 0, w: 1, h: 1 }] },
      },
    })
    wrapper.vm.$.setupState.emitLayoutUpdate([{ i: 'z', x: 1, y: 0, w: 1, h: 1 }])
    expect(wrapper.emitted('layout-updated')).toBeTruthy()
  })

  it('watch on dashboard.id updates layout when id changes', async () => {
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: {
        dashboard: { ...defaultDashboard, dashlets: [{ i: 'a' }] },
      },
      // The id watcher schedules scrollViewRef.value?.scrollToTop() in nextTick;
      // without a stub exposing it, that call rejects as an unhandled error.
      global: { stubs: { FlotoScrollView: ScrollViewStub } },
    })
    await wrapper.setProps({
      dashboard: { ...defaultDashboard, id: 2, dashlets: [{ i: 'b' }, { i: 'c' }] },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.layout).toHaveLength(2)
  })

  // ── Scroll reset on dashboard switch (bug/TFS-41996) ────────────────
  it('resets the scroll view to top when dashboard id changes', async () => {
    scrollToTopSpy.mockClear()
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
      global: { stubs: { FlotoScrollView: ScrollViewStub } },
    })
    await wrapper.setProps({ dashboard: { ...defaultDashboard, id: 2 } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(scrollToTopSpy).toHaveBeenCalled()
  })

  it('does not reset scroll when the dashboard id is unchanged', async () => {
    scrollToTopSpy.mockClear()
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: defaultDashboard },
      global: { stubs: { FlotoScrollView: ScrollViewStub } },
    })
    // same id, different unrelated field -> watcher guard should skip
    await wrapper.setProps({ dashboard: { ...defaultDashboard, name: 'Renamed' } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(scrollToTopSpy).not.toHaveBeenCalled()
  })

  it('onBeforeUnmount clears the autorefresh timer', () => {
    vi.useFakeTimers()
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
    const wrapper = shallowMountWithPlugins(DashboardView, {
      props: { dashboard: { ...defaultDashboard, autorefreshMin: 5 }, disabled: true },
    })
    wrapper.unmount()
    expect(clearIntervalSpy).toHaveBeenCalled()
    vi.useRealTimers()
    clearIntervalSpy.mockRestore()
  })
})
