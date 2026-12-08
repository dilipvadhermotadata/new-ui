import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

// base-ci-type-picker.test.js stubs @data/recursive out and never renders the
// `item` slot, so the icon naming, the option row, the excluded-children
// filter, `additional-options` and the archived recovery are all unreached.
// These tests run the real hierarchy helpers.

const searchAssetTypesApi = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const store = vi.hoisted(() => ({ ciTypes: null }))
const select = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@constants', () => ({ default: { CMDB: 'cmdb' } }))
vi.mock('@modules/asset-management/api/asset-type-api', () => ({ searchAssetTypesApi }))
vi.mock('../../../data/qualification', () => ({
  buildRelationalQualificationStructure: buildRel,
}))
vi.mock('@state/ci-type/helpers', async () => {
  const { ref } = await import('vue')
  store.ciTypes = ref([])
  return { useCiTypeComputed: () => ({ ciTypes: store.ciTypes }) }
})
vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CutomIcon',
    props: { name: String, size: String },
    template: '<i class="ci-icon" :data-name="name" />',
  },
}))

import CiTypePicker from '../_base-ci-type-picker.vue'

// The global stub renders only the default slot, hiding both `item` and
// `trigger`, and declares no props.
const FlotoTreePicker = {
  name: 'FlotoTreePicker',
  props: {
    options: null,
    value: null,
    multiple: Boolean,
    placeholder: String,
    unassignedValue: null,
    searchable: Boolean,
  },
  emits: ['blur', 'update:model-value', 'change', 'selected'],
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'tree' }, [
        slots.trigger?.({ toggle: 'T' }),
        ...(props.options || []).map((item) => slots.item?.({ item, select })),
      ])
  },
}

const TREE = [
  {
    id: 1,
    name: 'Base CI',
    systemName: 'Base CI',
    order: 1,
    children: [
      { id: 2, name: 'Hardware', systemName: 'Hardware Asset', order: 1, parentId: 1 },
      { id: 3, name: 'Software', systemName: 'Software (Licensed)', order: 2, parentId: 1 },
    ],
  },
  { id: 4, name: 'Retired', systemName: 'Old', order: 3, archived: true },
]

const st = (w) => w.vm.$.setupState
const ids = (nodes) => nodes.map((n) => n.id)

