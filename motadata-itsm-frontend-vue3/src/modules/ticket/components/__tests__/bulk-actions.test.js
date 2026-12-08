import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Tech' },
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatus: { value: vi.fn((s) => ({ id: s === 'closed' ? 4 : 5 })) },
    problemFindStatus: { value: vi.fn(() => ({ id: 99 })) },
  }),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: { name: 'BulkActionMenu', template: '<div><slot /></div>' },
}))

vi.mock('../action-menu-items/update.vue', () => ({
  default: { name: 'Update', template: '<div />' },
}))
vi.mock('../action-menu-items/add-solution.vue', () => ({
  default: { name: 'AddSolution', template: '<div />' },
}))
vi.mock('../action-menu-items/mark-as-spam.vue', () => ({
  default: { name: 'MarkAsSpam', template: '<div />' },
}))
vi.mock('../action-menu-items/unmark-as-spam.vue', () => ({
  default: { name: 'UnmarkAsSpam', template: '<div />' },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))
vi.mock('../action-menu-items/restore.vue', () => ({
  default: { name: 'Restore', template: '<div />' },
}))
vi.mock('../action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />' },
}))
vi.mock('../action-menu-items/claim.vue', () => ({
  default: { name: 'Claim', template: '<div />' },
}))
vi.mock('../action-menu-items/assign.vue', () => ({
  default: { name: 'Assign', template: '<div />' },
}))
vi.mock('../action-menu-items/close.vue', () => ({
  default: { name: 'Close', template: '<div />' },
}))
vi.mock('../action-menu-items/resolve.vue', () => ({
  default: { name: 'Resolve', template: '<div />' },
}))
vi.mock('../action-menu-items/merge/merge.vue', () => ({
  default: { name: 'Merge', template: '<div />' },
}))

