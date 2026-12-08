import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

// base-requester-picker.test.js covers rendering and the id-lookup happy path.
// The `additional-options` exclusions, the stale-response guard, the advanced
// search drawer and the named slots are unreached.

const getRequestersApi = vi.hoisted(() => vi.fn())
const searchUserByEmailApi = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => ({ loggedIn: null, isPortalLogin: null, isRtl: null }))

vi.mock('@modules/users/users-api', () => ({ getRequestersApi, searchUserByEmailApi }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  auth.loggedIn = ref(true)
  auth.isPortalLogin = ref(false)
  auth.isRtl = ref(false)
  return { useAuthComputed: () => auth }
})
vi.mock('@/components/item-selection-list/user-selection-drawer.vue', () => ({
  default: {
    name: 'UserSelectionDrawer',
    props: ['type', 'multiple', 'hiddenOptionsKeys'],
    emits: ['trigger', 'submit'],
    template: '<div class="user-drawer" />',
  },
}))

import RequesterPicker from '../_base-requester-picker.vue'

// The global stub declares no props and renders only the default slot, so the
// picker's own bindings and its five named slots would both be invisible.
const FlotoDropdownPicker = {
  name: 'FlotoDropdownPicker',
  props: {
    modelValue: null,
    searchFn: null,
    disabled: Boolean,
    asInput: Boolean,
    immediateSearch: Boolean,
    transformOptionsFn: null,
    keepUnassigned: Boolean,
    options: null,
    size: null,
    multiple: Boolean,
    advancedSearchable: Boolean,
    isLargeDataSet: Boolean,
    searchTermMinLength: Number,
    groupId: Number,
  },
  emits: ['update:model-value', 'selected', 'search-term'],
  setup(_, { slots, expose }) {
    const hide = vi.fn()
    expose({ hide })
    return () =>
      h('div', { class: 'dropdown' }, [
        slots.trigger?.({ toggle: 'T' }),
        slots['no-data']?.(),
        slots['menu-item']?.({ item: { key: 1, label: 'Alice', avatar: 'a' }, selectItem }),
        slots['advanced-search']?.({ selectItem, resetSearchQuery }),
      ])
  },
}

const selectItem = vi.hoisted(() => vi.fn())
const resetSearchQuery = vi.hoisted(() => vi.fn())

const st = (w) => w.vm.$.setupState

const factory = (props = {}, attrs = {}, slots = {}) =>
  shallowMount(RequesterPicker, {
    props,
    attrs,
    slots,
    global: { stubs: { FlotoDropdownPicker } },
  })

beforeEach(() => {
  vi.clearAllMocks()
  auth.loggedIn.value = true
  auth.isPortalLogin.value = false
  getRequestersApi.mockResolvedValue({ items: [] })
  searchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: '' })
})

