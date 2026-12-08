import { describe, it, expect, vi, beforeEach } from 'vitest'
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
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, args) => ({ name: `${mod}.${route}`, ...args })),
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    createDashboardApi: vi.fn().mockResolvedValue({ id: 10 }),
    updateDashboardMetaApi: vi.fn().mockResolvedValue({ id: 5 }),
    getDashboardCategoriesApi: vi.fn().mockResolvedValue([]),
  })),
}))

vi.mock('@/modules/dashboard/components/dashboard-access-level-picker.vue', () => ({
  default: {
    name: 'DashboardAccessLevelPicker',
    template: '<div />',
    props: ['modelValue', 'asInput'],
  },
}))

import CreateDashboardDrawer from '../create-dashboard-drawer.vue'

describe('CreateDashboardDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with isDrawerOpen false', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('starts with processing false', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction opens drawer and emits trigger', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.triggerAction()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction defaults dashboardAccessLevel to private for new dashboards', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.triggerAction()
    expect(wrapper.vm.formData.dashboardAccessLevel).toBe('private')
  })

  it('triggerAction copies defaultData into formData', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer, {
      props: { defaultData: { name: 'Existing', id: 5 } },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.formData.name).toBe('Existing')
    expect(wrapper.vm.formData.id).toBe(5)
  })

  it('triggerAction preserves existing dashboardAccessLevel when editing', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer, {
      props: { defaultData: { id: 5, dashboardAccessLevel: 'restricted' } },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.formData.dashboardAccessLevel).toBe('restricted')
  })

  it('cancelAction closes drawer', () => {
    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls createDashboardApi when no id and navigates', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const createDashboardApi = vi.fn().mockResolvedValue({ id: 10 })
    vi.mocked(useDashboardApi).mockReturnValue({
      createDashboardApi,
      updateDashboardMetaApi: vi.fn(),
      getDashboardCategoriesApi: vi.fn().mockResolvedValue([]),
    })

    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.formData = { name: 'New Dashboard' }
    await wrapper.vm.handleSubmit()
    expect(createDashboardApi).toHaveBeenCalledWith({ name: 'New Dashboard' })
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit patches the board details when id exists and emits refresh', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const updateDashboardMetaApi = vi.fn().mockResolvedValue({ id: 5 })
    vi.mocked(useDashboardApi).mockReturnValue({
      createDashboardApi: vi.fn(),
      updateDashboardMetaApi,
    })

    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.formData = { id: 5, name: 'Existing' }
    await wrapper.vm.handleSubmit()
    expect(updateDashboardMetaApi).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit sets processing false on API error', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    vi.mocked(useDashboardApi).mockReturnValue({
      createDashboardApi: vi.fn().mockRejectedValue(new Error('fail')),
      updateDashboardMetaApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(CreateDashboardDrawer)
    wrapper.vm.formData = { name: 'New' }
    // finally block always runs — processing should reset even on rejection
    try {
      await wrapper.vm.handleSubmit()
    } catch (_) {
      // expected to throw from unhandled promise
    }
    expect(wrapper.vm.processing).toBe(false)
  })
})
