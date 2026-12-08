import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

// base-category-picker.test.js stubs @/data/recursive out, so the option
// building it drives is never actually exercised, and the archived recovery on
// mount, the suggestion slots and `additional-options` are all unreached.
// These tests run the real hierarchy helpers.

const searchCategoriesApi = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const cat = vi.hoisted(() => ({ byModule: null, leafRequest: null, theme: null }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a ? `${k}:${a.value}` : k), tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))
vi.mock('@/modules/category/category-api', () => ({ searchCategoriesApi }))
vi.mock('../../../data/qualification', () => ({
  buildRelationalQualificationStructure: buildRel,
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: (c, theme) => ({ color: c, theme }),
}))
vi.mock('@/state/preference', async () => {
  const { ref } = await import('vue')
  cat.theme = ref('dark')
  return { usePreferenceComputed: () => ({ theme: cat.theme }) }
})
vi.mock('@/state/category', async () => {
  const { ref, computed } = await import('vue')
  cat.byModule = ref({})
  cat.leafRequest = ref(false)
  return {
    useCategoryComputed: () => ({
      categories: ref([]),
      getCategoriesByModule: computed(() => (m) => cat.byModule.value[m]),
    }),
    useCategoryConfigComputed: () => ({ allowedRequestLeafNode: cat.leafRequest }),
  }
})

import CategoryPicker from '../_base-category-picker.vue'

// The global stub declares no props and renders only the default slot, so
// neither the picker's bindings nor its `trigger` / `before-menu` slots show.
const TreePicker = {
  name: 'TreePicker',
  props: {
    options: null,
    value: null,
    multiple: Boolean,
    fullPath: Boolean,
    asInput: Boolean,
    onlyLeafNodeSelectable: Boolean,
    unassignedValue: null,
    placeholder: String,
    placement: String,
    searchable: Boolean,
  },
  emits: ['blur', 'show', 'update:value', 'selected'],
  setup(_, { slots, expose }) {
    const handleHide = vi.fn()
    expose({ handleHide })
    return () =>
      h('div', { class: 'tree' }, [slots.trigger?.({ toggle: 'T' }), slots['before-menu']?.()])
  },
}

// A three-level tree: Hardware > Laptop > Battery, plus a sibling and an
// archived branch the picker is expected to drop.
const TREE = [
  {
    id: 1,
    name: 'Hardware',
    order: 1,
    children: [
      {
        id: 2,
        name: 'Laptop',
        order: 1,
        parentId: 1,
        children: [{ id: 3, name: 'Battery', order: 1, parentId: 2 }],
      },
    ],
  },
  { id: 4, name: 'Software', order: 2 },
  { id: 5, name: 'Retired', order: 3, archived: true },
]

// The global MTooltip stub renders only its default slot, hiding the chip.
const MTooltip = {
  name: 'MTooltip',
  template: '<div class="tip"><slot name="trigger" /><slot /></div>',
}

const st = (w) => w.vm.$.setupState
const ids = (nodes) => nodes.map((n) => n.id)