describe('FlotoRequesterPicker — searching by name', () => {
  it('asks the backend for the typed term', async () => {
    await st(factory()).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][2]).toBe('ali')
  })

  it('sends an empty term when none was typed', async () => {
    await st(factory()).searchRequesters()
    expect(searchUserByEmailApi.mock.calls[0][2]).toBe('')
  })

  it('flags an anonymous caller so the portal endpoint is used', async () => {
    auth.loggedIn.value = false
    await st(factory()).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][0]).toBe(true)
  })

  it('always includes archived and cxo users in the search', async () => {
    await st(factory()).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][1]).toMatchObject({
      archivedAndUnarchived: true,
      cxoUser: true,
    })
  })

  it('merges the caller-supplied filters into the search', async () => {
    await st(factory({ filters: { departmentId: 7 } })).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][1].departmentId).toBe(7)
  })

  it('survives a null filters object', async () => {
    await st(factory({ filters: null })).searchRequesters('ali')
    expect(searchUserByEmailApi).toHaveBeenCalled()
  })

  it('scopes the search to a group when one is given', async () => {
    await st(factory({ groupId: 4 })).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][4]).toEqual({ groupId: 4 })
  })

  it('scopes to nothing when no group is given', async () => {
    await st(factory()).searchRequesters('ali')
    expect(searchUserByEmailApi.mock.calls[0][4]).toEqual({})
  })

  it('excludes the names already picked so they are not offered twice', async () => {
    await st(factory()).searchRequesters('', [{ onlyName: 'Alice' }, { name: 'Bob' }])
    expect(searchUserByEmailApi.mock.calls[0][1].selectedName).toEqual(['Alice', 'Bob'])
  })

  it('falls back through text and label for a picked name', async () => {
    await st(factory()).searchRequesters('', [{ text: 'Carol' }, { label: 'Dave' }])
    expect(searchUserByEmailApi.mock.calls[0][1].selectedName).toEqual(['Carol', 'Dave'])
  })

  it('keeps a caller-supplied option in the results by not excluding its name', async () => {
    const w = factory({}, { 'additional-options': [{ text: 'Alice' }] })
    await st(w).searchRequesters('', [{ onlyName: 'Alice' }, { onlyName: 'Bob' }])
    expect(searchUserByEmailApi.mock.calls[0][1].selectedName).toEqual(['Bob'])
  })

  it('reads a caller-supplied option name from name or label too', async () => {
    const w = factory({}, { 'additional-options': [{ name: 'Bob' }, { label: 'Carol' }] })
    await st(w).searchRequesters('', [{ onlyName: 'Bob' }, { onlyName: 'Carol' }])
    expect(searchUserByEmailApi.mock.calls[0][1].selectedName).toEqual([])
  })
})

describe('FlotoRequesterPicker — a term that is only whitespace', () => {
  it.each(['   ', '\t', ' \n '])('does not search for %j', async (term) => {
    await st(factory()).searchRequesters(term)
    expect(searchUserByEmailApi).not.toHaveBeenCalled()
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('resolves to nothing rather than throwing', async () => {
    await expect(st(factory()).searchRequesters('  ')).resolves.toBeUndefined()
  })
})

describe('FlotoRequesterPicker — resolving already-selected ids', () => {
  it('looks up the ids the dropdown cannot name yet', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, text: 'Eve' }] })
    const w = factory({ modelValue: 5 })
    const res = await st(w).searchRequesters('')
    expect(getRequestersApi.mock.calls[0][1].ids).toEqual([5])
    expect(res.items).toEqual([{ id: 5, text: 'Eve' }])
  })

  it('asks for exactly as many records as there are ids', async () => {
    const w = factory({ modelValue: [5, 6, 7], multiple: true })
    await st(w).searchRequesters('')
    expect(getRequestersApi.mock.calls[0][2]).toBe(3)
  })

  it('requests archived records and honours fullObject', async () => {
    const w = factory({ modelValue: 5, fullObject: true })
    await st(w).searchRequesters('')
    expect(getRequestersApi.mock.calls[0][4]).toEqual({ archived: true, fullObject: true })
  })

  it('drops the falsy unassigned value from the lookup', async () => {
    const w = factory({ modelValue: 0 })
    await st(w).searchRequesters('')
    expect(getRequestersApi).not.toHaveBeenCalled()
    expect(searchUserByEmailApi).toHaveBeenCalled()
  })

  it('does not look up an id the caller already supplied', async () => {
    const w = factory({ modelValue: 5 }, { 'additional-options': [{ id: 5 }] })
    await st(w).searchRequesters('')
    expect(getRequestersApi).not.toHaveBeenCalled()
    expect(searchUserByEmailApi).toHaveBeenCalled()
  })

  it('reads a caller-supplied id from key or value too', async () => {
    const w = factory(
      { modelValue: [5, 6], multiple: true },
      { 'additional-options': [{ key: 5 }, { value: 6 }] }
    )
    await st(w).searchRequesters('')
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('looks up only the ids the caller did not supply', async () => {
    const w = factory({ modelValue: [5, 6], multiple: true }, { 'additional-options': [{ id: 5 }] })
    await st(w).searchRequesters('')
    expect(getRequestersApi.mock.calls[0][1].ids).toEqual([6])
  })

  it('searches by name instead when a term was typed', async () => {
    const w = factory({ modelValue: 5 })
    await st(w).searchRequesters('ali')
    expect(getRequestersApi).not.toHaveBeenCalled()
    expect(searchUserByEmailApi).toHaveBeenCalled()
  })

  it('does not look the same id up twice', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, text: 'Eve' }] })
    const w = factory({ modelValue: 5 })
    await st(w).searchRequesters('')
    await st(w).searchRequesters('')
    expect(getRequestersApi).toHaveBeenCalledTimes(1)
  })

  it('tolerates a lookup that returns no items', async () => {
    getRequestersApi.mockResolvedValue({})
    const w = factory({ modelValue: 5 })
    const res = await st(w).searchRequesters('')
    expect(res.items).toEqual([])
  })
})

