import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: { name: 'BulkActionMenu', template: '<div />' },
}))

const restoreDiscoveryAgentsApi = vi.fn(() => Promise.resolve({ failed: [] }))
const deleteDiscoveryAgentsApi = vi.fn(() => Promise.resolve({ failed: [{ id: 1 }] }))
const deleteDiscoveryPollerConfigApi = vi.fn(() => Promise.resolve({ failed: [] }))
const deleteCredentialProfileApi = vi.fn(() => Promise.resolve({ failed: [] }))
const restoreCredentialProfileApi = vi.fn(() => Promise.resolve({ failed: [] }))
const upgradePollerApi = vi.fn(() => Promise.resolve({ failed: [] }))

vi.mock('../../../api/discovery-agents-api', () => ({
  restoreDiscoveryAgentsApi: (...a) => restoreDiscoveryAgentsApi(...a),
  deleteDiscoveryAgentsApi: (...a) => deleteDiscoveryAgentsApi(...a),
  deleteDiscoveryPollerConfigApi: (...a) => deleteDiscoveryPollerConfigApi(...a),
  deleteCredentialProfileApi: (...a) => deleteCredentialProfileApi(...a),
  restoreCredentialProfileApi: (...a) => restoreCredentialProfileApi(...a),
  upgradePollerApi: (...a) => upgradePollerApi(...a),
}))

const deleteRdpAgentsApi = vi.fn(() => Promise.resolve({ failed: [] }))
const restoreRdpAgentsApi = vi.fn(() => Promise.resolve({ failed: [] }))
vi.mock('../../../api/rdp-configuration-api', () => ({
  deleteRdpAgentsApi: (...a) => deleteRdpAgentsApi(...a),
  restoreRdpAgentsApi: (...a) => restoreRdpAgentsApi(...a),
}))

const restoreIntegrationConnectorApi = vi.fn(() => Promise.resolve({ failed: [] }))
const deleteIntegrationConnectorApi = vi.fn(() => Promise.resolve({ failed: [] }))
vi.mock('@/modules/integration/integration-connector-api', () => ({
  restoreIntegrationConnectorApi: (...a) => restoreIntegrationConnectorApi(...a),
  deleteIntegrationConnectorApi: (...a) => deleteIntegrationConnectorApi(...a),
}))

vi.mock('../action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />' },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))
vi.mock('../action-menu-items/upgrade.vue', () => ({
  default: { name: 'Upgrade', template: '<div />' },
}))
vi.mock('../action-menu-items/restore.vue', () => ({
  default: { name: 'Restore', template: '<div />' },
}))

import BulkActions from '../bulk-actions.vue'

const baseProps = (override = {}) => ({
  filter: undefined,
  selectedItemIds: [1, 2],
  selectedItemFullDetails: [
    { id: 1, displayName: 'a', name: 'a' },
    { id: 2, displayName: 'b', name: 'b' },
  ],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
  type: undefined,
  ...override,
})

