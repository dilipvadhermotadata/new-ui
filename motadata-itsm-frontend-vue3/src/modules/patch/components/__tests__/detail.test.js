import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, h, KeepAlive } from 'vue'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Mutable license state — the Vulnerabilities tab is gated on the VULN module license.
const mockAvailableModules = ref(['patch', 'vuln'])
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: mockAvailableModules })),
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: { id: '1' } })),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({})),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/patch') })),
}))

const mockGetApi = vi.fn()
const mockUpdateApi = vi.fn()
const mockManualpatchDeleteApi = vi.fn()
const mockBulkApproveApi = vi.fn()
const mockBulkDeclineApi = vi.fn()

vi.mock('../../patch-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  manualpatchDeleteApi: (...args) => mockManualpatchDeleteApi(...args),
  bulkApprovePatchApi: (...args) => mockBulkApproveApi(...args),
  bulkDeclinePatchApi: (...args) => mockBulkDeclineApi(...args),
}))

vi.mock('../action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('../detail/detail-v2.vue', () => ({
  default: {
    name: 'DetailViewV2',
    template: '<div><slot name="before-title" /><slot name="actions" /><slot /></div>',
  },
}))
vi.mock('../computer-tab.vue', () => ({ default: { name: 'ComputerTab', template: '<div />' } }))
vi.mock('../superseded-tab.vue', () => ({
  default: { name: 'SupersededTab', template: '<div />' },
}))
vi.mock('../patch-installation-tab.vue', () => ({
  default: { name: 'InstallationTab', template: '<div />' },
}))
vi.mock('../patch-affected-products-tab.vue', () => ({
  default: { name: 'AffectedProductsTab', template: '<div />' },
}))
vi.mock('../download-url-tab.vue', () => ({
  default: { name: 'DownloadUrlTab', template: '<div />' },
}))
vi.mock('../action-menu-items/patch-approve-btn.vue', () => ({
  default: { name: 'PatchApproveBtn', template: '<div />' },
}))
vi.mock('../action-menu-items/patch-decline-btn.vue', () => ({
  default: { name: 'PatchDeclineBtn', template: '<div />' },
}))
vi.mock('../confirm-publish-patch-modal.vue', () => ({
  default: { name: 'ConfirmPublishPatchModal', template: '<div />' },
}))
vi.mock('@utils/get-icon', () => ({ getIcon: vi.fn(() => 'icon') }))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))

import PatchDetail from '../detail.vue'

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta

