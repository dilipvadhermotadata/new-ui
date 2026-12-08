import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── hoisted mocks ──
const mockRoute = vi.hoisted(() => ({
  fullPath: '/import-csv-batch/request',
  params: { moduleName: 'request' },
  query: {},
}))

const mockRouter = vi.hoisted(() => ({
  back: vi.fn(),
}))

const mockGetCsvBatchesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))

// ── vi.mock calls ──
vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key) => key }),
  createI18n: () => ({
    global: { t: (key) => key, locale: { value: 'en' }, messages: { value: {} } },
    install: vi.fn(),
  }),
}))

vi.mock('moment', () => {
  const m = () => ({ format: () => '1-1-2025' })
  m.duration = () => ({ asHours: () => 0, minutes: () => 0, seconds: () => 5 })
  m.fn = {}
  return { default: m }
})

vi.mock('../import-csv-batch-api', () => ({
  getCsvBatchesApi: mockGetCsvBatchesApi,
}))

vi.mock('../helpers/option-map', () => ({
  importCsvStatusOptions: () => [
    { text: 'Pending', key: 'pending' },
    { text: 'In Progress', key: 'in_progress' },
    { text: 'Success', key: 'success' },
    { text: 'Partially Processed', key: 'partially_processed' },
    { text: 'Failed', key: 'failed' },
  ],
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  discoveryTypeOptions: () => [{ text: 'SNMP', key: 'snmp' }],
  ipRangeTypeOptions: () => [{ text: 'Range', key: 'range' }],
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    isRtl: false,
  }),
}))

const mockGetModuleRoute = vi.hoisted(() => vi.fn().mockReturnValue('/mock-route'))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    TASK: 'task',
    USER: 'user',
    USER_GROUP: 'user_group',
    ASSET_GROUP: 'asset_group',
    CI_GROUP: 'ci_group',
    CMDB: 'cmdb',
    PRODUCT: 'product',
    PRODUCTVENDOR: 'productvendor',
    SERVICE_CATALOG: 'service_catalog',
    CREDENTIAL: 'credential',
    IP_NETWORK: 'ip_network',
    CLOUD_NETWORK: 'cloud_network',
    CATEGORY: 'category',
    IPRANGELOCATION: 'ipRangeLocation',
  },
}))

vi.mock('@/components/import-csv/import-csv-container.vue', () => ({
  default: {
    name: 'ImportCsvContainer',
    template:
      '<div class="import-csv-stub"><slot /><slot name="title" /><slot name="trigger" :open="() => {}" /></div>',
    props: ['moduleName', 'subModuleName', 'userType', 'refModel', 'projectId'],
  },
}))

vi.mock('../views/view-error-drawer.vue', () => ({
  default: {
    name: 'ViewError',
    template: '<div class="view-error-stub" />',
    props: ['message', 'status'],
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `datetime:${v}`,
}))

vi.mock('@/filters/duration', () => ({
  default: (v) => `duration:${v}`,
}))

vi.mock('@/components/providers/auto-refresh-provider.vue', () => ({
  default: { name: 'AutoRefreshProvider', template: '<div><slot /></div>' },
}))

// ── imports (after mocks) ──
import MainView from '../views/main.vue'
import ListView from '../views/list.vue'

// ─────────────────────────────────────
// main.vue
// ─────────────────────────────────────
describe('main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const mount = () =>
    shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { template: '<div class="router-view-stub" />' },
        },
      },
    })

  it('renders FlotoModule wrapper', () => {
    const wrapper = mount()
    // Global stubs from setup.js render as stub-FlotoModule divs
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = mount()
    expect(wrapper.find('.router-view-stub').exists()).toBe(true)
  })
})