describe('BulkActions', () => {
  it('mounts', () => {
    const w = shallowMount(BulkActions, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('actions defaults to archive', () => {
    const w = shallowMount(BulkActions, { props: baseProps() })
    expect(w.vm.$.setupState.actions).toEqual(['archive'])
  })

  it('actions for archived filter', () => {
    const w = shallowMount(BulkActions, { props: baseProps({ filter: 'archived' }) })
    expect(w.vm.$.setupState.actions).toEqual(['delete', 'restore'])
  })

  it('actions for mobile_agents', () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'mobile_agents' }) })
    expect(w.vm.$.setupState.actions).toEqual(['delete'])
  })

  it('actions for poller', () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'poller' }) })
    expect(w.vm.$.setupState.actions).toEqual(['delete', 'upgrade'])
  })

  it('bulkArchive for rdp_agent', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'rdp_agent' }) })
    await w.vm.$.setupState.bulkArchive()
    expect(deleteRdpAgentsApi).toHaveBeenCalledWith([1, 2], false)
  })

  it('bulkArchive for credential_profile', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'credential_profile' }) })
    await w.vm.$.setupState.bulkArchive()
    expect(deleteCredentialProfileApi).toHaveBeenCalledWith([1, 2], false)
  })

  it('bulkArchive for integration_connector', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'integration_connector' }) })
    await w.vm.$.setupState.bulkArchive()
    expect(deleteIntegrationConnectorApi).toHaveBeenCalledWith([1, 2], false)
  })

  it('bulkArchive default calls deleteDiscoveryAgentsApi', async () => {
    deleteDiscoveryAgentsApi.mockClear()
    const w = shallowMount(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkArchive()
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([1, 2], false, undefined)
  })

  it('bulkArchive forwards archiveEndPointScope=true to deleteDiscoveryAgentsApi', async () => {
    deleteDiscoveryAgentsApi.mockClear()
    const w = shallowMount(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkArchive(true)
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([1, 2], false, true)
  })

  it('bulkArchive forwards archiveEndPointScope=false to deleteDiscoveryAgentsApi', async () => {
    deleteDiscoveryAgentsApi.mockClear()
    const w = shallowMount(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkArchive(false)
    expect(deleteDiscoveryAgentsApi).toHaveBeenCalledWith([1, 2], false, false)
  })

  it('bulkArchive failed emits bulk-update-error', async () => {
    deleteDiscoveryAgentsApi.mockResolvedValueOnce({ failed: [{ id: 1 }] })
    const w = shallowMount(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.bulkArchive()
    await flushPromises()
    expect(w.emitted('bulk-update-error')).toBeTruthy()
  })

  it('bulkDelete uses bulkDeleteFn when provided', async () => {
    const bulkDeleteFn = vi.fn(() => Promise.resolve())
    const refreshList = vi.fn()
    const w = shallowMount(BulkActions, { props: baseProps({ bulkDeleteFn, refreshList }) })
    await w.vm.$.setupState.bulkDelete()
    expect(bulkDeleteFn).toHaveBeenCalled()
    expect(refreshList).toHaveBeenCalled()
  })

  it('bulkDelete for poller calls deleteDiscoveryPollerConfigApi', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'poller' }) })
    await w.vm.$.setupState.bulkDelete()
    expect(deleteDiscoveryPollerConfigApi).toHaveBeenCalled()
  })

  it('bulkDelete for rdp_agent', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'rdp_agent' }) })
    await w.vm.$.setupState.bulkDelete()
    expect(deleteRdpAgentsApi).toHaveBeenCalledWith([1, 2], true)
  })

  it('bulkDelete for credential_profile', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'credential_profile' }) })
    await w.vm.$.setupState.bulkDelete()
    expect(deleteCredentialProfileApi).toHaveBeenCalledWith([1, 2], true)
  })

  it('bulkDelete for integration_connector', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'integration_connector' }) })
    await w.vm.$.setupState.bulkDelete()
    expect(deleteIntegrationConnectorApi).toHaveBeenCalledWith([1, 2], true)
  })

  it('upgradeItems calls upgradePollerApi', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'poller' }) })
    await w.vm.$.setupState.upgradeItems()
    expect(upgradePollerApi).toHaveBeenCalled()
  })

  it('restoreItems default calls restoreDiscoveryAgentsApi', async () => {
    const w = shallowMount(BulkActions, { props: baseProps() })
    await w.vm.$.setupState.restoreItems()
    expect(restoreDiscoveryAgentsApi).toHaveBeenCalled()
  })

  it('restoreItems for rdp_agent', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'rdp_agent' }) })
    await w.vm.$.setupState.restoreItems()
    expect(restoreRdpAgentsApi).toHaveBeenCalled()
  })

  it('restoreItems for credential_profile', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'credential_profile' }) })
    await w.vm.$.setupState.restoreItems()
    expect(restoreCredentialProfileApi).toHaveBeenCalled()
  })

  it('restoreItems for integration_connector', async () => {
    const w = shallowMount(BulkActions, { props: baseProps({ type: 'integration_connector' }) })
    await w.vm.$.setupState.restoreItems()
    expect(restoreIntegrationConnectorApi).toHaveBeenCalled()
  })

  it('handleFailedResponse maps and emits', () => {
    const w = shallowMount(BulkActions, { props: baseProps() })
    w.vm.$.setupState.handleFailedResponse([{ id: 1, reason: 'r' }])
    expect(w.emitted('bulk-update-error')).toBeTruthy()
  })

  it('unselectAll calls toggleSelectAll', () => {
    const fn = vi.fn()
    const w = shallowMount(BulkActions, { props: baseProps({ toggleSelectAll: fn }) })
    w.vm.$.setupState.unselectAll()
    expect(fn).toHaveBeenCalled()
  })
})
