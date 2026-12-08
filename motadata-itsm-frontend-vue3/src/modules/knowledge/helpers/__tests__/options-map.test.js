import { describe, it, expect } from 'vitest'
import { kbStatusColor, kbApprovalStatusColor } from '../options-map'

const status = kbStatusColor()
const approval = kbApprovalStatusColor()

describe('knowledge options-map', () => {
  // The point of this map is that the meta strip and the sidebar can never
  // render the same status in two different colours.
  it('returns only themed tokens, never a raw colour', () => {
    Object.values({ ...status, ...approval }).forEach((c) => {
      expect(c).toMatch(/^var\(--/)
      expect(c).not.toMatch(/#[0-9a-f]{3,8}/i)
    })
  })

  it('covers every kb status the detail page can render', () => {
    expect(Object.keys(status).sort()).toEqual(['draft', 'expired', 'published'])
    expect(status.published).not.toBe(status.draft)
    expect(status.expired).not.toBe(status.published)
  })

  // Mirrors approval-status-icon.vue so the meta row agrees with its icon.
  it('covers every approval status and pairs the two approved states', () => {
    expect(Object.keys(approval).sort()).toEqual([
      'approved',
      'ignored',
      'pending',
      'pre_approved',
      'referred_back',
      'rejected',
    ])
    expect(approval.pre_approved).toBe(approval.approved)
    expect(approval.referred_back).toBe(approval.pending)
    expect(approval.rejected).not.toBe(approval.approved)
  })

  // The lookup is by index, so an unmapped value must read as undefined rather
  // than throw — the sidebar renders whatever the backend sends.
  it('yields undefined for a status added after this map was written', () => {
    expect(status.some_new_status).toBeUndefined()
    expect(approval[undefined]).toBeUndefined()
  })
})
