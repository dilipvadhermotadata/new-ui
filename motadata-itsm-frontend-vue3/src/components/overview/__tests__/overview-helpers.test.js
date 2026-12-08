import { describe, it, expect } from 'vitest'
import {
  NO_VALUE,
  DAY_MS,
  orNoValue,
  daysUntil,
  expiryTone,
  relatedChipsFrom,
  relatedSection,
} from '../overview-helpers'

const tc = (key, count) => `${key}:${count}`

describe('orNoValue', () => {
  it('returns NO_VALUE for null, undefined and empty string', () => {
    expect(orNoValue(null)).toBe(NO_VALUE)
    expect(orNoValue(undefined)).toBe(NO_VALUE)
    expect(orNoValue('')).toBe(NO_VALUE)
  })

  it('keeps 0 and false as real values', () => {
    expect(orNoValue(0)).toBe(0)
    expect(orNoValue(false)).toBe(false)
  })

  it('passes through a real value unchanged', () => {
    expect(orNoValue('abc')).toBe('abc')
    expect(orNoValue(42)).toBe(42)
  })
})

describe('daysUntil', () => {
  it('returns null for a falsy timestamp', () => {
    expect(daysUntil(null)).toBeNull()
    expect(daysUntil(undefined)).toBeNull()
    expect(daysUntil(0)).toBeNull()
  })

  it('rounds up to the next full day in the future', () => {
    const timestamp = Date.now() + DAY_MS + 1000
    expect(daysUntil(timestamp)).toBe(2)
  })

  it('returns a negative count for a past timestamp', () => {
    const timestamp = Date.now() - DAY_MS * 5
    expect(daysUntil(timestamp)).toBeLessThanOrEqual(-4)
  })
})

describe('expiryTone', () => {
  it('is undefined when days is null', () => {
    expect(expiryTone(null)).toBeUndefined()
  })

  it('is error at or below zero', () => {
    expect(expiryTone(0)).toBe('error')
    expect(expiryTone(-5)).toBe('error')
  })

  it('is warning within 30 days', () => {
    expect(expiryTone(1)).toBe('warning')
    expect(expiryTone(30)).toBe('warning')
  })

  it('is success beyond 30 days', () => {
    expect(expiryTone(31)).toBe('success')
  })
})

describe('relatedChipsFrom', () => {
  it('drops modules with zero or missing counts', () => {
    const chips = relatedChipsFrom({ request: 0, problem: undefined }, tc)
    expect(chips).toEqual([])
  })

  it('returns an empty array for null/undefined counts', () => {
    expect(relatedChipsFrom(null, tc)).toEqual([])
    expect(relatedChipsFrom(undefined, tc)).toEqual([])
  })

  it('builds a chip per module with a positive count', () => {
    const chips = relatedChipsFrom({ request: 3, change: 1 }, tc)
    expect(chips).toEqual([
      expect.objectContaining({ id: 'request', count: 3, label: 'request:3' }),
      expect.objectContaining({ id: 'change', count: 1, label: 'change:1' }),
    ])
  })

  it('applies the known accent for request/problem/change', () => {
    const [request] = relatedChipsFrom({ request: 1 }, tc)
    expect(request.icon).toBe('lucide-ticket')
    expect(request.color).toBe('var(--secondary-red)')
  })

  it('falls back to the default accent for an unknown module', () => {
    const [chip] = relatedChipsFrom({ software_license: 2 }, tc)
    expect(chip.icon).toBe('lucide-ticket')
    expect(chip.color).toBe('var(--page-link-color)')
  })

  it('attaches the given tab to every chip', () => {
    const [chip] = relatedChipsFrom({ request: 1 }, tc, 'linked_events')
    expect(chip.tab).toBe('linked_events')
  })

  it('leaves tab undefined when none is given', () => {
    const [chip] = relatedChipsFrom({ request: 1 }, tc)
    expect(chip.tab).toBeUndefined()
  })
})

describe('relatedSection', () => {
  it('builds a chips section when something is linked', () => {
    const chips = [{ id: 'request', count: 1 }]
    expect(relatedSection('Title', chips)).toEqual({
      type: 'chips',
      id: 'related',
      title: 'Title',
      chips,
    })
  })

  it('returns null when nothing is linked, so the card is hidden', () => {
    expect(relatedSection('Title', [])).toBeNull()
    expect(relatedSection('Title', undefined)).toBeNull()
  })
})
