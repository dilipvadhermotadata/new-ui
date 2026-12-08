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
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'project'] },
  })),
}))

vi.mock('@/modules/dashboard/components/kpi-selector.vue', () => ({
  default: { name: 'KpiSelector', template: '<div />' },
}))
vi.mock('@/modules/dashboard/components/widget-selector.vue', () => ({
  default: { name: 'WidgetSelector', template: '<div />' },
}))
vi.mock('@/modules/dashboard/components/shortcut-selector.vue', () => ({
  default: { name: 'ShortcutSelector', template: '<div />' },
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROJECT: 'project', ASSET: 'asset' },
}))

import WidgetSelectionContainer from '../widget-selection-container.vue'

const dashboardContext = { availableModules: ['request', 'asset'] }

describe('WidgetSelectionContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with create tab active', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.currentTab).toBe('create')
  })

  it('starts with empty selectedItems', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('handleTabChange resets selectedItems and updates componentKey', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.currentTab = 'widget'
    wrapper.vm.handleTabChange()
    expect(wrapper.vm.selectedItems).toEqual([])
    expect(wrapper.vm.componentKey).toContain('widget:')
  })

  it('handleDrawerHide resets state and emits updated-items with empty object', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.currentTab = 'widget'
    wrapper.vm.handleDrawerHide()
    expect(wrapper.vm.selectedItems).toEqual([])
    expect(wrapper.vm.currentTab).toBe('create')
    expect(wrapper.emitted('updated-items')).toBeTruthy()
    expect(wrapper.emitted('updated-items')[0][0]).toEqual({})
  })

  it('addDashlets emits add-dashlets with correct type and items', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.selectedItems = [{ id: 1 }, { id: 2 }]
    const hide = vi.fn()
    wrapper.vm.addDashlets(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.emitted('add-dashlets')).toBeTruthy()
    const payload = wrapper.emitted('add-dashlets')[0][0]
    expect(payload.type).toBe('create')
    expect(payload.items).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('handleItemUpdated tracks edited items by tab', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.currentTab = 'kpi'
    wrapper.vm.handleItemUpdated({ id: 5 })
    expect(wrapper.vm.editedItemIds.kpi).toContain('5')
    wrapper.vm.handleItemUpdated({ id: 6 })
    expect(wrapper.vm.editedItemIds.kpi).toContain('6')
    expect(wrapper.emitted('updated-items')).toBeTruthy()
  })

  it('defaultSelectedDashlate returns kpi ids on kpi tab', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      props: { selectedKpiDashletIds: [1, 2] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.currentTab = 'kpi'
    expect(wrapper.vm.defaultSelectedDashlate).toEqual([1, 2])
  })

  it('defaultSelectedDashlate returns widget ids on widget tab', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      props: { selectedWidgetDashletIds: [3] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.currentTab = 'widget'
    expect(wrapper.vm.defaultSelectedDashlate).toEqual([3])
  })

  it('defaultSelectedDashlate returns shortcut ids on shortcut tab', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      props: { selectedShortcutDashletIds: [9] },
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.currentTab = 'shortcut'
    expect(wrapper.vm.defaultSelectedDashlate).toEqual([9])
  })

  it('hasLicenseSupportedModule is true when request is in availableModules', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.hasLicenseSupportedModule).toBe(true)
  })

  it('hasLicenseSupportedModule is false when neither request nor project in modules', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['asset'] },
    })
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.hasLicenseSupportedModule).toBe(false)
  })

  it('tabs returns 4 tabs (create, kpi, widget, shortcut)', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.$.setupState.tabs).toHaveLength(4)
    expect(wrapper.vm.$.setupState.tabs.map((t) => t.key)).toEqual([
      'create',
      'kpi',
      'widget',
      'shortcut',
    ])
  })

  it('handleItemUpdated appends to existing array for same tab', () => {
    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    wrapper.vm.currentTab = 'widget'
    wrapper.vm.handleItemUpdated({ id: 10 })
    wrapper.vm.handleItemUpdated({ id: 11 })
    expect(wrapper.vm.editedItemIds.widget).toEqual(['10', '11'])
  })

  it('onMounted decodes _setup query param and sets currentTab', async () => {
    const { useRoute } = await import('vue-router')
    const data = { defaultData: { customize: true, type: 'widget' } }
    vi.mocked(useRoute).mockReturnValue({ params: {}, query: { _setup: btoa(JSON.stringify(data)) } })

    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.currentTab).toBe('widget')
  })

  it('onMounted with invalid _setup does not throw', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({ params: {}, query: { _setup: 'not-valid-base64!!!' } })

    const wrapper = shallowMountWithPlugins(WidgetSelectionContainer, {
      global: { provide: { dashboardContext } },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })
})
