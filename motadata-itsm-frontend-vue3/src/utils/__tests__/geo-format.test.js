/**
 * Test type: Unit
 * Covers: utils/geo-format.js — coordinate formatting for the location card and map modal
 */
import { describe, it, expect } from 'vitest'
import { formatLatLng, hasLatLng, toCoordinate } from '../geo-format'

describe('formatLatLng', () => {
  it('formats a northern, eastern pair to four decimals', () => {
    expect(formatLatLng('23.0225', '72.5714')).toBe('23.0225° N, 72.5714° E')
  })

  it('names the southern and western hemispheres without a minus sign', () => {
    expect(formatLatLng(-33.8688, -151.2093)).toBe('33.8688° S, 151.2093° W')
  })

  it('returns nothing when either coordinate is missing or not a number', () => {
    expect(formatLatLng(null, 10)).toBe('')
    expect(formatLatLng(10, undefined)).toBe('')
    expect(formatLatLng('abc', 10)).toBe('')
  })

  it('keeps a zero coordinate, which is a real position', () => {
    expect(formatLatLng(0, 0)).toBe('0.0000° N, 0.0000° E')
  })
})

describe('hasLatLng', () => {
  it('accepts a zero pair — the null island is still a position', () => {
    expect(hasLatLng(0, 0)).toBe(true)
    expect(hasLatLng('0', 72.5714)).toBe(true)
  })

  it('rejects a missing or non-numeric coordinate', () => {
    expect(hasLatLng(null, 10)).toBe(false)
    expect(hasLatLng(10, undefined)).toBe(false)
    expect(hasLatLng('', 10)).toBe(false)
    expect(hasLatLng('abc', 10)).toBe(false)
  })
})

describe('toCoordinate', () => {
  it('reads a numeric string as a number and keeps zero', () => {
    expect(toCoordinate('72.5714')).toBe(72.5714)
    expect(toCoordinate(0)).toBe(0)
  })

  it('returns NaN for anything that is not a coordinate', () => {
    expect(toCoordinate(null)).toBeNaN()
    expect(toCoordinate('')).toBeNaN()
    expect(toCoordinate(Infinity)).toBeNaN()
  })
})
