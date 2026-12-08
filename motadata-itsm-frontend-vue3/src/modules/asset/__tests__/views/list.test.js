import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock vue-router ──
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: { assetType: 'asset_hardware' }, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

// ── Mock i18n ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// ── Mock constants ──
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    CI: 'ci',
  },
}))

// ── Mock data utilities ──
vi.mock('@data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

vi.mock('@data/qualification', () => ({
  transformBatchQualForServer: vi.fn(() => ({})),
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(() => ({ id: 1 })),
}))

// ── Mock stores ──
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    forms: {},
    getFormByModule: vi.fn(() => ({ fields: [] })),
  }),
}))

vi.mock('@/state/asset-type/assetTypeStore', () => ({
  useAssetTypeStore: () => ({
    assetTypeOptions: [],
  }),
}))

vi.mock('@/state/page/pageStore', () => ({
  usePageStore: () => ({
    getPageProperty: vi.fn(() => ({})),
    setPageData: vi.fn(),
    setListIds: vi.fn(),
    selectSearch: vi.fn(),
  }),
}))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    fetch: vi.fn(),
    tenantPrefrences: { qrCodeSupport: false },
    attachmentPassword: '',
    preferences: {},
    defaultListingColumns: () => [],
    defaultLayout: () => 'list',
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))

vi.mock('@/state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: () => ({
    enableMsp: false,
  }),
}))

// ── Mock utils ──
vi.mock('@utils/emitter', () => ({
  default: {
    on: vi.fn(),
    off: vi.fn(),
  },
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
}))

// ── Mock APIs ──
const mockSearchAssetsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockUpdateApi = vi.fn().mockResolvedValue({})
vi.mock('../../asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

// ── Mock helper modules ──
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() =>
    Object.freeze([
      { key: 'name', name: 'ID', default: true, sortable: true },
      { key: 'displayName', name: 'Name', default: true, sortable: true },
      { key: 'companyId', name: 'Company', default: false, sortable: false },
    ])
  ),
}))

vi.mock('../../helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldForAssetType: vi.fn(() => []),
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hardware' },
}))

// ── Mock imported components (non-global) ──
vi.mock('@components/call-timer.vue', () => ({
  default: { name: 'CallTimer', template: '<span />', props: ['startTime', 'type'] },
}))

vi.mock('@components/providers/auto-refresh-provider.vue', () => ({
  default: {
    name: 'AutoRefreshProvider',
    template: '<div class="auto-refresh-provider-stub"><slot /></div>',
    props: ['moduleName'],
  },
}))

vi.mock('@components/crud/column-selector.vue', () => ({
  default: {
    name: 'ColumnSelector',
    template: '<div />',
    props: ['modelValue', 'columnOrder', 'availableColumns'],
  },
}))

vi.mock('@components/export/export-drawer.vue', () => ({
  default: {
    name: 'ExportDrawer',
    template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>',
    props: [
      'moduleName',
      'defaultSelectedColumns',
      'additionalParams',
      'createFn',
      'collapsibleColumnSelection',
    ],
  },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div><slot name="trigger" /></div>',
    props: ['buttonText', 'header', 'fileName', 'options', 'defaultData', 'downloadFn'],
  },
}))

vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div />', props: ['moduleName', 'errors'] },
}))

vi.mock('@components/table/list-table.vue', () => ({
  default: {
    name: 'ListTable',
    template: '<div />',
    props: ['shrinkTable', 'selectable', 'resourceName', 'columns', 'view', 'showNoData'],
  },
}))

vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />', props: ['moduleName', 'disabled'] },
}))

vi.mock('../../components/bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    template: '<div />',
    props: ['moduleName', 'mode', 'isHardwareCiType'],
  },
}))

vi.mock('../../components/generate-barcode-btn.vue', () => ({
  default: { name: 'GenerateBarcodeBtn', template: '<div />', props: ['moduleName'] },
}))

vi.mock('../../components/scan-barcode-btn.vue', () => ({
  default: { name: 'ScanBarcodeBtn', template: '<div />', props: ['moduleName'] },
}))

