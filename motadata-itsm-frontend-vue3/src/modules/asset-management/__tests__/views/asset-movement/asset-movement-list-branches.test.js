import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  const { vi } = await import('vitest')
  return {
    push: vi.fn(),
    getModuleRoute: vi.fn((m, name, opts) => ({ name, opts })),
    criteria: ref([]),
    selected: ref({}),
    form: ref({ fields: [] }),
    prefs: ref({}),
    listingKeys: ref([]),
    locations: ref([]),
    persistSearch: vi.fn(),
    fetchStatus: vi.fn(),
    updateModulePreference: vi.fn(),
    getAssetMovementApi: vi.fn(),
    getRequestersApi: vi.fn(),
    searchLocationsApi: vi.fn(),
    getAvailableColumnsForTable: vi.fn(),
    flattenFields: vi.fn(),
    transform: vi.fn(),
    items: { value: [] },
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: h.push }) }))
vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: h.persistSearch }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement' } }))
vi.mock('@/state/form/helpers', () => ({ useFormComputed: () => ({ asset_movementForm: h.form }) }))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    asset_movementSearchCriterias: () => h.criteria.value,
    asset_movementSelectedSearch: () => h.selected.value,
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: {
      get value() {
        return () => h.listingKeys.value
      },
    },
    userPreferences: h.prefs,
  }),
  usePreferenceMethods: () => ({ updateModulePreference: h.updateModulePreference }),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationComputed: () => ({ locationOptions: h.locations }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusMethods: () => ({ fetch: h.fetchStatus }) }))
vi.mock('../../../api/asset-movement-api', () => ({ getAssetMovementApi: h.getAssetMovementApi }))
vi.mock('../../../helpers/asset-movement-table-columns', () => ({
  getAvailableColumnsForTable: h.getAvailableColumnsForTable,
}))
vi.mock('@/data/form', () => ({ flattenFields: h.flattenFields }))
vi.mock('@/data/search', () => ({ transformSearchCriteriasForServer: h.transform }))
vi.mock('@/data/recursive', () => ({ flattenRecursive: (l) => l }))
vi.mock('@/modules/users/users-api', () => ({ getRequestersApi: h.getRequestersApi }))
vi.mock('@/state/location/api', () => ({ searchLocationsApi: h.searchLocationsApi }))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: (...a) => ({ qual: a }),
}))
vi.mock('@/components/crud/column-selector.vue', () => ({
  default: {
    name: 'ColumnSelector',
    props: ['value', 'columnOrder', 'availableColumns'],
    template: '<i />',
  },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: {
    name: 'ListTable',
    props: ['columns', 'selectable'],
    template: '<div><slot name="row" :item="{ id: 1 }" /></div>',
  },
}))
vi.mock('../../../views/asset-movement/list-table-row.vue', () => ({
  default: {
    name: 'TableRow',
    props: ['moduleName', 'locationMap', 'requesterMap', 'selectable'],
    template: '<i />',
  },
}))

import AssetMovementList from '../../../views/asset-movement/asset-movement-list.vue'

