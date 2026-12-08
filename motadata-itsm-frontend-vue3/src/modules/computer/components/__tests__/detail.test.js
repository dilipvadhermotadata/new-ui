/**
 * Test type: Component
 * Covers: components/detail.vue — top-level detail wrapper render with stubbed children
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
    VULN_ENDPOINT_SCOPE: 'vuln_endpoint_scope',
    PATCH: 'patch',
    VULN: 'vuln',
  },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['patch'] },
  })),
}))

vi.mock('vue-i18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, n: (v) => v })),
  createI18n: vi.fn(() => ({
    global: {
      locale: { value: 'en' },
      fallbackLocale: { value: 'en' },
      mergeLocaleMessage: vi.fn(),
      setLocaleMessage: vi.fn(),
      getLocaleMessage: vi.fn(() => ({})),
      t: (k) => k,
      tc: (k) => k,
    },
  })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, n: (v) => v }),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({
    replace: vi.fn(),
    push: vi.fn(),
  })),
  useRoute: vi.fn(() => ({
    params: { configType: 'patch_computers' },
  })),
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'computer', params: {} })),
    },
  })
  return { useModulesStore }
})

vi.mock('@modules/computer/computer-api', () => ({
  getApi: vi.fn().mockResolvedValue({
    id: 1,
    name: 'Agent-001',
    hostName: 'host1',
    type: 'agent',
    active: true,
  }),
  updateApi: vi.fn().mockResolvedValue({
    id: 1,
    name: 'Agent-001-Updated',
  }),
  scanNowUnifiedApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/patch-management/patch-management-api.js', () => ({
  deleteComputerApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/get-icon', () => ({
  getIcon: vi.fn((id) => `icon-${id}`),
}))

import ComputerDetail from '../detail.vue'
import { getApi, updateApi, scanNowUnifiedApi } from '@modules/computer/computer-api'
import { deleteComputerApi } from '@modules/patch-management/patch-management-api.js'
import { useRouter } from 'vue-router'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'

describe('ComputerDetail (components/detail.vue)', () => {
  let mockRouter

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockRouter = { replace: vi.fn(), push: vi.fn() }
    useRouter.mockReturnValue(mockRouter)
  })

  const defaultProps = {
    moduleName: Constants.PATCH_COMPUTERS,
    resourceId: 1,
    configType: Constants.PATCH_COMPUTERS,
  }

  function createWrapper(props = {}) {
    return shallowMount(ComputerDetail, {
      props: { ...defaultProps, ...props },
    })
  }

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = createWrapper()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('labels the panel tab with the id and the host name', async () => {
    const { useOpenPanels } = await import('@/composables/useOpenPanels')
    const { openPanels, openPanel } = useOpenPanels()
    openPanels.value.splice(0)
    openPanel(1, 'patch_computers')
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    expect(
      openPanels.value.find((p) => p.id === 1 && p.moduleName === 'patch_computers')
    ).toMatchObject({ name: 'Agent-001', subject: 'host1' })
  })

  it('fetches computer data on mount', () => {
    createWrapper()
    expect(getApi).toHaveBeenCalledWith(1)
  })

  it('sets default activeTabKey to overview for PATCH_COMPUTERS', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.activeTabKey).toBe('overview')
  })

  it('sets default activeTabKey to overview for non-PATCH_COMPUTERS', async () => {
    const wrapper = createWrapper({
      configType: Constants.PACKAGES_COMPUTERS,
    })
    await wrapper.vm.$nextTick()
    // Tabs are determined by license (hasPatchLicense), not configType — the
    // Overview tab is always first regardless of which license is active.
    expect(wrapper.vm.activeTabKey).toBe('overview')
  })

  it('calls getApi again when resourceId changes', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    vi.clearAllMocks()
    await wrapper.setProps({ resourceId: 2 })
    expect(getApi).toHaveBeenCalledWith(2)
  })

  it('sets tabs on mounted including overview, patches and deployment for PATCH_COMPUTERS', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).toContain('overview')
    expect(tabIds).toContain('patches')
    expect(tabIds).toContain('deployment')
    expect(tabIds).toContain('activity')
    expect(tabIds).not.toContain('installation')
    expect(tabIds).not.toContain('note')
  })

  it('shows deployment tab for non-PATCH_COMPUTERS', async () => {
    const wrapper = createWrapper({
      configType: Constants.PACKAGES_COMPUTERS,
    })
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    // Tabs are determined by license (hasPatchLicense), not configType
    // With hasPatchLicense=true, all tabs including deployment are shown
    expect(tabIds).toContain('deployment')
  })

  it('update calls updateApi when change has keys', async () => {
    getApi.mockResolvedValue({ id: 1, name: 'Test', type: 'agent' })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    wrapper.vm.computer = { id: 1, name: 'Test', type: 'agent' }
    await wrapper.vm.$nextTick()

    await wrapper.vm.update({ osName: 'Linux' })
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, osName: 'Linux', type: 'agent' })
    )
  })

  it('update merges response into computer state', async () => {
    updateApi.mockResolvedValueOnce({ id: 1, name: 'Updated', extra: true })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    wrapper.vm.computer = { id: 1, name: 'Original', type: 'agent' }
    await wrapper.vm.update({ name: 'Updated' })
    expect(wrapper.vm.computer.name).toBe('Updated')
    expect(wrapper.vm.computer.extra).toBe(true)
  })

  it('update calls onChange callback if provided', async () => {
    const onChange = vi.fn()
    updateApi.mockResolvedValueOnce({ id: 1, updated: true })
    const wrapper = createWrapper({ onChange })
    await wrapper.vm.$nextTick()
    wrapper.vm.computer = { id: 1, type: 'agent' }
    await wrapper.vm.update({ name: 'X' })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ updated: true }))
  })

  it('update calls refreshComputer when change is empty', async () => {
    getApi.mockResolvedValueOnce({ id: 1, name: 'Test' })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    vi.clearAllMocks()
    getApi.mockResolvedValueOnce({ id: 1, name: 'Refreshed' })
    wrapper.vm.update({})
    expect(getApi).toHaveBeenCalledWith(1)
  })

  it('update calls refreshComputer when change is null/undefined', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    vi.clearAllMocks()
    getApi.mockResolvedValueOnce({ id: 1 })
    wrapper.vm.update(null)
    expect(getApi).toHaveBeenCalledWith(1)
  })

  it('refreshComputer re-renders active tab when in reRenderTabs', async () => {
    getApi.mockResolvedValue({ id: 1, name: 'Agent' })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const beforeCount = wrapper.vm.tabRenderKey
    // Default active tab is now 'overview'.
    await wrapper.vm.refreshComputer(['overview'])
    expect(wrapper.vm.tabRenderKey).toBe(beforeCount + 1)
  })

  it('refreshComputer does not re-render when active tab not in reRenderTabs', async () => {
    getApi.mockResolvedValue({ id: 1, name: 'Agent' })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const beforeCount = wrapper.vm.tabRenderKey
    await wrapper.vm.refreshComputer(['patches'])
    expect(wrapper.vm.tabRenderKey).toBe(beforeCount)
  })

  it('refreshComputer without args does not re-render', async () => {
    getApi.mockResolvedValue({ id: 1, name: 'Agent' })
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const beforeCount = wrapper.vm.tabRenderKey
    await wrapper.vm.refreshComputer()
    expect(wrapper.vm.tabRenderKey).toBe(beforeCount)
  })

  it('emits delete on handleArchive', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('onScanNow calls scanNowUnifiedApi with computer id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    wrapper.vm.$.setupState.computer = { id: 42 }
    await wrapper.vm.$.setupState.onScanNow()
    expect(scanNowUnifiedApi).toHaveBeenCalledWith(42)
  })

  it('handleRemoveComputer calls deleteComputerApi and navigates', async () => {
    deleteComputerApi.mockResolvedValueOnce({})
    const wrapper = createWrapper()
    wrapper.vm.computer = { id: 99 }
    await wrapper.vm.handleRemoveComputer()
    expect(deleteComputerApi).toHaveBeenCalledWith([99])
    expect(mockRouter.push).toHaveBeenCalled()
  })

  // Improvement 42979 — hosts outside the computer module (Admin → Endpoint
  // Scope) mount this component; the /computer list route needs :configType,
  // so an explicit backLink must win over the module fallback.
  describe('listRoute()', () => {
    it('falls back to the computer list carrying the configType param', () => {
      const store = useModulesStore()
      const spy = vi
        .spyOn(store, 'getModuleRoute')
        .mockReturnValue({ name: 'computer', params: { configType: Constants.PATCH_COMPUTERS } })
      const wrapper = createWrapper()
      expect(wrapper.vm.listRoute()).toEqual({
        name: 'computer',
        params: { configType: Constants.PATCH_COMPUTERS },
      })
      expect(spy).toHaveBeenCalledWith('computer', '', {
        params: { configType: Constants.PATCH_COMPUTERS },
      })
    })

    // DetailPane renders every panel with moduleName but no configType, so
    // requiring it here produced a prop warning and an unresolvable
    // /computer/:configType route on the fetch-failure and delete paths.
    it('falls back to moduleName when the split panel omits configType', () => {
      const store = useModulesStore()
      const spy = vi.spyOn(store, 'getModuleRoute')
      const wrapper = shallowMount(ComputerDetail, {
        props: {
          moduleName: Constants.VULN_ENDPOINT_SCOPE,
          resourceId: 1,
          isPage: false,
        },
      })
      wrapper.vm.listRoute()
      expect(spy).toHaveBeenCalledWith('computer', '', {
        params: { configType: Constants.VULN_ENDPOINT_SCOPE },
      })
    })

    it('prefers the backLink prop when the host supplies one', () => {
      const backLink = { name: 'admin.asset-management.endpoint-management' }
      const wrapper = createWrapper({ backLink })
      expect(wrapper.vm.listRoute()).toEqual(backLink)
    })

    it('sends the user to backLink after removing the endpoint', async () => {
      const backLink = { name: 'admin.asset-management.endpoint-management' }
      deleteComputerApi.mockResolvedValueOnce({})
      const wrapper = createWrapper({ backLink })
      wrapper.vm.computer = { id: 99 }
      await wrapper.vm.handleRemoveComputer()
      expect(mockRouter.push).toHaveBeenCalledWith(backLink)
    })
  })

  it('tabComponent returns correct component for active tab', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    // overview tab is active by default
    expect(wrapper.vm.tabComponent).toBeDefined()
  })

  it('tabComponentProps returns empty object for tabs without componentProps', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    wrapper.vm.activeTabKey = 'patches'
    await wrapper.vm.$nextTick()
    // patches tab has no componentProps
    expect(wrapper.vm.tabComponentProps).toEqual({})
  })

  it('tabComponentProps returns visibleTabIds when overview is active', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    // overview is the default active tab
    expect(wrapper.vm.tabComponentProps).toEqual(
      expect.objectContaining({ visibleTabIds: expect.arrayContaining(['overview', 'patches']) })
    )
  })

  it('getPatch handles error by setting error and redirecting', async () => {
    const error = { response: { status: 403 } }
    getApi.mockRejectedValueOnce(error)
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.error).toBeTruthy()
    expect(wrapper.vm.loading).toBe(false)
    expect(mockRouter.replace).toHaveBeenCalled()
  })

  it('loading is true initially then false after fetch', async () => {
    let resolveFetch
    getApi.mockReturnValueOnce(new Promise((r) => (resolveFetch = r)))
    const wrapper = createWrapper()
    expect(wrapper.vm.loading).toBe(true)
    resolveFetch({ id: 1, name: 'Test' })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('disabled defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('useTransition defaults to false', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('useTransition')).toBe(false)
  })

  // ── Improvement 41674: Vulnerability tab platform gating ──
  describe('Vulnerability tab platform gating (Improvement 41674)', () => {
    function withVulnLicense() {
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['patch', 'vuln'] },
      })
    }

    it('shows vulnerability tab when vuln license + Windows endpoint', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Win-01',
        type: 'agent',
        platform: 'windows',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('vulnerabilities')
      // Overview is always the first tab; vulnerabilities follows it.
      expect(tabIds[0]).toBe('overview')
      expect(tabIds[1]).toBe('vulnerabilities')
    })

    it('hides vulnerability tab on Linux endpoint even with vuln license', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Linux-01',
        type: 'agent',
        platform: 'linux',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('vulnerabilities')
    })

    it('hides vulnerability tab on Mac endpoint even with vuln license', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Mac-01',
        type: 'agent',
        platform: 'mac',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('vulnerabilities')
    })

    it('keeps overview as first tab and patches as second on non-Windows endpoint with vuln license', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Linux-01',
        type: 'agent',
        platform: 'linux',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.allowedTabs[0].id).toBe('overview')
      expect(wrapper.vm.allowedTabs[1].id).toBe('patches')
      expect(wrapper.vm.activeTabKey).toBe('overview')
    })

    it('treats platform comparison case-insensitively (WINDOWS)', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Win-Upper',
        type: 'agent',
        platform: 'WINDOWS',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).toContain('vulnerabilities')
    })

    it('hides vulnerability tab when platform is missing/undefined', async () => {
      withVulnLicense()
      getApi.mockResolvedValueOnce({
        id: 1,
        name: 'Unknown',
        type: 'agent',
      })
      const wrapper = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
      expect(tabIds).not.toContain('vulnerabilities')
    })
  })

  // ── Template-binding tests ──
  describe('template binding keys', () => {
    it('binds fetched computer to ActionMenu.computer', async () => {
      getApi.mockResolvedValue({
        id: 42,
        name: 'X',
        type: 'agent',
        active: true,
      })
      const wrapper = mount(ComputerDetail, {
        props: defaultProps,
        global: {
          stubs: {
            ActionMenu: bindingStubComponent('ActionMenu', ['computer']),
            ComputerDetailV2: { template: '<div><slot name="actions" /></div>' },
            FlotoLoadError: { template: '<div></div>' },
          },
        },
      })
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const el = wrapper.find('.stub-ActionMenu')
      expect(el.exists()).toBe(true)
    })
  })
})

describe('ComputerDetail — split-view tab meta', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useRouter.mockReturnValue({ replace: vi.fn(), push: vi.fn() })
  })

  const panelEntries = async (props = {}) => {
    const { useOpenPanels } = await import('@/composables/useOpenPanels')
    const { openPanels, openPanel } = useOpenPanels()
    openPanels.value.splice(0)
    openPanel(1, 'patch_computers')
    shallowMount(ComputerDetail, {
      props: {
        moduleName: Constants.PATCH_COMPUTERS,
        resourceId: 1,
        configType: Constants.PATCH_COMPUTERS,
        ...props,
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    return openPanels.value.find((p) => p.id === 1 && p.moduleName === 'patch_computers').meta
      .entries
  }

  it('publishes agent state in green when online, and IP / OS when the record carries them', async () => {
    const { getApi } = await import('@modules/computer/computer-api')
    getApi.mockResolvedValueOnce({
      id: 1,
      name: 'Agent-001',
      hostName: 'host1',
      active: true,
      ipAddress: '10.0.0.5',
      osName: 'Windows 11',
    })
    expect(await panelEntries()).toEqual([
      { key: 'agent', label: 'agent_online', color: 'var(--secondary-green)' },
      { key: 'ip', prefix: 'ip_address', label: '10.0.0.5' },
      { key: 'os', prefix: 'os', label: 'Windows 11' },
    ])
  })

  it('publishes only the agent state, in yellow, for an offline record with no IP or OS', async () => {
    const { getApi } = await import('@modules/computer/computer-api')
    getApi.mockResolvedValueOnce({ id: 1, name: 'Agent-001', hostName: 'host1', active: false })
    expect(await panelEntries()).toEqual([
      { key: 'agent', label: 'agent_offline', color: 'var(--secondary-yellow)' },
    ])
  })
})
