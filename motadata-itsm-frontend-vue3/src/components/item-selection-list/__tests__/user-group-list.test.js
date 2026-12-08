import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetGroupsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/user-groups/user-groups-api', () => ({
  getGroupsApi: (...args) => mockGetGroupsApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
}))

// The real list looks each member up in the technician store and over HTTP.
vi.mock('@/components/users-avatar-list.vue', () => ({
  default: {
    name: 'UsersAvatarList',
    props: { users: Array },
    template: '<span class="stub-UsersAvatarList" />',
  },
}))

import UserGroupList from '../user-group-list.vue'

const mockRemove = vi.fn()
const mockRefresh = vi.fn()

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template:
    '<div><slot name="form" /><slot name="actions" :item="{ id: 5 }" :remove="remove" /><slot :items="[]" /></div>',
  methods: {
    refresh: (...args) => mockRefresh(...args),
    remove: (...args) => mockRemove(...args),
  },
}

const mountComp = (props = {}) =>
  mount(UserGroupList, {
    props: { type: 'technician_group', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('UserGroupList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hiddenColumns')).toEqual(['contactNo'])
  })

  it('tableColumns contains name and description', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description'])
  })

  it('fetchGroupsFn calls getGroupsApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchGroupsFn(10, 0)
    expect(mockGetGroupsApi).toHaveBeenCalledWith('technician_group', { quals: [] }, 10, 0)
  })

  it('fetchGroupsFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchGroupsFn(10, 0)
    expect(customFn).toHaveBeenCalledWith('technician_group', 10, 0)
    expect(mockGetGroupsApi).not.toHaveBeenCalled()
  })

  it('fetchGroupsFn builds exclusion quals when excludeItemsById set', async () => {
    const wrapper = mountComp({ excludeItemsById: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.fetchGroupsFn(10, 0)
    // getGroupsApi should have been called with quals containing the exclusion
    const callArgs = mockGetGroupsApi.mock.calls[0]
    expect(callArgs[1].quals.length).toBe(1)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })

  it('refresh reloads the underlying list', () => {
    mountComp().vm.$.exposed.refresh()
    expect(mockRefresh).toHaveBeenCalledTimes(1)
  })

  it('re-emits selection-change from the list', async () => {
    const wrapper = mountComp({ selectable: true })

    await wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [3])

    expect(wrapper.emitted('selection-change')).toEqual([[[3]]])
  })

  describe('remove action (hasActions + deleteFn)', () => {
    const container = (wrapper) => wrapper.findComponent({ name: 'FlotoCrudContainer' })

    it('adds a left-aligned 120px Action column only when hasActions', () => {
      const columns = mountComp({ hasActions: true }).vm.$.setupState.tableColumns

      expect(columns.map((c) => c.key)).toEqual(['name', 'description', 'actions'])
      expect(columns[2]).toEqual({ name: 'action', key: 'actions', width: '120px', align: 'left' })
    })

    it('gives the container no delete-fn when deleteFn is not passed', () => {
      expect(container(mountComp()).props('deleteFn')).toBeUndefined()
    })

    it('routes container deletes to deleteFn with the list type and the item id', async () => {
      const deleteFn = vi.fn().mockResolvedValue('done')
      const wrapper = mountComp({ deleteFn })

      await expect(container(wrapper).props('deleteFn')({ id: 9, name: 'L1' })).resolves.toBe(
        'done'
      )
      expect(deleteFn).toHaveBeenCalledWith('technician_group', 9)
    })

    it('renders a delete button whose confirm removes the row through the container', async () => {
      const wrapper = mountComp({ hasActions: true, deleteFn: vi.fn() })
      const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })

      expect(deleteBtn.attributes('message')).toBe('confirm_remove_item')

      await deleteBtn.vm.$emit('confirm')
      expect(mockRemove).toHaveBeenCalledTimes(1)
    })
  })

  // The crud container only shows its bulk bar when a bulk-actions slot reaches it, so the
  // list forwards the caller's slot, and passes nothing when the caller has none.
  describe('bulk-actions slot', () => {
    const toggleSelectAll = vi.fn()
    const BulkCrudStub = {
      name: 'FlotoCrudContainer',
      props: ['asTable', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
      template:
        '<div><span class="has-bulk">{{ Boolean($slots["bulk-actions"]) }}</span><slot name="bulk-actions" :selected-item-ids="[3, 4]" :toggle-select-all="toggle" /></div>',
      setup: () => ({ toggle: toggleSelectAll }),
    }
    const mountWithBulk = (slots = {}) =>
      mount(UserGroupList, {
        props: { type: 'technician', selectable: true },
        slots,
        global: { stubs: { FlotoCrudContainer: BulkCrudStub } },
      })

    it("hands the caller's bulk actions the ticked ids and the unselect callback", () => {
      const wrapper = mountWithBulk({
        'bulk-actions': `<template #bulk-actions="{ selectedItemIds, toggleSelectAll }">
          <button class="remove" @click="toggleSelectAll(false)">{{ selectedItemIds.join(',') }}</button>
        </template>`,
      })

      expect(wrapper.find('.has-bulk').text()).toBe('true')
      expect(wrapper.find('.remove').text()).toBe('3,4')
      wrapper.find('.remove').trigger('click')
      expect(toggleSelectAll).toHaveBeenCalledWith(false)
    })

    it('passes no bulk-actions slot when the caller has none, so no empty bar shows', () => {
      expect(mountWithBulk().find('.has-bulk').text()).toBe('false')
    })

    it('passes selectable down so rows get checkboxes', () => {
      expect(
        mountWithBulk().findComponent({ name: 'FlotoCrudContainer' }).props('selectable')
      ).toBe(true)
    })
  })

  // Improvement 50218: the Access Scope group tab shows who is in each group, as the
  // Technician Groups page does.
  describe('Technicians column', () => {
    // Renders one group row through the users cell, as the real container does for that column.
    const mountWithRow = (row) =>
      mount(UserGroupList, {
        props: { type: 'technician', showUsers: true },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              props: ['columns'],
              data: () => ({ row }),
              template: '<div><slot name="users" :item="row" /></div>',
            },
          },
        },
      })
    const keys = (wrapper) => wrapper.vm.$.setupState.tableColumns.map((c) => c.key)

    it('is left out unless asked for', () => {
      expect(keys(mountComp({ hasActions: true }))).toEqual(['name', 'description', 'actions'])
    })

    it('sits after Description and before Action', () => {
      expect(keys(mountComp({ showUsers: true, hasActions: true }))).toEqual([
        'name',
        'description',
        'users',
        'actions',
      ])
    })

    it("shows the group's members as avatars", () => {
      const avatars = mountWithRow({ id: 7, users: [3, 4] }).findComponent({
        name: 'UsersAvatarList',
      })

      expect(avatars.props('users')).toEqual([3, 4])
    })

    it('says no user is assigned for an empty group', () => {
      const wrapper = mountWithRow({ id: 7, users: [] })

      expect(wrapper.findComponent({ name: 'UsersAvatarList' }).exists()).toBe(false)
      expect(wrapper.find('td').text()).toBe(wrapper.vm.$.setupState.t('no_user_assigned'))
    })

    it('treats a group without a users list as empty', () => {
      const wrapper = mountWithRow({ id: 7 })

      expect(wrapper.findComponent({ name: 'UsersAvatarList' }).exists()).toBe(false)
      expect(wrapper.find('td').text()).toBe(wrapper.vm.$.setupState.t('no_user_assigned'))
    })
  })
})