describe('FlotoRequesterPicker — a search whose answer arrived late', () => {
  it('keeps results that match the term still in the box', async () => {
    searchUserByEmailApi.mockResolvedValue({
      items: [{ id: 1, text: 'Alice' }],
      responseSearchTerm: 'ali',
    })
    const w = factory()
    st(w).searchTerm = 'ali'
    const res = await st(w).searchRequesters('ali')
    expect(res.items).toEqual([{ id: 1, text: 'Alice' }])
  })

  // The user has typed on; showing the old answer would flash stale names.
  it('discards results for a term the user has moved past', async () => {
    searchUserByEmailApi.mockResolvedValue({
      items: [{ id: 1, text: 'Alice' }],
      responseSearchTerm: 'ali',
    })
    const w = factory()
    st(w).searchTerm = 'alice b'
    expect(await st(w).searchRequesters('alice b')).toBeUndefined()
  })

  it('keeps the already-resolved users alongside fresh matches', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, text: 'Eve' }] })
    const w = factory({ modelValue: 5 })
    await st(w).searchRequesters('')
    searchUserByEmailApi.mockResolvedValue({
      items: [{ id: 1, text: 'Alice' }],
      responseSearchTerm: '',
    })
    const res = await st(w).searchRequesters('')
    expect(res.items.map((i) => i.id)).toEqual([1, 5])
  })

  it('does not list a resolved user twice when the search returns it as well', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 5, text: 'Eve' }] })
    const w = factory({ modelValue: 5 })
    await st(w).searchRequesters('')
    searchUserByEmailApi.mockResolvedValue({
      items: [{ id: 5, text: 'Eve' }],
      responseSearchTerm: '',
    })
    const res = await st(w).searchRequesters('')
    expect(res.items.map((i) => i.id)).toEqual([5])
  })

  it('records the term the dropdown reports', async () => {
    const w = factory()
    w.findComponent(FlotoDropdownPicker).vm.$emit('search-term', 'bob')
    expect(st(w).searchTerm).toBe('bob')
  })

  it('tolerates a matching response with no items', async () => {
    searchUserByEmailApi.mockResolvedValue({ responseSearchTerm: '' })
    const res = await st(factory()).searchRequesters('')
    expect(res.items).toEqual([])
  })
})