const factory = async (props = {}, attrs = {}, slots = {}) => {
  const w = shallowMount(CiTypePicker, {
    props,
    attrs,
    slots,
    global: { stubs: { FlotoTreePicker } },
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
  store.ciTypes.value = TREE
  searchAssetTypesApi.mockResolvedValue({ items: [] })
})

describe('FlotoCITypePicker — the icon for a CI type', () => {
  it('names an icon after the system name', async () => {
    expect(st(await factory()).iconName({ systemName: 'Hardware' })).toBe('hardwareIcon')
  })

  it('lower-cases the name', async () => {
    expect(st(await factory()).iconName({ systemName: 'HARDWARE' })).toBe('hardwareIcon')
  })

  // Icon file names carry no punctuation, so brackets, spaces and hyphens go.
  it('strips brackets, spaces and hyphens', async () => {
    expect(st(await factory()).iconName({ systemName: 'Software (Licensed) - v2' })).toBe(
      'softwarelicensedv2Icon'
    )
  })

  it('falls back to a generic icon for a type with no system name', async () => {
    expect(st(await factory()).iconName({ name: 'Custom' })).toBe('otherIcon')
  })

  it('falls back to a generic icon for an empty system name', async () => {
    expect(st(await factory()).iconName({ systemName: '' })).toBe('otherIcon')
  })
})

describe('FlotoCITypePicker — an option row', () => {
  it('shows the name of each type', async () => {
    const w = await factory()
    expect(w.text()).toContain('Base CI')
  })

  it('shows an icon named after the type', async () => {
    const w = await factory()
    expect(w.findComponent({ name: 'CutomIcon' }).props('name')).toBe('baseciIcon')
  })

  it("prefers the type's own image when it has one", async () => {
    store.ciTypes.value = [{ id: 1, name: 'Custom', systemName: 'C', iconSrc: '/i.png', order: 1 }]
    const w = await factory()
    expect(w.find('img').attributes('src')).toBe('/i.png')
    expect(w.findComponent({ name: 'CutomIcon' }).exists()).toBe(false)
  })

  it('shows no icon at all when the caller turns them off', async () => {
    const w = await factory({ displayIcon: false })
    expect(w.findComponent({ name: 'CutomIcon' }).exists()).toBe(false)
    expect(w.find('img').exists()).toBe(false)
    expect(w.text()).toContain('Base CI')
  })

  it('selects the type the user clicked', async () => {
    const w = await factory()
    await w.find('.cursor-pointer').trigger('click')
    expect(select).toHaveBeenCalledTimes(1)
  })

  it('hands the caller trigger slot an icon namer', async () => {
    const w = await factory({}, {}, { trigger: '<b class="own" />' })
    expect(w.find('.own').exists()).toBe(true)
  })
})

describe('FlotoCITypePicker — narrowing to a branch', () => {
  it('keeps the whole tree by default', async () => {
    expect(ids(st(await factory()).availableOptions)).toEqual([1])
  })

  it('drops archived types', async () => {
    const w = await factory()
    expect(ids(st(w).availableOptions)).not.toContain(4)
  })

  it('narrows to a branch named by system name', async () => {
    const w = await factory({ availableCiType: 'Hardware Asset' })
    expect(ids(st(w).availableOptions)).toEqual([2])
  })

  it('narrows to a branch named by id', async () => {
    const w = await factory({ availableCiType: 3 })
    expect(ids(st(w).availableOptions)).toEqual([3])
  })

  it('narrows to several branches at once', async () => {
    const w = await factory({ availableCiType: [2, 3] })
    expect(ids(st(w).availableOptions)).toEqual([2, 3])
  })

  it('skips a branch that does not exist', async () => {
    const w = await factory({ availableCiType: ['Nope', 2] })
    expect(ids(st(w).availableOptions)).toEqual([2])
  })

  it('leaves the children of the branch in place', async () => {
    const w = await factory({ availableCiType: 'Base CI' })
    expect(ids(st(w).availableOptions[0].children)).toEqual([2, 3])
  })

  it('drops the children the caller excluded', async () => {
    const w = await factory(
      { availableCiType: 'Base CI' },
      { 'excluded-children-asset-type': ['Software (Licensed)'] }
    )
    expect(ids(st(w).availableOptions[0].children)).toEqual([2])
  })

  it('accepts a single excluded child rather than a list', async () => {
    const w = await factory(
      { availableCiType: 'Base CI' },
      { 'excluded-children-asset-type': 'Hardware Asset' }
    )
    expect(ids(st(w).availableOptions[0].children)).toEqual([3])
  })

  it('copes with a branch that has no children to exclude', async () => {
    const w = await factory({ availableCiType: 2 }, { 'excluded-children-asset-type': ['x'] })
    expect(st(w).availableOptions[0].children).toEqual([])
  })

  it('leads with the caller-supplied options', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, name: 'Any' }] })
    expect(ids(st(w).availableOptions)).toEqual([99, 1])
  })
})

describe('FlotoCITypePicker — reading the value', () => {
  it('turns a numeric string into a number', async () => {
    expect(st(await factory({ modelValue: '7' })).parsedValue).toBe(7)
  })

  it('leaves a non-numeric value alone', async () => {
    expect(st(await factory({ modelValue: 'Hardware' })).parsedValue).toBe('Hardware')
  })

  it('turns every entry of a list into a number', async () => {
    const w = await factory({ modelValue: ['2', 3], multiple: true })
    expect(st(w).parsedValue).toEqual([2, 3])
  })

  it('leaves the non-numeric entries of a list alone', async () => {
    const w = await factory({ modelValue: ['abc', '3'], multiple: true })
    expect(st(w).parsedValue).toEqual(['abc', 3])
  })

  it('keeps a selected type that is no longer in the tree, locked', async () => {
    const w = await factory({ modelValue: 4 })
    const stale = st(w).availableOptions.find((o) => o.id === 4)
    expect(stale).toBeDefined()
    expect(stale.disabled).toBe(true)
  })

  it('does not duplicate a selected type that is still in the tree', async () => {
    const w = await factory({ modelValue: 1 })
    expect(st(w).availableOptions.filter((o) => o.id === 1)).toHaveLength(1)
  })
})

