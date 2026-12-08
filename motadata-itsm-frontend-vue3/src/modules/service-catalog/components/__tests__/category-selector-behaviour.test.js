import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

const api = vi.hoisted(() => ({
  removeCategoryApi: vi.fn(),
  updateCategoriesApi: vi.fn(),
  updateCategoryApi: vi.fn(),
  createCategoryApi: vi.fn(),
  getCategoryApi: vi.fn(),
  searchCategoriesApi: vi.fn(),
  getCategoryKeywordsApi: vi.fn(),
  fetchCategories: vi.fn(),
}))
const ctl = vi.hoisted(() => ({ portal: null }))

vi.mock('@/modules/category/category-api', () => api)
vi.mock('@/state/category', () => ({
  useCategoryMethods: () => ({ fetchCategories: api.fetchCategories }),
}))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }
})
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/components/sortable/sortable-list.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'SortableList',
      props: ['modelValue', 'disabled'],
      emits: ['update'],
      setup:
        (p, { slots }) =>
        () =>
          hh(
            'ul',
            { 'data-disabled': String(p.disabled) },
            (p.modelValue || []).map((item) => slots.item({ item }))
          ),
    }),
  }
})
vi.mock('../service-category-item.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ServiceCategoryItem',
      props: ['folder', 'active', 'disabled'],
      emits: ['click', 'edit', 'remove', 'keydown'],
      setup: (p) => () => hh('li', { 'data-active': String(p.active) }, p.folder.name),
    }),
  }
})
vi.mock('../service-category-form.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ServiceCategoryForm',
      props: ['folder', 'availableKeywords', 'moduleName'],
      setup: () => () => hh('div'),
    }),
  }
})

import CategorySelector from '../category-selector.vue'

