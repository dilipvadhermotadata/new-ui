import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn() })),
    useRoute: vi.fn(() => ({ params: {}, query: {} })),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k, named) => (named?.name ? `${k}|${named.name}` : k),
    tc: (k) => k,
  })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((m, r, a) => ({ name: `${m}.${r}`, ...a })),
  })),
}))

vi.mock('@constants', () => ({
  default: { DASHBOARD: 'dashboard' },
}))

vi.mock('@/utils/auth', () => ({
  isCxoTechnician: vi.fn(() => false),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['customDashboard'] },
  })),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    user: { value: { isSuperAdmin: true, superAdminRole: false } },
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
    dashboardPreferenceForUser: { value: [] },
    favouriteItems: { value: () => [] },
    defaultSearchId: { value: () => undefined },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updatePreference: vi.fn().mockResolvedValue({}),
    fetchPreferences: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getManagedDashboardApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    updateManagedDashboardApi: vi.fn().mockResolvedValue({}),
    toggleEnableApi: vi.fn().mockResolvedValue({}),
    copyManagedDashboardApi: vi.fn().mockResolvedValue({ id: 99 }),
    bulkUpdateManagedDashboardApi: vi.fn().mockResolvedValue({}),
    dashboardRemoveSearchApi: vi.fn().mockResolvedValue({}),
    getDashboardHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    getDashboardSchedulesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    createDashboardScheduleApi: vi.fn().mockResolvedValue({}),
    updateDashboardScheduleApi: vi.fn().mockResolvedValue({}),
    deleteDashboardScheduleApi: vi.fn().mockResolvedValue({}),
    getDashboardCategoriesApi: vi.fn().mockResolvedValue([]),
    updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/modules/user-groups/user-groups-api', () => ({
  getTechnicianGroupsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => u),
}))

vi.mock('@/data/user-group', () => ({
  transformTechnicianGroupPickerOptions: vi.fn((g) => g),
}))

vi.mock('@/modules/dashboard/views/create-dashboard-drawer.vue', () => ({
  default: {
    name: 'CreateDashboardDrawer',
    template: '<div />',
    props: ['cxoUsers', 'defaultData'],
  },
}))

vi.mock('@/modules/organization/components/admin-audit/admin-audit-drawer.vue', () => ({
  default: {
    name: 'AdminAuditDrawer',
    template: '<div class="audit-drawer"><slot name="title" /></div>',
    props: ['moduleName', 'resourceId'],
  },
}))

vi.mock('@/modules/reports/components/schedule/schedule-container.vue', () => ({
  default: {
    name: 'ScheduleContainer',
    template: '<div />',
    props: ['report', 'moduleName', 'fetchFn', 'createFn', 'updateFn', 'deleteFn'],
  },
}))

import ManageDashboard from '../manage-dashboard.vue'