const factory = async (props = {}, attrs = {}, slots = {}) => {
  const w = shallowMount(CategoryPicker, {
    props: { moduleName: 'request', ...props },
    attrs,
    slots,
    global: { stubs: { TreePicker, MTooltip } },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  cat.byModule.value = { request: TREE }
  cat.leafRequest.value = false
  searchCategoriesApi.mockResolvedValue({ items: [] })
})

describe('FlotoCategoryPicker — options before the tree is opened', () => {
  it('offers nothing while there is no value to show', async () => {
    expect(st(await factory()).lazyOptions).toEqual([])
  })

  // Building the whole tree for a closed picker is wasted work; only the path
  // down to the current value is needed to render its label.
  it('offers only the path down to the current value', async () => {
    const w = await factory({ modelValue: 3 })
    const opts = st(w).lazyOptions
    expect(ids(opts)).toEqual([1])
    expect(ids(opts[0].children)).toEqual([2])
    expect(ids(opts[0].children[0].children)).toEqual([3])
  })

  it('leaves out branches the value does not sit in', async () => {
    const w = await factory({ modelValue: 3 })
    expect(ids(st(w).lazyOptions)).not.toContain(4)
  })

  it('collects the path for every value in a multi-selection', async () => {
    const w = await factory({ modelValue: [3, 4], multiple: true })
    expect(ids(st(w).lazyOptions)).toEqual([1, 4])
  })

  it('does not repeat a shared ancestor', async () => {
    const w = await factory({ modelValue: [2, 3], multiple: true })
    expect(ids(st(w).lazyOptions)).toEqual([1])
  })

  it('ignores a value that is not a number', async () => {
    const w = await factory({ modelValue: ['abc'] })
    expect(st(w).lazyOptions).toEqual([])
  })

  it('ignores a null entry in a multi-selection', async () => {
    const w = await factory({ modelValue: [null, 4], multiple: true })
    expect(ids(st(w).lazyOptions)).toEqual([4])
  })

  it('offers nothing when the module has no categories at all', async () => {
    cat.byModule.value = {}
    const w = await factory({ modelValue: 3 })
    expect(st(w).lazyOptions).toEqual([])
  })
})

describe('FlotoCategoryPicker — options once the tree is opened', () => {
  const opened = async (props = {}, attrs = {}) => {
    const w = await factory(props, attrs)
    await w.findComponent(TreePicker).vm.$emit('show')
    return w
  }

  it('builds the full tree', async () => {
    const w = await opened()
    const opts = st(w).lazyOptions
    expect(ids(opts)).toEqual([1, 4])
    expect(ids(opts[0].children[0].children)).toEqual([3])
  })

  it('drops archived categories', async () => {
    expect(ids(st(await opened()).lazyOptions)).not.toContain(5)
  })

  it('orders the categories by their configured order', async () => {
    cat.byModule.value = {
      request: [
        { id: 9, name: 'Z', order: 2 },
        { id: 8, name: 'A', order: 1 },
      ],
    }
    expect(ids(st(await opened()).lazyOptions)).toEqual([8, 9])
  })

  // An archived category that is still selected has to stay visible, or an
  // existing ticket would render a blank category field.
  it('keeps a selected archived category, locked', async () => {
    const w = await opened({ modelValue: 5 })
    const stale = st(w).lazyOptions.find((o) => o.id === 5)
    expect(stale).toBeDefined()
    expect(stale.disabled).toBe(true)
  })

  it('does not duplicate a selected category that is still active', async () => {
    const w = await opened({ modelValue: 4 })
    expect(st(w).lazyOptions.filter((o) => o.id === 4)).toHaveLength(1)
  })

  it('falls back to the recovered categories when the module has none', async () => {
    cat.byModule.value = { request: [] }
    searchCategoriesApi.mockResolvedValue({ items: [{ id: 7, name: 'Gone', archived: true }] })
    const w = await opened({ modelValue: 7 })
    await flushPromises()
    expect(ids(st(w).lazyOptions)).toEqual([7])
  })

  it('reads the request tree for a service catalog picker', async () => {
    const w = await opened({ moduleName: 'service_catalog' })
    expect(ids(st(w).lazyOptions)).toEqual([1, 4])
  })
})

describe('FlotoCategoryPicker — caller-supplied options', () => {
  it('leads with them', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, name: 'Custom' }] })
    expect(ids(st(w).lazyOptions)).toEqual([99])
  })

  it('keeps them ahead of the real tree once opened', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, name: 'Custom' }] })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(ids(st(w).lazyOptions)).toEqual([99, 1, 4])
  })
})

