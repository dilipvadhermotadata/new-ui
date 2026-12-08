import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
    useRoute: vi.fn(() => ({ params: { id: '1', type: 'kpi' }, query: {} })),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: vi.fn(() => ({
    getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' }),
    getWidgetApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' }),
  })),
}))

vi.mock('@/modules/dashboard/composables/useInitKpiWidgetModule', () => ({
  useInitKpiWidgetModule: vi.fn(() => vi.fn().mockResolvedValue({})),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'serviceCatalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'assetHardware',
    ASSET_SOFTWARE: 'assetSoftware',
    ASSET_NON_IT: 'assetNonIt',
    ASSET_CONSUMABLE: 'assetConsumable',
    CMDB: 'cmdb',
    PROJECT: 'project',
    PATCH: 'patch',
    AGENT: 'agent',
    DEPLOYMENT: 'deployment',
    PATCH_COMPUTERS: 'patchComputers',
    PACKAGES_COMPUTERS: 'packagesComputers',
    TASK: 'task',
    SOFTWARE_LICENSE: 'softwareLicense',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    VULN: 'vuln',
    CVE_VIEW: 'cveView',
    CVE: 'cve',
    ENDPOINT_VIEW: 'endpoint_view',
    PATCH_VIEW: 'patchview',
    VULN_ENDPOINT_SCOPE_VIEW: 'vulnEndpointScopeView',
    VULN_ENDPOINT_SCOPE: 'vulnEndpointScope',
    OS_DEPLOYMENT: 'os_deployment',
    PATCH_REMOTE_DEPLOYMENT: 'patchRemoteDeployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packagesRemoteDeployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registryRemoteDeployment',
    ASSET_CONFIGURATION_DEPLOYMENT: 'assetConfigDeployment',
    ASSET_CONFIGURATION: 'assetConfiguration',
  },
}))

// Mock all the list components (inline — vi.mock is hoisted, cannot reference local vars)
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div />' },
}))
vi.mock('@/modules/ticket/views/list.vue', () => ({
  default: { name: 'TicketList', template: '<div />' },
}))
vi.mock('@/modules/asset/views/list.vue', () => ({
  default: { name: 'AssetList', template: '<div />' },
}))
vi.mock('@/modules/project/views/list.vue', () => ({
  default: { name: 'ProjectList', template: '<div />' },
}))
vi.mock('@/modules/patch/views/list.vue', () => ({
  default: { name: 'PatchList', template: '<div />' },
}))
vi.mock('@/modules/software-license/views/list.vue', () => ({
  default: { name: 'SoftwareLicenseList', template: '<div />' },
}))
vi.mock('@/modules/computer/views/list.vue', () => ({
  default: { name: 'ComputerList', template: '<div />' },
}))
vi.mock('@/modules/my-tasks/views/list.vue', () => ({
  default: { name: 'MyTasksList', template: '<div />' },
}))
vi.mock('@/modules/remote-deployment/views/list.vue', () => ({
  default: { name: 'RemoteDeploymentList', template: '<div />' },
}))
vi.mock('@/modules/asset-management/views/asset-configuration/list.vue', () => ({
  default: { name: 'AssetConfigurationList', template: '<div />' },
}))
vi.mock('@/modules/contracts/views/list.vue', () => ({
  default: { name: 'ContractList', template: '<div />' },
}))
vi.mock('@/modules/purchase/views/list.vue', () => ({
  default: { name: 'PurchaseList', template: '<div />' },
}))
vi.mock('@/modules/vulnerability/views/list.vue', () => ({
  default: { name: 'VulnerabilityList', template: '<div />' },
}))
vi.mock('@/modules/vulnerability-endpoint-scope/views/list.vue', () => ({
  default: { name: 'VulnEndpointScopeList', template: '<div />' },
}))
vi.mock('@/modules/os-deployment/views/deployment/list.vue', () => ({
  default: {
    name: 'OsDeploymentList',
    template: '<div />',
    props: ['dashboardModuleName', 'defaultQualifications', 'backLink', 'searchTitle'],
  },
}))

