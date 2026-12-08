import { describe, it, expect } from 'vitest'
import {
  removeArrayIndexingForDisplay,
  formatReferenceForDescription,
  convertExpressionToDisplay,
} from '../helpers/description-format'

describe('description-format helpers', () => {
  describe('removeArrayIndexingForDisplay', () => {
    it('removes [0] from a path', () => {
      expect(removeArrayIndexingForDisplay('categoryId[0].name')).toBe('categoryId.name')
    })

    it('removes multiple [0] occurrences', () => {
      expect(removeArrayIndexingForDisplay('a[0].b[0].c')).toBe('a.b.c')
    })

    it('returns the same string when no [0]', () => {
      expect(removeArrayIndexingForDisplay('simple.path')).toBe('simple.path')
    })

    it('handles null/undefined gracefully', () => {
      expect(removeArrayIndexingForDisplay(null)).toBe(null)
      expect(removeArrayIndexingForDisplay(undefined)).toBe(undefined)
    })

    it('handles empty string', () => {
      expect(removeArrayIndexingForDisplay('')).toBe('')
    })

    it('handles non-string input', () => {
      expect(removeArrayIndexingForDisplay(123)).toBe(123)
    })
  })

  describe('formatReferenceForDescription', () => {
    const allNodes = [
      { nodeIdentifier: 'node-trigger-123', title: 'Trigger' },
      { nodeIdentifier: 'node-action-456', title: 'Create Record' },
    ]

    it('formats a reference value with node title', () => {
      const ref = '$.ReferenceValueRest.{{node-trigger-123.departmentId.name}}'
      const result = formatReferenceForDescription(ref, { allNodes, label: 'Reference' })
      expect(result).toContain('Trigger')
      expect(result).toContain('departmentId')
      expect(result).toContain('name')
    })

    it('uses fallback label for unknown nodes', () => {
      const ref = '$.ReferenceValueRest.{{unknown-node.field}}'
      const result = formatReferenceForDescription(ref, { allNodes, label: 'Ref' })
      expect(result).toContain('unknown-node')
    })

    it('returns label for null/empty input', () => {
      expect(formatReferenceForDescription(null, { label: 'Ref' })).toBe('Ref')
      expect(formatReferenceForDescription('', { label: 'Ref' })).toBe('Ref')
    })

    it('uses default label when none provided', () => {
      expect(formatReferenceForDescription(null)).toBe('Reference')
    })

    it('removes array indexing from display', () => {
      const ref = '$.ReferenceValueRest.{{node-trigger-123.categoryId[0].name}}'
      const result = formatReferenceForDescription(ref, { allNodes })
      expect(result).not.toContain('[0]')
    })
  })

  describe('convertExpressionToDisplay', () => {
    const allNodes = [
      { nodeIdentifier: 'node-trigger-123', title: 'Trigger' },
    ]

    it('resolves reference tokens to display format', () => {
      const expr = '#{{$.ReferenceValueRest.{{node-trigger-123.fieldA}}}}'
      const result = convertExpressionToDisplay(expr, { allNodes })
      expect(result).toContain('Trigger')
      expect(result).toContain('fieldA')
    })

    it('returns empty string for null/undefined', () => {
      expect(convertExpressionToDisplay(null)).toBe('')
      expect(convertExpressionToDisplay(undefined)).toBe('')
    })

    it('returns empty string for empty input', () => {
      expect(convertExpressionToDisplay('')).toBe('')
    })

    it('handles escaped quotes', () => {
      const expr = 'prefix\\"#{{$.ReferenceValueRest.{{node-trigger-123.f1}}}}\\"suffix'
      const result = convertExpressionToDisplay(expr, { allNodes })
      expect(result).toContain('Trigger')
    })

    it('uses nodeIdentifier as fallback when node not found', () => {
      const expr = '#{{$.ReferenceValueRest.{{unknown-node.field}}}}'
      const result = convertExpressionToDisplay(expr, { allNodes })
      expect(result).toContain('unknown-node')
    })
  })
})
