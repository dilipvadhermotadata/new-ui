import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k, named) => (named ? `${k}|${named.name}` : k), tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, args) => ({ name: `${mod}.${route}`, ...args })),
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
    defaultSearchId: { value: () => undefined },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    cloneDashboardApi: vi.fn().mockResolvedValue({ id: 99 }),
    dashboardRemoveSearchApi: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn() })),
    useRoute: vi.fn(() => ({ params: {}, query: {} })),
  }
})

vi.mock('@/modules/dashboard/views/create-dashboard-drawer.vue', () => ({
  default: {
    name: 'CreateDashboardDrawer',
    template: '<div class="stub-CreateDashboardDrawer" />',
    props: ['open', 'mode', 'defaultData', 'cxoUsers'],
  },
}))

import ActionMenu from '../action-menu.vue'

describe('ActionMenu', () => {
  const dashboard = { id: 1, name: 'Test Dashboard' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with dropdownOpen false', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('starts with the form drawer closed', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    expect(wrapper.vm.showFormDrawer).toBe(false)
  })

  it('openForm sets the mode and opens the drawer', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    wrapper.vm.openForm('clone')
    expect(wrapper.vm.formMode).toBe('clone')
    expect(wrapper.vm.showFormDrawer).toBe(true)
  })

  it('hide sets dropdownOpen to false', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    wrapper.vm.dropdownOpen = true
    wrapper.vm.hide()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleDropdownVisibleChange updates dropdownOpen', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    wrapper.vm.handleDropdownVisibleChange(true)
    expect(wrapper.vm.dropdownOpen).toBe(true)
    wrapper.vm.handleDropdownVisibleChange(false)
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleMenuClick hides dropdown and calls the provided fn', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    wrapper.vm.dropdownOpen = true
    const fn = vi.fn()
    wrapper.vm.handleMenuClick(fn)
    expect(wrapper.vm.dropdownOpen).toBe(false)
    expect(fn).toHaveBeenCalled()
  })

  it('handleMenuClick works without fn argument', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    expect(() => wrapper.vm.handleMenuClick(null)).not.toThrow()
  })

  it('refreshes with the saved dashboard id so a clone gets selected', () => {
    const wrapper = shallowMountWithPlugins(ActionMenu, {
      props: { dashboard },
    })
    wrapper.vm.openForm('clone')
    wrapper.vm.handleSaved({ id: 99 })
    expect(wrapper.emitted('refresh')[0]).toEqual([99])
  })

  describe('drawer titles', () => {
    // Named slots never render in the global stubs, so these render #title.
    const titleStub = (name) => ({
      name,
      template: '<div class="drawer"><slot name="title" /></div>',
    })
    const mountTitles = () =>
      shallowMountWithPlugins(ActionMenu, {
        props: { dashboard },
        global: {
          stubs: {
            FlotoDrawer: titleStub('FlotoDrawer'),
            AdminAuditDrawer: titleStub('AdminAuditDrawer'),
          },
        },
      })

    it('names the dashboard in the schedule drawer title', () => {
      const drawer = mountTitles().findComponent({ name: 'FlotoDrawer' })
      expect(drawer.text()).toBe('schedule_title_with_name|Test Dashboard')
    })

    it('names the dashboard in the version history title', () => {
      const drawer = mountTitles().findComponent({ name: 'AdminAuditDrawer' })
      expect(drawer.text()).toBe('version_history_title_with_name|Test Dashboard')
    })
  })
})
