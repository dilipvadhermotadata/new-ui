import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

// base-location-picker.test.js stubs @/data/recursive out, so the option
// building never actually runs, and the archived recovery on mount is only
// poked at directly. These tests run the real hierarchy helpers.

const searchLocationsApi = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const loc = vi.hoisted(() => ({ options: null, leafRequest: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))
vi.mock('@/state/location', async () => {
  const { ref } = await import('vue')
  loc.options = ref([])
  loc.leafRequest = ref(false)
  return {
    useLocationComputed: () => ({ locationOptions: loc.options }),
    useLocationConfigComputed: () => ({ requestOnlyLeafNodeSelectable: loc.leafRequest }),
    useLocationMethods: () => ({
      resolveLocations: (ids) => {
        buildRel('id', 'in', ids, 'long', 'db')
        return searchLocationsApi({}, undefined, undefined, { archived: true }).then(
          (d) => d.items || []
        )
      },
    }),
  }
})

import LocationPicker from '../_base-location-picker.vue'

// The global stub declares no props and renders only the default slot.
const FlotoTreePicker = {
  name: 'FlotoTreePicker',
  props: {
    options: null,
    value: null,
    multiple: Boolean,
    asInput: Boolean,
    onlyLeafNodeSelectable: Boolean,
    unassignedValue: null,
    placeholder: String,
    searchable: Boolean,
  },
  emits: ['blur', 'show', 'update:value', 'selected'],
  setup(_, { slots }) {
    return () => h('div', { class: 'tree' }, [slots.trigger?.({ toggle: 'T' })])
  },
}

// India > Gujarat > Ahmedabad, a sibling country, and an archived site.
const TREE = [
  {
    id: 1,
    name: 'India',
    order: 1,
    children: [
      {
        id: 2,
        name: 'Gujarat',
        order: 1,
        parentId: 1,
        children: [{ id: 3, name: 'Ahmedabad', order: 1, parentId: 2 }],
      },
    ],
  },
  { id: 4, name: 'Germany', order: 2 },
  { id: 5, name: 'Closed Site', order: 3, archived: true },
]

const st = (w) => w.vm.$.setupState
const ids = (nodes) => nodes.map((n) => n.id)

const factory = async (props = {}, attrs = {}, slots = {}) => {
  const w = shallowMount(LocationPicker, {
    props: { moduleName: 'request', ...props },
    attrs,
    slots,
    global: { stubs: { FlotoTreePicker } },
  })
  await flushPromises()
  return w
}

const opened = async (props = {}, attrs = {}) => {
  const w = await factory(props, attrs)
  await w.findComponent(FlotoTreePicker).vm.$emit('show')
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  loc.options.value = TREE
  loc.leafRequest.value = false
  searchLocationsApi.mockResolvedValue({ items: [] })
})

describe('FlotoLocationPicker — options before the tree is opened', () => {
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
    expect(ids(st(await factory({ modelValue: 3 })).lazyOptions)).not.toContain(4)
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
    expect(st(await factory({ modelValue: ['abc'] })).lazyOptions).toEqual([])
  })

  it('ignores a null entry in a multi-selection', async () => {
    const w = await factory({ modelValue: [null, 4], multiple: true })
    expect(ids(st(w).lazyOptions)).toEqual([4])
  })

  it('offers nothing when there are no locations at all', async () => {
    loc.options.value = []
    expect(st(await factory({ modelValue: 3 })).lazyOptions).toEqual([])
  })
})

describe('FlotoLocationPicker — options once the tree is opened', () => {
  it('builds the full tree', async () => {
    const opts = st(await opened()).lazyOptions
    expect(ids(opts)).toEqual([1, 4])
    expect(ids(opts[0].children[0].children)).toEqual([3])
  })

  it('drops archived locations', async () => {
    expect(ids(st(await opened()).lazyOptions)).not.toContain(5)
  })

  it('orders the locations by their configured order', async () => {
    loc.options.value = [
      { id: 9, name: 'Z', order: 2 },
      { id: 8, name: 'A', order: 1 },
    ]
    expect(ids(st(await opened()).lazyOptions)).toEqual([8, 9])
  })

  // An archived location that is still selected has to stay visible, or an
  // existing record would render a blank location field.
  it('keeps a selected archived location, locked', async () => {
    const w = await opened({ modelValue: 5 })
    const stale = st(w).lazyOptions.find((o) => o.id === 5)
    expect(stale).toBeDefined()
    expect(stale.disabled).toBe(true)
  })

  it('does not duplicate a selected location that is still active', async () => {
    const w = await opened({ modelValue: 4 })
    expect(st(w).lazyOptions.filter((o) => o.id === 4)).toHaveLength(1)
  })

  it('offers nothing when there are no locations at all', async () => {
    loc.options.value = []
    expect(st(await opened()).lazyOptions).toEqual([])
  })
})

