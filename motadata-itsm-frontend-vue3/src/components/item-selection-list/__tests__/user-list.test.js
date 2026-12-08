import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({ USER: 'user' }),
}))

const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockGetUsersExtendedInfoApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteUserApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
  getUsersExtendedInfoApi: (...args) => mockGetUsersExtendedInfoApi(...args),
  deleteUserApi: (...args) => mockDeleteUserApi(...args),
}))

const mspState = { enableMsp: false }
vi.mock('@/state/msp-config', () => ({
  useMspConfigStore: () => mspState,
}))

const mockGetCompaniesApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('@modules/organization/company-api', () => ({
  getCompaniesApi: (...args) => mockGetCompaniesApi(...args),
}))

const mockUpdateModulePreference = vi.fn().mockResolvedValue({})
const mockFetchForm = vi.fn()
const pickerPrefs = {}
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      pickerSelectionColumns: ref((moduleName) => pickerPrefs[moduleName] || []),
    }),
    usePreferenceMethods: () => ({ updateModulePreference: mockUpdateModulePreference }),
  }
})
const userFormFields = []
vi.mock('@/state/form/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useFormComputed: () => ({ userForm: ref({ fields: userFormFields }) }),
    useFormMethods: () => ({ fetchForm: mockFetchForm }),
  }
})
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return { useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(false) }) }
})

import UserList from '../user-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'immediate',
    'scrollable',
    'fetchFn',
    'deleteFn',
    'columns',
    'selectable',
    'paging',
  ],
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const FlotoSearchBarStub = {
  name: 'FlotoSearchBar',
  props: ['allowKeywords', 'moduleName'],
  template: '<div />',
}

const mountComp = (props = {}) =>
  mount(UserList, {
    props: { type: 'requester', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        FlotoDepartmentPicker: { template: '<span />' },
        FlotoLocationPicker: { template: '<span />' },
        FlotoDeleteBtn: { template: '<span />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        FlotoSearchBar: FlotoSearchBarStub,
      },
    },
  })

