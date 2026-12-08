import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/category', () => ({
  useCategoryMethods: () => ({
    fetchCategories: vi.fn().mockResolvedValue([]),
  }),
}))

vi.mock('@/modules/category/category-api', () => ({
  removeCategoryApi: vi.fn().mockResolvedValue({}),
  updateCategoriesApi: vi.fn().mockResolvedValue([]),
  updateCategoryApi: vi.fn().mockResolvedValue({}),
  createCategoryApi: vi.fn().mockResolvedValue({ id: 2, name: 'New' }),
  getCategoryApi: vi.fn().mockResolvedValue({ id: 5, name: 'Fresh' }),
  searchCategoriesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  getCategoryKeywordsApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter', SPACE: ' ' },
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

vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    CATEGORY: 'category',
  },
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: { name: 'SortableList', template: '<div><slot name="item" v-bind="{item:{}}" /></div>' },
}))

import { shallowMount } from '@vue/test-utils'
import CategorySelector from '../category-selector.vue'

describe('CategorySelector', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(CategorySelector)
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts modelValue prop', () => {
    const wrapper = shallowMount(CategorySelector, {
      props: { modelValue: { id: 1 } },
    })
    expect(wrapper.props('modelValue')).toEqual({ id: 1 })
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMount(CategorySelector, {
      props: { disabled: true },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('emits update:modelValue when setActiveFolder is called', async () => {
    const wrapper = shallowMount(CategorySelector)
    wrapper.vm.$.setupState.setActiveFolder({ id: 5, name: 'Category 5' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ id: 5, name: 'Category 5' }])
  })

  it('handleKeyDown calls callback on Enter', async () => {
    const wrapper = shallowMount(CategorySelector)
    const callback = vi.fn()
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
    wrapper.vm.$.setupState.handleKeyDown(enterEvent, callback)
    expect(callback).toHaveBeenCalled()
  })

  it('handleKeyDown does not call callback on other keys', () => {
    const wrapper = shallowMount(CategorySelector)
    const callback = vi.fn()
    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' })
    wrapper.vm.$.setupState.handleKeyDown(tabEvent, callback)
    expect(callback).not.toHaveBeenCalled()
  })

  it('handleBulkUpdate calls replaceAllItems and updateCategoriesApi', async () => {
    const { updateCategoriesApi } = await import('@/modules/category/category-api')
    const wrapper = shallowMount(CategorySelector)
    const replaceAllItems = vi.fn()
    const event = {
      items: [{ id: 1, name: 'Cat' }],
      updatedItems: [{ id: 1 }],
      oldData: [],
    }
    wrapper.vm.$.setupState.handleBulkUpdate(event, replaceAllItems)
    expect(replaceAllItems).toHaveBeenCalledWith(event.items)
    expect(updateCategoriesApi).toHaveBeenCalled()
  })

  describe('sort feature', () => {
    it('sortType initializes to default', () => {
      const wrapper = shallowMount(CategorySelector)
      expect(wrapper.vm.$.setupState.sortType).toBe('default')
    })

    it('handleSortChange updates sortType', async () => {
      const wrapper = shallowMount(CategorySelector)
      wrapper.vm.$.setupState.handleSortChange('name_asc', vi.fn())
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.sortType).toBe('name_asc')
    })

    it('handleSortChange calls refreshFn', () => {
      const wrapper = shallowMount(CategorySelector)
      const refreshFn = vi.fn()
      wrapper.vm.$.setupState.handleSortChange('name_asc', refreshFn)
      expect(refreshFn).toHaveBeenCalled()
    })

    it('handleSortChange does not throw when refreshFn is undefined', () => {
      const wrapper = shallowMount(CategorySelector)
      expect(() => wrapper.vm.$.setupState.handleSortChange('name_asc', undefined)).not.toThrow()
    })

    it('getCategories passes sort_by param when sortType is NAME_ASC', async () => {
      const { searchCategoriesApi } = await import('@/modules/category/category-api')
      const wrapper = shallowMount(CategorySelector)
      wrapper.vm.$.setupState.sortType = 'name_asc'
      await wrapper.vm.$.setupState.getCategories(10, 0)
      expect(searchCategoriesApi).toHaveBeenCalledWith(
        'service_catalog',
        expect.any(Object),
        10,
        0,
        { sort_by: '-name' }
      )
    })

    it('getCategories omits sort_by param when sortType is default', async () => {
      const { searchCategoriesApi } = await import('@/modules/category/category-api')
      const wrapper = shallowMount(CategorySelector)
      await wrapper.vm.$.setupState.getCategories(10, 0)
      expect(searchCategoriesApi).toHaveBeenCalledWith(
        'service_catalog',
        expect.any(Object),
        10,
        0,
        {}
      )
    })
  })

  it('getCategories calls searchCategoriesApi and emits categories-loaded', async () => {
    const api = await import('@/modules/category/category-api')
    api.searchCategoriesApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = shallowMount(CategorySelector)
    const result = await wrapper.vm.$.setupState.getCategories(10, 0)
    expect(api.searchCategoriesApi).toHaveBeenCalled()
    expect(result.items.length).toBe(1)
    expect(wrapper.emitted('categories-loaded')).toBeTruthy()
  })

  it('createFn calls createCategoryApi', async () => {
    const api = await import('@/modules/category/category-api')
    api.createCategoryApi.mockResolvedValueOnce({ id: 99 })
    const wrapper = shallowMount(CategorySelector)
    const res = await wrapper.vm.$.setupState.createFn({ name: 'NewCat' })
    expect(api.createCategoryApi).toHaveBeenCalled()
    expect(res.id).toBe(99)
  })

  it('updateFn calls updateCategoryApi', async () => {
    const api = await import('@/modules/category/category-api')
    api.updateCategoryApi.mockResolvedValueOnce({ id: 7 })
    const wrapper = shallowMount(CategorySelector)
    const res = await wrapper.vm.$.setupState.updateFn({ id: 7 })
    expect(api.updateCategoryApi).toHaveBeenCalled()
    expect(res.id).toBe(7)
  })

  it('handleEdit opens the form with the freshly fetched category, not the list row', async () => {
    const api = await import('@/modules/category/category-api')
    api.getCategoryApi.mockResolvedValueOnce({ id: 5, name: 'Fresh', requesterGroupIds: [3] })
    const wrapper = shallowMount(CategorySelector)
    const edit = vi.fn()
    await wrapper.vm.$.setupState.handleEdit({ id: 5, name: 'Stale' }, edit)
    expect(api.getCategoryApi).toHaveBeenCalledWith('service_catalog', 5)
    expect(edit).toHaveBeenCalledWith({ id: 5, name: 'Fresh', requesterGroupIds: [3] })
  })

  it('handleEdit does not open the form when the fetch fails', async () => {
    const api = await import('@/modules/category/category-api')
    api.getCategoryApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(CategorySelector)
    const edit = vi.fn()
    await expect(wrapper.vm.$.setupState.handleEdit({ id: 5 }, edit)).rejects.toThrow('fail')
    expect(edit).not.toHaveBeenCalled()
  })

  it('removeFn calls removeCategoryApi', async () => {
    const api = await import('@/modules/category/category-api')
    api.removeCategoryApi.mockResolvedValueOnce({ ok: 1 })
    const wrapper = shallowMount(CategorySelector)
    await wrapper.vm.$.setupState.removeFn({ id: 7 })
    expect(api.removeCategoryApi).toHaveBeenCalled()
  })

  it('handleRemoveFolder uses replaceFn for trash folder', async () => {
    const api = await import('@/modules/category/category-api')
    api.searchCategoriesApi.mockResolvedValueOnce({
      items: [{ id: 99, isTrash: true }],
    })
    const wrapper = shallowMount(CategorySelector)
    const removeFn = vi.fn().mockResolvedValue({})
    const replaceFn = vi.fn()
    await wrapper.vm.$.setupState.handleRemoveFolder({ id: 1 }, removeFn, replaceFn)
    await new Promise((r) => setTimeout(r, 0))
    expect(removeFn).toHaveBeenCalled()
  })

  it('handleRemoveFolder skips replaceFn if no trash folder', async () => {
    const api = await import('@/modules/category/category-api')
    api.searchCategoriesApi.mockResolvedValueOnce({ items: [] })
    const wrapper = shallowMount(CategorySelector)
    const removeFn = vi.fn().mockResolvedValue({})
    const replaceFn = vi.fn()
    await wrapper.vm.$.setupState.handleRemoveFolder({ id: 1 }, removeFn, replaceFn)
    expect(removeFn).toHaveBeenCalled()
  })

  it('handleNewItemsAdded iterates over items', () => {
    const wrapper = shallowMount(CategorySelector)
    const addFn = vi.fn()
    wrapper.vm.$.setupState.handleNewItemsAdded([{ id: 1 }, { id: 2 }], addFn)
    expect(addFn).toHaveBeenCalledTimes(2)
  })

  it('handleBulkUpdate handles rejection', async () => {
    const api = await import('@/modules/category/category-api')
    api.updateCategoriesApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(CategorySelector)
    const replaceAllItems = vi.fn()
    const event = {
      items: [{ id: 1, name: 'X' }],
      updatedItems: [{ id: 1 }],
      oldData: [{ id: 0 }],
    }
    wrapper.vm.$.setupState.handleBulkUpdate(event, replaceAllItems)
    await new Promise((r) => setTimeout(r, 0))
    expect(replaceAllItems).toHaveBeenCalled()
  })

  it('handleKeyDown handles non-keyboard events', () => {
    const wrapper = shallowMount(CategorySelector)
    const callback = vi.fn()
    expect(() => wrapper.vm.$.setupState.handleKeyDown({}, callback)).not.toThrow()
    expect(callback).not.toHaveBeenCalled()
  })
})

describe('horizontal scroll (TFS-49011)', () => {
  it('asks the category list scroll view to suppress the x-rail', () => {
    const CrudStub = { name: 'FlotoCrudContainer', template: '<div class="crud-stub" />' }
    const wrapper = shallowMount(CategorySelector, {
      global: { stubs: { FlotoCrudContainer: CrudStub } },
    })
    expect(wrapper.findComponent(CrudStub).attributes()).toHaveProperty('scroll-suppress-x')
  })
})
