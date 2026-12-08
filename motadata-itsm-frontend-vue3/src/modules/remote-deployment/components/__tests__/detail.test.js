import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { getApi, updateApi, deleteApi, routerReplace, getModuleRoute } = vi.hoisted(() => ({
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
  routerReplace: vi.fn(),
  getModuleRoute: vi.fn(() => ({ name: 'remote-deployment' })),
}))

vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return {
    ...actual,
    useRouter: () => ({ replace: routerReplace }),
  }
})
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({}),
}))
vi.mock('../../remote-deployment-api', () => ({
  getApi: (...a) => getApi(...a),
  updateApi: (...a) => updateApi(...a),
  deleteApi: (...a) => deleteApi(...a),
}))
vi.mock('@/utils/get-icon', () => ({
  getIcon: vi.fn((id) => `icon-${id}`),
}))

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/state/deployment-policy/helpers', () => ({
  useDeploymentPolicyComputed: () => ({
    deploymentPolicyOptions: { value: [{ key: 3, text: 'Default Policy' }] },
  }),
}))

import Detail from '../detail.vue'

const baseProps = (over = {}) => ({
  moduleName: 'patch_remote_deployment',
  resourceId: 1,
  ...over,
})

describe('components/detail.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockResolvedValue({ id: 1, remoteDeployStage: 'draft', type: 'patch' })
    updateApi.mockResolvedValue({ id: 1, remoteDeployStage: 'ready_to_deploy' })
    deleteApi.mockResolvedValue()
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = shallowMountWithPlugins(Detail, { props: baseProps() })
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('mounts and fetches the remote deployment via getApi', async () => {
    shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(getApi).toHaveBeenCalledWith(1, 'patch_remote_deployment')
  })

  it('navigates back to module list when getApi rejects', async () => {
    getApi.mockRejectedValueOnce(new Error('boom'))
    shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(routerReplace).toHaveBeenCalled()
  })

  it('setTabs builds patches tab for PATCH_REMOTE_DEPLOYMENT', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    const ids = w.vm.$.setupState.allowedTabs.map((t) => t.id)
    expect(ids).toContain('patches')
    expect(ids).not.toContain('packages')
    expect(ids).not.toContain('registry')
  })

  it('setTabs builds packages tab for PACKAGES_REMOTE_DEPLOYMENT', async () => {
    const w = shallowMountWithPlugins(Detail, {
      props: baseProps({ moduleName: 'packages_remote_deployment' }),
    })
    await flushPromises()
    const ids = w.vm.$.setupState.allowedTabs.map((t) => t.id)
    expect(ids).toContain('packages')
    expect(ids).not.toContain('patches')
  })

  it('setTabs builds registry tab for REGISTRY_REMOTE_DEPLOYMENT', async () => {
    const w = shallowMountWithPlugins(Detail, {
      props: baseProps({ moduleName: 'registry_remote_deployment' }),
    })
    await flushPromises()
    const ids = w.vm.$.setupState.allowedTabs.map((t) => t.id)
    expect(ids).toContain('registry')
  })

  it('setTabs adds installation tab when stage !== "draft"', async () => {
    getApi.mockResolvedValue({ id: 1, remoteDeployStage: 'completed', type: 'patch' })
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    const ids = w.vm.$.setupState.allowedTabs.map((t) => t.id)
    expect(ids).toContain('installation')
  })

  it('setTabs OMITS installation tab when stage === "draft"', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    const ids = w.vm.$.setupState.allowedTabs.map((t) => t.id)
    expect(ids).not.toContain('installation')
  })

  it('tabComponent / tabComponentProps reflect activeTabKey', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.activeTabKey = 'activity'
    await flushPromises()
    expect(w.vm.$.setupState.tabComponentProps).toEqual({ moduleName: 'remote_deployment' })
  })

  // The New Detail UI tab bar is text-only (same as patch/ticket), so the
  // per-tab icon lookup this file used to cover no longer exists.
  it('builds tabs without per-tab icons', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(w.vm.$.setupState.getTabIcon).toBeUndefined()
    expect(w.vm.$.setupState.allowedTabs.every((t) => !('icon' in t))).toBe(true)
  })

  it('handlePublishDeployment opens the confirm modal (does NOT call updateApi yet)', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    updateApi.mockClear()
    w.vm.$.setupState.handlePublishDeployment()
    await flushPromises()
    expect(w.vm.$.setupState.showConfirmPublishDeploymentModal).toBe(true)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('confirmPublish closes modal and PATCHes via updateApi with forceUpdate=true', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.showConfirmPublishDeploymentModal = true
    await w.vm.$.setupState.confirmPublish({ remoteDeployStage: 'ready_to_deploy' })
    expect(w.vm.$.setupState.showConfirmPublishDeploymentModal).toBe(false)
    expect(updateApi).toHaveBeenCalled()
  })

  it('confirmPublish on a draft adds the installation tab without reloading (BugHunt #1006)', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(w.vm.$.setupState.allowedTabs.map((t) => t.id)).not.toContain('installation')
    getApi.mockClear()
    await w.vm.$.setupState.confirmPublish({ remoteDeployStage: 'ready_to_deploy' })
    await flushPromises()
    expect(w.vm.$.setupState.allowedTabs.map((t) => t.id)).toContain('installation')
    expect(getApi).not.toHaveBeenCalled()
  })

  it('refreshDeployment adds the installation tab once the stage leaves draft (BugHunt #1006)', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    getApi.mockResolvedValue({ id: 1, remoteDeployStage: 'ready_to_deploy', type: 'patch' })
    await w.vm.$.setupState.refreshDeployment([w.vm.$.setupState.activeTabKey], true)
    await flushPromises()
    expect(w.vm.$.setupState.allowedTabs.map((t) => t.id)).toContain('installation')
  })

  it('does not rebuild tabs with the installation tab while switching deployments', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    let resolveNext
    getApi.mockImplementation(() => new Promise((resolve) => (resolveNext = resolve)))

    await w.setProps({ resourceId: 2 })
    await flushPromises()
    expect(w.vm.$.setupState.allowedTabs.map((t) => t.id)).not.toContain('installation')

    resolveNext({ id: 2, remoteDeployStage: 'draft', type: 'patch' })
    await flushPromises()
    expect(w.vm.$.setupState.allowedTabs.map((t) => t.id)).not.toContain('installation')
  })

  it('update() with arbitrary fields PATCHes immediately', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    updateApi.mockClear()
    await w.vm.$.setupState.update({ name: 'rename' })
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'rename', id: 1 }),
      'patch_remote_deployment'
    )
  })

  it('update() with empty change calls refreshDeployment instead', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    getApi.mockClear()
    await w.vm.$.setupState.update({})
    expect(getApi).toHaveBeenCalled()
  })

  it('update() invokes onChange callback if provided', async () => {
    const onChange = vi.fn()
    const w = shallowMountWithPlugins(Detail, { props: baseProps({ onChange }) })
    await flushPromises()
    await w.vm.$.setupState.update({ name: 'new' })
    expect(onChange).toHaveBeenCalled()
  })

  it('handleArchive deletes via deleteApi and emits "delete"', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    await w.vm.$.setupState.handleArchive()
    expect(deleteApi).toHaveBeenCalledWith(1, 'patch_remote_deployment')
    expect(w.emitted('delete')).toBeTruthy()
  })

  it('handleArchive swallows deleteApi errors', async () => {
    deleteApi.mockRejectedValueOnce(new Error('boom'))
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    await expect(w.vm.$.setupState.handleArchive()).resolves.not.toThrow()
  })

  it('refreshDeployment increments tabRenderKey when activeTabKey is in reRenderTabs', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.activeTabKey = 'analytics_details'
    const before = w.vm.$.setupState.tabRenderKey
    await w.vm.$.setupState.refreshDeployment(['analytics_details'])
    expect(w.vm.$.setupState.tabRenderKey).toBe(before + 1)
  })

  it('refreshDeployment leaves tabRenderKey alone when the active tab is not listed', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.activeTabKey = 'analytics_details'
    const before = w.vm.$.setupState.tabRenderKey
    await w.vm.$.setupState.refreshDeployment(['endpoint'])
    expect(w.vm.$.setupState.tabRenderKey).toBe(before)
  })

  it('refreshDeployment with showLoader=true toggles loading flag', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    const p = w.vm.$.setupState.refreshDeployment(undefined, true)
    expect(w.vm.$.setupState.loading).toBe(true)
    await p
    expect(w.vm.$.setupState.loading).toBe(false)
  })
})

describe('components/detail.vue — split-view tab meta', () => {
  it('publishes stage, policy and install-after', () => {
    shallowMountWithPlugins(Detail, { props: baseProps() })
    const meta = panelMeta({
      id: 1,
      remoteDeployStage: 'in_progress',
      deploymentPolicyId: 3,
      installAfterTime: 1700000000000,
    })
    expect(meta.entries).toEqual([
      { key: 'stage', label: 'In Progress', color: 'var(--secondary-orange)' },
      { key: 'policy', prefix: expect.any(String), label: 'Default Policy' },
      { key: 'install_after', prefix: expect.any(String), label: 'dt:1700000000000' },
    ])
  })

  it('skips an unknown policy and a missing date, and keeps a raw stage key', () => {
    shallowMountWithPlugins(Detail, { props: baseProps() })
    expect(panelMeta({ id: 1, remoteDeployStage: 'odd', deploymentPolicyId: 99 }).entries).toEqual([
      { key: 'stage', label: 'odd', color: undefined },
    ])
  })
})
