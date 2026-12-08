import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

// base-asset-type-picker.test.js covers the basics. The permission-derived
// type list, the icon naming, the option rows, the prefix icon, the selected
// echo on change and the archived recovery are unreached.

const searchAssetTypesApi = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const store = vi.hoisted(() => ({ assetTypes: null, modules: null }))
const select = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'hw',
    ASSET_SOFTWARE: 'sw',
    ASSET_NON_IT: 'nonit',
    ASSET_CONSUMABLE: 'cons',
  },
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    hw: 'Hardware',
    sw: 'Software',
    nonit: 'Non IT',
    cons: 'Consumable',
  },
}))
vi.mock('@modules/asset-management/api/asset-type-api', () => ({ searchAssetTypesApi }))
vi.mock('../../../data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))
vi.mock('@state/asset-type/helpers', async () => {
  const { ref } = await import('vue')
  store.assetTypes = ref([])
  return { useAssetTypeComputed: () => ({ assetTypes: store.assetTypes }) }
})
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  store.modules = ref([])
  return { usePreferenceComputed: () => ({ myAllowedModules: store.modules }) }
})
vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CutomIcon',
    props: { name: String, size: String },
    template: '<i class="ci" />',
  },
}))
// shallowMount would stub the real TreePicker away, hiding all three slots, so
// this replacement is registered as a stub rather than only mocked.
const TreePicker = {
  name: 'TreePicker',
  props: {
    options: null,
    value: null,
    multiple: Boolean,
    disabled: Boolean,
    placeholder: String,
    unassignedValue: null,
    searchable: Boolean,
  },
  emits: ['blur', 'update:value', 'change', 'selected'],
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'tree' }, [
        slots.trigger?.({ toggle: 'T' }),
        ...(props.options || []).map((item) => slots.item?.({ item, select })),
        slots['trigger-prefix-text']?.({ item: (props.options || [])[0] || {} }),
      ])
  },
}

import AssetTypePicker from '../_base-asset-type-picker.vue'

const HARDWARE = {
  id: 1,
  name: 'Hardware',
  systemName: 'Hardware',
  order: 1,
  children: [
    { id: 2, name: 'Laptop', systemName: 'Laptop', order: 1, parentId: 1 },
    { id: 3, name: 'Printer', systemName: 'Printer (Shared)', order: 2, parentId: 1 },
  ],
}
const SOFTWARE = { id: 4, name: 'Software', systemName: 'Software', order: 3 }
const NON_IT = { id: 5, name: 'Non IT', systemName: 'Non IT', order: 2 }
const OLD = { id: 6, name: 'Retired', systemName: 'Old', order: 4, archived: true }

const st = (w) => w.vm.$.setupState
const ids = (nodes) => nodes.map((n) => n.id)
const factory = async (props = {}, attrs = {}, slots = {}) => {
  const w = shallowMount(AssetTypePicker, {
    props,
    attrs,
    slots,
    global: { stubs: { TreePicker } },
  })
  await settle()
  return w
}
// Outlasts the lookup store's batch window.
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 60))
  await flushPromises()
}

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
  store.assetTypes.value = [HARDWARE, SOFTWARE, NON_IT, OLD]
  store.modules.value = []
  searchAssetTypesApi.mockResolvedValue({ items: [] })
})