describe('FlotoRequesterPicker — picking from the advanced drawer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('emits the single chosen id', () => {
    const w = factory()
    st(w).handleAddSelectedItem(7, [{ id: 7 }], selectItem)
    expect(w.emitted('update:model-value')[0]).toEqual([7])
  })

  it('adds the new ids to what was already picked', () => {
    const w = factory({ multiple: true, modelValue: [1] })
    st(w).handleAddSelectedItem([2], [{ id: 2 }, { id: 3 }], selectItem)
    expect(w.emitted('update:model-value')[0]).toEqual([[1, 2, 3]])
  })

  it('wraps a lone existing value before merging', () => {
    const w = factory({ multiple: true, modelValue: 1 })
    st(w).handleAddSelectedItem([2], [{ id: 2 }], selectItem)
    expect(w.emitted('update:model-value')[0]).toEqual([[1, 2]])
  })

  it('drops the empty placeholder when nothing was picked before', () => {
    const w = factory({ multiple: true })
    st(w).handleAddSelectedItem([2], [{ id: 2 }], selectItem)
    expect(w.emitted('update:model-value')[0]).toEqual([[2]])
  })

  it('does not repeat an id already picked', () => {
    const w = factory({ multiple: true, modelValue: [2] })
    st(w).handleAddSelectedItem([2], [{ id: 2 }], selectItem)
    expect(w.emitted('update:model-value')[0]).toEqual([[2]])
  })

  it('names the chosen items for the parent in multi-select', () => {
    const w = factory({ multiple: true, modelValue: [] })
    const items = [{ id: 2 }]
    st(w).handleAddSelectedItem([2], items, selectItem)
    expect(w.emitted('selected')[0]).toEqual([items])
    expect(w.emitted('requesterIdSelected')[0]).toEqual([items])
  })

  it('does not announce a selection in single mode until the item is loaded', () => {
    const w = factory()
    st(w).handleAddSelectedItem(7, [{ id: 7 }], selectItem)
    expect(w.emitted('selected')).toBeUndefined()
  })

  // The dropdown only knows the ids it has fetched, so the newly chosen user
  // has to be loaded into it before it can be highlighted.
  it('loads the chosen user into the dropdown and highlights it', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: '' })
    const w = factory()
    const items = [{ id: 7, name: 'Grace' }]
    st(w).handleAddSelectedItem(7, items, selectItem)
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(searchUserByEmailApi.mock.calls[0][1].selectedName).toEqual(['Grace'])
    expect(selectItem).toHaveBeenCalledWith(items[0])
  })

  it('does not reload when the chosen user is already the value', async () => {
    const w = factory({ modelValue: 7 })
    st(w).handleAddSelectedItem(7, [{ id: 7 }], selectItem)
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(selectItem).not.toHaveBeenCalled()
  })

  it('does not reload in multi-select', async () => {
    const w = factory({ multiple: true, modelValue: [] })
    st(w).handleAddSelectedItem([2], [{ id: 2 }], selectItem)
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(selectItem).not.toHaveBeenCalled()
  })

  it('highlights nothing when the drawer submitted no items', async () => {
    const w = factory()
    st(w).handleAddSelectedItem(7, [], selectItem)
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(selectItem).toHaveBeenCalledWith(undefined)
  })
})

