import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
    useRoute: vi.fn(() => ({ params: {}, query: {} })),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((m, r, a) => ({ name: r ? `${m}.${r}` : m, ...(a || {}) })),
    getCurrentModule: vi.fn(() => ({ getRoutePrefix: () => 'dashboard' })),
  })),
}))

vi.mock('@/utils/auth', () => ({
  isCxoTechnician: vi.fn(() => false),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['customDashboard'] },
    trialExpiresAt: { value: null },
    isTrial: { value: false },
    isLicenseExpiring: { value: false },
  })),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    user: { value: { isSuperAdmin: false, superAdminRole: false } },
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
    myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
    attachmentPassword: { value: '' },
    defaultSearchId: { value: () => null },
    dashboardPreferenceForUser: { value: [] },
    layoutSettings: { value: () => null },
  })),
  usePreferenceMethods: vi.fn(() => ({
    fetchPreferences: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/state/auth/api', () => ({
  getUserProfileApi: vi.fn().mockResolvedValue({ displaySecurityPopup: false }),
  updateUserProfileApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/organization/announcement-api', () => ({
  getTenentAnnouncementNotificationApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getDashboardApi: vi
      .fn()
      .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], canEdit: true }),
    getManagedDashboardListApi: vi
      .fn()
      .mockResolvedValue([{ id: 1, name: 'Dash', disabled: false }]),
    exportDashboardApi: vi.fn().mockResolvedValue({}),
    updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))

vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/constants', () => ({
  default: { DASHBOARD: 'dashboard' },
}))

vi.mock('@/modules/dashboard/components/view/dashboard-view.vue', () => ({
  default: {
    name: 'DashboardView',
    template:
      '<div><slot name="actions" :data-filter="{}" /><slot name="dashboard-selector" /><slot name="additional-rows" /></div>',
    props: ['dashboard', 'disabled', 'loading', 'title', 'backLink'],
  },
}))

vi.mock('@/components/search/dashboard-search-selector.vue', () => ({
  default: {
    name: 'DashboardSearchSelector',
    template: '<div />',
    props: ['modelValue', 'allowPin', 'persistSearch'],
  },
}))

vi.mock('@/components/scrollable-export.vue', () => ({
  default: {
    name: 'ScrollableExport',
    template: '<div><slot :convert-to-image="() => {}" /></div>',
  },
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div />',
    props: ['buttonText', 'takeEmails', 'options', 'header'],
  },
}))

vi.mock('@/modules/dashboard/views/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />', props: ['dashboard', 'cxoUsers'] },
}))

vi.mock('@/modules/dashboard/views/create-dashboard-drawer.vue', () => ({
  default: {
    name: 'CreateDashboardDrawer',
    template: '<div><slot name="trigger" /></div>',
    props: ['cxoUsers'],
  },
}))

vi.mock('@/components/layout/profile/security-question-answer-drawer.vue', () => ({
  default: { name: 'SecurityQuestionAnswerDrawer', template: '<div><slot name="trigger" /></div>' },
}))

import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import { isCxoTechnician } from '@/utils/auth'
import { useRouter, useRoute } from 'vue-router'
import { useModules } from '@/composables/useModules'
import DashboardView from '../dashboard.vue'

