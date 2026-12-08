import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'
import { flushPromises } from '@vue/test-utils'

// ── vue-router ──────────────────────────────────────────────────────────────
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

// ── Dashboard API ────────────────────────────────────────────────────────────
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
    ENDPOINT_VIEW: 'endpoint_view',
    PATCH_VIEW: 'patch_view',
    PATCH_COMPUTERS: 'patchComputers',
    PACKAGES_COMPUTERS: 'packagesComputers',
    TASK: 'task',
    SOFTWARE_LICENSE: 'softwareLicense',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    VULN: 'vuln',
    CVE_VIEW: 'cveView',
    CVE: 'cve',
    VULN_ENDPOINT_SCOPE_VIEW: 'vulnEndpointScopeView',
    VULN_ENDPOINT_SCOPE: 'vulnEndpointScope',
    PATCH_REMOTE_DEPLOYMENT: 'patchRemoteDeployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packagesRemoteDeployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registryRemoteDeployment',
    ASSET_CONFIGURATION_DEPLOYMENT: 'assetConfigDeployment',
    ASSET_CONFIGURATION: 'assetConfiguration',
  },
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/modules/ticket/views/list.vue', () => ({
  default: { name: 'TicketList', template: '<div class="ticket-list" />' },
}))
vi.mock('@/modules/asset/views/list.vue', () => ({
  default: { name: 'AssetList', template: '<div class="asset-list" />' },
}))
vi.mock('@/modules/project/views/list.vue', () => ({
  default: { name: 'ProjectList', template: '<div class="project-list" />' },
}))
vi.mock('@/modules/patch/views/list.vue', () => ({
  default: { name: 'PatchList', template: '<div class="patch-list" />' },
}))
vi.mock('@/modules/software-license/views/list.vue', () => ({
  default: { name: 'SoftwareLicenseList', template: '<div />' },
}))
vi.mock('@/modules/computer/views/list.vue', () => ({
  default: { name: 'ComputerList', template: '<div class="computer-list" />' },
}))
vi.mock('@/modules/my-tasks/views/list.vue', () => ({
  default: { name: 'MyTasksList', template: '<div class="tasks-list" />' },
}))
vi.mock('@/modules/remote-deployment/views/list.vue', () => ({
  default: { name: 'RemoteDeploymentList', template: '<div />' },
}))
vi.mock('@/modules/asset-management/views/asset-configuration/list.vue', () => ({
  default: { name: 'AssetConfigurationList', template: '<div />' },
}))
vi.mock('@/modules/contracts/views/list.vue', () => ({
  default: { name: 'ContractList', template: '<div class="contract-list" />' },
}))
vi.mock('@/modules/purchase/views/list.vue', () => ({
  default: { name: 'PurchaseList', template: '<div class="purchase-list" />' },
}))
vi.mock('@/modules/vulnerability/views/list.vue', () => ({
  default: { name: 'VulnerabilityList', template: '<div class="vuln-list" />' },
}))
vi.mock('@/modules/vulnerability-endpoint-scope/views/list.vue', () => ({
  default: { name: 'VulnEndpointScopeList', template: '<div />' },
}))

import { useRoute } from 'vue-router'
import { useDashboardApi } from '@/modules/dashboard/composables/useDashboardApi'
import { useInitKpiWidgetModule } from '@/modules/dashboard/composables/useInitKpiWidgetModule'
import KpiWidgetViewer from '../../views/kpi-widget-viewer.vue'

// FormRulesProvider is mocked as slot-rendering stub so TicketList inside it renders
const formRulesProviderSlotStub = { name: 'FormRulesProvider', template: '<div><slot /></div>' }

const mountViewer = (extra = {}) =>
  shallowMountWithPlugins(KpiWidgetViewer, {
    global: { stubs: { FormRulesProvider: formRulesProviderSlotStub } },
    ...extra,
  })

// ── Flow 1: KPI Viewer renders the correct list for each moduleName ──────────
describe('Flow: KPI viewer renders correct list by moduleName', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1', type: 'kpi' }, query: {} })
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
  })

  it('shows TicketList for request module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'TicketList' }).exists()).toBe(true)
  })

  it('shows TicketList for problem module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'problem' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'TicketList' }).exists()).toBe(true)
  })

  it('shows TicketList for change module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'change' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'TicketList' }).exists()).toBe(true)
  })

  it('shows TicketList for serviceCatalog module (mapped to request)', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'serviceCatalog' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'TicketList' }).exists()).toBe(true)
  })

  it('shows AssetList for asset module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'asset' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AssetList' }).exists()).toBe(true)
  })

  it('shows AssetList for cmdb module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'cmdb' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AssetList' }).exists()).toBe(true)
  })

  it('shows ProjectList for project module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'project' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ProjectList' }).exists()).toBe(true)
  })

  it('shows MyTasksList for task module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'task' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MyTasksList' }).exists()).toBe(true)
  })

  it('shows ContractList for contract module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'contract' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ContractList' }).exists()).toBe(true)
  })

  it('shows PurchaseList for purchase module', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'purchase' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'PurchaseList' }).exists()).toBe(true)
  })

  it('shows PatchList for patch module (non-endpoint-view originalModule)', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({
        id: 1,
        moduleName: 'patch',
        orginalModuleName: 'patch',
        patchType: 'patch_view',
      }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'PatchList' }).exists()).toBe(true)
  })

  it('shows ComputerList for patch module with endpoint-view originalModule', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({
        id: 1,
        moduleName: 'patch',
        orginalModuleName: 'endpoint_view',
      }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ComputerList' }).exists()).toBe(true)
  })

  it('shows VulnerabilityList for vuln/cveView combination', async () => {
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'vuln', vulnType: 'cveView' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'VulnerabilityList' }).exists()).toBe(true)
  })
})