describe('FlotoRequesterPicker — the advanced search drawer', () => {
  it('is offered to a logged-in agent', () => {
    expect(factory().findComponent(FlotoDropdownPicker).props('advancedSearchable')).toBe(true)
  })

  // Portal users must not be able to browse the full requester directory.
  it('is withheld from a portal user', () => {
    auth.isPortalLogin.value = true
    expect(factory().findComponent(FlotoDropdownPicker).props('advancedSearchable')).toBe(false)
  })

  it('is withheld when the caller turns it off', () => {
    const w = factory({ advancedSearchable: false })
    expect(w.findComponent(FlotoDropdownPicker).props('advancedSearchable')).toBe(false)
  })

  it('renders the drawer for requesters', () => {
    const drawer = factory().findComponent({ name: 'UserSelectionDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('type')).toBe('requester')
  })

  it('closes the dropdown and clears the query when the drawer opens', async () => {
    const w = factory()
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('trigger')
    expect(resetSearchQuery).toHaveBeenCalled()
    expect(st(w).dropdownRef.hide).toHaveBeenCalled()
  })

  it('routes the drawer submission through the merge', async () => {
    const w = factory({ multiple: true, modelValue: [1] })
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', [2], [{ id: 2 }])
    expect(w.emitted('update:model-value')[0]).toEqual([[1, 2]])
  })

  it('shuts nothing when the dropdown is not mounted yet', () => {
    const w = factory()
    st(w).dropdownRef = null
    expect(() => st(w).onAdvancedTrigger()).not.toThrow()
  })

  it('shuts nothing when the dropdown cannot be hidden', () => {
    const w = factory()
    st(w).dropdownRef = {}
    expect(() => st(w).onAdvancedTrigger()).not.toThrow()
  })
})

describe('FlotoRequesterPicker — hiding options the drawer should not offer', () => {
  it('hides nothing for a fresh single-select', () => {
    expect(st(factory()).combinedHiddenOptionsKeys).toEqual([])
  })

  it('hides nothing for a single-select that already has a value', () => {
    expect(st(factory({ modelValue: 3 })).combinedHiddenOptionsKeys).toEqual([])
  })

  it('hides the ids already picked in multi-select', () => {
    expect(st(factory({ multiple: true, modelValue: [1, 2] })).combinedHiddenOptionsKeys).toEqual([
      1, 2,
    ])
  })

  it('wraps a lone value in multi-select', () => {
    expect(st(factory({ multiple: true, modelValue: 3 })).combinedHiddenOptionsKeys).toEqual([3])
  })

  it('hides nothing extra when multi-select is empty', () => {
    expect(st(factory({ multiple: true })).combinedHiddenOptionsKeys).toEqual([])
  })

  it('honours the camelCase attribute form', () => {
    const w = factory({}, { hiddenOptionsKeys: [9] })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([9])
  })

  it('passes the combined list to the drawer', () => {
    const w = factory({ multiple: true, modelValue: [1] }, { 'hidden-options-keys': [9] })
    expect(w.findComponent({ name: 'UserSelectionDrawer' }).props('hiddenOptionsKeys')).toEqual([
      1, 9,
    ])
  })
})

describe('FlotoRequesterPicker — what it hands the dropdown', () => {
  it('forwards the value', () => {
    expect(factory({ modelValue: 4 }).findComponent(FlotoDropdownPicker).props('modelValue')).toBe(
      4
    )
  })

  it('substitutes unassigned for a cleared value', async () => {
    const w = factory()
    await w.findComponent(FlotoDropdownPicker).vm.$emit('update:model-value', undefined)
    expect(w.emitted('update:model-value')[0]).toEqual([0])
  })

  it('forwards a real chosen value untouched', async () => {
    const w = factory()
    await w.findComponent(FlotoDropdownPicker).vm.$emit('update:model-value', 4)
    expect(w.emitted('update:model-value')[0]).toEqual([4])
  })

  it('requires two characters before searching a large directory', () => {
    const p = factory().findComponent(FlotoDropdownPicker)
    expect(p.props('searchTermMinLength')).toBe(2)
    expect(p.props('isLargeDataSet')).toBe(true)
  })

  it('forwards the group id as an attribute', () => {
    expect(st(factory({ groupId: 4 })).mergedAttrs['group-id']).toBe(4)
  })

  it('does not forward the class attribute onto the dropdown', () => {
    expect(st(factory({}, { class: 'my-picker' })).mergedAttrs.class).toBeUndefined()
  })

  it('forwards any other attribute', () => {
    expect(st(factory({}, { placeholder: 'pick' })).mergedAttrs.placeholder).toBe('pick')
  })
})

describe('FlotoRequesterPicker — the option list', () => {
  it('is empty unless an unassigned entry was asked for', () => {
    expect(st(factory()).options).toEqual([])
  })

  it('offers an unassigned entry when asked', () => {
    expect(st(factory({ keepUnassigned: true })).options[0]).toMatchObject({
      key: 0,
      id: 0,
      value: 0,
      avatar: 'user',
      avatarType: 'icon',
    })
  })

  it('labels the unassigned entry from the translation key', () => {
    expect(st(factory({ keepUnassigned: true })).options[0].label).toBe('unassigned')
  })
})

describe('FlotoRequesterPicker — the slots it renders', () => {
  it('tells the user to type when there is nothing to show', () => {
    expect(factory().text()).toContain('type_to_search')
  })

  it('shows each requester as an avatar and name', () => {
    const w = factory()
    expect(w.findComponent({ name: 'FlotoAvatarName' }).exists()).toBe(true)
  })

  it('gives the caller a trigger slot', () => {
    const w = factory({}, {}, { trigger: '<span class="own-trigger" />' })
    expect(w.find('.own-trigger').exists()).toBe(true)
  })

  it('picks the requester the user clicked without closing the row behind it', async () => {
    const w = factory()
    await w.findComponent({ name: 'FlotoAvatarName' }).element.parentElement.click()
    expect(selectItem).toHaveBeenCalledWith(expect.objectContaining({ key: 1 }))
  })
})