describe('FlotoCategoryPicker — recovering a category the store lacks', () => {
  it('looks it up so the field is not blank', async () => {
    searchCategoriesApi.mockResolvedValue({ items: [{ id: 7, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 7 })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [7], 'long', 'db')
    expect(searchCategoriesApi.mock.calls[0][4]).toEqual({ archived: true })
    expect(st(w).archivedOptions[0]).toMatchObject({ id: 7, disabled: true })
  })

  it("looks it up under the caller's own module, not the transformed one", async () => {
    await factory({ modelValue: 7, moduleName: 'service_catalog' })
    expect(searchCategoriesApi.mock.calls[0][0]).toBe('service_catalog')
  })

  it('does not look up a category the store already has', async () => {
    await factory({ modelValue: 4 })
    expect(searchCategoriesApi).not.toHaveBeenCalled()
  })

  it('does not look anything up without a value', async () => {
    await factory()
    expect(searchCategoriesApi).not.toHaveBeenCalled()
  })

  it('does not look up a non-numeric value', async () => {
    await factory({ modelValue: 'abc' })
    expect(searchCategoriesApi).not.toHaveBeenCalled()
  })

  it('looks up only the missing ids of a multi-selection', async () => {
    await factory({ modelValue: [4, 7], multiple: true })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [7], 'long', 'db')
  })

  it('marks an already-disabled record disabled too', async () => {
    searchCategoriesApi.mockResolvedValue({ items: [{ id: 7, disabled: true }] })
    const w = await factory({ modelValue: 7 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    searchCategoriesApi.mockResolvedValue({})
    const w = await factory({ modelValue: 7 })
    expect(st(w).archivedOptions).toEqual([])
  })

  it('clears a single stale value instead when archived values are rejected', async () => {
    const w = await factory({ modelValue: 7, validateArchivedValue: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(searchCategoriesApi).not.toHaveBeenCalled()
  })

  it("clears to the caller's own unassigned value", async () => {
    const w = await factory({ modelValue: 7, validateArchivedValue: true, unassignedValue: -1 })
    expect(w.emitted('update:modelValue')[0]).toEqual([-1])
  })

  it('recovers instead of clearing in multi-select', async () => {
    await factory({ modelValue: [7], validateArchivedValue: true, multiple: true })
    expect(searchCategoriesApi).toHaveBeenCalled()
  })
})

describe('FlotoCategoryPicker — the suggested category', () => {
  it('names the suggestion once it is in the option list', async () => {
    const w = await factory({ suggestedValue: 4 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(st(w).suggestedItem).toMatchObject({ id: 4, name: 'Software' })
  })

  it('suggests nothing while the field already has a value', async () => {
    const w = await factory({ suggestedValue: 4, modelValue: 3 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(st(w).suggestedItem).toBeNull()
  })

  it('suggests nothing when no suggestion was given', async () => {
    expect(st(await factory()).suggestedItem).toBeNull()
  })

  it('suggests nothing for a value that is not among the options', async () => {
    const w = await factory({ suggestedValue: 999 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(st(w).suggestedItem).toBeUndefined()
  })

  // BUG: the theme Ref is handed over unwrapped, so it never equals
  // 'dark_theme' / 'light_theme' and the two contrast branches inside
  // getTagStyleFromColor are dead — the chip keeps its low-contrast tint on a
  // dark background. Every sibling picker (_base-user-group-picker:122,
  // _base-technician-group-picker:127) passes `theme.value`.
  // Fix: `getTagStyleFromColor('#89c53b', preferenceComputed.theme.value)`.
  it('tints the suggestion chip green, but hands the theme over unwrapped', async () => {
    const w = await factory({ suggestedValue: 4 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(st(w).currentStyle.color).toBe('#89c53b')
    expect(st(w).currentStyle.theme).toBe(cat.theme)
    expect(st(w).currentStyle.theme).not.toBe('dark')
  })

  it('tints nothing when there is no suggestion', async () => {
    expect(st(await factory()).currentStyle).toEqual({})
  })

  it('offers the suggestion at the top of the menu', async () => {
    const w = await factory({ suggestedValue: 4 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(w.find('.suggested-item-container').exists()).toBe(true)
    expect(w.text()).toContain('Software')
  })

  it('offers no suggestion row once a value is chosen', async () => {
    const w = await factory({ suggestedValue: 4, modelValue: 4 })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(w.find('.suggested-item-container').exists()).toBe(false)
  })

  it('takes the suggestion, blurs and shuts the tree when clicked', async () => {
    const w = await factory({ suggestedValue: 4 })
    await w.findComponent(TreePicker).vm.$emit('show')
    await w.find('.suggested-item-container').trigger('click')
    expect(w.emitted('update:modelValue')[0]).toEqual([4])
    expect(w.emitted('blur')).toHaveLength(1)
    expect(st(w).treePickerRef.handleHide).toHaveBeenCalled()
  })

  it('takes the suggestion even before the tree has been mounted', async () => {
    const w = await factory({ suggestedValue: 4 })
    st(w).treePickerRef = null
    expect(() => st(w).handleSuggestedItemSelect()).not.toThrow()
  })

  it('shows the suggestion chip in the trigger', async () => {
    const w = await factory({ suggestedValue: 4, asInput: false })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(w.find('.stub-MTag').exists()).toBe(true)
    expect(w.text()).toContain('suggested_value:Software')
  })

  it('shows no chip in an input-style trigger', async () => {
    const w = await factory({ suggestedValue: 4, asInput: true })
    await w.findComponent(TreePicker).vm.$emit('show')
    expect(w.find('.stub-MTag').exists()).toBe(false)
  })

  it('lets the caller replace the trigger entirely', async () => {
    const w = await factory({ suggestedValue: 4 }, {}, { trigger: '<span class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })
})

describe('FlotoCategoryPicker — restricting selection to leaf nodes', () => {
  it('follows the module config by default', async () => {
    cat.leafRequest.value = true
    const w = await factory()
    expect(w.findComponent(TreePicker).props('onlyLeafNodeSelectable')).toBe(true)
  })

  it('allows any node when the config says so', async () => {
    const w = await factory()
    expect(w.findComponent(TreePicker).props('onlyLeafNodeSelectable')).toBe(false)
  })

  it('reads the config under the transformed module name', async () => {
    cat.leafRequest.value = true
    const w = await factory({ moduleName: 'service_catalog' })
    expect(st(w).isOnlyLeafNodeSelectable).toBe(true)
  })

  it('allows any node when the module has no such config', async () => {
    const w = await factory({ moduleName: 'asset' })
    expect(st(w).isOnlyLeafNodeSelectable).toBe(false)
  })

  it('ignores the config when the caller overrides it', async () => {
    const w = await factory({ ignoreHeirarchyConfig: true })
    expect(st(w).isOnlyLeafNodeSelectable).toBe(true)
  })

  it('allows any node when the caller turns the restriction off', async () => {
    const w = await factory({ onlyLeafNodeSelectable: false, ignoreHeirarchyConfig: true })
    expect(st(w).isOnlyLeafNodeSelectable).toBe(false)
  })
})

describe('FlotoCategoryPicker — talking to the tree', () => {
  it('relays a chosen category', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('update:value', 3)
    expect(w.emitted('update:modelValue')[0]).toEqual([3])
  })

  it('relays the selected node for the parent', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('selected', { id: 3 })
    expect(w.emitted('selected')[0]).toEqual([{ id: 3 }])
  })

  it('relays a blur', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('blur')
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('forwards the placeholder, placement and full-path settings', async () => {
    const w = await factory({ placeholder: 'pick_category', placement: 'topLeft', fullPath: true })
    const t = w.findComponent(TreePicker)
    expect(t.props('placeholder')).toBe('pick_category')
    expect(t.props('placement')).toBe('topLeft')
    expect(t.props('fullPath')).toBe(true)
  })

  it('exposes the tree for the parent to drive', async () => {
    const w = await factory()
    expect(w.vm.treePickerRef.handleHide).toBe(st(w).treePickerRef.handleHide)
  })
})
