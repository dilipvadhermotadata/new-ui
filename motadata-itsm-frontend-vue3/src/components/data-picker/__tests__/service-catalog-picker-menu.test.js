import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, h } from 'vue'

// service-catalog-picker.test.js covers loading and the plain change path.
// The grouped menu, the keyboard navigation, the multi-select toggle and the
// two triggers are unreached.

const getServiceCatalogsApi = vi.hoisted(() => vi.fn())
const fetchCategories = vi.hoisted(() => vi.fn().mockResolvedValue())
const cat = vi.hoisted(() => ({ byModule: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@modules/service-catalog/service-catalog-api', () => ({ getServiceCatalogsApi }))
vi.mock('@utils/keyevents', () => ({
  keyEvents: { ARROW_DOWN: 'ArrowDown', ARROW_UP: 'ArrowUp', ENTER: 'Enter' },
}))
vi.mock('@/state/category/helpers', async () => {
  const { ref, computed } = await import('vue')
  cat.byModule = ref({})
  return {
    useCategoryComputed: () => ({
      getCategoriesByModule: computed(() => (m) => cat.byModule.value[m]),
    }),
    useCategoryMethods: () => ({ fetchCategories }),
  }
})

import ServiceCatalogPicker from '../service-catalog-picker.vue'

const FlotoScrollDropdown = {
  name: 'FlotoScrollDropdown',
  props: { disabled: Boolean },
  emits: ['show'],
  setup(_, { slots, expose }) {
    expose({ hide: vi.fn() })
    return () =>
      h('div', { class: 'scroll-dropdown' }, [
        slots.trigger?.({ toggle: vi.fn() }),
        slots.default?.(),
      ])
  },
}

const stubs = {
  FlotoScrollDropdown,
  FlotoScrollView: {
    name: 'FlotoScrollView',
    setup(_, { slots }) {
      return () => h('div', { class: 'scroll-view' }, [slots.default?.()])
    },
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: { modelValue: null, placeholder: String },
    emits: ['update:modelValue', 'keydown'],
    setup(_, { slots, expose }) {
      expose({ focus: vi.fn() })
      return () => h('div', { class: 'search-input' }, [slots.prefix?.()])
    },
  },
  MMenu: {
    name: 'MMenu',
    setup:
      (_, { slots }) =>
      () =>
        h('ul', { class: 'menu' }, [slots.default?.()]),
  },
  MMenuItem: {
    name: 'MMenuItem',
    inheritAttrs: false,
    setup(_, { slots, attrs }) {
      return () => h('li', { ...attrs, class: ['menu-item', attrs.class] }, [slots.default?.()])
    },
  },
  MIcon: { name: 'MIcon', props: { name: String }, template: '<i />' },
  DropdownTrigger: {
    name: 'DropdownTrigger',
    props: {
      selectedItem: null,
      asInput: Boolean,
      textOnly: Boolean,
      allowClear: Boolean,
      disabled: Boolean,
      placeholder: String,
      inputClasses: null,
    },
    emits: ['reset'],
    template: '<div class="single-trigger" />',
  },
  MultipleTrigger: {
    name: 'MultipleTrigger',
    props: {
      selectedItems: null,
      options: null,
      asInput: Boolean,
      textOnly: Boolean,
      allowClear: Boolean,
      disabled: Boolean,
      asTag: Boolean,
      placeholder: String,
    },
    emits: ['change'],
    template: '<div class="multi-trigger" />',
  },
}

const ITEMS = [
  { id: 1, name: 'Laptop request', categoryId: 10 },
  { id: 2, name: 'Password reset', categoryId: 20 },
  { id: 3, name: 'Monitor request', categoryId: 10 },
  { id: 4, name: 'Loose end', categoryId: 99 },
]

const st = (w) => w.vm.$.setupState
// The menu is grouped by category, so DOM order is not the order of ITEMS.
const row = (w, key) =>
  w.findAll('.scroll-dropdown-menu-item').find((r) => r.attributes('id') === `item-${key}`)

const factory = async (props = {}, attrs = {}) => {
  const w = mount(ServiceCatalogPicker, { props, attrs, global: { stubs } })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  cat.byModule.value = {
    service_catalog: [
      { id: 10, name: 'Hardware' },
      { id: 20, name: 'Access' },
    ],
  }
  getServiceCatalogsApi.mockResolvedValue({ items: ITEMS })
})

describe('ServiceCatalogPicker — loading the catalogue', () => {
  it('names each service and files it under its category', async () => {
    const w = await factory()
    expect(st(w).loadedServiceCatalog[0]).toMatchObject({
      key: 1,
      text: 'Laptop request',
      categoryName: 'Hardware',
    })
  })

  it('files a service whose category is unknown under a catch-all', async () => {
    const w = await factory()
    expect(st(w).loadedServiceCatalog[3].categoryName).toBe('Uncategorized')
  })

  it('loads the categories before the services', async () => {
    await factory()
    expect(fetchCategories).toHaveBeenCalledWith('service_catalog')
  })

  it('asks for every service by default', async () => {
    await factory()
    expect(getServiceCatalogsApi).toHaveBeenCalledWith({})
  })

  it('narrows to a status when the caller asks', async () => {
    await factory({ status: 'published' })
    expect(getServiceCatalogsApi).toHaveBeenCalledWith({ status: 'published' })
  })

  it('offers nothing when the load fails', async () => {
    getServiceCatalogsApi.mockRejectedValue(new Error('boom'))
    const w = await factory()
    expect(st(w).loadedServiceCatalog).toEqual([])
  })

  it('copes with a module that has no categories', async () => {
    cat.byModule.value = {}
    const w = await factory()
    expect(st(w).loadedServiceCatalog[0].categoryName).toBe('Uncategorized')
  })

  it('exposes what it loaded for the parent', async () => {
    const w = await factory()
    expect(w.vm.loadedServiceCatalog).toHaveLength(4)
  })
})

describe('ServiceCatalogPicker — which services are on offer', () => {
  it('offers them all by default', async () => {
    expect(st(await factory()).options.map((o) => o.key)).toEqual([1, 2, 3, 4])
  })

  it('leaves out the ones the caller excluded', async () => {
    const w = await factory({ excludeIds: [2, 4] })
    expect(st(w).options.map((o) => o.key)).toEqual([1, 3])
  })
})

describe('ServiceCatalogPicker — the grouped menu', () => {
  it('heads each group with its category', async () => {
    const w = await factory()
    expect(w.text()).toContain('Hardware')
    expect(w.text()).toContain('Access')
  })

  it('lists each service under its category', async () => {
    const w = await factory()
    expect(st(w).groupedOptions.Hardware.map((o) => o.key)).toEqual([1, 3])
    expect(st(w).groupedOptions.Access.map((o) => o.key)).toEqual([2])
  })

  it('shows a row per service', async () => {
    const w = await factory()
    expect(w.findAll('.scroll-dropdown-menu-item')).toHaveLength(4)
  })

  it('gives each row an id the keyboard can find', async () => {
    const w = await factory()
    expect(w.findAll('.scroll-dropdown-menu-item')[0].attributes('id')).toBe('item-1')
  })

  it('narrows the menu to what the user searched for', async () => {
    const w = await factory()
    st(w).searchTerm = 'Password'
    await nextTick()
    expect(w.findAll('.scroll-dropdown-menu-item')).toHaveLength(1)
    expect(w.text()).toContain('Password reset')
  })

  it('shows nothing when the search matches no service', async () => {
    const w = await factory()
    st(w).searchTerm = 'zzzzz'
    await nextTick()
    expect(w.findAll('.scroll-dropdown-menu-item')).toHaveLength(0)
  })

  it('marks the chosen service', async () => {
    const w = await factory({ modelValue: 2 })
    const rows = w.findAll('.scroll-dropdown-menu-item')
    expect(rows.find((r) => r.attributes('id') === 'item-2').classes()).toContain(
      'value-active-item'
    )
    expect(rows.find((r) => r.attributes('id') === 'item-1').classes()).not.toContain(
      'value-active-item'
    )
  })

  it('marks every chosen service in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 3] })
    const marked = w.findAll('.value-active-item').map((r) => r.attributes('id'))
    expect(marked).toEqual(['item-1', 'item-3'])
  })

  it('marks the row the keyboard is on', async () => {
    const w = await factory()
    st(w).focusedItem = '3'
    await nextTick()
    const row = w.findAll('.scroll-dropdown-menu-item').find((r) => r.attributes('id') === 'item-3')
    expect(row.classes()).toContain('ant-dropdown-menu-item-selected')
  })

  it('greys out a service that cannot be requested', async () => {
    getServiceCatalogsApi.mockResolvedValue({
      items: [{ id: 1, name: 'Gone', categoryId: 10, disabled: true }],
    })
    const w = await factory()
    expect(w.find('.scroll-dropdown-menu-item').classes()).toContain(
      'ant-dropdown-menu-item-disabled'
    )
  })
})

describe('ServiceCatalogPicker — picking a service', () => {
  it('takes the one the user clicked and closes', async () => {
    const w = await factory()
    await row(w, 2).trigger('click')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
    expect(w.emitted('change').at(-1)).toEqual([2])
    expect(w.emitted('selected').at(-1)).toEqual([expect.objectContaining({ key: 2 })])
    expect(w.emitted('serviceCatalogSelected').at(-1)).toEqual([
      expect.objectContaining({ key: 2 }),
    ])
  })

  it('reports the unassigned value when the choice is cleared', async () => {
    const w = await factory({ modelValue: 2 })
    st(w).handleChange(undefined)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
    expect(w.emitted('change').at(-1)).toEqual([0])
  })

  it('clears the choice from the trigger', async () => {
    const w = await factory({ modelValue: 2 })
    await w.findComponent({ name: 'DropdownTrigger' }).vm.$emit('reset')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('adds to the selection in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    await row(w, 2).trigger('click')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1, 2]])
    expect(w.emitted('blur')).toHaveLength(1)
  })

  // Clicking a chosen service again is how it gets removed.
  it('removes an already-chosen service in multi-select', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 2] })
    await row(w, 2).trigger('click')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1]])
  })

  it('starts a selection from nothing in multi-select', async () => {
    const w = await factory({ multiple: true })
    await row(w, 1).trigger('click')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1]])
  })

  it('names every chosen service for the parent', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    await row(w, 2).trigger('click')
    expect(
      w
        .emitted('selected')
        .at(-1)[0]
        .map((o) => o.key)
    ).toEqual([1, 2])
    expect(
      w
        .emitted('serviceCatalogSelected')
        .at(-1)[0]
        .map((o) => o.key)
    ).toEqual([1, 2])
  })

  it('takes the selection the multi-trigger reports', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    await w.findComponent({ name: 'MultipleTrigger' }).vm.$emit('change', [1, 3])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1, 3]])
  })
})

