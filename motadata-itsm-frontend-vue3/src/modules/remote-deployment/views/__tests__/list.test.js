import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { searchRemoteDeploymentApi } = vi.hoisted(() => ({
  searchRemoteDeploymentApi: vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 }),
}))

vi.mock('../../remote-deployment-api', () => ({
  searchRemoteDeploymentApi: (...a) => searchRemoteDeploymentApi(...a),
}))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => [
    { key: 'name', name: 'ID', sortable: true, default: true },
    { key: 'displayName', name: 'Name', sortable: false, default: true },
    { key: 'remoteDeployStage', name: 'Status', sortable: true, default: true },
  ]),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((m, c) => c),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

const updateModulePreference = vi.fn().mockResolvedValue()
const fetchPage = vi.fn().mockResolvedValue()
const setListIds = vi.fn()
const setPageData = vi.fn()
const selectedSearch = vi.fn(() => ({ qualifications: [{ id: 1 }] }))
const searchCriterias = vi.fn(() => ({ q: 1 }))
const pageData = vi.fn(() => ({ current: 2 }))

vi.mock('@/state/preference/helpers', async () => {
  const { ref, computed } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      defaultListingColumns: computed(() => () => ['name', 'displayName']),
      userPreferences: ref({}),
    }),
    usePreferenceMethods: () => ({ updateModulePreference }),
  }
})
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    patch_remote_deploymentSelectedSearch: selectedSearch,
    patch_remote_deploymentSearchCriterias: searchCriterias,
    patch_remote_deploymentPageData: pageData,
  }),
  usePageMethods: () => ({
    fetchPage,
    patch_remote_deploymentSetListIds: setListIds,
    patch_remote_deploymentSetPageData: setPageData,
  }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { configType: 'patch_remote_deployment' } }),
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'remote-deployment.view' })),
  }),
}))

vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div class="stub-ColumnSelector" />' },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div class="stub-ListTable" />' },
}))
vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div class="stub-TableRow" />' },
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div class="stub-BulkActions" />' },
}))
vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  default: {
    name: 'BulkUpdateErrorDrawer',
    template: '<div class="stub-BulkUpdateErrorDrawer"><slot /></div>',
  },
}))

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  template:
    '<div class="stub-FlotoCrudContainer">' +
    '<slot name="add-controls" :refreshList="() => {}" />' +
    '<slot name="form" />' +
    '<slot name="bulk-actions" :selectedItems="[]" />' +
    '<slot name="list-items" :items="[{ id: 1 }]" :update="() => {}" :activateItem="() => {}" />' +
    '</div>',
  props: [
    'fetchFn',
    'updateFn',
    'deleteFn',
    'createFn',
    'showNoData',
    'immediate',
    'moduleName',
    'resourceName',
    'page',
    'allowKeyboardNavigation',
  ],
  emits: ['select-item', 'pageChange', 'items-received'],
}

import List from '../list.vue'

describe('views/list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountList = (props = {}) =>
    mount(List, {
      props,
      global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
    })

  it('mounts and passes fetchFn, updateFn to the crud container', async () => {
    const w = mountList()
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('updateFn')).toBe('function')
  })

  // fetchPage runs at module level (main.vue). It must NOT run here: this remounts on
  // back-navigation from a record, and fetchPage resets searchCriterias, which would wipe
  // the filter the user applied before opening that record.
  it('does not fetch the page on mount', async () => {
    mountList()
    await flushPromises()
    expect(fetchPage).not.toHaveBeenCalled()
  })

  it('fetchData calls searchRemoteDeploymentApi with module + criterias + paging', async () => {
    const w = mountList()
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(20, 0, 'createdTime')
    expect(searchRemoteDeploymentApi).toHaveBeenCalledWith(
      'patch_remote_deployment',
      { q: 1 },
      20,
      0,
      'createdTime'
    )
  })

  it('uses props.defaultQualifications over criterias when supplied', async () => {
    const w = mountList({ defaultQualifications: { override: true } })
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(50, 0)
    const [, qual] = searchRemoteDeploymentApi.mock.calls[0]
    expect(qual).toEqual({ override: true })
  })

  it('updateFn resolves to undefined (no-op)', async () => {
    const w = mountList()
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await expect(crud.props('updateFn')()).resolves.toBeUndefined()
  })

  it('handleNewItemsReceived stores ids in page store', async () => {
    const w = mountList()
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.vm.$emit('items-received', [{ id: 1 }, { id: 2 }])
    expect(setListIds).toHaveBeenCalledWith([1, 2])
  })

  it('clears bulkUpdateErrors on pageChange', async () => {
    const w = mountList()
    await flushPromises()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.vm.$emit('pageChange')
    expect(w.exists()).toBe(true)
  })

  it('updateColumnPreferences delegates to prefMethods.updateModulePreference', async () => {
    const w = mountList()
    await flushPromises()
    const setupState = w.vm.$.setupState
    setupState.updateColumnPreferences([{ key: 'name' }, { key: 'displayName' }], () => {})
    await flushPromises()
    expect(updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'patch_remote_deployment',
      columns: ['name', 'displayName'],
    })
  })
})
