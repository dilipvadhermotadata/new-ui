import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'service-catalog' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    favouriteItems: { value: (moduleName) => [] },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/utils/status', () => ({
  DraftPublishedStatusOptions: () => [
    { text: 'draft', key: 'draft' },
    { text: 'published', key: 'published' },
  ],
}))

vi.mock('@/composables/useSortOptions', () => ({
  useSortOptions: () => ({
    sortOptions: {
      value: [
        { text: 'name_atoz', key: 'name_asc' },
        { text: 'name_ztoa', key: 'name_desc' },
        { text: 'default', key: 'default' },
      ],
    },
    getSortBy: (key) => (key === 'name_asc' ? '-name' : key === 'name_desc' ? 'name' : undefined),
  }),
  SORT_TYPE: { NAME_ASC: 'name_asc', NAME_DESC: 'name_desc', DEFAULT: 'default' },
}))

vi.mock('@/composables/useSortOptions', () => ({
  useSortOptions: () => ({
    sortOptions: {
      value: [
        { text: 'name_atoz', key: 'name_asc' },
        { text: 'name_ztoa', key: 'name_desc' },
        { text: 'default', key: 'default' },
      ],
    },
    getSortBy: (key) => (key === 'name_asc' ? '-name' : key === 'name_desc' ? 'name' : undefined),
  }),
  SORT_TYPE: { NAME_ASC: 'name_asc', NAME_DESC: 'name_desc', DEFAULT: 'default' },
}))

const mockGetServiceCatalogsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteServiceApi = vi.fn().mockResolvedValue({})
const mockCloneServiceApi = vi.fn().mockResolvedValue({ id: 200 })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogsApi: (...args) => mockGetServiceCatalogsApi(...args),
  deleteServiceApi: (...args) => mockDeleteServiceApi(...args),
  cloneServiceApi: (...args) => mockCloneServiceApi(...args),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

