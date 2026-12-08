import { describe, it, expect } from 'vitest'
import { getPurchaseStatusSystemName } from '../status'

describe('Purchase Status Helpers', () => {
  it('exports all 9 purchase statuses', () => {
    const statuses = Object.keys(getPurchaseStatusSystemName)
    expect(statuses).toHaveLength(9)
    expect(statuses).toEqual([
      'generated',
      'sent_for_approval',
      'approved',
      'rejected',
      'ordered',
      'partially_received',
      'received',
      'closed',
      'cancelled',
    ])
  })

  it('each status has correct system name', () => {
    expect(getPurchaseStatusSystemName.generated).toBe('Generated')
    expect(getPurchaseStatusSystemName.sent_for_approval).toBe('Sent For Approval')
    expect(getPurchaseStatusSystemName.approved).toBe('Approved')
    expect(getPurchaseStatusSystemName.rejected).toBe('Rejected')
    expect(getPurchaseStatusSystemName.ordered).toBe('Ordered')
    expect(getPurchaseStatusSystemName.partially_received).toBe('Partially Received')
    expect(getPurchaseStatusSystemName.received).toBe('Received')
    expect(getPurchaseStatusSystemName.closed).toBe('Closed')
    expect(getPurchaseStatusSystemName.cancelled).toBe('Cancelled')
  })
})
