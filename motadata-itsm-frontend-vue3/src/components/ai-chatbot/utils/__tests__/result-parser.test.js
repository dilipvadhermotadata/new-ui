import { describe, it, expect } from 'vitest'
import {
  parseToolResult,
  extractNumericId,
  extractIdFromUrl,
  getRecordId,
  safeStringify,
  safeParse,
} from '../result-parser'

describe('result-parser utils', () => {
  describe('parseToolResult', () => {
    it('returns fallback for null', () => {
      expect(parseToolResult(null, { a: 1 })).toEqual({ a: 1 })
    })

    it('returns fallback for undefined', () => {
      expect(parseToolResult(undefined, { b: 2 })).toEqual({ b: 2 })
    })

    it('returns empty object as default fallback', () => {
      expect(parseToolResult(null)).toEqual({})
    })

    it('returns fallback for empty string', () => {
      expect(parseToolResult('', { x: 1 })).toEqual({ x: 1 })
    })

    it('parses a JSON string', () => {
      const result = parseToolResult('{"id":1}')
      expect(result).toEqual({ id: 1 })
    })

    it('parses a JSON array string', () => {
      const result = parseToolResult('[1,2,3]')
      expect(result).toEqual([1, 2, 3])
    })

    it('wraps non-JSON string as subject', () => {
      const result = parseToolResult('hello world')
      expect(result).toEqual({ subject: 'hello world' })
    })

    it('wraps malformed JSON string as subject', () => {
      const result = parseToolResult('{not valid json}')
      expect(result).toEqual({ subject: '{not valid json}' })
    })

    it('returns object as-is', () => {
      const obj = { foo: 'bar' }
      expect(parseToolResult(obj)).toBe(obj)
    })

    it('returns array as-is', () => {
      const arr = [1, 2, 3]
      expect(parseToolResult(arr)).toBe(arr)
    })

    it('returns number as-is', () => {
      expect(parseToolResult(42)).toBe(42)
    })

    it('returns boolean as-is', () => {
      expect(parseToolResult(true)).toBe(true)
    })
  })

  describe('extractNumericId', () => {
    it('extracts numeric part from INC-17', () => {
      expect(extractNumericId('INC-17')).toBe('17')
    })

    it('extracts numeric part from TA-14', () => {
      expect(extractNumericId('TA-14')).toBe('14')
    })

    it('returns null for null', () => {
      expect(extractNumericId(null)).toBeNull()
    })

    it('returns null for undefined', () => {
      expect(extractNumericId(undefined)).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(extractNumericId('')).toBeNull()
    })

    it('returns null for string without dash', () => {
      expect(extractNumericId('NODASH')).toBeNull()
    })

    it('extracts part after first dash for multi-dash IDs', () => {
      // 'A-B-C'.split('-') gives ['A', 'B', 'C'], [1] is 'B'
      expect(extractNumericId('PRE-123-SUF')).toBe('123')
    })

    it('returns empty string when dash is at end', () => {
      // 'TEST-'.split('-') gives ['TEST', ''], [1] is ''
      expect(extractNumericId('TEST-')).toBe('')
    })
  })

  describe('extractIdFromUrl', () => {
    it('extracts ID from URL', () => {
      expect(extractIdFromUrl('/my-tasks/14')).toBe('14')
    })

    it('extracts ID from deeper URL', () => {
      expect(extractIdFromUrl('/t/request/17')).toBe('17')
    })

    it('returns null for null', () => {
      expect(extractIdFromUrl(null)).toBeNull()
    })

    it('returns null for undefined', () => {
      expect(extractIdFromUrl(undefined)).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(extractIdFromUrl('')).toBeNull()
    })

    it('returns null for URL ending with non-numeric', () => {
      expect(extractIdFromUrl('/my-tasks/view')).toBeNull()
    })

    it('returns null for URL ending with slash', () => {
      // '/tasks/'.split('/') gives ['', 'tasks', ''], last part is ''
      expect(extractIdFromUrl('/tasks/')).toBeNull()
    })

    it('extracts ID from root-level URL', () => {
      expect(extractIdFromUrl('/42')).toBe('42')
    })

    it('extracts ID with large numbers', () => {
      expect(extractIdFromUrl('/records/999999')).toBe('999999')
    })
  })

  describe('getRecordId', () => {
    it('prefers URL over displayId', () => {
      expect(getRecordId('/tasks/14', 'TA-17')).toBe('14')
    })

    it('falls back to displayId when URL has no numeric', () => {
      expect(getRecordId('/tasks/view', 'TA-17')).toBe('17')
    })

    it('returns null when both are null', () => {
      expect(getRecordId(null, null)).toBeNull()
    })

    it('returns null when both are undefined', () => {
      expect(getRecordId(undefined, undefined)).toBeNull()
    })

    it('uses URL when displayId is null', () => {
      expect(getRecordId('/tasks/14', null)).toBe('14')
    })

    it('uses displayId when URL is null', () => {
      expect(getRecordId(null, 'INC-5')).toBe('5')
    })

    it('returns null when URL is non-numeric and displayId has no dash', () => {
      expect(getRecordId('/tasks/view', 'NODASH')).toBeNull()
    })
  })

  describe('safeStringify', () => {
    it('stringifies an object', () => {
      expect(safeStringify({ a: 1 })).toBe(JSON.stringify({ a: 1 }, null, 2))
    })

    it('handles circular references gracefully', () => {
      const obj = {}
      obj.self = obj
      const result = safeStringify(obj)
      expect(typeof result).toBe('string')
    })

    it('stringifies with custom spacing', () => {
      expect(safeStringify({ a: 1 }, 4)).toBe(JSON.stringify({ a: 1 }, null, 4))
    })

    it('stringifies an array', () => {
      expect(safeStringify([1, 2, 3])).toBe(JSON.stringify([1, 2, 3], null, 2))
    })

    it('stringifies a string', () => {
      expect(safeStringify('hello')).toBe('"hello"')
    })

    it('stringifies null', () => {
      expect(safeStringify(null)).toBe('null')
    })

    it('stringifies a number', () => {
      expect(safeStringify(42)).toBe('42')
    })

    it('stringifies boolean', () => {
      expect(safeStringify(true)).toBe('true')
    })

    it('uses default spacing of 2', () => {
      const result = safeStringify({ key: 'value' })
      expect(result).toContain('  "key"')
    })
  })

  describe('safeParse', () => {
    it('parses valid JSON', () => {
      expect(safeParse('{"a":1}')).toEqual({ a: 1 })
    })

    it('parses valid JSON array', () => {
      expect(safeParse('[1,2,3]')).toEqual([1, 2, 3])
    })

    it('parses JSON string', () => {
      expect(safeParse('"hello"')).toBe('hello')
    })

    it('parses JSON number', () => {
      expect(safeParse('42')).toBe(42)
    })

    it('parses JSON boolean', () => {
      expect(safeParse('true')).toBe(true)
    })

    it('parses JSON null', () => {
      expect(safeParse('null')).toBeNull()
    })

    it('returns fallback for invalid JSON', () => {
      expect(safeParse('not json', 'fallback')).toBe('fallback')
    })

    it('returns null as default fallback', () => {
      expect(safeParse('bad')).toBeNull()
    })

    it('returns fallback for undefined input', () => {
      expect(safeParse(undefined, 'default')).toBe('default')
    })

    it('returns fallback for object input', () => {
      // JSON.parse on an object will fail
      expect(safeParse({}, 'fallback')).toBe('fallback')
    })
  })
})