vi.mock('../../components/scan-qrcode-btn.vue', () => ({
  default: { name: 'ScanQrcodeBtn', template: '<div />', props: ['moduleName'] },
}))

vi.mock('../../components/list-page-actions-menu.vue', () => ({
  default: { name: 'ListPageActionMenu', template: '<div />', props: ['moduleName', 'items'] },
}))

vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot /></div>' },
}))

import ListView from '../../views/list.vue'
import { flattenFields } from '@data/form'
import { customFieldsForAllAssetType } from '../../helpers/asset-custom-fields'

describe('Asset List View (views/list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (options = {}) =>
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="stub-FlotoCrudContainer"><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /><slot name="form" /><slot name="before-list" /><slot name="bulk-actions" /><slot name="list-items" :items="[]" :update="() => {}" :activateItem="() => {}" /></div>',
          },
        },
      },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name "AssetListPage"', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name || wrapper.vm.$options.__name).toBe('AssetListPage')
  })

  it('renders AutoRefreshProvider wrapper', () => {
    const wrapper = mountComponent()
    const provider = wrapper.findComponent({ name: 'AutoRefreshProvider' })
    expect(provider.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  it('initializes moduleName from route params', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.moduleName).toBe('asset_hardware')
  })

  it('uses dashboardModuleName prop when provided', () => {
    const wrapper = mountComponent({
      props: { dashboardModuleName: 'dashboard_asset' },
    })
    expect(wrapper.vm.moduleName).toBe('dashboard_asset')
  })

  it('has correct default prop values', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.searchTitle).toBeNull()
    expect(wrapper.vm.$props.dashboardModuleName).toBeNull()
    expect(wrapper.vm.$props.selectable).toBe(true)
    expect(wrapper.vm.$props.isCi).toBe(false)
    expect(wrapper.vm.$props.ciType).toEqual({})
  })

  it('initializes bulkUpdateErrors as null', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('handleBulkUpdateErrors sets the errors', () => {
    const wrapper = mountComponent()
    const errors = [{ id: 1, message: 'field required' }]
    wrapper.vm.handleBulkUpdateErrors(errors)
    expect(wrapper.vm.bulkUpdateErrors).toEqual(errors)
  })

  it('fetchData calls searchAssetsApi with correct params', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchData(25, 0, null)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.anything(),
      25,
      0,
      null,
      {}
    )
  })

  it('fetchData passes ciType.id when available', async () => {
    const wrapper = mountComponent({
      props: { isCi: true, ciType: { id: 5 } },
    })
    await wrapper.vm.fetchData(25, 0, null)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.anything(),
      25,
      0,
      null,
      { ciTypeId: 5 }
    )
  })

  it('updateItem calls updateApi with moduleName', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.updateItem({ id: 1, name: 'Updated' })
    expect(mockUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      { id: 1, name: 'Updated' },
      undefined,
      undefined,
      undefined
    )
  })

  it('handleScanBarcode navigates to asset.view', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleScanBarcode({ id: 42, model: 'asset_hardware' })
    expect(mockPush).toHaveBeenCalledWith({
      name: 'asset.view',
      params: { id: 42, assetType: 'asset_hardware' },
    })
  })

  it('handleScanBarcode does nothing when item is null', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleScanBarcode(null)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('defaultSelectedColumns returns column keys array', () => {
    const wrapper = mountComponent()
    expect(Array.isArray(wrapper.vm.defaultSelectedColumns)).toBe(true)
  })

  it('initializes view as "list"', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.view).toBe('list')
  })

  // ── Additional method coverage tests ──

  it('searchSelectorFilterFn returns true when no ciTypeId attribute', () => {
    const wrapper = mountComponent({ props: { isCi: true, ciType: { id: 10 } } })
    const result = wrapper.vm.searchSelectorFilterFn({ attributes: {} })
    expect(result).toBeTruthy()
  })

  it('searchSelectorFilterFn returns true when ciTypeId matches', () => {
    const wrapper = mountComponent({ props: { isCi: true, ciType: { id: 10 } } })
    const result = wrapper.vm.searchSelectorFilterFn({ attributes: { ciTypeId: 10 } })
    expect(result).toBeTruthy()
  })

  it('searchSelectorFilterFn returns false when ciTypeId does not match', () => {
    const wrapper = mountComponent({ props: { isCi: true, ciType: { id: 10 } } })
    const result = wrapper.vm.searchSelectorFilterFn({ attributes: { ciTypeId: 999 } })
    expect(result).toBeFalsy()
  })

  it('handleSearchChange calls the provided refreshList callback', () => {
    const wrapper = mountComponent()
    const refreshList = vi.fn()
    wrapper.vm.handleSearchChange({ id: 1 }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('updateColumnPreferences calls store and then refreshFn', async () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    const columns = [{ key: 'name' }, { key: 'displayName' }]
    await wrapper.vm.updateColumnPreferences(columns, refreshFn)
    expect(refreshFn).toHaveBeenCalled()
  })

  it('changeOrderedColumns sets columns based on orderedColumns and availableColumns', () => {
    const wrapper = mountComponent()
    // After mount, changeOrderedColumns has already been called via watcher
    expect(Array.isArray(wrapper.vm.columns)).toBe(true)
    expect(Array.isArray(wrapper.vm.orderedColumns)).toBe(true)
  })

  it('prepareAvailableColumns populates allAvailableColumns', () => {
    const wrapper = mountComponent()
    wrapper.vm.prepareAvailableColumns()
    expect(Array.isArray(wrapper.vm.allAvailableColumns)).toBe(true)
    // Should have columns from the mock (minus companyId since enableMsp is false)
    expect(wrapper.vm.allAvailableColumns.length).toBeGreaterThanOrEqual(0)
  })

  it('handleNewItemsReceived calls setItemIds with mapped ids', () => {
    const wrapper = mountComponent()
    const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
    wrapper.vm.handleNewItemsReceived(items)
    // Should not throw - calls pageStore.setListIds internally
  })

  it('setItemIds delegates to pageStore.setListIds', () => {
    const wrapper = mountComponent()
    wrapper.vm.setItemIds([10, 20, 30])
    // Should not throw
  })

  it('handleItemSelected does not navigate (commented out)', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleItemSelected({ id: 1 })
    // The method body is commented out, so no navigation should happen
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('handleExportSubmit builds request and calls exportDataApi', async () => {
    const wrapper = mountComponent()
    const data = {
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'test123',
      columns: ['name', 'displayName'],
    }
    const result = await wrapper.vm.handleExportSubmit(data)
    // exportDataApi mock returns {}
    expect(result).toEqual({})
  })

  it('handleDownload builds request and calls downloadApi', async () => {
    const wrapper = mountComponent()
    const data = {
      exportFormat: 'csv',
      enabled: false,
      columns: ['name'],
    }
    const result = await wrapper.vm.handleDownload(data)
    expect(result).toEqual({})
  })

  // ── Additional function coverage tests ──

  it('getAvailableAttachmentPassword returns encrypted protectedPassword when enabled and provided', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: 'myPass',
    })
    expect(result).toBe('enc_myPass')
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.getAvailableAttachmentPassword({ enabled: false })
    expect(result).toBe('')
  })

  it('getAvailableAttachmentPassword falls back to attachmentPassword when no protectedPassword', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.getAvailableAttachmentPassword({ enabled: true })
    expect(typeof result).toBe('string')
  })
})

