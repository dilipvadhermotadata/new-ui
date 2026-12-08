import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// The bundled picker suites smoke-test this one; the catalogue load, the
// category grouping, keyboard navigation and the single/multi select paths are
// all unreached.

const getServiceCatalogsApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const fetchCategories = vi.hoisted(() => vi.fn().mockResolvedValue())
const cats = vi.hoisted(() => ({ getter: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@modules/service-catalog/service-catalog-api', () => ({ getServiceCatalogsApi }))
vi.mock('@/state/category/helpers', async () => {
  const { ref } = await import('vue')
  cats.getter = ref(() => [{ id: 10, name: 'Hardware' }])
  return {
    useCategoryComputed: () => ({ getCategoriesByModule: cats.getter }),
    useCategoryMethods: () => ({ fetchCategories }),
  }
})
vi.mock('@utils/arr', () => ({
  searchList: (list, q, key) =>
    list.filter((i) => (i[key] || '').toLowerCase().includes(q.toLowerCase())),
}))
vi.mock('@utils/keyevents', () => ({
  keyEvents: { ARROW_DOWN: 'ArrowDown', ARROW_UP: 'ArrowUp', ENTER: 'Enter' },
}))
vi.mock('@/components/DropdownTrigger.vue', () => ({
  default: { name: 'DropdownTrigger', template: '<div />' },
}))
vi.mock('@/components/tree-picker/multiple-trigger.vue', () => ({
  default: { name: 'MultipleTrigger', template: '<div />' },
}))

import ServiceCatalogPicker from '../service-catalog-picker.vue'

const ITEMS = [
  { id: 1, name: 'Laptop request', categoryId: 10 },
  { id: 2, name: 'Access request', categoryId: 10 },
  { id: 3, name: 'Uncategorised thing', categoryId: 99 },
]

const st = (w) => w.vm.$.setupState

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(ServiceCatalogPicker, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  getServiceCatalogsApi.mockResolvedValue({ items: ITEMS })
  fetchCategories.mockResolvedValue()
  cats.getter.value = () => [{ id: 10, name: 'Hardware' }]
})

describe('ServiceCatalogPicker — loading', () => {
  it('loads the categories before the catalogue', async () => {
    await factory()
    expect(fetchCategories).toHaveBeenCalledWith('service_catalog')
    expect(getServiceCatalogsApi).toHaveBeenCalled()
  })

  it('shapes each service into a picker option', async () => {
    const w = await factory()
    expect(st(w).loadedServiceCatalog[0]).toMatchObject({
      key: 1,
      text: 'Laptop request',
      categoryName: 'Hardware',
    })
  })

  it('labels a service whose category is unknown', async () => {
    const w = await factory()
    expect(st(w).loadedServiceCatalog[2].categoryName).toBe('Uncategorized')
  })

  it('filters the catalogue by status when one is given', async () => {
    await factory({ status: 'published' })
    expect(getServiceCatalogsApi).toHaveBeenCalledWith({ status: 'published' })
  })

  it('asks for everything when no status is given', async () => {
    await factory()
    expect(getServiceCatalogsApi).toHaveBeenCalledWith({})
  })

  it('degrades to an empty list when the load fails', async () => {
    getServiceCatalogsApi.mockRejectedValue(new Error('boom'))
    const w = await factory()
    expect(st(w).loadedServiceCatalog).toEqual([])
  })

  it('tolerates an unresolved category getter', async () => {
    cats.getter.value = null
    const w = await factory()
    expect(st(w).serviceCatalogCategories).toEqual([])
  })

  it('exposes the loaded catalogue to the parent', async () => {
    const w = await factory()
    expect(w.vm.loadedServiceCatalog).toHaveLength(3)
  })
})

describe('ServiceCatalogPicker — options', () => {
  it('offers everything loaded by default', async () => {
    expect(st(await factory()).options).toHaveLength(3)
  })

  it('drops the excluded services', async () => {
    const w = await factory({ excludeIds: [1] })
    expect(st(w).options.map((o) => o.key)).toEqual([2, 3])
  })

  it('drops several excluded services', async () => {
    const w = await factory({ excludeIds: [1, 3] })
    expect(st(w).options.map((o) => o.key)).toEqual([2])
  })

  it('groups the options by category', async () => {
    const w = await factory()
    expect(Object.keys(st(w).groupedOptions).sort()).toEqual(['Hardware', 'Uncategorized'])
    expect(st(w).groupedOptions.Hardware).toHaveLength(2)
  })

  it('narrows the groups to the search term', async () => {
    const w = await factory()
    st(w).searchTerm = 'Laptop'
    await flushPromises()
    expect(st(w).groupedOptions.Hardware).toHaveLength(1)
  })

  it('groups nothing when the search matches nothing', async () => {
    const w = await factory()
    st(w).searchTerm = 'nothing-matches'
    await flushPromises()
    expect(Object.keys(st(w).groupedOptions)).toEqual([])
  })
})

describe('ServiceCatalogPicker — resolving the selection', () => {
  it('resolves the selected service', async () => {
    const w = await factory({ modelValue: 2 })
    expect(st(w).selectedItem.text).toBe('Access request')
  })

  it('resolves a numeric id given as a string', async () => {
    const w = await factory({ modelValue: '2' })
    expect(st(w).selectedItem.text).toBe('Access request')
  })

  it('resolves nothing for an unknown id', async () => {
    expect(st(await factory({ modelValue: 999 })).selectedItem).toBeUndefined()
  })

  it('resolves nothing before the catalogue loads', async () => {
    getServiceCatalogsApi.mockResolvedValue({ items: [] })
    expect(st(await factory({ modelValue: 1 })).selectedItem).toBeUndefined()
  })

  it('resolves every selected service in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 2] })
    expect(st(w).selectedItem.map((i) => i.key)).toEqual([1, 2])
  })

  it('lists the resolved keys, skipping ones it could not resolve', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 999] })
    expect(st(w).selectedItemFormMultiple).toEqual([1])
  })

  it('lists nothing in single-select mode', async () => {
    expect(st(await factory({ modelValue: 1 })).selectedItemFormMultiple).toEqual([])
  })
})

