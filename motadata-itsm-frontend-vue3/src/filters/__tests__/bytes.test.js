import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import bytes, { bytesToSize, bytesPerSecToSize } from '@src/filters/bytes'

describe('bytes filter', () => {
  describe('bytes (default export)', () => {
    // ──────────────────────────────────────────────
    // Default unit = gb (line 28-29)
    // ──────────────────────────────────────────────
    it('converts to GB by default', () => {
      const value = 2 * 1024 * 1024 * 1024 // 2 GB in bytes
      const result = bytes(value)
      expect(result).toBe('2.00 gb')
    })

    // ──────────────────────────────────────────────
    // unit = mb (line 31-33)
    // ──────────────────────────────────────────────
    it('converts to MB when specified', () => {
      const value = 5 * 1024 * 1024 // 5 MB in bytes
      const result = bytes(value, 'mb')
      expect(result).toBe('5.00 mb')
    })

    // ──────────────────────────────────────────────
    // Falsy / invalid values → '---' (line 12, 35)
    // ──────────────────────────────────────────────
    it('returns --- for zero', () => {
      expect(bytes(0)).toBe('---')
    })

    it('returns --- for null', () => {
      expect(bytes(null)).toBe('---')
    })

    it('returns --- for undefined', () => {
      expect(bytes(undefined)).toBe('---')
    })

    it('returns --- for NaN string', () => {
      expect(bytes('abc')).toBe('---')
    })

    // ──────────────────────────────────────────────
    // autoUnit = true (line 14-27)
    // ──────────────────────────────────────────────
    it('auto-detects GB for large values', () => {
      const gbValue = 2 * 1000 * 1000 * 1000 // g > 1
      const result = bytes(gbValue, 'gb', true)
      expect(result).toContain('gb')
      expect(result).toBe('2.00 gb')
    })

    it('auto-detects MB for medium values', () => {
      // Value where g <= 1 but m > 1
      const mbValue = 5 * 1000 * 1000 // 5,000,000 bytes → m = 5
      const result = bytes(mbValue, 'gb', true)
      expect(result).toContain('mb')
      expect(result).toBe('5.00 mb')
    })

    it('auto-detects KB for small values', () => {
      const kbValue = 5000 // k = 5, m < 1, g < 1
      const result = bytes(kbValue, 'gb', true)
      expect(result).toContain('kb')
      expect(result).toBe('5.00 kb')
    })

    it('falls through autoUnit when value too small for KB', () => {
      // Value where k <= 1 (e.g. 500 bytes) → k = 0.5
      // Falls through autoUnit, then unit === 'gb' → converts to GB
      const tinyValue = 500
      const result = bytes(tinyValue, 'gb', true)
      // Should fall through to normal gb conversion
      expect(result).toContain('gb')
    })

    // ──────────────────────────────────────────────
    // addSuffix = false (line 13)
    // ──────────────────────────────────────────────
    it('suppresses suffix when addSuffix is false', () => {
      const value = 1024 * 1024 * 1024
      const result = bytes(value, 'gb', false, false)
      // suffix is '' so result should end with a space
      expect(result).not.toContain('gb')
    })

    it('includes suffix when addSuffix is true (default)', () => {
      const value = 1024 * 1024 * 1024
      const result = bytes(value, 'gb', false, true)
      expect(result).toContain('gb')
    })

    // ──────────────────────────────────────────────
    // Unknown unit — falls through to '---' (line 35)
    // ──────────────────────────────────────────────
    it('returns --- for unknown unit that is not gb or mb', () => {
      const value = 1024 * 1024
      const result = bytes(value, 'kb', false, true)
      // unit is 'kb' which doesn't match 'gb' or 'mb' branches
      expect(result).toBe('---')
    })

    it('handles string numeric values', () => {
      const result = bytes('1073741824', 'gb') // 1 GB as string
      expect(result).toBe('1.00 gb')
    })
  })

  describe('bytesToSize', () => {
    // ──────────────────────────────────────────────
    // Auto-unit detection (line 44, 51)
    // ──────────────────────────────────────────────
    it('returns formatted bytes with auto unit', () => {
      expect(bytesToSize(1024)).toBe('1.00 KB')
      expect(bytesToSize(1048576)).toBe('1.00 MB')
      expect(bytesToSize(1073741824)).toBe('1.00 GB')
    })

    it('handles small values in bytes', () => {
      expect(bytesToSize(500)).toBe('500.00 B')
    })

    it('handles large values (TB)', () => {
      const tb = 1024 * 1024 * 1024 * 1024
      expect(bytesToSize(tb)).toBe('1.00 TB')
    })

    // ──────────────────────────────────────────────
    // Falsy / invalid → '---' (line 39)
    // ──────────────────────────────────────────────
    it('returns --- for 0', () => {
      expect(bytesToSize(0)).toBe('---')
    })

    it('returns --- for null', () => {
      expect(bytesToSize(null)).toBe('---')
    })

    it('returns --- for NaN string', () => {
      expect(bytesToSize('invalid')).toBe('---')
    })

    it('returns --- for undefined', () => {
      expect(bytesToSize(undefined)).toBe('---')
    })

    it('returns --- for empty string', () => {
      expect(bytesToSize('')).toBe('---')
    })

    // ──────────────────────────────────────────────
    // Specific unit parameter (line 45-49)
    // ──────────────────────────────────────────────
    it('formats with specific unit GB', () => {
      const result = bytesToSize(1073741824, 'GB')
      expect(result).toBe('1.00 GB')
    })

    it('formats with specific unit KB', () => {
      const result = bytesToSize(2048, 'KB')
      expect(result).toBe('2.00 KB')
    })

    it('formats with specific unit MB', () => {
      const result = bytesToSize(5242880, 'MB')
      expect(result).toBe('5.00 MB')
    })

    it('handles lowercase unit (toUpperCase conversion)', () => {
      const result = bytesToSize(1073741824, 'gb')
      expect(result).toBe('1.00 GB')
    })

    // ──────────────────────────────────────────────
    // Invalid unit → falls to auto-detect (line 46-49, unitIndex === -1)
    // ──────────────────────────────────────────────
    it('falls back to auto-detect when unit is not in sizes array', () => {
      const result = bytesToSize(1048576, 'XB')
      // 'XB' is not in sizes, unitIndex === -1, falls through to auto
      expect(result).toBe('1.00 MB')
    })

    // ──────────────────────────────────────────────
    // v === 0 after parseInt (line 41)
    // ──────────────────────────────────────────────
    it('returns 0 B when value parses to 0 but is truthy', () => {
      // "0.5" is truthy, isNaN("0.5") is false, parseInt("0.5") === 0
      expect(bytesToSize('0.5')).toBe('0 B')
    })
  })

  describe('bytesPerSecToSize', () => {
    // ──────────────────────────────────────────────
    // Auto-unit detection (line 60, 67)
    // ──────────────────────────────────────────────
    it('returns formatted bytes/sec with auto unit', () => {
      expect(bytesPerSecToSize(1024)).toBe('1.00 KB/s')
      expect(bytesPerSecToSize(1048576)).toBe('1.00 MB/s')
      expect(bytesPerSecToSize(1073741824)).toBe('1.00 GB/s')
    })

    it('handles small values in bytes/sec', () => {
      expect(bytesPerSecToSize(500)).toBe('500.00 B/s')
    })

    it('handles large values (TB/s)', () => {
      const tb = 1024 * 1024 * 1024 * 1024
      expect(bytesPerSecToSize(tb)).toBe('1.00 TB/s')
    })

    // ──────────────────────────────────────────────
    // Falsy / invalid → '---' (line 55)
    // ──────────────────────────────────────────────
    it('returns --- for 0', () => {
      expect(bytesPerSecToSize(0)).toBe('---')
    })

    it('returns --- for null', () => {
      expect(bytesPerSecToSize(null)).toBe('---')
    })

    it('returns --- for NaN string', () => {
      expect(bytesPerSecToSize('abc')).toBe('---')
    })

    it('returns --- for undefined', () => {
      expect(bytesPerSecToSize(undefined)).toBe('---')
    })

    // ──────────────────────────────────────────────
    // Specific unit parameter (line 61-65)
    // ──────────────────────────────────────────────
    it('formats with specific unit KB/s', () => {
      const result = bytesPerSecToSize(2048, 'KB/s')
      expect(result).toBe('2.00 KB/s')
    })

    it('formats with specific unit MB/s', () => {
      const result = bytesPerSecToSize(5242880, 'MB/s')
      expect(result).toBe('5.00 MB/s')
    })

    it('formats with specific unit GB/s', () => {
      const result = bytesPerSecToSize(1073741824, 'GB/s')
      expect(result).toBe('1.00 GB/s')
    })

    // ──────────────────────────────────────────────
    // Invalid unit → falls to auto-detect (unitIndex === -1)
    // ──────────────────────────────────────────────
    it('falls back to auto-detect when unit is not in sizes array', () => {
      const result = bytesPerSecToSize(1048576, 'XB/s')
      // 'XB/s' not in sizes, falls to auto
      expect(result).toBe('1.00 MB/s')
    })

    // ──────────────────────────────────────────────
    // v === 0 after parseInt (line 57)
    // ──────────────────────────────────────────────
    it('returns 0 B/s when value parses to 0 but is truthy', () => {
      // "0.5" → parseInt("0.5") === 0, but "0.5" is truthy and not NaN
      // Actually !value catches "0" but "0.5" is truthy
      // Actually parseInt("0.5") === 0, and v === 0 branch
      // But first check: !value → "0.5" is truthy, isNaN("0.5") → false
      // Then v = parseInt("0.5") = 0, so v === 0 → '0 B/s'
      expect(bytesPerSecToSize('0.5')).toBe('0 B/s')
    })
  })
})
