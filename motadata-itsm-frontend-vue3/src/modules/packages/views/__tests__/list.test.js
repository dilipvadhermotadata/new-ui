import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { mount, flushPromises } from '@vue/test-utils'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const { mockSearchPackages, mockUpdatePackages, mockDeletePackages, mockGetVendors } = vi.hoisted(
  () => ({
    mockSearchPackages: vi.fn(),
    mockUpdatePackages: vi.fn(),
    mockDeletePackages: vi.fn(),
    mockGetVendors: vi.fn(),
  })
)

vi.mock('../../packages-api', () => ({
  packagesSearchByApi: (...args) => mockSearchPackages(...args),
  updatePackagesApi: (...args) => mockUpdatePackages(...args),
  deletePackagesApi: (...args) => mockDeletePackages(...args),
}))

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: (...args) => mockGetVendors(...args),
}))

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [
    { key: 'x86', text: '32-bit' },
    { key: 'x64', text: '64-bit' },
  ],
}))

vi.mock('../../helpers/option-map', () => ({
  packageFileTypeOptions: () => [
    { text: 'MSI/MSP', value: 'msi' },
    { text: 'EXE', value: 'exe' },
  ],
  packageOsPlatformOptions: () => [
    { key: 'windows', text: 'Windows' },
    { key: 'mac', text: 'Mac' },
    { key: 'unix', text: 'Linux' },
  ],
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: route ? `${module}.${route}` : module,
      ...(args || {}),
    })),
  }),
}))

vi.mock('@components/crud/floto-crud-container.vue', () => ({
  default: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
    template: '<div class="crud-container-stub" />',
  },
}))

import PackagesList from '../list.vue'

const mountList = (crudTemplate = '<div class="crud-container-stub" />') =>
  mount(PackagesList, {
    global: {
      stubs: {
        AdminPage: {
          name: 'AdminPage',
          template: '<div class="stub-AdminPage"><slot /></div>',
        },
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
          template: crudTemplate,
        },
      },
    },
  })

describe('packages/views/list.vue (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchPackages.mockResolvedValue({ items: [], total: 0 })
    mockGetVendors.mockResolvedValue({ items: [] })
    mockUpdatePackages.mockResolvedValue({})
    mockDeletePackages.mockResolvedValue({})
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  describe('search persistence', () => {
    it('reads the kept packages search', () => {
      mountList()
      expect(usePersistedSearch).toHaveBeenCalledWith('packages')
    })

    it('fetches with the restored search', async () => {
      const restored = { quals: [{ key: 'name', value: 'chrome' }] }
      vi.mocked(usePersistedSearch).mockReturnValue(restored)
      const wrapper = mountList()
      await wrapper.vm.$.setupState.getPackages(10, 0)
      expect(mockSearchPackages).toHaveBeenCalledWith(restored, 10, 0)
    })

    it('enables persistence on the search bar', () => {
      const wrapper = mountList(
        '<div><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /></div>'
      )
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
    })
  })

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name PackagesList', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$options.name).toBe('PackagesList')
  })

  it('passes 8 columns to FlotoCrudContainer', () => {
    const wrapper = mountList()
    const cols = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.key)).toEqual([
      'name',
      'displayName',
      'version',
      'osArchitecture',
      'fileType',
      'vendorId',
      'osPlatform',
      'actions',
    ])
  })

  it('getPackages calls packagesSearchByApi with searchCriterias', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchCriterias = { quals: [{ key: 'name', value: 'foo' }] }
    await wrapper.vm.$.setupState.getPackages(20, 10)
    expect(mockSearchPackages).toHaveBeenCalledWith(
      { quals: [{ key: 'name', value: 'foo' }] },
      20,
      10
    )
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mountList()
    const refreshList = vi.fn()
    const criteria = { quals: [{ key: 'name', value: 'bar' }] }
    wrapper.vm.$.setupState.applyCriteria(criteria, refreshList)
    expect(wrapper.vm.$.setupState.searchCriterias).toEqual(criteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('getPackages triggers vendor lookup when items present', async () => {
    mockSearchPackages.mockResolvedValueOnce({
      items: [
        { id: 1, vendorId: 7 },
        { id: 2, vendorId: 8 },
      ],
      total: 2,
    })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getPackages(10, 0)
    await flushPromises()
    expect(mockGetVendors).toHaveBeenCalledWith({ ids: [7, 8] })
  })

  it('getPackages skips vendor lookup when items empty', async () => {
    mockSearchPackages.mockResolvedValueOnce({ items: [], total: 0 })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getPackages(10, 0)
    await flushPromises()
    expect(mockGetVendors).not.toHaveBeenCalled()
  })

  it('vendor lookup populates vendorList ref', async () => {
    mockSearchPackages.mockResolvedValueOnce({
      items: [{ id: 1, vendorId: 7 }],
      total: 1,
    })
    mockGetVendors.mockResolvedValueOnce({
      items: [{ id: 7, text: 'Acme' }],
    })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getPackages(10, 0)
    await flushPromises()
    expect(wrapper.vm.$.setupState.vendorList).toEqual([{ id: 7, text: 'Acme' }])
  })

  it('deletePackages delegates to deletePackagesApi', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deletePackages({ id: 5 })
    expect(mockDeletePackages).toHaveBeenCalledWith(5)
  })

  it('updatePackages delegates to updatePackagesApi', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updatePackages({ id: 5, displayName: 'X' })
    expect(mockUpdatePackages).toHaveBeenCalledWith({ id: 5, displayName: 'X' })
  })

  it('searchCriterias defaults to the empty search', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.searchCriterias).toEqual({
      type: 'FlatQualificationRest',
      quals: [],
    })
  })

  it('vendorList defaults to empty array', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.vendorList).toEqual([])
  })

  it('passes getPackages, deletePackages, updatePackages to FlotoCrudContainer', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('deleteFn')).toBe('function')
    expect(typeof crud.props('updateFn')).toBe('function')
  })
})
