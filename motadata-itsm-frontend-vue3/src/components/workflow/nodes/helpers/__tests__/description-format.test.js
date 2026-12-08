import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

import {
  removeArrayIndexingForDisplay,
  formatReferenceForDescription,
  convertExpressionToDisplay,
} from '../description-format'

describe('workflow/nodes/helpers/description-format', () => {
  describe('removeArrayIndexingForDisplay', () => {
    it('strips [0] tokens from a reference path', () => {
      expect(removeArrayIndexingForDisplay('node-trigger-123.categoryId.[0].name')).toBe(
        'node-trigger-123.categoryId..name'
      )
    })

    it('strips [0] when attached directly to a key (no dot)', () => {
      expect(removeArrayIndexingForDisplay('categoryId[0]')).toBe('categoryId')
    })

    it('strips multiple [0] tokens in one path', () => {
      expect(removeArrayIndexingForDisplay('a[0].b[0].c[0]')).toBe('a.b.c')
    })

    it('returns the path unchanged when there is no [0] token', () => {
      expect(removeArrayIndexingForDisplay('node.field.subfield')).toBe('node.field.subfield')
    })

    it('returns input unchanged for null/undefined/empty string', () => {
      expect(removeArrayIndexingForDisplay(null)).toBeNull()
      expect(removeArrayIndexingForDisplay(undefined)).toBeUndefined()
      expect(removeArrayIndexingForDisplay('')).toBe('')
    })

    it('returns input unchanged for non-string types (defensive)', () => {
      expect(removeArrayIndexingForDisplay(42)).toBe(42)
      expect(removeArrayIndexingForDisplay({ x: 1 })).toEqual({ x: 1 })
    })

    it('only strips literal [0]; leaves other indexes alone', () => {
      // Function regex is /\[0\]/g — only [0] is removed; [1], [10] survive
      expect(removeArrayIndexingForDisplay('items[1].name')).toBe('items[1].name')
    })
  })

  describe('formatReferenceForDescription', () => {
    it('returns the label when referenceValue is null/empty/non-string', () => {
      expect(formatReferenceForDescription(null, { label: 'Reference' })).toBe('Reference')
      expect(formatReferenceForDescription('', { label: 'Reference' })).toBe('Reference')
      expect(formatReferenceForDescription(123, { label: 'Reference' })).toBe('Reference')
    })

    it('uses default label "Reference" when label is omitted', () => {
      expect(formatReferenceForDescription(null)).toBe('Reference')
    })

    it('returns a string for a valid reference value', () => {
      const result = formatReferenceForDescription(
        '$.ReferenceValueRest.{{node-trigger-1.categoryId}}',
        { allNodes: [{ nodeIdentifier: 'node-trigger-1', title: 'Trigger' }] }
      )
      expect(typeof result).toBe('string')
    })

    it('does not throw on a malformed reference (defensive try/catch path)', () => {
      expect(() =>
        formatReferenceForDescription('garbage', { allNodes: [], label: 'L' })
      ).not.toThrow()
    })
  })

  describe('convertExpressionToDisplay', () => {
    it('returns empty string for null/undefined/empty input', () => {
      expect(convertExpressionToDisplay(null)).toBe('')
      expect(convertExpressionToDisplay(undefined)).toBe('')
      expect(convertExpressionToDisplay('')).toBe('')
    })

    it('returns plain expressions unchanged when no reference token present', () => {
      expect(convertExpressionToDisplay('1 + 2')).toBe('1 + 2')
    })

    it('unescapes \\" before processing', () => {
      const result = convertExpressionToDisplay('foo \\"bar\\" baz')
      expect(result).toContain('"bar"')
    })

    it('replaces a #{{$.ReferenceValueRest.{{node.field}}}} token using allNodes lookup', () => {
      const result = convertExpressionToDisplay(
        '#{{$.ReferenceValueRest.{{node-trigger-1.categoryId}}}}',
        { allNodes: [{ nodeIdentifier: 'node-trigger-1', title: 'Trigger' }] }
      )
      expect(typeof result).toBe('string')
      // The token marker should be consumed
      expect(result).not.toContain('$.ReferenceValueRest')
    })

    it('does not throw on a token referencing an unknown node', () => {
      expect(() =>
        convertExpressionToDisplay(
          '#{{$.ReferenceValueRest.{{unknown-node.field}}}}',
          { allNodes: [] }
        )
      ).not.toThrow()
    })
  })
})
