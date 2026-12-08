/**
 * Test type: Component
 * Covers: components/computer-installation-tab.vue — tab render, fetch, empty/loaded states
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
    PATCH: 'patch',
    PACKAGES: 'packages',
    REGISTRY: 'registry',
    DEPLOYMENT: 'deployment',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
  },
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
    },
  })
  return { useModulesStore }
})

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['patch', 'deployment'] },
  })),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<div class="stub-ResourceListTitle"><slot /></div>',
    props: ['name', 'openInNewTab', 'link'],
  },
}))

vi.mock('@components/item-selection-list/command-list.vue', () => ({
  default: {
    name: 'InstallationCommandList',
    template:
      '<div class="stub-InstallationCommandList"><slot name="action" :item="{ refId: 1 }" /></div>',
    props: [
      'searchable',
      'cardView',
      'viewModeStorageKey',
      'type',
      'resourceId',
      'configType',
      'showNoData',
      'hiddenColumns',
      'emptyIcon',
      'emptyTitle',
      'emptySubtitle',
    ],
  },
}))

vi.mock('@/components/custom-tabs/custom-tabs.vue', () => ({
  default: {
    name: 'CustomTabs',
    template: '<div class="stub-CustomTabs" />',
    props: ['modelValue', 'tabs', 'showCount', 'bare'],
  },
}))

vi.mock('@modules/patch/patch-api', () => ({
  searchInstallationCommnadApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import ComputerInstallationTab from '../computer-installation-tab.vue'
import Constants from '@constants'
import { searchInstallationCommnadApi } from '@modules/patch/patch-api'

describe('ComputerInstallationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  function createWrapper(props = {}) {
    return shallowMount(ComputerInstallationTab, {
      props: {
        resourceId: 1,
        moduleName: Constants.PATCH_COMPUTERS,
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows patch tab for PATCH_COMPUTERS when patch module available', () => {
    const wrapper = createWrapper()
    const tabs = wrapper.vm.tabs
    expect(tabs.some((t) => t.key === Constants.PATCH)).toBe(true)
  })

  it('shows packages and registry tabs for PACKAGES_COMPUTERS when deployment module available', () => {
    const wrapper = createWrapper({ moduleName: Constants.PACKAGES_COMPUTERS })
    const tabs = wrapper.vm.tabs
    expect(tabs.some((t) => t.key === Constants.PACKAGES)).toBe(true)
    expect(tabs.some((t) => t.key === Constants.REGISTRY)).toBe(true)
  })

  it('sets currentTab to first available tab', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.currentTab).toBe(Constants.PATCH)
  })

  it('hiddenColumns hides only result on every tab', async () => {
    const wrapper = createWrapper({ moduleName: Constants.PACKAGES_COMPUTERS })
    for (const tab of [Constants.REGISTRY, Constants.PATCH]) {
      wrapper.vm.currentTab = tab
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.hiddenColumns).toEqual(['result'])
    }
  })

  it('hasPatchModule reads availableModules safely when null', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: null },
    })
    const wrapper = createWrapper()
    // Source uses `availableModules.value || []`, so this exercises the fallback branch
    expect(wrapper.vm.hasPatchModule).toBe(false)
    expect(wrapper.vm.hasDeploymentModule).toBe(false)
  })

  it('hasPatchModule false when patch not in availableModules', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: ['other'] },
    })
    const wrapper = createWrapper()
    expect(wrapper.vm.hasPatchModule).toBe(false)
    expect(wrapper.vm.hasDeploymentModule).toBe(false)
  })

  // Bug 41866/41523: the tabs computed gates on hasPatchModule.value /
  // hasDeploymentModule.value. Without the `.value` the truthy ref objects made
  // EVERY tab show regardless of module availability. This asserts the negative
  // case at the tab-list level so that regression cannot reappear.
  it('excludes patch/packages/registry tabs when those modules are unavailable', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: ['other'] },
    })
    const wrapper = createWrapper()
    const tabs = wrapper.vm.tabs
    expect(tabs).toEqual([])
    expect(tabs.some((t) => t.key === Constants.PATCH)).toBe(false)
    expect(tabs.some((t) => t.key === Constants.PACKAGES)).toBe(false)
    expect(tabs.some((t) => t.key === Constants.REGISTRY)).toBe(false)
  })

  it('includes only the patch tab when patch is the sole available module', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: [Constants.PATCH] },
    })
    const wrapper = createWrapper()
    const tabs = wrapper.vm.tabs
    expect(tabs.some((t) => t.key === Constants.PATCH)).toBe(true)
    // Deployment absent → packages/registry must NOT appear.
    expect(tabs.some((t) => t.key === Constants.PACKAGES)).toBe(false)
    expect(tabs.some((t) => t.key === Constants.REGISTRY)).toBe(false)
  })

  it('getInstallationList calls searchInstallationCommnadApi scoped to the active config type', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.getInstallationList(10, 0, {})
    expect(searchInstallationCommnadApi).toHaveBeenCalledWith(1, 'computer', {}, 10, 0, {
      configType: Constants.PATCH,
    })
  })

  it('fills the pill count from the list fetch total when unfiltered', async () => {
    searchInstallationCommnadApi.mockResolvedValueOnce({ items: [], total: 7 })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.getInstallationList(10, 0, {})
    await flushPromises()
    expect(wrapper.vm.tabs.find((t) => t.key === Constants.PATCH).count).toBe(7)
  })

  it('does not update the count when the list is narrowed by a search qual', async () => {
    searchInstallationCommnadApi.mockResolvedValueOnce({ items: [], total: 1 })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.getInstallationList(10, 0, { quals: [{ field: 'name' }] })
    await flushPromises()
    expect(wrapper.vm.tabs.find((t) => t.key === Constants.PATCH).count).toBe(0)
  })

  it('passes a per-type empty state to the list instead of the bare no-data fallback', async () => {
    const wrapper = createWrapper({ moduleName: Constants.PACKAGES_COMPUTERS })
    await wrapper.vm.$nextTick()
    const list = () => wrapper.findComponent({ name: 'InstallationCommandList' })
    expect(list().props('emptyIcon')).toBe('lucide-download')
    expect(list().props('emptyTitle')).toBe('no_deployments_found')
    expect(list().props('emptySubtitle')).toBe('no_endpoint_patch_deployments_subtitle')

    wrapper.vm.currentTab = Constants.REGISTRY
    await wrapper.vm.$nextTick()
    expect(list().props('emptySubtitle')).toBe('no_endpoint_registry_deployments_subtitle')
  })

  it('renders pill counts as 0 before any list has been fetched', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.tabs.find((t) => t.key === Constants.PATCH).count).toBe(0)
  })

  it('switches the command list from the pill switcher', async () => {
    const wrapper = createWrapper({ moduleName: Constants.PACKAGES_COMPUTERS })
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', Constants.REGISTRY)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.currentTab).toBe(Constants.REGISTRY)
  })
})