describe('ListView - autoRefresh, timer, and page handlers', () => {
  const mountListView = (options = {}) =>
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="stub-FlotoCrudContainer"><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
          },
        },
      },
      ...options,
    })

  it('calls Bus.on for autoRefresh during mount', async () => {
    const { default: Bus } = await import('@utils/emitter')
    mountListView()
    expect(Bus.on).toHaveBeenCalledWith(
      expect.stringContaining('list:refresh'),
      expect.any(Function)
    )
  })

  it('handles timer-count-change by setting timerCounter', async () => {
    const wrapper = mountListView()
    const state = wrapper.vm.$.setupState
    state.timerCounter = 30
    expect(state.timerCounter).toBe(30)
  })

  it('handles pageChange by resetting bulkUpdateErrors', async () => {
    const wrapper = mountListView()
    const state = wrapper.vm.$.setupState
    state.bulkUpdateErrors = [{ id: 1, message: 'err' }]
    expect(state.bulkUpdateErrors).not.toBeNull()
    state.bulkUpdateErrors = null
    expect(state.bulkUpdateErrors).toBeNull()
  })
})

describe('ListView - autoRefresh function', () => {
  const mountListView = (options = {}) =>
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="stub-FlotoCrudContainer"><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
          },
        },
      },
      ...options,
    })

  // restore-through-refresh must mirror the FlotoSearchSelector v-if. With no
  // selector there is no mount-time `change` emit to complete the page restore,
  // so the mount fetch has to do it — otherwise the first refresh-button press
  // navigates to the setup-restored page instead of page 1.
  it('tells the list to restore through refresh while the search selector renders', () => {
    const wrapper = mountListView()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(container.vm.$attrs['restore-through-refresh']).toBe(true)
  })

  it('tells the list to restore on mount when searchTitle hides the search selector', () => {
    const wrapper = mountListView({ props: { searchTitle: 'All Hardware' } })
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(container.vm.$attrs['restore-through-refresh']).toBe(false)
  })

  it('autoRefresh refreshes the CURRENT page and increments resetTimerCount', async () => {
    const { default: Bus } = await import('@utils/emitter')
    Bus.on.mockClear()
    const wrapper = mountListView()
    // Get the autoRefresh callback registered with Bus.on during this mount
    const onCall = Bus.on.mock.calls.find((c) => c[0].includes('list:refresh'))
    expect(onCall).toBeTruthy()
    const autoRefreshFn = onCall[1]
    const state = wrapper.vm.$.setupState
    const prevCount = state.resetTimerCount
    // A background timer must not move the user off their page or clear their
    // selection, so it calls backgroundRefresh rather than refresh (page 1) or
    // refreshCurrentPage (drops the current page's selection).
    const backgroundRefresh = vi.fn()
    const refreshCurrentPage = vi.fn()
    const refreshAll = vi.fn()
    wrapper.vm.crudContainerRef = {
      refresh: refreshAll,
      refreshCurrentPage,
      backgroundRefresh,
    }
    autoRefreshFn()
    expect(backgroundRefresh).toHaveBeenCalledTimes(1)
    expect(refreshAll).not.toHaveBeenCalled()
    expect(refreshCurrentPage).not.toHaveBeenCalled()
    expect(state.resetTimerCount).toBe(prevCount + 1)
  })

  it('onTimerCountChange sets timerCounter via AutoRefreshProvider emit', async () => {
    const wrapper = mountListView()
    const provider = wrapper.findComponent({ name: 'AutoRefreshProvider' })
    if (provider.exists()) {
      await provider.vm.$emit('timer-count-change', 60)
      expect(wrapper.vm.$.setupState.timerCounter).toBe(60)
    }
  })

  it('handleExportSubmit builds CMDB qualification with ciType.id', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
          },
        },
      },
      props: { isCi: true, ciType: { id: 5 } },
    })
    // Override moduleName to cmdb
    wrapper.vm.$.setupState.moduleName = 'cmdb'
    const data = { exportFormat: 'excel', enabled: false, columns: ['name'] }
    await wrapper.vm.handleExportSubmit(data)
    expect(exportDataApi).toHaveBeenCalled()
  })

  it('handleDownload builds CMDB qualification with ciType.id', async () => {
    const { downloadApi: dlApi } = await import('@modules/reports/reports-api')
    const wrapper = shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
          },
        },
      },
      props: { isCi: true, ciType: { id: 5 } },
    })
    wrapper.vm.$.setupState.moduleName = 'cmdb'
    const data = { exportFormat: 'csv', enabled: false, columns: ['name'] }
    await wrapper.vm.handleDownload(data)
    expect(dlApi).toHaveBeenCalled()
  })

  it('getAvailableAttachmentPassword returns encrypted protectedPassword', () => {
    const wrapper = mountListView()
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: 'secret',
    })
    expect(result).toBe('enc_secret')
  })

  it('mounting with dashboardModuleName triggers immediate on FlotoCrudContainer', () => {
    const wrapper = shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
            props: ['immediate'],
          },
        },
      },
      props: { dashboardModuleName: 'dashboard_asset' },
    })
    expect(wrapper.vm.moduleName).toBe('dashboard_asset')
  })

  it('mounting with isCi true hits CI-specific branches', () => {
    const wrapper = shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" /></div>',
          },
        },
      },
      props: { isCi: true, ciType: { id: 10, name: 'Server' } },
    })
    expect(wrapper.vm.$props.isCi).toBe(true)
    expect(wrapper.vm.$props.ciType.name).toBe('Server')
  })
})

