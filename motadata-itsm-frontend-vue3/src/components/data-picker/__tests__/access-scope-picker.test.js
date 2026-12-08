import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k) => k,
  }),
}))

// The technician-group directory a list row reads group names from; a real ref so a test can
// fill it in after mount, the way the store loads.
const { groupDirectory } = vi.hoisted(() => ({ groupDirectory: { ref: null } }))
vi.mock('@/state/user-group/helpers', async () => {
  const { ref } = await import('vue')
  groupDirectory.ref = ref([])
  return { useUserGroupComputed: () => ({ technicianGroupsOptions: groupDirectory.ref }) }
})

const mockGroupScopes = vi.fn()
const { PAGE } = vi.hoisted(() => ({
  PAGE: {
    items: [
      { id: 1, name: 'Direct' },
      { id: 2, name: 'Group' },
      { id: 3, name: 'Both' },
      { id: 4, name: 'Free' },
      { id: 5, name: 'Global', isGlobalScope: true },
    ],
  },
}))
// The real scope store runs on top, so these tests see its page cache and id lookups too.
vi.mock('@/modules/access-scope/access-scope-api', () => ({
  getAccessScopesApi: vi.fn(),
  getGroupsAccessScopesApi: (...args) => mockGroupScopes(...args),
}))

import AccessScopePicker from '@components/data-picker/access-scope-picker.vue'
import { getAccessScopesApi } from '@/modules/access-scope/access-scope-api'
import { useAccessScopeStore } from '@/state/access-scope/accessScopeStore'

