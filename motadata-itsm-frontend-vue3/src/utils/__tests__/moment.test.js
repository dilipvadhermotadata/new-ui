import { describe, it, expect } from 'vitest'

import moment from '../moment'

describe('moment utility', () => {
  it('exports moment as default', () => {
    expect(moment).toBeDefined()
    expect(typeof moment).toBe('function')
  })

  it('moment() returns a valid moment instance', () => {
    const m = moment()
    expect(m.isValid()).toBe(true)
  })

  it('moment has format method', () => {
    const m = moment()
    expect(typeof m.format).toBe('function')
  })

  it('moment can parse a date string', () => {
    const m = moment('2023-06-15')
    expect(m.isValid()).toBe(true)
    expect(m.year()).toBe(2023)
    expect(m.month()).toBe(5) // 0-indexed
    expect(m.date()).toBe(15)
  })

  it('moment has unix method', () => {
    expect(typeof moment.unix).toBe('function')
    const m = moment.unix(1673784000)
    expect(m.isValid()).toBe(true)
  })

  it('moment has isMoment method', () => {
    expect(typeof moment.isMoment).toBe('function')
    expect(moment.isMoment(moment())).toBe(true)
    expect(moment.isMoment({})).toBe(false)
  })
})
