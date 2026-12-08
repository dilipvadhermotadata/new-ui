import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockDeleteComputerApi = vi.fn(() => Promise.resolve({}))
vi.mock('@/modules/patch-management/patch-management-api', () => ({
  deleteComputerApi: (...args) => mockDeleteComputerApi(...args),
}))

const mockUpdateAdminCredentialApi = vi.fn(() => Promise.resolve({}))
vi.mock('@/modules/computer/computer-api', () => ({
  updateAdminCredentialApi: (...args) => mockUpdateAdminCredentialApi(...args),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    template: '<div><slot name="delete" :hide="() => {}" /></div>',
  },
}))

vi.mock('@/modules/computer/components/action-menu-items/configure-credential.vue', () => ({
  default: {
    name: 'ConfigureCredential',
    props: ['updateApi', 'nonMacCount'],
    template: '<div />',
  },
}))

vi.mock('../delete.vue', () => ({
  default: {
    name: 'Delete',
    props: ['bulkDeleteItems', 'showNote'],
    template: '<div />',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BulkActions from '../bulk-actions.vue'

describe('endpoint-scope/bulk-actions.vue', () => {
  const baseProps = {
    selectedItemIds: [1, 2],
    selectedItemFullDetails: [{ id: 1, platform: 'windows' }],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('regression: bulkDelete emits bulk-delete-success after deleteComputerApi resolves', async () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: baseProps })

    await wrapper.vm.$.setupState.bulkDelete()

    expect(mockDeleteComputerApi).toHaveBeenCalledWith([1, 2])
    expect(wrapper.emitted('bulk-delete-success')).toBeTruthy()
    expect(wrapper.emitted('bulk-delete-success')).toHaveLength(1)
  })

  it('bulkDelete calls refreshList in addition to emitting bulk-delete-success', async () => {
    const refreshList = vi.fn()
    const wrapper = shallowMountWithPlugins(BulkActions, {
      props: { ...baseProps, refreshList },
    })

    await wrapper.vm.$.setupState.bulkDelete()

    expect(refreshList).toHaveBeenCalled()
    expect(wrapper.emitted('bulk-delete-success')).toBeTruthy()
  })

  it('does not emit bulk-delete-success when deleteComputerApi rejects', async () => {
    mockDeleteComputerApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMountWithPlugins(BulkActions, { props: baseProps })

    await wrapper.vm.$.setupState.bulkDelete().catch(() => {})

    expect(wrapper.emitted('bulk-delete-success')).toBeFalsy()
  })

  it('actions includes credential only when selection has a mac endpoint', () => {
    const wrapper = shallowMountWithPlugins(BulkActions, {
      props: {
        ...baseProps,
        selectedItemFullDetails: [{ id: 1, platform: 'mac' }],
      },
    })
    expect(wrapper.vm.$.setupState.actions).toEqual(['credential', 'delete'])
  })

  it('actions is delete-only when no mac endpoint is selected', () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: baseProps })
    expect(wrapper.vm.$.setupState.actions).toEqual(['delete'])
  })
})