describe('ServiceCatalogPicker — the trigger', () => {
  it('shows the chosen service', async () => {
    const w = await factory({ modelValue: 2 })
    expect(w.findComponent({ name: 'DropdownTrigger' }).props('selectedItem')).toMatchObject({
      key: 2,
    })
  })

  it('resolves a value that arrived as a string', async () => {
    const w = await factory({ modelValue: '2' })
    expect(st(w).selectedItem).toMatchObject({ key: 2 })
  })

  it('shows nothing chosen until one is', async () => {
    expect(st(await factory()).selectedItem).toBeUndefined()
  })

  it('shows nothing chosen while the catalogue is empty', async () => {
    getServiceCatalogsApi.mockResolvedValue({ items: [] })
    expect(st(await factory({ modelValue: 2 })).selectedItem).toBeUndefined()
  })

  it('switches to the multi trigger in multi-select', async () => {
    const w = await factory({ multiple: true })
    expect(w.findComponent({ name: 'MultipleTrigger' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'DropdownTrigger' }).exists()).toBe(false)
  })

  it('lists the chosen keys for the multi trigger', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 3] })
    expect(w.findComponent({ name: 'MultipleTrigger' }).props('selectedItems')).toEqual([1, 3])
  })

  it('lists nothing when nothing is chosen', async () => {
    const w = await factory({ multiple: true })
    expect(w.findComponent({ name: 'MultipleTrigger' }).props('selectedItems')).toEqual([])
  })

  it('leaves out a chosen key that no longer exists', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 99] })
    expect(w.findComponent({ name: 'MultipleTrigger' }).props('selectedItems')).toEqual([1])
  })

  it('locks a disabled picker', async () => {
    const w = await factory({ disabled: true })
    expect(w.findComponent(FlotoScrollDropdown).props('disabled')).toBe(true)
    expect(w.findComponent({ name: 'DropdownTrigger' }).props('disabled')).toBe(true)
  })

  it('forwards the caller styling to the single trigger', async () => {
    const w = await factory({ asInput: true, textOnly: true, inputClasses: 'w-40' })
    const trigger = w.findComponent({ name: 'DropdownTrigger' })
    expect(trigger.props('asInput')).toBe(true)
    expect(trigger.props('textOnly')).toBe(true)
    expect(trigger.props('inputClasses')).toBe('w-40')
  })

  it('forwards the tag styling to the multi trigger', async () => {
    const w = await factory({ multiple: true, asTag: true })
    expect(w.findComponent({ name: 'MultipleTrigger' }).props('asTag')).toBe(true)
  })
})

