import { describe, it, expect } from 'vitest'
import * as STATUS from '../utils'

describe('user-survey/helpers/utils', () => {
  it('exposes survey status constants matching backend strings', () => {
    expect(STATUS.DESIGN).toBe('design')
    expect(STATUS.READYTOLAUNCH).toBe('readytolaunch')
    expect(STATUS.LIVE).toBe('live')
    expect(STATUS.EXPIRED).toBe('expired')
    expect(STATUS.CLOSED).toBe('closed')
    expect(STATUS.CANCELLED).toBe('cancelled')
  })

  it('all status values are unique (no accidental duplicate keys)', () => {
    const values = [
      STATUS.DESIGN,
      STATUS.READYTOLAUNCH,
      STATUS.LIVE,
      STATUS.EXPIRED,
      STATUS.CLOSED,
      STATUS.CANCELLED,
    ]
    expect(new Set(values).size).toBe(values.length)
  })

  it('all status values are non-empty strings', () => {
    Object.values(STATUS).forEach((v) => {
      expect(typeof v).toBe('string')
      expect(v.length).toBeGreaterThan(0)
    })
  })
})
