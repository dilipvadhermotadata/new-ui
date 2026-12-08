import { describe, it, expect } from 'vitest'
import { getFieldByRequesterAccess } from '../../helpers/field-access'

describe('getFieldByRequesterAccess', () => {
  describe('when user is logged in (has id)', () => {
    const user = { id: 1, requesterGroupId: [10, 20] }

    it('returns fields with empty requesterGroups (accessible to all)', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(2)
    })

    it('returns fields with no requesterGroups property (accessible to all)', () => {
      const fields = [{ id: 1 }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
    })

    it('returns fields whose requesterGroups match user groups', () => {
      const fields = [
        { id: 1, requesterGroups: [10, 30] },
        { id: 2, requesterGroups: [30, 40] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })

    it('excludes fields with non-matching requesterGroups', () => {
      const fields = [{ id: 1, requesterGroups: [99, 100] }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(0)
    })

    it('returns fields with empty groups AND matching groups', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [20] },
        { id: 3, requesterGroups: [99] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(2)
      expect(result.map((f) => f.id)).toEqual([1, 2])
    })

    it('handles user with empty requesterGroupId', () => {
      const userNoGroups = { id: 1, requesterGroupId: [] }
      const fields = [
        { id: 1, requesterGroups: [10] },
        { id: 2, requesterGroups: [] },
      ]
      const result = getFieldByRequesterAccess(fields, userNoGroups)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(2)
    })

    it('handles user with no requesterGroupId property', () => {
      const userNoGroupProp = { id: 1 }
      const fields = [
        { id: 1, requesterGroups: [10] },
        { id: 2, requesterGroups: [] },
      ]
      const result = getFieldByRequesterAccess(fields, userNoGroupProp)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(2)
    })

    it('handles multiple matching groups', () => {
      const fields = [{ id: 1, requesterGroups: [10, 20] }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
    })
  })

  describe('when user is guest (no id)', () => {
    it('returns only fields with empty requesterGroups', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [10] },
      ]
      const result = getFieldByRequesterAccess(fields, {})
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })

    it('returns fields with no requesterGroups property', () => {
      const fields = [{ id: 1 }]
      const result = getFieldByRequesterAccess(fields, {})
      expect(result).toHaveLength(1)
    })

    it('returns empty array when all fields have groups', () => {
      const fields = [
        { id: 1, requesterGroups: [10] },
        { id: 2, requesterGroups: [20] },
      ]
      const result = getFieldByRequesterAccess(fields, {})
      expect(result).toHaveLength(0)
    })
  })

  describe('when user is null/undefined', () => {
    it('returns fields with empty requesterGroups for null user', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [10] },
      ]
      const result = getFieldByRequesterAccess(fields, null)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })

    it('returns fields with empty requesterGroups for undefined user', () => {
      const fields = [{ id: 1, requesterGroups: [] }]
      const result = getFieldByRequesterAccess(fields, undefined)
      expect(result).toHaveLength(1)
    })
  })

  describe('edge cases', () => {
    it('returns empty array for empty fields', () => {
      const result = getFieldByRequesterAccess([], { id: 1 })
      expect(result).toHaveLength(0)
    })
  })
})
