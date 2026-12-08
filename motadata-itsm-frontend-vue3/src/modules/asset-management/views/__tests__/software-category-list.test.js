import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { ASSET_SOFTWARE: 'asset_software' },
}))

const getCategoriesApi = vi.fn(() => Promise.resolve([{ id: 1 }]))
vi.mock('@/state/category/api', () => ({
  getCategoriesApi: (...a) => getCategoriesApi(...a),
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: { name: 'HierarchyExplorer', template: '<div />' },
}))

const removeCategoryApi = vi.fn(() => Promise.resolve())
const updateCategoriesApi = vi.fn(() => Promise.resolve())
const updateCategoryApi = vi.fn(() => Promise.resolve())
const createCategoriesApi = vi.fn(() => Promise.resolve())

vi.mock('@/modules/category/category-api', () => ({
  removeCategoryApi: (...a) => removeCategoryApi(...a),
  updateCategoriesApi: (...a) => updateCategoriesApi(...a),
  updateCategoryApi: (...a) => updateCategoryApi(...a),
  createCategoriesApi: (...a) => createCategoriesApi(...a),
}))

const fetchCategories = vi.fn(() => Promise.resolve())
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories }),
}))

vi.mock('../../components/software-category-list-item.vue', () => ({
  default: { name: 'SoftwareCategoryItem', template: '<div />' },
}))
vi.mock('../../components/software-list-category-form.vue', () => ({
  default: { name: 'SoftwareListCategoryForm', template: '<div />' },
}))

import SoftwareCategoryList from '../software-category-list.vue'

describe('SoftwareCategoryList', () => {
  it('mounts and fetches categories', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await flushPromises()
    expect(getCategoriesApi).toHaveBeenCalledWith('asset_software')
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.data).toEqual([{ id: 1 }])
  })

  it('refreshCategoryCache force-refreshes the category store', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await flushPromises()
    fetchCategories.mockClear()
    w.vm.$.setupState.refreshCategoryCache()
    expect(fetchCategories).toHaveBeenCalledWith('asset_software', { force: true })
  })

  it('addFn refreshes and resolves', async () => {
    const w = shallowMount(SoftwareCategoryList)
    const result = await w.vm.$.setupState.addFn([{ id: 5 }])
    expect(result).toEqual([{ id: 5 }])
  })

  it('createFn calls createCategoriesApi', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await w.vm.$.setupState.createFn([{ name: 'x' }])
    expect(createCategoriesApi).toHaveBeenCalledWith('asset_software', [{ name: 'x' }])
  })

  it('bulkUpdateFn assigns order and calls api', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await w.vm.$.setupState.bulkUpdateFn([{ id: 1 }, { id: 2 }])
    const arg = updateCategoriesApi.mock.calls[0][1]
    expect(arg[0].order).toBe(1)
    expect(arg[1].order).toBe(2)
  })

  it('updateFn calls api and refreshes', async () => {
    updateCategoryApi.mockClear()
    const w = shallowMount(SoftwareCategoryList)
    await w.vm.$.setupState.updateFn({ id: 1 })
    expect(updateCategoryApi).toHaveBeenCalledWith('asset_software', { id: 1 })
  })

  it('removeFn calls remove api', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await w.vm.$.setupState.removeFn({ id: 1 })
    expect(removeCategoryApi).toHaveBeenCalledWith('asset_software', { id: 1 })
  })

  it('loading is set to false after fetch', async () => {
    const w = shallowMount(SoftwareCategoryList)
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  describe('store cache refresh after mutation', () => {
    // Software/asset categories have no socket invalidation, so every mutation
    // must force-refresh the Pinia category cache used by pickers elsewhere.
    it('createFn force-refreshes the category store cache', async () => {
      const w = shallowMount(SoftwareCategoryList)
      fetchCategories.mockClear()
      await w.vm.$.setupState.createFn([{ name: 'x' }])
      expect(fetchCategories).toHaveBeenCalledWith('asset_software', { force: true })
    })

    it('updateFn force-refreshes the category store cache', async () => {
      const w = shallowMount(SoftwareCategoryList)
      fetchCategories.mockClear()
      await w.vm.$.setupState.updateFn({ id: 1 })
      expect(fetchCategories).toHaveBeenCalledWith('asset_software', { force: true })
    })

    it('removeFn force-refreshes the category store cache', async () => {
      const w = shallowMount(SoftwareCategoryList)
      fetchCategories.mockClear()
      await w.vm.$.setupState.removeFn({ id: 1 })
      expect(fetchCategories).toHaveBeenCalledWith('asset_software', { force: true })
    })

    it('bulkUpdateFn force-refreshes the category store cache', async () => {
      const w = shallowMount(SoftwareCategoryList)
      fetchCategories.mockClear()
      await w.vm.$.setupState.bulkUpdateFn([{ id: 1 }, { id: 2 }])
      expect(fetchCategories).toHaveBeenCalledWith('asset_software', { force: true })
    })

    it('does not refresh the cache when a mutation API rejects', async () => {
      updateCategoryApi.mockRejectedValueOnce(new Error('fail'))
      const w = shallowMount(SoftwareCategoryList)
      fetchCategories.mockClear()
      await expect(w.vm.$.setupState.updateFn({ id: 1 })).rejects.toThrow('fail')
      expect(fetchCategories).not.toHaveBeenCalled()
    })
  })
})