describe('FlotoAssetTypePicker — the types the user may see', () => {
  // Until permissions arrive, filtering would wrongly hide everything.
  it('shows the whole tree while permissions are still loading', async () => {
    const w = await factory()
    expect(st(w).availableTypesBasedOnPermissions).toBeUndefined()
    expect(ids(st(w).availableOptions)).toEqual([1, 5, 4])
  })

  it('shows hardware and software to someone with that permission', async () => {
    store.modules.value = ['asset.hardware_software_asset']
    const w = await factory()
    expect(st(w).availableTypesBasedOnPermissions).toEqual(['Hardware', 'Software'])
    expect(ids(st(w).availableOptions)).toEqual([1, 4])
  })

  it('shows non-IT assets to someone with that permission', async () => {
    store.modules.value = ['asset.non_it_asset']
    expect(st(await factory()).availableTypesBasedOnPermissions).toEqual(['Non IT'])
  })

  it('shows consumables to someone with that permission', async () => {
    store.modules.value = ['asset.consumable_asset']
    expect(st(await factory()).availableTypesBasedOnPermissions).toEqual(['Consumable'])
  })

  it('adds up several permissions', async () => {
    store.modules.value = [
      'asset.hardware_software_asset',
      'asset.non_it_asset',
      'asset.consumable_asset',
    ]
    expect(st(await factory()).availableTypesBasedOnPermissions).toEqual([
      'Hardware',
      'Software',
      'Non IT',
      'Consumable',
    ])
  })

  it('shows nothing to someone with no asset permission at all', async () => {
    store.modules.value = ['request.view']
    const w = await factory()
    expect(st(w).availableTypesBasedOnPermissions).toEqual([])
    expect(st(w).availableOptions).toEqual([])
  })

  it('lets the caller name the types outright, permissions aside', async () => {
    store.modules.value = ['asset.consumable_asset']
    const w = await factory({ availableAssetType: 'Software' })
    expect(ids(st(w).availableOptions)).toEqual([4])
  })

  // The loop pushes in permission order; the user expects Admin > Asset Types order.
  it('puts the branches back in their configured order', async () => {
    const w = await factory({ availableAssetType: ['Software', 'Non IT', 'Hardware'] })
    expect(ids(st(w).availableOptions)).toEqual([1, 5, 4])
  })

  it('skips a named type that does not exist', async () => {
    const w = await factory({ availableAssetType: ['Nope', 'Software'] })
    expect(ids(st(w).availableOptions)).toEqual([4])
  })

  it('accepts a numeric id instead of a name', async () => {
    expect(ids(st(await factory({ availableAssetType: 4 })).availableOptions)).toEqual([4])
  })

  it('drops the children the caller excluded', async () => {
    const w = await factory(
      { availableAssetType: 'Hardware' },
      { 'excluded-children-asset-type': ['Printer (Shared)'] }
    )
    expect(ids(st(w).availableOptions[0].children)).toEqual([2])
  })

  it('accepts a single excluded child rather than a list', async () => {
    const w = await factory(
      { availableAssetType: 'Hardware' },
      { 'excluded-children-asset-type': 'Laptop' }
    )
    expect(ids(st(w).availableOptions[0].children)).toEqual([3])
  })

  // A flat type is picked as a whole; showing its children invites a choice
  // the caller does not want offered.
  it('hides the children of a type the caller wants flat', async () => {
    const w = await factory({
      availableAssetType: 'Hardware',
      availableFlatAssetType: ['Hardware'],
    })
    expect(st(w).availableOptions[0].children).toEqual([])
  })

  it('leaves the children of a type not on the flat list', async () => {
    const w = await factory({
      availableAssetType: 'Hardware',
      availableFlatAssetType: ['Software'],
    })
    expect(ids(st(w).availableOptions[0].children)).toEqual([2, 3])
  })

  it('leads with the caller-supplied options', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, name: 'Any' }] })
    expect(ids(st(w).availableOptions)[0]).toBe(99)
  })

  it('offers only the recovered types when the store is empty', async () => {
    store.assetTypes.value = []
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone' }] })
    const w = await factory({ modelValue: 99 })
    await flushPromises()
    expect(ids(st(w).availableOptions)).toEqual([99])
  })
})

describe('FlotoAssetTypePicker — remounting when the permission set changes', () => {
  it('stays on one key while permissions are unknown', async () => {
    expect(st(await factory()).pickerKey).toBe('1')
  })

  it('keys off the allowed types', async () => {
    store.modules.value = ['asset.hardware_software_asset']
    expect(st(await factory()).pickerKey).toBe('Hardware,Software')
  })

  it('keys off a single caller-named type', async () => {
    expect(st(await factory({ availableAssetType: 'Software' })).pickerKey).toBe('Software')
  })

  it('falls back to one key when the permission list is empty', async () => {
    store.modules.value = ['request.view']
    expect(st(await factory()).pickerKey).toBe('1')
  })
})

describe('FlotoAssetTypePicker — the icon for a type', () => {
  it('names an icon after the system name', async () => {
    expect(st(await factory()).iconName({ systemName: 'Laptop' })).toBe('laptopIcon')
  })

  it('strips brackets, spaces and hyphens', async () => {
    expect(st(await factory()).iconName({ systemName: 'Printer (Shared) - A' })).toBe(
      'printersharedaIcon'
    )
  })

  it('falls back to a generic icon with no system name', async () => {
    expect(st(await factory()).iconName({ name: 'Custom' })).toBe('otherIcon')
  })

  it('falls back to a generic icon for an empty system name', async () => {
    expect(st(await factory()).iconName({ systemName: '' })).toBe('otherIcon')
  })
})

