import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const {
  mockGetUsersApi,
  mockGetGroupsApi,
  mockGetRolesApi,
  mockResolveAccessScopes,
  mockSaveApi,
  unselectAll,
  refreshTechnicians,
  refreshGroups,
  listStub,
} = vi.hoisted(() => ({
  mockGetUsersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  mockGetGroupsApi: vi.fn(),
  mockGetRolesApi: vi.fn(() => Promise.resolve([{ id: 3, name: 'Technician Role' }])),
  mockResolveAccessScopes: vi.fn(() => Promise.resolve([{ id: 10, name: 'Global' }])),
  // Still mocked so a regression that saves from the form again shows up as a call.
  mockSaveApi: vi.fn(() => Promise.resolve()),
  refreshTechnicians: vi.fn(),
  refreshGroups: vi.fn(),
  // Exposes refresh() like the real lists, so the form's ref + watch can be asserted. Renders
  // one row through the caller's extra-column slots and the bulk slot with two rows ticked,
  // so both can be asserted too.
  listStub: (name, refresh) => ({
    default: {
      name,
      props: {
        fetchFn: Function,
        deleteFn: Function,
        type: String,
        searchable: Boolean,
        selectable: Boolean,
        hasActions: Boolean,
        hiddenColumns: Array,
        extraColumns: Array,
        showUsers: Boolean,
      },
      data: () => ({ row: { id: 1, accessScopes: [10, 99], roles: [] } }),
      template: `<div class="stub-${name}"><template v-for="c in extraColumns || []" :key="c.key"><slot :name="c.key" :item="row" /></template><slot name="bulk-actions" :selected-item-ids="[1, 2]" :toggle-select-all="() => {}" /></div>`,
      setup(_, { expose }) {
        expose({ refresh })
      },
    },
  }),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersSeatchByQualApi: (...args) => mockGetUsersApi(...args),
}))
vi.mock('@/modules/user-groups/user-groups-api', () => ({
  getGroupsApi: (...args) => mockGetGroupsApi(...args),
}))
vi.mock('@/modules/roles/roles-api', () => ({
  getRolesApi: (...args) => mockGetRolesApi(...args),
}))
vi.mock('@/modules/access-scope/access-scope-api', () => ({
  createAccessScopeApi: (...args) => mockSaveApi(...args),
  updateAccessScopeApi: (...args) => mockSaveApi(...args),
}))
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({
    resolveAccessScopesNow: (...args) => mockResolveAccessScopes(...args),
  }),
}))
vi.mock('@/components/tree-picker/selected-item-pills.vue', () => ({
  default: {
    name: 'SelectedItemPills',
    props: { value: Array },
    template: '<span class="pills">{{ value.join(",") }}</span>',
  },
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: (...args) => ({ args }),
}))

vi.mock('@/components/item-selection-list/user-list.vue', () =>
  listStub('UserList', refreshTechnicians)
)
vi.mock('@/components/item-selection-list/user-group-list.vue', () =>
  listStub('UserGroupList', refreshGroups)
)
vi.mock('../access-scope-bulk-actions.vue', () => ({
  default: {
    name: 'AccessScopeBulkActions',
    props: {
      selectedItemIds: Array,
      toggleSelectAll: Function,
      itemType: String,
      removeItems: Function,
    },
    template: '<div class="stub-AccessScopeBulkActions" />',
  },
}))
vi.mock('../access-scope-add-holder.vue', () => ({
  default: {
    name: 'AccessScopeAddHolder',
    props: { label: String, group: Boolean, excludeIds: Array, disabledReason: String },
    emits: ['submit'],
    template: '<div class="stub-AccessScopeAddHolder" />',
  },
}))

import AccessScopeAssignForm from '../access-scope-assign-form.vue'

const mountComp = (
  holders = { technicianIds: [1, 2], technicianGroupIds: [7] },
  listeners = {},
  props = {}
) => {
  const wrapper = mount(AccessScopeAssignForm, {
    props: {
      ...props,
      modelValue: { technicianIds: [], technicianGroupIds: [], ...holders },
      // Stands in for the page's v-model, which hands the emitted holders straight back.
      'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
      ...listeners,
    },
  })
  return wrapper
}