describe('SoftwareCategoryList - hierarchy slots', () => {
  const add = vi.fn()
  const addChildren = vi.fn()
  const update = vi.fn()
  const remove = vi.fn()
  const toggle = vi.fn()
  const item = { id: 2, name: 'Browsers' }

  const ExplorerStub = {
    name: 'HierarchyExplorer',
    props: [
      'maxLevel',
      'sortable',
      'defaultValue',
      'addFn',
      'removeFn',
      'bulkUpdateFn',
      'updateFn',
    ],
    setup(_, { slots }) {
      return () => [
        slots['add-action']?.({ add }),
        slots.default?.({
          item,
          canAdd: true,
          toggle,
          update,
          addChildren,
          replaceChildren: vi.fn(),
          remove,
        }),
        slots['item-add-action']?.({ canAdd: false, addChildren, item }),
      ]
    },
  }
  const FormStub = {
    name: 'SoftwareListCategoryForm',
    props: ['apiFn', 'parent'],
    emits: ['submit'],
    setup(_, { slots }) {
      return () => [slots.heading?.(), slots.trigger?.()]
    },
  }
  const ItemStub = {
    name: 'SoftwareCategoryItem',
    props: ['category', 'canAdd', 'toggleExpand', 'disabled'],
    emits: ['update', 'add-children', 'remove', 'current-editing'],
    template: '<div />',
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }

  const build = async () => {
    const w = mount(SoftwareCategoryList, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          HierarchyExplorer: ExplorerStub,
          SoftwareListCategoryForm: FormStub,
          SoftwareCategoryItem: ItemStub,
          MTooltip: TooltipStub,
        },
      },
    })
    await flushPromises()
    return w
  }

  it('renders headings, tooltips and passes the loaded data to the explorer', async () => {
    const w = await build()
    expect(w.text()).toContain('add_category')
    expect(w.text()).toContain('add_sub_category_for_item')
    expect(w.findComponent(ExplorerStub).props('defaultValue')).toEqual([{ id: 1 }])
  })

  it('submit from the root form calls the explorer add', async () => {
    const w = await build()
    const rootForm = w.findAllComponents(FormStub)[0]
    rootForm.vm.$emit('submit', [{ id: 9 }])
    expect(add).toHaveBeenCalledWith([{ id: 9 }])
  })

  it('submit from the sub category form calls addChildren and passes the parent', async () => {
    const w = await build()
    const subForm = w.findAllComponents(FormStub)[1]
    expect(subForm.props('parent')).toEqual(item)
    subForm.vm.$emit('submit', [{ id: 10 }])
    expect(addChildren).toHaveBeenCalledWith([{ id: 10 }])
    expect(w.find('a.invisible').exists()).toBe(true)
  })

  it('item events are forwarded and editing toggles sortable', async () => {
    const w = await build()
    const cat = w.findComponent(ItemStub)
    expect(cat.props('disabled')).toBe(false)
    cat.vm.$emit('update', { id: 2 })
    cat.vm.$emit('add-children', [1])
    cat.vm.$emit('remove')
    expect(update).toHaveBeenCalledWith({ id: 2 })
    expect(addChildren).toHaveBeenCalledWith([1])
    expect(remove).toHaveBeenCalledWith(item)
    cat.vm.$emit('current-editing', true)
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.sortable).toBe(false)
    expect(w.findComponent(ItemStub).props('disabled')).toBe(true)
  })
})