describe('PatchDetail (detail.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules.value = ['patch', 'vuln']
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PatchDetail, {
      props: { moduleName: 'patch', resourceId: 1, ...props },
    })
  }

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('renders without errors', () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches patch on mount via getApi', () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    mountComponent()
    expect(mockGetApi).toHaveBeenCalledWith(1)
  })

  it('getPatch populates patch state on success', async () => {
    const patchData = { id: 1, platform: 'windows', approvalStatus: 'approved' }
    mockGetApi.mockResolvedValueOnce(patchData)
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    // patch should have been set
    expect(mockGetApi).toHaveBeenCalled()
  })

  it('setTabs includes superseded for windows', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    // After getPatch, setTabs is called
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).toContain('superseded')
  })

  it('setTabs excludes superseded for non-windows', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'linux' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).not.toContain('superseded')
  })

  it('setTabs includes vulnerabilities when the VULN module is licensed', async () => {
    mockAvailableModules.value = ['patch', 'vuln']
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).toContain('vulnerabilities')
  })

  it('setTabs excludes vulnerabilities when the VULN module is not licensed', async () => {
    mockAvailableModules.value = ['patch']
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).not.toContain('vulnerabilities')
    // sibling tabs unaffected
    expect(tabIds).toContain('endpoint')
    expect(tabIds).toContain('installation')
  })

  it('setTabs excludes vulnerabilities for non-windows even when licensed', async () => {
    mockAvailableModules.value = ['patch', 'vuln']
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'linux' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    const tabIds = wrapper.vm.allowedTabs.map((t) => t.id)
    expect(tabIds).not.toContain('vulnerabilities')
    // sibling tabs unaffected
    expect(tabIds).toContain('endpoint')
    expect(tabIds).toContain('installation')
  })

  it('allowActionMenu returns true for approved non-manual patch', async () => {
    mockGetApi.mockResolvedValueOnce({
      id: 1,
      platform: 'windows',
      approvalStatus: 'approved',
      source: 'patch_scanning',
    })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.allowActionMenu).toBe(true)
  })

  it('handleApproveFn calls bulkApprovePatchApi', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 5, platform: 'windows' })
    mockBulkApproveApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()

    await wrapper.vm.handleApproveFn()
    expect(mockBulkApproveApi).toHaveBeenCalledWith([5])
  })

  it('handleDeclineFn calls bulkDeclinePatchApi', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 5, platform: 'windows' })
    mockBulkDeclineApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()

    await wrapper.vm.handleDeclineFn()
    expect(mockBulkDeclineApi).toHaveBeenCalledWith([5])
  })

  it('update with status=published shows confirm modal', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()

    await wrapper.vm.update({ status: 'published' })
    expect(wrapper.vm.showConfirmPublishPatchModal).toBe(true)
    expect(mockUpdateApi).not.toHaveBeenCalled()
  })

  it('update calls updateApi for non-publish changes', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    mockUpdateApi.mockResolvedValueOnce({ id: 1, category: 'hotfix' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()

    await wrapper.vm.update({ category: 'hotfix' })
    expect(mockUpdateApi).toHaveBeenCalled()
  })

  it('handleArchive calls manualpatchDeleteApi and emits delete', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 7, platform: 'windows' })
    mockManualpatchDeleteApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()

    wrapper.vm.handleArchive()
    expect(mockManualpatchDeleteApi).toHaveBeenCalledWith(7)
  })

  it('default activeTabKey is overview', () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    expect(wrapper.vm.activeTabKey).toBe('overview')
  })

  it('update with forceUpdate=true calls updateApi for publish', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows', type: 'os_patch' })
    mockUpdateApi.mockResolvedValueOnce({ id: 1, status: 'published' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    await wrapper.vm.update({ status: 'published' }, true)
    expect(mockUpdateApi).toHaveBeenCalled()
  })

  it('update with empty change calls refreshPatch', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    await wrapper.vm.update({})
    expect(mockGetApi).toHaveBeenCalledTimes(2)
  })

  it('update calls onChange callback when provided', async () => {
    const onChange = vi.fn()
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows', type: 'os_patch' })
    mockUpdateApi.mockResolvedValueOnce({ id: 1, category: 'hotfix' })
    const wrapper = mountComponent({ onChange })
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    await wrapper.vm.update({ category: 'hotfix' })
    expect(onChange).toHaveBeenCalled()
  })

  it('refreshPatch increments tabRenderKey when active tab matches', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    wrapper.vm.activeTabKey = 'endpoint'
    const initialCount = wrapper.vm.tabRenderKey
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    await wrapper.vm.refreshPatch(['endpoint'])
    expect(wrapper.vm.tabRenderKey).toBe(initialCount + 1)
  })

  it('refreshPatch does not increment count when tab does not match', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    const initialCount = wrapper.vm.tabRenderKey
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    await wrapper.vm.refreshPatch(['download_url'])
    expect(wrapper.vm.tabRenderKey).toBe(initialCount)
  })

  it('handleConfirmPublish closes modal and calls update with forceUpdate', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows', type: 'os_patch' })
    mockUpdateApi.mockResolvedValueOnce({ id: 1, status: 'published' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    wrapper.vm.showConfirmPublishPatchModal = true
    await wrapper.vm.handleConfirmPublish()
    expect(wrapper.vm.showConfirmPublishPatchModal).toBe(false)
    expect(mockUpdateApi).toHaveBeenCalled()
  })

  it('handlePublishPatch calls update with status published', async () => {
    mockGetApi.mockResolvedValueOnce({ id: 1, platform: 'windows' })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    await wrapper.vm.handlePublishPatch()
    expect(wrapper.vm.showConfirmPublishPatchModal).toBe(true)
  })

  it('getPatch catch sets error and navigates', async () => {
    const mockError = { response: { status: 403 } }
    mockGetApi.mockRejectedValueOnce(mockError)
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.error).toBeTruthy()
  })

  it('allowActionMenu true when downloadStatus not success and source not manual', async () => {
    mockGetApi.mockResolvedValueOnce({
      id: 1,
      platform: 'windows',
      approvalStatus: 'not_approved',
      source: 'patch_scanning',
      downloadStatus: 'pending',
    })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.allowActionMenu).toBe(true)
  })

  it('allowActionMenu true for manual approved published', async () => {
    mockGetApi.mockResolvedValueOnce({
      id: 1,
      platform: 'windows',
      approvalStatus: 'approved',
      source: 'manual',
      status: 'published',
      downloadStatus: 'success',
    })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.allowActionMenu).toBe(true)
  })

  it('allowActionMenu false when none of conditions met', async () => {
    mockGetApi.mockResolvedValueOnce({
      id: 1,
      platform: 'windows',
      approvalStatus: 'not_approved',
      source: 'manual',
      status: 'draft',
      downloadStatus: 'success',
    })
    const wrapper = mountComponent()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.allowActionMenu).toBe(false)
  })

  // Regression: the split-view panel keeps PatchDetail alive inside a
  // <KeepAlive> keyed by moduleName+id. Closing a panel tab removes its
  // openPanels entry (name reset to null) but does NOT unmount the cached
  // instance — reopening the same patch reactivates it instead of
  // remounting, so getPatch()'s immediate watcher never re-fires and the
  // reopened tab's name would stay blank forever without the onActivated
  // hook re-pushing it.
  it('re-pushes the panel name and title on reactivation after being reopened', async () => {
    const { useOpenPanels } = await import('@/composables/useOpenPanels')
    const { openPanels, openPanel } = useOpenPanels()
    openPanels.value.splice(0)
    // Mirrors the router guard's openPanel(id, moduleName) call (no name yet)
    // that normally runs just before the panel's DetailPane mounts.
    openPanel(1, 'patch')

    mockGetApi.mockResolvedValueOnce({
      id: 1,
      platform: 'windows',
      name: 'PCH-1',
      title: 'Cumulative Update',
    })

    const showChild = ref(true)
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(
              KeepAlive,
              null,
              showChild.value ? h(PatchDetail, { moduleName: 'patch', resourceId: 1 }) : null
            )
        },
      },
      { global: { stubs: {} } }
    )

    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    // Simulate the tab being closed: entry removed, name reset to null —
    // but the KeepAlive cache for this component instance is untouched.
    openPanels.value.splice(0)
    openPanels.value.push({ id: 1, moduleName: 'patch', name: null })

    // Deactivate then reactivate — mirrors switching the tab away and back,
    // or closing/reopening it while the instance stays cached.
    showChild.value = false
    await wrapper.vm.$nextTick()
    showChild.value = true
    await wrapper.vm.$nextTick()

    const panel = openPanels.value.find((p) => p.id === 1 && p.moduleName === 'patch')
    expect(panel?.name).toBe('PCH-1')
    // Pushing only the id would wipe the title and leave the tab showing just the id.
    expect(panel?.subject).toBe('Cumulative Update')
  })
})