// CustomTabs renders one pane at a time, so there is a single holder, list and bulk menu.
const holder = (wrapper) => wrapper.findComponent({ name: 'AccessScopeAddHolder' })
const bulkActions = (wrapper) => wrapper.findComponent({ name: 'AccessScopeBulkActions' })
const list = (wrapper, name) => wrapper.findComponent({ name })
const tabStrip = (wrapper) => wrapper.findComponent({ name: 'CustomTabs' })
const switchToGroups = (wrapper) => tabStrip(wrapper).vm.$emit('update:modelValue', 'groups')
const lastEmitted = (wrapper) => wrapper.emitted('update:modelValue').at(-1)[0]

describe('AccessScopeAssignForm', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('tabs', () => {
    it('uses the button strip, not a second tab row under the page tabs', () => {
      const wrapper = mountComp()

      expect(tabStrip(wrapper).exists()).toBe(true)
      expect(wrapper.vm.$.setupState.currentTab).toBe('technicians')
    })

    it('labels the two sides, with no icons', () => {
      const tabs = mountComp().vm.$.setupState.tabs

      expect(tabs).toEqual([
        { key: 'technicians', label: 'technician' },
        { key: 'groups', label: 'technician_group' },
      ])
    })

    it('carries no counts on the tabs', () => {
      const wrapper = mountComp()

      expect(tabStrip(wrapper).props('showCount')).toBeFalsy()
      expect(wrapper.vm.$.setupState.tabs.every((tab) => !('count' in tab))).toBe(true)
    })

    it('shows the technician holder and list first, excluding the assigned ids', () => {
      const wrapper = mountComp()

      expect(holder(wrapper).props()).toMatchObject({
        label: 'add_technician',
        group: false,
        excludeIds: [1, 2],
      })
      expect(list(wrapper, 'UserList').props()).toMatchObject({
        type: 'technician',
        searchable: true,
        hasActions: true,
      })
      expect(list(wrapper, 'UserGroupList').exists()).toBe(false)
    })

    it('swaps to the group holder, group list and the scope hint', async () => {
      const wrapper = mountComp()

      await switchToGroups(wrapper)

      expect(wrapper.vm.$.setupState.currentTab).toBe('groups')
      expect(holder(wrapper).props()).toMatchObject({
        label: 'add_technician_group',
        group: true,
      })
      expect(list(wrapper, 'UserGroupList').props()).toMatchObject({
        type: 'technician',
        hasActions: true,
      })
      expect(list(wrapper, 'UserList').exists()).toBe(false)
      expect(wrapper.text()).toContain('group_scope_hint')
    })

    it('lets both sides add holders while the scope is enabled', async () => {
      const wrapper = mountComp()

      expect(holder(wrapper).props('disabledReason')).toBe('')
      await switchToGroups(wrapper)
      expect(holder(wrapper).props('disabledReason')).toBe('')
    })

    it('tells both sides why nothing can be added to a disabled scope', async () => {
      const wrapper = mountComp(undefined, {}, { scopeDisabled: true })

      expect(holder(wrapper).props('disabledReason')).toBe('access_scope_disabled_assign_hint')
      await switchToGroups(wrapper)
      expect(holder(wrapper).props('disabledReason')).toBe('access_scope_disabled_assign_hint')
    })

    // Admins see who inherits the scope through each group without leaving the page.
    it("shows each group's members, as the Technician Groups page does", async () => {
      const wrapper = mountComp()

      await switchToGroups(wrapper)

      expect(list(wrapper, 'UserGroupList').props('showUsers')).toBe(true)
    })
  })

  describe('technician columns', () => {
    it('keeps login name, drops department, contact and location for scope and role', () => {
      const props = list(mountComp(), 'UserList').props()

      expect(props.hiddenColumns).toEqual(['department', 'contactNo', 'location'])
      expect(props.extraColumns).toEqual([
        { name: 'access_scope', key: 'accessScopes' },
        { name: 'role', key: 'roles' },
      ])
    })

    it('loads the role names once, and no scope names before a page arrives', () => {
      mountComp()

      expect(mockGetRolesApi).toHaveBeenCalledTimes(1)
      expect(mockGetRolesApi).toHaveBeenCalledWith(null, 1000, 0, { fullobject: false })
      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    const loadTechnicianPage = async (wrapper, rows) => {
      mockGetUsersApi.mockResolvedValueOnce({ items: rows, total: rows.length })
      await list(wrapper, 'UserList').props('fetchFn')('technician', undefined, 25, 0)
      await flushPromises()
    }

    it('asks the store for the names of the scopes a page holds', async () => {
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [
        { id: 1, accessScopes: [10, 99] },
        { id: 2, accessScopes: [10] },
      ])

      expect(mockResolveAccessScopes).toHaveBeenCalledTimes(1)
      expect(mockResolveAccessScopes).toHaveBeenCalledWith([10, 99])
    })

    it('shows the scope names a technician holds, skipping ids it cannot name', async () => {
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10, 99] }])

      const cells = wrapper.findAll('.stub-UserList td')
      expect(cells[0].find('.pills').text()).toBe('Global')
      expect(cells[1].text()).toBe('---')
    })

    // The store holds disabled scopes too; a technician still holds them, so the tab names them.
    it('names a disabled scope a technician holds', async () => {
      mockResolveAccessScopes.mockResolvedValueOnce([{ id: 10, name: 'Global', enabled: false }])
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])

      expect(wrapper.findAll('.stub-UserList td')[0].find('.pills').text()).toBe('Global')
    })

    it('reads only the scopes a later page has not named yet', async () => {
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])
      await loadTechnicianPage(wrapper, [{ id: 2, accessScopes: [10, 11] }])

      expect(mockResolveAccessScopes).toHaveBeenCalledTimes(2)
      expect(mockResolveAccessScopes).toHaveBeenLastCalledWith([11])
    })

    // An `id in []` read would answer with every scope.
    it('reads no scope names for a page whose rows hold none', async () => {
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [] }, { id: 2 }])

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    it('keeps the names of earlier pages, so going back needs no read', async () => {
      mockResolveAccessScopes
        .mockResolvedValueOnce([{ id: 10, name: 'Global' }])
        .mockResolvedValueOnce([{ id: 11, name: 'Surat' }])
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])
      await loadTechnicianPage(wrapper, [{ id: 2, accessScopes: [11] }])
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])

      expect(mockResolveAccessScopes).toHaveBeenCalledTimes(2)
      expect([...wrapper.vm.$.setupState.scopeNames]).toEqual([
        [10, 'Global'],
        [11, 'Surat'],
      ])
    })

    // Names are merged, not replaced, so a late answer for an earlier page removes nothing.
    it('keeps both pages names when an earlier read answers last', async () => {
      let answerPage1
      let answerPage2
      mockResolveAccessScopes
        .mockReturnValueOnce(new Promise((resolve) => (answerPage1 = resolve)))
        .mockReturnValueOnce(new Promise((resolve) => (answerPage2 = resolve)))
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])
      await loadTechnicianPage(wrapper, [{ id: 2, accessScopes: [11] }])

      answerPage2([{ id: 11, name: 'Surat' }])
      await flushPromises()
      answerPage1([{ id: 10, name: 'Global' }])
      await flushPromises()

      expect(Object.fromEntries(wrapper.vm.$.setupState.scopeNames)).toEqual({
        10: 'Global',
        11: 'Surat',
      })
    })

    it('asks for every scope a page holds, past the default page size', async () => {
      const ids = Array.from({ length: 150 }, (_, i) => i + 1)
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: ids }])

      expect(mockResolveAccessScopes).toHaveBeenCalledWith(ids)
    })

    it('hands the list the page it fetched, unchanged', async () => {
      const page = { items: [{ id: 1, accessScopes: [10] }], total: 1 }
      mockGetUsersApi.mockResolvedValueOnce(page)
      const wrapper = mountComp()

      const result = await list(wrapper, 'UserList').props('fetchFn')(
        'technician',
        undefined,
        25,
        0
      )

      expect(result).toBe(page)
    })

    it('reads no scope names when no technicians are assigned', async () => {
      const wrapper = mountComp({})
      await list(wrapper, 'UserList').props('fetchFn')('technician', undefined, 25, 0)
      await flushPromises()

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    // The group list has no scope column, so its pages name nothing.
    it('reads no scope names for a page of groups', async () => {
      mockGetGroupsApi.mockResolvedValueOnce({ items: [{ id: 7, accessScopes: [10] }], total: 1 })
      const wrapper = mountComp()
      await switchToGroups(wrapper)
      await list(wrapper, 'UserGroupList').props('fetchFn')('technician', 10, 0)
      await flushPromises()

      expect(mockResolveAccessScopes).not.toHaveBeenCalled()
    })

    it('shows --- when the name lists come back without items', async () => {
      mockGetRolesApi.mockResolvedValueOnce({})
      mockResolveAccessScopes.mockResolvedValueOnce([])
      const wrapper = mountComp()
      await loadTechnicianPage(wrapper, [{ id: 1, accessScopes: [10] }])

      const cells = wrapper.findAll('.stub-UserList td')
      expect(cells[0].text()).toBe('---')
      expect(cells[1].text()).toBe('---')
    })

    it('names nothing for a technician row without the field', () => {
      const { namesOf } = mountComp().vm.$.setupState

      expect(namesOf(undefined, new Map([[1, 'Global']]))).toEqual([])
    })
  })

  // Nothing is saved from here: every change goes to the page's v-model, which sends the
  // holders after the scope on Create/Update.
  describe('adding and removing holders', () => {
    it('adds technicians without duplicates and refreshes the technician list', async () => {
      const wrapper = mountComp()

      holder(wrapper).vm.$emit('submit', [2, 3])
      await flushPromises()

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [1, 2, 3], technicianGroupIds: [7] })
      expect(holder(wrapper).props('excludeIds')).toEqual([1, 2, 3])
      expect(refreshTechnicians).toHaveBeenCalledTimes(1)
    })

    it('adds groups without duplicates and refreshes the group list', async () => {
      const wrapper = mountComp()
      await switchToGroups(wrapper)

      holder(wrapper).vm.$emit('submit', [7, 8])
      await flushPromises()

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [1, 2], technicianGroupIds: [7, 8] })
      expect(refreshGroups).toHaveBeenCalledTimes(1)
    })

    it('drops the deleted technician and resolves for the list', async () => {
      const wrapper = mountComp()

      await expect(list(wrapper, 'UserList').props('deleteFn')('technician', 1)).resolves.toBe(
        undefined
      )

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [2], technicianGroupIds: [7] })
    })

    it('drops the deleted group and resolves for the list', async () => {
      const wrapper = mountComp({ technicianIds: [], technicianGroupIds: [7, 8] })
      await switchToGroups(wrapper)

      await expect(list(wrapper, 'UserGroupList').props('deleteFn')('technician', 7)).resolves.toBe(
        undefined
      )

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [], technicianGroupIds: [8] })
    })

    // The bulk menu is the shared Take Action > Remove; the form only supplies what a remove
    // of the ticked ids means for each list.
    it('removes every ticked technician at once through the bulk menu', async () => {
      const wrapper = mountComp({ technicianIds: [1, 2, 3], technicianGroupIds: [7] })
      const menu = bulkActions(wrapper)
      expect(menu.props()).toMatchObject({ itemType: 'technician', selectedItemIds: [1, 2] })

      await menu.props('removeItems')(menu.props('selectedItemIds'))

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [3], technicianGroupIds: [7] })
    })

    it('removes every ticked group at once through the bulk menu', async () => {
      const wrapper = mountComp({ technicianIds: [9], technicianGroupIds: [1, 2, 3] })
      await switchToGroups(wrapper)
      const menu = bulkActions(wrapper)
      expect(menu.props('itemType')).toBe('technician_group')

      await menu.props('removeItems')([1, 2])

      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [9], technicianGroupIds: [3] })
    })

    it('makes both lists selectable for bulk removal', async () => {
      const wrapper = mountComp()
      expect(list(wrapper, 'UserList').props('selectable')).toBe(true)

      await switchToGroups(wrapper)
      expect(list(wrapper, 'UserGroupList').props('selectable')).toBe(true)
    })

    // The page saves the holders with the scope on Create/Update; the form only changes them.
    it('saves nothing itself, whatever is added or removed', async () => {
      const wrapper = mountComp()

      holder(wrapper).vm.$emit('submit', [3])
      // Separate clicks on the page: the Add's holders reach the props before the removals read them.
      await flushPromises()
      await list(wrapper, 'UserList').props('deleteFn')('technician', 1)
      await bulkActions(wrapper).props('removeItems')([2])
      await flushPromises()

      expect(mockSaveApi).not.toHaveBeenCalled()
      expect(lastEmitted(wrapper)).toEqual({ technicianIds: [3], technicianGroupIds: [7] })
    })

    it('emits new holders, never mutating the ones it was given', async () => {
      const technicianIds = [1]
      const wrapper = mountComp({ technicianIds, technicianGroupIds: [7] })
      const given = wrapper.props('modelValue')

      holder(wrapper).vm.$emit('submit', [2])
      await flushPromises()

      expect(lastEmitted(wrapper)).not.toBe(given)
      expect(technicianIds).toEqual([1])
    })
  })

  describe('fetching the assigned holders', () => {
    it('returns an empty page without calling the API when no technicians are assigned', async () => {
      const wrapper = mountComp({})

      const page = await list(wrapper, 'UserList').props('fetchFn')(
        'technician',
        { quals: [] },
        10,
        0
      )

      expect(page).toEqual({ items: [], total: 0 })
      expect(mockGetUsersApi).not.toHaveBeenCalled()
    })

    it('scopes the technician search to the assigned ids without mutating the search criteria', async () => {
      const wrapper = mountComp()
      const searchQual = { args: ['name'] }
      const searchCriterias = { quals: [searchQual], sort: 'name' }

      await list(wrapper, 'UserList').props('fetchFn')('technician', searchCriterias, 10, 0)

      expect(mockGetUsersApi).toHaveBeenCalledWith(
        'technician',
        {},
        {
          sort: 'name',
          quals: [searchQual, { args: ['user.id', 'in', [1, 2], 'long'] }],
        },
        10,
        0
      )
      expect(searchCriterias.quals).toEqual([searchQual])
    })

    it('scopes the technician search when no search criteria are passed', async () => {
      const wrapper = mountComp()

      await list(wrapper, 'UserList').props('fetchFn')('technician', undefined, 25, 25)

      expect(mockGetUsersApi).toHaveBeenCalledWith(
        'technician',
        {},
        { quals: [{ args: ['user.id', 'in', [1, 2], 'long'] }] },
        25,
        25
      )
    })

    it('returns an empty page without calling the API when no groups are assigned', async () => {
      const wrapper = mountComp({ technicianIds: [1] })
      await switchToGroups(wrapper)

      const page = await list(wrapper, 'UserGroupList').props('fetchFn')('technician', 10, 0)

      expect(page).toEqual({ items: [], total: 0 })
      expect(mockGetGroupsApi).not.toHaveBeenCalled()
    })

    it('scopes the group list to the assigned group ids', async () => {
      const wrapper = mountComp()
      await switchToGroups(wrapper)

      await list(wrapper, 'UserGroupList').props('fetchFn')('technician', 10, 0)

      expect(mockGetGroupsApi).toHaveBeenCalledWith(
        'technician',
        { quals: [{ args: ['id', 'in', [7], 'long', 'db'] }] },
        10,
        0
      )
    })
  })

  it('keeps the empty side as an empty list, not nothing', async () => {
    const wrapper = mountComp({})

    holder(wrapper).vm.$emit('submit', [4])
    await flushPromises()

    expect(lastEmitted(wrapper)).toEqual({ technicianIds: [4], technicianGroupIds: [] })
  })
})