vi.mock('../../ticket-api', () => ({
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
  bulkDeleteApi: vi.fn(() => Promise.resolve({ failed: [] })),
  bulkUnMarkAsSpamApi: vi.fn(() => Promise.resolve()),
  bulkUnarchiveApi: vi.fn(() => Promise.resolve({ failed: [] })),
  bulkPermanentDeleteApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

import BulkActions from '../bulk-actions.vue'

describe('BulkActions', () => {
  let wrapper
  const refreshList = vi.fn()
  const toggleSelectAll = vi.fn()

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const factory = (props = {}) =>
    shallowMount(BulkActions, {
      props: {
        moduleName: 'request',
        selectedItemIds: [1, 2],
        selectedItemFullDetails: [{ id: 1 }, { id: 2 }],
        items: [],
        toggleSelectAll,
        refreshList,
        ...props,
      },
    })

  it('mounts without errors', () => {
    wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes selected item ids to Close so its confirmation can pluralize', () => {
    wrapper = factory({ selectedItemIds: [1, 2, 3, 4, 5] })
    const close = wrapper.findComponent({ name: 'Close' })
    expect(close.vm.$attrs['selected-item-ids']).toEqual([1, 2, 3, 4, 5])
  })

  it('has component name BulkActions', () => {
    wrapper = factory()
    expect(wrapper.vm.$options.name).toBe('BulkActions')
  })

  it('actions for request module includes core actions', () => {
    wrapper = factory()
    const actions = wrapper.vm.$.setupState.actions
    expect(actions).toContain('update')
    expect(actions).toContain('merge')
    expect(actions).toContain('mark_as_spam')
    expect(actions).toContain('add_solution')
  })

  it('actions for change module filters out close, resolve, mark_as_spam, merge', () => {
    wrapper = factory({ moduleName: 'change' })
    const actions = wrapper.vm.$.setupState.actions
    expect(actions).not.toContain('close')
    expect(actions).not.toContain('resolve')
    expect(actions).not.toContain('mark_as_spam')
    expect(actions).not.toContain('merge')
  })

  it('actions for problem filters out resolve', () => {
    wrapper = factory({ moduleName: 'problem' })
    const actions = wrapper.vm.$.setupState.actions
    expect(actions).not.toContain('resolve')
  })

  it('actions for spam mode are unmark_as_spam, archive', () => {
    wrapper = factory({ mode: 'spam' })
    const actions = wrapper.vm.$.setupState.actions
    expect(actions).toContain('unmark_as_spam')
    expect(actions).toContain('archive')
  })

  it('actions for archive mode are restore, delete', () => {
    wrapper = factory({ mode: 'archive' })
    const actions = wrapper.vm.$.setupState.actions
    expect(actions).toContain('restore')
    expect(actions).toContain('delete')
  })

  it('unselectAll calls toggleSelectAll', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.unselectAll()
    expect(toggleSelectAll).toHaveBeenCalled()
  })

  it('handleActionDone calls refreshList', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleActionDone()
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleClaimRequests bulk updates with current user', async () => {
    const { bulkUpdateApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.handleClaimRequests()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'request',
      [1, 2],
      expect.objectContaining({ technicianId: 1 })
    )
  })

  it('handleAssignRequests bulk updates with given userId', async () => {
    const { bulkUpdateApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.handleAssignRequests(42)
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'request',
      [1, 2],
      expect.objectContaining({ technicianId: 42 })
    )
  })

  it('handleCloseRequests bulk updates with closed status', async () => {
    const { bulkUpdateApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.handleCloseRequests()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'request',
      [1, 2],
      expect.objectContaining({ statusId: 4 })
    )
  })

  it('handleResolveRequests bulk updates with resolved status', async () => {
    const { bulkUpdateApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.handleResolveRequests()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'request',
      [1, 2],
      expect.objectContaining({ statusId: 5 })
    )
  })

  it('handleMarkAsSpam bulk-updates with spam=true', async () => {
    const { bulkUpdateApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.handleMarkAsSpam()
    expect(bulkUpdateApi).toHaveBeenCalledWith('request', [1, 2], { spam: true })
    expect(refreshList).toHaveBeenCalled()
  })

  it('markAsUnspam calls bulkUnMarkAsSpamApi', async () => {
    const { bulkUnMarkAsSpamApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.markAsUnspam()
    expect(bulkUnMarkAsSpamApi).toHaveBeenCalledWith([1, 2])
  })

  it('restoreItems calls bulkUnarchiveApi', async () => {
    const { bulkUnarchiveApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.restoreItems()
    expect(bulkUnarchiveApi).toHaveBeenCalledWith('request', [1, 2])
  })

  it('deleteItems calls bulkPermanentDeleteApi', async () => {
    const { bulkPermanentDeleteApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.deleteItems()
    expect(bulkPermanentDeleteApi).toHaveBeenCalledWith('request', [1, 2])
  })

  it('bulkDelete calls bulkDeleteApi and refreshes', async () => {
    const { bulkDeleteApi } = await import('../../ticket-api')
    wrapper = factory()
    await wrapper.vm.$.setupState.bulkDelete()
    expect(bulkDeleteApi).toHaveBeenCalledWith('request', [1, 2])
  })

  it('handleFailedResponse emits bulk-update-error with enriched items', () => {
    wrapper = factory({
      selectedItemFullDetails: [
        { id: 1, subject: 'S1' },
        { id: 2, name: 'N2' },
      ],
    })
    wrapper.vm.$.setupState.handleFailedResponse([{ id: 1 }, { id: 2 }])
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(2)
  })

  it('handleFailedResponse preserves items already containing subject', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleFailedResponse([{ id: 1, subject: 'has subj' }])
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted[0][0][0].subject).toBe('has subj')
  })

  it('restoreItems emits bulk-update-error when bulkUnarchiveApi returns failed items', async () => {
    const { bulkUnarchiveApi } = await import('../../ticket-api')
    bulkUnarchiveApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'err' }] })
    wrapper = factory({
      selectedItemFullDetails: [{ id: 1, subject: 'S1', name: 'REQ-1' }],
    })
    await wrapper.vm.$.setupState.restoreItems()
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })

  it('deleteItems emits bulk-update-error when bulkPermanentDeleteApi returns failed items', async () => {
    const { bulkPermanentDeleteApi } = await import('../../ticket-api')
    bulkPermanentDeleteApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'err' }] })
    wrapper = factory({
      selectedItemFullDetails: [{ id: 1, subject: 'S1', name: 'REQ-1' }],
    })
    await wrapper.vm.$.setupState.deleteItems()
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleAssignSelected calls assignRef triggerAction', () => {
    wrapper = factory()
    const trigger = vi.fn()
    wrapper.vm.$.setupState.assignRef = { triggerAction: trigger }
    wrapper.vm.$.setupState.handleAssignSelected({ id: 5 })
    expect(trigger).toHaveBeenCalledWith({ id: 5 })
  })

  it('handleUpdateTrigger hides menu and opens drawer', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.updateRef = { open }
    wrapper.vm.$.setupState.handleUpdateTrigger(hide)
    expect(hide).toHaveBeenCalled()
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleMergeTrigger calls merge drawer open', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.mergeRef = { open }
    wrapper.vm.$.setupState.handleMergeTrigger(hide)
    expect(hide).toHaveBeenCalled()
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleClaimTrigger opens claim drawer', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.claimRef = { open }
    wrapper.vm.$.setupState.handleClaimTrigger(hide)
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleAddSolutionTrigger opens add-solution drawer', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.addSolutionRef = { open }
    wrapper.vm.$.setupState.handleAddSolutionTrigger(hide)
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleCloseTrigger opens close drawer', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.closeRef = { open }
    wrapper.vm.$.setupState.handleCloseTrigger(hide)
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleResolveTrigger opens resolve drawer', () => {
    vi.useFakeTimers()
    wrapper = factory()
    const hide = vi.fn()
    const open = vi.fn()
    wrapper.vm.$.setupState.resolveRef = { open }
    wrapper.vm.$.setupState.handleResolveTrigger(hide)
    vi.advanceTimersByTime(500)
    expect(open).toHaveBeenCalled()
    vi.useRealTimers()
  })
})
