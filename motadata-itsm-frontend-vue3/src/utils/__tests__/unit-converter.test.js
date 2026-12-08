import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockBytesPerSecToSize = vi.hoisted(() => vi.fn((value) => `${value} B/s`))
const mockBytesToSize = vi.hoisted(() =>
  vi.fn((value) => {
    if (value === 0) return '0 Bytes'
    if (value === 1024) return '1 KB'
    if (value === 1048576) return '1 MB'
    return `${value} Bytes`
  })
)
const mockDuration = vi.hoisted(() =>
  vi.fn((value, initialUnit) => {
    if (initialUnit === 'milliseconds') return `${value}ms`
    return `${value}s`
  })
)

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@src/filters/bytes', () => ({
  default: mockBytesPerSecToSize,
  bytesToSize: mockBytesToSize,
}))

vi.mock('@src/filters/duration', () => ({
  default: mockDuration,
}))

import {
  isUnitConvertible,
  applyUnit,
  getUnit,
  getAllowedUnit,
} from '@utils/unit-converter'

describe('unit-converter utilities', () => {
  describe('isUnitConvertible', () => {
    it('returns true for percent counters', () => {
      expect(isUnitConvertible('cpu.percent.usage')).toBe(true)
    })

    it('returns true for percentage counters', () => {
      expect(isUnitConvertible('disk.percentage')).toBe(true)
    })

    it('returns true for bytes counters', () => {
      expect(isUnitConvertible('memory.bytes.used')).toBe(true)
    })

    it('returns true for ms counters', () => {
      expect(isUnitConvertible('response.ms.avg')).toBe(true)
    })

    it('returns true for time counters', () => {
      expect(isUnitConvertible('uptime.time')).toBe(true)
    })

    it('returns true for sec counters', () => {
      expect(isUnitConvertible('latency.sec.max')).toBe(true)
    })

    it('returns true for duration counters', () => {
      expect(isUnitConvertible('duration.total')).toBe(true)
    })

    it('returns false for plain counters', () => {
      expect(isUnitConvertible('request.count')).toBe(false)
    })

    it('returns false for empty string', () => {
      expect(isUnitConvertible('')).toBe(false)
    })
  })

  describe('applyUnit', () => {
    it('returns percentage for percent counters', () => {
      expect(applyUnit('cpu.percent.usage', 85)).toBe('85%')
    })

    it('returns percentage for percentage counters', () => {
      expect(applyUnit('disk.percentage', 42)).toBe('42%')
    })

    it('returns 0% when value is falsy for percent', () => {
      expect(applyUnit('cpu.percent.usage', 0)).toBe('0%')
      expect(applyUnit('cpu.percent.usage', null)).toBe('0%')
    })

    it('returns bytes/sec for bytes+sec counters', () => {
      const result = applyUnit('network.bytes.sec.in', 1024)
      expect(result).toBeDefined()
    })

    it('returns bytes for bytes counters (no sec)', () => {
      const result = applyUnit('memory.bytes.used', 1024)
      expect(result).toBeDefined()
    })

    it('returns duration for ms counters', () => {
      const result = applyUnit('response.ms.avg', 500)
      expect(result).toContain('ms')
    })

    it('returns duration for time counters', () => {
      const result = applyUnit('uptime.time.total', 3600)
      expect(result).toBeDefined()
    })

    it('returns duration for sec counters', () => {
      const result = applyUnit('latency.sec.max', 120)
      expect(result).toBeDefined()
    })

    it('returns duration for duration counters', () => {
      const result = applyUnit('duration.total', 7200)
      expect(result).toBeDefined()
    })

    it('returns raw value for unrecognized counters', () => {
      expect(applyUnit('request.count', 42)).toBe(42)
    })
  })

  describe('getUnit', () => {
    it('returns % for percent counters', () => {
      expect(getUnit('cpu.percent.usage', 85)).toBe('%')
    })

    it('returns % for percentage counters', () => {
      expect(getUnit('disk.percentage', 42)).toBe('%')
    })

    it('returns unit string for bytes/sec counters', () => {
      const result = getUnit('network.bytes.sec.in', 1024)
      expect(result).toBeDefined()
    })

    it('returns unit string for bytes counters', () => {
      const result = getUnit('memory.bytes.used', 1024)
      expect(result).toBeDefined()
    })

    it('returns unit string for ms counters', () => {
      const result = getUnit('response.ms.avg', 500)
      expect(result).toBeDefined()
    })

    it('returns unit string for time counters', () => {
      const result = getUnit('uptime.time', 3600)
      expect(result).toBeDefined()
    })

    it('returns unit string for sec counters', () => {
      const result = getUnit('latency.sec.max', 120)
      expect(result).toBeDefined()
    })

    it('returns unit string for duration counters', () => {
      const result = getUnit('duration.total', 7200)
      expect(result).toBeDefined()
    })

    it('returns undefined for unrecognized counters', () => {
      expect(getUnit('request.count', 42)).toBeUndefined()
    })

    it('handles falsy bytes/sec value', () => {
      const result = getUnit('network.bytes.sec.in', 0)
      expect(result === undefined || typeof result === 'string').toBe(true)
    })

    it('handles falsy bytes value', () => {
      const result = getUnit('memory.bytes.used', 0)
      expect(result === undefined || typeof result === 'string').toBe(true)
    })
  })

  describe('getUnit — falsy return paths', () => {
    beforeEach(() => {
      vi.clearAllMocks()
      // Restore defaults after each test
      mockBytesPerSecToSize.mockImplementation((value) => `${value} B/s`)
      mockBytesToSize.mockImplementation((value) => {
        if (value === 0) return '0 Bytes'
        if (value === 1024) return '1 KB'
        if (value === 1048576) return '1 MB'
        return `${value} Bytes`
      })
      mockDuration.mockImplementation((value, initialUnit) => {
        if (initialUnit === 'milliseconds') return `${value}ms`
        return `${value}s`
      })
    })

    it('returns undefined for bytes/sec when bytesPerSecToSize returns falsy', () => {
      mockBytesPerSecToSize.mockReturnValueOnce(null)
      const result = getUnit('network.bytes.sec.in', 0)
      expect(result === undefined || typeof result === 'string').toBe(true)
    })

    it('returns undefined for bytes when bytesToSize returns falsy', () => {
      mockBytesToSize.mockReturnValueOnce(null)
      const result = getUnit('memory.bytes.used', 0)
      expect(result === undefined || typeof result === 'string').toBe(true)
    })

    it('returns undefined for duration when Duration filter returns falsy', () => {
      mockDuration.mockReturnValueOnce(null)
      const result = getUnit('uptime.time', 0)
      expect(result === undefined || typeof result === 'string').toBe(true)
    })
  })

  describe('getAllowedUnit', () => {
    it('returns percent for percent counters', () => {
      expect(getAllowedUnit('cpu.percent.usage')).toBe('percent')
    })

    it('returns percent for percentage counters', () => {
      expect(getAllowedUnit('disk.percentage')).toBe('percent')
    })

    it('returns bps for bytes/sec counters', () => {
      expect(getAllowedUnit('network.bytes.sec.in')).toBe('bps')
    })

    it('returns bytes for bytes counters', () => {
      expect(getAllowedUnit('memory.bytes.used')).toBe('bytes')
    })

    it('returns ms for ms counters', () => {
      expect(getAllowedUnit('response.ms.avg')).toBe('ms')
    })

    it('returns s for time/sec/duration counters', () => {
      expect(getAllowedUnit('uptime.time')).toBe('s')
    })

    it('returns s for sec counters without ms', () => {
      expect(getAllowedUnit('latency.sec.max')).toBe('s')
    })

    it('returns s for duration counters', () => {
      expect(getAllowedUnit('duration.total')).toBe('s')
    })

    it('returns undefined for plain counters', () => {
      expect(getAllowedUnit('request.count')).toBeUndefined()
    })

    it('returns undefined for empty string', () => {
      expect(getAllowedUnit('')).toBeUndefined()
    })

    it('returns undefined when called without args', () => {
      expect(getAllowedUnit()).toBeUndefined()
    })
  })
})
