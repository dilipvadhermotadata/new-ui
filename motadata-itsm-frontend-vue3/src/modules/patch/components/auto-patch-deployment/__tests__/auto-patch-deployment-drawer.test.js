import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/rd/view') })),
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({ default: { name: 'ResourceListTitle', template: '<div />' } }))
vi.mock('@components/data-picker/deployment-policy-picker.vue', () => ({ default: { name: 'DeploymentPolicyPicker', template: '<div />' } }))
vi.mock('@components/data-picker/deployment-stage-picker.vue', () => ({ default: { name: 'DeploymentStagePicker', template: '<div />' } }))

const mockSearchApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('@modules/remote-deployment/remote-deployment-api', () => ({
  searchRemoteDeploymentApi: (...args) => mockSearchApi(...args),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => ({ type: 'flat', quals: arr })),
  buildRelationalQualificationStructure: vi.fn((...args) => ({ type: 'rel', args })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt_${v}`) }))
vi.mock('../analytics-tab.vue', () => ({ default: { name: 'AnalyticsTab', template: '<div />' } }))
vi.mock('@constants', () => ({ default: { PATCH_REMOTE_DEPLOYMENT: 'prd' } }))

import Drawer from '../auto-patch-deployment-drawer.vue'

describe('AutoPatchDeploymentsDrawer (deployment)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () => shallowMount(Drawer, {
    props: { patchDeployment: { id: 1, name: 'APD-1', displayName: 'Deploy Test' } },
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('default isDrawerOpen is false', () => {
    expect(mountComponent().vm.isDrawerOpen).toBe(false)
  })

  it('default activeTabKey is patch-deployment', () => {
    expect(mountComponent().vm.activeTabKey).toBe('patch-deployment')
  })

  it('tableColumns has 7 columns', () => {
    expect(mountComponent().vm.tableColumns).toHaveLength(7)
  })

  it('open() sets isDrawerOpen true', () => {
    const wrapper = mountComponent()
    wrapper.vm.open()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('handleCancel calls hide and resets tab', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    const hide = vi.fn()
    wrapper.vm.handleCancel(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
  })

  it('getAutoPatchDeployments builds qualification and calls API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockSearchApi).toHaveBeenCalled()
  })

  it('getAutoPatchDeployments passes limit, offset, and sortedColumn to API', async () => {
    const wrapper = mountComponent()
    const sortedCol = { field: 'name', order: 'asc' }
    await wrapper.vm.getAutoPatchDeployments(20, 5, sortedCol)
    expect(mockSearchApi).toHaveBeenCalledWith(
      'prd',
      expect.objectContaining({ type: 'flat' }),
      20,
      5,
      sortedCol
    )
  })

  it('getAutoPatchDeployments builds relational qualifications with parentId and origin', async () => {
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'parentId', 'equal', 1, 'long', 'db'
    )
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'origin', 'equal', 'auto_patch_deploy_task', 'enum', 'db'
    )
  })

  it('hideDrawer resets isDrawerOpen and activeTabKey after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.activeTabKey = 'analytics'
    wrapper.vm.hideDrawer()
    // Before timeout, values should not be reset
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
    vi.useRealTimers()
  })

  it('switching activeTabKey to analytics is reflected in state', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    expect(wrapper.vm.activeTabKey).toBe('analytics')
  })

  it('tableColumns contains expected column keys', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name', 'displayName', 'remoteDeployStage',
      'deploymentPolicyId', 'totalInstallations', 'createdAt', 'updatedAt',
    ])
  })

  it('tableColumns remoteDeployStage column has width and minWidth', () => {
    const wrapper = mountComponent()
    const col = wrapper.vm.tableColumns.find((c) => c.key === 'remoteDeployStage')
    expect(col.width).toBe('120px')
    expect(col.minWidth).toBe('120px')
  })

  it('getAutoPatchDeployments passes null sortedColumn by default', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockSearchApi).toHaveBeenCalledWith(
      'prd',
      expect.any(Object),
      10, 0, undefined,
    )
  })

  it('getAutoPatchDeployments uses patchDeployment.id from props', async () => {
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    const wrapper = shallowMount(Drawer, {
      props: { patchDeployment: { id: 99, name: 'APD-99', displayName: 'Deploy 99' } },
    })
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'parentId', 'equal', 99, 'long', 'db',
    )
  })

  it('open then hideDrawer properly cycles drawer state', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.open()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    wrapper.vm.hideDrawer()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
    vi.useRealTimers()
  })

  it('hideDrawer does not immediately close drawer', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.activeTabKey = 'analytics'
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(wrapper.vm.activeTabKey).toBe('analytics')
    vi.advanceTimersByTime(199)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(1)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('handleCancel resets activeTabKey even from analytics', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    const hide = vi.fn()
    wrapper.vm.handleCancel(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
  })

  it('activeTabKey can be switched multiple times', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    expect(wrapper.vm.activeTabKey).toBe('analytics')
    wrapper.vm.activeTabKey = 'patch-deployment'
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
    wrapper.vm.activeTabKey = 'analytics'
    expect(wrapper.vm.activeTabKey).toBe('analytics')
  })

  it('getAutoPatchDeployments builds flat qualification with two relational quals', async () => {
    const { buildFlatQualificationStructure } = await import('@data/qualification')
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(buildFlatQualificationStructure).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ type: 'rel' }),
        expect.objectContaining({ type: 'rel' }),
      ])
    )
  })

  it('getAutoPatchDeployments passes moduleName as prd to searchApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(5, 10, { field: 'name', order: 'desc' })
    expect(mockSearchApi).toHaveBeenCalledWith(
      'prd',
      expect.any(Object),
      5, 10,
      { field: 'name', order: 'desc' },
    )
  })
})
