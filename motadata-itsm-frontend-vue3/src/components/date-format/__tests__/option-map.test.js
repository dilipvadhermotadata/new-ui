import { describe, it, expect } from 'vitest'
import { dateTimeFormatOptions, dateFormatOptions, timeFormatOptions } from '../option-map'

describe('date-format/option-map', () => {
  it('dateTimeFormatOptions returns array of options', () => {
    const options = dateTimeFormatOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBe(8)
    expect(options[0]).toHaveProperty('text')
    expect(options[0]).toHaveProperty('key')
    expect(options[0]).toHaveProperty('value')
  })

  it('dateFormatOptions returns 6 options', () => {
    const options = dateFormatOptions()
    expect(options).toHaveLength(6)
    expect(options[0].key).toBe('DD/MM/YYYY')
  })

  it('timeFormatOptions returns 2 options', () => {
    const options = timeFormatOptions()
    expect(options).toHaveLength(2)
    expect(options[0].text).toBe('12 Hours')
    expect(options[1].text).toBe('24 Hours')
  })

  it('all option objects have text, key, and value', () => {
    const all = [...dateTimeFormatOptions(), ...dateFormatOptions(), ...timeFormatOptions()]
    all.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('value')
    })
  })
})