// ── Flow 2: Widget viewer (type=widget) uses getWidgetApi ───────────────────
describe('Flow: Widget viewer uses getWidgetApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
  })

  it('calls getWidgetApi and renders TicketList for request widget', async () => {
    vi.mocked(useRoute).mockReturnValue({ params: { id: '5', type: 'widget' }, query: {} })
    const getWidgetApi = vi.fn().mockResolvedValue({ id: 5, moduleName: 'request' })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi: vi.fn(), getWidgetApi })

    const wrapper = mountViewer()
    await flushPromises()

    expect(getWidgetApi).toHaveBeenCalledWith('5')
    expect(wrapper.findComponent({ name: 'TicketList' }).exists()).toBe(true)
  })

  it('calls getWidgetApi and renders AssetList for assetHardware widget', async () => {
    vi.mocked(useRoute).mockReturnValue({ params: { id: '7', type: 'widget' }, query: {} })
    const getWidgetApi = vi.fn().mockResolvedValue({ id: 7, moduleName: 'assetHardware' })
    vi.mocked(useDashboardApi).mockReturnValue({ getKpiApi: vi.fn(), getWidgetApi })

    const wrapper = mountViewer()
    await flushPromises()

    expect(getWidgetApi).toHaveBeenCalledWith('7')
    expect(wrapper.findComponent({ name: 'AssetList' }).exists()).toBe(true)
  })
})

// ── Flow 3: Search title includes label when query.label present ────────────
describe('Flow: search-title binding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
  })

  it('passes name-only search title when no label in query', async () => {
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1', type: 'kpi' }, query: {} })
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request', name: 'Open Tickets' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    const ticketList = wrapper.findComponent({ name: 'TicketList' })
    expect(ticketList.attributes('search-title')).toBe('Open Tickets')
  })

  it('appends label to search title when query.label present', async () => {
    vi.mocked(useRoute).mockReturnValue({
      params: { id: '1', type: 'kpi' },
      query: { label: 'High Priority' },
    })
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockResolvedValue({ id: 1, moduleName: 'request', name: 'Tickets' }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    const ticketList = wrapper.findComponent({ name: 'TicketList' })
    expect(ticketList.attributes('search-title')).toBe('Tickets : High Priority')
  })
})

// ── Flow 4: localStorage qualifications override API qualifications ──────────
describe('Flow: localStorage serverQualifications override', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRoute).mockReturnValue({ params: { id: '1', type: 'kpi' }, query: {} })
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
    localStorage.clear()
  })

  it('uses serverQualifications from API when localStorage is empty', async () => {
    const quals = [{ field: 'status', value: 'open' }]
    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi
        .fn()
        .mockResolvedValue({ id: 1, moduleName: 'request', serverQualifications: quals }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.vm.resource.serverQualifications).toEqual(quals)
  })

  it('overrides qualifications from localStorage when key is present', async () => {
    const localQuals = [{ field: 'priority', value: 'high' }]
    localStorage.setItem('data-point-qualification', JSON.stringify(localQuals))

    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi
        .fn()
        .mockResolvedValue({ id: 1, moduleName: 'request', serverQualifications: [] }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(wrapper.vm.resource.serverQualifications).toEqual(localQuals)
    localStorage.clear()
  })
})

// ── Flow 5: 404 API error redirects to 404 route ───────────────────────────
describe('Flow: 404 API error redirects', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRoute).mockReturnValue({ params: { id: '99', type: 'kpi' }, query: {} })
    vi.mocked(useInitKpiWidgetModule).mockReturnValue(vi.fn().mockResolvedValue({}))
  })

  it('calls router.replace with 404 route on 404 API error', async () => {
    const { useRouter } = await import('vue-router')
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), replace })

    vi.mocked(useDashboardApi).mockReturnValue({
      getKpiApi: vi.fn().mockRejectedValue({ response: { status: 404 } }),
      getWidgetApi: vi.fn(),
    })
    const wrapper = mountViewer()
    await flushPromises()
    expect(replace).toHaveBeenCalledWith({ name: '404' })
  })
})
