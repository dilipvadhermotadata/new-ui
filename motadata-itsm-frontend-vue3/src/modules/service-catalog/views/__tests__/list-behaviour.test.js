import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ route: null, portal: null, favs: null }))
const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  getModuleRoute: vi.fn(),
  getServiceCatalogsApi: vi.fn(),
  deleteServiceApi: vi.fn(),
  cloneServiceApi: vi.fn(),
  updateModulePreference: vi.fn(),
  fetchPreferences: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ctl.route,
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mocks.getModuleRoute }),
}))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.favs = ref([])
  return {
    usePreferenceComputed: () => ({ favouriteItems: { value: () => ctl.favs.value } }),
    usePreferenceMethods: () => ({
      updateModulePreference: mocks.updateModulePreference,
      fetchPreferences: mocks.fetchPreferences,
    }),
  }
})
vi.mock('@/utils/status', () => ({
  DraftPublishedStatusOptions: () => [{ text: 'draft', key: 'draft' }],
}))
vi.mock('@/composables/useSortOptions', () => ({
  useSortOptions: () => ({
    sortOptions: {
      value: [
        { text: 'Name A-Z', key: 'name_asc' },
        { text: 'Default', key: 'default' },
      ],
    },
    getSortBy: (key) => (key === 'name_asc' ? '-name' : undefined),
  }),
  SORT_TYPE: { NAME_ASC: 'name_asc', DEFAULT: 'default' },
}))
vi.mock('@constants', () => ({ default: { SERVICE_CATALOG: 'service_catalog' } }))
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogsApi: mocks.getServiceCatalogsApi,
  deleteServiceApi: mocks.deleteServiceApi,
  cloneServiceApi: mocks.cloneServiceApi,
}))
vi.mock('../../components/category-selector.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'CategorySelector',
      props: ['modelValue', 'disabled'],
      emits: ['update:modelValue', 'categories-loaded'],
      setup: () => () => h('div'),
    }),
  }
})
vi.mock('../../components/service-catalog-item.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'ServiceCatalogItem',
      props: ['service', 'searchTerm', 'filterType', 'disabled', 'isFavourite', 'isCloning'],
      emits: ['clone', 'remove', 'favourite'],
      setup: () => () => h('div'),
    }),
  }
})

import ServiceCatalogList from '../list.vue'