describe('ServiceCatalogPicker — opening the menu', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('puts the cursor in the search box', async () => {
    const w = mount(ServiceCatalogPicker, { global: { stubs } })
    await w.findComponent(FlotoScrollDropdown).vm.$emit('show')
    vi.advanceTimersByTime(200)
    expect(st(w).searchBox.focus).toHaveBeenCalled()
  })

  it('forgets which row the keyboard was on', async () => {
    const w = mount(ServiceCatalogPicker, { global: { stubs } })
    st(w).focusedItem = '2'
    await w.findComponent(FlotoScrollDropdown).vm.$emit('show')
    vi.advanceTimersByTime(200)
    expect(st(w).focusedItem).toBeNull()
  })
})

describe('ServiceCatalogPicker — moving through the menu with the keyboard', () => {
  const key = (w, k) => st(w).handleKeyDown({ key: k })

  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (fn) => fn())
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('starts on the first row when moving down', async () => {
    const w = await factory()
    key(w, 'ArrowDown')
    expect(st(w).focusedItem).toBe('1')
  })

  it('moves on to the next row', async () => {
    const w = await factory()
    st(w).focusedItem = '1'
    await nextTick()
    key(w, 'ArrowDown')
    expect(st(w).focusedItem).toBe('3')
  })

  it('stops at the last row', async () => {
    const w = await factory()
    st(w).focusedItem = '4'
    await nextTick()
    key(w, 'ArrowDown')
    expect(st(w).focusedItem).toBe('4')
  })

  it('moves back to the previous row', async () => {
    const w = await factory()
    st(w).focusedItem = '3'
    await nextTick()
    key(w, 'ArrowUp')
    expect(st(w).focusedItem).toBe('1')
  })

  it('stops at the first row', async () => {
    const w = await factory()
    st(w).focusedItem = '1'
    await nextTick()
    key(w, 'ArrowUp')
    expect(st(w).focusedItem).toBe('1')
  })

  it('scrolls the focused row into view', async () => {
    const w = await factory()
    st(w).focusedItem = '3'
    await nextTick()
    key(w, 'ArrowDown')
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('scrolls nothing when no row has focus', async () => {
    const w = await factory()
    st(w).scrollActiveItemToView()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('takes the focused row on enter', async () => {
    const w = await factory()
    st(w).focusedItem = '2'
    await nextTick()
    key(w, 'Enter')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
  })

  it('ignores any other key', async () => {
    const w = await factory()
    key(w, 'Escape')
    expect(st(w).focusedItem).toBeNull()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('ServiceCatalogPicker — what it passes through to the dropdown', () => {
  it('does not forward an options attribute, which it computes itself', async () => {
    const w = await factory({}, { options: [{ key: 9 }], 'data-x': '1' })
    expect(st(w).attrs.options).toBeUndefined()
    expect(st(w).attrs['data-x']).toBe('1')
  })

  it('does not re-bind the events it handles itself', async () => {
    const w = await factory({}, { change: vi.fn(), show: vi.fn(), 'data-x': '1' })
    expect(st(w).listeners.change).toBeUndefined()
    expect(st(w).listeners.show).toBeUndefined()
    expect(st(w).listeners['data-x']).toBe('1')
  })
})
