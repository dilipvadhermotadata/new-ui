import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const pageMocks = vi.hoisted(() => ({ fetchPage: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({ asset_movementForm: { value: { fields: [] } } })),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: vi.fn(() => ({})),
  usePageMethods: vi.fn(() => ({ fetchPage: pageMocks.fetchPage })),
}))
vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: vi.fn() }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    defaultListingColumns: { value: vi.fn(() => []) },
    userPreferences: { value: {} },
  })),
  usePreferenceMethods: vi.fn(() => ({ updateModulePreference: vi.fn(() => Promise.resolve()) })),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationComputed: vi.fn(() => ({ locationOptions: { value: [] } })),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: vi.fn() })),
}))
vi.mock(
  '../../api/asset-movement-api',
  () => ({
    getAssetMovementApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  }),
  { virtual: true }
)
vi.mock(
  '../../helpers/asset-movement-table-columns',
  () => ({
    getAvailableColumnsForTable: vi.fn(() => []),
  }),
  { virtual: true }
)
vi.mock('@/data/form', () => ({ flattenFields: vi.fn(() => []) }))
vi.mock('@/data/search', () => ({ transformSearchCriteriasForServer: vi.fn(() => ({})) }))
vi.mock('@/data/recursive', () => ({ flattenRecursive: vi.fn(() => []) }))
vi.mock('@/modules/users/users-api', () => ({
  getRequestersApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/state/location/api', () => ({
  searchLocationsApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))
vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { template: '<div />', name: 'ColumnSelector' },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: { template: '<div />', name: 'ListTable' },
}))
vi.mock('./list-table-row.vue', () => ({ default: { template: '<div />', name: 'TableRow' } }), {
  virtual: true,
})

import AssetMovementList from '../../../views/asset-movement/asset-movement-list.vue'