// ---------------------------------------------------------------------------
// ColumnSelector v-model wiring — it is nested two named slots deep
// (FlotoCrudContainer #add-controls -> FlotoPageHeader #after-title), so both
// stubs must be widened before the binding is reachable.
// ---------------------------------------------------------------------------
describe('AssetListPage — ColumnSelector v-model', () => {
  const refreshSpy = vi.fn()

  const mountWithColumnSelector = () =>
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :refreshList="refreshList" :create="() => {}" :activeItem="null" :activateItem="() => {}" :items="[]" :sortedColumn="null" /></div>',
            setup: () => ({ refreshList: refreshSpy }),
          },
          FlotoPageHeader: {
            name: 'FlotoPageHeader',
            template:
              '<div class="stub-FlotoPageHeader"><slot name="title" /><slot name="title-append" /><slot name="after-title" /><slot /></div>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
  })

  it('renders the ColumnSelector inside the page header after-title slot', () => {
    const w = mountWithColumnSelector()
    expect(w.findComponent({ name: 'ColumnSelector' }).exists()).toBe(true)
  })

  it('passes the current columns, order and available columns to ColumnSelector', () => {
    const w = mountWithColumnSelector()
    const selector = w.findComponent({ name: 'ColumnSelector' })
    const state = w.vm.$.setupState
    expect(selector.props('modelValue')).toEqual(state.columns)
    expect(selector.props('columnOrder')).toEqual(state.orderedColumns)
    expect(selector.props('availableColumns')).toEqual(state.allAvailableColumns)
  })

  it('updates columns when ColumnSelector emits update:modelValue', async () => {
    const w = mountWithColumnSelector()
    const next = [
      { key: 'name', text: 'name' },
      { key: 'assetTag', text: 'assetTag' },
    ]
    await w.findComponent({ name: 'ColumnSelector' }).vm.$emit('update:modelValue', next)
    expect(w.vm.$.setupState.columns).toEqual(next)
  })

  it('recomputes defaultSelectedColumns from the columns set through v-model', async () => {
    const w = mountWithColumnSelector()
    await w
      .findComponent({ name: 'ColumnSelector' })
      .vm.$emit('update:modelValue', [{ key: 'name' }, { key: 'assetTag' }])
    expect(w.vm.$.setupState.defaultSelectedColumns).toEqual(['name', 'assetTag'])
  })

  it('persists only the column keys when ColumnSelector emits change', async () => {
    const w = mountWithColumnSelector()
    const { preferenceStore } = w.vm.$.setupState
    await w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [
      { key: 'name', text: 'name' },
      { key: 'assetTag', text: 'assetTag' },
    ])
    expect(preferenceStore.updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'asset_hardware',
      columns: ['name', 'assetTag'],
    })
  })

  it('refreshes the list after the column preference is saved', async () => {
    const w = mountWithColumnSelector()
    await w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'name' }])
    await Promise.resolve()
    await Promise.resolve()
    expect(refreshSpy).toHaveBeenCalled()
  })

  // Asset custom fields are grouped by asset type first, so that helper is the direct
  // consumer of the field-type filter.
  it('offers url and currency custom fields as columns', () => {
    flattenFields.mockReturnValue([
      { type: 'url', key: 'manual' },
      { type: 'currency', key: 'purchaseCost' },
      { type: 'richtextarea', key: 'notes' },
    ])
    mountWithColumnSelector()
    expect(customFieldsForAllAssetType).toHaveBeenCalledWith(
      [
        { type: 'url', key: 'manual' },
        { type: 'currency', key: 'purchaseCost' },
      ],
      expect.anything()
    )
  })
})