describe('FlotoLocationPicker — caller-supplied options', () => {
  it('leads with them', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, name: 'Any' }] })
    expect(ids(st(w).lazyOptions)).toEqual([99])
  })

  it('keeps them ahead of the real tree once opened', async () => {
    const w = await opened({}, { 'additional-options': [{ id: 99, name: 'Any' }] })
    expect(ids(st(w).lazyOptions)).toEqual([99, 1, 4])
  })

  // The escape hatch exists so a caller can name a value the store lacks
  // without triggering a pointless archived lookup.
  it('accepts a value the caller supplied without looking it up', async () => {
    await factory({ modelValue: 99 }, { 'additional-options': [{ id: 99, name: 'Any' }] })
    expect(searchLocationsApi).not.toHaveBeenCalled()
  })
})

describe('FlotoLocationPicker — recovering a location the store lacks', () => {
  it('looks it up so the field is not blank', async () => {
    searchLocationsApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(searchLocationsApi.mock.calls[0][3]).toEqual({ archived: true })
    expect(st(w).archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('adds what it recovered to the option list', async () => {
    searchLocationsApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(ids(st(w).lazyOptions)).toContain(99)
  })

  it('marks an already-disabled record disabled too', async () => {
    searchLocationsApi.mockResolvedValue({ items: [{ id: 99, disabled: true }] })
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('does not look up a location the store already has', async () => {
    await factory({ modelValue: 3 })
    expect(searchLocationsApi).not.toHaveBeenCalled()
  })

  it('does not look anything up without a value', async () => {
    await factory()
    expect(searchLocationsApi).not.toHaveBeenCalled()
  })

  it('does not look up a non-numeric value', async () => {
    await factory({ modelValue: 'abc' })
    expect(searchLocationsApi).not.toHaveBeenCalled()
  })

  it('looks up only the missing ids of a multi-selection', async () => {
    await factory({ modelValue: [3, 99], multiple: true })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    searchLocationsApi.mockResolvedValue({})
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
  })

  it('clears a single stale value instead when archived values are rejected', async () => {
    const w = await factory({ modelValue: 99, validateArchivedValue: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(searchLocationsApi).not.toHaveBeenCalled()
  })

  it("clears to the caller's own unassigned value", async () => {
    const w = await factory({ modelValue: 99, validateArchivedValue: true, unassignedValue: -1 })
    expect(w.emitted('update:modelValue')[0]).toEqual([-1])
  })

  it('recovers instead of clearing in multi-select', async () => {
    await factory({ modelValue: [99], validateArchivedValue: true, multiple: true })
    expect(searchLocationsApi).toHaveBeenCalled()
  })
})

describe('FlotoLocationPicker — restricting selection to leaf nodes', () => {
  it('follows the module config by default', async () => {
    loc.leafRequest.value = true
    const w = await factory()
    expect(w.findComponent(FlotoTreePicker).props('onlyLeafNodeSelectable')).toBe(true)
  })

  it('allows any node when the config says so', async () => {
    const w = await factory()
    expect(w.findComponent(FlotoTreePicker).props('onlyLeafNodeSelectable')).toBe(false)
  })

  it('reads the config under the transformed module name', async () => {
    loc.leafRequest.value = true
    expect(st(await factory({ moduleName: 'service_catalog' })).isOnlyLeafNodeSelectable).toBe(true)
  })

  it('allows any node when the module has no such config', async () => {
    expect(st(await factory({ moduleName: 'asset' })).isOnlyLeafNodeSelectable).toBe(false)
  })

  it('ignores the config when the caller overrides it', async () => {
    expect(st(await factory({ ignoreHeirarchyConfig: true })).isOnlyLeafNodeSelectable).toBe(true)
  })

  it('allows any node when the caller turns the restriction off', async () => {
    const w = await factory({ onlyLeafNodeSelectable: false, ignoreHeirarchyConfig: true })
    expect(st(w).isOnlyLeafNodeSelectable).toBe(false)
  })
})

describe('FlotoLocationPicker — talking to the tree', () => {
  it('relays a chosen location', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('update:value', 3)
    expect(w.emitted('update:modelValue')[0]).toEqual([3])
  })

  it('relays the selected node for the parent', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('selected', { id: 3 })
    expect(w.emitted('selected')[0]).toEqual([{ id: 3 }])
  })

  it('relays a blur', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('blur')
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('forwards the caller placeholder', async () => {
    const w = await factory({ placeholder: 'pick_location' })
    expect(w.findComponent(FlotoTreePicker).props('placeholder')).toBe('pick_location')
  })

  it('falls back to a translated placeholder', async () => {
    expect((await factory()).findComponent(FlotoTreePicker).props('placeholder')).toBe('select')
  })

  it('renders as an input by default', async () => {
    expect((await factory()).findComponent(FlotoTreePicker).props('asInput')).toBe(true)
  })

  it('lets the caller supply their own trigger', async () => {
    const w = await factory({}, {}, { trigger: '<b class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })
})