describe('ServiceCatalogPicker — choosing a service', () => {
  it('emits the chosen id and the resolved option', async () => {
    const w = await factory()
    st(w).selectItem({ key: 2 })
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
    expect(w.emitted('change')[0]).toEqual([2])
    expect(w.emitted('selected')[0][0]).toMatchObject({ key: 2 })
  })

  it('also emits the catalogue-specific event consumers listen for', async () => {
    const w = await factory()
    st(w).selectItem({ key: 2 })
    expect(w.emitted('serviceCatalogSelected')[0][0]).toMatchObject({ key: 2 })
  })

  // Clearing must send the unassigned sentinel rather than undefined.
  it('sends the unassigned sentinel when cleared', async () => {
    const w = await factory()
    st(w).handleChange(undefined)
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('adds to the selection in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    st(w).selectItem({ key: 2 })
    expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2]])
  })

  it('removes an already-chosen service in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 2] })
    st(w).selectItem({ key: 1 })
    expect(w.emitted('update:modelValue')[0]).toEqual([[2]])
  })

  it('starts a fresh multi-selection from nothing', async () => {
    const w = await factory({ multiple: true })
    st(w).selectItem({ key: 1 })
    expect(w.emitted('update:modelValue')[0]).toEqual([[1]])
  })

  it('reports blur after a multi-select change so validation can run', async () => {
    const w = await factory({ multiple: true, modelValue: [] })
    st(w).selectItem({ key: 1 })
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('emits the resolved options for a multi-selection', async () => {
    const w = await factory({ multiple: true, modelValue: [] })
    st(w).selectItem({ key: 1 })
    expect(w.emitted('selected')[0][0].map((o) => o.key)).toEqual([1])
  })
})

describe('ServiceCatalogPicker — keyboard navigation', () => {
  const withMenu = async (ids, focused) => {
    const w = await factory()
    const els = ids.map((id) => ({ id: `item-${id}` }))
    st(w).menuRef = { $el: { querySelectorAll: () => els, querySelector: () => null } }
    st(w).focusedItem = focused
    return w
  }

  it('moves focus down the list', async () => {
    const w = await withMenu([1, 2, 3], '1')
    st(w).handleKeyDown({ key: 'ArrowDown' })
    await new Promise((r) => requestAnimationFrame(r))
    expect(st(w).focusedItem).toBe('2')
  })

  it('moves focus back up the list', async () => {
    const w = await withMenu([1, 2, 3], '2')
    st(w).handleKeyDown({ key: 'ArrowUp' })
    await new Promise((r) => requestAnimationFrame(r))
    expect(st(w).focusedItem).toBe('1')
  })

  it('stays put at the bottom of the list', async () => {
    const w = await withMenu([1, 2, 3], '3')
    st(w).handleKeyDown({ key: 'ArrowDown' })
    await new Promise((r) => requestAnimationFrame(r))
    expect(st(w).focusedItem).toBe('3')
  })

  it('selects the focused service on enter', async () => {
    const w = await withMenu([1, 2, 3], '2')
    st(w).handleKeyDown({ key: 'Enter' })
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('ignores any other key', async () => {
    const w = await withMenu([1, 2, 3], '1')
    st(w).handleKeyDown({ key: 'a' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('does not throw when the menu has not rendered', async () => {
    const w = await factory()
    st(w).menuRef = null
    expect(() => st(w).handleKeyDown({ key: 'ArrowDown' })).not.toThrow()
  })
})