describe('UserList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('searchable')).toBe(true)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(true)
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['contactNo'])
    expect(wrapper.props('excludeItemsById')).toEqual([])
  })

  it('tableColumns includes name, email, userLogOnName by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('email')
    expect(keys).toContain('userLogOnName')
  })

  it('tableColumns excludes department when in hiddenColumns', () => {
    const wrapper = mountComp({ hiddenColumns: ['department', 'contactNo'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('department')
  })

  it('tableColumns excludes userLogOnName when in hiddenColumns', () => {
    const keys = mountComp({ hiddenColumns: ['userLogOnName'] }).vm.$.setupState.tableColumns.map(
      (c) => c.key
    )
    expect(keys).not.toContain('userLogOnName')
  })

  it('puts extraColumns before actions and renders their cells from the caller slot', () => {
    const wrapper = mount(UserList, {
      props: {
        type: 'technician',
        hasActions: true,
        hiddenColumns: ['userLogOnName', 'department', 'contactNo', 'location'],
        extraColumns: [{ name: 'Roles', key: 'roles' }],
      },
      slots: {
        roles: `<template #roles="{ item }"><td class="cell">{{ item.roles[0] }}</td></template>`,
      },
      global: {
        stubs: {
          ...['FlotoDeleteBtn', 'MRow', 'MCol', 'FlotoSearchBar'].reduce(
            (stubs, name) => ({ ...stubs, [name]: { template: '<div />' } }),
            {}
          ),
          FlotoCrudContainer: {
            ...FlotoCrudContainerStub,
            template: '<div><slot name="roles" :item="{ id: 1, roles: [\'Admin\'] }" /></div>',
          },
        },
      },
    })

    expect(wrapper.vm.$.setupState.tableColumns.map((c) => c.key)).toEqual([
      'name',
      'email',
      'roles',
      'actions',
    ])
    expect(wrapper.find('.cell').text()).toBe('Admin')
  })

  it('tableColumns includes actions column when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions column when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('excludedSearchParams includes vip,ldapUser for technician type', () => {
    const wrapper = mountComp({ type: 'technician' })
    const state = wrapper.vm.$.setupState
    expect(state.excludedSearchParams).toContain('vip')
    expect(state.excludedSearchParams).toContain('ldapUser')
  })

  it('excludedSearchParams includes doNotDisturb for non-technician type', () => {
    const wrapper = mountComp({ type: 'requester' })
    const state = wrapper.vm.$.setupState
    expect(state.excludedSearchParams).toContain('doNotDisturb')
    expect(state.excludedSearchParams).toContain('allowToLogin')
  })

  it('fetchUserFn calls getUsersApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn(10, 0, null)
    expect(mockGetUsersApi).toHaveBeenCalledWith('requester', {}, { quals: [] }, 10, 0)
  })

  it('fetchUserFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn(10, 0, null)
    expect(customFn).toHaveBeenCalledWith('requester', { quals: [] }, 10, 0)
    expect(mockGetUsersApi).not.toHaveBeenCalled()
  })

  it('fetchUserFn includes excludedIds in filter', async () => {
    const wrapper = mountComp({ excludeItemsById: [1, 2, 3] })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn(10, 0, null)
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'requester',
      { excludedIds: [1, 2, 3] },
      { quals: [] },
      10,
      0
    )
  })

  it('deleteUserFn calls deleteUserApi when no custom deleteFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.deleteUserFn({ id: 42 })
    expect(mockDeleteUserApi).toHaveBeenCalledWith('requester', 42)
  })

  it('deleteUserFn calls custom deleteFn when provided', async () => {
    const customDelete = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn: customDelete })
    const state = wrapper.vm.$.setupState
    await state.deleteUserFn({ id: 42 })
    expect(customDelete).toHaveBeenCalledWith('requester', 42)
    expect(mockDeleteUserApi).not.toHaveBeenCalled()
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [5, 10]
    state.unStickActionFor({ id: 5 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(5)
    expect(state.actionSticked).toContain(10)
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ field: 'name' }] }, refreshList)
    expect(state.searchCriterias).toEqual({ quals: [{ field: 'name' }] })
    expect(refreshList).toHaveBeenCalled()
  })

  // Bug 47412: free-text keywords are what the backend resolves through Elasticsearch
  it('search bar allows keyword search (not forced off)', () => {
    const searchBar = mountComp().findComponent({ name: 'FlotoSearchBar' })
    expect(searchBar.exists()).toBe(true)
    expect(searchBar.props('allowKeywords')).not.toBe(false)
  })

  it('forwards a KeywordQualificationRest from the search bar to getUsersApi', async () => {
    const wrapper = mountComp({ type: 'technician' })
    const state = wrapper.vm.$.setupState
    const keywordCriteria = {
      type: 'FlatQualificationRest',
      quals: [{ type: 'KeywordQualificationRest', keywordSet: ['adm'] }],
    }
    state.applyCriteria(keywordCriteria, () => {})
    await state.fetchUserFn(25, 0, null)
    expect(mockGetUsersApi).toHaveBeenCalledWith('technician', {}, keywordCriteria, 25, 0)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })

  // The crud container only shows its bulk bar when a bulk-actions slot reaches it, so the
  // list forwards the caller's slot, and passes nothing when the caller has none.
  describe('bulk-actions slot', () => {
    const toggleSelectAll = vi.fn()
    const mountWithBulk = (slots = {}) =>
      mount(UserList, {
        props: { type: 'technician', selectable: true },
        slots,
        global: {
          stubs: {
            ...['FlotoDeleteBtn', 'MRow', 'MCol', 'FlotoSearchBar'].reduce(
              (stubs, name) => ({ ...stubs, [name]: { template: '<div />' } }),
              {}
            ),
            FlotoCrudContainer: {
              ...FlotoCrudContainerStub,
              template:
                '<div><span class="has-bulk">{{ Boolean($slots["bulk-actions"]) }}</span><slot name="bulk-actions" :selected-item-ids="[1, 2]" :toggle-select-all="toggle" /></div>',
              setup: () => ({ toggle: toggleSelectAll }),
            },
          },
        },
      })

    it("hands the caller's bulk actions the ticked ids and the unselect callback", () => {
      const wrapper = mountWithBulk({
        'bulk-actions': `<template #bulk-actions="{ selectedItemIds, toggleSelectAll }">
          <button class="remove" @click="toggleSelectAll(false)">{{ selectedItemIds.join(',') }}</button>
        </template>`,
      })

      expect(wrapper.find('.has-bulk').text()).toBe('true')
      expect(wrapper.find('.remove').text()).toBe('1,2')
      wrapper.find('.remove').trigger('click')
      expect(toggleSelectAll).toHaveBeenCalledWith(false)
    })

    it('passes no bulk-actions slot when the caller has none, so no empty bar shows', () => {
      expect(mountWithBulk().find('.has-bulk').text()).toBe('false')
    })
  })

  // Task 49559: column selection in the requester/technician picker drawer
  describe('columnSelectable (picker drawer)', () => {
    beforeEach(() => {
      Object.keys(pickerPrefs).forEach((k) => delete pickerPrefs[k])
      userFormFields.length = 0
      mspState.enableMsp = false
    })

    it('does not render the column selector or fetch the user form by default', () => {
      const wrapper = mountComp()
      expect(wrapper.findComponent({ name: 'ColumnSelector' }).exists()).toBe(false)
      expect(mockFetchForm).not.toHaveBeenCalled()
    })

    it('keeps the legacy fixed columns when not column-selectable', () => {
      pickerPrefs.requester = ['name', 'email', 'vip']
      const keys = mountComp().vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).toEqual(['name', 'email', 'userLogOnName', 'department', 'location'])
    })

    it('renders the column selector and loads the user form when enabled', () => {
      const wrapper = mountComp({ columnSelectable: true })
      expect(wrapper.findComponent({ name: 'ColumnSelector' }).exists()).toBe(true)
      expect(mockFetchForm).toHaveBeenCalledWith('user')
    })

    it('shows the default picker columns when no preference is saved', () => {
      const keys = mountComp({ columnSelectable: true }).vm.$.setupState.tableColumns.map(
        (c) => c.key
      )
      expect(keys).toEqual(['name', 'email', 'userLogOnName', 'departmentId', 'locationId'])
    })

    it('shows the saved columnsForPickerSelection for the picker type', () => {
      pickerPrefs.technician = ['name', 'email', 'usersupportLevel', 'contactNo']
      const keys = mountComp({
        type: 'technician',
        columnSelectable: true,
      }).vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).toEqual(['name', 'email', 'usersupportLevel', 'contactNo'])
    })

    it('offers user-form custom fields of listing-supported types', () => {
      userFormFields.push(
        { id: 501, title: 'Badge', type: 'text', inputType: 'text' },
        { id: 502, title: 'Bio', type: 'textarea', inputType: 'textarea' }
      )
      const keys = mountComp({ columnSelectable: true }).vm.$.setupState.availablePickerColumns.map(
        (c) => c.key
      )
      expect(keys).toContain('501')
      expect(keys).not.toContain('502')
    })

    it('offers Company only when MSP is enabled', () => {
      const offKeys = mountComp({
        columnSelectable: true,
      }).vm.$.setupState.availablePickerColumns.map((c) => c.key)
      expect(offKeys).not.toContain('companyId')
      mspState.enableMsp = true
      const onKeys = mountComp({
        columnSelectable: true,
      }).vm.$.setupState.availablePickerColumns.map((c) => c.key)
      expect(onKeys).toContain('companyId')
    })

    it('fetches the column grid from extended-info', async () => {
      await mountComp({ columnSelectable: true }).vm.$.setupState.fetchUserFn(10, 0, null)
      expect(mockGetUsersApi).not.toHaveBeenCalled()
      expect(mockGetUsersExtendedInfoApi).toHaveBeenCalledWith(
        'requester',
        {},
        { quals: [] },
        10,
        0
      )
    })

    it('persists the selection as columnsForPickerSelection and refreshes', async () => {
      const wrapper = mountComp({ type: 'technician', columnSelectable: true })
      const refreshList = vi.fn()
      await wrapper.vm.$.setupState.updatePickerColumns(
        [{ key: 'name' }, { key: 'email' }, { key: 'managerId' }],
        refreshList
      )
      expect(mockUpdateModulePreference).toHaveBeenCalledWith({
        moduleName: 'technician',
        columnsForPickerSelection: ['name', 'email', 'managerId'],
      })
      expect(refreshList).toHaveBeenCalled()
    })

    it('batch-resolves manager names only when the Manager column is shown', async () => {
      pickerPrefs.requester = ['name', 'email', 'managerId']
      mockGetUsersExtendedInfoApi.mockResolvedValueOnce({
        items: [
          { id: 1, managerId: 9 },
          { id: 2, managerId: 9 },
        ],
      })
      mockGetUsersApi.mockResolvedValueOnce({ items: [{ id: 9, name: 'Boss' }] })
      const wrapper = mountComp({ columnSelectable: true })
      await wrapper.vm.$.setupState.fetchUserFn(10, 0)
      await flushPromises()
      expect(mockGetUsersApi).toHaveBeenLastCalledWith(
        'requester',
        { ids: [9] },
        { quals: [] },
        1,
        0,
        { archived: true }
      )
      expect(wrapper.vm.$.setupState.managerMap).toEqual({ 9: 'Boss' })
      expect(mockGetCompaniesApi).not.toHaveBeenCalled()
    })

    it('batch-resolves company names when the Company column is shown', async () => {
      mspState.enableMsp = true
      pickerPrefs.requester = ['name', 'email', 'companyId']
      mockGetUsersExtendedInfoApi.mockResolvedValueOnce({ items: [{ id: 1, companyId: [3, 4] }] })
      mockGetCompaniesApi.mockResolvedValueOnce({
        items: [
          { id: 3, displayName: 'Acme' },
          { id: 4, displayName: 'Globex' },
        ],
      })
      const wrapper = mountComp({ columnSelectable: true })
      await wrapper.vm.$.setupState.fetchUserFn(10, 0)
      await flushPromises()
      expect(mockGetCompaniesApi).toHaveBeenCalledWith({ ids: [3, 4] }, 2, 0, { archived: true })
      expect(wrapper.vm.$.setupState.companyMap).toEqual({ 3: 'Acme', 4: 'Globex' })
    })

    it('ignores a stale manager lookup that resolves after a newer page', async () => {
      pickerPrefs.requester = ['name', 'email', 'managerId']
      let resolveOld
      mockGetUsersExtendedInfoApi
        .mockResolvedValueOnce({ items: [{ id: 1, managerId: 9 }] })
        .mockResolvedValueOnce({ items: [{ id: 2, managerId: 8 }] })
      mockGetUsersApi
        .mockReturnValueOnce(new Promise((r) => (resolveOld = r)))
        .mockResolvedValueOnce({ items: [{ id: 8, name: 'New Boss' }] })
      const wrapper = mountComp({ columnSelectable: true })
      const state = wrapper.vm.$.setupState
      await state.fetchUserFn(10, 0)
      await state.fetchUserFn(10, 10)
      await flushPromises()
      resolveOld({ items: [{ id: 9, name: 'Old Boss' }] })
      await flushPromises()
      expect(state.managerMap).toEqual({ 8: 'New Boss' })
    })

    it('swallows a failed manager lookup and leaves the map unchanged', async () => {
      pickerPrefs.requester = ['name', 'email', 'managerId']
      mockGetUsersExtendedInfoApi.mockResolvedValueOnce({ items: [{ id: 1, managerId: 9 }] })
      mockGetUsersApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mountComp({ columnSelectable: true })
      await wrapper.vm.$.setupState.fetchUserFn(10, 0)
      await flushPromises()
      expect(wrapper.vm.$.setupState.managerMap).toEqual({})
    })

    it('does not refresh or throw when saving the column preference fails', async () => {
      mockUpdateModulePreference.mockRejectedValueOnce(new Error('save failed'))
      const wrapper = mountComp({ columnSelectable: true })
      const refreshList = vi.fn()
      await expect(
        wrapper.vm.$.setupState.updatePickerColumns([{ key: 'name' }], refreshList)
      ).resolves.toBeUndefined()
      expect(refreshList).not.toHaveBeenCalled()
    })
  })
})