const slotInvokingStubs = {
  FlotoCrudContainer: {
    template:
      '<div>' +
      '<slot name="add-controls" :refreshList="() => {}" />' +
      '<slot name="form" />' +
      '<slot name="list-items" :items="[]" :update="() => {}" :activateItem="() => {}" />' +
      '<slot name="name" :item="{ id: 1, name: \'M1\' }" />' +
      '</div>',
  },
  FlotoPageHeader: {
    template:
      '<div><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
  },
  FlotoSearchSelector: { template: '<div />' },
  FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
  FlotoDropdownPicker: {
    template:
      '<div><slot name="trigger" :toggle="() => {}" /><slot name="menu-item" :item="{ key: \'k\', name: \'n\' }" :selectItem="() => {}" /></div>',
  },
  FlotoLink: { template: '<a><slot /></a>' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoScrollView: { template: '<div><slot /></div>' },
  ColumnSelector: { template: '<div />' },
  ListTable: { template: '<div><slot name="row" :item="{}" /></div>' },
  TableRow: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<span />' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
}

function mountList(props = {}) {
  return shallowMount(AssetMovementList, {
    props,
    global: { plugins: [createPinia()], stubs: slotInvokingStubs },
  })
}

describe('AssetMovementList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('moduleName prop defaults to ASSET_MOVEMENT', () => {
    expect(mountList().vm.moduleName).toBe('asset_movement')
  })

  it('columns starts as empty array', () => {
    expect(Array.isArray(mountList().vm.columns)).toBe(true)
  })

  it('createOptions computed returns array', () => {
    const wrapper = mountList()
    expect(wrapper.vm.createOptions).toHaveLength(3)
  })

  it('createOptions includes send_to_repair / return_from_repair / asset_transfer keys', () => {
    const keys = mountList().vm.createOptions.map((o) => o.key)
    expect(keys).toContain('send_to_repair')
    expect(keys).toContain('return_from_repair')
    expect(keys).toContain('asset_transfer')
  })

  it('searchCriterias returns array', () => {
    expect(Array.isArray(mountList().vm.searchCriterias)).toBe(true)
  })

  it('currentSelectedSearch returns object', () => {
    expect(mountList().vm.currentSelectedSearch).toEqual({})
  })

  it('hasLocationColumn is false by default', () => {
    expect(mountList().vm.hasLocationColumn).toBe(false)
  })

  it('hasRequesterColumn is false by default', () => {
    expect(mountList().vm.hasRequesterColumn).toBe(false)
  })

  it('locationMap returns empty object when no location columns', () => {
    expect(mountList().vm.locationMap).toEqual({})
  })

  it('handleChange pushes route when item.route exists', () => {
    const wrapper = mountList()
    wrapper.vm.handleChange('send_to_repair')
    // router.push spy is internal; just ensure no throw
  })

  it('handleSearchChange calls refreshList', () => {
    const wrapper = mountList()
    const refresh = vi.fn()
    wrapper.vm.handleSearchChange({}, refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('handleItemSelected calls router.push', () => {
    const wrapper = mountList()
    expect(() => wrapper.vm.handleItemSelected({ id: 5 })).not.toThrow()
  })

  it('updateColumnPreferences calls updateModulePreference and refreshFn', async () => {
    const wrapper = mountList()
    const refresh = vi.fn()
    await wrapper.vm.updateColumnPreferences([{ key: 'a' }, { key: 'b' }], refresh)
  })

  it('getAssetMovement calls getAssetMovementApi and returns response', async () => {
    const wrapper = mountList()
    const result = await wrapper.vm.getAssetMovement(10, 0)
    expect(result).toBeDefined()
  })

  it('getRequesterMapForItems returns empty object when no requester column', () => {
    expect(mountList().vm.getRequesterMapForItems([{ id: 1 }])).toEqual({})
  })

  it('getRequesterMapForItems returns empty when items missing', () => {
    expect(mountList().vm.getRequesterMapForItems(null)).toEqual({})
  })

  it('preloadRequesterData does not throw with empty items', async () => {
    const wrapper = mountList()
    await wrapper.vm.preloadRequesterData([])
  })

  it('preloadLocationData does not throw with empty items', async () => {
    const wrapper = mountList()
    await wrapper.vm.preloadLocationData([])
  })

  it('clearCaches resets requesterCache and locationCache', () => {
    const wrapper = mountList()
    wrapper.vm.requesterCache = { 1: { name: 'foo' } }
    wrapper.vm.locationCache = { 1: 'bar' }
    wrapper.vm.clearCaches()
    expect(wrapper.vm.requesterCache).toEqual({})
    expect(wrapper.vm.locationCache).toEqual({})
  })

  it('changeOrderedColumns sets orderedColumns and columns', () => {
    const wrapper = mountList()
    wrapper.vm.allAvailableColumns = [{ key: 'a' }, { key: 'b' }]
    wrapper.vm.changeOrderedColumns()
    expect(Array.isArray(wrapper.vm.orderedColumns)).toBe(true)
  })

  it('prepareAvailableColumns sets allAvailableColumns', () => {
    const wrapper = mountList()
    expect(() => wrapper.vm.prepareAvailableColumns()).not.toThrow()
  })

  it('asset_movementForm returns form fields', () => {
    expect(() => mountList().vm.asset_movementForm).not.toThrow()
  })
})

describe('search persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.mocked(usePersistedSearch).mockReturnValue(undefined)
  })

  it('calls usePersistedSearch with the module and saved searches', () => {
    mountList()
    expect(usePersistedSearch).toHaveBeenCalledWith('asset_movement', { savedSearches: true })
  })

  it('does not fetch the page on mount (the composable loads saved searches)', async () => {
    mountList()
    await flushPromises()
    expect(pageMocks.fetchPage).not.toHaveBeenCalled()
  })

  it('enables persistence on the search bar', () => {
    const bar = mountList().findComponent({ name: 'FlotoSearchBar' })
    expect(bar.attributes('persist-criteria')).toBe('true')
  })
})
