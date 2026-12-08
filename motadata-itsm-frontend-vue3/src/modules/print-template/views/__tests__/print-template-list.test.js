import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref, nextTick } from 'vue'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const {
  getPrintTemplatesApi,
  deletePrintTemplateApi,
  toggleEnableApi,
  getModuleRoute,
  routerReplace,
  destroyPage,
} = vi.hoisted(() => ({
  getPrintTemplatesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deletePrintTemplateApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
  getModuleRoute: vi.fn((mod, route, args) => ({
    name: route ? `${mod}.${route}` : mod,
    ...(args || {}),
  })),
  routerReplace: vi.fn(),
  destroyPage: vi.fn(),
}))

vi.mock('@/state/page/helpers', () => ({
  usePageMethods: () => ({ destroyPage }),
}))

vi.mock('../../print-template-api', () => ({
  getPrintTemplatesApi,
  deletePrintTemplateApi,
  toggleEnableApi,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { type: 'request' }, fullPath: '/admin/print-template?type=request' }),
  useRouter: () => ({ replace: routerReplace }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    CHANGE: 'change',
    PURCHASE: 'purchase',
    ASSET: 'asset',
    ASSET_MOVEMENT: 'asset_movement',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    SEND_TO_REPAIR: 'send_to_repair',
    RETURN_FROM_REPAIR: 'return_from_repair',
    ASSET_TRANSFER: 'asset_transfer',
    PRINT_TEMPLATE: 'print_template',
    CMDB: 'cmdb',
  },
}))

const availableModules = ref([])
const myAllowedModules = ref([])

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules }),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'Hardware',
    asset_software: 'Software',
    asset_non_it: 'NonIT',
    asset_consumable: 'Consumable',
  },
}))

vi.mock('@/modules/admin/admin-module-map/translators', () => ({
  __mt: (key) => key,
}))

const fetchAssetTypes = vi.fn()
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes }),
}))

const fetchCiTypes = vi.fn()
vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes }),
}))