describe('ManageDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with an empty search criteria', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.searchCriteria).toEqual({ quals: [], type: 'FlatQualificationRest' })
  })

  it('starts with no currentSelectedDashboard', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.currentSelectedDashboard).toBeNull()
  })

  it('iscustomDashboardAccess is true when module available and not CXO', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.iscustomDashboardAccess).toBe(true)
  })

  it('iscustomDashboardAccess is false when customDashboard not in modules', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.iscustomDashboardAccess).toBe(false)
  })

  it('dashboardCanCreate is true when dashboard.create in allowedModules', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.dashboardCanCreate).toBe(true)
  })

  it('tableColumns exposes the redesigned column set', () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    expect(wrapper.vm.tableColumns.map((c) => c.key)).toEqual([
      'name',
      'category',
      'access',
      'enabled',
      'updatedTime',
      'actions',
    ])
  })

  it('deleteDashboard calls dashboardRemoveSearchApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const dashboardRemoveSearchApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      ...vi.mocked(useDashboardApi)(),
      dashboardRemoveSearchApi,
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    await wrapper.vm.deleteDashboard({ id: 5 })
    expect(dashboardRemoveSearchApi).toHaveBeenCalledWith(5)
  })

  it('copyManagedDashboard calls API and navigates', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const copyManagedDashboardApi = vi.fn().mockResolvedValue({ id: 99 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi: vi.fn(),
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi,
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi: vi.fn(),
      getDashboardSchedulesApi: vi.fn(),
      createDashboardScheduleApi: vi.fn(),
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi: vi.fn(),
    })
    const { useRouter } = await import('vue-router')
    const push = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push })

    const wrapper = shallowMountWithPlugins(ManageDashboard)
    await wrapper.vm.copyManagedDashboard({ id: 1 })
    expect(copyManagedDashboardApi).toHaveBeenCalledWith({ id: 1 })
    expect(push).toHaveBeenCalled()
  })

  it('getManagedDashboard passes the search bar criteria through', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getManagedDashboardApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi,
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi: vi.fn(),
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi: vi.fn(),
      getDashboardSchedulesApi: vi.fn(),
      createDashboardScheduleApi: vi.fn(),
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    const criteria = { quals: [{ paramName: 'category' }], type: 'FlatQualificationRest' }
    wrapper.vm.applyCriteria(criteria, () => {})
    await wrapper.vm.getManagedDashboard(10, 0)
    expect(getManagedDashboardApi).toHaveBeenCalledWith({ archived: false }, 10, 0, criteria)
  })

  it('archive tab never lists a live board, even if the server ignores the removed qual', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getManagedDashboardApi = vi.fn().mockResolvedValue({
      items: [
        { id: 1, archived: false },
        { id: 2, archived: true },
      ],
      total: 2,
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      ...vi.mocked(useDashboardApi)(),
      getManagedDashboardApi,
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.tab = 'archive'
    const { items } = await wrapper.vm.getManagedDashboard(10, 0)
    expect(getManagedDashboardApi.mock.calls.at(-1)[0]).toEqual({ archived: true })
    expect(items.map((i) => i.id)).toEqual([2])
    expect(wrapper.vm.tabOptions.find((o) => o.key === 'archive').count).toBe(1)
  })

  it('deleteDashboard on the archive tab deletes permanently instead of archiving', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const dashboardRemoveSearchApi = vi.fn().mockResolvedValue({})
    const deleteDashboardForeverApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      ...vi.mocked(useDashboardApi)(),
      dashboardRemoveSearchApi,
      deleteDashboardForeverApi,
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.tab = 'archive'
    await wrapper.vm.deleteDashboard({ id: 7 })
    expect(deleteDashboardForeverApi).toHaveBeenCalledWith(7)
    expect(dashboardRemoveSearchApi).not.toHaveBeenCalled()
  })

  it('calls getUsersApi and getTechnicianGroupsApi on mount', async () => {
    const { getUsersApi } = await import('@/modules/users/users-api')
    const { getTechnicianGroupsApi } = await import('@/modules/user-groups/user-groups-api')
    shallowMountWithPlugins(ManageDashboard)
    await vi.waitFor(() => expect(getUsersApi).toHaveBeenCalled())
    expect(getTechnicianGroupsApi).toHaveBeenCalled()
  })

  it('updateManagedDashboard returns the item unchanged', async () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    const item = { id: 1, name: 'Dash', enabled: true }
    const result = await wrapper.vm.updateManagedDashboard(item)
    expect(result).toEqual(item)
  })

  it('handleReorder swaps the list in place before persisting the new order', async () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.manageDashboardListRef = { refresh: vi.fn() }
    const replaceAllItems = vi.fn()
    const reordered = [
      { id: 2, enabled: true },
      { id: 1, enabled: true },
    ]
    await wrapper.vm.handleReorder(reordered, replaceAllItems)
    expect(replaceAllItems).toHaveBeenCalledWith(reordered)
  })

  it('fetchDashboardHistory calls getDashboardHistoryApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getDashboardHistoryApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi: vi.fn(),
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi: vi.fn(),
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi,
      getDashboardSchedulesApi: vi.fn(),
      createDashboardScheduleApi: vi.fn(),
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    await wrapper.vm.fetchDashboardHistory({ name: 'q' }, 10, 0)
    expect(getDashboardHistoryApi).toHaveBeenCalledWith({ name: 'q' }, 10, 0)
  })

  it('getDashboardSchedules calls getDashboardSchedulesApi with currentSelectedDashboard.id', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getDashboardSchedulesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi: vi.fn(),
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi: vi.fn(),
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi: vi.fn(),
      getDashboardSchedulesApi,
      createDashboardScheduleApi: vi.fn(),
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.currentSelectedDashboard = { id: 42 }
    await wrapper.vm.getDashboardSchedules({}, 10, 0)
    expect(getDashboardSchedulesApi).toHaveBeenCalledWith({}, 42, 10, 0)
  })

  it('createDashboardSchedule calls createDashboardScheduleApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const createDashboardScheduleApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi: vi.fn(),
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi: vi.fn(),
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi: vi.fn(),
      getDashboardSchedulesApi: vi.fn(),
      createDashboardScheduleApi,
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi: vi.fn(),
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.currentSelectedDashboard = { id: 10 }
    await wrapper.vm.createDashboardSchedule({ name: 'daily' })
    expect(createDashboardScheduleApi).toHaveBeenCalledWith(10, { name: 'daily' })
  })

  it('deleteDashboardSchedule calls deleteDashboardScheduleApi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const deleteDashboardScheduleApi = vi.fn().mockResolvedValue({})
    vi.mocked(useDashboardApi).mockReturnValue({
      getManagedDashboardApi: vi.fn(),
      updateManagedDashboardApi: vi.fn(),
      toggleEnableApi: vi.fn(),
      copyManagedDashboardApi: vi.fn(),
      bulkUpdateManagedDashboardApi: vi.fn(),
      dashboardRemoveSearchApi: vi.fn(),
      getDashboardHistoryApi: vi.fn(),
      getDashboardSchedulesApi: vi.fn(),
      createDashboardScheduleApi: vi.fn(),
      updateDashboardScheduleApi: vi.fn(),
      deleteDashboardScheduleApi,
    })
    const wrapper = shallowMountWithPlugins(ManageDashboard)
    wrapper.vm.currentSelectedDashboard = { id: 10 }
    await wrapper.vm.deleteDashboardSchedule({ id: 5 })
    expect(deleteDashboardScheduleApi).toHaveBeenCalledWith(10, 5)
  })

  it('updateManageDashboardList calls updatePreference then updateFn', async () => {
    const { usePreferenceMethods } = await import('@/state/preference/helpers')
    const updatePreference = vi.fn().mockResolvedValue({})
    vi.mocked(usePreferenceMethods).mockReturnValue({ updatePreference })

    const wrapper = shallowMountWithPlugins(ManageDashboard)
    const updateFn = vi.fn().mockResolvedValue({})
    const items = [
      { id: 1, enabled: true },
      { id: 2, enabled: false },
    ]
    await wrapper.vm.updateManageDashboardList({ id: 1, enabled: false }, items, updateFn)
    expect(updatePreference).toHaveBeenCalled()
    expect(updateFn).toHaveBeenCalledWith({ id: 1, enabled: false })
  })

  it('updateManageDashboardList does nothing when item not found in list', async () => {
    const { usePreferenceMethods } = await import('@/state/preference/helpers')
    const updatePreference = vi.fn().mockResolvedValue({})
    vi.mocked(usePreferenceMethods).mockReturnValue({ updatePreference })

    const wrapper = shallowMountWithPlugins(ManageDashboard)
    const updateFn = vi.fn()
    const result = await wrapper.vm.updateManageDashboardList({ id: 99 }, [{ id: 1 }], updateFn)
    expect(result).toBeUndefined()
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('titles the history drawer with the dashboard name', async () => {
    const wrapper = shallowMountWithPlugins(ManageDashboard, {
      global: {
        stubs: {
          FlotoCrudContainer: { name: 'FlotoCrudContainer', template: '<div><slot /></div>' },
          AdminAuditDrawer: {
            name: 'AdminAuditDrawer',
            template: '<div class="audit-drawer"><slot name="title" /></div>',
            methods: { open() {} },
          },
        },
      },
    })
    wrapper.vm.openHistory({ id: 3, name: 'Ops board' })
    await flushPromises()
    expect(wrapper.find('.audit-drawer').text()).toBe('history_title_with_name|Ops board')
  })
})
