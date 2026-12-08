/**
 * Test type: Component
 * Covers: modules/asset-management/views/asset-configuration/detail.vue (orchestrator)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/asset-management/components/asset-configuration/detail/detail-v2.vue', () => ({
  default: { name: 'AssetConfigurationDetailV2', template: '<div><slot name="actions" /></div>' },
}))
vi.mock('@/modules/asset-management/components/asset-configuration/action-menu.vue', () => ({
  default: { name: 'AssetConfigurationActionMenu', template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-configuration/computer-tab.vue', () => ({
  default: { name: 'AssetConfigurationComputerTab', template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-configuration/usb-selection-tab.vue', () => ({
  default: { name: 'AssetConfigurationUsbComponentTab', template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-configuration/installation-tab.vue', () => ({
  default: { name: 'AssetConfigurationInstallationTab', template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { template: '<div />', name: 'AuditContainer' },
}))
const { getApi, updateApi, deleteApi } = vi.hoisted(() => ({
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
}))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  getApi,
  updateApi,
  deleteApi,
}))

import AssetConfigurationDetailView from '../../../views/asset-configuration/detail.vue'

const FlotoContentLoader = { name: 'FlotoContentLoader', template: '<div><slot /></div>' }

async function mountView(props = { resourceId: 1 }) {
  const wrapper = mount(AssetConfigurationDetailView, {
    props,
    global: { stubs: { FlotoContentLoader } },
  })
  await flushPromises()
  return wrapper
}

describe('AssetConfigurationDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getApi.mockResolvedValue({ id: 1, type: 'x', remoteDeployStage: 'draft' })
    updateApi.mockImplementation((data) => Promise.resolve(data))
    deleteApi.mockResolvedValue()
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', async () => {
    const wrapper = await mountView()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toEqual({ description: true })
  })

  it('loads the record through the remote deployment api with the asset configuration type', async () => {
    const wrapper = await mountView()
    expect(getApi).toHaveBeenCalledWith(1, 'asset_configuration')
    expect(wrapper.findComponent({ name: 'AssetConfigurationDetailV2' }).exists()).toBe(true)
  })

  it('starts on the endpoints tab and keeps the legacy tab ids and labels', async () => {
    const wrapper = await mountView()
    expect(wrapper.vm.activeTabKey).toBe('computers')
    expect(wrapper.vm.allowedTabs.map((t) => [t.id, t.name])).toEqual([
      ['computers', 'endpoint'],
      ['configuration', 'configuration'],
      ['deployment', 'deployment'],
      ['activity', 'audit_trail'],
    ])
    const audit = wrapper.vm.allowedTabs.find((t) => t.id === 'activity')
    expect(audit.componentProps.moduleName).toBe('asset_configuration_deployment')
  })

  it('uses the given module name over the default', async () => {
    const wrapper = await mountView({ resourceId: 1, moduleName: 'custom' })
    expect(wrapper.vm.moduleName).toBe('custom')
    expect(getApi).toHaveBeenCalledWith(1, 'custom')
  })

  it('sends id and type with every update and merges the reply', async () => {
    const wrapper = await mountView()
    updateApi.mockResolvedValueOnce({ notifiedTechnicians: [4] })
    await wrapper.vm.update({ notifiedTechnicians: [4] })
    expect(updateApi).toHaveBeenCalledWith(
      { id: 1, type: 'x', notifiedTechnicians: [4] },
      'asset_configuration'
    )
    expect(wrapper.vm.assetConfiguration.notifiedTechnicians).toEqual([4])
  })

  it('skips a ready_to_deploy stage change unless forced', async () => {
    const wrapper = await mountView()
    await wrapper.vm.update({ remoteDeployStage: 'ready_to_deploy' })
    expect(updateApi).not.toHaveBeenCalled()
    await wrapper.vm.update({ remoteDeployStage: 'ready_to_deploy' }, true)
    expect(updateApi).toHaveBeenCalledTimes(1)
  })

  it('reloads the record for an empty update', async () => {
    const wrapper = await mountView()
    getApi.mockClear()
    await wrapper.vm.update({})
    expect(getApi).toHaveBeenCalledTimes(1)
  })

  it('archives through deleteApi and then emits delete', async () => {
    const wrapper = await mountView()
    wrapper.vm.handleArchive()
    await flushPromises()
    expect(deleteApi).toHaveBeenCalledWith(1, 'asset_configuration')
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('refetches when the resource id changes', async () => {
    const wrapper = await mountView()
    await wrapper.setProps({ resourceId: 2 })
    await flushPromises()
    expect(getApi).toHaveBeenLastCalledWith(2, 'asset_configuration')
  })

  it('shows a load error instead of the shell when the record cannot be read', async () => {
    getApi.mockRejectedValueOnce({ response: { status: 403 } })
    const wrapper = await mountView()
    expect(wrapper.findComponent({ name: 'AssetConfigurationDetailV2' }).exists()).toBe(false)
    expect(wrapper.vm.error).toEqual({ response: { status: 403 } })
  })

  // The id-less `asset-configuration-detail` route mounts this without a record.
  it('does not call the api without a resource id', async () => {
    await mountView({})
    expect(getApi).not.toHaveBeenCalled()
  })
})
