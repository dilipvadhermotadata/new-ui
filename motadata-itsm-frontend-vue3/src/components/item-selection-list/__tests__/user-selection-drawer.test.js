import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/users/users-api', () => ({
  getUsersExtendedInfoApi: (...args) => mockGetUsersApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ type: 'relational', args })),
}))

vi.mock('@/components/item-selection-list/user-list.vue', () => ({
  default: {
    name: 'UserList',
    props: {
      searchable: Boolean,
      selectable: Boolean,
      columnSelectable: Boolean,
      scrollable: Boolean,
      type: String,
      fetchFn: Function,
      maxAllowedSelection: Number,
    },
    template: '<div class="user-list-stub" />',
    emits: ['selection-change'],
  },
}))

import UserSelectionDrawer from '../user-selection-drawer.vue'

const mountComp = (props = {}) =>
  mount(UserSelectionDrawer, {
    props: {
      type: 'technician',
      ...props,
    },
  })

describe('UserSelectionDrawer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('multiple')).toBe(false)
    expect(wrapper.props('hiddenOptionsKeys')).toEqual([])
    expect(wrapper.props('visibleOptionsKeys')).toEqual([])
  })

  it('starts with drawer closed', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('trigger opens drawer after timeout and emits trigger', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide closes drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.selectedItems = [{ id: 1 }]
    state.handleHide()
    expect(state.isDrawerOpen).toBe(true) // not closed yet
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
    vi.useRealTimers()
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 1 }, { id: 2 }])
    expect(state.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('handleAddAction emits submit with single id when not multiple', () => {
    const wrapper = mountComp({ multiple: false })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 5, name: 'User5' }]
    state.handleAddAction()
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toBe(5)
    expect(emitted[0][1]).toEqual([{ id: 5, name: 'User5' }])
    expect(state.isDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('handleAddAction emits submit with array of ids when multiple', () => {
    const wrapper = mountComp({ multiple: true })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 5 }, { id: 6 }]
    state.handleAddAction()
    const emitted = wrapper.emitted('submit')
    expect(emitted[0][0]).toEqual([5, 6])
  })

  it('exposes open and close methods', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.open).toBe('function')
    expect(typeof exposed.close).toBe('function')
  })

  it('exposed open sets isDrawerOpen to true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    wrapper.vm.$.exposed.open()
    expect(state.isDrawerOpen).toBe(true)
  })

  it('exposed close sets isDrawerOpen to false and clears selection', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.selectedItems = [{ id: 1 }]
    wrapper.vm.$.exposed.close()
    expect(state.isDrawerOpen).toBe(false)
    expect(state.selectedItems).toEqual([])
  })

  it('fetchUserFn calls getUsersExtendedInfoApi with correct params', async () => {
    const wrapper = mountComp({ type: 'technician' })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('technician', { quals: [] }, 10, 0)
    expect(mockGetUsersApi).toHaveBeenCalledWith('technician', {}, { quals: [] }, 10, 0)
  })

  it('fetchUserFn sets cxoUser for requester type', async () => {
    const wrapper = mountComp({ type: 'requester' })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('requester', { quals: [] }, 10, 0)
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'requester',
      expect.objectContaining({ cxoUser: true }),
      expect.any(Object),
      10,
      0
    )
  })

  it('fetchUserFn passes excludedIds from hiddenOptionsKeys', async () => {
    const wrapper = mountComp({ hiddenOptionsKeys: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('technician', { quals: [] }, 10, 0)
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'technician',
      expect.objectContaining({ excludedIds: [1, 2] }),
      expect.any(Object),
      10,
      0
    )
  })

  it('fetchUserFn filters by userType server-side when filter-data targets userType', async () => {
    const wrapper = mountComp({
      type: 'requester',
      'filter-data': { key: 'userType', value: 'requester' },
    })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('requester', { quals: [] }, 25, 0)
    const criterias = mockGetUsersApi.mock.calls.at(-1)[2]
    expect(criterias.quals).toContainEqual({
      type: 'relational',
      args: ['userType', 'equal', 'requester', 'enum', 'db'],
    })
  })

  it('fetchUserFn adds no userType qual without filter-data', async () => {
    const wrapper = mountComp({ type: 'requester' })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('requester', { quals: [] }, 25, 0)
    expect(mockGetUsersApi.mock.calls.at(-1)[2].quals).toEqual([])
  })

  it('fetchUserFn sends group_members qual for technicians with group-id', async () => {
    const wrapper = mountComp({ type: 'technician', 'group-id': 7 })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('technician', { quals: [] }, 20, 0)
    expect(mockGetUsersApi.mock.calls.at(-1)[2].quals).toContainEqual({
      type: 'relational',
      args: ['group_members', 'in', 7, 'long', 'variable'],
    })
  })

  it('fetchUserFn keeps every returned technician page item (group scoping is server-side)', async () => {
    mockGetUsersApi.mockResolvedValueOnce({
      items: [
        { id: 1, groups: [] },
        { id: 2, groups: [7] },
      ],
      total: 2,
    })
    const wrapper = mountComp({ type: 'technician', 'group-id': 7 })
    const state = wrapper.vm.$.setupState
    const result = await state.fetchUserFn('technician', { quals: [] }, 20, 0)
    expect(result.items.map((i) => i.id)).toEqual([1, 2])
  })

  it('fetchUserFn passes ids from visibleOptionsKeys', async () => {
    const wrapper = mountComp({ visibleOptionsKeys: [3, 4] })
    const state = wrapper.vm.$.setupState
    await state.fetchUserFn('technician', { quals: [] }, 10, 0)
    expect(mockGetUsersApi).toHaveBeenCalledWith(
      'technician',
      expect.objectContaining({ ids: [3, 4] }),
      expect.any(Object),
      10,
      0
    )
  })

  // Task 49559: the picker drawer is the only UserList consumer that offers column selection
  it('enables column selection on the embedded UserList', () => {
    const wrapper = mountComp({ type: 'requester' })
    const list = wrapper.findComponent({ name: 'UserList' })
    expect(list.exists()).toBe(true)
    expect(list.props('columnSelectable')).toBe(true)
    expect(list.props('type')).toBe('requester')
  })
})