describe('CategorySelector behaviour', () => {
  const wrappers = []
  const items = [
    { id: 1, name: 'Hardware' },
    { id: 2, name: 'Software' },
  ]
  const mountIt = (props = {}, crudOpts = {}) => {
    const crud = crudContainerStub({ items, ...crudOpts })
    const w = mount(CategorySelector, {
      props,
      global: { stubs: { FlotoCrudContainer: crud.stub, MTooltip: slotStub('MTooltip') } },
    })
    wrappers.push(w)
    return { w, crud }
  }

  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset())
    api.removeCategoryApi.mockResolvedValue({})
    api.updateCategoriesApi.mockResolvedValue([])
    api.updateCategoryApi.mockResolvedValue({ id: 1 })
    api.createCategoryApi.mockResolvedValue({ id: 3 })
    api.getCategoryApi.mockResolvedValue({ id: 1, name: 'Fresh' })
    api.searchCategoriesApi.mockResolvedValue({ items: [] })
    api.getCategoryKeywordsApi.mockResolvedValue({ k: 1 })
    ctl.portal.value = false
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('loads category keywords on mount for the form', async () => {
    const { w } = mountIt()
    await flushPromises()
    expect(api.getCategoryKeywordsApi).toHaveBeenCalledWith('category')
    expect(w.vm.$.setupState.supportedData).toEqual({ k: 1 })
  })

  it('renders "all" plus each category, marking the selected one active', () => {
    const { w } = mountIt({ modelValue: { id: 2 } })
    const rows = w.findAllComponents({ name: 'ServiceCategoryItem' })
    expect(rows.map((r) => r.text())).toEqual(['all_service_category', 'Hardware', 'Software'])
    expect(rows.map((r) => r.attributes('data-active'))).toEqual(['false', 'false', 'true'])
  })

  it('marks "all" active when model id is 0 and nothing when model is undefined', () => {
    expect(
      mountIt({ modelValue: { id: 0 } })
        .w.findAllComponents({ name: 'ServiceCategoryItem' })[0]
        .attributes('data-active')
    ).toBe('true')
    expect(
      mountIt()
        .w.findAllComponents({ name: 'ServiceCategoryItem' })
        .every((r) => r.attributes('data-active') === 'false')
    ).toBe(true)
  })

  it('selecting a row or "all" emits the category', async () => {
    const { w } = mountIt()
    const rows = w.findAllComponents({ name: 'ServiceCategoryItem' })
    await rows[0].vm.$emit('click')
    await rows[2].vm.$emit('click')
    expect(w.emitted('update:modelValue')).toEqual([[{ id: 0 }], [items[1]]])
  })

  it('Enter on a row selects it, other keys do not', async () => {
    const { w } = mountIt()
    const rows = w.findAllComponents({ name: 'ServiceCategoryItem' })
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
    await rows[1].vm.$emit('keydown', enter)
    await rows[0].vm.$emit('keydown', new KeyboardEvent('keydown', { key: 'Enter' }))
    await rows[2].vm.$emit('keydown', new KeyboardEvent('keydown', { key: 'x' }))
    expect(enter.defaultPrevented).toBe(true)
    expect(w.emitted('update:modelValue')).toEqual([[items[0]], [{ id: 0 }]])
  })

  it('hides the add button and disables sorting when disabled', () => {
    const { w } = mountIt({ disabled: true })
    expect(w.find('.stub-MButton').exists()).toBe(false)
    expect(w.find('ul').attributes('data-disabled')).toBe('true')
  })

  it('shows the add button and enables sorting by default; creating calls the container', async () => {
    const { w, crud } = mountIt()
    expect(w.find('ul').attributes('data-disabled')).toBe('false')
    await w.find('.stub-MButton').trigger('click')
    expect(crud.spies.create).toHaveBeenCalled()
  })

  it('a non-default sort disables drag reordering and refetches', async () => {
    const { w, crud } = mountIt()
    await w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'name_asc')
    expect(w.vm.$.setupState.sortType).toBe('name_asc')
    expect(crud.spies.refreshList).toHaveBeenCalled()
    expect(w.find('ul').attributes('data-disabled')).toBe('true')
  })

  it('typing in the search box refreshes the list', async () => {
    const { w, crud } = mountIt()
    await w.findComponent({ name: 'MInput' }).vm.$emit('change')
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })

  it('sorting a list updates only moved rows with new order numbers', async () => {
    const { w, crud } = mountIt()
    await w.findComponent({ name: 'SortableList' }).vm.$emit('update', {
      items: [items[1], items[0]],
      updatedItems: [{ id: 1 }],
      oldData: items,
    })
    expect(crud.spies.replaceAllItems).toHaveBeenCalledWith([items[1], items[0]])
    expect(api.updateCategoriesApi).toHaveBeenCalledWith('service_catalog', [
      { id: 1, name: 'Hardware', order: 2 },
    ])
  })

  it('restores the old order when the reorder call fails', async () => {
    api.updateCategoriesApi.mockRejectedValue(new Error('x'))
    const { w, crud } = mountIt()
    await w.findComponent({ name: 'SortableList' }).vm.$emit('update', {
      items: [items[1], items[0]],
      updatedItems: [{ id: 1 }],
      oldData: items,
    })
    await flushPromises()
    expect(crud.spies.replaceAllItems).toHaveBeenLastCalledWith(items)
  })

  it('editing a row fetches a fresh copy and opens the form with it', async () => {
    const { w, crud } = mountIt()
    await w.findAllComponents({ name: 'ServiceCategoryItem' })[1].vm.$emit('edit')
    await flushPromises()
    expect(api.getCategoryApi).toHaveBeenCalledWith('service_catalog', 1)
    expect(crud.spies.edit).toHaveBeenCalled()
  })

  it('removing a row replaces it with the trash folder when one exists', async () => {
    const trash = { id: 9, isTrash: true }
    api.searchCategoriesApi.mockResolvedValue({ items: [{ id: 4 }, trash] })
    const { w, crud } = mountIt()
    await w.findAllComponents({ name: 'ServiceCategoryItem' })[1].vm.$emit('remove')
    await flushPromises()
    expect(crud.spies.remove).toHaveBeenCalledWith(items[0])
    expect(api.searchCategoriesApi).toHaveBeenCalledWith('service_catalog', {}, 1)
    expect(crud.spies.replaceItem).toHaveBeenCalledWith(trash)
  })

  it('removing a row without a trash folder leaves the list alone', async () => {
    const { w, crud } = mountIt()
    await w.findAllComponents({ name: 'ServiceCategoryItem' })[1].vm.$emit('remove')
    await flushPromises()
    expect(crud.spies.replaceItem).not.toHaveBeenCalled()
  })

  it('load more is wired to the container pager', async () => {
    const { w } = mountIt()
    expect(w.text()).toContain('load_more')
  })

  describe('edit form', () => {
    it.each([
      [{ id: 0 }, 'add_service_category', 'add'],
      [{ id: 5 }, 'edit_service_category', 'update'],
    ])('labels the form for %j', (editingItem, header, action) => {
      const { w } = mountIt({}, { editingItem })
      expect(w.find('[data-slot="form-header"]').text()).toBe(header)
      expect(w.find('#add-update-btn, [data-slot="form-actions"] .stub-MButton').text()).toBe(
        action
      )
    })

    it('passes keywords and the editing item to the form and wires submit and cancel', async () => {
      const editingItem = { id: 5 }
      const { w, crud } = mountIt({}, { editingItem })
      await flushPromises()
      const form = w.findComponent({ name: 'ServiceCategoryForm' })
      expect(form.props()).toMatchObject({
        folder: editingItem,
        moduleName: 'service_catalog',
        availableKeywords: { k: 1 },
      })
      expect(form.attributes('tabindex')).toBe('0')
      const [submit, cancel] = w.findAll('[data-slot="form-actions"] .stub-MButton')
      await submit.trigger('click')
      await cancel.trigger('click')
      expect(crud.spies.submit).toHaveBeenCalled()
      expect(crud.spies.cancel).toHaveBeenCalled()
    })

    it('removes the form header and takes the form out of tab order when disabled', () => {
      const { w } = mountIt({ disabled: true }, { editingItem: { id: 5 } })
      expect(w.find('[data-slot="form-header"]').exists()).toBe(false)
      expect(w.findComponent({ name: 'ServiceCategoryForm' }).attributes('tabindex')).toBe('-1')
    })
  })

  describe('crud callbacks', () => {
    it.each([
      ['createFn', 'createCategoryApi'],
      ['updateFn', 'updateCategoryApi'],
      ['removeFn', 'removeCategoryApi'],
    ])('%s calls the API then refreshes the shared category store', async (fn, apiName) => {
      const { w } = mountIt()
      const res = await w.vm.$.setupState[fn]({ id: 1 })
      expect(api[apiName]).toHaveBeenCalledWith('service_catalog', { id: 1 })
      expect(api.fetchCategories).toHaveBeenCalledWith('service_catalog')
      expect(res).toBeDefined()
    })

    it('getCategories scopes to public categories for portal users and emits the result', async () => {
      ctl.portal.value = true
      api.searchCategoriesApi.mockResolvedValue({ items: [1] })
      const { w } = mountIt()
      w.vm.$.setupState.query = 'net'
      const data = await w.vm.$.setupState.getCategories(10, 20)
      expect(api.searchCategoriesApi).toHaveBeenCalledWith(
        'service_catalog',
        { name: 'net', isPublic: true },
        10,
        20,
        {}
      )
      expect(w.emitted('categories-loaded')[0]).toEqual([data])
    })
  })
})