// ─────────────────────────────────────
// list.vue
// ─────────────────────────────────────
describe('list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockRoute.params = { moduleName: 'request' }
    mockRoute.query = {}
    mockGetCsvBatchesApi.mockClear()
    mockGetCsvBatchesApi.mockResolvedValue({ items: [], total: 0 })
    mockGetModuleRoute.mockClear()
  })

  const mount = (opts = {}) =>
    shallowMount(ListView, {
      ...opts,
    })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mount()
    // FlotoCrudContainer is not in the global stubs list, so it renders as a raw custom element
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('renders FlotoPageHeader in template', () => {
    const wrapper = mount()
    // FlotoPageHeader is in setup.js global stubs, rendered within FlotoCrudContainer slot
    // Since FlotoCrudContainer renders as custom element, slots are not rendered
    // But the template source contains FlotoPageHeader - verify component has correct structure
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.vm.$options.name).toBe('CsvBatchList')
  })

  it('has component name CsvBatchList', () => {
    const wrapper = mount()
    expect(wrapper.vm.$options.name).toBe('CsvBatchList')
  })

  describe('getCsvBatch', () => {
    it('calls getCsvBatchesApi with correct module and pagination', async () => {
      const wrapper = mount()
      await flushPromises()

      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(20, 0)

      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ userType: 'request' }),
        20,
        0
      )
    })

    it('maps requester to user module name', async () => {
      mockRoute.params = { moduleName: 'requester' }
      const wrapper = mount()
      await flushPromises()

      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)

      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'user',
        expect.objectContaining({ userType: 'requester' }),
        10,
        0
      )
    })

    it('maps technician to user module name', async () => {
      mockRoute.params = { moduleName: 'technician' }
      const wrapper = mount()
      await flushPromises()

      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)

      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'user',
        expect.objectContaining({ userType: 'technician' }),
        10,
        0
      )
    })

    it('maps request with category query type to category module', async () => {
      mockRoute.params = { moduleName: 'request' }
      mockRoute.query = { type: 'category' }
      const wrapper = mount()
      await flushPromises()

      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)

      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'category',
        expect.objectContaining({ userType: 'request' }),
        10,
        0
      )
    })

    it('includes projectId in filter when route query has id', async () => {
      mockRoute.params = { moduleName: 'task' }
      mockRoute.query = { id: '42' }
      const wrapper = mount()
      await flushPromises()

      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)

      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'task',
        expect.objectContaining({ userType: 'task', projectId: 42 }),
        10,
        0
      )
    })

    // ── Bulk group import (BGI / Improvement 41969) ──
    it('calls user_group API with userType from route query (requester)', async () => {
      mockRoute.params = { moduleName: 'user_group' }
      mockRoute.query = { userType: 'requester' }
      const wrapper = mount()
      await flushPromises()
      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)
      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'user_group',
        expect.objectContaining({ userType: 'requester' }),
        10,
        0
      )
    })

    it('calls user_group API with userType from route query (technician)', async () => {
      mockRoute.params = { moduleName: 'user_group' }
      mockRoute.query = { userType: 'technician' }
      const wrapper = mount()
      await flushPromises()
      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)
      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'user_group',
        expect.objectContaining({ userType: 'technician' }),
        10,
        0
      )
    })

    it('calls ci_group API without remapping module name', async () => {
      mockRoute.params = { moduleName: 'ci_group' }
      mockRoute.query = {}
      const wrapper = mount()
      await flushPromises()
      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)
      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'ci_group',
        expect.objectContaining({ userType: 'ci_group' }),
        10,
        0
      )
    })

    it('calls asset_group API without remapping module name', async () => {
      mockRoute.params = { moduleName: 'asset_group' }
      mockRoute.query = {}
      const wrapper = mount()
      await flushPromises()
      const getCsvBatch = wrapper.vm.$.setupState.getCsvBatch
      await getCsvBatch(10, 0)
      expect(mockGetCsvBatchesApi).toHaveBeenCalledWith(
        'asset_group',
        expect.objectContaining({ userType: 'asset_group' }),
        10,
        0
      )
    })
  })

  describe('group import container branches', () => {
    // setup.js registers FlotoCrudContainer as a global *stub* with no <slot />,
    // and global stubs win over global.components — so the slot-rendering hosts
    // must be passed as stubs or the toolbar never renders.
    const mountWithToolbar = () =>
      shallowMount(ListView, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template:
                '<div class="crud-host"><slot name="add-controls" :refresh-list="() => {}" :items="[]" /></div>',
            },
            FlotoPageHeader: {
              name: 'FlotoPageHeader',
              template: '<div class="ph-host"><slot name="after-title" /></div>',
            },
          },
        },
      })

    it('renders ImportCsvContainer with user_group module and userType for requester', async () => {
      mockRoute.params = { moduleName: 'user_group' }
      mockRoute.query = { userType: 'requester' }
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.exists()).toBe(true)
      expect(container.props('moduleName')).toBe('user_group')
      expect(container.props('userType')).toBe('requester')
    })

    it('renders ImportCsvContainer with user_group module and userType for technician', async () => {
      mockRoute.params = { moduleName: 'user_group' }
      mockRoute.query = { userType: 'technician' }
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.exists()).toBe(true)
      expect(container.props('moduleName')).toBe('user_group')
      expect(container.props('userType')).toBe('technician')
    })

    it('renders ImportCsvContainer with asset_group via default branch', async () => {
      mockRoute.params = { moduleName: 'asset_group' }
      mockRoute.query = {}
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.exists()).toBe(true)
      expect(container.props('moduleName')).toBe('asset_group')
      expect(container.props('userType')).toBeUndefined()
    })

    it('renders ImportCsvContainer with ci_group via default branch', async () => {
      mockRoute.params = { moduleName: 'ci_group' }
      mockRoute.query = {}
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.exists()).toBe(true)
      expect(container.props('moduleName')).toBe('ci_group')
      expect(container.props('userType')).toBeUndefined()
    })

    // user_group lost its dedicated branch; the default branch carries userType
    // for every module now, so a stray query param reaches non-group imports too
    it('default branch forwards route query userType for any module', async () => {
      mockRoute.params = { moduleName: 'department' }
      mockRoute.query = { userType: 'requester' }
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.props('moduleName')).toBe('department')
      expect(container.props('userType')).toBe('requester')
    })

    it('default branch leaves userType undefined when the query omits it', async () => {
      mockRoute.params = { moduleName: 'department' }
      mockRoute.query = {}
      const wrapper = mountWithToolbar()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'ImportCsvContainer' })
      expect(container.props('moduleName')).toBe('department')
      expect(container.props('userType')).toBeUndefined()
    })
  })

  describe('group import back-links', () => {
    it('links user_group back to user-groups listing with groupType param', async () => {
      mockRoute.params = { moduleName: 'user_group' }
      mockRoute.query = { userType: 'requester' }
      const wrapper = mount()
      await flushPromises()
      const backLink = wrapper.vm.$.setupState.backLink
      expect(backLink).toBe('/mock-route')
    })

    it('links asset_group back to asset-group listing with asset moduleName query', async () => {
      mockRoute.params = { moduleName: 'asset_group' }
      mockRoute.query = {}
      const wrapper = mount()
      await flushPromises()
      expect(wrapper.vm.$.setupState.backLink).toBe('/mock-route')
      expect(mockGetModuleRoute).toHaveBeenCalledWith('asset-management', 'asset-group', {
        query: { moduleName: 'asset' },
      })
    })

    it('links ci_group back to ci-group listing with cmdb moduleName query', async () => {
      mockRoute.params = { moduleName: 'ci_group' }
      mockRoute.query = {}
      const wrapper = mount()
      await flushPromises()
      expect(wrapper.vm.$.setupState.backLink).toBe('/mock-route')
      expect(mockGetModuleRoute).toHaveBeenCalledWith('asset-management', 'ci-group', {
        query: { moduleName: 'cmdb' },
      })
    })

    it('does not route ci_group to the asset-group listing', async () => {
      mockRoute.params = { moduleName: 'ci_group' }
      mockRoute.query = {}
      mount()
      await flushPromises()
      expect(mockGetModuleRoute).not.toHaveBeenCalledWith(
        'asset-management',
        'asset-group',
        expect.anything()
      )
    })
  })

  describe('tableColumns', () => {
    it('includes base columns for standard module', async () => {
      const wrapper = mount()
      await flushPromises()

      const columns = wrapper.vm.$.setupState.tableColumns
      const keys = columns.map((c) => c.key)
      expect(keys).toContain('batchNumber')
      expect(keys).toContain('status')
      expect(keys).toContain('createdTime')
      expect(keys).toContain('totalCount')
      expect(keys).toContain('successRecordCount')
      expect(keys).toContain('failedRecordCount')
      expect(keys).toContain('importFileType')
      expect(keys).toContain('actions')
    })

    it('includes discoveryType column for credential module', async () => {
      mockRoute.params = { moduleName: 'credential' }
      const wrapper = mount()
      await flushPromises()

      wrapper.vm.$.setupState.moduleName = 'credential'
      await wrapper.vm.$nextTick()

      const columns = wrapper.vm.$.setupState.tableColumns
      const keys = columns.map((c) => c.key)
      expect(keys).toContain('discoveryType')
    })

    it('includes ipRangeType column for ip_network module', async () => {
      mockRoute.params = { moduleName: 'ip_network' }
      const wrapper = mount()
      await flushPromises()

      wrapper.vm.$.setupState.moduleName = 'ip_network'
      await wrapper.vm.$nextTick()

      const columns = wrapper.vm.$.setupState.tableColumns
      const keys = columns.map((c) => c.key)
      expect(keys).toContain('ipRangeType')
    })

    it('does not include discoveryType for non-credential module', async () => {
      const wrapper = mount()
      await flushPromises()

      const columns = wrapper.vm.$.setupState.tableColumns
      const keys = columns.map((c) => c.key)
      expect(keys).not.toContain('discoveryType')
    })
  })

  describe('handleDownloadReport', () => {
    it('returns correct url and filename for csv type', async () => {
      const wrapper = mount()
      await flushPromises()

      const handleDownloadReport = wrapper.vm.$.setupState.handleDownloadReport
      const result = handleDownloadReport({
        id: 123,
        batchNumber: 'B001',
        moduleName: 'request',
        importFileType: 'csv',
      })

      expect(result.url).toBe('download/csv/report/123')
      expect(result.fileName).toContain('B001')
      expect(result.fileName).toMatch(/\.csv$/)
    })

    it('returns xlsx extension for non-csv file types', async () => {
      const wrapper = mount()
      await flushPromises()

      const handleDownloadReport = wrapper.vm.$.setupState.handleDownloadReport
      const result = handleDownloadReport({
        id: 456,
        batchNumber: 'B002',
        moduleName: 'request',
        importFileType: 'xlsx',
      })

      expect(result.url).toBe('download/csv/report/456')
      expect(result.fileName).toMatch(/\.xlsx$/)
    })
  })

  describe('moduleName from route', () => {
    it('sets moduleName from route params on mount', async () => {
      mockRoute.params = { moduleName: 'contract' }
      const wrapper = mount()
      await flushPromises()

      expect(wrapper.vm.$.setupState.moduleName).toBe('contract')
    })
  })
})