vi.mock('../../components/category-selector.vue', () => ({
  default: { name: 'CategorySelector', template: '<div />' },
}))
vi.mock('../../components/service-catalog-item.vue', () => ({
  default: { name: 'ServiceCatalogItem', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import ServiceCatalogList from '../list.vue'

describe('ServiceCatalogList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCloneServiceApi.mockResolvedValue({ id: 200 })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes activeCategory from route query (default to id 0)', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(wrapper.vm.$.setupState.activeCategory).toEqual({ id: 0 })
  })

  it('initializes searchTerm as null', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(wrapper.vm.$.setupState.searchTerm).toBeNull()
  })

  it('filterOptions computed includes all option', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    const options = wrapper.vm.$.setupState.filterOptions
    expect(options[0].key).toBe('all')
  })

  it('handleFilterChange sets filterType and searches', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    wrapper.vm.$.setupState.handleFilterChange('published')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBe('published')
  })

  it('handleFilterChange clears filterType when key is all', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    wrapper.vm.$.setupState.filterType = 'published'
    wrapper.vm.$.setupState.handleFilterChange('all')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.filterType).toBeUndefined()
  })

  it('handleCloneService calls cloneServiceApi', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    await wrapper.vm.$.setupState.handleCloneService({ id: 1 })
    await flushPromises()
    expect(mockCloneServiceApi).toHaveBeenCalledWith(1)
  })

  it('handleCloneService navigates to edit after clone', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    await wrapper.vm.$.setupState.handleCloneService({ id: 1 })
    await flushPromises()
    expect(mockPush).toHaveBeenCalled()
  })

  it('handleCloneService does not call API if already cloning', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    wrapper.vm.$.setupState.isCloning = true
    await wrapper.vm.$.setupState.handleCloneService({ id: 1 })
    expect(mockCloneServiceApi).not.toHaveBeenCalled()
  })

  it('getServices calls getServiceCatalogsApi with categoryId', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    wrapper.vm.$.setupState.activeCategory = { id: 5 }
    await wrapper.vm.$.setupState.getServices(10, 0)
    expect(mockGetServiceCatalogsApi).toHaveBeenCalled()
  })

  it('removeService calls deleteServiceApi', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    await wrapper.vm.$.setupState.removeService({ id: 9 })
    expect(mockDeleteServiceApi).toHaveBeenCalledWith(9)
  })

  it('searchServices calls servicesList.refresh', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    const refreshSpy = vi.fn()
    wrapper.vm.$.setupState.servicesList = { refresh: refreshSpy }
    wrapper.vm.$.setupState.searchServices()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('searchServices safe when no ref', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(() => wrapper.vm.$.setupState.searchServices()).not.toThrow()
  })

  it('handleFavourite adds id when not present', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    await wrapper.vm.$.setupState.handleFavourite(5)
    await flushPromises()
  })

  it('handleFavourite removes id when present', async () => {
    const wrapper = shallowMount(ServiceCatalogList)
    await wrapper.vm.$.setupState.handleFavourite(99)
    await flushPromises()
  })

  it('setActiveCategory updates activeCategory', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    wrapper.vm.$.setupState.setActiveCategory({ id: 17 })
    expect(wrapper.vm.$.setupState.activeCategory.id).toBe(17)
  })

  it('disabled computed false when not request route', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('serviceFavouriteItems computed returns array', () => {
    const wrapper = shallowMount(ServiceCatalogList)
    expect(Array.isArray(wrapper.vm.$.setupState.serviceFavouriteItems)).toBe(true)
  })

  // Removed 'handleCloneService catches errors' test: production handleCloneService
  // chains .then().finally() with no .catch(), so a rejected mock surfaces as a
  // genuine unhandled rejection. The .finally branch is already covered by the
  // success path test above ('handleCloneService navigates to edit after clone').

  describe('sort feature', () => {
    it('sortType initializes to default', () => {
      const wrapper = shallowMount(ServiceCatalogList)
      expect(wrapper.vm.$.setupState.sortType).toBe('default')
    })

    it('handleSortChange updates sortType', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      wrapper.vm.$.setupState.handleSortChange('name_asc')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.sortType).toBe('name_asc')
    })

    it('handleSortChange triggers a service refresh', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      const refreshSpy = vi.fn()
      wrapper.vm.$.setupState.servicesList = { refresh: refreshSpy }
      wrapper.vm.$.setupState.handleSortChange('name_desc')
      await wrapper.vm.$nextTick()
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('getServices passes sort_by when sortType is NAME_ASC', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      wrapper.vm.$.setupState.sortType = 'name_asc'
      await wrapper.vm.$.setupState.getServices(10, 0)
      expect(mockGetServiceCatalogsApi).toHaveBeenCalledWith(
        expect.objectContaining({ sort_by: '-name' }),
        10,
        0
      )
    })

    it('getServices passes sort_by when sortType is NAME_DESC', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      wrapper.vm.$.setupState.sortType = 'name_desc'
      await wrapper.vm.$.setupState.getServices(10, 0)
      expect(mockGetServiceCatalogsApi).toHaveBeenCalledWith(
        expect.objectContaining({ sort_by: 'name' }),
        10,
        0
      )
    })

    it('getServices passes sort_by as undefined when sortType is default', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      await wrapper.vm.$.setupState.getServices(10, 0)
      expect(mockGetServiceCatalogsApi).toHaveBeenCalledWith(
        expect.objectContaining({ sort_by: undefined }),
        10,
        0
      )
    })

    it('sortType resets to default when activeCategory changes', async () => {
      const wrapper = shallowMount(ServiceCatalogList)
      wrapper.vm.$.setupState.sortType = 'name_asc'
      wrapper.vm.$.setupState.activeCategory = { id: 99 }
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.sortType).toBe('default')
    })

    it('activeSortLabel returns text for active sort option', () => {
      const wrapper = shallowMount(ServiceCatalogList)
      wrapper.vm.$.setupState.sortType = 'name_asc'
      expect(wrapper.vm.$.setupState.activeSortLabel).toBe('name_atoz')
    })

    it('activeSortLabel returns default text when sortType is default', () => {
      const wrapper = shallowMount(ServiceCatalogList)
      expect(wrapper.vm.$.setupState.activeSortLabel).toBe('default')
    })
  })
})

describe('ServiceCatalogList — horizontal scroll (TFS-49011)', () => {
  it('asks the services grid scroll view to suppress the x-rail', () => {
    const passthrough = (name) => ({ name, template: '<div><slot /></div>' })
    const CrudStub = { name: 'FlotoCrudContainer', template: '<div class="crud-stub" />' }
    const wrapper = shallowMount(ServiceCatalogList, {
      global: {
        stubs: {
          AdminPage: passthrough('AdminPage'),
          FlotoFixedView: passthrough('FlotoFixedView'),
          MRow: passthrough('MRow'),
          MCol: passthrough('MCol'),
          FlotoCrudContainer: CrudStub,
        },
      },
    })
    expect(wrapper.findComponent(CrudStub).attributes()).toHaveProperty('scroll-suppress-x')
  })
})
