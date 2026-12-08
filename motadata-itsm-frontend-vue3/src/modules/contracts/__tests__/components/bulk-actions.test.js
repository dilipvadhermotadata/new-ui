import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'

const mockBulkDeleteApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockBulkUnarchiveApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockBulkPermanentDeleteApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

vi.mock('../../contracts-api', () => ({
  bulkDeleteApi: (...args) => mockBulkDeleteApi(...args),
  bulkUnarchiveApi: (...args) => mockBulkUnarchiveApi(...args),
  bulkPermanentDeleteApi: (...args) => mockBulkPermanentDeleteApi(...args),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div><slot name="restore" :hide="() => {}" /><slot name="delete" :hide="() => {}" /><slot name="archive" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))

vi.mock('../../components/action-menu-items/archive.vue', () => ({
  default: {
    name: 'Archive',
    template: '<div />',
    props: ['moduleName', 'handleArchiveItems'],
  },
}))

vi.mock('../../components/action-menu-items/restore.vue', () => ({
  default: {
    name: 'Restore',
    template: '<div />',
    props: ['moduleName', 'handleRestoreItems'],
  },
}))

vi.mock('../../components/action-menu-items/delete.vue', () => ({
  default: {
    name: 'Delete',
    template: '<div />',
    props: ['moduleName', 'handleDeleteItems'],
  },
}))

import BulkActions from '../../components/bulk-actions.vue'

describe('BulkActions', () => {
  const mockRefreshList = vi.fn()
  const mockToggleSelectAll = vi.fn()

  const defaultProps = {
    moduleName: 'contract',
    mode: undefined,
    selectedItemIds: [1, 2, 3],
    selectedItemFullDetails: [
      { id: 1, displayName: 'C-001', name: 'Contract 1' },
      { id: 2, displayName: 'C-002', name: 'Contract 2' },
      { id: 3, displayName: 'C-003', name: 'Contract 3' },
    ],
    items: [{ id: 1 }, { id: 2 }, { id: 3 }],
    toggleSelectAll: mockToggleSelectAll,
    refreshList: mockRefreshList,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkDeleteApi.mockResolvedValue({ failed: [] })
    mockBulkUnarchiveApi.mockResolvedValue({ failed: [] })
    mockBulkPermanentDeleteApi.mockResolvedValue({ failed: [] })
  })

  const mountComponent = (options = {}) =>
    shallowMount(BulkActions, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders with required props', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  describe('actions computed', () => {
    it('returns archive by default', () => {
      const wrapper = mountComponent()
      const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
      expect(bulkMenu.props('actions')).toEqual(['archive'])
    })

    it('returns restore and delete when mode is archive', () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, mode: 'archive' },
      })
      const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
      expect(bulkMenu.props('actions')).toEqual(['restore', 'delete'])
    })
  })

  describe('deleteItems', () => {
    it('calls bulkPermanentDeleteApi with selected ids then refreshList', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, mode: 'archive' },
      })

      // Call the internal deleteItems method directly
      await wrapper.vm.deleteItems()

      expect(mockBulkPermanentDeleteApi).toHaveBeenCalledWith([1, 2, 3])
      expect(mockRefreshList).toHaveBeenCalled()
    })

    it('emits bulk-update-error when deleteItems response has failed items', async () => {
      mockBulkPermanentDeleteApi.mockResolvedValue({
        failed: [{ id: 1, message: 'e' }],
      })

      const wrapper = mountComponent({
        props: { ...defaultProps, mode: 'archive' },
      })

      await wrapper.vm.deleteItems()

      expect(wrapper.emitted('bulk-update-error')).toHaveLength(1)
      const emittedErrors = wrapper.emitted('bulk-update-error')[0][0]
      expect(emittedErrors).toHaveLength(1)
      expect(emittedErrors[0]).toEqual(
        expect.objectContaining({
          id: 1,
          message: 'e',
          subject: 'C-001',
          name: 'Contract 1',
        })
      )
    })
  })

  describe('restoreItems', () => {
    it('calls bulkUnarchiveApi with selected ids then refreshList', async () => {
      const wrapper = mountComponent({
        props: { ...defaultProps, mode: 'archive' },
      })

      await wrapper.vm.restoreItems()

      expect(mockBulkUnarchiveApi).toHaveBeenCalledWith([1, 2, 3])
      expect(mockRefreshList).toHaveBeenCalled()
    })

    it('emits bulk-update-error when restoreItems response has failed items', async () => {
      mockBulkUnarchiveApi.mockResolvedValue({
        failed: [{ id: 1, message: 'e' }],
      })

      const wrapper = mountComponent({
        props: { ...defaultProps, mode: 'archive' },
      })

      await wrapper.vm.restoreItems()

      expect(wrapper.emitted('bulk-update-error')).toHaveLength(1)
      const emittedErrors = wrapper.emitted('bulk-update-error')[0][0]
      expect(emittedErrors).toHaveLength(1)
      expect(emittedErrors[0]).toEqual(
        expect.objectContaining({
          id: 1,
          message: 'e',
          subject: 'C-001',
          name: 'Contract 1',
        })
      )
    })
  })

  describe('bulkDelete', () => {
    it('calls bulkDeleteApi with selected ids then refreshList', async () => {
      const wrapper = mountComponent()

      await wrapper.vm.bulkDelete()

      expect(mockBulkDeleteApi).toHaveBeenCalledWith([1, 2, 3])
      expect(mockRefreshList).toHaveBeenCalled()
    })

    it('emits bulk-update-error when response has failed items', async () => {
      mockBulkDeleteApi.mockResolvedValue({
        failed: [
          { id: 1, message: 'Cannot archive' },
          { id: 2, message: 'Permission denied' },
        ],
      })

      const wrapper = mountComponent()

      await wrapper.vm.bulkDelete()

      expect(wrapper.emitted('bulk-update-error')).toHaveLength(1)
      const emittedErrors = wrapper.emitted('bulk-update-error')[0][0]
      expect(emittedErrors).toHaveLength(2)
      expect(emittedErrors[0]).toEqual(
        expect.objectContaining({
          id: 1,
          message: 'Cannot archive',
          subject: 'C-001',
          name: 'Contract 1',
        })
      )
    })

    it('handles failed items not found in selectedItemFullDetails', async () => {
      mockBulkDeleteApi.mockResolvedValue({
        failed: [{ id: 999, message: 'Not found' }],
      })

      const wrapper = mountComponent()

      await wrapper.vm.bulkDelete()

      // The item with id 999 is not in selectedItemFullDetails, so it gets filtered out
      const emittedErrors = wrapper.emitted('bulk-update-error')[0][0]
      expect(emittedErrors).toHaveLength(0)
    })
  })
})
