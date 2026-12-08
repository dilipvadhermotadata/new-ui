/**
 * Test type: Unit
 * Covers: modules/asset-management/composables/useAssetMovementStatus.js
 */
import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join('|')})` : k),
    tc: (k) => `tc:${k}`,
  }),
}))

const STATUSES = {
  1: { id: 1, name: 'In Draft', stage: 'request_transfer', color: '#111' },
  2: { id: 2, name: 'Requested', stage: 'request_transfer' },
  3: { id: 3, name: 'Rejected' },
  4: { id: 4, name: 'Open', color: '#444' },
}
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatusFromId: (_m, id) => STATUSES[id],
    getStatusesByModule: () => [
      { key: 1, stage: 'request_transfer' },
      { key: 2, stage: 'request_transfer' },
      { key: 4 },
    ],
  }),
}))

import {
  useAssetMovementStatus,
  TRANSFER_APPROVAL_STAGES,
} from '@/modules/asset-management/composables/useAssetMovementStatus'

const use = (resource) => useAssetMovementStatus(ref(resource), 'asset_movement')

describe('useAssetMovementStatus', () => {
  it('labels a staged status with its stage, through the merged key', () => {
    const s = use({ movementType: 'asset_transfer', statusId: 1 })
    expect(s.statusLabel.value).toBe('status_stage_name(tc:request_transfer|In Draft)')
    expect(s.stageKey.value).toBe('request_transfer')
    expect(s.stageLabel.value).toBe('tc:request_transfer')
  })

  it('labels a flat repair status by name and has no stage', () => {
    const s = use({ movementType: 'send_to_repair', statusId: 4 })
    expect(s.statusLabel.value).toBe('Open')
    expect(s.stageKey.value).toBeUndefined()
    expect(s.isStageClosing(4)).toBe(false)
  })

  it('keeps the previous stage while the status sits outside any stage', () => {
    const s = use({ movementType: 'asset_transfer', statusId: 3, prevStatusId: 2 })
    expect(s.stageKey.value).toBe('request_transfer')
  })

  it("treats only the stage's last status as stage-closing", () => {
    const s = use({ movementType: 'asset_transfer', statusId: 1 })
    expect(s.isStageClosing(1)).toBe(false)
    expect(s.isStageClosing(2)).toBe(true)
  })

  it('flags the approval-driven stages', () => {
    expect(TRANSFER_APPROVAL_STAGES).toEqual(['transfer_approval', 'return_approval'])
    expect(use({ movementType: 'asset_transfer', statusId: 1 }).isInApprovalStage.value).toBe(false)
  })

  it("never stage-prefixes a repair movement's status", () => {
    expect(use({ movementType: 'send_to_repair', statusId: 1 }).statusLabel.value).toBe('In Draft')
  })

  it('reads a transfer status with no stage as Request Transfer', () => {
    const s = use({ movementType: 'asset_transfer', statusId: 3 })
    expect(s.stageKey.value).toBe('request_transfer')
    expect(s.stageStatusId.value).toBe(3)
  })

  it('selects the previous stage status while rejected', () => {
    expect(
      use({ movementType: 'asset_transfer', statusId: 3, prevStatusId: 2 }).stageStatusId.value
    ).toBe(2)
  })
})