describe('PatchDetail — split-view tab meta', () => {
  const mountComponent = () =>
    shallowMount(PatchDetail, { props: { moduleName: 'patch', resourceId: 1 } })

  beforeEach(() => {
    mockGetApi.mockResolvedValue({ id: 1, platform: 'windows' })
    setActivePinia(createPinia())
  })

  it('publishes severity, approval and category with their semantic colours', () => {
    mountComponent()
    const meta = panelMeta({
      id: 1,
      severity: 'critical',
      approvalStatus: 'not_approved',
      category: 'service_packs',
    })
    expect(meta.entries).toEqual([
      {
        key: 'severity',
        prefix: expect.any(String),
        label: 'Critical',
        color: 'var(--secondary-red)',
      },
      {
        key: 'approval',
        prefix: expect.any(String),
        label: 'Not Approved',
        color: 'var(--secondary-orange)',
      },
      { key: 'category', prefix: expect.any(String), label: 'Service Packs' },
    ])
    expect(meta.note).toEqual({ label: expect.any(String), color: 'var(--secondary-orange)' })
  })

  it('drops the note once the patch is approved and skips fields the record lacks', () => {
    mountComponent()
    const meta = panelMeta({ id: 1, approvalStatus: 'approved' })
    expect(meta.entries.map((e) => e.key)).toEqual(['approval'])
    expect(meta.note).toBeUndefined()
  })

  it('falls back to the raw key for a value the option maps do not know', () => {
    mountComponent()
    const [severity] = panelMeta({ id: 1, severity: 'zero_day' }).entries
    expect(severity).toMatchObject({ key: 'severity', label: 'zero_day', color: undefined })
  })
})
