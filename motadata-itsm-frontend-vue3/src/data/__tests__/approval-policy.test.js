import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => ({
  default: vi.fn(() => ({ valueOf: vi.fn(() => 1700000000) })),
}))

import { transformPatchApprovalPolicy, transformPatchApprovalPolicyForServer } from '@data/approval-policy'

describe('approval-policy.js', () => {
  describe('transformPatchApprovalPolicy', () => {
    it('maps fields and reads recurringStartHour from flotoSchedule', () => {
      expect(transformPatchApprovalPolicy({
        id: 1,
        approvalType: 'automatic',
        flotoSchedule: { recurringStartHour: 8 },
      })).toEqual({ id: 1, approvalType: 'automatic', recurringStartHour: 8 })
    })

    it('defaults recurringStartHour to 0 when flotoSchedule is missing', () => {
      expect(transformPatchApprovalPolicy({ id: 1, approvalType: 'manual' }).recurringStartHour).toBe(0)
    })
  })

  describe('transformPatchApprovalPolicyForServer', () => {
    it('includes flotoSchedule when approvalType matches and recurringStartHour exists', () => {
      const result = transformPatchApprovalPolicyForServer({
        approvalType: 'few_patches_will_approved_by_test',
        recurringStartHour: 8,
      })
      expect(result.approvalType).toBe('few_patches_will_approved_by_test')
      expect(result.flotoSchedule.type).toBe('FlotoDailyScheduleRest')
      expect(result.flotoSchedule.recurringStartHour).toBe(8)
    })

    it('excludes flotoSchedule when approvalType does not match', () => {
      const result = transformPatchApprovalPolicyForServer({ approvalType: 'automatic' })
      expect(result).not.toHaveProperty('flotoSchedule')
    })
  })
})
