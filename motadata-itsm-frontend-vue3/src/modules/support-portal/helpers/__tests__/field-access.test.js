import { describe, it, expect } from 'vitest'
import { getFieldByRequesterAccess } from '../field-access'

describe('getFieldByRequesterAccess', () => {
  describe('when user has id and requesterGroupId', () => {
    const user = { id: 1, requesterGroupId: [10, 20] }

    it('returns all fields with empty requesterGroups (accessible to all)', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(2)
    })

    it('returns fields with no requesterGroups property', () => {
      const fields = [{ id: 1 }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
    })

    it('returns fields whose requesterGroups contain a user group', () => {
      const fields = [
        { id: 1, requesterGroups: [10, 30] },
        { id: 2, requesterGroups: [30, 40] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
    })

    it('excludes fields whose requesterGroups do not match any user group', () => {
      const fields = [{ id: 1, requesterGroups: [99, 100] }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(0)
    })

    it('returns fields with empty groups AND fields with matching groups', () => {
      const fields = [
        { id: 1, requesterGroups: [] },
        { id: 2, requesterGroups: [20] },
        { id: 3, requesterGroups: [99] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(2)
      expect(result.map((f) => f.id)).toEqual([1, 2])
    })

    it('handles user with empty requesterGroupId array', () => {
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

    it('handles field matching multiple user groups', () => {
      const fields = [{ id: 1, requesterGroups: [10, 20] }]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result).toHaveLength(1)
    })
  })

  describe('when user is a guest (no id)', () => {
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

    it('returns empty array when all fields have requesterGroups', () => {
      const fields = [
        { id: 1, requesterGroups: [10] },
        { id: 2, requesterGroups: [20] },
      ]
      const result = getFieldByRequesterAccess(fields, {})
      expect(result).toHaveLength(0)
    })
  })

  describe('when user is null or undefined', () => {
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

    it('excludes fields with groups for null user', () => {
      const fields = [{ id: 1, requesterGroups: [5] }]
      const result = getFieldByRequesterAccess(fields, null)
      expect(result).toHaveLength(0)
    })
  })

  describe('edge cases', () => {
    it('returns empty array for empty fields list', () => {
      const result = getFieldByRequesterAccess([], { id: 1, requesterGroupId: [1] })
      expect(result).toHaveLength(0)
    })

    it('preserves field order in results', () => {
      const user = { id: 1, requesterGroupId: [5] }
      const fields = [
        { id: 10, requesterGroups: [] },
        { id: 20, requesterGroups: [5] },
        { id: 30, requesterGroups: [] },
      ]
      const result = getFieldByRequesterAccess(fields, user)
      expect(result.map((f) => f.id)).toEqual([10, 20, 30])
    })
  })
})