// The picker is now a thin wrapper: it hands options and a selection to the shared
// dropdown and interprets what comes back, so the stub stands in for that dropdown.
const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  props: {
    modelValue: { type: Array, default: () => [] },
    options: { type: Array, default: () => [] },
    multiple: Boolean,
    searchable: Boolean,
    disabled: Boolean,
    isLargeDataSet: Boolean,
    lockedKeys: { type: Array, default: () => [] },
    searchFn: { type: Function, default: undefined },
    transformOptionsFn: { type: Function, default: undefined },
    immediateSearch: Boolean,
  },
  emits: ['update:modelValue', 'show'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const wrap = (props) =>
  mount(AccessScopePicker, {
    props,
    global: { stubs: { FlotoDropdownPicker: FlotoDropdownPickerStub } },
  })

const picker = (w) => w.findComponent({ name: 'FlotoDropdownPicker' })
const shown = (w) => picker(w).props('modelValue')
const options = (w) => picker(w).props('options')
// What the shared dropdown would list after asking the picker's searchFn, as it does on mount,
// on a value change, and for a typed term.
const offered = async (w, term = '') => {
  const { searchFn, transformOptionsFn } = picker(w).props()
  return transformOptionsFn(await searchFn(term, []))
}
// what the shared dropdown would report after the user changed the selection
const choose = (w, value) => picker(w).vm.$emit('update:modelValue', value)
const lastEmitted = (w) => w.emitted('update:modelValue').at(-1)[0]

describe('AccessScopePicker', () => {
  beforeEach(() => {
    getAccessScopesApi.mockReset().mockResolvedValue(PAGE)
    // The store's page and id batches outlive a test; start each one empty.
    useAccessScopeStore().invalidate()
    mockGroupScopes.mockReset()
    // scope 2 comes from a group, scope 3 from a group and directly
    mockGroupScopes.mockResolvedValue([
      { scopeId: 2, groupNames: ['IT Support Group'] },
      { scopeId: 3, groupNames: ['IT Support Group'] },
    ])
  })

  describe('as a multi-select', () => {
    it('drives the shared dropdown as a searchable multi-select', async () => {
      const w = wrap({ modelValue: [], technicianGroupIds: [] })
      await flushPromises()

      expect(picker(w).props('multiple')).toBe(true)
      expect(picker(w).props('searchable')).toBe(true)
    })

    // Rendering every scope froze the dropdown on large tenants; the virtual list draws only the
    // rows in view.
    it('renders its options through the virtual list', async () => {
      const w = wrap({ modelValue: [], technicianGroupIds: [] })
      await flushPromises()

      expect(picker(w).props('isLargeDataSet')).toBe(true)
    })

    it('offers every scope, selected ones included', async () => {
      const w = wrap({ modelValue: [1], technicianGroupIds: [] })
      await flushPromises()

      // A selected scope stays in the list, so it can be unpicked there.
      expect((await offered(w)).map((o) => o.key)).toEqual([1, 2, 3, 4, 5])
    })

    // The first 100 load up front; a selected scope past them is fetched by id for its name.
    it('fetches by id a selected scope the first page missed', async () => {
      getAccessScopesApi.mockImplementation((filter) =>
        Promise.resolve(filter.ids ? { items: [{ id: 9, name: 'Far' }] } : PAGE)
      )
      const w = wrap({ modelValue: [9], technicianGroupIds: [] })
      await flushPromises()

      const list = await offered(w)

      expect(getAccessScopesApi).toHaveBeenCalledWith({ filterType: 'enabled' }, 100, 0)
      expect(getAccessScopesApi).toHaveBeenLastCalledWith({ ids: [9] }, 1, 0)
      expect(list.find((o) => o.key === 9).text).toBe('Far')
    })

    it('asks nothing by id for selected scopes the first page carried', async () => {
      const w = wrap({ modelValue: [1, 4], technicianGroupIds: [] })
      await flushPromises()

      await offered(w)

      expect(getAccessScopesApi).toHaveBeenCalledTimes(1)
      expect(getAccessScopesApi).toHaveBeenCalledWith({ filterType: 'enabled' }, 100, 0)
    })

    // The store holds disabled scopes too, for the Assign tab; this picker offers enabled ones.
    it('leaves a disabled selected scope out of the list', async () => {
      getAccessScopesApi.mockImplementation((filter) =>
        Promise.resolve(filter.ids ? { items: [{ id: 9, name: 'Off', enabled: false }] } : PAGE)
      )
      const w = wrap({ modelValue: [9], technicianGroupIds: [] })
      await flushPromises()

      expect((await offered(w)).map((o) => o.key).sort()).toEqual([1, 2, 3, 4, 5])
    })

    // Every picker on screen shares the store's page, until a dropdown opens and refreshes it.
    it('loads the first page once for every picker, and again when a dropdown opens', async () => {
      const first = wrap({ modelValue: [], technicianGroupIds: [] })
      const second = wrap({ modelValue: [], technicianGroupIds: [] })
      await flushPromises()

      await offered(first)
      await offered(second)
      expect(getAccessScopesApi).toHaveBeenCalledTimes(1)

      picker(second).vm.$emit('show')
      await offered(second)
      expect(getAccessScopesApi).toHaveBeenCalledTimes(2)
    })

    it('asks the server for a typed term, keeping the selected ones listed', async () => {
      mockGroupScopes.mockResolvedValue([])
      const w = wrap({ modelValue: [1], technicianGroupIds: [] })
      await flushPromises()
      await offered(w)
      getAccessScopesApi.mockResolvedValueOnce({ items: [{ id: 9, name: 'Far' }] })

      const list = await offered(w, 'Fa')

      expect(getAccessScopesApi).toHaveBeenLastCalledWith(
        { filterType: 'enabled', name: 'Fa' },
        100,
        0
      )
      expect(list.map((o) => o.key)).toEqual([1, 9])
    })

    it('takes a scope off when the dropdown reports it removed', async () => {
      const w = wrap({ modelValue: [1, 4], technicianGroupIds: [] })
      await flushPromises()

      choose(w, [4])

      expect(lastEmitted(w)).toEqual([4])
    })

    it('adds a scope the dropdown reports picked', async () => {
      const w = wrap({ modelValue: [1], technicianGroupIds: [] })
      await flushPromises()

      choose(w, [1, 4])

      expect(lastEmitted(w)).toEqual([1, 4])
    })
  })

  describe('scopes that come from a group', () => {
    it('asks for the scopes of the selected groups', () => {
      wrap({ modelValue: [1, 3], technicianGroupIds: [5] })
      expect(mockGroupScopes).toHaveBeenCalledWith([5])
    })

    it('shows direct and group scopes together', async () => {
      const w = wrap({ modelValue: [1, 3], technicianGroupIds: [5] })
      await flushPromises()

      expect([...shown(w)].sort()).toEqual([1, 2, 3])
    })

    it('names the group a locked scope comes from', async () => {
      const w = wrap({ modelValue: [1], technicianGroupIds: [5] })
      await flushPromises()
      const list = await offered(w)

      const locked = list.find((o) => o.key === 2)
      expect(locked.text).toContain('assigned_via_group')
      expect(locked.text).toContain('IT Support Group')
      expect(list.find((o) => o.key === 1).text).toBe('Direct')
    })

    it('lists every group that gives the same scope', async () => {
      mockGroupScopes.mockResolvedValue([
        { scopeId: 2, groupNames: ['IT Support Group', 'Network Operations Group'] },
      ])
      const w = wrap({ modelValue: [], technicianGroupIds: [5, 6] })
      await flushPromises()

      expect((await offered(w)).find((o) => o.key === 2).text).toContain(
        'IT Support Group, Network Operations Group'
      )
    })

    it('marks them locked and disabled, so they cannot be unpicked', async () => {
      const w = wrap({ modelValue: [1], technicianGroupIds: [5] })
      await flushPromises()

      const list = await offered(w)

      expect([...picker(w).props('lockedKeys')].sort()).toEqual([2, 3])
      expect(list.find((o) => o.key === 2).disabled).toBe(true)
      expect(list.find((o) => o.key === 1).disabled).toBeUndefined()
    })

    it('tells the form which scopes the groups cover', async () => {
      const w = wrap({ modelValue: [], technicianGroupIds: [5] })
      await flushPromises()

      expect(w.emitted('group-scopes').at(-1)[0].sort()).toEqual([2, 3])
    })

    it('reports no group scopes when the groups have none', async () => {
      mockGroupScopes.mockResolvedValue([])
      const w = wrap({ modelValue: [1], technicianGroupIds: [7] })
      await flushPromises()

      expect(w.emitted('group-scopes').at(-1)[0]).toEqual([])
      expect(shown(w)).toEqual([1])
    })

    it('never writes a group scope back as a direct one, but keeps one that already was', async () => {
      const w = wrap({ modelValue: [1, 3], technicianGroupIds: [5] })
      await flushPromises()

      choose(w, [1, 2, 3, 4])

      expect(lastEmitted(w)).toEqual([1, 3, 4])
    })

    it('re-resolves when the group selection changes and unlocks scopes', async () => {
      const w = wrap({ modelValue: [1, 3], technicianGroupIds: [5] })
      await flushPromises()
      mockGroupScopes.mockResolvedValue([])

      await w.setProps({ technicianGroupIds: [] })
      await flushPromises()

      expect(mockGroupScopes).toHaveBeenLastCalledWith([])
      expect([...shown(w)].sort()).toEqual([1, 3])
    })

    it('applies only the latest resolve response', async () => {
      let resolveFirst
      mockGroupScopes.mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      const w = wrap({ modelValue: [], technicianGroupIds: [5] })
      mockGroupScopes.mockResolvedValueOnce([])

      await w.setProps({ technicianGroupIds: [] })
      await flushPromises()
      resolveFirst([{ scopeId: 2, groupNames: ['IT Support Group'] }])
      await flushPromises()

      expect(shown(w)).toEqual([])
    })
  })

  // A technician saved without a scope gets the default one from the server, so the form shows
  // it up front. The default is the scope with the green dot in Admin > Access Scope.
  describe('default scope for a new technician', () => {
    // It can sit past the first page, so the picker asks for the default scope by itself.
    it('selects the default scope', async () => {
      getAccessScopesApi.mockResolvedValueOnce({
        items: [{ id: 4, name: 'Service Request', defaultScope: true }],
      })
      const w = wrap({ modelValue: [], selectDefaultScope: true })
      await flushPromises()

      expect(getAccessScopesApi).toHaveBeenCalledWith({ filterType: 'enabled', defaultScope: true })
      expect(lastEmitted(w)).toEqual([4])
    })

    it('leaves a field that already holds scopes as it is', async () => {
      getAccessScopesApi.mockClear()
      const w = wrap({ modelValue: [1], selectDefaultScope: true })
      await flushPromises()

      expect(getAccessScopesApi).not.toHaveBeenCalled()
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })

    it('does not add it for an existing technician', async () => {
      getAccessScopesApi.mockClear()
      const w = wrap({ modelValue: [] })
      await flushPromises()

      expect(getAccessScopesApi).not.toHaveBeenCalled()
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })

    it('leaves the field empty when no scope is the default', async () => {
      getAccessScopesApi.mockResolvedValueOnce({ items: [] })
      const w = wrap({ modelValue: [], selectDefaultScope: true })
      await flushPromises()

      expect(w.emitted('update:modelValue')).toBeUndefined()
    })
  })

  // A role that holds every scope (super admin, CXO) gets a disabled field from the user form.
  describe('global scopes', () => {
    it('neither adds nor locks them', async () => {
      mockGroupScopes.mockResolvedValue([])
      const w = wrap({ modelValue: [1], technicianGroupIds: [] })
      await flushPromises()

      expect(shown(w)).toEqual([1])
      expect(picker(w).props('lockedKeys')).toEqual([])
    })

    describe('the Global Access Scope, by its fixed name', () => {
      const withGlobal = {
        items: [
          { id: 1, name: 'Direct' },
          { id: 2, name: 'Group' },
          { id: 6, name: 'Global Access Scope' },
        ],
      }

      it('shows it beside the group scopes, all of them locked', async () => {
        getAccessScopesApi.mockResolvedValueOnce(withGlobal)
        mockGroupScopes.mockResolvedValue([{ scopeId: 2, groupNames: ['IT Support Group'] }])
        const w = wrap({ modelValue: [], technicianGroupIds: [5], showGlobalAccessScope: true })
        await flushPromises()

        expect(getAccessScopesApi).toHaveBeenCalledWith(
          { filterType: 'enabled', name: 'Global Access Scope' },
          100,
          0
        )
        expect(shown(w)).toEqual([2, 6])
        expect(picker(w).props('lockedKeys')).toEqual([2, 6])
        expect((await offered(w)).filter((o) => o.disabled).map((o) => o.key)).toEqual([2, 6])
      })

      it('shows it once the field turns disabled for the role', async () => {
        getAccessScopesApi.mockResolvedValueOnce(withGlobal)
        mockGroupScopes.mockResolvedValue([])
        const w = wrap({ modelValue: [], technicianGroupIds: [] })
        await flushPromises()
        expect(shown(w)).toEqual([])

        await w.setProps({ showGlobalAccessScope: true })
        await flushPromises()
        expect(shown(w)).toEqual([6])
      })

      it('shows it locked when asked, and never saves it', async () => {
        getAccessScopesApi.mockResolvedValueOnce(withGlobal)
        mockGroupScopes.mockResolvedValue([])
        const w = wrap({ modelValue: [], technicianGroupIds: [], showGlobalAccessScope: true })
        await flushPromises()

        expect(shown(w)).toEqual([6])
        expect(picker(w).props('lockedKeys')).toEqual([6])
        choose(w, [6, 1])
        expect(lastEmitted(w)).toEqual([1])
      })

      it('leaves it out otherwise', async () => {
        mockGroupScopes.mockResolvedValue([])
        const w = wrap({ modelValue: [], technicianGroupIds: [] })
        await flushPromises()

        expect(shown(w)).toEqual([])
      })
    })
  })

  // The technicians list mounts one read-only picker per row; it hands its one fetched list in
  // so the rows do not each fetch every scope.
  describe('a scope list the caller already holds', () => {
    const callerList = [
      { id: 7, name: 'Row Scope' },
      { id: 8, name: 'Other Scope' },
    ]

    it('lists the scopes it is given', async () => {
      const w = wrap({ modelValue: [7], technicianGroupIds: [], options: callerList })
      await flushPromises()

      expect(options(w).map((o) => [o.key, o.text])).toEqual([
        [7, 'Row Scope'],
        [8, 'Other Scope'],
      ])
    })

    it('does not fetch the scope list itself', async () => {
      getAccessScopesApi.mockClear()
      const w = wrap({ modelValue: [7], technicianGroupIds: [], options: callerList })
      await flushPromises()

      expect(getAccessScopesApi).not.toHaveBeenCalled()
      expect(picker(w).props('searchFn')).toBeUndefined()
    })

    it('searches the server itself when none is given, 100 at a time', async () => {
      getAccessScopesApi.mockClear()
      const w = wrap({ modelValue: [], technicianGroupIds: [] })
      await flushPromises()
      expect(picker(w).props('immediateSearch')).toBe(true)

      await offered(w)

      expect(getAccessScopesApi).toHaveBeenCalledWith({ filterType: 'enabled' }, 100, 0)
    })

    // The list page fills its scope list after the rows have mounted.
    it('follows the list when the caller fills it in later', async () => {
      const w = wrap({ modelValue: [7], technicianGroupIds: [], options: [] })
      await flushPromises()
      expect(options(w)).toEqual([])

      await w.setProps({ options: callerList })

      expect(options(w).map((o) => o.key)).toEqual([7, 8])
    })
  })

  // The technicians list row already carries what each of the technician's groups grants
  // (groupAccessScopes from the server), so the read-only picker shows it without asking.
  describe('group scopes the list row already holds', () => {
    const scopeList = [
      { id: 1, name: 'Direct' },
      { id: 2, name: 'Group' },
      { id: 3, name: 'Shared' },
    ]
    const rows = [
      {
        groupId: 10,
        scopes: [
          { id: 2, name: 'Group' },
          { id: 3, name: 'Shared' },
        ],
      },
      { groupId: 11, scopes: [{ id: 3, name: 'Shared' }] },
    ]
    const wrapRow = (props) =>
      wrap({ modelValue: [1], options: scopeList, disabled: true, ...props })
    const text = (w, id) => options(w).find((o) => o.key === id).text

    beforeEach(() => {
      groupDirectory.ref.value = [
        { key: 0, name: 'unassigned' },
        { key: 10, text: 'IT Support' },
        { key: 11, text: 'Network' },
      ]
    })

    it('shows the direct scopes and the group scopes together', async () => {
      const w = wrapRow({ groupAccessScopes: rows })
      await flushPromises()

      expect(shown(w)).toEqual([1, 2, 3])
    })

    it('names the group a scope comes through', async () => {
      const w = wrapRow({ groupAccessScopes: rows })
      await flushPromises()

      expect(text(w, 2)).toBe('assigned_via_group:{"name":"Group","group":"IT Support"}')
      expect(text(w, 1)).toBe('Direct')
    })

    it('lists every group that gives the same scope', async () => {
      const w = wrapRow({ groupAccessScopes: rows })
      await flushPromises()

      expect(text(w, 3)).toBe('assigned_via_group:{"name":"Shared","group":"IT Support, Network"}')
    })

    it('locks the group scopes', async () => {
      const w = wrapRow({ groupAccessScopes: rows })
      await flushPromises()

      expect(picker(w).props('lockedKeys')).toEqual([2, 3])
    })

    it('never asks /accessscope/groups for a row', async () => {
      wrapRow({ groupAccessScopes: rows, technicianGroupIds: [10, 11] })
      await flushPromises()

      expect(mockGroupScopes).not.toHaveBeenCalled()
    })

    // The group directory loads after the list rows can already be on screen.
    it('names the group once the group directory has loaded', async () => {
      groupDirectory.ref.value = []
      const w = wrapRow({ groupAccessScopes: [rows[0]] })
      await flushPromises()
      expect(text(w, 2)).toBe('Group')

      groupDirectory.ref.value = [{ key: 10, text: 'IT Support' }]
      await flushPromises()

      expect(text(w, 2)).toBe('assigned_via_group:{"name":"Group","group":"IT Support"}')
    })

    it('shows only the direct scopes for a technician in no scoped group', async () => {
      const w = wrapRow({ groupAccessScopes: [] })
      await flushPromises()

      expect(shown(w)).toEqual([1])
      expect(picker(w).props('lockedKeys')).toEqual([])
    })

    it('follows the row when the list reloads it', async () => {
      const w = wrapRow({ groupAccessScopes: [] })
      await flushPromises()

      await w.setProps({ groupAccessScopes: [rows[1]] })

      expect(shown(w)).toEqual([1, 3])
    })

    it('tells the parent which scopes the groups cover', async () => {
      const w = wrapRow({ groupAccessScopes: rows })
      await flushPromises()

      expect(w.emitted('group-scopes').at(-1)[0].sort()).toEqual([2, 3])
    })

    // A group missing from the directory (deleted, or not loaded yet) still grants its scope.
    it('keeps a scope from a group the directory does not know, without a group name', async () => {
      const w = wrapRow({
        groupAccessScopes: [{ groupId: 99, scopes: [{ id: 2, name: 'Group' }] }],
      })
      await flushPromises()

      expect(shown(w)).toEqual([1, 2])
      expect(picker(w).props('lockedKeys')).toEqual([2])
      expect(text(w, 2)).toBe('Group')
    })
  })
})
