import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((d, fmt) => (fmt ? `${String(d)}|${fmt}` : `${String(d)}`)),
}))

import {
  AI_KNOWLEDGE_STATUS_LABELS,
  getStatusVariant,
  getFormattedSchedule,
  isUrl,
  getStatusTooltip,
  formatNumber,
  svgContentToFile,
  robotAvatarModules,
} from '../utils'

describe('ai-management/utils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('AI_KNOWLEDGE_STATUS_LABELS', () => {
    it('exposes the expected status keys', () => {
      expect(Object.keys(AI_KNOWLEDGE_STATUS_LABELS).sort()).toEqual(
        ['chunking', 'completed', 'crawled', 'crawling', 'embedding', 'failed', 'idle'].sort()
      )
    })
    it('maps each key to a non-empty display label', () => {
      Object.values(AI_KNOWLEDGE_STATUS_LABELS).forEach((label) => {
        expect(typeof label).toBe('string')
        expect(label.length).toBeGreaterThan(0)
      })
    })
  })

  describe('getStatusVariant', () => {
    it('returns success for indexed/completed', () => {
      expect(getStatusVariant('indexed')).toBe('success')
      expect(getStatusVariant('completed')).toBe('success')
      expect(getStatusVariant('COMPLETED')).toBe('success')
    })
    it('returns warning for in-progress states', () => {
      expect(getStatusVariant('processing')).toBe('warning')
      expect(getStatusVariant('crawl in progress')).toBe('warning')
      expect(getStatusVariant('crawling')).toBe('warning')
      expect(getStatusVariant('chunking')).toBe('warning')
      expect(getStatusVariant('embedding')).toBe('warning')
    })
    it('returns error for failed', () => {
      expect(getStatusVariant('failed')).toBe('error')
    })
    it('returns info for crawled', () => {
      expect(getStatusVariant('crawled')).toBe('info')
    })
    it('returns default for unknown or null', () => {
      expect(getStatusVariant('unknown')).toBe('default')
      expect(getStatusVariant(null)).toBe('default')
      expect(getStatusVariant(undefined)).toBe('default')
    })
  })

  describe('getFormattedSchedule', () => {
    const t = (key) => key

    it('returns null for null schedule', () => {
      expect(getFormattedSchedule(null, t)).toBeNull()
    })
    it('formats once frequency with startAt', () => {
      const out = getFormattedSchedule({ frequency: 'once', startAt: 1234 }, t)
      expect(out).toContain('once')
    })
    it('formats daily frequency with recurringHour', () => {
      const out = getFormattedSchedule({ frequency: 'daily', recurringHour: 9 }, t)
      expect(out).toContain('daily')
      expect(out).toContain('at')
    })
    it('formats weekly with recurringDay array', () => {
      const out = getFormattedSchedule(
        { frequency: 'weekly', recurringDay: [1, 3], recurringHour: 10 },
        t
      )
      expect(out).toContain('weekly')
      expect(out).toContain('monday')
      expect(out).toContain('wednesday')
    })
    it('formats monthly with recurringMonth and recurringDate', () => {
      const out = getFormattedSchedule(
        { frequency: 'monthly', recurringMonth: 2, recurringDate: 15, recurringHour: 9 },
        t
      )
      expect(out).toContain('every')
      expect(out).toContain('months')
      expect(out).toContain('on_date')
    })
    it('returns null for unrecognised frequency', () => {
      expect(getFormattedSchedule({ frequency: 'yearly' }, t)).toBeNull()
    })
  })

  describe('isUrl', () => {
    it('returns true for http(s) URLs', () => {
      expect(isUrl('http://x.com')).toBe(true)
      expect(isUrl('https://x.com/path')).toBe(true)
    })
    it('returns false for non-http strings', () => {
      expect(isUrl('ftp://x.com')).toBe(false)
      expect(isUrl('not a url')).toBe(false)
    })
    it('returns false for empty/null', () => {
      expect(isUrl('')).toBe(false)
      expect(isUrl(null)).toBe(false)
      expect(isUrl(undefined)).toBe(false)
    })
  })

  describe('getStatusTooltip', () => {
    it('returns the help key for known statuses', () => {
      expect(getStatusTooltip('crawling')).toBe('crawling_help')
      expect(getStatusTooltip('chunking')).toBe('chunking_help')
      expect(getStatusTooltip('embedding')).toBe('embedding_help')
      expect(getStatusTooltip('completed')).toBe('completed_help')
      expect(getStatusTooltip('failed')).toBe('failed_help')
      expect(getStatusTooltip('idle')).toBe('idle_help')
      expect(getStatusTooltip('crawled')).toBe('crawled_help')
    })
    it('returns the input as fallback for unknown statuses', () => {
      expect(getStatusTooltip('foo')).toBe('foo')
    })
  })

  describe('formatNumber', () => {
    it('formats large numbers in compact notation', () => {
      expect(formatNumber(1500)).toBe('1.5K')
      expect(formatNumber(1_000_000)).toBe('1M')
    })
    it('formats small numbers without suffix', () => {
      expect(formatNumber(42)).toBe('42')
    })
  })

  describe('svgContentToFile', () => {
    it('returns a File with the given name and svg+xml type', () => {
      const file = svgContentToFile('<svg/>', 'robot-1.svg')
      expect(file).toBeInstanceOf(File)
      expect(file.name).toBe('robot-1.svg')
      expect(file.type).toBe('image/svg+xml')
    })
  })

  describe('robotAvatarModules', () => {
    it('is an object (import.meta.glob result)', () => {
      expect(typeof robotAvatarModules).toBe('object')
      expect(robotAvatarModules).not.toBeNull()
    })
  })
})
