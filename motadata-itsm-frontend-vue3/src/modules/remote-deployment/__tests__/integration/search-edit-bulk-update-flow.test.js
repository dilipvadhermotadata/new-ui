import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@data/workflow', () => ({ transformSupportData: vi.fn((d) => d) }))
vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForList: vi.fn((d) => ({ ...d, _list: true })),
  transformRemoteDeploymentForDetail: vi.fn((d) => ({ ...d, _detail: true })),
  transformRemoteDeploymentForServer: vi.fn((d) => ({ ...d, _server: true })),
}))
vi.mock('@ui', () => ({ successToast: vi.fn(), errorToast: vi.fn() }))

import api from '@api'
import {
  searchRemoteDeploymentApi,
  getApi,
  updateApi,
  bulkUpdateApi,
} from '../../remote-deployment-api.js'

describe('integration: search → edit → bulk-update flow', () => {
  beforeEach(() => vi.clearAllMocks())

  it('runs the full search → fetch detail → update → bulk-update path with one configType throughout', async () => {
    // 1. SEARCH: server returns 3 records
    api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'A', remoteDeployStage: 'draft' },
        { id: 2, name: 'B', remoteDeployStage: 'draft' },
        { id: 3, name: 'C', remoteDeployStage: 'ready_to_deploy' },
      ],
      totalCount: 3,
    })
    const list = await searchRemoteDeploymentApi('patch_remote_deployment')
    expect(list.items).toHaveLength(3)
    expect(list.items.every((i) => i._list)).toBe(true)
    // configType param threaded correctly
    const searchCall = api.post.mock.calls[0][2]
    expect(searchCall.params.configType).toBe('patch')

    // 2. FETCH DETAIL of the first record
    api.get.mockResolvedValueOnce({ id: 1, name: 'A', remoteDeployStage: 'draft' })
    const detail = await getApi(1, 'patch_remote_deployment')
    expect(detail._detail).toBe(true)
    const getCall = api.get.mock.calls[0]
    expect(getCall[0]).toBe('/remotedeployment/1')
    expect(getCall[1].params.configType).toBe('patch')

    // 3. UPDATE the first record's stage to ready_to_deploy
    api.patch.mockResolvedValueOnce({ id: 1, remoteDeployStage: 'ready_to_deploy' })
    const updated = await updateApi(
      { id: 1, remoteDeployStage: 'ready_to_deploy' },
      'patch_remote_deployment'
    )
    expect(updated._detail).toBe(true)
    const patchCall = api.patch.mock.calls[0]
    expect(patchCall[0]).toBe('/remotedeployment/1')
    // body excludes id
    expect(patchCall[1]).not.toHaveProperty('id')
    expect(patchCall[2].params.configType).toBe('patch')

    // 4. BULK UPDATE the remaining records
    api.patch.mockResolvedValueOnce({ successIds: [2, 3], failerIds: {} })
    const bulkResult = await bulkUpdateApi(
      'patch_remote_deployment',
      [2, 3],
      { remoteDeployStage: 'ready_to_deploy' }
    )
    expect(bulkResult.failed).toEqual([])
    const bulkCall = api.patch.mock.calls[1]
    expect(bulkCall[0]).toBe('remotedeployment/bulk/update')
    expect(bulkCall[1]).toEqual({
      objectIds: [2, 3],
      updateMap: { remoteDeployStage: 'ready_to_deploy' },
    })
  })

  it('switches configType correctly when used across modules in a single session', async () => {
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    await searchRemoteDeploymentApi('patch_remote_deployment')
    await searchRemoteDeploymentApi('packages_remote_deployment')
    await searchRemoteDeploymentApi('registry_remote_deployment')
    await searchRemoteDeploymentApi('asset_configuration')
    await searchRemoteDeploymentApi('agent_actions')
    const cfgTypes = api.post.mock.calls.map((c) => c[2].params.configType)
    expect(cfgTypes).toEqual(['patch', 'packages', 'registry', 'asset_configuration', 'remote_agent_actions'])
  })

  it('failure during bulk-update does not poison subsequent successful single update', async () => {
    api.patch.mockResolvedValueOnce({
      successIds: [],
      failerIds: { 1: { userMessage: 'denied' } },
    })
    const bulk = await bulkUpdateApi('patch_remote_deployment', [1], { foo: 'bar' })
    expect(bulk.failed).toEqual([{ id: 1, message: 'denied' }])

    api.patch.mockResolvedValueOnce({ id: 1, foo: 'baz' })
    const single = await updateApi({ id: 1, foo: 'baz' }, 'patch_remote_deployment')
    expect(single._detail).toBe(true)
  })
})