describe('ServiceCatalogList behaviour', () => {
  const wrappers = []
  const services = [
    { id: 1, name: 'VPN' },
    { id: 2, name: 'Laptop' },
  ]
  const mountIt = (items = services) => {
    const crud = crudContainerStub({ items })
    const w = mount(ServiceCatalogList, {
      global: {
        stubs: {
          AdminPage: slotStub('AdminPage'),
          FlotoCrudContainer: crud.stub,
          FlotoDropdownPicker: slotStub('FlotoDropdownPicker'),
          FlotoLink: slotStub('FlotoLink'),
        },
      },
    })
    wrappers.push(w)
    return { w, crud }
  }
  const item = (w, i = 0) => w.findAllComponents({ name: 'ServiceCatalogItem' })[i]

  beforeEach(() => {
    ctl.route = { name: 'service-catalog', query: {} }
    ctl.portal.value = false
    ctl.favs.value = []
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getModuleRoute.mockImplementation((m, r, o) => ({ name: `${m}.${r}`, ...o }))
    mocks.getServiceCatalogsApi.mockResolvedValue({ items: [] })
    mocks.deleteServiceApi.mockResolvedValue({})
    mocks.cloneServiceApi.mockResolvedValue({ id: 99 })
    mocks.updateModulePreference.mockResolvedValue({})
    mocks.fetchPreferences.mockResolvedValue({})
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('renders one service card per item, flagging favourites', () => {
    ctl.favs.value = [2]
    const { w } = mountIt()
    expect(w.findAllComponents({ name: 'ServiceCatalogItem' })).toHaveLength(2)
    expect(item(w, 0).props('isFavourite')).toBe(false)
    expect(item(w, 1).props('isFavourite')).toBe(true)
  })

  it('renders no cards for an empty list', () => {
    expect(mountIt([]).w.findAllComponents({ name: 'ServiceCatalogItem' })).toHaveLength(0)
  })

  it('starts on the category from the route query', () => {
    ctl.route.query = { category: '7' }
    const { w } = mountIt()
    expect(w.findComponent({ name: 'CategorySelector' }).props('modelValue')).toEqual({ id: 7 })
  })

  it('shows the select-category prompt when the active category is cleared', async () => {
    const { w } = mountIt()
    await w.findComponent({ name: 'CategorySelector' }).vm.$emit('update:modelValue', null)
    expect(w.text()).toContain('select_category')
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(false)
  })

  it('stores categories reported by the selector', async () => {
    const { w } = mountIt()
    await w.findComponent({ name: 'CategorySelector' }).vm.$emit('categories-loaded', [{ id: 1 }])
    expect(w.vm.$.setupState.categories).toEqual([{ id: 1 }])
  })

  describe('technician vs request/portal view', () => {
    it('technician sees add-service link, filter and write actions', () => {
      const { w } = mountIt()
      const link = w.find('.stub-FlotoLink')
      expect(link.exists()).toBe(true)
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'create', {
        query: { categoryId: 0 },
      })
      expect(w.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(2)
      expect(item(w).props('disabled')).toBe(false)
    })

    it.each([
      ['request route', () => (ctl.route.name = 'request.create')],
      ['portal login', () => (ctl.portal.value = true)],
    ])('read-only for %s: no add link, no status filter, published only', async (_, setup) => {
      setup()
      const { w } = mountIt()
      expect(w.find('.stub-FlotoLink').exists()).toBe(false)
      expect(w.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(1)
      expect(item(w).props('disabled')).toBe(true)
      expect(w.findComponent({ name: 'CategorySelector' }).props('disabled')).toBe(true)
      await w.vm.$.setupState.getServices(10, 0)
      expect(mocks.getServiceCatalogsApi).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'published', isPublic: ctl.portal.value }),
        10,
        0
      )
    })
  })

  describe('fetching', () => {
    it('passes category, search, status filter and sort to the API', async () => {
      const { w } = mountIt()
      w.vm.$.setupState.searchTerm = 'vp'
      w.vm.$.setupState.filterType = 'draft'
      w.vm.$.setupState.sortType = 'name_asc'
      await w.vm.$.setupState.getServices(20, 40)
      expect(mocks.getServiceCatalogsApi).toHaveBeenCalledWith(
        { categoryId: 0, name: 'vp', isPublic: false, sort_by: '-name', status: 'draft' },
        20,
        40
      )
    })

    it('deletes by id', async () => {
      const { w } = mountIt()
      await w.vm.$.setupState.removeService({ id: 4 })
      expect(mocks.deleteServiceApi).toHaveBeenCalledWith(4)
    })

    it('a card remove asks the container to delete that service', async () => {
      const { w, crud } = mountIt()
      await item(w, 1).vm.$emit('remove')
      expect(crud.spies.remove).toHaveBeenCalledWith(services[1])
    })
  })

  describe('search, filter and sort', () => {
    it('typing refreshes the list', async () => {
      const { w, crud } = mountIt()
      await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'abc')
      expect(crud.exposed.refresh).toHaveBeenCalled()
    })

    it('choosing a status filter refreshes; "all" clears it', async () => {
      const { w, crud } = mountIt()
      const picker = w.findAllComponents({ name: 'FlotoDropdownPicker' })[0]
      await picker.vm.$emit('update:modelValue', 'draft')
      expect(w.vm.$.setupState.filterType).toBe('draft')
      await picker.vm.$emit('update:modelValue', 'all')
      expect(w.vm.$.setupState.filterType).toBeUndefined()
      expect(crud.exposed.refresh).toHaveBeenCalledTimes(2)
    })

    it('choosing a sort refreshes and labels the sort button', async () => {
      const { w, crud } = mountIt()
      await w
        .findAllComponents({ name: 'FlotoDropdownPicker' })[1]
        .vm.$emit('update:modelValue', 'name_asc')
      expect(crud.exposed.refresh).toHaveBeenCalled()
      expect(w.vm.$.setupState.activeSortLabel).toBe('Name A-Z')
    })

    it('switching category resets the sort to default', async () => {
      const { w } = mountIt()
      w.vm.$.setupState.sortType = 'name_asc'
      await w.findComponent({ name: 'CategorySelector' }).vm.$emit('update:modelValue', { id: 3 })
      await nextTick()
      expect(w.vm.$.setupState.sortType).toBe('default')
    })

    it('setActiveCategory swaps the category', () => {
      const { w } = mountIt()
      w.vm.$.setupState.setActiveCategory({ id: 5 })
      expect(w.vm.$.setupState.activeCategory).toEqual({ id: 5 })
    })
  })

  describe('restoring search from the route', () => {
    it.each([
      [{ searchTerm: 'vpn' }, 'vpn', undefined],
      [{ filterType: 'draft' }, null, 'draft'],
      [{ searchTerm: 'vpn', filterType: 'published' }, 'vpn', 'published'],
    ])('applies %j and refreshes', async (query, term, filter) => {
      ctl.route.query = query
      const { w, crud } = mountIt()
      await flushPromises()
      expect(w.vm.$.setupState.searchTerm).toBe(term)
      expect(w.vm.$.setupState.filterType).toBe(filter)
      expect(crud.exposed.refresh).toHaveBeenCalled()
    })

    it('does not refresh without search params', async () => {
      const { crud } = mountIt()
      await flushPromises()
      expect(crud.exposed.refresh).not.toHaveBeenCalled()
    })
  })

  describe('clone', () => {
    it('clones then opens the copy for editing', async () => {
      const { w } = mountIt()
      await item(w).vm.$emit('clone')
      expect(w.vm.$.setupState.isCloning).toBe(true)
      await flushPromises()
      expect(mocks.cloneServiceApi).toHaveBeenCalledWith(1)
      expect(mocks.push).toHaveBeenCalledWith({
        name: 'service-catalog.edit',
        params: { id: 99 },
      })
      expect(w.vm.$.setupState.isCloning).toBe(false)
    })

    it('ignores a second clone while one is in flight', async () => {
      let resolve
      mocks.cloneServiceApi.mockReturnValue(new Promise((r) => (resolve = r)))
      const { w } = mountIt()
      await item(w, 0).vm.$emit('clone')
      await item(w, 1).vm.$emit('clone')
      expect(mocks.cloneServiceApi).toHaveBeenCalledTimes(1)
      resolve({ id: 5 })
      await flushPromises()
    })
  })

  describe('favourites', () => {
    it('adds an unfavourited service and refreshes preferences', async () => {
      ctl.favs.value = [5]
      const { w } = mountIt()
      await item(w, 0).vm.$emit('favourite')
      await flushPromises()
      expect(mocks.updateModulePreference).toHaveBeenCalledWith({
        moduleName: 'service_catalog',
        favouriteItems: [5, 1],
      })
      expect(mocks.fetchPreferences).toHaveBeenCalled()
    })

    it('removes an already favourited service', async () => {
      ctl.favs.value = [1, 2]
      const { w } = mountIt()
      await item(w, 0).vm.$emit('favourite')
      expect(mocks.updateModulePreference).toHaveBeenCalledWith({
        moduleName: 'service_catalog',
        favouriteItems: [2],
      })
    })
  })
})