describe('Dashboard view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() })
    vi.mocked(useRoute).mockReturnValue({ params: {}, query: {} })
    vi.mocked(useModules).mockReturnValue({
      getModuleRoute: vi.fn((m, r, a) => ({ name: r ? `${m}.${r}` : m, ...(a || {}) })),
      getCurrentModule: vi.fn(() => ({ getRoutePrefix: () => 'dashboard' })),
    })
    vi.mocked(isCxoTechnician).mockReturnValue(false)
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['customDashboard'] },
      trialExpiresAt: { value: null },
      isTrial: { value: false },
      isLicenseExpiring: { value: false },
    })
    vi.mocked(usePreferenceComputed).mockReturnValue({
      tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
      myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
      attachmentPassword: { value: '' },
      defaultSearchId: { value: () => null },
      dashboardPreferenceForUser: { value: [] },
      layoutSettings: { value: () => null },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi
        .fn()
        .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], canEdit: true }),
      getManagedDashboardListApi: vi
        .fn()
        .mockResolvedValue([{ id: 1, name: 'Dash', disabled: false }]),
      exportDashboardApi: vi.fn().mockResolvedValue({}),
      updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with loading=true', () => {
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.loading).toBe(true)
  })

  it('iscustomDashboardAccess is true when customDashboard in modules and not CXO', () => {
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.iscustomDashboardAccess).toBe(true)
  })

  it('iscustomDashboardAccess is false when customDashboard not in modules', () => {
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
      trialExpiresAt: { value: null },
      isTrial: { value: false },
      isLicenseExpiring: { value: false },
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.iscustomDashboardAccess).toBe(false)
  })

  it('iscustomDashboardAccess is false when isCxoTechnician returns true', () => {
    vi.mocked(isCxoTechnician).mockReturnValue(true)
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.iscustomDashboardAccess).toBe(false)
  })

  it('dashboardCanCreate is true when dashboard.create in allowedModules', () => {
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.dashboardCanCreate).toBe(true)
    expect(wrapper.vm.dashboardCanOpenManagement).toBe(true)
  })

  it('dashboardCanCreate is false when dashboard.create not in allowedModules', () => {
    vi.mocked(usePreferenceComputed).mockReturnValue({
      tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
      myAllowedModules: { value: [] },
      attachmentPassword: { value: '' },
      defaultSearchId: { value: () => null },
      dashboardPreferenceForUser: { value: [] },
      layoutSettings: { value: () => null },
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.dashboardCanCreate).toBe(false)
    expect(wrapper.vm.dashboardCanOpenManagement).toBe(false)
  })

  it('empty state keeps the Manage Dashboard link for a delete-only user', async () => {
    vi.mocked(usePreferenceComputed).mockReturnValue({
      tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
      myAllowedModules: { value: ['dashboard.delete'] },
      attachmentPassword: { value: '' },
      dashboardPreferenceForUser: { value: [] },
      defaultSearchId: { value: () => null },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      ...useDashboardApi(),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([{ id: 1, disabled: true }]),
    })
    const wrapper = shallowMountWithPlugins(DashboardView, {
      global: {
        stubs: {
          ScrollableExport: { template: '<div><slot /></div>' },
          FlotoNoData: { template: '<div><slot name="action" /></div>' },
          FlotoLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('manage_dashboard')
  })

  it('getDashboard sets dashboard from API and preference', async () => {
    const getDashboardApi = vi
      .fn()
      .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], canEdit: true })
    const getDashboardPreferenceApi = vi
      .fn()
      .mockResolvedValue({ timeType: 'week', autorefreshMin: 5 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi,
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.getDashboard(1)
    expect(getDashboardApi).toHaveBeenCalledWith(1)
    expect(getDashboardPreferenceApi).toHaveBeenCalledWith(1)
  })

  it('getDashboard redirects to base dashboard when not editable and still on dashboard module', async () => {
    const push = vi.fn().mockResolvedValue()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() })
    vi.mocked(useModules).mockReturnValue({
      getModuleRoute: vi.fn((m) => ({ name: m })),
      getCurrentModule: vi.fn(() => ({ getRoutePrefix: () => 'dashboard' })),
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: false }),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.getDashboard(1)
    await flushPromises()
    expect(push).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('getDashboard does NOT redirect when the user navigated to another module', async () => {
    const push = vi.fn().mockResolvedValue()
    vi.mocked(useRouter).mockReturnValue({ push, replace: vi.fn() })
    vi.mocked(useModules).mockReturnValue({
      getModuleRoute: vi.fn((m) => ({ name: m })),
      getCurrentModule: vi.fn(() => ({ getRoutePrefix: () => 'asset' })),
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: false }),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.getDashboard(1)
    await flushPromises()
    expect(push).not.toHaveBeenCalled()
  })

  it('handleFiltersChanged calls updateDashboardPreferenceApi', async () => {
    const updateDashboardPreferenceApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi
        .fn()
        .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], canEdit: true }),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi,
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })

    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.dashboard = { id: 1, dashlets: [] }
    wrapper.vm.currentSelectedDashboard = 1
    await wrapper.vm.handleFiltersChanged({ timeType: 'today' })
    expect(updateDashboardPreferenceApi).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ timeType: 'today' })
    )
  })

  it('initDashboard loads dashboard list and selects first', async () => {
    const getManagedDashboardListApi = vi.fn().mockResolvedValue([{ id: 2, disabled: false }])
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 2, dashlets: [], canEdit: true })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi,
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })

    const wrapper = shallowMountWithPlugins(DashboardView)
    await vi.waitFor(() => expect(getManagedDashboardListApi).toHaveBeenCalled())
  })

  it('handleAlertClose sets selfServiceSettingClosed to true', async () => {
    const { updateUserProfileApi } = await import('@/state/auth/api')
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.selfServiceSettingClosed).toBe(false)
    await wrapper.vm.handleAlertClose()
    expect(wrapper.vm.selfServiceSettingClosed).toBe(true)
    expect(updateUserProfileApi).toHaveBeenCalledWith({ displaySecurityPopup: false })
  })

  it('getUserProfile sets displaySecurityPopup from API', async () => {
    const { getUserProfileApi } = await import('@/state/auth/api')
    vi.mocked(getUserProfileApi).mockResolvedValue({ displaySecurityPopup: true })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.getUserProfile()
    await vi.waitFor(() => expect(wrapper.vm.displaySecurityPopup).toBe(true))
  })

  it('getAnnouncementNotifications sets tenantAnnouncements', async () => {
    const { getTenentAnnouncementNotificationApi } =
      await import('@/modules/organization/announcement-api')
    vi.mocked(getTenentAnnouncementNotificationApi).mockResolvedValue([{ id: 1, detail: 'Test' }])
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.getAnnouncementNotifications()
    await vi.waitFor(() => expect(wrapper.vm.tenantAnnouncements).toHaveLength(1))
  })

  it('initDashboard sets loading=false on API error', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn(),
      getManagedDashboardListApi: vi.fn().mockRejectedValue(new Error('fail')),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
  })

  it('initDashboard sets loading=false when dashboardList is empty', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn(),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
  })

  it('checkSuperAdmin is true when user is isSuperAdmin', async () => {
    const { useAuthComputed } = await import('@/state/auth/helpers')
    vi.mocked(useAuthComputed).mockReturnValue({
      user: { value: { isSuperAdmin: true, superAdminRole: false } },
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.checkSuperAdmin).toBe(true)
  })

  it('checkSuperAdmin is true when user has superAdminRole', async () => {
    const { useAuthComputed } = await import('@/state/auth/helpers')
    vi.mocked(useAuthComputed).mockReturnValue({
      user: { value: { isSuperAdmin: false, superAdminRole: true } },
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    expect(wrapper.vm.checkSuperAdmin).toBe(true)
  })

  it('getDashboard applies preference timeType and autorefreshMin to dashboard', async () => {
    const getDashboardApi = vi
      .fn()
      .mockResolvedValue({ id: 1, name: 'Dash', dashlets: [], canEdit: true })
    const getDashboardPreferenceApi = vi
      .fn()
      .mockResolvedValue({ timeType: 'week', autorefreshMin: 10 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi,
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.currentSelectedDashboard = 1
    await wrapper.vm.getDashboard(1)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(wrapper.vm.dashboard.timeType).toBe('week')
    expect(wrapper.vm.dashboard.autorefreshMin).toBe(10)
  })

  it('getDashboard sets error=true when getDashboardApi rejects', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockRejectedValue(new Error('fail')),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.getDashboard(1)
    await vi.waitFor(() => expect(wrapper.vm.error).toBe(true))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('getDashboard sets error=true when getDashboardPreferenceApi rejects', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: true }),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockRejectedValue(new Error('pref fail')),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.getDashboard(1)
    await vi.waitFor(() => expect(wrapper.vm.error).toBe(true))
  })

  it('handleExportDashboard calls exportDashboardApi with correct args', async () => {
    const exportDashboardApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi: vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: true }),
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi,
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.dashboard = { id: 7 }
    await wrapper.vm.handleExportDashboard(
      { enabled: false },
      { startDate: '2024-01-01', endDate: '2024-01-31' }
    )
    expect(exportDashboardApi).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ startDate: '2024-01-01', endDate: '2024-01-31' })
    )
  })

  it('handleDownloadPdf calls attachmentFileGenerationApi', async () => {
    const { attachmentFileGenerationApi } = await import('@/data/attachment')
    const wrapper = shallowMountWithPlugins(DashboardView)
    wrapper.vm.dashboard = { id: 3, name: 'My Dash' }
    await wrapper.vm.handleDownloadPdf(
      { enabled: false },
      { startDate: '2024-01-01', endDate: '2024-01-31' }
    )
    expect(attachmentFileGenerationApi).toHaveBeenCalledWith(
      expect.stringContaining('/analytics/download/dashboard/print/3'),
      'My Dash.pdf'
    )
  })

  // ── defaultDashboarId watcher guard (bug/TFS-41996) ─────────────────
  // Pinning the currently-selected dashboard changes defaultSearchId; the watcher
  // must NOT re-run initDashboard when the new default already equals the current
  // selection, otherwise the dashboard reloads/flickers right after pinning.
  it('does not re-init when the new default equals the current selection', async () => {
    const getManagedDashboardListApi = vi.fn().mockResolvedValue([{ id: 1, disabled: false }])
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: true })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi,
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const defaultSearchIdRef = ref(null)
    vi.mocked(usePreferenceComputed).mockReturnValue({
      tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
      myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
      attachmentPassword: { value: '' },
      defaultSearchId: { value: () => defaultSearchIdRef.value },
      dashboardPreferenceForUser: { value: [] },
      layoutSettings: { value: () => null },
    })

    const wrapper = shallowMountWithPlugins(DashboardView)
    await vi.waitFor(() => expect(wrapper.vm.currentSelectedDashboard).toBe(1))
    expect(getManagedDashboardListApi).toHaveBeenCalledTimes(1)

    // Pin the currently-selected dashboard -> default becomes equal to selection.
    defaultSearchIdRef.value = 1
    await nextTick()
    expect(getManagedDashboardListApi).toHaveBeenCalledTimes(1)
  })

  it('re-inits when the new default differs from the current selection', async () => {
    const getManagedDashboardListApi = vi.fn().mockResolvedValue([
      { id: 1, disabled: false },
      { id: 99, disabled: false },
    ])
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 1, dashlets: [], canEdit: true })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi,
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const defaultSearchIdRef = ref(null)
    vi.mocked(usePreferenceComputed).mockReturnValue({
      tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
      myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
      attachmentPassword: { value: '' },
      defaultSearchId: { value: () => defaultSearchIdRef.value },
      dashboardPreferenceForUser: { value: [] },
      layoutSettings: { value: () => null },
    })

    const wrapper = shallowMountWithPlugins(DashboardView)
    await vi.waitFor(() => expect(wrapper.vm.currentSelectedDashboard).toBe(1))
    expect(getManagedDashboardListApi).toHaveBeenCalledTimes(1)

    defaultSearchIdRef.value = 99
    await nextTick()
    await vi.waitFor(() => expect(getManagedDashboardListApi).toHaveBeenCalledTimes(2))
  })

  it('handleSearchChange calls getDashboard with the search value', async () => {
    const getDashboardApi = vi.fn().mockResolvedValue({ id: 5, dashlets: [], canEdit: true })
    vi.mocked(useDashboardApi).mockReturnValue({
      getDashboardApi,
      getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
      exportDashboardApi: vi.fn(),
      updateDashboardPreferenceApi: vi.fn(),
      getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    })
    const wrapper = shallowMountWithPlugins(DashboardView)
    await wrapper.vm.handleSearchChange(5)
    expect(getDashboardApi).toHaveBeenCalledWith(5)
  })

  describe('export email content does not persist', () => {
    it('does not mirror the submitted subject/description back onto dashboard', async () => {
      const getDashboardApi = vi.fn().mockResolvedValue({
        id: 5,
        dashlets: [],
        canEdit: true,
        emailSubject: 'Stored subject',
        emailDescription: '<p>Stored body</p>',
      })
      vi.mocked(useDashboardApi).mockReturnValue({
        getDashboardApi,
        getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
        exportDashboardApi: vi.fn().mockResolvedValue({}),
        updateDashboardPreferenceApi: vi.fn(),
        getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
      })
      const wrapper = shallowMountWithPlugins(DashboardView)
      wrapper.vm.currentSelectedDashboard = 5
      await wrapper.vm.getDashboard(5)
      await flushPromises()

      await wrapper.vm.handleExportDashboard(
        {
          exportFormat: 'pdf',
          emails: ['a@b.com'],
          enabled: false,
          emailSubject: 'Typed subject',
          emailDescription: '<p>Typed body</p>',
        },
        { startDate: 0, endDate: 0 }
      )
      await flushPromises()

      expect(wrapper.vm.dashboard.emailSubject).toBe('Stored subject')
      expect(wrapper.vm.dashboard.emailDescription).toBe('<p>Stored body</p>')
    })

    it('sends the default subject and body, since the export popover has no fields for them', async () => {
      const exportDashboardApi = vi.fn().mockResolvedValue({})
      vi.mocked(useDashboardApi).mockReturnValue({
        getDashboardApi: vi.fn().mockResolvedValue({ id: 5, name: 'Ops', dashlets: [] }),
        getManagedDashboardListApi: vi.fn().mockResolvedValue([]),
        exportDashboardApi,
        updateDashboardPreferenceApi: vi.fn(),
        getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
      })
      const wrapper = shallowMountWithPlugins(DashboardView)
      await wrapper.vm.getDashboard(5)
      await flushPromises()

      await wrapper.vm.handleExportDashboard({ emails: ['a@b.com'] }, { startDate: 0, endDate: 0 })

      const payload = exportDashboardApi.mock.calls[0][1]
      expect(payload.emailSubject).toBeTruthy()
      expect(payload.emailDescription).toMatch(/^<p>.+<\/p>$/)
    })

    it('does not seed ExportButton :email-defaults from the stored email content', () => {
      const source = readFileSync(resolve(__dirname, '../dashboard.vue'), 'utf-8')

      expect(source).not.toContain('subject: dashboard.emailSubject')
      expect(source).not.toContain('description: dashboard.emailDescription')
    })
  })
})
