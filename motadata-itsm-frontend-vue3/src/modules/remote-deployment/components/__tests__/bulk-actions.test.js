import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { bulkDeleteApi, bulkUpdateApi } = vi.hoisted(() => ({
  bulkDeleteApi: vi.fn(),
  bulkUpdateApi: vi.fn(),
}))

vi.mock('../../remote-deployment-api', () => ({
  bulkDeleteApi: (...a) => bulkDeleteApi(...a),
  bulkUpdateApi: (...a) => bulkUpdateApi(...a),
}))

import BulkActions from '../bulk-actions.vue'

const baseProps = () => ({
  selectedItemIds: [1, 2],
  selectedItemFullDetails: [
    { id: 1, name: 'rd-1', subject: 'sub-1' },
    { id: 2, name: 'rd-2', subject: 'sub-2' },
  ],
  items: [{ id: 1 }, { id: 2 }],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
  moduleName: 'patch_remote_deployment',
})

describe('components/bulk-actions.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bulkDeleteApi.mockResolvedValue({ failed: [] })
    bulkUpdateApi.mockResolvedValue({ failed: [] })
  })

  it('mounts and computes default actions ["archive", "cancel"]', () => {
    const w = shallowMountWithPlugins(BulkActions, { props: baseProps() })
    expect(w.vm.$.setupState.actions).toEqual(['archive', 'cancel'])
  })

  it('archive mode → actions === ["delete"]', () => {
    const w = shallowMountWithPlugins(BulkActions, {
      props: { ...baseProps(), mode: 'archive' },
    })
    expect(w.vm.$.setupState.actions).toEqual(['delete'])
  })

  it('bulkDelete forwards selectedItemIds + configType to bulkDeleteApi and refreshes', async () => {
    const props = baseProps()
    const w = shallowMountWithPlugins(BulkActions, { props })
    await w.vm.$.setupState.bulkDelete()
    expect(bulkDeleteApi).toHaveBeenCalledWith(
      'patch_remote_deployment',
      [1, 2],
      expect.objectContaining({ forceDelete: false, configType: 'patch' })
    )
    expect(props.refreshList).toHaveBeenCalled()
  })

  it('bulkDelete with forceDelete=true forwards the flag', async () => {
    const w = shallowMountWithPlugins(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkDelete(true)
    const [, , extra] = bulkDeleteApi.mock.calls[0]
    expect(extra.forceDelete).toBe(true)
  })

  it('bulkCancel calls bulkUpdateApi with cancelled stage and refreshes', async () => {
    const props = baseProps()
    const w = shallowMountWithPlugins(BulkActions, { props })
    await w.vm.$.setupState.bulkCancel()
    expect(bulkUpdateApi).toHaveBeenCalledWith(
      'patch_remote_deployment',
      [1, 2],
      { remoteDeployStage: 'cancelled' },
      expect.objectContaining({ configType: 'patch' })
    )
    expect(props.refreshList).toHaveBeenCalled()
  })

  it('emits "bulk-update-error" with merged subject+name when bulkDelete returns failed entries', async () => {
    bulkDeleteApi.mockResolvedValueOnce({
      failed: [{ id: 1, message: 'denied' }, { id: 2, message: 'locked' }],
    })
    const w = shallowMountWithPlugins(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkDelete()
    await flushPromises()
    const ev = w.emitted('bulk-update-error')
    expect(ev).toBeTruthy()
    expect(ev[0][0]).toEqual([
      { id: 1, message: 'denied', subject: 'sub-1', name: 'rd-1' },
      { id: 2, message: 'locked', subject: 'sub-2', name: 'rd-2' },
    ])
  })

  it('handleFailedResponse drops entries whose id is not in selectedItemFullDetails', async () => {
    bulkDeleteApi.mockResolvedValueOnce({
      failed: [{ id: 999, message: 'not present' }],
    })
    const w = shallowMountWithPlugins(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkDelete()
    await flushPromises()
    expect(w.emitted('bulk-update-error')[0][0]).toEqual([])
  })

  it('unselectAll calls toggleSelectAll', () => {
    const props = baseProps()
    const w = shallowMountWithPlugins(BulkActions, { props })
    w.vm.$.setupState.unselectAll()
    expect(props.toggleSelectAll).toHaveBeenCalled()
  })
})
