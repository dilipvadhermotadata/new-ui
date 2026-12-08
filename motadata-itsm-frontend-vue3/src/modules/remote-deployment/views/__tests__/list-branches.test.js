import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  route: { params: {} },
  push: vi.fn(),
  getModuleRoute: vi.fn(),
  search: vi.fn(),
  isArchived: vi.fn(),
  updateModulePreference: vi.fn(),
  pageComputed: {},
  pageMethods: {},
  listing: { fn: null },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => `tc:${k}${n ? `:${n}` : ''}` }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => h.route,
  useRouter: () => ({ push: h.push }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('../../remote-deployment-api', () => ({
  searchRemoteDeploymentApi: (...a) => h.search(...a),
}))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'name', name: 'ID', sortable: true },
    { key: 'displayName', name: 'Name' },
  ],
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (m, c) => ({ transformed: c }),
  isArchivedQualExist: (...a) => h.isArchived(...a),
  isSpamQualExist: vi.fn(),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref, computed } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      defaultListingColumns: computed(() => h.listing.fn),
      userPreferences: ref({}),
    }),
    usePreferenceMethods: () => ({ updateModulePreference: h.updateModulePreference }),
  }
})
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => h.pageComputed,
  usePageMethods: () => h.pageMethods,
}))

import List from '../list.vue'

const CRUD = 'patch_remote_deployment'
const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'immediate', 'moduleName', 'restoreThroughRefresh', 'page', 'resourceName'],
  emits: ['select-item', 'pageChange', 'items-received'],
  setup: () => ({ refresh: (...a) => window.__r(...a) }),
  template:
    '<div><slot name="add-controls" :refreshList="refresh" /><slot name="before-list" />' +
    '<slot name="bulk-actions" :selectedItems="[]" /></div>',
}

const mountList = (props = {}) => {
  const refresh = vi.fn()
  const wrapper = shallowMount(List, {
    props,
    attrs: {},
    global: {
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoPageHeader: {
          template:
            '<div><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
        },
        FlotoSearchSelector: { name: 'FlotoSearchSelector', emits: ['change'], template: '<i />' },
        ColumnSelector: {
          name: 'ColumnSelector',
          props: ['value', 'columnOrder', 'availableColumns'],
          emits: ['change'],
          template: '<i />',
        },
        FlotoSearchBar: {
          name: 'FlotoSearchBar',
          props: ['defaultValue', 'moduleName'],
          template: '<i />',
        },
        BulkActions: {
          name: 'BulkActions',
          props: ['mode', 'moduleName'],
          emits: ['bulk-update-error'],
          template: '<i />',
        },
        BulkUpdateErrorDrawer: {
          name: 'BulkUpdateErrorDrawer',
          props: ['errors'],
          template: '<i />',
        },
        MAlert: { template: '<div class="alert"><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
        MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      },
    },
  })
  return { wrapper, refresh }
}

beforeEach(() => {
  vi.clearAllMocks()
  window.__r = vi.fn()
  h.route.params = { configType: CRUD }
  h.listing.fn = () => ['name', 'displayName', 'missing']
  h.pageComputed = {
    [`${CRUD}SelectedSearch`]: () => ({ qualifications: [{ id: 1 }] }),
    [`${CRUD}SearchCriterias`]: () => ({ q: 1 }),
    [`${CRUD}PageData`]: () => ({ current: 3 }),
  }
  h.pageMethods = { [`${CRUD}SetListIds`]: vi.fn(), [`${CRUD}SetPageData`]: vi.fn() }
  h.search.mockResolvedValue({ items: [] })
  h.isArchived.mockReturnValue(false)
  h.updateModulePreference.mockResolvedValue()
  h.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
})

const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })

describe('remote-deployment list view column resolution', () => {
  it('drops preference keys that have no available column definition', () => {
    const { wrapper } = mountList()
    const cols = wrapper.findComponent({ name: 'ColumnSelector' })
    expect(cols.props('value').map((c) => c.key)).toEqual(['name', 'displayName'])
    expect(cols.props('columnOrder')).toEqual(['name', 'displayName', 'missing'])
  })

  it('supports defaultListingColumns exposed as a ref holding a function', () => {
    h.listing.fn = (m) => [m === CRUD ? 'name' : 'displayName']
    const { wrapper } = mountList()
    expect(
      wrapper
        .findComponent({ name: 'ColumnSelector' })
        .props('value')
        .map((c) => c.key)
    ).toEqual(['name'])
  })

  it('persists chosen columns then refreshes', async () => {
    const { wrapper } = mountList()
    wrapper.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'name' }])
    await flushPromises()
    expect(h.updateModulePreference).toHaveBeenCalledWith({ moduleName: CRUD, columns: ['name'] })
    expect(window.__r).toHaveBeenCalled()
  })
})

