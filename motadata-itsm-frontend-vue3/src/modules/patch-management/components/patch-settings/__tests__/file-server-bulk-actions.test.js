/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-bulk-actions.vue
 * @description Tests bulk delete and upgrade actions, success/failure handling, and callback invocations for the FileServerBulkActions component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div><slot name="delete" :hide="() => {}" /><slot name="upgrade" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))
vi.mock('../action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />', props: ['handleDeleteItems'] },
}))
vi.mock('../action-menu-items/upgrade.vue', () => ({
  default: { name: 'Upgrade', template: '<div />', props: ['handleUpgradeItems'] },
}))

vi.mock('../../../patch-management-api', () => ({
  deleteFileServerApi: vi.fn().mockResolvedValue({ successIds: [1], failerIds: {}, failed: [] }),
  upgradeFileServerApi: vi.fn().mockResolvedValue({ successIds: [1], failerIds: {}, failed: [] }),
}))

import FileServerBulkActions from '../file-server-bulk-actions.vue'
import { deleteFileServerApi, upgradeFileServerApi } from '../../../patch-management-api'

describe('FileServerBulkActions Component', () => {
  const defaultProps = {
    selectedItemIds: [1, 2],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn().mockResolvedValue(undefined),
    selectedItemFullDetails: [{ id: 1, name: 'FS1', displayName: 'FS1' }],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(FileServerBulkActions, { props: defaultProps }).exists()).toBe(true)
  })

  it('includes delete and upgrade actions', () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    expect(wrapper.vm.actions).toEqual(['delete', 'upgrade'])
  })

  it('bulkDelete calls deleteFileServerApi', async () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    await wrapper.vm.bulkDelete()
    expect(deleteFileServerApi).toHaveBeenCalledWith([1, 2], true)
  })

  it('upgradeItems calls upgradeFileServerApi', async () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    await wrapper.vm.upgradeItems()
    expect(upgradeFileServerApi).toHaveBeenCalledWith([1, 2])
  })

  it('unselectAll calls toggleSelectAll', () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    wrapper.vm.unselectAll()
    expect(defaultProps.toggleSelectAll).toHaveBeenCalled()
  })

  it('failedResponse emits bulk-update-error when failed items exist', () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    wrapper.vm.failedResponse({ failed: [{ id: 1, message: 'err' }] })
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      expect.objectContaining({ id: 1, name: 'FS1', subject: 'FS1' }),
    ])
  })

  it('failedResponse calls refreshList', async () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    await wrapper.vm.failedResponse({ failed: [] })
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('handleFailedResponse filters out unknown ids', () => {
    const wrapper = shallowMount(FileServerBulkActions, { props: defaultProps })
    wrapper.vm.handleFailedResponse([{ id: 999, message: 'err' }])
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
  })
})