describe('FlotoCITypePicker — recovering a type the store lacks', () => {
  it('looks it up so the field is not blank', async () => {
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(searchAssetTypesApi.mock.calls[0][0]).toBe('cmdb')
    expect(searchAssetTypesApi.mock.calls[0][1]).toBe('citype')
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(searchAssetTypesApi.mock.calls[0][5]).toEqual({ archived: true })
    expect(st(w).archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('sends one request for every picker mounted together', async () => {
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 98 }, { id: 99 }] })
    const rows = [98, 99, 99, 98].map((modelValue) =>
      shallowMount(CiTypePicker, {
        props: { modelValue },
        global: { stubs: { FlotoTreePicker } },
      })
    )
    await settle()
    expect(searchAssetTypesApi).toHaveBeenCalledTimes(1)
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [98, 99], 'long', 'db')
    expect(rows.map((w) => st(w).archivedOptions.map((o) => o.id))).toEqual([
      [98],
      [99],
      [99],
      [98],
    ])
  })

  it('adds what it recovered to the option list', async () => {
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(ids(st(w).availableOptions)).toContain(99)
  })

  it('marks an already-disabled record disabled too', async () => {
    searchAssetTypesApi.mockResolvedValue({ items: [{ id: 99, disabled: true }] })
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('does not look up a type the store already has', async () => {
    await factory({ modelValue: 2 })
    expect(searchAssetTypesApi).not.toHaveBeenCalled()
  })

  it('does not look anything up without a value', async () => {
    await factory()
    expect(searchAssetTypesApi).not.toHaveBeenCalled()
  })

  it('does not look up a non-numeric value', async () => {
    await factory({ modelValue: 'Hardware' })
    expect(searchAssetTypesApi).not.toHaveBeenCalled()
  })

  it('looks up only the missing ids of a multi-selection', async () => {
    await factory({ modelValue: [2, 99], multiple: true })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    searchAssetTypesApi.mockResolvedValue({})
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
  })
})

describe('FlotoCITypePicker — the mandatory default', () => {
  it('picks the type named by the caller', async () => {
    const w = await factory({ mandatory: true, systemName: 'Hardware Asset' })
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
    expect(w.emitted('change')[0]).toEqual([2])
  })

  it('picks nothing when no type carries that system name', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('picks nothing when a default is not required', async () => {
    const w = await factory()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('re-picks when the caller changes which type is the default', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope' })
    await w.setProps({ systemName: 'Hardware Asset' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
  })

  it('does not re-pick over a value the user already chose', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope', modelValue: 3 })
    await w.setProps({ systemName: 'Hardware Asset' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('does not re-pick when the caller clears the system name', async () => {
    const w = await factory({ mandatory: true, systemName: 'Nope' })
    await w.setProps({ systemName: '' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('does not re-pick when a default is not required', async () => {
    const w = await factory({ systemName: 'Nope' })
    await w.setProps({ systemName: 'Hardware Asset' })
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoCITypePicker — talking to the tree', () => {
  it('relays a chosen type', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('update:model-value', 2)
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('relays a change', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('change', 2)
    expect(w.emitted('change')[0]).toEqual([2])
  })

  it('relays the selected node', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('selected', { id: 2 })
    expect(w.emitted('selected')[0]).toEqual([{ id: 2 }])
  })

  it('relays a blur', async () => {
    const w = await factory()
    await w.findComponent(FlotoTreePicker).vm.$emit('blur')
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('forwards the parsed value, not the raw one', async () => {
    const w = await factory({ modelValue: '2' })
    expect(w.findComponent(FlotoTreePicker).props('value')).toBe(2)
  })

  it('forwards the caller placeholder', async () => {
    const w = await factory({ placeholder: 'pick_ci' })
    expect(w.findComponent(FlotoTreePicker).props('placeholder')).toBe('pick_ci')
  })

  it('falls back to a translated placeholder', async () => {
    expect((await factory()).findComponent(FlotoTreePicker).props('placeholder')).toBe('select')
  })
})
