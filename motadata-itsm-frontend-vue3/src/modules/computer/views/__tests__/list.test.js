/**
 * Test type: Integration
 * Covers: views/list.vue + helpers/table-columns.js wired together.
 *
 * Real units: list.vue + helpers/table-columns.js (real)
 * Boundary mocked: all API HTTP calls, cross-module store helpers, and external
 *   child components (these are outside the computer module's contract)
 * Contract verified: list.vue's column wiring resolves real column definitions
 *   from the in-module helper for the active configType, and fetchData drives
 *   the real wiring through to the (mocked) API layer.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
    COMPUTER: 'computer',
    AGENT: 'agent',
    PATCH: 'patch',
    ENDPOINT_VIEW: 'endpoint_view',
    VULN_ENDPOINT_SCOPE: 'endpoint_scope',
  },
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: { configType: 'patch_computers' },
  })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
  })),
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'agent.view' })),
    },
  })
  return { useModulesStore }
})

// Mutable so a test can seed a saved page; defaults to {} so the rest of the
// suite keeps the original "nothing stored" behaviour.
const savedPageData = vi.hoisted(() => ({ value: {} }))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: vi.fn(() => ({ patch_computersPageData: () => savedPageData.value })),
  usePageMethods: vi.fn(() => ({
    fetchPage: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    defaultListingColumns: { value: vi.fn(() => ['name', 'hostName']) },
    preferences: { value: {} },
    attachmentPassword: { value: '' },
    defaultLayout: { value: vi.fn(() => 'list') },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@modules/computer/computer-api', () => ({
  searchComputerApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn().mockResolvedValue({ optForMoreSecureCommunication: false }),
  getDiscoverPollerConfigApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => null),
  isArchivedQualExist: vi.fn(() => false),
}))

// helpers/table-columns is NOT mocked — it's the integration boundary.
// Its only external dep is @utils/get-module-translator, which we mock so the
// real helper executes against a stable translator.
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@components/crud/column-selector.vue', () => ({
  default: {
    name: 'ColumnSelector',
    template: '<div></div>',
    props: ['modelValue', 'columnOrder', 'availableColumns'],
    emits: ['update:modelValue', 'change'],
  },
}))

vi.mock('@components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div></div>' },
}))

vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div></div>' },
}))

vi.mock('@components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div><slot name="trigger" /></div>' },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
}))

vi.mock('@modules/patch-management/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div></div>' },
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
  getExportAvailableColumnsApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
}))

import ListPage from '../list.vue'
import { searchComputerApi } from '@modules/computer/computer-api'
import { getAgentSettingApi } from '@modules/asset-management/api/discovery-agents-api'
import { useRouter } from 'vue-router'

describe('ComputerListPage (list.vue)', () => {
  let mockRouter

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockRouter = { push: vi.fn() }
    useRouter.mockReturnValue(mockRouter)
  })

  function createWrapper(props = {}) {
    return shallowMount(ListPage, {
      props,
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('sets moduleName from route params', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.moduleName).toBe('patch_computers')
  })

  it('initializes columns from preferences', () => {
    const wrapper = createWrapper()
    expect(Array.isArray(wrapper.vm.columns)).toBe(true)
  })

  it('prepares available columns on mount via the real helper', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    // Real helper returns a non-trivial column set; verify the wiring put it on the view
    expect(wrapper.vm.allAvailableColumns.length).toBeGreaterThan(0)
    const keys = wrapper.vm.allAvailableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('hostName')
  })

  it('fetchData calls searchComputerApi', async () => {
    searchComputerApi.mockResolvedValueOnce({
      items: [{ id: 1, remoteOfficeId: 5, pollerId: 3 }],
      total: 1,
    })
    const wrapper = createWrapper()
    await wrapper.vm.fetchData(25, 0, '-createdTime')
    expect(searchComputerApi).toHaveBeenCalledWith({}, null, 25, 0, '-createdTime')
  })

  it('updateItem resolves immediately', async () => {
    const wrapper = createWrapper()
    const result = await wrapper.vm.updateItem()
    expect(result).toBeUndefined()
  })

  it('handleItemSelected navigates to view', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleItemSelected({ id: 42 })
    expect(mockRouter.push).toHaveBeenCalled()
  })

  it('handleSearchChange calls refreshList', () => {
    const wrapper = createWrapper()
    const refreshList = vi.fn()
    wrapper.vm.handleSearchChange({}, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('calls getAgentSettingApi on mount', async () => {
    createWrapper()
    // onMounted is async, need to wait
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(getAgentSettingApi).toHaveBeenCalled()
  })

  it('isArchivedQualExistFn is a function', () => {
    const wrapper = createWrapper()
    expect(typeof wrapper.vm.isArchivedQualExistFn).toBe('function')
  })

  it('defaultSelectedColumns returns column keys', () => {
    const wrapper = createWrapper()
    // columns start empty, so default is []
    expect(Array.isArray(wrapper.vm.defaultSelectedColumns)).toBe(true)
  })

  it('selectable defaults to true', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('selectable')).toBe(true)
  })

  it('uses dashboardModuleName when provided', () => {
    const wrapper = createWrapper({ dashboardModuleName: 'packages_computers' })
    expect(wrapper.vm.moduleName).toBe('packages_computers')
  })

  it('getSupportedData calls getExportAvailableColumnsApi', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper()
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalled()
  })

  it('handleExportSubmit calls exportDataApi', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper()
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'excel',
      enabled: false,
      columns: ['name'],
    })
    expect(exportDataApi).toHaveBeenCalled()
  })

  it('handleDownload calls downloadApi', async () => {
    const { downloadApi } = await import('@modules/reports/reports-api')
    const wrapper = createWrapper()
    await wrapper.vm.handleDownload({
      exportFormat: 'csv',
      enabled: false,
    })
    expect(downloadApi).toHaveBeenCalled()
  })

  it('updateColumnPreferences calls preference update', async () => {
    const wrapper = createWrapper()
    const refresh = vi.fn()
    const { usePreferenceMethods } = await import('@state/preference/helpers')
    const mockUpdate = vi.fn().mockResolvedValue({})
    usePreferenceMethods.mockReturnValue({ updateModulePreference: mockUpdate })
    // Re-create to use new mock
    const wrapper2 = createWrapper()
    await wrapper2.vm.updateColumnPreferences([{ key: 'name' }], refresh)
  })

  // ── Gap coverage tests ──
  it('fetchData fetches remote offices and pollers when items have ids', async () => {
    const { getRemoteOfficesApi } =
      await import('@modules/patch-management/api/remote-office-api.js')
    const { getDiscoverPollerConfigApi } =
      await import('@modules/asset-management/api/discovery-agents-api')
    searchComputerApi.mockResolvedValueOnce({
      items: [{ id: 1, remoteOfficeId: 5, pollerId: 3 }],
      total: 1,
    })
    getRemoteOfficesApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'RO' }] })
    getDiscoverPollerConfigApi.mockResolvedValueOnce({ items: [{ id: 3, name: 'P' }] })
    const wrapper = createWrapper()
    await wrapper.vm.fetchData(25, 0, 'createdTime')
    await new Promise((r) => setTimeout(r, 0))
    expect(getRemoteOfficesApi).toHaveBeenCalled()
    expect(getDiscoverPollerConfigApi).toHaveBeenCalled()
  })

  it('handleNewItemsReceived calls setListIds when method exists', async () => {
    const setListIdsSpy = vi.fn()
    const { usePageMethods } = await import('@state/page/helpers')
    usePageMethods.mockReturnValueOnce({
      fetchPage: vi.fn().mockResolvedValue({}),
      patch_computersSetListIds: setListIdsSpy,
    })
    const wrapper = createWrapper()
    wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])
    expect(setListIdsSpy).toHaveBeenCalledWith([1, 2])
  })

  it('fetchData calls SetPageData when method exists', async () => {
    const setPageDataSpy = vi.fn()
    const { usePageMethods } = await import('@state/page/helpers')
    usePageMethods.mockReturnValueOnce({
      fetchPage: vi.fn().mockResolvedValue({}),
      patch_computersSetPageData: setPageDataSpy,
    })
    searchComputerApi.mockResolvedValueOnce({ items: [], total: 0 })
    const wrapper = createWrapper()
    await wrapper.vm.fetchData(25, 0, 'createdTime')
    expect(setPageDataSpy).toHaveBeenCalledWith({ current: 1 })
  })

  it('onMounted selects search when route has qualification param', async () => {
    const { useRoute } = await import('vue-router')
    useRoute.mockReturnValueOnce({
      params: { configType: 'patch_computers', qualification: 'unhealthy' },
    })
    const selectSpy = vi.fn()
    const { usePageMethods } = await import('@state/page/helpers')
    usePageMethods.mockReturnValueOnce({
      fetchPage: vi.fn().mockResolvedValue({}),
      patch_computersSelectSearch: selectSpy,
    })
    const { usePageComputed } = await import('@state/page/helpers')
    usePageComputed.mockReturnValueOnce({
      patch_computersSearches: () => [{ systemName: 'Unhealthy', id: 7 }],
    })
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(selectSpy).toHaveBeenCalledWith({ systemName: 'Unhealthy', id: 7 })
  })

  it('onMounted restores currentPage from agentPageData', async () => {
    const { usePageComputed } = await import('@state/page/helpers')
    usePageComputed.mockReturnValueOnce({
      patch_computersPageData: () => ({ current: 5 }),
    })
    const wrapper = createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.currentPage).toBe(5)
  })

  it('handleExportSubmit uses protectedPassword when enabled', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper()
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'secret',
      columns: ['name', 'hostName'],
    })
    const call = exportDataApi.mock.calls[0][0]
    expect(call.attachmentPassword).toBe('enc_secret')
    expect(call.columns).toHaveLength(2)
  })

  // TFS-47544: endpoint export must offer endpoint columns, not agent columns
  it('getSupportedData uses endpoint_view for PATCH_COMPUTERS module', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper()
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('patch', {
      patchType: 'endpoint_view',
    })
    expect(getExportAvailableColumnsApi).not.toHaveBeenCalledWith('patch', { patchType: 'agent' })
  })

  it('getSupportedData uses endpoint_view for VULN_ENDPOINT_SCOPE module', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper({ dashboardModuleName: 'endpoint_scope' })
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('patch', {
      patchType: 'endpoint_view',
    })
  })

  it('getSupportedData uses endpoint_view for PACKAGES_COMPUTERS module', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper({ dashboardModuleName: 'packages_computers' })
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('patch', {
      patchType: 'endpoint_view',
    })
    expect(getExportAvailableColumnsApi).not.toHaveBeenCalledWith('patch', {
      patchType: 'packages_computers',
    })
  })

  it('getSupportedData passes moduleName through for other modules', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper({ dashboardModuleName: 'computer' })
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('patch', { patchType: 'computer' })
  })

  // TFS-47544: export must be submitted against the model its columns were fetched from
  it.each(['patch_computers', 'packages_computers', 'endpoint_scope'])(
    'handleExportSubmit sends model endpoint_view for %s',
    async (moduleName) => {
      const { exportDataApi } = await import('@modules/ticket/ticket-api')
      const wrapper = createWrapper({ dashboardModuleName: moduleName })
      await wrapper.vm.handleExportSubmit({
        exportFormat: 'csv',
        enabled: false,
        columns: ['hostName', 'ipAddress'],
      })
      const call = exportDataApi.mock.calls[0][0]
      expect(call.model).toBe('endpoint_view')
      expect(call.columns).toEqual([
        { propKey: 'hostName', orderNumber: 1 },
        { propKey: 'ipAddress', orderNumber: 2 },
      ])
    }
  )

  it('handleExportSubmit keeps model patch for other modules', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper({ dashboardModuleName: 'computer' })
    await wrapper.vm.handleExportSubmit({ exportFormat: 'csv', enabled: false, columns: ['name'] })
    expect(exportDataApi.mock.calls[0][0].model).toBe('patch')
  })

  // TFS-49307: server derives the export report model from patchType; agentType left it null
  it.each([
    ['patch_computers', 'endpoint_view'],
    ['packages_computers', 'endpoint_view'],
    ['endpoint_scope', 'endpoint_view'],
    ['computer', 'patch'],
  ])('handleExportSubmit sends patchType matching the export model for %s', async (mod, model) => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = createWrapper({ dashboardModuleName: mod })
    await wrapper.vm.handleExportSubmit({ exportFormat: 'csv', enabled: false, columns: ['name'] })
    const call = exportDataApi.mock.calls[0][0]
    expect(call.model).toBe(model)
    expect(call.reportDetailRest).toEqual({ type: 'PatchReportDetailRest', patchType: model })
  })

  // TFS-49307: download model + patchType=endpoint_view let the server scope the file to in-scope endpoints
  it.each(['endpoint_scope', 'patch_computers', 'packages_computers'])(
    'handleDownload sends model and patchType endpoint_view for %s',
    async (mod) => {
      const { downloadApi } = await import('@modules/reports/reports-api')
      const wrapper = createWrapper({ dashboardModuleName: mod })
      await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false })
      const [downloadModule, call] = downloadApi.mock.calls[0]
      expect(downloadModule).toBe(mod)
      expect(call.model).toBe('endpoint_view')
      expect(call.reportDetailRest).toEqual({
        type: 'PatchReportDetailRest',
        patchType: 'endpoint_view',
      })
    }
  )

  it('handleDownload keeps the module model and sends no reportDetailRest for the computer module', async () => {
    const { downloadApi } = await import('@modules/reports/reports-api')
    const wrapper = createWrapper({ dashboardModuleName: 'computer' })
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false })
    const call = downloadApi.mock.calls[0][1]
    expect(call.model).toBe('computer')
    expect(call.reportDetailRest).toBeUndefined()
  })

  it('export qualification uses the evaluated search criteria', async () => {
    const { usePageComputed } = await import('@state/page/helpers')
    const { transformSearchCriteriasForServer } = await import('@data/search')
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const criteria = [{ paramName: 'hostName' }]
    const hostQual = { type: 'FlatQualificationRest', quals: [{ key: 'hostName' }] }
    usePageComputed.mockReturnValueOnce({ patch_computersSearchCriterias: () => criteria })
    transformSearchCriteriasForServer.mockReturnValue(hostQual)
    const wrapper = createWrapper()
    await wrapper.vm.handleExportSubmit({ exportFormat: 'csv', enabled: false, columns: ['name'] })
    expect(transformSearchCriteriasForServer).toHaveBeenLastCalledWith('agent', criteria)
    expect(exportDataApi.mock.calls[0][0].qualification).toEqual(hostQual)
    transformSearchCriteriasForServer.mockReturnValue(null)
  })

  it('download keeps a KPI drill-down qualification as-is', async () => {
    const { downloadApi } = await import('@modules/reports/reports-api')
    const kpiQual = { type: 'BinaryQualificationRest', left: {}, right: {} }
    const wrapper = createWrapper({
      dashboardModuleName: 'patch_computers',
      defaultQualifications: kpiQual,
    })
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false })
    expect(downloadApi.mock.calls[0][1].qualification).toEqual(kpiQual)
  })

  it('searchCriterias computed reads from page getter (function form)', async () => {
    const { usePageComputed } = await import('@state/page/helpers')
    usePageComputed.mockReturnValueOnce({
      patch_computersSearchCriterias: () => [{ field: 'name' }],
    })
    const wrapper = createWrapper()
    expect(wrapper.vm.searchCriterias).toEqual([{ field: 'name' }])
  })

  it('isSearchDirty computed reads from page getter', async () => {
    const { usePageComputed } = await import('@state/page/helpers')
    usePageComputed.mockReturnValueOnce({
      patch_computersSearchDirty: () => true,
    })
    const wrapper = createWrapper()
    expect(wrapper.vm.isSearchDirty).toBe(true)
  })

  it('currentSelectedSearch returns getter result when function', async () => {
    const { usePageComputed } = await import('@state/page/helpers')
    usePageComputed.mockReturnValueOnce({
      patch_computersSelectedSearch: () => ({ id: 1, qualifications: {} }),
    })
    const wrapper = createWrapper()
    expect(wrapper.vm.currentSelectedSearch).toEqual({ id: 1, qualifications: {} })
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors ref', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleBulkUpdateErrors([{ msg: 'fail' }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ msg: 'fail' }])
  })
})

describe('computer list — saved page restore (TFS-43166)', () => {
  beforeEach(() => {
    savedPageData.value = {}
  })

  const mount = () => shallowMount(ListPage, { props: {} })

  it('starts on page 1 when nothing is stored', () => {
    expect(mount().vm.currentPage).toBe(1)
  })

  // Recording the prop at the CHILD's mount is what discriminates old from new:
  // shallowMount runs the parent's onMounted synchronously, so asserting
  // wrapper.vm.currentPage passes on the buggy code too — just too late for the
  // child, which had already fetched offset 0.
  const pageSeenByChildAtMount = () => {
    const seen = []
    const RecordingContainer = {
      name: 'FlotoCrudContainer',
      props: { page: { type: Number, default: undefined } },
      template: '<div />',
      mounted() {
        seen.push(this.page)
      },
    }
    shallowMount(ListPage, {
      props: {},
      global: { stubs: { FlotoCrudContainer: RecordingContainer } },
    })
    return seen
  }

  it('hands the restored page to the child before the child mounts', () => {
    savedPageData.value = { current: 8 }

    expect(pageSeenByChildAtMount()).toEqual([8])
  })

  it('falls back to page 1 when the stored object has no current value', () => {
    savedPageData.value = { somethingElse: true }

    expect(mount().vm.currentPage).toBe(1)
  })
})

describe('ComputerListPage — v-model bindings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    useRouter.mockReturnValue({ push: vi.fn() })
  })

  // ColumnSelector sits two scoped slots deep (FlotoCrudContainer #add-controls →
  // FlotoPageHeader #after-title); the global stubs render only default slots.
  const mountWithHeader = () =>
    mount(ListPage, {
      props: {},
      global: {
        stubs: {
          AutoRefreshProvider: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot name="add-controls" :refreshList="() => {}" :items="[]" :sortedColumn="{}" /></div>',
          },
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
        },
      },
    })

  it('ColumnSelector: update:modelValue writes columns and re-derives defaultSelectedColumns', async () => {
    const wrapper = mountWithHeader()
    await wrapper.vm.$nextTick()
    const selector = wrapper.findComponent({ name: 'ColumnSelector' })
    expect(selector.exists()).toBe(true)

    await selector.vm.$emit('update:modelValue', [{ key: 'name' }, { key: 'ipAddress' }])
    expect(wrapper.vm.columns).toEqual([{ key: 'name' }, { key: 'ipAddress' }])
    expect(wrapper.vm.defaultSelectedColumns).toEqual(['name', 'ipAddress'])
  })

  it('ColumnSelector receives the current columns as its modelValue', async () => {
    const wrapper = mountWithHeader()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ColumnSelector' }).props('modelValue')).toEqual(
      wrapper.vm.columns
    )
  })
})

describe('ComputerListPage — search bar visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    useRouter.mockReturnValue({ push: vi.fn() })
  })

  const mountWithControls = (props = {}) =>
    mount(ListPage, {
      props,
      global: {
        stubs: {
          AutoRefreshProvider: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template:
              '<div><slot name="add-controls" :refreshList="() => {}" :items="[]" :sortedColumn="{}" /></div>',
          },
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div class="search-bar-stub" />' },
        },
      },
    })

  it('shows the search bar on the standalone list', async () => {
    const wrapper = mountWithControls()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(true)
  })

  it('hides the search bar when opened from a dashboard KPI/widget', async () => {
    const wrapper = mountWithControls({
      dashboardModuleName: 'patch_computers',
      searchTitle: 'Endpoints : Online',
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
  })
})
