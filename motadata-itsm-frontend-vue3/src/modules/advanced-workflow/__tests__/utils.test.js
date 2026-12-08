import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const mockDuration = (ms) => {
    const totalSeconds = Math.floor(ms / 1000)
    return {
      hours: () => Math.floor(totalSeconds / 3600),
      minutes: () => Math.floor((totalSeconds % 3600) / 60),
      seconds: () => totalSeconds % 60,
    }
  }
  return {
    default: {
      duration: mockDuration,
    },
  }
})

import { formatDuration } from '../utils'

describe('advanced-workflow utils', () => {
  describe('formatDuration', () => {
    it('formats milliseconds for < 1000ms', () => {
      expect(formatDuration(500)).toBe('500ms')
    })

    it('formats seconds only', () => {
      expect(formatDuration(5000)).toBe('5s')
    })

    it('formats minutes and seconds', () => {
      expect(formatDuration(65000)).toBe('1m 5s')
    })

    it('formats hours, minutes, and seconds', () => {
      expect(formatDuration(3665000)).toBe('1h 1m 5s')
    })

    it('formats exactly 1 second', () => {
      expect(formatDuration(1000)).toBe('1s')
    })

    it('formats zero milliseconds', () => {
      expect(formatDuration(0)).toBe('0ms')
    })

    it('formats exactly 1 hour', () => {
      expect(formatDuration(3600000)).toBe('1h 0m')
    })
  })
})