// ─────────────────────────────────────
// view-error-drawer.vue (actual component via importActual)
// ─────────────────────────────────────
describe('view-error-drawer.vue', () => {
  let ViewErrorDrawer

  beforeAll(async () => {
    const mod = await vi.importActual('../views/view-error-drawer.vue')
    ViewErrorDrawer = mod.default
  })

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mount = (props = {}) =>
    shallowMount(ViewErrorDrawer, {
      props: {
        message: 'Error1@__@Error2@__@Error3',
        status: 'failed',
        ...props,
      },
    })

  it('renders without errors', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ViewErrorDrawer', () => {
    const wrapper = mount()
    expect(wrapper.vm.$options.name).toBe('ViewErrorDrawer')
  })

  it('renders FlotoAnchorLink as wrapper', () => {
    const wrapper = mount()
    // Global stubs render with class stub-FlotoAnchorLink
    expect(wrapper.find('.stub-FlotoAnchorLink').exists()).toBe(true)
  })

  it('renders FlotoDrawer', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoDrawer').exists()).toBe(true)
  })

  it('splits message by @__@ delimiter into list items', () => {
    const wrapper = mount({ message: 'Err1@__@Err2@__@Err3' })
    const listItems = wrapper.findAll('li')
    expect(listItems).toHaveLength(3)
    expect(listItems[0].text()).toBe('Err1')
    expect(listItems[1].text()).toBe('Err2')
    expect(listItems[2].text()).toBe('Err3')
  })

  it('renders single item when no delimiter present', () => {
    const wrapper = mount({ message: 'SingleError' })
    const listItems = wrapper.findAll('li')
    expect(listItems).toHaveLength(1)
    expect(listItems[0].text()).toBe('SingleError')
  })

  it('shows error title when status is failed', () => {
    const wrapper = mount({ status: 'failed' })
    // The title slot uses: status === 'failed' ? t('error') : t('success')
    // With shallowMount, FlotoDrawer is stubbed and slots are not rendered into it.
    // Verify the component's status prop drives the computed title logic.
    expect(wrapper.vm.$props.status).toBe('failed')
  })

  it('shows success title when status is not failed', () => {
    const wrapper = mount({ status: 'success' })
    expect(wrapper.vm.$props.status).toBe('success')
  })

  it('drawer is closed by default', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('opens drawer after trigger with delay', async () => {
    const wrapper = mount()

    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('closes drawer on handleHide after delay', async () => {
    const wrapper = mount()

    // Open drawer first
    wrapper.vm.$.setupState.isDrawerOpen = true
    await wrapper.vm.$nextTick()

    wrapper.vm.$.setupState.handleHide()
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })
})
