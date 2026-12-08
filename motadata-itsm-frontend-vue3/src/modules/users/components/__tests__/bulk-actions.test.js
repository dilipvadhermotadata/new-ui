import { vi, describe, it, expect, beforeEach } from 'vitest'

const {
  mockRestoreUsersApi,
  mockBulkDeleteUserApi,
  mockBlockUsersApi,
  mockBulkUpdateApi,
  mockBulkConvertUsersApi,
} = vi.hoisted(() => ({
  mockRestoreUsersApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockBulkDeleteUserApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockBlockUsersApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockBulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
  mockBulkConvertUsersApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

const mockOpenUpdateDrawer = vi.hoisted(() => vi.fn())
const mockHideDropdown = vi.hoisted(() => vi.fn())

vi.mock('../../users-api', () => ({
  restoreUsersApi: mockRestoreUsersApi,
  bulkDeleteUserApi: mockBulkDeleteUserApi,
  blockUsersApi: mockBlockUsersApi,
  bulkUpdateApi: mockBulkUpdateApi,
  bulkConvertUsersApi: mockBulkConvertUsersApi,
}))

import { shallowMount } from '@vue/test-utils'
import BulkActions from '../bulk-actions.vue'

describe('BulkActions', () => {
  let wrapper
  const refreshList = vi.fn()
  const toggleSelectAll = vi.fn()

  const createWrapper = (props = {}) => {
    return shallowMount(BulkActions, {
      props: {
        items: [],
        filter: undefined,
        type: 'technician',
        selectedItemIds: [1, 2],
        selectedItemFullDetails: [
          { id: 1, displayName: 'User 1', name: 'user1' },
          { id: 2, displayName: 'User 2', name: 'user2' },
        ],
        toggleSelectAll,
        refreshList,
        canArchiveUser: true,
        canRestoreUser: true,
        canBlockUnblockUser: true,
        canClearUser: true,
        canConvertUser: true,
        canEditUser: true,
        ...props,
      },
      global: {
        stubs: {
          BulkActionMenu: {
            template:
              '<div><slot name="bulk-update" :hide="hide" /><slot name="delete" :hide="() => {}" /><slot name="restore" :hide="() => {}" /><slot name="block" :hide="() => {}" /><slot name="unblock" :hide="() => {}" /><slot name="clear-details" :hide="() => {}" /><slot name="convert-user" :hide="() => {}" /></div>',
            setup() {
              return { hide: mockHideDropdown }
            },
          },
          Delete: { template: '<div />' },
          Restore: { template: '<div />' },
          Block: { template: '<div />' },
          Unblock: { template: '<div />' },
          ClearDetails: { template: '<div />' },
          ConvertUser: { template: '<div />' },
          Update: {
            name: 'Update',
            template: '<div />',
            setup(_, { expose }) {
              expose({ open: mockOpenUpdateDrawer })
              return {}
            },
          },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  describe('actions computed', () => {
    it('returns block, delete, convert-user for default filter', () => {
      wrapper = createWrapper({ filter: undefined })
      expect(wrapper.vm.actions).toContain('block')
      expect(wrapper.vm.actions).toContain('delete')
      expect(wrapper.vm.actions).toContain('convert-user')
    })

    it('returns restore, clear-details for archived filter', () => {
      wrapper = createWrapper({ filter: 'archived' })
      expect(wrapper.vm.actions).toContain('restore')
      expect(wrapper.vm.actions).toContain('clear-details')
    })

    it('returns unblock, delete for blocked filter', () => {
      wrapper = createWrapper({ filter: 'blocked' })
      expect(wrapper.vm.actions).toContain('unblock')
      expect(wrapper.vm.actions).toContain('delete')
    })

    it('returns block, delete for unblocked filter', () => {
      wrapper = createWrapper({ filter: 'unblocked' })
      expect(wrapper.vm.actions).toContain('block')
      expect(wrapper.vm.actions).toContain('delete')
    })

    it('excludes delete when canArchiveUser is false', () => {
      wrapper = createWrapper({ canArchiveUser: false })
      expect(wrapper.vm.actions).not.toContain('delete')
    })

    it('excludes restore when canRestoreUser is false', () => {
      wrapper = createWrapper({ filter: 'archived', canRestoreUser: false })
      expect(wrapper.vm.actions).not.toContain('restore')
    })

    it('excludes block/unblock when canBlockUnblockUser is false', () => {
      wrapper = createWrapper({ canBlockUnblockUser: false })
      expect(wrapper.vm.actions).not.toContain('block')
      expect(wrapper.vm.actions).not.toContain('unblock')
    })

    it('excludes clear-details when canClearUser is false', () => {
      wrapper = createWrapper({ filter: 'archived', canClearUser: false })
      expect(wrapper.vm.actions).not.toContain('clear-details')
    })

    it('excludes convert-user when canConvertUser is false', () => {
      wrapper = createWrapper({ canConvertUser: false })
      expect(wrapper.vm.actions).not.toContain('convert-user')
    })

    it('offers bulk-update for the default filter', () => {
      wrapper = createWrapper({ filter: undefined })
      expect(wrapper.vm.actions).toContain('bulk-update')
    })

    it('offers bulk-update for the unblocked filter', () => {
      wrapper = createWrapper({ filter: 'unblocked' })
      expect(wrapper.vm.actions).toContain('bulk-update')
    })

    it('excludes bulk-update for archived users', () => {
      wrapper = createWrapper({ filter: 'archived' })
      expect(wrapper.vm.actions).not.toContain('bulk-update')
    })

    it('excludes bulk-update for blocked users', () => {
      wrapper = createWrapper({ filter: 'blocked' })
      expect(wrapper.vm.actions).not.toContain('bulk-update')
    })

    it('excludes bulk-update when canEditUser is false', () => {
      wrapper = createWrapper({ canEditUser: false })
      expect(wrapper.vm.actions).not.toContain('bulk-update')
    })
  })

  describe('bulk update drawer', () => {
    it('renders the update drawer with the selected ids', () => {
      const update = wrapper.findComponent({ name: 'Update' })
      expect(update.exists()).toBe(true)
      expect(update.attributes('selected-ids')).toBe('1,2')
    })

    it('does not mount the drawer at all without edit permission', () => {
      wrapper = createWrapper({ canEditUser: false })
      expect(wrapper.findComponent({ name: 'Update' }).exists()).toBe(false)
    })

    it('collapses the dropdown then opens the drawer', () => {
      vi.useFakeTimers()
      try {
        wrapper = createWrapper()
        wrapper.vm.handleUpdateTrigger(mockHideDropdown)
        expect(mockHideDropdown).toHaveBeenCalled()
        expect(mockOpenUpdateDrawer).not.toHaveBeenCalled()
        vi.runAllTimers()
        expect(mockOpenUpdateDrawer).toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    })

    it('forwards bulk update failures to the list alert', async () => {
      const update = wrapper.findComponent({ name: 'Update' })
      update.vm.$emit('bulk-update-error', [{ id: 1, message: 'license limit reached' }])
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 1, message: 'license limit reached', subject: 'User 1', name: 'user1' },
      ])
    })

    it('refreshes the list once the drawer reports success', async () => {
      const update = wrapper.findComponent({ name: 'Update' })
      update.vm.$emit('done')
      await wrapper.vm.$nextTick()
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('restoreUsers', () => {
    it('calls restoreUsersApi with correct params', async () => {
      await wrapper.vm.restoreUsers()
      expect(mockRestoreUsersApi).toHaveBeenCalledWith('technician', [1, 2], {})
    })

    it('calls refreshList after restore', async () => {
      await wrapper.vm.restoreUsers()
      expect(refreshList).toHaveBeenCalled()
    })

    it('emits bulk-update-error when failed items exist', async () => {
      mockRestoreUsersApi.mockResolvedValue({ failed: [{ id: 1, message: 'err' }] })
      await wrapper.vm.restoreUsers()
      expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    })
  })

  describe('bulkDelete', () => {
    it('calls bulkDeleteUserApi with correct params', async () => {
      await wrapper.vm.bulkDelete()
      expect(mockBulkDeleteUserApi).toHaveBeenCalledWith('technician', [1, 2])
    })

    it('calls refreshList after delete', async () => {
      await wrapper.vm.bulkDelete()
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('blockUsers', () => {
    it('calls blockUsersApi with isBlock=true', async () => {
      await wrapper.vm.blockUsers()
      expect(mockBlockUsersApi).toHaveBeenCalledWith('technician', [1, 2], true)
    })
  })

  describe('unblockUsers', () => {
    it('calls blockUsersApi with isBlock=false', async () => {
      await wrapper.vm.unblockUsers()
      expect(mockBlockUsersApi).toHaveBeenCalledWith('technician', [1, 2], false)
    })
  })

  describe('clearDetailsUsers', () => {
    it('calls bulkUpdateApi with fields data', async () => {
      await wrapper.vm.clearDetailsUsers(['userLogOnName', 'email'])
      expect(mockBulkUpdateApi).toHaveBeenCalledWith('technician', [1, 2], {
        userLogOnName: '',
        email: '',
      })
    })

    it('resolves without calling bulkUpdateApi when fields is empty', async () => {
      await wrapper.vm.clearDetailsUsers([])
      expect(mockBulkUpdateApi).not.toHaveBeenCalled()
    })
  })

  describe('bulkConvertUsers', () => {
    it('converts technician to requester', async () => {
      wrapper = createWrapper({ type: 'technician' })
      await wrapper.vm.bulkConvertUsers()
      expect(mockBulkConvertUsersApi).toHaveBeenCalledWith('technician', [1, 2], 'requester')
    })

    it('converts requester to technician', async () => {
      wrapper = createWrapper({ type: 'requester' })
      await wrapper.vm.bulkConvertUsers()
      expect(mockBulkConvertUsersApi).toHaveBeenCalledWith('requester', [1, 2], 'technician')
    })
  })
})