import { useRoute, useRouter } from 'vue-router'
import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import { useInitKpiWidgetModule } from '@/modules/dashboard/composables/useInitKpiWidgetModule'
import KpiWidgetViewer from '../kpi-widget-viewer.vue'

describe('KpiWidgetViewer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Restore defaults after clearAllMocks wipes mockReturnValue
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1', type: 'kpi' }, query: {} })
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace: vi.fn() })
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' }),
      getWidgetApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' }),
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    expect(wrapper.exists()).toBe(true)
  })

  it('sets loading false and populates resource after getData resolves', async () => {
    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    // getData is called in onMounted — wait for the API promise to resolve
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(wrapper.vm.resource.id).toBe(1)
  })

  it('backLink points to dashboard with current params', () => {
    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    expect(wrapper.vm.backLink).toMatchObject({ name: 'dashboard' })
  })

  it('getData calls getKpiApi when route type is kpi', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getKpiApi = vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await wrapper.vm.getData()
    expect(getKpiApi).toHaveBeenCalledWith('1')
    expect(wrapper.vm.resource.id).toBe(1)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('getData calls getWidgetApi when route type is widget', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValue({ params: { id: '5', type: 'widget' }, query: {} })

    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const getWidgetApi = vi.fn().mockResolvedValue({ id: 5, moduleName: 'asset' })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi: vi.fn(), getWidgetApi })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await wrapper.vm.getData()
    expect(getWidgetApi).toHaveBeenCalledWith('5')
  })

  it('routes a VULN endpoint_view KPI to ComputerList (module name = VULN_ENDPOINT_SCOPE)', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 7,
      name: 'Vulnerable Endpoints',
      moduleName: 'vuln', // constants.VULN
      orginalModuleName: 'vuln',
      vulnType: 'endpoint_view',
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'ComputerList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'VulnEndpointScopeList' }).exists()).toBe(false)
    expect(
      wrapper.findComponent({ name: 'ComputerList' }).attributes('dashboard-module-name')
    ).toBe(
      'vulnEndpointScope' // constants.VULN_ENDPOINT_SCOPE in the test mock
    )
  })

  it('routes an OS_DEPLOYMENT KPI to OsDeploymentList with serverQualifications as defaultQualifications', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 12,
      name: 'Failed deployments',
      moduleName: 'os_deployment',
      serverQualifications: { type: 'BinaryQualificationRest' },
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    const list = wrapper.findComponent({ name: 'OsDeploymentList' })
    expect(list.exists()).toBe(true)
    expect(list.props('dashboardModuleName')).toBe('os_deployment')
    expect(list.props('defaultQualifications')).toEqual({ type: 'BinaryQualificationRest' })
  })

  it('maps VULN endpoint_view to VULN_ENDPOINT_SCOPE regardless of orginalModuleName', async () => {
    // Guards the render/module-name asymmetry: the module name must key off
    // vulnType (the same predicate that renders ComputerList), not orginalModuleName.
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 8,
      name: 'Vulnerable Endpoints',
      moduleName: 'vuln', // constants.VULN
      orginalModuleName: 'agent', // NOT vuln — must still resolve to VULN_ENDPOINT_SCOPE
      vulnType: 'endpoint_view',
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'ComputerList' }).exists()).toBe(true)
    expect(
      wrapper.findComponent({ name: 'ComputerList' }).attributes('dashboard-module-name')
    ).toBe('vulnEndpointScope')
  })

  // Task 30961/30962 — Patch Deployment KPI/Widget routing
  it('renders PatchList for a PATCH KPI with patchType = PATCH_VIEW (not an endpoint)', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 10,
      name: 'Patches',
      moduleName: 'patch', // constants.PATCH
      orginalModuleName: 'patch',
      patchType: 'patchview', // constants.PATCH_VIEW
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'PatchList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'RemoteDeploymentList' }).exists()).toBe(false)
  })

  it('does NOT render PatchList for a PATCH KPI without the PATCH_VIEW patchType', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 11,
      name: 'Patch endpoints',
      moduleName: 'patch', // constants.PATCH
      orginalModuleName: 'patch',
      patchType: undefined, // missing → PatchList must not render (new guard)
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'PatchList' }).exists()).toBe(false)
  })

  it('routes a PATCH endpoint KPI (orginalModuleName = ENDPOINT_VIEW) to ComputerList with PATCH_COMPUTERS', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 12,
      name: 'Patch endpoints',
      moduleName: 'patch', // constants.PATCH
      orginalModuleName: 'endpoint_view', // constants.ENDPOINT_VIEW (was AGENT before)
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'ComputerList' }).exists()).toBe(true)
    expect(
      wrapper.findComponent({ name: 'ComputerList' }).attributes('dashboard-module-name')
    ).toBe('patchComputers') // constants.PATCH_COMPUTERS in the test mock
  })

  // Bug 42490 — Patch Deployment widget drill-down. The server returns
  // orginalModel = PATCH_REMOTE_DEPLOYMENT (the correlated module) for a
  // Module=Patch / View Type=Deployment / Correlation=Patch Deployment widget.
  // The viewer must render RemoteDeploymentList AND pass orginalModuleName as
  // dashboard-module-name so the list's search request carries the right
  // configType (otherwise the backend rejects with a missing-configType error).
  it('renders RemoteDeploymentList for a Patch Deployment drill-down (orginalModuleName = PATCH_REMOTE_DEPLOYMENT)', async () => {
    const getKpiApi = vi.fn().mockResolvedValue({
      id: 13,
      name: 'Patch deployment',
      moduleName: 'patch', // constants.PATCH
      orginalModuleName: 'patchRemoteDeployment', // constants.PATCH_REMOTE_DEPLOYMENT in the test mock
      patchType: 'patchRemoteDeployment', // constants.PATCH_REMOTE_DEPLOYMENT in the test mock
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi, getWidgetApi: vi.fn() })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    const remoteList = wrapper.findComponent({ name: 'RemoteDeploymentList' })
    expect(remoteList.exists()).toBe(true)
    // The drill-down list must receive the correlated module name so it can
    // resolve a valid configType for its records API (Bug 42490 root cause).
    expect(remoteList.attributes('dashboard-module-name')).toBe('patchRemoteDeployment')
    // The new PATCH_VIEW guard keeps PatchList from also rendering for this resource
    expect(wrapper.findComponent({ name: 'PatchList' }).exists()).toBe(false)
  })

  // Bug 42490 — the same Patch Deployment drill-down via the WIDGET path
  // (route.params.type === 'widget'). Must render RemoteDeploymentList and pass
  // the correlated module name so the records API gets a valid configType.
  it('renders RemoteDeploymentList for a Patch Deployment WIDGET drill-down', async () => {
    vi.mocked(useRoute).mockReturnValue({ params: { id: '14', type: 'widget' }, query: {} })
    const getWidgetApi = vi.fn().mockResolvedValue({
      id: 14,
      name: 'Patch deployment widget',
      moduleName: 'patch', // constants.PATCH
      orginalModuleName: 'patchRemoteDeployment', // constants.PATCH_REMOTE_DEPLOYMENT
      patchType: 'patchRemoteDeployment', // constants.PATCH_REMOTE_DEPLOYMENT
    })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi: vi.fn(), getWidgetApi })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    await wrapper.vm.$nextTick()

    const remoteList = wrapper.findComponent({ name: 'RemoteDeploymentList' })
    expect(remoteList.exists()).toBe(true)
    expect(remoteList.attributes('dashboard-module-name')).toBe('patchRemoteDeployment')
  })

  // error test is last to prevent async rejection from leaking into following tests
  it('getData sets error on API failure', async () => {
    const { useDashboardApi } = await import('@/modules/dashboard/composables/useDashboardApi')
    const err = new Error('fail')
    // Must mock BEFORE mount so the component captures the failing API ref during setup
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockRejectedValue(err),
      getWidgetApi: vi.fn(),
    })

    const wrapper = shallowMountWithPlugins(KpiWidgetViewer)
    // onMounted calls getData() — wait for it to catch the rejection
    await vi.waitFor(() => expect(wrapper.vm.loading).toBe(false))
    expect(wrapper.vm.error).toBe(err)
  })
})
