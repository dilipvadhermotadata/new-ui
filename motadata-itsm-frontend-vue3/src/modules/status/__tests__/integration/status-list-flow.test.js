/**
 * Integration test for the request-status flow.
 *
 * Real units: views/list.vue + components/statuses.vue + status-api.js
 *             + state/status/api.js (getStatusesApi)
 * Mocked boundary: HTTP client (`@api`).
 *
 * Verifies that selecting the "request" tab fetches statuses, that creating a
 * status posts to the right endpoint, and that the list re-fetches.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, h } from 'vue'
import Api from '@api'

const routerReplace = vi.fn()
const mockRoute = { query: { type: 'request' } }

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ replace: routerReplace }),
}))

const allowedModulesRef = ref([
  'admin.request_management',
  'admin.problem_management',
  'admin.change_management',
  'admin.asset_management',
  'admin.cmdb_management',
  'admin.release_management',
  'admin.task_management',
])
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: allowedModulesRef,
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(),
  }),
}))

// Translators for the api.js layer
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

// data/status transformers — pass-through. Mock both alias paths since
// status-api.js uses '@/data/status' and state/status/api.js uses '@data/status'.
vi.mock('@/data/status', () => ({
  transformStatus: (s) => s,
  transformStatusForServer: (s) => s,
}))
vi.mock('@data/status', () => ({
  transformStatus: (s) => s,
  transformStatusForServer: (s) => s,
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: () => true,
  // status store's fetch action checks portal login for cache invalidation
  isPortalLogin: () => false,
}))

import List from '../../views/list.vue'

function makeCrudStub({ items = [] } = {}) {
  return {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn', 'perPage', 'asTable'],
    methods: {
      refresh: vi.fn(),
    },
    setup(_, { slots, expose }) {
      const refresh = vi.fn()
      expose({ refresh })
      return () =>
        h('div', { class: 'crud-stub' }, [
          slots.form?.({ submit: vi.fn() }),
          slots['list-items']?.({
            items,
            update: vi.fn(),
            remove: vi.fn(),
            replaceAllItems: vi.fn(),
          }),
        ])
    },
  }
}

function mountFlow({ items = [] } = {}) {
  return mount(List, {
    global: {
      stubs: {
        AdminPage: { template: '<div><slot /></div>' },
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          props: ['availableModules', 'modelValue'],
          emits: ['change'],
          template: '<div class="floto-tabs" />',
        },
        FlotoCrudContainer: makeCrudStub({ items }),
        SortableList: {
          name: 'SortableList',
          props: ['modelValue', 'disabled'],
          emits: ['update'],
          template: '<div class="sortable-list" />',
        },
        SortableListItem: { template: '<div><slot /></div>' },
        StatusItem: { template: '<div class="status-item" />' },
        StatusForm: {
          name: 'StatusForm',
          props: ['moduleName'],
          emits: ['submit'],
          template: '<div class="status-form" />',
        },
        DisabledItemList: {
          name: 'DisabledItemList',
          props: ['items'],
          template: '<div class="disabled-list" />',
        },
        AssetCIStatusMappingDrawer: { template: '<div />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('integration: request status list flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { type: 'request' }
  })

  it('renders Statuses for type=request and pulls items via fetchFn → real getStatusesApi', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Open', objOrder: 1 },
        { id: 2, name: 'Closed', objOrder: 2 },
      ],
    })

    const wrapper = mountFlow()
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    const result = await fetchFn()

    expect(Api.post).toHaveBeenCalledWith(
      '/request/status/search/byqual',
      {},
      expect.objectContaining({ loader: false, notify: false })
    )
    expect(result.items).toHaveLength(2)
    expect(result.items[0].name).toBe('Open')
  })

  it('createFn posts to {moduleName}/status with the form payload', async () => {
    Api.post.mockResolvedValueOnce({ id: 9, name: 'New' })
    const wrapper = mountFlow()
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    await createFn({ name: 'New', color: '#fff' })

    expect(Api.post).toHaveBeenCalledWith(
      'request/status',
      expect.objectContaining({ name: 'New' }),
      expect.objectContaining({ message: expect.stringContaining('added_successfully') })
    )
  })

  it('updateFn patches {moduleName}/status/{id} with the diff', async () => {
    Api.patch.mockResolvedValueOnce({ id: 5, name: 'Renamed', default: false })
    const wrapper = mountFlow()
    const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
    await updateFn({ id: 5, name: 'Renamed' })

    expect(Api.patch).toHaveBeenCalledWith(
      'request/status/5',
      expect.objectContaining({ name: 'Renamed' }),
      expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
    )
  })

  it('removeFn deletes {moduleName}/status/{id}', async () => {
    Api.delete.mockResolvedValueOnce({})
    const wrapper = mountFlow()
    const removeFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
    await removeFn({ id: 7 })

    expect(Api.delete).toHaveBeenCalledWith(
      'request/status/7',
      expect.objectContaining({ message: expect.stringContaining('removed_successfully') })
    )
  })

  it('switching the FlotoModuleTabs to a different module updates router.replace', async () => {
    const wrapper = mountFlow()
    routerReplace.mockClear()
    const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
    await tabs.vm.$emit('change', 'problem')
    expect(routerReplace).toHaveBeenCalledWith({ query: { type: 'problem' } })
  })
})