describe('FlotoAssetTypePicker — an option row', () => {
  it('names each type', async () => {
    expect((await factory()).text()).toContain('Hardware')
  })

  it('shows an icon named after the type', async () => {
    const w = await factory()
    expect(w.findComponent({ name: 'CutomIcon' }).props('name')).toBe('hardwareIcon')
  })

  it("prefers the type's own image", async () => {
    store.assetTypes.value = [
      { id: 1, name: 'Custom', systemName: 'C', iconSrc: '/i.png', order: 1 },
    ]
    const w = await factory()
    expect(w.find('img').attributes('src')).toBe('/i.png')
  })

  it('shows no icon when the caller turns them off', async () => {
    const w = await factory({ displayIcon: false })
    expect(w.findComponent({ name: 'CutomIcon' }).exists()).toBe(false)
    expect(w.find('img').exists()).toBe(false)
  })

  it('selects the type the user clicked', async () => {
    const w = await factory()
    await w.find('.cursor-pointer').trigger('click')
    expect(select).toHaveBeenCalledTimes(1)
  })

  it('lets the caller supply their own trigger', async () => {
    const w = await factory({}, {}, { trigger: '<b class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })
})

describe('FlotoAssetTypePicker — the icon in front of the closed picker', () => {
  it('is absent unless the caller asks for it', async () => {
    expect((await factory()).find('.trigger-custom-icon').exists()).toBe(false)
  })

  it('shows an icon named after the chosen type', async () => {
    const w = await factory({ usePrefixIcon: true })
    expect(w.find('.trigger-custom-icon').exists()).toBe(true)
    expect(w.findAllComponents({ name: 'CutomIcon' }).at(-1).props('name')).toBe('hardwareIcon')
  })

  it("prefers the chosen type's own image", async () => {
    store.assetTypes.value = [
      { id: 1, name: 'Custom', systemName: 'C', iconSrc: '/i.png', order: 1 },
    ]
    const w = await factory({ usePrefixIcon: true })
    expect(w.find('.trigger-custom-icon img').attributes('src')).toBe('/i.png')
  })
})

describe('FlotoAssetTypePicker — relaying a choice', () => {
  it('relays the value the tree reports', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('update:value', 4)
    expect(w.emitted('update:modelValue')[0]).toEqual([4])
  })

  // Parents bind `selected` to get the whole record, not just the id.
  it('echoes the whole record alongside the change', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('change', 4)
    expect(w.emitted('change')[0]).toEqual([4])
    expect(w.emitted('selected')[0]).toEqual([expect.objectContaining({ id: 4 })])
  })

  it('finds a nested type too', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('change', 2)
    expect(w.emitted('selected')[0]).toEqual([expect.objectContaining({ id: 2 })])
  })

  it('echoes nothing selected when the value is cleared', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('change', 0)
    expect(w.emitted('selected')[0]).toEqual([null])
  })

  // `find` matches on `o.key === value`, and a type record carries no `key`,
  // so an undefined value matches the first type instead of falling through to
  // the null branch. Fix: guard the empty value before searching.
  it('echoes the first type, not nothing, for an undefined value', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('change', undefined)
    expect(w.emitted('selected')[0]).toEqual([expect.objectContaining({ id: 1 })])
  })

  it('echoes nothing at all for a value that matches no type', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('change', 999)
    expect(w.emitted('selected')).toBeUndefined()
  })

  it('relays a blur', async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('blur')
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it("relays the tree's own selected event", async () => {
    const w = await factory()
    await w.findComponent(TreePicker).vm.$emit('selected', { id: 4 })
    expect(w.emitted('selected')[0]).toEqual([{ id: 4 }])
  })
})

describe('FlotoAssetTypePicker — reading the value', () => {
  it('turns a numeric string into a number', async () => {
    expect(st(await factory({ modelValue: '4' })).parsedValue).toBe(4)
  })

  it('leaves a non-numeric value alone', async () => {
    expect(st(await factory({ modelValue: 'Hardware' })).parsedValue).toBe('Hardware')
  })

  it('turns every entry of a list into a number', async () => {
    const w = await factory({ modelValue: ['2', 4], multiple: true })
    expect(st(w).parsedValue).toEqual([2, 4])
  })

  it('reads no value at all as undefined', async () => {
    expect(st(await factory()).parsedValue).toBeUndefined()
    expect(st(await factory({ modelValue: null })).parsedValue).toBeUndefined()
  })

  it('keeps a selected type that is no longer in the tree, locked', async () => {
    const w = await factory({ modelValue: 6 })
    const stale = st(w).availableOptions.find((o) => o.id === 6)
    expect(stale).toBeDefined()
    expect(stale.disabled).toBe(true)
  })
})

