import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k }),
}))

const rules = { value: {} }
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => rules.value,
}))

vi.mock('../../asset-api', () => ({
  updatePropertyGroupApi: vi.fn((moduleName, data) => Promise.resolve({ ...data, saved: true })),
}))

import { usePropertyGroupUpdate } from '../usePropertyGroupUpdate'
import { updatePropertyGroupApi } from '../../asset-api'

const setup = ({ resource = {}, moduleName = 'asset_hardware', onUpdated } = {}) => {
  const onRefresh = vi.fn()
  const api = usePropertyGroupUpdate({
    moduleName: () => moduleName,
    resource: () => resource,
    onRefresh,
    onUpdated,
  })
  return { ...api, onRefresh }
}

describe('usePropertyGroupUpdate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rules.value = {}
  })

  it('saves the group and asks for a plain asset refresh', async () => {
    const { updatePropertyGroup, onRefresh } = setup()
    const saved = await updatePropertyGroup({ id: 1, serialNumber: 'SN' })
    expect(updatePropertyGroupApi).toHaveBeenCalledWith(
      'asset_hardware',
      { id: 1, serialNumber: 'SN' },
      undefined
    )
    expect(saved).toEqual({ id: 1, serialNumber: 'SN', saved: true })
    expect(onRefresh).toHaveBeenCalledWith()
  })

  it('announces the approval and routes to Approvals when a checker must sign off', async () => {
    rules.value = { asset_hardwareAskForApproval: { value: true } }
    const { updatePropertyGroup, onRefresh } = setup({
      resource: { checkerApprovalStatus: 'pending' },
    })
    await updatePropertyGroup({ id: 1 })
    expect(updatePropertyGroupApi).toHaveBeenCalledWith(
      'asset_hardware',
      { id: 1 },
      'your_request_is_submitted_for_approval'
    )
    expect(onRefresh).toHaveBeenCalledWith(['approval'])
  })

  it.each([
    ['pre-approved', { checkerApprovalStatus: 'pre_approved' }],
    ['without a checker status', {}],
  ])('stays on the tab when approval is on but the asset is %s', async (_label, resource) => {
    rules.value = { asset_hardwareAskForApproval: { value: true } }
    const { updatePropertyGroup, onRefresh } = setup({ resource })
    await updatePropertyGroup({ id: 1 })
    expect(onRefresh).toHaveBeenCalledWith()
  })

  it('reads the approval rule of the module it is saving for', async () => {
    rules.value = { asset_hardwareAskForApproval: { value: true } }
    const { updatePropertyGroup } = setup({ moduleName: 'asset_software' })
    await updatePropertyGroup({ id: 1 })
    expect(updatePropertyGroupApi).toHaveBeenCalledWith('asset_software', { id: 1 }, undefined)
  })

  it('hands the saved record to onUpdated', async () => {
    const onUpdated = vi.fn()
    const { updatePropertyGroup } = setup({ onUpdated })
    await updatePropertyGroup({ id: 2 })
    expect(onUpdated).toHaveBeenCalledWith({ id: 2, saved: true })
  })

  it('refreshes nothing when the save fails', async () => {
    updatePropertyGroupApi.mockRejectedValueOnce(new Error('nope'))
    const { updatePropertyGroup, onRefresh } = setup()
    await expect(updatePropertyGroup({ id: 1 })).rejects.toThrow('nope')
    expect(onRefresh).not.toHaveBeenCalled()
  })
})