vi.mock('../../helper', () => ({
  moduleTabsConfig: vi.fn(() => ({
    request: {
      name: 'request',
      tabs: [
        { name: 'Technician', value: 'technician_portal' },
        { name: 'Support', value: 'support_portal' },
      ],
      isModuleEnabledForUser: (perms) => perms.includes('admin.request_management'),
      isModuleAvailable: (mods) => mods.includes('request'),
      hasModel: true,
    },
    change: {
      name: 'change',
      tabs: [],
      isModuleEnabledForUser: (perms) => perms.includes('admin.change_management'),
      isModuleAvailable: (mods) => mods.includes('change'),
      hasModel: true,
    },
    asset: {
      name: 'asset',
      tabs: [
        { name: 'Hardware', value: 'asset_hardware' },
        { name: 'Software', value: 'asset_software' },
        { name: 'NonIT', value: 'asset_non_it' },
        { name: 'Consumable', value: 'asset_consumable' },
      ],
      isModuleEnabledForUser: (perms) => perms.includes('admin.asset_management'),
      isModuleAvailable: (mods) => mods.includes('asset'),
      hasModel: true,
    },
    asset_movement: {
      name: 'asset_movement',
      tabs: [
        { name: 'Send', value: 'send_to_repair' },
        { name: 'Return', value: 'return_from_repair' },
        { name: 'Transfer', value: 'asset_transfer' },
      ],
      isModuleEnabledForUser: (perms) => perms.includes('admin.asset_management'),
      isModuleAvailable: (mods) => mods.includes('asset'),
      hasModel: false,
    },
  })),
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

import PrintTemplateList from '../print-template-list.vue'

let originalState

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
    template:
      '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :refreshList="() => {}" /></div>',
  },
}

const mountList = (props = {}) => shallowMount(PrintTemplateList, { props, global: { stubs } })

describe('views/print-template-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    availableModules.value = ['request', 'change', 'asset']
    myAllowedModules.value = [
      'admin.request_management',
      'admin.change_management',
      'admin.asset_management',
    ]
    originalState = window.history.state
    Object.defineProperty(window.history, 'state', {
      value: { moduleName: 'request' },
      configurable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(window.history, 'state', { value: originalState, configurable: true })
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('renders AdminPage and FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('passes fetchFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
  })

  it('passes deleteFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('deleteFn')).toBe('function')
  })

  it('passes updateFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('updateFn')).toBe('function')
  })

  it('tableColumns includes name, description, enabled, primary, actions for request tab', () => {
    const wrapper = mountList()
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
    expect(keys).toContain('enabled')
    expect(keys).toContain('primary')
    expect(keys).toContain('actions')
  })

  it('tableColumns does NOT include primary when isServiceCatalogModule is true', () => {
    const wrapper = mountList({ isServiceCatalogModule: true })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('primary')
  })

  it('availableModulesList only includes modules that pass both permission and license checks', () => {
    availableModules.value = ['request']
    myAllowedModules.value = ['admin.request_management']
    const wrapper = mountList()
    const values = wrapper.vm.$.setupState.availableModulesList.map((m) => m.value)
    expect(values).toContain('request')
    expect(values).not.toContain('change')
  })

  it('seeds currentTab from route.query.type', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentTab).toBe('request')
  })

  it('isValidRoute is true when route.query.type matches an available module', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.isValidRoute).toBe(true)
  })

  it('redirects to 404 when isValidRoute becomes false', async () => {
    availableModules.value = []
    myAllowedModules.value = []
    mountList()
    await flushPromises()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('getCurrentModuleName returns "asset_hardware" when moduleName is "asset"', () => {
    const wrapper = mountList()
    // route.query.type='request' seeded moduleName; override directly to test the mapping
    wrapper.vm.$.setupState.moduleName = 'asset'
    expect(wrapper.vm.$.setupState.getCurrentModuleName).toBe('asset_hardware')
  })

  it('getCurrentModuleName returns "service_catalog" when isServiceCatalogModule is true', () => {
    const wrapper = mountList({ isServiceCatalogModule: true })
    expect(wrapper.vm.$.setupState.getCurrentModuleName).toBe('service_catalog')
  })

  it('handleAssetTypeChange updates moduleName and calls refreshFn', () => {
    const wrapper = mountList()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.handleAssetTypeChange('asset_software', refresh)
    expect(wrapper.vm.$.setupState.moduleName).toBe('asset_software')
    expect(refresh).toHaveBeenCalled()
  })

  it('applyCriteria sets searchCriterias and calls refreshList', () => {
    const wrapper = mountList()
    const refresh = vi.fn()
    const criteria = { quals: [{ f: 'name' }], type: 'FlatQualificationRest' }
    wrapper.vm.$.setupState.applyCriteria(criteria, refresh)
    expect(wrapper.vm.$.setupState.searchCriterias).toEqual(criteria)
    expect(refresh).toHaveBeenCalled()
  })

  describe('search persistence', () => {
    const restored = {
      quals: [{ qualContext: 'name', value: 'Invoice' }],
      type: 'FlatQualificationRest',
    }

    it('reads the search kept for the current ?type tab', () => {
      mountList()
      expect(usePersistedSearch).toHaveBeenCalledWith('print_template', {
        key: 'print_template_request',
      })
    })

    it('fetches with the restored search', async () => {
      vi.mocked(usePersistedSearch).mockReturnValue(restored)
      const wrapper = mountList()
      await wrapper.vm.$.setupState.getPrintTemplates(10, 0, null)
      expect(getPrintTemplatesApi).toHaveBeenCalledWith(
        'request',
        expect.any(Object),
        restored,
        10,
        0,
        null,
        {}
      )
    })

    it('enables persistence on the search bar under the tab key', () => {
      const bar = mountList().findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
      expect(bar.attributes('persist-key')).toBe('print_template_request')
    })

    it('handleAssetTypeChange drops the kept search and resets criteria', () => {
      vi.mocked(usePersistedSearch).mockReturnValue(restored)
      const wrapper = mountList()
      const refresh = vi.fn()
      wrapper.vm.$.setupState.handleAssetTypeChange('asset_software', refresh)
      expect(destroyPage).toHaveBeenCalledWith('print_template_request')
      expect(wrapper.vm.$.setupState.searchCriterias).toEqual({
        quals: [],
        type: 'FlatQualificationRest',
      })
      expect(refresh).toHaveBeenCalled()
    })
  })

  describe('portal tabs for REQUEST module (visibility feature)', () => {
    it('initializes currentPortalTab to "technician_portal" on mount when currentTab is request', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.vm.$.setupState.currentPortalTab).toBe('technician_portal')
    })

    it('initializes currentPortalTab from historyState.moduleName when it is a portal tab value', async () => {
      Object.defineProperty(window.history, 'state', {
        value: { moduleName: 'support_portal' },
        configurable: true,
      })
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.vm.$.setupState.currentPortalTab).toBe('support_portal')
    })

    it('handlePortalTabChange updates currentPortalTab and calls refreshFn', () => {
      const wrapper = mountList()
      const refreshFn = vi.fn()
      wrapper.vm.$.setupState.handlePortalTabChange('support_portal', refreshFn)
      expect(wrapper.vm.$.setupState.currentPortalTab).toBe('support_portal')
      expect(refreshFn).toHaveBeenCalled()
    })

    it('getPrintTemplates passes visibility filter when currentTab is REQUEST and currentPortalTab is set', async () => {
      getPrintTemplatesApi.mockResolvedValueOnce({ items: [], total: 0 })
      const wrapper = mountList()
      await flushPromises()
      wrapper.vm.$.setupState.currentPortalTab = 'support_portal'
      await wrapper.vm.$.setupState.getPrintTemplates(10, 0, null)
      expect(getPrintTemplatesApi).toHaveBeenCalledWith(
        'request',
        { visibility: 'support_portal' },
        expect.any(Object),
        10,
        0,
        null,
        expect.any(Object)
      )
    })

    it('getPrintTemplates passes empty visibilityFilter when currentPortalTab is not set', async () => {
      getPrintTemplatesApi.mockResolvedValueOnce({ items: [], total: 0 })
      const wrapper = mountList()
      wrapper.vm.$.setupState.currentPortalTab = ''
      await wrapper.vm.$.setupState.getPrintTemplates(10, 0, null)
      expect(getPrintTemplatesApi).toHaveBeenCalledWith(
        'request',
        {},
        expect.any(Object),
        10,
        0,
        null,
        expect.any(Object)
      )
    })
  })

  describe('portal tabs for SERVICE_CATALOG module (visibility feature)', () => {
    it('populates availableHorizontalTabs with the portal tabs for service catalog', () => {
      const wrapper = mountList({ isServiceCatalogModule: true, parentResourceId: 7 })
      const tabValues = wrapper.vm.$.setupState.availableHorizontalTabs.map((t) => t.value)
      expect(tabValues).toEqual(['technician_portal', 'support_portal'])
    })

    it('initializes currentPortalTab to "technician_portal" on mount for service catalog', async () => {
      const wrapper = mountList({ isServiceCatalogModule: true, parentResourceId: 7 })
      await flushPromises()
      expect(wrapper.vm.$.setupState.currentPortalTab).toBe('technician_portal')
    })

    it('getPrintTemplates passes service_catalog path, visibility filter and serviceCatalogId', async () => {
      getPrintTemplatesApi.mockResolvedValueOnce({ items: [], total: 0 })
      const wrapper = mountList({ isServiceCatalogModule: true, parentResourceId: 7 })
      await flushPromises()
      wrapper.vm.$.setupState.currentPortalTab = 'support_portal'
      await wrapper.vm.$.setupState.getPrintTemplates(10, 0, null)
      expect(getPrintTemplatesApi).toHaveBeenCalledWith(
        'service_catalog',
        { visibility: 'support_portal' },
        expect.any(Object),
        10,
        0,
        null,
        { serviceCatalogId: 7 }
      )
    })

    it('switching portal tab flips the visibility filter for service catalog', async () => {
      const wrapper = mountList({ isServiceCatalogModule: true, parentResourceId: 7 })
      await flushPromises()
      const refreshFn = vi.fn()
      wrapper.vm.$.setupState.handlePortalTabChange('technician_portal', refreshFn)
      getPrintTemplatesApi.mockResolvedValueOnce({ items: [], total: 0 })
      await wrapper.vm.$.setupState.getPrintTemplates(10, 0, null)
      expect(getPrintTemplatesApi).toHaveBeenCalledWith(
        'service_catalog',
        { visibility: 'technician_portal' },
        expect.any(Object),
        10,
        0,
        null,
        { serviceCatalogId: 7 }
      )
    })
  })

  describe('tableColumns assetTypeId column', () => {
    it('does NOT include assetTypeId column for request tab', () => {
      const wrapper = mountList()
      const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('assetTypeId')
    })

    it('includes assetTypeId column when currentTab is asset', () => {
      const wrapper = mountList()
      wrapper.vm.$.setupState.currentTab = 'asset'
      const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).toContain('assetTypeId')
    })
  })

  // CMDB scopes its templates by CI type, so that column replaces asset type there.
  describe('tableColumns ciTypeId column', () => {
    const keysFor = (tab) => {
      const wrapper = mountList()
      wrapper.vm.$.setupState.currentTab = tab
      return wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    }

    it('includes ciTypeId column when currentTab is cmdb', () => {
      expect(keysFor('cmdb')).toContain('ciTypeId')
    })

    it('does NOT include assetTypeId alongside it on the cmdb tab', () => {
      expect(keysFor('cmdb')).not.toContain('assetTypeId')
    })

    it('does NOT include ciTypeId column for request or asset tabs', () => {
      expect(keysFor('request')).not.toContain('ciTypeId')
      expect(keysFor('asset')).not.toContain('ciTypeId')
    })
  })

  describe('excludedSearchParams', () => {
    const excludedFor = (tab) => {
      const wrapper = mountList()
      wrapper.vm.$.setupState.currentTab = tab
      return wrapper.vm.$.setupState.excludedSearchParams
    }

    it('hides the CI type filter on non-cmdb tabs', () => {
      expect(excludedFor('request')).toContain('ciTypeId')
    })

    it('offers the CI type filter and hides asset type on the cmdb tab', () => {
      const excluded = excludedFor('cmdb')
      expect(excluded).not.toContain('ciTypeId')
      expect(excluded).toContain('assetTypeId')
    })
  })

  describe('CI type loading', () => {
    it('fetches CI types when the cmdb tab becomes active', async () => {
      const wrapper = mountList()
      fetchCiTypes.mockClear()
      wrapper.vm.$.setupState.currentTab = 'cmdb'
      await nextTick()
      expect(fetchCiTypes).toHaveBeenCalled()
    })

    it('does not fetch CI types for other tabs', async () => {
      const wrapper = mountList()
      fetchCiTypes.mockClear()
      wrapper.vm.$.setupState.currentTab = 'asset'
      await nextTick()
      expect(fetchCiTypes).not.toHaveBeenCalled()
    })
  })

  // Same trigger as CI types: tabs switch in place, so a mount-time fetch alone misses them.
  describe('asset type loading', () => {
    it.each(['asset', 'asset_movement'])(
      'fetches asset types when the %s tab becomes active',
      async (tab) => {
        const wrapper = mountList()
        fetchAssetTypes.mockClear()
        wrapper.vm.$.setupState.currentTab = tab
        await nextTick()
        expect(fetchAssetTypes).toHaveBeenCalled()
      }
    )

    it('does not fetch asset types for the cmdb or request tabs', async () => {
      const wrapper = mountList()
      fetchAssetTypes.mockClear()
      wrapper.vm.$.setupState.currentTab = 'cmdb'
      await nextTick()
      wrapper.vm.$.setupState.currentTab = 'request'
      await nextTick()
      expect(fetchAssetTypes).not.toHaveBeenCalled()
    })
  })
})

describe('views/print-template-list.vue — admin page header', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  it('uses the problem description and docs link when the problem tab is active', async () => {
    const setAdminPageHeader = vi.fn()
    const wrapper = shallowMount(PrintTemplateList, {
      global: { stubs, provide: { setAdminPageHeader } },
    })
    wrapper.vm.$.setupState.currentTab = 'problem'
    await nextTick()
    expect(setAdminPageHeader).toHaveBeenLastCalledWith(
      expect.objectContaining({
        description: 'admin_hub_submodule_print_template_problem',
        guideLink:
          'https://docs.motadata.com/serviceops-docs/admin-section/problem-management/print-template/',
      })
    )
  })
})