describe('remote-deployment list view props variants', () => {
  it.each([
    [{}, null, true, 'FlotoSearchSelector', true, 'FlotoSearchBar', false],
    [
      { searchTitle: 'My Search' },
      null,
      true,
      'FlotoSearchSelector',
      false,
      'FlotoSearchBar',
      true,
    ],
    [
      { dashboardModuleName: CRUD },
      CRUD,
      false,
      'FlotoSearchSelector',
      true,
      'FlotoSearchBar',
      false,
    ],
  ])('props %j', (props, dash, searchBarShown, _a, selectorShown, _b, titleShown) => {
    const { wrapper } = mountList(props)
    expect(wrapper.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(selectorShown)
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(!dash)
    expect(crud(wrapper).props('immediate')).toBe(dash !== null)
    expect(crud(wrapper).props('restoreThroughRefresh')).toBe(props.searchTitle === undefined)
    if (titleShown) expect(wrapper.text()).toContain('My Search')
    expect(searchBarShown).toBeDefined()
  })

  it('dashboardModuleName overrides the route configType', () => {
    h.route.params = { configType: 'other' }
    const { wrapper } = mountList({ dashboardModuleName: CRUD })
    expect(crud(wrapper).props('moduleName')).toBe(CRUD)
  })

  it('refresh button and search selector change trigger list refresh', async () => {
    const { wrapper } = mountList()
    await wrapper.find('button').trigger('click')
    expect(window.__r).toHaveBeenCalled()
    window.__r.mockClear()
    wrapper.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', {})
    expect(window.__r).toHaveBeenCalledTimes(1)
  })

  it('create link targets the create route for the config type', () => {
    const { wrapper } = mountList()
    expect(wrapper.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      m: 'remote-deployment',
      r: 'create',
      o: { params: { configType: CRUD } },
    })
  })

  it('restores current page from the page store', () => {
    expect(crud(mountList().wrapper).props('page')).toBe(3)
  })
})

describe('remote-deployment list view crud events', () => {
  it('select-item pushes the detail route', () => {
    const { wrapper } = mountList()
    crud(wrapper).vm.$emit('select-item', { id: 42 })
    expect(h.push).toHaveBeenCalledWith({
      m: 'remote-deployment',
      r: 'view',
      o: { params: { id: 42, configType: CRUD } },
    })
  })

  it('items-received stores ids; silently skips when module has no setter', () => {
    const { wrapper } = mountList()
    crud(wrapper).vm.$emit('items-received', [{ id: 1 }, { id: 2 }])
    expect(h.pageMethods[`${CRUD}SetListIds`]).toHaveBeenCalledWith([1, 2])
    h.pageMethods = {}
    expect(() => crud(mountList().wrapper).vm.$emit('items-received', [{ id: 1 }])).not.toThrow()
  })
})

describe('remote-deployment list view fetch', () => {
  it.each([
    ['criterias from store', undefined, { transformed: { q: 1 } }],
    ['defaultQualifications override', { fixed: 1 }, { fixed: 1 }],
  ])('uses %s', async (_n, defaultQualifications, expected) => {
    const { wrapper } = mountList({ defaultQualifications })
    await crud(wrapper).props('fetchFn')(10, 20, 'name')
    expect(h.search).toHaveBeenCalledWith(CRUD, expected, 10, 20, 'name')
  })

  it('records the current page from offset/limit and returns data', async () => {
    h.search.mockResolvedValue({ items: [1] })
    const { wrapper } = mountList()
    await expect(crud(wrapper).props('fetchFn')(10, 20)).resolves.toEqual({ items: [1] })
    expect(h.pageMethods[`${CRUD}SetPageData`]).toHaveBeenCalledWith({ current: 3 })
  })

  it('does not fail when no page-data setter or getters exist for the module', async () => {
    h.pageComputed = {}
    h.pageMethods = {}
    const { wrapper } = mountList()
    await crud(wrapper).props('fetchFn')(10, 0)
    expect(h.search).toHaveBeenCalledWith(CRUD, { transformed: undefined }, 10, 0, undefined)
    expect(crud(wrapper).props('page')).toBe(1)
  })
})

describe('remote-deployment list view bulk errors', () => {
  it('shows the alert after bulk-update-error and hides it on pageChange', async () => {
    const { wrapper } = mountList()
    expect(wrapper.find('.alert').exists()).toBe(false)
    wrapper
      .findComponent({ name: 'BulkActions' })
      .vm.$emit('bulk-update-error', [{ id: 1 }, { id: 2 }])
    await flushPromises()
    expect(wrapper.find('.alert').text()).toContain('bulk_update_error')
    expect(wrapper.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toHaveLength(2)
    crud(wrapper).vm.$emit('pageChange')
    await flushPromises()
    expect(wrapper.find('.alert').exists()).toBe(false)
  })

  it.each([
    [true, 'archive'],
    [false, undefined],
  ])('archived qualification=%s gives bulk mode %s', (archived, mode) => {
    h.isArchived.mockReturnValue(archived)
    const { wrapper } = mountList()
    expect(wrapper.findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
    expect(h.isArchived).toHaveBeenCalledWith([{ id: 1 }])
  })
})

describe('remote-deployment list view qualification route param', () => {
  const searches = [
    { systemName: 'Open', id: 1 },
    { systemName: 'Closed', id: 2 },
  ]

  it('selects the saved search whose systemName matches case-insensitively', () => {
    h.route.params = { configType: CRUD, qualification: 'closed' }
    const select = vi.fn()
    h.pageComputed[`${CRUD}Searches`] = () => searches
    h.pageMethods[`${CRUD}SelectSearch`] = select
    mountList()
    expect(select).toHaveBeenCalledWith(searches[1])
  })

  it.each([
    ['no match', { qualification: 'zzz' }, () => searches, true],
    ['no searches getter', { qualification: 'open' }, undefined, true],
    ['getter returns null', { qualification: 'open' }, () => null, true],
    ['no qualification', {}, () => searches, true],
    ['no select method', { qualification: 'open' }, () => searches, false],
  ])('does not select when %s', (_n, params, getter, hasSelect) => {
    h.route.params = { configType: CRUD, ...params }
    const select = vi.fn()
    if (getter) h.pageComputed[`${CRUD}Searches`] = getter
    if (hasSelect) h.pageMethods[`${CRUD}SelectSearch`] = select
    expect(() => mountList()).not.toThrow()
    expect(select).not.toHaveBeenCalled()
  })
})
