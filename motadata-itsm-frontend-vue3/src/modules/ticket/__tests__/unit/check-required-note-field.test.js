import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock lodash intersection
vi.mock('lodash/intersection', () => ({
  default: vi.fn((...args) => {
    // Real intersection implementation for testing
    const [a, b] = args
    return a.filter((val) => b.includes(val))
  }),
}))

// Mock status store
const mockGetStatusesByModule = vi.fn(() => [])
vi.mock('@state/status/statusStore', () => ({
  useStatusStore: () => ({
    getStatusesByModule: mockGetStatusesByModule,
  }),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'servicecatalog',
    REQUEST: 'request',
  },
}))

import { handleCheckRequiredNoteQualified } from '../../helpers/check-required-note-field.js'

describe('check-required-note-field', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetStatusesByModule.mockReturnValue([])
  })

  describe('handleCheckRequiredNoteQualified', () => {
    it('returns true when no matching fields in change', () => {
      const result = handleCheckRequiredNoteQualified(
        { subject: 'test' },
        ['statusId', 'priorityId'],
        {},
        'request'
      )
      expect(result).toBe(true)
    })

    it('returns true when matching field has no qualified values', () => {
      const result = handleCheckRequiredNoteQualified(
        { statusId: 1 },
        ['statusId'],
        {},
        'request'
      )
      expect(result).toBe(true)
    })

    it('returns true when change value is in qualified values', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '2' },
        ['priorityId'],
        { priorityId: ['2', '3'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('returns false when change value is NOT in qualified values (non-status field)', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '5' },
        ['priorityId'],
        { priorityId: ['2', '3'] },
        'request'
      )
      expect(result).toBe(false)
    })

    it('handles statusId field with status store lookup', () => {
      mockGetStatusesByModule.mockReturnValue([
        { key: '1', archived: false },
        { key: '2', archived: false },
      ])
      const result = handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1', '2'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('uses provided statusData instead of store when available', () => {
      const statusData = [
        { key: '1', archived: false },
        { key: '2', archived: false },
      ]
      const result = handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1', '2'] },
        'request',
        statusData
      )
      expect(result).toBe(true)
      // Should not call store when statusData is provided
      expect(mockGetStatusesByModule).not.toHaveBeenCalled()
    })

    it('normalizes SERVICE_CATALOG to REQUEST for status lookup', () => {
      mockGetStatusesByModule.mockReturnValue([
        { key: '1', archived: false },
      ])
      handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1'] },
        'servicecatalog'
      )
      expect(mockGetStatusesByModule).toHaveBeenCalledWith('request')
    })

    it('converts noteRequiredFields to strings for comparison', () => {
      const result = handleCheckRequiredNoteQualified(
        { 123: 'value' },
        [123],
        { 123: ['value'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('converts change values to strings for comparison', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: 2 },
        ['priorityId'],
        { priorityId: ['2', '3'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('returns true when qualifiedRequiredNoteFields has empty array for field', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '5' },
        ['priorityId'],
        { priorityId: [] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('handles multiple equal fields — all must qualify', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '2', statusId: '1' },
        ['priorityId', 'statusId'],
        {
          priorityId: ['2', '3'],
          statusId: ['1'],
        },
        'request',
        [{ key: '1', archived: false }]
      )
      expect(result).toBe(true)
    })

    it('returns false when one of multiple fields does not qualify', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '99', statusId: '1' },
        ['priorityId', 'statusId'],
        {
          priorityId: ['2', '3'],
          statusId: ['1'],
        },
        'request',
        [{ key: '1', archived: false }]
      )
      expect(result).toBe(false)
    })

    it('filters out archived status fields', () => {
      mockGetStatusesByModule.mockReturnValue([
        { key: '1', archived: true },
        { key: '2', archived: false },
      ])
      // statusId '1' is archived, so isQualifiedFieldAvailable should check
      // only non-archived keys (['2']), but qualified wants ['1']
      // intersection of ['2'] and ['1'] = [] => length 0 => not available => returns true (fallback)
      const result = handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1'] },
        'request'
      )
      // When isFieldAvailable is false (archived field not in qualified), returns true
      expect(result).toBe(true)
    })

    it('returns false when statusId change value is not in qualified values and status is available', () => {
      mockGetStatusesByModule.mockReturnValue([
        { key: '1', archived: false },
        { key: '2', archived: false },
        { key: '3', archived: false },
      ])
      const result = handleCheckRequiredNoteQualified(
        { statusId: '3' },
        ['statusId'],
        { statusId: ['1', '2'] },
        'request'
      )
      expect(result).toBe(false)
    })

    it('handles null return from getStatusesByModule', () => {
      mockGetStatusesByModule.mockReturnValue(null)
      const result = handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1'] },
        'request'
      )
      // When statusData is empty/null, isQualifiedFieldAvailable returns false
      // which means isFieldAvailable is false, so returns true
      expect(result).toBe(true)
    })

    it('handles empty change object', () => {
      const result = handleCheckRequiredNoteQualified(
        {},
        ['statusId'],
        { statusId: ['1'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('handles empty noteRequiredFields', () => {
      const result = handleCheckRequiredNoteQualified(
        { statusId: '1' },
        [],
        { statusId: ['1'] },
        'request'
      )
      expect(result).toBe(true)
    })

    it('handles non-status field that has qualified values not matching', () => {
      const result = handleCheckRequiredNoteQualified(
        { priorityId: '10' },
        ['priorityId'],
        { priorityId: ['1', '2', '3'] },
        'request'
      )
      expect(result).toBe(false)
    })

    it('does not call store when no status field is in equalFields', () => {
      handleCheckRequiredNoteQualified(
        { priorityId: '2' },
        ['priorityId'],
        { priorityId: ['2'] },
        'request'
      )
      expect(mockGetStatusesByModule).not.toHaveBeenCalled()
    })

    it('calls store for status lookup when statusId is in change and no statusData provided', () => {
      mockGetStatusesByModule.mockReturnValue([{ key: '1', archived: false }])
      handleCheckRequiredNoteQualified(
        { statusId: '1' },
        ['statusId'],
        { statusId: ['1'] },
        'request'
      )
      expect(mockGetStatusesByModule).toHaveBeenCalledWith('request')
    })
  })
})