describe('FlotoAssetTypePicker — recovering a type the store lacks', () => {
  it('looks it up so the field is not blank', async () => {
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(searchAssetTypesApi.mock.calls[0][0]).toBe('asset')
    expect(searchAssetTypesApi.mock.calls[0][1]).toBe('assettype')
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(searchAssetTypesApi.mock.calls[0][5]).toEqual({ archived: true })
    expect(st(w).archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('does not look up a type the store already has', async () => {
    await factory({ modelValue: 4 })
    expect(searchAssetTypesApi).not.toHaveBeenCalled()
  })

  it('does not look anything up without a value', async () => {
    await factory()
    expect(searchAssetTypesApi).not.toHaveBeenCalled()
  })

  it('looks up only the missing ids of a multi-selection', async () => {
    await factory({ modelValue: [4, 99], multiple: true })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    searchAssetTypesApi.mockResolvedValue({})
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
  })

  it('sends one request for every picker mounted together', async () => {
    store.assetTypes.value = []
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 98 }, { id: 99 }] })
    const rows = [98, 99, 99, 98].map((modelValue) =>
      shallowMount(AssetTypePicker, { props: { modelValue }, global: { stubs: { TreePicker } } })
    )
    await settle()
    expect(searchAssetTypesApi).toHaveBeenCalledTimes(1)
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [98, 99], 'long', 'db')
    expect(rows.map((w) => ids(st(w).availableOptions))).toEqual([[98], [99], [99], [98]])
  })

  // A failed lookup must not take the whole form down with it.
  it('survives a lookup that fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    searchAssetTypesApi.mockRejectedValue(new Error('boom'))
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
    expect(spy).toHaveBeenCalled()
  })
})

describe('FlotoAssetTypePicker — the mandatory default', () => {
  it('picks the type named by the caller', async () => {
    const w = await factory({ mandatory: true, systemName: 'Software' })
    expect(w.emitted('update:modelValue')[0]).toEqual([4])
    expect(w.emitted('change')[0]).toEqual([4])
  })

  it('picks nothing when no type carries that system name', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('picks nothing when a default is not required', async () => {
    expect((await factory()).emitted('update:modelValue')).toBeUndefined()
  })

  it('leaves an explicit unassigned value alone', async () => {
    const w = await factory({ mandatory: true, systemName: 'Software', modelValue: 0 })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('re-picks when the caller changes which type is the default', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope' })
    await w.setProps({ systemName: 'Software' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([4])
  })

  it('does not re-pick over a value the user already chose', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope', modelValue: 1 })
    await w.setProps({ systemName: 'Software' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  // On a cold load the store fills in after mount, so the default has to be
  // applied on the empty -> populated transition.
  it('picks once the store finally populates', async () => {
    store.assetTypes.value = []
    const w = await factory({ mandatory: true, systemName: 'Software' })
    store.assetTypes.value = [SOFTWARE]
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([4])
  })

  it('does not override a value the user chose while the store loaded', async () => {
    store.assetTypes.value = []
    const w = await factory({ mandatory: true, systemName: 'Software', modelValue: 1 })
    store.assetTypes.value = [SOFTWARE]
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoAssetTypePicker — what it hands the tree', () => {
  it('forwards the caller placeholder', async () => {
    const w = await factory({ placeholder: 'pick_type' })
    expect(w.findComponent(TreePicker).props('placeholder')).toBe('pick_type')
  })

  it('falls back to a translated placeholder', async () => {
    expect((await factory()).findComponent(TreePicker).props('placeholder')).toBe('select')
  })

  it('forwards the disabled state', async () => {
    expect((await factory({ disabled: true })).findComponent(TreePicker).props('disabled')).toBe(
      true
    )
  })

  it('exposes the tree for the parent to drive', async () => {
    const w = await factory()
    expect(w.vm.treePickerRef).toBe(st(w).treePickerRef)
  })
})