const refresh = vi.fn()
const stubs = {
  ListTable: {
    name: 'ListTable',
    props: ['columns', 'selectable'],
    template: '<div><slot name="row" :item="{ id: 1 }" /></div>',
  },
  TableRow: {
    name: 'TableRow',
    props: ['moduleName', 'locationMap', 'requesterMap', 'selectable'],
    template: '<i />',
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn'],
    emits: ['select-item'],
    setup: () => ({ refresh, h }),
    template: `<div>
      <slot name="add-controls" :refreshList="refresh" />
      <slot name="list-items" :items="h.items.value" :update="() => {}" :activateItem="() => {}" />
      <slot name="name" :item="{ id: 9, name: 'MOV-9' }" />
    </div>`,
  },
  FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MRow: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  FlotoDropdownPicker: { name: 'FlotoDropdownPicker', props: ['options'], template: '<div />' },
  FlotoSearchSelector: { name: 'FlotoSearchSelector', template: '<i />' },
  FlotoSearchBar: { name: 'FlotoSearchBar', props: ['defaultValue'], template: '<i />' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
}

const mountList = (props = {}) => shallowMount(AssetMovementList, { props, global: { stubs } })

const COLS = ['name', 'fromLocation', 'toLocation', 'requesterId'].map((key) => ({ key }))

describe('asset-movement-list', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.criteria.value = []
    h.selected.value = {}
    h.form.value = { fields: [] }
    h.prefs.value = {}
    h.listingKeys.value = ['name']
    h.locations.value = []
    h.items.value = []
    h.transform.mockReturnValue({ transformed: true })
    h.flattenFields.mockImplementation((f) => f)
    h.getAvailableColumnsForTable.mockReturnValue(COLS)
    h.getAssetMovementApi.mockResolvedValue({ items: [], total: 0 })
    h.getRequestersApi.mockResolvedValue({ items: [] })
    h.searchLocationsApi.mockResolvedValue({ items: [] })
    h.updateModulePreference.mockResolvedValue()
  })

  describe('mount', () => {
    it('fetches page definition and statuses for the module', () => {
      mountList()
      expect(h.persistSearch).toHaveBeenCalledWith('asset_movement', { savedSearches: true })
      expect(h.fetchStatus).toHaveBeenCalledWith('asset_movement')
    })

    it('shows only the preferred columns that are available, in order', () => {
      h.listingKeys.value = ['requesterId', 'unknown', 'name']
      const w = mountList()
      expect(
        w
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['requesterId', 'name'])
    })

    it('only form fields of filterable types become available columns', () => {
      h.form.value = {
        fields: [
          { type: 'text', k: 1 },
          { type: 'dropdown', k: 2 },
          { type: 'checkbox', k: 3 },
          { type: 'number', k: 4 },
        ],
      }
      mountList()
      expect(h.getAvailableColumnsForTable).toHaveBeenLastCalledWith([
        { type: 'text', k: 1 },
        { type: 'dropdown', k: 2 },
        { type: 'number', k: 4 },
      ])
    })

    it('tolerates a missing form definition', () => {
      h.form.value = undefined
      mountList()
      expect(h.getAvailableColumnsForTable).toHaveBeenLastCalledWith([])
    })

    it('recomputes columns when preferences change', async () => {
      const w = mountList()
      h.listingKeys.value = ['fromLocation']
      h.prefs.value = { changed: true }
      await flushPromises()
      expect(
        w
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['fromLocation'])
    })

    it('uses the module name given by prop for page fetch', () => {
      mountList({ moduleName: 'custom_mod' })
      expect(h.persistSearch).toHaveBeenCalledWith('custom_mod', { savedSearches: true })
    })
  })

  describe('create menu', () => {
    it('offers the three movement actions with their routes', () => {
      const w = mountList()
      const opts = w.findComponent({ name: 'FlotoDropdownPicker' }).props('options')
      expect(opts.map((o) => o.key)).toEqual([
        'send_to_repair',
        'return_from_repair',
        'asset_transfer',
      ])
      expect(opts.map((o) => o.route.name)).toEqual([
        'movement-assettorepair',
        'movement-assetfromrepair',
        'movement-assettransfer',
      ])
    })

    it.each([
      ['send_to_repair', 'movement-assettorepair'],
      ['return_from_repair', 'movement-assetfromrepair'],
      ['asset_transfer', 'movement-assettransfer'],
    ])('choosing %s navigates to %s', (key, name) => {
      const w = mountList()
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', key)
      expect(h.push).toHaveBeenCalledWith({ name, opts: undefined })
    })
  })

  describe('row selection and column preferences', () => {
    it('select-item navigates to the movement view', () => {
      const w = mountList()
      w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('select-item', { id: 42 })
      expect(h.push).toHaveBeenCalledWith({
        name: 'movement-view',
        opts: { params: { id: 42 } },
      })
    })

    it('column change saves preference then refreshes', async () => {
      const w = mountList()
      w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [
        { key: 'name' },
        { key: 'toLocation' },
      ])
      expect(h.updateModulePreference).toHaveBeenCalledWith({
        moduleName: 'asset_movement',
        columns: ['name', 'toLocation'],
      })
      expect(refresh).not.toHaveBeenCalled()
      await flushPromises()
      expect(refresh).toHaveBeenCalledTimes(1)
    })

    it('refresh button refreshes the list', async () => {
      const w = mountList()
      await w.find('button').trigger('click')
      expect(refresh).toHaveBeenCalled()
    })

    it('search selector change refreshes the list', () => {
      const w = mountList()
      w.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', {})
      expect(refresh).toHaveBeenCalledTimes(1)
    })

    it('name slot links to the movement view', () => {
      const w = mountList()
      const link = w.findComponent({ name: 'FlotoLink' })
      expect(link.props('to')).toEqual({ name: 'movement-view', opts: { params: { id: 9 } } })
      expect(link.text()).toBe('MOV-9')
    })

    it('passes the saved search qualifications to the search bar', () => {
      h.selected.value = { qualifications: [{ q: 1 }] }
      expect(mountList().findComponent({ name: 'FlotoSearchBar' }).props('defaultValue')).toEqual([
        { q: 1 },
      ])
    })
  })

  describe('list rendering', () => {
    it.each([
      ['regular search', { systemName: 'all' }, true],
      ['archived deployments', { systemName: 'archived deployments' }, false],
    ])('row selectable for %s -> %s', (_, sel, selectable) => {
      h.selected.value = sel
      expect(mountList().findComponent({ name: 'TableRow' }).props('selectable')).toBe(selectable)
    })

    it('list table is non-selectable and titled by module', () => {
      expect(mountList().findComponent({ name: 'ListTable' }).props('selectable')).toBe(false)
    })
  })

  describe('fetch function', () => {
    const fetchFn = (w, ...a) =>
      w.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(...a)

    it('sends transformed criteria with paging and sort, returns the response untouched', async () => {
      h.criteria.value = [{ c: 1 }]
      const resp = { items: [{ id: 1 }], total: 1 }
      h.getAssetMovementApi.mockResolvedValue(resp)
      const w = mountList()
      await expect(fetchFn(w, 25, 50, 'name')).resolves.toBe(resp)
      expect(h.transform).toHaveBeenCalledWith('asset_movement', [{ c: 1 }])
      expect(h.getAssetMovementApi).toHaveBeenCalledWith({ transformed: true }, 25, 50, 'name')
    })

    it('does not preload when no related columns are shown', async () => {
      h.getAssetMovementApi.mockResolvedValue({
        items: [{ id: 1, requesterId: 3, fromLocation: 4 }],
      })
      await fetchFn(mountList(), 10, 0)
      expect(h.getRequestersApi).not.toHaveBeenCalled()
      expect(h.searchLocationsApi).not.toHaveBeenCalled()
    })

    it('does not preload for empty or missing items', async () => {
      h.listingKeys.value = ['requesterId', 'fromLocation']
      const w = mountList()
      h.getAssetMovementApi.mockResolvedValueOnce({ items: [] })
      await fetchFn(w, 10, 0)
      h.getAssetMovementApi.mockResolvedValueOnce({})
      await fetchFn(w, 10, 0)
      expect(h.getRequestersApi).not.toHaveBeenCalled()
      expect(h.searchLocationsApi).not.toHaveBeenCalled()
    })

    it('loads requesters once for unique unseen ids and caches them for the row', async () => {
      h.listingKeys.value = ['requesterId']
      h.items.value = [{ id: 1 }]
      h.getAssetMovementApi.mockResolvedValue({
        items: [{ requesterId: 3 }, { requesterId: 3 }, { requesterId: 5 }, {}],
      })
      h.getRequestersApi.mockResolvedValue({
        items: [
          { id: 3, name: 'A', email: 'a@x', userLogOnName: 'a', extra: 1 },
          { id: 5, name: 'B' },
        ],
      })
      const w = mountList()
      await fetchFn(w, 10, 0)
      expect(h.getRequestersApi).toHaveBeenCalledWith(false, { ids: [3, 3, 5] }, 3, 0)
      await flushPromises()
      expect(w.findComponent({ name: 'TableRow' }).props('requesterMap')).toEqual({
        3: { name: 'A', email: 'a@x', userLogOnName: 'a' },
        5: { name: 'B', email: undefined, userLogOnName: undefined },
      })
      await fetchFn(w, 10, 0)
      expect(h.getRequestersApi).toHaveBeenCalledTimes(1)
    })

    it('swallows requester lookup failures', async () => {
      h.listingKeys.value = ['requesterId']
      h.getAssetMovementApi.mockResolvedValue({ items: [{ requesterId: 3 }] })
      h.getRequestersApi.mockRejectedValue(new Error('boom'))
      await expect(fetchFn(mountList(), 10, 0)).resolves.toEqual({ items: [{ requesterId: 3 }] })
    })

    it('hides the requester map when the column is not shown', async () => {
      h.items.value = [{ id: 1 }]
      const w = mountList()
      expect(w.findComponent({ name: 'TableRow' }).props('requesterMap')).toEqual({})
    })

    it('loads unique unseen locations, including archived ones, and exposes them by id', async () => {
      h.listingKeys.value = ['fromLocation', 'toLocation']
      h.locations.value = [{ id: 1, name: 'Tree' }]
      h.getAssetMovementApi.mockResolvedValue({
        items: [{ fromLocation: 7, toLocation: 8 }, { fromLocation: 7 }, {}],
      })
      h.searchLocationsApi.mockResolvedValue({
        items: [
          { id: 7, name: 'Seven' },
          { id: 8, name: 'Eight' },
        ],
      })
      const w = mountList()
      await fetchFn(w, 10, 0)
      expect(h.searchLocationsApi).toHaveBeenCalledWith(
        { quals: [{ qual: ['id', 'in', [7, 8], 'long', 'db'] }] },
        2,
        0,
        { archived: true }
      )
      await flushPromises()
      expect(w.findComponent({ name: 'TableRow' }).props('locationMap')).toEqual({
        1: 'Tree',
        7: 'Seven',
        8: 'Eight',
      })
      await fetchFn(w, 10, 0)
      expect(h.searchLocationsApi).toHaveBeenCalledTimes(1)
    })

    it('tree locations win over cached ones with the same id', async () => {
      h.listingKeys.value = ['fromLocation']
      h.locations.value = [{ id: 7, name: 'Tree' }]
      h.getAssetMovementApi.mockResolvedValue({ items: [{ fromLocation: 7 }] })
      h.searchLocationsApi.mockResolvedValue({ items: [{ id: 7, name: 'Cached' }] })
      const w = mountList()
      await fetchFn(w, 10, 0)
      await flushPromises()
      expect(w.findComponent({ name: 'TableRow' }).props('locationMap')[7]).toBe('Tree')
    })

    it('swallows location lookup failures', async () => {
      h.listingKeys.value = ['toLocation']
      h.getAssetMovementApi.mockResolvedValue({ items: [{ toLocation: 2 }] })
      h.searchLocationsApi.mockRejectedValue(new Error('x'))
      await expect(fetchFn(mountList(), 10, 0)).resolves.toBeDefined()
    })

    it('clears caches when search criteria change', async () => {
      h.listingKeys.value = ['requesterId']
      h.getAssetMovementApi.mockResolvedValue({ items: [{ requesterId: 3 }] })
      h.getRequestersApi.mockResolvedValue({ items: [{ id: 3, name: 'A' }] })
      const w = mountList()
      await fetchFn(w, 10, 0)
      h.criteria.value = [{ changed: true }]
      await flushPromises()
      await fetchFn(w, 10, 0)
      expect(h.getRequestersApi).toHaveBeenCalledTimes(2)
    })
  })
})
